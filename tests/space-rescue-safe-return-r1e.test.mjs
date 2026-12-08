import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {playShipAcquisitionV161} from './helpers/ship-receipt-v161.mjs';

const qa = homeworldSceneSsrV78();
const sorties = qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const docking = qa.load('app/game/systems/spaceRescueDockingR1ED.ts');
const owner = '2026-12-08T16:30:00.000Z';
const proof = {ownerCreatedAt:owner, rosterRevision:11,
  crewIds:['star-watch','black-suture','threshold-guard'],
  postIds:['conseil','soins','hangar']};
const safe = {kind:'safe-return-step'};

function originFor(legs = 1, {unstable, targetLateral} = {}) {
  for (let sequence = 1; sequence <= 200; sequence++) {
    const origin = {ownerCreatedAt:owner, tripId:`voyage-v159-${sequence}`,
      routeId:'route-oseris-nivalis', hullInstanceId:'owned-hull-safe-return',
      atLeg:legs, sourceSystemId:'system-oseris'};
    const target = docking.rescueDockingTargetR1ED(origin);
    if ((unstable === undefined || target.sealUnstable === unstable) &&
      (targetLateral === undefined || target.lateral === targetLateral)) return origin;
  }
  assert.fail('No deterministic origin matches the requested docking scenario');
}

function fixture(legs = 1, options = {}) {
  const origin = originFor(legs, options);
  let result = null;
  const f = {
    origin,
    get record() { return result.record; },
    get readout() { return result.readout; },
    attempt(command) {
      return sorties.actRescueSortieR1EB(result?.record ?? null, origin, proof, command);
    },
    act(command) {
      const before = result?.record;
      const serializedBefore = JSON.stringify(before);
      const next = f.attempt(typeof command === 'string' ? {kind:command} : command);
      assert.ok(next, `Rejected ${JSON.stringify(command)} in ${JSON.stringify(result?.readout)}`);
      assert.equal(JSON.stringify(before), serializedBefore, 'an action must not mutate its input journal');
      result = next;
      return next.readout;
    },
    reload() {
      const wire = JSON.parse(JSON.stringify(result.record));
      const replay = sorties.inspectRescueSortieR1EB(wire, origin, proof);
      assert.deepEqual(replay, result, 'replay must reconstruct the complete same state');
      result = replay;
      return replay.readout;
    },
  };
  f.act({kind:'reserve', proof});
  return f;
}

const steer = (f, direction) => f.act({kind:'pilot-steer', direction});
const throttle = (f, direction) => f.act({kind:'pilot-throttle', direction});

function launch(f, manual = true) {
  if (manual) f.act('configure-pilot');
  f.act('launch');
  return f;
}

function station(f, ticks = null) {
  launch(f);
  steer(f, 1);
  throttle(f, 1);
  for (let n = 0; n < f.readout.legsRequired; n++) f.act('pilot-burn');
  throttle(f, -1);
  steer(f, -1);
  if (ticks !== null) {
    let remaining = ticks - 1 - f.readout.pilot.tacticalTicks;
    assert.ok(remaining >= 0);
    if (remaining % 2) { f.act('pilot-scan'); remaining--; }
    for (let n = 0; n < remaining / 2; n++) { steer(f, 1); steer(f, -1); }
  }
  f.act('pilot-hold');
  assert.equal(f.readout.phase, 'on-station');
  if (ticks !== null) assert.equal(f.readout.pilot.tacticalTicks, ticks);
  return f;
}

function openAirlock(f) {
  f.act('dock-start');
  f.act('dock-scan');
  while (f.readout.docking.lateral !== f.readout.docking.targetLateral) {
    f.act({kind:'dock-align', direction:f.readout.docking.targetLateral > f.readout.docking.lateral ? 1 : -1});
  }
  for (const command of ['dock-approach','dock-approach','dock-clamp-port',
    'dock-clamp-starboard','dock-seal','dock-equalize','dock-open']) f.act(command);
  assert.equal(f.readout.docking.phase, 'open');
  return f;
}

