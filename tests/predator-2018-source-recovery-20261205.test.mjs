import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const directory = 'dlc/the-predator-2018/production/art/recovery-20261205/';
const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const manifest = read('app/game/data/predator2018SourceRecovery20261205.json');
const attempts = read(directory + 'attempts.json');
const qa = read(directory + 'qa.json');
const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');

test('Fugitive preserves the generated PNG bytes and independently decoded native alpha', async () => {
  assert.equal(manifest.assets.length, 1);
  const asset = manifest.assets[0];
  const raw = fs.readFileSync(asset.sourcePath);
  assert.equal(raw.length, 2_180_725);
  assert.equal(raw.length, asset.bytes);
  assert.equal(digest(raw), '7ab87692785b9df2360ab13fdd2e6993ea0d9a776e9ef2c7b5a03d8eb01b6b1f');
  assert.equal(digest(raw), asset.sha256);
  assert.equal(asset.installedSourcePath, 'public' + asset.src);
  assert.deepEqual(fs.readFileSync(asset.installedSourcePath), raw);

  const decoded = await sharp(raw).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = decoded.info;
  assert.deepEqual([width, height, channels], [1024, 1536, 4]);
  assert.deepEqual([width, height], [asset.width, asset.height]);
  let transparent = 0;
  let nearOpaque = 0;
  let minAlpha = 255;
  let maxAlpha = 0;
  let borderMax = 0;
  let borderNonzero = 0;
  const bounds = [width, height, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = decoded.data[(y * width + x) * 4 + 3];
      minAlpha = Math.min(minAlpha, alpha);
      maxAlpha = Math.max(maxAlpha, alpha);
      if (alpha === 0) transparent++;
      if (alpha >= 250) nearOpaque++;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        borderMax = Math.max(borderMax, alpha);
        if (alpha > 0) borderNonzero++;
      }
      if (alpha >= 16) {
        bounds[0] = Math.min(bounds[0], x);
        bounds[1] = Math.min(bounds[1], y);
        bounds[2] = Math.max(bounds[2], x + 1);
        bounds[3] = Math.max(bounds[3], y + 1);
      }
    }
  }
  const observed = qa.assets.find(row => row.identity === 'fugitive');
  assert.equal(observed.sha256, asset.sha256);
  assert.equal(observed.originalBytesPreserved, true);
  assert.equal(observed.publicCopyMatchesOriginal, true);
  assert.equal(transparent, 1_051_324);
  assert.equal(transparent, observed.alpha.transparentPixels);
  assert.equal(nearOpaque, observed.alpha.nearOpaquePixelsAtLeast250);
  assert(nearOpaque > 0, 'the transparent PNG contains a visible native silhouette');
  assert.deepEqual([minAlpha, maxAlpha], [0, 254]);
  assert.deepEqual([minAlpha, maxAlpha], observed.alpha.extrema);
  assert.equal(borderMax, 2, 'the native low-opacity border noise is preserved, not silently cleared');
  assert.equal(borderMax, observed.alpha.borderAlphaMax);
  assert.equal(borderNonzero, observed.alpha.nonzeroBorderPixels);
  assert.deepEqual(bounds, [148, 6, 823, 1519]);
  assert.deepEqual(bounds, observed.alpha.boundsByThreshold['16']);
  assert(bounds[0] > 0 && bounds[1] > 0 && bounds[2] < width && bounds[3] < height);
});

test('exactly one distinct static candidate is consultable without activating gameplay or artistic certification', () => {
  assert.equal(manifest.packs.length, 1);
  assert.equal(manifest.packs[0].recordEntries, 1);
  assert.equal(manifest.summary.currentSourceCandidates, 1);
  assert.equal(manifest.summary.existingAssetsReplaced, 0);
  const asset = manifest.assets[0];
  assert.equal(asset.id, 'predator-2018:recovery-20261205:fugitive-armored');
  assert.equal(asset.identityId, asset.id);
  assert.equal(Object.hasOwn(asset, 'sourceDelivery'), false, 'a new generation has no invented producer commit');
  assert.equal(Object.hasOwn(manifest, 'sourceDelivery'), false);
  assert.equal(asset.kind, 'reference');
  assert.equal(asset.bodyComposition, 'reference-image');
  assert.equal(asset.motionStatus, 'single-pose-static');
  assert.equal(asset.runtimeUse, 'source-library-review');
  assert.equal(asset.producerStatus, 'generated-unvalidated');
  assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
  assert.equal(asset.supersedesIdentityId, '');
  assert.equal(asset.supersededByIdentityId, '');
  for (const field of ['humanArtValidated', 'visualMatchApproved', 'canonCertified', 'animationReady', 'rigReady', 'gameplayIntegrated']) {
    assert.equal(asset[field], false, field);
  }
  const selected = library.RECENT_SPRITE_ASSETS_V85.filter(row => row.packId === manifest.packs[0].id);
  assert.deepEqual(selected.map(row => row.id), [asset.id]);
  assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
  assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
  assert.equal(selected[0].motionStatus, 'single-pose-static');
  assert.equal(selected[0].runtimeUse, 'source-library-review');
});

