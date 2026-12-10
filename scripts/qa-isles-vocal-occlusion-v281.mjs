#!/usr/bin/env node
/** Native Chromium audio proof: column obstruction and the current facial receipt.
 * This controlled acoustic room does not mount the complete Isles interface. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(process.env.QA_ISLES_OCCLUSION_V281_OUT ??
  resolve(root, "production/phg-mimicry-arsenal-20261210/v281/audio/native-occlusion.json"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sources = {}, errors = [];
const bundle = await build({ stdin: { contents: `
  export {GameAudio} from './app/game/sound';
  export {createIslesRemoteAudioV270} from './app/game/isles/islesRemoteAudioV270';
  export {sampleIslesVocalOcclusionV281} from './app/game/isles/islesVocalOcclusionV281';
  export {parseIslesMapV1} from './app/game/isles/islesMapV1';
  export {attachHuntVocalReceipt, sampleHuntFace, releaseHuntFaceVoice} from './app/game/huntFacePerformance';
`, resolveDir: root, loader: "ts" }, bundle: true, write: false, format: "iife", platform: "browser",
  globalName: "M", logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "native-source-digests", setup(builder) {
    builder.onLoad({ filter: /\.(?:ts|json)$/ }, async args => {
      if (!args.path.startsWith(root) || args.path.includes("node_modules")) return;
      const contents = await readFile(args.path);
      sources[relative(root, args.path)] = sha(contents);
      return { contents, loader: extname(args.path).slice(1) };
    });
  } }],
});
stop();
sources["scripts/qa-isles-vocal-occlusion-v281.mjs"] = sha(await readFile(fileURLToPath(import.meta.url)));
const report = { schemaVersion: 1, recordedAtUtc: new Date().toISOString(),
  scope: "Production remote receiver, parsed column map, GameAudio/YautjaVocalAudio and facial mixer; native Web Audio PCM after a trusted click. Controlled room, no full Isles UI or network transport assertion.",
  audio: "Existing original vocal synthesis with an explicitly empty optional-recording manifest; no replacement of production audio methods or generated film recording.",
  sources, bundleSha256: sha(bundle.outputFiles[0].contents), checks: [], errors, passed: false };
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium",
    headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  report.browser = browser.version();
  const page = await browser.newPage();
  page.on("pageerror", error => errors.push(error.message));
  const bootstrap = () => {
    const audio = new M.GameAudio({ manifestUrl: "/audio/manifest.json" });
    document.querySelector("button").onclick = () => audio.unlock();
    globalThis.proof = { audio, cold: { activated: navigator.userActivation.hasBeenActive,
      contextCreated: audio.context !== null } };
  };
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/audio/manifest.json") return route.fulfill({ contentType: "application/json",
      body: JSON.stringify({ schemaVersion: 1, version: "native-occlusion-synthesis-only", entries: [] }) });
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html",
      body: '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Voix The Isles</title><button type="button">Activer le son</button><script>' +
        bundle.outputFiles[0].text + "\n(" + bootstrap.toString() + ")();</script></html>" });
    return route.fulfill({ status: 404 });
  });
  await page.goto("http://isles-vocal-occlusion-v281.invalid/");
  report.cold = await page.evaluate(() => globalThis.proof.cold);
  await page.getByRole("button", { name: "Activer le son", exact: true }).click();
  await page.waitForFunction(() => globalThis.proof.audio.context?.state === "running");
  report.observed = await page.evaluate(async () => {
    const { audio } = globalThis.proof;
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const context = audio.context;
    const map = M.parseIslesMapV1({ id: "acoustic-room-v281", name: "Acoustic room", seed: 0,
      legend: { ".": { kind: "grass", height: 0 }, "#": { kind: "wall", height: 5 } },
      rows: ["..#..", "..#..", "..#.."], markers: {} }, 2);
    const wall = map.width + 2;
    map.heights[wall] = 0;
    let listener = { x: 1, y: 0, z: 3, yaw: 0 }, created = 0, channel;
    const faceOwner = {};
    const peer = { id: "remote", state: { x: 9, y: 0, z: 3, health: 100 },
      presentation: { session: "native-audio-room", revision: 1, profile: {}, frame: { maskWorn: false },
        receivedAt: performance.now(), ageMs: 0, fresh: true, maskFlashAt: null, faceCue: null },
      vocal: { session: "native-audio-room", revision: 1, seq: 0, receivedAt: performance.now(), voice: null } };
    const receiver = M.createIslesRemoteAudioV270({ nowMs: () => performance.now(),
      createChannel: () => { created++; channel = audio.createYautjaVocalChannel(); return channel; },
      occlusion: (from, to) => M.sampleIslesVocalOcclusionV281(map, from, to) });
    const update = () => receiver.update({ nowMs: performance.now(), listener, peers: [peer] });
    const begin = cue => {
      const seq = peer.vocal.seq + 1;
      peer.vocal = { ...peer.vocal, seq, voice: { seq, startedAt: performance.now() / 1000,
        cue, variant: 1, duration: cue === "roar" ? 2.1 : 1.6, maskClosed: false } };
      update(); return receiver.receipt(peer.id);
    };
    const splitter = context.createChannelSplitter(2), sink = context.createGain();
    sink.gain.value = 0; sink.connect(context.destination); audio.effects.connect(splitter);
    const analysers = [0, 1].map(index => {
      const analyser = context.createAnalyser(); analyser.fftSize = 4096; analyser.smoothingTimeConstant = 0;
      splitter.connect(analyser, index); analyser.connect(sink); return analyser;
    });
    const pcm = () => analysers.map(analyser => {
      const values = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(values);
      return Math.sqrt(values.reduce((sum, value) => sum + value * value, 0) / values.length);
    });
    const identity = () => [...channel.voices].map(voice => voice.source);
    const held = originals => { const current = identity(); return current.length === originals.length &&
      current.every((source, i) => source === originals[i]); };
    const sample = () => {
      update();
      const receipt = receiver.receipt(peer.id);
      const face = M.sampleHuntFace(faceOwner, { now: performance.now() / 1000, morph: "classic", reduceMotion: true });
      return { spatial: receiver.stats().peers[0], receiptAge: receipt?.time() ?? null, pcm: pcm(),
        cutoff: channel.spatialOutput?.lowpass?.frequency.value ?? null,
        face: { cue: face.cue, jawOpen: face.jawOpen, throatCompression: face.throatCompression } };
    };
    update();
    const receipt = begin("roar"), originalSources = identity();
    M.attachHuntVocalReceipt(faceOwner, receipt);
    sample(); await wait(160); const clear = sample();
    map.heights[wall] = 5; update(); await wait(140); const blocked = sample();
    const blockedContinuity = { sameReceipt: receiver.receipt(peer.id) === receipt, sameSources: held(originalSources) };
    map.heights[wall] = 0; update(); await wait(140); const reopened = sample();
    const reopenedContinuity = { sameReceipt: receiver.receipt(peer.id) === receipt, sameSources: held(originalSources) };
    listener = { ...listener, yaw: Math.PI }; update(); await wait(140); const turned = sample();
    const turnedContinuity = held(originalSources);
    receiver.suspend(); audio.setPaused(true); await audio.transportTransition;
    const paused = { context: context.state, active: receiver.stats().active, receiptAge: receipt.time(), sources: channel.voices.size };
    audio.setPaused(false); await audio.transportTransition; update(); await wait(140);
    M.releaseHuntFaceVoice(faceOwner); sample(); await wait(180);
    const resumed = { context: context.state, active: receiver.stats().active, started: receiver.stats().started, pcm: pcm(), face: sample().face };
    const next = begin("growl");
    M.attachHuntVocalReceipt(faceOwner, next); sample(); await wait(160);
    const newVoice = { receipt: !!next, changed: next !== receipt, started: receiver.stats().started, sample: sample(), created };
    peer.state.health = 0; update(); await wait(140);
    const dead = { active: receiver.stats().active, channels: receiver.stats().channels, receiptAge: next?.time() ?? null, pcm: pcm() };
    receiver.dispose(); audio.dispose();
    splitter.disconnect(); analysers.forEach(analyser => analyser.disconnect()); sink.disconnect();
    return { sampleRate: context.sampleRate, clear, blocked, reopened, turned, paused, resumed, newVoice, dead,
      blockedContinuity, reopenedContinuity, turnedContinuity, sourceCount: originalSources.length,
      disposed: receiver.stats() };
  });
  const r = report.observed;
  const check = (name, pass) => report.checks.push({ name, pass: !!pass });
  check("cold scene creates no AudioContext before a real click", !report.cold.activated && !report.cold.contextCreated);
  check("native clear voice has measurable right-channel PCM", r.clear.pcm[1] > 1e-5 && r.clear.pcm[0] < r.clear.pcm[1] * .02);
  check("solid column attenuates and filters the current native voice", r.blocked.spatial.gain < r.clear.spatial.gain * .4 &&
    r.blocked.cutoff === 1100 && r.blocked.pcm[1] > 0 && r.blocked.pcm[1] < r.clear.pcm[1] * .8);
  check("opening clears the filter and restores audible energy", r.reopened.cutoff === r.sampleRate / 2 &&
    r.reopened.spatial.lowpassHz === null && r.reopened.pcm[1] > r.blocked.pcm[1] * 1.25);
  check("obstruction changes keep the same native sources and facial receipt", r.sourceCount > 0 &&
    r.blockedContinuity.sameReceipt && r.blockedContinuity.sameSources && r.reopenedContinuity.sameReceipt && r.reopenedContinuity.sameSources);
  check("voice age and facial performance progress through the wall change", r.clear.receiptAge < r.blocked.receiptAge &&
    r.blocked.receiptAge < r.reopened.receiptAge && [r.clear, r.blocked, r.reopened].every(row => row.face.cue === "roar" && row.face.jawOpen > 0));
  check("turning changes native stereo without restarting the voice", r.turnedContinuity &&
    r.turned.pcm[0] > 1e-5 && r.turned.pcm[1] < r.turned.pcm[0] * .02 && r.turned.receiptAge > r.reopened.receiptAge);
  check("native pause retires sources and their receipt", r.paused.context === "suspended" && r.paused.active === 0 &&
    r.paused.receiptAge === null && r.paused.sources === 0);
  check("native resume consumes old vocal event and returns the face to rest", r.resumed.context === "running" &&
    r.resumed.active === 0 && r.resumed.started === 1 && r.resumed.pcm.every(value => value < 1e-8) && r.resumed.face.cue === "idle");
  check("only a new event produces the next voice after resume", r.newVoice.receipt && r.newVoice.changed &&
    r.newVoice.started === 2 && r.newVoice.created === 1 && r.newVoice.sample.face.cue === "growl");
  check("confirmed death retires that actor's channel and audible signal", r.dead.active === 0 && r.dead.channels === 0 &&
    r.dead.receiptAge === null && r.dead.pcm.every(value => value < 1e-8));
  check("disposal releases all remote ownership", r.disposed.closed && r.disposed.channels === 0 && r.disposed.slots === 0);
  report.changedDuringRun = [];
  for (const [file, hash] of Object.entries(sources)) if (sha(await readFile(resolve(root, file))) !== hash) report.changedDuringRun.push(file);
  check("source bytes stayed stable and no browser exception occurred", report.changedDuringRun.length === 0 && errors.length === 0);
  report.passed = report.checks.every(item => item.pass);
} catch (error) { report.failure = String(error.stack ?? error); }
finally {
  await browser?.close();
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2) + "\n");
}
console.log(JSON.stringify({ output, passed: report.passed, checks: report.checks, failure: report.failure }, null, 2));
assert.ok(report.passed, "native vocal occlusion qualification failed; inspect retained evidence");
