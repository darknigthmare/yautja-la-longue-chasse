import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const residence = qa.load('app/game/systems/companionResidence.ts');
const rare = qa.load('app/game/systems/rareHuntCompanionsV1.ts');
const known=qa.load('app/game/systems/knownYoungBloodCompanionsV1.ts');
const historic=qa.load('app/game/systems/historicalYoungBloodsV1.ts');
const farewells=qa.load('app/game/systems/historicalFarewellsV1.ts');
const filmDeparture=qa.load('app/game/systems/historicalDepartureV1.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const loyaltyRules = qa.load('app/game/systems/companionLoyaltyContractsV1.ts');
const mobility = qa.load('app/game/systems/mobility/ledger.ts');
const bracers = qa.load('app/game/systems/companionBracerV24.ts');
const trophyUsageV147 = qa.load('app/game/systems/trophyUsagesV147.ts');
const harvestV112 = qa.load('app/game/systems/harvestInventoryV112.ts');
const REGULAR_PILOT_IDS = residence.COMPANION_PILOT_IDS.filter(id =>
  !rare.isRareHuntCompanionV1(id) && !known.isKnownYoungBloodV1(id) && !historic.isHistoricalYoungBloodV1(id));
const saves = qa.load('app/game/save.ts');
const triad = qa.load('app/game/systems/planetInsertion.ts');
const ops = qa.load('app/game/systems/clanShipOperations.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const personal = qa.load('app/game/systems/shipInterior25d.ts');
const clan = qa.load('app/game/systems/clanShipInterior.ts');
const houndKennel = qa.load('app/game/systems/houndKennelV147.ts');
const houndRules = qa.load('app/game/systems/huntingHoundsV147.ts');
const { MISSION_BY_ID, MISSIONS } = qa.load('app/game/data.ts');
const OWNER = '2026-11-08T09:00:00.000Z';
const SHIP = 'classic-predator-spaceship', OTHER_SHIP = 'wolf-ship';
const PERSONAL = { kind: 'personal', shipId: SHIP };
const CLAN = { kind: 'clan', shipId: 'avp-predator-mothership' };
const clone = value => JSON.parse(JSON.stringify(value));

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
    profile: { ...ctx.save.profile, clanMarks: result.clanMarks },
    ...(result.inventory ? { inventory: result.inventory } : {}),
    ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) } : ctx.save;
  if (result.state) {
    assert.equal(residence.inspectCompanionResidence(result.state, OWNER).status, 'valid', `${command.type}: valid output`);
    assert.equal(residence.evaluateCompanionResidenceCampaign(result.state, next).allowed, true, `${command.type}: campaign evidence`);
  }
  return next;
}
function refused(save, command, roomId = 'clan-archives', site = 'personal', values = {}) {
  const ctx = context(save, roomId, site, values), before = JSON.stringify(ctx.save);
  const result = residence.actCompanionResidence(action(save, command), ctx);
  assert.equal(result.accepted, false, `${command.type} should be refused`);
  assert.equal(result.changed, false); assert.equal(result.clanMarks, save.profile.clanMarks);
  assert.equal(JSON.stringify(ctx.save), before); return result;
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
function withMainlineVoyages(save, completed=20) {
  const state=routes.createSpaceRoutesV159(OWNER);
  const connection=routes.SPACE_ROUTES_V159[0];
  return {...save,spaceRoutesV159:{...state,
    tripSequence:completed,
    currentSystemId:connection.systems[1],
    location:{kind:'system',systemId:connection.systems[1]},
    arrivals:[{tripId:'voyage-v159-'+completed,routeId:connection.id,
      fromSystemId:connection.systems[0],toSystemId:connection.systems[1],legs:connection.legs}]
  }};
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
function recruitClan(save = mandate(), id = 'ash-scar') {
  const npc = ops.CLAN_SHIP_RECRUITS.find(entry => entry.id === id);
  for (const contractId of npc.requiredContractIds) {
    save = clanAct(save, { type: 'accept-contract', contractId });
    for (const step of ops.clanShipContract(contractId).steps) save = clanAct(save, { type: 'interior-step', stepId: step.id }, step.roomId);
  }
  return clanAct(save, { type: 'recruit', npcId: id }, npc.roomId);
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
  const { testSessionRunIdOverride, ...huntValues } = values;
  const raw = rawResult(missionId, huntValues), progressed = saves.applyMissionResult(before, raw);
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
/** Synthetic test-only outcome. Production receives this from HuntCanvas after
 * settleExpeditionOutcome validated the run/roster/health. */
function loyaltyHunt(save, id, chapter, score = chapter.requiredScore, scans = chapter.requiredScans, extracted = true, testSessionRunIdOverride) {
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
  return newHunt(save, chapter.missionId, plan, {score,scans,insertionOutcome:outcome,
    ...(testSessionRunIdOverride ? {testSessionRunIdOverride} : {})});
}

const member = (save, id) => save.companionResidence.members.find(entry => entry.id === id);
const presence = (save, host = PERSONAL) => residence.companionResidencePresence(save, host);


test('Jungle Hunter has three optional farewell decisions on the real archives station, without altering the film',()=>{
  let save=withMainlineVoyages(travelled(),3);
  save={...save,profile:{...save.profile,rankId:'elite',acquiredRankIdV166:'elite',honor:7000}};
  save=pilot(save,'pred-jungle-pre1987');
  save=refit(save,'pred-jungle-pre1987');
  const id='pred-jungle-pre1987';
  const dialogue=farewells.historicalFarewellScriptV1(id);
  assert.equal(dialogue.steps.length,3);
  assert.equal(farewells.historicalFarewellWindowV1(save,id).remainingArrivals,1);
  assert.equal(farewells.historicalFarewellWindowV1(save,id).available,true);
  assert.equal(save.companionResidence.historicalFarewellsV1,undefined,
    'old saves do not spontaneously receive farewell entries');
  for(const [index,step] of dialogue.steps.entries()){
    refused(save,{type:'historical-farewell-choice',id,stepId:step.id,choiceId:'force'});
    refused(save,{type:'historical-farewell-choice',id,stepId:step.id,choiceId:'respect'},'training-arena');
    const beforeMarks=save.profile.clanMarks;
    save=perform(save,{type:'historical-farewell-choice',id,stepId:step.id,choiceId:'respect'});
    assert.equal(save.profile.clanMarks,beforeMarks,'farewells do not sell weapons or grant coins');
    const record=save.companionResidence.historicalFarewellsV1[0];
    assert.equal(record.choiceIds.length,index+1);
    assert.equal(record.yearAtFirstChoice,1986);
    assert.equal(farewells.historicalFarewellInspectionV1(record),true);
  }
  const done=save.companionResidence.historicalFarewellsV1[0];
  const repeated=residence.actCompanionResidence(action(save,{
    type:'historical-farewell-choice',id,stepId:'farewell',choiceId:'respect'}),context(save));
  assert.equal(repeated.accepted,true);
  assert.equal(repeated.changed,false);
  assert.equal(save.companionResidence.historicalFarewellsV1.length,1);
  assert.equal(done.choiceIds.length,3);
  assert.equal(residence.inspectCompanionResidence(save.companionResidence,OWNER).status,'valid');
  const exportResult=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(exportResult.save,exportResult.failure);
  assert.deepEqual(exportResult.save.companionResidence.historicalFarewellsV1,
    save.companionResidence.historicalFarewellsV1);
  const old=JSON.stringify(save);
  const forged=clone(save);
  forged.companionResidence.historicalFarewellsV1[0].choiceIds[2]='force';
  assert.equal(residence.inspectCompanionResidence(forged.companionResidence,OWNER).status,'invalid-save');
  assert.equal(JSON.stringify(save),old,'forged archive cannot mutate original');
  const future=withMainlineVoyages(save,4);
  const departure=filmDeparture.historicalDepartureOnArrivalV1(save,future.spaceRoutesV159);
  assert.equal(departure.accepted,true);
  const departed={...future,...departure.patch};
  assert.equal(residence.inspectCompanionResidence(departed.companionResidence,OWNER).status,'valid');
  assert.equal(departed.companionResidence.members.find(x=>x.id===id).relation,'suspended');
  assert.equal(departed.companionResidence.historicalFarewellsV1[0].choiceIds.length,3,
    'film departure preserves the three conversations and never resurrects the actor');
  refused(departed,{type:'historical-farewell-choice',id,stepId:'farewell',choiceId:'respect'});
});

test('historic farewells are available only in the final three completed voyages and reject unearned identities',()=>{
  let distant=withMainlineVoyages(travelled(),0);
  distant={...distant,profile:{...distant.profile,rankId:'elite',acquiredRankIdV166:'elite',honor:7000}};
  const story=farewells.historicalFarewellScriptV1('avp-scar-pre2004');
  assert.equal(story.steps.length,3);
  assert.equal(farewells.historicalFarewellWindowV1(distant,'avp-scar-pre2004').available,false);
  assert.equal(farewells.historicalFarewellWindowV1(distant,'avp-scar-pre2004').remainingArrivals,20);
  let near=withMainlineVoyages(distant,17);
  assert.equal(farewells.historicalFarewellWindowV1(near,'avp-scar-pre2004').available,true);
  assert.equal(farewells.historicalFarewellWindowV1(near,'avp-scar-pre2004').remainingArrivals,3);
  near=pilot(near,'avp-scar-pre2004');
  near=refit(near,'avp-scar-pre2004');
  const current=near.companionResidence.revision;
  refused(near,{type:'historical-farewell-choice',id:'avp-scar-pre2004',
    stepId:story.steps[1].id,choiceId:'respect'});
  const committed=perform(near,{type:'historical-farewell-choice',id:'avp-scar-pre2004',
    stepId:story.steps[0].id,choiceId:'respect'});
  assert.equal(committed.companionResidence.revision,current+1);
  assert.equal(committed.companionResidence.historicalFarewellsV1[0].choiceIds.length,1);
  assert.equal(farewells.historicalFarewellInspectionV1({
    ...committed.companionResidence.historicalFarewellsV1[0],yearAtFirstChoice:2004}),false,
    'no adieu can be backdated into the year of the death');
  const before=JSON.stringify(committed);
  const otherSave=clone(committed);otherSave.companionResidence.ownerCreatedAt='someone-else';
  assert.equal(residence.inspectCompanionResidence(otherSave.companionResidence,OWNER).status,'invalid-save');
  assert.equal(JSON.stringify(committed),before);
});

test('fresh and historical campaigns stay empty; discovery does not construct a quarter or recruit', () => {
  const initial = fresh(), before = JSON.stringify(initial);
  assert.deepEqual(presence(initial), []);
  assert.equal(Object.hasOwn(saves.normalizeSave(initial), 'companionResidence'), false);
  const noRoute = perform(initial, { type: 'discover' });
  assert.equal(Object.hasOwn(noRoute, 'companionResidence'), false);
  assert.equal(JSON.stringify(initial), before);
  const discovered = perform(travelled(), { type: 'discover' });
  assert.deepEqual(discovered.companionResidence.contacts.map(contact => contact.id).sort(), [...REGULAR_PILOT_IDS].sort(), 'rare hunters remain locked before Elite');
  assert.equal(discovered.companionResidence.members.length, 0);
  assert.deepEqual(presence(discovered), []);
  assert.equal(personal.SHIP_INTERIOR_25D_ROOM_ORDER.length, 8);
});


test('two rare original hunters require real Elite, justice, honor and several prior hunts before they are discovered',()=>{
  const base=travelled(), initial=perform(base,{type:'discover'});
  for(const candidate of rare.RARE_HUNT_COMPANIONS_V1){
    assert.equal(initial.companionResidence.contacts.some(contact=>contact.id===candidate.id),false);
    assert.ok(rare.rareHuntCompanionGateV1(base,candidate.id));
    assert.notEqual(candidate.sourceCharacter,candidate.name,'source hunter is not newly recruited');
    assert.equal(candidate.sourceStatus.startsWith('original-'),true);
  }
  const eligible={...base, profile:{...base.profile,acquiredRankIdV166:'elite',rankId:'elite',honor:6000}};
  for(const candidate of rare.RARE_HUNT_COMPANIONS_V1){
    assert.equal(rare.rareHuntCompanionGateV1(eligible,candidate.id),null);
    const badJustice={...eligible,justice:{...eligible.justice,declaration:'bad-blood'}};
    assert.ok(rare.rareHuntCompanionGateV1(badJustice,candidate.id),'Bad Blood may not buy honorable veteran service');
    const badHonor={...eligible,profile:{...eligible.profile,honor:candidate.minimumHonor-1}};
    assert.ok(rare.rareHuntCompanionGateV1(badHonor,candidate.id));
    const missing={...eligible,missionProgress:{...eligible.missionProgress,[candidate.requiredMissionIds[0]]:{
      ...eligible.missionProgress[candidate.requiredMissionIds[0]],status:'available'}}};
    assert.ok(rare.rareHuntCompanionGateV1(missing,candidate.id));
    let save=perform(eligible,{type:'discover'});
    assert.ok(save.companionResidence.contacts.some(contact=>contact.id===candidate.id));
    refused(save,{type:'recruit',id:candidate.id});
    save=perform(save,{type:'accept-contact',id:candidate.id});
    refused(save,{type:'recruit',id:candidate.id});
    save=newHunt(save,candidate.missionId,{version:1,method:'ship',team:'solo'},
      {score:candidate.minimumScore,scans:candidate.minimumScans});
    assert.equal(save.companionResidence.contacts.find(contact=>contact.id===candidate.id).stage,'proven');
    for(const step of residence.companionRecruitmentDefinition(candidate.id).steps){
      const denied=step.choices.find(choice=>!choice.accepted);
      const accepted=step.choices.find(choice=>choice.accepted);
      refused(save,{type:'prepare-contact',id:candidate.id,stepId:step.id,choiceId:denied.id},step.personalRoom);
      save=perform(save,{type:'prepare-contact',id:candidate.id,stepId:step.id,choiceId:accepted.id},step.personalRoom);
    }
    save=perform(save,{type:'recruit',id:candidate.id});
    assert.equal(residence.companionHasRecruitment(save,candidate.id),true);
    assert.equal(save.expeditionRoster.members.some(member=>member.id===candidate.id),false,
      'a newly recruited rare hunter stays in reserve until a paid berth');
    const paid=save.profile.clanMarks;
    save=refit(save,candidate.id);
    assert.equal(save.profile.clanMarks,paid-60);
    assert.equal(residence.expeditionBoardingIssue(save,candidate.id,SHIP),null);
    const outlaw={...save,justice:{...save.justice,declaration:'bad-blood'}};
    assert.match(residence.expeditionBoardingIssue(outlaw,candidate.id,SHIP),/obligations|statut judiciaire/);
    const disgraced={...save,profile:{...save.profile,honor:candidate.minimumHonor-1}};
    assert.match(residence.expeditionBoardingIssue(disgraced,candidate.id,SHIP),/obligations|honneur/);
    assert.equal(residence.registerInstalledExpeditionCrew(outlaw,candidate.id,SHIP),null);
    assert.equal(save.expeditionRoster.members.filter(member=>member.id===candidate.id).length,1);
    save=recruitTriad(save);
    save=refit(save,'karhek');
    const insertion={version:1,method:'ship',team:'triad',memberIds:['karhek',candidate.id]};
    assert.equal(triad.expeditionTrioReady(save.expeditionRoster,OWNER,SHIP,insertion),true);
    assert.equal(triad.EXPEDITION_MEMBER_HEALTH[candidate.id],candidate.health);
    assert.deepEqual(triad.EXPEDITION_MEMBER_ATTACK[candidate.id],candidate.attack);
    const roundtrip=saves.normalizeSave(save);
    assert.equal(roundtrip.expeditionRoster.members.filter(member=>member.id===candidate.id).length,1);
  }
});


test('six real field chapters of loyalty require a deployed companion, distinct hunt receipts and physical debriefs',()=>{
  let save=recruitTriad(travelled());
  save=pilot(save,'cadet-sable');
  save=refit(save,'cadet-sable');
  save=refit(save,'karhek');
  const id='cadet-sable';
  const arc=loyaltyRules.companionLoyaltyContractV1(id);
  assert.equal(arc.chapters.length,6);
  assert.equal(save.companionResidence.loyalty,undefined,'old save has no fabricated loyalty');
  refused(save,{type:'loyalty-respond',id,choiceId:'respect'});
  save=perform(save,{type:'begin-loyalty',id});
  assert.equal(save.companionResidence.loyalty[0].status,'active');
  assert.equal(save.companionResidence.loyalty[0].chapterIndex,0);
  assert.equal(save.companionResidence.loyalty[0].receipts.length,0);
  assert.equal(saves.normalizeSave(save).companionResidence.loyalty[0].status,'active');
  for(const [index,chapter] of arc.chapters.entries()){
    if(index===0){
      const solo=newHunt(save,chapter.missionId,{version:1,method:'ship',team:'solo'},
        {score:99,scans:5});
      assert.equal(solo.companionResidence.loyalty[0].status,'active',
        'high score without the assigned companion is NOT loyalty');
      save=solo;
      const underScore=loyaltyHunt(save,id,chapter,chapter.requiredScore-1,chapter.requiredScans);
      assert.equal(underScore.companionResidence.loyalty[0].status,'active',
        'real field run with missing score cannot grant loyalty');
      save=underScore;
      const leftBehind=loyaltyHunt(save,id,chapter,99,5,false);
      assert.equal(leftBehind.companionResidence.loyalty[0].status,'active',
        'companion left behind cannot earn loyalty from a victorious mission');
      save=leftBehind;
      const mismatchedRun=loyaltyHunt(save,id,chapter,99,5,true,'different-expedition-run');
      assert.equal(mismatchedRun.companionResidence.loyalty[0].status,'active',
        'a forged or stale insertion runId cannot validate the personal hunt');
      save=mismatchedRun;
    }
    const before=JSON.stringify(save.companionResidence);
    refused(save,{type:'loyalty-respond',id,choiceId:chapter.choiceOptions[0].id});
    assert.equal(JSON.stringify(save.companionResidence),before,'no debrief before the field proof');
    save=loyaltyHunt(save,id,chapter);
    let storyline=save.companionResidence.loyalty[0];
    assert.equal(storyline.status,'awaiting-debrief');
    assert.equal(storyline.chapterIndex,index);
    assert.equal(storyline.receipts.length,index+1);
    assert.equal(storyline.receipts[index].questId,chapter.questId);
    refused(save,{type:'loyalty-respond',id,choiceId:'unknown-choice'});
    const wrong=chapter.choiceOptions.find(option=>!option.accepted);
    if(wrong)refused(save,{type:'loyalty-respond',id,choiceId:wrong.id});
    refused(save,{type:'loyalty-respond',id,choiceId:chapter.choiceOptions[0].id},'training-arena');
    const xpBeforeDebrief=loyaltyRules.loyaltyExperienceV1(storyline);
    const chosen=chapter.choiceOptions[0];
    save=perform(save,{type:'loyalty-respond',id,choiceId:chosen.id});
    storyline=save.companionResidence.loyalty[0];
    assert.equal(loyaltyRules.loyaltyExperienceV1(storyline),xpBeforeDebrief,
      'the conversation does not grant extra XP');
    assert.equal(storyline.chapterIndex,index+1);
    assert.equal(storyline.status,index===5?'pledged':'active');
    assert.equal(storyline.receipts.length,index+1);
    const normalized=saves.normalizeSave(save);
    assert.equal(normalized.companionResidence.loyalty[0].chapterIndex,index+1,'save round trip');
  }
  const already= residence.actCompanionResidence(action(save,{type:'begin-loyalty',id}),context(save));
  assert.equal(already.accepted,true);
  assert.equal(already.changed,false,'a completed personal arc cannot be restarted');
  assert.equal(save.companionResidence.loyalty[0].status,'pledged');
  assert.equal(save.companionResidence.loyalty[0].receipts.length,6);
  const completed=save.companionResidence.loyalty[0];
  assert.ok(loyaltyRules.loyaltyExperienceV1(completed)>0);
  assert.ok(loyaltyRules.loyaltyCooperationLevelV1(completed)>1);
  assert.equal(loyaltyRules.loyaltyExperienceV1(completed),
    loyaltyRules.loyaltyExperienceV1(saves.normalizeSave(save).companionResidence.loyalty[0]),
    'reload does not duplicate earned experience');
  assert.equal(loyaltyRules.loyaltyXpForLevelV1(1),0);
  assert.equal(loyaltyRules.loyaltyXpForLevelV1(51),Infinity);
  assert.equal(save.expeditionRoster.members.filter(member=>member.id===id).length,1);
});

test('rare champions may finish loyalty independently; no rank, marks, ship or historical character is granted',()=>{
  let save=travelled();
  save={...save,profile:{...save.profile,rankId:'elite',acquiredRankIdV166:'elite',honor:6000}};
  save=recruitTriad(save);
  save=pilot(save,'serpent-vanguard');
  save=refit(save,'serpent-vanguard');
  save=refit(save,'karhek');
  const id='serpent-vanguard',arc=loyaltyRules.companionLoyaltyContractV1(id);
  save=perform(save,{type:'begin-loyalty',id});
  for(const [index,chapter] of arc.chapters.entries()){
    save=loyaltyHunt(save,id,chapter);
    const choice=index===5?chapter.choiceOptions.find(x=>x.ending==='independent'):chapter.choiceOptions.find(x=>x.accepted);
    const marksBeforeDebrief=save.profile.clanMarks;
    save=perform(save,{type:'loyalty-respond',id,choiceId:choice.id});
    assert.equal(save.profile.clanMarks,marksBeforeDebrief,'debrief grants no bonus currency');
  }
  assert.equal(save.companionResidence.loyalty[0].status,'independent');
  assert.equal(save.companionResidence.loyalty[0].receipts.length,6);
  assert.match(residence.expeditionBoardingIssue(save,id,SHIP),/indépendant/,
    'an independent hunter cannot be force-boarded after a valid personal arc');
  assert.equal(residence.registerInstalledExpeditionCrew(save,id,SHIP),null,
    'a formerly installed cabin cannot silently override the independent decision');
  assert.match(residence.expeditionBoardingIssue(save,id,SHIP),/indépendante/,
    'an autonomous ally no longer accepts ordinary squad orders');
  assert.equal(residence.registerInstalledExpeditionCrew(save,id,SHIP),null,
    'an independent hunter cannot be assigned back by an old saved berth');
  assert.equal(save.profile.rankId,'elite','no promotion by loyalty');
  assert.equal(save.expeditionRoster.members.filter(m=>m.id===id).length,1,'no clone');
  assert.equal(save.mobilityV1?.owned?.some(vehicle=>vehicle.id==='blade_fighter_viper')??false,false);
  assert.equal(save.appearance.presetId,'custom','original historical Viper not automatically equipped');
});

test('existing veteran Ash-Scar earns a real six-hunt personal storyline without being recruited a second time',()=>{
  let save=recruitClan(mandate(travelled()),'ash-scar');
  assert.equal(save.clanShipOperations.recruitedNpcIds.filter(id=>id==='ash-scar').length,1);
  save=refit(save,'ash-scar');
  save=recruitTriad(save);
  save=refit(save,'karhek');
  const story=loyaltyRules.companionLoyaltyContractV1('ash-scar');
  assert.equal(loyaltyRules.COMPANION_LOYALTY_CONTRACTS_V1.length,19);
  assert.equal(story.chapters.length,6);
  save=perform(save,{type:'begin-loyalty',id:'ash-scar'});
  const incomplete=loyaltyRules.loyaltyCooperationLevelV1(save.companionResidence.loyalty[0]);
  assert.equal(incomplete,1,'no XP granted by accepting a story');
  for(const chapter of story.chapters){
    save=loyaltyHunt(save,'ash-scar',chapter);
    save=perform(save,{type:'loyalty-respond',id:'ash-scar',choiceId:'respect'});
  }
  assert.equal(save.companionResidence.loyalty[0].status,'pledged');
  assert.equal(save.companionResidence.loyalty[0].receipts.length,6);
  assert.ok(loyaltyRules.loyaltyCooperationLevelV1(save.companionResidence.loyalty[0])>1);
  assert.equal(save.clanShipOperations.recruitedNpcIds.filter(id=>id==='ash-scar').length,1,
    'an arc never creates another clan NPC');
  assert.equal(save.expeditionRoster.members.filter(member=>member.id==='ash-scar').length,1,
    'one person in field roster and clan quarters');
  const imported=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save,imported.failure);
  assert.equal(imported.save.companionResidence.loyalty[0].status,'pledged');
  const forged=clone(save);
  forged.clanShipOperations.recruitedNpcIds=forged.clanShipOperations.recruitedNpcIds.filter(id=>id!=='ash-scar');
  assert.equal(residence.evaluateCompanionResidenceCampaign(forged.companionResidence,forged).allowed,false,
    'a copied personal story without the original clan agreement is invalid');
});

test('Sevrak pledge grants exactly one ordinary clan bike after six live hunts, never Viper Blade Fighter',()=>{
  let save={...travelled(),profile:{...travelled().profile,rankId:'elite',acquiredRankIdV166:'elite',honor:6000}};
  save=recruitTriad(save);
  save=pilot(save,'serpent-vanguard');
  save=refit(save,'serpent-vanguard');
  save=refit(save,'karhek');
  save=perform(save,{type:'begin-loyalty',id:'serpent-vanguard'});
  const model='clan_hoverbike',quest=mobility.SERPENT_HUNT_QUEST_V1;
  let ledger=mobility.createMobilityLedger(OWNER);
  assert.equal(mobility.mobilitySerpentHuntOffer(save,ledger).eligible,false,'no permit or pledge');
  ledger={...ledger,circulationPermit:true};
  assert.equal(mobility.mobilitySerpentHuntOffer(save,ledger).eligible,false,'no earned pledge yet');
  save={...save,mobilityV1:ledger};
  for(const chapter of loyaltyRules.companionLoyaltyContractV1('serpent-vanguard').chapters){
    save=loyaltyHunt(save,'serpent-vanguard',chapter);
    save=perform(save,{type:'loyalty-respond',id:'serpent-vanguard',choiceId:'respect'});
  }
  assert.equal(save.companionResidence.loyalty[0].status,'pledged');
  const offer=mobility.mobilitySerpentHuntOffer(save,save.mobilityV1);
  assert.deepEqual({eligible:offer.eligible,alreadyOwned:offer.alreadyOwned},{eligible:true,alreadyOwned:false});
  const price=save.profile.clanMarks;
  const before=JSON.stringify(save);
  const command={type:'claim-serpent-bike',questId:quest,ownerCreatedAt:OWNER,
    expectedRevision:save.mobilityV1.revision};
  const gifted=mobility.actMobility(save,command);
  assert.equal(gifted.accepted,true,gifted.message);
  assert.equal(JSON.stringify(save),before,'reward reducer must be pure');
  assert.equal(gifted.clanMarks,price,'gift is not a purchase or extra currency');
  assert.equal(gifted.state.owned.length,1);
  assert.equal(gifted.state.owned[0].id,model);
  assert.equal(gifted.state.owned[0].acquiredBy,'quest');
  assert.equal(gifted.state.serpentHuntRewardV1.fulfillment,'granted-bike');
  assert.equal(gifted.state.serpentHuntRewardV1.questId,quest);
  assert.equal(gifted.state.serpentHuntRewardV1.claimedAt,save.companionResidence.loyalty[0].receipts[5].completedAt);
  assert.equal(mobility.inspectMobilityLedger(gifted.state,OWNER).status,'valid');
  const missingGiftReceipt=clone(gifted.state);
  delete missingGiftReceipt.serpentHuntRewardV1;
  assert.equal(mobility.inspectMobilityLedger(missingGiftReceipt,OWNER).status,'invalid-save',
    'a quest-owned commercial bike cannot be imported without its authenticated gift receipt');
  const forgedExisting=clone(gifted.state);
  forgedExisting.serpentHuntRewardV1.fulfillment='acknowledged-existing-bike';
  assert.equal(mobility.inspectMobilityLedger(forgedExisting,OWNER).status,'invalid-save',
    'receipt fulfillment must match the original ownership mode');
  const prepared={...save,mobilityV1:gifted.state};
  const delivery=mobility.actMobility(prepared,{type:'start',modelId:'clan_hoverbike',loaned:false,
    route:'forge-delivery',ownerCreatedAt:OWNER,expectedRevision:gifted.state.revision});
  assert.equal(delivery.accepted,true,'a quest-earned clan bike can perform its existing licensed delivery');
  assert.equal(mobility.inspectMobilityLedger(delivery.state,OWNER).status,'valid');
  const parked=mobility.actMobility({...prepared,mobilityV1:delivery.state},{type:'return',
    runId:delivery.state.active.id,ownerCreatedAt:OWNER,expectedRevision:delivery.state.revision});
  assert.equal(parked.accepted,true);
  assert.equal(parked.state.owned.length,1,'return does not generate another bike');
  save={...save,mobilityV1:gifted.state};
  assert.equal(mobility.actMobility(save,{...command,expectedRevision:gifted.state.revision}).accepted,false,'only one reward');
  assert.equal(mobility.actMobility(save,command).accepted,false,'stale double click');
  const restored=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(restored.save,restored.failure);
  assert.equal(restored.save.mobilityV1.owned.filter(v=>v.id===model).length,1);
  assert.equal(restored.save.mobilityV1.serpentHuntRewardV1.fulfillment,'granted-bike');
  assert.equal(restored.save.companionResidence.loyalty[0].status,'pledged');
  assert.equal(restored.save.mobilityV1.owned.some(v=>v.id==='blade_fighter_viper'),false);
});

test('already purchased clan bike is acknowledged without a duplicate or repair',()=>{
  let save={...travelled(),profile:{...travelled().profile,rankId:'elite',acquiredRankIdV166:'elite',honor:6000}};
  save=recruitTriad(save);
  save=pilot(save,'serpent-vanguard');
  save=refit(save,'serpent-vanguard');
  save=refit(save,'karhek');
  save=perform(save,{type:'begin-loyalty',id:'serpent-vanguard'});
  for(const chapter of loyaltyRules.companionLoyaltyContractV1('serpent-vanguard').chapters){
    save=loyaltyHunt(save,'serpent-vanguard',chapter);
    save=perform(save,{type:'loyalty-respond',id:'serpent-vanguard',choiceId:'respect'});
  }
  const ledger={...mobility.createMobilityLedger(OWNER),circulationPermit:true};
  save={...save,mobilityV1:ledger};
  const purchase=mobility.actMobility(save,{type:'buy',modelId:'clan_hoverbike',expectedCost:420,
    ownerCreatedAt:OWNER,expectedRevision:ledger.revision});
  assert.equal(purchase.accepted,true,purchase.message);
  const owned=purchase.state.owned.map(v=>({...v,condition:57,energy:32}));
  save={...save,mobilityV1:{...purchase.state,owned},
    profile:{...save.profile,clanMarks:purchase.clanMarks}};
  const marks=save.profile.clanMarks;
  const gift=mobility.actMobility(save,{type:'claim-serpent-bike',questId:mobility.SERPENT_HUNT_QUEST_V1,
    ownerCreatedAt:OWNER,expectedRevision:save.mobilityV1.revision});
  assert.equal(gift.accepted,true,gift.message);
  assert.equal(gift.state.owned.length,1);
  assert.deepEqual(gift.state.owned,owned,'reward does not alter purchased bike or its damage');
  assert.equal(gift.clanMarks,marks);
  assert.equal(gift.state.serpentHuntRewardV1.fulfillment,'acknowledged-existing-bike');
  assert.equal(mobility.inspectMobilityLedger(gift.state,OWNER).status,'valid');
});

test('the noncanonical guest alliances observe authored future campaign windows',()=>{
  let save=withMainlineVoyages(travelled(),20);
  save={...save,profile:{...save.profile,rankId:'elite',acquiredRankIdV166:'elite',honor:7000}};
  assert.match(known.knownYoungBloodGateV1(save,'avp-dark-guest'),/2010/);
  assert.match(known.knownYoungBloodGateV1(save,'phg-exalted-guest'),/2025/);
  const later2010=withMainlineVoyages(save,36);
  assert.equal(known.knownYoungBloodGateV1(later2010,'avp-dark-guest'),null);
  assert.match(known.knownYoungBloodGateV1(later2010,'phg-exalted-guest'),/2025/);
  const later2025=withMainlineVoyages(save,52);
  assert.equal(known.knownYoungBloodGateV1(later2025,'phg-exalted-guest'),null);
});

test('five known Young Blood or memorial candidates preserve historical identities and real availability gates',()=>{
  const candidates=known.KNOWN_YOUNG_BLOOD_COMPANIONS_V1;
  assert.equal(candidates.length,7);
  assert.equal(new Set(candidates.map(x=>x.id)).size,5);
  const official=new Set(['Scar','Celtic','Chopper','Jungle Hunter','City Hunter','Exalted Predator','Dark']);
  assert.deepEqual(new Set(candidates.map(p=>p.sourceCharacter)),official);
  const deceased=new Set(['Scar','Celtic','Chopper','Jungle Hunter','City Hunter']);
  const already=perform(travelled(),{type:'discover'});
  assert.ok(candidates.every(p=>!already.companionResidence.contacts.some(x=>x.id===p.id)),
    'historical characters are not free recruits from an old completed hunt');
  let eligible=withMainlineVoyages(travelled(),52);
  eligible={...eligible,profile:{...eligible.profile,honor:7000,rankId:'elite',acquiredRankIdV166:'elite'}};
  for(const profile of candidates){
    assert.equal(known.knownYoungBloodGateV1(eligible,profile.id),null,
      'verified source candidates have earned rank, mission evidence and justice');
    assert.ok(known.knownYoungBloodGateV1({...eligible,justice:{...eligible.justice,declaration:'bad-blood'}},profile.id));
    assert.ok(known.knownYoungBloodGateV1({...eligible,profile:{...eligible.profile,honor:0}},profile.id));
    assert.ok(known.knownYoungBloodGateV1({...eligible,warpEpochsV165:{activeWarpTripId:'branch-active'}},profile.id),
      'no new historical guest can be enrolled during an active Warp visit');
    assert.ok(known.knownYoungBloodGateV1({...eligible,missionProgress:{
      ...eligible.missionProgress,[profile.requiredMissionIds[0]]:{
        ...eligible.missionProgress[profile.requiredMissionIds[0]],status:'available'
      }}},profile.id),'a prior mission is necessary');
    assert.equal(known.isKnownYoungBloodV1(profile.sourceCharacter.toLowerCase()),false,
      'original or guest ID must never alias the historical identity');
    assert.ok(profile.sourceRosterId.startsWith('Y-'));
    assert.equal(residence.companionRecruitmentDefinition(profile.id).steps.length,3);
    if(deceased.has(profile.sourceCharacter))assert.equal(profile.sourceStatus.startsWith('original-memorial'),true);
    else assert.equal(profile.sourceStatus.startsWith('known-living'),true);
  }
});

test('five source-aware acolytes can join native triad only after fresh hunt, choices, real berth and preserves saves',()=>{
  for(const profile of known.KNOWN_YOUNG_BLOOD_COMPANIONS_V1){
    let save=withMainlineVoyages(travelled(),profile.id==='phg-exalted-guest'?52:profile.id==='avp-dark-guest'?36:20);save={...save,profile:{...save.profile,honor:7000,rankId:'elite',acquiredRankIdV166:'elite'}};
    save=recruitTriad(save);
    save=pilot(save,profile.id);
    assert.equal(save.expeditionRoster.members.some(x=>x.id===profile.id),false,
      'a contract recruits only into the reserve');
    const balance=save.profile.clanMarks;
    save=refit(save,profile.id);
    assert.equal(save.profile.clanMarks,balance-45);
    const field=save.expeditionRoster.members.find(x=>x.id===profile.id);
    assert.ok(field,'an installed berth creates one native actor');
    assert.equal(field.assignedShipId,SHIP);
    assert.equal(triad.EXPEDITION_MEMBER_HEALTH[profile.id],profile.health);
    assert.deepEqual(triad.EXPEDITION_MEMBER_ATTACK[profile.id],profile.attack);
    assert.equal(residence.expeditionBoardingIssue(save,profile.id,SHIP),null);
    const group=refit(save,'karhek');
    assert.equal(triad.expeditionTrioReady(group.expeditionRoster,OWNER,SHIP,
      {version:1,method:'ship',team:'triad',memberIds:['karhek',profile.id]}),true);
    const copy=saves.parseSaveImport(saves.exportSave(group));
    assert.ok(copy.save,copy.failure);
    assert.equal(copy.save.expeditionRoster.members.filter(x=>x.id===profile.id).length,1);
    const presence=residence.companionResidencePresence(group,PERSONAL).find(x=>x.id===profile.id);
    assert.ok(presence,'physical room and occupant have a stable slot');
    const crew=qa.render('app/game/CompanionQuartersScene.tsx',{save:group,site:'personal',shipId:SHIP,
      roomId:presence.avatarRoomId});
    assert.match(crew,new RegExp('data-companion-avatar="'+profile.id+'"'),
      'an installed known acolyte has its own native modular actor in its real room');
  }
});

test('known guest Exalted finishes six personal field proofs while retaining identity and right to independence',()=>{
  let save=withMainlineVoyages(travelled(),52);save={...save,profile:{...save.profile,rankId:'elite',acquiredRankIdV166:'elite',honor:7000}};
  save=recruitTriad(save);
  save=pilot(save,'phg-exalted-guest');
  save=refit(save,'phg-exalted-guest');
  save=refit(save,'karhek');
  save=perform(save,{type:'begin-loyalty',id:'phg-exalted-guest'});
  const arc=loyaltyRules.companionLoyaltyContractV1('phg-exalted-guest');
  assert.equal(arc.chapters.length,6);
  for(const [i,chapter] of arc.chapters.entries()){
    save=loyaltyHunt(save,'phg-exalted-guest',chapter);
    assert.equal(save.companionResidence.loyalty[0].status,'awaiting-debrief');
    const choice=i===5?'independent':'respect';
    save=perform(save,{type:'loyalty-respond',id:'phg-exalted-guest',choiceId:choice});
  }
  assert.equal(save.companionResidence.loyalty[0].status,'independent');
  assert.equal(save.companionResidence.loyalty[0].receipts.length,6);
  assert.match(residence.expeditionBoardingIssue(save,'phg-exalted-guest',SHIP),/indépendante|indépendant/);
  assert.equal(save.expeditionRoster.members.filter(x=>x.id==='phg-exalted-guest').length,1,
    'an autonomous character retains a unique archive record, not a clone');
  const copied=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(copied.save,copied.failure);
  assert.equal(copied.save.companionResidence.loyalty[0].status,'independent');
});

test('owner, stale revision, physical station, active scene and explicit recruitment are required', () => {
  const save = recruitTriad();
  refused(save, { type: 'plan-refit', id: 'breche', host: PERSONAL });
  refused(save, { type: 'discover' }, 'wall-armory');
  refused(save, { type: 'discover' }, 'clan-archives', 'personal', { active: false });
  refused(save, { type: 'discover' }, 'clan-archives', 'personal', { observation: null });
  refused(save, { type: 'discover' }, 'clan-archives', 'personal', { observation: { site: 'personal', roomId: 'clan-archives', x: 40, y: 40 } });
  for (const change of [{ ownerCreatedAt: 'foreign' }, { expectedRevision: 9 }, { extra: 'ignore-me' }]) {
    const result = residence.actCompanionResidence({ ...action(save, { type: 'discover' }), ...change }, context(save));
    assert.equal(result.accepted, false);
  }
});

test('each pilot requires a fresh bound hunt, station preparations and explicit consent into reserve', () => {
  for (const id of REGULAR_PILOT_IDS) {
    let save = perform(travelled(), { type: 'discover' });
    const definition = residence.companionRecruitmentDefinition(id);
    refused(save, { type: 'recruit', id });
    save = perform(save, { type: 'accept-contact', id });
    refused(save, { type: 'recruit', id });
    const old = rawResult(definition.missionId);
    const invalid = residence.settleCompanionResidenceMission(save, saves.applyMissionResult(save, old), old,
      { ownerSaveCreatedAt: OWNER, missionId: definition.missionId, encounterRun: save.missionProgress[definition.missionId].attempts });
    assert.equal(invalid.accepted, false, 'an unbound replay cannot establish the accord');
    save = newHunt(save, definition.missionId);
    for (const step of definition.steps) {
      const right = step.choices.find(choice => choice.accepted), wrong = step.choices.find(choice => !choice.accepted);
      refused(save, { type: 'prepare-contact', id, stepId: step.id, choiceId: right.id }, 'galaxy-map');
      refused(save, { type: 'prepare-contact', id, stepId: step.id, choiceId: wrong.id }, step.personalRoom);
      save = perform(save, { type: 'prepare-contact', id, stepId: step.id, choiceId: right.id }, step.personalRoom);
    }
    assert.equal(residence.companionHasRecruitment(save, id), false);
    save = perform(save, { type: 'recruit', id });
    assert.equal(residence.companionHasRecruitment(save, id), true);
    assert.equal(member(save, id).assignment, null);
    assert.equal(member(save, id).installation, null);
    assert.deepEqual(presence(save), []);
    refused(save, { type: 'recruit', id });
    assert.equal(residence.companionResidenceDefinition(id).fieldReady, ['lance-fendue', 'cadet-sable', 'cadet-cendre'].includes(id), 'the trained original cadets and veteran can join the triad after a real berth');
  }
});

test('cadets join a real two-member expedition only after fresh hunt, three choices and a paid berth', () => {
  for (const id of ['cadet-sable', 'cadet-cendre']) {
    let save = recruitTriad(travelled());
    const design = residence.companionRecruitmentDefinition(id);
    assert.equal(design.steps.length, 3);
    assert.equal(save.expeditionRoster.members.some(entry => entry.id === id), false, 'no combatant from catalogue');
    save = pilot(save, id);
    assert.equal(save.expeditionRoster.members.some(entry => entry.id === id), false, 'recruitment only enters reserve');
    save = refit(save, 'karhek');
    save = refit(save, id);
    const cadet = save.expeditionRoster.members.find(entry => entry.id === id);
    assert.ok(cadet, 'the completed personal alcove registers the real partner in the field roster');
    assert.equal(cadet.assignedShipId, SHIP);
    assert.equal(cadet.availability, 'ready');
    assert.equal(residence.expeditionBoardingIssue(save, id, SHIP), null);
    const plan = { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', id] };
    assert.equal(triad.expeditionTrioReady(save.expeditionRoster, OWNER, SHIP, plan), true);
    assert.equal(triad.EXPEDITION_MEMBER_HEALTH[id] < triad.EXPEDITION_MEMBER_HEALTH.karhek, true);
    assert.equal(triad.EXPEDITION_MEMBER_ATTACK[id].damage < triad.EXPEDITION_MEMBER_ATTACK.karhek.damage, true);
    const normalized = saves.normalizeSave(save);
    assert.ok(normalized);
    assert.equal(normalized.expeditionRoster.members.find(entry => entry.id === id)?.assignedShipId, SHIP);
    assert.equal(normalized.companionResidence.members.filter(member => member.id === id).length, 1, 'one identity');
  }
});

test('insufficient proof and failed hunt keep the contact optional, and a later new hunt can satisfy it', () => {
  let save = perform(travelled(), { type: 'discover' });
  save = perform(save, { type: 'accept-contact', id: 'lance-fendue' });
  save = newHunt(save, 'jungle-vey', undefined, { score: 20, scans: 1 });
  assert.equal(save.companionResidence.contacts.find(entry => entry.id === 'lance-fendue').stage, 'accepted');
  save = newHunt(save, 'jungle-vey', undefined, { outcome: 'failed', score: 10 });
  assert.equal(save.companionResidence.contacts.find(entry => entry.id === 'lance-fendue').stage, 'accepted');
  save = newHunt(save, 'jungle-vey');
  assert.equal(save.companionResidence.contacts.find(entry => entry.id === 'lance-fendue').stage, 'proven');
});

test('reserving supplies and completing refit are separate durable steps with a single debit', () => {
  let save = recruitTriad(), marks = save.profile.clanMarks;
  save = perform(save, { type: 'plan-refit', id: 'karhek', host: PERSONAL });
  assert.deepEqual(presence(save), []); assert.equal(save.profile.clanMarks, marks);
  refused(save, { type: 'fund-refit', id: 'karhek' }, 'clan-archives');
  save = perform(save, { type: 'fund-refit', id: 'karhek' }, 'launch-airlock');
  assert.equal(save.profile.clanMarks, marks - 20); assert.deepEqual(presence(save), []);
  save = perform(save, { type: 'fund-refit', id: 'karhek' }, 'launch-airlock');
  assert.equal(save.profile.clanMarks, marks - 20);
  save = perform(save, { type: 'complete-refit', id: 'karhek' }, 'launch-airlock');
  assert.equal(save.profile.clanMarks, marks - 20); assert.equal(presence(save).length, 1);
  assert.equal(presence(save)[0].avatarVisible, true);
  assert.equal(save.expeditionRoster.members.find(entry => entry.id === 'karhek').assignedShipId, SHIP);
  refused(save, { type: 'complete-refit', id: 'karhek' }, 'launch-airlock');
});

test('cancel after portable reload returns the escrow once, leaves the old berth and never duplicates resources', () => {
  let save = refit(recruitTriad(mandate()), 'karhek');
  const old = clone(member(save, 'karhek').installation), marks = save.profile.clanMarks;
  save = perform(save, { type: 'plan-refit', id: 'karhek', host: CLAN });
  save = perform(save, { type: 'fund-refit', id: 'karhek' }, 'hangar', 'clan');
  const imported = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save, imported.failure); save = imported.save;
  assert.equal(presence(save).length, 1); assert.equal(presence(save, CLAN).length, 0);
  save = perform(save, { type: 'cancel-refit', id: 'karhek' });
  assert.equal(save.profile.clanMarks, marks);
  assert.deepEqual(member(save, 'karhek').installation, old);
  save = perform(save, { type: 'cancel-refit', id: 'karhek' });
  assert.equal(save.profile.clanMarks, marks);
});

test('personal to clan transfer commits one installation and one identity; reserve removes both hulls', () => {
  let save = refit(recruitTriad(mandate()), 'karhek');
  save = perform(save, { type: 'plan-refit', id: 'karhek', host: CLAN });
  assert.equal(presence(save).length, 1);
  save = perform(save, { type: 'fund-refit', id: 'karhek' }, 'hangar', 'clan');
  assert.equal(presence(save).length, 1); assert.equal(presence(save, CLAN).length, 0);
  save = perform(save, { type: 'complete-refit', id: 'karhek' }, 'hangar', 'clan');
  assert.equal(presence(save).length, 0); assert.equal(presence(save, CLAN).length, 1);
  assert.equal(save.expeditionRoster.members.find(entry => entry.id === 'karhek').assignedShipId, null);
  save = perform(save, { type: 'reserve', id: 'karhek' }, 'hangar', 'clan');
  assert.equal(presence(save, CLAN).length, 0); assert.equal(presence(save).length, 0);
  assert.equal(residence.companionHasRecruitment(save, 'karhek'), true);
});

test('historical clan post survives a planned or cancelled refit, then stops lending a transferred bonus', () => {
  let save = recruitClan();
  assert.deepEqual(residence.availableClanResidenceCrew(save), ['ash-scar']);
  save = perform(save, { type: 'plan-refit', id: 'ash-scar', host: PERSONAL });
  assert.deepEqual(residence.availableClanResidenceCrew(save), ['ash-scar']);
  assert.equal(residence.companionUsesLegacyClanPost(save, 'ash-scar'), true);
  save = perform(save, { type: 'cancel-refit', id: 'ash-scar' });
  assert.deepEqual(residence.availableClanResidenceCrew(save), ['ash-scar']);
  save = refit(save, 'ash-scar');
  assert.deepEqual(residence.availableClanResidenceCrew(save), []);
  assert.equal(residence.companionUsesLegacyClanPost(save, 'ash-scar'), false);
  const encounter = clanAct(save, { type: 'accept-contract', contractId: 'space-screening' }, 'conseil', residence.availableClanResidenceCrew(save));
  assert.deepEqual(encounter.clanShipOperations.spaceEncounter.crewRoles, []);
});

test('a newly accepted clan recruitment enters reserve atomically instead of acquiring a legacy post', () => {
  let before = mandate();
  before = clanAct(before, { type: 'accept-contract', contractId: 'ship-training-circuit' });
  for (const step of ops.clanShipContract('ship-training-circuit').steps) before = clanAct(before, { type: 'interior-step', stepId: step.id }, step.roomId);
  const progressed = clanAct(before, { type: 'recruit', npcId: 'ash-scar' }, 'entrainement');
  const registered = residence.registerCompanionResidenceRecruitment(before, progressed, 'ash-scar');
  assert.equal(registered.accepted, true, registered.message);
  const save = { ...progressed, companionResidence: registered.state };
  assert.equal(member(save, 'ash-scar').assignment, null);
  assert.equal(member(save, 'ash-scar').legacyClanPost, false);
  assert.equal(member(save, 'ash-scar').installation, null);
  assert.deepEqual(residence.availableClanResidenceCrew(save), []);
  assert.equal(residence.companionUsesLegacyClanPost(save, 'ash-scar'), false);
  assert.ok(saves.parseSaveImport(saves.exportSave(save)).save);
  assert.equal(residence.registerCompanionResidenceRecruitment(save, save, 'ash-scar').accepted, false);
  assert.equal(residence.registerCompanionResidenceRecruitment(before, progressed, 'black-suture').accepted, false);
  const posted = refit(save, 'ash-scar', CLAN, 'clan');
  assert.deepEqual(residence.availableClanResidenceCrew(posted), ['ash-scar']);
  assert.equal(presence(posted, CLAN).length, 1);
});

test('an active clan engagement freezes the crew post until return', () => {
  let save = recruitClan();
  save = clanAct(save, { type: 'accept-contract', contractId: 'space-screening' });
  assert.deepEqual(save.clanShipOperations.spaceEncounter.crewRoles, ['veteran']);
  refused(save, { type: 'plan-refit', id: 'ash-scar', host: PERSONAL });
  refused(save, { type: 'reserve', id: 'ash-scar' }, 'hangar', 'clan');
});

test('funded slots cannot collide and incompatible craft cannot receive quarters', () => {
  let save = recruitTriad();
  save = perform(save, { type: 'plan-refit', id: 'karhek', host: PERSONAL });
  save = perform(save, { type: 'plan-refit', id: 'saketh', host: PERSONAL });
  save = perform(save, { type: 'fund-refit', id: 'karhek' }, 'launch-airlock');
  save = perform(save, { type: 'fund-refit', id: 'saketh' }, 'launch-airlock');
  assert.notEqual(member(save, 'karhek').refit.berth, member(save, 'saketh').refit.berth);
  const invalid = clone(save.companionResidence); invalid.members[1].refit.berth = invalid.members[0].refit.berth;
  assert.equal(residence.inspectCompanionResidence(invalid, OWNER).status, 'invalid-save');
  let free = recruitTriad();
  refused(free, { type: 'plan-refit', id: 'karhek', host: { kind: 'personal', shipId: 'emergency-escape-pod' } }, 'clan-archives', 'personal', { ownedShipIds: [SHIP, 'emergency-escape-pod'] });
  refused(free, { type: 'plan-refit', id: 'karhek', host: { kind: 'personal', shipId: OTHER_SHIP } }, 'clan-archives', 'personal', { ownedShipIds: [SHIP] });
  free = perform(free, { type: 'plan-refit', id: 'karhek', host: PERSONAL });
  refused({ ...free, clanShipDocking: null }, { type: 'fund-refit', id: 'karhek' }, 'launch-airlock');
  refused({ ...free, profile: { ...free.profile, clanMarks: 1 } }, { type: 'fund-refit', id: 'karhek' }, 'launch-airlock');
});

test('compatible quarters use the declared room budget; expansion adds empty capacity only', () => {
  let save = recruitTriad(recruitClan(mandate(travelled())));
  for (const id of REGULAR_PILOT_IDS) save = pilot(save, id);
  for (const id of ['eclisse', 'opale', 'karhek', 'saketh', 'lance-fendue', 'breche']) save = refit(save, id, CLAN, 'clan');
  assert.equal(presence(save, CLAN).length, 6);
  assert.equal(new Set(presence(save, CLAN).map(entry => entry.installation.berth)).size, 6);
  refused(save, { type: 'plan-refit', id: 'ash-scar', host: CLAN });
  const marks = save.profile.clanMarks;
  save = perform(save, { type: 'expand-clan-quarters' }, 'hangar', 'clan');
  assert.equal(save.companionResidence.clanCapacity, 13);
  assert.equal(save.profile.clanMarks, marks - 120);
  assert.equal(presence(save, CLAN).length, 6, 'empty slots never summon extra occupants');
  refused(save, { type: 'expand-clan-quarters' }, 'hangar', 'clan');
  save = refit(save, 'ash-scar', CLAN, 'clan');
  assert.equal(presence(save, CLAN).length, 7);
});

test('the 19-person tier requires a real recognized circle and never automatically fills its 18 berths', () => {
  let save = mandate(travelled());
  for (const contractId of ['ship-seal-check', 'ship-armory-audit', 'ship-triage-route', 'ship-training-circuit']) {
    save = clanAct(save, { type: 'accept-contract', contractId });
    for (const step of ops.clanShipContract(contractId).steps) save = clanAct(save, { type: 'interior-step', stepId: step.id }, step.roomId);
  }
  for (const [contractId, missionId] of [['field-jungle-survey', 'jungle-vey'], ['field-ice-route', 'ice-cryostalker']]) {
    save = clanAct(save, { type: 'accept-contract', contractId });
    const bound = ops.bindClanShipMission(save.clanShipOperations, { ownerCreatedAt: OWNER, missionId,
      encounterRun: save.missionProgress[missionId].attempts, expectedRevision: save.clanShipOperations.revision });
    assert.equal(bound.accepted, true, bound.message);
    const before = { ...save, clanShipOperations: bound.state }, raw = rawResult(missionId), progressed = saves.applyMissionResult(before, raw);
    const settled = ops.settleClanShipMission(bound.state, before, progressed, raw,
      { ownerSaveCreatedAt: OWNER, missionId, encounterRun: before.missionProgress[missionId].attempts });
    assert.equal(settled.accepted, true, settled.message);
    save = { ...progressed, clanShipOperations: settled.state, profile: { ...progressed.profile, clanMarks: progressed.profile.clanMarks + settled.clanMarksReward } };
  }
  for (const npc of ops.CLAN_SHIP_RECRUITS) save = clanAct(save, { type: 'recruit', npcId: npc.id }, npc.roomId);
  save = clanAct(save, { type: 'accept-contract', contractId: 'space-screening' });
  for (const type of ['scan', 'manoeuvre', 'brace', 'brace', 'extract']) save = clanAct(save, { type: 'space-command', command: { type, expectedTurn: save.clanShipOperations.spaceEncounter.turn } });
  save = clanAct(save, { type: 'confirm-circle' });
  const balance = save.profile.clanMarks;
  save = perform(save, { type: 'expand-clan-quarters' }, 'hangar', 'clan');
  save = perform(save, { type: 'expand-clan-quarters' }, 'hangar', 'clan');
  assert.equal(save.companionResidence.clanCapacity, 19);
  assert.equal(residence.companionBerthCapacity(CLAN, save.companionResidence), 18);
  assert.equal(save.profile.clanMarks, balance - 120 - 240);
  assert.deepEqual(save.companionResidence.members, []);
  assert.deepEqual(presence(save, CLAN), []);
  const repeated = perform(save, { type: 'expand-clan-quarters' }, 'hangar', 'clan');
  assert.equal(repeated.profile.clanMarks, save.profile.clanMarks);
  assert.ok(saves.parseSaveImport(saves.exportSave(save)).save);
});

test('field deployment keeps the berth, suppresses aboard duplicates, and settles from the bound encounter', () => {
  let save = refit(refit(recruitTriad(), 'karhek'), 'saketh');
  const binding = { ownerCreatedAt: OWNER, missionId: 'jungle-vey', encounterRun: 0, shipId: SHIP, insertion: { version: 1, method: 'ship', team: 'triad' } };
  const bound = residence.bindCompanionResidenceMission(save, binding);
  assert.equal(bound.accepted, true); assert.equal(bound.changed, true);
  save = { ...save, companionResidence: bound.state };
  for (const entry of presence(save)) { assert.equal(entry.quarterVisible, true); assert.equal(entry.avatarVisible, false); assert.equal(entry.serviceAvailable, false); assert.equal(entry.location, 'mission'); }
  refused(save, { type: 'reserve', id: 'karhek' }, 'launch-airlock');
  const repeated = residence.bindCompanionResidenceMission(save, binding);
  assert.equal(repeated.accepted, true); assert.equal(repeated.changed, false);
  const raw = rawResult(), progressed = saves.applyMissionResult(save, raw);
  const wrong = residence.settleCompanionResidenceMission(save, progressed, raw, { ownerSaveCreatedAt: 'foreign', missionId: 'jungle-vey', encounterRun: 0 });
  assert.equal(wrong.accepted, false);
  const done = residence.settleCompanionResidenceMission(save, progressed, raw, { ownerSaveCreatedAt: OWNER, missionId: 'jungle-vey', encounterRun: 0 });
  assert.equal(done.accepted, true);
  assert.equal(presence({ ...progressed, companionResidence: done.state }).every(entry => entry.avatarVisible), true);
});

test('a deployment is bound to its campaign attempt and source hull even after the arrival is retired', () => {
  let save = refit(refit(recruitTriad(), 'karhek'), 'saketh');
  const bound = residence.bindCompanionResidenceMission(save, { ownerCreatedAt: OWNER, missionId: 'jungle-vey', encounterRun: 0, shipId: SHIP,
    insertion: { version: 1, method: 'pod', team: 'triad' } });
  save = { ...save, companionResidence: bound.state, planetArrival: null };
  assert.equal(residence.evaluateCompanionResidenceCampaign(save.companionResidence, save).allowed, true);
  assert.ok(saves.parseSaveImport(saves.exportSave(save)).save, 'arrival may already have been removed while the hunt is active');
  for (const change of [
    invalid => { invalid.companionResidence.members[0].deployment.encounterRun += 1; },
    invalid => { invalid.companionResidence.members[0].deployment.shipId = OTHER_SHIP; },
    invalid => { invalid.expeditionRoster.members[0].assignedShipId = OTHER_SHIP; },
    invalid => { invalid.expeditionRoster.members[0].availability = 'missing'; },
  ]) {
    const invalid = clone(save); change(invalid);
    assert.equal(residence.evaluateCompanionResidenceCampaign(invalid.companionResidence, invalid).allowed, false);
    assert.equal(saves.parseSaveImport(JSON.stringify(invalid)).failure, 'invalid-save');
  }
  const forgedPilot = clone(save); forgedPilot.companionResidence.members[0].id = 'lance-fendue';
  assert.equal(residence.inspectCompanionResidence(forgedPilot.companionResidence, OWNER).status, 'invalid-save');
  assert.equal(residence.companionHasRecruitment(forgedPilot, 'lance-fendue'), false);
});

test('retired recovery releases its matching mission without granting proof or recruitment', () => {
  let save = perform(travelled(), { type: 'discover' });
  save = perform(save, { type: 'accept-contact', id: 'breche' });
  const binding = { ownerCreatedAt: OWNER, missionId: 'jungle-vey', encounterRun: save.missionProgress['jungle-vey'].attempts, shipId: SHIP, insertion: { version: 1, method: 'ship', team: 'solo' } };
  const bound = residence.bindCompanionResidenceMission(save, binding); save = { ...save, companionResidence: bound.state };
  assert.equal(residence.releaseCompanionResidenceMission(save, { ...binding, encounterRun: 999 }).accepted, false);
  const retired = residence.releaseCompanionResidenceMission(save, binding);
  assert.equal(retired.accepted, true); assert.equal(retired.changed, true);
  const contact = retired.state.contacts.find(entry => entry.id === 'breche');
  assert.equal(contact.stage, 'accepted'); assert.equal(contact.encounterRun, null); assert.equal(contact.proof, null);
});

test('medical, missing and suspended states cannot lend services or create duplicate actors', () => {
  let save = refit(recruitTriad(), 'karhek');
  save = { ...save, expeditionRoster: { ...save.expeditionRoster, members: save.expeditionRoster.members.map(entry => ({ ...entry, availability: entry.id === 'karhek' ? 'recovering' : 'ready' })) } };
  assert.equal(presence(save)[0].location, 'medical'); assert.equal(presence(save)[0].avatarRoomId, 'medical-bay'); assert.equal(presence(save)[0].serviceAvailable, false);
  let html = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'personal', shipId: SHIP, roomId: 'wall-armory' });
  assert.match(html, /data-companion-module="karhek"/); assert.doesNotMatch(html, /data-companion-avatar/);
  html = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'personal', shipId: SHIP, roomId: 'medical-bay' });
  assert.equal((html.match(/data-companion-avatar="karhek"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /data-companion-module/);
  save.expeditionRoster.members[0].availability = 'missing';
  assert.equal(presence(save)[0].avatarVisible, false); assert.equal(presence(save)[0].quarterVisible, true);
  refused(save, { type: 'plan-refit', id: 'karhek', host: { kind: 'personal', shipId: OTHER_SHIP } });
  save = perform(save, { type: 'suspend', id: 'karhek' }, 'launch-airlock');
  assert.equal(presence(save)[0].quarterVisible, false); assert.equal(presence(save)[0].avatarVisible, false); assert.equal(presence(save)[0].serviceAvailable, false);
  save = perform(save, { type: 'resume', id: 'karhek' }, 'launch-airlock');
  assert.equal(presence(save)[0].availability, 'missing', 'resuming an agreement never heals or rescues');
});

