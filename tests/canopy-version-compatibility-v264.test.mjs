import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync, stop } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const compiled = buildSync({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export * as W from './app/game/systems/homeworldOpenWorldV225';
export * as F from './app/game/systems/homeworldCanopyFlightV262';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
export { actMobility, createMobilityLedger } from './app/game/systems/mobility/ledger';
export { emptyMobilityLevels } from './app/game/systems/mobility/catalogue';
` }, bundle: true, platform: 'node', format: 'cjs', write: false });
stop(); const loaded = { exports: {} };
new Function('module', 'exports', 'require', compiled.outputFiles[0].text)(loaded, loaded.exports, createRequire(import.meta.url));
const { W, F, CP, actMobility, createMobilityLedger, emptyMobilityLevels } = loaded.exports;
const frozen = JSON.parse(readFileSync(new URL('./fixtures/canopy-legacy-v263-v264.json', import.meta.url), 'utf8'));
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const setup = { ...frozen.setup, canopyFlightVersion: 264 };
const hash = state => createHash('sha256').update(JSON.stringify(state)).digest('hex');
function runScenario(row, version) {
  const content = { ...frozen.setup, canopyFlightVersion: version };
  if (row.segments) return W.replayOpenTravelV227('canopy_glider', frozen.start, content, row.segments);
  let state = W.createOpenWorldV225('canopy_glider', { ...content, ...frozen.start });
  if (row.id === 'terrace-flight-v263') {
    const site = F.canopyLaunchSitesV262().find(site => site.id === row.siteId);
    Object.assign(state, { x: site.x, y: site.y, heading: site.heading, enemies: {}, patrols: {}, companions: [] });
    state = W.stepOpenWorldV225(state, { ...idle, launchCanopyV262: true }).state;
    for (let i = 1; i < row.ticks; i++) state = W.stepOpenWorldV225(state, idle).state;
    return state;
  }
  for (let i = 0; i < row.ticks; i++) state = W.stepOpenWorldV225(state,
    { ...idle, throttle: 1, boost: true, steer: i < 40 ? 1 : 0 }).state;
  return state;
}
function campaign() {
  const createdAt = '2026-12-11T00:00:00.000Z', mobilityV1 = createMobilityLedger(createdAt);
  mobilityV1.circulationPermit = true;
  mobilityV1.owned.push({ id: 'canopy_glider', acquiredBy: 'quest', condition: 88, energy: 0,
    distance: 0, bond: 0, upgrades: emptyMobilityLevels() });
  return { createdAt, profile: { rankId: 'blooded', honor: 300, clanMarks: 500 }, appearance: {}, loadout: { weaponIds: [] },
    inventory: { unlockedGearIds: [] }, homeworld: { expeditions: {} }, mobilityV1 };
}

test('four complete V263 states still match the hashes captured before V264 edits', () => {
  assert.equal(frozen.sourceCommit, '138476802d5d671eae4cf7f1b193d8c1391d06d8');
  assert.equal(frozen.capturedBeforeV264Edits, true);
  for (const row of frozen.rows) assert.equal(hash(runScenario(row, 263)), row.sha256, row.id);
});

test('V264 changes presentation selection only: ground, flight, ownership and interrupted carrying retain V263 physics', () => {
  for (const row of frozen.rows) {
    const state = runScenario(row, 264);
    assert.equal(state.canopyFlightVersion, 264);
    const normalized = { ...state, canopyFlightVersion: 263 };
    assert.equal(hash(normalized), row.sha256, row.id);
  }
});

test('only the explicit supported Canopy revisions enable flight input; future and incompatible contexts remain invalid', () => {
  for (const version of [262, 263, 264]) {
    const content = { ...setup, canopyFlightVersion: version };
    assert.equal(W.validTravelSetupV227(content), true);
    assert.equal(W.validTravelSegmentsV227([[0, 0, F.CANOPY_FLIGHT_FLAG_V262, 1]], content), true);
  }
  for (const version of [0, 261, 265, 999, '264', null]) {
    assert.equal(W.validTravelSetupV227({ ...setup, canopyFlightVersion: version }), false);
  }
  assert.equal(W.validTravelSegmentsV227([[0, 0, F.CANOPY_FLIGHT_FLAG_V262, 1]], { ...setup, canopyFlightVersion: undefined }), false);
  for (const extra of [{ worldVersion: 225 }, { roadNetworkVersion: undefined }, { traversalMobilityVersion: undefined }])
    assert.equal(W.validTravelSetupV227({ ...setup, ...extra }), false);
  for (const modelId of ['clan_hoverbike', 'foot']) {
    const state = W.createOpenWorldV225(modelId, setup);
    assert.equal(state.canopyFlightVersion, undefined); assert.equal(state.canopyFlightV262, undefined);
  }
});

test('the V264 departure and checkpoint preserve an exhausted owned glider, its carry stream and a fresh lease', () => {
  const save = campaign(), source = structuredClone(save);
  const baseline = CP.createTraversalBaselineV236(save, { modelId: 'canopy_glider', isMount: false }, setup);
  assert.ok(baseline); assert.equal(baseline.energy, 0); assert.equal(baseline.setup.canopyFlightVersion, 264);
  const row = frozen.rows.find(row => row.id === 'carry-and-walk-v263');
  const checkpoint = CP.newTraversalCheckpointV236(baseline, 'v264-replay-run-0001', 'v264-replay-lease-0001', save.createdAt);
  checkpoint.segments = structuredClone(row.segments);
  assert.equal(CP.validTraversalCheckpointV236(checkpoint), true);
  const resumed = CP.resumeTraversalCheckpointV236(JSON.parse(JSON.stringify(checkpoint)));
  assert.ok(resumed); assert.equal(resumed.state.canopyFlightVersion, 264); assert.ok(resumed.state.canopyCarryV262.carried);
  assert.equal(resumed.state.canopyCarryV262.carried.energy, 0); assert.equal(resumed.state.canopyCarryV262.carried.condition, 88);
  assert.equal(resumed.state.mobilityV238.parked, null);
  const replacement = { ...checkpoint, sequence: checkpoint.sequence + 1, leaseId: 'v264-replay-lease-0002' };
  const values = new Map([[CP.TRAVERSAL_CHECKPOINT_KEY_V236, JSON.stringify(checkpoint)]]);
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  assert.equal(CP.writeTraversalCheckpointV236(replacement, checkpoint, storage).persisted, true);
  assert.equal(CP.writeTraversalCheckpointV236({ ...checkpoint, sequence: 99 }, checkpoint, storage).persisted, false,
    'an older writer cannot overwrite the fresh lease');
  assert.deepEqual(save, source);
});

test('returning the replayed V264 trip updates the same owned hull without adding an item, charge or reward', () => {
  const save = campaign(), baseline = CP.createTraversalBaselineV236(save, { modelId: 'canopy_glider', isMount: false }, setup);
  const segments = frozen.rows.find(row => row.id === 'carry-and-walk-v263').segments;
  const result = actMobility(save, { type: 'open-travel', modelId: 'canopy_glider', setup: baseline.setup, segments,
    expectedRevision: save.mobilityV1.revision, ownerCreatedAt: save.createdAt });
  assert.equal(result.accepted, true, result.message); assert.equal(result.state.owned.length, 1);
  assert.equal(result.state.owned[0].id, 'canopy_glider'); assert.equal(result.state.owned[0].energy, 0);
  assert.equal(result.state.owned[0].condition, 88); assert.equal(result.state.owned[0].distance, 0,
    'walking a carried hull never counts as driven transport distance');
  assert.equal(result.clanMarks, save.profile.clanMarks);
  const stale = actMobility({ ...save, mobilityV1: result.state }, { type: 'open-travel', modelId: 'canopy_glider', setup: baseline.setup, segments,
    expectedRevision: save.mobilityV1.revision, ownerCreatedAt: save.createdAt });
  assert.equal(stale.accepted, false);
});

test('an old V263 checkpoint is not upgraded and a forged V264 checkpoint on another model is refused', () => {
  const save = campaign(), baseline = CP.createTraversalBaselineV236(save, { modelId: 'canopy_glider', isMount: false }, frozen.setup);
  const cp = CP.newTraversalCheckpointV236(baseline, 'v263-retained-run-0001', 'v263-retained-lease-0001', save.createdAt);
  cp.segments = [[1, 0, 2, 90]];
  assert.equal(CP.validTraversalCheckpointV236(cp), true);
  assert.equal(CP.resumeTraversalCheckpointV236(cp).state.canopyFlightVersion, 263);
  for (const change of [{ modelId: 'clan_hoverbike' }, { isMount: true }])
    assert.equal(CP.validTraversalCheckpointV236({ ...cp, baseline: { ...cp.baseline, ...change,
      setup: { ...cp.baseline.setup, canopyFlightVersion: 264 } } }), false);
  assert.equal(CP.validTraversalCheckpointV236({ ...cp, baseline: { ...cp.baseline,
    setup: { ...cp.baseline.setup, canopyFlightVersion: 265 } } }), false);
});
