import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const blob = value => createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const manifest = read('app/game/data/rtsV239V241SourceRecovery20261205.json');
const receipt = read('production/rts-v239-v241-recovery-20261205/manifest.json');
const verification = read('production/rts-v239-v241-recovery-20261205/verification.json');
const audits = [239, 240, 241].map(version => ({ version, ...read(`production/rts-v239-v241-recovery-20261205/producer/v${version}/art-extraction-audit.json`) }));

test('selected current PNGs and copied producer evidence match the immutable published blobs', () => {
  assert.equal(manifest.sourceDelivery.commit, 'b82968a2bee16dd816a36ef13bf99f0d8d8fe4ab');
  assert.equal(manifest.sourceDelivery.pullRequest, 254);
  assert.equal(manifest.assets.length, 107);
  assert.equal(new Set(manifest.assets.map(asset => asset.sha256)).size, 107);
  assert.equal(manifest.assets.reduce((bytes, asset) => bytes + asset.bytes, 0), 74_940_229);
  assert.deepEqual(manifest.summary.versions.map(row => [row.version, row.originalSources, row.runtimeImages]), [[239, 10, 31], [240, 6, 20], [241, 11, 29]]);
  for (const entry of receipt.publishedFiles) {
    const raw = fs.readFileSync(entry.path);
    assert.equal(raw.length, entry.bytes, entry.path);
    assert.equal(digest(raw), entry.sha256, entry.path);
    assert.equal(blob(raw), entry.sha, entry.path);
  }
  for (const asset of manifest.assets) {
    const raw = fs.readFileSync(asset.installedSourcePath);
    assert.equal(digest(raw), asset.sha256, asset.id);
    assert.equal(blob(raw), asset.sourceGitBlob, asset.id);
    assert.equal(raw.readUInt32BE(16), asset.width, asset.id);
    assert.equal(raw.readUInt32BE(20), asset.height, asset.id);
    assert.equal(raw[25], 6, 'native RGBA PNG');
    assert.deepEqual(raw, fs.readFileSync(asset.sourcePath), asset.id);
  }
});

test('the gallery selection follows producer audits and never imports the three rejected V240 attempts', () => {
  const expected = audits.flatMap(audit => [...audit.sources, ...audit.frames].map(record => record.file));
  assert.deepEqual(manifest.assets.map(asset => asset.sourcePath).sort(), expected.sort());
  assert.equal(receipt.excluded.length, 3);
  for (const excluded of receipt.excluded) {
    assert.equal(excluded.selected, false);
    assert.equal(excluded.copied, false);
    assert(!manifest.assets.some(asset => asset.sourcePath === excluded.sourcePath));
    assert(!receipt.publishedFiles.some(entry => entry.sourcePath === excluded.sourcePath));
    assert(!fs.existsSync(excluded.sourcePath), 'obsolete rejected PNG is not recovered');
  }
  const v240 = audits.find(audit => audit.version === 240);
  for (const rejection of [...v240.unselectedGenerations, ...v240.rejectedGenerations]) {
    if (rejection.source) assert(receipt.excluded.some(excluded => excluded.sourcePath === rejection.source));
  }
});

test('all 80 extracted images resolve to their exact original sheet and retain producer geometry', () => {
  for (const audit of audits) {
    for (const frame of audit.frames) {
      const asset = manifest.assets.find(entry => entry.sourcePath === frame.file);
      const source = audit.sources.find(entry => entry.file === frame.source);
      const reference = asset.sourceReferences[0];
      assert.equal(reference.sourcePath, frame.source);
      assert.equal(reference.sha256, source.sha256);
      assert.equal(digest(fs.readFileSync('public' + reference.src)), source.sha256);
      assert.equal(reference.width, source.width);
      assert.equal(reference.height, source.height);
      const selection = receipt.selected.find(entry => entry.id === asset.id);
      assert.deepEqual(selection.producerRecord, frame);
      assert.equal(asset.sourceImageRole, 'runtime-image');
      assert.deepEqual(selection.producerRecord.pivot, frame.pivot);
      assert.deepEqual(selection.producerRecord.sourceRect, frame.sourceRect);
    }
  }
});