test('legacy hull suspension also blocks a triad departure before its first new installation', () => {
  let save = recruitTriad();
  for (const id of ['karhek', 'saketh']) save.expeditionRoster = triad.assignExpeditionMember(save.expeditionRoster, OWNER, SHIP, id);
  save = perform(save, { type: 'suspend', id: 'karhek' }, 'launch-airlock');
  const result = residence.bindCompanionResidenceMission(save, { ownerCreatedAt: OWNER, missionId: 'jungle-vey', encounterRun: 0, shipId: SHIP, insertion: { version: 1, method: 'ship', team: 'triad' } });
  assert.equal(result.accepted, false);
});

test('strict portable saves reject future, foreign, malformed, impossible and unattributed residence records', () => {
  const save = refit(recruitTriad(), 'karhek');
  for (const mutate of [
    state => { state.ownerCreatedAt = 'foreign'; }, state => { state.clanCapacity = '7'; },
    state => { state.members.push(clone(state.members[0])); }, state => { state.members[0].installation.module = 'humanCabin'; },
    state => { state.members[0].refit = { host: CLAN, stage: 'funded', reservedMarks: 999, berth: 0 }; },
    state => { state.members[0].installation.host = { kind: 'personal', shipId: 'emergency-escape-pod' }; state.members[0].assignment = state.members[0].installation.host; },
    state => { state.members[0].legacyClanPost = true; }, state => { state.clanCapacity = 19; },
  ]) {
    const invalid = clone(save); mutate(invalid.companionResidence);
    const parsed = saves.parseSaveImport(JSON.stringify(invalid));
    assert.equal(parsed.save, null, JSON.stringify(invalid.companionResidence)); assert.equal(parsed.failure, 'invalid-save');
  }
  const future = clone(save); future.companionResidence.version = 2;
  assert.equal(saves.parseSaveImport(JSON.stringify(future)).failure, 'future-version');
  const noAgreement = clone(save); noAgreement.expeditionRoster.members = [];
  assert.equal(saves.parseSaveImport(JSON.stringify(noAgreement)).failure, 'invalid-save');
});

