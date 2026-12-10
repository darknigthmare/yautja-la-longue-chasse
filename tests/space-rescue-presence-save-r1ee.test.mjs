import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createRescuePlayerJourneyR1EE, createRescueInterventionHandoffR1EF} from './helpers/space-rescue-player-campaign-r1ee.mjs';

const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const presence = qa.load('app/game/systems/spaceRescuePresenceR1EE.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const continuity = qa.load('app/game/systems/spaceRescueContinuityR1E.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const paint = qa.load('app/game/systems/shipAppearance.ts');
const arrival = qa.load('app/game/systems/planetArrival.ts');
const operations = qa.load('app/game/systems/clanShipOperations.ts');
const residence = qa.load('app/game/systems/companionResidence.ts');
const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const clanInterior = qa.load('app/game/systems/clanShipInterior.ts');
const shipInterior = qa.load('app/game/systems/shipInterior25d.ts');
const occupation = qa.load('app/game/systems/spaceRescuePresenceR1EF.ts');
const modes = qa.load('app/game/systems/mainMenuModesV81.ts');
const tribunal = qa.load('app/game/systems/honorTribunalV147.ts');
const journey = createRescuePlayerJourneyR1EE(qa);
const read = journey.read;
const parse = save => saves.parseSaveImport(JSON.stringify(save));
const reservedCrew = save => occupation.activeSpaceRescuePresenceR1EF(save)?.crewIds ?? [];

function storageWith(save) {
  const key = 'rescue-player-campaign';
  const entries = new Map([[key, JSON.stringify(save)]]);
  const state = {refuseWrite:false, failReadback:false, pendingReadback:false, primaryWrites:0};
  const storage = {
    getItem(name) {
      if (name === key && state.pendingReadback) {
        state.pendingReadback = false;
        throw Error('Readback temporarily unavailable');
      }
      return entries.get(name) ?? null;
    },
    setItem(name, value) {
      if (name === key) {
        if (state.refuseWrite) throw Error('Storage quota exhausted');
        state.primaryWrites++;
        state.pendingReadback = state.failReadback;
        state.failReadback = false;
      }
      entries.set(name, value);
    },
    removeItem:name => entries.delete(name),
  };
  return {key, entries, state, storage};
}
function persisted(save, target) {
  const written = saves.writeSaveWithStatus(save, target.storage, target.key);
  assert.equal(written.persisted, true, written.failure);
  return written.save;
}

test('presence exposes the current valid sortie before the hunter enters its airlock', () => {
  const view = read(journey.open);
  assert.equal(view.phase, 'on-station');
  assert.equal(view.readout.docking.phase, 'open');
  assert.ok(view.record && view.missionId && view.craftInstanceId);
  assert.equal(view.player, null);
  assert.equal(view.activeTransfer, false);
  assert.equal(view.onPersonalHull, true);
  assert.equal(view.location, 'personal-hull');
  assert.equal(view.clanArrival, null);
});

test('one campaign hunter moves through every checkpoint without changing hull ownership or possessions', () => {
  const actorId = `rescue-player-r1ef:${journey.base.createdAt}`;
  for (const [checkpoint, save] of journey.transfer.entries()) {
    const view = read(save);
    assert.equal(view.actorId, actorId);
    assert.equal(view.player.actorId, actorId);
    assert.equal(view.player.checkpoint, checkpoint);
    assert.equal(view.activeTransfer, true);
    assert.equal(view.onPersonalHull, checkpoint === 0);
    assert.equal(view.location, checkpoint === 0 ? 'personal-hull' : checkpoint === 6 ? 'cutter' : 'airlock');
  }
  for (const save of journey.snapshots) {
    assert.deepEqual(save.shipAcquisitionV89, journey.open.shipAcquisitionV89);
    assert.deepEqual(save.inventory, journey.open.inventory);
    assert.deepEqual(save.loadout, journey.open.loadout);
    assert.deepEqual(save.spaceRoutesV159.trip, journey.open.spaceRoutesV159.trip);
    assert.deepEqual(save.spaceRoutesV159.hullConditionsR1C, journey.open.spaceRoutesV159.hullConditionsR1C);
    assert.deepEqual(save.spaceRoutesV159.arrivals, []);
    assert.equal(save.profile.clanMarks, journey.base.profile.clanMarks - 180);
  }
  assert.equal(read(journey.received).actorId, actorId);
  assert.equal(read(journey.received).onPersonalHull, false);
});

test('every passage, return and reception checkpoint round-trips and resumes the same physical host', () => {
  for (const save of journey.snapshots) {
    const imported = saves.parseSaveImport(saves.exportSave(save));
    assert.ok(imported.save, imported.failure);
    assert.deepEqual(read(imported.save), read(save));
    const twice = saves.parseSaveImport(saves.exportSave(imported.save));
    assert.ok(twice.save, twice.failure);
    assert.deepEqual(twice.save.spaceRoutesV159, save.spaceRoutesV159);
    assert.equal(twice.save.profile.clanMarks, save.profile.clanMarks);
  }
});

test('the real save writer commits one physical command at a time through the entire journey', () => {
  const target = storageWith(journey.open);
  for (const next of journey.snapshots.slice(1)) {
    const saved = persisted(next, target);
    const durable = saves.parseSaveImport(target.storage.getItem(target.key));
    assert.ok(durable.save, durable.failure);
    assert.deepEqual(read(durable.save), read(saved));
    assert.deepEqual(saved.spaceRoutesV159.trip, journey.open.spaceRoutesV159.trip);
  }
  assert.equal(target.state.primaryWrites, journey.snapshots.length - 1);
  assert.equal(read(JSON.parse(target.storage.getItem(target.key))).phase, 'closed-player-rescued');
});

test('docking the cutter leaves the hunter aboard until both physical reception checkpoints', () => {
  assert.equal(read(journey.atClan).phase, 'at-clan-with-player');
  assert.equal(read(journey.atClan).location, 'cutter');
  assert.equal(read(journey.atClan).activeTransfer, true);
  assert.equal(journey.atClan.clanShipDocking.status, 'free-flight');
  assert.equal(journey.atClan.clanShipDocking.arrival, undefined);
  assert.equal(read(journey.reception1).location, 'airlock');
  assert.equal(journey.reception1.clanShipDocking.arrival, undefined);
  const final = read(journey.received);
  assert.equal(final.phase, 'closed-player-rescued');
  assert.equal(final.location, 'clan-ship');
  assert.equal(final.activeTransfer, false);
  assert.deepEqual(final.clanArrival, {version:1, kind:'rescue-cutter',
    missionId:final.missionId, craftInstanceId:final.craftInstanceId});
  assert.equal(journey.received.clanShipDocking.roomId, 'hangar');
});

test('a completed rescue and clan admission must be stored atomically, never as separate flags', () => {
  const routeOnly = {...journey.received, clanShipDocking:journey.reception1.clanShipDocking};
  const arrivalOnly = {...journey.reception1, clanShipDocking:journey.received.clanShipDocking};
  for (const proposed of [routeOnly, arrivalOnly]) {
    assert.equal(parse(proposed).failure, 'invalid-save');
    const target = storageWith(journey.reception1);
    const bytes = target.storage.getItem(target.key);
    const result = saves.writeSaveWithStatus(proposed, target.storage, target.key);
    assert.equal(result.persisted, false);
    assert.equal(target.storage.getItem(target.key), bytes);
  }
  assert.deepEqual(presence.spaceRescueCampaignArrivalR1EE(routeOnly), journey.received);
  assert.equal(presence.spaceRescueCampaignArrivalR1EE(journey.received), journey.received,
    'repeat aggregation preserves the room and creates no second arrival');
});

test('a journal-proved arrival does not grant a personal berth or permit returning to an absent hull', () => {
  const visit = journey.received.clanShipDocking;
  assert.equal(docking.clanShipHasPersonalBerth(visit), false);
  assert.equal(docking.canSelectPersonalShip(visit), false);
  assert.equal(routes.spacePersonalShipV159(journey.received).owned, true);
  assert.equal(routes.spacePersonalShipV159(journey.received).instanceId, journey.ship.instanceId);
  for (const action of [{type:'return-to-personal'}, {type:'undock'}, {type:'approach'},
    {type:'select-personal-ship', personalShipId:'avp-predator-mothership'}]) {
    const result = docking.actClanShipDocking(visit, action, {
      ownerCreatedAt:journey.received.createdAt, personalShipId:journey.ship.shipId,
    });
    assert.equal(result.accepted, false, action.type);
    assert.equal(result.reason, 'personal-ship-absent');
    assert.deepEqual(result.state, visit);
    assert.ok(continuity.spaceRescueClanVisitRefusalR1E(journey.received, action));
  }
  assert.equal(continuity.spaceRescueClanRecoveryActionR1E(journey.received), null);
});

test('clan room movement and settings remain saveable after reception without changing the route', () => {
  const action = {type:'move-room', roomId:'conseil'};
  assert.equal(continuity.spaceRescueClanVisitRefusalR1E(journey.received, action), null);
  const moved = docking.actClanShipDocking(journey.received.clanShipDocking, action, {
    ownerCreatedAt:journey.received.createdAt, personalShipId:journey.ship.shipId,
  });
  assert.equal(moved.accepted, true, moved.message);
  const target = storageWith(journey.received);
  const next = persisted({...journey.received, clanShipDocking:moved.state,
    settings:{...journey.received.settings, masterVolume:0.35}}, target);
  assert.equal(next.clanShipDocking.roomId, 'conseil');
  assert.deepEqual(next.spaceRoutesV159, journey.received.spaceRoutesV159);
  assert.deepEqual(next.clanShipDocking.arrival, journey.received.clanShipDocking.arrival);
  assert.equal(read(next).location, 'clan-ship');
  assert.equal(presence.spaceRescueCampaignArrivalR1EE(next), next, 'aggregation never resets a visited clan room');
});

test('the save boundary rejects receipt deletion, route erasure and a jump into the clan', () => {
  const target = storageWith(journey.received);
  const withoutReceipt = {...journey.received.clanShipDocking};
  delete withoutReceipt.arrival;
  for (const proposed of [
    {...journey.received, clanShipDocking:withoutReceipt},
    {...journey.received, clanShipDocking:null},
    {...journey.received, spaceRoutesV159:null},
    {...journey.open, clanShipDocking:journey.received.clanShipDocking},
  ]) {
    const bytes = target.storage.getItem(target.key);
    assert.equal(saves.writeSaveWithStatus(proposed, target.storage, target.key).persisted, false);
    assert.equal(target.storage.getItem(target.key), bytes);
  }
});

test('foreign, future or out-of-place arrival data is protected at import', () => {
  for (const delta of [{missionId:'rescue-sortie-r1eb:voyage-v159-2'},
    {craftInstanceId:'clan-cutter-r1eb:foreign:voyage-v159-1'}, {extra:true}]) {
    const bad = structuredClone(journey.received);
    Object.assign(bad.clanShipDocking.arrival, delta);
    assert.equal(parse(bad).failure, 'invalid-save');
  }
  const future = structuredClone(journey.received);
  future.clanShipDocking.arrival.version = 2;
  assert.equal(parse(future).failure, 'future-version');
  for (const status of ['free-flight', 'approach', 'docked']) {
    const bad = {...journey.received, clanShipDocking:{...journey.received.clanShipDocking, status}};
    assert.equal(parse(bad).failure, 'invalid-save', status);
  }
});

test('checkpoint skipping, rollback and editing an older valid observation cannot overwrite a live passage', () => {
  const previous = journey.transfer[2];
  const edited = structuredClone(journey.transfer[3]);
  const observed = edited.spaceRoutesV159.rescueSortieLogR1EB[0].orders
    .find(order => order.kind === 'player-transfer-step');
  observed.observation.x += 1;
  assert.ok(parse(edited).save, 'edited coordinates remain individually plausible');
  for (const proposed of [journey.transfer[4], journey.transfer[1], edited]) {
    assert.ok(parse(proposed).save, 'each archive is valid on its own');
    const target = storageWith(previous);
    const bytes = target.storage.getItem(target.key);
    const result = saves.writeSaveWithStatus(proposed, target.storage, target.key);
    assert.equal(result.persisted, false);
    assert.equal(result.failure, 'save-conflict');
    assert.equal(target.storage.getItem(target.key), bytes);
  }
});

test('refused storage keeps the player before the threshold and a retry commits exactly one step', () => {
  const before = journey.transfer[2], next = journey.transfer[3];
  const target = storageWith(before);
  const bytes = target.storage.getItem(target.key);
  target.state.refuseWrite = true;
  const attempted = saves.writeSaveWithStatus(next, target.storage, target.key);
  assert.equal(attempted.persisted, false);
  assert.equal(attempted.failure, 'write-failed');
  assert.equal(target.storage.getItem(target.key), bytes);
  assert.equal(read(JSON.parse(bytes)).player.checkpoint, 2);
  assert.equal(saves.reconcileSaveWrite(attempted, before.createdAt, target.storage, target.key).status, 'retry');
  target.state.refuseWrite = false;
  const saved = persisted(next, target);
  assert.equal(read(saved).player.checkpoint, 3);
  assert.equal(target.state.primaryWrites, 1);
  assert.equal(saved.profile.clanMarks, before.profile.clanMarks);
});

test('an accepted atomic arrival with failed readback reconciles once without another debit or actor', () => {
  const target = storageWith(journey.reception1);
  target.state.failReadback = true;
  const attempted = saves.writeSaveWithStatus(journey.received, target.storage, target.key);
  assert.equal(attempted.persisted, false);
  assert.equal(attempted.failure, 'write-failed');
  const durable = JSON.parse(target.entries.get(target.key));
  assert.equal(read(durable).phase, 'closed-player-rescued');
  assert.equal(durable.clanShipDocking.arrival.missionId, read(durable).missionId);
  const result = saves.reconcileSaveWrite(attempted, journey.received.createdAt, target.storage, target.key);
  assert.equal(result.status, 'confirmed');
  assert.deepEqual(read(result.save), read(journey.received));
  assert.equal(result.save.profile.clanMarks, journey.reception1.profile.clanMarks);
  assert.equal(target.state.primaryWrites, 1);
  assert.equal(saves.reconcileSaveWrite(attempted, journey.received.createdAt,
    target.storage, target.key).status, 'refused');
});

test('another tab advancing the same actor makes an obsolete write fail without replacing durable bytes', () => {
  const target = storageWith(journey.transfer[2]);
  const loaded = saves.loadSaveWithStatus(target.storage, target.key);
  assert.ok(loaded.save);
  const foreignBytes = JSON.stringify(journey.transfer[3]);
  target.entries.set(target.key, foreignBytes);
  const result = saves.writeSaveWithStatus(journey.transfer[2], target.storage, target.key);
  assert.equal(result.persisted, false);
  assert.equal(result.failure, 'save-conflict');
  assert.equal(target.entries.get(target.key), foreignBytes);
});

test('unrelated progression is frozen during passage while settings may still be saved', () => {
  const before = journey.transfer[3];
  const repaint = paint.repaintShip(before.shipAppearance, journey.ship.shipId,
    {hull:'#123456', banner:null, trophyLight:null});
  assert.ok(repaint);
  for (const proposed of [
    {...before, profile:{...before.profile, clanMarks:before.profile.clanMarks + 1}},
    {...before, shipAppearance:repaint},
  ]) {
    assert.ok(parse(proposed).save, 'the proposed progression is individually valid');
    const target = storageWith(before);
    const bytes = target.storage.getItem(target.key);
    const result = saves.writeSaveWithStatus(proposed, target.storage, target.key);
    assert.equal(result.persisted, false);
    assert.equal(target.storage.getItem(target.key), bytes);
  }
  const target = storageWith(before);
  const settings = persisted({...before, settings:{...before.settings, masterVolume:0.4}}, target);
  assert.deepEqual(read(settings), read(before));
});

test('the rescued hunter completes a real clan contract without repainting the absent personal hull', () => {
  const before = journey.received;
  const target = storageWith(before);
  let save = before;
  function move(roomId) {
    if (save.clanShipDocking.roomId === roomId) return;
    const result = docking.actClanShipDocking(save.clanShipDocking, {type:'move-room', roomId}, {
      ownerCreatedAt:save.createdAt, personalShipId:journey.ship.shipId,
    });
    assert.equal(result.accepted, true, result.message);
    save = persisted({...save, clanShipDocking:result.state}, target);
  }
  function operate(action) {
    const result = operations.actClanShipOperations(save.clanShipOperations,
      {...action, expectedRevision:save.clanShipOperations.revision},
      {ownerCreatedAt:save.createdAt, docking:save.clanShipDocking, campaign:save});
    assert.equal(result.accepted, true, result.message);
    save = persisted({...save, clanShipOperations:result.state,
      profile:{...save.profile, clanMarks:save.profile.clanMarks + result.clanMarksReward}}, target);
  }
  move('conseil');
  operate({type:'accept-contract', contractId:'ship-armory-audit'});
  for (const step of operations.clanShipContract('ship-armory-audit').steps) {
    move(step.roomId);
    operate({type:'interior-step', stepId:step.id});
  }
  assert.ok(save.profile.clanMarks > before.profile.clanMarks, 'the actual completed contract pays its recorded reward');
  assert.deepEqual(save.spaceRoutesV159, before.spaceRoutesV159);
  assert.equal(read(save).location, 'clan-ship');
  const repaint = paint.repaintShip(before.shipAppearance, journey.ship.shipId,
    {hull:'#345678', banner:null, trophyLight:null});
  assert.ok(repaint);
  const bad = {...before, shipAppearance:repaint};
  assert.ok(parse(bad).save, 'the paint DTO is valid, but this actor cannot reach its hull');
  const fresh = storageWith(before);
  assert.equal(saves.writeSaveWithStatus(bad, fresh.storage, fresh.key).failure, 'save-conflict');
  assert.equal(fresh.storage.getItem(fresh.key), JSON.stringify(before));
});

function withPlanetHistory(save, completed) {
  let state = arrival.createPlanetArrival({ownerCreatedAt:save.createdAt,
    runId:'previous-planet-arrival', missionId:'jungle-vey',
    encounterRun:save.missionProgress['jungle-vey'].attempts,
    personalShipId:journey.ship.shipId, hunterPresetId:save.appearance.presetId});
  if (completed) state = arrival.completePlanetArrivalHandoff(arrival.requestPlanetArrivalHandoff(state, 'skipped'));
  return {...save, planetArrival:state, planetArrivalRun:{version:1,
    ownerCreatedAt:save.createdAt, runId:state.runId, startedAt:save.createdAt,
    difficultyId:'hunter', configuration:{inventory:save.inventory, loadout:save.loadout,
      appearance:save.appearance, visualOptions:{screenShake:true, reducedGore:false, highContrastVision:false},
      gauntletVariantId:'original', elapsedSeconds:0}}};
}

test('a completed old planet arrival remains history through atomic rescue reception', () => {
  const before = withPlanetHistory(journey.reception1, true);
  const next = withPlanetHistory(journey.received, true);
  assert.equal(before.planetArrival.status, 'complete');
  assert.ok(parse(before).save, parse(before).failure);
  assert.ok(parse(next).save, parse(next).failure);
  const target = storageWith(before);
  const saved = persisted(next, target);
  assert.deepEqual(saved.planetArrival, before.planetArrival);
  assert.deepEqual(saved.planetArrivalRun, before.planetArrivalRun);
  assert.equal(read(saved).location, 'clan-ship');
});

test('an unfinished planet arrival cannot coexist with an actor in the rescue passage or clan reception', () => {
  for (const save of [journey.transfer[0], journey.transfer[3], journey.received]) {
    assert.equal(parse(withPlanetHistory(save, false)).failure, 'invalid-save');
  }
});

test('returning to checkpoint zero and cancelling preserves the historical transfer without moving the hull', () => {
  const cancelled = journey.propose(journey.transfer[0], journey.order('player-transfer-cancel'));
  assert.ok(parse(cancelled).save);
  const target = storageWith(journey.transfer[0]);
  const saved = persisted(cancelled, target);
  assert.equal(read(saved).player.stage, 'cancelled');
  assert.equal(read(saved).activeTransfer, false);
  assert.equal(read(saved).onPersonalHull, true);
  assert.equal(saved.clanShipDocking.arrival, undefined);
  assert.deepEqual(saved.spaceRoutesV159.trip, journey.open.spaceRoutesV159.trip);
});

test('the three real officers are exclusively assigned from reservation through reception and released on return', () => {
  const ids = ['star-watch', 'black-suture', 'threshold-guard'];
  for (const save of [journey.prepared, journey.open, journey.transfer[4], journey.inbound, journey.atClan]) {
    assert.deepEqual(reservedCrew(save), ids);
    assert.deepEqual(residence.availableClanResidenceCrew(save), []);
    assert.deepEqual(residence.clanResidenceCrewPostRooms(save), {});
    assert.equal(crew.spaceRescueCrewProofR1E(save), null, 'a new departure cannot borrow an engaged officer');
    for (const id of ids) assert.equal(residence.companionUsesLegacyClanPost(save, id), false);
    assert.ok(read(save).readout, 'the sortie still replays its historical proof');
    assert.ok(parse(save).save, 'absence from the live roster does not invalidate the historical proof');
  }
  assert.deepEqual(reservedCrew(journey.received), []);
  assert.deepEqual(residence.availableClanResidenceCrew(journey.received), ids);
  assert.ok(crew.spaceRescueCrewProofR1E(journey.received));
  const cancelled = journey.propose(journey.prepared, journey.order('recall'));
  assert.equal(read(cancelled).phase, 'closed-no-extraction');
  assert.deepEqual(reservedCrew(cancelled), []);
  assert.deepEqual(residence.availableClanResidenceCrew(cancelled), ids);
  const target = storageWith(journey.prepared);
  assert.equal(persisted(cancelled, target).profile.clanMarks, journey.prepared.profile.clanMarks,
    'cancelling releases the assignment without refunding the actual dispatch cost');
});

test('an officer assigned to the cutter cannot be refitted from the personal ship', () => {
  const save = journey.open;
  const result = residence.actCompanionResidence({type:'plan-refit', id:'star-watch',
    host:{kind:'clan', shipId:'avp-predator-mothership'}, expectedRevision:0, ownerCreatedAt:save.createdAt}, {
    save, selectedShipId:journey.ship.shipId, ownedShipIds:[journey.ship.shipId], active:true, site:'personal',
    observation:{site:'personal', roomId:'launch-airlock',
      ...shipInterior.SHIP_INTERIOR_25D_ROOMS['launch-airlock'].station.approach},
  });
  assert.equal(result.accepted, false);
  assert.match(result.message, /cotre/);
  assert.equal(result.changed, false);
  assert.equal(result.clanMarks, save.profile.clanMarks);
});

test('clan refits remain possible after reception but the absent personal hull cannot receive an officer', () => {
  const save = journey.received;
  const context = {save, selectedShipId:journey.ship.shipId, ownedShipIds:[journey.ship.shipId],
    active:true, site:'clan', observation:{site:'clan', roomId:'hangar',
      ...clanInterior.CLAN_SHIP_INTERIOR_ROOMS.hangar.servicePoint}};
  const action = {type:'plan-refit', id:'star-watch', expectedRevision:0, ownerCreatedAt:save.createdAt};
  const absent = residence.actCompanionResidence({...action,
    host:{kind:'personal', shipId:journey.ship.shipId}}, context);
  assert.equal(absent.accepted, false);
  assert.equal(absent.changed, false);
  assert.equal(absent.clanMarks, save.profile.clanMarks);
  const clan = residence.actCompanionResidence({...action,
    host:{kind:'clan', shipId:'avp-predator-mothership'}}, context);
  assert.equal(clan.accepted, true, clan.message);
  const target = storageWith(save);
  const saved = persisted({...save, companionResidence:clan.state,
    profile:{...save.profile, clanMarks:clan.clanMarks}}, target);
  assert.equal(saved.companionResidence.members[0].refit.host.kind, 'clan');
  assert.deepEqual(saved.spaceRoutesV159, save.spaceRoutesV159);
});

test('one occupation source reserves officers for E without claiming an active F intervention', () => {
  for (const save of [journey.transfer[0], journey.transfer[6], journey.atClan]) {
    const active = occupation.activeSpaceRescuePresenceR1EF(save);
    assert.ok(active);
    assert.equal(active.interventionActive, false);
    assert.equal(active.playerInCutter, false, 'F does not claim the player controlled by the E readout');
    assert.equal(read(save).activeTransfer, true);
    assert.equal(active.missionId, read(save).missionId);
  }
  assert.equal(occupation.activeSpaceRescuePresenceR1EF(journey.received), null);
});

test('the real writer also protects every F movement and permits its appended physical withdrawal', () => {
  const started = journey.propose(journey.open, journey.order('intervention-start'));
  const moved = journey.propose(started, journey.order('intervention-move', {x:600, y:590}));
  assert.ok(parse(started).save);
  assert.ok(parse(moved).save);
  assert.equal(read(started).actorId, read(started).readout.intervention.playerId);
  assert.equal(occupation.activeSpaceRescuePresenceR1EF(started).interventionActive, true);
  const target = storageWith(journey.open);
  const skipped = saves.writeSaveWithStatus(moved, target.storage, target.key);
  assert.equal(skipped.persisted, false);
  assert.equal(skipped.failure, 'save-conflict');
  persisted(started, target);
  persisted(moved, target);
  const bytes = target.storage.getItem(target.key);
  const backwards = saves.writeSaveWithStatus(started, target.storage, target.key);
  assert.equal(backwards.persisted, false);
  assert.equal(backwards.failure, 'save-conflict');
  assert.equal(target.storage.getItem(target.key), bytes);
  const progression = {...moved, profile:{...moved.profile, clanMarks:moved.profile.clanMarks + 1}};
  assert.ok(parse(progression).save);
  assert.equal(saves.writeSaveWithStatus(progression, target.storage, target.key).failure, 'save-conflict');
  let save = moved;
  for (let step = 0; occupation.activeSpaceRescuePresenceR1EF(save)?.interventionActive; step++) {
    assert.ok(step < 8);
    save = persisted(journey.propose(save, journey.order('safe-return-step')), target);
  }
  assert.equal(read(save).readout.intervention.player.kind, 'source');
  assert.equal(read(save).onPersonalHull, true);
  assert.deepEqual(save.spaceRoutesV159.trip, journey.open.spaceRoutesV159.trip);
});

test('full imports reject both overlapping player controllers and F restart after an E cancellation', () => {
  const startedF = journey.propose(journey.open, journey.order('intervention-start'));
  const cancelledE = journey.propose(journey.transfer[0], journey.order('player-transfer-cancel'));
  const enterE = {kind:journey.enter.command, observation:journey.enter.observation};
  for (const [source, command] of [
    [startedF, enterE],
    [journey.transfer[0], {kind:'intervention-start'}],
    [cancelledE, {kind:'intervention-start'}],
  ]) {
    const forged = structuredClone(source);
    forged.spaceRoutesV159.rescueSortieLogR1EB[0].orders.push(command);
    assert.equal(parse(forged).failure, 'invalid-save');
  }
});

test('a manually withdrawn F actor continues through E to the clan under the same identity and one reservation', () => {
  const handed = createRescueInterventionHandoffR1EF(qa, journey);
  const target = storageWith(journey.open);
  const commit = (save, action) => persisted(journey.propose(save, action), target);
  for (const snapshot of handed.snapshots.slice(1)) persisted(snapshot, target);
  let save = handed.save;
  const identity = read(save).readout.intervention.playerId;
  assert.deepEqual(read(save).readout.intervention.player,
    {kind:'source', roomId:'launch-airlock', actor:{x:600, y:686, facing:-1}});
  assert.equal(occupation.activeSpaceRescuePresenceR1EF(save).interventionActive, false);
  save = commit(save, journey.enter);
  assert.equal(read(save).player.actorId, identity);
  for (let checkpoint = 1; checkpoint <= 6; checkpoint++) save = commit(save,
    journey.order('player-transfer-step', {direction:1, observation:journey.observe('transfer', checkpoint)}));
  for (let step = 0; read(save).phase !== 'at-clan-with-player'; step++) {
    assert.ok(step < 32);
    save = commit(save, journey.order('safe-return-step'));
  }
  for (const checkpoint of [1, 2]) save = commit(save,
    journey.order('player-reception-step', {observation:journey.observe('reception', checkpoint)}));
  assert.equal(read(save).phase, 'closed-player-rescued');
  assert.equal(read(save).location, 'clan-ship');
  assert.equal(read(save).actorId, identity);
  assert.equal(read(save).readout.intervention.player.kind, 'source', 'old F evidence remains historical');
  assert.equal(read(save).onPersonalHull, false, 'historical F coordinates cannot move the rescued player back');
  assert.equal(occupation.activeSpaceRescuePresenceR1EF(save), null);
  assert.deepEqual(residence.availableClanResidenceCrew(save), ['star-watch', 'black-suture', 'threshold-guard']);
  assert.equal(save.profile.clanMarks, journey.open.profile.clanMarks);
  assert.deepEqual(save.spaceRoutesV159.trip, journey.open.spaceRoutesV159.trip);
  assert.ok(parse(save).save);
});

test('completed planet history remains readable during an F intervention too', () => {
  const started = journey.propose(journey.open, journey.order('intervention-start'));
  const historical = withPlanetHistory(started, true);
  assert.ok(parse(historical).save, parse(historical).failure);
  assert.equal(parse(withPlanetHistory(started, false)).failure, 'invalid-save');
  const target = storageWith(historical);
  const next = journey.propose(historical, journey.order('intervention-move', {x:600, y:650}));
  assert.deepEqual(persisted(next, target).planetArrival, historical.planetArrival);
});

test('title-menu modes cannot create another player during F, during E or after arrival without the personal hull', () => {
  const startedF = journey.propose(journey.open, journey.order('intervention-start'));
  for (const save of [startedF, journey.transfer[0], journey.transfer[6], journey.atClan, journey.received]) {
    assert.deepEqual(modes.mainMenuModeAccessV81(save), {'the-pit':false, 'game-reserve':false});
  }
});

/** A real verdict supplies the archived tribunal contract. Applying it to an
 * already occupied snapshot below models an older import, not a live verdict
 * during a passage (the writer separately prevents that cross-scene write). */
function withTribunalExile(save) {
  const now = '2026-12-08T16:00:00.000Z';
  const recorded = saves.recordInfractionOnSaveV147(save, {
    kind:'kill-pregnant-or-child', jurisdiction:'internal', recordedAt:now,
    witnesses:[{id:'exile-witness', name:'Témoin du tribunal', role:'accuser', account:'confirms-accusation'}],
    traces:[{id:'exile-recording', kind:'mask-recording', label:'Enregistrement du masque', shows:'act'}],
  });
  assert.ok(recorded);
  let next = {...save, tribunalV147:recorded.tribunalV147};
  for (const action of [{type:'open-trial', infractionId:recorded.infractionId},
    {type:'hear-accusation'}, {type:'close-evidence'}, {type:'close-witnesses'}, {type:'hear-verdict'}]) {
    const verdict = saves.applyTribunalActionToSaveV147(next, action, now);
    assert.equal(verdict.result.ok, true, verdict.result.message);
    next = {...next, ...verdict.update};
  }
  assert.equal(tribunal.tribunalAccessV147(next.tribunalV147).clanShip, false);
  assert.ok(parse(next).save);
  return next;
}

test('exile refuses a new cutter boarding in the real writer without altering its dispatched rescue', () => {
  const before = withTribunalExile(journey.open);
  assert.ok(crew.spaceRescueCrewProofR1E({...journey.base, tribunalV147:before.tribunalV147}),
    'historical recruited officers still provide the original radio proof');
  assert.equal(presence.spaceRescuePlayerEntryRefusalR1EE(journey.open), null);
  assert.match(presence.spaceRescuePlayerEntryRefusalR1EE(before), /exil/i);
  const target = storageWith(before);
  const bytes = new Map(target.entries);
  const refused = saves.writeSaveWithStatus(journey.propose(before, journey.enter), target.storage, target.key);
  assert.equal(refused.persisted, false);
  assert.equal(refused.failure, 'save-conflict');
  assert.deepEqual(target.entries, bytes, 'neither primary nor backup is changed by a refused boarding');
  assert.equal(target.state.primaryWrites, 0);
  assert.deepEqual(refused.save.spaceRoutesV159, before.spaceRoutesV159);

  let save = before;
  for (let step = 0; read(save).phase !== 'closed-no-extraction'; step++) {
    assert.ok(step < 32, 'the empty cutter retains its bounded safe return');
    save = persisted(journey.propose(save, journey.order('safe-return-step')), target);
  }
  assert.equal(read(save).player, null);
  assert.equal(read(save).onPersonalHull, true);
  assert.equal(read(save).clanArrival, null);
  assert.deepEqual(save.spaceRoutesV159.trip, before.spaceRoutesV159.trip);
  assert.deepEqual(save.spaceRoutesV159.distressLogR1C, before.spaceRoutesV159.distressLogR1C);
  assert.deepEqual(save.tribunalV147, before.tribunalV147);
  assert.deepEqual(save.profile, before.profile);
});

test('an exiled historical boarding can cancel at the source but cannot begin a second passage', () => {
  const before = withTribunalExile(journey.transfer[0]);
  const target = storageWith(before);
  const cancelled = persisted(journey.propose(before, journey.order('player-transfer-cancel')), target);
  assert.equal(read(cancelled).player.stage, 'cancelled');
  assert.equal(read(cancelled).onPersonalHull, true);
  const bytes = new Map(target.entries);
  const writes = target.state.primaryWrites;
  const refused = saves.writeSaveWithStatus(journey.propose(cancelled, journey.enter), target.storage, target.key);
  assert.equal(refused.persisted, false);
  assert.equal(refused.failure, 'save-conflict');
  assert.deepEqual(target.entries, bytes);
  assert.equal(target.state.primaryWrites, writes);
});

test('the admission decision does not invalidate historical exile imports or stop an observed passage already in progress', () => {
  const before = withTribunalExile(journey.transfer[1]);
  const target = storageWith(before);
  const next = journey.propose(before, journey.order('player-transfer-step', {
    direction:1, observation:journey.observe('transfer', 2),
  }));
  const saved = persisted(next, target);
  assert.equal(read(saved).player.checkpoint, 2);
  assert.deepEqual(saved.tribunalV147, before.tribunalV147);
  assert.deepEqual(saved.spaceRoutesV159.trip, before.spaceRoutesV159.trip);
  const received = withTribunalExile(journey.received);
  const imported = parse(received);
  assert.ok(imported.save);
  assert.deepEqual(imported.save.spaceRoutesV159, received.spaceRoutesV159);
  assert.deepEqual(imported.save.clanShipDocking, received.clanShipDocking);
  assert.equal(read(imported.save).phase, 'closed-player-rescued');
});