function returnHome(f, afterStep = () => {}) {
  const initialFuel = f.readout.fuelRemaining;
  const initialIntegrity = f.readout.pilot?.integrityPercent;
  const initialImpacts = f.readout.pilot?.impacts;
  const id = f.record.craftInstanceId;
  const fee = f.record.feeMarks;
  const snapshots = [];
  while (f.readout.phase !== 'closed-no-extraction') {
    assert.ok(snapshots.length < 32, 'the reserved return budget must suffice');
    const before = structuredClone(f.readout);
    f.act(safe);
    assert.equal(f.readout.safeReturnSteps, (before.safeReturnSteps ?? 0) + 1);
    assert.equal(f.readout.ordersUsed, before.ordersUsed + 1);
    assert.ok(before.legsFromBase - f.readout.legsFromBase >= 0);
    assert.ok(before.legsFromBase - f.readout.legsFromBase <= 1,
      'one return command cannot teleport across multiple sectors');
    assert.ok(before.fuelRemaining - f.readout.fuelRemaining >= 0);
    assert.ok(before.fuelRemaining - f.readout.fuelRemaining <= 1,
      'a return command performs only one real maneuver');
    assert.equal(f.record.craftInstanceId, id);
    assert.equal(f.record.feeMarks, fee);
    assert.equal(f.readout.pilot?.integrityPercent, initialIntegrity, 'no repairs or new collisions during guided withdrawal');
    assert.equal(f.readout.pilot?.impacts, initialImpacts);
    f.reload();
    snapshots.push(structuredClone(f.readout));
    afterStep(f, snapshots.length);
  }
  assert.equal(f.readout.legsFromBase, 0);
  assert.ok(f.readout.fuelRemaining <= initialFuel);
  assert.equal(f.attempt(safe), null, 'a completed sortie cannot be replayed as a new return');
  return snapshots;
}

test('a legacy journal at 80 pilot actions can return without resetting damage, fuel or distance', () => {
  const f = launch(fixture());
  throttle(f, 1);
  f.act('pilot-burn'); // lane zero crosses the genuine deterministic obstacle
  throttle(f, -1);
  while (f.readout.pilot.tacticalTicks < 80) steer(f, f.readout.pilot.lateral === 0 ? 1 : -1);
  assert.equal(f.readout.pilot.tacticalTicks, 80);
  assert.equal(f.readout.pilot.integrityPercent, 75);
  assert.equal(f.readout.legsFromBase, 1);
  assert.equal(f.attempt({kind:'pilot-throttle', direction:1}), null);
  f.reload();
  const snapshots = returnHome(f);
  assert.equal(snapshots[0].legsFromBase, 1, 'initiating return does not move the cutter');
  assert.equal(f.readout.fuelRemaining, 2);
  assert.equal(f.readout.pilot.integrityPercent, 75);
  assert.equal(f.readout.pilot.impacts, 1);
  assert.ok(f.readout.pilot.tacticalTicks > 80);
});

test('an airlock saturated at 32 actions closes and releases clamps in physical order', () => {
  const f = openAirlock(station(fixture(1, {unstable:false, targetLateral:0})));
  while (f.readout.docking.steps < 32) {
    f.act(f.readout.docking.phase === 'open' ? 'dock-close' : 'dock-open');
  }
  assert.equal(f.readout.docking.phase, 'open');
  assert.equal(f.attempt({kind:'dock-close'}), null);
  f.reload();
  const snapshots = returnHome(f);
  assert.deepEqual(snapshots.slice(0, 6).map(state => state.docking.phase),
    ['equalized','sealed','clamped','contact','contact','clear']);
  assert.equal(snapshots[3].docking.portClamp, true);
  assert.equal(snapshots[3].docking.starboardClamp, false);
  assert.equal(snapshots[4].docking.portClamp, false);
  assert.equal(snapshots[4].legsFromBase, 1, 'the cutter stays at the target until clamps are released');
  assert.equal(snapshots[5].fuelRemaining, snapshots[4].fuelRemaining - 1);
  assert.equal(f.readout.fuelRemaining, 0, 'outbound, approach, withdrawal and inbound fuel are all paid');
});

