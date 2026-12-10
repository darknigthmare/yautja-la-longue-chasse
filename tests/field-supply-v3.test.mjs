import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const supplies = qa.load('app/game/systems/fieldSupplyV3.ts');
const campaign = qa.load('app/game/fieldSupplyCampaignV3.ts');
const saves = qa.load('app/game/save.ts');
const arsenal = qa.load('app/game/systems/arsenal.ts');
const gadgets = qa.load('app/game/systems/fieldGadgetsV1.ts');
const activeSave = qa.load('app/game/systems/activeHuntSave.ts');
const S = 'wolf-trace-syringe', C = 'wolf-cleaner';
const OWNER = '2026-12-08T14:00:00.000Z';
const ok = result => { assert.equal(result.ok, true, result.message ?? result.reason); return result; };
function saveFixture() {
  const save = saves.defaultSave(OWNER);
  save.profile.clanMarks = 100;
  save.inventory.unlockedGearIds.push(S, C);
  save.inventory.gearUpgrades[S] = 0; save.inventory.gearUpgrades[C] = 0;
  save.loadout.gearIds = [S, C];
  return save;
}
function fixture(save = saveFixture()) {
  return { ...save, fieldSupplyV3: ok(campaign.campaignFieldSupplyStateV3(save)).state };
}
function context(save, patch = {}) {
  return { ...campaign.campaignFieldSupplyAccessV3(save), roomId: 'reconnaissance', locationId: 'clan-ship:reconnaissance',
    ownerDistancePx: 20, active: true, accessible: true, paused: false, huntActive: false, ...patch };
}
function departure(save = fixture(), runId = 'field-supply-test:1') {
  const started = ok(campaign.prepareCampaignFieldSupplyV3(save, runId, 'jungle-vey'));
  const runtime = supplies.seedFieldSupplyArsenalV3(arsenal.createArsenalRuntimeFromSave(save), started.flight);
  assert(runtime);
  return { save: { ...save, fieldSupplyV3: started.state }, flight: started.flight,
    config: { fieldSupplyFlightV3: started.flight }, arsenal: runtime };
}
function report(f, outcome = 'extracted') {
  const result = supplies.fieldSupplyReportFromArsenalV3(f.flight, f.arsenal, outcome); assert(result); return result;
}
function snapshot(f) {
  const checkpoint = { bossMechanics: { missionId: 'jungle-vey' }, fieldSupplyFlightV3: structuredClone(f.flight), arsenal: structuredClone(f.arsenal) };
  return { version: 1, nextCheckpointIndex: 0, checkpoint,
    checksum: activeSave.activeHuntSnapshotChecksum(JSON.stringify(checkpoint)) };
}
function spendNativeSample(f) {
  const ctx = { runId: f.flight.lease.runId, missionId: 'jungle-vey', now: 0,
    actor: { x: 0, y: 0, health: 100, alive: true, grounded: true },
    traces: [{ id: 'real-residue', sourceId: 'real-prey', signature: 'prey-signature', kind: 'residue',
      x: 20, y: 0, createdAt: 0, expiresAt: 100, sampleable: true, cleanable: true }], canSee: () => true };
  const field = gadgets.createFieldGadgetsV1(ctx.runId, ctx.missionId);
  const command = gadgets.commandFieldGadgetV1(field, { kind: 'sample', targetId: 'real-residue' }, { ...ctx, slots: f.arsenal.slots });
  assert(command.accepted, command.message);
  const completed = arsenal.stepArsenalFieldGadgetsV1(f.arsenal, command.state, { ...ctx, now: 1.6 });
  assert.equal(completed.events.filter(event => event.kind === 'sampled').length, 1);
  f.arsenal = completed.arsenal;
}

