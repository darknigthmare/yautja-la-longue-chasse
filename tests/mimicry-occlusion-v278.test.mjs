import assert from "node:assert/strict";
import test from "node:test";
import { build, stop } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/mimicryAudioV275';
  export * from './app/game/systems/sceneAudio';
  export * from './app/game/systems/yautjaVocalAudio';`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
stop();

/** Record the actual production Web Audio routing and parameter scheduling. */
function fixture({ recordedVocal = false, sampleRate = 48_000, stereo = true } = {}) {
  const nodes = [], sources = [], channels = [];
  const parameter = initial => ({ value: initial, calls: [],
    setValueAtTime(value, at) { this.calls.push({ type: "set", value, at }); this.value = value; },
    linearRampToValueAtTime(value, at) { this.calls.push({ type: "linear", value, at }); this.value = value; },
    exponentialRampToValueAtTime(value, at) { this.calls.push({ type: "exponential", value, at }); this.value = value; },
    cancelScheduledValues(at) { this.calls.push({ type: "cancel", at }); },
  });
  const node = kind => {
    const result = { kind, connections: [], disconnects: 0,
      connect(target) { this.connections.push(target); return target; },
      disconnect() { this.disconnects++; this.connections.length = 0; },
    };
    nodes.push(result); return result;
  };
  const source = kind => {
    const result = Object.assign(node(kind), { starts: [], stops: [], onended: null,
      start(...args) { this.starts.push(args); }, stop(at) { this.stops.push(at); },
      end() { this.onended?.(); },
    });
    sources.push(result); return result;
  };
  const context = { currentTime: 10, sampleRate,
    createGain: () => Object.assign(node("gain"), { gain: parameter(1) }),
    createStereoPanner: () => Object.assign(node("panner"), { pan: parameter(0) }),
    createBiquadFilter: () => Object.assign(node("filter"), { frequency: parameter(350), Q: parameter(1) }),
    createBufferSource: () => Object.assign(source("buffer"), { buffer: null, loop: false }),
    createOscillator: () => Object.assign(source("oscillator"), { frequency: parameter(440) }),
    createBuffer: (channels, length, rate) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) }),
  };
  if (!stereo) delete context.createStereoPanner;
  const effects = context.createGain(), graph = { context, effects };
  const owner = { graph: () => graph, unlock: async () => {},
    sample: id => id.startsWith("mimicry-congo-") ? { duration: 8 } :
      recordedVocal && id === "yautja-roar-01" ? { duration: 2.1 } : null };
  const factory = Kind => { const channel = new Kind(owner); channels.push(channel); return channel; };
  const audio = m.createMimicryAudioV275({ createSceneAudio: () => factory(m.GameSceneAudio),
    createYautjaVocalAudio: () => factory(m.YautjaVocalAudio) });
  const busFilters = () => nodes.filter(node => node.kind === "filter" && node.connections.some(next =>
    next === effects || next.kind === "panner" && next.connections[0] === effects));
  return { audio, owner, context, effects, nodes, sources, channels, busFilters };
}
const wall = { x: 70, y: -30, width: 20, height: 60, protection: 1 };
const event = (id = "decoy", clipId = "congo-releve", serial = 1) => ({ id: `${id}:${serial}`, deviceId: id,
  clipId, serial, playbackSeconds: clipId.startsWith("congo") ? 8 : 2.1, x: 160, y: 0 });
const frame = (elapsedSeconds = 10, extra = {}) => ({ elapsedSeconds, listener: { x: 0, y: 0 },
  sources: [{ id: "decoy", x: 160, y: 0 }], obstacles: [], ...extra });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} should equal ${expected}`);

test("recorded mimicry follows a moving corpse and changed cover without restarting its recording", () => {
  const h = fixture();
  assert.equal(h.audio.play(event(), frame(10, { obstacles: [wall] })), true);
  assert.equal(h.busFilters().length, 1, "one owned dynamic filter is connected to the effects bus");
  const filter = h.busFilters()[0], source = h.sources[0];
  assert.equal(filter.type, "lowpass");
  assert.equal(filter.frequency.value, 750);
  const originalStops = [...source.stops], originalNodes = h.nodes.length;
  h.context.currentTime = 10.1;
  h.audio.update(frame(10.1, { sources: [{ id: "decoy", x: -160, y: 0 }], obstacles: [wall] }));
  assert.equal(filter.frequency.value, 24_000, "moving the corpse to the clear side bypasses the obstruction at Nyquist");
  assert.equal(filter.frequency.calls.at(-1).type, "linear");
  assert.equal(filter.frequency.calls.at(-1).value, 24_000);
  near(filter.frequency.calls.at(-1).at, 10.13);
  assert.equal(filter.connections[0].pan.value, -1);
  h.context.currentTime = 10.2;
  h.audio.update(frame(10.2, { obstacles: [wall] }));
  assert.equal(filter.frequency.value, 750);
  h.context.currentTime = 10.3;
  h.audio.update(frame(10.3));
  assert.equal(filter.frequency.value, 24_000, "destroying/removing the cover opens the same voice");
  assert.equal(h.nodes.length, originalNodes);
  assert.equal(h.channels.length, 1);
  assert.equal(h.sources.length, 1);
  assert.deepEqual(source.starts, [[10]]);
  assert.deepEqual(source.stops, originalStops);
  h.audio.dispose();
});

