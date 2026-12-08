import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const bridge=qa.load("app/game/systems/companionLoyaltyMasteryBridgeV26.ts");
const loyalty=qa.load("app/game/systems/companionLoyaltyContractsV1.ts");
const residence=qa.load("app/game/systems/companionResidence.ts");
const saves=qa.load("app/game/save.ts");
const triad=qa.load("app/game/systems/planetInsertion.ts");
const docking=qa.load("app/game/systems/clanShipDocking.ts");
const personal=qa.load("app/game/systems/shipInterior25d.ts");
const simulation=qa.load("app/game/systems/huntInsertion.ts");
const worlds=qa.load("app/game/systems/worldBlueprints.ts");
const balance=qa.load("app/game/systems/companionCombatBalanceV251.ts");
const {MISSION_BY_ID,MISSIONS}=qa.load("app/game/data.ts");

const OWNER="2026-11-08T09:00:00.000Z";
const SHIP="classic-predator-spaceship";
const ID="cadet-sable";
const PLAN={version:1,method:"ship",team:"triad",memberIds:["karhek",ID]};
const HOST={kind:"personal",shipId:SHIP};
const clone=x=>JSON.parse(JSON.stringify(x));

function rawResult(missionId,values={}) {
  const mission=MISSION_BY_ID[missionId];
  return {missionId,difficultyId:"hunter",outcome:"success",score:90,scans:4,elapsedSeconds:240,
    completedObjectiveIds:mission.objectives.filter(item=>item.required||item.kind==="extract").map(item=>item.id),
    honorEvents:[],trophyQuality:"elite",
    trophyClaims:[{id:missionId+"-cooperation-proof",definitionId:mission.trophy.id,
      targetName:mission.targetName,targetKind:mission.targetKind,
      partId:mission.trophy.partId,condition:"pristine",quality:"elite"}],
    kills:3,secondWindUsed:false,completedAt:"2026-11-08T10:00:00.000Z",...values};
}
function atDock(save) {
  let state=docking.createClanShipDockingState(OWNER,SHIP);
  for(const type of ["approach","dock"]) {
    const changed=docking.actClanShipDocking(state,{type},{ownerCreatedAt:OWNER,personalShipId:SHIP});
    assert.equal(changed.accepted,true,changed.message);
    state=changed.state;
  }
  return {...save,clanShipDocking:state};
}
function fresh(){
  let save=saves.defaultSave(OWNER);
  save.profile.clanMarks=1200;
  save=atDock(save);
  for(const mission of MISSIONS)save=saves.applyMissionResult(save,rawResult(mission.id));
  let roster=save.expeditionRoster;
  for(const member of triad.TRIO_MEMBERS)roster=triad.recruitExpeditionMember(roster,OWNER,member.id);
  return {...save,expeditionRoster:roster};
}
function perform(save,command,roomId="clan-archives"){
  const pos=personal.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach;
  const before=JSON.stringify(save);
  const result=residence.actCompanionResidence({
    ...command,ownerCreatedAt:OWNER,expectedRevision:save.companionResidence?.revision??0,
  },{save,selectedShipId:SHIP,ownedShipIds:[SHIP,"wolf-ship"],
    active:true,site:"personal",
    observation:{site:"personal",roomId,x:pos.x,y:pos.y}});
  assert.equal(result.accepted,true,command.type+": "+result.message);
  assert.equal(JSON.stringify(save),before,"pure actions must not mutate a source save");
  const next=result.changed?{...save,companionResidence:result.state,
    profile:{...save.profile,clanMarks:result.clanMarks},
    ...(result.expeditionRoster?{expeditionRoster:result.expeditionRoster}:{})}:save;
  if(result.state) assert.equal(residence.inspectCompanionResidence(result.state,OWNER).status,"valid");
  return next;
}
function successfulHunt(save,missionId,insertion,values={}){
  const binding={ownerCreatedAt:OWNER,missionId,
    encounterRun:save.missionProgress[missionId].attempts,shipId:SHIP,insertion};
  const bound=residence.bindCompanionResidenceMission(save,binding);
  assert.equal(bound.accepted,true,bound.message);
  const before=bound.changed?{...save,companionResidence:bound.state}:save;
  const raw=rawResult(missionId,values);
  const after=saves.applyMissionResult(before,raw);
  const settled=residence.settleCompanionResidenceMission(before,after,raw,{
    ownerSaveCreatedAt:OWNER,missionId,encounterRun:binding.encounterRun,
    ...(raw.insertionOutcome?{runId:raw.insertionOutcome.runId}:{})
  });
  assert.equal(settled.accepted,true,settled.message);
  return settled.changed?{...after,companionResidence:settled.state}:after;
}
function recruitCadet(save){
  const def=residence.companionRecruitmentDefinition(ID);
  if(!save.companionResidence?.contacts.some(c=>c.id===ID))
    save=perform(save,{type:"discover"});
  save=perform(save,{type:"accept-contact",id:ID});
  save=successfulHunt(save,def.missionId,{version:1,method:"ship",team:"solo"},{
    score:Math.max(80,def.minimumScore),scans:Math.max(3,def.minimumScans)
  });
  for(const step of def.steps){
    const chosen=step.choices.find(choice=>choice.accepted);
    save=perform(save,{type:"prepare-contact",id:ID,stepId:step.id,choiceId:chosen.id},step.personalRoom);
  }
  return perform(save,{type:"recruit",id:ID});
}
function refit(save,id){
  save=perform(save,{type:"plan-refit",id,host:HOST});
  save=perform(save,{type:"fund-refit",id},"launch-airlock");
  return perform(save,{type:"complete-refit",id},"launch-airlock");
}
function ready(){
  let save=recruitCadet(fresh());
  save=refit(save,ID);
  save=refit(save,"karhek");
  return perform(save,{type:"begin-loyalty",id:ID});
}
function loyaltyHunt(save,chapter){
  const members=PLAN.memberIds.map(id=>({id,status:"extracted",
    health:triad.EXPEDITION_MEMBER_HEALTH[id],maxHealth:triad.EXPEDITION_MEMBER_HEALTH[id]}));
  const result={version:1,runId:"v26-loyalty-"+chapter.chapter,plan:PLAN,
    members,extracted:[...PLAN.memberIds],leftBehind:[],injured:[]};
  return successfulHunt(save,chapter.missionId,PLAN,{
    score:Math.max(88,chapter.requiredScore),
    scans:Math.max(4,chapter.requiredScans),insertionOutcome:result,
  });
}
function session(save,missionId="jungle-vey"){
  return {missionId,encounterRun:save.missionProgress[missionId].attempts};
}
function measured(save){
  return bridge.verifiedLoyaltyCombatForHuntV26(save,PLAN,SHIP,session(save));
}

