import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const N = loader.load('app/game/systems/homeworldInstanceAwareNavigationV242.ts');
const M = loader.load('app/game/systems/homeworldTraversalMultimodalV239.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const P = loader.load('app/game/systems/homeworldTraversalParkingV238.ts');
const A = loader.load('app/game/systems/homeworldLandmarkAssembliesV241.ts');
const G = loader.load('app/game/systems/homeworldTraversalTransportGuidanceV238.ts');
const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241,
  huntsVersion: 242, huntsSetupV242: { rankId: 'elite', expeditions: [], completedContracts: [] } };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const sourceState = (point, modelId = 'foot') => ({ ...W.createOpenWorldV225(modelId, { ...versions, isMount: modelId === 'kha_rha' }),
  x: point.x, y: point.y, elevation: R.sampleRoadTerrainV237(point).elevation, enemies: {}, patrols: {} });
function safeRoute(route, state, target) {
  assert.ok(['ready', 'arrived'].includes(route.status), route.message);
  assert.ok(distance(route.points[0], state) < .001);
  assert.ok(distance(route.points.at(-1), target) < .001);
  assert.ok(Math.abs(route.distance - route.points.slice(1).reduce((sum, p, i) => sum + distance(route.points[i], p), 0)) < .001);
  for (let i = 1; i < route.points.length; i++) {
    assert.equal(W.openCollisionV225(route.points[i], route.radius, { ...state, mode: route.mode }, route.points[i - 1]), false);
    if (route.parkingV238) assert.equal(P.parkedTransportCollisionV238(route.parkingV238, route.points[i], route.radius, route.points[i - 1]), false);
  }
}

test('V242 exterior instance guidance keeps every regional cave-to-hall journey on its two real approaches', () => {
  for (const cave of I.instanceEntrancesV241().filter(entry => entry.kind === 'cave')) {
    const hall = I.instanceEntrancesV241().find(entry => entry.kind === 'clan-hall' && entry.region === cave.region);
    for (const [source, target] of [[cave, hall], [hall, cave]]) {
      const state = sourceState(source), before = JSON.stringify(state), route = N.planInstanceAwareTraversalV242(state, target);
      safeRoute(route, state, target);
      assert.ok(route.points.some(point => distance(point, source.approach) < .001));
      assert.ok(route.points.some(point => distance(point, target.approach) < .001));
      assert.equal(JSON.stringify(state), before, 'guidance never moves the player or awards anything');
    }
  }
});

test('V242 the recorded First City cave return uses its reserved approach instead of cutting through the assembled entrance', () => {
  const entrance = I.instanceEntranceV241('cave-first-city-ruins');
  const hall = I.instanceEntrancesV241().find(entry => entry.region === 'first-city-ruins' && entry.kind === 'clan-hall');
  const state = { ...sourceState({ x: 47219.02235993862, y: 44976.21678092709 }), heading: -1.628888980384675, elevation: 0 };
  assert.ok(distance(state, entrance) < 14, 'position captured after a physically walked cave return');
  const original = M.planTraversalMultimodalV239(state, hall.approach);
  assert.equal(original.status, 'ready');
  assert.ok(original.points.some((point, index) => index > 0 && W.openCollisionV225(point, 10, state, original.points[index - 1])), 'historical connector crosses the real entrance');
  const route = N.planInstanceAwareTraversalV242(state, hall.approach);
  safeRoute(route, state, hall.approach);
  assert.ok(route.points.some(point => distance(point, entrance.approach) < .001));
});

test('V242 a pedestrian doorway previews a real F stop, then a separate foot route around the parked body', () => {
  const entrance = I.instanceEntranceV241('capital-clan-heart');
  for (const modelId of ['clan_hoverbike', 'kha_rha']) {
    const point = { x: entrance.approach.x, y: entrance.approach.y }, state = sourceState(point, modelId);
    const route = N.planInstanceAwareTraversalV242(state, entrance), stage = route.multimodalV239;
    assert.ok(stage, route.message); assert.equal(stage.mode, state.mode); assert.equal(stage.modelId, state.modelId);
    assert.ok(stage.transfer.roadId.startsWith('v242-entrance:')); assert.equal(stage.destination.x, entrance.x);
    safeRoute(route, state, stage.transfer);
    const action = W.traversalMobilityActionV238({ ...state, x: stage.transfer.x, y: stage.transfer.y, speed: 0 });
    assert.equal(action.available, true);
    const footState = { ...state, ...action.point, mode: 'foot' };
    safeRoute(stage.footRoute, footState, entrance);
    assert.equal(stage.footRoute.mode, 'foot'); assert.ok(stage.footRoute.parkingV238);
    const repeat = N.planInstanceAwareTraversalV242(state, entrance, stage);
    assert.deepEqual(repeat, route, 'retained intent never jitters the doorway stop');
  }
});