test('ordinary campaign write, export and reload preserve planned, funded, occupied and closed states', () => {
  const states = []; let save = recruitTriad();
  for (const command of [
    { type: 'plan-refit', id: 'karhek', host: PERSONAL }, { type: 'fund-refit', id: 'karhek' },
    { type: 'complete-refit', id: 'karhek' }, { type: 'suspend', id: 'karhek' }, { type: 'resume', id: 'karhek' }, { type: 'reserve', id: 'karhek' },
  ]) { save = perform(save, command, 'launch-airlock'); states.push(save); }
  for (const source of states) {
    const values = new Map(), storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
    const write = saves.writeSaveWithStatus(source, storage);
    assert.equal(write.persisted, true, write.failure);
    const reloaded = saves.loadSaveWithStatus(storage);
    assert.equal(reloaded.loaded, true, reloaded.failure);
    assert.deepEqual(reloaded.save.companionResidence, source.companionResidence);
    assert.equal(reloaded.save.profile.clanMarks, source.profile.clanMarks);
    const imported = saves.parseSaveImport(saves.exportSave(reloaded.save));
    assert.ok(imported.save, imported.failure); assert.deepEqual(imported.save.companionResidence, source.companionResidence);
  }
});

test('an unavailable storage writer cannot replace the confirmed campaign or acknowledge a refit', () => {
  const confirmed = recruitTriad(), values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  assert.equal(saves.writeSaveWithStatus(confirmed, storage).persisted, true);
  const bytes = [...values];
  const next = perform(confirmed, { type: 'plan-refit', id: 'karhek', host: PERSONAL });
  storage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  const failed = saves.writeSaveWithStatus(next, storage);
  assert.equal(failed.persisted, false); assert.deepEqual([...values], bytes);
  assert.equal(Object.hasOwn(saves.loadSaveWithStatus(storage).save, 'companionResidence'), false);
});

