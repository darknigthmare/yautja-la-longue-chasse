import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import test from "node:test";
import { build } from "esbuild";
import { buildAudioManifest, expectedAudioSlots } from "../scripts/build-audio-manifest.mjs";

const bundle = await build({ stdin: { contents: 'export * from "./app/game/systems/mimicryAudioV275"; export * from "./app/game/systems/mimicryCapturedGoalsV275";',
  resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const M = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const event = (id = "trap-a", serial = 1, clipId = "yautja-click", extra = {}) => ({
  id: `${id}:mimicry:${serial}`, deviceId: id, clipId, serial, playbackSeconds: clipId.startsWith("congo-") ? 8 : clipId === "yautja-roar" ? 2.1 : 1.1,
  x: 120, y: 0, ...extra,
});
const frame = (elapsedSeconds = 10, extra = {}) => ({ elapsedSeconds, listener: { x: 0, y: 0 }, ...extra });
function harness(options = {}) {
  let audioTime = 0;
  const channels = [], factoryCalls = [];
  const make = kind => {
    const channel = { kind, calls: [], spatial: [], stops: 0, disposes: 0, invalid: false,
      setSpatial(gain, pan) { if (options.spatialThrows) throw Error("spatial unavailable"); this.spatial.push({ gain, pan }); },
      playRecorded(id, sample) { this.calls.push({ id, sample }); if (options.playThrows) throw Error("play unavailable"); return options.recordedReady !== false; },
      cue(cue, cueOptions) {
        this.calls.push({ cue, options: cueOptions });
        if (options.playThrows) throw Error("cue unavailable");
        if (options.vocalReady === false) return null;
        const startedAt = audioTime;
        return { cue, startedAt, duration: cue === "roar" ? 2.1 : 1.1, source: "synth",
          time: () => this.invalid || this.stops || this.disposes ? null : audioTime - startedAt };
      },
      stop() { this.stops++; }, dispose() { this.disposes++; },
    };
    channels.push(channel); return channel;
  };
  const factory = kind => {
    factoryCalls.push(kind);
    if (options.factoryThrows) throw Error("factory unavailable");
    return make(kind);
  };
  const audio = M.createMimicryAudioV275({ createSceneAudio: () => factory("recording"), createYautjaVocalAudio: () => factory("vocal") });
  return { audio, channels, factoryCalls, setAudioTime(value) { audioTime = value; } };
}

test("trap speaker attenuation uses its world position, stereo bearing and real cover intersections", () => {
  const spatial = M.mimicrySpatialAudioV275, listener = { x: 0, y: 0 };
  assert.deepEqual(spatial(listener, listener), { gain: .86, pan: 0, lowpassHz: 12000, distance: 0, occlusion: 0 });
  assert.equal(spatial(listener, { x: 24, y: 0 }).gain, .86);
  assert.equal(spatial(listener, { x: 242, y: 0 }).gain, .215);
  assert.equal(spatial(listener, { x: 460, y: 0 }).gain, 0);
  assert.equal(spatial(listener, { x: -120, y: 0 }).pan, -1);
  assert.equal(spatial(listener, { x: 0, y: 120 }).pan, 0);
  const source = { x: 200, y: 0 }, clear = spatial(listener, source);
  const wall = { x: 80, y: -20, width: 20, height: 40, protection: 1 };
  const muffled = spatial(listener, source, [wall]);
  assert.equal(muffled.gain, clear.gain * .35);
  assert.equal(muffled.lowpassHz, 750);
  assert.equal(spatial(listener, source, [{ ...wall, y: 30 }]).gain, clear.gain);
  assert.equal(spatial(listener, source, [{ ...wall, width: NaN }]).gain, clear.gain);
  assert.equal(spatial(listener, { x: Infinity, y: 0 }).gain, 0);
});

test("Yautja mimicry gets a dedicated speaker; the local actor receives no cue or audio receipt", () => {
  const h = harness(), playerReceipt = { cue: "pain", time: () => .2 };
  assert.equal(h.audio.play(event(), frame()), true);
  assert.deepEqual(h.factoryCalls, ["vocal"]);
  assert.deepEqual(h.channels[0].calls[0], { cue: "click", options: {
    maskClosed: false, variant: 0, gain: M.mimicrySpatialAudioV275(frame().listener, event()).gain, pan: 1, lowpassHz: null,
  } });
  assert.equal(h.audio.receipt, undefined, "there is no actor-facing receipt API");
  assert.equal(playerReceipt.time(), .2);
  assert.equal(h.audio.play(event("trap-b", 1, "yautja-roar", { x: -120 }), frame()), true);
  assert.equal(h.channels[1].calls[0].cue, "roar");
  assert.equal(h.channels[1].calls[0].options.pan, -1);
  assert.equal(h.audio.stats().active, 2);
});

test("each Congo capture plays its exact authored inventory sample with intact envelope on the trap bus", () => {
  const h = harness();
  for (const id of ["releve", "pirogue", "guetteur"]) assert.equal(h.audio.play(event(id, 1, `congo-${id}`), frame()), true);
  assert.deepEqual(h.factoryCalls, ["recording", "recording", "recording"]);
  for (const [index, id] of ["releve", "pirogue", "guetteur"].entries()) {
    assert.deepEqual(h.channels[index].calls, [{ id: `mimicry-congo-${id}`, sample: { gain: 1, pan: 0, lowpassHz: 12000, preserveEnvelope: true } }]);
    assert.ok(h.channels[index].spatial[0].gain > 0);
    assert.equal(h.channels[index].spatial[0].pan, 1);
  }
});

test("moving corpse sources update spatial gain and pan; obstacle changes attenuate active voices", () => {
  const h = harness();
  h.audio.play(event(), frame(10, { sources: [{ id: "trap-a", x: 120, y: 0 }] }));
  h.audio.update(frame(10.2, { sources: [{ id: "trap-a", x: -120, y: 0 }] }));
  assert.equal(h.channels[0].spatial.at(-1).pan, -1);
  const clear = h.channels[0].spatial.at(-1).gain;
  h.audio.update(frame(10.3, { sources: [{ id: "trap-a", x: -120, y: 0 }],
    obstacles: [{ x: -80, y: -10, width: 20, height: 20, protection: 1 }] }));
  assert.equal(h.channels[0].spatial.at(-1).gain, clear * .35);
  h.audio.update(frame(10.4, { sources: [] }));
  assert.equal(h.audio.stats().active, 0);
  assert.equal(h.channels[0].stops, 1);
  assert.equal(h.channels[0].disposes, 1);
  assert.equal(h.audio.play(event(), frame(10.5)), false, "removal cannot replay a consumed serial");
});

test("one serial plays once, a later pulse replaces its channel, and distinct devices remain independent", () => {
  const h = harness();
  assert.equal(h.audio.play(event(), frame()), true);
  assert.equal(h.audio.play(event(), frame()), false);
  assert.equal(h.audio.play(event("trap-b"), frame()), true);
  assert.equal(h.audio.play(event("trap-a", 2, "yautja-roar"), frame(10.1)), true);
  assert.equal(h.channels[0].disposes, 1);
  assert.equal(h.channels[1].disposes, 0);
  assert.equal(h.audio.stats().active, 2);
  assert.equal(h.audio.play(event("trap-a", 1), frame(10.2)), false);
  assert.equal(h.channels.length, 3);
});

test("pause, death, hidden pages, invalid time and backwards simulation clocks stop without replay", () => {
  for (const blocked of [frame(10.1, { paused: true }), frame(10.1, { alive: false }), frame(10.1, { hidden: true }), frame(NaN), frame(9)]) {
    const h = harness(); h.audio.play(event(), frame()); h.audio.update(blocked);
    assert.equal(h.channels[0].stops, 1);
    assert.equal(h.channels[0].disposes, 1);
    assert.equal(h.audio.play(event(), frame(10.2)), false);
    assert.equal(h.audio.play(event("trap-a", 2), frame(10.3)), true);
    h.audio.stop(); h.audio.stop();
    assert.equal(h.channels[1].disposes, 1);
    assert.equal(h.audio.play(event("trap-a", 2), frame(10.4)), false);
  }
});

test("events emitted while blocked or out of range are consumed and cannot wait for later audibility", () => {
  for (const blocked of [frame(10, { paused: true }), frame(10, { alive: false }), frame(10, { hidden: true }), frame(10, { listener: { x: -1000, y: 0 } }), frame(10, { sources: [] })]) {
    const h = harness();
    assert.equal(h.audio.play(event(), blocked), false);
    assert.equal(h.audio.play(event(), frame(10.1)), false);
    assert.equal(h.factoryCalls.length, 0);
    assert.equal(h.audio.play(event("trap-a", 2), frame(10.2)), true);
  }
  const h = harness(); h.audio.play(event(), frame());
  h.audio.update(frame(10.1, { listener: { x: -1000, y: 0 } }));
  assert.equal(h.audio.stats().active, 0);
  assert.equal(h.audio.play(event(), frame(10.2)), false);
});

test("unavailable native recordings stay silent; there is no substitute or deferred unlock replay", () => {
  for (const options of [{ recordedReady: false }, { vocalReady: false }]) {
    const h = harness(options), e = event("trap-a", 1, options.recordedReady === false ? "congo-releve" : "yautja-click");
    assert.equal(h.audio.play(e, frame()), false);
    assert.equal(h.channels[0].stops, 1); assert.equal(h.channels[0].disposes, 1);
    options.recordedReady = true; options.vocalReady = true;
    assert.equal(h.audio.play(e, frame(10.1)), false);
    assert.equal(h.factoryCalls.length, 1);
    assert.equal(h.audio.play({ ...e, serial: 2 }, frame(10.2)), true);
  }
  const absent = M.createMimicryAudioV275({});
  assert.equal(absent.play(event(), frame()), false);
  assert.equal(absent.play(event("human", 1, "congo-pirogue"), frame()), false);
});

test("the actual vocal receipt and bounded simulation window release finished speakers", () => {
  const h = harness(); h.audio.play(event(), frame());
  h.setAudioTime(1.2); h.audio.update(frame(10.5));
  assert.equal(h.channels[0].disposes, 1, "actual voice ending wins over slow simulation time");
  h.audio.play(event("human", 1, "congo-releve"), frame(11));
  h.audio.update(frame(19)); assert.equal(h.channels[1].disposes, 1);
  h.audio.play(event("trap-a", 2), frame(20));
  h.channels[2].invalid = true; h.audio.update(frame(20.1));
  assert.equal(h.channels[2].disposes, 1, "shared owner pause invalidates a vocal receipt");
});

test("channel failures are contained and every allocated speaker is released", () => {
  for (const options of [{ factoryThrows: true }, { playThrows: true }, { spatialThrows: true }]) {
    const h = harness(options);
    assert.equal(h.audio.play(event("trap-a", 1, "congo-releve"), frame()), false);
    assert.equal(h.audio.stats().active, 0);
    assert.ok(h.audio.stats().failures > 0);
    for (const channel of h.channels) { assert.equal(channel.stops, 1); assert.equal(channel.disposes, 1); }
  }
});

test("twelve concurrent speakers bound resources and suppressed overflow emissions never replay", () => {
  const h = harness();
  for (let i = 0; i < 12; i++) assert.equal(h.audio.play(event(`trap-${i}`), frame()), true);
  assert.equal(h.audio.play(event("overflow"), frame()), false);
  assert.equal(h.channels.length, 12);
  h.audio.stop();
  assert.equal(h.audio.play(event("overflow"), frame(10.1)), false);
  assert.equal(h.audio.play(event("overflow", 2), frame(10.2)), true);
  h.audio.dispose(); h.audio.dispose();
  assert.equal(h.audio.stats().disposed, true);
  assert.equal(h.audio.stats().active, 0);
  assert.equal(h.audio.play(event("after-dispose"), frame(11)), false);
  for (const channel of h.channels) assert.equal(channel.disposes, 1);
});

test("bounded consumed-device memory never evicts an old serial to replay it", () => {
  const h = harness(), inaudible = frame(10, { listener: { x: -1000, y: 0 } });
  for (let i = 0; i < M.MIMICRY_AUDIO_LIMITS_V275.rememberedDevices; i++) h.audio.play(event(`old-${i}`), inaudible);
  assert.equal(h.audio.stats().rememberedDevices, 4096);
  assert.equal(h.audio.play(event("new-overflow"), frame(10.1)), false);
  assert.equal(h.audio.play(event("old-0"), frame(10.2)), false);
  assert.equal(h.audio.play(event("old-0", 2), frame(10.3)), true);
  assert.equal(h.audio.stats().rememberedDevices, 4096);
});

test("malformed events do not allocate audio, fetch URLs or manufacture a voice", () => {
  const h = harness();
  for (const invalid of [null, {}, event("constructor"), event("bad", 0), event("bad", 1.5), event("bad", 1025),
    event("unknown", 1, "http://example.test/a.mp3"), event("nan", 1, "yautja-click", { x: NaN }),
    event("long", 1, "congo-releve", { playbackSeconds: Infinity })]) assert.equal(h.audio.play(invalid, frame()), false);
  assert.equal(h.channels.length, 0);
});

test("Congo captures are read only from the matching active, last and archived contract", () => {
  const visit = (contractId, completed) => ({ contractId, view: { completed } });
  assert.deepEqual(M.mimicryCapturedGoalsV275({ active: visit("T-CT-07A", ["radios-a"]), last: null, archives: {} }), ["radios-a"]);
  assert.deepEqual(M.mimicryCapturedGoalsV275({ active: visit("another", ["radios-a"]), last: visit("T-CT-07A", ["radios-b"]), archives: {} }), ["radios-b"]);
  const field = { active: visit("T-CT-07A", ["radios-b", "other", "radios-b"]), last: visit("T-CT-07A", ["radios-a"]),
    archives: { "T-CT-07A": { completed: ["radios-a", "radios-b"] } } };
  const previous = structuredClone(field);
  assert.deepEqual(M.mimicryCapturedGoalsV275(field), ["radios-a", "radios-b"]);
  assert.deepEqual(field, previous, "selector never grants or mutates journal progress");
  assert.deepEqual(M.mimicryCapturedGoalsV275({ active: visit("other", ["radios-a", "radios-b"]), archives: { other: { completed: ["radios-a", "radios-b"] } } }), []);
  assert.deepEqual(M.mimicryCapturedGoalsV275({ archives: { "T-CT-07A": { completed: ["radios-b"] } } }), ["radios-b"]);
});

test("malformed and inherited journal data cannot unlock Congo recordings", () => {
  for (const malformed of [null, undefined, 7, [], { active: { contractId: "T-CT-07A", view: { completed: "radios-a" } } },
    { completed: ["radios-a", "radios-b"] }, Object.create({ archives: { "T-CT-07A": { completed: ["radios-a"] } } }),
    { archives: Object.create({ "T-CT-07A": { completed: ["radios-a"] } }) }]) assert.deepEqual(M.mimicryCapturedGoalsV275(malformed), []);
});

test("the three trap recordings are byte-identical to native Congo source blobs and remain declared manifest slots", async () => {
  const blobs = { releve: "2116a0f537de2c48d047ff00f998e8d4e40bbcde", pirogue: "fce9c337b8a46132ed9320f5b22f0ddc2b3ab1ba", guetteur: "9eac471c063cdbd31f1698c7e38f09605da23d0f" };
  const slots = (await expectedAudioSlots()).filter(slot => slot.id.startsWith("mimicry-congo-"));
  assert.equal(slots.length, 3);
  const { manifest: generated } = await buildAudioManifest({ slots, write: false });
  const actual = JSON.parse(await fs.readFile("public/audio/manifest.json", "utf8"));
  for (const [voice, blob] of Object.entries(blobs)) {
    const data = await fs.readFile(`public/audio/sfx/mimicry-congo-${voice}/${voice}-voix.mp3`);
    assert.equal(createHash("sha1").update(`blob ${data.length}\0`).update(data).digest("hex"), blob,
      "exact source public/game/interface/v212/terre-voix/*-voix.mp3 at base 290284a");
    const expected = generated.entries.find(entry => entry.id === `mimicry-congo-${voice}`);
    assert.equal(expected.sources.length, 1);
    assert.deepEqual(actual.entries.find(entry => entry.id === expected.id), expected);
    assert.equal(expected.sources[0].sha256, createHash("sha256").update(data).digest("hex"));
  }
});
