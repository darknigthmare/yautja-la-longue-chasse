import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const coop = qa.load("app/game/systems/companionCooperationCombatV23.ts");
const math = qa.load("app/game/systems/companionCooperationMathV23.ts");
const loyalty = qa.load("app/game/systems/companionLoyaltyContractsV1.ts");
const residence = qa.load("app/game/systems/companionResidence.ts");
const saves = qa.load("app/game/save.ts");
const triad = qa.load("app/game/systems/planetInsertion.ts");
const docking = qa.load("app/game/systems/clanShipDocking.ts");
const personal = qa.load("app/game/systems/shipInterior25d.ts");
const hunt = qa.load("app/game/systems/huntInsertion.ts");
const worlds = qa.load("app/game/systems/worldBlueprints.ts");
const { MISSION_BY_ID, MISSIONS } = qa.load("app/game/data.ts");
const OWNER = "2026-11-08T09:00:00.000Z";
const SHIP = "classic-predator-spaceship";
const ID = "cadet-sable";
const HOST = {kind: "personal", shipId: SHIP};
const PLAN = {version:1, method:"ship", team:"triad", memberIds:["karhek",ID]};
const clone = obj => JSON.parse(JSON.stringify(obj));

function rawResult(missionId, values = {}) {
  const mission = MISSION_BY_ID[missionId];
  return { missionId, difficultyId:"hunter", outcome:"success", score:90, scans:4,
    elapsedSeconds:240,
    completedObjectiveIds:mission.objectives.filter(item => item.required || item.kind==="extract").map(item => item.id),
    honorEvents:[], trophyQuality:"elite",
    trophyClaims:[{ id:missionId+"-v23-proof",definitionId:mission.trophy.id,
      targetName:mission.targetName,targetKind:mission.targetKind,
      partId:mission.trophy.partId,condition:"pristine",quality:"elite" }],
    kills:3,secondWindUsed:false,completedAt:"2026-11-08T10:00:00.000Z",...values };
}
function fresh() {
  let save = saves.defaultSave(OWNER);
  save.profile.clanMarks = 1200;
  let dock = docking.createClanShipDockingState(OWNER, SHIP);
  for(const type of ["approach","dock"]){
    const changed = docking.actClanShipDocking(dock,{type},{ownerCreatedAt:OWNER,personalShipId:SHIP});
    assert.equal(changed.accepted,true,changed.message);
    dock = changed.state;
  }
  save = {...save, clanShipDocking:dock};
  for(const mission of MISSIONS)save=saves.applyMissionResult(save,rawResult(mission.id));
  let roster=save.expeditionRoster;
  for(const member of triad.TRIO_MEMBERS)roster=triad.recruitExpeditionMember(roster,OWNER,member.id);
  return {...save, expeditionRoster:roster};
}
function perform(save, command, roomId="clan-archives"){
  const where=personal.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach;
  const before=JSON.stringify(save);
  const result=residence.actCompanionResidence({
    ...command, ownerCreatedAt:OWNER,
    expectedRevision:save.companionResidence?.revision??0,
  },{save,selectedShipId:SHIP,ownedShipIds:[SHIP],active:true,site:"personal",
      observation:{site:"personal",roomId,x:where.x,y:where.y}});
  assert.equal(result.accepted,true,command.type+": "+result.message);
  assert.equal(JSON.stringify(save),before,"pure action may not mutate original");
  const next=result.changed?{...save,companionResidence:result.state,
    profile:{...save.profile,clanMarks:result.clanMarks},
    ...(result.expeditionRoster?{expeditionRoster:result.expeditionRoster}:{})}:save;
  if(result.state) assert.equal(residence.inspectCompanionResidence(result.state,OWNER).status,"valid");
  return next;
}
function pilot(save){
  const definition=residence.companionRecruitmentDefinition(ID);
  if(!save.companionResidence?.contacts.some(c=>c.id===ID)) save=perform(save,{type:"discover"});
  save=perform(save,{type:"accept-contact",id:ID});
  save=huntOne(save,definition.missionId,{version:1,method:"ship",team:"solo"},{
    score:Math.max(80,definition.minimumScore),scans:Math.max(3,definition.minimumScans)});
  for(const step of definition.steps)
    save=perform(save,{type:"prepare-contact",id:ID,stepId:step.id,choiceId:step.choices.find(c=>c.accepted).id},step.personalRoom);
  return perform(save,{type:"recruit",id:ID});
}
function huntOne(save,missionId,insertion,values={}){
  const binding={ownerCreatedAt:OWNER,missionId,encounterRun:save.missionProgress[missionId].attempts,shipId:SHIP,insertion};
  const bound=residence.bindCompanionResidenceMission(save,binding);
  assert.equal(bound.accepted,true,bound.message);
  const before=bound.changed?{...save,companionResidence:bound.state}:save;
  const raw=rawResult(missionId,values);
  const progressed=saves.applyMissionResult(before,raw);
  const settled=residence.settleCompanionResidenceMission(before,progressed,raw,{
    ownerSaveCreatedAt:OWNER,missionId,encounterRun:binding.encounterRun,
    ...(raw.insertionOutcome?{runId:raw.insertionOutcome.runId}:{})
  });
  assert.equal(settled.accepted,true,settled.message);
  return settled.changed?{...progressed,companionResidence:settled.state}:progressed;
}
function completedPersonalHunt(save, chapter){
  const members=PLAN.memberIds.map(id=>({id,status:"extracted",health:triad.EXPEDITION_MEMBER_HEALTH[id],
    maxHealth:triad.EXPEDITION_MEMBER_HEALTH[id]}));
  const result={version:1,runId:"v23-hunt-"+chapter.chapter,plan:PLAN,members,
    extracted:[...PLAN.memberIds],leftBehind:[],injured:[]};
  return huntOne(save,chapter.missionId,PLAN,{score:Math.max(chapter.requiredScore,88),
    scans:Math.max(chapter.requiredScans,4),insertionOutcome:result});
}
function prepped() {
  let save=pilot(fresh());
  for(const id of [ID,"karhek"]){
    save=perform(save,{type:"plan-refit",id,host:HOST});
    save=perform(save,{type:"fund-refit",id},"launch-airlock");
    save=perform(save,{type:"complete-refit",id},"launch-airlock");
  }
  save=perform(save,{type:"begin-loyalty",id:ID});
  return save;
}