test('rendered scene draws no habitat before assignment and exactly one actor and quarter after refit', () => {
  let save = recruitTriad();
  const empty = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'personal', shipId: SHIP, roomId: 'wall-armory' });
  assert.equal(empty, '');
  save = refit(save, 'karhek');
  const html = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'personal', shipId: SHIP, roomId: 'wall-armory' });
  assert.equal((html.match(/data-companion-avatar="karhek"/g) ?? []).length, 1);
  assert.equal((html.match(/data-companion-module="karhek"/g) ?? []).length, 1);
  assert.match(html, /hunter-alcove\.png/);
  assert.equal(qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'clan', shipId: CLAN.shipId, roomId: 'entrainement' }), '');
  const deployed = clone(save); deployed.companionResidence.members[0].deployment = { missionId: 'jungle-vey', encounterRun: 0, shipId: SHIP };
  const absent = qa.render('app/game/CompanionQuartersScene.tsx', { save: deployed, site: 'personal', shipId: SHIP, roomId: 'wall-armory' });
  assert.match(absent, /data-companion-module/); assert.doesNotMatch(absent, /data-companion-avatar/);
});

test('each original pilot uses its own static native drawing only after an assigned quarter exists', () => {
  const { COMPANION_PILOT_ART } = qa.load('app/game/companionPilotArt.ts');
  for (const id of Object.keys(COMPANION_PILOT_ART)) {
    let save = pilot(travelled(), id);
    assert.equal(COMPANION_PILOT_ART[id].humanArtValidation, false);
    assert.equal(COMPANION_PILOT_ART[id].motionStatus, 'static-draft');
    assert.deepEqual(presence(save), []);
    save = refit(save, id);
    const occupant = presence(save)[0];
    const html = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'personal', shipId: SHIP, roomId: occupant.roomId });
    assert.equal((html.match(new RegExp(`data-companion-avatar="${id}"`, 'g')) ?? []).length, 1);
    assert.ok(html.includes(COMPANION_PILOT_ART[id].src));
    assert.doesNotMatch(html, /scaleX\(-1\)/, 'a static original pose is not mirrored into an invented second view');
    save = perform(save, { type: 'reserve', id }, 'launch-airlock');
    assert.equal(qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'personal', shipId: SHIP, roomId: occupant.roomId }), '');
  }
});


