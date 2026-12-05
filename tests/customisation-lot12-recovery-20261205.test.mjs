import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const directory = 'production/customisation-lot12-recovery-20261205/';
const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const data = read('app/game/data/archiveRecoveredCustomisationPr257Lot12.json');
const receipt = read(directory + 'manifest.json');
const bodies = read(directory + 'source-records/app/game/data/producedBodyStudies.json');
const arsenal = read(directory + 'source-records/app/game/data/producedArsenal.json');
const digest = value => createHash('sha256').update(value).digest('hex');
const blob = value => createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const policies = new Map(bodies.studyPolicies.map(row => [row.studyId, row]));

test('current LOT11/12 selection has the exact two native PNGs with real transparent foreground', async () => {
  assert.equal(data.assets.length, 2);
  assert.equal(data.assets.reduce((total, row) => total + row.bytes, 0), 3_229_340);
  assert.equal(data.sourceDelivery.commit, '6198593cf9357e267ae1f0a8d03ce7171a7dd69a');
  assert.equal(data.sourceDelivery.pullRequest, 257);
  assert.equal(data.summary.newGenerationsRequested, 0);
  assert.equal(data.summary.gameplayMergedFromPr257, false);
  assert.equal(data.packs.length, 1);
  assert.equal(data.packs[0].recordEntries, 2);
  assert.deepEqual(data.assets.map(row => row.sourceAssetId), [
    'assassin-wrist-cannon-neca',
    'elder-balanced-greyback-equipped-front-lot12',
  ]);
  for (const asset of data.assets) {
    const producer = [...bodies.assets, ...arsenal.assets].find(row => row.id === asset.sourceAssetId);
    assert(producer);
    assert.equal(policies.get(producer.studyId)?.disposition.startsWith('archived-') ?? false, false);
    const raw = fs.readFileSync(asset.sourcePath);
    assert.equal(asset.sourcePath, 'public' + asset.src);
    assert.equal(raw.length, asset.bytes);
    assert.equal(digest(raw), asset.sha256);
    assert.equal(digest(raw), producer.sha256);
    assert.equal(blob(raw), asset.sourceGitBlob);
    const decoded = await sharp(raw).raw().toBuffer({ resolveWithObject: true });
    assert.equal(decoded.info.width, asset.width);
    assert.equal(decoded.info.height, asset.height);
    assert.equal(decoded.info.channels, 4);
    let transparent = 0;
    let visible = 0;
    for (let at = 3; at < decoded.data.length; at += 4) {
      if (decoded.data[at] === 0) transparent++;
      if (decoded.data[at] >= 8) visible++;
    }
    assert(transparent > 0);
    assert(visible > 0);
    assert.equal(transparent, read(directory + 'image-integrity.json').images.find(row => row.path === asset.sourcePath).alphaZeroPixels);
    for (const field of ['binding', 'registration', 'pivot', 'profileIds', 'matchWithoutProfile']) assert.equal(Object.hasOwn(asset, field), false);
    assert.equal(asset.motionStatus, 'single-pose-static');
    assert.equal(asset.rigReady, false);
    assert.equal(asset.animationReady, false);
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.runtimeUse, 'source-library-review');
  }
  const greyback = bodies.assets.find(row => row.id === 'elder-balanced-greyback-equipped-front-lot12');
  assert.deepEqual(greyback.profileIds, ['elder-greyback-screen']);
  assert.equal(greyback.matchWithoutProfile, false);
});

test('all fourteen historical sweater records are identified by the current producer policy without rewriting them', () => {
  const historical = [];
  for (const file of receipt.historicalCataloguesPreserved) {
    const raw = fs.readFileSync(file.path);
    assert.equal(raw.length, file.bytes);
    assert.equal(digest(raw), file.sha256);
    assert.equal(blob(raw), file.gitBlob);
    historical.push(...JSON.parse(raw).assets);
  }
  const expected = historical.filter(row => {
    const source = bodies.assets.find(body => body.src === row.src);
    return source && policies.get(source.studyId)?.disposition === 'archived-noncanonical-clothing';
  });
  assert.equal(expected.length, 14);
  assert.deepEqual(data.existingRecordsToArchive.map(row => row.id).sort(), expected.map(row => row.id).sort());
  assert.deepEqual(data.existingRecordsToArchive, receipt.existingRecordsToArchive);
  assert.equal(new Set(data.existingRecordsToArchive.map(row => row.id)).size, 14);
  const counts = {};
  for (const row of data.existingRecordsToArchive) {
    const original = historical.find(asset => asset.id === row.id);
    const producer = bodies.assets.find(asset => asset.id === row.sourceAssetId);
    assert.equal(row.src, original.src);
    assert.equal(row.sha256, original.sha256);
    assert.equal(row.sha256, producer.sha256);
    assert.equal(row.reason, policies.get(producer.studyId).reason);
    assert.equal(row.sourceCommit, data.sourceDelivery.commit);
    counts[original.packId] = (counts[original.packId] ?? 0) + 1;
  }
  assert.deepEqual(counts, {
    'customisation-lot08-pr257-sources': 1,
    'customisation-lot09-pr257-sources': 5,
    'customisation-lot10-pr257-sources': 8,
  });
});

test('six LOT11 training angles and the rejected LOT12 Berserker remain outside the imported selection', () => {
  assert.equal(receipt.excludedProducerImages.length, 7);
  const sources = new Set(data.assets.map(row => row.src));
  const historical = new Set(data.existingRecordsToArchive.map(row => row.src));
  const allArchived = bodies.assets.filter(row => policies.get(row.studyId)?.disposition.startsWith('archived-'));
  assert.equal(allArchived.length, 21);
  const unimported = allArchived.filter(row => !historical.has(row.src));
  assert.deepEqual(receipt.excludedProducerImages.map(row => row.sourceAssetId).sort(), unimported.map(row => row.id).sort());
  for (const row of receipt.excludedProducerImages) {
    assert.equal(row.copied, false);
    assert.equal(sources.has('/' + row.sourcePath.slice('public/'.length)), false);
    assert.match(row.sourceGitBlob, /^[0-9a-f]{40}$/);
    assert.match(row.producerDisposition, /^archived-/);
    assert.equal(row.sourceCommit, data.sourceDelivery.commit);
  }
  assert.equal(receipt.excludedProducerImages.filter(row => row.producerDisposition === 'archived-reference-mismatch').length, 1);
});

test('source snapshots and selected files preserve all fifteen pinned Git blobs', () => {
  assert.equal(receipt.sourceFiles.length, 15);
  for (const row of receipt.sourceFiles) {
    const raw = fs.readFileSync(row.path);
    assert.equal(raw.length, row.bytes, row.path);
    assert.equal(digest(raw), row.sha256, row.path);
    assert.equal(blob(raw), row.gitBlob, row.path);
    assert.equal(row.sourceCommit, data.sourceDelivery.commit);
    if (row.path !== row.sourcePath) assert(row.path.startsWith(directory + 'source-records/'));
  }
});
