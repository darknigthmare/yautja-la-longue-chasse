import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const E = loader.load('app/game/systems/homeworldEliteZonesV242.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const L = loader.load('app/game/systems/homeworldLandmarkAssembliesV241.ts');

test('V242 exact bounded Voronoi regions partition the original world outside the capital; each playable extension is larger', () => {
  const zones = E.eliteZonesV242(); assert.equal(zones.length, 10);
  assert.equal(new Set(zones.map(z => z.region)).size, 10);
  const original = zones.reduce((sum, zone) => sum + zone.originalRegionArea, 0);
  const expected = T.OPEN_WORLD_V231.width * T.OPEN_WORLD_V231.height - Math.PI * T.OPEN_WORLD_V231.capital.radius ** 2;
  assert.ok(Math.abs(original - expected) < .001, `area partition ${original} / ${expected}`);
  for (const zone of zones) {
    assert.ok(zone.minimumWalkableArea > zone.originalRegionArea * 1.5, zone.id);
    assert.ok(zone.minimumWalkableArea < zone.width * zone.height);
    assert.equal(zone.kind, 'elite-wilds'); assert.equal(zone.level, 0);
    assert.equal(zone.districts.length, 6); assert.equal(zone.routes.length, 10);
    assert.equal(zone.encounters.filter(e => e.kind === 'patrol').length, 8);
    for (const kind of ['boss', 'giant', 'world-boss']) assert.equal(zone.encounters.filter(e => e.kind === kind).length, 1);
    for (const source of E.eliteAssetSourcesV242(zone.id)) assert.ok(fs.existsSync(path.resolve('public', source.slice(1))), source);
  }
});

test('V242 ten physical entry points preserve the old terrain and leave their entire approach traversable', () => {
  const entries = E.eliteEntrancesV242(); assert.equal(entries.length, 10);
  for (const entry of entries) {
    assert.equal(entry.kind, 'elite-wilds'); assert.equal(entry.zoneId, entry.id);
    assert.equal(T.terrainRegionV231(entry), entry.region);
    assert.equal(R.roadNetworkCollisionV237(entry, 22, 'foot', entry.approach), false, entry.id);
    assert.equal(L.homeworldLandmarkCollisionV241(entry, 22, entry.approach), false, entry.id);
    assert.equal(R.sampleRoadTerrainV237(entry).damage, 0);
  }
  assert.equal(R.roadNetworkRoutesV237().length, 162);
});

test('V242 actual swept terrain supports every authored road and distinguishes walking, mount and vehicle shortcuts', () => {
  for (const zone of E.eliteZonesV242()) {
    for (const route of zone.routes) for (let i = 1; i < route.points.length; i++)
      assert.equal(E.eliteCollisionV242(zone, route.points[i], 12, route.points[i - 1]), false, route.id);
    const foot = zone.routes.find(r => r.kind === 'foot-trail').points[1];
    assert.equal(E.eliteRouteAccessV242(zone, foot, 'foot').blocked, false);
    assert.equal(E.eliteRouteAccessV242(zone, foot, 'vehicle').blocked, true);
    assert.equal(E.eliteRouteAccessV242(zone, foot, 'mount').blocked, true);
    const mounted = zone.routes.find(r => r.kind === 'mount-trail').points[1];
    assert.equal(E.eliteRouteAccessV242(zone, mounted, 'mount').blocked, false);
    assert.equal(E.eliteRouteAccessV242(zone, mounted, 'foot').blocked, true);
    assert.equal(E.eliteRouteAccessV242(zone, mounted, 'vehicle').blocked, true);
    assert.equal(zone.routes.filter(r => r.kind === 'natural-corridor').every(r => !r.constructed), true);
  }
});

test('V242 all records, return gates, camps and major arenas have bidirectional foot routes using the real collision contract', () => {
  let count = 0;
  for (const zone of E.eliteZonesV242()) for (const target of [...zone.portals, ...zone.features, ...zone.encounters.filter(e => e.kind !== 'patrol')]) {
    const route = E.eliteNavigationV242(zone, zone.spawn, target);
    assert.notEqual(route.status, 'blocked', zone.id + ': ' + target.id);
    assert.deepEqual(route.points[0], zone.spawn);
    assert.deepEqual(route.points.at(-1), { x: target.x, y: target.y });
    for (let i = 1; i < route.points.length; i++) {
      assert.equal(E.eliteCollisionV242(zone, route.points[i], 12, route.points[i - 1]), false, target.id);
      assert.equal(E.eliteRouteAccessV242(zone, route.points[i], 'foot', 12, route.points[i - 1]).blocked, false, target.id);
    }
    const back = E.eliteNavigationV242(zone, target, { ...zone.spawn, label: 'Retour' });
    assert.notEqual(back.status, 'blocked', 'return ' + target.id); count++;
  }
  assert.equal(count, 120);
  assert.ok(E.eliteDetailCacheSizeV242() <= E.ELITE_DETAIL_CACHE_LIMIT_V242);
});

test('V242 world boss footprints fit their real arenas, and no encounter starts on the return point', () => {
  for (const zone of E.eliteZonesV242()) for (const site of zone.encounters) {
    const radius = site.kind === 'world-boss' ? 150 : site.kind === 'giant' ? 105 : site.kind === 'boss' ? 54 : 25;
    assert.equal(E.eliteCollisionV242(zone, site, radius), false, site.id);
    assert.ok(Math.hypot(site.x - zone.spawn.x, site.y - zone.spawn.y) > 400 + radius, site.id);
  }
});

test('V242 terrain cells remain deterministic after bounded cache eviction; hazards block or hurt according to their real state', () => {
  const zone = E.eliteZoneV242('elite-ash-marches');
  const before = JSON.stringify(E.eliteDetailsInCellV242(zone, 4, 4));
  for (let y = 0; y < 25; y++) for (let x = 0; x < 30; x++) E.eliteDetailsInCellV242(zone, x, y);
  assert.ok(E.eliteDetailCacheSizeV242() <= 384);
  assert.equal(JSON.stringify(E.eliteDetailsInCellV242(zone, 4, 4)), before);
  assert.equal(E.eliteDetailsInBoundsV242(zone, { x: 0, y: 0, width: zone.width, height: zone.height }).length, 0, 'full world detail allocation is refused');
  const hazard = zone.hazards[1], point = { x: hazard.x + hazard.width / 2, y: hazard.y + hazard.height / 2 };
  assert.equal(E.eliteCollisionV242(zone, point, 12), true);
  assert.ok(E.eliteTerrainAtV242(zone, point, 0).damage > 0);
  assert.equal(E.eliteCollisionV242(zone, { x: -1, y: 0 }), true);
  assert.equal(E.eliteCollisionV242(zone, { x: NaN, y: 100 }), true);
  assert.equal(E.eliteNavigationV242(zone, zone.spawn, { x: -1, y: 0, label: 'Hors du terrain' }).status, 'blocked');
});
