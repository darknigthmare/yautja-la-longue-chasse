import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {mobilitySourceLoader} from './mobility/load-source.mjs';

const load=mobilitySourceLoader();
const ledger=load('app/game/systems/mobility/ledger.ts');
const course=load('app/game/systems/mobility/course.ts');
const chassis=load('app/game/systems/mobility/chassisV21.ts');
const v22=load('app/game/systems/mobility/wreckSalvageV22.ts');
const catalogue=load('app/game/systems/mobility/catalogue.ts');
const OWNER='2026-12-08T10:00:00.000Z';
const BIKE=v22.WRECK_SALVAGE_V22.carrierModelId;
const COST=v22.WRECK_SALVAGE_V22.installMarks;
function startSave(armor=0){
 const s=ledger.createMobilityLedger(OWNER);
 s.circulationPermit=true;s.spentMarks=420;
 s.owned.push({id:BIKE,acquiredBy:'purchase',condition:90,energy:85,bond:0,
   upgrades:{drive:1,armor,cargo:1,cooling:0},distance:100});
 assert.equal(ledger.inspectMobilityLedger(s,OWNER).status,'valid');
 return {createdAt:OWNER,prologue:null,profile:{rankId:'blooded',clanMarks:1000,honor:200},
   mobilityV1:s};
}
function command(save, order){
 return ledger.actMobility(save,{ownerCreatedAt:save.createdAt,
  expectedRevision:save.mobilityV1.revision,...order});
}
function updated(save,result){
 return {...save,mobilityV1:result.state,profile:{...save.profile,clanMarks:result.clanMarks}};
}
function startRoute(save,overrides={}){
 return command(save,{type:'start',modelId:BIKE,loaned:false,
  route:v22.WRECK_SALVAGE_V22.route,...overrides});
}
function completedRoute(save, overrides={}){
 const launched=startRoute(save);
 assert.equal(launched.accepted,true,launched.message);
 const routeCourse=launched.state.active.course;
 // Fixtures replay a physically possible finished checkpoint snapshot.
 // The game can only produce this state through repeated native drive steps;
 // tests separately step the real movement/cargo handler below.
 const terminal={...routeCourse,x:140,y:490,speed:0,heading:0,tick:1100,
   checkpoint:3,cargoDelivered:true,cargoKg:0,distance:2500,impacts:0,
   energy:65,condition:82,npcTicks:[0,0],...overrides};
 assert.equal(course.validMobilityCourse(terminal,v22.WRECK_SALVAGE_V22.route),true);
 assert.equal(course.mobilityCoursePassed(terminal),terminal.condition>=50);
 const latest=updated(save,launched);
 latest.mobilityV1={...latest.mobilityV1,
   owned:latest.mobilityV1.owned.map(item=>item.id===BIKE?
    {...item,condition:terminal.condition,energy:terminal.energy}:item),
   active:{...latest.mobilityV1.active,course:terminal}};
 assert.equal(ledger.inspectMobilityLedger(latest.mobilityV1,OWNER).status,'valid');
 return latest;
}
test('real V22 wilderness course has physical checkpoints, cargo and native movement',()=>{
 const route=v22.WRECK_SALVAGE_V22.route;
 assert.equal(course.isMobilityRoute(route),true);
 const layout=course.mobilityCourseLayout(route);
 assert.equal(layout.cargo.kg,25);
 assert.equal(layout.checkpoints.length,3);
 assert.equal(layout.name.includes('Ravin'),true);
 const original=course.createMobilityCourse();
 const step=course.stepMobilityCourse(original,{throttle:1,steer:0,brake:false,boost:false,interact:false},
   BIKE,catalogue.emptyMobilityLevels(),route);
 assert.equal(step.tick,1);
 assert.equal(course.validMobilityCourse(step,route),true);
 assert.equal(step.cargoDelivered,false);
 assert.equal(step.cargoKg,0);
 assert.equal(step.checkpoint,0);
 assert.equal(course.mobilityCoursePassed(step),false);
 // Same native physics actually picks up the visible assembly at its cargo
 // coordinates, then unloads it at the depot; no click-to-own shortcut.
 const pick={...course.createMobilityCourse(),x:layout.cargo.x,y:layout.cargo.y,
   checkpoint:2,tick:620,npcTicks:[0,0]};
 assert.equal(course.validMobilityCourse(pick,route),true);
 const loaded=course.stepMobilityCourse(pick,
   {throttle:0,steer:0,brake:true,boost:false,interact:true},
   BIKE,catalogue.emptyMobilityLevels(),route);
 assert.equal(loaded.cargoKg,25,'one real 25 kg component is loaded at the ravine');
 assert.equal(loaded.cargoDelivered,false);
 const atDepot={...loaded,x:140,y:490,heading:0,speed:0,checkpoint:3,tick:700,
   npcTicks:[0,0],cargoKg:25,cargoDelivered:false};
 assert.equal(course.validMobilityCourse(atDepot,route),true);
 const unloaded=course.stepMobilityCourse(atDepot,
   {throttle:0,steer:0,brake:true,boost:false,interact:true},
   BIKE,catalogue.emptyMobilityLevels(),route);
 assert.equal(unloaded.cargoKg,0);
 assert.equal(unloaded.cargoDelivered,true,'only a real unload at the Forge depot counts');

});
test('a genuine completed run produces only ONE recovered part and NO new chassis or free armor',()=>{
 const save=startSave(),old=JSON.stringify(save);
 const ongoing=completedRoute(save);
 const finished=command(ongoing,{type:'return',runId:ongoing.mobilityV1.active.id});
 assert.equal(finished.accepted,true,finished.message);
 assert.equal(finished.clanMarks,1000);
 assert.equal(finished.state.active,null);
 assert.equal(finished.state.owned.length,1);
 assert.equal(finished.state.owned[0].upgrades.armor,0);
 assert.equal(finished.state.chassisV21,undefined);
 assert.equal(finished.state.wreckSalvageV22.siteId,v22.WRECK_SALVAGE_V22.siteId);
 assert.equal(finished.state.wreckSalvageV22.runId,ongoing.mobilityV1.active.id);
 assert.equal(finished.state.wreckSalvageV22.cargoKg,25);
 assert.equal(finished.state.wreckSalvageV22.recoveredRevision,finished.state.revision);
 assert.equal(finished.state.wreckSalvageV22.installation,undefined);
 assert.equal(ledger.inspectMobilityLedger(finished.state,OWNER).status,'valid');
 assert.equal(JSON.stringify(save),old,'never modify older save during recovery');
 const once=updated(save,finished);
 assert.equal(startRoute(once).accepted,false,'one recovery receipt per campaign');
 assert.equal(command(once,{type:'install-wreck-armor-v22',modelId:BIKE,runId:999,
   expectedCost:COST}).accepted,false);
});
test('incomplete mission or towing cannot forge the physical recovery proof',()=>{
 const save=startSave();
 const launched=startRoute(save);
 assert.equal(launched.accepted,true);
 assert.equal(command(updated(save,launched),{type:'recover',runId:launched.state.active.id}).accepted,true);
 const recovered=command(updated(save,launched),{type:'recover',runId:launched.state.active.id});
 assert.equal(recovered.state.wreckSalvageV22,undefined);
 const incomplete=command(updated(save,launched),{type:'return',runId:launched.state.active.id});
 assert.equal(incomplete.accepted,true,incomplete.message);
 assert.equal(incomplete.state.wreckSalvageV22,undefined);
 const inProgress=completedRoute(save,{condition:49});
 const failed=command(inProgress,{type:'return',runId:inProgress.mobilityV1.active.id});
 assert.equal(failed.accepted,true,failed.message);
 assert.equal(failed.state.wreckSalvageV22,undefined);
 const strange=command(save,{type:'start',modelId:'scout_grav_sled',loaned:true,
   route:v22.WRECK_SALVAGE_V22.route});
 assert.equal(strange.accepted,false);
});
test('paid refit upgrades actual armor, leaves wear and original power alone, and cannot be repeated',()=>{
 const save=startSave(1);
 const result=command(completedRoute(save),{type:'return',runId:1});
 assert.equal(result.accepted,true,result.message);
 const withPart=updated(save,result);
 const before=JSON.stringify(withPart);
 const quote=ledger.wreckArmorOfferV22(withPart.mobilityV1,BIKE);
 assert.equal(quote.eligible,true,quote.reason);
 assert.equal(quote.cost,COST);
 const oldStats=catalogue.mobilityStats(BIKE,withPart.mobilityV1.owned[0].upgrades,82);
 const applied=command(withPart,{type:'install-wreck-armor-v22',modelId:BIKE,runId:quote.runId,
   expectedCost:COST});
 assert.equal(applied.accepted,true,applied.message);
 assert.equal(applied.clanMarks,withPart.profile.clanMarks-COST);
 assert.equal(applied.state.spentMarks,withPart.mobilityV1.spentMarks+COST);
 assert.equal(applied.state.owned[0].upgrades.armor,2);
 assert.equal(applied.state.owned[0].upgrades.drive,1);
 assert.equal(applied.state.owned[0].upgrades.cargo,1);
 assert.equal(applied.state.owned[0].condition,82,'no repair granted');
 assert.equal(applied.state.owned[0].energy,65,'no recharge granted');
 assert.equal(applied.state.owned[0].distance,100,'no odometer reset from workshop');
 assert.equal(applied.state.chassisV21,undefined);
 assert.equal(applied.state.wreckSalvageV22.installation.modelId,BIKE);
 assert.equal(applied.state.wreckSalvageV22.installation.chassisIdV21,null);
 assert.equal(applied.state.wreckSalvageV22.installation.previousLevel,1);
 assert.equal(applied.state.wreckSalvageV22.installation.newLevel,2);
 assert.equal(ledger.inspectMobilityLedger(applied.state,OWNER).status,'valid');
 assert.notDeepEqual(catalogue.mobilityStats(BIKE,applied.state.owned[0].upgrades,82),oldStats,
   'armor module changes actual collision/speed physics');
 assert.equal(JSON.stringify(withPart),before);
 assert.equal(command(updated(withPart,applied),{type:'install-wreck-armor-v22',modelId:BIKE,
   runId:quote.runId,expectedCost:COST}).accepted,false);
});
test('one recovered module can target a V21 additional owned chassis without changing the historical bike',()=>{
 const save=startSave(0);
 const purchased=command(save,{type:'buy-chassis-v21',modelId:BIKE,
   expectedCost:catalogue.mobilityDefinition(BIKE).purchasePrice});
 assert.equal(purchased.accepted,true,purchased.message);
 const afterBuy=updated(save,purchased);
 const found=completedRoute(afterBuy);
 const recovered=command(found,{type:'return',runId:found.mobilityV1.active.id});
 assert.equal(recovered.accepted,true,recovered.message);
 const before=updated(afterBuy,recovered),id='chassis-v21-0001';
 const quote=ledger.wreckArmorOfferV22(before.mobilityV1,BIKE,id);
 assert.equal(quote.eligible,true,quote.reason);
 const refit=command(before,{type:'install-wreck-armor-v22',modelId:BIKE,chassisIdV21:id,
   runId:quote.runId,expectedCost:COST});
 assert.equal(refit.accepted,true,refit.message);
 assert.equal(refit.state.owned[0].upgrades.armor,0);
 assert.equal(refit.state.chassisV21.entries[0].upgrades.armor,1);
 assert.equal(refit.state.wreckSalvageV22.installation.chassisIdV21,id);
 assert.equal(ledger.inspectMobilityLedger(refit.state,OWNER).status,'valid');
});
test('fraud, full armor, insufficient marks, wrong owner, stale revision and unowned chassis are rejected',()=>{
 const save=startSave(3);
 const completed=completedRoute(save);
 const found=command(completed,{type:'return',runId:completed.mobilityV1.active.id});
 assert.equal(found.accepted,true);
 const now=updated(save,found);
 const offer=ledger.wreckArmorOfferV22(now.mobilityV1,BIKE);
 assert.equal(offer.eligible,false,'armor 3/3 may not be overfilled');
 assert.equal(command(now,{type:'install-wreck-armor-v22',modelId:BIKE,runId:1,expectedCost:COST}).accepted,false);
 const other=startSave();
 const otherFound=command(completedRoute(other),{type:'return',runId:1});
 const ready=updated(other,otherFound);
 for(const cmd of [
  {type:'install-wreck-armor-v22',modelId:BIKE,runId:1,expectedCost:0},
  {type:'install-wreck-armor-v22',modelId:BIKE,runId:999,expectedCost:COST},
  {type:'install-wreck-armor-v22',modelId:BIKE,runId:1,expectedCost:COST,ownerCreatedAt:'foreign'},
  {type:'install-wreck-armor-v22',modelId:BIKE,runId:1,expectedCost:COST,expectedRevision:0},
  {type:'install-wreck-armor-v22',modelId:BIKE,runId:1,expectedCost:COST,chassisIdV21:'chassis-v21-9999'},
 ])assert.equal(command(ready,cmd).accepted,false,JSON.stringify(cmd));
 assert.equal(command({...ready,profile:{...ready.profile,clanMarks:COST-1}},
   {type:'install-wreck-armor-v22',modelId:BIKE,runId:1,expectedCost:COST}).accepted,false);
 const debt=structuredClone(ready);debt.mobilityV1.recoveryDebt=20;
 assert.equal(command(debt,{type:'install-wreck-armor-v22',modelId:BIKE,runId:1,expectedCost:COST}).accepted,false);
});
test('V22 schema rejects forged salvage receipts, invalid modules, and future versions without harming V1',()=>{
 const save=startSave();
 const before=save.mobilityV1;
 assert.equal(ledger.inspectMobilityLedger(before,OWNER).status,'valid');
 const result=command(completedRoute(save),{type:'return',runId:1});
 const receipt=result.state;
 for(const mutate of [
  s=>s.wreckSalvageV22.version=99,
  s=>s.wreckSalvageV22.siteId='free-car',
  s=>s.wreckSalvageV22.runId=999,
  s=>s.wreckSalvageV22.recoveredRevision=0,
  s=>s.wreckSalvageV22.cargoKg=0,
  s=>s.lastReport.result='recovered',
  s=>s.lastReport.ticks=0,
  s=>s.wreckSalvageV22.ticks=0,
  s=>s.wreckSalvageV22.finalCondition=12,
  s=>s.wreckSalvageV22.extra='free armor',
 ]) {
  const x=structuredClone(receipt);mutate(x);
  assert.notEqual(ledger.inspectMobilityLedger(x,OWNER).status,'valid');
 }
 const ready=updated(save,result);
 const installed=command(ready,{type:'install-wreck-armor-v22',modelId:BIKE,runId:1,
  expectedCost:COST}).state;
 for(const mutate of [
  s=>s.wreckSalvageV22.installation.chassisIdV21='chassis-v21-0001',
  s=>s.wreckSalvageV22.installation.paidMarks=0,
  s=>s.wreckSalvageV22.installation.previousLevel=3,
  s=>s.wreckSalvageV22.installation.newLevel=0,
  s=>s.wreckSalvageV22.installation.installedRevision=s.wreckSalvageV22.recoveredRevision,
  s=>s.wreckSalvageV22.installation.module='drive',
  s=>s.owned[0].upgrades.armor=0,
 ]) {
  const x=structuredClone(installed);mutate(x);
  assert.equal(ledger.inspectMobilityLedger(x,OWNER).status,'invalid-save');
 }
});
test('the game connects recovery route, wreck visual, native cargo and paid Forge receipt',()=>{
 const garage=readFileSync('app/game/MobilityGarage.tsx','utf8');
 const yard=readFileSync('app/game/MobilityDrivingYard.tsx','utf8');
 const core=readFileSync('app/game/systems/mobility/garageLedger.ts','utf8');
 assert.match(garage,/data-wreck-recovery-v22/);
 assert.match(garage,/install-wreck-armor-v22/);
 assert.match(yard,/data-wreck-recovery-site-v22/);
 assert.match(yard,/wreck\?'Ravin des épaves/);
 assert.match(core,/mobilityCoursePassed\(active.course\)/);
 assert.match(core,/inspectWreckSalvageV22/);
 assert.equal(chassis.chassisCountV21(startSave().mobilityV1,BIKE),1);
});
