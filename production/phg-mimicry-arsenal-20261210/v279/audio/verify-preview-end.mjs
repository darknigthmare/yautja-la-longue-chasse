import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
// Intended location: production/phg-mimicry-arsenal-20261210/v279/audio/.
// QA_MIMICRY_LIFECYCLE_V279_ROOT permits running the retained work copy.
const root = process.env.QA_MIMICRY_LIFECYCLE_V279_ROOT
  ? resolve(process.env.QA_MIMICRY_LIFECYCLE_V279_ROOT) : fileURLToPath(new URL("../../../../", import.meta.url));
const require = createRequire(resolve(root, "package.json"));
const { build, stop } = require("esbuild"), { chromium } = require("playwright-core");
const hash = data => createHash("sha256").update(data).digest("hex");
const requestedRef = process.argv[4] ?? process.env.QA_MIMICRY_LIFECYCLE_V279_REF;
const ref = requestedRef ? execFileSync("git", ["rev-parse", `${requestedRef}^{commit}`], { cwd: root, encoding: "utf8" }).trim() : null;
const paths = ["app/game/systems/sceneAudio.ts", "app/game/systems/yautjaVocalAudio.ts",
  "app/game/systems/mimicryAudioV275.ts", "app/game/systems/mimicryPreviewV277.ts"];
const content = new Map(await Promise.all(paths.map(async path => [resolve(root, path), ref
  ? execFileSync("git", ["show", `${ref}:${path}`], { cwd: root, encoding: "utf8" })
  : await readFile(resolve(root, path), "utf8")])));
const sources = Object.fromEntries(paths.map(path => [path, hash(content.get(resolve(root, path)))]));
const recordings = await Promise.all(["releve", "pirogue", "guetteur"].map(async name => {
  const path = `public/audio/sfx/mimicry-congo-${name}/${name}-voix.mp3`, data = await readFile(resolve(root, path));
  return { name, path, sha256: hash(data), base64: data.toString("base64") };
}));
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/sceneAudio';
  export * from './app/game/systems/yautjaVocalAudio';
  export * from './app/game/systems/mimicryPreviewV277';`, resolveDir: root, loader: "ts" },
  plugins: [{ name: "exact-audio-source", setup(build) { build.onLoad({ filter: /\.ts$/ }, args =>
    content.has(args.path) ? { contents: content.get(args.path), loader: "ts" } : undefined); } }],
  bundle: true, write: false, format: "iife", platform: "browser", globalName: "M", logLevel: "silent" });
stop();
const browser = await chromium.launch({ executablePath: process.argv[2] ?? process.env.CHROMIUM_PATH ?? chromium.executablePath(), headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const results = await page.evaluate(async recordings => {
    const output = [];
    const frame = nowSeconds => ({ nowSeconds, paused: true, alive: true, hidden: false });
    for (const recording of recordings) {
      const sampleRate = 48_000, context = new OfflineAudioContext(2, sampleRate * 12, sampleRate);
      const buffer = await context.decodeAudioData(Uint8Array.from(atob(recording.base64), c => c.charCodeAt(0)).buffer);
      let starts = 0, ended = 0, releases = 0;
      const create = context.createBufferSource.bind(context);
      context.createBufferSource = () => {
        const source = create(), start = source.start.bind(source);
        source.start = (...args) => { starts++; return start(...args); };
        source.addEventListener("ended", () => { ended++; });
        return source;
      };
      const effects = context.createGain(); effects.connect(context.destination);
      const preview = M.createMimicryPreviewV277({ availableClipIds: [`congo-${recording.name}`],
        createSceneAudio: () => new M.GameSceneAudio({ graph: () => ({ context, effects }),
          sample: () => buffer, unlock: async () => {}, released: () => { releases++; } }) });
      const initial = preview.toggle(`congo-${recording.name}`, frame(10));
      const checkpoint = context.suspend(buffer.duration + .25);
      const rendering = context.startRendering();
      await checkpoint;
      await new Promise(resolve => setTimeout(resolve, 0));
      const beforeUpdate = preview.state(), afterUpdate = preview.update(frame(10 + context.currentTime));
      const afterOneReplayClick = preview.toggle(`congo-${recording.name}`, frame(10 + context.currentTime));
      output.push({ clipId: `congo-${recording.name}`, sha256: recording.sha256,
        decodedDuration: buffer.duration, starts, ended, initial, beforeUpdate, afterUpdate, afterOneReplayClick,
        releasesBeforeDispose: releases });
      preview.dispose();
      await context.resume(); await rendering;
    }
    const context = new OfflineAudioContext(1, 48_000, 48_000);
    const vocal = new M.YautjaVocalAudio({ graph: () => ({ context, effects: context.destination }), unlock: async () => {} });
    const receipt = vocal.cue("click");
    await context.startRendering();
    await new Promise(resolve => setTimeout(resolve, 0));
    const clickReceiptAfterAllLayersEnd = receipt.time();
    vocal.dispose();
    return { recordings: output, clickReceiptAfterAllLayersEnd };
  }, recordings);
  const checks = results.recordings.map(result => ({ name: `${result.clipId}: natural completion clears preview`,
    pass: result.ended === 1 && result.afterUpdate.status === "idle" }));
  checks.push(...results.recordings.map(result => ({ name: `${result.clipId}: one explicit click requests replay`,
    pass: result.afterOneReplayClick.status === "playing" && result.starts === 2 })));
  checks.push({ name: "click receipt ends with its final actual layer", pass: results.clickReceiptAfterAllLayersEnd === null });
  const report = { schema: "mimicry-preview-native-completion-v279-1", capturedAt: new Date().toISOString(),
    browser: browser.version(), ref, method: "Chromium OfflineAudioContext with actual decoded project MP3s and production preview/audio modules",
    note: "Offline render checks native ended events and controller state; it does not certify mounted UI or artistic fidelity.",
    sources, bundleSha256: hash(bundle.outputFiles[0].text), ...results, checks, passed: checks.every(check => check.pass) };
  const output = process.argv[3] ?? (process.env.QA_MIMICRY_LIFECYCLE_V279_OUT
    ? resolve(process.env.QA_MIMICRY_LIFECYCLE_V279_OUT) : fileURLToPath(new URL("./preview-end-browser.json", import.meta.url)));
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ output, ...report }, null, 2));
  assert.ok(report.passed, "native playback completion must release presentation before its simulation deadline");
} finally { await browser.close(); }
