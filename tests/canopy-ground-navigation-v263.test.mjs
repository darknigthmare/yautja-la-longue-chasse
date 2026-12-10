import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync, stop } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const compiled = buildSync({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: [
  'export * from "./app/game/systems/homeworldOpenWorldV225";',
  'export * from "./app/game/systems/homeworldCanopyFlightV262";',
  'export * from "./app/game/systems/homeworldCanopyGroundV263";',
  'export * from "./app/game/systems/homeworldNavigationCacheV263";',
  'export * from "./app/game/systems/homeworldTraversalCheckpointV236";',
  'export { actMobility, createMobilityLedger } from "./app/game/systems/mobility/ledger";',
  'export { emptyMobilityLevels } from "./app/game/systems/mobility/catalogue";',
].join('\n') }, bundle: true, platform: 'node', format: 'cjs', write: false });
stop(); const loaded = { exports: {} };
new Function('module', 'exports', 'require', compiled.outputFiles[0].text)(loaded, loaded.exports, createRequire(import.meta.url));
const W = loaded.exports;
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const opt = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
  canopyCarryVersion: 262, canopyCarryBackBlockedV262: false, rulesVersion: 2 };
const versions = { ...opt, canopyFlightVersion: 263 };
const setup = { ...versions, companions: [], convoy: null, expeditions: [] };
const fresh = extra => W.createOpenWorldV225('canopy_glider', { ...versions, ...extra });
const run = (state, inputs) => inputs.reduce((s, input) => W.stepOpenWorldV225(s, input).state, state);
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const site = () => W.canopyLaunchSitesV262().find(s => s.id === 'pillar-jungle-district-4-terrasse-launch-v262');

test('four fixed V262 / V238 simulations retain the complete pre-edit state hash, including resources and ownership', () => {
  // Captured before editing from local V262 062d30f0; equivalent remote tree
  // 74958b1d5e2ac30d44cde7f7259ffa6a5aadf291. This is not a regenerated oracle.
  const frozen = JSON.parse(readFileSync(new URL('./fixtures/canopy-legacy-v262.json', import.meta.url), 'utf8'));
  for (const row of frozen) {
    let state = W.createOpenWorldV225(row.model, { ...opt, ...(row.id === 'historical238' ? {} : { canopyFlightVersion: 262 }), energy: 70, condition: 90 });
    if (row.id === 'exercise262') Object.assign(state, { x: site().x, y: site().y, heading: site().heading, enemies: {}, companions: [], patrols: {} });
    for (let i = 0; i < row.ticks; i++) state = W.stepOpenWorldV225(state, row.id === 'exercise262'
      ? { ...idle, launchCanopyV262: i === 0 }
      : { ...idle, throttle: i < 80 ? 1 : -1, steer: i < 30 ? 1 : 0, boost: i < 50, launchCanopyV262: i === 0 }).state;
    assert.equal(hash(state), row.sha256, row.id);
  }
});

test('V263 throttle and boost cannot drive a grounded Canopy, spend energy, create heat or increment distance', () => {
  for (const energy of [0, 70]) {
    const before = fresh({ energy }), copy = structuredClone(before);
    const after = run(before, Array.from({ length: 180 }, (_, i) => ({ ...idle, throttle: i < 100 ? 1 : -1, boost: true })));
    assert.deepEqual(before, copy, 'source state is never changed');
    for (const key of ['x', 'y', 'energy', 'condition', 'distance', 'heat']) assert.equal(after[key], before[key], key);
    assert.equal(after.speed, 0); assert.equal(after.mobilityV238.transportDistance, 0);
    assert.equal(after.canopyFlightV262.flightTicks, 0);
  }
});

