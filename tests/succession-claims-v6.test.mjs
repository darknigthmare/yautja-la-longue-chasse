import test from 'node:test';
import assert from 'node:assert/strict';
import { successionQaV6, successionFixturesV6 } from './helpers/succession-v6-fixture.mjs';

const qa = await successionQaV6({ canvas: false, modules: ['app/game/systems/campaignSlots.ts'] });
const S = qa.load('app/game/systems/campaignSlots.ts'), saves = qa.load('app/game/save.ts');
const H = qa.load('app/game/systems/heritageV152.ts'), f = successionFixturesV6(qa);
const MAIN = saves.SAVE_STORAGE_KEY, clone = value => JSON.parse(JSON.stringify(value));
const previousNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { async request(_name, _options, callback) { return callback({ name: 'test-lock' }); } } } });
test.after(() => { if (previousNavigator) Object.defineProperty(globalThis, 'navigator', previousNavigator); else delete globalThis.navigator; });
function store(entries = []) {
  const values = new Map(entries), writes = [];
  return { values, writes, get length() { return values.size; }, key(index) { return [...values.keys()][index] ?? null; },
    getItem(key) { return values.get(key) ?? null; }, setItem(key, value) { writes.push(key); values.set(key, value); }, removeItem(key) { writes.push(key); values.delete(key); } };
}
const document = (storage, id) => JSON.parse(storage.getItem(S.campaignSlotStorageKey(id)));
const snapshot = storage => [...storage.values].sort(([a], [b]) => a.localeCompare(b));
const changeJson = (storage, key, change) => { const data = JSON.parse(storage.getItem(key)); change(data); storage.values.set(key, JSON.stringify(data)); };
const claimId = H.testamentIdV152(f.owner);
async function sourceStorage() {
  const ancestor = f.retired(), storage = store([[MAIN, JSON.stringify(ancestor)]]);
  const migrated = await S.migrateLegacyCampaignSlot(storage); assert.equal(migrated.ok, true, migrated.message);
  return storage;
}
async function withHeir() {
  const storage = await sourceStorage();
  const result = await S.createHeirCampaignSlot(2, 'Premier descendant', 1, storage);
  assert.equal(result.ok, true, result.message); return storage;
}
async function replace(storage, id = 2) {
  const doc = document(storage, id);
  const result = await S.replaceCampaignSlot(id, 'Une autre vie', { expectedRevision: doc.revision, expectedOwnerCreatedAt: doc.ownerCreatedAt }, storage);
  assert.equal(result.ok, true, result.message); return result;
}
function assertClaimed(storage, slotId = 1) {
  const offer = S.loadCampaignSlots(storage).heritageOffers?.find(row => row.slotId === slotId);
  assert.ok(offer, 'the source testament remains readable'); assert.equal(offer.claimed, true);
  const before = snapshot(storage), again = S.prepareHeirCampaignSlotV6(3, 'Duplicata interdit', slotId, storage);
  assert.equal(again.ok, false); assert.deepEqual(snapshot(storage), before);
}

test('a newly created heir seeds its durable claim and repeated replacements retain it in both slot copies', async () => {
  const storage = await withHeir();
  assert.ok(document(storage, 2).inheritedTestamentsV6?.includes(claimId));
  await replace(storage); await replace(storage);
  assert.ok(document(storage, 2).inheritedTestamentsV6?.includes(claimId));
  const backup = JSON.parse(storage.getItem(S.campaignSlotStorageKey(2) + '.backup'));
  assert.ok(backup.inheritedTestamentsV6?.includes(claimId));
  assert.equal(H.heritageClaimOfCampaignV152(document(storage, 2).checkpoints[0].archive.campaign), null);
  assertClaimed(storage);
});

test('legacy replacement archives without a receipt index still reserve the actual old inheritance', async () => {
  const storage = await withHeir(); await replace(storage); await replace(storage);
  for (const [key, raw] of [...storage.values]) {
    if (!key.startsWith(S.campaignSlotStorageKey(2))) continue;
    const data = JSON.parse(raw);
    // Admission: the pre-V6 slot shape and its already existing immutable rescues.
    delete data.inheritedTestamentsV6; if (data.slot) delete data.slot.inheritedTestamentsV6;
    storage.values.set(key, JSON.stringify(data));
  }
  const rescues = [...storage.values.keys()].filter(key => key.startsWith(S.campaignSlotStorageKey(2) + '.replaced.'));
  assert.equal(rescues.length, 2); assertClaimed(storage);
});

