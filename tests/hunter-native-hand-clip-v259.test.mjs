import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import { hunterBodyPartClipV62, hunterBodyPartClipCssV62 } from '../app/game/hunterHeadArtV62.ts';

const measurement = JSON.parse(fs.readFileSync('production/freeroam-continuation-v259/native-hand-clips/measurements.json', 'utf8'));
const inside = (x, y, rectangles) => rectangles.some(([cx, cy, width, height]) => x >= cx && x < cx + width && y >= cy && y < cy + height);
const sourceBytes = path => fs.existsSync(path) ? fs.readFileSync(path) : execFileSync('git', ['show', `HEAD:${path}`]);

async function countPixels(source, rectangles) {
  const bytes = sourceBytes(source.path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), source.sha256, source.path);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], measurement.sourceSize);
  let kept = 0, removed = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] === 0) continue;
    if (inside(x, y, rectangles)) kept++; else removed++;
  }
  return { kept, removed };
}

test('six native hand envelopes preserve every measured hand pixel including alpha fringes and the Huntress thumb', async () => {
  assert.equal(measurement.rows.length, 6);
  for (const row of measurement.rows) {
    const rectangles = hunterBodyPartClipV62(row.morph, 'hand-front');
    assert.deepEqual(rectangles, [row.rectangle], row.morph);
    const pixels = await countPixels(row.body, rectangles);
    assert.deepEqual(pixels, { kept: row.handPixelsKept, removed: row.bodyPixelsRemoved }, row.morph);
    // V266 adds a measured rear-hand envelope only for Young; its source-alpha
    // audit preserves the detached thumb. The other five rear hands stay native.
    assert.equal(hunterBodyPartClipV62(row.morph, 'hand-back') === undefined, row.morph !== 'young');
  }
});

test('the net uses each measured hand envelope and removes its detached extension without changing source bytes', async () => {
  for (const row of measurement.rows) {
    const pixels = await countPixels(row.net, hunterBodyPartClipV62(row.morph, 'hand-front'));
    assert.deepEqual(pixels, { kept: row.netPixelsKept, removed: row.netPixelsOutsideEnvelope }, row.morph);
  }
});

test('DOM clip polygons and Canvas rectangles cover the same source pixels for every native morphology', () => {
  for (const row of measurement.rows) {
    const css = hunterBodyPartClipCssV62(row.morph, 'hand-front');
    assert.match(css, /^polygon\(/);
    const points = css.slice(8, -1).split(',').map(point => point.trim().split(/\s+/).map((value, axis) => parseFloat(value) / 100 * measurement.sourceSize[axis]));
    assert.equal(points.length, 4);
    const left = points[0][0], top = points[0][1], right = points[1][0], bottom = points[2][1];
    assert.deepEqual(points, [[left, top], [right, top], [right, bottom], [left, bottom]]);
    const rectangles = hunterBodyPartClipV62(row.morph, 'hand-front');
    for (let y = 0; y < 384; y++) for (let x = 0; x < 256; x++) {
      assert.equal(x + 0.5 >= left && x + 0.5 < right && y + 0.5 >= top && y + 0.5 < bottom, inside(x + 0.5, y + 0.5, rectangles), `${row.morph} ${x},${y}`);
    }
    assert.equal(hunterBodyPartClipCssV62(row.morph, 'hand-back') === undefined, row.morph !== 'young');
  }
});