test("V26 confirmed loyalty reading: 0/2/4/6, pending debrief, independent history and forged stage",()=>{
  const arc=loyalty.companionLoyaltyContractV1(ID);
  const receipts=arc.chapters.map((chapter,index)=>({
    questId:chapter.questId,missionId:chapter.missionId,encounterRun:index+2,
    score:90,scans:4,completedAt:"2026-11-08T10:00:00.000Z",
  }));
  function stage(chapters,status="active"){
    const pending=status==="awaiting-debrief";
    return {id:ID,chapterIndex:chapters,status,
      receipts:receipts.slice(0,chapters+(pending?1:0)),
      lastChoiceId:chapters===0?null:status==="pledged"?"pledged":
        status==="independent"?"independent":pending?null:"respect"};
  }
  assert.equal(bridge.loyaltyMasteryReadoutV26(stage(0)).damageCandidate,0);
  assert.equal(bridge.loyaltyMasteryReadoutV26(stage(1)).damageCandidate,0);
  assert.equal(bridge.loyaltyMasteryReadoutV26(stage(2)).damageCandidate,1);
  assert.equal(bridge.loyaltyMasteryReadoutV26(stage(3,"awaiting-debrief")).damageCandidate,1);
  assert.equal(bridge.loyaltyMasteryReadoutV26(stage(4)).damageCandidate,2);
  assert.equal(bridge.loyaltyMasteryReadoutV26(stage(5,"awaiting-debrief")).damageCandidate,2);
  const complete=bridge.loyaltyMasteryReadoutV26(stage(6,"pledged"));
  assert.deepEqual({bonus:complete.damageCandidate,pledged:complete.pledged,chapters:complete.confirmedChapters},
    {bonus:3,pledged:true,chapters:6});
  const autonomous=bridge.loyaltyMasteryReadoutV26(stage(6,"independent"));
  assert.equal(autonomous.damageCandidate,0);
  assert.equal(autonomous.confirmedChapters,6);
  assert.ok(autonomous.confirmedXp>0,"independent choice must not erase already-earned XP history");
  assert.equal(bridge.loyaltyMasteryReadoutV26({...stage(3),receipts:[]}).damageCandidate,0);
  assert.equal(bridge.loyaltyMasteryReadoutV26({...stage(6,"pledged"),lastChoiceId:"respect"}).pledged,false);
});

