import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const manifest = read('app/game/data/archiveRecoveredCustomisationPr257.json');
const receipt = read('production/archive-recovery-20261204/customisation-pr257.json');
const lot07 = read('app/game/data/archiveRecoveredSprites20261204.json');
const originalSelection = read('production/archive-recovery-20261204/customisation-lot07.json');
const priorSources = [...lot07.assets, ...read('app/game/data/archiveRecoveredTrophySources20261204.json').assets,
  ...read('app/game/data/archiveRecoveredPitReferences20261204.json').assets];
const commit = 'e814f6f5bd9855f59f5b08282e9a32e3fd6bdd9f';
const packId = 'customisation-lot08-pr257-sources';
const publishedBlobs = new Map([
  ['public/assets/produced-arsenal/warrior-flail-neca-r2.png', '30f48d1853390844b5e7eb5b2560b9a85fce6a59'],
  ['public/assets/produced-arsenal/feral-combistick-blade-half-neca.png', '32183dd4645d4819fb116f31ceaa3c60e5a0bfb6'],
  ['public/assets/produced-customisation/city-hand-open-lot08-r2.png', '81d252ac56a2cc5a72a0efa475780ee984169a98'],
  ['public/assets/produced-bodies/elder-balanced-greyback-reference-body-lot08.png', '604423dd31065a1e7659a5e750f8773ed2a2b8e0'],
  ['public/assets/produced-bodies/super-balanced-neutral-working-template-front-lot08.png', '27f76aec3b08e5016cf68dbc58a75ce38c5a3fc6'],
]);
const qa = homeworldSceneSsrV78();
const library = qa.load('app/game/systems/recentSpriteLibraryV85.ts');
const codex = qa.load('app/game/systems/recentSpriteCodexV85.ts');

