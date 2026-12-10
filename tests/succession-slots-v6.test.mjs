import assert from 'node:assert/strict';
import test from 'node:test';
import { successionQaV6, successionFixturesV6 } from './helpers/succession-v6-fixture.mjs';

const qa = await successionQaV6({ canvas: false, modules: ['app/game/systems/campaignSlots.ts', 'app/game/systems/originsV151.ts'] });
const slots = qa.load('app/game/systems/campaignSlots.ts'), saves = qa.load('app/game/save.ts');
const heritage = qa.load('app/game/systems/heritageV152.ts'), fixtures = successionFixturesV6(qa);
const key = slots.campaignSlotStorageKey, clone = value => JSON.parse(JSON.stringify(value));
const navigatorBefore = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const locks = { async request(_name, _options, callback) { return callback({ name: 'yautja-full-archive-transfer' }); } };
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } });
test.after(() => { if (navigatorBefore) Object.defineProperty(globalThis, 'navigator', navigatorBefore); else delete globalThis.navigator; });

function storage(entries = []) {
  const values = new Map(entries), writes = [];
  return { values, writes, get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: entry => values.get(entry) ?? null,
    setItem(entry, value) { writes.push(['set', entry]); values.set(entry, value); },
    removeItem(entry) { writes.push(['remove', entry]); values.delete(entry); } };
}
const bytes = store => [...store.values].sort(([a], [b]) => a.localeCompare(b));
async function source(input = fixtures.retired()) {
  const store = storage([[saves.SAVE_STORAGE_KEY, JSON.stringify(input)]]);
  const migrated = await slots.migrateLegacyCampaignSlot(store);
  assert.equal(migrated.ok, true, migrated.message); store.writes.length = 0;
  return { store, input, id: migrated.slotId };
}
function prepare(store, from = 1, to = 2, options = {}) {
  const result = slots.prepareHeirCampaignSlotV6(to, 'Taal — nouvelle vie', from, store,
    qa.load('app/game/systems/originsV151.ts').ORIGINS_V151[1].id, options);
  assert.equal(result.ok, true, result.message); assert.ok(result.preview);
  return result.preview;
}
const campaignIn = (store, id) => JSON.parse(store.getItem(key(id))).checkpoints[0].archive.campaign;

test('a living Elder seal remains visible but cannot create or prepare a descendant', async () => {
  const { store } = await source(fixtures.sealed()), before = bytes(store);
  const offer = slots.loadCampaignSlots(store).heritageOffers[0];
  assert.equal(offer.eligible, false); assert.equal(offer.claimed, false); assert.match(offer.reason, /retraite|active|clôture/);
  const preview = slots.prepareHeirCampaignSlotV6(2, 'Refusé', 1, store);
  assert.equal(preview.ok, false); assert.equal(preview.preview, null);
  assert.equal((await slots.createHeirCampaignSlot(2, 'Refusé', 1, store)).ok, false);
  assert.deepEqual(bytes(store), before); assert.equal(store.writes.length, 0);
});

test('the three real endings prepare read-only and preserve their sealed legend in one new hunter', async () => {
  for (const original of [fixtures.retired(), fixtures.deathClosed(), fixtures.sacrificed()]) {
    const { store } = await source(original), before = bytes(store);
    const preview = prepare(store, 1, 2, { trainingBody: 'feral-lean', hardcore: true });
    assert.deepEqual(bytes(store), before); assert.equal(store.writes.length, 0);
    assert.equal(preview.readout.allowed, true); assert.equal(preview.options.trainingBody, 'feral-lean');
    const result = await slots.confirmHeirCampaignSlotV6(preview, store);
    assert.equal(result.ok, true, result.message); assert.equal(result.slotId, 2);
    const heir = campaignIn(store, 2);
    assert.equal(heir.profile.honor, 100); assert.equal(heir.profile.rankId, 'young-blood');
    assert.equal(heir.statistics.missionsCompleted, 0); assert.equal(heir.trophies.length, 0);
    assert.equal(heir.prologue.status, 'active'); assert.equal(heir.appearance.bodyMorphId, 'feral');
    assert.equal(heir.hardcoreV155.ownerCreatedAt, heir.createdAt);
    assert.deepEqual(heir.heritageV152.inheritance.testament, original.heritageV152.testament);
    assert.equal(heir.heritageV152.inheritance.weapon.locationId, 'archives-des-lignees');
    assert.deepEqual(store.writes, [['set', key(2)]]);
    for (const [entry, value] of before) assert.equal(store.getItem(entry), value, entry);
  }
});