test('original reference links resolve to published repository files and never expose producer scratch paths', () => {
  const prefix = `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${manifest.sourceDelivery.commit}/`;
  const tree = new Map(receipt.referenceGitTree.map(entry => [entry.path, entry]));
  let excludedOriginLinks = 0;
  for (const asset of manifest.assets.filter(entry => entry.sourceImageRole === 'original')) {
    const selection = receipt.selected.find(entry => entry.id === asset.id);
    const expectedPaths = selection.producerRecord.references.map(reference => reference.path.includes('/yautja/') ? reference.path.split('/yautja/')[1] : reference.path);
    assert.deepEqual(asset.sourceReferences, expectedPaths.map(file => prefix + file));
    for (const link of asset.sourceReferences) {
      assert(link.startsWith(prefix));
      assert(!link.includes('/workspace/'));
      const file = link.slice(prefix.length);
      const entry = tree.get(file);
      assert(entry, 'reference exists in the source Git tree: ' + file);
      assert.equal(entry.type, 'blob');
      assert.match(entry.sha, /^[a-f0-9]{40}$/);
      if (receipt.excluded.some(excluded => excluded.sourcePath === file)) {
        excludedOriginLinks++;
        assert(asset.sourceLimits.some(limit => limit.includes('essai gauche écarté')));
        assert(!manifest.assets.some(selected => selected.sourcePath === file));
      }
    }
  }
  assert.equal(excludedOriginLinks, 1, 'one corrected pose retains a link to its rejected source, without selecting it');
});

test('fresh decoding evidence covers every visible alpha silhouette and all copied RGBA rectangles', () => {
  assert.equal(verification.status, 'PASS');
  assert.equal(verification.decodedPngChecks.length, 107);
  assert.equal(verification.decodedCropChecks.length, 80);
  assert.equal(verification.all80DecodedCropsMatchPublishedOriginals, true);
  for (const asset of manifest.assets) {
    const check = verification.decodedPngChecks.find(row => row.path === asset.installedSourcePath);
    assert.equal(check.sha256, asset.sha256);
    assert(check.transparentPixels > 0);
    assert(check.meaningfulPixels > 0);
    assert.equal(check.alphaExtrema[0], 0);
    assert(check.alphaExtrema[1] > 128, 'visible native silhouette; 254/255 alpha is preserved where published');
    assert(check.meaningfulBounds && check.meaningfulBounds.length === 4);
  }
  for (const audit of audits) {
    for (const frame of audit.frames) {
      const check = verification.decodedCropChecks.find(row => row.path === frame.file);
      assert.equal(check.source, frame.source);
      assert.equal(check.decodedRgbaSamplesMatch, true);
      assert.equal(check.rawPixelSha256, frame.rawPixelSha256);
      assert.deepEqual(check.sourceRect, frame.sourceRect);
    }
  }
});

test('all three packs are accessible as static sources without becoming NPC bodies or claiming gameplay import', () => {
  const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
  const packs = new Set(manifest.packs.map(pack => pack.id));
  const actual = library.RECENT_SPRITE_ASSETS_V85.filter(asset => packs.has(asset.packId));
  assert.equal(actual.length, 107);
  assert.equal(new Set(actual.map(asset => asset.id)).size, 107);
  for (const asset of actual) {
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.motionStatus, 'single-pose-static');
    assert.equal(asset.preferredVersion, true);
    assert.equal(asset.supersedesIdentityId, '');
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.producerStatus, 'generated-unvalidated');
  }
  assert.equal(manifest.summary.newGenerations, 0);
  assert.equal(manifest.summary.externalGameplayImported, false);
  assert.equal(manifest.summary.humanArtValidated, false);
  assert.equal(manifest.summary.canonCertified, false);
});
