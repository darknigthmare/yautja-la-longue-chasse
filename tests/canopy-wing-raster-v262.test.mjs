import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/canopyWingRasterV262';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const { canopyWingImageV262: compose, canopyWingRasterScaleV262: scaleFor } = loaded.exports;

test('raster buckets cover the requested display pixels without changing source-space geometry', () => {
  for (const width of [1, 120, 220, 384]) assert.equal(scaleFor(width), .25);
  for (const width of [384.01, 440, 768]) assert.equal(scaleFor(width), .5);
  for (const width of [768.01, 1536, 3000]) assert.equal(scaleFor(width), 1);
  for (const width of [undefined, NaN, Infinity, -10, 0]) assert.equal(scaleFor(width), .5);
  for (const width of [220, 440, 768, 1000, 1536]) assert.ok(1536 * scaleFor(width) >= width);
});

test('paused poses resize when their display bucket changes, while owners share only immutable source layers', () => {
  const allocated = [], operations = [];
  const context = canvas => ({
    canvas, save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, closePath() {},
    rect() {}, clip() {}, moveTo() {}, lineTo() {}, arc() {}, transform() {},
    clearRect() { operations.push({ canvas, type: 'clear' }); },
    drawImage(image) { operations.push({ canvas, type: 'draw', image }); },
  });
  const prior = globalThis.document;
  globalThis.document = { createElement: tag => {
    assert.equal(tag, 'canvas'); const canvas = { width: 0, height: 0 }, g = context(canvas);
    canvas.getContext = () => g; allocated.push(canvas); return canvas;
  } };
  try {
    const image = { complete: true, naturalWidth: 1536, naturalHeight: 1024 }, owner = {}, second = {};
    assert.equal(compose(owner, image, 1, 220), image); assert.equal(allocated.length, 0);
    const first = compose(owner, image, .4, 220);
    assert.deepEqual([first.width, first.height], [384, 256]); assert.equal(allocated.length, 4);
    const before = operations.length;
    assert.equal(compose(owner, image, .4, 380), first); assert.equal(operations.length, before);
    compose(owner, image, .6, 220); assert.equal(allocated.length, 4, 'No frame atlas or per-phase canvas');
    const other = compose(second, image, .6, 220);
    assert.notEqual(other, first); assert.equal(allocated.length, 5, 'Only the mutable composition belongs to the second owner');
    assert.equal(compose(owner, image, .6, 440), first);
    assert.deepEqual([first.width, first.height], [768, 512]); assert.equal(allocated.length, 6);
    assert.deepEqual([other.width, other.height], [384, 256], 'One owner cannot resize another view');
    compose(owner, image, .6, 220); assert.equal(allocated.length, 6, 'The first static bucket is reused');
    const replacement = { ...image }, replacementStart = operations.length;
    assert.equal(compose(owner, replacement, .6, 220), first); assert.equal(allocated.length, 9);
    assert.ok(operations.slice(replacementStart).some(op => op.image === replacement));
    assert.equal(compose(owner, replacement, 1, 220), replacement);
    assert.equal(compose(owner, { ...image, complete: false }, .5, 220).complete, false);
    assert.equal(allocated.length, 9, 'Unavailable sources never allocate partial layers');
  } finally { if (prior === undefined) delete globalThis.document; else globalThis.document = prior; }
});

test('server-side use and a failed canvas allocation keep the complete image as fallback', () => {
  const image = { complete: true, naturalWidth: 1536, naturalHeight: 1024 }, prior = globalThis.document;
  try {
    delete globalThis.document; assert.equal(compose({}, image, .5), image);
    globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) };
    assert.equal(compose({}, image, .5), image);
  } finally { if (prior === undefined) delete globalThis.document; else globalThis.document = prior; }
});
