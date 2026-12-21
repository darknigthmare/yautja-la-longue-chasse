import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { MONACO, OSM_SITES, VERDANT, geoToENU } from '../app/game/spee/geo.ts';
import { hasOSM, osmRegion, polygonHit } from '../app/game/spee/osm.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';

const port = createTerrain(MONACO);

test('Only terrestrial locations receive OSM data', () => {
  assert.equal(hasOSM(VERDANT), false);
  assert.equal(hasOSM({ ...MONACO, fictional: true }), false);
  for (const site of OSM_SITES) {
    assert.equal(osmRegion({ ...site, bodyId: 'earth' }).id, site.id);
    for (const bodyId of ['moon', 'mars', 'unknown']) {
      assert.equal(osmRegion({ ...site, bodyId }), undefined);
      assert.equal(hasOSM({ ...site, bodyId }), false);
    }
  }
});

test('Each surveyed landing and route remain clear on the available terrain', () => {
  for (const site of OSM_SITES) {
    const m = createTerrain(site);
    assert.ok(m.osm);
    assert.equal(m.city.id, site.id);
    if (['monaco', 'cap-d-ail', 'roquebrune'].includes(site.id)) {
      assert.equal(m.elevation.source, 'SRTM3');
    }
    if (site.id === 'vaduz') assert.equal(m.elevation.source, 'Copernicus GLO-30');
    assert.equal(m.height(0,0), 0);
    assert.deepEqual(m.pad, { x: 0, z: 0 });
    assert.equal(m.landing(0,0), null);
    assert.ok(m.clearance(0,0) <= 42);
    assert.ok(Math.abs(m.height(16,-16) - (m.elevation?.relativeHeight(16,-16) ?? 0)) < .0001);
    const beacon = m.animal(0);
    assert.deepEqual(m.animal(50), beacon);
    assert.ok(Math.hypot(beacon.x,beacon.z) >= 25);
    assert.ok(!m.city.wet(beacon.x,beacon.z,1));
    for (let i=0;i<=200;i++) {
      const x = beacon.x*i/200, z = 8+(beacon.z-8)*i/200;
      assert.equal(m.blocked(x,z,m.floor(x,z)),false);
    }
    assert.ok(m.visible({x:0, y:m.floor(0,8)+1.7, z:8},0));
    assert.ok(m.landing(beacon.x, beacon.z));
    assert.ok(m.features.every(f=>f.kind==='tree'));
    assert.equal(m.floor(0,21),m.height(0,21));
    assert.ok(m.blocked(m.limit+1,0,0));
  }
});

test('ENU geometry retains OSM identifiers, dimensions, roads, water and tree collisions', () => {
  const raw = osmRegion(MONACO);
  const city = port.city;
  assert.equal(city.buildings.length,raw.buildings.length);
  assert.equal(city.roads.length,raw.roads.length);
  assert.equal(city.parks.length,raw.parks.length);
  assert.equal(city.water.length,raw.water.length);
  const first = city.buildings[0], source = raw.buildings[0];
  assert.equal(first.id,source.id);
  assert.equal(first.height,source.height);
  const [lon,lat] = raw.roads[0].line[0];
  const {east,north} = geoToENU({lon,lat,altitude:0}, MONACO);
  assert.deepEqual(city.roads[0].line[0],{x:east,z:-north});
  assert.equal(city.roads[0].width,raw.roads[0].width);
  const tree = port.features[0];
  assert.ok(port.blocked(tree.x, tree.z, tree.y));
  assert.ok(port.landing(tree.x,tree.z));
  assert.ok(city.wet(0,50));
  assert.ok(port.blocked(0,50,port.height(0,50)));
  assert.equal(port.landing(0,50),'Surface immergée');
});

