import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const A = loader.load('app/game/homeworldCompanionArtV246.ts');
const K = loader.load('app/game/systems/houndKennelV147.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const S = loader.load('app/game/save.ts');
const H = loader.load('app/game/systems/huntingHoundsV147.ts');
const source = JSON.parse(fs.readFileSync('app/game/data/homeworldCompanionArtV246.json', 'utf8'));
const pose = { heading: 0, distance: 0, speed: 80, moving: true };

test('V246 : eight imported pose files retain the exact source bytes, dimensions and alpha', async () => {
  assert.equal(source.sourceCommit, '98c4ded4426766ce5d55783409084cbf946b7b24');
  assert.equal(source.assets.length, 8);
  for (const asset of source.assets) {
    const bytes = fs.readFileSync('public' + asset.src);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, asset.id);
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.width, asset.width, asset.id);
    assert.equal(metadata.height, asset.height, asset.id);
    assert.equal(metadata.hasAlpha, true, asset.id);
    assert.equal(asset.artStatus, 'generated-unvalidated');
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
  }
});

test('V246 : film identities select two actual stride drawings from their own travelled distance', () => {
  for (const catalogueId of ['user-preddog-2018', 'tracker-hound-2010']) {
    const animal = { id: 'recruited-animal-0001', catalogueId };
    const a = A.traversalHoundFrameV246(animal, pose);
    const b = A.traversalHoundFrameV246(animal, { ...pose, distance: 35 });
    const idle = A.traversalHoundFrameV246(animal, { ...pose, moving: false, speed: 0 });
    assert.equal(a.clip, 'stride-a'); assert.equal(b.clip, 'stride-b'); assert.equal(idle.clip, 'idle');
    assert.notEqual(a.src, b.src);
    assert.equal(a.referenceBodyHeight, b.referenceBodyHeight, 'same source scale for the cycle');
    assert.equal(a.referenceBodyHeight, idle.referenceBodyHeight);
    assert.equal(A.traversalHoundSourcesV246(animal).length, 4);
    assert.equal(a.groundPivot.y, a.bounds.y + a.bounds.height, 'feet remain on the ground');
  }
});

test('V246 : a stopped, paused-distance or reduced-motion animal never keeps running in place', () => {
  const animal = { id: 'user-preddog-2018' };
  const held = A.traversalHoundFrameV246(animal, { ...pose, distance: 37 });
  assert.deepEqual(A.traversalHoundFrameV246(animal, { ...pose, distance: 37 }), held);
  assert.equal(A.traversalHoundFrameV246(animal, { ...pose, moving: false, speed: 0 }).clip, 'idle');
  assert.equal(A.traversalHoundFrameV246(animal, pose, { biting: true }).clip, 'bite');
  assert.equal(A.traversalHoundFrameV246(animal, pose, { reducedMotion: true, biting: true }).clip, 'idle');
});

test('V246 : original companions preserve their own body and never borrow a film hound cycle', () => {
  for (const identity of ['breche', 'original-companion-01', 'original-companion-02']) {
    const frame = A.traversalHoundFrameV246({ id: 'recruited-animal-0001', catalogueId: identity }, pose);
    assert.ok(frame); assert.equal(frame.clip, 'held');
    assert.equal(frame.src, K.houndCatalogueEntryV147(identity).imagePath);
    assert.equal(A.traversalHoundSourcesV246({ id: identity }).length, 0);
  }
});

test('V246 : new departure snapshots preserve the hound catalogue identity without changing legacy snapshots', () => {
  const save = S.defaultSave('2026-12-08T14:00:00.000Z');
  let state = H.emptyHuntingHoundsV147();
  const recruited = H.recruitHoundV147(state, { id: 'hound-test-246', name: 'Test hound', catalogueId: 'user-preddog-2018' });
  assert.equal(recruited.ok, true);
  state = H.selectHoundForHuntV147(recruited.state, recruited.state.hounds[0].id).state;
  save.houndsV147 = state;
  const old = C.traversalCompanionsV236(save), current = C.traversalCompanionsV236(save, true);
  assert.equal(old[0].catalogueId, undefined);
  assert.equal(current[0].catalogueId, 'user-preddog-2018');
  assert.equal(current[0].id, old[0].id, 'saved individual identity is not replaced by the catalogue ID');
});
