/** The matters seen from close: tiles without a seam, the same at every start, and a far face for the distance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
  export {MATTER, matterLayer} from './matter'; export {Sculpture, coarser} from './sculpt'; export * as T from 'three';`},
  bundle: true, write: false, platform: 'node', format: 'esm'});
const {MATTER, matterLayer, Sculpture, coarser, T} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const SIZE = 64, kinds = Object.keys(MATTER);

test('each matter tiles without a seam and is the same every time', () => {
  for (const kind of kinds) {
    const a = matterLayer(kind, SIZE), at = (i, j, c) => a[(j * SIZE + i) * 4 + c];
    assert.deepEqual(a, matterLayer(kind, SIZE), kind);
    let inside = 0, seam = 0;
    for (let j = 0; j < SIZE; j++) { seam += Math.abs(at(SIZE - 1, j, 2) - at(0, j, 2)); for (let i = 1; i < SIZE; i++) inside += Math.abs(at(i, j, 2) - at(i - 1, j, 2)) / (SIZE - 1); }
    assert.ok(seam < inside * 1.8 + SIZE, `${kind}: seam ${seam} against ${inside}`);
  }
});
test('no two matters are alike, and none is flat or saturated', () => {
  const layers = kinds.map(k => matterLayer(k, SIZE));
  layers.forEach((a, n) => {
    const hollow = a.filter((_, i) => i % 4 === 2), mean = hollow.reduce((s, v) => s + v, 0) / hollow.length, spread = Math.sqrt(hollow.reduce((s, v) => s + (v - mean) ** 2, 0) / hollow.length);
    assert.ok(mean > 90 && mean < 240, `${kinds[n]} mean ${mean}`); assert.ok(spread > 4, `${kinds[n]} spread ${spread}`);
    for (let m = 0; m < n; m++) assert.notDeepEqual(a, layers[m]);
  });
});
test('a hollow is darker than a crest', () => {
  const clay = new Sculpture().add([{at: [0, 0, 0], r: [.1, .1, .1]}, {at: [.17, 0, 0], r: [.1, .1, .1], k: .01}]), g = clay.skin(.012, new T.Box3(new T.Vector3(-.12, -.12, -.12), new T.Vector3(.29, .12, .12))), p = g.getAttribute('position'), shade = clay.hollows(g), mean = keep => { const l = [...shade].filter((_, i) => keep(p.getX(i))); return l.reduce((s, v) => s + v, 0) / l.length; };
  assert.equal(shade.length, p.count); assert.ok(mean(x => Math.abs(x - .085) < .012) < mean(x => x < -.05) - 25);
});
test('a lighter body keeps the vertices and the outline of the fine one', () => {
  const g = new T.SphereGeometry(.5, 96, 64), far = coarser(g, .06), used = new Set(far.index.array), p = g.getAttribute('position'), v = new T.Vector3(), box = new T.Box3();
  assert.equal(far.getAttribute('position'), p); assert.ok(far.index.count < g.index.count / 4 && far.index.count > 300);
  for (const i of used) box.expandByPoint(v.fromBufferAttribute(p, i));
  assert.ok(box.getSize(v).toArray().every(s => s > .94 && s <= 1.0001)); assert.equal(coarser(g, .06), far);
});