test("V23 XP-to-damage thresholds are capped, independently earned and awaiting debrief does not count",()=>{
  const arc=loyalty.companionLoyaltyContractV1(ID);
  const receipts=arc.chapters.map((chapter,index)=>({
    questId:chapter.questId,missionId:chapter.missionId,encounterRun:index+2,
    score:90,scans:4,completedAt:"2026-11-08T10:00:00.000Z",
  }));
  function stage(chapters,status="active",pending=false){
    return {id:ID,chapterIndex:chapters,status,receipts:receipts.slice(0,chapters+(pending?1:0)),
      lastChoiceId:chapters===0?null:"respect"};
  }
  assert.equal(coop.confirmedCooperationMasteryV23(stage(0)).bonusDamage,0);
  assert.equal(coop.confirmedCooperationMasteryV23(stage(1)).bonusDamage,0);
  assert.equal(coop.confirmedCooperationMasteryV23(stage(2)).bonusDamage,1);
  assert.equal(coop.confirmedCooperationMasteryV23(stage(3,"awaiting-debrief",true)).bonusDamage,1);
  assert.equal(coop.confirmedCooperationMasteryV23(stage(4)).bonusDamage,2);
  assert.equal(coop.confirmedCooperationMasteryV23(stage(5,"awaiting-debrief",true)).bonusDamage,2);
  assert.equal(coop.confirmedCooperationMasteryV23(stage(6,"pledged")).bonusDamage,3);
  assert.equal(coop.confirmedCooperationMasteryV23(stage(6,"independent")).bonusDamage,0);
  for(const bad of [-1,0.3,4,50,NaN,Infinity,"3",null,undefined])
    assert.equal(math.normalizeCooperationBonusV23(bad),0);
  assert.equal(math.normalizeCooperationBonusV23(3),3);
});

