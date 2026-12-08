import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const manifest = read('app/game/data/predator2HarriganPortraitRecovery20261205.json');
const asset = manifest.assets[0];
const directory = 'art-source/predator2-harrigan-recovery-20261205/';
const baseline = read('production/harrigan-portrait-recovery-20261205/baseline.json');
const baselineIndex = read('production/dlc-v182-recovery-20261205/baseline.json');
const parentBaseline = read('production/dlc-reader-continuation-20261205/catalogue/parent-baseline-94ad9f3.json');

function assertCataloguePreserved(library, codex, snapshot, index = snapshot) {
  assert.equal(index.commit, snapshot.commit);
  for (const key of ['assets', 'preferred', 'packs', 'codex']) {
    assert.equal(index[key].count, snapshot[key].count, key + ' matching baseline count');
    assert.equal(index[key].sha256, snapshot[key].sha256, key + ' matching baseline digest');
  }
  const ids = new Set(index.assets.ids), packs = new Set(index.packs.ids);
  assert.equal(ids.size, snapshot.assets.count);
  assert.equal(packs.size, snapshot.packs.count);
  // Filter the actual arrays without sorting or reconstructing baseline order.
  // Additions are allowed; removal, mutation, duplication or reordering is not.
  const groups = [
    ['assets', library.RECENT_SPRITE_ASSETS_V85.filter(row => ids.has(row.id))],
    ['preferred', library.RECENT_SPRITE_PREFERRED_V85.filter(row => ids.has(row.id))],
    ['packs', library.RECENT_SPRITE_LIBRARY_V85.packs.filter(row => packs.has(row.id))],
    ['codex', codex.RECENT_SPRITE_CODEX_V85.filter(row => ids.has(row.source.id))],
  ];
  for (const [key, rows] of groups) {
    assert.equal(rows.length, snapshot[key].count, key);
    assert.equal(digest(JSON.stringify(rows)), snapshot[key].sha256, key + ' entire ordered records');
  }
}


test('Harrigan preserves the native PNG, its alpha and the single original film reference', async () => {
  assert.equal(manifest.assets.length, 1);
  const bytes = fs.readFileSync(asset.sourcePath);
  assert.equal(bytes.length, 1_874_161);
  assert.equal(bytes.length, asset.bytes);
  assert.equal(digest(bytes), '909fa0ed67247acecc66bb8498ca86761c3b69542f78f143fa4c9059f640a3c6');
  assert.equal(digest(bytes), asset.sha256);
  assert.equal(asset.installedSourcePath, 'public' + asset.src);
  assert.deepEqual(fs.readFileSync(asset.installedSourcePath), bytes);
  const decoded = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = decoded.info;
  assert.deepEqual([width, height, channels], [1426, 1103, 4]);
  assert.deepEqual([asset.width, asset.height], [width, height]);
  let zero = 0, opaque = 0, borderMax = 0;
  const bounds = [width, height, 0, 0];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const alpha = decoded.data[(y * width + x) * 4 + 3];
    if (alpha === 0) zero++;
    if (alpha === 255) opaque++;
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) borderMax = Math.max(borderMax, alpha);
    if (alpha > 8) {
      bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y);
      bounds[2] = Math.max(bounds[2], x + 1); bounds[3] = Math.max(bounds[3], y + 1);
    }
  }
  const qa = read(directory + 'qa.json');
  assert.equal(zero, 782122); assert.equal(opaque, 339); assert.equal(borderMax, 1);
  assert.deepEqual(bounds, [49, 16, 1386, 1088]);
  assert.equal(zero, qa.alpha.transparentPixels); assert.equal(opaque, qa.alpha.opaquePixels);
  assert.deepEqual(bounds, qa.alpha.bboxAlphaGreaterThan8);

  assert.equal(asset.sourceReferences.length, 1);
  const reference = asset.sourceReferences[0], sourceBytes = fs.readFileSync(reference.sourcePath);
  assert.equal(sourceBytes.length, 422210);
  assert.equal(digest(sourceBytes), '4252f8b4ea97acf4e389a32952c20b777128c8c7be00cecb9aaa84b05d241c80');
  assert.equal(digest(sourceBytes), reference.sha256);
  assert.deepEqual(fs.readFileSync('public' + reference.src), sourceBytes);
  const metadata = await sharp(sourceBytes).metadata();
  assert.deepEqual([metadata.width, metadata.height], [1800, 968]);
  assert.deepEqual([reference.width, reference.height], [1800, 968]);
  assert.equal(reference.publicationUrl, 'https://www.20thcenturystudios.com/movies/predator-2');
});