test('a backup-only claim joins both primary and backup on the next replacement', async () => {
  const storage = await withHeir(); await replace(storage); await replace(storage);
  const key = S.campaignSlotStorageKey(2);
  changeJson(storage, key, value => { delete value.inheritedTestamentsV6; });
  // The primary is an unrelated new campaign. Only its older backup/receipts reserve the original.
  await replace(storage);
  assert.ok(document(storage, 2).inheritedTestamentsV6.includes(claimId));
  assert.ok(JSON.parse(storage.getItem(key + '.backup')).inheritedTestamentsV6.includes(claimId));
  storage.values.set(key, '{damaged-primary');
  const recovery = await S.recoverCampaignSlot(2, storage); assert.equal(recovery.ok, true, recovery.message);
  assertClaimed(storage);
});

test('ordinary autosave rotation retains a claim formerly present only in the slot backup', async () => {
  const storage = await withHeir(); await replace(storage); await replace(storage);
  const key = S.campaignSlotStorageKey(2);
  changeJson(storage, key, value => { delete value.inheritedTestamentsV6; });
  for (let count = 0; count < 2; count++) {
    const current = JSON.parse(storage.getItem(MAIN));
    const written = saves.writeSaveWithStatus({ ...current, profile: { ...current.profile, playTimeSeconds: current.profile.playTimeSeconds + 1 } }, storage);
    assert.equal(written.persisted, true, written.failure);
    const saved = await S.saveCampaignCheckpoint(2, { kind: 'auto', expectedRevision: document(storage, 2).revision }, storage);
    assert.equal(saved.ok, true, saved.message);
  }
  assert.ok(document(storage, 2).inheritedTestamentsV6?.includes(claimId));
  assert.ok(JSON.parse(storage.getItem(key + '.backup')).inheritedTestamentsV6?.includes(claimId));
  assertClaimed(storage);
});

test('a working backup reserves a received legacy even when the readable primary belongs to the ancestor', async () => {
  const storage = await sourceStorage(), ancestor = f.retired();
  const received = H.receiveHeritageV152(saves.defaultSave('2026-12-06T10:00:00.000Z'), ancestor.heritageV152.testament, new Set(), '2026-12-06T10:00:00.000Z');
  assert.equal(received.ok, true);
  storage.values.set(MAIN + '.backup', JSON.stringify(received.save));
  assertClaimed(storage);
});

test('unreadable or future working backup cannot be ignored while preparing a transmission', async () => {
  for (const raw of ['{broken', JSON.stringify({ version: saves.SAVE_VERSION + 1 })]) {
    const storage = await sourceStorage(); storage.values.set(MAIN + '.backup', raw);
    const before = snapshot(storage), prepared = S.prepareHeirCampaignSlotV6(2, 'Refus', 1, storage);
    assert.equal(prepared.ok, false); assert.deepEqual(snapshot(storage), before);
  }
});

test('an imported different owner cannot receive the same testament as an existing heir', async () => {
  const storage = await withHeir(), source = f.retired();
  const duplicate = H.receiveHeritageV152(saves.defaultSave('2026-12-07T10:00:00.000Z'), source.heritageV152.testament,
    new Set(), '2026-12-07T10:00:00.000Z'); assert.equal(duplicate.ok, true);
  const before = snapshot(storage), prepared = S.prepareCampaignSlotImport(3, saves.exportSave(duplicate.save), storage);
  assert.equal(prepared.ok, false); assert.deepEqual(snapshot(storage), before);
});

test('a valid imported heir of a different ancestral testament remains importable', async () => {
  const storage = await withHeir(), older = f.elder(); older.createdAt = '2026-11-29T10:00:00.000Z';
  const ancestor = f.retired(f.sealed(older));
  const received = H.receiveHeritageV152(saves.defaultSave('2026-12-08T10:00:00.000Z'), ancestor.heritageV152.testament,
    new Set(), '2026-12-08T10:00:00.000Z'); assert.equal(received.ok, true);
  const prepared = S.prepareCampaignSlotImport(3, saves.exportSave(received.save), storage);
  assert.equal(prepared.ok, true, prepared.message);
  const imported = await S.importCampaignSlot(prepared.preview, storage); assert.equal(imported.ok, true, imported.message);
  assert.ok(document(storage, 3).inheritedTestamentsV6.includes(ancestor.heritageV152.testament.id));
});

