import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from '../../helpers/homeworld-scene-ssr-v78.mjs';

// Build a disposable browser fixture through the real campaign reducers. Only
// mission outcomes are synthetic: this fixture does not claim a HuntCanvas run.
const qa = homeworldSceneSsrV78();
const residence = qa.load('app/game/systems/companionResidence.ts');
const saves = qa.load('app/game/save.ts');
const triad = qa.load('app/game/systems/planetInsertion.ts');
const ops = qa.load('app/game/systems/clanShipOperations.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const personal = qa.load('app/game/systems/shipInterior25d.ts');
const clan = qa.load('app/game/systems/clanShipInterior.ts');
const loyaltyRules = qa.load('app/game/systems/companionLoyaltyContractsV1.ts');
const { MISSION_BY_ID, MISSIONS } = qa.load('app/game/data.ts');
const OWNER = '2026-11-08T09:00:00.000Z';
const SHIP = 'classic-predator-spaceship', OTHER_SHIP = 'wolf-ship';
const PERSONAL = { kind: 'personal', shipId: SHIP };
const CLAN = { kind: 'clan', shipId: 'avp-predator-mothership' };
function rawResult(missionId = 'jungle-vey', values = {}) {
  const mission = MISSION_BY_ID[missionId];
  return { missionId, difficultyId: 'hunter', outcome: 'success', score: 80, scans: 3, elapsedSeconds: 240,
    completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === 'extract').map(item => item.id),
    honorEvents: [], trophyQuality: 'elite', trophyClaims: [{ id: `${missionId}-companion-proof`, definitionId: mission.trophy.id,
      targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: 'pristine', quality: 'elite' }],
    kills: 3, secondWindUsed: false, completedAt: '2026-11-08T10:00:00.000Z', ...values };
}

function atDock(save, status = 'docked', roomId = 'hangar', shipId = SHIP) {
  let state = docking.createClanShipDockingState(save.createdAt, shipId);
  for (const type of ['approach', 'dock', ...(status === 'aboard' ? ['board'] : [])]) {
    const result = docking.actClanShipDocking(state, { type }, { ownerCreatedAt: save.createdAt, personalShipId: shipId });
    assert.equal(result.accepted, true, result.message); state = result.state;
  }
  if (status === 'aboard' && roomId !== 'hangar') {
    const result = docking.actClanShipDocking(state, { type: 'move-room', roomId }, { ownerCreatedAt: save.createdAt, personalShipId: shipId });
    assert.equal(result.accepted, true, result.message); state = result.state;
  }
  return { ...save, clanShipDocking: state };
}

function context(save, roomId = 'clan-archives', site = 'personal', values = {}) {
  const located = site === 'clan' ? atDock(save, 'aboard', roomId) : save;
  const position = site === 'personal' ? personal.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach : clan.CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint;
  return { save: located, selectedShipId: SHIP, ownedShipIds: [SHIP, OTHER_SHIP], active: true, site,
    observation: { site, roomId, x: position.x, y: position.y }, ...values };
}

function action(save, command) { return { ...command, ownerCreatedAt: OWNER, expectedRevision: save.companionResidence?.revision ?? 0 }; }

function perform(save, command, roomId = 'clan-archives', site = 'personal', values = {}) {
  const ctx = context(save, roomId, site, values), before = JSON.stringify(ctx.save);
  const result = residence.actCompanionResidence(action(save, command), ctx);
  assert.equal(result.accepted, true, `${command.type}: ${result.message}`);
  assert.equal(JSON.stringify(ctx.save), before, 'pure reducer leaves its campaign unchanged');
  const next = result.changed ? { ...ctx.save, companionResidence: result.state,
    profile: { ...ctx.save.profile, clanMarks: result.clanMarks }, ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) } : ctx.save;
  if (result.state) {
    assert.equal(residence.inspectCompanionResidence(result.state, OWNER).status, 'valid', `${command.type}: valid output`);
    assert.equal(residence.evaluateCompanionResidenceCampaign(result.state, next).allowed, true, `${command.type}: campaign evidence`);
  }
  return next;
}

function fresh() {
  const save = saves.defaultSave(OWNER); save.profile.clanMarks = 1200;
  return atDock(save);
}

function travelled() {
  let save = fresh();
  for (const mission of MISSIONS) save = saves.applyMissionResult(save, rawResult(mission.id));
  return save;
}

function recruitTriad(save = fresh()) {
  let roster = save.expeditionRoster;
  for (const member of triad.TRIO_MEMBERS) roster = triad.recruitExpeditionMember(roster, OWNER, member.id);
  return { ...save, expeditionRoster: roster };
}

function clanAct(save, command, roomId = 'conseil', crew) {
  const state = save.clanShipOperations ?? ops.createClanShipOperations(OWNER);
  const result = ops.actClanShipOperations(state, { ...command, expectedRevision: state.revision }, {
    ownerCreatedAt: OWNER, campaign: save, docking: { ownerCreatedAt: OWNER, status: 'aboard', roomId },
    ...(crew ? { availableCrewIds: crew } : {}),
  });
  assert.equal(result.accepted, true, result.message);
  assert.equal(ops.inspectClanShipOperations(result.state, OWNER).status, 'valid');
  return { ...save, clanShipOperations: result.state, profile: { ...save.profile, clanMarks: save.profile.clanMarks + result.clanMarksReward } };
}

function mandate(save = fresh()) {
  for (const step of ops.CLAN_SHIP_ONBOARDING_STEPS) save = clanAct(save, { type: 'onboard-step', stepId: step.id }, step.roomId);
  return clanAct(save, { type: 'accept-mandate' });
}