test('the candidate has truthful provenance and remains a portrait outside body and combat selection', () => {
  const generation = read(asset.provenancePath), qa = read(asset.qaPath);
  assert.equal(generation.sourcePath, asset.sourcePath);
  assert.equal(generation.publicPath, asset.installedSourcePath);
  assert.equal(generation.sha256, asset.sha256);
  assert.deepEqual([generation.width, generation.height], [asset.width, asset.height]);
  assert.equal(generation.referenceSha256, asset.sourceReferences[0].sha256);
  assert.deepEqual(generation.pixelTransforms, []);
  assert.equal(qa.nativeSha256, asset.sha256);
  assert.equal(qa.status, 'ACCEPTABLE_PORTRAIT_CANDIDATE_WITH_LIMITS');
  assert.equal(qa.pixelsEdited, false);
  assert.equal(Object.hasOwn(manifest, 'sourceDelivery'), false);
  assert.equal(Object.hasOwn(asset, 'sourceDelivery'), false);
  assert.equal(Object.hasOwn(asset, 'provenanceCommit'), false);
  for (const key of ['humanArtValidated', 'visualMatchApproved', 'canonCertified', 'animationReady', 'rigReady', 'gameplayIntegrated', 'fullBody']) assert.equal(asset[key], false, key);
  for (const key of ['binding', 'registration', 'pivot', 'profileIds', 'matchWithoutProfile', 'frames']) assert.equal(Object.hasOwn(asset, key), false, key);
  assert.equal(manifest.summary.fullBodySpritesAdded, 0);
  assert.equal(manifest.summary.shotgunSpritesAdded, 0);
  assert.equal(asset.kind, 'reference');
  assert.equal(asset.runtimeUse, 'source-library-review');
  assert.equal(asset.bodyComposition, 'reference-image');
  assert.equal(asset.motionStatus, 'single-pose-static');
  assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
  assert.equal(asset.sourceStatus, 'generated-reconstruction-candidate');
  assert.match(asset.label, /candidat/);
  assert(asset.sourceLimits.some(limit => limit.includes('Aucun fusil')));
  assert(asset.sourceLimits.some(limit => limit.includes('boucle')));
  assert(asset.sourceLimits.some(limit => limit.includes('16 pixels en haut')));
  const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
  for (const selector of [{ assetId: asset.id, includeHistorical: true }, { identityId: asset.identityId, includeHistorical: true }]) assert.equal(library.findImportedYautjaArtV85(selector), null);
});

test('the full c452 catalogue keeps its ordered values and the Harrigan pack has exactly one entry', () => {
  const loader = homeworldSceneSsrV78();
  const library = loader.load('app/game/systems/recentSpriteLibraryV85.ts');
  const codex = loader.load('app/game/systems/recentSpriteCodexV85.ts');
  assert.equal(baseline.commit, 'c452d231de2a7b9f6fc230d3723c43e55bad164e');
  assertCataloguePreserved(library, codex, baseline, baselineIndex);
  assert.deepEqual([baseline.assets.count, baseline.preferred.count, baseline.packs.count], [3158, 2784, 78]);
  assert.equal(new Set(library.RECENT_SPRITE_ASSETS_V85.map(row => row.id)).size, library.RECENT_SPRITE_ASSETS_V85.length);
  assert.equal(new Set(library.RECENT_SPRITE_LIBRARY_V85.packs.map(row => row.id)).size, library.RECENT_SPRITE_LIBRARY_V85.packs.length);
  assert(!baselineIndex.assets.ids.includes(asset.id));
  assert(!baselineIndex.packs.ids.includes(asset.packId));
  assert.deepEqual(library.RECENT_SPRITE_ASSETS_V85.filter(row => row.packId === asset.packId), manifest.assets);
  assert.deepEqual(codex.RECENT_SPRITE_CODEX_V85.filter(row => row.source.packId === asset.packId).map(row => row.source), manifest.assets);
  assert.equal(library.recentSpritePreferredCountV85(asset.packId), 1);
  assert.deepEqual(library.RECENT_SPRITE_LIBRARY_V85.packs.filter(row => row.id === asset.packId), manifest.packs);
});

test('the entire 94ad parent including V182 keeps its ordered catalogue, preferences, packs and codex', () => {
  assert.equal(parentBaseline.commit, '94ad9f3acb31019c7f137a23d1da52a05fb186c3');
  assert.deepEqual([parentBaseline.assets.count, parentBaseline.preferred.count, parentBaseline.packs.count, parentBaseline.codex.count], [3168, 2784, 79, 3168]);
  assert(parentBaseline.packs.ids.includes('phg-v182-archive-sources-20261205'));
  assert(!parentBaseline.assets.ids.includes(asset.id));
  assert(!parentBaseline.packs.ids.includes(asset.packId));
  const loader = homeworldSceneSsrV78();
  assertCataloguePreserved(
    loader.load('app/game/systems/recentSpriteLibraryV85.ts'),
    loader.load('app/game/systems/recentSpriteCodexV85.ts'),
    parentBaseline,
  );
});

test('the real source gallery renders the Harrigan shortcut and pack option', () => {
  const loader = homeworldSceneSsrV78();
  const html = loader.render('app/game/RecentSpriteLibraryV85.tsx', { onClose: () => {} });
  assert(html.includes('data-recovered-pack="predator2-harrigan-portrait-sources"'));
  assert(html.includes('Predator 2 · portrait de Harrigan'));
  assert(html.includes('<option value="' + asset.packId + '">'));
  assert(html.includes('data-recovered-pack="kok-ursa-portrait-sources"'));
  assert(html.includes('data-recovered-pack="rts-v242-sources"'));
});
