import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './app/game/systems/pitCombat';
export * from './app/game/systems/pitBadlandsArenaV1';
export * from './app/game/systems/pitBadlandsDestructionV1';
export * from './app/game/systems/pitScreenArenas';
export * from './app/game/systems/pitLoreStages';
export * from './app/game/systems/pitCharacterStages';
export * from './app/game/pitArenaProduction';
export * from './app/game/pitArenaRendering';`, resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const arena = api.PIT_BADLANDS_AMBER_CAVE_V1, art = api.PIT_BADLANDS_AMBER_CAVE_ART_V1;

test('the cave is selectable under Badlands and associated with the existing Dek and Kwei identities', () => {
  assert.equal(api.PIT_ARENA_IDS.filter(id => id === arena.id).length, 1);
  assert.equal(api.PIT_ARENAS[arena.id].name, 'Caverne ambrée · Yautja Prime');
  assert.equal(api.getPitScreenArenaMetadata(arena.id).workId, 'badlands-2025');
  assert.equal(api.getPitLoreStage(arena.id).sourceUrl, art.sourceUrls[0]);
  for (const fighter of ['user-dek', 'user-kwei']) {
    assert.equal(api.getPitCharacterStageAssociation(fighter).stageId, arena.id);
    assert.equal(api.getPitCharacterStageAssociation(fighter).exactGeometryCertified, false);
  }
  assert.equal(art.status, 'generated-review-pending');
  assert.equal(api.resolvePitArenaProductionKit(arena.id), null, 'a panorama cannot pretend to be a six-plane kit');
  assert.deepEqual(api.getPitArenaArtPaths(arena.id), [art.path, api.BADLANDS_CRYSTAL_ART_V1]);
});

test('native duels, collision boundaries, rematch and checkpoint recovery use the cave', () => {
  let state = api.createPitCombatState('user-dek', 'user-kwei', { arenaId: arena.id, mode: 'training' });
  for (let tick = 0; tick < 400; tick++) state = api.stepPitCombat(state, [{ left: true }, { right: true }]);
  assert(state.fighters[0].x >= arena.leftWall && state.fighters[1].x <= arena.rightWall);
  assert.equal(state.arenaId, arena.id);
  const restored = api.deserializePitCombat(api.serializePitCombat(state));
  assert.deepEqual(restored, state);
  assert.deepEqual(api.stepPitCombat(restored, [{ right: true }, { left: true }]), api.stepPitCombat(state, [{ right: true }, { left: true }]));
  assert.equal(api.rematchPitCombat(state).arenaId, arena.id);
  assert.equal(api.PIT_ARENAS[arena.id].competitiveHazards, false);
});

test('selected cave loads its panorama and crystal, while match renders only backdrop and floor', async () => {
  const originalImage = globalThis.Image;
  const requests = [];
  globalThis.Image = class {
    naturalWidth = 1920; naturalHeight = 1080;
    set src(value) { this.value = value; if (value) { requests.push(value); queueMicrotask(() => this.onload?.()); } }
    get src() { return this.value; }
  };
  try {
    const bank = await api.loadPitArenaArt(arena.id);
    assert(api.isPitArenaArtBankReady(bank, arena.id));
    assert.deepEqual(requests, [art.path, api.BADLANDS_CRYSTAL_ART_V1]);
    assert.deepEqual(api.getPitArenaFloorCrop(api.PIT_ARENA_ART_DEFINITIONS[arena.id], { naturalWidth: 1920, naturalHeight: 1080 }), [0, 1080 * .686, 1920, 1080 * .06]);
    const calls = [];
    const context = new Proxy({ globalAlpha: 1 }, { get(target, key) { return target[key] ?? ((...args) => { if (key === 'drawImage') calls.push(args); }); } });
    const state = api.createPitCombatState('user-dek', 'user-kwei', { arenaId: arena.id });
    const camera = { arenaId: arena.id, centerX: 480, centerY: 270, zoom: 1, frame: 0, mode: 'fixed', targetZoom: 1 };
    const result = api.drawPitArenaBackdrop(context, state, camera, bank);
    assert.deepEqual(result.drawnPlanes, ['P0', 'P4']);
    assert.deepEqual(result.missingPaths, []);
    assert(calls.length > 1);
    assert(calls.every(call => call[1] >= 0 && call[2] >= 0 && call[1] + call[3] <= 1920 && call[2] + call[4] <= 1080));
    assert.deepEqual(api.drawPitArenaForeground(context, state, camera, bank).drawnPlanes, []);
  } finally { if (originalImage === undefined) delete globalThis.Image; else globalThis.Image = originalImage; }
});

test('an absent panorama keeps launch blocked, with no substitution from a different stage', async () => {
  const originalImage = globalThis.Image;
  const requests = [];
  globalThis.Image = class {
    set src(value) { this.value = value; if (value) { requests.push(value); queueMicrotask(() => this.onerror?.()); } }
    get src() { return this.value; }
  };
  try {
    const bank = await api.loadPitArenaArt(arena.id);
    assert.equal(api.isPitArenaArtBankReady(bank, arena.id), false);
    assert.deepEqual([...bank.failedPaths], [art.path, api.BADLANDS_CRYSTAL_ART_V1]);
    assert.deepEqual(requests, [art.path, api.BADLANDS_CRYSTAL_ART_V1]);
    assert.equal(bank.images.size, 0);
  } finally { if (originalImage === undefined) delete globalThis.Image; else globalThis.Image = originalImage; }
});
