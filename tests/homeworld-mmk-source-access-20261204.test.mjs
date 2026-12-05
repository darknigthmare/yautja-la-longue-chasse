import { recordsBefore20261205, packsBefore20261205 } from './helpers/source-selection-before-20261205.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const folder = 'production/homeworld-mmk-source-access-20261204';
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const blob = value => createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const manifest = read('app/game/data/homeworldMmkSourceAccessRecovery20261204.json');
const source = read(`${folder}/source-manifest.json`);
const catalogue = read(`${folder}/source-catalogue.json`);
const selection = read(`${folder}/selection.json`);
const omission = read(`${folder}/omission-audit.json`);
const priorImport = read('production/archive-recovery-20261204/homeworld-batch50.json');
const sourceById = new Map(source.assets.map(asset => [asset.id, asset]));
const selectedById = new Map(selection.selected.map(asset => [asset.sourceAssetId, asset]));
const pack = 'homeworld-mmk-pass7-source-access-20261204';
const baselineCommit = '8b944fe2279e57c050df19138501dbbfb99a8b87';

test('MMK exposes the exact 83 current pass7 selections, including the 70 retained earlier selections', () => {
  assert.equal(source.currentProductionPass, 7);
  assert.equal(source.selectedPNGCount, 83);
  assert.equal(manifest.assets.length, 83);
  assert.equal(selection.selected.length, 83);
  assert.equal(manifest.assets.filter(asset => asset.productionPass < 7).length, 70);
  assert.equal(manifest.assets.filter(asset => asset.productionPass === 7).length, 13);
  assert.equal(manifest.sourceDelivery.commit, baselineCommit);
  assert.equal(manifest.sourceDelivery.producerPullRequest, 99);
  const expectedIds = [
    ...Array.from({ length: 25 }, (_, n) => `HWM162-S${String(n + 1).padStart(2, '0')}`),
    ...Array.from({ length: 26 }, (_, n) => `HWM162-M${String(n + 1).padStart(2, '0')}`),
    ...Array.from({ length: 32 }, (_, n) => `HWM162-K${String(n + 1).padStart(2, '0')}`),
  ];
  assert.deepEqual(manifest.assets.map(asset => asset.sourceAssetId), expectedIds);
  assert.deepEqual(source.assets.map(asset => asset.id), expectedIds);
  assert.equal(new Set(manifest.assets.map(asset => asset.sha256)).size, 83);
  assert.equal(manifest.assets.reduce((sum, asset) => sum + asset.bytes, 0), 135_056_743);
  assert.equal(manifest.summary.marketSources, 25);
  assert.equal(manifest.summary.mountSources, 26);
  assert.equal(manifest.summary.kennelSources, 32);
  for (const asset of manifest.assets) {
    const native = sourceById.get(asset.sourceAssetId);
    assert.equal(asset.sourcePath, native.path);
    assert.equal(asset.sha256, native.sha256);
    assert.equal(asset.bytes, native.bytes);
    assert.equal(asset.sourceGitBlob, selectedById.get(native.id).sha);
  }
});

test('all 83 public sources decode as the exact native RGBA PNGs with real transparency', async () => {
  for (const asset of manifest.assets) {
    const raw = fs.readFileSync(asset.installedSourcePath);
    assert.equal(asset.src, asset.installedSourcePath.slice('public'.length));
    assert.equal(raw.length, asset.bytes, asset.sourceAssetId);
    assert.equal(digest(raw), asset.sha256, asset.sourceAssetId);
    assert.equal(blob(raw), asset.sourceGitBlob, asset.sourceAssetId);
    const image = sharp(raw, { failOn: 'warning' });
    const metadata = await image.metadata();
    assert.equal(metadata.format, 'png');
    assert.equal(metadata.width, asset.width, asset.sourceAssetId);
    assert.equal(metadata.height, asset.height, asset.sourceAssetId);
    assert.equal(metadata.hasAlpha, true, asset.sourceAssetId);
    assert.equal(metadata.channels, 4, asset.sourceAssetId);
    const stats = await image.stats();
    const alpha = stats.channels[3];
    assert.equal(alpha.min, asset.producerAlpha.alphaMin, asset.sourceAssetId);
    assert.equal(alpha.max, asset.producerAlpha.alphaMax, asset.sourceAssetId);
    assert.equal(alpha.min, 0, 'transparent pixels remain native');
    assert(alpha.max > 0 && alpha.mean > 0, 'visible content remains native');
  }
});

