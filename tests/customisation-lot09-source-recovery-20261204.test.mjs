import { selectionBefore20261205 } from './helpers/source-selection-before-20261205.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const manifest = read('app/game/data/archiveRecoveredCustomisationPr257Lot09.json');
const receipt = read('production/archive-recovery-20261204/customisation-pr257-lot09.json');
const commit = 'c741751e83c3b1f02a070aea1dd7ec6308de453c';
const packId = 'customisation-lot09-pr257-sources';
const publishedBlobs = new Map([
  ['sinestro-corps-sword-neca', '0573193e4ca7f6bf84db10caa18b4c990d3b0a8f'],
  ['sinestro-corps-spear-neca', '7ff7cba3e02cac6f546ef6f69ad5ad5adf611e74'],
  ['assassin-wristblade-neca', 'ce6589ee2b8541487aff1220dbe84cf290fa78bd'],
  ['huntress-lean-training-front-lot09', 'b2a6ec871bd16349bb45932c119598a8b911406e'],
  ['huntress-balanced-training-front-lot09', 'e1cb4607431941fcefb7e5bbc1d2ad1f2f10c613'],
  ['elder-balanced-training-front-lot09', 'aa545779343e950fcb193b45087dda160ef4e526'],
  ['elder-powerful-training-front-lot09', 'e07776b3e5f0166cd610754a43317b50d1dd24cf'],
  ['young-lean-training-front-lot09', '667c496147ef0809bff8ca7b8281b33db3e73c0b'],
]);
const qa = homeworldSceneSsrV78();
const library = qa.load('app/game/systems/recentSpriteLibraryV85.ts');
const codex = qa.load('app/game/systems/recentSpriteCodexV85.ts');

test('LOT09 reuses all eight published native blobs, paths, IDs and dimensions', () => {
  assert.equal(manifest.assets.length, 8);
  assert.equal(manifest.summary.nativeBytes, 7_794_647);
  assert.deepEqual(new Set(manifest.assets.map(asset => asset.sourceNativeId)), new Set(publishedBlobs.keys()));
  for (const asset of manifest.assets) {
    assert.equal(asset.id, 'archive-20261204:' + asset.sourceNativeId);
    assert.equal(asset.src, '/' + asset.sourcePath.replace(/^public\//, ''));
    const bytes = fs.readFileSync(asset.sourcePath);
    assert.equal(bytes.length, asset.bytes, asset.id);
    assert.equal(bytes.readUInt32BE(16), asset.width, asset.id);
    assert.equal(bytes.readUInt32BE(20), asset.height, asset.id);
    assert([4, 6].includes(bytes[25]), asset.id);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, asset.id);
    const blob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    assert.equal(blob, publishedBlobs.get(asset.sourceNativeId), asset.id);
    assert.equal(blob, asset.sourceGitBlob, asset.id);
    const imported = receipt.selected.find(item => item.id === asset.sourceNativeId);
    assert.equal(imported.source.src, asset.src);
    assert.equal(imported.source.sha256, asset.sha256);
    assert.equal(imported.review.sha256, asset.sha256);
    assert.equal(imported.importPixelCheck.alphaRange[0], 0);
    assert(imported.importPixelCheck.alphaRange[1] >= 128);
    assert(imported.importPixelCheck.transparentPixels > 0);
    assert(Object.values(imported.importPixelCheck.visibleMarginsPx).every(value => value > 0));
    assert.equal(imported.importPixelCheck.pixelEditsApplied, false);
  }
});

test('LOT09 preserves every earlier manifest and adds each source only once to the real registry', () => {
  for (const previous of receipt.preservedManifests) {
    assert.equal(createHash('sha256').update(fs.readFileSync(previous.path)).digest('hex'), previous.sha256);
    for (const asset of read(previous.path).assets) {
      const current = library.recentSpriteByIdV85(asset.id);
      assert.equal(current?.sha256, asset.sha256, asset.id);
      assert.equal(current.src, asset.src, asset.id);
      assert.equal(selectionBefore20261205(current).preferredVersion, asset.preferredVersion, asset.id);
    }
  }
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeArchiveCustomisationFiles20261204, 88);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeCustomisationPr257Sources, 5);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeCustomisationPr257Lot09Sources, 8);
  assert.equal(receipt.overlapWithPriorSelections.arsenalPngsIdentical, 51);
  assert.equal(receipt.overlapWithPriorSelections.bodyStudiesIdentical, 4);
  assert.equal(receipt.overlapWithPriorSelections.duplicatePngsCopied, 0);
  for (const asset of manifest.assets) {
    assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(item => item.sha256 === asset.sha256).length, 1, asset.id);
    assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(item => item.id === asset.id).length, 1, asset.id);
    assert.equal(library.recentSpriteByIdV85(asset.id).src, asset.src);
    assert.equal(asset.supersedesIdentityId, '');
  }
});

