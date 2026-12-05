import { recordsBefore20261205, packsBefore20261205, codexBefore20261205 } from './helpers/source-selection-before-20261205.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const blob = value => createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const directory = 'production/homeworld-v241-recovery-20261204/';
const manifest = read('app/game/data/homeworldV241SourceRecovery20261204.json');
const files = read(directory + 'source-files.json').files;
const baseline = read(directory + 'baseline.json');
const catalogue = read('art-source/homeworld-instances-v241/catalogue.json');
const assemblies = read('art-source/homeworld-instances-v241/assemblies/manifest.json');
const env = homeworldSceneSsrV78();
const library = env.load('app/game/systems/recentSpriteLibraryV85.ts');
const codex = env.load('app/game/systems/recentSpriteCodexV85.ts');
const pack = 'homeworld-v241-pr255-sources-20261204';
const mmkPack = 'homeworld-mmk-pass7-source-access-20261204';
const recoveryPacks = new Set([pack, mmkPack, 'homeworld-v236-pr255-sources-20261204']);

function nativeDimensions(bytes, format) {
  if (format === 'PNG') {
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  assert.equal(format, 'WEBP');
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  for (let offset = 12; offset + 8 < bytes.length;) {
    const type = bytes.toString('ascii', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    if (type === 'VP8L') {
      assert.equal(bytes[offset + 8], 0x2f, 'lossless WebP signature');
      const bits = bytes.readUInt32LE(offset + 9);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
    }
    offset += 8 + length + (length % 2);
  }
  assert.fail('Expected a published lossless VP8L component');
}

test('V241 retains 24 WebP components, two PNG sheets and three PNG compositions at exact native bytes', () => {
  assert.equal(manifest.assets.length, 29);
  assert.equal(new Set(manifest.assets.map(asset => asset.sha256)).size, 29);
  assert.equal(manifest.assets.reduce((n, asset) => n + asset.bytes, 0), 10_137_399);
  assert.equal(manifest.summary.selectedWebps, 24);
  assert.equal(manifest.summary.selectedPngs, 5);
  assert.equal(manifest.summary.componentSheets, 2);
  assert.equal(manifest.summary.compositionReferences, 3);
  assert.equal(manifest.sourceDelivery.commit, '375c8ae621231ec6de12f810e41655ec849e283c');
  assert.equal(manifest.sourceDelivery.pullRequest, 255);
  const tree = read(directory + 'tree-comparison.json');
  assert.equal(tree.targetTreeEntries, 39700);
  assert.equal(tree.targetBlobEntries, 39696);
  assert.equal(tree.allImagesAbsentByPathAndBlob, true);
  assert.equal(tree.images.length, 29);
  for (const asset of manifest.assets) {
    const raw = fs.readFileSync(asset.sourcePath);
    assert.equal(raw.length, asset.bytes);
    assert.equal(digest(raw), asset.sha256);
    assert.equal(blob(raw), asset.sourceGitBlob);
    assert.deepEqual(raw, fs.readFileSync('public' + asset.src));
    assert.deepEqual(nativeDimensions(raw, asset.sourceFormat), { width: asset.width, height: asset.height });
    const source = tree.images.find(row => row.sourcePath === asset.sourcePath);
    assert(source);
    assert.equal(source.sourceGitBlobSha, asset.sourceGitBlob);
    assert.equal(source.targetPathExists, false);
    assert.deepEqual(source.targetBlobPaths, []);
  }
});

test('every component references its own sheet while composed references retain their different nature', () => {
  const sheets = manifest.assets.filter(asset => asset.sourceImageRole === 'component-sheet');
  const components = manifest.assets.filter(asset => asset.sourceImageRole === 'component');
  const compositions = manifest.assets.filter(asset => asset.sourceImageRole === 'composition-reference');
  assert.equal(sheets.length, 2);
  assert.equal(components.length, 24);
  assert.equal(compositions.length, 3);
  for (const asset of components) {
    const original = catalogue.assets.find(row => row.id === asset.sourceAssetId);
    assert.deepEqual(asset.producerAssetRecord, original);
    assert.equal(asset.sourceReferences.length, 1);
    const reference = asset.sourceReferences[0];
    const sheet = sheets.find(row => row.id === reference.id);
    assert(sheet);
    assert.equal(sheet.sourcePath, 'art-source/homeworld-instances-v241/' + original.sheet);
    assert.equal(reference.sha256, sheet.sha256);
    assert.equal(reference.src, sheet.src);
    assert.equal(digest(fs.readFileSync('public' + reference.src)), reference.sha256);
    assert.equal(original.padding, 16);
    assert.equal(asset.width, original.crop.width + 32);
    assert.equal(asset.height, original.crop.height + 32);
    assert.equal(asset.nativeNature, 'published-lossless-webp-component');
    assert.equal(asset.sourceAlpha.edgeMaximum, 0);
    const constraints = codex.RECENT_SPRITE_CODEX_V85.find(record => record.source.id === asset.id).constraints;
    assert(constraints.some(value => value.startsWith('WebP publié conservé')));
    assert.equal(constraints.some(value => value.startsWith('PNG natif conservé')), false);
  }
  for (const sheet of sheets) assert.equal(components.filter(asset => asset.sourceReferences[0].id === sheet.id).length, 12);
  assert.deepEqual(compositions.map(asset => asset.compositionPieceCount), [13, 17, 45]);
  for (const asset of compositions) {
    assert.equal(asset.sourceFormat, 'PNG');
    assert.equal(asset.nativeNature, 'published-composition-reference-png');
    assert.deepEqual(asset.sourceAlpha.range, [255, 255]);
    assert.equal(asset.sourceAlpha.transparentPixels, 0);
    assert.equal(asset.producerCompositionRecord.sha256, asset.sha256);
    assert.equal(asset.sourceReferences.length, 2);
    assert(asset.sourceNote.includes('fond sombre opaque'));
    assert(asset.sourceNote.includes('ni une capture du jeu'));
  }
  assert.equal(assemblies.constraints.screenshot, false);
  assert.equal(assemblies.constraints.wholeVillageRuntimeSprite, false);
  assert.equal(assemblies.constraints.humanArtisticValidation, false);
});

test('all 29 static sources are selectable, format counts are honest and no NPC/gameplay binding is introduced', () => {
  const selected = library.RECENT_SPRITE_ASSETS_V85.filter(asset => asset.packId === pack);
  assert.deepEqual(JSON.parse(JSON.stringify(selected)), manifest.assets);
  assert.equal(selected.filter(asset => asset.kind === 'decor').length, 24);
  assert.equal(selected.filter(asset => asset.kind === 'reference').length, 5);
  const record = library.RECENT_SPRITE_LIBRARY_V85.packs.find(item => item.id === pack);
  assert.equal(record.pngEntriesImported, 5);
  assert.equal(record.webpEntriesImported, 24);
  assert.equal(record.imageEntriesImported, 29);
  assert.equal(record.recordEntries, 29);
  assert.equal(manifest.summary.externalGameplayImported, false);
  assert.equal(manifest.summary.newGenerationsRequested, 0);
  assert.equal(manifest.summary.pixelEdits, 0);
  assert.equal(manifest.summary.sourceImagesReplaced, 0);
  for (const asset of selected) {
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.motionStatus, 'single-pose-static');
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.rigReady, false);
    assert.equal(asset.supersedesIdentityId, '');
    assert.equal(asset.supersededByIdentityId, '');
    for (const field of ['binding', 'registration', 'pivot', 'collision', 'saveKey', 'entranceId']) assert.equal(Object.hasOwn(asset, field), false);
  }
});