test('the rejected Upgrade remains outside the gallery and its refused correction has no output', () => {
  assert.equal(attempts.attempts.length, 3);
  assert.equal(attempts.summary.outputsProduced, 2);
  assert.equal(attempts.summary.consultableCandidates, 1);
  assert.equal(attempts.summary.rejectedOutputs, 1);
  assert.equal(attempts.summary.blockedEdits, 1);
  assert.equal(attempts.alternativeProviderUsed, false);
  assert.equal(attempts.actualImageEditsOutsideImagegen, false);
  assert.equal(manifest.excludedAttempts.length, 1);
  const excluded = manifest.excludedAttempts[0];
  const generated = attempts.attempts.find(row => row.id === excluded.id);
  assert.equal(generated.result, 'generated-rejected-after-visual-review');
  assert.equal(generated.selectedForSourceConsultation, false);
  assert.equal(excluded.selectedForSourceConsultation, false);
  assert.equal(excluded.publicPath, null);
  assert.equal(generated.output, excluded.sourcePath);
  assert.equal(digest(fs.readFileSync(excluded.sourcePath)), '102786bd9ef204099bcb8d21f6c2a569a6f441e402952108c16919fee607b88e');
  assert.match(generated.rejectionReason, /toy articulation/);
  assert(!library.RECENT_SPRITE_ASSETS_V85.some(row => row.sourcePath === excluded.sourcePath || row.id === excluded.id));
  assert.equal(fs.existsSync('public/game/the-predator-2018/recovery-20261205/upgrade-armored-three-quarter-right-initial.png'), false);
  const correction = attempts.attempts.find(row => row.id === 'upgrade-remove-toy-joints');
  assert.equal(correction.operation, 'edit');
  assert.equal(correction.result, 'moderation-blocked-no-output');
  assert.equal(correction.output, null);
  assert.equal(correction.errorCode, 'moderation_blocked');
  assert.equal(correction.moderationStage, 'output');
  assert.deepEqual(correction.moderationCategories, ['other']);
  assert.equal(correction.requestId, '2435e87e-1b04-440b-ac25-7d47d9e46789');
  assert.equal(correction.retriedAfterRefusal, false);
  assert.equal(attempts.attempts.indexOf(correction), attempts.attempts.length - 1);
  const generatedFiles = fs.readdirSync(directory, { recursive: true }).filter(name => name.endsWith('.png'));
  assert.deepEqual(generatedFiles.sort(), [
    'fugitive-armored-three-quarter-right-candidate.png',
    'rejected/upgrade-armored-three-quarter-right-initial.png',
  ]);
});

test('the local licensed reference resolves to the existing Git blob and the official film source stays explicit', () => {
  const reference = attempts.references.find(row => row.id === 'licensed-fugitive-fullbody');
  const asset = manifest.assets[0];
  assert.equal(reference.sourcePath, 'public' + reference.publicPath);
  assert(asset.sourceReferences.includes(reference.publicPath));
  const type = execFileSync('git', ['cat-file', '-t', `HEAD:${reference.sourcePath}`], { encoding: 'utf8' }).trim();
  assert.equal(type, 'blob');
  const raw = execFileSync('git', ['show', `HEAD:${reference.sourcePath}`], { maxBuffer: 2 * 1024 * 1024 });
  assert.equal(digest(raw), reference.sha256);
  assert.equal(reference.sha256, '308ca41360b9895819652fa3f45501d8dcf5e8e015c72075df2e17657852d712');
  assert(asset.sourceReferences.includes('https://www.20thcenturystudios.com/movies/the-predator'));
  assert(asset.sourceReferences.includes('https://lumiere-a.akamaihd.net/v1/images/image_6fb94458.jpeg'));
  const generation = attempts.attempts.find(row => row.id === 'fugitive-armored-three-quarter-right');
  assert.deepEqual(generation.references, ['licensed-fugitive-fullbody', 'official-fugitive-ship']);
  assert.equal(generation.output, asset.sourcePath);
});