test("V23 actual cadet recruitment, 6 campaign field receipts, import and 8 prerequisite gates",()=>{
  let save=prepped();
  assert.equal(coop.companionCooperationForHuntV23(save,PLAN,SHIP).length,0,"no earned mastery");
  const chapters=loyalty.companionLoyaltyContractV1(ID).chapters;
  for(const [index,chapter] of chapters.entries()){
    save=completedPersonalHunt(save,chapter);
    const pending=save.companionResidence.loyalty.find(a=>a.id===ID);
    assert.equal(pending.status,"awaiting-debrief");
    assert.equal(pending.chapterIndex,index);
    const before=coop.confirmedCooperationMasteryV23(pending);
    assert.equal(before.confirmedChapters,index,"awaiting-debrief does not mint a bonus");
    const choice=chapter.choiceOptions.find(option => option.accepted &&
      (index===5 ? option.ending==="pledged" : option.ending===null)) ?? chapter.choiceOptions[0];
    save=perform(save,{type:"loyalty-respond",id:ID,choiceId:choice.id});
    const mastery=coop.companionCooperationForHuntV23(save,PLAN,SHIP);
    const expected=index<1?0:index<3?1:index<5?2:3;
    assert.equal(mastery[0]?.bonusDamage??0,expected,"chapter "+(index+1));
    if(expected){
      assert.equal(mastery.length,1,"only the actual experienced team member");
      assert.equal(mastery[0].includesPledgeBonus,false);
      assert.equal(mastery[0].confirmedChapters,index+1);
      const old=JSON.stringify(save);
      assert.deepEqual(coop.companionCooperationForHuntV23(save,PLAN,SHIP),mastery);
      assert.equal(JSON.stringify(save),old,"read-only, repeat safe");
    }
  }
  assert.equal(save.companionResidence.loyalty[0].status,"pledged");
  const archived=saves.parseSaveImport(saves.exportSave(save));
  assert.ok(archived.save,archived.failure);
  assert.equal(coop.companionCooperationForHuntV23(archived.save,PLAN,SHIP)[0].bonusDamage,3);
  assert.equal(coop.companionCooperationForHuntV23(save,{...PLAN,team:"solo",memberIds:undefined},SHIP).length,0);
  assert.equal(coop.companionCooperationForHuntV23(save,PLAN,"wolf-ship").length,0);
  const wrongOwner=clone(save);wrongOwner.createdAt="2030-01-01T00:00:00.000Z";
  assert.deepEqual(coop.companionCooperationForHuntV23(wrongOwner,PLAN,SHIP),[]);
  const wrongMission=clone(save);wrongMission.missionProgress[chapters[0].missionId].status="available";
  assert.deepEqual(coop.companionCooperationForHuntV23(wrongMission,PLAN,SHIP),[]);
  const copy=clone(save); copy.companionResidence.loyalty[0].receipts.pop();
  assert.deepEqual(coop.companionCooperationForHuntV23(copy,PLAN,SHIP),[]);
  const offboard=clone(save);offboard.companionResidence.members.find(m=>m.id===ID).relation="suspended";
  assert.deepEqual(coop.companionCooperationForHuntV23(offboard,PLAN,SHIP),[]);
  const recovering=clone(save);recovering.expeditionRoster.members.find(m=>m.id===ID).availability="recovering";
  assert.deepEqual(coop.companionCooperationForHuntV23(recovering,PLAN,SHIP),[]);
  const independent=clone(save); independent.companionResidence.loyalty[0].status="independent";
  independent.companionResidence.loyalty[0].lastChoiceId="independent";
  assert.deepEqual(coop.companionCooperationForHuntV23(independent,PLAN,SHIP),[]);
});

