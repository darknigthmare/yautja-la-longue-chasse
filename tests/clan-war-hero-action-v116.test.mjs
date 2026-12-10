import assert from "node:assert/strict";
import test from "node:test";
import {build,transformSync} from "esbuild";
import {readFile} from "node:fs/promises";

const bundle=await build({
  stdin:{contents:"export * from './app/game/systems/clanWarHeroActionV116'; export * from './app/game/systems/clanWarHeroContractV116'; export * from './app/game/systems/clanWarOperationsV115'; export * from './app/game/systems/clanWarBibleV6'; export {defaultSave} from './app/game/save';",resolveDir:process.cwd()},
  bundle:true,write:false,format:"esm",platform:"node",target:"es2022",logLevel:"silent",
});
const api=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules=api.DEFAULT_WAR_RULES_V6,stamp=Date.parse("2026-12-02T13:00:00.000Z");
const campaign=()=>api.defaultSave("2026-12-01T10:00:00.000Z");
function fixture(){
  const state=api.createWarOperationsV115(rules),save=campaign();
  const hunter=api.importWarHeroHunterV116(save,save.appearance,"CL01","jungle-hunter");
  assert(hunter,"Normal campaign can be projected read-only");
  for(const team of state.teams)for(const site of rules.territories){
    if(api.warHeroActionIssueV116(state,rules,site.id,[team.id],hunter)===null&&
      api.warMissionEligibleV115(state,rules,site.id,[team.id])===null)
      return {state,save,hunter,targetId:site.id,teamId:team.id};
  }
  throw Error("No authored forge target reachable by a real solo formation");
}
function begin(f=fixture()){
  const response=api.beginWarHeroActionV116(f.state,rules,f.targetId,[f.teamId],f.hunter,stamp);
  assert(response.accepted,response.message);return {...f,world:response.state};
}
const historicalWeaponIds=["wristblades","combistick","plasma-caster","smart-disc","yautja-bow"];
const producedWeaponIds=["polearm","sword","heavy-melee","rifle","energy-rifle","spear-gun","shuriken","hook","grappling-hook","whip"];
function historicalHunter(hunter){
  const legacy=structuredClone(hunter);
  legacy.inventory.unlockedWeaponIds=legacy.inventory.unlockedWeaponIds.filter(id=>historicalWeaponIds.includes(id));
  legacy.inventory.weaponUpgrades=Object.fromEntries(historicalWeaponIds.map((id,index)=>[id,index%3]));
  return legacy;
}
const identity=world=>({operationId:world.active.id,runId:world.active.hero.runId,expectedSequence:world.active.hero.sequence});
function syntacticCheckpointFixture(world,elapsed=2){
  // Deliberately only an envelope fixture. It is not a HuntCanvas gameplay or artistic proof.
  const nativeRun=api.WAR_HERO_TEMPLATE_V116+":"+world.active.hero.encounterRun;
  return {elapsed,retryCheckpoint:null,snapshot:{version:1,nextCheckpointIndex:0,checksum:"fixture",
    checkpoint:{phase:"tracking",elapsed,bossMechanics:{missionId:api.WAR_HERO_TEMPLATE_V116},
      huntRites:{missionId:api.WAR_HERO_TEMPLATE_V116,runId:nativeRun},insertion:{runId:nativeRun}}}};
}
function syntheticResult(world,outcome="success"){
  // A synthetic callback tests settlement only; no native mission completion is inferred.
  return {missionId:api.WAR_HERO_TEMPLATE_V116,difficultyId:world.active.hero.hunter.difficulty,outcome,
    score:100,elapsedSeconds:120,completedObjectiveIds:api.warHeroActionMissionV116("").objectives.filter(item=>item.required).map(item=>item.id),
    honorEvents:[],trophyQuality:null,trophyClaims:[],kills:1,scans:3,secondWindUsed:false,
    completedAt:new Date(stamp+120000).toISOString()};
}

