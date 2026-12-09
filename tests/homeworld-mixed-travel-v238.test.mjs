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
const L = loader.load('app/game/systems/mobility/ledger.ts');
const M = loader.load('app/game/systems/mobility/mountsV153.ts');
const S = loader.load('app/game/save.ts');
const owner = '2026-12-04T09:00:00.000Z';
const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238 };
const setup = { ...versions, companions: [], convoy: null, expeditions: [], net: true, mountBond: 60 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clone = value => JSON.parse(JSON.stringify(value));
function memory() { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }; }
function state(modelId = 'clan_hoverbike', extra = {}) {
  return { ...W.createOpenWorldV225(modelId, { ...versions, isMount: modelId === 'kha_rha' }), enemies: {}, companions: [], patrols: {}, ...extra };
}
function seed() { const save = S.defaultSave(owner); save.profile.rankId = 'blooded'; save.profile.honor = 300; save.profile.clanMarks = 10000; return save; }
function vehicle() {
  const save = seed(); save.mobilityV1 = L.createMobilityLedger(owner); save.mobilityV1.circulationPermit = true;
  const result = L.actMobility(save, { type: 'buy', modelId: 'clan_hoverbike', expectedCost: 420, expectedRevision: 0, ownerCreatedAt: owner });
  assert.equal(result.accepted, true, result.message);
  save.mobilityV1 = result.state; save.profile.clanMarks = result.clanMarks;
  save.mobilityV1.owned[0].energy = 65; save.mobilityV1.owned[0].condition = 73;
  return save;
}
function mountSave() {
  let save = seed();
  const act = command => {
    const result = M.actMountsV153(save, { ...command, ownerCreatedAt: owner, expectedRevision: save.mountsV153?.revision ?? 0 });
    assert.equal(result.accepted, true, result.message);
    save = { ...save, mountsV153: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
  };
  act({ type: 'begin-trial', mountId: 'kha_rha' });
  for (const [exerciseId, optionId] of Object.entries({ 'approach-without-fire': 'no-fire', 'shared-scent': 'scent-first', 'short-circuit': 'stop-return' }))
    act({ type: 'trust-exercise', trialId: 'trial-kha-rha', exerciseId, optionId, eventId: 'mixed-238-' + exerciseId });
  act({ type: 'recruit', mountId: 'kha_rha', trialId: 'trial-kha-rha' });
  Object.assign(save.mountsV153.mounts[0], { bond: 60, fatigue: 32, injury: 17 });
  return save;
}
function recorder(modelId, start, travelSetup = setup, levels) {
  let current = W.createOpenWorldV225(modelId, { ...start, ...travelSetup, convoy: travelSetup.convoy ?? undefined,
    expeditions: Object.fromEntries(travelSetup.expeditions.map(id => [id, true])) });
  const segments = [], inputs = [];
  return {
    get state() { return current; }, segments, inputs,
    step(input = idle, ticks = 1) {
      let result;
      for (let i = 0; i < ticks; i++) {
        const command = { ...input }; inputs.push(command);
        assert.equal(W.recordTravelInputV231(segments, command, inputs.length - 1).recorded, true);
        result = W.stepOpenWorldV225(current, command, levels); current = result.state;
      }
      return result;
    },
  };
}

test('V238 compatibility: unchanged V237 setups reproduce complete pre-change state fingerprints', () => {
  const oldSetup = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, companions: [], convoy: null, expeditions: [], net: true, mountBond: 60 };
  const segments = [[1,0,0,480], [1,1,2,70], [1,0,0,640], [0,-1,1,60], [-1,0,0,120], [0,0,4,1]];
  // Captured at dda446905c7b2fda925297ea2337a0b218e4bbc9 before editing simulation.
  for (const [modelId, expected] of [
    ['foot', 'ea32cacd1cedcc592eb79c01926b71d241160d34e298f90bbd512d33650e71fa'],
    ['clan_hoverbike', 'dbde51768ace7915c35c4908ef6065a51842b651372ed2560e56ea1ee73b6cef'],
    ['kha_rha', '2b1c219e62e5379c3a3899a8c0307baf610acf5bba649db24eff1b2226234678'],
  ]) {
    const start = { energy: 80, condition: 90, ...(modelId === 'kha_rha' ? { isMount: true } : {}) };
    const result = W.replayOpenTravelV227(modelId, start, oldSetup, segments);
    assert.equal(createHash('sha256').update(JSON.stringify(result)).digest('hex'), expected, modelId);
    assert.equal(Object.hasOwn(result, 'mobilityV238'), false);
    assert.equal(W.stepOpenWorldV225(result, { ...idle, toggleMobility: true }).state.mode, result.mode, 'old outings cannot switch mode');
  }
});

