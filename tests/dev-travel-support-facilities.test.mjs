import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldQaModelV64 } from '../scripts/homeworld-qa-model-v64.mjs';

const api = homeworldQaModelV64(process.cwd(), [
  '../../dev/destinations.ts', '../../dev/support-facilities.ts', 'clanShipInterior.ts',
]);
const wing = 'clan-wing-scout-original', witch = 'witch-scout-drone-phg';
const obtain = kind => ({ type: 'obtain', kind, expectedRevision: 0 });
const dose = { gearId: 'wolf-cleaner', quantity: 1, expectedRevision: 0 };

function trial(roomId) {
  const destination = api.resolveDevDestination('clan-' + roomId);
  const base = api.createDevSave(destination);
  const state = { save: api.prepareDevSupportFacilities(base), active: true };
  const view = api.devSupportView(state.save);
  const read = () => state.active ? state.save : null;
  const publish = next => { state.save = next; };
  const controls = {
    ...view,
    onAction: (command, post) => api.actDevSupport(read(), publish, command, post),
    onAdvance: (seconds, post) => api.advanceDevSupport(read(), publish, seconds, post),
    fieldSupplies: {
      ...view.fieldSupplies,
      onRestock: (command, post) => api.restockDevSupplies(read(), publish, command, post),
    },
  };
  const observe = id => api.observeClanShipSupportFacilityV2(id, api.CLAN_SHIP_INTERIOR_ROOMS[id].servicePoint, base.createdAt, true);
  return { state, controls, observe, post: observe(roomId) };
}

test('the temporary aviary rejects stale callbacks and equips its own scout through the native loadout', () => {
  const { state, controls, post, observe } = trial('voliere');
  const initial = state.save;
  assert.equal(controls.temporarySession, true);
  assert.equal(controls.clanMarks, 1000);
  assert.deepEqual(controls.state.animals, {});
  assert.deepEqual(controls.state.machines, {});
  assert.deepEqual(controls.fieldSupplies.state.supplies, { 'wolf-cleaner': 0, 'wolf-trace-syringe': 0 });
  for (const invalid of [{ ownerCreatedAt: 'another-owner' }, { ownerDistancePx: 65 }, { accessible: false }, { active: false }]) {
    assert.equal(controls.onAction(obtain(wing), { ...post, ...invalid }).ok, false);
  }
  assert.equal(controls.onAction(obtain(witch), observe('reconnaissance')).ok, false);
  assert.equal(controls.fieldSupplies.onRestock(dose, post).ok, false);
  state.active = false;
  assert.equal(controls.onAction(obtain(wing), post).ok, false);
  assert.equal(state.save, initial);
  state.active = true;
  assert.equal(controls.onAction(obtain(wing), post).ok, true);
  assert.equal(controls.onAction(obtain(wing), post).ok, false);
  assert.equal(controls.onAction({ type: 'assign', kind: wing, expectedRevision: 1 }, post).ok, true);
  assert.equal(state.save.profile.clanMarks, 982);
  assert.equal(state.save.supportFacilitiesV2.preparedKind, wing);
  assert.equal(state.save.appearance.producedArsenalSelections['recon-drone'], wing);
  assert.equal(state.save.loadout.weaponIds[1], 'recon-drone');

  // Walking to a new room retains the owner. A fresh travel session does not.
  state.save = { ...state.save, clanShipDocking: { ...state.save.clanShipDocking, roomId: 'reconnaissance' } };
  assert.equal(controls.onAction({ type: 'assign', kind: null, expectedRevision: 2 }, post).ok, false);
  assert.equal(controls.fieldSupplies.onRestock(dose, observe('reconnaissance')).ok, true);
  assert.equal(state.save.profile.clanMarks, 979);
  assert.equal(state.save.supportFacilitiesV2.preparedKind, wing);
  assert.equal(trial('voliere').state.save.supportFacilitiesV2.preparedKind, null);
  assert.equal(initial.profile.clanMarks, 1000);
  assert.deepEqual(initial.supportFacilitiesV2.animals, {});
});

test('drone servicing advances only while present and shares the live balance with the separate Wolf ledger', () => {
  const { state, controls, post } = trial('reconnaissance');
  assert.equal(controls.onAction(obtain(witch), post).ok, true);
  assert.equal(controls.onAction({ type: 'restock', kind: witch, expectedRevision: 1 }, post).ok, true);
  const waiting = state.save;
  assert.equal(waiting.profile.clanMarks, 988);
  state.active = false;
  controls.onAdvance(30, post);
  assert.equal(controls.fieldSupplies.onRestock(dose, post).ok, false);
  state.active = true;
  controls.onAdvance(Infinity, post);
  controls.onAdvance(1, { ...post, ownerDistancePx: 65 });
  controls.onAdvance(1, { ...post, ownerCreatedAt: 'another-owner' });
  assert.equal(state.save, waiting);
  controls.onAdvance(30, post);
  assert.equal(state.save.supportFacilitiesV2.operation.remainingSeconds, 1.95);
  assert.equal(controls.fieldSupplies.onRestock(dose, post).ok, true);
  assert.equal(controls.fieldSupplies.onRestock(dose, post).ok, false);
  for (let i = 0; i < 40; i++) controls.onAdvance(0.05, post);
  assert.equal(state.save.supportFacilitiesV2.operation, null);
  assert.equal(state.save.supportFacilitiesV2.machines[witch].charges, 3);
  assert.equal(state.save.fieldSupplyV3.supplies['wolf-cleaner'], 1);
  assert.equal(state.save.profile.clanMarks, 985);
  assert.equal(trial('reconnaissance').state.save.fieldSupplyV3.supplies['wolf-cleaner'], 0);
});
