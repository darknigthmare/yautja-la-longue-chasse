import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/canopyWingRigV261';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const area = ([a, b, c]) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

test('one unchanged original master supplies the continuous wings and only exact decoded dimensions activate it', () => {
  const data = m.CANOPY_WING_RIG_V261;
  const bytes = readFileSync(root + 'public' + data.source);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), data.sourceSha256);
  assert.equal(bytes.readUInt32BE(16), data.sourceSize[0]); assert.equal(bytes.readUInt32BE(20), data.sourceSize[1]);
  const image = { complete: true, naturalWidth: 1536, naturalHeight: 1024 };
  assert.equal(m.canopyWingSourceReadyV261(image), true);
  for (const bad of [null, { ...image, complete: false }, { ...image, naturalWidth: 0 }, { ...image, naturalWidth: 1024 },
    { ...image, naturalHeight: 768 }]) assert.equal(m.canopyWingSourceReadyV261(bad), false);
});

test('both wing meshes remain finite, oriented and radially continuous throughout deployment without a second contour', () => {
  let triangles = 0, maximumRadialError = 0, maximumStep = 0;
  for (let wing = 0; wing < 2; wing++) {
    const [x, y] = m.CANOPY_WING_RIG_V261.wings[wing].hinge;
    const hinge = { x, y }; let previous;
    for (let tick = 0; tick <= 96; tick++) {
      const mesh = m.canopyWingMeshV261(wing, tick / 96);
      assert.equal(mesh.length, 14);
      for (let i = 0; i < mesh.length; i++) {
        const triangle = mesh[i]; triangles++;
        assert.ok(area(triangle.source) * area(triangle.target) > 0, 'No inverted or collapsed triangle');
        for (let vertex = 0; vertex < 3; vertex++) {
          const a = triangle.source[vertex], b = triangle.target[vertex];
          assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y));
          const error = Math.abs(distance(a, hinge) - distance(b, hinge));
          maximumRadialError = Math.max(maximumRadialError, error);
          assert.ok(error < 1e-9, 'Angular folding must not lengthen its radial support');
          if (tick === 96) assert.ok(distance(a, b) < 1e-9, 'Fully open returns to the source geometry');
          if (previous) maximumStep = Math.max(maximumStep, distance(b, previous[i].target[vertex]));
        }
      }
      previous = mesh;
    }
  }
  assert.ok(maximumStep < 16, 'No single-step angular jump in the sampled source-space animation');
  assert.deepEqual(m.canopyWingMeshV261(10, .5), []);
  assert.deepEqual(m.canopyWingMeshV261(0, NaN), m.canopyWingMeshV261(0, 0));
  assert.deepEqual(m.canopyWingMeshV261(1, 10), m.canopyWingMeshV261(1, 1));
  console.log(JSON.stringify({ meshStates: 194, triangles, maximumRadialError, maximumStep }));
});

test('composition reuses one surface per owner, shares source masks and invalidates when the decoded image changes', () => {
  const allocated = [], operations = [];
  const context = canvas => ({
    canvas, save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, closePath() {},
    rect() {}, clip() {}, moveTo() {}, lineTo() {}, arc() {}, transform() {}, clearRect() { operations.push('clear'); },
    drawImage(image) { operations.push(image); },
    set globalAlpha(value) { assert.equal(value, 1, 'No dissolving a second wing drawing'); },
  });
  const prior = globalThis.document;
  globalThis.document = { createElement: tag => {
    assert.equal(tag, 'canvas'); const canvas = { width: 0, height: 0 };
    canvas.getContext = () => ctx; const ctx = context(canvas); allocated.push(canvas); return canvas;
  } };
  try {
    const image = { complete: true, naturalWidth: 1536, naturalHeight: 1024 }, owner = {}, second = {};
    assert.equal(m.canopyWingImageV261(owner, image, 1), image); assert.equal(allocated.length, 0);
    const first = m.canopyWingImageV261(owner, image, .5), count = operations.length;
    assert.equal(first.width, 768); assert.equal(first.height, 512); assert.equal(allocated.length, 3);
    assert.equal(m.canopyWingImageV261(owner, image, .5), first); assert.equal(operations.length, count);
    m.canopyWingImageV261(owner, image, .25); assert.equal(allocated.length, 3);
    assert.notEqual(m.canopyWingImageV261(second, image, .5), first); assert.equal(allocated.length, 4);
    const replacement = { ...image };
    assert.equal(m.canopyWingImageV261(owner, replacement, .5), first); assert.equal(allocated.length, 6);
    assert.ok(operations.includes(replacement), 'A new decoded source is drawn even at the same progress');
    assert.equal(m.canopyWingImageV261(owner, replacement, 1), replacement);
  } finally { if (prior === undefined) delete globalThis.document; else globalThis.document = prior; }
});
