import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const G = loader.load('app/game/systems/homeworldTraversalTransportGuidanceV238.ts');
const N = loader.load('app/game/systems/homeworldTraversalNavigationV237.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const P = loader.load('app/game/systems/homeworldTraversalParkingV238.ts');
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
function fixture() {
  return {
    worldVersion: 231, roadNetworkVersion: 237, traversalMobilityVersion: 238,
    modelId: 'clan_hoverbike', mode: 'foot', x: 47000, y: 31200,
    mobilityV238: { parked: { x: 48000, y: 31200, approach: { x: 47936, y: 31200 }, heading: 0,
      energy: 72, heat: 4, condition: 93, overheated: false }, footEnergy: 95, footHeat: 0,
      footOverheated: false, transportDistance: 2000, toggleHeld: false },
  };
}

test('V238 transport target uses the recorded approach and a stable identity without mutating or impersonating a site', () => {
  const state = fixture(), before = JSON.stringify(state), target = G.parkedTransportWaypointV238(state);
  assert.ok(target); assert.equal(target.kind, 'parked-transport'); assert.equal(target.transportId, state.modelId);
  assert.deepEqual({ x: target.x, y: target.y }, state.mobilityV238.parked.approach);
  assert.notDeepEqual({ x: target.x, y: target.y }, { x: state.mobilityV238.parked.x, y: state.mobilityV238.parked.y });
  assert.match(target.label, /^Retrouver /); assert.match(target.label, /Glisseur antigrav de clan/);
  assert.equal(Object.hasOwn(target, 'siteId'), false);
  assert.equal(JSON.stringify(state), before);
  const moving = { ...state, x: state.x + 100, y: state.y - 20, mobilityV238: { ...state.mobilityV238, footEnergy: 40 } };
  assert.deepEqual(G.parkedTransportWaypointV238(moving), target, 'walking cannot move the transport marker');
  const reparked = structuredClone(state); reparked.mobilityV238.parked.x += 500; reparked.mobilityV238.parked.approach.x += 500;
  assert.notEqual(G.parkedTransportWaypointV238(reparked).key, target.key, 'another parking position invalidates the target identity');
  target.x += 20;
  assert.equal(JSON.stringify(state), before, 'the returned target shares no mutable coordinate object');
});

test('V238 transport guidance is absent for old outings, mounted actors, missing transports and invalid coordinates', () => {
  const current = fixture();
  const missing = [
    { ...current, traversalMobilityVersion: undefined }, { ...current, traversalMobilityVersion: 237 },
    { ...current, roadNetworkVersion: undefined }, { ...current, worldVersion: 225 },
    { ...current, mode: 'vehicle' }, { ...current, mode: 'mount' }, { ...current, modelId: 'foot' },
    { ...current, mobilityV238: undefined }, { ...current, mobilityV238: { ...current.mobilityV238, parked: null } },
  ];
  for (const state of missing) assert.equal(G.parkedTransportWaypointV238(state), null);
  for (const point of [{ x: NaN, y: 1 }, { x: 1, y: Infinity }, { x: -1, y: 1 }, { x: 96001, y: 1 }]) {
    const invalid = structuredClone(current); invalid.mobilityV238.parked.approach = point;
    assert.equal(G.parkedTransportWaypointV238(invalid), null);
    const invalidCentre = structuredClone(current); Object.assign(invalidCentre.mobilityV238.parked, point);
    assert.equal(G.parkedTransportWaypointV238(invalidCentre), null);
  }
  const legacy = W.createOpenWorldV225('clan_hoverbike', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237 });
  assert.equal(G.parkedTransportWaypointV238(legacy), null);
});

test('V238 atlas selection hits the physical parked marker and returns its separate boarding approach', () => {
  const state = fixture(), before = JSON.stringify(state), parked = state.mobilityV238.parked;
  const u = parked.x / T.OPEN_WORLD_V231.width, v = parked.y / T.OPEN_WORLD_V231.height;
  const target = G.parkedTransportWaypointV238(state);
  assert.deepEqual(G.parkedTransportAtMapV238(state, u, v), target);
  // This hit lies within the physical marker radius but outside a radius centred
  // on the approach: it proves which location the atlas is selecting.
  assert.deepEqual(G.parkedTransportAtMapV238(state, u + G.PARKED_TRANSPORT_MAP_HIT_RADIUS_V238 * .99, v), target);
  assert.equal(G.parkedTransportAtMapV238(state, u + .04, v), null);
  for (const [x, y] of [[NaN, v], [u, Infinity], [-.1, v], [u, 1.1]]) assert.equal(G.parkedTransportAtMapV238(state, x, y), null);
  assert.equal(G.parkedTransportAtMapV238({ ...state, traversalMobilityVersion: undefined }, u, v), null);
  assert.equal(JSON.stringify(state), before, 'map selection never moves the actor, transport or checkpoint');
});

