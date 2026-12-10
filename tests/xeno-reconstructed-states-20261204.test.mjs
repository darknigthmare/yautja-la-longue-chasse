import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const recovered = JSON.parse(fs.readFileSync('app/game/data/buriedCradleRecoveredStates20261204.json', 'utf8'));
const art = JSON.parse(fs.readFileSync('app/game/data/buriedCradleArt.json', 'utf8'));
const receipt = JSON.parse(fs.readFileSync('production/lost-assets-recovery-20261204/xeno-prime.json', 'utf8'));
const runtime = qa.load('app/game/systems/buriedCradleRecoveredStates20261204.ts');
const library = qa.load('app/game/systems/recentSpriteLibraryV85.ts');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

test('all eight selected reconstructions are native distinct PNGs linked to their actual source bases', () => {
  assert.equal(recovered.assets.length, 8);
  assert.equal(new Set(recovered.assets.map(a => a.sha256)).size, 8);
  assert.equal(Object.keys(art.assets).length, 156);
  for (const asset of recovered.assets) {
    const native = fs.readFileSync('public' + asset.src);
    assert.equal(native.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(sha256(native), asset.sha256);
    assert.equal(native.length, asset.bytes);
    assert.deepEqual([native.readUInt32BE(16), native.readUInt32BE(20)], [asset.width, asset.height]);
    assert.equal(native[25], 6, 'native PNG has RGBA colour type');
    assert(asset.sourceReferences.length > 0);
    for (const reference of asset.sourceReferences) {
      assert.equal(sha256(fs.readFileSync('public' + reference.src)), reference.sha256);
      const base = art.assets[reference.id.replace('XENO-BE-', '')];
      assert.equal(base.sha256, reference.sha256);
      assert.equal(base.src, reference.src);
    }
    assert.equal(asset.humanArtValidated, false);
    assert.equal(asset.canonicalFidelity, 'not-certified-1-to-1');
    assert.equal(asset.supersedesIdentityId, '', 'new pose must not supersede its intact base');
  }
});

test('all eight poses remain queryable in the source library and cannot become NPC bodies', () => {
  const selected = library.RECENT_SPRITE_ASSETS_V85.filter(a => a.packId === recovered.packs[0].id);
  assert.equal(selected.length, 8);
  for (const asset of selected) {
    assert(asset.kind === 'decor' || asset.kind === 'reference');
    assert.equal(asset.motionStatus, 'single-pose-static');
    assert(asset.label.includes(asset.sourceReferences[0].id.replace('XENO-BE-', '')));
    assert.equal(library.recentSpriteByIdV85(asset.id), asset);
  }
  assert.equal(library.RECENT_SPRITE_LIBRARY_V85.nativeXenoReconstructedStates20261204, 8);
});

test('authored pre-combat scenery stays intact and only its existing after states gain matching appendages', () => {
  const resolve = runtime.getBuriedCradleSceneryArtState20261204;
  const transitions = [];
  for (const scene of art.scenes) for (const item of scene.scenery) {
    assert.equal(resolve(item.id, item.after, false), item.id);
    const result = resolve(item.id, item.after, true);
    if (recovered.postBossStateByBase[item.id] && item.after) {
      assert.equal(result, recovered.postBossStateByBase[item.id]);
      transitions.push([scene.id, item.id, result]);
    } else assert.equal(result, item.after || null);
  }
  assert.deepEqual(transitions.map(([room, base]) => [room, base]), [['03', '037'], ['04', '044'], ['10', '044'], ['12', '037']]);
  assert.equal(resolve('037', undefined, true), null, 'no invented after state for an unauthored transition');
  assert.equal(resolve('029', '036', true), '036', 'reservoir drainage keeps its own authored state');
});

test('head recoil remains an explicit source pose with its original canvas frame and no invented combat state', () => {
  assert.equal(recovered.headRecoilRuntimeConnected, false);
  const head = recovered.stateDefinitions[recovered.headRecoilState];
  assert.deepEqual([head.width, head.height], [1671, 941]);
  assert.deepEqual(head.canvasFrame, [1672, 941]);
  assert.equal(head.baseId, '059');
  assert.equal(recovered.postBossStateByBase['059'], undefined);
  assert.equal(recovered.postBossStateByBase['095'], undefined);
  assert.equal(runtime.getBuriedCradleSceneryArtState20261204('059', '062', true), '062');
});

test('production scene renders the matching inactive art only after the existing boss-defeated transition', () => {
  const cradle = qa.load('app/game/systems/buriedCradle.ts');
  const snapshots = qa.load('app/game/systems/buriedCradleSnapshot.ts');
  const save = qa.load('app/game/save.ts').defaultSave('2026-12-04T00:00:00.000Z');
  for (const [roomId, baseId] of [['03', '037'], ['04', '044'], ['10', '044'], ['12', '037']]) {
    const newSrc = recovered.stateDefinitions[recovered.postBossStateByBase[baseId]].src;
    for (const defeated of [false, true]) {
      const progress = { ...cradle.createBuriedCradleProgress(), visitedRoomIds: [...cradle.CRADLE_ROOM_IDS],
        rootRingCut: true, bossDefeated: defeated };
      const run = cradle.createBuriedCradleRun(progress, 2);
      run.roomId = roomId;
      const snapshot = snapshots.snapshotBuriedCradleRun(run);
      const html = qa.render('app/game/BuriedCradleScene.tsx', { progress, snapshot, difficultyId: 'young-blood',
        appearance: save.appearance, loadout: save.loadout, onCheckpoint: () => true,
        onExtract: () => true, onExit: () => true });
      assert.equal(html.includes(newSrc), defeated, roomId + ' uses only its correct post-boss state');
      assert(!html.includes(recovered.stateDefinitions[recovered.headRecoilState].src), 'no invented head-recoil trigger');
    }
  }
});

test('receipt distinguishes reconstruction from recovered originals and excludes the discarded attempts', () => {
  assert.equal(receipt.selectedPngs, 8);
  assert.equal(receipt.sourceGitPngsVerified, 156);
  assert.equal(receipt.sourceGitMismatches, 0);
  assert.equal(recovered.summary.historicalOriginalsRecovered, 0);
  for (const row of receipt.selection) {
    assert.equal(row.originalHistoricalOutputRecovered, false);
    assert.equal(row.pixelEditsApplied, false);
    assert.equal(row.humanArtValidated, false);
    assert(recovered.assets.some(a => a.sha256 === row.sha256));
  }
  for (const discarded of receipt.excludedAttempts) {
    assert.equal(discarded.installed, false);
    assert(!recovered.assets.some(a => a.sha256 === discarded.sha256));
  }
});
