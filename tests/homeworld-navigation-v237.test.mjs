import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const N = loader.load('app/game/systems/homeworldTraversalNavigationV237.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const E = loader.load('app/game/systems/homeworldExplorationV232.ts');
const modes = ['foot', 'mount', 'vehicle'];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

function verifyRoute(route, target, fine = true) {
  assert.equal(route.status, 'ready', target.id ?? 'route');
  assert.equal(route.version, 237); assert.ok(route.points.length >= 2);
  assert.ok(distance(route.points.at(-1), target) < .001);
  let total = 0;
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i], count = Math.max(1, Math.ceil(distance(a, b) / (fine ? 4 : 24)));
    total += distance(a, b); let previous = a;
    if (b.roadId) {
      const road = R.roadNetworkRoutesV237().find(r => r.id === b.roadId);
      assert.ok(road.allowedModes.includes(route.mode), road.id + ' accepts ' + route.mode);
      assert.equal(b.roadKind, road.kind);
    }
    for (let n = 0; n <= count; n++) {
      const point = lerp(a, b, n / count);
      assert.equal(R.roadNetworkCollisionV237(point, route.radius, route.mode, previous), false, 'physical segment ' + i);
      assert.equal(R.sampleRoadTerrainV237(point).damage, 0, 'safe ground on segment ' + i);
      previous = point;
    }
  }
  assert.ok(Math.abs(route.distance - total) < 1e-6, 'distance is measured on the accepted polyline');
}

test('V237 routes all 60 field sites for foot, mount and vehicle with four-unit physical verification', () => {
  for (const mode of modes) for (const site of E.explorationSitesV232()) {
    const origin = T.REGION_GATES_V231[site.region], route = N.planTraversalRouteV237(origin, site, { mode, targetId: site.id });
    verifyRoute(route, site); assert.equal(route.targetId, site.id);
    assert.equal(route.radius, mode === 'foot' ? 10 : 20); assert.ok(distance(route.points[0], origin) < .001);
  }
});

test('V237 chooses every authorised shortcut, provides a longer common alternative, and explains denied midpoint targets', () => {
  for (const road of R.roadNetworkRoutesV237().filter(r => r.role === 'shortcut')) {
    const mode = road.allowedModes[0], origin = road.points[0], target = road.points.at(-1), midpoint = R.roadNetworkMidpointV237(road);
    const allowed = N.planTraversalRouteV237(origin, target, { mode }), common = N.planTraversalRouteV237(origin, target, { mode: 'vehicle' });
    assert.equal(allowed.status, 'ready', road.id); assert.equal(common.status, 'ready', road.id + ' common alternative');
    assert.ok(allowed.points.some(p => p.roadId === road.id), road.id + ' is actually used');
    assert.ok(allowed.distance + 1 < common.distance, road.id + ' is a real shortcut');
    const halfway = N.planTraversalRouteV237(origin, midpoint, { mode, targetId: road.id });
    verifyRoute(halfway, midpoint, false);
    for (const deniedMode of modes.filter(m => m !== mode)) {
      const denied = N.planTraversalRouteV237(origin, midpoint, { mode: deniedMode, targetId: road.id });
      assert.equal(denied.status, 'denied', road.id + ' / ' + deniedMode);
      assert.deepEqual(denied.points, []); assert.equal(denied.next, null); assert.match(denied.message, /réservé/);
    }
  }
});

test('V237 interregional guidance uses the lateral triangle without returning to the capital', () => {
  for (const [a, b] of [['first-city-ruins', 'pillar-jungle'], ['first-city-ruins', 'glass-desert'], ['pillar-jungle', 'glass-desert']]) {
    const origin = T.REGION_GATES_V231[a], target = T.REGION_GATES_V231[b];
    for (const mode of modes) {
      const route = N.planTraversalRouteV237(origin, target, { mode });
      assert.equal(route.status, 'ready');
      assert.ok(route.points.some(p => p.roadId === 'v237-lateral-' + a + '-' + b));
      assert.ok(route.points.every(p => distance(p, T.OPEN_WORLD_V231.capital) > 5000));
      assert.ok(route.distance < distance(origin, T.OPEN_WORLD_V231.capital) + distance(target, T.OPEN_WORLD_V231.capital));
      const reverse = N.planTraversalRouteV237(target, origin, { mode });
      assert.equal(reverse.status, 'ready'); assert.ok(Math.abs(reverse.distance - route.distance) < .01);
    }
  }
});

test('V237 progress follows the mode-aware route, requests replanning after deviation and keeps fixed caches', () => {
  const road = R.roadNetworkRoutesV237().find(r => r.id === 'v237-foot-trail-glass-desert');
  const origin = road.points[0], target = R.roadNetworkMidpointV237(road);
  const route = N.planTraversalRouteV237(origin, target, { mode: 'foot', targetId: road.id }), original = JSON.stringify(route);
  const middle = lerp(route.points[0], route.points[1], .5), progress = N.advanceTraversalRouteV237(route, middle);
  assert.equal(progress.status, 'ready'); assert.equal(progress.mode, 'foot'); assert.ok(progress.distance < route.distance);
  const arrival = N.advanceTraversalRouteV237(route, target);
  assert.equal(arrival.status, 'arrived'); assert.equal(arrival.next, null);
  const offRoute = N.advanceTraversalRouteV237(route, { x: 4000, y: 4000 });
  assert.equal(offRoute.status, 'off-network'); assert.equal(offRoute.next, null);
  assert.equal(JSON.stringify(route), original);
  assert.deepEqual(N.planTraversalRouteV237(origin, target, { mode: 'foot', targetId: road.id }), route);
  const stats = N.traversalNavigationStatsV237();
  assert.ok(stats.nodes > 100 && stats.nodes <= 2048); assert.ok(stats.edges > stats.nodes, 'real network cycles');
  assert.ok(stats.clearanceProfiles <= 6, 'cache only holds fixed mode/radius profiles');
});

test('V237 refuses invalid, dangerous and genuinely off-network targets without manufacturing a route', () => {
  for (const target of [{ x: NaN, y: 1 }, { x: Infinity, y: 1 }, { x: -300, y: 1 }, { x: 96001, y: 72001 }]) {
    const route = N.planTraversalRouteV237(T.OPEN_WORLD_V231.capital, target, { mode: 'vehicle' });
    assert.equal(route.status, 'invalid'); assert.deepEqual(route.points, []);
  }
  const lava = T.terrainFeaturesV231().filter(f => f.kind === 'lava').flatMap(f => f.points).find(p => R.sampleRoadTerrainV237(p).damage > 0);
  assert.ok(lava);
  const dangerous = N.planTraversalRouteV237(T.OPEN_WORLD_V231.capital, lava, { mode: 'vehicle' });
  assert.equal(dangerous.status, 'unreachable'); assert.deepEqual(dangerous.points, []);
  const offNetwork = N.planTraversalRouteV237({ x: 4000, y: 4000 }, T.OPEN_WORLD_V231.capital, { mode: 'foot' });
  assert.equal(offNetwork.status, 'off-network'); assert.deepEqual(offNetwork.points, []);
  const invalidMode = N.planTraversalRouteV237(T.OPEN_WORLD_V231.capital, T.REGION_GATES_V231['cold-crown'], { mode: 'unknown' });
  assert.equal(invalidMode.status, 'invalid');
});
