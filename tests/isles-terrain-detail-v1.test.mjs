/** Story ISLES-LOT-AA — the generated ground detail textures: prompts, tiling helper, files and provenance. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile, stat} from 'node:fs/promises';
import {ISLES_TERRAIN_DETAIL_PROMPTS_V1, makeTileableV1} from '../scripts/generate-isles-terrain-detail-v1.mjs';

const settings = JSON.parse(await readFile('app/game/data/islesAntiTilingV1.json', 'utf8'));

test('one prompt per finish, tileable and free of text or logos', () => {
  assert.deepEqual(Object.keys(ISLES_TERRAIN_DETAIL_PROMPTS_V1).sort(), Object.keys(settings.detail.finishes).sort());
  for (const prompt of Object.values(ISLES_TERRAIN_DETAIL_PROMPTS_V1)) { assert.match(prompt, /Seamless tileable/); assert.match(prompt, /No text/); }
});

test('makeTileableV1 makes opposite edges meet and leaves the centre alone', () => {
  const w = 16, h = 16, px = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = x * 15;
  const out = makeTileableV1(px, w, h, 1);
  for (let y = 0; y < h; y++) assert.ok(Math.abs(out[y * w] - out[y * w + w - 1]) <= 40, 'left and right edges are close');
  assert.equal(out[8 * w + 8], px[8 * w + 8]);
  assert.notEqual(out, px);
});

test('the five runtime files exist, are small, and are recorded with their prompt', async () => {
  const provenance = JSON.parse(await readFile('art-source/isles-terrain-detail-v1/provenance.json', 'utf8'));
  for (const d of Object.values(settings.detail.finishes)) {
    const path = 'public/game/assets/isles/terrain-detail-v1/' + d.file, info = await stat(path);
    assert.ok(info.size > 10_000 && info.size < 300 * 1024, path);
    const entry = provenance[path];
    assert.ok(entry?.prompt && entry.model && entry.created && entry.sha256, path);
    assert.equal(entry.bytes, info.size);
  }
});