test("native action import freezes the acquired character and never mutates the campaign",()=>{
  const f=fixture(),before=JSON.stringify(f.save),opened=begin(f);
  assert.equal(JSON.stringify(f.save),before);
  const importedWeapon=opened.world.active.hero.hunter.loadout.weaponIds[0];
  f.save.loadout.weaponIds[0]=importedWeapon==="combistick"?"plasma-caster":"combistick";
  assert.equal(opened.world.active.hero.hunter.loadout.weaponIds[0],importedWeapon);
  const unit=rules.units.find(item=>item.id===f.state.teams.find(team=>team.id===f.teamId).unitId);
  assert.equal(opened.world.rav,f.state.rav-unit.upkeepRav);
  assert.equal(opened.world.assignments[f.teamId],opened.world.active.id);
  assert.equal(opened.world.active.teamIds.length,1);
  assert.equal(opened.world.active.hero.participantId,f.state.teams.find(team=>team.id===f.teamId).members[0].id);
  assert.equal(api.beginWarHeroActionV116(opened.world,rules,f.targetId,[f.teamId],f.hunter,stamp).accepted,false);
});
test("the war imports tool condition and reinforcement but never clones the campaign depot",()=>{
  const save=campaign();save.inventory.harvestV112.toolCondition=37;save.inventory.harvestV112.reinforcedTool=true;
  save.inventory.harvestV112.archive=[{speciesId:"creature",partId:"skin",label:"Peau",count:2,qualityTotal:150}];
  const before=JSON.stringify(save);
  const hunter=api.importWarHeroHunterV116(save,save.appearance);
  assert(hunter);assert.equal(hunter.inventory.harvestV112.toolCondition,37);
  assert.equal(hunter.inventory.harvestV112.reinforcedTool,true);
  assert.deepEqual(hunter.inventory.harvestV112.specimens,[]);assert.deepEqual(hunter.inventory.harvestV112.archive,[]);
  assert.deepEqual(hunter.inventory.harvestV112.jobs,[]);assert.equal(JSON.stringify(save),before);
});
test("unsupported terrain, phantom squads and unowned equipment are refused without debit",()=>{
  const f=fixture();
  const notForge=rules.territories.find(item=>item.region!==api.WAR_HERO_FORGE_REGION_V116);
  const twoPeople=f.state.teams.find(team=>team.members.length>1);
  for(const response of [
    api.beginWarHeroActionV116(f.state,rules,notForge.id,[f.teamId],f.hunter,stamp),
    api.beginWarHeroActionV116(f.state,rules,f.targetId,[twoPeople.id],f.hunter,stamp),
    api.beginWarHeroActionV116(f.state,rules,f.targetId,[f.teamId,twoPeople.id],f.hunter,stamp),
    api.beginWarHeroActionV116(f.state,rules,f.targetId,[f.teamId],{...f.hunter,loadout:{...f.hunter.loadout,armorId:"invented"}},stamp),
  ]){assert.equal(response.accepted,false);assert.equal(response.state,f.state);}
});
test("the native adapter retains objective/extraction IDs but does not rename a campaign territory",()=>{
  const mission=api.warHeroActionMissionV116("Forge Éteinte");
  assert.equal(mission.id,"volcano-bad-blood");
  assert.equal(mission.biome,"volcano");
  assert.equal(mission.prerequisiteMissionId,null);
  assert.deepEqual(mission.baseRewards,{honor:0,clanMarks:0});
  assert.deepEqual(mission.codexUnlockIds,[]);
  assert.equal(mission.objectives.filter(item=>item.kind==="extract"&&item.required).length,1);
  assert.match(mission.briefing,/adaptation originale/);
  assert.match(mission.planetName,/Théâtre d’exercice/);
});
test("a bounded source-bound checkpoint suspends and reloads the same operation",()=>{
  const {world}=begin();
  const update=api.commandWarHeroActionV116(world,{...identity(world),type:"checkpoint",
    payload:syntacticCheckpointFixture(world),now:stamp+2000,suspended:true},rules);
  assert(update.accepted,update.message);
  assert.equal(update.state.active.hero.sequence,1);
  assert.equal(update.state.active.hero.suspended,true);
  const restored=api.readWarOperationsV115(JSON.stringify(update.state),rules);
  assert(restored,"Actual V115 archive accepts the bounded action state");
  assert.deepEqual(restored.active.hero,update.state.active.hero);
  const resumed=api.commandWarHeroActionV116(restored,{...identity(restored),type:"resume"},rules);
  assert(resumed.accepted,resumed.message);assert.equal(resumed.state.active.hero.suspended,false);
  assert.equal(resumed.state.rav,world.rav);assert.equal(resumed.state.active.id,world.active.id);
  assert.equal(resumed.state.active.hero.runId,world.active.hero.runId);
});
test("a historical V116 hunter snapshot reloads and resumes with its five upgrade keys unchanged",()=>{
  const {world}=begin();
  const update=api.commandWarHeroActionV116(world,{...identity(world),type:"checkpoint",
    payload:syntacticCheckpointFixture(world),now:stamp+2000,suspended:true},rules);
  assert(update.accepted,update.message);
  const legacy=structuredClone(update.state);
  legacy.active.hero.hunter=historicalHunter(legacy.active.hero.hunter);
  const before=JSON.stringify(legacy),hunterBefore=JSON.stringify(legacy.active.hero.hunter);
  const native=api.readWarHeroRunV116(legacy.active.hero,{operationId:legacy.active.id,
    targetId:legacy.active.targetId,sourceSha:rules.metadata.sha256,teamIds:legacy.active.teamIds});
  assert.deepEqual(native,legacy.active.hero,"The native run envelope remains exact as well");
  const restored=api.readWarOperationsV115(before,rules);
  assert(restored,"The real archive reader must keep historical native hero runs readable");
  assert.equal(JSON.stringify(legacy),before,"Reading must not mutate the supplied historical snapshot");
  assert.equal(JSON.stringify(restored.active.hero.hunter),hunterBefore,"No new upgrade keys or unlocks are synthesized inside a frozen hunter");
  assert.deepEqual(restored.active.hero.checkpoint,legacy.active.hero.checkpoint);
  const resumed=api.commandWarHeroActionV116(restored,{...identity(restored),type:"resume"},rules);
  assert(resumed.accepted,resumed.message);
  assert.equal(JSON.stringify(resumed.state.active.hero.hunter),hunterBefore);
  assert.equal(resumed.state.active.hero.runId,legacy.active.hero.runId);
});
test("V116 accepts validated optional produced upgrades without requiring or filling them",()=>{
  const legacy=historicalHunter(fixture().hunter);
  for(const ids of [[],["rifle"],["sword","whip","energy-rifle"],producedWeaponIds]){
    const candidate=structuredClone(legacy);
    ids.forEach((id,index)=>{candidate.inventory.weaponUpgrades[id]=index%3;});
    const before=JSON.stringify(candidate),normalized=api.normalizeWarHeroHunterV116(candidate);
    assert(normalized,`Optional subset: ${ids.join(",")||"none"}`);
    assert.equal(JSON.stringify(normalized),before);
    assert.equal(JSON.stringify(candidate),before);
  }
});
test("V116 still rejects missing historical upgrades and invalid or unknown present keys",()=>{
  const {world}=begin(),legacy=historicalHunter(world.active.hero.hunter);
  const rejected=[];
  for(const id of historicalWeaponIds){
    const candidate=structuredClone(legacy);delete candidate.inventory.weaponUpgrades[id];rejected.push(candidate);
  }
  for(const id of ["wristblades","rifle"]){
    for(const value of [-1,3,1.5,"1",null,true,undefined,NaN,Infinity]){
      const candidate=structuredClone(legacy);candidate.inventory.weaponUpgrades[id]=value;rejected.push(candidate);
    }
  }
  const unknown=structuredClone(legacy);unknown.inventory.weaponUpgrades["invented-weapon"]=0;rejected.push(unknown);
  for(const field of ["gearUpgrades","armorUpgrades"]){
    const candidate=structuredClone(legacy);
    delete candidate.inventory[field][Object.keys(candidate.inventory[field])[0]];
    rejected.push(candidate);
  }
  for(const candidate of rejected)assert.equal(api.normalizeWarHeroHunterV116(candidate),null);
  for(const mutate of [
    hunter=>{hunter.inventory.weaponUpgrades.rifle=3;},
    hunter=>{hunter.inventory.weaponUpgrades["invented-weapon"]=0;},
    hunter=>{delete hunter.inventory.weaponUpgrades.combistick;},
  ]){
    const archive=structuredClone(world);archive.active.hero.hunter=structuredClone(legacy);mutate(archive.active.hero.hunter);
    assert.equal(api.readWarOperationsV115(JSON.stringify(archive),rules),null);
  }
});
test("a present falsy native-run marker cannot downgrade an action raid into the tactical grid",()=>{
  const {world}=begin();
  for(const marker of [null,false,0,""]){
    const changed=structuredClone(world);changed.active.hero=marker;
    assert.equal(api.validWarHeroStateV116(changed,rules),false);
    assert.equal(api.readWarOperationsV115(JSON.stringify(changed),rules),null);
  }
});
test("foreign run/source/participant and oversized checkpoint archives remain unreadable",()=>{
  const {world}=begin();
  const changed=mutate=>{const next=structuredClone(world);mutate(next.active.hero,next);return next;};
  for(const invalid of [
    changed(hero=>{hero.runId+=":other";}),
    changed(hero=>{hero.sourceSha="f".repeat(64);}),
    changed(hero=>{hero.participantId="not-a-member";}),
    changed(hero=>{hero.hunter.inventory.weaponUpgrades["wristblades"]=999;}),
  ])assert.equal(api.readWarOperationsV115(JSON.stringify(invalid),rules),null);
  const payload=syntacticCheckpointFixture(world);
  payload.snapshot.checkpoint.huntRites.runId="another-mission:1";
  assert.equal(api.commandWarHeroActionV116(world,{...identity(world),type:"checkpoint",payload,now:stamp+2000,suspended:false},rules).accepted,false);
  const huge=syntacticCheckpointFixture(world);huge.snapshot.unbounded="x".repeat(600000);
  assert.equal(api.commandWarHeroActionV116(world,{...identity(world),type:"checkpoint",payload:huge,now:stamp+2000,suspended:false},rules).accepted,false);
});
test("out-of-range checkpoint dates are refused immutably without throwing",()=>{
  const {world}=begin();let update;
  assert.doesNotThrow(()=>{update=api.commandWarHeroActionV116(world,{...identity(world),type:"checkpoint",
    payload:syntacticCheckpointFixture(world),now:Number.MAX_SAFE_INTEGER,suspended:false},rules);});
  assert.equal(update.accepted,false);assert.equal(update.state,world);
});
test("stale callbacks and incomplete success cannot settle a raid",()=>{
  const {world}=begin();
  const incomplete=syntheticResult(world);incomplete.completedObjectiveIds.pop();
  assert.equal(api.commandWarHeroActionV116(world,{...identity(world),type:"finish",result:incomplete},rules).accepted,false);
  assert.equal(api.commandWarHeroActionV116(world,{...identity(world),expectedSequence:99,type:"death"},rules).accepted,false);
  const foreign=syntheticResult(world);foreign.missionId="jungle-vey";
  assert.equal(api.commandWarHeroActionV116(world,{...identity(world),type:"finish",result:foreign},rules).accepted,false);
  assert.equal(world.reports.length,0);
});
test("synthetic native success settles only the actual participant once in the war archive",()=>{
  const {world,save,teamId,targetId}=begin(),campaignBefore=JSON.stringify(save);
  const done=api.commandWarHeroActionV116(world,{...identity(world),type:"finish",result:syntheticResult(world)},rules);
  assert(done.accepted,done.message);
  assert.equal(done.state.active,null);
  assert.equal(done.state.assignments[teamId],undefined);
  assert(done.state.intelIds.includes(targetId));assert(done.state.weakenedIds.includes(targetId));
  const affected=done.state.teams.find(team=>team.id===teamId);
  assert.equal(affected.resultReceipts.length,1);
  assert.equal(affected.members[0].xp,Math.min(rules.parameters.xp_transaction_cap,rules.parameters.xp_hero));
  assert.deepEqual(done.state.teams.filter(team=>team.id!==teamId),world.teams.filter(team=>team.id!==teamId));
  assert.equal(JSON.stringify(save),campaignBefore);
  assert.equal(done.state.reports.length,1);
  assert(done.state.reports[0].sourceIds.includes("V116-NATIVE-HERO"));
  assert.equal(api.commandWarHeroActionV116(done.state,{...identity(world),type:"finish",result:syntheticResult(world)},rules).accepted,false);
  assert.equal(api.readWarOperationsV115(JSON.stringify(done.state),rules)?.reports.length,1);
});
test("a native death preserves one real war casualty; an immediate withdrawal earns nothing",()=>{
  const {world,teamId}=begin();
  const dead=api.commandWarHeroActionV116(world,{...identity(world),type:"death"},rules);
  assert(dead.accepted,dead.message);
  const original=world.teams.find(team=>team.id===teamId).members[0];
  const wounded=dead.state.teams.find(team=>team.id===teamId).members[0];
  assert.equal(wounded.id,original.id);assert.equal(wounded.status,"wounded");
  assert.deepEqual(dead.state.reports[0].woundedIds,[original.id]);
  assert.equal(dead.state.weakenedIds.length,0);
  const fresh=begin().world;
  const retreat=api.commandWarHeroActionV116(fresh,{...identity(fresh),type:"withdraw"},rules);
  assert(retreat.accepted,retreat.message);
  assert.deepEqual(retreat.state.teams,fresh.teams);
  assert.equal(retreat.state.reports[0].outcome,"retreat");
});
test("legacy tactical saves have no action field and remain round-trip compatible",()=>{
  const f=fixture();
  const legacy=api.beginWarOperationV115(f.state,"stealth",f.targetId,[f.teamId],rules,stamp);
  assert(legacy.accepted);
  const restored=api.readWarOperationsV115(JSON.stringify(legacy.state),rules);
  assert(restored);assert.equal(restored.active.hero,undefined);
  assert.equal(api.commandWarHeroActionV116(restored,{...identity({...restored,active:{...restored.active,hero:{runId:"no-run",sequence:0}}}),type:"death"},rules).accepted,false);
});

