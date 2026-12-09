import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createEarnedRescueCampaignR1E, createSpaceRescueCampaignFixtureR1E} from './helpers/space-rescue-intervention-fixture-r1ef.mjs';

const qa = homeworldSceneSsrV78();
const {activeSpaceRescuePresenceR1EF: activePresence} = qa.load('app/game/systems/spaceRescuePresenceR1EF.ts');
const residence = qa.load('app/game/systems/companionResidence.ts');
const crewProof = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const interior = qa.load('app/game/systems/shipInterior25d.ts');
const clanInterior = qa.load('app/game/systems/clanShipInterior.ts');
const clanDocking = qa.load('app/game/systems/clanShipDocking.ts');
const ops = qa.load('app/game/systems/clanShipOperations.ts');
const intervention = qa.load('app/game/systems/spaceRescueInterventionR1EF.ts');
const saves = qa.load('app/game/save.ts');
const CREW = ['star-watch', 'black-suture', 'threshold-guard'];
const SHIP = 'classic-predator-spaceship';
const CLAN = {kind:'clan', shipId:'avp-predator-mothership'};

function residenceOrder(save, command, {site = 'personal', roomId = 'clan-archives'} = {}) {
  const point = site === 'personal' ? interior.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach
    : clanInterior.CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint;
  return residence.actCompanionResidence({ownerCreatedAt:save.createdAt,
    expectedRevision:save.companionResidence?.revision ?? 0, ...command}, {
    save, selectedShipId:SHIP, ownedShipIds:[SHIP], active:true, site,
    observation:{site, roomId, x:point.x, y:point.y},
  });
}

function finishReturn(f) {
  let steps = 0;
  while (f.readout.phase !== 'closed-no-extraction') {
    assert.ok(++steps <= 160, 'physical return must finish within its reserved allowance');
    f.actSortie('safe-return-step');
  }
  return steps;
}

function walkTo(f, target) {
  for (let step = 0; step < 40; step++) {
    const actor = f.readout.intervention.rescuer;
    assert.equal(actor.kind, 'source');
    if (Math.hypot(actor.actor.x - target.x, actor.actor.y - target.y) < 1e-6) return;
    const path = interior.planShipInterior25dPath(actor.roomId, actor.actor, target);
    assert.ok(path, 'the requested point has a real path in the existing ship geometry');
    const point = path.points.find(point => Math.hypot(point.x - actor.actor.x, point.y - actor.actor.y) > 1e-6);
    assert.ok(point);
    const distance = Math.hypot(point.x - actor.actor.x, point.y - actor.actor.y);
    const fraction = Math.min(1, intervention.RESCUE_INTERVENTION_MOVE_LIMIT_R1EF / distance);
    f.actSortie({kind:'intervention-move',
      x:actor.actor.x + (point.x - actor.actor.x) * fraction,
      y:actor.actor.y + (point.y - actor.actor.y) * fraction});
  }
  assert.fail('bounded movement did not reach its target');
}

function escortAndBoardPlayer(f) {
  f.actSortie('intervention-start');
  for (let crossed = 0; crossed < 8; crossed++) {
    const {rescuer, player} = f.readout.intervention;
    if (rescuer.roomId === player.roomId) break;
    const route = interior.shipInterior25dRoomRoute(rescuer.roomId, player.roomId);
    const door = interior.SHIP_INTERIOR_25D_ROOMS[rescuer.roomId].doors.find(door => door.targetRoomId === route[1]);
    assert.ok(door);
    walkTo(f, door);
    f.actSortie({kind:'intervention-door', doorId:door.id});
  }
  walkTo(f, f.readout.intervention.player.actor);
  f.actSortie('intervention-assist');
  for (let step = 0; step < 100; step++) {
    const next = intervention.nextRescueInterventionReturnR1EF(f.readout.intervention);
    assert.ok(next, 'the consenting escort has a physical path back to the paired threshold');
    if (next.kind === 'intervention-release') {
      f.actSortie('intervention-board');
      return;
    }
    f.actSortie(next);
  }
  assert.fail('escort did not reach the airlock');
}

