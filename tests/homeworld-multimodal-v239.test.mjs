import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const N = loader.load('app/game/systems/homeworldTraversalNavigationV237.ts');
const G = loader.load('app/game/systems/homeworldTraversalTransportGuidanceV238.ts');
const P = loader.load('app/game/systems/homeworldTraversalParkingV238.ts');
const M = loader.load('app/game/systems/homeworldTraversalMultimodalV239.ts');
const trails = R.roadNetworkRoutesV237().filter(route => route.kind === 'foot-trail');
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const targetOf = trail => ({ ...R.roadNetworkMidpointV237(trail), label: trail.label });
const start = (modelId = 'clan_hoverbike', isMount = false) => W.createOpenWorldV225(modelId,
  { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, isMount });
const samePoint = (actual, expected, message = '') => assert.ok(distance(actual, expected) < .001, message);
const normalPlan = (state, target) => G.routeAroundParkedTransportV238(N.planTraversalRouteV237(state, target,
  { mode: state.mode, radius: state.mode === 'foot' ? 10 : 20, targetId: target.siteId }), state);

function verifyLeg(route, target, step) {
  assert.ok(['ready', 'arrived'].includes(route.status), route.message);
  samePoint(route.target, target); samePoint(route.points.at(-1), target);
  let length = 0;
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i], count = Math.max(1, Math.ceil(distance(a, b) / step));
    length += distance(a, b);
    if (route.parkingV238) assert.equal(P.parkedTransportCollisionV238(route.parkingV238, b, route.radius, a), false);
    let previous = a;
    for (let n = 0; n <= count; n++) {
      const t = n / count, point = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      assert.equal(R.roadNetworkCollisionV237(point, route.radius, route.mode, previous), false, 'the proposed mode can physically traverse the leg');
      assert.equal(R.sampleRoadTerrainV237(point).damage, 0, 'guidance does not erase natural hazards');
      previous = point;
    }
  }
  assert.ok(Math.abs(route.distance - length) < .001);
}

test('V239 proposes verified transport and foot legs for ten regions and both vehicle and mount', () => {
  assert.equal(trails.length, 10);
  for (const [modelId, isMount] of [['clan_hoverbike', false], ['kha_rha', true]]) {
    const state = start(modelId, isMount), before = JSON.stringify(state);
    for (const trail of trails) {
      const target = targetOf(trail);
      assert.equal(normalPlan(state, target).status, 'denied', 'the original single-mode request really is refused');
      const route = M.planTraversalMultimodalV239(state, target), stage = route.multimodalV239;
      assert.ok(stage, modelId + ' / ' + trail.id + ': ' + route.message);
      assert.equal(stage.phase, 'transport'); assert.equal(stage.mode, state.mode); assert.equal(stage.modelId, state.modelId);
      assert.equal(stage.transfer.roadId, trail.id); assert.deepEqual(stage.destination, target);
      assert.ok(distance(stage.transfer, trail.points[0]) < .001 || distance(stage.transfer, trail.points.at(-1)) < .001);
      assert.equal(R.roadNetworkAccessV237(stage.transfer, state.mode, 20).blocked, false);
      assert.equal(R.roadNetworkAccessV237(stage.transfer, 'foot', 10).blocked, false);
      assert.notDeepEqual(route.target, stage.destination, 'the active target is parking, not the inaccessible final destination');
      assert.match(route.targetId, /^v239-transfer:/); assert.equal(stage.footRoute.mode, 'foot'); assert.equal(stage.footRoute.radius, 10);
      samePoint(stage.footRoute.parkingV238, stage.transfer, 'the future parked body participates in foot guidance');
      assert.ok(Math.abs(distance(stage.footRoute.points[0], stage.transfer) - (isMount ? 56 : 64)) < .001);
      // The unchanged long road leg is sampled at 24u; the new pedestrian
      // approach and its body correction are sampled at the planner's 4u pitch.
      verifyLeg(route, stage.transfer, 24); verifyLeg(stage.footRoute, target, 4);
    }
    assert.equal(JSON.stringify(state), before, 'all twenty proposals leave their input simulation unchanged');
  }
});