test('one migration grants existing unlocked capacity; rereads and upgrades never grant another dose', () => {
  const old = saveFixture(), migrated = ok(campaign.campaignFieldSupplyStateV3(old));
  assert.equal(migrated.migrated, true); assert.deepEqual(migrated.state.supplies, { [S]: 3, [C]: 2 });
  assert.equal(old.fieldSupplyV3, undefined);
  const save = { ...old, fieldSupplyV3: migrated.state }; save.fieldSupplyV3.supplies[S] = 0;
  save.inventory.gearUpgrades[S] = 2;
  const again = ok(campaign.campaignFieldSupplyStateV3(save)); assert.equal(again.migrated, false);
  assert.equal(again.state.supplies[S], 0); assert.equal(campaign.campaignFieldSupplyAccessV3(save).capacities[S], 5);
  const locked = saves.defaultSave(OWNER), first = ok(campaign.campaignFieldSupplyStateV3(locked));
  locked.fieldSupplyV3 = first.state; locked.inventory.unlockedGearIds.push(S);
  assert.equal(ok(campaign.campaignFieldSupplyStateV3(locked)).state.supplies[S], 0);
});

test('present null, future, foreign and overfull ledgers fail instead of migrating', () => {
  const save = fixture();
  for (const raw of [null, {}, { ...save.fieldSupplyV3, version: 4 }, { ...save.fieldSupplyV3, ownerCreatedAt: 'foreign' },
    { ...save.fieldSupplyV3, supplies: { [S]: 6, [C]: 2 } }]) {
    const result = campaign.campaignFieldSupplyStateV3({ ...save, fieldSupplyV3: raw });
    assert.equal(result.ok, false); assert.equal(result.state, null);
  }
});

test('restocking pays once and cannot exceed the actual upgraded gadget capacity', () => {
  const save = fixture(); save.fieldSupplyV3.supplies[S] = 1;
  const command = { gearId: S, quantity: 2, expectedRevision: 0 };
  const before = structuredClone(save);
  const filled = ok(supplies.applyFieldSupplyRestockV3(save.fieldSupplyV3, command, context(save), 100));
  assert.equal(filled.state.supplies[S], 3); assert.equal(filled.clanMarks, 96); assert.equal(filled.cost, 4);
  assert.deepEqual(save, before);
  const twice = supplies.applyFieldSupplyRestockV3(filled.state, command, context(save), filled.clanMarks);
  assert.equal(twice.ok, false); assert.equal(twice.clanMarks, 96); assert.equal(twice.state, filled.state);
  save.inventory.gearUpgrades[S] = 2;
  const upgraded = ok(supplies.applyFieldSupplyRestockV3(filled.state, { ...command, expectedRevision: 1 }, context(save), 96));
  assert.equal(upgraded.state.supplies[S], arsenal.effectiveGearStats(S, 2, 'hunter').maxCharges);
  assert.equal(upgraded.clanMarks, 92);
});

test('wrong station, distance, paused scene, active hunt, lock and invalid budget never spend', () => {
  const save = fixture(); save.fieldSupplyV3.supplies[C] = 0;
  const command = { gearId: C, quantity: 1, expectedRevision: 0 };
  for (const patch of [{ roomId: 'voliere' }, { locationId: 'clan-ship:armurerie' }, { ownerDistancePx: 64.01 },
    { ownerDistancePx: NaN }, { ownerDistancePx: -1 }, { paused: true }, { active: false }, { accessible: false },
    { huntActive: true }, { unlockedGearIds: [] }, { ownerCreatedAt: 'foreign' }, { capacities: { [S]: 3, [C]: 100 } }]) {
    const result = supplies.applyFieldSupplyRestockV3(save.fieldSupplyV3, command, context(save, patch), 100);
    assert.equal(result.ok, false, JSON.stringify(patch)); assert.equal(result.state, save.fieldSupplyV3); assert.equal(result.clanMarks, 100);
  }
  for (const marks of [-1, NaN, Infinity, 2, 1.5]) {
    const result = supplies.applyFieldSupplyRestockV3(save.fieldSupplyV3, command, context(save), marks);
    assert.equal(result.ok, false); assert.equal(result.state, save.fieldSupplyV3); assert.equal(Object.is(result.clanMarks, marks), true);
  }
  const atBoundary = supplies.quoteFieldSupplyRestockV3(save.fieldSupplyV3, command, context(save, { ownerDistancePx: 64 }), 3);
  assert.equal(atBoundary.ok, true); assert.equal(atBoundary.cost, 3);
});

