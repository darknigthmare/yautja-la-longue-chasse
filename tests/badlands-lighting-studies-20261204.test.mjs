import { recordsBefore20261205 } from './helpers/source-selection-before-20261205.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const blob = value => createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const manifest = read('app/game/data/badlandsLightingStudies20261204.json');
const provenance = read('art-source/predator-badlands/lighting-studies-20261204/provenance.json');
const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
const pack = 'badlands-lighting-studies-20261204';

test('two new lighting studies preserve their selected native outputs and distinct identities', () => {
  assert.equal(manifest.assets.length, 2);
  assert.deepEqual(manifest.assets.map(asset => asset.id), [
    'badlands-lighting-20261204:interior-seven-cell-indicator',
    'badlands-lighting-20261204:trophy-room-amber-ceiling-lamp',
  ]);
  assert.equal(manifest.summary.newProducedSourceStudies, 2);
  assert.equal(manifest.summary.historicalOriginalsRecovered, 0);
  assert.equal(manifest.summary.gameplayConnected, false);
  assert.equal(manifest.summary.humanArtValidated, false);
  assert.equal(manifest.assets.reduce((n, asset) => n + asset.bytes, 0), 3_189_734);
  for (const asset of manifest.assets) {
    const raw = fs.readFileSync(asset.sourcePath);
    const record = provenance.assets.find(item => item.id === asset.id);
    assert(record);
    assert.equal(raw.length, asset.bytes);
    assert.equal(digest(raw), asset.sha256);
    assert.equal(blob(raw), record.nativeCheck.gitBlob);
    assert.equal(asset.sha256, record.nativeCheck.sha256);
    assert.deepEqual(raw, fs.readFileSync('public' + asset.src));
    assert.equal(raw.readUInt32BE(16), asset.width);
    assert.equal(raw.readUInt32BE(20), asset.height);
    assert.equal(raw[25], 6, 'native RGBA PNG');
    assert.equal(record.nativeCheck.pixelEditsApplied, false);
    assert.equal(record.historicalOriginalRecovered, false);
    assert.equal(record.visualReview.oneToOneCertified, false);
    assert.equal(record.visualReview.humanApproved, false);
  }
});

test('both native photographs remain intact and the existing trophy-room source is reused', () => {
  assert.equal(manifest.summary.newReferencePhotographsStored, 1);
  assert.equal(manifest.summary.existingReferencePhotographsReused, 1);
  for (const asset of manifest.assets) {
    assert.equal(asset.sourceReferences.length, 1);
    const reference = asset.sourceReferences[0];
    const record = provenance.references.find(item => item.id === reference.id);
    assert(record);
    const raw = fs.readFileSync(reference.sourcePath);
    assert.equal(digest(raw), reference.sha256);
    assert.equal(blob(raw), record.nativeCheck.gitBlob);
    assert.deepEqual(raw, fs.readFileSync('public' + reference.src));
    assert.equal(reference.width, record.nativeCheck.width);
    assert.equal(reference.height, record.nativeCheck.height);
    assert.equal(reference.publicationUrl, 'https://www.ravincentworkshop.com/predator-badlands/');
  }
  assert.equal(manifest.assets[1].sourceReferences[0].src, '/game/assets/badlands/recovery-20261204/references/trophy-room.png');
  assert.equal(provenance.references[1].duplicateCopyCreated, false);
});

test('lighting sources are selectable decors without body, rig, animation or replacement mappings', () => {
  const actual = library.RECENT_SPRITE_ASSETS_V85.filter(asset => asset.packId === pack);
  assert.equal(actual.length, 2);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeBadlandsLightingStudies20261204, 2);
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.packs.filter(item => item.id === pack).length, 1);
  for (const asset of actual) {
    assert.equal(asset.kind, 'decor');
    assert.equal(asset.runtimeUse, 'source-library-review');
    assert.equal(asset.rigReady, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.motionStatus, 'single-pose-static');
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.sourceStatus, 'new-reference-source-study');
    assert.equal(asset.producerStatus, 'generated-unvalidated');
    assert.equal(asset.supersedesIdentityId, '');
    assert.equal(asset.supersededByIdentityId, '');
    assert.equal(library.recentSpriteVariantsV85(asset.identityId).length, 1);
    assert.equal(library.findImportedYautjaArtV85({ identityId: asset.identityId, includeHistorical: true }), null);
    assert(asset.sourceNote.includes('aucun original historique retrouvé'));
  }
});

test('the historical 2760-record baseline retains complete values and order beside RTS32 and lighting2', () => {
  const newPacks = new Set([pack, 'rts-v238-pr254-sources-20261204', 'customisation-lot10-pr257-sources', 'homeworld-v241-pr255-sources-20261204', 'homeworld-mmk-pass7-source-access-20261204', 'homeworld-v236-pr255-sources-20261204']);
  const previous = recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85).filter(asset => !newPacks.has(asset.packId));
  assert.equal(previous.length, 2760);
  assert.equal(digest(JSON.stringify(previous)), '64f70501ece814d04662ce168b1c8fedcc9a5366e879259081f241207e285094');
  assert.equal(recordsBefore20261205(library.RECENT_SPRITE_ASSETS_V85).filter(asset => !['customisation-lot10-pr257-sources', 'homeworld-v241-pr255-sources-20261204', 'homeworld-mmk-pass7-source-access-20261204', 'homeworld-v236-pr255-sources-20261204'].includes(asset.packId)).length, 2794);
  assert.equal(library.RECENT_SPRITE_ASSETS_V85.filter(asset => asset.packId === 'rts-v238-pr254-sources-20261204').length, 32);
  for (const filename of ['badlandsSourceRecovery20261204.json', 'badlandsNativeV15Sources20261204.json']) {
    for (const asset of read('app/game/data/' + filename).assets) {
      assert.deepEqual(library.recentSpriteByIdV85(asset.id), asset);
    }
  }
});