test('Silex and Rhazor earn separate agreements, habitats and unique field identities', () => {
  const carrier = 'lost-tribe-spaceship';
  const largeHost = { kind: 'personal', shipId: carrier };
  const actionFor = catalogueId => ({ type: 'recruit', catalogueId, name: 'renamed' });
  const rosterAction = (save, action, hull) => houndKennel.applyKennelActionV147(save, action, 'CITY-28',
    houndKennel.residentKennelAdmissionsV147(save, hull));
  let save = travelled();
  assert.equal(houndKennel.kennelCandidatesV147(save.houndsV147).length, 11);
  assert.equal(rosterAction(save, actionFor('silex'), SHIP).reason, 'silex-campaign-required');
  assert.equal(rosterAction(save, actionFor('rhazor'), SHIP).reason, 'rhazor-campaign-required');

  save = pilot(save, 'silex');
  assert.equal(residence.companionRecruitmentDefinition('silex').missionId, 'volcano-bad-blood');
  assert.equal(rosterAction(save, actionFor('silex'), SHIP).reason, 'silex-campaign-required');
  save = refit(save, 'silex');
  assert.deepEqual(houndKennel.residentKennelAdmissionsV147(save, SHIP), ['silex']);
  const silex = rosterAction(save, actionFor('silex'), SHIP);
  assert(silex.ok);
  assert.equal(silex.clanMarks, save.profile.clanMarks);
  save = { ...save, houndsV147: silex.houndsV147 };
  assert.equal(rosterAction(save, actionFor('silex'), SHIP).reason, 'already-recruited');
  let hound = houndKennel.activeKennelHoundV147(save, SHIP);
  assert.equal(hound.id, 'resident-silex');
  assert.equal(hound.name, 'Silex');
  assert.equal(houndRules.houndAptitudeV147(hound.catalogueId), 'guard');
  assert.equal(houndKennel.activeKennelHoundV147(save, carrier), null);

  save = pilot(save, 'rhazor');
  assert.equal(residence.companionRecruitmentDefinition('rhazor').missionId, 'ice-cryostalker');
  const compatible = { selectedShipId: carrier, ownedShipIds: [SHIP, carrier] };
  const unsuitable = { kind: 'personal', shipId: 'wolf-ship' };
  assert.match(refused(save, { type: 'plan-refit', id: 'rhazor', host: unsuitable }).message, /compatible/);
  save = atDock(save, 'docked', 'hangar', carrier);
  save = perform(save, { type: 'plan-refit', id: 'rhazor', host: largeHost }, 'clan-archives', 'personal', compatible);
  save = perform(save, { type: 'fund-refit', id: 'rhazor' }, 'launch-airlock', 'personal', compatible);
  assert.equal(rosterAction(save, actionFor('rhazor'), carrier).reason, 'rhazor-campaign-required');
  save = perform(save, { type: 'complete-refit', id: 'rhazor' }, 'launch-airlock', 'personal', compatible);
  assert.deepEqual(houndKennel.residentKennelAdmissionsV147(save, carrier), ['rhazor']);
  const rhazor = rosterAction(save, actionFor('rhazor'), carrier);
  assert(rhazor.ok);
  assert.equal(rhazor.clanMarks, save.profile.clanMarks);
  save = { ...save, houndsV147: rhazor.houndsV147 };
  assert.deepEqual(save.houndsV147.hounds.map(entry => entry.id), ['resident-silex', 'resident-rhazor']);
  const chosen = rosterAction(save, { type: 'choose', houndId: 'resident-rhazor' }, carrier);
  assert(chosen.ok);
  save = saves.normalizeSave(clone({ ...save, houndsV147: chosen.houndsV147 }));
  hound = houndKennel.activeKennelHoundV147(save, carrier);
  assert.equal(hound.id, 'resident-rhazor');
  assert.equal(houndRules.houndAptitudeV147(hound.catalogueId), 'driver');
  assert.equal(houndKennel.activeKennelHoundV147(save, SHIP), null);
  assert.equal(rosterAction(save, actionFor('rhazor'), carrier).reason, 'already-recruited');

  for (const [id, hull] of [['silex', SHIP], ['rhazor', carrier]]) {
    const html = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'personal', shipId: hull, roomId: 'launch-airlock' });
    assert.equal((html.match(new RegExp('data-companion-avatar="' + id + '"', 'g')) ?? []).length, 1);
    assert.match(html, new RegExp('/game/companions/actors-v1/' + id + '\\.png'));
    assert.doesNotMatch(html, /scaleX\(-1\)/);
  }

  save = { ...save, houndsV147: houndRules.woundHoundV147(save.houndsV147, hound.id, '2026-11-08T11:00:00.000Z').state };
  assert.equal(houndKennel.activeKennelHoundV147(save, carrier), null);
  assert.equal(presence(save, largeHost)[0].availability, 'recovering');
  const care = rosterAction(save, { type: 'heal', houndId: hound.id }, carrier);
  assert(care.ok);
  save = { ...save, houndsV147: houndRules.killHoundV147(care.houndsV147, hound.id, '2026-11-08T12:00:00.000Z').state };
  assert.equal(presence(save, largeHost)[0].avatarVisible, false);
  assert.equal(houndKennel.activeKennelHoundV147(save, carrier), null);
  assert.equal(houndKennel.kennelCandidatesV147(save.houndsV147).find(entry => entry.id === 'rhazor').status, 'fallen');
  assert.equal(rosterAction(save, actionFor('rhazor'), carrier).ok, false);
  assert.equal(save.houndsV147.hounds.length, 2);
});