test('five published Git sources preserve their original paths, PNG bytes and immutable blobs', () => {
  assert.equal(manifest.assets.length, 5);
  assert.equal(manifest.summary.nativeBytes, 6_939_935);
  assert.deepEqual(new Set(manifest.assets.map(asset => asset.sourcePath)), new Set(publishedBlobs.keys()));
  for (const asset of manifest.assets) {
    assert.equal(asset.src, '/' + asset.sourcePath.replace(/^public\//, ''));
    const bytes = fs.readFileSync(path.join('public', asset.src));
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(bytes.length, asset.bytes, asset.id);
    assert.equal(bytes.readUInt32BE(16), asset.width, asset.id);
    assert.equal(bytes.readUInt32BE(20), asset.height, asset.id);
    assert([4, 6].includes(bytes[25]), asset.id);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, asset.id);
    const blob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    assert.equal(blob, publishedBlobs.get(asset.sourcePath), asset.id);
    assert.equal(asset.sourceGitBlob, blob, asset.id);
    assert.equal(receipt.selected.find(item => item.publishedPath === asset.sourcePath)?.sha256, asset.sha256);
  }
});

test('the continuation is explicitly a pinned Git delivery with no claimed archive or gameplay merge', () => {
  assert.equal(manifest.sourceDelivery.kind, 'git-commit');
  assert.equal(manifest.sourceDelivery.commit, commit);
  assert.equal(manifest.sourceDelivery.pullRequest, 257);
  assert.equal(manifest.sourceDelivery.url, `https://github.com/darknigthmare/yautja-la-longue-chasse/tree/${commit}`);
  assert.equal(manifest.summary.archiveImported, false);
  assert.equal(manifest.summary.gameplayMergedFromPr257, false);
  assert.equal(receipt.originalPublishedPathsPreserved, true);
  assert.equal(receipt.originalGitBlobsReused, true);
  assert.equal(receipt.overlapWithLot07.arsenalPngsIdentical, 49);
  assert.equal(receipt.overlapWithLot07.equippedBodiesIdentical, 2);
  assert.equal(receipt.overlapWithLot07.duplicatePngsCopied, 0);
  for (const asset of manifest.assets) {
    assert.deepEqual(asset.sourceDelivery, manifest.sourceDelivery);
    assert.equal(asset.insideArchive, null);
    assert(!/\.(?:zip|rar|7z)\b/i.test(asset.sourceArchive));
    assert.equal(asset.packId, packId);
    assert.equal(library.recentSpriteByIdV85(asset.id)?.sha256, asset.sha256);
  }
  assert(!JSON.stringify(receipt).includes('/workspace/'));
});

test('LOT07 retains 88 selections and the five additions introduce no duplicate or rejected version', () => {
  const all = [...priorSources, ...manifest.assets];
  assert.equal(all.length, 383);
  assert.equal(new Set(all.map(asset => asset.id)).size, 383);
  assert.equal(new Set(all.map(asset => asset.sha256)).size, 383);
  assert.equal(lot07.summary.customisationSelected, 88);
  for (const item of originalSelection.selected) {
    const active = library.recentSpriteByIdV85('archive-20261204:' + item.source.id);
    assert(active, item.source.id);
    assert.equal(active.sha256, item.installed.sha256, item.source.id);
    assert.equal(active.src, item.installed.src, item.source.id);
    assert.equal(active.preferredVersion, true, item.source.id);
    assert.equal(active.supersededByIdentityId, '', item.source.id);
  }
  const city = manifest.assets.find(asset => asset.id.endsWith(':city-hand-open-r2'));
  assert(city);
  assert.equal(city.identityId, 'archive-20261204:city-hand-open');
  assert(!all.some(asset => asset.sha256 === '123ff8ae6715ad99de818a11b2421331d1aebdaa38d27235a8aadaaba0f84691'));
  assert(!manifest.assets.some(asset => /lot09/i.test(asset.id + asset.sourcePath)));
  assert.equal(library.recentSpriteByIdV85('archive-20261204:hornhead-champion-sword-neca').sha256,
    '2f17ceab06ac84b0b337efb8975e38e03aad39c9bf78fe49865fc049fc0e304b');
  assert(library.recentSpriteByIdV85('archive-20261204:feral-combistick-collapsed').preferredVersion);
  assert(manifest.assets.every(asset => asset.supersedesIdentityId === ''));
});

test('anatomical parts, weapon studies and clothed body references remain outside NPC body consumers', () => {
  assert.equal(manifest.assets.filter(asset => asset.kind === 'reference').length, 2);
  assert.equal(manifest.assets.filter(asset => asset.kind === 'equipment').length, 3);
  const template = manifest.assets.find(asset => asset.id.endsWith(':super-balanced-neutral-working-template-front-lot08'));
  assert.equal(template.nativeNature, 'clothed-working-template-study');
  assert(template.sourceLimits.some(limit => /vêtement cache la morphologie/.test(limit)));
  const blade = manifest.assets.find(asset => asset.id.endsWith(':feral-combistick-blade-half-neca'));
  assert.equal(blade.nativeNature, 'detached-weapon-component-study');
  assert(blade.sourceLimits.some(limit => /sans moitié contondante/.test(limit)));
  for (const asset of manifest.assets) {
    assert.equal(asset.motionStatus, 'single-pose-static');
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.rigReady, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.humanArtValidated, false);
    assert.equal(library.findImportedYautjaArtV85({ assetId: asset.id, includeHistorical: true }), null);
    const record = codex.RECENT_SPRITE_CODEX_V85.find(item => item.source.id === asset.id);
    assert(record);
    for (const limit of asset.sourceLimits) assert(record.constraints.includes(limit), asset.id);
  }
});

test('the source panel offers a distinct LOT08 filter without changing the existing LOT07 shortcut', () => {
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeArchiveCustomisationFiles20261204, 88);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeCustomisationPr257Sources, 5);
  assert.equal(library.RECENT_SPRITE_PREFERRED_V85.filter(asset => asset.packId === packId).length, 4);
  const html = qa.render('app/game/RecentSpriteLibraryV85.tsx', { onClose() {} });
  assert(html.includes('data-recovered-pack="customisation-pr257"'));
  assert(html.includes('Customisation · LOT08 · 4 sources courantes'));
  assert(html.includes('Customisation · 88 sélections'));
  assert(html.includes('value="' + packId + '"'));
});
