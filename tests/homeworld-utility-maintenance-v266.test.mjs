import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, stop } from 'esbuild';

const directory = mkdtempSync(join(tmpdir(), 'yautja-maintenance-v266-'));
const bundle = join(directory, 'runtime.cjs');
await build({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export * as W from './app/game/systems/homeworldUtilityWorkV263';
export * as L from './app/game/systems/mobility/ledger';
export * as C from './app/game/systems/mobility/catalogue';
export * as H from './app/game/systems/mobility/chassisV21';
export * as D from './app/game/systems/mobility/derelictRecoveryV23';
export * as Course from './app/game/systems/mobility/course';
export * as S from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', minify: true,
  outfile: bundle, logLevel: 'silent' });
stop(); global.gc?.();
const { W, L, C, H, D, Course, S } = createRequire(import.meta.url)(bundle);
rmSync(directory, { recursive: true, force: true });
const OWNER = '2026-12-11T07:00:00.000Z';
const MODEL = 'clan_hoverbike';
const observation = { atCounter: true, stationary: true, visible: true, sourceReady: true, localDanger: false, suspended: false };
const results = { version: 266, status: 'running', checks: [], fixtureScope: 'Native purchases plus explicitly seeded pre-existing damage; the V23 terminal course fixture does not establish a newly played haul.' };
const full = (save, order) => ({ ...order, ownerCreatedAt: save.createdAt, expectedRevision: save.mobilityV1.revision });
const accepted = (save, order) => {
  const before = JSON.stringify(save), receipt = L.actMobility(save, full(save, order));
  assert.ok(receipt.accepted, receipt.message); assert.equal(JSON.stringify(save), before);
  return { ...save, mobilityV1: receipt.state, profile: { ...save.profile, clanMarks: receipt.clanMarks } };
};
function seed(extra = false) {
  let save = S.defaultSave(OWNER); save.prologue = null;
  save.profile.rankId = 'blooded'; save.profile.acquiredRankIdV166 = 'blooded';
  save.profile.honor = 300; save.profile.clanMarks = 10000;
  save.mobilityV1 = L.createMobilityLedger(OWNER); save.mobilityV1.circulationPermit = true;
  save = accepted(save, { type: 'buy', modelId: MODEL, expectedCost: 420 });
  if (extra) save = accepted(save, { type: 'buy-chassis-v21', modelId: MODEL, expectedCost: 420 });
  const chassisIdV21 = extra ? save.mobilityV1.chassisV21.entries[0].chassisIdV21 : undefined;
  const vehicle = H.ownedChassisV21(save.mobilityV1, MODEL, chassisIdV21);
  vehicle.condition = 62; vehicle.energy = 27; vehicle.distance = 514.75;
  vehicle.upgrades.cooling = 1; vehicle.upgrades.cargo = 2;
  vehicle.liveryV20 = { body: '#212121', trim: '#aabbcc', signal: '#224466' };
  assert.equal(L.inspectMobilityLedger(save.mobilityV1, OWNER).status, 'valid');
  return { save, chassisIdV21 };
}
function planFor(save, chassisIdV21) {
  const offer = W.utilityWorkPlanV263(save, { modelId: MODEL, service: 'maintenance-v266',
    ...(chassisIdV21 ? { chassisIdV21 } : {}) });
  assert.ok(offer.plan, offer.reason); return offer.plan;
}
async function check(name, run) {
  await test(name, async () => { await run(); results.checks.push(name); });
}