/** Execute the actual parent writer in its explicit in-memory mode.
 * This exercises its await/ownership path, not IndexedDB or a server lock.
 * The browser case separately delays the real IDB fence without replacing it. */
const parentSource=await readFile("app/game/ClanWarOperationsV115.tsx","utf8");
const writerStart=parentSource.indexOf("  async function writeV115(");
const writerEnd=parentSource.indexOf("\n\n  async function persistWorld",writerStart);
assert(writerStart>=0&&writerEnd>writerStart,"The actual parent writer must be identifiable");
const writerFunction=parentSource.slice(writerStart,writerEnd);
const controllerCode=transformSync(`export function createMemoryWriter(){
  const persist=false,writingV115Ref={current:false},mountedV115Ref={current:true},activeV115Ref={current:true};
  const writeSettledV115Ref={current:Promise.resolve()};
  const messages=[];
  const setMessage=value=>messages.push(value),setStorageIssue=value=>messages.push(value),setBlocked=value=>messages.push(value);
  ${writerFunction}
  return {write:writeV115,messages,setActive(value){activeV115Ref.current=value;},isWriting(){return writingV115Ref.current;}};
}`,{loader:"ts",format:"esm",target:"es2022"}).code;
const {createMemoryWriter}=await import("data:text/javascript;base64,"+Buffer.from(controllerCode).toString("base64"));
for(const kind of ["checkpoint","death","finish"]){
  test("the actual in-memory V115 writer retains a native "+kind+" behind a real deferred recruitment",async()=>{
    let world=begin().world;
    const controller=createMemoryWriter(),captured=identity(world),ravBefore=world.rav;
    let release;const delay=new Promise(resolve=>{release=resolve;});
    let nativeStarted=false,nativeUpdate=null;
    const recruiting=controller.write(async()=>{
      await delay;
      const actual=api.queueWarRecruitmentV115(world,"W3-U09",stamp+1000,rules);
      assert(actual.accepted,actual.message);world=actual.state;return true;
    });
    const native=controller.write(()=>{
      nativeStarted=true;
      const command=kind==="checkpoint"?{...captured,type:"checkpoint",payload:syntacticCheckpointFixture(world),now:stamp+2000,suspended:true}:
        kind==="finish"?{...captured,type:"finish",result:syntheticResult(world)}:{...captured,type:"death"};
      nativeUpdate=api.commandWarHeroActionV116(world,command,rules);
      assert(nativeUpdate.accepted,nativeUpdate.message);world=nativeUpdate.state;return true;
    },true);
    await Promise.resolve();
    assert.equal(nativeStarted,false,"The native producer cannot run from a stale pre-recruitment copy");
    assert.equal(controller.isWriting(),true);
    let ordinaryRan=false;
    assert.equal(await controller.write(()=>{ordinaryRan=true;return true;}),false);
    assert.equal(ordinaryRan,false,"Unrelated commands retain their existing immediate busy refusal");
    if(kind==="death")controller.setActive(false);
    release();
    assert.equal(await recruiting,true);assert.equal(await native,true);
    assert.equal(nativeStarted,true);
    assert.equal(controller.isWriting(),false);
    assert.equal(world.pendingRecruits.length,1,"The queued callback must retain the real preceding recruitment");
    assert.equal(world.pendingRecruits[0].unitId,"W3-U09");
    assert.equal(world.rav,ravBefore-rules.units.find(unit=>unit.id==="W3-U09").recruitmentRav);
    assert(api.readWarOperationsV115(JSON.stringify(world),rules),"The combined actual reducer state must remain readable");
    if(kind==="checkpoint"){
      assert.equal(world.active.hero.sequence,1);assert.equal(world.active.hero.suspended,true);
    }else{
      assert.equal(world.active,null);assert.equal(world.reports.length,1);
      assert.equal(world.reports[0].outcome,kind==="death"?"defeat":"victory");
      if(kind==="death")assert.equal(world.reports[0].woundedIds.length,1);
    }
    assert.equal(nativeUpdate.accepted,true);
  });
}


