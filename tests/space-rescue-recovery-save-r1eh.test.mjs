import assert from 'node:assert/strict';
import test from 'node:test';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescueRecoveryJourneyR1EH, withRescueRecoveryExileR1EH} from './helpers/space-rescue-recovery-fixture-r1eh.mjs';
import {createRescuePlayerJourneyR1EE} from './helpers/space-rescue-player-campaign-r1ee.mjs';

const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const player = qa.load('app/game/systems/spaceRescuePresenceR1EE.ts');
const presence = qa.load('app/game/systems/spaceRescueRecoveryPresenceR1EH.ts');
const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const occupation = qa.load('app/game/systems/spaceRescuePresenceR1EF.ts');
const residence = qa.load('app/game/systems/companionResidence.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const operations = qa.load('app/game/systems/clanShipOperations.ts');
const supplies = qa.load('app/game/systems/spaceHullSupplyR1D.ts');
const modes = qa.load('app/game/systems/mainMenuModesV81.ts');
const journey = createRescueRecoveryJourneyR1EH(qa);
const parse = save => saves.parseSaveImport(JSON.stringify(save));

function storageWith(save, data = new Map()) {
  const key = saves.SAVE_STORAGE_KEY;
  if (save && !data.has(key)) data.set(key, JSON.stringify(save));
  const state = {fault:null, failReadback:false, pendingReadback:false};
  const storage = {
    data, state,
    getItem(name) {
      if (name === key && state.pendingReadback) {
        state.pendingReadback = false;
        throw Error('Readback unavailable');
      }
      return data.get(name) ?? null;
    },
    setItem(name, value) {
      if (name === key) {
        if (state.fault === 'throw') throw Error('Quota exhausted');
        if (state.fault === 'drop') return;
        state.pendingReadback = state.failReadback;
        state.failReadback = false;
      }
      data.set(name, value);
    },
    removeItem:name => data.delete(name),
  };
  return storage;
}
function persisted(save, storage) {
  const result = saves.writeSaveWithStatus(save, storage);
  assert.equal(result.persisted, true, result.failure);
  return result.save;
}
const hull = save => routes.spaceHullForPersonalShipV159(save.spaceRoutesV159, routes.spacePersonalShipV159(save));
const current = save => presence.currentSpaceRescueRecoveryR1EH(save);

test('one real save command at a time returns the same E hunter and releases the visit only with the empty cutter', () => {
  const storage = storageWith(journey.received);
  let save = journey.received;
  for (const command of journey.commands) {
    save = persisted(journey.propose(save, command), storage);
    const projection = player.spaceRescuePlayerPresenceR1EE(save);
    assert.equal(projection.actorId, player.spaceRescuePlayerPresenceR1EE(journey.received).actorId);
    assert.equal(projection.activeTransfer, false, 'the historical E controller never owns H');
    assert.deepEqual(save.spaceRoutesV159.rescueSortieLogR1EB, journey.received.spaceRoutesV159.rescueSortieLogR1EB);
    assert.deepEqual(save.spaceRoutesV159.trip, journey.received.spaceRoutesV159.trip);
    assert.deepEqual(save.spaceRoutesV159.hullConditionsR1C, journey.received.spaceRoutesV159.hullConditionsR1C);
    assert.deepEqual(save.shipAcquisitionV89, journey.received.shipAcquisitionV89);
    assert.ok(parse(save).save);
    if (current(save).readout.phase !== 'closed-returned')
      assert.deepEqual(save.clanShipDocking.arrival, journey.received.clanShipDocking.arrival);
  }
  assert.equal(save.clanShipDocking.status, 'free-flight');
  assert.equal(save.clanShipDocking.arrival, undefined);
  assert.equal(player.spaceRescuePlayerPresenceR1EE(save).location, 'personal-hull');
  assert.equal(player.spaceRescuePlayerPresenceR1EE(save).clanArrival, null);
  assert.equal(save.profile.clanMarks, journey.received.profile.clanMarks - 180);
});

test('recovery requires exactly one current 180-mark debit, never a free or duplicated charge', () => {
  for (const amount of [journey.received.profile.clanMarks, journey.received.profile.clanMarks - 179,
    journey.received.profile.clanMarks - 181]) {
    const storage = storageWith(journey.received);
    const before = storage.getItem(saves.SAVE_STORAGE_KEY);
    const candidate = {...journey.prepared, profile:{...journey.prepared.profile, clanMarks:amount}};
    assert.equal(saves.writeSaveWithStatus(candidate, storage).persisted, false);
    assert.equal(storage.getItem(saves.SAVE_STORAGE_KEY), before);
    const paid = persisted(journey.prepared, storage);
    assert.equal(paid.profile.clanMarks, journey.received.profile.clanMarks - 180);
    assert.equal(journey.attempt(paid, journey.order('reserve')).accepted, false);
  }
});

test('quota and silent storage loss preserve an unpaid arrival and allow one confirmed retry', () => {
  for (const fault of ['throw', 'drop']) {
    const storage = storageWith(journey.received);
    const bytes = storage.getItem(saves.SAVE_STORAGE_KEY);
    storage.state.fault = fault;
    const refused = saves.writeSaveWithStatus(journey.prepared, storage);
    assert.equal(refused.persisted, false);
    assert.equal(storage.getItem(saves.SAVE_STORAGE_KEY), bytes);
    storage.state.fault = null;
    const confirmed = persisted(journey.prepared, storage);
    assert.equal(current(confirmed).record.orders.length, 1);
    assert.equal(confirmed.profile.clanMarks, journey.received.profile.clanMarks - 180);
  }
});

test('failed terminal readback reconciles the already written return without another order or payment', () => {
  const storage = storageWith(journey.beforeClosed);
  storage.state.failReadback = true;
  const attempt = saves.writeSaveWithStatus(journey.returned, storage);
  assert.equal(attempt.persisted, false);
  const result = saves.reconcileSaveWrite(attempt, journey.returned.createdAt, storage);
  assert.equal(result.status, 'confirmed');
  assert.equal(current(result.save).readout.phase, 'closed-returned');
  assert.equal(result.save.profile.clanMarks, journey.returned.profile.clanMarks);
  assert.deepEqual(result.save.spaceRoutesV159.rescueRecoveryLogR1EH, journey.returned.spaceRoutesV159.rescueRecoveryLogR1EH);
});

test('a stale prepared session cannot replace another tab’s observed first passage', () => {
  const first = storageWith(journey.prepared);
  const second = storageWith(null, first.data);
  const a = saves.loadSaveWithStatus(first).save;
  const b = saves.loadSaveWithStatus(second).save;
  persisted(journey.propose(a, journey.enter), first);
  const bytes = first.getItem(saves.SAVE_STORAGE_KEY);
  assert.equal(saves.writeSaveWithStatus(journey.propose(b, journey.order('cancel')), second).failure, 'save-conflict');
  assert.equal(first.getItem(saves.SAVE_STORAGE_KEY), bytes);
});

test('the terminal receipt and release of the E visit cannot be imported or written separately', () => {
  assert.equal(parse({...journey.returned, clanShipDocking:journey.beforeClosed.clanShipDocking}).failure, 'invalid-save');
  assert.equal(parse({...journey.beforeClosed, clanShipDocking:journey.returned.clanShipDocking}).failure, 'invalid-save');
  assert.equal(parse({...journey.returned, clanShipDocking:{...journey.returned.clanShipDocking, status:'aboard'}}).failure, 'invalid-save');
  const storage = storageWith(journey.beforeClosed);
  const done = persisted(journey.returned, storage);
  assert.deepEqual(presence.spaceRescueRecoveryCampaignR1EH(done), done);
  assert.deepEqual(player.spaceRescueCampaignArrivalR1EE(done), done,
    'the E aggregator cannot recreate a historical arrival after H');
});

test('journal skipping, rollback, old observations and metadata edits cannot overwrite an active recovery', () => {
  const source = journey.source3;
  const edited = structuredClone(source);
  edited.spaceRoutesV159.rescueRecoveryLogR1EH[0].orders[1].observation.x += 1;
  assert.ok(parse(edited).save, 'a neighboring valid observation still has to preserve its old journal prefix');
  for (const [before, after] of [
    [journey.prepared, journey.clanPassage[1]], [source, journey.source6], [source, edited],
  ]) {
    const storage = storageWith(before);
    const bytes = storage.getItem(saves.SAVE_STORAGE_KEY);
    assert.equal(saves.writeSaveWithStatus(after, storage).persisted, false);
    assert.equal(storage.getItem(saves.SAVE_STORAGE_KEY), bytes);
  }
});

test('zero hull, insufficient marks and a specialist occupied at the clan cannot buy a return', () => {
  const broken = createRescuePlayerJourneyR1EE(qa).received;
  const poor = {...journey.received, profile:{...journey.received.profile, clanMarks:179}};
  for (const save of [broken, poor]) {
    assert.ok(parse(save).save);
    assert.equal(journey.attempt(save, journey.order('reserve')).accepted, false);
  }
  const interior = qa.load('app/game/systems/clanShipInterior.ts');
  const save = journey.received;
  const refit = residence.actCompanionResidence({type:'reserve', id:'star-watch',
    expectedRevision:0, ownerCreatedAt:save.createdAt}, {
    save, selectedShipId:journey.extraction.ship.shipId, ownedShipIds:[journey.extraction.ship.shipId],
    active:true, site:'clan', observation:{site:'clan', roomId:'hangar', ...interior.CLAN_SHIP_INTERIOR_ROOMS.hangar.servicePoint},
  });
  assert.equal(refit.accepted, true, refit.message);
  const unavailable = {...save, companionResidence:refit.state, profile:{...save.profile, clanMarks:refit.clanMarks}};
  assert.equal(crew.spaceRescueCrewProofR1E(unavailable), null);
  assert.equal(journey.attempt(unavailable, journey.order('reserve')).accepted, false);
  const forged = {...journey.prepared, companionResidence:unavailable.companionResidence,
    profile:{...unavailable.profile, clanMarks:unavailable.profile.clanMarks - 180}};
  const storage = storageWith(unavailable);
  assert.equal(saves.writeSaveWithStatus(forged, storage).persisted, false,
    'a historical but currently unavailable crew proof cannot authorize a new purchase');
});

test('one common occupation reserves the three real officers through the last empty return without activating F', () => {
  for (const save of [journey.prepared, journey.clanPassage[1], journey.source0, journey.emptyReturn, journey.beforeClosed]) {
    const leased = occupation.activeSpaceRescuePresenceR1EF(save);
    assert.deepEqual(leased.crewIds, ['star-watch', 'black-suture', 'threshold-guard']);
    assert.equal(leased.interventionActive, false);
    assert.equal(leased.missionId, current(save).record.missionId);
    assert.deepEqual(residence.availableClanResidenceCrew(save), []);
    assert.deepEqual(residence.clanResidenceCrewPostRooms(save), {});
    assert.ok(parse(save).save, 'live absence does not invalidate historical proof');
  }
  assert.equal(occupation.activeSpaceRescuePresenceR1EF(journey.returned), null);
  assert.ok(crew.spaceRescueCrewProofR1E(journey.returned));
});

test('preparation allows real clan services and room changes while entered recovery freezes concurrent progression', () => {
  const storage = storageWith(journey.prepared);
  let save = journey.prepared;
  const move = roomId => {
    if (save.clanShipDocking.roomId === roomId) return;
    const changed = docking.actClanShipDocking(save.clanShipDocking, {type:'move-room', roomId}, {
      ownerCreatedAt:save.createdAt, personalShipId:journey.extraction.ship.shipId,
    });
    assert.equal(changed.accepted, true, changed.message);
    save = persisted({...save, clanShipDocking:changed.state}, storage);
  };
  const operate = action => {
    const changed = operations.actClanShipOperations(save.clanShipOperations,
      {...action, expectedRevision:save.clanShipOperations.revision},
      {ownerCreatedAt:save.createdAt, docking:save.clanShipDocking, campaign:save});
    assert.equal(changed.accepted, true, changed.message);
    save = persisted({...save, clanShipOperations:changed.state,
      profile:{...save.profile, clanMarks:save.profile.clanMarks + changed.clanMarksReward}}, storage);
  };
  move('conseil');
  operate({type:'accept-contract', contractId:'ship-armory-audit'});
  for (const step of operations.clanShipContract('ship-armory-audit').steps) {
    move(step.roomId); operate({type:'interior-step', stepId:step.id});
  }
  assert.equal(save.profile.clanMarks, journey.prepared.profile.clanMarks + 20);
  move('hangar');
  save = persisted(journey.propose(save, journey.enter), storage);
  for (const change of [
    {...save, profile:{...save.profile, clanMarks:save.profile.clanMarks + 20}},
    {...save, profile:{...save.profile, hunterName:'Concurrent hunter'}},
    {...save, clanShipDocking:{...save.clanShipDocking, roomId:'conseil'}},
  ]) assert.equal(saves.writeSaveWithStatus(change, storage).persisted, false);
  const settings = persisted({...save, settings:{...save.settings, masterVolume:0.25}}, storage);
  assert.deepEqual(current(settings), current(save));
});

test('cancellation at the clan retains E and releases crew; its replacement is a newly paid serial', () => {
  const funded = createRescueRecoveryJourneyR1EH(qa, {clanMarks:680});
  const storage = storageWith(funded.prepared);
  const cancelled = persisted(funded.propose(funded.prepared, funded.order('cancel')), storage);
  assert.equal(current(cancelled).readout.phase, 'cancelled');
  assert.deepEqual(cancelled.clanShipDocking, funded.received.clanShipDocking);
  assert.equal(cancelled.profile.clanMarks, funded.prepared.profile.clanMarks);
  assert.equal(occupation.activeSpaceRescuePresenceR1EF(cancelled), null);
  const next = funded.propose(cancelled, funded.order('reserve'));
  const second = persisted(next, storage);
  assert.equal(current(second).record.serial, 2);
  assert.notEqual(current(second).record.missionId, current(cancelled).record.missionId);
  assert.equal(second.profile.clanMarks, cancelled.profile.clanMarks - 180);
  assert.deepEqual(second.spaceRoutesV159.rescueSortieLogR1EB, funded.received.spaceRoutesV159.rescueSortieLogR1EB);
  const tampered = {...next, profile:{...next.profile, clanMarks:cancelled.profile.clanMarks}};
  assert.equal(saves.writeSaveWithStatus(tampered, storageWith(cancelled)).persisted, false);
});

test('paid kits already on the hull survive E and H and repair only after the cutter has returned', () => {
  const equipped = createRescueRecoveryJourneyR1EH(qa, {hullLeft:10, kitCount:2, clanMarks:540});
  assert.equal(equipped.returned.profile.clanMarks, 0, 'all transport and kits are prepaid');
  assert.equal(supplies.hullKitStockR1D(equipped.returned.spaceRoutesV159.shipHullSuppliesR1D), 2);
  for (const save of [equipped.prepared, equipped.source0, equipped.beforeClosed]) {
    for (const kind of ['hull-diagnose', 'hull-stabilize', 'install-hull-kit', 'advance'])
      assert.equal(equipped.attempt(save, {kind}).accepted, false);
  }
  const storage = storageWith(equipped.returned);
  let save = equipped.returned;
  for (const expected of [35, 60]) {
    save = persisted(equipped.propose(save, {kind:'hull-diagnose'}), storage);
    save = persisted(equipped.propose(save, {kind:'install-hull-kit'}), storage);
    assert.equal(hull(save).integrityPercent, expected);
    assert.equal(hull(save).diagnosed, false);
    assert.equal(hull(save).stabilized, false);
    assert.ok(parse(save).save);
  }
  assert.equal(supplies.hullKitStockR1D(save.spaceRoutesV159.shipHullSuppliesR1D), 0);
  assert.deepEqual(save.spaceRoutesV159.distressLogR1C, equipped.received.spaceRoutesV159.distressLogR1C);
  assert.deepEqual(save.spaceRoutesV159.rescueSortieLogR1EB, equipped.received.spaceRoutesV159.rescueSortieLogR1EB);
  assert.equal(save.profile.clanMarks, 0);
});

test('a recovered critical hull diagnoses, stabilizes and flies home before a new voyage without invalidating E history', () => {
  const storage = storageWith(journey.returned);
  let save = journey.returned;
  const act = action => save = persisted(journey.propose(save, action), storage);
  assert.equal(journey.attempt(save, {kind:'advance'}).accepted, false);
  act({kind:'hull-diagnose'}); act({kind:'hull-stabilize'});
  assert.equal(hull(save).integrityPercent, 10);
  act({kind:'advance'});
  if (routes.pendingSpaceIncidentV159(save.spaceRoutesV159)) act({kind:'choose', option:0});
  act({kind:'begin-return'});
  for (let count = 0; save.spaceRoutesV159.trip; count++) {
    assert.ok(count < 24);
    const back = save.spaceRoutesV159.trip.returnV1;
    if (back.phase === 'align') act(back.lateral ? {kind:'return-steer', direction:-Math.sign(back.lateral)} : {kind:'return-align'});
    else if (back.phase === 'burn') act(back.speed ? {kind:'return-burn'} : {kind:'return-throttle', direction:1});
    else act(back.speed ? {kind:'return-throttle', direction:-1} : {kind:'return-dock'});
    assert.ok(parse(save).save);
  }
  assert.equal(hull(save).integrityPercent, 10);
  act({kind:'engage', routeId:'route-oseris-nivalis'});
  act({kind:'advance'});
  assert.notEqual(save.spaceRoutesV159.trip.tripId, journey.received.spaceRoutesV159.trip.tripId);
  assert.deepEqual(save.spaceRoutesV159.rescueSortieLogR1EB, journey.received.spaceRoutesV159.rescueSortieLogR1EB);
  assert.deepEqual(save.spaceRoutesV159.rescueRecoveryLogR1EH, journey.returned.spaceRoutesV159.rescueRecoveryLogR1EH);
  assert.equal(player.spaceRescuePlayerPresenceR1EE(save).clanArrival, null);
  assert.ok(parse(save).save);
});

test('a completed recovery keeps its historical extraction byte-for-byte even when a rewritten scan still replays', () => {
  const rewritten = structuredClone(journey.returned);
  const orders = rewritten.spaceRoutesV159.rescueSortieLogR1EB[0].orders;
  orders.splice(orders.findIndex(order => order.kind === 'launch') + 1, 0, {kind:'pilot-scan'});
  assert.ok(parse(rewritten).save, 'the replay is valid in isolation; succession must still preserve its old proof');
  const storage = storageWith(journey.returned);
  const bytes = storage.getItem(saves.SAVE_STORAGE_KEY);
  assert.equal(saves.writeSaveWithStatus(rewritten, storage).failure, 'save-conflict');
  assert.equal(storage.getItem(saves.SAVE_STORAGE_KEY), bytes);
});

test('an old pre-extraction snapshot cannot erase a completed recovery and restore its money or hull', () => {
  assert.ok(parse(journey.extraction.base).save);
  assert.ok(journey.extraction.base.profile.clanMarks > journey.returned.profile.clanMarks);
  const storage = storageWith(journey.returned);
  const bytes = storage.getItem(saves.SAVE_STORAGE_KEY);
  assert.equal(saves.writeSaveWithStatus(journey.extraction.base, storage).failure, 'save-conflict');
  assert.equal(storage.getItem(saves.SAVE_STORAGE_KEY), bytes);
  assert.equal(hull(saves.loadSaveWithStatus(storage).save).integrityPercent, 10);
});

test('deleting the complete E H radio and SOS cohort without a new full-log distress is not a valid save transition', () => {
  const erased = structuredClone(journey.returned);
  for (const field of ['rescueRecoveryLogR1EH', 'rescueSortieLogR1EB', 'rescueHomingLogR1E', 'distressLogR1C'])
    delete erased.spaceRoutesV159[field];
  delete erased.spaceRoutesV159.trip.distressR1C;
  assert.ok(parse(erased).save, 'this older-format snapshot is individually readable');
  const storage = storageWith(journey.returned);
  const bytes = storage.getItem(saves.SAVE_STORAGE_KEY);
  assert.equal(saves.writeSaveWithStatus(erased, storage).failure, 'save-conflict');
  assert.equal(storage.getItem(saves.SAVE_STORAGE_KEY), bytes);
});

test('the sixty-fifth real SOS evicts only its oldest proof cohort and cannot hide another progression change', () => {
  const storage = storageWith(journey.returned);
  let save = journey.returned;
  const act = action => save = persisted(journey.propose(save, action), storage);
  act({kind:'hull-diagnose'}); act({kind:'hull-stabilize'});
  act({kind:'cancel-before-movement'});
  for (let signal = 2; signal <= 64; signal++) {
    act({kind:'engage', routeId:'route-oseris-nivalis'});
    act({kind:'send-distress'});
    act({kind:'cancel-before-movement'});
  }
  assert.equal(save.spaceRoutesV159.distressLogR1C.length, 64);
  assert.deepEqual(save.spaceRoutesV159.rescueRecoveryLogR1EH, journey.returned.spaceRoutesV159.rescueRecoveryLogR1EH);
  act({kind:'engage', routeId:'route-oseris-nivalis'});
  const before = save;
  const realEviction = journey.propose(before, {kind:'send-distress'});
  const premature = structuredClone(before);
  premature.spaceRoutesV159.distressLogR1C.shift();
  premature.spaceRoutesV159.rescueRecoveryLogR1EH = [];
  premature.spaceRoutesV159.rescueSortieLogR1EB = [];
  premature.spaceRoutesV159.rescueHomingLogR1E = [];
  assert.ok(parse(premature).save);
  const combined = journey.propose(journey.propose(before, {kind:'advance'}), {kind:'send-distress'});
  for (const candidate of [premature, combined,
    {...realEviction, profile:{...realEviction.profile, clanMarks:realEviction.profile.clanMarks + 180}}]) {
    const bytes = storage.getItem(saves.SAVE_STORAGE_KEY);
    assert.equal(saves.writeSaveWithStatus(candidate, storage).persisted, false);
    assert.equal(storage.getItem(saves.SAVE_STORAGE_KEY), bytes);
  }
  save = persisted(realEviction, storage);
  assert.deepEqual(save.spaceRoutesV159.distressLogR1C.slice(0, -1), before.spaceRoutesV159.distressLogR1C.slice(1));
  assert.equal(save.spaceRoutesV159.distressLogR1C.at(-1).tripId, before.spaceRoutesV159.trip.tripId);
  assert.deepEqual(save.spaceRoutesV159.rescueRecoveryLogR1EH, []);
  assert.deepEqual(save.spaceRoutesV159.rescueSortieLogR1EB, []);
  assert.deepEqual(save.spaceRoutesV159.rescueHomingLogR1E, []);
  assert.equal(hull(save).integrityPercent, 10);
  assert.equal(save.profile.clanMarks, journey.returned.profile.clanMarks);
  assert.ok(parse(save).save);
});

test('an exiled historical E arrival may depart, while malformed and foreign recovery proofs remain protected', () => {
  const source = withRescueRecoveryExileR1EH(qa, journey.received);
  const storage = storageWith(source);
  const prepared = journey.propose(source, journey.order('reserve'));
  assert.equal(persisted(prepared, storage).profile.clanMarks, source.profile.clanMarks - 180);
  for (const mutate of [
    entry => {entry.version = 2;},
    entry => {entry.craftInstanceId = 'foreign-cutter';},
    entry => {entry.extractionMissionId = 'foreign-extraction';},
    entry => {entry.orders[0].proof.ownerCreatedAt = '2026-01-01T00:00:00.000Z';},
  ]) {
    const bad = structuredClone(journey.prepared);
    mutate(bad.spaceRoutesV159.rescueRecoveryLogR1EH[0]);
    assert.equal(parse(bad).save, null);
  }
});

test('menu access cannot create a competing player during recovery and ordinary hull access returns after closure', () => {
  for (const save of [journey.prepared, journey.clanPassage[1], journey.source0, journey.beforeClosed]) {
    const access = modes.mainMenuModeAccessV81(save, {shipId:journey.extraction.ship.shipId, owned:true});
    assert.equal(access['the-pit'], false);
    assert.equal(access['game-reserve'], false);
  }
  assert.equal(player.spaceRescuePlayerPresenceR1EE(journey.returned).onPersonalHull, true);
});

async function withArchiveLocks(run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {configurable:true, value:{locks:{request:async (_name, _options, callback) => callback({})}}});
  try { return await run(); }
  finally {
    if (previous) Object.defineProperty(globalThis, 'navigator', previous);
    else Reflect.deleteProperty(globalThis, 'navigator');
  }
}