test('V238 recording: bit64 requires the full opt-in, keeps dog bits distinct and respects existing record caps', () => {
  assert.equal(W.validTravelSetupV227(setup), true);
  for (const revision of [0, 237, 239, '238', null]) assert.equal(W.validTravelSetupV227({ ...setup, traversalMobilityVersion: revision }), false);
  for (const override of [{ worldVersion: 225 }, { roadNetworkVersion: undefined }, { roadNetworkVersion: 238 }])
    assert.equal(W.validTravelSetupV227({ ...setup, ...override }), false);
  for (const flags of [64, 65, 72, 80, 88, 96, 103]) {
    assert.equal(W.validTravelSegmentsV227([[0,0,flags,1]], setup), true);
    assert.equal(W.validTravelSegmentsV227([[0,0,flags,1]]), false);
    assert.equal(W.validTravelSegmentsV227([[0,0,flags,1]], { ...setup, traversalMobilityVersion: undefined }), false);
  }
  for (const flags of [40, 63, 104, 127, 128, -1, 64.5]) assert.equal(W.validTravelSegmentsV227([[0,0,flags,1]], setup), false);
  assert.equal(W.validTravelSegmentsV227([[0,0,64,W.OPEN_TRAVEL_MAX_TICKS_V227 + 1]], setup), false);
  const companions = [{ kind: 'hound', id: 'hound-238', name: 'Pisteur', bond: 100 }], dogSetup = { ...setup, companions };
  let live = W.createOpenWorldV225('clan_hoverbike', { ...versions, companions, net: true, mountBond: 60 }), segments = [];
  const input = { ...idle, toggleMobility: true, houndOrder: 'recall' };
  for (let i = 0; i < 12; i++) { W.encodeTravelInputV227(segments, input); live = W.stepOpenWorldV225(live, input).state; }
  assert.equal(segments[0][2], 72); assert.equal(live.mode, 'foot'); assert.equal(live.hound.order, 'recall');
  assert.deepEqual(W.replayOpenTravelV227('clan_hoverbike', { energy: 100, condition: 100 }, dogSetup, segments), live);
});

test('V238 resume: a complete drive/walk/return sequence preserves the exact state and parked latch across storage reload', () => {
  for (const modelId of ['clan_hoverbike', 'kha_rha']) {
    const save = modelId === 'kha_rha' ? mountSave() : vehicle();
    const baseline = C.createTraversalBaselineV236(save, { modelId, isMount: modelId === 'kha_rha' });
    assert.equal(baseline.setup.traversalMobilityVersion, 238);
    const run = recorder(modelId, baseline, baseline.setup, baseline.levels);
    run.step({ ...idle, throttle: 1 }, 60); run.step({ ...idle, brake: true }, 120);
    assert.equal(W.traversalMobilityActionV238(run.state).available, true);
    const transition = run.step({ ...idle, toggleMobility: true, interact: true }, 8);
    assert.equal(run.state.mode, 'foot'); assert.equal(transition.events.filter(e => e.type === 'mobility').length, 0, 'a held F does not bounce');
    const midway = clone(run.state), prefix = clone(run.segments), prefixInputs = run.inputs.length;
    const cp = C.newTraversalCheckpointV236(baseline, 'run-mixed-' + modelId, 'lease-mixed-238', owner), db = memory();
    assert.equal(C.writeTraversalCheckpointV236(cp, null, db).persisted, true);
    const saved = { ...cp, sequence: 1, segments: prefix };
    assert.equal(C.writeTraversalCheckpointV236(saved, cp, db).persisted, true);
    const loaded = C.readTraversalCheckpointV236(db).checkpoint;
    assert.equal(C.traversalBaselineMatchesV236(loaded, save), true);
    const resumed = C.resumeTraversalCheckpointV236(loaded);
    assert.deepEqual(resumed.state, midway);
    assert.equal(W.stepOpenWorldV225(resumed.state, { ...idle, toggleMobility: true }).state.mode, 'foot', 'a reloaded held F stays latched');
    run.step(); run.step({ ...idle, throttle: 1 }, 90); run.step({ ...idle, brake: true }, 60);
    assert.equal(W.traversalMobilityActionV238(run.state).available, false, 'the transport cannot be summoned remotely');
    for (let i = 0; i < 800 && distance(run.state, midway.mobilityV238.parked.approach) > 40; i++) run.step({ ...idle, throttle: -1 });
    run.step({ ...idle, brake: true }, 60);
    assert.equal(W.traversalMobilityActionV238(run.state).available, true);
    run.step({ ...idle, toggleMobility: true }); run.step();
    assert.equal(run.state.mode, modelId === 'kha_rha' ? 'mount' : 'vehicle');
    assert.equal(run.state.mobilityV238.parked, null);
    for (const input of run.inputs.slice(prefixInputs)) resumed.state = W.stepOpenWorldV225(resumed.state, input, baseline.levels).state;
    assert.deepEqual(resumed.state, run.state);
    assert.deepEqual(W.replayOpenTravelV227(modelId, baseline, baseline.setup, run.segments, baseline.levels), run.state);
    assert.ok(run.state.distance > run.state.mobilityV238.transportDistance + 150, 'walked distance is distinct from transport distance');
  }
});

