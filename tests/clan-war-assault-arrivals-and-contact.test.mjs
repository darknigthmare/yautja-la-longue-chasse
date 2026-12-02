import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";

const packed=await build({stdin:{contents:[
 "export * from './app/game/systems/clanWarAssaultWaveQueueV115';",
 "export * from './app/game/systems/clanWarAssaultContactV141';",
 "export * from './app/game/systems/clanWarOpenBacklogV140';",
 "export * from './app/game/systems/clanWarOperationsV115';",
 "export * from './app/game/systems/clanWarBibleV6';",
].join("\n"),resolveDir:process.cwd()},bundle:true,write:false,
 format:"esm",platform:"node",target:"es2022",logLevel:"silent"});
const api=await import("data:text/javascript;base64,"+Buffer.from(packed.outputFiles[0].text).toString("base64"));
const rules=api.DEFAULT_WAR_RULES_V6;
const unit=rules.units[0];
const life=Math.max(6,Math.min(45,Math.round(unit.defense/2)+unit.fullMembers*2));
function start(){
 const initial=api.createWarOperationsV115(rules),teamId=initial.teams[0].id;
 const target=rules.territories.find(site=>site.id!==initial.baseId&&site.garrisonPc>0&&
  api.warMissionEligibleV115(initial,rules,site.id,[teamId])===null);
 assert(target);
 const begun=api.beginWarOperationV115(initial,"assault",target.id,[teamId],rules,1000);
 assert.equal(begun.accepted,true,begun.message);
 const admitted=api.stepAssaultV115(begun.state,rules);
 assert.equal(admitted.accepted,true);
 assert.equal(admitted.state.active.assault.reinforcementsSinceTick,1);
 return {state:admitted.state,teamId,target};
}
const rival=(id,x)=>({id,teamId:null,side:"rival",unitId:unit.id,x,hp:life});
const restored=state=>{
 const result=api.readWarOperationsV115(JSON.stringify(state),rules);assert(result);return result;
};

test("a real occupied arrival postpones its source wave, then admits that same wave once",()=>{
 const {state,target}=start();
 const plan=api.planWarAssaultWavesV140(target.id,rules);assert(plan.length);
 const first=plan[0];
 const staged={...state,active:{...state.active,tick:first.turn-1,assault:{
  ...state.active.assault,actors:[rival("arrival-guard",95)],
 }}};
 const original=JSON.stringify(staged);
 const blocked=api.stepAssaultV115(staged,rules);
 assert.equal(blocked.accepted,true);
 assert.equal(blocked.state.active.assault.spawnedWaves.length,0);
 assert.equal(blocked.state.active.assault.wavesIssued,0);
 assert(blocked.state.active.assault.actors[0].x<95,"The entrance actually clears through motion");
 const resumed=restored(blocked.state);
 const arrived=api.stepAssaultV115(resumed,rules);
 assert.equal(arrived.accepted,true);
 assert.equal(arrived.state.active.tick,first.turn+1);
 assert.deepEqual(arrived.state.active.assault.spawnedWaves,[first],
  "Source PC, members, ID and scheduled turn remain unchanged despite actual delay");
 assert(arrived.state.active.assault.actors.some(actor=>actor.id==="rival-"+(first.turn+1)));
 assert.equal(arrived.state.rav,staged.rav);
 assert.equal(JSON.stringify(staged),original);
 const again=api.stepAssaultV115(restored(arrived.state),rules);
 assert.equal(again.state.active.assault.spawnedWaves.filter(wave=>wave.id===first.id).length,1);
 assert.deepEqual(api.stepAssaultV115(blocked.state,rules),arrived,
  "Save/load preserves the delayed arrival and its exact deterministic exchange");
});

test("seven living opponents keep a real wave queued until one army slot is free",()=>{
 const {state,target}=start(),first=api.planWarAssaultWavesV140(target.id,rules)[0];
 const staged={...state,active:{...state.active,tick:first.turn-1,assault:{
  ...state.active.assault,actors:Array.from({length:7},(_,i)=>rival("capacity-"+i,40+i*6)),
 }}};
 const blocked=api.stepAssaultV115(staged,rules);
 assert.equal(blocked.state.active.assault.actors.length,7);
 assert.equal(blocked.state.active.assault.spawnedWaves.length,0);
 const six={...blocked.state,active:{...blocked.state.active,assault:{
  ...blocked.state.active.assault,actors:blocked.state.active.assault.actors.slice(1),
 }}};
 const arrived=api.stepAssaultV115(restored(six),rules);
 assert.equal(arrived.state.active.assault.actors.length,7);
 assert.deepEqual(arrived.state.active.assault.spawnedWaves,[first]);
 assert.equal(arrived.state.active.assault.wavesIssued,1);
 restored(arrived.state);
});