test("V26 uses true recruitment, six hunts, six archive choices and one unique squad resident",()=>{
  let save=ready();
  assert.equal(measured(save).members.length,0);
  const chapters=loyalty.companionLoyaltyContractV1(ID).chapters;
  for(const [index,chapter] of chapters.entries()){
    save=loyaltyHunt(save,chapter);
    const pending=save.companionResidence.loyalty.find(a=>a.id===ID);
    assert.equal(pending.status,"awaiting-debrief");
    assert.equal(pending.chapterIndex,index);
    assert.equal(bridge.loyaltyMasteryReadoutV26(pending).confirmedChapters,index);
    const beforeDebrief=measured(save);
    assert.equal(beforeDebrief.members[0]?.damageCandidate??0,index<2?0:index<4?1:2,
      "newly completed hunt does not award mastery until real personal debrief");
    const chosen=chapter.choiceOptions.find(c=>c.accepted &&
      (index===5 ? c.ending==="pledged":c.ending===null))??chapter.choiceOptions[0];
    save=perform(save,{type:"loyalty-respond",id:ID,choiceId:chosen.id});
    const result=measured(save);
    const expected=index<1?0:index<3?1:index<5?2:3;
    assert.equal(result.members[0]?.damageCandidate??0,expected,"chapter "+(index+1));
    if(expected){
      assert.deepEqual(result.members.map(p=>p.id),[ID]);
      assert.equal(result.members[0].confirmedChapters,index+1);
      const old=JSON.stringify(save);
      assert.deepEqual(result,measured(save));
      assert.equal(JSON.stringify(save),old,"no cloned XP, state mutation or extra companion");
    }
  }
  assert.equal(save.companionResidence.loyalty.find(a=>a.id===ID).status,"pledged");
  assert.deepEqual(measured(save).pledgedIds,[ID]);
  const imported=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save,imported.failure);
  assert.equal(measured(imported.save).members[0].damageCandidate,3);
  assert.deepEqual(measured(imported.save).fieldRecords.map(row=>row.id).sort(),
    [ID,"karhek"].sort(),"verified V22 field mastery must belong to real selected squad members");
  assert.equal(measured(imported.save).pledgedIds.length,1);
  const invalidPlan={version:1,method:"ship",team:"solo"};
  assert.equal(bridge.verifiedLoyaltyCombatForHuntV26(save,invalidPlan,SHIP,session(save)).members.length,0);
  assert.equal(bridge.verifiedLoyaltyCombatForHuntV26(save,PLAN,"wolf-ship",session(save)).members.length,0);
  assert.equal(bridge.verifiedLoyaltyCombatForHuntV26(save,PLAN,SHIP,
    {...session(save),encounterRun:-1}).members.length,0);

  const corrupt=clone(save);corrupt.companionResidence.loyalty[0].receipts.pop();
  assert.equal(measured(corrupt).members.length,0,"copied or truncated XP cannot mint ability");
  const foreign=clone(save);foreign.createdAt="2030-01-01T00:00:00.000Z";
  assert.equal(measured(foreign).members.length,0,"different save owner has no rights");
  const wounded=clone(save);wounded.expeditionRoster.members.find(m=>m.id===ID).availability="recovering";
  assert.equal(measured(wounded).members.length,0);
  const suspended=clone(save);suspended.companionResidence.members.find(m=>m.id===ID).relation="suspended";
  assert.equal(measured(suspended).members.length,0);
  const independent=clone(save);const arc=independent.companionResidence.loyalty.find(a=>a.id===ID);
  arc.status="independent";arc.lastChoiceId="independent";
  assert.equal(measured(independent).members.length,0);
  const mismatchedMission=clone(save);
  mismatchedMission.missionProgress[chapters[0].missionId].status="available";
  assert.equal(measured(mismatchedMission).members.length,0);
});