test('96 normal orders remain replayable and use a separate bounded reserve for the return', () => {
  const f = openAirlock(station(fixture(8, {unstable:false, targetLateral:0}), 80));
  while (f.readout.ordersUsed < 96) {
    f.act(f.readout.docking.phase === 'open' ? 'dock-close' : 'dock-open');
  }
  const legacyRecord = structuredClone(f.record);
  assert.equal(f.readout.ordersUsed, 96);
  assert.equal(f.attempt({kind:f.readout.docking.phase === 'open' ? 'dock-close' : 'dock-open'}), null);
  f.reload();
  returnHome(f);
  assert.deepEqual(f.record.orders.slice(0, 96), legacyRecord.orders, 'old history is never discarded or compacted');
  assert.ok(f.record.orders.length > 96);
  assert.ok(f.record.orders.length <= 128);
  assert.equal(f.readout.fuelRemaining, 0);
  assert.equal(f.readout.safeReturnSteps, f.record.orders.length - 96);
  assert.equal(sorties.RESCUE_SORTIE_MAX_ORDERS_R1EB, 96);
  assert.equal(sorties.RESCUE_SORTIE_RETURN_STEPS_R1EB, 32);
  assert.equal(sorties.RESCUE_SORTIE_MAX_REPLAY_ORDERS_R1EB, 128);
});

test('return stays within 32 maneuvers at every supported distance, including fully open airlocks', () => {
  for (let distance = 1; distance <= 8; distance++) {
    for (const targetLateral of [-1, 0, 1]) {
      const f = openAirlock(station(fixture(distance, {unstable:false, targetLateral})));
      const snapshots = returnHome(f);
      assert.ok(snapshots.length <= 32, `distance ${distance}, lateral ${targetLateral}`);
      assert.equal(f.readout.fuelRemaining, 0);
      assert.equal(f.readout.docking.phase, 'clear');
      assert.equal(f.readout.pilot.throttle, 0);
      assert.equal(f.readout.pilot.lateral, 0);
    }
  }
});

test('safety mode cannot resume the approach or insert freely chosen actions after reloading', () => {
  const f = openAirlock(station(fixture(2, {unstable:false})));
  f.act(safe);
  f.reload();
  const journal = structuredClone(f.record);
  const otherwiseValid = {kind:'dock-open'};
  assert.equal(f.readout.docking.phase, 'equalized');
  assert.equal(f.attempt(otherwiseValid), null, 'the player cannot spend the reserved return budget reopening the hatch');
  const tampered = structuredClone(journal);
  tampered.orders.push(otherwiseValid);
  assert.equal(sorties.inspectRescueSortieR1EB(tampered, f.origin, proof).record, null);
  for (const forged of [
    {kind:'safe-return-step', direction:1},
    {kind:'safe-return-step', command:'pilot-burn'},
    {kind:'safe-return-step', fuelRemaining:999},
    {kind:'reserve', proof},
  ]) assert.equal(f.attempt(forged), null, JSON.stringify(forged));
  assert.deepEqual(f.record, journal, 'rejected commands leave the persisted operation intact');
  returnHome(f);
});

test('prepared and old segmented sorties can return without manufacturing a tactical pilot', () => {
  const prepared = fixture();
  assert.equal(returnHome(prepared).length, 1);
  assert.equal(prepared.readout.pilot, undefined);
  assert.equal(prepared.readout.fuelRemaining, prepared.readout.fuelLoaded);
  const old = launch(fixture(8), false);
  for (let n = 0; n < 8; n++) old.act('fly-leg');
  const snapshots = returnHome(old);
  assert.equal(snapshots.length, 9);
  assert.equal(snapshots[0].phase, 'inbound');
  assert.equal(snapshots[0].legsFromBase, 8);
  assert.equal(old.readout.pilot, undefined);
  assert.equal(old.readout.fuelRemaining, 2);
});

test('an outbound abort brakes before closing; a cutter already home still brakes and centers before docking', () => {
  const outbound = launch(fixture());
  throttle(outbound, 1); throttle(outbound, 1);
  const outboundSteps = returnHome(outbound);
  assert.deepEqual(outboundSteps.slice(0, 2).map(s => s.pilot.throttle), [1, 0]);
  assert.equal(outboundSteps[0].phase, 'outbound');
  assert.equal(outbound.readout.fuelRemaining, 4);
  const inbound = station(fixture());
  inbound.act('recall'); steer(inbound, 1); throttle(inbound, 1); inbound.act('pilot-burn');
  assert.equal(inbound.readout.phase, 'inbound');
  assert.equal(inbound.readout.legsFromBase, 0);
  const inboundSteps = returnHome(inbound);
  assert.equal(inboundSteps[0].pilot.throttle, 0);
  assert.equal(inboundSteps[0].phase, 'inbound');
  assert.equal(inboundSteps.at(-1).pilot.lateral, 0);
  assert.equal(inbound.readout.fuelRemaining, 2);
});

