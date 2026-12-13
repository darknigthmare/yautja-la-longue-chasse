import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { build, stop } from 'esbuild';
import sharp from 'sharp';
import { readPublicAssetV252 } from '../scripts/lib/read-public-asset-v252.mjs';

const directory = mkdtempSync(join(tmpdir(), 'yautja-utility-work-v263-'));
const bundle = join(directory, 'runtime.cjs');
await build({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export * as W from './app/game/systems/homeworldUtilityWorkV263';
export * as P from './app/game/homeworldUtilityCrewPresentationV263';
export * as L from './app/game/systems/mobility/ledger';
export * as C from './app/game/systems/mobility/catalogue';
export * as R from './app/game/hunterRig';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', minify: true,
  outfile: bundle, write: true, logLevel: 'silent' });
stop(); global.gc?.();
const { W, P, L } = createRequire(import.meta.url)(bundle);
rmSync(directory, { recursive: true, force: true });
const OWNER = '2026-12-10T00:00:00.000Z';
const observation = { atCounter: true, stationary: true, visible: true, sourceReady: true, localDanger: false, suspended: false };
const results = { version: 263, status: 'running', checks: [], poses: 0, maximumContactErrorSourcePixels: 0,
  maximumFootMotionSourcePixels: 0, maximumBoneLengthChange: 0, sources: [] };