test("V26 latest gameplay strike combines V22 field + V26 loyalty without stacking twice",()=>{
  const world=worlds.worldBlueprintFor("jungle-vey");
  const open={...world,platforms:[],hazards:[],covers:[],climbables:[]};
  const insertion=simulation.createHuntInsertion(PLAN,"mastery-bridge-v26",open);
  const cadet=insertion.companions.find(x=>x.id===ID);
  Object.assign(cadet,{x:300,y:open.floorY-cadet.height,order:"hold",attackCooldown:0});
  const first=insertion.companions.find(x=>x.id==="karhek");
  first.x=1500;first.order="hold";
  // The threatened leader stands behind the cadet, outside the actual swing lane.
  const player={x:180,y:open.floorY-112,width:64,height:112,facing:1,grounded:true};
  const enemy={id:"attacker",x:370,y:open.floorY-112,width:64,height:112,
    active:true,alive:true,boss:false,pendingAttackId:"telegraph",pendingAttackTargetId:"hunter"};
  const base={delta:0,elapsed:1,world:open,player,enemies:[enemy],extracting:false};
  const ordinary=simulation.stepHuntCompanions(insertion,base).find(x=>x.memberId===ID);
  assert.ok(ordinary,"must be a real threatened enemy inside the escort's melee range");
  cadet.attackCooldown=0;
  const equipped=simulation.stepHuntCompanions(insertion,{
    ...base,
    masteryCombatV22:{[ID]:{damageBonus:4,attackCooldownMultiplier:.94}},
    cooperationDamageBonusV23:new Map([[ID,3]]),
    loyaltyPledgedIds:new Set([ID]),
  }).find(x=>x.memberId===ID);
  assert.equal(equipped.damage,ordinary.damage+6,"earned max +4, pledge +2, no duplicate +3");
  assert.equal(cadet.maxHealth,triad.EXPEDITION_MEMBER_HEALTH[ID],
    "checkpoint health bounds must remain unchanged");
  assert.equal(balance.combineCompanionCombatBonusesV251({
    fieldMasteryDamage:4,loyaltyMasteryDamage:3,pledged:true,
  }).total,6);
});