test('a pilot can orient without battery; full-wing pivot sweep refuses an obstruction without moving or causing artificial wear', () => {
  const start = fresh({ energy: 0 }), ground = W.CANOPY_ENVIRONMENT_V262.sample(start);
  const env = { sample: () => ground, clear: () => true, landable: () => true, current: () => null };
  const events = [], x = start.x, y = start.y;
  assert.equal(W.stepCanopyGroundV263(start, { ...idle, steer: 1 }, events, env), true);
  assert.ok(start.heading > 0); assert.equal(start.energy, 0); assert.equal(start.x, x); assert.equal(start.y, y);
  const heading = start.heading, condition = start.condition, angles = [];
  W.stepCanopyGroundV263(start, { ...idle, steer: -1 }, events, { ...env, clear: (...args) => { angles.push(args[3]); return false; } });
  assert.equal(start.heading, heading); assert.equal(start.condition, condition); assert.equal(angles.length, 1);
  assert.match(start.roadAccessBlock, /ailes/); assert.equal(events.length, 1);
  W.stepCanopyGroundV263(start, { ...idle, steer: -1 }, events, { ...env, clear: () => false });
  assert.equal(events.length, 1, 'held blocked steering does not flood the feed');
});

test('dismounting restores real pedestrian motion while the parked glider retains its resources', () => {
  let state = fresh({ energy: 0 }); state = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
  assert.equal(state.mode, 'foot'); const parked = structuredClone(state.mobilityV238.parked);
  const after = run(state, Array.from({ length: 90 }, () => ({ ...idle, throttle: 1 })));
  assert.ok(after.distance > 20); assert.equal(after.mobilityV238.parked.energy, 0);
  assert.equal(after.mobilityV238.parked.x, parked.x); assert.equal(after.mobilityV238.parked.y, parked.y);
  assert.equal(after.mobilityV238.transportDistance, 0);
  const released = W.stepOpenWorldV225(state, idle).state;
  assert.equal(W.traversalMobilityActionV238(released).available, true, 'a healthy passive hull can be remounted with an empty reserve');
  const mounted = W.stepOpenWorldV225(released, { ...idle, toggleMobility: true }).state;
  assert.equal(mounted.mode, 'vehicle'); assert.equal(mounted.energy, 0); assert.equal(mounted.mobilityV238.parked, null);
});

test('the same real terrace launches and lands V263 at zero energy; post-landing boost cannot turn it into a ground vehicle', () => {
  let state = fresh({ energy: 0 }); Object.assign(state, { x: site().x, y: site().y, heading: site().heading, enemies: {}, patrols: {}, companions: [] });
  state = W.stepOpenWorldV225(state, { ...idle, launchCanopyV262: true }).state;
  assert.equal(W.canopyAirborneV262(state), true);
  for (let i = 0; W.canopyAirborneV262(state) && i < 2000; i++) state = W.stepOpenWorldV225(state, idle).state;
  assert.equal(state.canopyFlightV262.landings, 1); assert.equal(state.canopyFlightV262.hardLandings, 0);
  const landed = structuredClone(state); state = run(state, Array.from({ length: 120 }, () => ({ ...idle, throttle: 1, boost: true })));
  assert.equal(state.x, landed.x); assert.equal(state.y, landed.y); assert.equal(state.energy, 0);
  assert.equal(state.distance, landed.distance); assert.equal(state.canopyFlightV262.landings, 1);
});

test('V263 is explicit in compressed recording and replay; unsupported versions and old launch-bit injection remain rejected', () => {
  assert.equal(W.validTravelSetupV227(setup), true);
  assert.equal(W.validTravelSetupV227({ ...setup, canopyFlightVersion: 264 }), false);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 16384, 1]], setup), true);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 16384, 1]], { ...setup, canopyFlightVersion: undefined }), false);
  const segments = []; let live = fresh({ energy: 0 });
  for (let i = 0; i < 120; i++) {
    const input = { ...idle, steer: i < 40 ? 1 : 0, throttle: 1, boost: true, launchCanopyV262: i === 80 };
    W.encodeTravelInputV227(segments, input); live = W.stepOpenWorldV225(live, input).state;
  }
  assert.deepEqual(W.replayOpenTravelV227('canopy_glider', { energy: 0, condition: 100 }, setup, segments), live);
});