test('the historical 2804-record baseline, 67 packs and full codex constraints preserve values and order beside V241, MMK and current V236', () => {
  const previous = recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85).filter(asset => !recoveryPacks.has(asset.packId));
  const oldPacks = packsBefore20261205(library.RECENT_SPRITE_LIBRARY_V85.packs).filter(item => !recoveryPacks.has(item.id));
  const oldCodex = codexBefore20261205(codex.RECENT_SPRITE_CODEX_V85).filter(item => !recoveryPacks.has(item.source.packId));
  assert.equal(previous.length, 2804);
  assert.equal(oldPacks.length, 67);
  assert.equal(digest(JSON.stringify(previous)), baseline.fullOrderedRecordsSha256);
  assert.equal(baseline.fullOrderedRecordsSha256, 'e83423646d348c7a5d8168053503221835156ecb1e3b0282c41c6b0293afd1eb');
  assert.equal(digest(JSON.stringify(oldPacks)), baseline.fullOrderedPacksSha256);
  assert.equal(baseline.fullOrderedPacksSha256, '94d2dd293a3c323b7a6af490ddae3b73f4073f569c2af4c0fa7a74fd9fb10fb4');
  assert.equal(digest(JSON.stringify(oldCodex)), baseline.fullOrderedCodexSha256);
  assert.equal(baseline.fullOrderedCodexSha256, '161cb7aa44522156ba2a166de286c53c6611f537becbabb44b6b46406905b871');
  assert.equal(recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85).length, 2976);
  assert.equal(packsBefore20261205(library.RECENT_SPRITE_LIBRARY_V85.packs).length, 70);
  assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(asset => asset.packId === mmkPack).length, 83);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeArchiveHomeworldFiles20261204, 150);
});

test('50 source/copy paths retain exact published blobs and documentary scripts stay outside gameplay modules', () => {
  const known = read(directory + 'known-tree.json');
  assert.equal(files.length, 50);
  assert.equal(known.length, 50);
  assert.equal(new Set(files.map(row => row.sourcePath)).size, 45);
  assert.equal(new Set(files.map(row => row.sha)).size, 44);
  assert.equal(files.filter(row => row.role === 'public-native-copy').length, 5);
  assert.equal(files.filter(row => row.role === 'documentary-snapshot').length, 8);
  for (const row of files) {
    const raw = fs.readFileSync(row.path);
    assert.equal(raw.length, row.bytes);
    assert.equal(digest(raw), row.sha256);
    assert.equal(blob(raw), row.sha);
    assert.equal(known.find(entry => entry.path === row.path).sha, row.sha);
    if (row.role === 'documentary-snapshot') assert(row.path.startsWith(directory + 'source-records/'));
  }
  const delivery = read(directory + 'source-delivery.json');
  assert.equal(delivery.qaImagesExcluded.length, 10);
  assert.equal(delivery.styleReferences.length, 2);
  for (const ref of delivery.styleReferences) {
    assert.equal(ref.imported, false);
    assert.equal(ref.targetGitBlobSha, null);
    assert(ref.url.includes('/375c8ae621231ec6de12f810e41655ec849e283c/'));
  }
});
