import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const E = loader.load('app/game/systems/homeworldExplorationV232.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const M = loader.load('app/game/systems/mobility/ledger.ts');
const S = loader.load('app/game/save.ts');
const owner = '2026-12-04T09:00:00.000Z';
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const emptySetup = { companions: [], convoy: null, expeditions: [] };
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function vehicle() {
  const save = S.defaultSave(owner);
  save.profile.rankId = 'blooded'; save.profile.honor = 300; save.profile.clanMarks = 10000;
  save.mobilityV1 = M.createMobilityLedger(owner); save.mobilityV1.circulationPermit = true;
  const bought = M.actMobility(save, { type: 'buy', modelId: 'clan_hoverbike', expectedCost: 420, expectedRevision: 0, ownerCreatedAt: owner });
  assert.equal(bought.accepted, true, bought.message);
  return { ...save, mobilityV1: bought.state, profile: { ...save.profile, clanMarks: bought.clanMarks } };
}
function memory() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
}
function fieldState(mode, point) {
  return { ...W.createOpenWorldV225(mode === 'foot' ? 'foot' : mode === 'mount' ? 'kha_rha' : 'clan_hoverbike',
    { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, isMount: mode === 'mount' }),
  ...point, enemies: {}, companions: [], patrols: {} };
}

test('V237 compatibility: historical V225, V231 and V232 full replays retain the pre-change fingerprints', () => {
  // Recorded from production simulation at db99136, before adding any V237 import or branch.
  const cases = [
    ['foot', {}, false, 'a475a7b979b97c4b7e96b2db82e3f776d397088fa1b7f3ec686ca8264ef8bd7c'],
    ['clan_hoverbike', { worldVersion: 231 }, false, 'f06e573482a73d9baf5aadce0d91b02a50c37a61c8f6d5a98674504ba45d330e'],
    ['foot', { worldVersion: 231, explorationVersion: 232 }, false, 'ce882286173e2c4e53be092217d0bb5541c25c07d5901d075f279b159bdb3408'],
    ['kha_rha', { worldVersion: 231, explorationVersion: 232 }, true, 'c80b90fad5b217e90c277a7c9bf4e1955c8006c19387c53c68e2bef0b0023c6e'],
  ];
  const companions = [{ kind: 'hound', id: 'legacy-dog', name: 'Pisteur', bond: 100 }, { kind: 'recruit', id: 'legacy-recruit', name: 'Éclaireur', bond: 100 }];
  const segments = [[1,0,0,480], [1,1,2,70], [1,0,0,640], [0,-1,1,60], [-1,0,0,120], [0,0,4,1]];
  for (const [modelId, version, isMount, expected] of cases) {
    const setup = { ...version, companions, convoy: null, expeditions: ['cold-crown', 'storm-chain'], net: true, mountBond: 60 };
    const result = W.replayOpenTravelV227(modelId, { energy: 80, condition: 90, ...(isMount ? { isMount: true } : {}) }, setup, segments);
    assert.equal(digest(result), expected, modelId + ' / ' + JSON.stringify(version));
    assert.equal(Object.hasOwn(result, 'roadNetworkVersion'), false);
    assert.equal(Object.hasOwn(result, 'roadAccessBlock'), false);
  }
});

test('V237 compatibility: the additive setup revision accepts only the supported expanded world', () => {
  for (const version of [{}, { worldVersion: 225 }, { worldVersion: 231 }, { worldVersion: 231, explorationVersion: 232 }])
    assert.equal(W.validTravelSetupV227({ ...emptySetup, ...version }), true);
  assert.equal(W.validTravelSetupV227({ ...emptySetup, worldVersion: 231, roadNetworkVersion: 237 }), true);
  for (const roadNetworkVersion of [0, 225, 236, 238, '237', null, NaN])
    assert.equal(W.validTravelSetupV227({ ...emptySetup, worldVersion: 231, roadNetworkVersion }), false);
  for (const worldVersion of [undefined, 225, 237])
    assert.equal(W.validTravelSetupV227({ ...emptySetup, worldVersion, roadNetworkVersion: 237 }), false);
});