test('Facades block sight and landing, roofs set flight clearance and courtyards remain open', () => {
  const rectangle = (x,z,w,d) => [{x,z},{x:x+w,z},{x:x+w,z:z+d},{x,z:z+d}];
  const court = { id:'test',ring:rectangle(0,0,20,20),holes:[rectangle(5,5,10,10)] };
  assert.equal(polygonHit(court,10,10),false);
  assert.equal(polygonHit(court,10,10,6),true);
  assert.equal(polygonHit(court,-.2,1,.34),true);
  assert.equal(polygonHit(court,-.4,1,.34),false);
  const x = -29.66, z = 66.46, y = port.height(x,z);
  const block = port.city.buildings.find(b=>b.id==='w352691918.0.0');
  assert.ok(polygonHit(block,x,z));
  assert.ok(port.blocked(x,z,y));
  assert.equal(port.visible({x,y:y+1.7,z},0),false);
  assert.equal(port.landing(x,z),'Aire encombrée');
  for (const building of port.city.buildings) {
    const point = building.ring[0];
    assert.ok(port.clearance(point.x,point.z) >= building.roof+12);
  }
});

test('A requested point on a building keeps its coordinates and suggests a different safe site', () => {
  const m = createTerrain({...MONACO,id:'wgs84@43.73454,7.42171',lat:43.73454,lon:7.42171});
  assert.ok(m.osm);
  assert.equal(m.landing(0,0),'Aire encombrée');
  assert.ok(m.pad);
  assert.equal(m.landing(m.pad.x,m.pad.z),null);
  assert.equal(m.blocked(m.pad.x,m.pad.z+8,m.floor(m.pad.x,m.pad.z+8)),false);
});

test('Free SRTM points outside the city extracts preserve the non-urban playable corridor', () => {
  for (const [lat,lon] of [[43.71,7.27],[43.59,7.08],[43.76,7.36],[43.86,7.32],[43.94,7.48]]) {
    const m = createTerrain({...MONACO,id:'wgs84@'+lat+','+lon,lat,lon});
    assert.ok(!m.osm && m.elevation);
    assert.deepEqual(m.pad,{x:0,z:0});
    assert.equal(m.landing(0,0),null);
    // Walk four metres west to skirt the ledge, then head south.
    for (let x=0;x>=-4;x-=.25) assert.ok(!m.blocked(x,8,m.floor(x,8)));
    for (let z=8;z<=36;z+=.25) {
      assert.equal(m.floor(-4,z),0);
      assert.ok(!m.blocked(-4,z,0));
    }
    for (let time=0;time<31;time++) {
      const {x,y,z}=m.animal(time);
      assert.ok(!m.blocked(x,z,y));
      assert.ok(m.visible({x:-4,y:1.7,z:36},time));
      assert.ok(Math.hypot(x+4,z-36)<23);
    }
  }
});

test('The city mesh roof and the flight model agree, and GPU resources detach on departure', async () => {
  const bundle = await build({
    stdin: { contents: "export { Terrain } from './app/game/spee/Terrain'; export { Scene, PerspectiveCamera, Raycaster, Vector3 } from 'three';", resolveDir: process.cwd() },
    bundle:true, write:false, format:'esm', platform:'node',
  });
  const { Terrain, Scene, PerspectiveCamera, Raycaster, Vector3 } = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  const scene = new Scene(), camera = new PerspectiveCamera(65,1,.04,6000);
  const view = new Terrain(scene,MONACO,port);
  view.update(0,camera,false,{x:0,y:1,z:0});
  const daytime = scene.fog.color.r;
  view.update(10,camera,false,{x:0,y:-1,z:0});
  assert.ok(scene.fog.color.r < daytime);
  scene.updateMatrixWorld();
  const mesh = scene.getObjectByName('osm-buildings');
  assert.ok(scene.getObjectByName('survey-beacon'));
  const ray = new Raycaster(new Vector3(-29.66,500,66.46),new Vector3(0,-1,0));
  const [hit] = ray.intersectObject(mesh);
  const block = port.city.buildings.find(b=>b.id==='w352691918.0.0');
  assert.ok(Math.abs(hit.point.y-block.roof)<.001);
  let freed = false;
  mesh.material.map.addEventListener('dispose',()=>{freed=true;});
  view.dispose();
  assert.ok(freed);
  assert.equal(scene.children.length,0);
});
