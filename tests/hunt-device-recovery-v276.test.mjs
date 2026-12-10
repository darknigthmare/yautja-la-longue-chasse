import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { contents: `export * from './huntDeviceRecoveryV276';
  export * from './mimicryTrapsV275'; export * from './motionDetectorV275';`,
  resolveDir: root + "app/game/systems", loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node", logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url) });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const context = (changes = {}) => ({ ownerId: "hunter", origin: { x: 100, y: 100 }, alive: true,
  grounded: true, handsFree: true, elapsedSeconds: 20, canReach: () => true, ...changes });
function trap(kind = "audio-decoy", trigger = "proximity", changes = {}) {
  const result = m.createMimicryTrapV275({ id: kind + ":16", ownerId: "hunter", kind, origin: { x: 100, y: 100 },
    destination: { x: 100, y: 100 }, facing: 1, elapsedSeconds: 10,
    configuration: { clipId: "yautja-click", trigger }, placement: "ground", ...changes });
  assert.equal(result.ok, true, result.failure);
  return result.trap;
}
function state(kind = "audio-decoy", physical = trap(kind)) {
  return { traps: physical ? [physical] : [], motionSensors: [], audioEvents: [], arsenal: {
    schemaVersion: 1, difficultyId: "hunter", elapsedSeconds: 10, sequence: 17, activeEffects: [],
    slots: [{ slotIndex: 0, gearId: kind, upgradeLevel: 0, charges: 1, maxCharges: 3, cooldownRemainingSeconds: 2.5 },
      { slotIndex: 1, gearId: "netgun", upgradeLevel: 0, charges: 2, maxCharges: 2, cooldownRemainingSeconds: .6 }],
  } };
}
const act = (current, action = "recover", ctx = context(), id = current.traps[0]?.id ?? current.motionSensors[0]?.id) =>
  m.manageHuntDeviceV276(current, { deviceId: id, action }, ctx);

test("recovering an intact grounded trap refunds once, preserves cooldown and never rewrites its earlier checkpoint", () => {
  const before = state();
  before.traps[0] = m.stepMimicryTrapV275(before.traps[0], { deltaSeconds: .7, elapsedSeconds: 10.7, targets: [] }).trap;
  assert.equal(before.traps[0].mimicryV275.phase, "armed");
  const saved = JSON.stringify(before);
  const readouts = m.huntDeviceReadoutsV276(before, context());
  assert.equal(readouts[0].canRecover, true);
  const result = act(before);
  assert.equal(result.ok, true);
  assert.equal(result.refundedSlotIndex, 0);
  assert.equal(result.state.arsenal.slots[0].charges, 2);
  assert.equal(result.state.arsenal.slots[0].cooldownRemainingSeconds, 2.5);
  assert.equal(result.state.arsenal.sequence, 17);
  assert.equal(result.state.traps.length, 0);
  assert.equal(JSON.stringify(before), saved);
  const restored = plain(result.state);
  const duplicate = act(restored, "recover", context(), before.traps[0].id);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.failure, "not-found");
  assert.equal(duplicate.state.arsenal.slots[0].charges, 2);
});

test("ownership, real proximity, support, hands and clear access are required before any refund", () => {
  const cases = [
    [context({ ownerId: "other" }), "foreign-owner"], [context({ alive: false }), "dead"],
    [context({ grounded: false }), "unstable"], [context({ handsFree: false }), "hands-busy"],
    [context({ origin: { x: 189, y: 100 } }), "out-of-reach"], [context({ canReach: () => false }), "blocked"],
    [context({ elapsedSeconds: 9 }), "invalid"], [context({ origin: { x: NaN, y: 100 } }), "invalid"],
  ];
  for (const [ctx, reason] of cases) {
    const before = state(), frozen = JSON.stringify(before);
    assert.equal(act(before, "recover", ctx).failure, reason);
    assert.equal(act(before, "neutralize", ctx).failure, reason);
    assert.equal(JSON.stringify(before), frozen);
  }
  assert.equal(act(state("audio-decoy", trap("audio-decoy", "proximity", { placement: "throw" }))).failure, "in-flight");
});

