import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test, { after } from "node:test";
import { build } from "vite";

const directory = await mkdtemp(join(tmpdir(), "yautja-mimicry-v275-"));
await build({ configFile: false, publicDir: false, logLevel: "silent", build: {
  outDir: directory, emptyOutDir: true,
  ssr: resolve("app/game/systems/mimicryTrapsV275.ts"),
  rollupOptions: { output: { entryFileNames: "mimicry.mjs" } },
} });
const core = await import(pathToFileURL(join(directory, "mimicry.mjs")).href);
after(() => rm(directory, { recursive: true, force: true }));

function create(overrides = {}) {
  const result = core.createMimicryTrapV275({ id: "device-1", ownerId: "hunter", kind: "audio-decoy",
    origin: { x: 100, y: 200 }, destination: { x: 340, y: 300 }, facing: 1, elapsedSeconds: 0,
    placement: "ground", configuration: { clipId: "yautja-click", trigger: "proximity" }, ...overrides });
  assert.equal(result.ok, true, result.failure);
  return result.trap;
}
const target = (id = "prey", overrides = {}) => ({ id, kind: "human", x: 340, y: 300,
  alive: true, speed: 0, trapResistance: .2, ...overrides });
function step(trap, delta, overrides = {}) {
  return core.stepMimicryTrapV275(trap, { deltaSeconds: delta,
    elapsedSeconds: trap.mimicryV275.lastSteppedAtSeconds + delta, targets: [], ...overrides });
}

test("only captured Congo voices are offered; preset choice stays valid with no voice archive", () => {
  assert.deepEqual(core.availableMimicryClipsV275([]).map(clip => clip.id), ["yautja-click", "yautja-roar"]);
  assert.deepEqual(core.availableMimicryClipsV275(["radios-a"]).map(clip => clip.id),
    ["yautja-click", "yautja-roar", "congo-releve"]);
  assert.equal(core.availableMimicryClipsV275(["radios-a", "radios-b"]).length, 5);
  assert.equal(core.mimicryClipV275("../../outside.mp3"), null);
  assert.equal(core.normalizeMimicryConfigurationV275({ clipId: "congo-releve", trigger: "repeat" }).clipId, "yautja-click");
  assert.equal(core.normalizeMimicryConfigurationV275({ clipId: "congo-releve", trigger: "repeat" }, ["congo-releve"]).clipId, "congo-releve");
});

test("unavailable clips and the device cap are rejected before inventory is charged", () => {
  const input = { id: "device", ownerId: "hunter", kind: "audio-decoy", origin: { x: 0, y: 0 },
    destination: { x: 20, y: 0 }, facing: 1, elapsedSeconds: 0, placement: "ground",
    configuration: { clipId: "congo-releve", trigger: "proximity" } };
  assert.equal(core.createMimicryTrapV275(input).failure, "unavailable-clip");
  assert.equal(core.createMimicryTrapV275({ ...input, availableClipIds: ["congo-releve"], existingDeviceCount: 12 }).failure, "device-limit");
  assert.equal(core.createMimicryTrapV275({ ...input, availableClipIds: ["congo-releve"], existingDeviceCount: 11 }).ok, true);
});

test("throw follows a visible arc, lands and arms silently before proximity can trigger", () => {
  let trap = create({ placement: "throw" });
  const before = structuredClone(trap);
  let result = step(trap, .15, { targets: [target()] });
  assert.equal(result.trap.mimicryV275.phase, "flying");
  assert.equal(result.audio, null);
  assert.equal(result.noise, null);
  assert.ok(result.trap.x > 100 && result.trap.x < 340);
  const linearY = 200 + (result.trap.x - 100) / 240 * 100;
  assert.ok(result.trap.y < linearY);
  assert.deepEqual(trap, before, "step does not mutate prior checkpoint");
  trap = result.trap;
  result = step(trap, .3, { targets: [target()] });
  assert.equal(result.trap.mimicryV275.phase, "arming");
  assert.equal(result.audio, null);
  assert.equal(result.trap.x, 340);
  assert.equal(result.trap.y, 300);
  result = step(result.trap, .6, { targets: [target()] });
  assert.equal(result.audio.clipId, "yautja-click");
  assert.equal(result.audio.x, 340);
  assert.equal(result.audio.y, 300);
  assert.equal(result.noise.radius, 460);
});

