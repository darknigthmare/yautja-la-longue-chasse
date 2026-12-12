import assert from "node:assert/strict";
import test from "node:test";
import { build, stop } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesAudioEngineV1';
  export * from './app/game/sound';
  export { default as ambient } from './app/game/data/islesAmbientV1.json';`,
  resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text + "\n//# sourceURL=isles-audio-continuity-native-bundle.mjs").toString("base64"));
stop();
const turn = () => new Promise(resolve => setImmediate(resolve));
const mix = { masterVolume: .8, musicVolume: .65, effectsVolume: .85 };
const frame = (overrides = {}) => ({ seconds: 10, yaw: 0, surround: { water: .4, forest: .8, built: .2 },
  weather: "pluie", night: .3, altitude: 20, underground: false, biome: "jungle", alert: 0, boss: false,
  hunter: { x: 0, z: 0, moving: false, running: false, grounded: true },
  vehicles: [{ x: 5, z: 0 }], helicopters: [{ x: -8, z: 0 }], ...overrides });

// The production Isles engine owns the production GameAudio/scene channels.
// Only the browser's nodes/transport and the optional empty recording inventory
// are supplied by this fixture; loop, pause, mix and routing policies are real.
function graph() {
  const nodes = [], sources = [];
  const parameter = value => ({ value,
    setValueAtTime(value) { this.value = value; }, linearRampToValueAtTime(value) { this.value = value; },
    exponentialRampToValueAtTime(value) { assert.ok(value > 0); this.value = value; }, cancelScheduledValues() {},
  });
  const node = kind => {
    const n = { kind, connections: [], disconnects: 0,
      connect(target) { this.connections.push(target); return target; }, disconnect() { this.connections = []; this.disconnects++; } };
    nodes.push(n); return n;
  };
  const source = kind => {
    const listeners = new Map();
    const n = Object.assign(node(kind), { starts: [], stops: [], onended: null,
      start(...args) { this.starts.push(args); }, stop(at) { this.stops.push(at); },
      addEventListener(event, callback) { listeners.set(event, callback); },
      end() { this.onended?.(); listeners.get("ended")?.(); } });
    sources.push(n); return n;
  };
  const context = { currentTime: 10, sampleRate: 8_000, state: "running", destination: node("destination"),
    createGain: () => Object.assign(node("gain"), { gain: parameter(1) }),
    createBiquadFilter: () => Object.assign(node("filter"), { frequency: parameter(350), Q: parameter(1) }),
    createStereoPanner: () => Object.assign(node("panner"), { pan: parameter(0) }),
    createBufferSource: () => Object.assign(source("buffer"), { buffer: null, loop: false }),
    createOscillator: () => Object.assign(source("oscillator"), { frequency: parameter(440) }),
    createBuffer: (count, frames, rate) => ({ duration: frames / rate, getChannelData: () => new Float32Array(frames) }),
    suspend() { this.state = "suspended"; return Promise.resolve(); },
    resume() { this.state = "running"; return Promise.resolve(); },
    close() { this.state = "closed"; return Promise.resolve(); },
  };
  return { context, nodes, sources };
}
function fixture({ locked = false, settings = mix } = {}) {
  const h = graph(), engine = new m.IslesAudioV1(m.ambient.audio, settings), audio = engine.audio;
  audio.fileAudio.manifest = { schemaVersion: 1, version: "empty-test-inventory", entries: [] };
  audio.fileAudio.manifestPromise = Promise.resolve();
  const install = () => {
    audio.context = h.context; audio.master = h.context.createGain();
    audio.music = h.context.createGain(); audio.effects = h.context.createGain(); audio.unlocked = true;
    audio.music.connect(audio.master); audio.effects.connect(audio.master); audio.master.connect(h.context.destination);
    engine.setMix(settings);
  };
  if (!locked) install();
  return { ...h, engine, audio, install, channels: () => [...engine.voices.entries()],
    live: name => [...engine.voices.get(name).voices].map(voice => voice.source),
    transport: () => audio.transportTransition };
}
function route(source) {
  const reached = new Set(), visit = node => { if (reached.has(node)) return; reached.add(node); node.connections.forEach(visit); };
  visit(source); return [...reached];
}

test("the unchanged Isles scene restores each persistent bed after the native pause/resume transport", async () => {
  const h = fixture();
  try {
    h.engine.update(frame()); await turn();
    const active = h.channels().filter(([, channel]) => channel.isPlaying()).map(([name]) => name);
    assert.ok(active.includes("wind") && active.includes("rotor") && active.includes("pad"));
    const old = active.flatMap(name => h.live(name));
    h.engine.setPaused(true); await h.transport();
    assert.equal(h.context.state, "suspended");
    assert.ok(old.every(source => source.disconnects === 1));
    h.engine.setPaused(false); await h.transport(); h.engine.update(frame());
    for (const name of active) assert.ok(h.live(name).length > 0, `${name} must return without a weather/gain/context change`);
    const count = h.sources.length;
    for (let n = 0; n < 100; n++) h.engine.update(frame());
    assert.equal(h.sources.length, count, "steady frames do not duplicate any restored loop");
    assert.ok(old.every(source => source.starts.length === 1), "retired sources cannot be restarted");
  } finally { h.engine.dispose(); }
});

test("the first successful user unlock starts the existing scene after its pre-gesture request was refused", async () => {
  const h = fixture({ locked: true });
  try {
    h.engine.update(frame()); await turn();
    assert.equal(h.sources.length, 0);
    h.install(); h.engine.gesture(); await turn(); h.engine.update(frame());
    assert.ok(h.live("wind").length > 0 && h.live("pad").length > 0 && h.live("rotor").length > 0,
      "cached pre-gesture keys cannot suppress native sources after unlock");
  } finally { h.engine.dispose(); }
});

test("pause ignores environment/one-shot updates and cannot defer a burst, alarm or footstep into resume", async () => {
  const h = fixture();
  try {
    h.engine.update(frame({ alert: 2 })); await turn();
    const before = h.engine.report();
    h.engine.setPaused(true); await h.transport();
    const sources = h.sources.length;
    h.engine.cue("plasma");
    h.engine.update(frame({ seconds: 50, alert: 3, hunter: { x: 100, z: 0, moving: true, grounded: true } }));
    assert.equal(h.sources.length, sources);
    assert.deepEqual(h.engine.report().counts, before.counts, "paused input is not consumed as audible gameplay");
    h.engine.setPaused(false); await h.transport(); h.engine.update(frame({ alert: 2 }));
    assert.equal(h.engine.report().counts["sfx:plasma"], undefined);
    assert.equal(h.engine.report().counts.footstep, undefined);
    assert.equal(h.engine.report().counts["sfx:enemy-alert"], before.counts["sfx:enemy-alert"]);
    assert.equal(h.engine.report().counts.pulse, before.counts.pulse, "the already consumed beat is not replayed");
  } finally { h.engine.dispose(); }
});

test("the real engine and rotor panners follow the listener and nearest source without restarting their loops", () => {
  const h = fixture();
  try {
    h.engine.update(frame());
    const engine = h.live("engine"), rotor = h.live("rotor");
    const pans = sources => [...new Set(sources.flatMap(source => route(source).filter(node => node.kind === "panner")))];
    assert.equal(pans(engine).length, 1, "all engine layers share one actual spatial output");
    assert.equal(pans(rotor).length, 1, "all rotor layers share one actual spatial output");
    assert.equal(pans(engine)[0].pan.value, 1); assert.equal(pans(rotor)[0].pan.value, -1);
    h.engine.update(frame({ yaw: Math.PI }));
    assert.equal(pans(engine)[0].pan.value, -1); assert.equal(pans(rotor)[0].pan.value, 1);
    h.engine.update(frame({ vehicles: [{ x: -5, z: 0 }], helicopters: [{ x: 8, z: 0 }] }));
    assert.equal(pans(engine)[0].pan.value, -1); assert.equal(pans(rotor)[0].pan.value, 1);
    assert.deepEqual(h.live("engine"), engine); assert.deepEqual(h.live("rotor"), rotor);
    h.engine.update(frame({ vehicles: [], helicopters: [] }));
    assert.equal(h.live("engine").length, 0); assert.equal(h.live("rotor").length, 0);
    assert.ok([...engine, ...rotor].every(source => source.disconnects === 1));
  } finally { h.engine.dispose(); }
});

test("synthesized Isles music and beats follow the music bus while effects remain independently muted", () => {
  const h = fixture({ settings: { ...mix, effectsVolume: 0, musicVolume: .7 } });
  try {
    h.engine.update(frame({ alert: 2 }));
    const pad = h.live("pad");
    assert.ok(pad.length > 0);
    for (const source of pad) {
      assert.ok(route(source).includes(h.audio.music), "pad reaches the saved music volume");
      assert.ok(!route(source).includes(h.audio.effects), "zero SFX volume cannot erase the music");
    }
    const beats = h.sources.filter(source => source.frequency?.value === 40 && source.stops.length > 0);
    assert.ok(beats.some(source => route(source).includes(h.audio.music)), "combat pulse uses the same music bus");
    assert.equal(h.audio.music.gain.value, .7); assert.equal(h.audio.effects.gain.value, 0);
    const count = h.sources.length;
    h.engine.setMix({ ...mix, effectsVolume: .6, musicVolume: 0 }); h.engine.update(frame({ alert: 2 }));
    assert.equal(h.audio.music.gain.value, 0); assert.equal(h.audio.effects.gain.value, .6);
    assert.equal(h.sources.length, count, "volume changes use the buses instead of rebuilding music");
  } finally { h.engine.dispose(); }
});

test("scene channel bus selection preserves the default effects route, shared pause and disposal ownership", async () => {
  const h = fixture();
  try {
    const effects = h.audio.createSceneAudio(), music = h.audio.createSceneAudio({ bus: "music" });
    effects.loop("fx", { tones: [{ frequency: 120 }] }); music.loop("score", { tones: [{ frequency: 60 }] });
    const fxSource = [...effects.voices][0].source, musicSource = [...music.voices][0].source;
    assert.ok(route(fxSource).includes(h.audio.effects)); assert.ok(!route(fxSource).includes(h.audio.music));
    assert.ok(route(musicSource).includes(h.audio.music)); assert.ok(!route(musicSource).includes(h.audio.effects));
    h.audio.setPaused(true); await h.transport();
    assert.equal(fxSource.disconnects, 1); assert.equal(musicSource.disconnects, 1);
    h.engine.dispose();
    assert.equal(h.audio.sceneVoices.size, 0);
    assert.equal(music.play({ tones: [{ frequency: 90 }] }), false);
  } finally { h.engine.dispose(); }
});

test("a pause/dispose while unlock is pending cannot bring an obsolete loop back", async () => {
  const h = fixture({ locked: true });
  h.engine.update(frame());
  h.engine.setPaused(true); h.engine.dispose();
  await turn();
  assert.equal(h.sources.length, 0);
  assert.equal(h.audio.sceneVoices.size, 0);
});