test('real recruitment alone does not reserve officers or invent a passenger', () => {
  assert.equal(activePresence({createdAt:'2026-12-08T16:32:00.000Z'}), null);
  const save = createEarnedRescueCampaignR1E(qa);
  const before = JSON.stringify(save);
  assert.ok(crewProof.spaceRescueCrewProofR1E(save));
  assert.equal(activePresence(save), null);
  assert.deepEqual(residence.availableClanResidenceCrew(save), CREW);
  assert.equal(JSON.stringify(save), before);
});

test('a paid reservation occupies all three real posts without invalidating its historical save proof', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa, {stage:'reserved'});
  const before = JSON.stringify(f.campaign);
  assert.deepEqual(activePresence(f.campaign), {crewIds:CREW, interventionActive:false,
    playerInCutter:false, missionId:f.record.missionId});
  assert.equal(f.availableCrewProof, null);
  assert.deepEqual(residence.availableClanResidenceCrew(f.campaign), []);
  assert.deepEqual(residence.clanResidenceCrewPostRooms(f.campaign), {});
  for (const id of CREW) {
    assert.equal(residence.companionUsesLegacyClanPost(f.campaign, id), false, id);
    const result = residenceOrder(f.campaign, {type:'plan-refit', id, host:CLAN});
    assert.equal(result.accepted, false, id);
    assert.equal(result.changed, false);
    assert.match(result.message, /disponible/);
    // An untyped/replayed caller cannot borrow even a non-field specialist.
    assert.match(residence.expeditionBoardingIssue(f.campaign, id, SHIP), /sortie de secours/);
  }
  assert.equal(JSON.stringify(f.campaign), before, 'availability queries and refused actions are read-only');
  f.reload();
  assert.deepEqual(activePresence(f.campaign).crewIds, CREW);
  assert.equal(f.availableCrewProof, null, 'save inspection uses historical proof, not currently occupied posts');
});

test('recalling a prepared cutter releases the reservation without a passenger, refund or altered residence', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa, {stage:'reserved'});
  const before = structuredClone(f.campaign);
  f.actSortie('safe-return-step');
  assert.equal(f.readout.phase, 'closed-no-extraction');
  assert.equal(activePresence(f.campaign), null);
  assert.deepEqual(residence.availableClanResidenceCrew(f.campaign), CREW);
  assert.ok(f.availableCrewProof);
  assert.equal(f.campaign.profile.clanMarks, before.profile.clanMarks);
  assert.deepEqual(f.campaign.companionResidence, before.companionResidence);
  assert.deepEqual(f.campaign.spaceRoutesV159.trip, before.spaceRoutesV159.trip);
  assert.deepEqual(f.campaign.spaceRoutesV159.hullConditionsR1C, before.spaceRoutesV159.hullConditionsR1C);
  f.reload();
  assert.equal(activePresence(f.campaign), null);
});

test('real diagnosis and stabilization before intervention preserve the reserved crew and the recorded damage', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa, {stage:'reserved', hullLeft:10});
  const reservation = activePresence(f.campaign);
  f.actRoute({kind:'hull-diagnose'});
  f.actRoute({kind:'hull-stabilize'});
  const hull = f.campaign.spaceRoutesV159.hullConditionsR1C.find(entry => entry.hullInstanceId === f.origin.hullInstanceId);
  assert.equal(hull.integrityPercent, 10);
  assert.equal(hull.diagnosed, true);
  assert.equal(hull.stabilized, true);
  assert.deepEqual(activePresence(f.campaign), reservation);
  assert.equal(f.availableCrewProof, null);
  assert.deepEqual(residence.availableClanResidenceCrew(f.campaign), []);
  f.reload();
  assert.deepEqual(activePresence(f.campaign), reservation);
  finishReturn(f);
  assert.equal(activePresence(f.campaign), null);
});

