import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = read('app/game/data/badlandsSourceRecovery20261204.json');
const receipt = read('production/lost-assets-recovery-20261204/badlands.json');
const qa = homeworldSceneSsrV78();
const library = qa.load('app/game/systems/recentSpriteLibraryV85.ts');
const codex = qa.load('app/game/systems/recentSpriteCodexV85.ts');
const expected = new Map([
  ['trophy-room-pedestal', '198abf712ae60c3b746b3bdb4555cf26e71a238444f827b88c2e126da1747003'],
  ['external-honeycomb-grille', '88cf9827ca1f1dc04af48983924f3282fc139ca672c7ffaafa79b8aa7d7bb8a7'],
  ['black-red-glyph-display', '34bc9d158b93d30dbe342270cab76b64c54535f3f2b6879315ab81b9f5d209cd'],
  ['puffer-discharge', '0b363ab086439fee2f8789d510823331658ef1c2ff15aff38dd73f77afb9f9f6'],
  ['njohrr-greaves', 'f9672941f4797c490ba685cbd363a103ff3efb2bdfdde1122829888e11f0c870'],
]);

test('all five selected native PNGs retain their original bytes, alpha and documented dimensions', () => {
  assert.equal(manifest.assets.length, 5);
  assert.equal(manifest.summary.nativeBytes, 9_435_127);
  for (const [slug, hash] of expected) {
    const asset = manifest.assets.find(asset => asset.id === 'badlands-recovery-20261204:' + slug);
    assert(asset);
    const bytes = fs.readFileSync(asset.sourcePath);
    assert.equal(digest(bytes), hash);
    assert.equal(asset.sha256, hash);
    assert.equal(bytes.length, asset.bytes);
    assert.equal(bytes.readUInt32BE(16), asset.width);
    assert.equal(bytes.readUInt32BE(20), asset.height);
    assert.equal(bytes[25], 6, 'native PNG RGBA');
    const record = receipt.selected.find(item => item.id === asset.id);
    assert.equal(record.nativeCheck.sha256, hash);
    assert.equal(record.nativeCheck.alphaRange[0], 0);
    assert(record.nativeCheck.transparentPixels > 0);
    assert(Object.values(record.nativeCheck.visibleMarginsPx).every(value => value > 0));
    assert.equal(record.nativeCheck.pixelEditsApplied, false);
    assert(record.generation.prompt.length > 1000);
  }
});

test('the comparison photos are native byte copies, while Puffer108 keeps its existing path', () => {
  assert.equal(receipt.references.length, 6);
  const photos = receipt.references.filter(ref => ref.kind !== 'existing-native-project-source');
  assert.equal(photos.length, 5);
  for (const ref of photos) {
    const original = fs.readFileSync(ref.sourcePath);
    const served = fs.readFileSync(ref.servedPath);
    assert.equal(digest(original), ref.sha256);
    assert.deepEqual(original, served);
    assert.equal(ref.processing, 'byte-copy-only');
    assert.match(ref.publicationUrl, /^https:\/\/www\.(ravincentworkshop\.com|hottoys\.jp)\//);
  }
  const puffer = manifest.assets.find(asset => asset.id.endsWith(':puffer-discharge'));
  const source108 = library.RECENT_SPRITE_ASSETS_V85.find(asset => asset.identityId === 'badlands-108');
  assert.equal(puffer.sourceReferences[0].src, source108.src);
  assert.equal(puffer.sourceReferences[0].sha256, source108.sha256);
  assert.equal(receipt.references.find(ref => ref.id === 'badlands-108').duplicateCopyCreated, false);
});

test('new studies have separate source identities and never supply an NPC or fauna body', () => {
  assert.deepEqual(manifest.assets.map(asset => asset.kind).sort(), ['decor', 'decor', 'decor', 'equipment', 'flora']);
  for (const asset of manifest.assets) {
    assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(item => item.id === asset.id).length, 1);
    assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(item => item.sha256 === asset.sha256).length, 1);
    assert.equal(asset.id, asset.identityId);
    assert.equal(asset.supersedesIdentityId, '');
    assert.equal(asset.supersededByIdentityId, '');
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.animationReady, false);
    assert.equal(asset.rigReady, false);
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(library.findImportedYautjaArtV85({ assetId: asset.id, includeHistorical: true }), null);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    for (const species of ['kalisk', 'bud', 'vulture', 'puffer']) assert(!library.recentFaunaVariantsV85(species).some(item => item.id === asset.id));
    const record = codex.RECENT_SPRITE_CODEX_V85.find(item => item.source.id === asset.id);
    for (const limit of asset.sourceLimits) assert(record.constraints.includes(limit));
  }
  assert.equal(receipt.unchangedSourceContracts.numericV15IdsAssigned, false);
  assert.equal(receipt.unresolved.length, 2);
  assert(receipt.unresolved.every(item => item.status === 'exact-object-unidentified'));
});

