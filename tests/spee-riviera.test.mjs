import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { build } from 'esbuild';

const bundle = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
    export * from './app/game/spee/simulation';
    export { createTerrain } from './app/game/spee/terrainModel';
    export { RIVIERA, surfaceSite, resolveSite } from './app/game/spee/places';
    export { OSM_SITES, geoToENU, enuToGeo } from './app/game/spee/geo';
    export { osmRegion, RIVIERA_LIMIT, RIVIERA_TILE_RADIUS, OSM_LIMIT } from './app/game/spee/osm';
    export { walkingRoute, walkGuide, walkPilot } from './app/game/spee/rivieraWalk';
  ` },
  format: 'iife', globalName: 'rivieraHarness', bundle: true, platform: 'node', write: false,
});
const { createSpeeState, chooseSite, createTerrain, neutral, act, step, isSpeeState, selectStop,
  RIVIERA, OSM_SITES, osmRegion, geoToENU, enuToGeo, surfaceSite, resolveSite, walkingRoute, walkGuide,
  walkPilot, RIVIERA_LIMIT, RIVIERA_TILE_RADIUS, OSM_LIMIT } = runInThisContext(
  bundle.outputFiles[0].text+'\nrivieraHarness', {filename:'riviera-test.js'});

const m = createTerrain(RIVIERA);
const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const project = (lon,lat) => {
  const { east, north } = geoToENU({ lat, lon, altitude: 0 },RIVIERA);
  return { x: east, z: -north };
};

test('Riviera selection is explicit and never widens the original sites, GPS or off-world maps', () => {
  assert.strictEqual(resolveSite('riviera'), RIVIERA);
  assert.equal(osmRegion(RIVIERA).id, 'riviera');
  assert.equal(osmRegion({ ...RIVIERA, bodyId:'moon' }), undefined);
  assert.equal(osmRegion({ lat:43.748, lon:7.446 }), undefined);
  assert.equal(osmRegion({ ...RIVIERA, id:'map-unknown' }), undefined);
  for (const site of OSM_SITES.slice(0,3)) {
    assert.equal(osmRegion(site).id, site.id);
    assert.equal(osmRegion(surfaceSite(site)).id, site.id);
    const original = createTerrain(site);
    assert.equal(original.limit, OSM_LIMIT);
    assert.equal(original.tileRadius, 1536);
    assert.equal(original.districts.length, 0);
    assert.equal(original.districtAt(0,0), undefined);
  }
  assert.equal(m.limit, RIVIERA_LIMIT);
  assert.equal(m.tileRadius, RIVIERA_TILE_RADIUS);
  assert.equal(m.tileStep, 16);
  assert.equal(m.city.buildings.length,12335);
  assert.equal(m.city.roads.length,2102);
  assert.ok(m.city.coverage.every(p => Math.max(Math.abs(p.x),Math.abs(p.z)) < m.limit));
  assert.equal(m.districtAt(0,m.limit),undefined);
  assert.equal(m.landing(0,m.limit), 'Hors du secteur reconnu');
});

test('All ports and dry reference points remain in their intended polygons in a single ENU frame', () => {
  for (const [lon,lat,name] of [
    [7.4251594,43.7352572,'Port Hercule'], [7.4158643,43.7246994,'Port de Cap-d’Ail'],
    [7.419,43.7292,'Fontvieille'], [7.463,43.7566,'Mer au large de Roquebrune'],
  ]) {
    const { x,z } = project(lon,lat);
    assert.ok(m.city.covers(x,z),name);
    assert.ok(m.city.wet(x,z),name);
    assert.ok(m.blocked(x,z,m.height(x,z)),name);
    assert.equal(m.landing(x,z),'Surface immergée',name);
  }
  for (const [lon,lat] of [[7.4235993,43.7298775],[7.413901,43.7265756]]) {
    const { x,z } = project(lon,lat);
    assert.equal(m.city.wet(x,z),false);
    assert.equal(m.city.occupied(x,z,-Infinity),false);
  }
});

test('All three survey beacons are reachable and visible from their respective disembarkation paths', () => {
  assert.deepEqual(m.districts.map(d => d.id), ['monaco','cap-d-ail','roquebrune']);
  assert.deepEqual(m.animal(1),m.districts[0].beacon);
  assert.deepEqual(m.animal(300),m.districts[0].beacon);
  for (const district of m.districts) {
    const { pad,beacon } = district;
    assert.equal(m.landing(pad.x,pad.z),null,district.name);
    assert.ok(dist(pad,district) < .001);
    const geo = enuToGeo({east:pad.x,north:-pad.z,up:0},RIVIERA);
    assert.ok(Math.max(Math.abs(geo.lon-district.lon),Math.abs(geo.lat-district.lat)) < 1e-7);
    assert.equal(m.districtAt(pad.x,pad.z).id,district.id);
    assert.ok(m.landing(beacon.x,beacon.z));
    const ramp={x:pad.x,z:pad.z+8};
    for(let i=0;i<=400;i++) {
      const x=ramp.x+(beacon.x-ramp.x)*i/400, z=ramp.z+(beacon.z-ramp.z)*i/400;
      assert.ok(!m.blocked(x,z,m.floor(x,z)),district.name);
      if(i===240) assert.ok(m.visiblePoint({x,z,y:m.floor(x,z)+1.7},{...beacon,y:beacon.y+.94}));
    }
  }
});

test('The six oriented routes start at a ramp and return the distance along the route', () => {
  for (const from of [0,1,2]) for (const to of [0,1,2]) {
    const route = walkingRoute(from,to);
    if (from===to) { assert.equal(route.length,0); continue; }
    assert.deepEqual(route, [...walkingRoute(to,from)].reverse());
    const pad = m.districts[from].pad;
    assert.deepEqual(route[0],{x:pad.x,z:pad.z+8});
    const guide = walkGuide(route,route[0]);
    assert.ok(guide.remaining > 2600 && guide.remaining < 8500);
    assert.equal(guide.offset,0);
    assert.equal(walkGuide(route,route.at(-1)).remaining,0);
    assert.equal(walkPilot(route,route.length-1,route.at(-1)),undefined);
  }
  assert.deepEqual(walkingRoute(-1,2),[]);
  assert.equal(walkGuide([],{x:0,z:0}),undefined);
  assert.equal(walkPilot(walkingRoute(1,2),NaN,{x:0,z:0}),undefined);
});

test('Continuous guided flight and both directions of the coastal walk use the live 60 Hz collision solver', t => {
  const s = createSpeeState();
  assert.ok(chooseSite(s,RIVIERA));
  const controls = neutral();
  const press = action => act(s,action,m);
  const wait = (phase, limit=5000) => {
    for(let i=0; s.phase!==phase && i<limit; i++) step(s,controls,m);
    assert.equal(s.phase,phase);
    assert.ok(isSpeeState(JSON.parse(JSON.stringify(s))),phase);
  };
  for(let i=0;i<240;i++) step(s,{...controls,forward:1},m);
  press('interact'); press('interact'); press('interact');
  wait('flight');
  const start = s.physical;
  for (const stop of [1,2]) {
    assert.ok(selectStop(s,stop));
    press('guide');
    for(let i=0;i<20000 && s.auto;i++) {
      const before = {...s.ship};
      step(s,controls,m);
      assert.ok(dist(s.ship,before) <= 38/60 + .00001);
      assert.ok(m.city.covers(s.ship.x,s.ship.z,9));
      assert.ok(s.ship.y >= m.height(s.ship.x,s.ship.z));
      if(i%1800===0) assert.ok(isSpeeState(JSON.parse(JSON.stringify(s))));
    }
    assert.equal(s.auto,false);
    assert.ok(dist(s.ship,m.districts[stop].pad) < .001);
    assert.equal(m.districtAt(s.ship.x,s.ship.z).id, m.districts[stop].id);
  }
  t.diagnostic('Flight elapsed seconds ' + (s.physical-start).toFixed(2));
  press('interact'); wait('landed');
  press('interact'); wait('foot');
  for(const [from,to] of [[2,1],[1,2]]) {
    const route=walkingRoute(from,to);
    let ticks=0, index=0, length=0;
    for (;ticks<125000;ticks++) {
      const d=walkPilot(route,index,s.player);
      if (!d) break;
      index=d.index;
      const before={...s.player}, sn=Math.sin(s.yaw), cs=Math.cos(s.yaw);
      // The pilot returns a world-space heading. Convert it back to the
      // player's input axes so every step still invokes both collision tests.
      step(s,{...controls,forward:d.x*sn-d.z*cs,right:d.x*cs+d.z*sn},m);
      const distance=dist(before,s.player);
      assert.ok(Math.abs(distance-.07)<1e-8, 'Blocked at vertex '+index+' of '+from+'→'+to+' at '+JSON.stringify(before));
      length+=distance;
      if(ticks%6000===0) {
        assert.ok(isSpeeState(JSON.parse(JSON.stringify(s))));
        assert.ok(walkGuide(route,s.player).offset < .12);
      }
    }
    assert.equal(s.phase,'foot');
    assert.equal(s.siteId,'riviera');
    assert.ok(ticks>120000 && ticks<125000);
    assert.ok(dist(s.player,route.at(-1)) <= .1);
    t.diagnostic('Walk '+from+' → '+to+' · '+ticks+' ticks · '+length.toFixed(2)+' m');
  }
});