test("V23 real battlefield strike receives bounded mastery and preserves existing pledge without changing health",()=>{
  const world=worlds.worldBlueprintFor("jungle-vey");
  const open={...world,platforms:[],hazards:[],covers:[],climbables:[]};
  const state=hunt.createHuntInsertion(PLAN,"mastery-v23",open);
  const cadet=state.companions.find(x=>x.id===ID);
  Object.assign(cadet,{x:300,y:open.floorY-cadet.height,order:"hold",attackCooldown:0});
  const first=state.companions.find(x=>x.id==="karhek");
  first.x=1500;first.order="hold";
  const player={x:390,y:open.floorY-112,width:64,height:112,facing:1,grounded:true};
  const enemy={id:"assailant",x:370,y:open.floorY-112,width:64,height:112,active:true,alive:true,boss:false,
    pendingAttackId:"attack-1",pendingAttackTargetId:"hunter"};
  const guarded={delta:0,elapsed:1,world:open,player,enemies:[enemy],extracting:false};
  assert.equal(hunt.evaluateCompanionMeleeV27(state,cadet,guarded).reason,"player-in-lane",
    "the historical fixture overlaps the protected player's melee corridor");
  assert.deepEqual(hunt.stepHuntCompanions(state,guarded),[],"mastery never authorizes striking through the hunter");
  player.x=500;
  assert.equal(hunt.evaluateCompanionMeleeV27(state,cadet,guarded).reason,"ready",
    "the damage comparison requires a physically clear strike");
  const base=hunt.stepHuntCompanions(state,guarded);
  const ordinary=base.find(s=>s.memberId===ID);
  assert.ok(ordinary,"verified hostile must provoke normal squad defense");
  cadet.attackCooldown=0;
  const learned=hunt.stepHuntCompanions(state,{delta:0,elapsed:1,world:open,player,enemies:[enemy],extracting:false,
    loyaltyPledgedIds:new Set([ID]),cooperationDamageBonusV23:new Map([[ID,3]])});
  assert.equal(learned.find(s=>s.memberId===ID).damage,ordinary.damage+5,
    "three mastery plus the existing two-point pledged bonus, exactly once");
  assert.equal(cadet.maxHealth,triad.EXPEDITION_MEMBER_HEALTH[ID],
    "checkpoint-health bounds and healing remain unchanged");
  cadet.attackCooldown=0;
  const rejected=hunt.stepHuntCompanions(state,{delta:0,elapsed:1,world:open,player,enemies:[enemy],extracting:false,
    cooperationDamageBonusV23:new Map([[ID,999]])});
  assert.equal(rejected.find(s=>s.memberId===ID).damage,ordinary.damage,
    "forged scene multiplier is rejected");
});

test("V23 game client, HuntCanvas and quarters all wire into the real simulation",()=>{
  const game=readFileSync(new URL("../app/game/GameClient.tsx",import.meta.url),"utf8");
  const canvas=readFileSync(new URL("../app/game/HuntCanvas.tsx",import.meta.url),"utf8");
  const step=readFileSync(new URL("../app/game/systems/huntInsertion.ts",import.meta.url),"utf8");
  const panel=readFileSync(new URL("../app/game/CompanionResidencePanel.tsx",import.meta.url),"utf8");
  assert.match(game,/loyaltyCombatV26=\{verifiedLoyaltyCombatForHuntV26\(/);
  assert.match(canvas,/const \[frozenLoyaltyMasteryV26\] = useState\(/);
  assert.match(canvas,/cooperationDamageBonusV23/);
  assert.match(step,/const combined=combineCompanionCombatBonusesV251\(\{/);
  assert.match(step,/damage: attack\.damage \+ combined\.total/);
  assert.match(panel,/data-companion-loyalty-mastery-v26/);
  assert.doesNotMatch(step,/COOPERATION_MASTERIES_V23\s*=\s*\[/,
    "combat uses lightweight shared caps, not another tier definition");
});
