import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78();
const rules=qa.load('app/game/systems/dekClanAllianceV1.ts');
const ops=qa.load('app/game/systems/clanShipOperations.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const saveApi=qa.load('app/game/save.ts');
const {MISSION_BY_ID,MISSIONS}=qa.load('app/game/data.ts');
const OWNER='2026-11-05T12:00:00.000Z';
const makeSave=()=>saveApi.defaultSave(OWNER);
function future(save,seq=220){
 const state=routes.createSpaceRoutesV159(OWNER),r=routes.SPACE_ROUTES_V159[0];
 return {...save,spaceRoutesV159:{...state,tripSequence:seq,
   currentSystemId:r.systems[1],location:{kind:'system',systemId:r.systems[1]},
   arrivals:[{tripId:'voyage-v159-'+seq,routeId:r.id,fromSystemId:r.systems[0],
    toSystemId:r.systems[1],legs:r.legs}]}};
}
function result(missionId){
 const m=MISSION_BY_ID[missionId];
 return {missionId,difficultyId:'hunter',outcome:'success',score:88,scans:4,elapsedSeconds:240,
   completedObjectiveIds:m.objectives.filter(o=>o.required||o.kind==='extract').map(o=>o.id),
   honorEvents:[],trophyQuality:'elite',
   trophyClaims:[{id:missionId+'-dek-test',definitionId:m.trophy.id,targetName:m.targetName,
     targetKind:m.targetKind,partId:m.trophy.partId,condition:'pristine',quality:'elite'}],
   kills:3,secondWindUsed:false,completedAt:'2026-11-05T14:00:00.000Z'};
}
function completed(){
 let save=makeSave();
 for(const m of MISSIONS)save=saveApi.applyMissionResult(save,result(m.id));
 return save;
}
function applyOps(state,action,save,room='conseil'){
 const out=ops.actClanShipOperations(state,{...action,expectedRevision:state.revision},
 {ownerCreatedAt:OWNER,docking:{ownerCreatedAt:OWNER,status:'aboard',roomId:room},campaign:save});
 assert.equal(out.accepted,true,JSON.stringify({type:action.type,reason:out.reason,message:out.message}));
 assert.equal(ops.inspectClanShipOperations(out.state,OWNER).status,'valid');
 return out.state;
}
function circle(){
 let state=ops.createClanShipOperations(OWNER),save=makeSave();
 for(const step of ops.CLAN_SHIP_ONBOARDING_STEPS)
   state=applyOps(state,{type:'onboard-step',stepId:step.id},save,step.roomId);
 state=applyOps(state,{type:'accept-mandate'},save);
 for(const id of ['ship-seal-check','ship-armory-audit','ship-triage-route','ship-training-circuit']){
   state=applyOps(state,{type:'accept-contract',contractId:id},save);
   for(const step of ops.clanShipContract(id).steps)
     state=applyOps(state,{type:'interior-step',stepId:step.id},save,step.roomId);
 }
 for(const [id,missionId] of [['field-jungle-survey','jungle-vey'],['field-ice-route','ice-cryostalker']]){
   state=applyOps(state,{type:'accept-contract',contractId:id},save);
   const encounterRun=save.missionProgress[missionId].attempts;
   const bound=ops.bindClanShipMission(state,{ownerCreatedAt:OWNER,missionId,encounterRun,expectedRevision:state.revision});
   assert.ok(bound.accepted,bound.message);state=bound.state;
   const raw=result(missionId),next=saveApi.applyMissionResult(save,raw);
   const settled=ops.settleClanShipMission(state,save,next,raw,{ownerSaveCreatedAt:OWNER,missionId,encounterRun});
   assert.ok(settled.accepted,settled.message);
   state=settled.state;save=next;
 }
 for(const npc of ops.CLAN_SHIP_RECRUITS)
   state=applyOps(state,{type:'recruit',npcId:npc.id},save,npc.roomId);
 state=applyOps(state,{type:'accept-contract',contractId:'space-screening'},save);
 for(const type of ['scan','manoeuvre','brace','brace','extract'])
   state=applyOps(state,{type:'space-command',command:{type,expectedTurn:state.spaceEncounter.turn}},save);
 state=applyOps(state,{type:'confirm-circle'},save);
 assert.equal(state.circleConfirmed,true);
 return {state,save};
}

test('Dek clan only opens in the future mainline, not from Warp, browser time or catalogue',()=>{
 const save=completed(),before=JSON.stringify(save);
 const early=rules.dekClanAllianceAccessV1(save,null,'contact');
 assert.equal(early.allowed,false);
 assert.equal(rules.dekClanAllianceAccessV1(future(save,219),null,'contact').allowed,false);
 assert.equal(rules.dekClanAllianceAccessV1(future(save,220),null,'contact').allowed,true);
 assert.equal(rules.dekClanAllianceAccessV1({...future(save,220),
   justice:{...save.justice,declaration:'bad-blood'}},null,'contact').allowed,false);
 assert.equal(JSON.stringify(save),before);
 assert.equal(rules.DEK_ALLIANCE_V1.minimumProposedYear,2400,'game year is proposal not a canon Badlands date');
 assert.deepEqual([...rules.DEK_ALLIANCE_V1.actorIds],['dek','thia','bud']);
});

test('three true council commands need two new mission completions and keep Dek, Thia and Bud independent',()=>{
 let {state,save}=circle();
 save=future(saveApi.normalizeSave({...save,clanShipOperations:state}),220);
 const originalCrew=state.recruitedNpcIds.length;
 const open=()=>ops.actClanShipOperations(state,{type:'dek-clan-alliance',order:'contact',expectedRevision:state.revision},
   {ownerCreatedAt:OWNER,docking:{ownerCreatedAt:OWNER,status:'aboard',roomId:'conseil'},campaign:save});
 const baseline=JSON.stringify(save),first=open();
 assert.equal(first.accepted,true,first.message);state=first.state;
 assert.equal(JSON.stringify(save),baseline,'pure reducer does not mutate live campaign');
 assert.equal(state.dekAllianceV1.stage,'contacted');
 assert.equal(ops.inspectClanShipOperations(state,OWNER).status,'valid');
 const denied=ops.actClanShipOperations(state,{type:'dek-clan-alliance',order:'first-proof',expectedRevision:state.revision},
   {ownerCreatedAt:OWNER,docking:{ownerCreatedAt:OWNER,status:'aboard',roomId:'conseil'},campaign:save});
 assert.equal(denied.accepted,false);
 save=saveApi.applyMissionResult(save,result('fungal-hivemind'));
 state=applyOps(state,{type:'dek-clan-alliance',order:'first-proof'},save);
 assert.equal(state.dekAllianceV1.stage,'first-proof');
 assert.equal(ops.evaluateClanShipOperationsCampaign(state,save).allowed,true);
 save=saveApi.applyMissionResult(save,result('ocean-leviathan'));
 state=applyOps(state,{type:'dek-clan-alliance',order:'pledge'},save);
 assert.equal(state.dekAllianceV1.stage,'pledged');
 assert.equal(state.recruitedNpcIds.length,originalCrew);
 assert.equal(ops.evaluateClanShipOperationsCampaign(state,save).allowed,true);
 assert.equal(ops.inspectClanShipOperations(state,OWNER).status,'valid');
 const second=ops.actClanShipOperations(state,{type:'dek-clan-alliance',order:'pledge',expectedRevision:state.revision},
   {ownerCreatedAt:OWNER,docking:{ownerCreatedAt:OWNER,status:'aboard',roomId:'conseil'},campaign:save});
 assert.equal(second.accepted,false,'same clan pact cannot be doubled');
 const loaded=saveApi.parseSaveImport(saveApi.exportSave({...save,clanShipOperations:state}));
 assert.ok(loaded.save,loaded.failure);
 assert.equal(loaded.save.clanShipOperations.dekAllianceV1.stage,'pledged');
});

