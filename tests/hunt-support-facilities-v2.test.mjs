import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: `export * from './huntSupportFacilitiesV2.ts'; export * from './huntScoutV1.ts';`,
  resolveDir: fileURLToPath(new URL("../app/game/systems", import.meta.url)), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm" });
const m = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
const OWNER = "2026-12-08T10:00:00.000Z", F = "falconer-drone", W = "witch-scout-drone-phg", A = "clan-wing-scout-original";
const kinds = [F, W, A], anchor = { x: 100, y: 180, facing: 1 };
const world = { owner: anchor, targets: [], obstacles: [], groundY: 400 };
function fixture(kind = F, snapshots = {}) {
  const result = m.initializeHuntSupportFacilitiesV2(undefined, { ownerCreatedAt: OWNER, unlockedKinds: kinds, preferredKind: kind, legacyScouts: snapshots });
  assert.equal(result.ok, true); return result.state;
}
function context(kind = F, patch = {}) {
  return { ownerCreatedAt: OWNER, kind: kind === A ? "aviary" : "drone-bay", roomId: kind === A ? "voliere" : "reconnaissance",
    locationId: kind === A ? "clan-ship:voliere" : "clan-ship:reconnaissance", ownerDistancePx: 20, active: true, accessible: true,
    paused: false, unlockedKinds: kinds, ...patch };
}
const legacy = (kind, patch = {}) => ({ ...m.createHuntScoutV1(kind, anchor), ...patch });
const command = (state, type, kind) => ({ type, kind, expectedRevision: state.revision });
function apply(state, type, kind, marks = 100, ctx = context(kind)) {
  return m.applyHuntSupportFacilityV2(state, command(state, type, kind), ctx, marks);
}
function finishService(state, ctx) {
  for (let frame = 0; frame < 1000 && state.operation; frame++) state = m.stepHuntSupportFacilityV2(state, 0.25, ctx);
  assert.equal(state.operation, null); assert.equal(m.isHuntSupportFacilitiesV2(state, OWNER), true); return state;
}
function start(state, kind = state.preparedKind, runId = `run-${state.nextSortieSerial}`) {
  const result = m.startHuntSupportSortieV2(state, { ownerCreatedAt: OWNER, expectedRevision: state.revision, runId,
    missionId: "jungle-vey", kind, anchor }); assert.equal(result.ok, true, result.message); return result;
}
const report = (launch, scout, outcome = "extracted") => ({ lease: launch.lease, scout, outcome });

test("absent V1 imports each unlocked model once and keeps real worn reserves", () => {
  const state = fixture(W, { [F]: legacy(F, { resource: 0.42, health: 11 }), [W]: legacy(W, { charges: 0, health: 0, resource: 0 }) });
  assert.equal(state.legacyImported, true); assert.equal(state.machines[F].resource, 0.42); assert.equal(state.machines[F].health, 11);
  assert.equal(state.machines[W].charges, 0); assert.equal(state.preparedKind, null);
  const again = m.initializeHuntSupportFacilitiesV2(state, { ownerCreatedAt: OWNER, unlockedKinds: kinds });
  assert.equal(again.migrated, false); assert.deepEqual(again.state, state);
  const empty = m.createHuntSupportFacilitiesV2(OWNER);
  assert.deepEqual(m.initializeHuntSupportFacilitiesV2(empty, { ownerCreatedAt: OWNER, unlockedKinds: kinds }).state.machines, {}, "unlock discovery does not grant stock to an already initialized registry");
});

test("present invalid/future/foreign records never fall back to fresh stock", () => {
  for (const raw of [null, {}, { ...fixture(), version: 3 }, { ...fixture(), ownerCreatedAt: "other" }]) {
    const result = m.initializeHuntSupportFacilitiesV2(raw, { ownerCreatedAt: OWNER, unlockedKinds: kinds });
    assert.equal(result.ok, false); assert.equal(result.state, null);
  }
  assert.equal(m.initializeHuntSupportFacilitiesV2(undefined, { ownerCreatedAt: OWNER, unlockedKinds: [F], legacyScouts: { [W]: legacy(W) } }).ok, false);
});

