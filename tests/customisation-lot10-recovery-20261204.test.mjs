import { recordsBefore20261205, packsBefore20261205 } from './helpers/source-selection-before-20261205.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const blob = value => createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const directory = 'production/customisation-lot10-recovery-20261204/';
const manifest = read('app/game/data/archiveRecoveredCustomisationPr257Lot10.json');
const receipt = read(directory + 'manifest.json');
const baseline = read(directory + 'baseline.json');
const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
const pack = 'customisation-lot10-pr257-sources';
const laterHomeworldPacks = new Set(['homeworld-v241-pr255-sources-20261204', 'homeworld-mmk-pass7-source-access-20261204', 'homeworld-v236-pr255-sources-20261204']);

test('LOT10 retains exactly ten newly published PNGs at their native public paths', () => {
  assert.equal(manifest.assets.length, 10);
  assert.equal(manifest.assets.reduce((n, asset) => n + asset.bytes, 0), 10_393_848);
  assert.equal(new Set(manifest.assets.map(asset => asset.sha256)).size, 10);
  assert.equal(manifest.sourceDelivery.commit, '903bd5a2167b42fe30ac7c08e08495d63a7b481b');
  assert.equal(manifest.sourceDelivery.pullRequest, 257);
  assert.equal(manifest.summary.newGenerationsRequested, 0);
  assert.equal(manifest.summary.archiveImported, false);
  assert.equal(manifest.summary.sourceImagesReplaced, 0);
  const tree = read(directory + 'tree-comparison.json');
  assert.equal(tree.targetTreeEntries, 39626);
  assert.equal(tree.targetBlobEntries, 39622);
  assert.equal(tree.comparedPngs, 10);
  assert.equal(tree.samePathPresent, 0);
  assert.equal(tree.sameBlobPresent, 0);
  for (const asset of manifest.assets) {
    const raw = fs.readFileSync(asset.sourcePath);
    const source = receipt.selected.find(item => item.id === asset.id);
    assert(source);
    assert.equal(raw.length, asset.bytes);
    assert.equal(digest(raw), asset.sha256);
    assert.equal(blob(raw), asset.sourceGitBlob);
    assert.equal(blob(raw), source.gitBlob);
    assert.equal(digest(raw), source.producerRecord.sha256);
    assert.deepEqual(raw, fs.readFileSync('public' + asset.src));
    assert.equal(raw.readUInt32BE(16), asset.width);
    assert.equal(raw.readUInt32BE(20), asset.height);
    assert.equal(raw[25], 6, 'native RGBA PNG');
  }
});

test('eight angles remain grouped under three existing studies and point to retained LOT09 fronts', () => {
  const bodies = manifest.assets.filter(asset => asset.kind === 'reference');
  assert.equal(bodies.length, 8);
  const expected = new Map([
    ['elder-balanced-training', ['profile-left', 'profile-right', 'rear']],
    ['huntress-balanced-training', ['profile-left', 'profile-right']],
    ['young-lean-training', ['profile-left', 'profile-right', 'rear']],
  ]);
  assert.deepEqual([...new Set(bodies.map(asset => asset.sourceStudyId))], [...expected.keys()]);
  for (const [study, views] of expected) assert.deepEqual(bodies.filter(asset => asset.sourceStudyId === study).map(asset => asset.sourceView), views);
  const fronts = new Set();
  for (const asset of bodies) {
    const reference = asset.sourceReferences[0];
    const front = library.recentSpriteByIdV85(reference.id);
    assert(front);
    assert.equal(front.packId, 'customisation-lot09-pr257-sources');
    assert.equal(front.sha256, reference.sha256);
    assert.equal(front.src, reference.src);
    assert.equal(digest(fs.readFileSync('public' + reference.src)), reference.sha256);
    assert(reference.sourcePath.endsWith('/' + asset.sourceStudyId + '-front-lot09.png'));
    assert(reference.publicationUrl.includes('/c741751e83c3b1f02a070aea1dd7ec6308de453c/'));
    fronts.add(reference.id);
    if (asset.sourceStudyId.startsWith('young-')) assert.equal(asset.lifeStage, 'adulte');
  }
  assert.equal(fronts.size, 3);
  assert.equal(manifest.summary.existingBodyStudies, 3);
  assert.equal(manifest.summary.producerBlockedBodyViews, 1);
  assert.equal(manifest.assets.some(asset => asset.sourceAssetId === 'huntress-balanced-training-rear-lot10'), false);
  assert.equal(fs.existsSync('public/assets/produced-bodies/huntress-balanced-training-rear-lot10.png'), false);
  const blocked = read('production/customisation-lot10/body-generation-summary.json');
  assert.deepEqual(blocked.blockedBodyIds, ['huntress-balanced-training-rear-lot10']);
});

