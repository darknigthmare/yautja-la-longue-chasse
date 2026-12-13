import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = process.env.QA_ISLES_AUDIO_V280_ROOT ? resolve(process.env.QA_ISLES_AUDIO_V280_ROOT)
  : fileURLToPath(new URL("../../../../", import.meta.url));
const require = createRequire(resolve(root, "package.json"));
const { build, stop } = require("esbuild"), { chromium } = require("playwright-core");
const requestedRef = process.argv[4] ?? process.env.QA_ISLES_AUDIO_V280_REF;
const ref = requestedRef ? execFileSync("git", ["rev-parse", `${requestedRef}^{commit}`], { cwd: root, encoding: "utf8" }).trim() : null;
const hash = data => createHash("sha256").update(data).digest("hex");
const paths = ["app/game/isles/islesAudioEngineV1.ts", "app/game/isles/islesAudioV1.ts", "app/game/data/islesAmbientV1.json",
  "app/game/sound.ts", "app/game/audioFiles.ts", "app/game/systems/sceneAudio.ts", "app/game/systems/yautjaVocalAudio.ts"];
const content = new Map(await Promise.all(paths.map(async path => [resolve(root, path), ref
  ? execFileSync("git", ["show", `${ref}:${path}`], { cwd: root, encoding: "utf8" }) : await readFile(resolve(root, path), "utf8")])));