test('V238 resources: pedestrian rest and repeated boarding preserve injuries, separate heat and never refill the vehicle', () => {
  const camp = E.explorationSitesV232('forbidden-reserve').find(site => site.kind === 'camp');
  for (const modelId of ['clan_hoverbike', 'kha_rha']) {
    let s = state(modelId, { x: camp.x, y: camp.y, health: 41, energy: 42, condition: 65, heat: 90, overheated: true });
    s.mobilityV238.footEnergy = 23; s.mobilityV238.footHeat = 70; s.mobilityV238.footOverheated = true;
    assert.equal(W.traversalMobilityActionV238(s).available, true);
    const before = clone(s);
    s = W.stepOpenWorldV225(s, { ...idle, toggleMobility: true }).state;
    assert.deepEqual(before.mobilityV238.parked, null, 'the previous state is not mutated');
    assert.equal(s.health, 41); assert.ok(s.energy < 24 && s.heat < 70 && s.heat > 69);
    s = W.stepOpenWorldV225(s, idle).state;
    s = W.stepOpenWorldV225(s, { ...idle, interact: true }).state;
    assert.equal(s.health, 66); assert.ok(s.energy > 58 && s.energy < 59);
    assert.equal(s.mobilityV238.parked.condition, 65);
    assert.ok(s.mobilityV238.parked.energy >= 42 && s.mobilityV238.parked.energy < 43, 'only a resting mount may regain its own small idle recovery');
    s = W.stepOpenWorldV225(s, { ...idle, toggleMobility: true }).state;
    assert.equal(s.condition, 65); assert.equal(s.health, 66); assert.ok(s.energy < 43);
    s = W.stepOpenWorldV225(s, idle).state;
    s = W.stepOpenWorldV225(s, { ...idle, toggleMobility: true }).state;
    assert.equal(s.mode, 'foot'); assert.equal(s.health, 66); assert.ok(s.energy > 58 && s.energy < 59);
    assert.ok(s.heat < 26, 'the pedestrian recovers their own cooled heat, not the motor heat');
  }
});

test('V238 guards: speed, mount-only passages, dangerous ground and absent transports refuse switching', () => {
  let s = state('clan_hoverbike', { speed: 4 });
  assert.equal(W.traversalMobilityActionV238(s).available, false);
  assert.equal(W.stepOpenWorldV225(s, { ...idle, toggleMobility: true }).state.mode, 'vehicle');
  assert.equal(W.traversalMobilityActionV238(state('foot')).action, null);
  const route = R.roadNetworkRoutesV237().find(route => route.kind === 'mount-pass');
  s = state('kha_rha', R.roadNetworkMidpointV237(route));
  assert.equal(R.roadNetworkAccessV237(s, 'mount').blocked, false);
  assert.equal(R.roadNetworkAccessV237(s, 'foot', 10).blocked, true);
  assert.equal(W.traversalMobilityActionV238(s).available, false);
  assert.equal(W.stepOpenWorldV225(s, { ...idle, toggleMobility: true }).state.mode, 'mount');
  const lava = T.terrainFeaturesV231().filter(feature => feature.kind === 'lava').flatMap(feature => feature.points)
    .find(point => R.sampleRoadTerrainV237(point).damage > 0);
  assert.ok(lava);
  assert.equal(W.traversalMobilityActionV238(state('clan_hoverbike', lava)).available, false);
});