function saveWithGlider(energy = 0) {
  const owner = '2026-12-10T12:00:00.000Z'; const ledger = W.createMobilityLedger(owner); ledger.circulationPermit = true;
  ledger.owned.push({ id: 'canopy_glider', acquiredBy: 'quest', condition: 90, energy, distance: 0, bond: 0, upgrades: W.emptyMobilityLevels() });
  return { createdAt: owner, profile: { rankId: 'blooded', honor: 300, clanMarks: 500 }, appearance: {}, loadout: { weaponIds: [] },
    inventory: { unlockedGearIds: [] }, homeworld: { expeditions: {} }, mobilityV1: ledger };
}
test('real departure, checkpoint and ledger accept an empty reserve only for the opted-in passive Canopy', () => {
  const save = saveWithGlider(), before = structuredClone(save), selection = { modelId: 'canopy_glider', isMount: false };
  assert.equal(W.createTraversalBaselineV236(save, selection, { ...opt, canopyFlightVersion: 262 }), null);
  const baseline = W.createTraversalBaselineV236(save, selection, versions); assert.ok(baseline);
  assert.equal(baseline.energy, 0); assert.equal(baseline.setup.canopyFlightVersion, 263);
  const cp = W.newTraversalCheckpointV236(baseline, 'run-v263-zero-001', 'lease-v263-zero-001', save.createdAt);
  cp.segments = [[1, 0, 2, 90]];
  assert.equal(W.validTraversalCheckpointV236(cp), true);
  assert.equal(W.resumeTraversalCheckpointV236(cp).state.energy, 0);
  const result = W.actMobility(save, { type: 'open-travel', modelId: 'canopy_glider', setup: baseline.setup, segments: cp.segments,
    expectedRevision: 0, ownerCreatedAt: save.createdAt });
  assert.equal(result.accepted, true, result.message); assert.equal(result.state.owned[0].energy, 0);
  assert.equal(result.state.owned[0].distance, 0); assert.equal(result.clanMarks, save.profile.clanMarks);
  assert.deepEqual(save, before);
  const foreign = { ...cp, baseline: { ...cp.baseline, modelId: 'clan_hoverbike' } };
  assert.equal(W.validTraversalCheckpointV236(foreign), false);
});

test('guidance is immediately available on selection and cached until destination, mode, eligibility or off-road threshold changes', () => {
  const state = W.createOpenWorldV225('foot', opt), target = { x: state.x + 70, y: state.y, label: 'Courte approche' };
  const empty = W.EMPTY_NAVIGATION_CACHE_V263, first = W.advanceNavigationCacheV263(empty, state, target, false);
  assert.ok(first.route); assert.ok(first.origin);
  assert.equal(W.advanceNavigationCacheV263(first, { ...state, tick: 6 }, target, false), first);
  assert.equal(W.advanceNavigationCacheV263(first, { ...state, tick: 59, x: state.x + 2500 }, target, false), first);
  const after = W.advanceNavigationCacheV263(first, { ...state, tick: 60, x: state.x + 2500 }, target, false);
  assert.notEqual(after, first, 'off-road movement replans after 60 ticks');
  assert.notEqual(W.advanceNavigationCacheV263(first, state, { ...target, x: target.x + 15 }, false), first);
  assert.notEqual(W.advanceNavigationCacheV263(first, { ...state, energy: 0 }, target, false), first);
  assert.equal(W.advanceNavigationCacheV263(first, state, target, true), empty);
  assert.equal(W.advanceNavigationCacheV263(first, state, null, false), empty);
  assert.equal(W.advanceNavigationCacheV263(first, { ...state, worldVersion: 225 }, target, false), empty);
});

test('mounted V263 guidance explains carrying or flight instead of drawing a fictitious driving route', () => {
  const state = fresh(), target = { x: state.x + 500, y: state.y, label: 'Bord de lancement' };
  let cache = W.advanceNavigationCacheV263(W.EMPTY_NAVIGATION_CACHE_V263, state, target, false);
  assert.deepEqual(cache.route.points, []); assert.match(cache.route.message, /porte le Canopy/);
  const airborne = { ...state, canopyFlightV262: { ...state.canopyFlightV262, phase: 'gliding' } };
  cache = W.advanceNavigationCacheV263(cache, airborne, target, false); assert.match(cache.route.message, /En vol/);
  const foot = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
  cache = W.advanceNavigationCacheV263(cache, foot, target, false); assert.doesNotMatch(cache.route.message, /porte le Canopy|En vol/);
});
