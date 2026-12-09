import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import {
  createFieldGadgetsV1, commandFieldGadgetV1, stepFieldGadgetsV1,
  normalizeFieldGadgetsV1, fieldGadgetNoiseV1,
} from "../app/game/systems/fieldGadgetsV1.ts";
import { perceivedNoise } from "../app/game/systems/huntSystems.ts";

const bundle = await build({
  entryPoints: [fileURLToPath(new URL("../app/game/systems/arsenal.ts", import.meta.url))],
  bundle: true, write: false, format: "esm", platform: "node",
});
const { stepArsenalFieldGadgetsV1, normalizeArsenalRuntime, effectiveGearStats } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`,
);

const SYRINGE = "wolf-trace-syringe";
const CLEANER = "wolf-cleaner";
const trace = (id, x = 20, overrides = {}) => ({
  id, sourceId: "prey-7", signature: "prey-7-residue", kind: "residue", x, y: 0,
  createdAt: 0, expiresAt: 100, sampleable: true, cleanable: true, ...overrides,
});
function fixture(traces = [trace("blood-1")]) {
  let state = createFieldGadgetsV1("run-a", "jungle-vey");
  let arsenal = { schemaVersion: 1, difficultyId: "hunter", elapsedSeconds: 0, sequence: 0,
    slots: [SYRINGE, CLEANER].map((gearId, slotIndex) => ({ slotIndex, gearId, upgradeLevel: 0,
      charges: gearId === SYRINGE ? 3 : 2, maxCharges: gearId === SYRINGE ? 3 : 2, cooldownRemainingSeconds: 0 })), activeEffects: [] };
  const context = { runId: "run-a", missionId: "jungle-vey", now: 0,
    actor: { x: 0, y: 0, health: 100, alive: true, grounded: true }, traces, canSee: () => true };
  return {
    context,
    get state() { return state; },
    get arsenal() { return arsenal; },
    set state(value) { state = value; },
    set arsenal(value) { arsenal = value; },
    command(kind, targetId = "blood-1") {
      const result = commandFieldGadgetV1(state, { kind, targetId }, { ...context, slots: arsenal.slots });
      state = result.state; return result;
    },
    step(now) {
      context.now = now;
      const result = stepArsenalFieldGadgetsV1(arsenal, state, context);
      state = result.fieldGadgets; arsenal = result.arsenal; return result;
    },
  };
}

test("contact action refuses walls, range, expired/future evidence and unavailable slots without spending", () => {
  for (const change of [
    f => { f.context.canSee = () => false; },
    f => { f.context.actor.x = 200; },
    f => { f.context.traces[0].expiresAt = 0; },
    f => { f.context.traces[0].createdAt = 5; },
    f => { f.context.traces[0].x = NaN; },
    f => { f.arsenal.slots[0].charges = 0; },
    f => { f.arsenal.slots[0].cooldownRemainingSeconds = 1; },
    f => { f.arsenal.slots[0].gearId = "motion-sensor"; },
  ]) {
    const f = fixture(); change(f);
    const before = structuredClone(f.arsenal);
    assert.equal(f.command("sample").accepted, false);
    assert.equal(f.state.operation, null);
    assert.deepEqual(f.arsenal, before);
  }
});

test("a full sample spends exactly one arsenal charge and only observes matching visible evidence", () => {
  const f = fixture([trace("blood-1"), trace("visible", 170), trace("wall", 180),
    trace("far", 900), trace("other", 60, { signature: "other-prey" }),
    trace("stale", 60, { expiresAt: 0.5 }), trace("future", 60, { createdAt: 20 })]);
  f.context.canSee = (_from, to) => to.id !== "wall";
  const old = structuredClone(f.state);
  assert.equal(f.command("sample").accepted, true);
  assert.equal(f.arsenal.slots[0].charges, 3);
  assert.equal(old.operation, null);
  f.step(1.59);
  assert.equal(f.state.sample, null);
  const completed = f.step(1.6);
  assert.equal(f.arsenal.slots[0].charges, 2);
  assert.equal(f.state.sample.signature, "prey-7-residue");
  assert.deepEqual(f.state.observations.map(item => item.traceId).sort(), ["blood-1", "visible"]);
  assert.equal(completed.events.filter(event => event.kind === "sampled").length, 1);
  assert.equal(f.arsenal.activeEffects.length, 0);
  assert.equal(f.step(1.7).events.length, 0);
  assert.equal(f.arsenal.slots[0].charges, 2);
  assert.equal(f.command("sample").accepted, false);
});

test("hidden observations retain their last real coordinates and expire instead of following prey", () => {
  const f = fixture([trace("blood-1"), trace("visible", 170)]);
  f.command("sample"); f.step(1.6);
  f.context.canSee = () => false;
  f.context.traces[1].x = 450;
  f.step(2);
  const observation = f.state.observations.find(item => item.traceId === "visible");
  assert.equal(observation.x, 170);
  assert.equal(observation.observedAt, 1.6);
  f.step(7.61);
  assert.equal(f.state.observations.length, 0);
  f.step(46.61);
  assert.equal(f.state.sample, null);
});

test("movement, damage, jumping, target replacement or unequipping interrupt a pending operation", () => {
  for (const change of [
    f => { f.context.actor.x = 13; },
    f => { f.context.actor.health = 99; },
    f => { f.context.actor.grounded = false; },
    f => { f.context.actor.interrupted = true; },
    f => { f.context.traces[0].createdAt = 0.2; },
    f => { f.context.traces[0].signature = "replacement"; },
    f => { f.arsenal.slots[0].gearId = "motion-sensor"; },
    f => { f.context.canSee = () => false; },
  ]) {
    const f = fixture(); f.command("sample"); change(f);
    const result = f.step(2);
    assert.equal(f.state.operation, null);
    assert.equal(f.state.sample, null);
    assert.equal(result.events[0].kind, "interrupted");
    assert.equal(f.arsenal.slots[0].charges, 3);
  }
});

test("pause and foreign mission clocks cannot advance a held manipulation", () => {
  const f = fixture(); f.command("sample");
  const old = f.state;
  f.context.suspended = true;
  assert.equal(f.step(100).fieldGadgets, old);
  assert.equal(f.arsenal.slots[0].charges, 3);
  f.context.suspended = false;
  f.context.missionId = "another-scene";
  assert.equal(f.step(101).fieldGadgets, old);
  f.context.missionId = "jungle-vey";
  f.step(1.6);
  assert.equal(f.arsenal.slots[0].charges, 2);
  assert.equal(f.state.sample.sampledAt, 1.6);
  assert.equal(stepFieldGadgetsV1(f.state, { ...f.context, slots: f.arsenal.slots, now: -1 }).state, f.state);
});

test("cleaner requires resolved trophy and unlocked objective, then emits one existing-world cleanup", () => {
  for (const extra of [{ protected: true, trophyResolved: true }, { trophyResolved: false }, {}]) {
    const blocked = fixture([trace("body", 20, { kind: "corpse", ...extra })]);
    assert.equal(blocked.command("clean", "body").accepted, false);
    assert.equal(blocked.arsenal.slots[1].charges, 2);
  }
  const f = fixture([trace("body", 20, { kind: "corpse", trophyResolved: true })]);
  f.command("clean", "body");
  const result = f.step(1.8);
  assert.equal(f.arsenal.slots[1].charges, 1);
  assert.deepEqual(f.state.cleanedIds, ["body"]);
  const cleaned = result.events.find(event => event.kind === "cleaned");
  assert.equal(cleaned.traceKind, "corpse");
  assert.equal(cleaned.sourceId, "prey-7");
  assert.equal(f.context.traces.length, 1, "scene owns the original body until it consumes the event");
  f.arsenal.slots[1].cooldownRemainingSeconds = 0;
  assert.equal(f.command("clean", "body").accepted, false);
  assert.equal(f.step(2).events.length, 0);
});

test("cleaning an observed residue removes that observation and cannot rediscover the consumed trace", () => {
  const f = fixture(); f.command("sample"); f.step(1.6);
  assert.equal(f.state.observations.length, 1);
  f.command("clean"); f.step(3.41);
  assert.equal(f.state.observations.length, 0);
  f.step(4);
  assert.equal(f.state.observations.length, 0);
  assert.equal(f.arsenal.slots[1].charges, 1);
});

test("mid-action and completed snapshots round-trip without replaying a charge or effect", () => {
  const f = fixture(); f.command("sample"); f.step(0.8);
  f.state = normalizeFieldGadgetsV1(JSON.parse(JSON.stringify(f.state)), "run-a", "jungle-vey");
  assert.ok(f.state);
  assert.equal(f.state.operation.completesAt, 1.6);
  f.step(1.6);
  const stored = JSON.parse(JSON.stringify(f.state));
  const restored = normalizeFieldGadgetsV1(stored, "run-a", "jungle-vey");
  assert.ok(restored);
  stored.observations[0].x = 9999;
  assert.equal(restored.observations[0].x, 20);
  f.state = restored;
  assert.equal(f.step(1.7).events.length, 0);
  assert.equal(f.arsenal.slots[0].charges, 2);
  assert.equal("charges" in f.state, false, "field state must not own an independent reserve");
});

test("malformed snapshots are rejected without resetting stock or inventing evidence", () => {
  const f = fixture(); f.command("sample"); f.step(1.6);
  for (const change of [
    raw => { raw.elapsed = Infinity; },
    raw => { raw.missionId = "other"; },
    raw => { raw.sample.expiresAt += 100; },
    raw => { raw.sample = null; },
    raw => { raw.observations[0].observedAt = 999; },
    raw => { raw.observations.push({ ...raw.observations[0] }); },
    raw => { raw.cleanedIds = ["blood-1"]; },
    raw => { raw.operation = { gadgetId: "fake", targetId: "blood-1" }; },
  ]) {
    const raw = structuredClone(f.state); change(raw);
    assert.equal(normalizeFieldGadgetsV1(raw, "run-a", "jungle-vey"), null);
  }
  assert.equal(f.arsenal.slots[0].charges, 2);
});

test("native noise perception receives a short local action rather than a second decoy system", () => {
  const f = fixture(); f.command("clean");
  const completed = f.step(1.8);
  const noise = completed.events.map(event => fieldGadgetNoiseV1(event, "hunter")).find(Boolean);
  assert.ok(noise);
  assert.equal(noise.kind, "trap");
  assert.equal(noise.decoyDeviceId, undefined);
  const probe = { position: { x: 25, y: 0 }, elapsedSeconds: 1.9, hearingMultiplier: 1,
    occlusion: 0, wind: { x: 0, y: 0, magnitude: 0, gust: 0 } };
  assert.ok(perceivedNoise(noise, probe));
  assert.equal(perceivedNoise(noise, { ...probe, position: { x: 900, y: 0 } }), null);
  assert.equal(perceivedNoise(noise, { ...probe, elapsedSeconds: 5 }), null);
});

test("arsenal normalization preserves spent field slots and upgrades only increase carried charges/cooldown", () => {
  const f = fixture(); f.command("sample"); f.step(1.6);
  const normalized = normalizeArsenalRuntime(JSON.parse(JSON.stringify(f.arsenal)), {
    difficultyId: "hunter", loadout: { armorId: "hunter", weaponIds: ["wristblades", "combistick"], gearIds: [SYRINGE, CLEANER] },
    inventory: { unlockedGearIds: [SYRINGE, CLEANER], gearUpgrades: { [SYRINGE]: 0, [CLEANER]: 0 } },
  });
  assert.equal(normalized.slots[0].charges, 2);
  assert.equal(normalized.slots[0].cooldownRemainingSeconds, 2.5);
  const upgraded = effectiveGearStats(SYRINGE, 2, "young-blood");
  assert.equal(upgraded.maxCharges, 5);
  assert.equal(upgraded.rangePx, 86);
  assert.equal(upgraded.durationSeconds, 45);
  assert.ok(upgraded.cooldownSeconds < 2.5);
});