test("synthesized and recorded Yautja mimicry share dynamic occlusion while authored layers stay intact", () => {
  for (const recordedVocal of [false, true]) {
    const h = fixture({ recordedVocal });
    assert.equal(h.audio.play(event("decoy", "yautja-roar"), frame()), true);
    assert.equal(h.busFilters().length, 1);
    const filter = h.busFilters()[0];
    const authoredFilters = h.nodes.filter(node => node.kind === "filter" && node !== filter)
      .map(node => ({ node, frequency: node.frequency.value, calls: [...node.frequency.calls] }));
    const starts = h.sources.map(source => [...source.starts]);
    h.context.currentTime = 10.2;
    h.audio.update(frame(10.2, { obstacles: [wall] }));
    assert.equal(filter.frequency.value, 750);
    for (const authored of authoredFilters) {
      assert.equal(authored.node.frequency.value, authored.frequency);
      assert.deepEqual(authored.node.frequency.calls, authored.calls);
    }
    h.context.currentTime = 10.4;
    h.audio.update(frame(10.4, { listener: { x: 150, y: 0 }, obstacles: [wall] }));
    assert.equal(filter.frequency.value, 24_000, "the listener crossed the wall");
    assert.deepEqual(h.sources.map(source => source.starts), starts);
    assert.equal(h.audio.stats().started, 1);
    assert.equal(h.audio.stats().active, 1);
    h.audio.dispose();
  }
});

test("independent speakers retain their own filters and removing one cannot release or replay another", () => {
  const h = fixture(), sources = [{ id: "decoy", x: 160, y: 0 }, { id: "other", x: -160, y: 0 }];
  h.audio.play(event(), frame(10, { sources, obstacles: [wall] }));
  h.audio.play(event("other", "congo-pirogue"), frame(10, { sources, obstacles: [wall] }));
  assert.equal(h.busFilters().length, 2);
  const [blocked, clear] = h.busFilters();
  assert.equal(blocked.frequency.value, 750);
  assert.equal(clear.frequency.value, 24_000);
  h.audio.update(frame(10.2, { sources: [sources[1]], obstacles: [wall] }));
  assert.equal(blocked.disconnects, 1);
  assert.equal(clear.disconnects, 0);
  assert.equal(h.audio.stats().active, 1);
  assert.equal(h.audio.play(event(), frame(10.3, { sources })), false);
  assert.equal(h.channels.length, 2);
  assert.equal(h.effects.gain.value, 1, "the master effects bus stays untouched");
  h.audio.dispose();
  assert.equal(clear.disconnects, 1);
});

test("pause and disposal release every owned filter exactly once and never replay a consumed emission", () => {
  for (const terminate of ["paused", "hidden", "dead", "dispose"]) {
    const h = fixture(); h.audio.play(event("decoy", "yautja-roar"), frame());
    assert.equal(h.busFilters().length, 1);
    if (terminate === "dispose") h.audio.dispose();
    else h.audio.update(frame(10.2, { paused: terminate === "paused", hidden: terminate === "hidden", alive: terminate !== "dead" }));
    assert.equal(h.audio.stats().active, 0);
    assert.equal(h.audio.play(event("decoy", "yautja-roar"), frame(10.3)), false);
    h.audio.dispose(); h.audio.dispose();
    assert.ok(h.nodes.filter(node => node !== h.effects).every(node => node.disconnects === 1), terminate);
    assert.equal(h.effects.disconnects, 0);
  }
});

test("optional filtering uses one bounded live bus, supports mono contexts and respects Nyquist", () => {
  for (const stereo of [true, false]) {
    const h = fixture({ stereo, sampleRate: 16_000 }), channel = new m.GameSceneAudio(h.owner);
    channel.setSpatial(.6, -.2);
    channel.playRecorded("mimicry-congo-releve", { gain: 1, pan: 0, lowpassHz: 7_000, preserveEnvelope: true });
    assert.equal(h.busFilters().length, 0, "legacy spatial buses have no optional filter");
    channel.setSpatial(.6, -.2, 12_000);
    assert.equal(h.busFilters().length, 1);
    const filter = h.busFilters()[0], count = h.nodes.length;
    assert.equal(filter.frequency.value, 8_000);
    channel.setSpatial(.6, -.2, 750);
    assert.equal(filter.frequency.value, 750);
    channel.setSpatial(.4, .3);
    assert.equal(filter.frequency.value, 750, "a gain/pan-only update retains this channel's chosen filter");
    channel.setSpatial(.4, .3, -100);
    assert.equal(filter.frequency.value, 40);
    channel.setSpatial(.4, .3, Infinity);
    assert.equal(filter.frequency.value, 8_000);
    channel.setSpatial(.4, .3, null);
    assert.equal(filter.frequency.value, 8_000, "explicit bypass reaches this context's Nyquist");
    assert.equal(h.nodes.length, count);
    for (const call of filter.frequency.calls) if ("value" in call) assert.ok(call.value >= 40 && call.value <= 8_000);
    channel.stop(); channel.dispose();
    assert.equal(filter.disconnects, 1);
  }
});

test("two-argument spatial callers keep their original routing and authored sample filter", () => {
  const h = fixture(), channel = new m.GameSceneAudio(h.owner);
  channel.setSpatial(.5, -.2);
  channel.playRecorded("mimicry-congo-releve", { gain: 1, pan: 0, lowpassHz: 1_050, preserveEnvelope: true });
  const fixed = h.nodes.filter(node => node.kind === "filter");
  assert.equal(fixed.length, 1);
  assert.equal(fixed[0].frequency.value, 1_050);
  assert.equal(h.busFilters().length, 0);
  const count = h.nodes.length;
  channel.setSpatial(.3, .7);
  assert.equal(h.nodes.length, count);
  assert.equal(fixed[0].frequency.calls.length, 0);
  near(h.sources[0].starts[0][0], 10);
  channel.dispose();
});