test('native review limits remain visible and body templates never supply an NPC body', () => {
  assert.equal(manifest.assets.filter(asset => asset.kind === 'reference').length, 5);
  assert.equal(manifest.assets.filter(asset => asset.kind === 'equipment').length, 3);
  for (const asset of manifest.assets) {
    assert.equal(asset.producerStatus, 'generated-unvalidated');
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.motionStatus, 'single-pose-static');
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.rigReady, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.humanArtValidated, false);
    assert.equal(library.findImportedYautjaArtV85({ assetId: asset.id, includeHistorical: true }), null);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    const record = codex.RECENT_SPRITE_CODEX_V85.find(item => item.source.id === asset.id);
    assert(record);
    for (const limit of asset.sourceLimits) assert(record.constraints.includes(limit), asset.id);
    if (asset.kind === 'reference') assert.equal(asset.nativeNature, 'clothed-working-template-study');
  }
  const young = manifest.assets.find(asset => asset.sourceNativeId.startsWith('young-'));
  assert(young.sourceNote.includes('novice adulte'));
  const assassin = manifest.assets.find(asset => asset.sourceNativeId === 'assassin-wristblade-neca');
  assert.equal(assassin.nativeNature, 'detached-weapon-component-study');
  assert(assassin.sourceLimits.some(limit => /pas un nouveau gauntlet/.test(limit)));
});

test('the additional Git receipt keeps all five refusals without claiming images or gameplay', () => {
  assert.equal(manifest.sourceDelivery.commit, commit);
  assert.equal(manifest.sourceDelivery.kind, 'git-commit');
  assert.equal(manifest.summary.archiveImported, false);
  assert.equal(manifest.summary.gameplayMergedFromPr257, false);
  assert.equal(manifest.summary.newGenerationsRequested, 0);
  assert.equal(receipt.previousDelivery.commit, 'e814f6f5bd9855f59f5b08282e9a32e3fd6bdd9f');
  assert.equal(receipt.excluded.length, 5);
  assert(!JSON.stringify(receipt).includes('/workspace/'));
  for (const excluded of receipt.excluded) {
    assert.equal(excluded.imageAvailable, false);
    assert.equal(excluded.result, 'blocked-no-image');
    assert(!manifest.assets.some(asset => asset.sourceNativeId === excluded.id));
    assert(excluded.generation.record.prompt);
  }
  for (const asset of manifest.assets) {
    assert.deepEqual(asset.sourceDelivery, manifest.sourceDelivery);
    assert.equal(asset.insideArchive, null);
    assert.equal(asset.packId, packId);
  }
});

test('the library exposes a separate LOT09 shortcut alongside the original LOT07 and LOT08 selections', () => {
  assert.equal(library.RECENT_SPRITE_PREFERRED_V85.filter(asset => asset.packId === packId).length, 3);
  const html = qa.render('app/game/RecentSpriteLibraryV85.tsx', { onClose() {} });
  assert(html.includes('data-recovered-pack="customisation-pr257-lot09"'));
  assert(html.includes('Customisation · LOT09 · 3 sources courantes'));
  assert(html.includes('Customisation · LOT08 · 4 sources courantes'));
  assert(html.includes('Customisation · 88 sélections'));
  assert(html.includes('value="' + packId + '"'));
});