test('source geometry, low-alpha edge limits and artistic status remain the producer declarations', () => {
  assert.equal(source.runtimeIntegrated, false);
  assert.equal(catalogue.runtimeIntegrated, false);
  assert.equal(catalogue.inheritedTargetCoverage.sourceClosedChanged, false);
  assert.equal(catalogue.deliveryCounts.newRuntimeAdmissions, 0);
  assert.equal(manifest.summary.newGenerations, 0);
  assert.equal(manifest.summary.externalGameplayImported, false);
  assert.equal(manifest.assets.filter(asset => asset.producerAlpha.strictClearMargin).length, 22);
  for (const asset of manifest.assets) {
    const native = sourceById.get(asset.sourceAssetId);
    assert.equal(asset.kind, 'decor');
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.bodyComposition, 'reference-image');
    assert.equal(asset.producerStatus, native.status);
    assert.equal(asset.producerLoreStatus, native.loreStatus);
    assert.deepEqual(asset.targetIds, native.targetIds);
    assert.deepEqual(asset.producerNotes, native.notes ?? []);
    for (const [key, value] of Object.entries(asset.producerGeometry)) assert.deepEqual(value, native[key]);
    for (const [key, value] of Object.entries(asset.producerAlpha)) assert.deepEqual(value, native[key]);
    for (const key of ['humanArtValidated', 'canonCertified', 'animationReady', 'rigReady',
      'producerRuntimeIntegrated', 'producerHumanValidated', 'producerCanonicalOneToOneClaimed',
      'producerCameraMeasured', 'producerScaleValidatedInGame']) assert.equal(asset[key], false, key);
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.supersedesIdentityId, '');
    assert.equal(asset.supersededByIdentityId, '');
    assert.equal(asset.selectionPolicy, 'exact-current-selection-from-producer-manifest');
  }
});

test('the 150 later sources are disjoint, and the 83 old exclusion reasons are corrected without rewriting history', () => {
  assert.equal(priorImport.selected.length, 150);
  const previousIds = new Set(priorImport.selected.map(asset => asset.source.id));
  const previousHashes = new Set(priorImport.selected.map(asset => asset.source.sha256));
  for (const asset of manifest.assets) {
    assert(!previousIds.has(asset.sourceAssetId));
    assert(!previousHashes.has(asset.sha256));
  }
  assert(previousIds.has('HWM162-S26'));
  assert(previousIds.has('HWM162-M27'));
  assert(previousIds.has('HWM162-K33'));
  const excludedCurrent = priorImport.excluded.filter(entry => entry.reason === 'previous-pack-already-present');
  assert.equal(excludedCurrent.length, 83);
  for (const asset of manifest.assets) {
    assert(excludedCurrent.some(entry => entry.file.endsWith('/' + asset.sourcePath)));
  }
  assert.deepEqual(omission.selectedIdOverlap, []);
  assert.deepEqual(omission.selectedSha256Overlap, []);
  assert.equal(digest(fs.readFileSync(omission.priorImportReceipt)), omission.priorImportReceiptSha256);
  assert.equal(priorImport.previousSourcesAlreadyPresent, true, 'historical receipt remains unchanged');
});

test('the 14 producer attempts remain excluded separately from the archive’s 57 other historical exclusions', () => {
  assert.equal(selection.excludedHistoricalAttempts.length, 14);
  assert.equal(omission.archiveOtherHistoricalExclusionsCount, 57);
  const hashes = new Set(manifest.assets.map(asset => asset.sourceGitBlob));
  for (const entry of selection.excludedHistoricalAttempts) {
    assert(entry.path.startsWith('production/homeworld-sectors-20261103/attempts/'));
    assert(!hashes.has(entry.sha));
    assert(!manifest.assets.some(asset => asset.sourcePath === entry.path));
  }
  assert.equal(sourceById.get('HWM162-S01').path,
    'production/homeworld-sectors-20261103/sprites/market/HWM162-S01-market-hall-v2.png');
  assert(!manifest.assets.some(asset => asset.installedSourcePath.includes('/attempts/')));
});

test('public copies and the three unmodified source JSONs reuse 86 published Git blobs', () => {
  const known = read(`${folder}/known-tree.json`);
  assert.equal(known.length, 86);
  assert.equal(new Set(known.map(entry => entry.path)).size, 86);
  assert.equal(known.filter(entry => entry.path.endsWith('.png')).length, 83);
  for (const entry of known) {
    assert.equal(entry.mode, '100644');
    assert.equal(entry.type, 'blob');
    assert.equal(blob(fs.readFileSync(entry.path)), entry.sha, entry.path);
  }
});

test('83 selectable decor records gain source access without becoming character art', () => {
  const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
  const selected = library.RECENT_SPRITE_ASSETS_V85.filter(asset => asset.packId === pack);
  assert.equal(selected.length, 83);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.packs.filter(entry => entry.id === pack).length, 1);
  for (const asset of selected) {
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert.equal(asset.kind, 'decor');
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.sourceStatus, 'existing-native-source-newly-accessible');
  }
});

test('the historical 2804-record baseline and 67 packs retain complete values and order', () => {
  const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
  const additions = new Set([
    pack,
    'homeworld-v241-pr255-sources-20261204',
    'homeworld-v236-pr255-sources-20261204',
  ]);
  const records = recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85).filter(asset => !additions.has(asset.packId));
  const packs = packsBefore20261205(library.RECENT_SPRITE_LIBRARY_V85.packs).filter(entry => !additions.has(entry.id));
  assert.equal(records.length, 2804);
  assert.equal(packs.length, 67);
  assert.equal(digest(JSON.stringify(records)), 'e83423646d348c7a5d8168053503221835156ecb1e3b0282c41c6b0293afd1eb');
  assert.equal(digest(JSON.stringify(packs)), '94d2dd293a3c323b7a6af490ddae3b73f4073f569c2af4c0fa7a74fd9fb10fb4');
});