test("queue uses oldest due source detachment, preserves finite PC budget, and never starts early",()=>{
 const {target}=start(),plan=api.planWarAssaultWavesV140(target.id,rules);
 const spawned=[],maximumWaves=api.warAssaultWaveProfileV140(target.id,rules).maximumWaves;
 assert.equal(api.nextWarAssaultWaveV115({
  plan,spawnedWaves:[],actors:[],tick:plan[0].turn-1,notBeforeTick:1,wavesIssued:0,maximumWaves,
 }),null);
 for(const expected of plan.slice(0,maximumWaves)){
  const selected=api.nextWarAssaultWaveV115({
   plan:[...plan].reverse(),spawnedWaves:spawned,actors:[],tick:94,
   notBeforeTick:1,wavesIssued:spawned.length,maximumWaves,
  });
  assert.deepEqual(selected,expected);spawned.push(selected);
 }
 assert.equal(new Set(spawned.map(wave=>wave.id)).size,spawned.length);
 assert(spawned.reduce((sum,wave)=>sum+wave.commandPoints,0)<=target.garrisonPc);
 assert.equal(api.nextWarAssaultWaveV115({
  plan,spawnedWaves:spawned,actors:[],tick:94,notBeforeTick:1,
  wavesIssued:spawned.length,maximumWaves,
 }),null);
});

test("old archive history is admitted from its next played tick without reviving earlier waves",()=>{
 const {state}=start();
 const legacy=structuredClone(state);legacy.active.tick=40;
 delete legacy.active.assault.reinforcementsSinceTick;
 delete legacy.active.assault.spawnedWaves;
 const loaded=restored(legacy),before=JSON.stringify(loaded);
 const played=api.stepAssaultV115(loaded,rules);
 assert.equal(played.state.active.assault.reinforcementsSinceTick,41);
 assert(played.state.active.assault.spawnedWaves.every(wave=>wave.turn>=41));
 assert.equal(JSON.stringify(loaded),before,"Loading and playing do not mutate archived input");
 const next=api.stepAssaultV115(restored(played.state),rules);
 assert.equal(next.state.active.assault.reinforcementsSinceTick,41);
 for(const floor of [0,-1,1.5,"1",Number.MAX_SAFE_INTEGER]){
  const bad={...played.state,active:{...played.state.active,assault:{
   ...played.state.active.assault,reinforcementsSinceTick:floor,
  }}};
  assert.equal(api.readWarOperationsV115(JSON.stringify(bad),rules),null);
 }
});

test("a fighter engages a formation OR its bastion in the same exchange, on both sides",()=>{
 for(const attackSide of ["ally","rival"]){
  const attacking={id:"attacking",teamId:attackSide==="ally"?"a":null,side:attackSide,
   unitId:unit.id,x:attackSide==="ally"?94:6,hp:life};
  const defending={id:"defending",teamId:attackSide==="ally"?null:"d",
   side:attackSide==="ally"?"rival":"ally",unitId:unit.id,
   x:attackSide==="ally"?95:5,hp:life};
  const fought=api.warAssaultContactV141([attacking,defending],rules,{},1);
  assert.equal(fought.shots.length,2);
  assert.equal(fought.ownBaseDamage,0);
  assert.equal(fought.rivalBaseDamage,0);
  const inverse=api.warAssaultContactV141([defending,attacking],rules,{},1);
  assert.deepEqual(fought.shots,inverse.shots);
  const unguarded=api.warAssaultContactV141([attacking],rules,{},1);
  assert((attackSide==="ally"?unguarded.rivalBaseDamage:unguarded.ownBaseDamage)>0,
   "An undefended fortification remains attackable");
  const dying={...defending,hp:1};
  const cleared=api.warAssaultContactV141([attacking,dying],rules,{},1);
  assert.equal(cleared.ownBaseDamage+cleared.rivalBaseDamage,0,
   "A simultaneous kill must not grant an extra fortification strike");
  const following=api.warAssaultContactV141(cleared.actors,rules,{},2);
  assert((attackSide==="ally"?following.rivalBaseDamage:following.ownBaseDamage)>0);
 }
});