test('unscanned approach and unstable seals both retain a valid withdrawal route', () => {
  const survey = station(fixture());
  survey.act('dock-start');
  const surveySteps = returnHome(survey);
  assert.equal(surveySteps[0].docking.phase, 'approach', 'survey must be scanned before the valid withdrawal primitive');
  assert.equal(surveySteps[1].docking.phase, 'clear');
  assert.equal(survey.readout.fuelRemaining, 1);
  const unstable = station(fixture(3, {unstable:true}));
  unstable.act('dock-start'); unstable.act('dock-scan');
  while (unstable.readout.docking.lateral !== unstable.readout.docking.targetLateral) {
    unstable.act({kind:'dock-align', direction:unstable.readout.docking.targetLateral > unstable.readout.docking.lateral ? 1 : -1});
  }
  for (const command of ['dock-approach','dock-approach','dock-clamp-port','dock-clamp-starboard','dock-seal']) unstable.act(command);
  assert.equal(unstable.attempt({kind:'dock-equalize'}), null);
  const unstableSteps = returnHome(unstable);
  assert.equal(unstableSteps[0].docking.phase, 'clamped', 'failed seal is withdrawn without pressurization');
  assert.equal(unstable.readout.fuelRemaining, 0);
});

test('safe return cannot legitimize impossible old history, forged identity or an oversized journal', () => {
  const f = station(fixture());
  const original = structuredClone(f.record);
  for (const mutate of [
    record => { record.orders.splice(1, 0, {kind:'pilot-burn'}); },
    record => { record.ownerCreatedAt = 'different-owner'; },
    record => { record.feeMarks = 0; },
    record => { record.craftInstanceId = 'free-replacement-cutter'; },
    record => { record.safeReturnSteps = 1; },
  ]) {
    const forged = structuredClone(original);
    mutate(forged);
    forged.orders.push(safe);
    assert.equal(sorties.inspectRescueSortieR1EB(forged, f.origin, proof).record, null);
    assert.equal(sorties.actRescueSortieR1EB(forged, f.origin, proof, safe), null);
  }
  const tooLarge = structuredClone(original);
  while (tooLarge.orders.length <= 128) tooLarge.orders.push(safe);
  assert.equal(sorties.inspectRescueSortieR1EB(tooLarge, f.origin, proof).record, null);
  assert.deepEqual(f.record, original);
});

