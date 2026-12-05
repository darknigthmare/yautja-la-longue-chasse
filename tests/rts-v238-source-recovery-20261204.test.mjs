import { recordsBefore20261205 } from './helpers/source-selection-before-20261205.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const blob = value => createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const manifest = read('app/game/data/rtsV238SourceRecovery20261204.json');
const receipt = read('production/rts-v238-source-recovery-20261204/manifest.json');
const audit = read(receipt.sourceAudit);
const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
const pack = manifest.packs[0].id;

test('V238 preserves 7 published originals and 25 published crops without new generation', () => {
  assert.equal(manifest.assets.length, 32);
  assert.equal(manifest.assets.filter(x => x.sourceImageRole === 'original').length, 7);
  assert.equal(manifest.assets.filter(x => x.sourceImageRole === 'runtime-image').length, 25);
  assert.equal(new Set(manifest.assets.map(x => x.sha256)).size, 32);
  assert.equal(manifest.assets.reduce((n, x) => n + x.bytes, 0), 25_365_979);
  assert.equal(manifest.summary.newGenerations, 0);
  assert.equal(manifest.sourceDelivery.commit, 'a4c2465094c94d9a7f627a4132e1e8fd25a2a6cb');
  assert.equal(manifest.sourceDelivery.pullRequest, 254);
  for (const asset of manifest.assets) {
    const raw = fs.readFileSync(asset.installedSourcePath);
    assert.equal(digest(raw), asset.sha256);
    assert.equal(blob(raw), asset.sourceGitBlob);
    assert.equal(raw.length, asset.bytes);
    assert.equal(raw.readUInt32BE(16), asset.width);
    assert.equal(raw.readUInt32BE(20), asset.height);
    assert.equal(raw[25], 6, 'native RGBA PNG');
    assert.deepEqual(raw, fs.readFileSync(asset.sourcePath));
  }
});

test('crop records retain their native source, frame identity and producer geometry', () => {
  for (const frame of audit.frames) {
    const asset = manifest.assets.find(x => x.sourcePath === frame.file);
    assert(asset);
    const source = audit.sources.find(x => x.file === frame.source);
    const reference = asset.sourceReferences[0];
    assert.equal(reference.sourcePath, source.file);
    assert.equal(reference.sha256, source.sha256);
    assert.equal(digest(fs.readFileSync('public' + reference.src)), source.sha256);
    const selected = receipt.selected.find(x => x.id === asset.id);
    assert.deepEqual(selected.producerRecord.sourceRect, frame.sourceRect);
    assert.deepEqual(selected.producerRecord.pivot, frame.pivot);
    assert.equal(selected.producerRecord.pixelMismatches, 0, 'producer pixel comparison retained, not newly claimed');
    assert.equal(asset.sourceImageRole, 'runtime-image');
    if (frame.unitId) {
      assert.equal(asset.role, frame.unitId);
      assert(asset.pose.includes(frame.actionSemantic));
      assert(asset.pose.includes(`${frame.frameIndex + 1}/4`));
    }
  }
});

test('32 independently selectable source records never become NPC bodies or supersede earlier identities', () => {
  const actual = library.RECENT_SPRITE_ASSETS_V85.filter(x => x.packId === pack);
  assert.equal(actual.length, 32);
  assert.equal(new Set(actual.map(x => x.id)).size, 32);
  assert.equal(actual.filter(x => x.kind === 'reference').length, 23);
  assert.equal(actual.filter(x => x.kind === 'decor').length, 9);
  for (const asset of actual) {
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.supersedesIdentityId, '');
    assert.equal(asset.supersededByIdentityId, '');
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.producerStatus, 'generated-unvalidated');
  }
  assert.equal(manifest.summary.supportPoses, 16);
  assert.equal(manifest.summary.missionObjects, 9);
  assert.equal(manifest.summary.externalGameplayImported, false);
});

test('the historical 2760-record baseline retains identities, hashes and selection evidence behind the LOT12 decisions', () => {
  const continuationPacks = new Set([pack, 'badlands-lighting-studies-20261204', 'customisation-lot10-pr257-sources', 'homeworld-v241-pr255-sources-20261204', 'homeworld-mmk-pass7-source-access-20261204', 'homeworld-v236-pr255-sources-20261204']);
  const previous = recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85).filter(x => !continuationPacks.has(x.packId))
    .map(x => ({ id: x.id, identityId: x.identityId, sha256: x.sha256, preferredVersion: x.preferredVersion,
      kind: x.kind, packId: x.packId, groupId: x.groupId, runtimeUse: x.runtimeUse ?? null, src: x.src }))
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  assert.equal(previous.length, 2760);
  assert.equal(digest(JSON.stringify(previous)), receipt.preservedLibraryRegistry.sha256);
  assert.equal(receipt.preservedLibraryRegistry.sha256, '2cd6f8a45578484e207072e317606bf77c50b99ae7347d1e9634f07f76b89056');
  const counts = library.RECENT_SPRITE_LIBRARY_V85;
  assert.equal(counts.nativeArchiveCustomisationFiles20261204, 88);
  assert.equal(counts.nativeCustomisationPr257Sources, 5);
  assert.equal(counts.nativeCustomisationPr257Lot09Sources, 8);
  assert.equal(counts.nativeXenoReconstructedStates20261204, 8);
  assert.equal(counts.nativeBadlandsReconstructedSources20261204, 5);
  assert.equal(counts.nativeBadlandsV15Sources20261204, 2);
  assert.equal(counts.nativeRtsV238Sources20261204, 7);
  assert.equal(counts.nativeRtsV238RuntimeImages20261204, 25);
});

test('known Git blobs and the complete published provenance survive byte for byte', () => {
  const known = read('production/rts-v238-source-recovery-20261204/known-tree.json');
  assert.equal(known.length, 60);
  assert.equal(new Set(known.map(x => x.path)).size, 60);
  for (const entry of known) {
    assert.equal(entry.type, 'blob');
    assert.equal(entry.mode, '100644');
    assert.equal(blob(fs.readFileSync(entry.path)), entry.sha);
  }
  assert.equal(receipt.publishedFiles.length, 53);
  for (const entry of receipt.publishedFiles) {
    const raw = fs.readFileSync(entry.path);
    assert.equal(raw.length, entry.bytes);
    assert.equal(digest(raw), entry.sha256);
    assert.equal(blob(raw), entry.sha);
  }
});