test('quarter sockets and medical actors stand outside walkable floor without replacing base services', () => {
  const scene = qa.load('app/game/CompanionQuartersScene.tsx');
  for (let berth = 0; berth < 18; berth++) {
    const socket = scene.companionQuarterSocket('clan', berth);
    assert.ok(socket.y < clan.CLAN_SHIP_INTERIOR_METRICS.floor.y);
    assert.ok(socket.x - socket.width / 2 > 128 && socket.x + socket.width / 2 < 1312, 'rear berths stay clear of side doors');
  }
  for (let berth = 0; berth < 4; berth++) {
    const socket = scene.companionQuarterSocket('personal', berth);
    assert.ok(socket.y < personal.SHIP_INTERIOR_25D_METRICS.floorInset);
    assert.ok(socket.x - socket.width / 2 > 190 && socket.x + socket.width / 2 < 1010, 'rear modules avoid existing lift shafts');
  }
  assert.equal(personal.SHIP_INTERIOR_25D_ROOM_ORDER.length, 8);
  assert.equal(clan.CLAN_SHIP_INTERIOR_ROOM_ORDER.length, 7);
});

test('recruited clan hunter and tracker share a real refit, insertion and extraction receipt', () => {
  const hunt = qa.load('app/game/systems/huntInsertion.ts');
  const arrival = qa.load('app/game/systems/planetArrival.ts');
  const presentation = qa.load('app/game/systems/planetArrivalPresentation.ts');
  const pods = qa.load('app/game/systems/huntPodRecovery.ts');
  const world = qa.load('app/game/systems/worldBlueprints.ts').worldBlueprintFor('jungle-vey');
  const planet = { version: 1, method: 'pod', team: 'triad', memberIds: ['cold-trace', 'ash-scar'] };
  const noCrew = recruitTriad();
  assert.throws(() => triad.recruitExpeditionMember(noCrew.expeditionRoster, OWNER, 'cold-trace'), TypeError);
  assert.equal(residence.registerInstalledExpeditionCrew(noCrew, 'cold-trace', SHIP), null);
  assert.equal(triad.normalizePlanetInsertionPlan({ ...planet, team: 'solo' }), null);
  assert.equal(triad.normalizePlanetInsertionPlan({ ...planet, memberIds: ['cold-trace', 'cold-trace'] }), null);

  let save = recruitClan(mandate(noCrew));
  save = clanAct(save, { type: 'accept-contract', contractId: 'field-jungle-survey' });
  const survey = rawResult();
  const encounterRun = save.missionProgress[survey.missionId].attempts;
  const followed = ops.bindClanShipMission(save.clanShipOperations, {
    ownerCreatedAt: OWNER, missionId: survey.missionId, encounterRun, expectedRevision: save.clanShipOperations.revision,
  });
  assert.equal(followed.accepted, true, followed.message);
  save = { ...save, clanShipOperations: followed.state };
  const progressed = saves.applyMissionResult(save, survey);
  const credited = ops.settleClanShipMission(followed.state, save, progressed, survey,
    { ownerSaveCreatedAt: OWNER, missionId: survey.missionId, encounterRun });
  assert.equal(credited.accepted, true, credited.message);
  assert.equal(credited.changed, true);
  assert.equal(credited.state.activeContract, null);
  save = clanAct({ ...progressed, clanShipOperations: credited.state }, { type: 'recruit', npcId: 'cold-trace' }, 'archives');

  const balance = save.profile.clanMarks;
  assert.equal(triad.expeditionTrioReady(save.expeditionRoster, OWNER, SHIP, planet), false);
  assert.equal(residence.registerInstalledExpeditionCrew(save, 'cold-trace', SHIP), null);
  save = refit(refit(save, 'cold-trace'), 'ash-scar');
  assert.equal(save.profile.clanMarks, balance - 40);
  assert.equal(triad.expeditionTrioReady(save.expeditionRoster, OWNER, SHIP, planet), true);
  assert.equal(triad.expeditionTrioReady(save.expeditionRoster, OWNER, OTHER_SHIP, planet), false);
  const oldCabin = { ...save, expeditionRoster: { ...save.expeditionRoster, members: save.expeditionRoster.members.filter(entry => entry.id !== 'cold-trace') } };
  assert.equal(presence(oldCabin).find(entry => entry.id === 'cold-trace')?.avatarVisible, true, 'installed legacy cabin stays visible');
  assert.deepEqual(residence.registerInstalledExpeditionCrew(oldCabin, 'cold-trace', SHIP), save.expeditionRoster);

  const detached = triad.assignExpeditionMember(noCrew.expeditionRoster, OWNER, SHIP, 'karhek');
  assert.equal(residence.expeditionBoardingIssue({ ...noCrew, expeditionRoster: detached }, 'karhek', SHIP), null);
  assert.equal(residence.expeditionBoardingIssue(save, 'cold-trace', SHIP), null);
  const suspended = perform(save, { type: 'suspend', id: 'cold-trace' }, 'launch-airlock');
  const pending = perform(suspended, { type: 'plan-refit', id: 'ash-scar', host: CLAN });
  const ownIssue = id => residence.expeditionBoardingIssue(pending, id, SHIP);
  assert.match(ownIssue('cold-trace'), /suspendu/);
  assert.match(ownIssue('ash-scar'), /Réaménagement en cours/);
  const denied = residence.bindCompanionResidenceMission(pending, {
    ownerCreatedAt: OWNER, missionId: 'jungle-vey', encounterRun: save.missionProgress['jungle-vey'].attempts,
    shipId: SHIP, insertion: planet,
  });
  assert.equal(denied.accepted, false);
  assert.equal(denied.message, ownIssue('cold-trace'));
  const preview = qa.render('app/game/InsertionPlanPanel.tsx', {
    plan: planet, missionId: 'jungle-vey', ownerCreatedAt: OWNER, shipId: SHIP, roster: pending.expeditionRoster,
    clanMarks: pending.profile.clanMarks, campaignAccess: { allowed: true, reason: '' }, busy: false, boardingIssue: ownIssue,
  });
  assert.match(preview, /<option(?=[^>]*value="cold-trace")(?=[^>]*disabled)/);
  assert.match(preview, /<option(?=[^>]*value="ash-scar")(?=[^>]*disabled)/);
  assert.match(preview, /Accord de chasse suspendu/);
  assert.match(preview, /Réaménagement en cours/);
  assert.doesNotMatch(preview, /Prêt à embarquer/);

  save = { ...save, clanShipDocking: null };
  const mission = 'jungle-vey', start = save.missionProgress[mission].attempts, runId = 'field-crew-native-run';
  const bound = residence.bindCompanionResidenceMission(save, { ownerCreatedAt: OWNER, missionId: mission, encounterRun: start,
    shipId: SHIP, insertion: planet });
  assert.equal(bound.accepted, true, bound.message);
  save = { ...save, companionResidence: bound.state,
    planetArrival: arrival.createPlanetArrival({
      ownerCreatedAt: OWNER, missionId: mission, encounterRun: start, runId, hunterPresetId: save.appearance.presetId,
      personalShipId: SHIP, insertion: planet,
    }),
  };
  save.planetArrivalRun = { version: 1, ownerCreatedAt: OWNER, runId, startedAt: OWNER,
    difficultyId: save.settings.difficultyId, configuration: {
      inventory: save.inventory, loadout: save.loadout, appearance: save.appearance,
      gauntletVariantId: 'standard', elapsedSeconds: 0, insertion: planet, insertionShipId: SHIP,
      visualOptions: { screenShake: true, reducedGore: false, highContrastVision: false },
    },
  };
  const portable = saves.parseSaveImport(JSON.stringify(save));
  assert.ok(portable.save, portable.failure);
  assert.deepEqual(portable.save.planetArrival.insertion.memberIds, planet.memberIds);
  const swapped = clone(save);
  swapped.planetArrivalRun.configuration.insertion.memberIds.reverse();
  assert.equal(saves.parseSaveImport(JSON.stringify(swapped)).failure, 'invalid-save');
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...save, companionResidence: null })).failure, 'invalid-save');

  assert.deepEqual(presentation.arrivalFormationSlots('triad', planet.memberIds).slice(1).map(slot => slot.id), planet.memberIds);
  assert.deepEqual(pods.huntPodAnchors(planet, world).slice(1).map(slot => slot.id), planet.memberIds);
  const field = hunt.createHuntInsertion(portable.save.planetArrival.insertion, runId, world);
  assert.deepEqual(field.companions.map(entry => entry.id), planet.memberIds);
  assert.equal(hunt.restoreHuntInsertion({ ...clone(field), companions: [...field.companions].reverse() }, runId, world), null);
  const restored = hunt.restoreHuntInsertion(clone(field), runId, world);
  assert.deepEqual(restored.companions.map(entry => entry.id), planet.memberIds);
  assert.equal(hunt.hurtHuntCompanion(restored.companions[0], 14), true);
  for (const [i, ally] of restored.companions.entries()) ally.x = world.extraction.x - ally.width / 2 + (i ? 45 : -45);
  assert.equal(hunt.beginHuntCompanionBoarding(restored, world), true);
  hunt.completeHuntCompanionBoarding(restored);
  const receipt = hunt.huntInsertionOutcome(restored);
  assert.deepEqual(receipt.extracted, planet.memberIds);
  assert.deepEqual(receipt.injured, ['cold-trace']);
  const roster = triad.settleExpeditionOutcome(save.expeditionRoster, OWNER, runId, planet, SHIP, receipt);
  assert.ok(roster);
  assert.equal(roster.members.find(entry => entry.id === 'cold-trace').availability, 'recovering');
  assert.equal(roster.members.find(entry => entry.id === 'ash-scar').availability, 'ready');
  assert.equal(triad.settleExpeditionOutcome(roster, OWNER, runId, planet, SHIP, receipt), null);
  assert.equal(triad.expeditionTrioReady(roster, OWNER, SHIP, planet), false);
  const medicine = triad.careForExpeditionMember(roster, OWNER, 'cold-trace', save.profile.clanMarks, 'recovering');
  assert.equal(triad.expeditionTrioReady(medicine.roster, OWNER, SHIP, planet), true);
});

test('Lance-Fendue joins the real triad after the Oseris agreement and a paid personal alcove', () => {
  const hunt = qa.load('app/game/systems/huntInsertion.ts');
  const world = qa.load('app/game/systems/worldBlueprints.ts').worldBlueprintFor('jungle-vey');
  const plan = { version: 1, method: 'pod', team: 'triad', memberIds: ['lance-fendue', 'karhek'] };
  const id = 'lance-fendue', missionId = 'jungle-vey';
  let save = recruitTriad(saves.applyMissionResult(fresh(), rawResult()));
  save = { ...save, expeditionRoster: triad.assignExpeditionMember(save.expeditionRoster, OWNER, SHIP, 'karhek') };
  assert.throws(() => triad.recruitExpeditionMember(save.expeditionRoster, OWNER, id, save.clanShipOperations), TypeError);
  assert.equal(residence.registerInstalledExpeditionCrew(save, id, SHIP), null);
  const before = qa.render('app/game/InsertionPlanPanel.tsx', {
    plan, missionId, ownerCreatedAt: OWNER, shipId: SHIP, roster: save.expeditionRoster,
    clanMarks: save.profile.clanMarks, campaignAccess: { allowed: true, reason: '' }, busy: false,
    boardingIssue: candidate => residence.expeditionBoardingIssue(save, candidate, SHIP),
  });
  assert.match(before, /<option(?=[^>]*value="lance-fendue")(?=[^>]*disabled)/);
  assert.match(before, /Rapporte un relevé récent d’Oseris-IV/);

  save = pilot(save, id);
  assert.ok(save.clanShipOperations == null, 'the veteran has a separate, completed personal agreement');
  assert.equal(residence.registerInstalledExpeditionCrew(save, id, SHIP), null);
  const balance = save.profile.clanMarks;
  save = refit(save, id);
  assert.equal(save.profile.clanMarks, balance - 20);
  assert.equal(residence.expeditionCrewMatchesCabins(save), true);
  assert.equal(residence.expeditionBoardingIssue(save, id, OTHER_SHIP), 'Affectation à cette coque requise.');
  assert.equal(residence.expeditionBoardingIssue(save, id, SHIP), null);
  assert.equal(triad.expeditionTrioReady(save.expeditionRoster, OWNER, SHIP, plan), true);

  const oldCabin = { ...save, expeditionRoster: { ...save.expeditionRoster,
    members: save.expeditionRoster.members.filter(entry => entry.id !== id) } };
  assert.deepEqual(residence.registerInstalledExpeditionCrew(oldCabin, id, SHIP), save.expeditionRoster);
  assert.equal(oldCabin.profile.clanMarks, balance - 20);
  const noAgreement = clone(save);
  noAgreement.companionResidence.contacts = noAgreement.companionResidence.contacts.filter(contact => contact.id !== id);
  assert.equal(residence.expeditionCrewMatchesCabins(noAgreement), false);
  assert.equal(saves.parseSaveImport(JSON.stringify(noAgreement)).failure, 'invalid-save');

  const suspended = perform(save, { type: 'suspend', id }, 'launch-airlock');
  const blocked = { ownerCreatedAt: OWNER, missionId, encounterRun: save.missionProgress[missionId].attempts, shipId: SHIP, insertion: plan };
  assert.match(residence.expeditionBoardingIssue(suspended, id, SHIP), /suspendu/);
  assert.equal(residence.bindCompanionResidenceMission(suspended, blocked).accepted, false);
  const pending = perform(save, { type: 'plan-refit', id, host: { kind: 'personal', shipId: OTHER_SHIP } });
  assert.match(residence.expeditionBoardingIssue(pending, id, SHIP), /Réaménagement en cours/);

  save = { ...save, clanShipDocking: null };
  const portable = saves.parseSaveImport(JSON.stringify(save));
  assert.ok(portable.save, portable.failure);
  assert.equal(residence.expeditionBoardingIssue(portable.save, id, SHIP), null);
  const accepted = residence.bindCompanionResidenceMission(portable.save, blocked);
  assert.equal(accepted.accepted, true, accepted.message);
  assert.equal(member({ companionResidence: accepted.state }, id).deployment.shipId, SHIP);

  const runId = 'lance-fendue-bound-hunt';
  const field = hunt.createHuntInsertion(plan, runId, world);
  const restored = hunt.restoreHuntInsertion(clone(field), runId, world);
  assert.deepEqual(restored.companions.map(entry => entry.id), plan.memberIds);
  const veteran = restored.companions[0];
  assert.equal(veteran.maxHealth, triad.EXPEDITION_MEMBER_HEALTH[id]);
  assert.equal(hunt.hurtHuntCompanion(veteran, 13), true);
  for (const [index, ally] of restored.companions.entries()) {
    ally.x = world.extraction.x - ally.width / 2 + (index ? 45 : -45);
  }
  assert.equal(hunt.beginHuntCompanionBoarding(restored, world), true);
  hunt.completeHuntCompanionBoarding(restored);
  const receipt = hunt.huntInsertionOutcome(restored);
  assert.deepEqual(receipt.extracted, plan.memberIds);
  assert.deepEqual(receipt.injured, [id]);
  const settled = triad.settleExpeditionOutcome(save.expeditionRoster, OWNER, runId, plan, SHIP, receipt);
  assert.equal(settled.members.find(entry => entry.id === id).availability, 'recovering');
  assert.match(residence.expeditionBoardingIssue({ ...save, expeditionRoster: settled }, id, SHIP), /soins du clan/);
});