/** Reuse the production queue and its parent exit predicate. These are synthetic
 * native callbacks testing durable ownership, not a played native victory. */
const runnerSource=await readFile("app/game/ClanWarHeroActionV116.tsx","utf8");
const nativeQueueStart=runnerSource.indexOf("  const send=(body:");
const nativeQueueEnd=runnerSource.indexOf("  const checkpoint=",nativeQueueStart);
assert(nativeQueueStart>=0&&nativeQueueEnd>nativeQueueStart);
const terminalOwnerStart=parentSource.indexOf("  function heroTerminalPendingChangeV116(");
const terminalOwnerEnd=parentSource.indexOf("\n  const [storageIssue",terminalOwnerStart);
const nativeExitPredicate=parentSource.match(/const heroExitReadyV116=([^;]+);/)?.[1];
assert(terminalOwnerStart>=0&&terminalOwnerEnd>terminalOwnerStart&&nativeExitPredicate,
  "The actual terminal ownership and host exit guard must be identifiable");
const nativeQueueCode=transformSync(`export function createNativeQueue(onCommand,onTerminalPendingChange,initialRun){
  const alive={current:true},failed={current:false},terminal={current:false};
  const sequence={current:initialRun.sequence},queue={current:Promise.resolve()};
  const frozen={run:initialRun},commandRef={current:onCommand},terminalPendingRef={current:onTerminalPendingChange};
  const presentation=[];
  const setHalted=value=>presentation.push(["halted",value]),setFeedback=value=>presentation.push(["feedback",value]);
  ${runnerSource.slice(nativeQueueStart,nativeQueueEnd)}
  return {send,settled(){return queue.current;},unmount(){alive.current=false;},presentation};
}
export function createNativeExitOwner(){
  let heroTerminalPendingV116=false;
  const notifications=[];
  const setHeroTerminalPendingV116=value=>{heroTerminalPendingV116=value;};
  const onHeroExitReadyChange=value=>notifications.push(value);
  ${parentSource.slice(terminalOwnerStart,terminalOwnerEnd)}
  return {observe:heroTerminalPendingChangeV116,ready(current){return ${nativeExitPredicate};},notifications};
}`,{loader:"ts",format:"esm",target:"es2022"}).code;
const {createNativeQueue,createNativeExitOwner}=await import("data:text/javascript;base64,"+Buffer.from(nativeQueueCode).toString("base64"));
for(const kind of ["death","finish"]){
  test("an already observed native "+kind+" drains after a preceding checkpoint suspends and unmounts its canvas",
    {timeout:3000},async()=>{
    const opened=begin(),originalWorld=opened.world,campaignBefore=JSON.stringify(opened.save);
    let world=originalWorld,releaseCheckpoint,releaseTerminal,checkpointConfirmed,terminalStarted;
    const checkpointDelay=new Promise(resolve=>{releaseCheckpoint=resolve;});
    const terminalDelay=new Promise(resolve=>{releaseTerminal=resolve;});
    const checkpointReady=new Promise(resolve=>{checkpointConfirmed=resolve;});
    const terminalReady=new Promise(resolve=>{terminalStarted=resolve;});
    const owner=createNativeExitOwner(),calls=[];
    const queue=createNativeQueue(async command=>{
      calls.push(command);
      if(command.type==="checkpoint"){
        await checkpointDelay;
        // The real parent forces an established checkpoint suspended when its host is inactive.
        const update=api.commandWarHeroActionV116(world,{...command,suspended:true},rules);
        assert(update.accepted,update.message);world=update.state;
        queue.unmount();checkpointConfirmed();
        return {accepted:true,message:update.message};
      }
      terminalStarted();
      await terminalDelay;
      const update=api.commandWarHeroActionV116(world,command,rules);
      assert(update.accepted,update.message);world=update.state;
      return {accepted:true,message:update.message};
    },owner.observe,world.active.hero);
    queue.send({type:"checkpoint",payload:syntacticCheckpointFixture(world),now:stamp+2000,suspended:false});
    queue.send(kind==="death"?{type:"death"}:{type:"finish",result:syntheticResult(world)});
    assert.equal(owner.ready(world.active),false);
    assert.deepEqual(owner.notifications,[false],"Terminal observation fences a direct parent exit synchronously");
    releaseCheckpoint();
    await checkpointReady;await terminalReady;
    assert.equal(world.active.hero.suspended,true);
    assert.equal(world.active.hero.sequence,1);
    assert.equal(owner.ready(world.active),false,"A durable earlier suspension cannot release the pending terminal event");
    assert.deepEqual(calls.map(command=>command.type),["checkpoint",kind]);
    assert.equal(calls[1].expectedSequence,1,"The detached queue retains the acknowledged protocol sequence");
    releaseTerminal();await queue.settled();
    assert.equal(world.active,null);assert.equal(world.reports.length,1);
    assert.equal(world.reports[0].outcome,kind==="death"?"defeat":"victory");
    assert.equal(owner.ready(world.active),true);
    assert.deepEqual(queue.presentation,[],"Detached queue settlement cannot update the unmounted React view");
    assert.equal(JSON.stringify(opened.save),campaignBefore);
    assert(api.readWarOperationsV115(JSON.stringify(world),rules));
    assert.equal(api.commandWarHeroActionV116(world,calls[1],rules).accepted,false,"The terminal receipt still settles once");
    const member=world.teams.find(team=>team.id===opened.teamId).members[0];
    if(kind==="death")assert.equal(member.status,"wounded");
    else assert.equal(member.xp,Math.min(rules.parameters.xp_transaction_cap,rules.parameters.xp_hero));
  });
}
test("a genuinely refused native checkpoint halts the detached queue and releases its pending terminal owner",async()=>{
  const {world}=begin(),owner=createNativeExitOwner(),calls=[];
  const queue=createNativeQueue(async command=>{
    calls.push(command.type);return {accepted:false,message:"Foreign archive changed"};
  },owner.observe,world.active.hero);
  queue.send({type:"checkpoint",payload:syntacticCheckpointFixture(world),now:stamp+2000,suspended:false});
  queue.send({type:"death"});queue.unmount();
  await queue.settled();
  assert.deepEqual(calls,["checkpoint"],"A true archive refusal must not be bypassed by a queued terminal command");
  assert.equal(owner.ready({hero:{suspended:true}}),true);
  assert.deepEqual(queue.presentation,[]);
});


