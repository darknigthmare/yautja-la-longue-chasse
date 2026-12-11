import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

// Run from the repository root:
// node production/phg-mimicry-arsenal-20261210/v278/audio/verify-spatial-occlusion.mjs /path/to/chromium
// This calibration uses a synthetic two-tone AudioBuffer, not a franchise recording.
const sourcePaths = ["app/game/systems/mimicryAudioV275.ts", "app/game/systems/sceneAudio.ts",
  "app/game/systems/yautjaVocalAudio.ts"];
const sources = Object.fromEntries(await Promise.all(sourcePaths.map(async path =>
  [path, createHash("sha256").update(await fs.readFile(path)).digest("hex")])));
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/mimicryAudioV275';
  export * from './app/game/systems/sceneAudio';`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, platform: "browser", format: "iife", globalName: "M", logLevel: "silent" });
stop();
const browser = await chromium.launch({ executablePath: process.argv[2] ??
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? chromium.executablePath(), headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const result = await page.evaluate(async () => {
    const sampleRate = 48_000, context = new OfflineAudioContext(2, sampleRate * 2, sampleRate);
    const sample = context.createBuffer(1, sampleRate * 8, sampleRate), samples = sample.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] =
      .2 * Math.sin(2 * Math.PI * 250 * i / sampleRate) + .2 * Math.sin(2 * Math.PI * 6_000 * i / sampleRate);
    const effects = context.createGain(); effects.connect(context.destination);
    let sourceStarts = 0;
    const filters = [], originalSource = context.createBufferSource.bind(context);
    context.createBufferSource = () => {
      const source = originalSource(), start = source.start.bind(source);
      source.start = (...args) => { sourceStarts++; start(...args); };
      return source;
    };
    const originalFilter = context.createBiquadFilter.bind(context);
    context.createBiquadFilter = () => { const filter = originalFilter(); filters.push(filter); return filter; };
    const owner = { graph: () => ({ context, effects }), unlock: async () => {}, sample: () => sample };
    const controller = M.createMimicryAudioV275({ createSceneAudio: () => new M.GameSceneAudio(owner) });
    const wall = { x: 70, y: -30, width: 20, height: 60, protection: 1 };
    const frame = (x = 160) => ({ elapsedSeconds: context.currentTime, listener: { x: 0, y: 0 },
      sources: [{ id: "moving-corpse", x, y: 0 }], obstacles: [wall] });
    const started = controller.play({ id: "moving-corpse:1", deviceId: "moving-corpse", clipId: "congo-releve",
      serial: 1, x: 160, y: 0, playbackSeconds: 8 }, frame());
    const transitions = [[.5, -160], [1, 160], [1.5, -160]];
    const observedTransitions = [];
    const suspended = transitions.map(([time, x]) => context.suspend(time).then(async () => {
      controller.update(frame(x));
      observedTransitions.push({ at: context.currentTime, sourceX: x });
      await context.resume();
    }));
    const rendering = context.startRendering();
    await Promise.all(suspended);
    const rendered = await rendering;
    function amplitude(buffer, frequency, from, to) {
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
      let real = 0, imaginary = 0;
      const start = Math.round(from * sampleRate), end = Math.round(to * sampleRate);
      for (let i = start; i < end; i++) {
        const value = left[i] + right[i], angle = 2 * Math.PI * frequency * i / sampleRate;
        real += value * Math.cos(angle); imaginary += value * Math.sin(angle);
      }
      return 2 * Math.hypot(real, imaginary) / (end - start);
    }
    const windows = [[.08, .42], [.58, .92], [1.08, 1.42], [1.58, 1.92]].map(([from, to], index) => {
      const low250 = amplitude(rendered, 250, from, to), high6000 = amplitude(rendered, 6_000, from, to);
      return { phase: index % 2 ? "clear" : "obstructed", from, to, low250, high6000, highToLow: high6000 / low250 };
    });
    const beforeDispose = controller.stats(); controller.dispose(); const afterDispose = controller.stats();
    const legacyContext = new OfflineAudioContext(2, sampleRate / 2, sampleRate);
    const legacy = new M.GameSceneAudio({ graph: () => ({ context: legacyContext, effects: legacyContext.destination }),
      unlock: async () => {}, sample: () => sample });
    legacy.setSpatial(1, 0);
    legacy.playRecorded("calibration", { gain: 1, pan: 0, lowpassHz: 12_000, preserveEnvelope: true });
    const legacyRendered = await legacyContext.startRendering(); legacy.dispose();
    const legacyClearHighToLow = amplitude(legacyRendered, 6_000, .08, .42) / amplitude(legacyRendered, 250, .08, .42);
    const clearResponseError = Math.max(...windows.filter(window => window.phase === "clear")
      .map(window => Math.abs(window.highToLow - legacyClearHighToLow)));
    return { sampleRate, frames: rendered.length, started, sourceStarts, createdFilters: filters.length,
      observedTransitions, windows, legacyClearHighToLow, clearResponseError, beforeDispose, afterDispose };
  });
  assert.equal(result.started, true);
  assert.equal(result.sourceStarts, 1, "cover transitions must not replay the sample");
  assert.equal(result.createdFilters, 2, "one authored sample filter and one owned spatial filter are reused");
  assert.equal(result.observedTransitions.length, 3);
  for (const window of result.windows) assert.ok(window.phase === "clear" ? window.highToLow > .8 : window.highToLow < .03,
    JSON.stringify(window));
  assert.ok(result.clearResponseError < .00001, "the clear dynamic bus must preserve the legacy authored sample response");
  assert.equal(result.afterDispose.active, 0);
  const report = { schema: "mimicry-spatial-occlusion-v278-browser-1", passed: true,
    capturedAt: new Date().toISOString(), browser: browser.version(),
    method: "Production mimicry controller and GameSceneAudio rendered by Chromium OfflineAudioContext",
    calibration: "An authored test buffer with equal-amplitude 250 Hz and 6000 Hz tones; no film or gameplay voice is evaluated",
    sources, bundleSha256: createHash("sha256").update(bundle.outputFiles[0].text).digest("hex"), ...result };
  const output = process.env.QA_MIMICRY_OCCLUSION_V278_OUT
    ? resolve(process.env.QA_MIMICRY_OCCLUSION_V278_OUT)
    : fileURLToPath(new URL("./spatial-occlusion-browser.json", import.meta.url));
  await fs.mkdir(dirname(output), { recursive: true });
  await fs.writeFile(output, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ output, ...report }, null, 2));
} finally { await browser.close(); }