test('two equipment models and eight static body references never become NPC, rig or gameplay bindings', () => {
  const selected = library.RECENT_SPRITE_ASSETS_V85.filter(asset => asset.packId === pack);
  assert.equal(selected.length, 10);
  assert.deepEqual(selected.filter(asset => asset.kind === 'equipment').map(asset => asset.sourceAssetId), ['ahab-wrist-blades-neca', 'exiled-hook-war-club-phg']);
  assert.equal(manifest.summary.gameplayMergedFromPr257, false);
  for (const asset of selected) {
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.producerStatus, 'generated-unvalidated');
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.motionStatus, 'single-pose-static');
    assert.equal(asset.rigReady, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.supersedesIdentityId, '');
    assert.equal(asset.supersededByIdentityId, '');
    for (const field of ['binding', 'registration', 'pivot', 'profileIds', 'matchWithoutProfile']) assert.equal(Object.hasOwn(asset, field), false);
  }
});

test('the historical 2794-record baseline and 66 packs retain their full ordered values', () => {
  const previous = recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85).filter(asset => asset.packId !== pack && !laterHomeworldPacks.has(asset.packId));
  const oldPacks = packsBefore20261205(library.RECENT_SPRITE_LIBRARY_V85.packs).filter(item => item.id !== pack && !laterHomeworldPacks.has(item.id));
  assert.equal(previous.length, 2794);
  assert.equal(oldPacks.length, 66);
  assert.equal(digest(JSON.stringify(previous)), baseline.fullOrderedRecordsSha256);
  assert.equal(baseline.fullOrderedRecordsSha256, '914d3f53e927d6c2e62b2cbbb890f166220a6905b0fdaaf37a6081a908875b10');
  assert.equal(digest(JSON.stringify(oldPacks)), baseline.fullOrderedPacksSha256);
  assert.equal(baseline.fullOrderedPacksSha256, '2b521d0e06e1cd71af83674960930d86035e506c186bbb61c72ba9103a900757');
  assert.equal(recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85).filter(asset => !laterHomeworldPacks.has(asset.packId)).length, 2804);
  const counts = library.RECENT_SPRITE_LIBRARY_V85;
  assert.equal(counts.nativeArchiveCustomisationFiles20261204, 88);
  assert.equal(counts.nativeCustomisationPr257Sources, 5);
  assert.equal(counts.nativeCustomisationPr257Lot09Sources, 8);
  assert.equal(counts.nativeCustomisationPr257Lot10Sources, 10);
  assert.equal(counts.nativeCustomisationPr257Lot10BodyViews, 8);
  assert.equal(counts.nativeCustomisationPr257Lot10EquipmentSources, 2);
});

test('all 39 known Git blobs preserve producer evidence without replacing older source catalogues', () => {
  const known = read(directory + 'known-tree.json');
  const records = read(directory + 'source-files.json').files;
  assert.equal(known.length, 39);
  assert.equal(records.length, 39);
  assert.equal(new Set(known.map(row => row.path)).size, 39);
  assert.equal(records.filter(row => row.sourcePath !== row.path).length, 4);
  for (const row of records) {
    const raw = fs.readFileSync(row.path);
    assert.equal(raw.length, row.bytes);
    assert.equal(digest(raw), row.sha256);
    assert.equal(blob(raw), row.sha);
    assert.equal(known.find(entry => entry.path === row.path).sha, row.sha);
    if (row.sourcePath !== row.path) assert(row.path.startsWith(directory + 'source-records/'));
  }
  const generation = read('production/customisation-lot10/body-generation-summary.json');
  assert.equal(generation.generatedBodyViews, 8);
  assert.equal(generation.softwarePixelEdits, 0);
  assert.equal(generation.overwrittenFrontImages, 0);
  assert.equal(generation.humanArtValidated, false);
});