test("the first solid intersection ends flight and starts a fresh arming interval", () => {
  const result = step(create({ placement: "throw" }), .7, { targets: [target()],
    flightCollision: (from, to) => from.x < 200 && to.x >= 200 ? { x: 200, y: 150 } : null });
  assert.equal(result.trap.x, 200);
  assert.equal(result.trap.y, 150);
  assert.equal(result.trap.mimicryV275.phase, "arming");
  assert.equal(result.trap.mimicryV275.armingRemainingSeconds, .55);
  assert.equal(result.audio, null);
  assert.equal(result.restrainedTargetId, null);
  assert.ok(core.restoreMimicryTrapV275(JSON.parse(JSON.stringify(result.trap))));
});

test("proximity excludes the owner, dead, inactive, friendly and occluded targets", () => {
  let trap = step(create(), .6).trap;
  const candidates = [target("hunter"), target("dead", { alive: false }), target("inactive", { active: false }),
    target("ally", { friendly: true }), target("behind-wall")];
  let result = step(trap, .1, { targets: candidates, canTrigger: () => false });
  assert.equal(result.audio, null);
  assert.equal(result.trap.mimicryV275.phase, "armed");
  trap = result.trap;
  result = step(trap, .1, { targets: candidates, canTrigger: (_, prey) => prey.id !== "behind-wall" });
  assert.equal(result.audio, null);
  result = step(result.trap, .1, { targets: [target("far", { x: 900 })] });
  assert.equal(result.audio, null);
  result = step(result.trap, .1, { targets: [target("valid")] });
  assert.equal(result.trap.targetId, "valid");
  assert.equal(result.restrainedTargetId, null, "a sound-only decoy does not restrain");
});

test("an armed snare restrains exactly once while its chosen voice finishes", () => {
  let result = step(create({ kind: "snare", configuration: { clipId: "yautja-roar", trigger: "proximity" } }), .6,
    { targets: [target("prey")] });
  assert.equal(result.restrainedTargetId, "prey");
  assert.ok(result.restraintSeconds > .75);
  assert.equal(result.audio.clipId, "yautja-roar");
  const serial = result.trap.mimicryV275.pulseSerial;
  result = step(result.trap, .1, { targets: [target("prey"), target("second")] });
  assert.equal(result.audio, null);
  assert.equal(result.restrainedTargetId, null);
  assert.equal(result.trap.mimicryV275.pulseSerial, serial);
  assert.equal(core.mimicryTrapActiveV275(result.trap), true);
  result = step(result.trap, 2.2, { targets: [target("second")] });
  assert.equal(result.trap.mimicryV275.phase, "spent");
  assert.equal(core.mimicryTrapActiveV275(result.trap), false);
});

test("strong prey resists a snare without bypassing the one-trigger ledger", () => {
  const result = step(create({ kind: "snare" }), .6,
    { targets: [target("apex", { kind: "yautja", speed: 500, trapResistance: 1 })] });
  assert.equal(result.restrainedTargetId, "apex");
  assert.ok(result.restraintSeconds < 2);
  assert.equal(step(result.trap, .1, { targets: [target("apex")] }).restrainedTargetId, null);
});

test("selection is frozen at deployment and the original configuration object cannot change it", () => {
  const configuration = { clipId: "yautja-click", trigger: "proximity" };
  const trap = create({ configuration });
  configuration.clipId = "yautja-roar";
  configuration.trigger = "repeat";
  const result = step(trap, .7, { targets: [target()] });
  assert.equal(result.audio.clipId, "yautja-click");
  assert.equal(result.trap.mimicryV275.configuration.trigger, "proximity");
  const cloned = core.cloneMimicryTrapV275(trap);
  cloned.mimicryV275.configuration.clipId = "yautja-roar";
  assert.equal(trap.mimicryV275.configuration.clipId, "yautja-click");
});

