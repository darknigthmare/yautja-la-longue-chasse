import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `export * from './Slim'; export * as T from 'three';`, loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node'});
const {T, Slim, merged, slimLevel, slimTuning} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const ball = () => new T.SphereGeometry(1, 96, 64), tris = g => (g.index ?? g.attributes.position).count / 3;
const stage = (geometry, distance) => { const camera = new T.PerspectiveCamera(63, 16 / 9, .1, 1e4), mesh = new T.Mesh(geometry); mesh.position.z = -distance; mesh.updateMatrixWorld(true); camera.updateMatrixWorld(true); return {camera, mesh}; };

test('les cellules fusionnées restent sous un pixel, quelle que soit la distance', () => {
  for (const [far, tall] of [[6, 720], [25, 1080], [90, 2160], [400, 1080]]) {
    const pixel = 2 * Math.tan(63 * Math.PI / 360) * far / tall, level = slimLevel(pixel * slimTuning.pixels);
    if (level !== null) assert.ok(2 ** level <= pixel * slimTuning.pixels + 1e-9);
  }
  assert.equal(slimLevel(0), null); assert.equal(slimLevel(1e-5), null); assert.equal(slimLevel(1e9), slimTuning.coarsest);
});

test('un seuil franchi d’un pas ne fait pas clignoter le modèle', () => {
  const edge = 2 ** -5; assert.equal(slimLevel(edge * 1.02), -5); assert.equal(slimLevel(edge * .98), -6);
  assert.equal(slimLevel(edge * .98, -5), -5); assert.equal(slimLevel(edge * 1.02, -6), -6); assert.equal(slimLevel(edge * .8, -5), -6);
});

test('l’index allégé garde les groupes, n’a plus de triangle plat et ne sort pas des sommets', () => {
  const g = ball(), n = g.index.count; g.addGroup(0, n / 2, 0); g.addGroup(n / 2, n / 2, 1);
  const cut = merged(g, .125); assert.ok(cut.index.length < n / 4); assert.equal(cut.groups.length, 2); assert.equal(cut.groups[0].count + cut.groups[1].count, cut.index.length);
  for (let i = 0; i < cut.index.length; i += 3) { const [a, b, c] = cut.index.slice(i, i + 3); assert.ok(a !== b && b !== c && a !== c && Math.max(a, b, c) < g.attributes.position.count); }
  const p = g.attributes.position; let low = 9; for (const i of cut.index) low = Math.min(low, Math.hypot(p.getX(i), p.getY(i), p.getZ(i))); assert.ok(low > .99, 'aucun sommet inventé');
});

test('le modèle s’allège en s’éloignant, partage ses sommets, et redevient entier de près', () => {
  const g = ball(), {camera, mesh} = stage(g, 2), slim = new Slim(1), seen = [];
  for (const d of [2, 90, 300, 1200]) { mesh.position.z = -d; mesh.updateMatrixWorld(true); slim.update(camera, 720, [mesh]); seen.push(tris(mesh.geometry)); if (mesh.geometry !== g) assert.equal(mesh.geometry.attributes.position, g.attributes.position); }
  assert.equal(seen[0], tris(g)); for (let i = 1; i < seen.length; i++) assert.ok(seen[i] < seen[i - 1], seen.join()); assert.ok(seen[3] < seen[0] / 20);
  mesh.position.z = -1.5; mesh.updateMatrixWorld(true); slim.update(camera, 720, [mesh]); assert.equal(mesh.geometry, g);
});

test('un corps déformé à la main, dessiné en partie ou très léger reste entier', () => {
  const slim = new Slim(1);
  for (const change of [g => g.attributes.position.setUsage(T.DynamicDrawUsage), g => g.setDrawRange(0, 300), g => { g.userData.whole = true; }]) { const g = ball(); change(g); const {camera, mesh} = stage(g, 200); slim.update(camera, 720, [mesh]); assert.equal(mesh.geometry, g); }
  const small = new T.BoxGeometry(), a = stage(small, 200); slim.update(a.camera, 720, [a.mesh]); assert.equal(a.mesh.geometry, small);
  // It starts to move after it was made lighter: the whole body comes back.
  const g = ball(), {camera, mesh} = stage(g, 200); slim.update(camera, 720, [mesh]); assert.notEqual(mesh.geometry, g);
  g.attributes.position.needsUpdate = true; slim.update(camera, 720, [mesh]); assert.equal(mesh.geometry, g);
});

test('deux corps partagent leurs versions légères ; libérer l’une libère toute la famille', () => {
  const g = ball(), a = stage(g, 200), b = stage(g, 200), slim = new Slim(1); slim.update(a.camera, 720, [a.mesh, b.mesh]);
  assert.equal(a.mesh.geometry, b.mesh.geometry); assert.notEqual(a.mesh.geometry, g);
  let freed = 0; g.addEventListener('dispose', () => freed++); a.mesh.geometry.dispose(); assert.equal(freed, 1);
});

test('le travail est étalé : un lot de corps lourds ne se fait pas dans une seule image', () => {
  const camera = new T.PerspectiveCamera(63, 1, .1, 1e4), root = new T.Group(), n = 5; camera.updateMatrixWorld(true);
  for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.SphereGeometry(1, 220, 160)); m.position.z = -100; root.add(m); } root.updateMatrixWorld(true);
  const slim = new Slim(1), light = () => root.children.filter(m => tris(m.geometry) < 9000).length; slim.update(camera, 720, [root]); const first = light(); assert.ok(first > 0 && first < n, String(first));
  for (let i = 0; i < n; i++) slim.update(camera, 720, [root]); assert.equal(light(), n);
});