test('V238 actions: F owns simultaneous E, loaded cargo blocks dismounting, and parked cargo cannot be carried by the pedestrian', () => {
  const heavyPickup = W.openConvoysForV231(231).find(convoy => convoy.id === 'trophy-convoy').from;
  const overloaded = state('clan_hoverbike', { ...heavyPickup, convoy: { id: 'trophy-convoy', loaded: false, delivered: false } });
  const refused = W.stepOpenWorldV225(overloaded, { ...idle, interact: true });
  assert.equal(refused.state.convoy.loaded, false);
  assert.ok(refused.events.some(event => event.type === 'mobility' && !event.accepted && /75 kg.*trop lourde/.test(event.text)), 'an overloaded V238 convoy has visible refusal feedback');
  const historical = { ...overloaded }; delete historical.traversalMobilityVersion; delete historical.mobilityV238;
  assert.equal(W.stepOpenWorldV225(historical, { ...idle, interact: true }).events.some(event => event.type === 'mobility'), false, 'historical input events are unchanged');
  let s = state('clan_hoverbike', { convoy: { id: 'forge-delivery', loaded: false, delivered: false } });
  let result = W.stepOpenWorldV225(s, { ...idle, toggleMobility: true, interact: true }); s = result.state;
  assert.equal(s.mode, 'foot'); assert.equal(s.convoy.loaded, false);
  assert.equal(result.events.some(event => ['gate', 'capital', 'convoy-loaded', 'convoy-delivered', 'enemy-down'].includes(event.type)), false);
  s = W.stepOpenWorldV225(s, idle).state;
  s = W.stepOpenWorldV225(s, { ...idle, interact: true }).state;
  assert.equal(s.convoy.loaded, false); assert.match(s.log, /Reprends ton transport/);
  s = W.stepOpenWorldV225(s, { ...idle, toggleMobility: true, interact: true }).state;
  assert.equal(s.mode, 'vehicle'); assert.equal(s.convoy.loaded, false);
  s = W.stepOpenWorldV225(s, { ...idle, interact: true }).state;
  assert.equal(s.convoy.loaded, true);
  assert.equal(W.traversalMobilityActionV238(s).available, false);
  result = W.stepOpenWorldV225(s, { ...idle, toggleMobility: true });
  assert.equal(result.state.mode, 'vehicle'); assert.ok(result.events.some(event => event.type === 'mobility' && !event.accepted));
  const destination = W.openConvoysForV231(231).find(convoy => convoy.id === 'forge-delivery').to;
  s = W.stepOpenWorldV225({ ...result.state, ...destination }, { ...idle, interact: true }).state;
  assert.equal(s.convoy.delivered, true);
  assert.equal(W.traversalMobilityActionV238(s).available, true, 'a completed delivery releases the dismount guard');
});

test('V238 return: proximity alone never permits boarding through a parked body or a real terrain barrier', () => {
  let s = W.stepOpenWorldV225(state(), { ...idle, toggleMobility: true }).state;
  const parked = s.mobilityV238.parked;
  const dx = parked.approach.x - parked.x, dy = parked.approach.y - parked.y, length = Math.hypot(dx, dy);
  s = { ...s, x: parked.x - dy / length * 31, y: parked.y + dx / length * 31 };
  assert.ok(distance(s, parked.approach) < 90);
  assert.equal(W.traversalMobilityActionV238(s).available, false, 'the approach segment cannot cut through the occupied body');
  // Two verified positions 32 units apart at the cold-crown district-1 terrace.
  // Each position is walkable; the abrupt 23-unit elevation step blocks their connecting segment.
  const from = { x: 26781.890442468404, y: 7024.237285572657 }, to = { x: 26763.752518038007, y: 6997.874135204063 };
  const body = { x: 26711.026217300816, y: 7034.149984064859 };
  assert.equal(R.roadNetworkCollisionV237(from, 10, 'foot'), false);
  assert.equal(R.roadNetworkCollisionV237(to, 10, 'foot'), false);
  assert.equal(R.roadNetworkCollisionV237(to, 10, 'foot', from), true);
  const atTerrace = state('clan_hoverbike', { ...body, heading: Math.atan2(to.y - body.y, to.x - body.x) - Math.PI / 2 });
  const dismounted = W.stepOpenWorldV225(atTerrace, { ...idle, toggleMobility: true }).state;
  assert.equal(dismounted.mode, 'foot'); assert.ok(distance(dismounted.mobilityV238.parked.approach, to) < .000001);
  const stranded = { ...dismounted, ...from, speed: 0 };
  assert.ok(distance(stranded, to) <= 90);
  assert.equal(W.traversalMobilityActionV238(stranded).available, false);
});

