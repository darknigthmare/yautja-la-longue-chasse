import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const N = loader.load('app/game/systems/homeworldInstanceAwareNavigationV242.ts');
const M = loader.load('app/game/systems/homeworldTraversalMultimodalV239.ts');
const G = loader.load('app/game/systems/homeworldTraversalTransportGuidanceV238.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const A = loader.load('app/game/systems/homeworldLandmarkAssembliesV241.ts');
const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
  instancesVersion: 241, huntsVersion: 242, huntsSetupV242: { rankId: 'elite', expeditions: [], completedContracts: [] } };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const fresh = () => W.createOpenWorldV225('foot', { ...versions, huntContentVersion: 243,
  huntContentSetupV243: { owner: '2026-12-04T00:00:00.000Z', completedStages: [], completedContracts: [] } });
function nativeClear(a, b, state) {
  const count = Math.max(1, Math.ceil(distance(a, b) / 200));
  let previous = a;
  for (let i = 1; i <= count; i++) {
    const point = lerp(a, b, i / count);
    assert.equal(W.openCollisionV225(point, 10, state, previous), false, 'forward native collision');
    assert.equal(W.openCollisionV225(previous, 10, state, point), false, 'reverse native collision');
    previous = point;
  }
}

test('V243 the native Forge departure reaches the distant Glass Desert entrance along its clear unmarked corridor', () => {
  const state = fresh(), target = I.instanceEntranceV241('elite-glass-desert'), before = JSON.stringify(state);
  assert.deepEqual({ x: state.x, y: state.y }, { x: 47650, y: 31670 });
  const route = N.planInstanceAwareTraversalV242(state, target);
  assert.equal(route.status, 'ready', route.message);
  assert.equal(distance(route.points[0], state), 0); assert.equal(distance(route.points.at(-1), target), 0);
  assert.ok(route.points.some(point => point.roadId === 'v237-approach-glass-desert-district-6'));
  for (let i = 1; i < route.points.length; i++) nativeClear(route.points[i - 1], route.points[i], state);
  assert.equal(JSON.stringify(state), before, 'route verification cannot move or mutate the traveller');
});

test('V243 progress remains usable on a clear 6517-unit corridor despite the single-call physics limit', () => {
  const state = fresh(), target = I.instanceEntranceV241('elite-glass-desert');
  const route = N.planInstanceAwareTraversalV242(state, target), b = route.points.at(-1), a = route.points.at(-2);
  assert.ok(Math.abs(distance(a, b) - 6517.461489170537) < .001);
  assert.equal(R.roadNetworkCollisionV237(b, 10, 'foot', a), true, 'the historical single call rejects this length');
  assert.equal(A.homeworldLandmarkCollisionV241(b, 10, a), false, 'no building obstructs the corridor');
  nativeClear(a, b, state);
  for (const fraction of [0, .125, .25, .5, .75, .9, .995, 1]) {
    const at = { ...state, ...lerp(a, b, fraction) };
    const expected = G.advanceTraversalTransportRouteV238(route, at), actual = N.advanceInstanceAwareTraversalV242(route, at);
    assert.ok(['ready', 'arrived'].includes(actual.status)); assert.deepEqual(actual, expected);
  }
});

test('V243 a long segment through a real capital gate post still refuses progress', () => {
  const base = fresh(), assembly = A.homeworldLandmarkAssembliesV241().find(item => item.entranceId === 'capital-clan-heart');
  const bounds = A.landmarkPieceFootprintV241(assembly.pieces.find(piece => piece.assetId === 'gate-left'));
  const a = { x: bounds.left - 2600, y: (bounds.top + bounds.bottom) / 2 };
  const b = { x: bounds.right + 2600, y: a.y }, state = { ...base, ...a };
  const points = [a, b].map(point => ({ ...point, label: 'Trajet de contrôle', kind: 'connector', roadId: null, roadKind: null }));
  const route = { version: 237, mode: 'foot', radius: 10, status: 'ready', points, target: b, targetId: null,
    distance: distance(a, b), next: points[1], nextLabel: points[1].label, message: 'Contrôle' };
  assert.ok(route.distance > 5000);
  assert.equal(W.openCollisionV225(a, 10, state), false); assert.equal(W.openCollisionV225(b, 10, state), false);
  assert.equal(A.homeworldLandmarkCollisionV241(b, 10, a), true);
  assert.equal(G.advanceTraversalTransportRouteV238(route, state).status, 'ready', 'the old advisory polyline alone would suggest this segment');
  const progress = N.advanceInstanceAwareTraversalV242(route, state);
  assert.equal(progress.status, 'off-network'); assert.equal(progress.next, null); assert.equal(progress.segmentIndex, -1);
});

test('V243 nearby and existing doorway routes retain their published V242 result and historical fallback', () => {
  const state = W.createOpenWorldV225('foot', versions), capital = I.instanceEntranceV241('capital-clan-heart');
  const cave = I.instanceEntranceV241('cave-first-city-ruins');
  const hall = I.instanceEntrancesV241().find(entry => entry.region === 'first-city-ruins' && entry.kind === 'clan-hall');
  const fixtures = [
    { state, target: { x: state.x + 120, y: state.y, label: 'Repère proche' } },
    { state: { ...state, ...capital.approach }, target: capital },
    { state: { ...state, x: cave.x, y: cave.y }, target: hall },
  ];
  const output = fixtures.map(({ state: start, target }) => {
    const route = N.planInstanceAwareTraversalV242(start, target);
    return { route, progress: N.advanceInstanceAwareTraversalV242(route, start) };
  });
  // Produced from the source at a0e77c02ed21a599507cff53513590557b055197,
  // before the long-sweep repair, for these three complete route/progress pairs.
  assert.equal(createHash('sha256').update(JSON.stringify(output)).digest('hex'), '31177a552a1390cc41c8178e54902b60f83cfd9d9602f91246146299dd329610');
  const historical = { ...state, huntsVersion: undefined }, target = I.instanceEntranceV241('elite-glass-desert');
  assert.deepEqual(N.planInstanceAwareTraversalV242(historical, target), M.planTraversalMultimodalV239(historical, target));
});
