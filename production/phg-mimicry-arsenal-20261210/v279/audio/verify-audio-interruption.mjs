import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const root = process.env.QA_MIMICRY_LIFECYCLE_V279_ROOT
  ? resolve(process.env.QA_MIMICRY_LIFECYCLE_V279_ROOT) : fileURLToPath(new URL("../../../../", import.meta.url));
const require = createRequire(resolve(root, "package.json"));
const { build, stop } = require("esbuild"), { chromium } = require("playwright-core");
const requestedRef = process.argv[4] ?? process.env.QA_MIMICRY_LIFECYCLE_V279_REF;
const ref = requestedRef ? execFileSync("git", ["rev-parse", `${requestedRef}^{commit}`], { cwd: root, encoding: "utf8" }).trim() : null;
const hash = data => createHash("sha256").update(data).digest("hex");
const paths = ["app/game/systems/sceneAudio.ts", "app/game/systems/yautjaVocalAudio.ts",
  "app/game/systems/mimicryAudioV275.ts", "app/game/systems/mimicryPreviewV277.ts"];
const content = new Map(await Promise.all(paths.map(async path => [resolve(root, path), ref
  ? execFileSync("git", ["show", `${ref}:${path}`], { cwd: root, encoding: "utf8" })
  : await readFile(resolve(root, path), "utf8")])));
const sources = Object.fromEntries(paths.map(path => [path, hash(content.get(resolve(root, path)))]));
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/sceneAudio';
  export * from './app/game/systems/yautjaVocalAudio';
  export * from './app/game/systems/mimicryPreviewV277';`, resolveDir: root, loader: "ts" },
  plugins: [{ name: "exact-audio-source", setup(build) { build.onLoad({ filter: /\.ts$/ }, args =>
    content.has(args.path) ? { contents: content.get(args.path), loader: "ts" } : undefined); } }],
  bundle: true, write: false, format: "iife", platform: "browser", globalName: "M", logLevel: "silent" });
stop();
const browser = await chromium.launch({ executablePath: process.argv[2] ?? process.env.CHROMIUM_PATH ?? chromium.executablePath(), headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const cases = await page.evaluate(async () => {
    const result = [], wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    for (const kind of ["recorded-preview", "yautja-receipt"]) {
      const context = new AudioContext({ sampleRate: 48_000 });
      const effects = context.createGain(), analyser = context.createAnalyser();
      analyser.fftSize = 2048; effects.connect(analyser); analyser.connect(context.destination);
      const samples = new Float32Array(analyser.fftSize);
      const rms = () => { analyser.getFloatTimeDomainData(samples); return Math.sqrt(samples.reduce((sum, n) => sum + n * n, 0) / samples.length); };
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate), data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = .2 * Math.sin(2 * Math.PI * 500 * i / context.sampleRate);
      const sources = [];
      for (const method of ["createBufferSource", "createOscillator"]) {
        const create = context[method].bind(context);
        context[method] = () => {
          const node = create(), start = node.start.bind(node), stop = node.stop.bind(node), disconnect = node.disconnect.bind(node);
          const log = { starts: 0, stops: [], disconnects: 0 };
          node.start = (...args) => { log.starts++; return start(...args); };
          node.stop = (...args) => { log.stops.push(args[0]); return stop(...args); };
          node.disconnect = (...args) => { log.disconnects++; return disconnect(...args); };
          sources.push(log); return node;
        };
      }
      // Same availability contract as GameAudio.readyTime; this is a real
      // browser transport suspension, independent from the game's pause flag.
      const owner = { graph: () => context.state === "running" ? { context, effects } : null,
        sample: id => id.startsWith("mimicry-congo-") ? buffer : null, unlock: async () => { await context.resume(); } };
      await context.resume();
      let audition = null, vocal = null, receipt = null;
      const frame = () => ({ nowSeconds: performance.now() / 1000, paused: true, alive: true, hidden: false });
      if (kind === "recorded-preview") {
        audition = M.createMimicryPreviewV277({ availableClipIds: ["congo-releve"], createSceneAudio: () => new M.GameSceneAudio(owner) });
        audition.toggle("congo-releve", frame());
      } else {
        vocal = new M.YautjaVocalAudio(owner); receipt = vocal.cue("roar");
      }
      await wait(180);
      const before = { time: context.currentTime, rms: rms() };
      await context.suspend();
      const suspendedState = context.state, interrupted = audition ? audition.update(frame()) : receipt.time();
      const afterObservation = sources.map(source => ({ ...source, stops: [...source.stops] }));
      await context.resume(); await wait(180);
      const after = { time: context.currentTime, rms: rms(), state: audition ? audition.update(frame()) : receipt.time() };
      result.push({ kind, before, suspendedState, interrupted, afterObservation, after });
      audition?.dispose(); vocal?.dispose(); await context.close();
    }
    return result;
  });
  const checks = cases.flatMap(item => [
    { name: `${item.kind}: initial native signal is present`, pass: item.before.rms > .00001 },
    { name: `${item.kind}: observed interruption releases every owned source`, pass: item.afterObservation.every(source => source.disconnects === 1) },
    { name: `${item.kind}: real transport resume cannot resurrect interrupted audio`, pass: item.after.rms < .00000001 },
    { name: `${item.kind}: stopped presentation stays inactive`, pass: item.kind === "recorded-preview"
      ? item.interrupted.status === "idle" && item.after.state.status === "idle" : item.interrupted === null && item.after.state === null },
  ]);
  const report = { schema: "mimicry-native-audio-interruption-v279-1", capturedAt: new Date().toISOString(),
    browser: browser.version(), ref, method: "Production modules, live AudioContext.suspend/resume and native AnalyserNode PCM RMS",
    note: "Synthetic calibration recording and original game vocal synthesis; no mounted UI or artistic certification.",
    sources, bundleSha256: hash(bundle.outputFiles[0].text), cases, checks, passed: checks.every(check => check.pass) };
  const output = process.argv[3] ?? (process.env.QA_MIMICRY_INTERRUPTION_V279_OUT
    ? resolve(process.env.QA_MIMICRY_INTERRUPTION_V279_OUT) : fileURLToPath(new URL("./audio-interruption-browser.json", import.meta.url)));
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ output, ...report }, null, 2));
  assert.ok(report.passed, "an observed lost audio graph must not leave resumable obsolete sources");
} finally { await browser.close(); }