test('V242 doorway guidance rejects unsafe source positions instead of presenting a line through a building', () => {
  const fixture = A.homeworldLandmarkAssembliesV241().filter(assembly => assembly.kind === 'cave').flatMap(assembly => assembly.pieces
    .filter(piece => piece.footprint).map(piece => { const bounds = A.landmarkPieceFootprintV241(piece); return { entrance: assembly.entrance, point: { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 } }; }))
    .find(candidate => distance(candidate.point, candidate.entrance) < 300);
  assert.ok(fixture, 'a real cave doorway post is within the entrance connector envelope');
  const point = fixture.point;
  assert.equal(W.openCollisionV225(point, 10, sourceState(point)), true, 'fixture is inside the real doorway structure');
  const route = N.planInstanceAwareTraversalV242(sourceState(point), I.instanceEntranceV241('capital-clan-heart'));
  assert.equal(route.status, 'unreachable'); assert.equal(route.points.length, 0);
});

test('V242 route progress rejects a new diagonal through a doorway post after a real sideways deviation', () => {
  const assembly = A.homeworldLandmarkAssembliesV241().find(item => item.entranceId === 'capital-clan-heart');
  const bounds = A.landmarkPieceFootprintV241(assembly.pieces.find(piece => piece.assetId === 'gate-left'));
  const a = { x: bounds.left - 20, y: bounds.bottom + 20 }, b = { x: bounds.left - 20, y: bounds.top - 20 }, c = { x: bounds.right + 20, y: bounds.top - 20 };
  const from = sourceState(a), deviated = sourceState({ x: a.x + 50, y: a.y });
  const points = [a, b, c].map(p => ({ ...p, label: 'Contourner le piédroit', kind: 'connector', roadId: null, roadKind: null }));
  const route = { version: 237, mode: 'foot', radius: 10, status: 'ready', points, target: c, targetId: null,
    distance: distance(a, b) + distance(b, c), next: points[1], nextLabel: points[1].label, message: 'Contournement' };
  safeRoute(route, from, c);
  assert.equal(W.openCollisionV225(deviated, 10, deviated), false, 'the deviated position itself is on clear ground');
  const original = G.advanceTraversalTransportRouteV238(route, deviated);
  assert.equal(original.status, 'ready'); assert.ok(original.next);
  assert.equal(W.openCollisionV225(original.next, 10, deviated, deviated), true, 'the newly suggested shortcut crosses the actual post');
  const safe = N.advanceInstanceAwareTraversalV242(route, deviated);
  assert.equal(safe.status, 'off-network'); assert.equal(safe.next, null); assert.equal(safe.segmentIndex, -1);
  assert.deepEqual(N.advanceInstanceAwareTraversalV242(route, { ...deviated, huntsVersion: undefined }), original, 'historical progress unchanged');
});

test('V242 wrapper leaves historical planners and ordinary destinations exactly unchanged', () => {
  const fresh = W.createOpenWorldV225('foot', versions), target = { x: fresh.x + 120, y: fresh.y, label: 'Repère proche' };
  for (const state of [fresh, { ...fresh, huntsVersion: undefined }, { ...fresh, instancesVersion: undefined }])
    assert.deepEqual(N.planInstanceAwareTraversalV242(state, target), M.planTraversalMultimodalV239(state, target));
  const historical = { ...sourceState(I.instanceEntranceV241('capital-clan-heart')), huntsVersion: undefined };
  assert.deepEqual(N.planInstanceAwareTraversalV242(historical, target), M.planTraversalMultimodalV239(historical, target));
});
