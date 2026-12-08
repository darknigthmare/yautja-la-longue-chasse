import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const blob = value => createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const directory = 'production/homeworld-v236-source-recovery-20261204/';
const manifest = read('app/game/data/homeworldV236SourceRecovery20261204.json');
const catalogue = read('art-source/homeworld-traversal-v236/catalogue.json');
const runtime = read(directory + 'source-records/app/game/data/homeworldTraversalSiteArtV236.json');
const files = read(directory + 'source-files.json').files;
const env = homeworldSceneSsrV78();
const library = env.load('app/game/systems/recentSpriteLibraryV85.ts');
const codex = env.load('app/game/systems/recentSpriteCodexV85.ts');
const pack = 'homeworld-v236-pr255-sources-20261204';

function webpDimensions(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  let dimensions = null, lossy = false;
  for (let offset = 12; offset + 8 < bytes.length;) {
    const type = bytes.toString('ascii', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    if (type === 'VP8X') dimensions = { width: 1 + bytes.readUIntLE(offset + 12, 3), height: 1 + bytes.readUIntLE(offset + 15, 3) };
    if (type === 'VP8 ') lossy = true;
    offset += 8 + length + (length % 2);
  }
  assert.equal(lossy, true, 'published V236 diffusion image is lossy VP8, not V241 lossless VP8L');
  assert(dimensions);
  return dimensions;
}

test('V236 preserves 30 current original PNGs and their 30 published WebP derivatives exactly', () => {
  assert.equal(manifest.assets.length, 60);
  assert.equal(manifest.summary.distinctObjects, 30);
  assert.equal(manifest.summary.pngBytes, 68_162_674);
  assert.equal(manifest.summary.webpBytes, 7_152_836);
  assert.equal(manifest.assets.reduce((n, asset) => n + asset.bytes, 0), 75_315_510);
  assert.equal(new Set(manifest.assets.map(asset => asset.sha256)).size, 60);
  assert.equal(manifest.sourceDelivery.commit, '375c8ae621231ec6de12f810e41655ec849e283c');
  assert.equal(manifest.sourceDelivery.pullRequest, 255);
  for (const asset of manifest.assets) {
    const raw = fs.readFileSync(asset.sourcePath);
    assert.equal(raw.length, asset.bytes);
    assert.equal(digest(raw), asset.sha256);
    assert.equal(blob(raw), asset.sourceGitBlob);
    assert.deepEqual(raw, fs.readFileSync('public' + asset.src));
    if (asset.sourceFormat === 'PNG') {
      assert.equal(raw.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(raw.readUInt32BE(16), asset.width);
      assert.equal(raw.readUInt32BE(20), asset.height);
      assert.equal(raw[25], 6);
    } else assert.deepEqual(webpDimensions(raw), { width: asset.width, height: asset.height });
  }
});

test('each pair represents one current site object in its own region with the correct PNG reference', () => {
  assert.equal(catalogue.assets.length, 30);
  assert.equal(Object.keys(runtime.assets).length, 30);
  const subjects = new Map();
  for (const asset of manifest.assets) {
    const group = subjects.get(asset.sourceObjectId) ?? [];
    group.push(asset); subjects.set(asset.sourceObjectId, group);
  }
  assert.equal(subjects.size, 30);
  assert.equal(new Set(manifest.assets.map(asset => asset.regionId)).size, 10);
  for (const pair of subjects.values()) {
    assert.equal(pair.length, 2);
    const original = pair.find(asset => asset.sourceImageRole === 'original');
    const derivative = pair.find(asset => asset.sourceImageRole === 'runtime-derivative');
    assert(original && derivative);
    assert.equal(original.sourceAssetId, derivative.sourceAssetId);
    const source = catalogue.assets.find(asset => asset.id === original.sourceAssetId);
    assert.deepEqual(original.producerAssetRecord, source);
    assert.deepEqual(derivative.producerAssetRecord, source);
    assert.equal(runtime.assets[source.id].src, derivative.src);
    assert.equal(original.sourcePath, source.original);
    assert.equal(original.sha256, source.pngSha256);
    assert.equal(derivative.sha256, source.webpSha256);
    assert.equal(derivative.sourceDerivedFromId, original.id);
    assert.equal(derivative.sourceReferences[0].id, original.id);
    assert.equal(derivative.sourceReferences[0].src, original.src);
    assert.equal(derivative.sourceReferences[0].sha256, original.sha256);
    assert.equal(derivative.sourceReferences[0].width, original.width);
    assert.equal(derivative.sourceReferences[0].height, original.height);
    assert.equal(Math.max(derivative.width, derivative.height), 1024);
    assert.equal(original.sourceObjectId, derivative.sourceObjectId);
  }
  for (const region of new Set(catalogue.assets.map(asset => asset.region))) {
    assert.deepEqual(catalogue.assets.filter(asset => asset.region === region).map(asset => asset.kind).sort(), ['archive', 'cache', 'vista']);
    assert.equal(manifest.assets.filter(asset => asset.regionId === region).length, 6);
  }
});

test('the two producer background corrections remain selected without restoring discarded attempts', () => {
  const receipt = read('art-source/homeworld-traversal-v236/generation-receipt.json');
  const corrected = receipt.assets.filter(asset => asset.backgroundCorrection).map(asset => asset.id).sort();
  assert.deepEqual(corrected, ['cold-crown-cache', 'storm-chain-cache']);
  assert.equal(receipt.sourceImagesUnmodified, true);
  for (const id of corrected) {
    const original = manifest.assets.find(asset => asset.sourceAssetId === id && asset.sourceImageRole === 'original');
    const current = catalogue.assets.find(asset => asset.id === id);
    assert.equal(original.sha256, current.pngSha256);
    assert(current.generation.backgroundCorrection);
  }
  assert.equal(files.filter(row => row.path === row.sourcePath && row.path.endsWith('.png')).length, 30);
  const delivery = read(directory + 'source-delivery.json');
  assert.equal(delivery.catalogueUnchangedSincePreviousObservation, true);
  assert.equal(delivery.catalogueGitBlob, '9054622e55ca4a07f46adc2986f0d724a99621e5');
  assert.deepEqual(delivery.retainedCorrections, ['cold-crown-cache', 'storm-chain-cache']);
  assert.equal(delivery.excludedQaScreenshots, true);
  assert.equal(delivery.producerScriptsExecuted, 0);
});

test('60 source records remain static references and decors with explicit lossy-format constraints', () => {
  const selected = library.RECENT_SPRITE_ASSETS_V85.filter(asset => asset.packId === pack);
  assert.deepEqual(JSON.parse(JSON.stringify(selected)), manifest.assets);
  assert.equal(selected.filter(asset => asset.kind === 'reference').length, 30);
  assert.equal(selected.filter(asset => asset.kind === 'decor').length, 30);
  const sourcePack = library.RECENT_SPRITE_LIBRARY_V85.packs.find(item => item.id === pack);
  assert.equal(sourcePack.pngEntriesImported, 30);
  assert.equal(sourcePack.webpEntriesImported, 30);
  assert.equal(sourcePack.imageEntriesImported, 60);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV236Objects20261204, 30);
  assert.equal(manifest.summary.externalGameplayImported, false);
  assert.equal(manifest.summary.newGenerationsRequested, 0);
  assert.equal(manifest.summary.pixelEdits, 0);
  for (const asset of selected) {
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.rigReady, false);
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.motionStatus, 'single-pose-static');
    for (const field of ['binding', 'registration', 'pivot', 'collision', 'saveKey', 'entranceId']) assert.equal(Object.hasOwn(asset, field), false);
    const constraints = codex.RECENT_SPRITE_CODEX_V85.find(record => record.source.id === asset.id).constraints;
    if (asset.sourceImageRole === 'runtime-derivative') {
      assert(constraints.some(value => value.includes('réduction et encodage de qualité 90')));
      assert.equal(constraints.some(value => value.startsWith('PNG natif conservé')), false);
      assert.equal(asset.nativeNature, 'published-lossy-webp-derivative');
    } else assert(constraints.some(value => value.startsWith('PNG natif conservé')));
  }
});

test('98 installed paths and the source tree comparison prove all 60 images were absent from the complete baseline', () => {
  const known = read(directory + 'known-tree.json');
  assert.equal(files.length, 98);
  assert.equal(known.length, 98);
  assert.equal(new Set(files.map(row => row.sourcePath)).size, 68);
  assert.equal(new Set(files.map(row => row.sha)).size, 67);
  assert.equal(files.filter(row => row.role === 'public-native-copy').length, 30);
  for (const row of files) {
    const raw = fs.readFileSync(row.path);
    assert.equal(raw.length, row.bytes);
    assert.equal(digest(raw), row.sha256);
    assert.equal(blob(raw), row.sha);
    assert.equal(known.find(entry => entry.path === row.path).sha, row.sha);
  }
  const comparison = read(directory + 'tree-comparison.json');
  assert.equal(comparison.targetTreeEntries, 39700);
  assert.equal(comparison.targetBlobEntries, 39696);
  assert.equal(comparison.comparedImages, 60);
  assert.equal(comparison.allImagesAbsentByPathAndBlob, true);
  for (const image of comparison.images) {
    assert.equal(image.targetPathExists, false);
    assert.deepEqual(image.targetBlobPaths, []);
  }
});
