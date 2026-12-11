import assert from "node:assert/strict";
import test from "node:test";
import { build, stop } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/sceneAudio';
  export * from './app/game/systems/yautjaVocalAudio';
  export * from './app/game/systems/mimicryAudioV275';
  export * from './app/game/systems/mimicryPreviewV277';
  export * from './app/game/huntFacePerformance';`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
stop();

// Scheduling/routing recorder. The separate browser proof decodes and plays
// the three real project MP3s through Chromium's OfflineAudioContext.
function fixture() {
  const nodes = [], sources = [], channels = [], unlocks = [];
  let releases = 0;
  const parameter = value => ({ value,
    setValueAtTime(value) { this.value = value; }, linearRampToValueAtTime(value) { this.value = value; },
    exponentialRampToValueAtTime(value) { assert.ok(value > 0); this.value = value; }, cancelScheduledValues() {},
  });
  const node = kind => {
    const n = { kind, connections: [], disconnects: 0,
      connect(target) { this.connections.push(target); return target; }, disconnect() { this.disconnects++; } };
    nodes.push(n); return n;
  };
  const source = kind => {
    const n = Object.assign(node(kind), { starts: [], stops: [], onended: null,
      start(...args) { this.starts.push(args); }, stop(at) { this.stops.push(at); }, end() { this.onended?.(); } });
    sources.push(n); return n;
  };
  const context = { currentTime: 10, sampleRate: 8_000, state: "running",
    createGain: () => Object.assign(node("gain"), { gain: parameter(1) }),
    createBiquadFilter: () => Object.assign(node("filter"), { frequency: parameter(350), Q: parameter(1) }),
    createStereoPanner: () => Object.assign(node("panner"), { pan: parameter(0) }),
    createBufferSource: () => Object.assign(source("buffer"), { buffer: null, loop: false }),
    createOscillator: () => Object.assign(source("oscillator"), { frequency: parameter(440) }),
    createBuffer: (count, frames, rate) => ({ duration: frames / rate, getChannelData: () => new Float32Array(frames) }),
  };
  const effects = context.createGain(), graph = { context, effects };
  const owner = { graph: () => context.state === "running" ? graph : null,
    sample: id => id.startsWith("mimicry-congo-") ? { duration: 3.8 } : null,
    unlock: () => new Promise(resolve => unlocks.push(resolve)), released: () => { releases++; } };
  const factory = Kind => { const channel = new Kind(owner); channels.push(channel); return channel; };
  const options = { createSceneAudio: () => factory(m.GameSceneAudio),
    createYautjaVocalAudio: () => factory(m.YautjaVocalAudio) };
  return { owner, context, effects, nodes, sources, channels, options, unlocks, get releases() { return releases; } };
}
const previewFrame = nowSeconds => ({ nowSeconds, paused: true, alive: true, hidden: false });
const worldFrame = (elapsedSeconds = 10, ids = ["decoy"]) => ({ elapsedSeconds, listener: { x: 0, y: 0 },
  sources: ids.map(id => ({ id, x: 40, y: 0 })) });
const event = (id = "decoy", serial = 1) => ({ id: `${id}:${serial}`, deviceId: id, serial,
  clipId: "congo-releve", playbackSeconds: 8, x: 40, y: 0 });
const preview = h => m.createMimicryPreviewV277({ ...h.options, availableClipIds: ["congo-releve", "congo-pirogue", "yautja-click"] });

test("natural recording completion releases a speaker before its simulation deadline without replaying its serial", () => {
  const h = fixture(), audio = m.createMimicryAudioV275(h.options);
  assert.equal(audio.play(event(), worldFrame()), true);
  h.context.currentTime = 13.8; h.sources[0].end();
  audio.update(worldFrame(13.81));
  assert.equal(audio.stats().active, 0, "the completed native source is no longer an active speaker");
  assert.equal(h.releases, 1);
  assert.equal(audio.play(event(), worldFrame(13.82)), false, "actual completion retains the consumed serial");
  assert.equal(audio.play(event("decoy", 2), worldFrame(13.83)), true);
  assert.equal(h.sources.length, 2);
  audio.dispose(); assert.equal(h.releases, 2);
});

test("a finished preview clears its status and one new click starts the same recording again", () => {
  const h = fixture(), audition = preview(h);
  assert.equal(audition.toggle("congo-releve", previewFrame(10)).status, "playing");
  h.context.currentTime = 13.8; h.sources[0].end();
  assert.equal(audition.update(previewFrame(13.81)).status, "idle");
  assert.equal(audition.toggle("congo-releve", previewFrame(13.82)).status, "playing");
  assert.equal(h.sources.length, 2);
  audition.dispose(); assert.equal(h.releases, 2);
});

test("a click between native ended and the next render starts replay; a click on a live preview still stops it", () => {
  const h = fixture(), audition = preview(h);
  audition.toggle("congo-releve", previewFrame(10));
  h.context.currentTime = 13.8; h.sources[0].end();
  assert.equal(audition.toggle("congo-releve", previewFrame(13.81)).status, "playing", "no animation-frame race requires two clicks");
  assert.equal(h.sources.length, 2);
  assert.equal(audition.toggle("congo-releve", previewFrame(13.82)).status, "idle");
  assert.equal(h.releases, 2);
  audition.dispose();
});

test("completion of a retired source cannot end a newer preview or a world speaker", () => {
  const h = fixture(), audition = preview(h), world = m.createMimicryAudioV275(h.options);
  world.play(event(), worldFrame());
  audition.toggle("congo-releve", previewFrame(10));
  const retiredEnded = h.sources[1].onended;
  audition.toggle("congo-pirogue", previewFrame(10.1));
  retiredEnded();
  assert.equal(audition.update(previewFrame(10.2)).clipId, "congo-pirogue");
  world.update(worldFrame(10.2));
  assert.equal(world.stats().active, 1);
  assert.equal(h.sources[0].disconnects, 0);
  assert.equal(h.sources[2].disconnects, 0);
  audition.dispose(); world.dispose();
  assert.equal(h.releases, 3);
  assert.ok(h.nodes.filter(node => node !== h.effects).every(node => node.disconnects === 1));
});

test("native cancellation ends preview state even when its presentation deadline has not elapsed", () => {
  const h = fixture(), audition = preview(h);
  audition.toggle("congo-releve", previewFrame(10));
  h.channels[0].stop(); // GameAudio.setPaused stops each owned channel synchronously.
  assert.equal(audition.update(previewFrame(10.1)).status, "idle");
  assert.equal(h.releases, 1);
  assert.equal(audition.update(previewFrame(10.2)).status, "idle");
  assert.equal(h.sources.length, 1);
  audition.dispose();
});

test("an observed audio interruption cancels the recording and cannot resume it after unlock", async () => {
  const h = fixture(), audition = preview(h);
  audition.toggle("congo-releve", previewFrame(10));
  h.channels[0].unlock();
  h.context.state = "suspended";
  assert.equal(audition.update(previewFrame(10.1)).status, "idle");
  assert.equal(h.sources[0].stops.at(-1), 10);
  assert.equal(h.sources[0].disconnects, 1);
  h.context.state = "running"; h.unlocks.forEach(resolve => resolve());
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(audition.update(previewFrame(10.2)).status, "idle");
  assert.equal(h.sources.length, 1);
  assert.equal(audition.toggle("congo-releve", previewFrame(10.3)).status, "playing");
  assert.equal(h.sources.length, 2);
  audition.dispose();
});

test("Yautja receipt survives partial layer endings and ends with the final native source", () => {
  const h = fixture(), vocal = new m.YautjaVocalAudio(h.owner), receipt = vocal.cue("click");
  const layers = [...h.sources];
  for (const source of layers.slice(0, -1)) source.end();
  h.context.currentTime = 10.7;
  assert.ok(receipt.time() > 0, "a delayed layer still owns the receipt");
  layers.at(-1).end();
  assert.equal(receipt.time(), null, "preset duration cannot keep a receipt alive without a source");
  h.context.currentTime = 10.8;
  assert.equal(receipt.time(), null);
  vocal.dispose();
});

test("an ended high-priority vocal no longer blocks a fresh cue, while live layers retain their priority", () => {
  const h = fixture(), vocal = new m.YautjaVocalAudio(h.owner), roar = vocal.cue("roar");
  h.context.currentTime = 10.5;
  assert.equal(vocal.cue("click"), null);
  const layers = [...h.sources];
  h.context.currentTime = 12.04; layers.forEach(source => source.end());
  assert.ok(vocal.cue("click"), "all roar layers ended before the 2.1 s preset boundary");
  assert.equal(roar.time(), null);
  vocal.dispose();
});

test("the native face releases a finished voice without reconstructing the older simulation cue", () => {
  const h = fixture(), vocal = new m.YautjaVocalAudio(h.owner), hunter = {};
  const receipt = vocal.cue("click");
  m.triggerHuntFaceCue(hunter, "click", 0);
  m.attachHuntVocalReceipt(hunter, receipt);
  h.context.currentTime = 10.2;
  assert.equal(m.sampleHuntFace(hunter, { morph: "classic", now: .2 }).cue, "click");
  h.context.currentTime = 10.82; h.sources.forEach(source => source.end());
  assert.equal(m.sampleHuntFace(hunter, { morph: "classic", now: .82 }).cue, "idle");
  m.attachHuntVocalReceipt(hunter, receipt);
  h.context.currentTime = 11;
  const relaxed = m.sampleHuntFace(hunter, { morph: "classic", now: 1 });
  assert.equal(relaxed.cue, "idle"); assert.equal(relaxed.jawOpen, 0);
  vocal.dispose(); m.clearHuntFacePerformance(hunter);
});

test("lost-graph receipts cancel their actual sources without an obsolete receipt silencing its replacement", () => {
  const h = fixture(), vocal = new m.YautjaVocalAudio(h.owner);
  const old = vocal.cue("growl"), previousCount = h.sources.length;
  const current = vocal.cue("roar"), replacementSources = h.sources.slice(previousCount);
  assert.ok(replacementSources.length > 0);
  assert.equal(old.time(), null);
  assert.ok(replacementSources.every(source => source.disconnects === 0));
  h.context.state = "suspended";
  assert.equal(current.time(), null);
  assert.ok(replacementSources.every(source => source.disconnects === 1), "invalid receipt cannot leave suspended sources for a later replay");
  h.context.state = "running";
  assert.equal(current.time(), null);
  assert.ok(vocal.cue("click"), "a fresh explicit cue can use the resumed owner");
  vocal.dispose();
});

test("legacy recorded ports retain the bounded deadline when native liveness is unavailable", () => {
  let stopped = 0;
  const audio = m.createMimicryAudioV275({ createSceneAudio: () => ({ setSpatial() {}, playRecorded: () => true,
    stop() { stopped++; }, dispose() {} }) });
  assert.equal(audio.play(event(), worldFrame()), true);
  audio.update(worldFrame(14)); assert.equal(audio.stats().active, 1);
  audio.update(worldFrame(18)); assert.equal(audio.stats().active, 0);
  assert.equal(stopped, 1);
  audio.dispose();
});
