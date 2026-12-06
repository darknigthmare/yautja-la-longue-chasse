import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { GameAudio } from "../app/game/sound.ts";

/* Homeworld city ambience: a procedural voice routed through the music bus
 * (so master volume, music volume and pause apply), selected on the homeworld
 * screen. Uses a recording fake AudioContext; no browser audio is played. */
function fakeContext() {
  const made = { sources: [], buffers: [], filters: [], connections: [] };
  const param = value => ({ value, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = kind => ({ kind, connect(target) { made.connections.push([kind, target.kind ?? "param"]); }, disconnect() {} });
  const context = {
    sampleRate: 8_000, currentTime: 0,
    createGain: () => ({ ...node("gain"), gain: param(1) }),
    createBiquadFilter: () => { const f = { ...node("filter"), type: "", frequency: param(0), Q: param(0) }; made.filters.push(f); return f; },
    createOscillator: () => { const o = { ...node("oscillator"), type: "", frequency: param(0), start() {}, stop() {} }; made.sources.push(o); return o; },
    createBufferSource: () => { const s = { ...node("buffer-source"), buffer: null, loop: false, start() {}, stop() {} }; made.sources.push(s); return s; },
    createBuffer: (_channels, length, sampleRate) => { const data = new Float32Array(length); const b = { length, sampleRate, duration: length / sampleRate, getChannelData: () => data }; made.buffers.push(b); return b; },
  };
  return { context, made };
}

test("homeworld-city builds a looping procedural voice on the music bus with wind, murmur and forge strikes", () => {
  // Arrange
  const audio = new GameAudio();
  const { context, made } = fakeContext();
  const music = { kind: "music-bus" };
  audio.context = context;
  audio.music = music;
  // Act
  const voice = audio.createAmbienceVoice("homeworld-city", 0, 0.5);
  // Assert
  assert.equal(voice.biome, "homeworld-city");
  assert.ok(made.connections.some(([from, to]) => from === "gain" && to === "music-bus"), "voice gain feeds the music bus");
  const loops = made.sources.filter(s => s.kind === "buffer-source");
  assert.ok(loops.length >= 5 && loops.every(s => s.loop), "wind, three murmur bands and the forge loop");
  assert.ok(made.filters.some(f => f.type === "lowpass" && f.frequency.value < 500), "low wind");
  assert.equal(made.filters.filter(f => f.type === "bandpass").length, 3, "three murmur bands");
  const forge = made.buffers.find(b => Math.abs(b.duration - 9.7) < 0.01);
  assert.ok(forge, "forge strike loop");
  const samples = forge.getChannelData(0);
  const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(peak > 0.1 && peak < 1, `strikes audible and unclipped (${peak})`);
  assert.equal(Math.abs(samples[Math.floor(3 * 8_000)]) < 1e-3, true, "silence between strike groups");
});

test("the homeworld screen selects the homeworld-city ambience", () => {
  const source = readFileSync(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
  assert.match(source, /screen === "homeworld" \? "homeworld-city"/);
});