test('two returning hunters other than Karhek occupy separate medical sockets', () => {
  let save = refit(refit(recruitTriad(recruitClan()), 'saketh'), 'ash-scar');
  save = { ...save, expeditionRoster: { ...save.expeditionRoster,
    members: save.expeditionRoster.members.map(entry => ({ ...entry,
      availability: ['saketh', 'ash-scar'].includes(entry.id) ? 'recovering' : 'ready' })) } };
  const expected = presence(save).filter(entry => entry.location === 'medical').map(entry => entry.id).sort();
  assert.deepEqual(expected, ['ash-scar', 'saketh']);
  const before = JSON.stringify(save);
  const html = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'personal', shipId: SHIP, roomId: 'medical-bay' });
  const positions = [...html.matchAll(/data-companion-medical="([^"]+)" data-companion-medical-x="([^"]+)" data-companion-medical-y="([^"]+)"/g)];
  assert.deepEqual(positions.map(match => match[1]).sort(), expected);
  assert.equal(new Set(positions.map(match => match[2] + ':' + match[3])).size, 2, 'patients have distinct physical feet positions');
  for (const id of expected) assert.equal((html.match(new RegExp('data-companion-avatar="' + id + '"', 'g')) ?? []).length, 1);
  assert.equal(JSON.stringify(save), before, 'rendering does not heal, move or rewrite a recruitment');
  const absent = qa.render('app/game/CompanionQuartersScene.tsx',
    { save, site: 'personal', shipId: SHIP, roomId: 'medical-bay', suppressedAvatarIds: ['ash-scar'] });
  assert.doesNotMatch(absent, /data-companion-(?:avatar|medical)="ash-scar"/);
  assert.equal((absent.match(/data-companion-avatar="saketh"/g) ?? []).length, 1);
});

test('a patient whose installed alcove is in the clan medical room is drawn once with the other patients', () => {
  let save = refit(refit(recruitTriad(mandate()), 'karhek', CLAN, 'clan'), 'saketh', CLAN, 'clan');
  assert.equal(presence(save, CLAN).find(entry => entry.id === 'saketh').roomId, 'soins');
  save = { ...save, expeditionRoster: { ...save.expeditionRoster,
    members: save.expeditionRoster.members.map(entry => ({ ...entry, availability: 'recovering' })) } };
  const html = qa.render('app/game/CompanionQuartersScene.tsx', { save, site: 'clan', shipId: CLAN.shipId, roomId: 'soins' });
  for (const id of ['karhek', 'saketh']) {
    assert.equal((html.match(new RegExp('data-companion-avatar="' + id + '"', 'g')) ?? []).length, 1);
    assert.equal((html.match(new RegExp('data-companion-medical="' + id + '"', 'g')) ?? []).length, 1);
  }
  assert.equal((html.match(/data-companion-module="saketh"/g) ?? []).length, 1, 'the installed alcove remains visible without a second body');
  assert.equal(presence(save, CLAN).every(entry => !entry.serviceAvailable), true);
  assert.match(html, /data-companion-module-status="reserved-during-care"/);
  assert.match(html, /data-companion-reserved-label="saketh"/);
  assert.equal((html.match(/<strong>Sa’keth<\/strong>/g) ?? []).length, 1, 'only the real patient label names Saketh');
  for (const id of ['karhek', 'saketh']) {
    const label = html.match(new RegExp('data-companion-medical-label="' + id + '" style="([^"]*)"'));
    assert.ok(label, 'the actual React patient exposes its own label');
    assert.ok(Number(label[1].match(/top:([-0-9.]+)px/)[1]) < -200, 'the patient label stays above its full body');
  }
  const treated = triad.careForExpeditionMember(save.expeditionRoster, OWNER, 'saketh', save.profile.clanMarks, 'recovering');
  assert.ok(treated);
  const recovered = { ...save, expeditionRoster: treated.roster, profile: { ...save.profile, clanMarks: treated.clanMarks } };
  const recoveredHtml = qa.render('app/game/CompanionQuartersScene.tsx',
    { save: recovered, site: 'clan', shipId: CLAN.shipId, roomId: 'soins' });
  assert.doesNotMatch(recoveredHtml, /data-companion-(?:medical|reserved-label)="saketh"/);
  assert.equal((recoveredHtml.match(/data-companion-avatar="saketh"/g) ?? []).length, 1);
  assert.equal(presence(recovered, CLAN).find(entry => entry.id === 'saketh').serviceAvailable, true);
  assert.equal(presence(recovered, CLAN).find(entry => entry.id === 'karhek').serviceAvailable, false);

});

test('medical galleries keep the full recovering roster separated from doors, the walkable floor and the attendant', () => {
  const scene = qa.load('app/game/CompanionQuartersScene.tsx');
  const ids = ['ash-scar', 'cold-trace', 'karhek', 'lance-fendue', 'saketh'];
  for (const site of ['personal', 'clan']) {
    const patients = site === 'personal' ? ids.slice(0, 4) : ids;
    const sockets = patients.map(id => scene.companionMedicalSocket(site, id, patients));
    const [left, right, floorY] = site === 'personal'
      ? [190, 1010, personal.SHIP_INTERIOR_25D_METRICS.floorInset]
      : [128, 1312, clan.CLAN_SHIP_INTERIOR_METRICS.floor.y];
    for (let index = 0; index < sockets.length; index++) {
      const socket = sockets[index];
      assert.ok(socket.y < floorY);
      assert.ok(socket.x - socket.width / 2 > left && socket.x + socket.width / 2 < right);
      if (index) assert.ok(socket.x - sockets[index - 1].x >= socket.width, 'each platform and patient label has its own horizontal extent');
    }
    if (site === 'clan') {
      const attendant = clan.clanShipInteriorCrewPoint('soins'), last = sockets.at(-1);
      assert.ok(attendant.x - 100 > last.x + last.width / 2, 'medical crew label and patients do not overlap');
      assert.ok(attendant.x + 100 < right);
    }
  }
});


test('V21 original acolyte wardrobe requires a recruited and installed hunter at the real appearance forge',()=>{
  const wardrobe=qa.load('app/game/systems/companionWardrobeV21.ts');
  let save=recruitTriad(travelled());
  save=pilot(save,'cadet-sable');
  const id='cadet-sable';
  const base=wardrobe.companionWardrobeBaseV21(triad.expeditionMemberAppearance(id));
  const style={...base,dreadStyleId:'braided',dreadTintId:'umber',
    armorTintId:'gunmetal',laserColorId:'violet',
    plateColorsV22:{chest:'#7A8F99',shoulder:'#72818F'},
    plateDetailsV23:{chest:{secondary:'#AA9988',accent:'#BBCCDD',finish:'matte'}}};
  assert.equal(save.companionResidence.wardrobesV21,undefined,
    'old saves do not silently create dress-up grants');
  refused(save,{type:'set-wardrobe',id,style,expectedStyle:null},'appearance-forge');
  save=refit(save,id);
  const old=JSON.stringify(save);
  refused(save,{type:'set-wardrobe',id,style,expectedStyle:null},'clan-archives');
  refused(save,{type:'set-wardrobe',id,style,expectedStyle:null},'launch-airlock');
  assert.equal(JSON.stringify(save),old,'wrong station is not a cosmetic grant');
  const marks=save.profile.clanMarks;
  save=perform(save,{type:'set-wardrobe',id,style,expectedStyle:null},'appearance-forge');
  assert.equal(save.profile.clanMarks,marks,'cosmetic palette cannot buy gear, rank or stats');
  assert.deepEqual(save.companionResidence.wardrobesV21,[{id,style}]);
  assert.equal(residence.inspectCompanionResidence(save.companionResidence,OWNER).status,'valid');
  assert.equal(wardrobe.companionWardrobeForV21(save.companionResidence,id).armorTintId,'gunmetal');
  const gameAppearance=wardrobe.companionWardrobeAppearanceV21(triad.expeditionMemberAppearance(id),style);
  assert.equal(gameAppearance.armorTintId,'gunmetal');
  assert.equal(gameAppearance.laserColorId,'violet');
  assert.equal(gameAppearance.piecesV146.chest.primary,'#7A8F99');
  assert.equal(gameAppearance.piecesV146.shoulder.primary,'#72818F');
  assert.equal(gameAppearance.piecesV146.chest.secondary,'#AA9988');
  assert.equal(gameAppearance.piecesV146.chest.accent,'#BBCCDD');
  assert.equal(gameAppearance.piecesV146.chest.finish,'matte');
  assert.equal(gameAppearance.bodyMorphId,triad.expeditionMemberAppearance(id).bodyMorphId);
  assert.equal(gameAppearance.biomaskId,triad.expeditionMemberAppearance(id).biomaskId);
  assert.deepEqual(triad.expeditionMemberLoadout(id),triad.expeditionMemberLoadout(id),
    'wardrobe never modifies equipment, drop rates or combat stats');
  assert.equal(triad.EXPEDITION_MEMBER_HEALTH[id],78);
  assert.equal(triad.EXPEDITION_MEMBER_ATTACK[id].damage,5);
  const savedAgain=perform(save,{type:'set-wardrobe',id,style,expectedStyle:style},'appearance-forge');
  assert.equal(savedAgain.companionResidence.revision,save.companionResidence.revision,'repeat confirmation is idempotent');
  const imported=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save,imported.failure);
  assert.deepEqual(imported.save.companionResidence.wardrobesV21,save.companionResidence.wardrobesV21,
    'color and dreads persist after full save export/import');
});

test('V21 wardrobe is individual and survives reserve; invalid colors, time, guests and duplicates are rejected',()=>{
  const styles=qa.load('app/game/systems/companionWardrobeV21.ts');
  let save=recruitTriad(travelled());
  save=pilot(save,'cadet-sable');save=refit(save,'cadet-sable');
  save=pilot(save,'cadet-cendre');save=refit(save,'cadet-cendre');
  const a={dreadStyleId:'braided',dreadTintId:'umber',armorTintId:'bronze',
    laserColorId:'cyan',plateColorsV22:{chest:'#678A90'},
    plateDetailsV23:{bracer:{secondary:'#AABBCC',finish:'polished'}}};
  const b={dreadStyleId:'veteran',dreadTintId:'ashen',armorTintId:'obsidian',
    laserColorId:'amber',plateColorsV22:{shoulder:'#435866'},
    plateDetailsV23:{shoulder:{accent:'#DDBBCC',finish:'matte'}}};
  save=perform(save,{type:'set-wardrobe',id:'cadet-sable',style:a,expectedStyle:null},'appearance-forge');
  save=perform(save,{type:'set-wardrobe',id:'cadet-cendre',style:b,expectedStyle:null},'appearance-forge');
  assert.deepEqual(save.companionResidence.wardrobesV21.map(x=>x.id).sort(),['cadet-cendre','cadet-sable']);
  assert.deepEqual(styles.companionWardrobeForV21(save.companionResidence,'cadet-sable'),a);
  assert.deepEqual(styles.companionWardrobeForV21(save.companionResidence,'cadet-cendre'),b);
  assert.equal(styles.isOriginalYautjaWardrobeEligibleV21('pred-jungle-pre1987'),false,
    'historical source likeness cannot be recolored as another hunter');
  assert.equal(styles.isOriginalYautjaWardrobeEligibleV21('phg-exalted-guest'),false);
  assert.equal(styles.isOriginalYautjaWardrobeEligibleV21('pred-jungle-memory'),true,
    'new independent heirs may choose their own clan palette');
  refused(save,{type:'set-wardrobe',id:'pred-jungle-pre1987',style:a,expectedStyle:null},'appearance-forge');
  refused(save,{type:'set-wardrobe',id:'cadet-sable',style:{...a,armorTintId:'neon'},expectedStyle:a},'appearance-forge');
  refused(save,{type:'set-wardrobe',id:'cadet-sable',style:{...a,secret:'free-elite'},expectedStyle:a},'appearance-forge');
  const actor=member(save,'cadet-sable');
  const inactive={...save,companionResidence:{...save.companionResidence,members:
    save.companionResidence.members.map(m=>m.id==='cadet-sable'?{...m,relation:'suspended'}:m)}};
  refused(inactive,{type:'set-wardrobe',id:'cadet-sable',style:b,expectedStyle:a},'appearance-forge');
  assert.equal(actor.relation,'active');
  // A stale tab that observed an empty wardrobe cannot overwrite a now
  // registered style, even when it sends a fresh global ledger revision.
  const snapshotBeforeStale=JSON.stringify(save);
  refused(save,{type:'set-wardrobe',id:'cadet-sable',style:b,expectedStyle:null},'appearance-forge');
  assert.equal(JSON.stringify(save),snapshotBeforeStale,'CAS rejects a stale expected palette');
  save=perform(save,{type:'reserve',id:'cadet-sable'},'launch-airlock');
  assert.deepEqual(styles.companionWardrobeForV21(save.companionResidence,'cadet-sable'),a,
    'a volunteer retains their own style after returning to reserve');
  refused(save,{type:'set-wardrobe',id:'cadet-sable',style:b,expectedStyle:a},'appearance-forge');
  const altered=clone(save);
  altered.companionResidence.wardrobesV21.push(clone(altered.companionResidence.wardrobesV21[0]));
  assert.equal(residence.inspectCompanionResidence(altered.companionResidence,OWNER).status,'invalid-save',
    'duplicate per-actor palettes may not be normalized into a single save right');
  for(const [field,value] of [['laserColorId','infinite'],['dreadStyleId','unknown'],['armorTintId','gold']]){
    const imp=clone(save);
    imp.companionResidence.wardrobesV21[0].style[field]=value;
    assert.equal(residence.inspectCompanionResidence(imp.companionResidence,OWNER).status,'invalid-save');
  }
  for(const alteredDetail of [{chest:{finish:'gold'}},{gauntlet:{accent:'#FFFFFF'}},
    {bracer:{secondary:'#ABC'}},{chest:{finish:'bone'}}]){
    const altered=clone(save);
    altered.companionResidence.wardrobesV21[0].style.plateDetailsV23=alteredDetail;
    assert.equal(residence.inspectCompanionResidence(altered.companionResidence,OWNER).status,'invalid-save',
      'V23 never mints a gold finish, biomask or nonexistent color zone');
  }
  for(const alteredDye of [{chest:'not-a-color'},{biomask:'#FFFFFF'},{chest:'#123'}]){
    const altered=clone(save);
    altered.companionResidence.wardrobesV21[0].style.plateColorsV22=alteredDye;
    assert.equal(residence.inspectCompanionResidence(altered.companionResidence,OWNER).status,'invalid-save',
      'invalid armor plate byte must invalidate the imported actor wardrobe');
  }
  assert.equal(residence.inspectCompanionResidence(save.companionResidence,OWNER).status,'valid');
});