test('V237 compatibility: an old checkpoint remains resumable without upgrading its geometry or replacing its owner', () => {
  const save = vehicle(), selection = { modelId: 'clan_hoverbike', isMount: false };
  const oldBaseline = C.createTraversalBaselineV236(save, selection, { roadNetworkVersion: undefined });
  assert.ok(oldBaseline); assert.equal(Object.hasOwn(oldBaseline.setup, 'roadNetworkVersion'), false);
  const old = C.newTraversalCheckpointV236(oldBaseline, 'run-old-0001', 'lease-old-0001', owner);
  const db = memory(); assert.equal(C.writeTraversalCheckpointV236(old, null, db).persisted, true);
  const recorded = { ...old, sequence: 1, segments: [[1,0,0,120]] };
  assert.equal(C.writeTraversalCheckpointV236(recorded, old, db).persisted, true);
  const loaded = C.readTraversalCheckpointV236(db).checkpoint;
  assert.ok(loaded); assert.equal(C.traversalBaselineMatchesV236(loaded, save), true);
  const resumed = C.resumeTraversalCheckpointV236(loaded);
  assert.equal(Object.hasOwn(resumed.setup, 'roadNetworkVersion'), false);
  assert.equal(Object.hasOwn(resumed.state, 'roadNetworkVersion'), false);
  assert.deepEqual(resumed.state, W.replayOpenTravelV227(loaded.baseline.modelId, loaded.baseline, oldBaseline.setup, loaded.segments, loaded.baseline.levels));
  const fresh = C.createTraversalBaselineV236(save, selection);
  assert.equal(fresh.setup.roadNetworkVersion, 237, 'new departures opt in');
  const altered = { ...recorded, sequence: 2, baseline: fresh };
  assert.equal(C.writeTraversalCheckpointV236(altered, recorded, db).persisted, false, 'a saved departure cannot silently acquire new road rules');
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, recorded);
  const foreign = { ...save, createdAt: '2026-12-03T09:00:00.000Z' };
  assert.equal(C.traversalBaselineMatchesV236(loaded, foreign), false);
  const returnPlan = C.planTraversalReturnV236(save, loaded);
  assert.equal(returnPlan.accepted, true, returnPlan.lines.join(' '));
  assert.equal(C.planTraversalReturnV236({ ...save, ...returnPlan.update }, loaded).update, null);
});

test('V237 compatibility: road revision survives checkpoint reload, continuation and one campaign settlement', () => {
  const save = vehicle(), baseline = C.createTraversalBaselineV236(save, { modelId: 'clan_hoverbike', isMount: false });
  const cp = C.newTraversalCheckpointV236(baseline, 'run-new-0001', 'lease-new-0001', owner), db = memory();
  assert.equal(C.writeTraversalCheckpointV236(cp, null, db).persisted, true);
  let live = C.resumeTraversalCheckpointV236(cp).state;
  const segments = [];
  for (let tick = 0; tick < 240; tick++) {
    const input = { ...idle, throttle: 1, steer: tick < 70 ? 1 : 0, boost: tick > 160 };
    W.encodeTravelInputV227(segments, input); live = W.stepOpenWorldV225(live, input, baseline.levels).state;
  }
  const recorded = { ...cp, sequence: 1, segments };
  assert.equal(C.writeTraversalCheckpointV236(recorded, cp, db).persisted, true);
  const loaded = C.readTraversalCheckpointV236(db).checkpoint;
  assert.equal(loaded.baseline.setup.roadNetworkVersion, 237);
  assert.equal(C.traversalBaselineMatchesV236(loaded, save), true);
  const resumed = C.resumeTraversalCheckpointV236(loaded);
  assert.equal(resumed.state.roadNetworkVersion, 237); assert.deepEqual(resumed.state, live);
  const input = { ...idle, throttle: 1, steer: -1 };
  assert.deepEqual(W.stepOpenWorldV225(resumed.state, input).state, W.stepOpenWorldV225(live, input).state);
  const plan = C.planTraversalReturnV236(save, loaded);
  assert.equal(plan.accepted, true, plan.lines.join(' '));
  assert.equal(plan.update.mobilityV1.owned[0].energy, live.energy);
  assert.equal(plan.update.mobilityV1.owned[0].condition, live.condition);
  assert.equal(S.writeSaveWithStatus({ ...save, ...plan.update }, db).persisted, true);
  const restored = S.loadSaveWithStatus(db).save;
  assert.equal(C.planTraversalReturnV236(restored, loaded).update, null);
  const future = structuredClone(loaded); future.baseline.setup.roadNetworkVersion = 238;
  db.setItem(C.TRAVERSAL_CHECKPOINT_KEY_V236, JSON.stringify(future));
  assert.equal(C.readTraversalCheckpointV236(db).checkpoint, null);
  assert.equal(C.writeTraversalCheckpointV236(cp, null, db).persisted, false);
  assert.equal(db.getItem(C.TRAVERSAL_CHECKPOINT_KEY_V236), JSON.stringify(future), 'future content remains available for an explicit decision');
});