test("V26 uses a single trusted GameClient projection and freezes both tracks at HuntCanvas start",()=>{
  const game=readFileSync(new URL("../app/game/GameClient.tsx",import.meta.url),"utf8");
  const canvas=readFileSync(new URL("../app/game/HuntCanvas.tsx",import.meta.url),"utf8");
  const quarters=readFileSync(new URL("../app/game/CompanionResidencePanel.tsx",import.meta.url),"utf8");
  assert.match(game,/loyaltyCombatV26=\{verifiedLoyaltyCombatForHuntV26\(/);
  assert.doesNotMatch(game,/companionMasteryV22=\{activeMissionSave/,
    "GameClient must not pass raw V22 records outside the verified preflight");
  assert.match(canvas,/preflightFieldRecordsV26/);
  assert.match(canvas,/frozenLoyaltyMasteryV26/);
  assert.match(canvas,/cooperationDamageBonusV23/);
  assert.match(canvas,/frozenMasteryCombatV22/);
  assert.match(canvas,/combineCompanionCombatBonusesV251/);
  assert.match(quarters,/data-companion-loyalty-mastery-v26/);
  assert.ok(!game.includes("loyaltyPledgedIds={activeMissionSave.companionResidence?.loyalty"),
    "no raw status filter should bypass the mission-bound verified projection");
});


test("V26 resumed mission uses its own live lease; a stale mission cannot borrow the earned bonus",()=>{
  let save=ready();
  const firstTwo=loyalty.companionLoyaltyContractV1(ID).chapters.slice(0,2);
  for(const chapter of firstTwo){
    save=loyaltyHunt(save,chapter);
    const chosen=chapter.choiceOptions.find(option=>option.accepted && option.ending===null)??chapter.choiceOptions[0];
    save=perform(save,{type:"loyalty-respond",id:ID,choiceId:chosen.id});
  }
  assert.equal(measured(save).members[0]?.damageCandidate,1);
  const missionId="ice-cryostalker";
  const encounterRun=save.missionProgress[missionId].attempts;
  const bound=residence.bindCompanionResidenceMission(save,{
    ownerCreatedAt:OWNER,missionId,encounterRun,shipId:SHIP,insertion:PLAN,
  });
  assert.equal(bound.accepted,true,bound.message);
  assert.equal(bound.changed,true,"new field lease must be recorded for this squad");
  const active={...save,companionResidence:bound.state};
  assert.equal(residence.inspectCompanionResidence(active.companionResidence,OWNER).status,"valid");
  assert.equal(bridge.verifiedLoyaltyCombatForHuntV26(active,PLAN,SHIP,{missionId,encounterRun})
    .members[0]?.damageCandidate,1,
    "resuming this exact mission retains its earned mastery");
  assert.equal(bridge.verifiedLoyaltyCombatForHuntV26(active,PLAN,SHIP,
    {missionId:"jungle-vey",encounterRun:active.missionProgress["jungle-vey"].attempts}).members.length,0,
    "a different mission cannot steal the live deployment");
  assert.equal(bridge.verifiedLoyaltyCombatForHuntV26(active,PLAN,SHIP).members.length,0,
    "an active deployment without matching mission evidence is withheld");
});

test("V26 invalid, duplicated or future-version loyalty receipts cannot create a pledge or combat candidate",()=>{
  let save=ready();
  for(const chapter of loyalty.companionLoyaltyContractV1(ID).chapters){
    save=loyaltyHunt(save,chapter);
    const selected=chapter.choiceOptions.find(option=>option.accepted&&
      (chapter.chapter===6?option.ending==="pledged":option.ending===null))??chapter.choiceOptions[0];
    save=perform(save,{type:"loyalty-respond",id:ID,choiceId:selected.id});
  }
  const duplicated=clone(save);
  duplicated.companionResidence.loyalty[0].receipts[1]=
    {...duplicated.companionResidence.loyalty[0].receipts[0]};
  assert.equal(measured(duplicated).members.length,0,
    "serializing copied proofs does not validate repeated hunt receipts");
  const futuristic=clone(save);
  futuristic.companionResidence.version=999;
  assert.equal(measured(futuristic).members.length,0,
    "future saves fail closed and remain untouched");
  const wrongPledge=clone(save);
  wrongPledge.companionResidence.loyalty[0].status="pledged";
  wrongPledge.companionResidence.loyalty[0].lastChoiceId="independent";
  assert.equal(measured(wrongPledge).members.length,0);
});


test("V26 legitimate V22 field mastery works even if no personal loyalty story exists",()=>{
  let save=recruitCadet(fresh());
  save=refit(save,ID);
  save=refit(save,"karhek");
  assert.equal(save.companionResidence.loyalty,undefined);
  const members=PLAN.memberIds.map(id=>({id,status:"extracted",
    health:triad.EXPEDITION_MEMBER_HEALTH[id],maxHealth:triad.EXPEDITION_MEMBER_HEALTH[id]}));
  const result={version:1,runId:"v26-field-only",plan:PLAN,members,
    extracted:[...PLAN.memberIds],leftBehind:[],injured:[]};
  save=successfulHunt(save,"jungle-vey",PLAN,{insertionOutcome:result});
  const projection=measured(save);
  assert.equal(projection.members.length,0,
    "V22 terrain hunts do not retroactively grant a personal loyalty pact");
  assert.deepEqual(projection.fieldRecords.map(row=>row.id).sort(),[ID,"karhek"].sort());
  assert.equal(projection.pledgedIds.length,0);
  const saved=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(saved.save,saved.failure);
  assert.deepEqual(measured(saved.save).fieldRecords.map(row=>row.id).sort(),[ID,"karhek"].sort());
  const manipulated=clone(save);
  manipulated.companionResidence.masteryV22.find(row=>row.id===ID).receipts[0].score=101;
  assert.equal(measured(manipulated).fieldRecords.length,0,
    "fake field XP above valid scores cannot grant damage");
  const relocated=clone(save);
  relocated.expeditionRoster.members.find(row=>row.id===ID).assignedShipId="wolf-ship";
  assert.equal(measured(relocated).fieldRecords.length,0,
    "an actual physical hull assignment still governs both mastery tracks");
});