/** Execute the real Bible context callbacks with controlled File.text() timing.
 * Only React setters are replaced by synchronous observation sinks; the private
 * source parser and the imported source data are the production implementations. */
const bibleContextSource=await readFile("app/game/ClanWarBibleV6Panel.tsx","utf8");
const contextBridgeStart=bibleContextSource.indexOf("  const reportHeroExitReadyV116=useCallback(");
const contextBridgeEnd=bibleContextSource.indexOf("  const [rulesGeneration",contextBridgeStart);
const contextResetStart=bibleContextSource.indexOf("  function resetForRules(");
const contextHandlersEnd=bibleContextSource.indexOf("  function numberInput(",contextResetStart);
assert(contextBridgeStart>=0&&contextBridgeEnd>contextBridgeStart&&contextResetStart>=0&&contextHandlersEnd>contextResetStart);
const bibleContextCode=transformSync(`export function createBibleContext(api,initialPilot=null){
  const DEFAULT_WAR_RULES_V6=api.DEFAULT_WAR_RULES_V6,WAR_PRIVATE_IMPORT_MAX_BYTES_V6=api.WAR_PRIVATE_IMPORT_MAX_BYTES_V6;
  const parsePrivateWarRulesV6=api.parsePrivateWarRulesV6;
  const heroExitReadyRef={current:true},importTicket={current:0},useCallback=callback=>callback;
  let requestedRtsPilot=initialPilot;
  const state={privateRules:null,importName:"",importError:"",busy:false,generation:0,pilot:initialPilot,section:"dossiers",issue:"",resets:0};
  const notifications=[];
  const onHeroExitReadyChange=value=>notifications.push(value);
  const setPrivateRules=value=>{state.privateRules=value;},setImportName=value=>{state.importName=value;};
  const setImportError=value=>{state.importError=value;},setImportBusy=value=>{state.busy=value;};
  const setRulesGeneration=value=>{state.generation=typeof value==="function"?value(state.generation):value;};
  const setRequestedRtsPilot=value=>{requestedRtsPilot=value;state.pilot=value;},setSection=value=>{state.section=value;};
  const setOperationTransitionIssue=value=>{state.issue=value;};
  const setHypothesis=value=>{state.hypothesis=value;state.resets++;};
  const setFromId=value=>{state.fromId=value;},setToId=value=>{state.toId=value;};
  const setCommandPoints=value=>{state.commandPoints=value;},setClosed=value=>{state.closed=value;};
  const setRouteCargo=value=>{state.routeCargo=value;},setQuery=value=>{state.query=value;};
  const setSheet=value=>{state.sheet=value;},setPage=value=>{state.page=value;},setEntryId=value=>{state.entryId=value;};
  ${bibleContextSource.slice(contextBridgeStart,contextBridgeEnd)}
  ${bibleContextSource.slice(contextResetStart,contextHandlersEnd)}
  return {state,notifications,report:reportHeroExitReadyV116,load:loadPrivateRules,clear:clearPrivateRules,open:openOperationsPilotV116,ticket:importTicket};
}`,{loader:"ts",format:"esm",target:"es2022"}).code;
const {createBibleContext}=await import("data:text/javascript;base64,"+Buffer.from(bibleContextCode).toString("base64"));
const privateRulesText=JSON.stringify({...rules.metadata,entries:rules.entries});
assert(api.parsePrivateWarRulesV6(JSON.parse(privateRulesText)).rules,"The controlled file uses a genuinely valid production private source");
function contextFile(text=()=>Promise.resolve(privateRulesText)){return {name:"clan-war-v6-source-private.json",size:Buffer.byteLength(privateRulesText),text};}
test("a live native raid refuses a private rules import before any file read or key replacement",async()=>{
  const context=createBibleContext(api);context.report(false);
  let reads=0;
  await context.load(contextFile(async()=>{reads++;return privateRulesText;}));
  assert.equal(reads,0);assert.equal(context.state.generation,0);assert.equal(context.ticket.current,0);
  assert.equal(context.state.privateRules,null);assert.equal(context.state.busy,false);
  assert.match(context.state.issue,/Suspendre et sauvegarder/);assert.deepEqual(context.notifications,[false]);
});
test("a raid resumed during File.text keeps the existing rules and key when the asynchronous import returns",async()=>{
  const context=createBibleContext(api);let release;
  const text=new Promise(resolve=>{release=resolve;});
  const pending=context.load(contextFile(()=>text));
  assert.equal(context.state.busy,true);assert.equal(context.ticket.current,1);
  context.report(false);release(privateRulesText);await pending;
  assert.equal(context.state.generation,0);assert.equal(context.state.privateRules,null);
  assert.equal(context.state.importName,"");assert.equal(context.state.resets,0);
  assert.equal(context.state.busy,false);assert.match(context.state.issue,/Suspendre et sauvegarder/);
});
test("the Bible guards source removal and a different RTS key while permitting navigation to the same operation",()=>{
  const context=createBibleContext(api,"W3-RTS01");context.report(false);
  context.clear();assert.equal(context.state.generation,0);assert.equal(context.ticket.current,0);
  context.open(null);assert.equal(context.state.pilot,"W3-RTS01");assert.equal(context.state.section,"dossiers");
  assert.match(context.state.issue,/Suspendre et sauvegarder/);
  context.open("W3-RTS01");assert.equal(context.state.section,"missions");assert.equal(context.state.generation,0);
  context.report(true);context.open(null);
  assert.equal(context.state.pilot,null);assert.equal(context.state.issue,"");
  assert.deepEqual(context.notifications,[false,true]);
});
test("confirmed suspension allows real private rules parsing and removal, while cancelled file reads remain cancelled",async()=>{
  const context=createBibleContext(api);await context.load(contextFile());
  assert.equal(context.state.generation,1);assert.equal(context.state.resets,1);
  assert.equal(context.state.privateRules.metadata.sha256,rules.metadata.sha256);
  assert.equal(context.state.importName,"clan-war-v6-source-private.json");
  assert.equal(context.state.busy,false);assert.equal(context.state.importError,"");
  let release;const delay=new Promise(resolve=>{release=resolve;});
  const pending=context.load(contextFile(()=>delay));assert.equal(context.state.busy,true);
  context.clear();assert.equal(context.state.privateRules,null);assert.equal(context.state.generation,2);
  release(privateRulesText);await pending;
  assert.equal(context.state.privateRules,null);assert.equal(context.state.generation,2);
  assert.equal(context.state.importName,"");assert.equal(context.state.busy,false);
});