const close = (actual, expected, tolerance = 1e-7) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
function seed() {
  const state = { createdAt: OWNER, prologue: null, profile: { clanMarks: 10000, rankId: 'blooded', honor: 300 },
    mobilityV1: L.createMobilityLedger(OWNER) };
  state.mobilityV1.circulationPermit = true;
  return command(state, { type: 'buy', modelId: 'clan_hoverbike', expectedCost: 420 }).save;
}
function command(save, order) {
  const bytes = JSON.stringify(save), receipt = L.actMobility(save,
    { ...order, ownerCreatedAt: save.createdAt, expectedRevision: save.mobilityV1.revision });
  assert.equal(JSON.stringify(save), bytes, 'Native preflight/action never mutates its source');
  assert.ok(receipt.accepted, receipt.message);
  return { receipt, save: { ...save, mobilityV1: receipt.state, profile: { ...save.profile, clanMarks: receipt.clanMarks } } };
}
function worn(extra = false) {
  let save = seed();
  if (extra) save = command(save, { type: 'buy-chassis-v21', modelId: 'clan_hoverbike', expectedCost: 420 }).save;
  const target = extra ? save.mobilityV1.chassisV21.entries[0] : save.mobilityV1.owned[0];
  target.condition = 62; target.energy = 27;
  return { save, target, ...(extra ? { chassisIdV21: target.chassisIdV21 } : {}) };
}
await test('Forge V263 uses real price, exact chassis and native receipt once; repair does not recharge', () => {
  for (const extra of [false, true]) {
    const { save, target, chassisIdV21 } = worn(extra), original = JSON.stringify(save);
    const { plan, reason } = W.utilityWorkPlanV263(save, { modelId: target.id, service: 'repair', ...(chassisIdV21 ? { chassisIdV21 } : {}) });
    assert.ok(plan, reason); assert.equal(JSON.stringify(save), original);
    assert.equal(plan.cost, L.mobilityServiceQuote(save.mobilityV1, target.id, 'repair', undefined, chassisIdV21));
    assert.ok(plan.cost > 0); assert.equal(plan.command.chassisIdV21, chassisIdV21);
    const receipt = L.actMobility(save, plan.command);
    assert.ok(W.utilityWorkReceiptAcknowledgedV263(plan, receipt));
    assert.equal(receipt.clanMarks, save.profile.clanMarks - plan.cost);
    const row = extra ? receipt.state.chassisV21.entries[0] : receipt.state.owned[0];
    assert.equal(row.condition, 100); assert.equal(row.energy, 27);
    if (extra) assert.deepEqual(receipt.state.owned[0], save.mobilityV1.owned[0], 'Another copy is never repaired by the selected serial');
    assert.equal(receipt.state.repairCount, save.mobilityV1.repairCount + 1);
    const after = { ...save, mobilityV1: receipt.state, profile: { ...save.profile, clanMarks: receipt.clanMarks } };
    assert.equal(L.actMobility(after, plan.command).accepted, false, 'The identical accepted command cannot charge twice');
    assert.equal(W.utilityWorkPlanCurrentV263(after, plan), false);
    const job = W.beginUtilityPaidWorkV263(plan, receipt, observation); assert.ok(job?.receiptConfirmed);
    let state = job; for (let i = 0; i < 240; i++) state = W.stepUtilityWorkV263(state, 1, observation,
      { ownerCreatedAt: OWNER, revision: receipt.state.revision });
    assert.equal(state.stage, 'complete'); assert.deepEqual(receipt.state, plan.expectedLedger);
    assert.equal(JSON.stringify(save), original);
  }
  results.checks.push('native-paid-repair-and-secondary-chassis');
});
await test('Forge V263 recharge and a single upgrade use distinct native costs and effects', () => {
  for (const service of ['recharge', 'upgrade']) {
    const { save, target } = worn();
    const { plan } = W.utilityWorkPlanV263(save, { modelId: target.id, service, ...(service === 'upgrade' ? { module: 'cooling' } : {}) });
    assert.ok(plan); const receipt = L.actMobility(save, plan.command);
    assert.ok(W.utilityWorkReceiptAcknowledgedV263(plan, receipt)); assert.equal(receipt.state.owned[0].condition, 62);
    assert.equal(receipt.state.owned[0].energy, service === 'recharge' ? 100 : 27);
    assert.equal(receipt.state.owned[0].upgrades.cooling, service === 'upgrade' ? 1 : 0);
    assert.equal(receipt.clanMarks, save.profile.clanMarks - plan.cost);
    assert.equal(receipt.state.repairCount, save.mobilityV1.repairCount);
  }
  results.checks.push('recharge-and-one-native-module');
});
await test('Forge V263 rejects stale quotes, unavailable resources, fake acknowledgements and incompatible campaigns', () => {
  const { save, target } = worn(), selection = { modelId: target.id, service: 'repair' };
  const { plan } = W.utilityWorkPlanV263(save, selection); assert.ok(plan);
  for (const changed of [
    { ...save, createdAt: 'other-owner' },
    { ...save, profile: { ...save.profile, clanMarks: 0 } },
    { ...save, mobilityV1: { ...save.mobilityV1, revision: save.mobilityV1.revision + 1 } },
  ]) assert.equal(W.utilityWorkPlanCurrentV263(changed, plan), false);
  assert.equal(W.utilityWorkPlanV263({ ...save, profile: { ...save.profile, clanMarks: 0 } }, selection).plan, null);
  const underway = command(save, { type: 'start', modelId: target.id, loaned: false }).save;
  assert.equal(W.utilityWorkPlanV263(underway, selection).plan, null);
  assert.equal(W.utilityWorkPlanV263(save, { modelId: 'grand_trophy_hauler', service: 'repair' }).plan, null);
  const receipt = L.actMobility(save, plan.command);
  for (const fake of [{ ...receipt, accepted: false }, { ...receipt, state: null }, { ...receipt, state: save.mobilityV1 },
    { ...receipt, state: { ...receipt.state, repairCount: receipt.state.repairCount + 1 } }]) {
    assert.equal(W.utilityWorkReceiptAcknowledgedV263(plan, fake), false);
    assert.equal(W.beginUtilityPaidWorkV263(plan, fake, observation), null);
  }
  for (const field of ['atCounter', 'stationary', 'visible', 'sourceReady'])
    assert.equal(W.beginUtilityPaidWorkV263(plan, receipt, { ...observation, [field]: false }), null);
  for (const field of ['localDanger', 'suspended'])
    assert.equal(W.beginUtilityPaidWorkV263(plan, receipt, { ...observation, [field]: true }), null);
  results.checks.push('native-refusals-and-uncertain-receipts');
});
await test('V263 owned work clocks pause independently and never charge, unlock, or create cargo', () => {
  const { save } = worn(), bytes = JSON.stringify(save), current = { ownerCreatedAt: OWNER, revision: save.mobilityV1.revision };
  const job = W.beginUtilityInspectionV263(OWNER, current.revision, observation); assert.ok(job); assert.equal(job.receiptConfirmed, false);
  for (const blocked of [{ ...observation, suspended: true }, { ...observation, visible: false }, { ...observation, sourceReady: false },
    { ...observation, localDanger: true }, { ...observation, stationary: false }, { ...observation, atCounter: false }])
    assert.equal(W.stepUtilityWorkV263(job, 6, blocked, current), job);
  assert.equal(W.stepUtilityWorkV263(job, 6, observation, { ...current, ownerCreatedAt: 'other' }), job);
  assert.equal(W.stepUtilityWorkV263(job, 6, observation, { ...current, revision: current.revision + 1 }), job);
  const second = W.beginUtilityInspectionV263(OWNER, current.revision, observation);
  let first = job; for (let i = 0; i < 100; i++) first = W.stepUtilityWorkV263(first, 6, { ...observation, reducedMotion: true }, current);
  assert.equal(first.stage, 'complete'); assert.equal(second.stage, 'couple'); assert.equal(second.elapsedTicks, 0);
  assert.equal(JSON.stringify(save), bytes); assert.equal(W.stepUtilityWorkV263(job, Infinity, observation, current), job);
  results.checks.push('owner-clocks-pause-reduced-motion-no-rewards');
});
await test('Four actual modular workers preserve every bone and both planted feet throughout their two-handed gestures', () => {
  for (const station of P.UTILITY_CREW_REGISTRATION_V263.utilities) for (const [operatorIndex, operator] of station.operators.entries()) {
    for (const inspection of [true, false]) {
      const visual = P.utilityCrewVisualV263(operator, inspection);
      const baseline = P.solveUtilityCrewPoseV263(operator, visual, null, operatorIndex);
      for (let tick = 0; tick <= 300; tick += 3) {
        const state = { utilityId: station.id, ownerCreatedAt: OWNER, expectedRevision: 1, service: station.id === 'mobile_forge' ? 'repair' : 'empty-rig-inspection',
          elapsedTicks: tick, durationTicks: 300, stage: tick === 300 ? 'complete' : 'operate', receiptConfirmed: station.id === 'mobile_forge' };
        const pose = P.solveUtilityCrewPoseV263(operator, visual, state, operatorIndex);
        for (const [id, matrix] of Object.entries(pose.frame.localMatrices)) {
          const original = baseline.frame.localMatrices[id];
          if (id === 'root') continue;
          const change = Math.abs(Math.hypot(matrix.e, matrix.f) - Math.hypot(original.e, original.f));
          results.maximumBoneLengthChange = Math.max(results.maximumBoneLengthChange, change); close(change, 0);
        }
        pose.feet.forEach((point, i) => { const movement = Math.hypot(point.x - baseline.feet[i].x, point.y - baseline.feet[i].y);
          results.maximumFootMotionSourcePixels = Math.max(results.maximumFootMotionSourcePixels, movement); close(movement, 0); });
        results.maximumContactErrorSourcePixels = Math.max(results.maximumContactErrorSourcePixels, pose.contactError);
        assert.ok(pose.contactError < .02, `${operator.id} t=${tick} reach=${pose.reach}: hand error ${pose.contactError}`);
        results.poses++;
      }
      const frozen = { utilityId: station.id, elapsedTicks: 45, durationTicks: 300, stage: 'operate' };
      const a = P.solveUtilityCrewPoseV263(operator, visual, frozen, operatorIndex, true);
      const b = P.solveUtilityCrewPoseV263(operator, visual, { ...frozen, elapsedTicks: 160 }, operatorIndex, true);
      assert.deepEqual(a.frame, b.frame, 'Reduced motion holds one meaningful contact pose while the textual clock advances');
    }
  }
  results.checks.push('native-modular-anatomy-fixed-feet-measured-hands');
});
await test('V263 reuses exact V261 machinery, opaque contact points and honest missing-source behavior', async () => {
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  for (const station of P.UTILITY_CREW_REGISTRATION_V263.utilities) {
    const profile = JSON.parse(readFileSync('app/game/data/homeworldUtilityStationsV261.json', 'utf8')).profiles.find(row => row.id === station.id);
    assert.equal(station.worldWidth, profile.width, 'Each vehicle keeps its actual V261 world scale; workers do not enlarge to fit a task');
    const bytes = readPublicAssetV252(process.cwd() + '/', station.source);
    assert.equal(hash(bytes), station.sourceSha256);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [1536, 1024]);
    for (const [index, operator] of station.operators.entries()) {
      const pose = P.solveUtilityCrewPoseV263(operator, P.utilityCrewVisualV263(operator, true), null, index);
      for (const [x, y] of [...operator.hands, operator.floor, ...pose.feet.map(point => [Math.round(point.x), Math.round(point.y)])])
        assert.ok(data[(y * info.width + x) * 4 + 3] > 200, `${operator.id}: actual visible support at ${x},${y}`);
    }
    results.sources.push({ id: station.id, sha256: hash(bytes), artStatus: 'generated-unvalidated' });
  }
  const image = { complete: true, naturalWidth: 1536, naturalHeight: 1024 };
  assert.ok(P.utilityCrewImageReadyV263(image));
  for (const absent of [null, { ...image, complete: false }, { ...image, naturalWidth: 0 }, { ...image, naturalWidth: 1535 }])
    assert.equal(P.utilityCrewImageReadyV263(absent), false);
  const called = [], g = { canvas: { width: 960, height: 640 }, save() {}, restore() {}, clearRect() {}, fillRect() {},
    fillText(text) { called.push(text); }, drawImage() { assert.fail('An unavailable source must not draw work or a substitute machine'); } };
  const result = P.drawUtilityCrewSceneV263(g, 'mobile_forge', null, null);
  assert.equal(result.sourceReady, false); assert.equal(result.operatorsReady, false); assert.equal(result.selected, 0);
  assert.ok(called.some(text => text.includes('indisponible')));
  results.checks.push('source-identity-contact-alpha-failure');
});
results.status = results.checks.length === 6 ? 'PASS' : 'FAIL';
console.log(JSON.stringify(results, null, 2));
if (process.env.UTILITY_WORK_RECEIPT_V263) writeFileSync(process.env.UTILITY_WORK_RECEIPT_V263, JSON.stringify(results, null, 2) + '\n');