function exclusiveProbe(kind, mode) {
  const radius = mode === 'foot' ? 10 : 20;
  for (const route of R.roadNetworkRoutesV237().filter(route => route.kind === kind && route.regions.every(id => !W.openRegionV225(id, 231).hazard))) {
    for (let k = 1; k < route.points.length; k++) for (const t of [.4, .5, .6]) {
      const a = route.points[k - 1], b = route.points[k], center = lerp(a, b, t);
      const length = Math.hypot(b.x - a.x, b.y - a.y), normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
      const offset = route.width / 2 + radius + 2;
      const from = { x: center.x - normal.x * offset, y: center.y - normal.y * offset };
      const to = { x: center.x + normal.x * offset, y: center.y + normal.y * offset };
      if (R.roadNetworkAccessV237(from, mode, radius).blocked || R.roadNetworkAccessV237(to, mode, radius).blocked ||
          !R.roadNetworkAccessV237(to, mode, radius, from).blocked || R.roadNetworkCollisionV237(from, radius, mode) || R.sampleRoadTerrainV237(from).damage) continue;
      return { route, center, from, to, radius, along: Math.atan2(b.y - a.y, b.x - a.x) };
    }
  }
  assert.fail('No physically clear exclusive corridor fixture for ' + kind + '/' + mode);
}

test('V237 simulation: prohibited modes cannot jump across a route; refusal is visible and causes no repeated impact damage', () => {
  for (const [kind, mode] of [['foot-trail', 'vehicle'], ['foot-trail', 'mount'], ['mount-pass', 'foot'], ['mount-pass', 'vehicle']]) {
    const p = exclusiveProbe(kind, mode), start = fieldState(mode, p.from);
    start.heading = Math.atan2(p.to.y - p.from.y, p.to.x - p.from.x);
    start.speed = Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y) * 60;
    const first = W.stepOpenWorldV225(start, { ...idle, throttle: 1 });
    assert.equal(first.state.x, start.x); assert.equal(first.state.y, start.y);
    assert.equal(first.state.distance, 0); assert.equal(first.state.speed, 0);
    assert.equal(first.state.condition, 100); assert.equal(first.state.health, 100); assert.equal(first.state.impacts, 0);
    assert.match(first.state.roadAccessBlock, kind === 'foot-trail' ? /pied/ : /montures/);
    assert.equal(first.events.filter(event => event.type === 'road-denied').length, 1);
    const again = W.stepOpenWorldV225({ ...first.state, speed: start.speed }, { ...idle, throttle: 1 });
    assert.equal(again.state.impacts, 0); assert.equal(again.state.condition, 100);
    assert.equal(again.state.roadAccessBlock, first.state.roadAccessBlock);
    assert.equal(again.events.filter(event => event.type === 'road-denied').length, 0, 'a held refusal does not flood the journal');
    const stopped = W.stepOpenWorldV225(again.state, { ...idle, brake: true });
    assert.equal(Object.hasOwn(stopped.state, 'roadAccessBlock'), false, 'the active refusal clears once no prohibited movement is attempted');
    const allowedMode = kind === 'foot-trail' ? 'foot' : 'mount';
    const allowed = fieldState(allowedMode, p.center); allowed.heading = p.along; allowed.speed = 80;
    const forward = W.stepOpenWorldV225(allowed, { ...idle, throttle: 1 });
    assert.ok(forward.state.distance > 0, kind + ' remains physically traversable for its permitted mode');
    assert.equal(forward.state.impacts, 0); assert.equal(forward.state.roadAccessBlock, undefined);
  }
});