test('recovery of an invalid workspace keeps a recognizable heritage claim before switching to a readable checkpoint', async () => {
  const storage = await sourceStorage(), source = f.retired();
  const received = H.receiveHeritageV152(saves.defaultSave('2026-12-06T10:00:00.000Z'), source.heritageV152.testament,
    new Set(), '2026-12-06T10:00:00.000Z'); assert.equal(received.ok, true);
  // Broken unrelated field: the whole save is invalid, but its inheritance ID is readable.
  const broken = JSON.stringify({ ...received.save, profile: null });
  assert.equal(saves.parseSaveImport(broken).save, null);
  storage.values.set(MAIN, broken); storage.values.set(MAIN + '.backup', broken);
  const recovered = await S.recoverCampaignWorkspace(1, 'auto-1', { expectedRevision: document(storage, 1).revision }, storage);
  assert.equal(recovered.ok, true, recovered.message);
  assertClaimed(storage);
});

test('last-resort recovery carries a recognizable claim into the new slot before a later ancestral reimport', async () => {
  const ancestor = f.retired();
  const received = H.receiveHeritageV152(saves.defaultSave('2026-12-06T10:00:00.000Z'), ancestor.heritageV152.testament,
    new Set(), '2026-12-06T10:00:00.000Z'); assert.equal(received.ok, true);
  const broken = JSON.stringify({ ...received.save, profile: null });
  const storage = store([[MAIN, broken], [MAIN + '.backup', broken]]);
  const recovered = await S.recoverAsNewCampaignSlot(1, 'Reprise', storage); assert.equal(recovered.ok, true, recovered.message);
  const prepared = S.prepareCampaignSlotImport(2, saves.exportSave(ancestor), storage); assert.equal(prepared.ok, true, prepared.message);
  const imported = await S.importCampaignSlot(prepared.preview, storage); assert.equal(imported.ok, true, imported.message);
  assertClaimed(storage, 2);
});

test('future and damaged recognized replacement archives protect their possible claims', async () => {
  for (const corrupt of [data => { data.version = 99; }, data => { delete data.latest; }]) {
    const storage = await withHeir(); await replace(storage); await replace(storage);
    const rescue = [...storage.values.keys()].find(key => key.startsWith(S.campaignSlotStorageKey(2) + '.replaced.'));
    assert.ok(rescue); changeJson(storage, rescue, corrupt);
    const before = snapshot(storage), prepared = S.prepareHeirCampaignSlotV6(3, 'Refus protégé', 1, storage);
    assert.equal(prepared.ok, false);
    assert.ok(['future-version', 'protected-save', 'invalid-archive'].includes(prepared.failure), prepared.message);
    assert.deepEqual(snapshot(storage), before);
  }
});

test('adding a recognized replacement archive after review invalidates its frozen claim inventory', async () => {
  const storage = await sourceStorage(), prepared = S.prepareHeirCampaignSlotV6(2, 'Descendant', 1, storage);
  assert.equal(prepared.ok, true, prepared.message);
  const old = document(storage, 1);
  storage.values.set(S.campaignSlotStorageKey(3) + '.replaced.' + encodeURIComponent(old.ownerCreatedAt),
    JSON.stringify({ format: 'yautja-replaced-campaign', version: 1, slot: { ...old, id: 3 }, latest: old.checkpoints[0].archive }));
  const before = snapshot(storage), confirmed = await S.confirmHeirCampaignSlotV6(prepared.preview, storage);
  assert.equal(confirmed.ok, false); assert.deepEqual(snapshot(storage), before);
});

test('a malformed or duplicated durable claim list blocks a new succession without dropping either document', async () => {
  for (const receipt of [[claimId, claimId], ['testament:unknown-date']]) {
    const storage = await withHeir(); changeJson(storage, S.campaignSlotStorageKey(2), doc => { doc.inheritedTestamentsV6 = clone(receipt); });
    const before = snapshot(storage), prepared = S.prepareHeirCampaignSlotV6(3, 'Refus', 1, storage);
    assert.equal(prepared.ok, false); assert.deepEqual(snapshot(storage), before);
  }
});
