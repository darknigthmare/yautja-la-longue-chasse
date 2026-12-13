// The Isles · zones streamed in and out share the scene's materials. A material that only zone scopes hold is released
// when the last zone using it is dropped (a long trip), and the next zone that uses it throws
// « An Isles resource was reused after its final release » (islesRenderResourcesV270). The doors were such a case.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export {createIslesRenderResourcesV270} from "./app/game/isles/islesRenderResourcesV270";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const material = () => { const m = {disposed: 0, dispose() { m.disposed++; }}; return m; };

test('une ressource gardée seulement par les zones meurt avec la dernière ; gardée par la scène, elle survit au voyage', () => {
  const resources = R.createIslesRenderResourcesV270(), scene = resources.scope();
  const loose = material(), kept = scene.own(material(), 'material');
  const first = resources.scope(); first.own(loose, 'material'); first.own(kept, 'material');
  first.dispose();
  assert.equal(loose.disposed, 1, 'la dernière zone déchargée libère ce que la scène ne garde pas');
  assert.equal(kept.disposed, 0);
  const next = resources.scope();
  assert.throws(() => next.own(loose, 'material'), /reused after its final release/);
  assert.doesNotThrow(() => next.own(kept, 'material'), 'une zone rechargée reprend le matériau de la scène');
});

test('chaque matériau partagé posé par buildZone est gardé par la scène', async () => {
  const source = await readFile('app/game/isles/islesSceneV1.ts', 'utf8');
  const start = source.indexOf('function buildZone('), end = source.indexOf('function dropZone(', start);
  const body = source.slice(start, end);
  // Les matériaux nommés de la scène qu'une zone pose sur ses maillages (instance(), lit(), new Mesh, new InstancedMesh, portes).
  const used = new Set([...body.matchAll(/\b([a-z][A-Za-z]*Material)\b/g)].map(match => match[1]).filter(name => !/^(propMaterial|material)$/.test(name)));
  used.add('terrain');
  const kept = new Set();
  for (const match of source.matchAll(/for \(const material of \[([^\]]+)\]\) sharedResources\.material\(material\)/g)) for (const name of match[1].split(',')) kept.add(name.trim());
  for (const match of source.matchAll(/sharedResources\.material\(([A-Za-z]+)\)/g)) kept.add(match[1]);
  for (const match of source.matchAll(/const ([A-Za-z]+) = sharedResources\.material\(/g)) kept.add(match[1]);
  const declared = name => new RegExp('(const|let) (?:[^;]*[,\\s])?' + name + ' =').test(source.slice(0, start));
  const missing = [...used].filter(name => declared(name) && !kept.has(name));
  assert.deepEqual(missing, [], 'matériaux de zone que la scène ne garde pas : ' + missing.join(', '));
  assert.ok(kept.has('doorMaterial') && kept.has('doorFrameMaterial'), 'les portes sont gardées');
  // Le matériau des objets de rue vient d'un cache gardé par la scène.
  assert.match(source, /propMaterials\.set\(kind, sharedResources\.material\(/);
});