test('earlier selections and historical URL references remain available alongside the new shortcut', () => {
  for (const previous of receipt.preservedManifests) assert.equal(digest(fs.readFileSync(previous.path)), previous.sha256);
  const current = library.RECENT_SPRITE_LIBRARY_V85;
  assert.equal(current.nativeArchiveCustomisationFiles20261204, 88);
  assert.equal(current.nativeCustomisationPr257Sources, 5);
  assert.equal(current.nativeCustomisationPr257Lot09Sources, 8);
  assert.equal(current.nativeXenoReconstructedStates20261204, 8);
  assert.equal(current.nativeBadlandsReconstructedSources20261204, 5);
  const wy = library.RECENT_SPRITE_ASSETS_V85.find(asset => asset.identityId === 'badlands-120');
  assert(wy.preferredVersion);
  assert(wy.sourceReferences.every(ref => typeof ref === 'string'));
  assert.equal(wy.sha256, '8bcaec7984d3c860cecbf477c40f1c1d62e72cb9b233248f6640be7fa8142d96');
  const html = qa.render('app/game/RecentSpriteLibraryV85.tsx', { onClose() {} });
  assert(html.includes('data-recovered-pack="badlands-reconstructed-sources"'));
  assert(html.includes('Badlands · 5 sources reconstruites'));
  assert(html.includes('Xeno Prime · 8 états reconstruits'));
  assert(!JSON.stringify(receipt).includes('/workspace/'));
});

test('V15 connects the two already published original blobs separately from the five new reconstructions', () => {
  const native = read('app/game/data/badlandsNativeV15Sources20261204.json');
  const record = read('production/lost-assets-recovery-20261204/badlands-v15-native.json');
  const blobs = new Map([[167, '44ad1111cdbe439b4d7e083f639cbd1e812f3e35'], [172, 'cccabc38d10e8e53ea854fbee9b7e14a98d282fa']]);
  assert.equal(native.assets.length, 2);
  assert.equal(native.summary.nativeBytes, 3_603_725);
  assert.equal(native.summary.newGenerationsRequested, 0);
  assert.equal(native.summary.newArchiveRecoveries, 0);
  assert.equal(native.sourceDelivery.commit, '6e2a5546bd75e95901235af8d503621d0bc2201d');
  assert.equal(native.sourceDelivery.pullRequest, 146);
  for (const asset of native.assets) {
    const bytes = fs.readFileSync(asset.installedSourcePath);
    assert.deepEqual(bytes, fs.readFileSync(asset.sourcePath));
    assert.equal(digest(bytes), asset.sha256);
    assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), blobs.get(asset.sourceNativeId));
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
    assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(item => item.sha256 === asset.sha256).length, 1);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.humanArtValidated, false);
    assert(asset.sourceReferences.every(ref => typeof ref === 'string'));
    assert.equal(asset.supersedesIdentityId, '');
  }
  assert.equal(native.assets.find(asset => asset.sourceNativeId === 167).kind, 'equipment');
  assert.equal(native.assets.find(asset => asset.sourceNativeId === 172).kind, 'decor');
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeBadlandsV15Sources20261204, 2);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeBadlandsReconstructedSources20261204, 5);
  assert(!JSON.stringify(record).includes('/workspace/'));
});
