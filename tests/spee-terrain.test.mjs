import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import source from '../app/game/data/islesVerdantWorldV1.json' with {type:'json'};
import { SITES, VERDANT, MONACO, OSM_SITES } from '../app/game/spee/geo.ts';
import { createTerrain, SITE_LIMIT, TILE_STEP } from '../app/game/spee/terrainModel.ts';

const field = createTerrain(VERDANT);

test('Procedural sectors have a safe touchdown, clear ramp and protected observation site', () => {
  for (const site of SITES) {
    const m = createTerrain(site);
    if (m.osm) continue;
    assert.equal(m.landing(0, 0), null, site.id);
    for (let z = 0; z <= 8; z++) {
      assert.equal(m.floor(0, z), 0);
      assert.equal(m.blocked(0, z, 0), false);
    }
    for (const [x, z] of [[20, 20], [8, 31], [0, 21], [0, 46]]) {
      assert.equal(m.landing(x, z), 'Aire encombrée');
    }
    assert.equal(m.blocked(20, 20, m.height(20, 20)), true);
    assert.equal(m.blocked(SITE_LIMIT + .1, 0, 0), true);
    assert.ok(m.landing(SITE_LIMIT, 0));
    assert.ok(m.landing(NaN, 0));
    if (['desert', 'ice'].includes(site.biome)) assert.ok(m.features.every(f => f.kind === 'stone'));
  }
});

test('OSM destinations restore their own landing area and reject free points inside harbour basins', async () => {
  const bundle = await build({
    entryPoints: ['app/game/spee/places.ts'], bundle: true, write: false, format: 'esm', platform: 'node',
  });
  const { surfaceSite, resolveSite } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  assert.equal(SITES[0], VERDANT);
  assert.equal(MONACO.id, 'monaco');
  assert.deepEqual(OSM_SITES.map(s => s.id), [
    'monaco', 'cap-d-ail', 'roquebrune', 'new-york', 'singapore', 'vaduz', 'baltimore',
  ]);
  for (const site of OSM_SITES) {
    assert.deepEqual(resolveSite(site.id), site);
    const m = createTerrain(site);
    assert.ok(m.osm && m.city && m.city.buildings.length && m.city.roads.length, site.id);
    assert.equal(m.landing(0, 0), null, site.id);
    const free = surfaceSite(site);
    assert.ok(free?.id.startsWith('wgs84@'), site.id);
    assert.equal(resolveSite(free.id), free);
    assert.ok(free.name.startsWith(site.name), site.id);
  }
  for (const [lon, lat] of [
    [7.43, 43.7317], [7.431, 43.73805], [7.401, 43.717], [7.463, 43.7566],
    [-74.01202, 40.737208], [103.8578437, 1.2855644], [103.8568546, 1.2818652],
    [-76.5905978, 39.2789424], [-76.5981549, 39.2736902],
  ]) {
    assert.equal(surfaceSite({ lon, lat, altitude: 0 }), undefined);
  }
});

test('Procedural relief and obstacles survive reloading the same anchor', () => {
  const second = createTerrain(VERDANT);
  assert.deepEqual(field.features, second.features);
  assert.equal(field.height(-113.75, 43), second.height(-113.75, 43));
  assert.equal(field.seed,source.seed);
  // Coordinates from the free Verdant map, in two-metre tiles relative to spawn.
  const [ox,oz]=source.points.spawn[0];
  const {x,z}=source.sites.autel;
  assert.equal(field.kindAt(2*(x-ox),2*(z-oz)),'ruin');
  assert.equal(field.landing(2*(x-ox),2*(z-oz)), 'Pente excessive');
  const [fx,fz]=source.river.fords[0];
  assert.equal(field.kindAt(2*(fx-ox),2*(fz-oz)),'ford');
  const [rx,rz]=source.river.points[4];
  assert.equal(field.landing(2*(rx-ox),2*(rz-oz)), 'Surface immergée');
  const tree = field.features.find(f => f.kind === 'tree');
  assert.ok(field.blocked(tree.x, tree.z, tree.y));
  const stone = field.features.find(f => f.kind === 'stone' && f.height < 1.2);
  assert.equal(field.floor(stone.x, stone.z), stone.y + stone.height);
  assert.equal(field.blocked(stone.x, stone.z, stone.y + stone.height), false);
});