// Campaign import checks the real clan recruitment history as well as the
// cutter's own replay. The fixture earns those contracts and posts through
// production modules instead of adding three IDs directly to a save.
function earnedCampaign() {
  const saves = qa.load('app/game/save.ts');
  const clanDocking = qa.load('app/game/systems/clanShipDocking.ts');
  const ops = qa.load('app/game/systems/clanShipOperations.ts');
  const {MISSION_BY_ID, MISSIONS} = qa.load('app/game/data.ts');
  const personalShipId = 'classic-predator-spaceship';
  let berth = clanDocking.createClanShipDockingState(owner, personalShipId);
  const dockingContext = {ownerCreatedAt:owner, personalShipId};
  for (const type of ['approach','dock','board']) {
    const result = clanDocking.actClanShipDocking(berth, {type}, dockingContext);
    assert.equal(result.accepted, true, result.message); berth = result.state;
  }
  let campaign = {...saves.defaultSave(owner), clanShipDocking:berth,
    clanShipOperations:ops.createClanShipOperations(owner)};
  campaign.profile.clanMarks = 500;
  const missionResult = missionId => {
    const mission = MISSION_BY_ID[missionId];
    return {missionId, difficultyId:'hunter', outcome:'success', score:85, scans:3,
      elapsedSeconds:220, completedObjectiveIds:mission.objectives.filter(item => item.required || item.kind === 'extract').map(item => item.id),
      honorEvents:[], trophyQuality:'elite', trophyClaims:[{id:missionId + '-safe-return-proof',
        definitionId:mission.trophy.id, targetName:mission.targetName, targetKind:mission.targetKind,
        partId:mission.trophy.partId, condition:'pristine', quality:'elite'}],
      kills:3, secondWindUsed:false, completedAt:'2026-12-08T16:35:00.000Z'};
  };
  const act = (type, values = {}, roomId = 'conseil') => {
    if (campaign.clanShipDocking.roomId !== roomId) {
      const moved = clanDocking.actClanShipDocking(campaign.clanShipDocking, {type:'move-room', roomId}, dockingContext);
      assert.equal(moved.accepted, true, moved.message);
      campaign = {...campaign, clanShipDocking:moved.state};
    }
    const result = ops.actClanShipOperations(campaign.clanShipOperations,
      {type, expectedRevision:campaign.clanShipOperations.revision, ...values},
      {ownerCreatedAt:owner, docking:campaign.clanShipDocking, campaign});
    assert.equal(result.accepted, true, result.message);
    campaign = {...campaign, clanShipOperations:result.state,
      profile:{...campaign.profile, clanMarks:campaign.profile.clanMarks + result.clanMarksReward}};
  };
  for (const step of ops.CLAN_SHIP_ONBOARDING_STEPS) act('onboard-step', {stepId:step.id}, step.roomId);
  act('accept-mandate');
  for (const contractId of ['ship-triage-route','ship-seal-check']) {
    act('accept-contract', {contractId});
    for (const step of ops.clanShipContract(contractId).steps) act('interior-step', {stepId:step.id}, step.roomId);
  }
  const missionId = ops.clanShipContract('field-ice-route').missionId;
  const mission = MISSION_BY_ID[missionId];
  for (const previous of MISSIONS.filter(item => item.order < mission.order)) {
    if (campaign.missionProgress[previous.id].status !== 'completed') {
      campaign = saves.applyMissionResult(campaign, missionResult(previous.id));
    }
  }
  act('accept-contract', {contractId:'field-ice-route'});
  const encounterRun = campaign.missionProgress[missionId].attempts;
  const bound = ops.bindClanShipMission(campaign.clanShipOperations,
    {ownerCreatedAt:owner, missionId, encounterRun, expectedRevision:campaign.clanShipOperations.revision});
  assert.equal(bound.accepted, true, bound.message);
  campaign = {...campaign, clanShipOperations:bound.state};
  const result = missionResult(missionId);
  const progressed = saves.applyMissionResult(campaign, result);
  const settled = ops.settleClanShipMission(campaign.clanShipOperations, campaign, progressed, result,
    {ownerSaveCreatedAt:owner, missionId, encounterRun});
  assert.equal(settled.accepted, true, settled.message);
  campaign = {...progressed, clanShipOperations:settled.state,
    profile:{...progressed.profile, clanMarks:progressed.profile.clanMarks + settled.clanMarksReward}};
  for (const npcId of ['star-watch','black-suture','threshold-guard']) {
    const recruit = ops.CLAN_SHIP_RECRUITS.find(item => item.id === npcId);
    act('recruit', {npcId}, recruit.roomId);
  }
  campaign.profile.honor = 250;
  campaign.profile.rankId = 'blooded';
  campaign = playShipAcquisitionV161(qa, campaign);
  for (const type of ['return-to-personal','undock']) {
    const result = clanDocking.actClanShipDocking(campaign.clanShipDocking, {type}, dockingContext);
    assert.equal(result.accepted, true, result.message);
    campaign = {...campaign, clanShipDocking:result.state};
  }
  return campaign;
}

