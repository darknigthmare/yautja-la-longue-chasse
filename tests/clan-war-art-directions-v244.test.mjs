import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('all 64 directional poses match their own source pixels, reference scale and ground pivot', async () => {
  const [manifest, audit] = await Promise.all([
    'app/game/data/clanWarDirectionalMotionV244.json',
    'art-source/clan-war-v244/directional-extraction-audit.json',
  ].map(async file => JSON.parse(await readFile(file, 'utf8'))));
  assert.equal(manifest.entries.length, 16); assert.equal(audit.runtimeFrames, 64);
  assert.equal(audit.pixelMismatches, 0); assert.equal(audit.mirrored, false);
  assert.equal(audit.humanArtValidated, false); assert.equal(audit.canonCertified, false);
  const registered = new Map();
  for (const entry of manifest.entries) {
    assert.equal(entry.frames.length, 4); assert.equal(entry.motion, 'walk');
    assert.equal(entry.provenance, 'generated-v244'); assert.equal(entry.identityFamily, 'generated-v236');
    for (let index = 0; index < entry.frames.length; index++) {
      const frame = entry.frames[index]; assert(!registered.has('public' + frame.src));
      registered.set('public' + frame.src, { entry, frame, index });
    }
  }
  assert.equal(registered.size, 64);
  const sourceBytes = new Map(), decodedPixels = new Set(), verified = new Set();
  for (const record of audit.frames) {
    const binding = registered.get(record.file); assert(binding, `${record.file}: audit frame is not registered`);
    assert(!verified.has(record.file)); verified.add(record.file);
    const { entry, frame, index } = binding;
    assert.equal(record.unitId, entry.unitId); assert.equal(record.direction, entry.direction); assert.equal(record.frameIndex, index);
    assert.equal(record.referenceBodyHeight, frame.referenceBodyHeight ?? entry.referenceBodyHeight);
    assert.equal(frame.width, record.width); assert.equal(frame.height, record.height);
    assert.deepEqual(frame.rect, [0, 0, record.width, record.height]); assert.deepEqual(frame.pivot, record.pivot);
    assert.deepEqual(record.pivot.map((n, axis) => n + record.sourceRect[axis]), record.sourcePivot);
    if (record.standaloneSourceOverride) assert(frame.referenceBodyHeight > 0, 'a separately generated frame needs its own body scale');

    if (!sourceBytes.has(record.source)) {
      const bytes = await readFile(record.source), source = audit.sources.find(source => source.source === record.source);
      assert(source, `${record.source}: source provenance is missing`); assert.equal(sha(bytes), source.sha256);
      assert.notEqual(source.sourceMatchesToolOutput, false);
      sourceBytes.set(record.source, bytes);
    }
    const bytes = await readFile(record.file); assert.equal(sha(bytes), record.sha256);
    const [left, top, width, height] = record.sourceRect;
    const expected = await sharp(sourceBytes.get(record.source)).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer();
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, width); assert.equal(info.height, height); assert(data.equals(expected), `${record.file}: RGBA differs from its selected source`);
    const pixelHash = sha(data); assert.equal(pixelHash, record.rawPixelSha256); assert(!decodedPixels.has(pixelHash)); decodedPixels.add(pixelHash);
    let transparent = 0, border = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (!alpha) transparent++;
      if (!x || !y || x === width - 1 || y === height - 1) border = Math.max(border, alpha);
    }
    assert(transparent > 0); assert.equal(transparent, record.fullyTransparentPixels);
    assert.equal(border, record.borderMaxAlpha); assert(border <= audit.meaningfulAlphaThreshold);
    assert(record.pivot[0] > 0 && record.pivot[0] < width); assert(record.pivot[1] > 0 && record.pivot[1] < height);
  }
  assert.equal(verified.size, 64); assert.equal(decodedPixels.size, 64);
});
