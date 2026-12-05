import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const E = loader.load('app/game/systems/homeworldExplorationV232.ts');
const L = loader.load('app/game/systems/openWorldLifeV227.ts');
const routes = R.roadNetworkRoutesV237(), modes = ['foot', 'mount', 'vehicle'];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
function eachSample(route, step, visit) {
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i], count = Math.max(1, Math.ceil(distance(a, b) / step));
    let previous = a;
    for (let n = 0; n <= count; n++) { const p = lerp(a, b, n / count); visit(p, previous, i); previous = p; }
  }
}

test('V237 topology has ten genuine sector loops, lateral alternatives and usable region/POI labels', () => {
  assert.equal(new Set(routes.map(r => r.id)).size, routes.length);
  assert.equal(new Set(routes.map(r => r.label)).size, routes.length, 'atlas entries have distinct destination names');
  for (const route of routes) {
    assert.ok(route.regions.length > 0, route.id);
    assert.ok(route.regions.every(region => T.REGION_GATES_V231[region]), route.id);
    assert.ok(route.label && !route.label.includes('undefined'), route.id);
    assert.ok(Object.isFrozen(route) && Object.isFrozen(route.points) && Object.isFrozen(route.allowedModes));
    assert.ok(route.points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 40 && p.y >= 40 && p.x <= 95960 && p.y <= 71960));
  }
  for (const region of Object.keys(T.REGION_GATES_V231)) {
    const loop = routes.find(r => r.role === 'regional-loop' && r.regions.includes(region));
    assert.ok(loop, region); assert.ok(distance(loop.points[0], loop.points.at(-1)) < .001, 'closed loop');
    assert.ok(loop.points.length > 7, 'authored bends between sector accesses');
    assert.equal(loop.kind, 'vehicle-road'); assert.ok(loop.width >= 200);
    for (const district of T.regionDistrictsV231(region)) {
      const approach = T.terrainDistrictApproachV231(district);
      assert.ok(loop.points.some(p => distance(p, approach) < .001), district.id + ' served by loop');
    }
  }
  for (const [a, b] of [['first-city-ruins', 'pillar-jungle'], ['first-city-ruins', 'glass-desert'], ['pillar-jungle', 'glass-desert']]) {
    const link = routes.find(r => r.role === 'frontier' && r.regions.includes(a) && r.regions.includes(b));
    assert.ok(link, a + ' — ' + b); assert.ok(link.points.length > 2);
    assert.ok(link.points.every(p => distance(p, T.OPEN_WORLD_V231.capital) > 5000), 'lateral route avoids the capital hub');
  }
  for (const poi of L.LIFE_POIS_V227) {
    const route = routes.find(r => r.id === 'v237-approach-' + poi.id);
    assert.ok(route); assert.deepEqual(route.regions, [poi.region]); assert.ok(route.label.includes(poi.label));
    if (poi.region === 'glass-desert') assert.equal(route.kind, 'unmarked');
  }
});

test('V237 constructed shared roads are continuous for all three modes, including restricted-route junctions', () => {
  for (const road of routes.filter(r => r.kind === 'vehicle-road' && r.constructed)) {
    assert.ok(road.width >= 180, road.id + ' accommodates vehicles');
    for (const mode of modes) for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i], radius = mode === 'foot' ? 10 : 20;
      assert.equal(R.roadNetworkCollisionV237(b, radius, mode, a), false, road.id + ' ' + mode + ' forward');
      assert.equal(R.roadNetworkCollisionV237(a, radius, mode, b), false, road.id + ' ' + mode + ' reverse');
    }
  }
});

test('V237 exclusive passages admit their full authorised route, refuse other modes and cannot be crossed in a fast step', () => {
  const restricted = routes.filter(r => r.role === 'shortcut');
  assert.equal(restricted.length, 20);
  for (const road of restricted) {
    const mode = road.allowedModes[0], radius = mode === 'foot' ? 10 : 20, midpoint = R.roadNetworkMidpointV237(road);
    assert.equal(R.roadNetworkAtV237(midpoint)?.id, road.id, 'exclusive midpoint is not masked by a common road');
    assert.equal(R.roadNetworkAccessV237(midpoint, mode, radius).blocked, false);
    for (let i = 1; i < road.points.length; i++) {
      assert.equal(R.roadNetworkCollisionV237(road.points[i], radius, mode, road.points[i - 1]), false, road.id + ' entire authorised segment');
      assert.equal(R.roadNetworkCollisionV237(road.points[i - 1], radius, mode, road.points[i]), false, road.id + ' reverse');
    }
    for (const deniedMode of modes.filter(m => m !== mode)) {
      const deniedRadius = deniedMode === 'foot' ? 10 : 20, access = R.roadNetworkAccessV237(midpoint, deniedMode, deniedRadius);
      assert.equal(access.blocked, true, road.id + ' denies ' + deniedMode); assert.ok(access.reason);
      assert.equal(R.roadNetworkCollisionV237(midpoint, deniedRadius, deniedMode), true);
      // Enter at a real common junction: the restriction begins after leaving
      // the common roadway, not at an invisible gate over its shared centre.
      assert.equal(R.roadNetworkAccessV237(road.points[0], deniedMode, deniedRadius).blocked, false, road.id + ' shared entry');
    }
    const a = road.points[0], b = road.points[1], length = distance(a, b), normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
    const from = { x: midpoint.x + normal.x * 240, y: midpoint.y + normal.y * 240 }, to = { x: midpoint.x - normal.x * 240, y: midpoint.y - normal.y * 240 };
    assert.equal(R.roadNetworkAccessV237(from, 'vehicle', 20).blocked, false, road.id + ' free first endpoint');
    assert.equal(R.roadNetworkAccessV237(to, 'vehicle', 20).blocked, false, road.id + ' free second endpoint');
    assert.equal(R.roadNetworkAccessV237(to, 'vehicle', 20, from).blocked, true, road.id + ' swept band');
    assert.equal(R.roadNetworkCollisionV237(to, 20, 'vehicle', from), true, road.id + ' no tunnelling');
  }
});

