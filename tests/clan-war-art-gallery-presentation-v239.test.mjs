import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarArtGalleryPresentationV239';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const { gallerySequencePresentationV239 } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const near = (a, b, message) => assert(Math.abs(a - b) < 1e-9, message ?? `${a} differs from ${b}`);

function display(sequence, viewport) {
  const presentation = gallerySequencePresentationV239(sequence);
  const [left, top, width, height] = presentation.bounds;
  const fit = Math.min(viewport.width / width, viewport.height / height);
  const x = (viewport.width - width * fit) / 2 - left * fit;
  const y = (viewport.height - height * fit) / 2 - top * fit;
  return {
    presentation,
    frames: presentation.frames.map((placement, index) => {
      const source = sequence.frames[index];
      near(placement.x + source.pivot[0] * placement.scale, 0, 'horizontal pivot stays at the common origin');
      near(placement.y + source.pivot[1] * placement.scale, 0, 'ground pivot stays at the common origin');
      assert(placement.x >= left - 1e-9 && placement.y >= top - 1e-9);
      assert(placement.x + placement.width <= left + width + 1e-9 && placement.y + placement.height <= top + height + 1e-9, 'the widest pose remains inside the shared viewport');
      return { pivotX: x, pivotY: y, pixelsPerSourcePixel: placement.scale * fit };
    }),
  };
}

test('real U08/U10 attack crops preserve body scale and floor through their widest poses', async t => {
  const manifest = await read('app/game/data/clanWarUnitArtV239.json');
  const u10 = manifest.entries.find(entry => entry.unitId === 'W3-U10' && entry.facing === 'left');
  const viewport = { width: 180, height: 225 };
  const oldScale = frame => Math.min(viewport.width / frame.width, viewport.height / frame.height);
  assert(oldScale(u10.frames[2]) / oldScale(u10.frames[0]) < .82, 'fixture reproduces the former crop-dependent shrink');
  for (const entry of manifest.entries) for (const size of [viewport, { width: 240, height: 225 }]) {
    const result = display(entry, size);
    for (const frame of result.frames) {
      near(frame.pixelsPerSourcePixel, result.frames[0].pixelsPerSourcePixel, 'one source scale for the entire attack');
      near(frame.pivotX, result.frames[0].pivotX); near(frame.pivotY, result.frames[0].pivotY);
    }
  }
  const fixed = display(u10, viewport).frames;
  t.diagnostic(`U10 left, 180×225: all frames bodyHeight ${(fixed[0].pixelsPerSourcePixel * u10.referenceBodyHeight).toFixed(2)} px, ground ${fixed[0].pivotY.toFixed(2)} px; no per-frame scale or floor shift.`);
});

test('both fauna profiles use one pivot-aligned framing for all four independent PNGs', async () => {
  const manifest = await read('app/game/data/clanWarFaunaArtV239.json');
  assert.equal(manifest.entries.length, 2);
  for (const entry of manifest.entries) {
    assert.equal(entry.frames.length, 4);
    const result = display(entry, { width: 320, height: 210 });
    for (const frame of result.frames) {
      near(frame.pixelsPerSourcePixel, result.frames[0].pixelsPerSourcePixel);
      near(frame.pivotX, result.frames[0].pivotX); near(frame.pivotY, result.frames[0].pivotY);
    }
  }
});

test('frame-specific body or object references normalize differently sized sources before computing shared bounds', () => {
  const sequence = { referenceHeight: 160, frames: [
    { width: 100, height: 200, pivot: [50, 190] },
    { width: 200, height: 400, pivot: [100, 380], referenceHeight: 320 },
    { width: 50, height: 100, pivot: [25, 95], referenceBodyHeight: 80 },
  ] };
  const { presentation } = display(sequence, { width: 180, height: 225 });
  const geometry = frame => ({ x: frame.x, y: frame.y, width: frame.width, height: frame.height });
  assert.deepEqual(geometry(presentation.frames[1]), geometry(presentation.frames[0]));
  assert.deepEqual(geometry(presentation.frames[2]), geometry(presentation.frames[0]));
  assert.equal(presentation.frames[0].scale, .625);
  assert.equal(presentation.frames[1].scale, .3125);
  assert.equal(presentation.frames[2].scale, 1.25);
});
