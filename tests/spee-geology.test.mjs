import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { MONACO, VERDANT } from '../app/game/spee/geo.ts';
import { BODY, J2000, position } from '../app/game/spee/solar.ts';
import { SOLID_IDS, WORLD_SITES, surfaceSun, worldSite } from '../app/game/spee/worlds.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';

const ramp = {x:0, y:0, z:8};
const eye = point => ({ ...point, y:point.y+1.7 });

test('Every solid body has a clear touchdown area and a walkable mineral survey circuit', () => {
  assert.equal(SOLID_IDS.length, 29);
  assert.deepEqual(new Set(WORLD_SITES.map(s => s.bodyId)), new Set(SOLID_IDS));
  for (const site of WORLD_SITES) {
    const m = createTerrain(site);
    assert.equal(m.offworld.body, BODY[site.bodyId]);
    assert.deepEqual(m.pad, {x:0, z:0});
    assert.equal(m.landing(0,0), null, site.id);
    assert.equal(m.height(0,0), 0);
    assert.equal(m.seaLevel, -Infinity);
    assert.equal(m.city, null);
    assert.equal(m.elevation, null);
    assert.ok(m.features.length > 0 && m.features.every(f => f.kind === 'stone'));
    assert.deepEqual(m.samples.map(({x,z})=>[x,z]), [[0,38],[36,48],[-34,56]]);
    assert.deepEqual(m.animal(72), m.samples[0]);
    assert.ok(m.visible(eye(ramp), 0));
    assert.equal(m.visible(eye(ramp), 0, 3), false);
    let start = ramp;
    for (const [i,end] of [...m.samples, ramp].entries()) {
      if (end !== ramp) {
        assert.ok(m.landing(end.x,end.z));
        assert.ok(m.visible(eye(ramp), 0, i), site.id);
        assert.ok(m.visible(eye(start), 0, i), site.id);
      }
      const count = Math.ceil(Math.hypot(end.x-start.x,end.z-start.z)*4);
      let y = start.y;
      for (let j=0; j<=count; j++) {
        const x = start.x+(end.x-start.x)*j/count, z = start.z+(end.z-start.z)*j/count;
        const h = m.height(x,z);
        assert.equal(m.blocked(x,z,h), false, site.id);
        assert.equal(m.floor(x,z), h);
        assert.ok(Math.abs(h-y)<.36);
        y = h;
      }
      assert.equal(end.y, m.height(end.x,end.z));
      start = end;
    }
    const rock = m.features.find(f => Math.abs(f.x)<320 && Math.abs(f.z)<320);
    assert.ok(m.blocked(rock.x,rock.z,rock.y));
    assert.ok(m.floor(rock.x,rock.z) >= rock.y+rock.height);
    assert.ok(m.landing(rock.x,rock.z));
    assert.equal(m.visible({...rock, y:rock.y+.2}, 0), false);
  }
});

test('World coordinates never load Earth obstacles or DEMs and regeneration is deterministic', () => {
  const site = worldSite('moon', MONACO.lat, MONACO.lon);
  const a = createTerrain(site), b = createTerrain(site);
  assert.equal(a.osm, false);
  assert.equal(a.elevation, null);
  assert.equal(a.kindAt(0,0), undefined);
  assert.deepEqual(a.samples, b.samples);
  assert.deepEqual(a.features, b.features);
  assert.equal(a.height(183.4,-129), b.height(183.4,-129));
  assert.notEqual(a.height(183.4,-129), createTerrain(worldSite('mars',site.lat,site.lon)).height(183.4,-129));
  for (const earth of [VERDANT, {...MONACO, bodyId:'earth'}]) {
    const m = createTerrain(earth);
    assert.equal(m.offworld, null);
    assert.deepEqual(m.samples, []);
  }
});

test('Small moons retain local metres and their outer geometry rolls towards the limb', () => {
  const m = createTerrain(worldSite('deimos', 0, 0));
  const {horizontalScale} = m.offworld;
  assert.equal(horizontalScale(m.limit,m.limit), 1);
  for (const d of [2048,8192,32768,98304]) {
    const projected = d*horizontalScale(d,0);
    assert.ok(projected < BODY.deimos.radius);
    assert.ok(m.height(d,0)<0);
  }
});

test('Three.js shares the collision grid and shows the active sample and the primary at angular scale', async () => {
  const result = await build({
    stdin: {resolveDir:process.cwd(), contents:`
      export { Terrain } from './app/game/spee/Terrain';
      export { Scene, PerspectiveCamera, Raycaster, Vector3 } from 'three';
    `}, bundle:true, format:'esm', platform:'node', write:false,
  });
  const {Terrain,Scene,PerspectiveCamera,Raycaster,Vector3} = await import(
    'data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
  const site = WORLD_SITES.find(s => s.id==='europa-north');
  const m = createTerrain(site);
  const scene = new Scene(), camera = new PerspectiveCamera(65,1,.04,6000);
  const view = new Terrain(scene,site,m);
  camera.position.set(0,1.7,8);
  const sun = {x:0,y:.6,z:-.8};
  const object = name => scene.getObjectByName(name);
  view.update(0,camera,false,sun);
  assert.ok(object('surface-stars').visible);
  assert.equal(object('regolith-blocks').count, m.features.length);
  const primary = object('parent-jupiter');
  assert.ok(primary.visible);
  const moon = new Vector3().copy(position('europa',J2000));
  const d = moon.distanceTo(position('jupiter',J2000));
  const range = Math.hypot(d*.5-BODY.europa.radius-1.7,d*Math.sqrt(.75)-8);
  assert.ok(Math.abs(primary.scale.x/primary.position.distanceTo(camera.position)-BODY.jupiter.radius/range)<1e-8);
  const stars = object('surface-stars');
  const orientation = stars.quaternion.clone();
  const jd = J2000+.3;
  view.update(0,camera,false,surfaceSun(site,jd),0,jd);
  assert.ok(orientation.angleTo(stars.quaternion)>.1);
  const localSun = new Vector3().copy(position('europa',jd)).normalize().negate().applyQuaternion(stars.quaternion);
  assert.ok(localSun.distanceTo(surfaceSun(site,jd))<1e-8);
  const marker = object('active-sample');
  for (let i=0; i<=3; i++) {
    view.update(i,camera,false,sun,i);
    assert.equal(marker.visible, i<3);
    if (i<3) assert.ok(marker.position.distanceTo(m.samples[i])<1e-6);
    for (let j=0; j<3; j++) assert.equal(object('sample-'+j).visible, j>=i);
  }
  view.update(4,camera,true,sun,2);
  assert.equal(primary.visible, false);
  assert.equal(object('surface-stars').visible, false);
  scene.updateMatrixWorld();
  const ground = scene.children[0].children.find(node => node.material?.aoMap);
  for (const [x,z] of [[0,8],[9.2,46.6],[-127.36,134.25],[345.6,-348.7]]) {
    const ray = new Raycaster(new Vector3(x,600,z), new Vector3(0,-1,0));
    const hit = ray.intersectObject(ground,false)[0];
    assert.ok(Math.abs(hit.point.y-m.height(x,z))<1e-5);
  }
  view.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(scene.fog, null);
});
