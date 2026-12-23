import assert from 'node:assert/strict';
import test from 'node:test';
import { prototypeSearchQaV10, prototypeSearchSessionV10, playPrototypeSearchToReportV10 } from './helpers/warp-prototype-search-campaign-v10.mjs';
import { successionQaV6 } from './helpers/succession-v6-fixture.mjs';

// BB-E2 seen from the slots: the closed hunter stays readable and a descendant receives a legend, never a mask.
const qa = await successionQaV6({ canvas: false, modules: ['app/game/systems/campaignSlots.ts', 'app/game/systems/originsV151.ts'] });
const slots = qa.load('app/game/systems/campaignSlots.ts'), saves = qa.load('app/game/save.ts');
const finale = prototypeSearchQaV10.load('app/game/systems/exileFinaleV1.ts'), justice = prototypeSearchQaV10.load('app/game/systems/justice.ts');
const navigatorBefore = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const locks = { async request(_name, _options, callback) { return callback({ name: 'yautja-full-archive-transfer' }); } };
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } });
test.after(() => { if (navigatorBefore) Object.defineProperty(globalThis, 'navigator', navigatorBefore); else delete globalThis.navigator; });

function storage(entries = []) {
  const values = new Map(entries);
  return { values, get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: entry => values.get(entry) ?? null, setItem(entry, value) { values.set(entry, value); }, removeItem(entry) { values.delete(entry); } };
}
function lastHunt(outcome) {
  const session = prototypeSearchSessionV10();
  playPrototypeSearchToReportV10(session, 'council'); session.act({ type: 'report' });
  let save = structuredClone(session.save);
  save.justice = justice.normalizeJusticeProgress({ ...save.justice, declaration: 'bad-blood' });
  for (const [minute, command] of [{ type: 'rendez-vous' }, { type: 'duel', duel: 'traque', outcome }].entries()) {
    const change = finale.actExileFinaleV1(save, { expectedRevision: minute, ...command }, new Date(Date.parse(save.updatedAt) + (minute + 1) * 60_000).toISOString());
    assert.equal(change.ok, true, change.reason);
    save = { ...save, ...change.update };
  }
  return JSON.parse(JSON.stringify(save));
}
async function slotOf(save) {
  const store = storage([[saves.SAVE_STORAGE_KEY, JSON.stringify(save)]]);
  const migrated = await slots.migrateLegacyCampaignSlot(store);
  assert.equal(migrated.ok, true, migrated.message);
  return store;
}
const origin = qa.load('app/game/systems/originsV151.ts').ORIGINS_V151[1].id;

test('a hunter lost in the last hunt leaves one legend, without mask, weapon or honour', async () => {
  const save = lastHunt('defaite'), store = await slotOf(save), catalog = slots.loadCampaignSlots(store);
  assert.equal(catalog.slots[0].exileFinaleV1, 'closed');
  const [offer] = catalog.heritageOffers;
  assert.equal(offer.eligible, true, offer.reason); assert.equal(offer.legendOnly, true);
  const preview = slots.prepareHeirCampaignSlotV6(2, 'Taal', 1, store, origin, {});
  assert.equal(preview.ok, true, preview.message);
  const source = store.getItem(slots.campaignSlotStorageKey(1));
  const result = await slots.confirmHeirCampaignSlotV6(preview.preview, store);
  assert.equal(result.ok, true, result.message);
  const heir = JSON.parse(store.getItem(slots.campaignSlotStorageKey(2))).checkpoints[0].archive.campaign;
  const { testament } = heir.heritageV152.inheritance;
  assert.equal(testament.legend.hunterName, save.heritageV152.testament.legend.hunterName);
  assert.equal(testament.maskId, null); assert.equal(testament.weaponId, null);
  assert.equal(heir.profile.honor, 0); assert.equal(heir.exileFinaleV1, undefined);
  assert.equal(store.getItem(slots.campaignSlotStorageKey(1)), source, 'the closed chronicle is not touched');
  assert.equal(slots.prepareHeirCampaignSlotV6(3, 'Second', 1, store, origin, {}).ok, false, 'transmitted once');
});

test('a hunter who wins the last hunt has nothing to transmit yet', async () => {
  const store = await slotOf(lastHunt('victoire'));
  assert.notEqual(slots.loadCampaignSlots(store).slots[0].exileFinaleV1, 'closed');
  assert.deepEqual(slots.loadCampaignSlots(store).heritageOffers, []);
});
