import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const campaign = qa.load('app/game/fieldSupplyCampaignV3.ts');
const supplies = qa.load('app/game/systems/fieldSupplyV3.ts');
const S = 'wolf-trace-syringe', C = 'wolf-cleaner';
const OWNER = '2026-12-08T14:00:00.000Z';
const key = saves.SAVE_STORAGE_KEY;
function fixture() {
  const save = saves.defaultSave(OWNER); save.profile.clanMarks = 100;
  save.inventory.unlockedGearIds.push(S, C); save.loadout.gearIds = [S, C];
  const migrated = campaign.campaignFieldSupplyStateV3(save); assert(migrated.ok);
  save.fieldSupplyV3 = migrated.state; save.fieldSupplyV3.supplies[S] = 0;
  return save;
}
function storage() {
  const data = new Map();
  return { data, full: false, writes: 0, get length() { return data.size; }, key(i) { return [...data.keys()][i] ?? null; },
    getItem(name) { return data.get(name) ?? null; },
    setItem(name, text) { if (this.full) throw Error('Quota'); this.writes++; data.set(name, text); },
    removeItem(name) { data.delete(name); } };
}
function restocked(save) {
  const access = campaign.campaignFieldSupplyAccessV3(save);
  const result = supplies.applyFieldSupplyRestockV3(save.fieldSupplyV3,
    { gearId: S, quantity: 1, expectedRevision: save.fieldSupplyV3.revision },
    { ...access, roomId: 'reconnaissance', locationId: 'clan-ship:reconnaissance', ownerDistancePx: 20,
      active: true, accessible: true, paused: false, huntActive: false }, save.profile.clanMarks);
  assert(result.ok, result.message);
  return { ...save, fieldSupplyV3: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
}

test('absent legacy ledgers remain absent through normalizing, writing and portable import', () => {
  const save = saves.defaultSave(OWNER), store = storage();
  assert.equal(saves.normalizeSave(save).fieldSupplyV3, undefined);
  assert(saves.writeSaveWithStatus(save, store, key).persisted);
  const loaded = saves.loadSaveWithStatus(store, key); assert(loaded.loaded);
  assert.equal(loaded.save.fieldSupplyV3, undefined);
  const parsed = saves.parseSaveImport(saves.exportSave(loaded.save)); assert(parsed.save);
  assert.equal(parsed.save.fieldSupplyV3, undefined);
});

test('empty stocks and active leases roundtrip without refill or shared references', () => {
  const save = fixture();
  const start = campaign.prepareCampaignFieldSupplyV3(save, 'field-supply-save:1', 'jungle-vey'); assert(start.ok);
  save.fieldSupplyV3 = start.state;
  const before = structuredClone(save.fieldSupplyV3), store = storage();
  assert(saves.writeSaveWithStatus(save, store, key).persisted);
  const loaded = saves.loadSaveWithStatus(store, key); assert(loaded.loaded);
  assert.deepEqual(loaded.save.fieldSupplyV3, before);
  const normalized = saves.normalizeSave(save); normalized.fieldSupplyV3.activeSortie.lease.runId = 'changed-copy';
  normalized.fieldSupplyV3.activeSortie.slots[0].charges = 1;
  assert.deepEqual(save.fieldSupplyV3, before);
  const parsed = saves.parseSaveImport(saves.exportSave(loaded.save)); assert(parsed.save, parsed.failure);
  assert.deepEqual(parsed.save.fieldSupplyV3, before);
});

test('invalid, foreign and future ledgers are protected and never fall back to an older full reserve', () => {
  for (const raw of [null, {}, { ...fixture().fieldSupplyV3, version: 4 },
    { ...fixture().fieldSupplyV3, ownerCreatedAt: '2026-12-01T14:00:00.000Z' },
    { ...fixture().fieldSupplyV3, supplies: { [S]: 100, [C]: 2 } }]) {
    const save = fixture(), store = storage();
    assert(saves.writeSaveWithStatus(save, store, key).persisted);
    const changed = restocked(save); assert(saves.writeSaveWithStatus(changed, store, key).persisted);
    const invalid = { ...changed, fieldSupplyV3: raw };
    assert.throws(() => saves.normalizeSave(invalid));
    const parsed = saves.parseSaveImport(JSON.stringify(invalid)); assert.equal(parsed.save, null);
    assert.equal(parsed.protectedFieldSupplyV3, true);
    store.data.set(key, JSON.stringify(invalid)); const prior = [...store.data];
    const loaded = saves.loadSaveWithStatus(store, key); assert.equal(loaded.loaded, false);
    assert.notEqual(loaded.source, 'backup'); assert.deepEqual([...store.data], prior);
    const attempt = saves.writeSaveWithStatus(changed, store, key);
    assert.equal(attempt.persisted, false); assert.equal(attempt.failure, 'protected-save'); assert.deepEqual([...store.data], prior);
  }
});

test('ordinary campaign writes cannot delete, rewind or alter a ledger at the same revision', () => {
  const initial = fixture(), store = storage(); assert(saves.writeSaveWithStatus(initial, store, key).persisted);
  const changed = restocked(initial); assert(saves.writeSaveWithStatus(changed, store, key).persisted);
  const absent = { ...changed }; delete absent.fieldSupplyV3;
  const sameRevision = structuredClone(changed); sameRevision.fieldSupplyV3.supplies[S] = 3;
  for (const candidate of [absent, initial, sameRevision]) {
    const before = [...store.data], result = saves.writeSaveWithStatus(candidate, store, key);
    assert.equal(result.persisted, false); assert.equal(result.failure, 'save-conflict'); assert.deepEqual([...store.data], before);
  }
  assert.deepEqual(saves.loadSaveWithStatus(store, key).save.fieldSupplyV3, changed.fieldSupplyV3);
});

test('quota failure leaves stock and clan marks together in the previous durable save', () => {
  const initial = fixture(), store = storage(); assert(saves.writeSaveWithStatus(initial, store, key).persisted);
  const changed = restocked(initial), before = [...store.data]; store.full = true;
  const refused = saves.writeSaveWithStatus(changed, store, key); assert.equal(refused.persisted, false);
  assert.deepEqual([...store.data], before);
  const loaded = saves.loadSaveWithStatus(store, key); assert(loaded.loaded);
  assert.equal(loaded.save.profile.clanMarks, 100); assert.equal(loaded.save.fieldSupplyV3.supplies[S], 0);
  store.full = false;
  const written = saves.writeSaveWithStatus(changed, store, key); assert(written.persisted, written.failure);
  const reloaded = saves.loadSaveWithStatus(store, key); assert.equal(reloaded.save.profile.clanMarks, 98);
  assert.equal(reloaded.save.fieldSupplyV3.supplies[S], 1);
});