test('departure transfers only equipped stock and leaves unselected supplies at the depot', () => {
  const save = fixture(); save.loadout.gearIds = [S, 'audio-decoy']; save.fieldSupplyV3.supplies[S] = 1;
  const f = departure(save);
  assert.equal(f.save.fieldSupplyV3.supplies[S], 0); assert.equal(f.save.fieldSupplyV3.supplies[C], 2);
  assert.deepEqual(f.flight.slots.map(slot => [slot.gearId, slot.charges]), [[S, 1]]);
  assert.equal(f.arsenal.slots[0].charges, 1); assert.equal(f.arsenal.slots[1].charges, f.arsenal.slots[1].maxCharges);
  assert.equal(save.fieldSupplyV3.supplies[S], 1, 'draft launch does not mutate an uncommitted campaign');
  const repeat = ok(campaign.prepareCampaignFieldSupplyV3(f.save, f.flight.lease.runId, 'jungle-vey'));
  assert.deepEqual(repeat.state, f.save.fieldSupplyV3); assert.deepEqual(repeat.flight, f.flight);
  assert.equal(campaign.prepareCampaignFieldSupplyV3(f.save, 'another-run', 'jungle-vey').ok, false);
  assert.equal(supplies.quoteFieldSupplyRestockV3(f.save.fieldSupplyV3, { gearId: S, quantity: 1, expectedRevision: 1 }, context(f.save), 100).reason, 'sortie-active');
});

test('real native sample consumption is the only authority and returns exactly the unused charges', () => {
  const f = departure(); spendNativeSample(f);
  assert.equal(f.arsenal.slots[0].charges, 2); assert.equal(f.flight.slots[0].charges, 3);
  assert.equal(f.save.fieldSupplyV3.supplies[S], 0);
  const result = ok(campaign.settleCampaignFieldSupplyV3(f.save, f.config, { missionId: 'jungle-vey', outcome: 'success', fieldSupplyV3: report(f) }));
  assert.deepEqual(result.state.supplies, { [S]: 2, [C]: 2 }); assert.equal(result.state.activeSortie, null);
  const back = { ...f.save, fieldSupplyV3: result.state };
  assert.equal(ok(campaign.settleCampaignFieldSupplyV3(back, f.config,
    { missionId: 'jungle-vey', outcome: 'success', fieldSupplyV3: report(f) })).repeated, true);
  const next = departure(back, 'field-supply-test:2'); assert.equal(next.arsenal.slots[0].charges, 2);
  assert.equal(campaign.settleCampaignFieldSupplyV3(next.save, f.config,
    { missionId: 'jungle-vey', outcome: 'success', fieldSupplyV3: report(f) }).ok, false, 'old reports cannot close a new departure');
});

test('empty stocks stay empty across model changes, slot changes and another departure', () => {
  const save = fixture(); save.fieldSupplyV3.supplies[S] = 0; save.fieldSupplyV3.supplies[C] = 1;
  save.loadout.gearIds = [C, S];
  const f = departure(save); assert.deepEqual(f.arsenal.slots.map(slot => slot.charges), [1, 0]);
  const remaining = report(f); const settled = ok(supplies.settleFieldSupplySortieV3(f.save.fieldSupplyV3, remaining));
  save.fieldSupplyV3 = settled.state; save.appearance.producedArsenalSelections = { [S]: 'arbitrary-visual-selection' };
  save.loadout.gearIds = [S, C];
  const next = departure(save, 'field-supply-test:2'); assert.deepEqual(next.arsenal.slots.map(slot => slot.charges), [0, 1]);
});