test('presence refuses broken owner, trip, beacon, hull and replay identity chains', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa, {stage:'reserved'});
  const mutations = [
    ['owner', save => { save.createdAt = 'foreign'; }],
    ['route owner', save => { save.spaceRoutesV159.ownerCreatedAt = 'foreign'; }],
    ['future route', save => { save.spaceRoutesV159.version = 2; }],
    ['no current voyage', save => { save.spaceRoutesV159.trip = null; }],
    ['sequence', save => { save.spaceRoutesV159.tripSequence++; }],
    ['location', save => { save.spaceRoutesV159.location.fromSystemId = 'system-other'; }],
    ['beacon identity', save => { save.spaceRoutesV159.trip.distressR1C.hullInstanceId = 'other-hull'; }],
    ['beacon leg', save => { save.spaceRoutesV159.trip.distressR1C.atLeg++; }],
    ['unproven hull', save => { save.spaceRoutesV159.hullConditionsR1C = []; }],
    ['unacknowledged SOS', save => { save.spaceRoutesV159.distressLogR1C[0].status = 'sent-unacknowledged'; }],
    ['SOS route', save => { save.spaceRoutesV159.distressLogR1C[0].routeId = 'other-route'; }],
    ['duplicated SOS', save => { save.spaceRoutesV159.distressLogR1C.push(structuredClone(save.spaceRoutesV159.distressLogR1C[0])); }],
    ['radio hull', save => { save.spaceRoutesV159.rescueHomingLogR1E[0].hullInstanceId = 'other-hull'; }],
    ['missing acknowledgement', save => { save.spaceRoutesV159.rescueHomingLogR1E[0].orders.pop(); }],
    ['sortie identity', save => { save.spaceRoutesV159.rescueSortieLogR1EB[0].missionId = 'other-sortie'; }],
    ['cutter identity', save => { save.spaceRoutesV159.rescueSortieLogR1EB[0].craftInstanceId = 'other-cutter'; }],
    ['forged crew', save => { save.spaceRoutesV159.rescueSortieLogR1EB[0].orders[0].proof.crewIds[1] = 'invented-medic'; }],
    ['forged readout', save => { save.spaceRoutesV159.rescueSortieLogR1EB[0].intervention = {player:{kind:'cutter'}}; }],
    ['forged order', save => { save.spaceRoutesV159.rescueSortieLogR1EB[0].orders.push({kind:'intervention-board'}); }],
  ];
  for (const [label, mutate] of mutations) {
    const save = structuredClone(f.campaign);
    mutate(save);
    const before = JSON.stringify(save);
    assert.equal(activePresence(save), null, label);
    assert.equal(JSON.stringify(save), before, label);
  }
});

test('intervention occupancy ends when the medic returns to the cutter, before the crew reservation ends', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  assert.equal(activePresence(f.campaign).interventionActive, false);
  f.actSortie('intervention-start');
  assert.equal(activePresence(f.campaign).interventionActive, true);
  assert.equal(activePresence(f.campaign).playerInCutter, false);
  f.reload();
  assert.equal(activePresence(f.campaign).interventionActive, true);
  f.actSortie('safe-return-step');
  assert.equal(f.readout.intervention.rescuer.kind, 'cutter');
  assert.equal(activePresence(f.campaign).interventionActive, false);
  assert.deepEqual(activePresence(f.campaign).crewIds, CREW);
  assert.deepEqual(residence.availableClanResidenceCrew(f.campaign), []);
  finishReturn(f);
  assert.equal(activePresence(f.campaign), null);
  assert.deepEqual(residence.availableClanResidenceCrew(f.campaign), CREW);
});

test('player location follows genuine escort and boarding commands, survives import, and clears on physical disembarkation', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  const before = structuredClone(f.campaign);
  escortAndBoardPlayer(f);
  assert.equal(activePresence(f.campaign).interventionActive, true);
  assert.equal(activePresence(f.campaign).playerInCutter, true);
  f.reload();
  assert.equal(activePresence(f.campaign).playerInCutter, true);
  f.actSortie('safe-return-step');
  assert.equal(f.readout.intervention.player.kind, 'source');
  assert.equal(activePresence(f.campaign).playerInCutter, false);
  assert.equal(activePresence(f.campaign).interventionActive, true, 'the medic still stands in the source hull');
  finishReturn(f);
  assert.equal(activePresence(f.campaign), null);
  assert.deepEqual(f.campaign.spaceRoutesV159.trip, before.spaceRoutesV159.trip);
  assert.deepEqual(f.campaign.spaceRoutesV159.location, before.spaceRoutesV159.location);
  assert.deepEqual(f.campaign.spaceRoutesV159.hullConditionsR1C, before.spaceRoutesV159.hullConditionsR1C);
  assert.deepEqual(f.campaign.clanShipDocking, before.clanShipDocking);
  assert.deepEqual(f.campaign.profile, before.profile);
  assert.deepEqual(f.campaign.inventory, before.inventory);
  f.reload();
});

