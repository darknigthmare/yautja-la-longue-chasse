import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBiomaskLimbClipV1 } from '../app/game/biomaskLimbClipV1.ts';

const source = () => new Uint8ClampedArray(256 * 384 * 4);
const fill = (rgba, x, y, w, h, alpha = 255) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) rgba[(yy * 256 + xx) * 4 + 3] = alpha; };
const contains = (rectangles, x, y) => rectangles.some(([rx, ry, w, h]) => x >= rx && x < rx + w && y >= ry && y < ry + h);

test('joint component wins over a larger foreign limb and keeps separate thumb, claw and antialias', () => {
  const rgba = source(); fill(rgba, 207, 212, 15, 20); fill(rgba, 180, 238, 18, 38);
  fill(rgba, 198, 219, 6, 5); fill(rgba, 224, 228, 2, 4); fill(rgba, 206, 214, 1, 5, 20);
  const clip = buildBiomaskLimbClipV1(rgba, 256, 384, 'hand-front'); assert.ok(clip);
  for (const point of [[212, 216], [200, 220], [225, 230], [206, 215]]) assert.ok(contains(clip, ...point));
  assert.equal(contains(clip, 187, 250), false);
});

test('forearm removes unrelated islands and intersects the pre-existing clip', () => {
  const rgba = source(); fill(rgba, 180, 156, 20, 50); fill(rgba, 163, 187, 8, 24);
  const base = [[180.5, 150, 8, 100]], clip = buildBiomaskLimbClipV1(rgba, 256, 384, 'lower-arm-front', base);
  assert.ok(contains(clip, 185, 165)); assert.equal(contains(clip, 195, 165), false);
  assert.equal(contains(clip, 166, 190), false); assert.ok(clip.every(([x, , w]) => x >= 180.5 && x + w <= 188.5));
});

test('ambiguous, unknown, single-component and unreadable dimensions preserve baseline clipping', () => {
  const rgba = source(), base = [[1, 2, 3, 4]];
  fill(rgba, 208, 212, 10, 20);
  assert.equal(buildBiomaskLimbClipV1(rgba, 256, 384, 'hand-front', base), base);
  assert.equal(buildBiomaskLimbClipV1(rgba, 256, 384, 'head', base), base);
  assert.equal(buildBiomaskLimbClipV1(rgba, 512, 384, 'hand-front', base), base);
  fill(rgba, 193, 212, 10, 20);
  // Move both equal-size components equally close to the wrist.
  const ambiguous = source(); fill(ambiguous, 201, 212, 10, 20); fill(ambiguous, 214, 212, 10, 20);
  assert.equal(buildBiomaskLimbClipV1(ambiguous, 256, 384, 'hand-front', base), base);
});