test('V239 continues toward the final destination from the real F approach rather than a previewed pose', () => {
  for (const [modelId, isMount] of [['clan_hoverbike', false], ['kha_rha', true]]) {
    let state = start(modelId, isMount);
    const target = targetOf(trails[0]), planned = M.planTraversalMultimodalV239(state, target), stage = planned.multimodalV239;
    assert.ok(stage);
    // Controlled arrival at the recommended common endpoint, deliberately
    // oriented differently from the suggested final road segment.
    const preview = stage.footRoute.points[0];
    state = { ...state, x: stage.transfer.x, y: stage.transfer.y, heading: Math.atan2(preview.y - stage.transfer.y, preview.x - stage.transfer.x) + .4,
      speed: 0, enemies: {}, companions: [], patrols: {} };
    assert.equal(W.traversalMobilityActionV238(state).available, true);
    state = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
    assert.equal(state.mode, 'foot'); assert.ok(state.mobilityV238.parked);
    assert.ok(distance(state, preview) > 10, 'the real player chose a different approach orientation');
    const before = JSON.stringify(state), actual = M.planTraversalMultimodalV239(state, target, stage);
    assert.equal(actual.multimodalV239, undefined); assert.equal(actual.mode, 'foot');
    samePoint(actual.points[0], state); samePoint(actual.target, target);
    assert.deepEqual(actual, normalPlan(state, target), 'the actual V238 body and original V237 planner are authoritative after F');
    verifyLeg(actual, target, 4);
    assert.equal(JSON.stringify(state), before);
  }
});

test('V239 keeps a compatible previous transfer instead of switching ends during a replan', () => {
  const state = start(), trail = trails[0], target = targetOf(trail), first = M.planTraversalMultimodalV239(state, target);
  const stage = first.multimodalV239; assert.ok(stage);
  const other = distance(stage.transfer, trail.points[0]) < .001 ? trail.points.at(-1) : trail.points[0];
  const moved = { ...state, x: other.x, y: other.y, speed: 40 };
  const fresh = M.planTraversalMultimodalV239(moved, target); samePoint(fresh.multimodalV239.transfer, other);
  const kept = M.planTraversalMultimodalV239(moved, target, stage);
  samePoint(kept.multimodalV239.transfer, stage.transfer); assert.ok(kept.distance > fresh.distance);
  assert.equal(moved.speed, 40, 'planning a future stop never stops the live actor');
  for (const invalid of [
    { ...stage, modelId: 'sand_skimmer' }, { ...stage, mode: 'mount' },
    { ...stage, destination: { ...target, x: target.x + 10 } },
    { ...stage, transfer: { ...stage.transfer, roadId: 'not-this-road' } },
    { ...stage, transfer: { ...stage.transfer, x: stage.transfer.x + 300 } },
  ]) {
    const ignored = M.planTraversalMultimodalV239(moved, target, invalid);
    samePoint(ignored.multimodalV239.transfer, other, 'a stale transfer cannot override this target or transport');
  }
});

test('V239 leaves direct and legacy navigation byte-for-byte compatible, including the parked body correction', () => {
  const state = start(), target = targetOf(trails[0]);
  for (const old of [
    { ...state, traversalMobilityVersion: undefined }, { ...state, traversalMobilityVersion: 239 },
    { ...state, roadNetworkVersion: undefined }, { ...state, worldVersion: 225 },
    { ...state, mobilityV238: undefined },
  ]) assert.deepEqual(M.planTraversalMultimodalV239(old, target), normalPlan(old, target));
  const commonTarget = { ...trails[0].points[0], label: 'Accès partagé' };
  assert.deepEqual(M.planTraversalMultimodalV239(state, commonTarget), normalPlan(state, commonTarget));
  let foot = { ...state, x: 48000, y: 31200, speed: 0, heading: 0, enemies: {}, companions: [], patrols: {} };
  foot = W.stepOpenWorldV225(foot, { ...idle, toggleMobility: true }).state;
  const parked = foot.mobilityV238.parked;
  foot = { ...foot, x: parked.x, y: parked.y - 200 };
  const returnTarget = G.parkedTransportWaypointV238(foot), returned = M.planTraversalMultimodalV239(foot, returnTarget);
  assert.equal(returned.multimodalV239, undefined); assert.ok(returned.points.length > 2);
  assert.deepEqual(returned, normalPlan(foot, returnTarget)); verifyLeg(returned, returnTarget, 4);
});