test("V1 zero-health animal migrates as critical, and its real recovery remains distinct from healing", () => {
  const state = fixture(A, { [A]: legacy(A, { health: 0, phase: "docked", resource: 0.25 }) });
  assert.equal(state.animals[A].condition, "critical"); assert.equal(state.preparedKind, null);
  assert.equal(apply(state, "rest", A).reason, "critical-animal");
  const begun = apply(state, "heal", A); assert.equal(begun.ok, true); assert.equal(begun.clanMarks, 94);
  assert.equal(begun.state.animals[A].health, 0, "paying starts care; it does not instantly recover the animal");
  const healed = finishService(begun.state, context(A));
  assert.equal(healed.animals[A].health, 55); assert.equal(healed.animals[A].condition, "alive"); assert.equal(healed.animals[A].endurance, 0.25);
});

test("an uncarried legacy body cannot be treated as recovered without an ongoing sortie", () => {
  const state = fixture(A, { [A]: legacy(A, { health: 0, phase: "damaged" }) });
  assert.equal(state.animals[A].condition, "missing");
  assert.equal(apply(state, "heal", A).reason, "missing-support");
  const ongoing = m.initializeHuntSupportFacilitiesV2(undefined, { ownerCreatedAt: OWNER, unlockedKinds: [A],
    legacyScouts: { [A]: legacy(A, { health: 0, phase: "damaged" }) }, legacySortie: { runId: "old-field", missionId: "jungle-vey", kind: A } });
  assert.equal(ongoing.ok, true); assert.equal(ongoing.state.animals[A].condition, "critical");
  assert.equal(apply(ongoing.state, "heal", A).reason, "sortie-active");
});

test("service requires exact owner, place, live access, proximity and real budget", () => {
  const state = fixture(F, { [F]: legacy(F, { resource: 0.5 }) });
  for (const [patch, reason] of [
    [{ ownerCreatedAt: "other" }, "foreign-owner"], [{ locationId: "clan-ship:armurerie" }, "not-at-facility"],
    [{ roomId: "voliere" }, "not-at-facility"], [{ ownerDistancePx: 64.01 }, "too-far"], [{ ownerDistancePx: NaN }, "too-far"],
    [{ active: false }, "suspended"], [{ accessible: false }, "suspended"], [{ paused: true }, "suspended"],
  ]) assert.equal(apply(state, "recharge", F, 100, context(F, patch)).reason, reason);
  assert.equal(apply(state, "recharge", F, 1).reason, "insufficient-clan-marks");
  assert.equal(apply(state, "recharge", F, Infinity).reason, "invalid-balance");
  assert.equal(apply(state, "recharge", F, 2, context(F, { ownerDistancePx: 64 })).ok, true);
});

test("a service debit commits once, duplicate or busy actions cannot spend twice", () => {
  const state = fixture(F, { [F]: legacy(F, { resource: 0.25 }) }), action = command(state, "recharge", F);
  const paid = m.applyHuntSupportFacilityV2(state, action, context(), 7);
  assert.equal(paid.clanMarks, 5); assert.equal(paid.state.operation.remainingSeconds, 6);
  const duplicate = m.applyHuntSupportFacilityV2(paid.state, action, context(), paid.clanMarks);
  assert.equal(duplicate.reason, "stale-command"); assert.equal(duplicate.clanMarks, 5); assert.strictEqual(duplicate.state, paid.state);
  assert.equal(apply(paid.state, "repair", F, 5).reason, "service-busy");
  assert.equal(state.machines[F].resource, 0.25); assert.equal(state.operation, null);
});

test("service time is capped simulation time and pauses away from the correct post", () => {
  const paid = apply(fixture(F, { [F]: legacy(F, { resource: 0.2 }) }), "recharge", F);
  const advanced = m.stepHuntSupportFacilityV2(paid.state, 86400, context());
  assert.equal(advanced.operation.remainingSeconds, 5.75); assert.equal(advanced.machines[F].resource, 0.2);
  assert.ok(advanced.revision > paid.state.revision);
  for (const dt of [0, -1, NaN, Infinity]) assert.strictEqual(m.stepHuntSupportFacilityV2(advanced, dt, context()), advanced);
  for (const patch of [{ paused: true }, { active: false }, { accessible: false }, { ownerDistancePx: 90 }, { roomId: "voliere" }]) {
    assert.strictEqual(m.stepHuntSupportFacilityV2(advanced, 0.25, context(F, patch)), advanced);
  }
  assert.equal(finishService(advanced, context()).machines[F].resource, 1);
});