test('complete archives and managed checkpoints resume H and return to deck only after the final empty rotation', async () => withArchiveLocks(async () => {
  const archive = qa.load('app/game/systems/completeArchive.ts');
  const slots = qa.load('app/game/systems/campaignSlots.ts');
  const storage = storageWith(journey.clanPassage[1]);
  const full = archive.createCompleteArchive(journey.clanPassage[1], storage, journey.clanPassage[1].updatedAt);
  const parsed = archive.parseCompleteArchive(full.serialized);
  assert.ok(parsed.archive, parsed.failure);
  assert.deepEqual(current(parsed.archive.campaign), current(journey.clanPassage[1]));
  const migrated = await slots.migrateLegacyCampaignSlot(storage);
  assert.equal(migrated.ok, true, migrated.message);
  assert.equal(migrated.checkpoint.resumeLocation, 'rescue-transport');
  const doc = () => JSON.parse(storage.getItem(slots.campaignSlotStorageKey(1)));
  const manual = await slots.saveCampaignCheckpoint(1, {kind:'manual', index:1,
    expectedRevision:doc().revision, location:'deck'}, storage);
  assert.equal(manual.ok, true, manual.message);
  assert.equal(manual.checkpoint.resumeLocation, 'rescue-transport');
  const restored = await slots.activateCampaignCheckpoint(1, manual.checkpoint.id, {expectedRevision:doc().revision}, storage);
  assert.equal(restored.ok, true, restored.message);
  let save = restored.save;
  const firstIndex = journey.snapshots.findIndex(item => current(item)?.readout.phase === 'clan-passage' &&
    current(item).readout.player.checkpoint === 1);
  for (const action of journey.commands.slice(firstIndex)) save = persisted(journey.propose(save, action), storage);
  assert.equal(current(save).readout.phase, 'closed-returned');
  const finished = await slots.saveCampaignCheckpoint(1, {kind:'manual', index:2,
    expectedRevision:doc().revision, location:'rescue-transport'}, storage);
  assert.equal(finished.ok, true, finished.message);
  assert.equal(finished.checkpoint.resumeLocation, 'deck');
  const continued = await slots.continueCampaignSlot(1, {expectedRevision:doc().revision}, storage);
  assert.equal(continued.ok, true, continued.message);
  assert.equal(continued.checkpoint.resumeLocation, 'deck');
  assert.equal(continued.save.clanShipDocking.arrival, undefined);
}));