test('V239 never proposes walking through a mount-only passage or an unchecked connection', () => {
  const state = start(), mountRoad = R.roadNetworkRoutesV237().find(r => r.kind === 'mount-pass');
  const restricted = targetOf(mountRoad), denied = M.planTraversalMultimodalV239(state, restricted);
  assert.equal(denied.status, 'denied'); assert.equal(denied.multimodalV239, undefined); assert.deepEqual(denied.points, []);
  assert.deepEqual(denied, normalPlan(state, restricted));
  const target = targetOf(trails[0]), isolated = { ...state, x: 4000, y: 4000 };
  const noTransfer = M.planTraversalMultimodalV239(isolated, target);
  assert.equal(noTransfer.multimodalV239, undefined); assert.deepEqual(noTransfer.points, []); assert.equal(noTransfer.next, null);
  assert.ok(!['ready', 'arrived'].includes(noTransfer.status)); assert.match(noTransfer.message, /Aucun trajet praticable/);
});

test('V239 explains actual dismount restrictions and cannot drive an empty transport to a remote transfer', () => {
  const state = start(), target = targetOf(trails[0]);
  const convoy = { id: W.openConvoysForV231(state)[0].id, loaded: true, delivered: false };
  for (const stopped of [{ ...state, convoy }, { ...state, condition: 0 }, { ...state, health: 0 }]) {
    const result = M.planTraversalMultimodalV239({ ...stopped, speed: 50 }, target);
    assert.equal(result.multimodalV239, undefined); assert.deepEqual(result.points, []);
    assert.equal(result.message, W.traversalMobilityActionV238({ ...stopped, speed: 0 }).reason);
  }
  assert.ok(M.planTraversalMultimodalV239({ ...state, convoy: { ...convoy, delivered: true } }, target).multimodalV239);
  const empty = M.planTraversalMultimodalV239({ ...state, energy: 0 }, target);
  assert.equal(empty.multimodalV239, undefined); assert.deepEqual(empty.points, []); assert.match(empty.message, /réserve.*épuisée/);
  const parkedAtEntry = { ...state, x: trails[0].points[0].x, y: trails[0].points[0].y, energy: 0, speed: 0 };
  const alreadyThere = M.planTraversalMultimodalV239(parkedAtEntry, target);
  assert.equal(alreadyThere.status, 'arrived'); assert.ok(alreadyThere.multimodalV239, 'a dry transport already at a safe stop still permits F');
});

test('V239 bounds planner calls to the selected candidates and never advances the simulation', () => {
  const realPlan = N.planTraversalRouteV237, realStep = W.stepOpenWorldV225;
  let calls = 0;
  N.planTraversalRouteV237 = (...args) => { calls++; return realPlan(...args); };
  W.stepOpenWorldV225 = () => { throw new Error('guidance must not execute a simulation step'); };
  try {
    const state = start(), target = targetOf(trails[0]), before = JSON.stringify(state);
    const first = M.planTraversalMultimodalV239(state, target); assert.ok(first.multimodalV239);
    assert.equal(calls, 1 + M.TRAVERSAL_MULTIMODAL_LIMITS_V239.auxiliaryPlans); assert.equal(calls, 5);
    calls = 0; const kept = M.planTraversalMultimodalV239(state, target, first.multimodalV239);
    assert.ok(kept.multimodalV239); assert.equal(calls, 3);
    calls = 0; M.planTraversalMultimodalV239(state, trails[0].points[0]); assert.equal(calls, 1);
    assert.equal(JSON.stringify(state), before);
  } finally { N.planTraversalRouteV237 = realPlan; W.stepOpenWorldV225 = realStep; }
});