test('V237 unmarked corridors are physically safe on unchanged V231 terrain, including desert site ramps', () => {
  const natural = routes.filter(r => r.kind === 'unmarked');
  assert.ok(natural.length >= 10);
  assert.ok(new Set(natural.flatMap(r => r.regions)).size >= 3, 'natural corridors exist beyond the desert');
  for (const road of natural) {
    assert.equal(road.constructed, false, road.id + ' cannot erase obstacles or hazards');
    eachSample(road, 4, (point, previous) => {
      assert.equal(W.openCollisionV225(point, 20, 231, previous), false, road.id + ' on original physical terrain');
      assert.equal(W.openCollisionV225(previous, 20, 231, point), false, road.id + ' original reverse movement');
      assert.equal(T.sampleTerrainV231(point).damage, 0, road.id + ' no hidden lava removal');
      for (const mode of modes) {
        assert.equal(R.roadNetworkAccessV237(point, mode, mode === 'foot' ? 10 : 20, previous).blocked, false, road.id + ' ' + mode);
      }
    });
  }
  for (const site of E.explorationSitesV232('glass-desert').filter(s => s.approach.length > 1))
    assert.equal(routes.find(r => r.id === 'v237-site-' + site.id)?.kind, 'unmarked');
});

test('V237 visible clearance and terrain sampling agree while unrelated hazards and historical geometry remain unchanged', () => {
  const oldRoutes = JSON.stringify(T.terrainRoutesV231()), oldFeatures = JSON.stringify(T.terrainFeaturesV231());
  let clearedTerrain = null, clearedProp = null;
  for (const road of routes.filter(r => r.role === 'regional-loop' || r.id.startsWith('v237-lateral-'))) {
    eachSample(road, 96, point => {
      if (!clearedTerrain && (T.sampleTerrainV231(point).damage || T.terrainCollisionV231(point, 20))) clearedTerrain = point;
      if (!clearedProp) {
        const cx = Math.floor(point.x / 512), cy = Math.floor(point.y / 512);
        for (const p of T.terrainDetailsInCellV231(cx, cy)) if (R.roadNetworkClearsObstacleV237(p, p.radius)) { clearedProp = p; break; }
      }
    });
    if (clearedTerrain && clearedProp) break;
  }
  assert.ok(clearedTerrain, 'new visible infrastructure crosses a formerly blocked landform');
  assert.equal(R.sampleRoadTerrainV237(clearedTerrain).blocked, false); assert.equal(R.sampleRoadTerrainV237(clearedTerrain).damage, 0);
  assert.equal(R.roadNetworkCollisionV237(clearedTerrain, 20, 'vehicle'), false);
  assert.ok(clearedProp, 'new built routes clear actual deterministic props');
  assert.equal(R.roadNetworkClearsObstacleV237(clearedProp, clearedProp.radius), true);
  const untouchedHazard = T.terrainFeaturesV231().filter(f => f.kind === 'lava').flatMap(f => f.points)
    .find(point => T.sampleTerrainV231(point).damage > 0 && !R.roadNetworkClearsObstacleV237(point, 0));
  assert.ok(untouchedHazard); assert.equal(R.sampleRoadTerrainV237(untouchedHazard).damage, T.sampleTerrainV231(untouchedHazard).damage);
  assert.equal(JSON.stringify(T.terrainRoutesV231()), oldRoutes); assert.equal(JSON.stringify(T.terrainFeaturesV231()), oldFeatures);
  assert.equal(R.roadNetworkActiveV237({ worldVersion: 231 }), false);
  assert.equal(R.roadNetworkActiveV237({ worldVersion: 225, roadNetworkVersion: 237 }), false);
  assert.equal(R.roadNetworkActiveV237({ worldVersion: 231, roadNetworkVersion: 237 }), true);
});