test('activation preserves the newest closed ancestor before starting the heir childhood', async () => {
  const { store } = await source(fixtures.sealed());
  store.values.set(saves.SAVE_STORAGE_KEY, JSON.stringify(fixtures.retired()));
  const preview = prepare(store), created = await slots.confirmHeirCampaignSlotV6(preview, store);
  assert.equal(created.ok, true, created.message);
  const activated = await slots.activateCampaignCheckpoint(2, created.checkpoint.id, { expectedRevision: 1 }, store);
  assert.equal(activated.ok, true, activated.message);
  assert.equal(activated.save.heritageV152.inheritance.bonusHonorApplied, 100);
  assert.equal(activated.save.prologue.status, 'active');
  const sourceDoc = JSON.parse(store.getItem(key(1)));
  const terminal = sourceDoc.checkpoints.find(item => item.id === sourceDoc.lastCheckpointId).archive.campaign;
  assert.ok(terminal.lifePathsV1.retirement);
  const old = sourceDoc.checkpoints.find(item => !item.archive.campaign.lifePathsV1?.retirement);
  assert.ok(old);
  const reopen = await slots.activateCampaignCheckpoint(1, old.id, { expectedRevision: sourceDoc.revision }, store);
  assert.equal(reopen.ok, false); assert.match(reopen.message, /retraite|rouvrir/);
  const actual = JSON.parse(store.getItem(saves.SAVE_STORAGE_KEY));
  assert.equal(actual.createdAt, activated.save.createdAt); assert.equal(actual.profile.honor, 100);
});

test('copied, edited and foreign-storage previews cannot write', async () => {
  const { store } = await source(), preview = prepare(store), before = bytes(store);
  assert.equal((await slots.confirmHeirCampaignSlotV6(clone(preview), store)).ok, false);
  const foreign = storage(bytes(store));
  assert.equal((await slots.confirmHeirCampaignSlotV6(preview, foreign)).ok, false);
  preview.heirName = 'Un autre choix';
  assert.equal((await slots.confirmHeirCampaignSlotV6(preview, store)).ok, false);
  assert.deepEqual(bytes(store), before); assert.deepEqual(bytes(foreign), before);
});

test('changed working progress, source slot, target, backup, or attachment invalidates the exact review', async () => {
  for (const change of [saves.SAVE_STORAGE_KEY, key(1), key(2), key(1) + '.backup', 'yautja-long-hunt.ship-progression']) {
    const { store } = await source(), preview = prepare(store);
    store.values.set(change, (store.getItem(change) ?? '') + ' ');
    const before = bytes(store); store.writes.length = 0;
    const result = await slots.confirmHeirCampaignSlotV6(preview, store);
    assert.equal(result.ok, false, change); assert.equal(result.failure, 'save-conflict', change);
    assert.deepEqual(bytes(store), before); assert.equal(store.writes.length, 0);
  }
});

test('source changes while waiting for the real lock and a lost menu generation both refuse before writing', async () => {
  const { store } = await source(), preview = prepare(store);
  const original = locks.request; let release;
  locks.request = async (_name, _options, callback) => new Promise(resolve => { release = () => resolve(callback({ name: 'lock' })); });
  try {
    const operation = slots.confirmHeirCampaignSlotV6(preview, store);
    await Promise.resolve();
    assert.equal(typeof release, 'function');
    store.values.set(saves.SAVE_STORAGE_KEY, JSON.stringify({ ...fixtures.retired(), updatedAt: '2026-12-05T00:00:00.000Z' }));
    release(); assert.equal((await operation).ok, false); assert.equal(store.getItem(key(2)), null);
  } finally { locks.request = original; }
  const fresh = prepare(store);
  assert.equal((await slots.confirmHeirCampaignSlotV6(fresh, store, { isCurrent: () => false })).ok, false);
  assert.equal(store.getItem(key(2)), null);
});