await check('V266 one native payment repairs and recharges only the selected owned chassis', () => {
  for (const extra of [false, true]) {
    const { save, chassisIdV21 } = seed(extra), before = JSON.stringify(save), plan = planFor(save, chassisIdV21);
    assert.deepEqual(plan.maintenanceQuoteV266, { repairCost: 67, rechargeCost: 30, total: 97 });
    assert.equal(plan.cost, L.mobilityServiceQuote(save.mobilityV1, MODEL, 'repair', undefined, chassisIdV21)
      + L.mobilityServiceQuote(save.mobilityV1, MODEL, 'recharge', undefined, chassisIdV21));
    const result = L.actMobility(save, plan.command); assert.ok(result.accepted, result.message);
    assert.ok(W.utilityWorkReceiptAcknowledgedV263(plan, result));
    assert.equal(result.state.revision, save.mobilityV1.revision + 1);
    assert.equal(result.state.spentMarks, save.mobilityV1.spentMarks + 97);
    assert.equal(result.clanMarks, save.profile.clanMarks - 97);
    assert.equal(result.state.repairCount, save.mobilityV1.repairCount + 1);
    const old = H.ownedChassisV21(save.mobilityV1, MODEL, chassisIdV21);
    const after = H.ownedChassisV21(result.state, MODEL, chassisIdV21);
    assert.deepEqual(after, { ...old, condition: 100, energy: 100 });
    if (extra) assert.deepEqual(result.state.owned, save.mobilityV1.owned);
    assert.equal(JSON.stringify(save), before);
    assert.deepEqual(Object.keys(result.state).sort(), Object.keys(save.mobilityV1).sort(), 'No acquisition or persistent maintenance ledger is added');
    const next = { ...save, mobilityV1: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
    assert.equal(L.actMobility(next, plan.command).accepted, false, 'An already confirmed command is stale');
    assert.equal(W.utilityWorkPlanCurrentV263(next, plan), false);
    assert.equal(W.utilityWorkPlanV263(next, plan.selection).plan, null, 'A complete chassis cannot pay again');
  }
});

await check('V266 charges only missing work, preserves separate services and never maintains a mount', () => {
  for (const [condition, energy, repair, recharge] of [[100, 27, 0, 30], [62, 100, 67, 0], [99.99, 99.99, 1, 1]]) {
    const { save } = seed(); Object.assign(save.mobilityV1.owned[0], { condition, energy });
    const plan = planFor(save);
    assert.deepEqual(plan.maintenanceQuoteV266, { repairCost: repair, rechargeCost: recharge, total: repair + recharge });
    const result = L.actMobility(save, plan.command); assert.ok(result.accepted);
    assert.equal(result.state.repairCount, save.mobilityV1.repairCount + Number(repair > 0));
    assert.equal(result.clanMarks, save.profile.clanMarks - repair - recharge);
  }
  const { save } = seed(); const healthy = structuredClone(save);
  healthy.mobilityV1.owned[0].condition = 100; healthy.mobilityV1.owned[0].energy = 100;
  assert.equal(L.mobilityMaintenanceQuoteV266(healthy.mobilityV1, MODEL), null);
  for (const service of ['repair', 'recharge']) {
    const plan = W.utilityWorkPlanV263(save, { modelId: MODEL, service }).plan;
    assert.ok(plan); assert.equal(plan.maintenanceQuoteV266, undefined);
    const result = L.actMobility(save, plan.command); assert.ok(result.accepted);
    assert.equal(result.state.owned[0].condition, service === 'repair' ? 100 : 62);
    assert.equal(result.state.owned[0].energy, service === 'recharge' ? 100 : 27);
  }
  const mount = C.MOBILITY_CATALOGUE.find(row => row.kind === 'mount' && row.acquisitionMode === 'quest');
  assert.ok(mount);
  const mounts = structuredClone(save.mobilityV1); mounts.owned.push({ id: mount.id, acquiredBy: 'quest',
    condition: 62, energy: 27, bond: 50, upgrades: C.emptyMobilityLevels(), distance: 0 });
  assert.equal(L.inspectMobilityLedger(mounts, OWNER).status, 'valid');
  assert.equal(L.mobilityMaintenanceQuoteV266(mounts, mount.id), null);
});

await check('V266 refuses stale cost components, serials, revisions, owners and unaffordable work without any partial result', () => {
  const { save, chassisIdV21 } = seed(true), plan = planFor(save, chassisIdV21);
  const before = JSON.stringify(save);
  for (const changed of [
    { expectedCost: 96 }, { expectedRepairCost: 66, expectedRechargeCost: 31 },
    { expectedRechargeCost: -1 }, { chassisIdV21: 'chassis-v21-9999' },
    { modelId: 'mobile_forge' }, { modelId: 'grand_trophy_hauler' },
    { ownerCreatedAt: '2026-12-10T00:00:00.000Z' }, { expectedRevision: plan.command.expectedRevision + 1 },
  ]) {
    const refused = L.actMobility(save, { ...plan.command, ...changed });
    assert.equal(refused.accepted, false); assert.equal(refused.state, null);
    assert.equal(refused.clanMarks, save.profile.clanMarks); assert.equal(JSON.stringify(save), before);
  }
  for (const changed of [
    { ...save, profile: { ...save.profile, clanMarks: 96 } },
    { ...save, mobilityV1: { ...save.mobilityV1, recoveryDebt: 20, recoveryCount: 1 } },
    { ...save, mobilityV1: { ...save.mobilityV1, spentMarks: 999999950 } },
    { ...save, mobilityV1: { ...save.mobilityV1, repairCount: 1000000000 } },
    accepted(save, { type: 'start', modelId: MODEL, loaned: false }),
  ]) {
    const bytes = JSON.stringify(changed);
    const refused = L.actMobility(changed, { ...plan.command, expectedRevision: changed.mobilityV1.revision });
    assert.equal(refused.accepted, false); assert.equal(refused.state, null);
    assert.equal(refused.clanMarks, changed.profile.clanMarks); assert.equal(JSON.stringify(changed), bytes);
  }
});

await check('V266 handles the existing restored V23 serial without repairing the historical bike or its carrier', () => {
  let { save } = seed(); const cfg = D.DERELICT_RECOVERY_V23;
  // Explicit pre-existing entitlement and terminal course fixtures, as in the
  // native V23 contract tests. This is not a claim that the QA played a haul.
  save.mobilityV1.owned.push({ id: cfg.carrierModelId, acquiredBy: 'quest', condition: 92, energy: 95,
    bond: 0, upgrades: C.emptyMobilityLevels(), distance: 330 });
  save.mobilityV1.trophyHallRefit = { trophyId: 'qa-prior-exhibited-trophy', marks: 120 };
  save.mobilityV1.spentMarks += 120;
  save = accepted(save, { type: 'authorize-derelict-v23' });
  save = accepted(save, { type: 'start', modelId: cfg.carrierModelId, loaned: false, route: cfg.route });
  const active = save.mobilityV1.active;
  const terminal = { ...active.course, x: 140, y: 490, heading: 0, speed: 0, tick: 1200,
    energy: 77, condition: 83, distance: 2500, impacts: 0, npcTicks: [0, 0], checkpoint: 3,
    cargoKg: 0, cargoDelivered: true };
  assert.ok(Course.validMobilityCourse(terminal, cfg.route)); assert.ok(Course.mobilityCoursePassed(terminal));
  save.mobilityV1.active = { ...active, course: terminal };
  Object.assign(save.mobilityV1.owned.find(row => row.id === cfg.carrierModelId), { condition: 83, energy: 77 });
  save = accepted(save, { type: 'return', runId: active.id });
  save = accepted(save, { type: 'commission-derelict-v23', runId: active.id, expectedCost: cfg.restorationMarks });
  const plan = planFor(save, cfg.chassisIdV21), before = structuredClone(save.mobilityV1);
  const result = L.actMobility(save, plan.command); assert.ok(result.accepted, result.message);
  assert.deepEqual(result.state.owned, before.owned);
  assert.deepEqual(result.state.derelictV23.commissioned.vehicle, {
    ...before.derelictV23.commissioned.vehicle, condition: 100, energy: 100,
  });
  assert.equal(result.state.derelictV23.commissioned.commissionRevision, before.derelictV23.commissioned.commissionRevision);
  assert.equal(H.chassisCountV21(result.state, MODEL), H.chassisCountV21(before, MODEL));
});

await check('V266 paid gestures accept only the complete native receipt and never change their accepted quote', () => {
  const { save } = seed(), plan = planFor(save), quote = JSON.stringify(plan.maintenanceQuoteV266);
  const receipt = L.actMobility(save, plan.command); assert.ok(receipt.accepted);
  const partial = structuredClone(receipt); partial.state.owned[0].energy = 27;
  assert.equal(W.utilityWorkReceiptAcknowledgedV263(plan, partial), false);
  assert.equal(W.beginUtilityPaidWorkV263(plan, partial, observation), null);
  for (const block of [{ suspended: true }, { atCounter: false }, { sourceReady: false }, { stationary: false }, { localDanger: true }])
    assert.equal(W.beginUtilityPaidWorkV263(plan, receipt, { ...observation, ...block }), null);
  let job = W.beginUtilityPaidWorkV263(plan, receipt, observation); assert.ok(job);
  for (let n = 0; n < 60; n++) job = W.stepUtilityWorkV263(job, 6, observation,
    { ownerCreatedAt: OWNER, revision: receipt.state.revision });
  assert.equal(job.stage, 'complete'); assert.equal(JSON.stringify(plan.maintenanceQuoteV266), quote);
  assert.equal(plan.cost, 97); assert.deepEqual(receipt.state, plan.expectedLedger);
});

function storage() {
  const data = new Map(); let fault = '';
  const disk = {
    getItem: key => data.get(key) ?? null,
    setItem(key, value) { if (fault === 'before') throw new DOMException('QA quota', 'QuotaExceededError');
      data.set(key, value); if (fault === 'after') throw new DOMException('QA acknowledgement', 'QuotaExceededError'); },
    removeItem: key => data.delete(key), clear: () => data.clear(), key: n => [...data.keys()][n] ?? null,
    get length() { return data.size; },
  };
  return { disk, data, fault: value => { fault = value; } };
}
function requested(save, result) {
  return { ...save, mobilityV1: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
}

await check('V266 save/load preserves one paid complete service and legacy saves require no new field', () => {
  const { save, chassisIdV21 } = seed(true), { disk, data } = storage(), key = 'qa-maintenance-v266';
  const first = S.writeSaveWithStatus(save, disk, key); assert.ok(first.persisted, first.failure);
  const oldKeys = Object.keys(first.save.mobilityV1).sort(), plan = planFor(first.save, chassisIdV21);
  const result = L.actMobility(first.save, plan.command), written = S.writeSaveWithStatus(requested(first.save, result), disk, key);
  assert.ok(written.persisted, written.failure);
  const bytes = data.get(key), loaded = S.loadSaveWithStatus(disk, key);
  assert.ok(loaded.loaded); assert.equal(data.get(key), bytes);
  assert.deepEqual(loaded.save.mobilityV1, result.state); assert.equal(loaded.save.profile.clanMarks, result.clanMarks);
  assert.deepEqual(Object.keys(loaded.save.mobilityV1).sort(), oldKeys);
  assert.equal(L.actMobility(loaded.save, plan.command).accepted, false);
});

await check('V266 a storage failure keeps the original resources, then retries one complete service', () => {
  const { save } = seed(), { disk, data, fault } = storage(), key = 'qa-maintenance-v266-failed';
  const first = S.writeSaveWithStatus(save, disk, key); assert.ok(first.persisted);
  const before = data.get(key), plan = planFor(first.save), result = L.actMobility(first.save, plan.command);
  fault('before'); const failed = S.writeSaveWithStatus(requested(first.save, result), disk, key);
  assert.equal(failed.persisted, false); assert.equal(data.get(key), before);
  assert.deepEqual(first.save.mobilityV1.owned[0], save.mobilityV1.owned[0]);
  fault(''); assert.equal(S.reconcileSaveWrite(failed, OWNER, disk, key).status, 'retry');
  const retried = S.writeSaveWithStatus(requested(first.save, result), disk, key);
  assert.ok(retried.persisted, retried.failure);
  assert.deepEqual(retried.save.mobilityV1, result.state); assert.equal(retried.save.profile.clanMarks, first.save.profile.clanMarks - 97);
});

await check('V266 an uncertain acknowledgement reconciles the already written full service without another debit', () => {
  const { save } = seed(), { disk, data, fault } = storage(), key = 'qa-maintenance-v266-uncertain';
  const first = S.writeSaveWithStatus(save, disk, key); assert.ok(first.persisted);
  const plan = planFor(first.save), result = L.actMobility(first.save, plan.command);
  fault('after'); const failed = S.writeSaveWithStatus(requested(first.save, result), disk, key);
  assert.equal(failed.persisted, false);
  const durable = JSON.parse(data.get(key));
  assert.equal(durable.mobilityV1.owned[0].condition, 100); assert.equal(durable.mobilityV1.owned[0].energy, 100);
  assert.equal(durable.profile.clanMarks, first.save.profile.clanMarks - 97);
  const bytes = data.get(key); fault('');
  const reconciled = S.reconcileSaveWrite(failed, OWNER, disk, key);
  assert.equal(reconciled.status, 'confirmed'); assert.equal(data.get(key), bytes);
  assert.deepEqual(reconciled.save.mobilityV1, result.state);
  assert.equal(L.actMobility(reconciled.save, plan.command).accepted, false);
});

await check('V266 a newer stored campaign is retained when an old maintenance quote reaches the writer', () => {
  const { save } = seed(), { disk, data } = storage(), key = 'qa-maintenance-v266-stale';
  const first = S.writeSaveWithStatus(save, disk, key); assert.ok(first.persisted);
  const plan = planFor(first.save), result = L.actMobility(first.save, plan.command);
  const other = { ...first.save, profile: { ...first.save.profile, clanMarks: first.save.profile.clanMarks + 1 } };
  data.set(key, JSON.stringify(other)); const newerBytes = data.get(key);
  const failed = S.writeSaveWithStatus(requested(first.save, result), disk, key);
  assert.equal(failed.persisted, false); assert.equal(failed.failure, 'save-conflict'); assert.equal(data.get(key), newerBytes);
});

results.status = results.checks.length === 9 ? 'PASS' : 'FAIL';
console.log(JSON.stringify(results, null, 2));
if (process.env.UTILITY_MAINTENANCE_RECEIPT_V266)
  writeFileSync(process.env.UTILITY_MAINTENANCE_RECEIPT_V266, JSON.stringify(results, null, 2) + '\n');