test('native seeding refuses a used arsenal or incompatible slot instead of replenishing', () => {
  const f = departure(); spendNativeSample(f);
  assert.equal(supplies.seedFieldSupplyArsenalV3(f.arsenal, f.flight), null);
  const fresh = arsenal.createArsenalRuntimeFromSave(f.save); fresh.slots[0].gearId = 'motion-sensor';
  assert.equal(supplies.seedFieldSupplyArsenalV3(fresh, f.flight), null);
  assert.equal(supplies.fieldSupplyReportFromArsenalV3(f.flight, fresh, 'extracted'), null);
});

test('invented refunds, changed capacities and swapped models are rejected without touching depot stock', () => {
  const save = fixture(); save.fieldSupplyV3.supplies[S] = 1;
  const f = departure(save);
  for (const tamper of [a => { a.slots[0].charges = 2; }, a => { a.slots[0].maxCharges++; },
    a => { a.slots[0].gearId = C; }, a => { a.slots[0].slotIndex = 1; }, a => { a.slots[0].charges = 0.5; },
    a => { a.slots = []; }]) {
    const raw = structuredClone(f.arsenal); tamper(raw);
    assert.equal(supplies.fieldSupplyReportFromArsenalV3(f.flight, raw, 'extracted'), null);
  }
  const wrong = report(f); wrong.slots[0].charges = 2;
  const result = supplies.settleFieldSupplySortieV3(f.save.fieldSupplyV3, wrong);
  assert.equal(result.ok, false); assert.equal(result.state, f.save.fieldSupplyV3);
  const changedConfig = structuredClone(f.config); changedConfig.fieldSupplyFlightV3.slots[0].charges = 3;
  assert.equal(campaign.readCampaignFieldSupplyFlightV3(f.save, changedConfig).ok, false);
});

test('resume verifies the frozen contract without reseeding spent native slots', () => {
  const f = departure(); spendNativeSample(f);
  const cp = snapshot(f);
  const resume = ok(campaign.readCampaignFieldSupplyFlightV3(f.save, f.config));
  assert.equal(resume.flight.slots[0].charges, 3); assert.equal(cp.checkpoint.arsenal.slots[0].charges, 2);
  const restored = arsenal.normalizeArsenalRuntime(cp.checkpoint.arsenal, { loadout: f.save.loadout, inventory: f.save.inventory, difficultyId: 'hunter' });
  assert.equal(restored.slots[0].charges, 2);
  const abandoned = ok(campaign.abandonCampaignFieldSupplyV3(f.save, f.config, cp));
  assert.equal(abandoned.state.supplies[S], 2);
  assert.equal(cp.checkpoint.arsenal.slots[0].charges, 2);
});

test('foreign, corrupted and missing-contract snapshots never refund doses', () => {
  const f = departure();
  for (const tamper of [cp => { cp.checksum = 'bad'; }, cp => { cp.checkpoint.bossMechanics.missionId = 'other'; },
    cp => { delete cp.checkpoint.fieldSupplyFlightV3; }, cp => { cp.checkpoint.fieldSupplyFlightV3.lease.runId = 'other'; },
    cp => { cp.checkpoint.arsenal.slots[0].charges = 10; }]) {
    const cp = snapshot(f); tamper(cp);
    if (cp.checksum !== 'bad') cp.checksum = activeSave.activeHuntSnapshotChecksum(JSON.stringify(cp.checkpoint));
    assert.equal(campaign.abandonCampaignFieldSupplyV3(f.save, f.config, cp).ok, false);
  }
  assert.equal(campaign.readCampaignFieldSupplyFlightV3(f.save, {}).ok, false);
  assert.equal(campaign.settleCampaignFieldSupplyV3(f.save, f.config,
    { missionId: 'other', outcome: 'success', fieldSupplyV3: report(f) }).ok, false);
});