test("repair and recharge are separate services; rest costs time and cannot heal", () => {
  const repaired = finishService(apply(fixture(F, { [F]: legacy(F, { resource: 0.2, health: 0 }) }), "repair", F).state, context());
  assert.equal(repaired.machines[F].health, 35); assert.equal(repaired.machines[F].resource, 0.2);
  const rested = apply(fixture(A, { [A]: legacy(A, { resource: 0.1, health: 8 }) }), "rest", A, 0);
  assert.equal(rested.ok, true); assert.equal(rested.clanMarks, 0); assert.equal(rested.durationSeconds, 20);
  const completed = finishService(rested.state, context(A)); assert.equal(completed.animals[A].endurance, 1); assert.equal(completed.animals[A].health, 8);
  assert.equal(apply(completed, "recharge", A).reason, "wrong-service");
  assert.equal(apply(repaired, "heal", F).reason, "wrong-service");
});

test("acquisition is unlocked, paid and separate from assignment", () => {
  const empty = m.createHuntSupportFacilitiesV2(OWNER);
  assert.equal(apply(empty, "obtain", F, 100, context(F, { unlockedKinds: [] })).reason, "locked-model");
  assert.equal(apply(empty, "obtain", A, 17).reason, "insufficient-clan-marks");
  const obtained = apply(empty, "obtain", A, 18);
  assert.equal(obtained.clanMarks, 0); assert.equal(obtained.state.preparedKind, null);
  assert.equal(apply(obtained.state, "obtain", A).reason, "already-owned");
  const chosen = apply(obtained.state, "assign", A, 0); assert.equal(chosen.state.preparedKind, A);
  assert.equal(apply(chosen.state, "assign", A).reason, "already-prepared");
  const removed = apply(chosen.state, "assign", null, 0, context(A)); assert.equal(removed.state.preparedKind, null);
});

test("an unprepared or mismatched support never blocks departure and seeds no free scout", () => {
  for (const [state, kind] of [[m.createHuntSupportFacilitiesV2(OWNER), null], [fixture(F), W]]) {
    const launch = start(state, kind); assert.equal(launch.lease.kind, null); assert.deepEqual(launch.scoutsV1, {});
    const returned = m.settleHuntSupportSortieV2(launch.state, report(launch, null)); assert.equal(returned.ok, true); assert.equal(returned.state.activeSortie, null);
  }
});

test("a prepared sortie seeds worn values, locks service, and preserves batteries across hunts", () => {
  const state = fixture(F, { [F]: legacy(F, { health: 13, resource: 0.6 }) }), launch = start(state);
  assert.equal(launch.scoutsV1[F].health, 13); assert.equal(launch.scoutsV1[F].resource, 0.6);
  assert.equal(apply(launch.state, "recharge", F).reason, "sortie-active");
  const returned = m.settleHuntSupportSortieV2(launch.state, report(launch, { ...launch.scoutsV1[F], health: 7, resource: 0.4, elapsedSeconds: 8, deploymentSerial: 1 }));
  assert.equal(returned.ok, true); assert.equal(returned.state.machines[F].resource, 0.4); assert.equal(returned.state.machines[F].health, 7);
  const next = start(returned.state); assert.equal(next.scoutsV1[F].resource, 0.4); assert.equal(next.scoutsV1[F].health, 7);
  assert.equal(m.isHuntSupportFacilitiesV2(next.state, OWNER), true);
});

test("Witch units are consumed in the real V1 engine and never refunded between sorties", () => {
  const first = start(fixture(W)), deployed = m.commandHuntScoutV1(first.scoutsV1[W], { type: "deploy" }, world);
  assert.equal(deployed.accepted, true); assert.equal(deployed.state.charges, 1);
  const returned = m.settleHuntSupportSortieV2(first.state, report(first, deployed.state));
  assert.equal(returned.ok, true); assert.equal(returned.state.machines[W].charges, 1); assert.equal(returned.state.machines[W].resource, 0);
  const second = start(returned.state), nextUnit = m.commandHuntScoutV1(second.scoutsV1[W], { type: "deploy" }, world);
  assert.equal(nextUnit.accepted, true); assert.equal(nextUnit.state.charges, 0);
  const empty = m.settleHuntSupportSortieV2(second.state, report(second, nextUnit.state));
  assert.equal(empty.state.machines[W].charges, 0); assert.equal(empty.state.preparedKind, null);
  const supply = apply(empty.state, "restock", W, 4); assert.equal(supply.clanMarks, 0); assert.equal(supply.state.machines[W].charges, 0);
  assert.equal(finishService(supply.state, context(W)).machines[W].charges, 1);
});