test('The ledge supports a jump, the doorway admits a walker and the window only admits sight', () => {
  assert.equal(field.floor(0, 21), .72);
  assert.ok(field.blocked(0, 21, 0));
  assert.ok(!field.blocked(0, 21, .72));
  for (let z = 27; z <= 33; z += .1) assert.ok(!field.blocked(8, z, 0));
  assert.ok(field.blocked(6, 28, 0));
  assert.ok(field.blocked(8, 34, 0));
  assert.ok(field.blocked(8, 31, 1.4));
  assert.ok(field.visible({x: 8, y: 1.7, z: 31}, 0));
  assert.ok(!field.visible({x: 8, y: .3, z: 31}, 0));
  assert.ok(!field.visible({x: 13, y: 1.7, z: 31}, 0));
  assert.ok(!field.visible({x: 0, y: .1, z: 8}, 0));
  assert.notDeepEqual(field.animal(1), field.animal(0));
  for (let t = 0; t < 32; t += .25) {
    const p = field.animal(t);
    assert.equal(p.y, field.floor(p.x, p.z));
    assert.ok(!field.blocked(p.x, p.z, p.y));
    assert.ok(field.visible({x: 0, y: 1.7, z: 27}, t));
  }
});

test('Rendered triangles match collision samples and release their buffers on departure', async () => {
  const bundle = await build({
    stdin: { contents: "export { Terrain } from './app/game/spee/Terrain'; export { Scene, PerspectiveCamera, Raycaster, Vector3 } from 'three';", resolveDir: process.cwd() },
    bundle: true, platform: 'node', write: false, format: 'esm', logLevel: 'silent',
  });
  const { Terrain, Scene, PerspectiveCamera, Raycaster, Vector3 } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  const scene = new Scene(), camera = new PerspectiveCamera(65, 1, .1, 150000);
  const view = new Terrain(scene, VERDANT, field);
  view.update(0, camera, false);
  let mesh;
  scene.traverse(node => { if (node.isMesh && node.material.aoMap) mesh = node; });
  assert.ok(mesh);
  scene.updateMatrixWorld();
  const nearCount = mesh.geometry.drawRange.count;
  for (const [x, z] of [[-132 + TILE_STEP * .25, 57], [-132 + TILE_STEP * .75, 59], [329.9, -313.1]]) {
    const ray = new Raycaster(new Vector3(x, 1000, z), new Vector3(0, -1, 0));
    const [hit] = ray.intersectObject(mesh);
    assert.ok(Math.abs(hit.point.y - field.height(x, z)) < .0001);
  }
  camera.position.y = 20000;
  view.update(1, camera, true);
  assert.ok(scene.fog.density > 0);
  assert.ok(mesh.geometry.drawRange.count > nearCount);
  // At every resolution transition the midpoint of two coarse samples
  // must be the height that the fine mesh renders on the shared edge.
  const positions = mesh.geometry.attributes.position;
  for (const radius of [384, 512, 768, 1536, 3072, 6144, 12288, 24576, 49152]) {
    const edge = new Map();
    for (let i = 0; i < positions.count; i++) {
      if (positions.getX(i) !== radius || Math.abs(positions.getZ(i)) > radius) continue;
      const z = positions.getZ(i), h = positions.getY(i);
      if (edge.has(z)) assert.ok(Math.abs(edge.get(z) - h) < .001);
      edge.set(z,h);
    }
    const heights = Array.from(edge).sort(([a],[b]) => a-b).map(([,h]) => h);
    assert.ok(heights.length > 2);
    for (let i = 1; i < heights.length - 1; i += 2) {
      assert.ok(Math.abs((heights[i-1]+heights[i+1])*.5-heights[i]) < .001);
    }
  }
  let released = false;
  mesh.geometry.addEventListener('dispose', () => { released = true; });
  view.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(scene.fog, null);
  assert.ok(released);
});
