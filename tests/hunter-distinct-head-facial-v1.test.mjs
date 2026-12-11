import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { hunterHeadArtV62 } from '../app/game/hunterHeadArtV62.ts';
import {
  YAUTJA_FACE_REGISTRATION_V267, sampleYautjaFaceV267,
  yautjaMandibleTransformsV267, deformYautjaFacePointV267,
} from '../app/game/facialPerformanceV267.ts';

const root = new URL('../', import.meta.url);
const registration = JSON.parse(await readFile(new URL('app/game/data/hunterHeadDistinctRegistrationV1.json', root), 'utf8'));

function irisCenter({ data, info }, region) {
  const [left, top, right, bottom] = region, pixels = new Set(), groups = [];
  const c = registration.eyeColorSelection;
  for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
    const index = (y * info.width + x) * 4;
    const [r, g, b, a] = data.subarray(index, index + 4);
    if (a > registration.alphaThreshold && r > c.redGreaterThan && g > c.greenGreaterThan &&
      g < c.greenLessThan && b < c.blueLessThan && r > g * c.redGreenRatioGreaterThan)
      pixels.add(y * info.width + x);
  }
  while (pixels.size) {
    const seed = pixels.values().next().value, pending = [seed], group = [];
    pixels.delete(seed);
    while (pending.length) {
      const current = pending.pop(); group.push(current);
      for (const neighbor of [current - 1, current + 1, current - info.width, current + info.width])
        if (pixels.delete(neighbor)) pending.push(neighbor);
    }
    groups.push(group);
  }
  const largest = groups.sort((a, b) => b.length - a.length)[0];
  assert.ok(largest?.length >= 40, 'The recorded iris region no longer contains its colored component.');
  return { x: largest.reduce((sum, pixel) => sum + pixel % info.width, 0) / largest.length,
    y: largest.reduce((sum, pixel) => sum + Math.floor(pixel / info.width), 0) / largest.length };
}
function neckTip({ data, info }) {
  for (let y = info.height - 1; y >= 0; y--) {
    const xs = [];
    for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 32) xs.push(x);
    if (xs.length) return { x: xs.reduce((sum, x) => sum + x, 0) / xs.length, y };
  }
  assert.fail('No visible neck tip.');
}

test('new facial landmarks bind the actual transparent Young and Huntress source pixels', async () => {
  for (const family of ['young', 'huntress']) {
    const row = registration[family];
    const bytes = await readFile(new URL('public' + row.source, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256, family);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, row.width); assert.equal(info.height, row.height);
    for (const [landmark, sourcePoint] of Object.entries(row.sourceLandmarks)) {
      const actual = YAUTJA_FACE_REGISTRATION_V267[family][landmark];
      assert.ok(Math.abs(actual[0] * info.width - sourcePoint[0]) < .00001, family + '/' + landmark);
      assert.ok(Math.abs(actual[1] * info.height - sourcePoint[1]) < .00001, family + '/' + landmark);
      assert.ok(data[(sourcePoint[1] * info.width + sourcePoint[0]) * 4 + 3] > 200,
        'Landmark must stay on the selected source, not a transparent gap: ' + family + '/' + landmark);
    }
    for (const eye of ['leftEye', 'rightEye']) {
      const [x, y] = row.sourceLandmarks[eye], [left, top, right, bottom] = row.irisComponentBounds[eye];
      assert.ok(x >= left && x <= right && y >= top && y <= bottom, family + '/' + eye);
    }
  }
  assert.notEqual(registration.young.sha256, registration.huntress.sha256);
  assert.equal(registration.qualification, 'generated-unvalidated');
});

test('Young and Huntress blink around their own eye landmarks and keep the rig corners still', () => {
  for (const family of ['young', 'huntress']) {
    const sample = sampleYautjaFaceV267({ morph: family, cue: 'blink', cueAt: 0, now: .1, reduceMotion: true });
    assert.equal(sample.family, family);
    assert.ok(sample.leftBlink > .9);
    for (const eye of ['leftEye', 'rightEye']) {
      const [x, y] = YAUTJA_FACE_REGISTRATION_V267[family][eye];
      const above = deformYautjaFacePointV267(x, y - .018, sample);
      const below = deformYautjaFacePointV267(x, y + .018, sample);
      assert.ok(above.y > y - .018 && above.y < y);
      assert.ok(below.y < y + .018 && below.y > y);
    }
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]])
      assert.deepEqual(deformYautjaFacePointV267(x, y, sample), { x, y });
  }
});

test('new heads keep four independent mandibles and the existing covered-head suppression', () => {
  for (const family of ['young', 'huntress']) {
    const bare = sampleYautjaFaceV267({ morph: family, cue: 'roar', cueAt: 0, now: .6, reduceMotion: true });
    const joints = yautjaMandibleTransformsV267(bare);
    assert.equal(joints.length, 4);
    assert.equal(new Set(joints.map(joint => joint.radians)).size, 4);
    for (const joint of joints) assert.deepEqual(joint.pivot, YAUTJA_FACE_REGISTRATION_V267[family][joint.part]);
    const covered = sampleYautjaFaceV267({ morph: family, cue: 'roar', cueAt: 0, now: .6, maskWorn: true });
    assert.equal(covered.jawOpen, 0);
    assert.ok(Object.values(covered.mandibles).every(angle => angle === 0));
  }
});

test('switching the new heads between bare and folded states keeps iris and neck registration within half a rig pixel', async t => {
  for (const family of ['young', 'huntress']) {
    const row = registration[family], art = hunterHeadArtV62(family);
    assert.equal(art.path, row.source, 'Facial landmarks must belong to the actually selected anatomy.');
    const bare = await sharp(await readFile(new URL('public' + row.source, root)))
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const folded = await sharp(await readFile(new URL('public/game/customisation/biomasks/rig-heads/' + family + '-reference.webp', root)))
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(folded.info.width, bare.info.width); assert.equal(folded.info.height, bare.info.height);
    const compare = (a, b) => Math.hypot((b.x - a.x) * art.placement.width / bare.info.width,
      (b.y - a.y) * art.placement.height / bare.info.height);
    const errors = {
      leftEye: compare(irisCenter(bare, row.irisAnalysisRegions.leftEye), irisCenter(folded, row.irisAnalysisRegions.leftEye)),
      rightEye: compare(irisCenter(bare, row.irisAnalysisRegions.rightEye), irisCenter(folded, row.irisAnalysisRegions.rightEye)),
      neckTip: compare(neckTip(bare), neckTip(folded)),
    };
    assert.ok(Object.values(errors).every(error => error <= .5), family + ': ' + JSON.stringify(errors));
    t.diagnostic(JSON.stringify({ family, landmarkErrorRigPixels: errors, claim: 'landmark-registration-only; source-colors-may-differ' }));
  }
});