function installedMedicCampaign() {
  let save = createEarnedRescueCampaignR1E(qa);
  const dock = action => {
    const result = clanDocking.actClanShipDocking(save.clanShipDocking, action,
      {ownerCreatedAt:save.createdAt, personalShipId:SHIP});
    assert.equal(result.accepted, true, result.message);
    save = {...save, clanShipDocking:result.state};
  };
  for (const type of ['approach', 'dock', 'board']) dock({type});
  const clanAction = (command, roomId = 'conseil') => {
    if (save.clanShipDocking.roomId !== roomId) dock({type:'move-room', roomId});
    const result = ops.actClanShipOperations(save.clanShipOperations,
      {...command, expectedRevision:save.clanShipOperations.revision},
      {ownerCreatedAt:save.createdAt, campaign:save, docking:save.clanShipDocking});
    assert.equal(result.accepted, true, result.message);
    save = {...save, clanShipOperations:result.state,
      profile:{...save.profile, clanMarks:save.profile.clanMarks + result.clanMarksReward}};
  };
  clanAction({type:'accept-contract', contractId:'ship-training-circuit'});
  for (const step of ops.clanShipContract('ship-training-circuit').steps) {
    clanAction({type:'interior-step', stepId:step.id}, step.roomId);
  }
  clanAction({type:'recruit', npcId:'ash-scar'}, 'entrainement');
  const install = id => {
    for (const type of ['plan-refit', 'fund-refit', 'complete-refit']) {
      const roomId = type === 'plan-refit' ? 'archives' : 'hangar';
      if (save.clanShipDocking.roomId !== roomId) dock({type:'move-room', roomId});
      const result = residenceOrder(save, {type, id, ...(type === 'plan-refit' ? {host:CLAN} : {})}, {site:'clan', roomId});
      assert.equal(result.accepted, true, result.message);
      save = {...save, companionResidence:result.state,
        profile:{...save.profile, clanMarks:result.clanMarks},
        ...(result.expeditionRoster ? {expeditionRoster:result.expeditionRoster} : {})};
    }
  };
  install('ash-scar');
  install('black-suture');
  assert.equal(residence.clanResidenceCrewPostRooms(save)['black-suture'], 'soins', 'the real allocated berth preserves her required post');
  for (const type of ['return-to-personal', 'undock']) dock({type});
  assert.ok(saves.parseSaveImport(saves.exportSave(save)).save);
  return save;
}

test('a recruited and installed medic keeps her berth but no avatar, service or reassignment during the sortie', () => {
  const initialCampaign = installedMedicCampaign();
  const before = structuredClone(initialCampaign.companionResidence);
  const f = createSpaceRescueCampaignFixtureR1E(qa, {initialCampaign, stage:'reserved'});
  const entries = residence.companionResidencePresence(f.campaign, CLAN);
  const medic = entries.find(entry => entry.id === 'black-suture');
  assert.ok(medic);
  assert.equal(medic.location, 'mission');
  assert.equal(medic.quarterVisible, true);
  assert.equal(medic.avatarVisible, false);
  assert.equal(medic.serviceAvailable, false);
  assert.equal(entries.find(entry => entry.id === 'ash-scar').serviceAvailable, true);
  assert.deepEqual(residence.availableClanResidenceCrew(f.campaign), ['ash-scar']);
  for (const type of ['plan-refit', 'fund-refit', 'complete-refit', 'reserve', 'suspend', 'resume']) {
    // Even a stale hub callback presenting a different physical station cannot
    // transfer, suspend or reassign a person already occupied by the rescue.
    const result = residenceOrder(f.campaign,
      {type, id:'black-suture', ...(type === 'plan-refit' ? {host:{kind:'personal', shipId:SHIP}} : {})},
      {site:'clan', roomId:'hangar'});
    assert.equal(result.accepted, false, type);
    assert.equal(result.changed, false, type);
  }
  f.reload();
  assert.deepEqual(f.campaign.companionResidence, before);
  finishReturn(f);
  const restored = residence.companionResidencePresence(f.campaign, CLAN).find(entry => entry.id === 'black-suture');
  assert.equal(restored.location, 'aboard');
  assert.equal(restored.avatarVisible, true);
  assert.equal(restored.serviceAvailable, true);
  assert.deepEqual(f.campaign.companionResidence, before, 'the lease never rewrites recruitment, installation or deployment');
  assert.ok(residence.availableClanResidenceCrew(f.campaign).includes('black-suture'));
});
