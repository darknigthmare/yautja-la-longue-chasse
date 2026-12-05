import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const N = loader.load('app/game/systems/homeworldTraversalNavigationV236.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const E = loader.load('app/game/systems/homeworldExplorationV232.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function physicallyClear(a, b, radius = 20) {
  const steps = Math.max(1, Math.ceil(distance(a, b) / 4)); let previous = a;
  for (let k = 0; k <= steps; k++) {
    const point = lerp(a, b, k / steps);
    if (W.openCollisionV225(point, radius, 231, previous) || W.openCollisionV225(previous, radius, 231, point) || T.sampleTerrainV231(point).damage > 0) return false;
    previous = point;
  }
  return true;
}
function verifyRoute(route, target, radius = 20) {
  assert.equal(route.status, 'ready', target.id ?? 'route');
  assert.ok(route.points.length >= 2);
  assert.ok(distance(route.points.at(-1), target) < .001, 'reaches requested point');
  let length = 0;
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i];
    assert.ok(physicallyClear(a, b, radius), (target.id ?? 'route') + ': segment ' + i + ' is traversable in both directions');
    length += distance(a, b);
  }
  assert.ok(Math.abs(route.distance - length) < 1e-6, 'distance follows the actual polyline');
}

test('V236 guidance reaches all 60 field sites from their region gate, using actual movement clearance', () => {
  for (const site of E.explorationSitesV232()) {
    const route = N.planTraversalRouteV236(T.REGION_GATES_V231[site.region], site, { radius: 20, targetId: site.id });
    verifyRoute(route, site);
    assert.equal(route.targetId, site.id);
    assert.ok(route.next);
    // Both entry and terminal point keep their world identity; no teleportation
    // or alteration of immutable sector/site data is needed for navigation.
    assert.ok(distance(route.points[0], T.REGION_GATES_V231[site.region]) < .001);
  }
});

test('V236 keeps a surveyed detour when the direct ramp approach is physically blocked', () => {
  const site = E.explorationSitesV232().find(site => site.districtId === 'ash-marches-district-4');
  const start = site.approach[0];
  assert.equal(physicallyClear(start, site), false, 'the straight shortcut crosses the existing landform');
  const route = N.planTraversalRouteV236(start, site, { targetId: site.id });
  verifyRoute(route, site);
  for (const turn of site.approach.slice(1, -1)) assert.ok(route.points.some(point => distance(point, turn) < .001), 'surveyed corner preserved');
  assert.ok(route.distance > distance(start, site));
  assert.ok(route.points.some(point => point.kind === 'site'));
});

test('V236 connects distant regions through real junctions and supports the foot collision radius', () => {
  const target = E.explorationSitesV232('ash-marches')[3], origin = T.REGION_GATES_V231['cold-crown'];
  const route = N.planTraversalRouteV236(origin, target, { radius: 10 });
  verifyRoute(route, target, 10);
  assert.equal(route.radius, 10);
  assert.ok(route.points.length > 5);
  assert.ok(route.distance > distance(origin, target));
  const reverse = N.planTraversalRouteV236(target, origin, { radius: 10 });
  verifyRoute(reverse, origin, 10);
  assert.ok(Math.abs(route.distance - reverse.distance) < .01, 'same physical path in reverse');
});

test('V236 attaches a player in the middle of a long road without returning to its end', () => {
  const road = T.terrainRoutesV231().find(route => route.id === 'road-cold-crown');
  const a = lerp(road.points[0], road.points[1], .23), b = lerp(road.points[0], road.points[1], .41);
  const route = N.planTraversalRouteV236(a, b);
  verifyRoute(route, b);
  assert.ok(Math.abs(route.distance - distance(a, b)) < .01, 'junction projections do not introduce a needless detour');
});

test('V236 refuses dangerous destinations and reports missing off-network connections without a false path', () => {
  const lava = T.terrainFeaturesV231().filter(f => f.kind === 'lava').flatMap(f => f.points)
    .find(point => T.sampleTerrainV231(point).damage > 0);
  assert.ok(lava);
  const danger = N.planTraversalRouteV236(T.OPEN_WORLD_V231.capital, lava);
  assert.equal(danger.status, 'unreachable'); assert.deepEqual(danger.points, []); assert.equal(danger.next, null);
  for (const target of [{ x: NaN, y: 1 }, { x: Infinity, y: 1 }, { x: -300, y: 1 }, { x: 96001, y: 72001 }]) {
    const invalid = N.planTraversalRouteV236(T.OPEN_WORLD_V231.capital, target);
    assert.equal(invalid.status, 'invalid'); assert.deepEqual(invalid.points, []);
  }
  const far = { x: 4000, y: 4000 };
  assert.equal(W.openCollisionV225(far, 20, 231), false);
  const offNetwork = N.planTraversalRouteV236(far, T.OPEN_WORLD_V231.capital);
  assert.equal(offNetwork.status, 'off-network'); assert.deepEqual(offNetwork.points, []); assert.equal(offNetwork.next, null);
});

test('V236 progress follows the checked route, recognises arrival, and requests replanning off the corridor', () => {
  const target = E.explorationSitesV232('first-city-ruins')[3];
  const route = N.planTraversalRouteV236(T.REGION_GATES_V231[target.region], target);
  const original = JSON.stringify(route);
  const middle = lerp(route.points[0], route.points[1], .5);
  const progress = N.advanceTraversalRouteV236(route, middle);
  assert.equal(progress.status, 'ready');
  assert.ok(progress.distance < route.distance); assert.ok(progress.next);
  const arrival = N.advanceTraversalRouteV236(route, target);
  assert.equal(arrival.status, 'arrived'); assert.equal(arrival.next, null); assert.ok(arrival.distance < .001);
  const deviated = N.advanceTraversalRouteV236(route, { x: 4000, y: 4000 });
  assert.equal(deviated.status, 'off-network'); assert.equal(deviated.next, null);
  assert.equal(JSON.stringify(route), original, 'progress does not mutate the accepted route');
  assert.deepEqual(N.planTraversalRouteV236(T.REGION_GATES_V231[target.region], target), route, 'warm-cache result remains deterministic');
});