function bracerSourceTrophyV24(id,quality='elite'){
  return {
    id,definitionId:'bracer-test-'+id,targetName:'Proie digne de la forge',
    targetKind:'beast',partId:'skull',condition:'pristine',quality,
    missionId:'jungle-vey',difficultyId:'hunter',score:85,claimedAt:OWNER,
    workshop:{completedActions:['clean','prepare'],bestScore:100,lastCompletedAt:OWNER},
  };
}
function materialForBracerV24(save,clanId,id,quality='elite'){
  const source={...save,trophies:[...save.trophies,bracerSourceTrophyV24(id,quality)]};
  const traded=trophyUsageV147.applyTrophyUsageV147(source,
    {kind:'exchange',trophyId:id,clanId,receive:'materials'},OWNER);
  assert.ok(traded,'trophy material trade must commit before forging');
  return traded;
}
const materialStockV24=(save,clanId)=>harvestV112.normalizeHarvestInventoryV112(
  save.inventory.harvestV112).archive.find(row=>
    row.speciesId===trophyUsageV147.EXCHANGE_MATERIAL_SPECIES_V147&&row.partId===clanId);

test('V24 bracer consumes three real clan materials only at the installed companion armory',()=>{
  let save=recruitTriad(travelled());
  save=pilot(save,'cadet-sable');
  save=refit(save,'cadet-sable');
  save=materialForBracerV24(save,'CL7','smith-a','flawless');
  assert.equal(materialStockV24(save,'CL7').count,5);
  const old=JSON.stringify(save);
  refused(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'appearance-forge');
  refused(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'clan-archives');
  refused(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL2'},'wall-armory');
  assert.equal(JSON.stringify(save),old,'non-forge actions have no cost');
  const marks=save.profile.clanMarks;
  const armorUnlocks=[...save.inventory.unlockedArmorIds],equipment=[...save.inventory.unlockedWeaponIds];
  save=perform(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  assert.equal(save.profile.clanMarks,marks,'raw materials replace a money price');
  assert.equal(materialStockV24(save,'CL7').count,2,'five real material units minus three spent');
  assert.equal(save.companionResidence.bracersV24.length,1);
  assert.deepEqual(save.companionResidence.bracersV24[0],{
    id:'acolyte-bracer:cadet-sable',memberId:'cadet-sable',clanId:'CL7',
    materialUnits:3,worn:true,
  });
  assert.equal(residence.inspectCompanionResidence(save.companionResidence,OWNER).status,'valid');
  const worn=bracers.acolyteBracerAppearanceV24(triad.expeditionMemberAppearance('cadet-sable'),
    save.companionResidence.bracersV24[0]);
  assert.equal(worn.piecesV146.bracer.accent,'#D6A272');
  assert.equal(worn.biomaskId,triad.expeditionMemberAppearance('cadet-sable').biomaskId);
  assert.equal(triad.EXPEDITION_MEMBER_HEALTH['cadet-sable'],78,'crafted cosmetics do not mint combat armor');
  assert.equal(triad.EXPEDITION_MEMBER_ATTACK['cadet-sable'].damage,5);
  assert.deepEqual(save.inventory.unlockedArmorIds,armorUnlocks,
    'bracer does not unlock a new armor class for the player');
  assert.deepEqual(save.inventory.unlockedWeaponIds,equipment,
    'clan material cannot mint a wristblade, cannon or other real weapon');
  const imported=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save,imported.failure);
  assert.deepEqual(imported.save.companionResidence.bracersV24,save.companionResidence.bracersV24,
    'source receipts must persist independently from cosmetic wardrobe');
});

test('V24 cannot forge from absent consent, uninstalled quarters, future inventory, repeat claim or film guest',()=>{
  let save=materialForBracerV24(travelled(),'CL7','smith-b','elite');
  refused(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  save=recruitTriad(save);
  save=pilot(save,'cadet-sable');
  refused(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  save=refit(save,'cadet-sable');
  const wrongOwner=action(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'});
  const foreign=residence.actCompanionResidence({...wrongOwner,ownerCreatedAt:'another-save'},context(save,'wall-armory'));
  assert.equal(foreign.accepted,false);
  const before=JSON.stringify(save);
  refused(save,{type:'forge-bracer',id:'pred-jungle-pre1987',clanId:'CL7'},'wall-armory');
  refused(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL15'},'wall-armory');
  const foreignInventory={...save,inventory:{...save.inventory,harvestV112:{version:99}}};
  refused(foreignInventory,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  assert.equal(JSON.stringify(save),before);
  save=perform(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  refused(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  assert.equal(save.companionResidence.bracersV24.length,1);
  assert.equal(materialStockV24(save,'CL7'),undefined);
  const corrupted=clone(save);
  corrupted.companionResidence.bracersV24[0].clanId='CL99';
  assert.equal(residence.inspectCompanionResidence(corrupted.companionResidence,OWNER).status,'invalid-save');
  const repeated=clone(save);
  repeated.companionResidence.bracersV24.push(clone(repeated.companionResidence.bracersV24[0]));
  assert.equal(residence.inspectCompanionResidence(repeated.companionResidence,OWNER).status,'invalid-save');
  const phantom=clone(save);
  phantom.companionResidence.contacts=phantom.companionResidence.contacts.filter(
    contact=>contact.id!=='cadet-sable');
  assert.equal(residence.inspectCompanionResidence(phantom.companionResidence,OWNER).status,'invalid-save',
    'a copied bracer cannot invent a recruitment contract absent from the source records');
});

test('V24 bracer is a single individual object, can be stored, re-equipped and kept on reserve',()=>{
  let save=recruitTriad(travelled());
  for(const id of ['cadet-sable','cadet-cendre']) {
    save=pilot(save,id);
    save=refit(save,id);
  }
  save=materialForBracerV24(save,'CL7','smith-c','elite');
  save=materialForBracerV24(save,'CL15','smith-d','elite');
  save=perform(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  save=perform(save,{type:'forge-bracer',id:'cadet-cendre',clanId:'CL15'},'wall-armory');
  assert.equal(save.companionResidence.bracersV24.length,2,'two paid objects, two owners');
  assert.equal(bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable').clanId,'CL7');
  assert.equal(bracers.acolyteBracerForV24(save.companionResidence,'cadet-cendre').clanId,'CL15');
  const owned=bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable');
  const original=triad.expeditionMemberAppearance('cadet-sable');
  const beforeRevision=save.companionResidence.revision;
  refused(save,{type:'set-bracer-worn',id:'cadet-sable',worn:false,expectedWorn:false},'wall-armory');
  assert.equal(save.companionResidence.revision,beforeRevision);
  save=perform(save,{type:'set-bracer-worn',id:'cadet-sable',worn:false,expectedWorn:true},'wall-armory');
  assert.equal(bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable').worn,false);
  assert.strictEqual(bracers.acolyteBracerAppearanceV24(original,
    bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable')),original);
  save=perform(save,{type:'set-bracer-worn',id:'cadet-sable',worn:true,expectedWorn:false},'wall-armory');
  assert.equal(bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable').worn,true);
  save=perform(save,{type:'reserve',id:'cadet-sable'},'launch-airlock');
  assert.equal(bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable').worn,true,
    'return to reserve does not delete the original bracer');
  refused(save,{type:'set-bracer-worn',id:'cadet-sable',worn:false,expectedWorn:true},'wall-armory');
  assert.equal(bracers.acolyteBracerForV24(save.companionResidence,'cadet-cendre').worn,true);
});

function v25HuntFromRealBoundMission(save,{health=78,status='extracted',wrongRun=false}={}){
  const memberId='cadet-sable',mateId='karhek';
  const plan={version:1,method:'ship',team:'triad',memberIds:[mateId,memberId]};
  const runId='v25-field-'+save.missionProgress['jungle-vey'].attempts;
  const alive=status==='extracted';
  const members=[{id:mateId,status:'extracted',health:triad.EXPEDITION_MEMBER_HEALTH[mateId],
    maxHealth:triad.EXPEDITION_MEMBER_HEALTH[mateId]},
    {id:memberId,status,health:alive?health:0,maxHealth:triad.EXPEDITION_MEMBER_HEALTH[memberId]}];
  const outcome={version:1,runId,plan,members,
    extracted:members.filter(x=>x.status==='extracted').map(x=>x.id),
    leftBehind:members.filter(x=>x.status==='left-behind').map(x=>x.id),
    injured:members.filter(x=>x.status==='extracted' && x.health<x.maxHealth).map(x=>x.id)};
  return newHunt(save,'jungle-vey',plan,{
    score:90,scans:3,insertionOutcome:outcome,
    ...(wrongRun?{testSessionRunIdOverride:runId+'-foreign'}:{}),
  });
}

test('V25 real mission return degrades one worn bracer; no fake menu or old-score degradation',()=>{
  let save=recruitTriad(travelled());
  save=pilot(save,'cadet-sable');
  save=refit(save,'cadet-sable');
  save=refit(save,'karhek');
  save=materialForBracerV24(save,'CL7','smith-real-v25','flawless');
  save=perform(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  const start=clone(save);
  assert.equal(bracers.acolyteBracerConditionV25(
    bracers.acolyteBracerForV24(start.companionResidence,'cadet-sable')),100);
  save=v25HuntFromRealBoundMission(save);
  const once=bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable');
  assert.equal(once.conditionV25,92,'full health return must wear exactly 8');
  assert.equal(once.lastWearV25.loss,8);
  assert.equal(once.lastWearV25.missionId,'jungle-vey');
  assert.deepEqual(save.inventory.harvestV112?.archive,start.inventory.harvestV112?.archive,
    'mission wear must not consume forge materials');
  const nativeReward=saves.applyMissionResult(start,rawResult('jungle-vey',{score:90,scans:3}));
  assert.equal(save.profile.clanMarks,nativeReward.profile.clanMarks,
    'ordinary campaign mission marks remain independent from bracer wear');
  const savedAgain=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(savedAgain.save,savedAgain.failure);
  assert.equal(savedAgain.save.companionResidence.bracersV24[0].conditionV25,92);
  save=v25HuntFromRealBoundMission(save,{health:61});
  const wounded=bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable');
  assert.equal(wounded.conditionV25,78,'injured but extracted hunter wears 14');
  assert.equal(wounded.lastWearV25.loss,14);
  assert.notEqual(wounded.lastWearV25.runId,once.lastWearV25.runId,
    'each real attempt has its own wear receipt');
  assert.equal(residence.inspectCompanionResidence(save.companionResidence,OWNER).status,'valid');
});

test('V25 repairs only at the same physical clan workshop and consumes one source material atomically',()=>{
  let save=recruitTriad(travelled());
  save=pilot(save,'cadet-sable');
  save=refit(save,'cadet-sable');
  save=refit(save,'karhek');
  save=materialForBracerV24(save,'CL7','smith-repair-v25','flawless');
  save=perform(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL7'},'wall-armory');
  save=v25HuntFromRealBoundMission(save,{health:60});
  assert.equal(materialStockV24(save,'CL7').count,2);
  assert.equal(bracers.acolyteBracerConditionV25(
    bracers.acolyteBracerForV24(save.companionResidence,'cadet-sable')),86);
  const before=JSON.stringify(save);
  refused(save,{type:'repair-bracer',id:'cadet-sable',expectedConditionV25:86},'appearance-forge');
  refused(save,{type:'repair-bracer',id:'cadet-sable',expectedConditionV25:86},'clan-archives');
  refused(save,{type:'repair-bracer',id:'cadet-sable',expectedConditionV25:85},'wall-armory');
  assert.equal(JSON.stringify(save),before,'refused repairs cannot debit materials');
  const marks=save.profile.clanMarks;
  save=perform(save,{type:'repair-bracer',id:'cadet-sable',expectedConditionV25:86},'wall-armory');
  assert.equal(materialStockV24(save,'CL7').count,1);
  assert.equal(save.profile.clanMarks,marks);
  assert.equal(save.companionResidence.bracersV24[0].conditionV25,100);
  assert.equal(save.companionResidence.bracersV24[0].clanId,'CL7');
  assert.equal(save.companionResidence.bracersV24[0].lastWearV25.loss,14,
    'repair must preserve the evidence of the preceding battle');
  refused(save,{type:'repair-bracer',id:'cadet-sable',expectedConditionV25:100},'wall-armory');
  assert.equal(materialStockV24(save,'CL7').count,1);
});

test('V25 an authentic runId mismatch or missing ally does not wear someone else\'s unique item',()=>{
  let save=recruitTriad(travelled());
  save=pilot(save,'cadet-sable');
  save=refit(save,'cadet-sable');
  save=refit(save,'karhek');
  save=materialForBracerV24(save,'CL15','smith-run-v25','elite');
  save=perform(save,{type:'forge-bracer',id:'cadet-sable',clanId:'CL15'},'wall-armory');
  const before=JSON.stringify(save.companionResidence.bracersV24);
  save=v25HuntFromRealBoundMission(save,{wrongRun:true});
  assert.equal(JSON.stringify(save.companionResidence.bracersV24),before);
  save=v25HuntFromRealBoundMission(save,{status:'left-behind'});
  assert.equal(JSON.stringify(save.companionResidence.bracersV24),before,
    'a missing hunter cannot have an imaginary equipped-bracer return');
});
