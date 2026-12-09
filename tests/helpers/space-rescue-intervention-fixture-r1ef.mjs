import assert from 'node:assert/strict';
import {playShipAcquisitionV161} from './ship-receipt-v161.mjs';

// Chosen before any campaign is constructed: this owner produces a stable
// original docking seal for voyage 1. No dock flag or identity is rewritten.
export const RESCUE_CAMPAIGN_OWNER_R1E = '2026-12-08T16:32:00.000Z';

/** Test prerequisite fixture. Mission outcomes and starting adult resources
 * are synthetic, then every contract, recruitment and ship receipt is obtained
 * through the production reducers. This is not a browser-played campaign. */
export function createEarnedRescueCampaignR1E(qa, owner = RESCUE_CAMPAIGN_OWNER_R1E) {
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

/** Prepare an actual paid SOS sortie and, by default, its open stable airlock.
 * No physical actor positions, completion flags or recruitment IDs are seeded.
 * The helper only commits successful production actions and can traverse the
 * same SaveGame export/import boundary used by the campaign. */
export function createSpaceRescueCampaignFixtureR1E(qa, {
  initialCampaign,
  ownerCreatedAt = initialCampaign?.createdAt ?? RESCUE_CAMPAIGN_OWNER_R1E,
  stage = 'airlock-open',
  hullLeft = 0,
  routeId = 'route-oseris-nivalis',
  approachLeg = 0,
} = {}) {
  assert.ok(['reserved','on-station','airlock-open'].includes(stage), stage);
  assert.ok(Number.isInteger(approachLeg) && approachLeg >= 0, 'the SOS approach is a whole number of actual legs');
  const saves = qa.load('app/game/save.ts');
  const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
  const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
  const radio = qa.load('app/game/systems/spaceRescueHomingR1E.ts');
  const hull = qa.load('app/game/systems/spaceRouteHullR1C.ts');
  const sorties = qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
  const docking = qa.load('app/game/systems/spaceRescueDockingR1ED.ts');
  let campaign = initialCampaign ? structuredClone(initialCampaign)
    : createEarnedRescueCampaignR1E(qa, ownerCreatedAt);
  assert.equal(campaign.createdAt, ownerCreatedAt, 'fixture owner matches the supplied campaign');
  const ship = routes.spacePersonalShipV159(campaign);
  const proof = crew.spaceRescueCrewProofR1E(campaign);
  assert.ok(ship.instanceId && proof, 'the acquired hull and actual clan posts are prerequisites');
  let origin;
  const f = {
    get campaign() { return campaign; },
    get ship() { return routes.spacePersonalShipV159(campaign); },
    // Historical authority remains valid while the sortie occupies its crew.
    get proof() { return proof; },
    get availableCrewProof() { return crew.spaceRescueCrewProofR1E(campaign); },
    get origin() { return origin; },
    get record() {
      return campaign.spaceRoutesV159?.rescueSortieLogR1EB?.find(item => item.tripId === origin?.tripId) ?? null;
    },
    get readout() {
      return f.record ? sorties.inspectRescueSortieR1EB(f.record, origin, proof).readout : null;
    },
    get interventionOrigin() {
      return {ownerCreatedAt, tripId:origin.tripId, hullInstanceId:origin.hullInstanceId,
        craftInstanceId:f.record.craftInstanceId};
    },
    attemptRoute(action) {
      const before = JSON.stringify(campaign);
      const result = routes.actSpaceRoutesV159(campaign.spaceRoutesV159 ?? null, action,
        {ownerCreatedAt, ship:f.ship, clanMarks:campaign.profile.clanMarks,
          rescueCrewProof:f.availableCrewProof});
      assert.equal(JSON.stringify(campaign), before, 'a route command cannot mutate the source save');
      return result;
    },
    actRoute(action) {
      const result = f.attemptRoute(action);
      assert.equal(result.accepted, true, result.message);
      campaign = {...campaign, spaceRoutesV159:result.state,
        profile:{...campaign.profile, clanMarks:result.clanMarksAfterRescueR1EB ?? campaign.profile.clanMarks}};
      assert.equal(routes.inspectSpaceRoutesV159(campaign.spaceRoutesV159, ownerCreatedAt).status, 'valid');
      return result;
    },
    actSortie(command) {
      const order = typeof command === 'string' ? {kind:command} : command;
      const {kind, ...args} = order;
      f.actRoute({kind:'rescue-sortie', command:kind, ...args});
      return f.readout;
    },
    reload() {
      const before = structuredClone(campaign);
      const loaded = saves.parseSaveImport(saves.exportSave(campaign));
      assert.ok(loaded.save, loaded.failure);
      campaign = loaded.save;
      assert.deepEqual(campaign.spaceRoutesV159, before.spaceRoutesV159,
        'the route, rescue journals and actor states survive the real save boundary');
      assert.equal(campaign.profile.clanMarks, before.profile.clanMarks);
      return campaign;
    },
  };
  f.actRoute({kind:'engage', routeId});
  for (let leg = 0; leg < approachLeg; leg++) f.actRoute({kind:'advance'});
  const damage = hull.recordSpaceRouteBattleHullR1C(undefined, {
    ownerCreatedAt, hullInstanceId:ship.instanceId, shipId:ship.shipId,
    tripId:campaign.spaceRoutesV159.trip.tripId, incidentId:'SPACE-E33', hullLeft});
  assert.ok(damage);
  campaign = {...campaign, spaceRoutesV159:{...campaign.spaceRoutesV159, hullConditionsR1C:damage}};
  f.actRoute({kind:'send-distress'});
  const trip = campaign.spaceRoutesV159.trip;
  origin = {ownerCreatedAt, tripId:trip.tripId, routeId:trip.routeId,
    hullInstanceId:ship.instanceId, atLeg:trip.distressR1C.atLeg, sourceSystemId:trip.fromSystemId};
  const aim = radio.rescueHomingTargetR1E(origin);
  for (let n = 0; n < Math.abs(aim.bearing); n++) {
    f.actRoute({kind:'rescue-homing', command:'turn', direction:aim.bearing < 0 ? -1 : 1});
  }
  for (let n = 0; n < aim.band; n++) f.actRoute({kind:'rescue-homing', command:'band', direction:1});
  for (const command of ['scan','transmit','request-clan']) f.actRoute({kind:'rescue-homing', command});
  const marksBefore = campaign.profile.clanMarks;
  f.actSortie('reserve');
  assert.equal(campaign.profile.clanMarks, marksBefore - 180, 'the same transaction pays the one actual sortie');
  if (stage === 'reserved') { f.reload(); return f; }
  f.actSortie('configure-pilot');
  f.actSortie('launch');
  f.actSortie({kind:'pilot-steer', direction:1});
  f.actSortie({kind:'pilot-throttle', direction:1});
  for (let n = 0; n < f.readout.legsRequired; n++) f.actSortie('pilot-burn');
  f.actSortie({kind:'pilot-throttle', direction:-1});
  f.actSortie({kind:'pilot-steer', direction:-1});
  f.actSortie('pilot-hold');
  assert.equal(f.readout.phase, 'on-station');
  if (stage === 'on-station') { f.reload(); return f; }
  assert.equal(docking.rescueDockingTargetR1ED(origin).sealUnstable, false,
    'choose a stable deterministic owner before creating the campaign; never forge a seal');
  f.actSortie('dock-start');
  f.actSortie('dock-scan');
  while (f.readout.docking.lateral !== f.readout.docking.targetLateral) {
    f.actSortie({kind:'dock-align', direction:f.readout.docking.targetLateral > f.readout.docking.lateral ? 1 : -1});
  }
  for (const command of ['dock-approach','dock-approach','dock-clamp-port',
    'dock-clamp-starboard','dock-seal','dock-equalize','dock-open']) f.actSortie(command);
  assert.equal(f.readout.docking.phase, 'open');
  f.reload();
  return f;
}