test('V237 simulation: unmarked desert corridors retain natural ground and exposure to glass storms', () => {
  let point;
  for (const route of R.roadNetworkRoutesV237().filter(route => route.kind === 'unmarked' && route.regions.includes('glass-desert')))
    for (let k = 1; k < route.points.length; k++) for (const t of [.25, .5, .75]) {
      const p = lerp(route.points[k - 1], route.points[k], t);
      if (R.roadNetworkAtV237(p)?.kind === 'unmarked' && !R.roadNetworkClearsObstacleV237(p) &&
        JSON.stringify(R.sampleRoadTerrainV237(p)) === JSON.stringify(T.sampleTerrainV231(p)) && T.sampleTerrainV231(p).damage === 0) point ??= p;
    }
  assert.ok(point, 'an actual unpainted desert bearing away from constructed roads');
  const state = fieldState('foot', point), region = W.regionAtV225(state);
  assert.equal(region.id, 'glass-desert');
  state.tick = (region.hazard.period - region.gate.x % region.hazard.period) % region.hazard.period;
  state.health = 80;
  assert.equal(W.onRoadV225(state, state.openTrails), null);
  assert.deepEqual(R.sampleRoadTerrainV237(point), T.sampleTerrainV231(point));
  const result = W.stepOpenWorldV225(state, idle);
  assert.ok(Math.abs(result.state.health - (80 - region.hazard.wear * 1.5)) < 1e-10);
  assert.ok(result.events.some(event => event.type === 'hazard'));
});

test('V237 simulation: field-site prompts and interactions share the active ground sampler, including elevated approaches', () => {
  const sites = E.explorationSitesV232().filter(site => site.region === 'ash-marches' || site.region === 'cold-crown');
  assert.ok(sites.some(site => T.sampleTerrainV231(site).elevation > 18));
  for (const site of sites) {
    const state = fieldState('foot', site); state.health = 70;
    const prompt = E.explorationInteractionV232(state, R.sampleRoadTerrainV237);
    assert.ok(prompt?.ready, site.id + ': ' + prompt?.reason);
    const result = W.stepOpenWorldV225(state, { ...idle, interact: true });
    assert.ok(result.state.discovered.includes(site.id), site.id);
    assert.equal(result.state.elevation, R.sampleRoadTerrainV237(result.state).elevation);
    assert.ok(result.events.some(event => event.type === 'poi' || event.type === 'rest'));
  }
  const camp = sites.find(site => site.kind === 'camp'), state = fieldState('foot', camp);
  const dangerousGround = point => ({ ...R.sampleRoadTerrainV237(point), damage: 2 });
  assert.equal(E.explorationInteractionV232(state, dangerousGround).ready, false, 'a sampler cannot be ignored when a camp becomes hazardous');
  const events = [];
  assert.equal(E.interactExplorationV232(state, true, events, dangerousGround), true);
  assert.equal(state.exploration.restedSites.length, 0);
  assert.match(state.log, /sol sûr/);
});