test("Witch resupply is capacity-limited and cannot repair or refund a disposed unit", () => {
  const state = fixture(W, { [W]: legacy(W, { charges: 6 }) });
  assert.equal(apply(state, "restock", W).reason, "already-full");
  assert.equal(apply(state, "repair", W).reason, "wrong-service");
  assert.equal(apply(state, "recharge", W).reason, "wrong-service");
});

test("real V1 recovery carries a zero-health animal; settlement records critical, never death", () => {
  const launch = start(fixture(A));
  const deployed = m.commandHuntScoutV1(launch.scoutsV1[A], { type: "deploy" }, world).state;
  const damaged = m.damageHuntScoutV1(deployed, 100).state;
  assert.equal(damaged.health, 0); assert.equal(damaged.phase, "damaged");
  const recovered = m.commandHuntScoutV1(damaged, { type: "recover" }, world);
  assert.equal(recovered.accepted, true); assert.equal(recovered.state.phase, "docked"); assert.equal(recovered.state.health, 0);
  const returned = m.settleHuntSupportSortieV2(launch.state, report(launch, recovered.state, "failed"));
  assert.equal(returned.state.animals[A].condition, "critical"); assert.equal(returned.state.preparedKind, null);
  assert.equal(apply(returned.state, "obtain", A).reason, "already-owned");
});

test("supports physically left outside become missing/lost and cannot be remotely serviced", () => {
  for (const kind of [F, A]) {
    const launch = start(fixture(kind)), deployed = m.commandHuntScoutV1(launch.scoutsV1[kind], { type: "deploy" }, world).state;
    const settled = m.settleHuntSupportSortieV2(launch.state, report(launch, deployed, "abandoned"));
    assert.equal(settled.ok, true); assert.equal(settled.state.preparedKind, null);
    assert.equal(kind === A ? settled.state.animals[A].condition : settled.state.machines[F].condition, kind === A ? "missing" : "lost");
    assert.equal(apply(settled.state, kind === A ? "heal" : "repair", kind).reason, "missing-support");
    const replacement = apply(settled.state, "obtain", kind);
    assert.equal(replacement.ok, true); assert.ok(replacement.clanMarks < 100);
    if (kind === A) assert.notEqual(replacement.state.animals[A].id, settled.state.animals[A].id, "paid replacement is another animal identity");
  }
});

test("settlement is bound to the exact owner/run/mission/serial and repeats without changing stock", () => {
  const launch = start(fixture(W)), deployed = m.commandHuntScoutV1(launch.scoutsV1[W], { type: "deploy" }, world).state;
  for (const patch of [{ ownerCreatedAt: "other" }, { runId: "other-run" }, { missionId: "other-mission" }, { serial: 99 }]) {
    const rejected = m.settleHuntSupportSortieV2(launch.state, { ...report(launch, deployed), lease: { ...launch.lease, ...patch } });
    assert.equal(rejected.ok, false); assert.strictEqual(rejected.state, launch.state);
  }
  const result = m.settleHuntSupportSortieV2(launch.state, report(launch, deployed));
  const again = m.settleHuntSupportSortieV2(result.state, report(launch, deployed));
  assert.equal(again.ok, true); assert.equal(again.repeated, true); assert.strictEqual(again.state, result.state);
  assert.equal(result.state.machines[W].charges, 1);
});