test('V238 settlement: returning while on foot applies only the original vehicle resources and driven distance once', () => {
  const save = vehicle(), baseline = C.createTraversalBaselineV236(save, { modelId: 'clan_hoverbike', isMount: false });
  const run = recorder(baseline.modelId, baseline, baseline.setup, baseline.levels);
  run.step({ ...idle, throttle: 1 }, 60); run.step({ ...idle, brake: true }, 120);
  run.step({ ...idle, toggleMobility: true }); run.step(); run.step({ ...idle, throttle: 1 }, 180);
  assert.equal(run.state.mode, 'foot'); assert.ok(run.state.distance > run.state.mobilityV238.transportDistance + 250);
  const checkpoint = { ...C.newTraversalCheckpointV236(baseline, 'return-mixed-vehicle', 'lease-return-mixed', owner), sequence: 1, segments: run.segments };
  const expected = W.traversalTransportResourcesV238(run.state), before = JSON.stringify(save);
  const plan = C.planTraversalReturnV236(save, checkpoint);
  assert.equal(plan.accepted, true, plan.lines.join(' ')); assert.equal(JSON.stringify(save), before);
  const owned = plan.update.mobilityV1.owned[0];
  assert.equal(owned.energy, expected.energy); assert.equal(owned.condition, expected.condition);
  assert.equal(owned.distance - save.mobilityV1.owned[0].distance, expected.distance);
  assert.notEqual(owned.energy, run.state.energy, 'walking stamina is not fuel');
  assert.notEqual(owned.condition, run.state.condition, 'pedestrian condition is not a repaired hull');
  const db = memory(); assert.equal(S.writeSaveWithStatus({ ...save, ...plan.update }, db).persisted, true);
  assert.equal(C.planTraversalReturnV236(S.loadSaveWithStatus(db).save, checkpoint).update, null);
});

test('V238 mount ledger: walking beside a parked mount adds no ridden fatigue or distance-derived bond', () => {
  const save = mountSave(), baseline = C.createTraversalBaselineV236(save, { modelId: 'kha_rha', isMount: true });
  const run = recorder('kha_rha', baseline, baseline.setup);
  run.step({ ...idle, toggleMobility: true }); run.step();
  for (let i = 0; i < 3; i++) {
    run.step({ ...idle, throttle: 1 }, 150); run.step({ ...idle, brake: true }, 60);
    run.step({ ...idle, throttle: -1 }, 450); run.step({ ...idle, brake: true }, 60);
  }
  assert.ok(run.state.distance > 800); assert.equal(run.state.mobilityV238.transportDistance, 0);
  const result = M.actMountsV153(save, { type: 'open-ride', mountId: 'kha_rha', setup: baseline.setup, segments: run.segments,
    ownerCreatedAt: owner, expectedRevision: baseline.mountsRevision });
  assert.equal(result.accepted, true, result.message);
  const before = save.mountsV153.mounts[0], after = result.state.mounts[0];
  assert.equal(after.fatigue, before.fatigue); assert.equal(after.bond, before.bond); assert.equal(after.injury, before.injury);
  assert.equal(W.traversalTransportResourcesV238(W.replayOpenTravelV227('foot', { energy: 100, condition: 100 }, setup, [[1,0,0,60]])).distance > 0, true, 'a foot-only departure still reports walked distance');
});

test('V238 checkpoint compatibility: old road outings remain unmodified and unknown mobility revisions are preserved but refused', () => {
  const save = vehicle(), selection = { modelId: 'clan_hoverbike', isMount: false };
  const oldBaseline = C.createTraversalBaselineV236(save, selection, { roadNetworkVersion: 237 });
  assert.equal(Object.hasOwn(oldBaseline.setup, 'traversalMobilityVersion'), false);
  const old = C.newTraversalCheckpointV236(oldBaseline, 'run-old-road-237', 'lease-old-road-237', owner);
  assert.equal(C.traversalBaselineMatchesV236(old, save), true);
  assert.equal(Object.hasOwn(C.resumeTraversalCheckpointV236(old).state, 'mobilityV238'), false);
  assert.equal(C.validTraversalCheckpointV236({ ...old, segments: [[0,0,64,1]] }), false);
  const current = C.newTraversalCheckpointV236(C.createTraversalBaselineV236(save, selection), 'run-new-mixed-238', 'lease-new-mixed-238', owner);
  assert.equal(C.validTraversalCheckpointV236({ ...current, segments: [[0,0,64,1]] }), true);
  assert.equal(C.validTraversalCheckpointV236({ ...current, snapshot: { mode: 'foot', parked: { energy: 100 } } }), false);
  const future = clone(current); future.baseline.setup.traversalMobilityVersion = 239;
  const raw = JSON.stringify(future), db = memory(); db.setItem(C.TRAVERSAL_CHECKPOINT_KEY_V236, raw);
  assert.equal(C.readTraversalCheckpointV236(db).checkpoint, null);
  assert.equal(C.writeTraversalCheckpointV236(current, null, db).persisted, false);
  assert.equal(db.getItem(C.TRAVERSAL_CHECKPOINT_KEY_V236), raw);
});