test('abandonment without a snapshot closes the lease with no free recovery', () => {
  const save = fixture(); save.loadout.gearIds = [S, 'audio-decoy']; const f = departure(save);
  const result = ok(campaign.abandonCampaignFieldSupplyV3(f.save, f.config, null));
  assert.deepEqual(result.state.supplies, { [S]: 0, [C]: 2 }); assert.equal(result.state.activeSortie, null);
  assert.equal(ok(campaign.abandonCampaignFieldSupplyV3({ ...f.save, fieldSupplyV3: result.state }, f.config, null)).repeated, true);
});

test('explicit corrupted-run forfeiture requires current lease and revision and preserves depot-only stock', () => {
  const save = fixture(); save.loadout.gearIds = [S, 'audio-decoy']; const f = departure(save);
  const request = { runId: f.flight.lease.runId, missionId: 'jungle-vey', expectedRevision: f.save.fieldSupplyV3.revision };
  assert.equal(campaign.forfeitCampaignFieldSupplyV3(f.save, { ...request, runId: 'foreign' }).ok, false);
  assert.equal(campaign.forfeitCampaignFieldSupplyV3(f.save, { ...request, expectedRevision: 0 }).ok, false);
  const result = ok(campaign.forfeitCampaignFieldSupplyV3(f.save, request));
  assert.deepEqual(result.state.supplies, { [S]: 0, [C]: 2 }); assert.equal(result.state.lastReturn.forfeited, true);
  assert.equal(campaign.readCampaignFieldSupplyFlightV3({ ...f.save, fieldSupplyV3: result.state }, f.config).ok, false);
  assert.equal(campaign.settleCampaignFieldSupplyV3({ ...f.save, fieldSupplyV3: result.state }, f.config,
    { missionId: 'jungle-vey', outcome: 'success', fieldSupplyV3: report(f) }).ok, false);
  assert.equal(departure({ ...f.save, fieldSupplyV3: result.state }, 'field-supply-test:2').arsenal.slots[0].charges, 0);
});

test('legacy active hunts keep their V1 contract without creating or changing any ledger', () => {
  const save = saveFixture(), before = structuredClone(save);
  assert.equal(ok(campaign.readCampaignFieldSupplyFlightV3(save, {})).flight, null);
  assert.equal(ok(campaign.abandonCampaignFieldSupplyV3(save, {}, { old: 'legacy-format' })).state, undefined);
  assert.equal(ok(campaign.settleCampaignFieldSupplyV3(save, {}, { missionId: 'jungle-vey', outcome: 'success' })).state, undefined);
  assert.deepEqual(save, before);
  assert.equal(campaign.settleCampaignFieldSupplyV3(save, {}, { missionId: 'jungle-vey', outcome: 'success', fieldSupplyV3: report(departure()) }).ok, false);
});

test('all outcome paths accept only their matching actual native report', () => {
  for (const [outcome, reportOutcome] of [['success', 'extracted'], ['failed', 'failed'], ['abandoned', 'abandoned']]) {
    const f = departure(); spendNativeSample(f);
    const result = ok(campaign.settleCampaignFieldSupplyV3(f.save, f.config,
      { missionId: 'jungle-vey', outcome, fieldSupplyV3: report(f, reportOutcome) }));
    assert.equal(result.state.supplies[S], 2);
    const mismatch = report(f, reportOutcome === 'failed' ? 'extracted' : 'failed');
    assert.equal(campaign.settleCampaignFieldSupplyV3(f.save, f.config,
      { missionId: 'jungle-vey', outcome, fieldSupplyV3: mismatch }).ok, false);
  }
  const f = departure(); spendNativeSample(f);
  assert.equal(ok(campaign.abandonCampaignFieldSupplyV3(f.save, f.config, null, report(f, 'failed'))).state.supplies[S], 2);
});
