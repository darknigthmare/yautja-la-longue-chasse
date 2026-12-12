import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const saves = source.load('app/game/save.ts');
const masks = source.load('app/game/systems/biomaskCampaignV2.ts');
const lifecycle = source.load('app/game/systems/biomaskLifecycleV1.ts');
const OWNER = '2026-12-10T12:00:00.000Z';
const KEY = saves.SAVE_STORAGE_KEY;
const actor = { x: 90, y: 440, alive: true, grounded: true, dropPosition: { x: 114, y: 440 } };
const workshop = { ownerCreatedAt: OWNER, kind: 'ship-armory', inInteractionRange: true,
  huntActive: false, active: true, accessible: true, paused: false };
function storage() {
  const data = new Map();
  return { data, full: false, failReadback: false, writes: 0,
    getItem(key) { if (this.failReadback && this.writes > 0) { this.failReadback = false; throw Error('Readback failed'); } return data.get(key) ?? null; },
    setItem(key, text) { if (this.full) throw Error('Quota'); this.writes++; data.set(key, text); },
    removeItem(key) { data.delete(key); } };
}
function fixture({ lost = false, active = false } = {}) {
  const save = saves.defaultSave(OWNER); save.profile.clanMarks = 30;
  const initial = masks.initializeBiomaskCampaignV2(undefined, OWNER).state;
  const start = masks.startBiomaskSortieV2(initial, { ownerCreatedAt: OWNER, expectedRevision: 0,
    maskId: 'jungle', missionId: 'jungle-vey', runId: 'save:biomask:1' });
  let runtime = lifecycle.damageBiomaskV1(start.flight.seed, { amount: 63, hit: 'head' }, actor).state;
  if (lost || active) runtime = lifecycle.stepBiomaskV1(lifecycle.commandBiomaskV1(runtime, { type: 'drop' }, actor).state, 5, actor).state;
  const next = active
    ? masks.recordBiomaskCheckpointV2(start.state, masks.biomaskCheckpointFromRuntimeV2(start.flight, runtime, 12))
    : masks.settleBiomaskSortieV2(start.state, masks.biomaskReturnFromRuntimeV2(start.flight, runtime, 12, 'extracted'));
  assert(next.ok, next.message); save.biomaskCampaignV2 = next.state;
  return save;
}
function repair(save) {
  const ledger = save.biomaskCampaignV2;
  const result = masks.applyBiomaskWorkshopV2(ledger, { type: 'repair', maskId: 'jungle', expectedRevision: ledger.revision },
    workshop, save.profile.clanMarks);
  assert(result.ok, result.message);
  return { ...save, biomaskCampaignV2: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
}

test('legacy saves keep the campaign mask field absent through normalization, durable reload and export', () => {
  const save = saves.defaultSave(OWNER), store = storage();
  assert.equal(saves.normalizeSave(save).biomaskCampaignV2, undefined);
  assert(saves.writeSaveWithStatus(save, store, KEY).persisted);
  const loaded = saves.loadSaveWithStatus(store, KEY); assert(loaded.loaded);
  assert.equal(loaded.save.biomaskCampaignV2, undefined);
  const portable = saves.parseSaveImport(saves.exportSave(loaded.save));
  assert(portable.save); assert.equal(portable.save.biomaskCampaignV2, undefined);
});

test('damage, loss and live ground checkpoints survive export and reload without repair or shared references', () => {
  for (const options of [{}, { lost: true }, { active: true }]) {
    const save = fixture(options), before = structuredClone(save.biomaskCampaignV2), store = storage();
    const write = saves.writeSaveWithStatus(save, store, KEY); assert(write.persisted, write.failure);
    const loaded = saves.loadSaveWithStatus(store, KEY); assert(loaded.loaded, loaded.failure);
    assert.deepEqual(loaded.save.biomaskCampaignV2, before);
    const portable = saves.parseSaveImport(saves.exportSave(loaded.save)); assert(portable.save, portable.failure);
    assert.deepEqual(portable.save.biomaskCampaignV2, before);
    const normalized = saves.normalizeSave(save); normalized.biomaskCampaignV2.pieces[0].condition = 99;
    if (normalized.biomaskCampaignV2.activeSortie) normalized.biomaskCampaignV2.activeSortie.latest.runtime.ground.x = 999;
    assert.deepEqual(save.biomaskCampaignV2, before);
  }
});

test('corrupt, foreign and future mask ledgers remain protected instead of loading an older pristine backup', () => {
  for (const raw of [null, {}, { ...fixture().biomaskCampaignV2, version: 3 },
    { ...fixture().biomaskCampaignV2, ownerCreatedAt: '2026-01-01T00:00:00.000Z' },
    { ...fixture().biomaskCampaignV2, pieces: [{ maskId: 'jungle', condition: 101, disposition: 'carried' }] }]) {
    const store = storage();
    assert(saves.writeSaveWithStatus(saves.defaultSave(OWNER), store, KEY).persisted);
    const save = fixture(); assert(saves.writeSaveWithStatus(save, store, KEY).persisted);
    const invalid = { ...save, biomaskCampaignV2: raw };
    assert.throws(() => saves.normalizeSave(invalid));
    const parsed = saves.parseSaveImport(JSON.stringify(invalid));
    assert.equal(parsed.save, null); assert.equal(parsed.protectedBiomaskCampaignV2, true);
    assert.equal(parsed.failure, raw?.version === 3 ? 'future-version' : 'invalid-save');
    store.data.set(KEY, JSON.stringify(invalid)); const before = [...store.data];
    const loaded = saves.loadSaveWithStatus(store, KEY);
    assert.equal(loaded.loaded, false); assert.notEqual(loaded.source, 'backup');
    assert.deepEqual([...store.data], before);
    const attempt = saves.writeSaveWithStatus(save, store, KEY);
    assert.equal(attempt.persisted, false); assert.equal(attempt.failure, 'protected-save');
    assert.deepEqual([...store.data], before);
  }
});

test('campaign writes reject deleted wear, silent healing and fake higher-revision restoration', () => {
  const save = fixture({ lost: true }), store = storage();
  assert(saves.writeSaveWithStatus(save, store, KEY).persisted);
  const absent = structuredClone(save); delete absent.biomaskCampaignV2;
  const healed = structuredClone(save); healed.biomaskCampaignV2.pieces[0].condition = 100;
  const revived = structuredClone(save); revived.biomaskCampaignV2.revision++;
  revived.biomaskCampaignV2.pieces[0].disposition = 'carried';
  for (const candidate of [absent, healed, revived]) {
    const before = [...store.data], result = saves.writeSaveWithStatus(candidate, store, KEY);
    assert.equal(result.persisted, false); assert.equal(result.failure, 'save-conflict');
    assert.deepEqual([...store.data], before);
  }
});

test('a workshop receipt and its exact clan-mark debit must commit together', () => {
  const initial = fixture(), store = storage(); assert(saves.writeSaveWithStatus(initial, store, KEY).persisted);
  const repaired = repair(initial);
  for (const marks of [30, 24, 22]) {
    const candidate = { ...repaired, profile: { ...repaired.profile, clanMarks: marks } };
    const result = saves.writeSaveWithStatus(candidate, store, KEY);
    assert.equal(result.persisted, false); assert.equal(result.failure, 'save-conflict');
  }
  assert(saves.writeSaveWithStatus(repaired, store, KEY).persisted);
  const loaded = saves.loadSaveWithStatus(store, KEY); assert(loaded.loaded);
  assert.equal(loaded.save.profile.clanMarks, 23); assert.equal(loaded.save.biomaskCampaignV2.pieces[0].condition, 100);
  assert(saves.writeSaveWithStatus(loaded.save, store, KEY).persisted);
  assert.equal(saves.loadSaveWithStatus(store, KEY).save.profile.clanMarks, 23);
});

test('quota failure preserves the previous durable damage and balance, then retry charges exactly once', () => {
  const initial = fixture(), store = storage(); assert(saves.writeSaveWithStatus(initial, store, KEY).persisted);
  const repaired = repair(initial), before = [...store.data]; store.full = true;
  const failed = saves.writeSaveWithStatus(repaired, store, KEY);
  assert.equal(failed.persisted, false); assert.equal(failed.failure, 'write-failed');
  assert.deepEqual([...store.data], before);
  const unchanged = saves.loadSaveWithStatus(store, KEY).save;
  assert.equal(unchanged.profile.clanMarks, 30); assert.equal(unchanged.biomaskCampaignV2.pieces[0].condition, 37);
  store.full = false;
  const confirmed = saves.writeSaveWithStatus(repaired, store, KEY); assert(confirmed.persisted, confirmed.failure);
  const reloaded = saves.loadSaveWithStatus(store, KEY).save;
  assert.equal(reloaded.profile.clanMarks, 23); assert.equal(reloaded.biomaskCampaignV2.pieces[0].condition, 100);
});

test('a V1 terminal runtime is adopted and settled in one durable transition without dropping its damage', () => {
  const save = fixture(), store = storage(); assert(saves.writeSaveWithStatus(save, store, KEY).persisted);
  const runtime = lifecycle.damageBiomaskV1(lifecycle.createBiomaskLifecycleV1('jungle'), { amount: 80, hit: 'head' }, actor).state;
  const result = masks.importLegacyBiomaskReturnV2(save.biomaskCampaignV2, { ownerCreatedAt: OWNER,
    expectedRevision: save.biomaskCampaignV2.revision, runId: 'legacy:sidecar', missionId: 'jungle-vey',
    maskId: 'jungle', runtime, sequence: 50, outcome: 'abandoned' });
  assert(result.ok, result.message);
  const written = saves.writeSaveWithStatus({ ...save, biomaskCampaignV2: result.state }, store, KEY);
  assert(written.persisted, written.failure);
  const loaded = saves.loadSaveWithStatus(store, KEY).save;
  assert.equal(loaded.biomaskCampaignV2.pieces[0].condition, 20);
  assert.equal(loaded.biomaskCampaignV2.activeSortie, null);
  assert.equal(loaded.biomaskCampaignV2.lastReturn.legacy, true);
});