test('real campaign export/import resumes a saturated sortie and never heals, pays or extracts the player', () => {
  const saves = qa.load('app/game/save.ts');
  const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
  const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
  const radio = qa.load('app/game/systems/spaceRescueHomingR1E.ts');
  const hull = qa.load('app/game/systems/spaceRouteHullR1C.ts');
  let campaign = earnedCampaign();
  const ship = routes.spacePersonalShipV159(campaign);
  const crewProof = crew.spaceRescueCrewProofR1E(campaign);
  assert.ok(ship.instanceId && crewProof);
  const act = action => {
    const result = routes.actSpaceRoutesV159(campaign.spaceRoutesV159 ?? null, action,
      {ownerCreatedAt:owner, ship, clanMarks:campaign.profile.clanMarks, rescueCrewProof:crewProof});
    assert.equal(result.accepted, true, result.message);
    campaign = {...campaign, spaceRoutesV159:result.state,
      profile:{...campaign.profile, clanMarks:result.clanMarksAfterRescueR1EB ?? campaign.profile.clanMarks}};
  };
  act({kind:'engage', routeId:'route-oseris-nivalis'});
  const damage = hull.recordSpaceRouteBattleHullR1C(undefined, {
    ownerCreatedAt:owner, hullInstanceId:ship.instanceId, shipId:ship.shipId,
    tripId:campaign.spaceRoutesV159.trip.tripId, incidentId:'SPACE-E33', hullLeft:0});
  assert.ok(damage);
  campaign = {...campaign, spaceRoutesV159:{...campaign.spaceRoutesV159, hullConditionsR1C:damage}};
  act({kind:'send-distress'});
  const trip = campaign.spaceRoutesV159.trip;
  const origin = {ownerCreatedAt:owner, tripId:trip.tripId, routeId:trip.routeId,
    hullInstanceId:ship.instanceId, atLeg:trip.distressR1C.atLeg, sourceSystemId:trip.fromSystemId};
  const aim = radio.rescueHomingTargetR1E(origin);
  for (let n = 0; n < Math.abs(aim.bearing); n++) act({kind:'rescue-homing', command:'turn', direction:aim.bearing < 0 ? -1 : 1});
  for (let n = 0; n < aim.band; n++) act({kind:'rescue-homing', command:'band', direction:1});
  for (const command of ['scan','transmit','request-clan']) act({kind:'rescue-homing', command});
  const marksBefore = campaign.profile.clanMarks;
  for (const command of ['reserve','configure-pilot','launch']) act({kind:'rescue-sortie', command});
  assert.equal(campaign.profile.clanMarks, marksBefore - 180);
  const info = () => sorties.inspectRescueSortieR1EB(campaign.spaceRoutesV159.rescueSortieLogR1EB[0], origin, crewProof).readout;
  act({kind:'rescue-sortie', command:'pilot-throttle', direction:1});
  act({kind:'rescue-sortie', command:'pilot-burn'});
  act({kind:'rescue-sortie', command:'pilot-throttle', direction:-1});
  while (info().pilot.tacticalTicks < 80) {
    act({kind:'rescue-sortie', command:'pilot-steer', direction:info().pilot.lateral === 0 ? 1 : -1});
  }
  const untouchedTrip = structuredClone(campaign.spaceRoutesV159.trip);
  const originalHull = structuredClone(campaign.spaceRoutesV159.hullConditionsR1C);
  const originalAcquisition = structuredClone(campaign.shipAcquisitionV89);
  const roster = structuredClone(campaign.clanShipOperations);
  const importCurrent = () => {
    const imported = saves.parseSaveImport(saves.exportSave(campaign));
    assert.ok(imported.save, imported.failure);
    campaign = imported.save;
  };
  importCurrent();
  let steps = 0;
  while (info().phase !== 'closed-no-extraction') {
    assert.ok(steps++ < 32);
    act({kind:'rescue-sortie', command:'safe-return-step'});
    importCurrent();
  }
  assert.equal(campaign.profile.clanMarks, marksBefore - 180);
  assert.deepEqual(campaign.spaceRoutesV159.trip, untouchedTrip);
  assert.deepEqual(campaign.spaceRoutesV159.hullConditionsR1C, originalHull);
  assert.deepEqual(campaign.shipAcquisitionV89, originalAcquisition);
  assert.deepEqual(campaign.clanShipOperations, roster);
  assert.deepEqual(campaign.spaceRoutesV159.arrivals, []);
  assert.deepEqual(campaign.spaceRoutesV159.retreatLogV1 ?? [], []);
  assert.equal(info().pilot.integrityPercent, 75);
  assert.equal(info().fuelRemaining, 2);
});