test('V238 real dismount and walking retain a reachable foot route to the recorded transport approach', () => {
  for (const [modelId, isMount] of [['clan_hoverbike', false], ['kha_rha', true]]) {
    let state = W.createOpenWorldV225(modelId, { worldVersion: 231, explorationVersion: 232,
      roadNetworkVersion: 237, traversalMobilityVersion: 238, isMount });
    // Controlled fixture at the existing clear capital, with the real movement
    // and V238 transition logic; no manual switch of state.mode is performed.
    state = { ...state, x: T.OPEN_WORLD_V231.capital.x, y: T.OPEN_WORLD_V231.capital.y,
      heading: 0, speed: 0, enemies: {}, companions: [], patrols: {} };
    state = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
    assert.equal(state.mode, 'foot', modelId + ' dismount'); assert.ok(state.mobilityV238?.parked);
    const parked = structuredClone(state.mobilityV238.parked), target = G.parkedTransportWaypointV238(state);
    assert.ok(target); assert.deepEqual({ x: target.x, y: target.y }, parked.approach);
    for (let tick = 0; tick < 500; tick++) state = W.stepOpenWorldV225(state, { ...idle, throttle: 1 }).state;
    assert.ok(distance(state, target) > 900, 'the actor has actually walked beyond a local direct-return shortcut');
    assert.deepEqual({ x: state.mobilityV238.parked.x, y: state.mobilityV238.parked.y, heading: state.mobilityV238.parked.heading,
      approach: state.mobilityV238.parked.approach }, { x: parked.x, y: parked.y, heading: parked.heading, approach: parked.approach },
    'walking leaves the parked body and its approach in place');
    const before = JSON.stringify(state), route = G.routeAroundParkedTransportV238(
      N.planTraversalRouteV237(state, target, { mode: state.mode, targetId: target.key }), state);
    assert.equal(route.status, 'ready', route.message); assert.equal(route.mode, 'foot'); assert.equal(route.radius, 10);
    assert.ok(distance(route.points.at(-1), parked.approach) < .001);
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1], b = route.points[i], count = Math.max(1, Math.ceil(distance(a, b) / 4)); let previous = a;
      for (let n = 0; n <= count; n++) {
        const point = lerp(a, b, n / count);
        assert.equal(R.roadNetworkCollisionV237(point, 10, 'foot', previous), false);
        assert.equal(R.sampleRoadTerrainV237(point).damage, 0); previous = point;
      }
    }
    assert.equal(JSON.stringify(state), before, 'guidance only observes the walking state');
  }
});

test('V238 transport targets cannot bypass foot restrictions, dangerous terrain or an unverified off-network connection', () => {
  const state = fixture();
  const mountOnly = R.roadNetworkRoutesV237().find(route => route.kind === 'mount-pass');
  const restricted = structuredClone(state); restricted.mobilityV238.parked.approach = R.roadNetworkMidpointV237(mountOnly);
  const target = G.parkedTransportWaypointV238(restricted);
  assert.ok(target, 'a visible transport target is not silently hidden by a route failure');
  const denied = N.planTraversalRouteV237(state, target, { mode: 'foot', targetId: target.key });
  assert.equal(denied.status, 'denied'); assert.deepEqual(denied.points, []); assert.equal(denied.next, null);
  const hazard = T.terrainFeaturesV231().filter(f => f.kind === 'lava').flatMap(f => f.points)
    .find(point => R.sampleRoadTerrainV237(point).damage > 0 && !R.roadNetworkAccessV237(point, 'foot', 10).blocked);
  assert.ok(hazard);
  const dangerous = structuredClone(state); dangerous.mobilityV238.parked.approach = hazard;
  const dangerTarget = G.parkedTransportWaypointV238(dangerous);
  const unsafe = N.planTraversalRouteV237(state, dangerTarget, { mode: 'foot', targetId: dangerTarget.key });
  assert.equal(unsafe.status, 'unreachable'); assert.deepEqual(unsafe.points, []);
  const normal = G.parkedTransportWaypointV238(state), far = { ...state, x: 4000, y: 4000 };
  assert.deepEqual(G.parkedTransportWaypointV238(far), normal);
  const unchecked = N.planTraversalRouteV237(far, normal, { mode: 'foot', targetId: normal.key });
  assert.equal(unchecked.status, 'off-network'); assert.deepEqual(unchecked.points, []);
});

function oppositeSide(modelId = 'clan_hoverbike', isMount = false) {
  let state = W.createOpenWorldV225(modelId, { worldVersion: 231, explorationVersion: 232,
    roadNetworkVersion: 237, traversalMobilityVersion: 238, isMount });
  state = { ...state, x: T.OPEN_WORLD_V231.capital.x, y: T.OPEN_WORLD_V231.capital.y,
    heading: 0, speed: 0, enemies: {}, companions: [], patrols: {} };
  state = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
  const parked = state.mobilityV238.parked, dx = parked.approach.x - parked.x, dy = parked.approach.y - parked.y;
  const length = Math.hypot(dx, dy);
  // An isolated arrival fixture on the other side of a genuinely dismounted
  // transport. Subsequent movement and remounting use only production inputs.
  state = { ...state, x: parked.x - dx / length * 200, y: parked.y - dy / length * 200, heading: Math.atan2(dy, dx) };
  return state;
}