test("zero-delta pause and duplicate simulation timestamps cannot arm or replay", () => {
  const initial = create({ configuration: { clipId: "yautja-click", trigger: "armed" } });
  const paused = step(initial, 0, { elapsedSeconds: 50, targets: [target()] });
  assert.deepEqual(paused.trap, initial);
  assert.equal(paused.audio, null);
  const fired = step(initial, .7);
  assert.ok(fired.audio);
  const duplicate = step(fired.trap, .7, { elapsedSeconds: fired.trap.mimicryV275.lastSteppedAtSeconds });
  assert.deepEqual(duplicate.trap, fired.trap);
  assert.equal(duplicate.audio, null);
});

test("arming-triggered audio plays once without a prey nearby", () => {
  let result = step(create({ configuration: { clipId: "yautja-click", trigger: "armed" } }), .7);
  assert.ok(result.audio);
  assert.equal(result.trap.targetId, null);
  result = step(result.trap, 1.2);
  assert.equal(result.audio, null);
  assert.equal(result.trap.mimicryV275.phase, "spent");
  assert.ok(core.restoreMimicryTrapV275(JSON.parse(JSON.stringify(result.trap))));
});

test("repeat calls stay separated, survive a checkpoint, and never burst on a delayed step", () => {
  let result = step(create({ configuration: { clipId: "congo-releve", trigger: "repeat" },
    availableClipIds: ["congo-releve"] }), .7);
  assert.equal(result.audio.serial, 1);
  const firstId = result.audio.id;
  const saved = JSON.parse(JSON.stringify(result.trap));
  let trap = core.restoreMimicryTrapV275(saved, ["congo-releve"]);
  assert.ok(trap);
  assert.equal(step(trap, 0).audio, null);
  result = step(trap, 8.5);
  assert.equal(result.audio, null);
  assert.equal(result.trap.mimicryV275.phase, "armed");
  result = step(result.trap, 1.1);
  assert.equal(result.audio.serial, 2);
  assert.notEqual(result.audio.id, firstId);
  trap = result.trap;
  result = step(trap, 25);
  assert.equal(result.audio.serial, 3, "one current pulse, no burst replay of missed calls");
  assert.equal(result.trap.mimicryV275.nextPulseInSeconds, 9.5);
});

test("repeating snare bait can attract prey and still catches only one on arrival", () => {
  let result = step(create({ kind: "snare", configuration: { clipId: "yautja-click", trigger: "repeat" } }), .7);
  assert.ok(result.audio);
  assert.equal(result.restrainedTargetId, null);
  result = step(result.trap, 2, { targets: [target()] });
  assert.equal(result.restrainedTargetId, "prey");
  assert.equal(result.audio.serial, 2);
  result = step(result.trap, 4.5, { targets: [target("second")] });
  assert.equal(result.audio, null);
  assert.equal(result.restrainedTargetId, null);
  assert.equal(result.trap.mimicryV275.phase, "spent");
});

test("a corpse emitter moves with its real anchor and is disabled when the body disappears", () => {
  let trap = create({ placement: "corpse", anchor: { corpseId: "corpse-1", offsetX: 6, offsetY: -10 },
    configuration: { clipId: "yautja-click", trigger: "repeat" } });
  let result = step(trap, .7, { anchors: [{ id: "corpse-1", x: 600, y: 420 }] });
  assert.equal(result.audio.x, 606);
  assert.equal(result.audio.y, 410);
  assert.equal(result.noise.x, 606);
  trap = result.trap;
  result = step(trap, .2, { anchors: [{ id: "corpse-1", x: 650, y: 420 }] });
  assert.equal(result.trap.x, 656);
  assert.equal(result.audio, null);
  result = step(result.trap, .1, { anchors: [] });
  assert.equal(result.trap.mimicryV275.phase, "destroyed");
  assert.equal(result.audio, null);
  assert.equal(core.mimicryTrapActiveV275(result.trap), false);
});

test("destroying a flying or arming device prevents every later trigger", () => {
  for (const placement of ["throw", "ground"]) {
    const destroyed = core.destroyMimicryTrapV275(create({ placement }));
    const restored = core.restoreMimicryTrapV275(JSON.parse(JSON.stringify(destroyed)));
    assert.ok(restored);
    const result = step(restored, 20, { targets: [target()] });
    assert.equal(result.audio, null);
    assert.equal(result.restrainedTargetId, null);
    assert.equal(result.trap.mimicryV275.phase, "destroyed");
  }
});

