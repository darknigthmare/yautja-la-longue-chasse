import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';
const bundle = await build({ entryPoints: ['app/game/hunterOfficialPartArtV215.ts'], bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const studies = api.HUNTER_OFFICIAL_PART_ART_STUDIES_V215;
test('five exact official references own separate read-only studies; no fallback is invented', async () => {
  assert.equal(studies.length, 5);
  assert.equal(new Set(studies.map(entry => entry.referenceId)).size, 5);
  const inventory = await readFile('docs/customisation-yautja-v181-source-inventory.csv', 'utf8');
  for (const study of studies) {
    assert.ok(inventory.includes('"' + study.referenceId + '","' + study.slot + '"'), study.referenceId + ' must retain its authored slot');
    assert.equal(study.rigReady, false); assert.equal(study.humanArtValidated, false);
    assert.equal(study.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(api.hunterOfficialPartArtStudyV215(study.referenceId), study);
  }
  assert.equal(api.hunterOfficialPartArtStudyV215('unillustrated-official-reference'), null);
});
test('native study pixels, dimensions, real alpha and five nonoverlapping crops remain intact', async () => {
  const sources = [...new Set(studies.map(entry => entry.src))];
  for (const src of sources) {
    const matching = studies.filter(entry => entry.src === src), file = await readFile('public' + src);
    const gitHash = createHash('sha1').update('blob ' + file.length + '\0').update(file).digest('hex');
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.channels, 4);
    for (const study of matching) {
      assert.equal(gitHash, study.sourceGitBlob);
      assert.equal(info.width, study.sourceWidth); assert.equal(info.height, study.sourceHeight);
      const c = study.crop; let visible = 0, transparent = 0;
      for (let y = c.y; y < c.y + c.height; y++) for (let x = c.x; x < c.x + c.width; x++) {
        const alpha = data[(y * info.width + x) * 4 + 3];
        if (alpha >= 16) visible++; if (alpha === 0) transparent++;
      }
      assert.ok(visible > 200, study.referenceId + ' has visible source pixels');
      assert.ok(transparent > c.width * c.height * .1, study.referenceId + ' has actual transparent margins');
      for (const other of matching) if (other !== study) {
        const o = other.crop;
        assert.ok(c.x + c.width <= o.x || o.x + o.width <= c.x || c.y + c.height <= o.y || o.y + o.height <= c.y, 'study crops do not borrow adjacent objects');
      }
    }
    for (const [x, y] of [[0,0],[info.width-1,0],[0,info.height-1],[info.width-1,info.height-1]]) {
      assert.ok(data[(y * info.width + x) * 4 + 3] < 16, 'native corner is genuinely transparent');
    }
  }
});
test('malformed crops, duplicate identities and automatic rig/art promotion fail closed', () => {
  const first = studies[0];
  assert.deepEqual(api.compileHunterOfficialPartArtStudiesV215([{ ...first, crop: { ...first.crop, x: -1 } }]), []);
  assert.deepEqual(api.compileHunterOfficialPartArtStudiesV215([first, first]), []);
  for (const change of [{ rigReady: true }, { humanArtValidated: true }, { canonicalFidelity: 'certified-1-to-1' }]) {
    assert.deepEqual(api.compileHunterOfficialPartArtStudiesV215([{ ...first, ...change }]), []);
  }
});