const sources = Object.fromEntries(paths.map(path => [path, hash(content.get(resolve(root, path)))]));
const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesAudioEngineV1';
  export { default as ambient } from './app/game/data/islesAmbientV1.json';`, resolveDir: root, loader: "ts" },
  plugins: [{ name: "exact-isles-audio-source", setup(build) { build.onLoad({ filter: /\.(ts|json)$/ }, args =>
    content.has(args.path) ? { contents: content.get(args.path), loader: args.path.endsWith(".json") ? "json" : "ts" } : undefined); } }],
  bundle: true, write: false, format: "iife", platform: "browser", globalName: "M", logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"' } });
stop();
const browser = await chromium.launch({ executablePath: process.argv[2] ?? process.env.CHROMIUM_PATH ?? chromium.executablePath(),
  headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const output = process.argv[3] ?? process.env.QA_ISLES_AUDIO_V280_OUT ?? fileURLToPath(new URL("./isles-audio-browser.json", import.meta.url));
try {
  const page = await browser.newPage();
  // Playwright's evaluate carries a user-gesture flag. Run the initial scene
  // from the document parser so the autoplay refusal is a genuine cold load.
  const bootstrap = () => {
    const make = settings => {
      const engine = new M.IslesAudioV1(M.ambient.audio, settings);
      // These cases exercise original synthesis, independently of optional
      // project recordings. No production transport/channel method is replaced.
      engine.audio.fileAudio.manifest = { schemaVersion: 1, version: "browser-synthesis-proof", entries: [] };
      engine.audio.fileAudio.manifestPromise = Promise.resolve();
      return engine;
    };
    const frame = extra => ({ seconds: 10, yaw: 0, surround: { water: .4, forest: .8, built: .2 }, weather: "pluie",
      night: .3, altitude: 20, underground: false, biome: "jungle", alert: 0, boss: false,
      hunter: { x: 0, z: 0, moving: false, running: false, grounded: true },
      vehicles: [{ x: 5, z: 0 }], helicopters: [{ x: -8, z: 0 }], ...extra });
    const engine = make({ masterVolume: .8, musicVolume: .65, effectsVolume: .85 });
    engine.update(frame());
    document.querySelector("button").onclick = () => engine.gesture();
    globalThis.proof = { make, frame, engine,
      cold: { userActivated: navigator.userActivation.hasBeenActive, contextCreated: engine.audio.context !== null } };
  };
  await page.route("http://isles-audio-v280.invalid/", route => route.fulfill({ contentType: "text/html",
    body: '<button type="button">Activate native audio</button><script>' + bundle.outputFiles[0].text + "\n(" + bootstrap.toString() + ")();</script>" }));
  await page.goto("http://isles-audio-v280.invalid/");
  const cold = await page.evaluate(() => globalThis.proof.cold);
  await page.getByRole("button", { name: "Activate native audio" }).click();
  const cases = await page.evaluate(async () => {
    const { make, frame, engine: coldEngine } = globalThis.proof;
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const live = engine => Object.fromEntries([...engine.voices].map(([name, voice]) => [name, voice.voices.size]));
    const identity = voice => [...voice.voices].map(owned => owned.source);
    const same = (left, right) => left.length === right.length && left.every((source, i) => source === right[i]);
    const tap = (context, node, stereo = false) => {
      const sink = context.createGain(); sink.gain.value = 0; sink.connect(context.destination);
      const analysers = Array.from({ length: stereo ? 2 : 1 }, () => {
        const analyser = context.createAnalyser(); analyser.fftSize = 4096; analyser.connect(sink); return analyser;
      });
      if (stereo) { const split = context.createChannelSplitter(2); node.connect(split); analysers.forEach((analyser, i) => split.connect(analyser, i)); }
      else node.connect(analysers[0]);
      return () => analysers.map(analyser => {
        const pcm = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(pcm);
        return Math.sqrt(pcm.reduce((sum, value) => sum + value * value, 0) / pcm.length);
      });
    };
    await wait(100); coldEngine.update(frame()); await wait(100);
    const unlocked = { state: coldEngine.audio.context?.state, live: live(coldEngine) };
    coldEngine.dispose();

    const resumedEngine = make({ masterVolume: .8, musicVolume: .65, effectsVolume: .85 });
    await resumedEngine.audio.unlock(); resumedEngine.update(frame()); await wait(100);
    const initial = live(resumedEngine), old = [...resumedEngine.voices].flatMap(([, voice]) => identity(voice));
    resumedEngine.setPaused(true); await resumedEngine.audio.transportTransition;
    const paused = { state: resumedEngine.audio.context.state, live: live(resumedEngine) };
    resumedEngine.setPaused(false); await resumedEngine.audio.transportTransition;
    resumedEngine.update(frame()); await wait(100);
    const restored = live(resumedEngine), fresh = [...resumedEngine.voices].flatMap(([, voice]) => identity(voice));
    for (let n = 0; n < 100; n++) resumedEngine.update(frame());
    const stable = same(fresh, [...resumedEngine.voices].flatMap(([, voice]) => identity(voice)));
    resumedEngine.dispose();

    const spatial = [];
    for (const kind of ["engine", "rotor"]) {
      const engine = make({ masterVolume: 1, musicVolume: 0, effectsVolume: 1 });
      await engine.audio.unlock();
      const input = frame({ underground: true, vehicles: kind === "engine" ? [{ x: 5, z: 0 }] : [],
        helicopters: kind === "rotor" ? [{ x: 8, z: 0 }] : [] });
      engine.update(input); await wait(20); engine.audio.stopAmbience(0);
      const rms = tap(engine.audio.context, engine.audio.effects, true);
      await wait(220); const before = rms(), old = identity(engine.voices.get(kind));
      engine.update({ ...input, yaw: Math.PI }); await wait(220);
      const after = rms(), held = same(old, identity(engine.voices.get(kind)));
      engine.update({ ...input, vehicles: [], helicopters: [] }); await wait(220);
      spatial.push({ kind, before, after, held, removed: rms() }); engine.dispose();
    }

    const score = make({ masterVolume: 1, musicVolume: .7, effectsVolume: 0 });
    await score.audio.unlock();
    const input = frame({ underground: true, vehicles: [], helicopters: [] });
    score.update(input); await wait(20); score.audio.stopAmbience(0);
    const rms = tap(score.audio.context, score.audio.master), pad = identity(score.voices.get("pad"));
    await wait(220); const musicWithEffectsZero = rms()[0];
    score.setMix({ masterVolume: 1, musicVolume: 0, effectsVolume: .7 }); score.update(input); await wait(350);
    const effectsWithMusicZero = rms()[0], identityAfterMix = same(pad, identity(score.voices.get("pad")));
    score.setMix({ masterVolume: 1, musicVolume: .7, effectsVolume: 0 }); score.update(input); await wait(220);
    const beforePause = rms()[0]; score.setPaused(true); await score.audio.transportTransition;
    score.setPaused(false); await score.audio.transportTransition; score.update(input); await wait(220);
    const afterResume = rms()[0]; score.dispose();
    return { unlocked, transport: { initial, paused, restored, oldSourceReused: fresh.some(source => old.includes(source)), stable },
      spatial, score: { musicWithEffectsZero, effectsWithMusicZero, identityAfterMix, beforePause, afterResume } };
  });
  const active = Object.entries(cases.transport.initial).filter(([, count]) => count > 0);
  const checks = [
    { name: "initial request obeys the actual browser gesture policy", pass: !cold.userActivated && !cold.contextCreated },
    { name: "first trusted click starts every unchanged requested bed", pass: cases.unlocked.state === "running" && active.every(([name]) => cases.unlocked.live[name] > 0) },
    { name: "real context pause releases all owned loop sources", pass: cases.transport.paused.state === "suspended" && Object.values(cases.transport.paused.live).every(n => n === 0) },
    { name: "real resume restores all unchanged beds", pass: active.length > 0 && active.every(([name, count]) => cases.transport.restored[name] === count) },
    { name: "resume creates current sources once and never restarts retired nodes", pass: !cases.transport.oldSourceReused && cases.transport.stable },
    ...cases.spatial.flatMap(item => [
      { name: `${item.kind}: native stereo follows a half-turn`, pass: item.before[1] > .00001 && item.before[0] < item.before[1] * .02 && item.after[0] > .00001 && item.after[1] < item.after[0] * .02 },
      { name: `${item.kind}: movement retains the current source, removal is silent`, pass: item.held && item.removed.every(value => value < 1e-8) },
    ]),
    { name: "music is audible with effects volume zero", pass: cases.score.musicWithEffectsZero > .00001 },
    { name: "music volume zero is silent with effects enabled", pass: cases.score.effectsWithMusicZero < 1e-8 },
    { name: "bus volume updates preserve the actual pad sources", pass: cases.score.identityAfterMix },
    { name: "native musical signal returns after pause", pass: cases.score.beforePause > .00001 && cases.score.afterResume > .00001 },
  ];
  const report = { schema: "isles-native-audio-continuity-v280-1", capturedAt: new Date().toISOString(), browser: browser.version(), ref,
    method: "Production IslesAudioV1/GameAudio/GameSceneAudio with a trusted DOM click, real transport and native AnalyserNode stereo PCM RMS",
    note: "Original synthesis and native audio lifecycle; empty optional recording inventory. No mounted Isles UI or artistic certification.",
    sources, bundleSha256: hash(bundle.outputFiles[0].text), cold, cases, checks, passed: checks.every(check => check.pass) };
  await mkdir(dirname(output), { recursive: true }); await writeFile(output, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ output, passed: report.passed, checks, cases }, null, 2));
  assert.ok(report.passed, "the production Isles sound must recover its loops and preserve spatial/music controls");
} finally { await browser.close(); }