test("empty traps expire without inventing a trigger, sound or captured target", () => {
  let result = step(create({ durationSeconds: 1 }), .7);
  result = step(result.trap, 1.2);
  assert.equal(result.audio, null);
  assert.equal(result.trap.targetId, null);
  assert.equal(result.trap.triggered, false);
  assert.equal(result.trap.mimicryV275.phase, "spent");
  assert.ok(core.restoreMimicryTrapV275(JSON.parse(JSON.stringify(result.trap))));
});

test("restore rejects corrupt phases, timers, unknown media, and unowned captured voices", () => {
  const trap = create({ configuration: { clipId: "congo-releve", trigger: "proximity" }, availableClipIds: ["congo-releve"] });
  assert.equal(core.restoreMimicryTrapV275(trap, []), null);
  assert.ok(core.restoreMimicryTrapV275(trap, ["congo-releve"]));
  for (const change of [
    state => { state.mimicryV275.configuration.clipId = "https://outside.invalid/voice.mp3"; },
    state => { state.mimicryV275.playbackRemainingSeconds = NaN; },
    state => { state.mimicryV275.phase = "triggered"; },
    state => { state.mimicryV275.pulseSerial = -1; },
    state => { state.facing = "1"; },
    state => { state.armed = true; },
    state => { state.mimicryV275.anchor = { corpseId: "absent", offsetX: 0, offsetY: 0 }; },
  ]) {
    const malformed = structuredClone(trap);
    change(malformed);
    assert.equal(core.restoreMimicryTrapV275(malformed), null);
  }
  const changed = structuredClone(trap);
  changed.mimicryV275.configuration.recordingPath = "https://outside.invalid/voice.mp3";
  const restored = core.restoreMimicryTrapV275(changed);
  assert.equal(restored.mimicryV275.configuration.recordingPath, undefined);
  assert.equal(core.mimicryClipV275(restored.mimicryV275.configuration.clipId).recordingPath,
    "/game/interface/v212/terre-voix/releve-voix.mp3");
});


test("a snare catching during a repeated call restrains once without restarting the current recording", () => {
  const initial = step(create({ kind: "snare", configuration: { clipId: "yautja-roar", trigger: "repeat" } }), .6);
  assert.ok(initial.audio);
  const captured = step(initial.trap, .2, { targets: [target()] });
  assert.equal(captured.restrainedTargetId, "prey");
  assert.ok(captured.restraintSeconds > 0);
  assert.equal(captured.audio, null);
  assert.equal(captured.noise, null);
  assert.equal(captured.trap.mimicryV275.pulseSerial, 1);
  assert.ok(captured.trap.mimicryV275.playbackRemainingSeconds < initial.trap.mimicryV275.playbackRemainingSeconds);
  assert.equal(captured.trap.armed, false);
  assert.ok(core.restoreMimicryTrapV275(captured.trap));
  const repeat = step(captured.trap, .2, { targets: [target()] });
  assert.equal(repeat.restrainedTargetId, null);
  assert.equal(repeat.audio, null);
  const end = step(repeat.trap, 3, { targets: [target()] });
  assert.equal(end.trap.mimicryV275.phase, "spent");
  assert.equal(end.audio, null);
});

test("corpse anchors are reserved for the audio decoy in creation and restore", () => {
  const corpse = create({ placement: "corpse", anchor: { corpseId: "corpse-1", offsetX: 0, offsetY: -12 } });
  corpse.kind = "snare";
  assert.equal(core.restoreMimicryTrapV275(corpse), null);
  const created = core.createMimicryTrapV275({ id: "snare-corpse", ownerId: "hunter", kind: "snare",
    origin: { x: 0, y: 0 }, destination: { x: 20, y: 0 }, facing: 1, elapsedSeconds: 0,
    placement: "corpse", anchor: { corpseId: "corpse-1", offsetX: 0, offsetY: -12 },
    configuration: { clipId: "yautja-click", trigger: "proximity" } });
  assert.equal(created.failure, "invalid");
});