function followWithProductionInputs(state, route) {
  const parked = state.mobilityV238.parked;
  for (const target of route.points.slice(1)) {
    let arrived = false;
    for (let tick = 0; tick < 2000; tick++) {
      const d = distance(state, target);
      if (d < 2 && Math.abs(state.speed) <= 3) { arrived = true; break; }
      const angle = Math.atan2(target.y - state.y, target.x - state.x);
      const delta = Math.atan2(Math.sin(angle - state.heading), Math.cos(angle - state.heading));
      const steer = Math.max(-1, Math.min(1, delta / (4.2 / 60 * (Math.abs(state.speed) > 3 ? 1 : .35))));
      const previous = state;
      state = W.stepOpenWorldV225(state, { ...idle, steer, throttle: Math.abs(delta) < .15 && d >= 2 ? .25 : 0,
        brake: Math.abs(delta) >= .15 || d < 2 }).state;
      assert.equal(P.parkedTransportCollisionV238(parked, state, 10, previous), false, 'every movement stays outside the physical parked body');
    }
    assert.ok(arrived, 'the real actor reaches each local detour waypoint without a teleport');
  }
  return state;
}

test('V238 returns around the physical parked body from the opposite side and remounts through real movement inputs', () => {
  for (const [modelId, isMount] of [['clan_hoverbike', false], ['kha_rha', true]]) {
    let state = oppositeSide(modelId, isMount);
    const before = JSON.stringify(state), target = G.parkedTransportWaypointV238(state), parked = state.mobilityV238.parked;
    const staticRoute = N.planTraversalRouteV237(state, target, { mode: 'foot', targetId: target.key });
    assert.equal(staticRoute.status, 'ready');
    assert.ok(staticRoute.points.some((point, i) => i > 0 && P.parkedTransportCollisionV238(parked, point, 10, staticRoute.points[i - 1])),
      'the unchanged static planner reproduces the original obstacle-crossing case');
    const route = G.routeAroundParkedTransportV238(staticRoute, state);
    assert.equal(route.status, 'ready', route.message); assert.ok(route.points.length > staticRoute.points.length);
    assert.ok(route.distance > staticRoute.distance); assert.ok(distance(route.points.at(-1), target) < .001);
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1], b = route.points[i];
      assert.equal(P.parkedTransportCollisionV238(parked, b, 10, a), false);
      for (let n = 0, count = Math.ceil(distance(a, b) / 4); n <= count; n++) {
        const point = lerp(a, b, n / count);
        assert.equal(R.roadNetworkCollisionV237(point, 10, 'foot'), false);
        assert.equal(R.sampleRoadTerrainV237(point).damage, 0);
      }
    }
    assert.equal(JSON.stringify(state), before, 'local guidance does not mutate the simulation');
    assert.deepEqual(G.routeAroundParkedTransportV238(staticRoute, state), route, 'the same parking situation yields a deterministic local route');
    state = followWithProductionInputs(state, route);
    assert.ok(distance(state, target) < 2); assert.equal(state.impacts, 0);
    assert.equal(W.traversalMobilityActionV238(state).available, true);
    state = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
    assert.equal(state.mode, isMount ? 'mount' : 'vehicle'); assert.equal(state.mobilityV238.parked, null);
    assert.ok(distance(state, parked) < .001, 'remounting returns control to the unchanged parked position');
  }
});

test('V238 local progression refuses a shortcut through parking and leaves ordinary V237 routes unchanged', () => {
  const state = oppositeSide(), target = G.parkedTransportWaypointV238(state);
  const base = N.planTraversalRouteV237(state, target, { mode: 'foot', targetId: target.key });
  assert.equal(G.routeAroundParkedTransportV238(base, { ...state, traversalMobilityVersion: undefined }), base);
  const route = G.routeAroundParkedTransportV238(base, state), parked = state.mobilityV238.parked;
  const deviated = { x: parked.x + 32, y: parked.y - 5 };
  const unsafe = N.advanceTraversalRouteV237(route, deviated);
  assert.equal(unsafe.status, 'ready');
  assert.equal(P.parkedTransportCollisionV238(parked, unsafe.next, 10, deviated), true);
  const guarded = G.advanceTraversalTransportRouteV238(route, deviated);
  assert.equal(guarded.status, 'off-network'); assert.equal(guarded.next, null);
  assert.deepEqual(G.advanceTraversalTransportRouteV238(base, state), N.advanceTraversalRouteV237(base, state));
});

test('V238 local correction never advertises a path from inside the occupied transport footprint', () => {
  const state = oppositeSide(), parked = state.mobilityV238.parked;
  const overlap = { ...state, x: parked.x, y: parked.y }, target = G.parkedTransportWaypointV238(overlap);
  const base = N.planTraversalRouteV237(overlap, target, { mode: 'foot', targetId: target.key });
  assert.equal(base.status, 'ready', 'the static terrain alone is clear');
  const unavailable = G.routeAroundParkedTransportV238(base, overlap);
  assert.equal(unavailable.status, 'unreachable'); assert.deepEqual(unavailable.points, []); assert.equal(unavailable.next, null);
  assert.match(unavailable.message, /Aucun contournement local sûr/);
});