test("a used sound trap is neutralized without refund and its pending audio is removed atomically", () => {
  const before = state("audio-decoy", trap("audio-decoy", "repeat"));
  const fired = m.stepMimicryTrapV275(before.traps[0], { deltaSeconds: 1, elapsedSeconds: 11, targets: [] });
  assert.ok(fired.audio);
  before.traps = [fired.trap];
  before.audioEvents = [fired.audio, { ...fired.audio, id: "other-audio", deviceId: "other-device" }];
  assert.equal(act(before).failure, "used");
  const result = act(before, "neutralize");
  assert.equal(result.ok, true);
  assert.equal(result.refundedSlotIndex, null);
  assert.equal(result.state.arsenal.slots[0].charges, before.arsenal.slots[0].charges);
  assert.deepEqual(plain(result.state.audioEvents).map(event => event.id), ["other-audio"]);
  assert.equal(result.state.traps.length, 0);
  assert.equal(before.traps[0].mimicryV275.pulseSerial, 1);
});

test("a snare that has captured a prey cannot be recovered as a fresh charge", () => {
  const before = state("snare");
  const fired = m.stepMimicryTrapV275(before.traps[0], { deltaSeconds: 1, elapsedSeconds: 11,
    targets: [{ id: "prey", kind: "human", x: 100, y: 100, alive: true, speed: 0, trapResistance: .2 }] });
  before.traps = [fired.trap];
  assert.equal(fired.restrainedTargetId, "prey");
  assert.equal(act(before).failure, "used");
  assert.equal(act(before, "neutralize").ok, true);
});

test("a sensor is refundable before its first scan, never after its battery has emitted a pulse", () => {
  const created = m.createMotionDetectorV275({ id: "motion-sensor:16", origin: { x: 100, y: 100 },
    destination: { x: 100, y: 100 }, elapsedSeconds: 10 });
  assert.equal(created.ok, true);
  const before = state("motion-sensor", null);
  const landed = m.stepMotionDetectorV275(created.device, { deltaSeconds: .2, elapsedSeconds: 10.2, targets: [] }).device;
  assert.equal(landed.phase, "arming");
  before.motionSensors = [landed];
  assert.equal(act(before).state.arsenal.slots[0].charges, 2);
  const active = m.stepMotionDetectorV275(landed, { deltaSeconds: 1, elapsedSeconds: 11.2, targets: [] }).device;
  before.motionSensors = [active];
  assert.equal(active.pulseSerial, 1);
  assert.equal(act(before).failure, "used");
  assert.equal(act(before, "neutralize").state.motionSensors.length, 0);
});

test("full inventory, missing matching gear and duplicate device IDs cannot fabricate a charge", () => {
  const full = state(); full.arsenal.slots[0].charges = 3;
  assert.equal(act(full).failure, "full");
  assert.equal(full.traps.length, 1);
  const unequipped = state(); unequipped.arsenal.slots[0].gearId = "netgun";
  assert.equal(act(unequipped).failure, "no-slot");
  const duplicate = state(); duplicate.traps.push(plain(duplicate.traps[0]));
  assert.equal(act(duplicate).failure, "invalid");
  assert.equal(m.huntDeviceReadoutsV276(duplicate, context()).length, 1);
  const both = state(); both.arsenal.slots[1] = { ...both.arsenal.slots[0], slotIndex: 1 };
  const recovered = act(both).state;
  assert.deepEqual(plain(recovered.arsenal.slots).map(slot => slot.charges), [2, 1]);
});

test("legacy traps and their effects are preserved when another owned device is collected", () => {
  const before = state();
  const legacy = { ...before.traps[0], id: "legacy-net", kind: "net", mimicryV275: undefined };
  before.traps.push(legacy);
  before.arsenal.activeEffects = [{ id: "legacy-net", remainingSeconds: 2 }];
  const result = act(before);
  assert.equal(result.ok, true);
  assert.deepEqual(plain(result.state.traps).map(device => device.id), ["legacy-net"]);
  assert.deepEqual(plain(result.state.arsenal.activeEffects).map(effect => effect.id), ["legacy-net"]);
});