test("checkpoint recording is deep, monotonic and does not permit free health or battery reset", () => {
  const launch = start(fixture(F));
  const scout = { ...launch.scoutsV1[F], elapsedSeconds: 2, resource: 0.7, health: 20,
    observations: [{ targetId: "seen", x: 500, y: 100, observedAt: 1, expiresAt: 4 }] };
  const recorded = m.recordHuntSupportSortieV2(launch.state, launch.lease, scout);
  assert.equal(recorded.ok, true); assert.ok(recorded.state.revision > launch.state.revision);
  scout.observations[0].x = -1; assert.equal(recorded.state.activeSortie.latest.observations[0].x, 500);
  for (const patch of [{ health: 21 }, { resource: 0.71 }, { elapsedSeconds: 1.5 }]) {
    assert.equal(m.recordHuntSupportSortieV2(recorded.state, launch.lease, { ...recorded.state.activeSortie.latest, ...patch }).ok, false);
  }
  const repeated = m.recordHuntSupportSortieV2(recorded.state, launch.lease, recorded.state.activeSortie.latest);
  assert.equal(repeated.repeated, true); assert.strictEqual(repeated.state, recorded.state);
});

test("animal rest may recover during actual mission time but not by reseeding at the same instant", () => {
  const launch = start(fixture(A, { [A]: legacy(A, { resource: 0.4 }) }));
  assert.equal(m.recordHuntSupportSortieV2(launch.state, launch.lease, { ...launch.scoutsV1[A], resource: 1 }).ok, false);
  let rested = launch.scoutsV1[A]; for (let i = 0; i < 50; i++) rested = m.tickHuntScoutV1(rested, 0.25, world).state;
  assert.equal(rested.resource, 1); assert.equal(m.recordHuntSupportSortieV2(launch.state, launch.lease, rested).ok, true);
});

test("a paused service can survive a hunt without progressing offscreen", () => {
  const state = fixture(null, { [F]: legacy(F, { resource: 0.2 }) });
  const paid = apply(state, "recharge", F), launch = start(paid.state, null);
  assert.strictEqual(m.stepHuntSupportFacilityV2(launch.state, 1000, context()), launch.state);
  const returned = m.settleHuntSupportSortieV2(launch.state, report(launch, null));
  assert.equal(returned.ok, true); assert.equal(returned.state.operation.remainingSeconds, 6);
  assert.equal(finishService(returned.state, context()).machines[F].resource, 1);
});

test("ongoing V1 migration preserves its deployment serial and remaining Witch units", () => {
  const old = m.commandHuntScoutV1(legacy(W), { type: "deploy" }, world).state;
  const initialized = m.initializeHuntSupportFacilitiesV2(undefined, { ownerCreatedAt: OWNER, unlockedKinds: kinds,
    legacyScouts: { [W]: old }, preferredKind: W, legacySortie: { runId: "legacy-run", missionId: "jungle-vey", kind: W } });
  assert.equal(initialized.ok, true); assert.equal(m.isHuntSupportFacilitiesV2(initialized.state, OWNER), true);
  const active = initialized.state.activeSortie;
  assert.equal(active.initial.deploymentSerial, 1); assert.equal(active.initial.charges, 1);
  const settled = m.settleHuntSupportSortieV2(initialized.state, { lease: active.lease, outcome: "extracted", scout: old });
  assert.equal(settled.ok, true); assert.equal(settled.state.machines[W].charges, 1);
});

test("strict restore rejects tampered operations, resources, identity and active baselines", () => {
  const valid = apply(fixture(A, { [A]: legacy(A, { health: 0 }) }), "heal", A).state;
  for (const edit of [
    s => { s.operation.cost = 0; }, s => { s.operation.totalSeconds = 1; }, s => { s.operation.remainingSeconds = NaN; },
    s => { s.animals[A].condition = "alive"; }, s => { s.animals[A].id = "foreign-animal"; },
    s => { s.machines[F].resource = 1.1; }, s => { s.machines[W].charges = 9; }, s => { s.version = 3; },
  ]) { const broken = structuredClone(valid); edit(broken); assert.equal(m.restoreHuntSupportFacilitiesV2(broken, OWNER), null); }
  const active = start(fixture(F)).state, broken = structuredClone(active); broken.activeSortie.initial.resource = 0.5;
  assert.equal(m.restoreHuntSupportFacilitiesV2(broken, OWNER), null);
  const clone = m.restoreHuntSupportFacilitiesV2(active, OWNER); clone.activeSortie.latest.goal.x = 999;
  assert.notEqual(active.activeSortie.latest.goal.x, 999);
});