function refit(save, id, host = PERSONAL, site = 'personal') {
  const room = site === 'clan' ? 'hangar' : 'launch-airlock';
  save = perform(save, { type: 'plan-refit', id, host });
  save = perform(save, { type: 'fund-refit', id }, room, site);
  return perform(save, { type: 'complete-refit', id }, room, site);
}

function newHunt(save, missionId, insertion = { version: 1, method: 'ship', team: 'solo' }, values = {}) {
  const binding = { ownerCreatedAt: OWNER, missionId, encounterRun: save.missionProgress[missionId].attempts, shipId: SHIP, insertion };
  const bound = residence.bindCompanionResidenceMission(save, binding);
  assert.equal(bound.accepted, true, bound.message);
  const before = bound.changed ? { ...save, companionResidence: bound.state } : save;
  const { testSessionRunIdOverride, testOnProgressed, ...huntValues } = values;
  const raw = rawResult(missionId, huntValues), progressed = saves.applyMissionResult(before, raw);
  if(testOnProgressed)testOnProgressed(progressed);
  const settled = residence.settleCompanionResidenceMission(before, progressed, raw,
    { ownerSaveCreatedAt: OWNER, missionId, encounterRun: binding.encounterRun,
      ...(raw.insertionOutcome ? { runId: testSessionRunIdOverride ?? raw.insertionOutcome.runId } : {}) });
  assert.equal(settled.accepted, true, settled.message);
  return settled.changed ? { ...progressed, companionResidence: settled.state } : progressed;
}

function pilot(save, id) {
  const definition = residence.companionRecruitmentDefinition(id);
  if (!save.companionResidence?.contacts.some(contact => contact.id === id)) save = perform(save, { type: 'discover' });
  save = perform(save, { type: 'accept-contact', id });
  save = newHunt(save, definition.missionId,{version:1,method:'ship',team:'solo'},
    {score:Math.max(80,definition.minimumScore),scans:Math.max(3,definition.minimumScans)});
  for (const step of definition.steps) save = perform(save, { type: 'prepare-contact', id, stepId: step.id, choiceId: step.choices.find(choice => choice.accepted).id }, step.personalRoom);
  return perform(save, { type: 'recruit', id });
}

function loyaltyHunt(save, id, chapter, score = chapter.requiredScore, scans = chapter.requiredScans, extracted = true, testSessionRunIdOverride, testOnProgressed) {
  const plan={version:1,method:'ship',team:'triad',memberIds:['karhek',id]};
  const members=plan.memberIds.map(memberId=>({
    id:memberId,status:memberId===id&&!extracted?'left-behind':'extracted',
    health:memberId===id&&!extracted?0:triad.EXPEDITION_MEMBER_HEALTH[memberId],
    maxHealth:triad.EXPEDITION_MEMBER_HEALTH[memberId],
  }));
  const outcome={version:1,runId:'test-loyalty-run',plan,members,
    extracted:members.filter(member=>member.status==='extracted').map(member=>member.id),
    leftBehind:members.filter(member=>member.status==='left-behind').map(member=>member.id),
    injured:[]};
  return newHunt(save, chapter.missionId, plan, {score,scans,insertionOutcome:outcome,testOnProgressed,
    ...(testSessionRunIdOverride ? {testSessionRunIdOverride} : {})});
}

function trainingCampaignV24(id='cadet-sable',withMentor=true) {
  let save=recruitTriad(travelled());
  save=refit(pilot(save,id),id);
  save=refit(save,'karhek');
  if(withMentor)save=refit(pilot(save,'lance-fendue'),'lance-fendue');
  return loyaltyHunt(save,id,loyaltyRules.companionLoyaltyContractV1(id).chapters[0],90,4);
}

function recruitTrainingMentorV25(save) {
  save=clanAct(save,{type:'accept-contract',contractId:'ship-training-circuit'});
  for(const step of ops.clanShipContract('ship-training-circuit').steps)
    save=clanAct(save,{type:'interior-step',stepId:step.id},step.roomId);
  const progressed=clanAct(save,{type:'recruit',npcId:'ash-scar'},'entrainement');
  const registered=residence.registerCompanionResidenceRecruitment(save,progressed,'ash-scar');
  assert.equal(registered.accepted,true,registered.message);
  return {...progressed,companionResidence:registered.state};
}

function trainingCampaignV25(id='cadet-sable',host=CLAN,withLance=false) {
  let save=recruitTrainingMentorV25(mandate(trainingCampaignV24(id,withLance)));
  save=refit(save,'ash-scar',host,host.kind);
  return host.kind==='clan'?refit(save,id,host,'clan'):save;
}

function sharedTrainingCampaignV25() {
  let save=trainingCampaignV25('cadet-sable',CLAN,true);
  save=refit(pilot(save,'cadet-cendre'),'cadet-cendre');
  save=loyaltyHunt(save,'cadet-cendre',loyaltyRules.companionLoyaltyContractV1('cadet-cendre').chapters[0],90,4);
  save=refit(save,'cadet-cendre',CLAN,'clan');
  return refit(save,'lance-fendue',CLAN,'clan');
}
export function createCadetMentorQaCampaignV25() {
  const save = atDock(sharedTrainingCampaignV25(), 'aboard', 'entrainement');
  const portable = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(portable.save, portable.failure);
  assert.equal(residence.evaluateCompanionResidenceCampaign(portable.save.companionResidence, portable.save).allowed, true);
  assert.equal(residence.companionResidencePresence(portable.save, CLAN).length, 4);
  assert.equal(portable.save.companionResidence.trainingV23?.some(record => record.active) ?? false, false);
  return JSON.parse(JSON.stringify(portable.save));
}