test('quota refusal leaves the same review retryable with the same proposed hunter', async () => {
  const { store } = await source(), preview = prepare(store), before = bytes(store), set = store.setItem;
  store.setItem = () => { throw Object.assign(Error('quota'), { name: 'QuotaExceededError' }); };
  const refused = await slots.confirmHeirCampaignSlotV6(preview, store);
  assert.equal(refused.ok, false); assert.equal(refused.failure, 'quota-exceeded'); assert.deepEqual(bytes(store), before);
  store.setItem = set;
  assert.equal((await slots.confirmHeirCampaignSlotV6(preview, store)).ok, true);
  const after = bytes(store), heir = campaignIn(store, 2);
  assert.equal((await slots.confirmHeirCampaignSlotV6(preview, store)).ok, true);
  assert.deepEqual(bytes(store), after); assert.equal(campaignIn(store, 2).createdAt, heir.createdAt);
  assert.equal(heir.profile.honor, 100);
});

test('a committed write with unreadable confirmation is reconciled as that exact descendant', async () => {
  const { store } = await source(), preview = prepare(store), get = store.getItem, set = store.setItem;
  let blocked = false;
  store.setItem = (entry, value) => { set(entry, value); if (entry === key(2)) blocked = true; };
  store.getItem = entry => { if (entry === key(2) && blocked) throw Error('readback unavailable'); return get(entry); };
  const result = await slots.confirmHeirCampaignSlotV6(preview, store);
  assert.equal(result.ok, false); assert.equal(result.failure, 'unconfirmed-write');
  const committed = store.values.get(key(2)); assert.ok(committed);
  blocked = false; store.getItem = get; store.setItem = set; store.writes.length = 0;
  const retry = await slots.confirmHeirCampaignSlotV6(preview, store);
  assert.equal(retry.ok, true, retry.message); assert.equal(store.getItem(key(2)), committed);
  assert.equal(store.writes.length, 0); assert.equal(campaignIn(store, 2).profile.honor, 100);
});

test('a claim only in working backup still reserves its testament and corrupt/future backup is protected', async () => {
  for (const form of ['claimed', 'corrupt', 'future']) {
    const { store, input } = await source();
    const inherited = heritage.receiveHeritageV152(saves.defaultSave('2026-12-07T10:00:00.000Z'), input.heritageV152.testament, new Set(), '2026-12-07T10:00:00.000Z');
    assert.equal(inherited.ok, true);
    const raw = form === 'claimed' ? JSON.stringify(inherited.save) : form === 'corrupt' ? '{broken' : JSON.stringify({ ...input, version: 999999 });
    store.values.set(saves.SAVE_STORAGE_KEY + '.backup', raw);
    const before = bytes(store), prepared = slots.prepareHeirCampaignSlotV6(2, 'Refusé', 1, store);
    assert.equal(prepared.ok, false, form); assert.deepEqual(bytes(store), before);
  }
});

test('multiple replacements preserve the consumed legacy even after its original heir leaves all checkpoints', async () => {
  const { store } = await source(), created = await slots.confirmHeirCampaignSlotV6(prepare(store), store);
  assert.equal(created.ok, true, created.message);
  const firstOwner = campaignIn(store, 2).createdAt;
  for (let index = 0; index < 3; index++) {
    const doc = JSON.parse(store.getItem(key(2)));
    const replacement = await slots.replaceCampaignSlot(2, `Autre vie ${index}`, {
      expectedRevision: doc.revision, expectedOwnerCreatedAt: doc.ownerCreatedAt,
    }, store);
    assert.equal(replacement.ok, true, replacement.message);
  }
  const doc = JSON.parse(store.getItem(key(2)));
  assert.notEqual(doc.ownerCreatedAt, firstOwner);
  assert.deepEqual(doc.inheritedTestamentsV6, [heritage.testamentIdV152(fixtures.owner)]);
  assert.equal(slots.loadCampaignSlots(store).heritageOffers[0].claimed, true);
  const before = bytes(store);
  assert.equal((await slots.createHeirCampaignSlot(3, 'Duplicata', 1, store)).ok, false);
  assert.deepEqual(bytes(store), before);
});

test('malformed per-slot receipts block creation and never get normalized away', async () => {
  const { store } = await source();
  const doc = JSON.parse(store.getItem(key(1)));
  doc.inheritedTestamentsV6 = ['invalid']; store.values.set(key(1), JSON.stringify(doc));
  const before = bytes(store);
  assert.equal(slots.prepareHeirCampaignSlotV6(2, 'Refusé', 1, store).ok, false);
  assert.deepEqual(bytes(store), before);
});
