import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {mobilitySourceLoader} from './mobility/load-source.mjs';

const load=mobilitySourceLoader();
const ledger=load('app/game/systems/mobility/ledger.ts');
const course=load('app/game/systems/mobility/course.ts');
const cat=load('app/game/systems/mobility/catalogue.ts');
const chassis=load('app/game/systems/mobility/chassisV21.ts');
const lore=load('app/game/systems/mobility/derelictRecoveryV23.ts');
const {MobilityDriveController}=load('app/game/systems/mobility/controller.ts');
const OWNER='2026-12-08T10:17:00.000Z';
const V=lore.DERELICT_RECOVERY_V23;
const INPUT={throttle:1,steer:0,brake:false,boost:false,interact:false};

function fixture(){
 const state=ledger.createMobilityLedger(OWNER);
 state.circulationPermit=true;state.spentMarks=540;
 state.owned.push({id:V.lostModelId,acquiredBy:'purchase',condition:89,energy:91,bond:0,
   upgrades:cat.emptyMobilityLevels(),distance:190});
 state.owned.push({id:V.carrierModelId,acquiredBy:'quest',condition:92,energy:95,bond:0,
   upgrades:cat.emptyMobilityLevels(),distance:330});
 state.trophyHallRefit={trophyId:'trophy-earned-by-prior-hunt',marks:120};
 assert.equal(ledger.inspectMobilityLedger(state,OWNER).status,'valid');
 return {createdAt:OWNER,prologue:null,justice:{declaration:'recognized'},
   profile:{rankId:'blooded',clanMarks:5_000,honor:200},mobilityV1:state};
}
const act=(save,order)=>ledger.actMobility(save,{
 ...order,ownerCreatedAt:save.createdAt,expectedRevision:save.mobilityV1.revision,
});
const next=(save,r)=>({...save,mobilityV1:r.state,
 profile:{...save.profile,clanMarks:r.clanMarks}});
const oath=save=>act(save,{type:'authorize-derelict-v23'});
const launch=save=>act(save,{type:'start',modelId:V.carrierModelId,loaned:false,route:V.route});
const recover=save=>act(save,{type:'return',runId:save.mobilityV1.active.id});
const commission=save=>act(save,{type:'commission-derelict-v23',
 runId:save.mobilityV1.derelictV23?.recovered?.runId??1,expectedCost:V.restorationMarks});
function returned(save){
 const a=oath(save);assert.equal(a.accepted,true,a.message);
 const afterOath=next(save,a);
 const b=launch(afterOath);assert.equal(b.accepted,true,b.message);
 const afterLaunch=next(afterOath,b);
 const current=afterLaunch.mobilityV1.active.course;
 // Native drive inputs are separately tested; this legitimate terminal course
 // fixture represents the serialized result of 3 gates and unloading at depot.
 const terminal={...current,x:140,y:490,heading:0,speed:0,tick:1200,
   energy:77,condition:83,distance:2500,impacts:0,npcTicks:[0,0],
   checkpoint:3,cargoKg:0,cargoDelivered:true};
 assert.equal(course.validMobilityCourse(terminal,V.route),true);
 assert.equal(course.mobilityCoursePassed(terminal),true);
 afterLaunch.mobilityV1={...afterLaunch.mobilityV1,
   owned:afterLaunch.mobilityV1.owned.map(row=>row.id===V.carrierModelId?
     {...row,condition:83,energy:77}:row),
   active:{...afterLaunch.mobilityV1.active,course:terminal}};
 assert.equal(ledger.inspectMobilityLedger(afterLaunch.mobilityV1,OWNER).status,'valid');
 const result=recover(afterLaunch);
 assert.equal(result.accepted,true,result.message);
 return {save:next(afterLaunch,result),result};
}
test('V23 requires a real clan receipt, Blooded rank, honorable standing and a personal Trophy Carrier',()=>{
 const s=fixture(),before=JSON.stringify(s);
 const a=oath(s);
 assert.equal(a.accepted,true,a.message);
 assert.equal(a.clanMarks,s.profile.clanMarks,'authorizing salvage never gives or costs marks');
 assert.equal(a.state.owned.length,2,'a clearance is not a new chassis');
 assert.equal(a.state.derelictV23.proofTrophyId,s.mobilityV1.trophyHallRefit.trophyId);
 assert.equal(a.state.derelictV23.ownerFinding,V.ownerFinding);
 assert.equal(a.state.derelictV23.clearanceRevision,a.state.revision);
 assert.equal(JSON.stringify(s),before);
 assert.equal(ledger.inspectMobilityLedger(a.state,OWNER).status,'valid');
 assert.equal(oath(next(s,a)).accepted,false,'only one permit for this clan derelict');
 const withoutHall=fixture();delete withoutHall.mobilityV1.trophyHallRefit;
 assert.equal(oath(withoutHall).accepted,false);
 const noCarrier=fixture();noCarrier.mobilityV1.owned=noCarrier.mobilityV1.owned.filter(v=>v.id!==V.carrierModelId);
 delete noCarrier.mobilityV1.trophyHallRefit;
 assert.equal(oath(noCarrier).accepted,false);
 const lowHonor=fixture();lowHonor.profile.honor=99;
 assert.equal(oath(lowHonor).accepted,false);
 const lowRank=fixture();lowRank.profile.rankId='young-blood';
 assert.equal(oath(lowRank).accepted,false);
});
test('Bad Blood/exiled cannot obtain clan property; accusation alone is NOT automatically guilt',()=>{
 for(const declaration of ['bad-blood','exiled']){
   const blocked=fixture();blocked.justice.declaration=declaration;
   assert.equal(oath(blocked).accepted,false,declaration);
 }
 const underTribunal=fixture();
 underTribunal.tribunalV147={exile:{definitive:true}};
 assert.equal(oath(underTribunal).accepted,false);
 const merelyAccused=fixture();merelyAccused.justice.declaration='accused';
 assert.equal(oath(merelyAccused).accepted,true,'accused does not mean Bad Blood');
 const grant=next(fixture(),oath(fixture()));
 grant.justice.declaration='bad-blood';
 assert.equal(launch(grant).accepted,false,'a lapsed clan right cannot be used');
});
test('150kg full ordinary transport must be physically loaded and unloaded by the native heavy carrier',()=>{
 const route=course.mobilityCourseLayout(V.route);
 assert.equal(course.isMobilityRoute(V.route),true);
 assert.equal(route.cargo.kg,150);
 assert.equal(route.checkpoints.length,3);
 assert(cat.mobilityStats(V.carrierModelId).capacity>=V.originalCargoKg);
 assert(cat.mobilityStats(V.lostModelId).capacity<V.originalCargoKg,
   'ordinary clan bike cannot magically carry its own full wreck');
 const initial=course.createMobilityCourse();
 const step=course.stepMobilityCourse(initial,INPUT,V.carrierModelId,cat.emptyMobilityLevels(),V.route);
 assert.equal(step.tick,1);assert.equal(step.cargoKg,0);assert.equal(step.cargoDelivered,false);
 const atWreck={...course.createMobilityCourse(),x:route.cargo.x,y:route.cargo.y,
   heading:-Math.PI/2,checkpoint:2,tick:700,npcTicks:[0,0]};
 assert.equal(course.validMobilityCourse(atWreck,V.route),true);
 const loaded=course.stepMobilityCourse(atWreck,
   {throttle:0,steer:0,brake:true,boost:false,interact:true},
   V.carrierModelId,cat.emptyMobilityLevels(),V.route);
 assert.equal(loaded.cargoKg,150);
 const back={...loaded,x:140,y:490,checkpoint:3,speed:0,tick:900,npcTicks:[0,0],
   cargoKg:150,cargoDelivered:false};
 assert.equal(course.validMobilityCourse(back,V.route),true);
 const unloaded=course.stepMobilityCourse(back,
   {throttle:0,steer:0,brake:true,boost:false,interact:true},
   V.carrierModelId,cat.emptyMobilityLevels(),V.route);
 assert.equal(unloaded.cargoKg,0);assert.equal(unloaded.cargoDelivered,true);
});

test('V23 external tow handles a longer derelict with slower acceleration and steering',()=>{
 const full={...course.createMobilityCourse(),x:490,y:490,heading:0,speed:45,
   checkpoint:2,cargoKg:V.originalCargoKg,tick:640,npcTicks:[0,0]};
 const empty={...full,cargoKg:0};
 assert.equal(course.validMobilityCourse(full,V.route),true);
 assert.equal(course.validMobilityCourse(empty,V.route),true);
 const steer={throttle:1,steer:1,brake:false,boost:false,interact:false};
 const heavy=course.stepMobilityCourse(full,steer,V.carrierModelId,cat.emptyMobilityLevels(),V.route);
 const noTow=course.stepMobilityCourse(empty,steer,V.carrierModelId,cat.emptyMobilityLevels(),V.route);
 assert(heavy.speed<=noTow.speed,'150kg externally towed chassis cannot accelerate faster');
 assert(Math.abs(heavy.heading)<Math.abs(noTow.heading),'a longer towed chassis turns less sharply');
 const yard=readFileSync('app/game/MobilityDrivingYard.tsx','utf8');
 assert.match(yard,/data-derelict-transported-v23/);
 assert.match(yard,/data-articulated-trailer-v24/);
 assert.match(yard,/x="-59" y="-25" width="118"/,
   'large derelict is depicted behind, not unrealistically on the short carrier deck');
});

test('only an actual successful return records a damaged whole vehicle WITHOUT granting ownership',()=>{
 const s=fixture();assert.equal(launch(s).accepted,false,'must obtain clearance first');
 const {save,result}=returned(s);
 assert.equal(save.mobilityV1.active,null);
 assert.equal(save.mobilityV1.owned.length,2,'native primary vehicles unchanged');
 assert.equal(save.mobilityV1.chassisV21,undefined);
 assert.equal(save.mobilityV1.derelictV23.commissioned,undefined);
 assert.equal(save.mobilityV1.derelictV23.recovered.runId,1);
 assert.equal(save.mobilityV1.derelictV23.recovered.cargoKg,150);
 assert.equal(save.mobilityV1.derelictV23.recovered.recoveredRevision,result.state.revision);
 assert.equal(result.clanMarks,s.profile.clanMarks,'no cash from returning a clan wreck');
 assert.equal(ledger.inspectMobilityLedger(save.mobilityV1,OWNER).status,'valid');
 assert.equal(launch(save).accepted,false,'once carried home, cannot farm this source');
});
test('failed sortie and emergency towing do not create a salvage or an instant vehicle',()=>{
 const s=fixture(),a=oath(s),authorized=next(s,a),l=launch(authorized);
 assert.equal(l.accepted,true);
 const active=next(authorized,l);
 const towed=act(active,{type:'recover',runId:active.mobilityV1.active.id});
 assert.equal(towed.accepted,true,towed.message);
 assert.equal(towed.state.derelictV23.recovered,undefined);
 assert(towed.state.recoveryDebt>=20);
 assert.equal(commission(next(active,towed)).accepted,false);
 const l2=launch(authorized),notFinished=act(next(authorized,l2),{
   type:'return',runId:l2.state.active.id});
 assert.equal(notFinished.accepted,true,notFinished.message);
 assert.equal(notFinished.state.derelictV23.recovered,undefined);
 const highDanger=next(authorized,l);
 highDanger.mobilityV1.owned[1].energy=79;
 highDanger.mobilityV1.active.course.energy=79;
 assert.equal(ledger.inspectMobilityLedger(highDanger.mobilityV1,OWNER).status,'valid');
 // A live course is already started; the next authorized deployment is gated.
 const low=next(s,oath(s));low.mobilityV1.owned[1].condition=69;
 assert.equal(launch(low).accepted,false);
});
test('paying the Forge commission creates only one inert, damaged recovered chassis',()=>{
 const s=fixture(),returnedS=returned(s).save,before=JSON.stringify(returnedS);
 const done=commission(returnedS);
 assert.equal(done.accepted,true,done.message);
 assert.equal(done.clanMarks,s.profile.clanMarks-V.restorationMarks);
 assert.equal(done.state.spentMarks,returnedS.mobilityV1.spentMarks+V.restorationMarks);
 assert.equal(done.state.owned.length,2);
 assert.equal(done.state.chassisV21,undefined);
 const vehicle=done.state.derelictV23.commissioned.vehicle;
 assert.equal(vehicle.chassisIdV21,V.chassisIdV21);
 assert.equal(vehicle.id,V.lostModelId);
 assert.equal(vehicle.acquiredBy,'quest','salvage is not a second paid shop sale');
 assert.equal(vehicle.condition,20);assert.equal(vehicle.energy,5);
 assert.equal(vehicle.distance,0);
 assert.deepEqual(vehicle.upgrades,cat.emptyMobilityLevels());
 assert.equal(chassis.chassisCountV21(done.state,V.lostModelId),2);
 assert.equal(chassis.ownedChassisV21(done.state,V.lostModelId,V.chassisIdV21).energy,5);
 assert.equal(done.state.derelictV23.commissioned.commissionRevision,done.state.revision);
 assert.equal(ledger.inspectMobilityLedger(done.state,OWNER).status,'valid');
 assert.equal(JSON.stringify(returnedS),before);
 assert.equal(commission(next(returnedS,done)).accepted,false,'the clan cannot issue a second wreck');
});
test('repaired and recharged V23 chassis drives independently; historic bike retains its stats',()=>{
 const s=fixture(),recovered=returned(s).save,commissioned=next(recovered,commission(recovered));
 const id=V.chassisIdV21;
 assert.equal(act(commissioned,{type:'start',modelId:V.lostModelId,
   loaned:false,chassisIdV21:id}).accepted,false,'inert wreck cannot launch');
 const repairCost=ledger.mobilityServiceQuote(commissioned.mobilityV1,V.lostModelId,'repair',undefined,id);
 assert(repairCost>0);
 const repaired=act(commissioned,{type:'repair',modelId:V.lostModelId,
   chassisIdV21:id,expectedCost:repairCost});
 assert.equal(repaired.accepted,true,repaired.message);
 assert.equal(repaired.state.derelictV23.commissioned.vehicle.condition,100);
 assert.equal(repaired.state.owned[0].condition,89,'other bike untouched');
 const afterRepair=next(commissioned,repaired);
 assert.equal(act(afterRepair,{type:'start',modelId:V.lostModelId,
   loaned:false,chassisIdV21:id}).accepted,false,'still requires separate energy');
 const rechargeCost=ledger.mobilityServiceQuote(afterRepair.mobilityV1,V.lostModelId,'recharge',undefined,id);
 assert(rechargeCost>0);
 const charged=act(afterRepair,{type:'recharge',modelId:V.lostModelId,
   chassisIdV21:id,expectedCost:rechargeCost});
 assert.equal(charged.accepted,true,charged.message);
 const ready=next(afterRepair,charged);
 const launched=act(ready,{type:'start',modelId:V.lostModelId,loaned:false,chassisIdV21:id});
 assert.equal(launched.accepted,true,launched.message);
 assert.equal(launched.state.active.chassisIdV21,id);
 assert.equal(ledger.inspectMobilityLedger(launched.state,OWNER).status,'valid');
 const driving=act(next(ready,launched),{type:'drive',runId:launched.state.active.id,
   inputs:[INPUT,INPUT,INPUT]});
 assert.equal(driving.accepted,true,driving.message);
 assert.equal(driving.state.owned[0].condition,89);
 assert.equal(driving.state.derelictV23.commissioned.vehicle.energy,
   driving.state.active.course.energy);
 const controller=new MobilityDriveController(launched.state);
 assert.equal(controller.step(INPUT),true);
 assert.equal(controller.flush(receipt=>ledger.actMobility(next(ready,launched),receipt)),true);
 assert.equal(controller.confirmed.active.chassisIdV21,id);
 assert.equal(ledger.inspectMobilityLedger(driving.state,OWNER).status,'valid');
});
test('V23 cannot erase the V21 physical garage cap or forge a clearance/commission',()=>{
 const s=fixture(),first=act(s,{type:'buy-chassis-v21',modelId:V.lostModelId,
    expectedCost:cat.mobilityDefinition(V.lostModelId).purchasePrice});
 assert.equal(first.accepted,true);
 const second=act(next(s,first),{type:'buy-chassis-v21',modelId:V.lostModelId,
   expectedCost:cat.mobilityDefinition(V.lostModelId).purchasePrice});
 assert.equal(second.accepted,true);
 assert.equal(oath(next(next(s,first),second)).accepted,false,
   'three real bikes fill the garage before entering the wilderness');
 const clear=next(s,oath(s));
 for(const mutate of [
  x=>x.derelictV23.siteId='sacred-ship',
  x=>x.derelictV23.ownerFinding='stolen-hero-ship',
  x=>x.derelictV23.proofTrophyId='stolen-trophy',
  x=>x.derelictV23.honorAtClearance=0,
  x=>x.derelictV23.clearanceRevision=0,
  x=>x.derelictV23.freeBike=true,
  x=>x.derelictV23.version=25,
 ]) {
  const x=structuredClone(clear.mobilityV1);mutate(x);
  assert.notEqual(ledger.inspectMobilityLedger(x,OWNER).status,'valid');
 }
 const ready=returned(fixture()).save,paid=commission(ready).state;
 for(const mutate of [
  x=>x.derelictV23.commissioned.restorationMarks=0,
  x=>x.derelictV23.commissioned.commissionRevision=x.derelictV23.recovered.recoveredRevision,
  x=>x.derelictV23.commissioned.vehicle.id='blade_fighter_viper',
  x=>x.derelictV23.commissioned.vehicle.chassisIdV21='chassis-v21-0001',
  x=>x.derelictV23.commissioned.vehicle.acquiredBy='purchase',
  x=>x.derelictV23.commissioned.vehicle.bond=100,
  x=>x.derelictV23.commissioned.vehicle.extra='free rights',
  x=>x.derelictV23.commissioned.vehicle.upgrades.drive=9,
  x=>x.spentMarks=0,
 ]) {
  const x=structuredClone(paid);mutate(x);
  assert.equal(ledger.inspectMobilityLedger(x,OWNER).status,'invalid-save');
 }
});
test('lore, user choice and source contracts are wired into the same gameplay objects',()=>{
 const garage=readFileSync('app/game/MobilityGarage.tsx','utf8');
 const yard=readFileSync('app/game/MobilityDrivingYard.tsx','utf8');
 const source=readFileSync('app/game/systems/ownershipRegistryV1.ts','utf8');
 const progression=readFileSync('app/game/systems/acquisitionProgressionV1.ts','utf8');
 assert.match(garage,/data-derelict-clearance-v23/);
 assert.match(garage,/authorize-derelict-v23/);
 assert.match(garage,/commission-derelict-v23/);
 assert.match(garage,/return-derelict-to-clan-v23/);
 assert.match(yard,/data-derelict-hauled-v23/);
 assert.match(yard,/data-derelict-transported-v23/);
 assert.match(source,/Rapatriement autorisé V23/);
 assert.match(progression,/Rapatriement du Ravin des Anciens V23/);
 assert.equal(V.lostModelId,'clan_hoverbike');
 assert.equal(V.carrierModelId,'trophy_carrier');
});

// The game must allow an honorable act without compelling property acquisition.
test('V23 can return a recovered clan vehicle to collective custody without money, XP or a private garage slot',()=>{
 const s=fixture(),recovered=returned(s).save;
 const before=JSON.stringify(recovered);
 const runId=recovered.mobilityV1.derelictV23.recovered.runId;
 const returnedToClan=act(recovered,{type:'return-derelict-to-clan-v23',runId});
 assert.equal(returnedToClan.accepted,true,returnedToClan.message);
 assert.equal(JSON.stringify(recovered),before,'no mutation before campaign save');
 assert.equal(returnedToClan.clanMarks,recovered.profile.clanMarks);
 assert.equal(returnedToClan.state.owned.length,2);
 assert.equal(returnedToClan.state.chassisV21,undefined);
 assert.equal(returnedToClan.state.derelictV23.commissioned,undefined);
 assert.deepEqual(returnedToClan.state.derelictV23.returnedToClan,
   {runId,restitutionRevision:returnedToClan.state.revision});
 assert.equal(ledger.inspectMobilityLedger(returnedToClan.state,OWNER).status,'valid');
 const saved=next(recovered,returnedToClan);
 assert.equal(commission(saved).accepted,false,'a returned clan vessel is not private property');
 assert.equal(act(saved,{type:'return-derelict-to-clan-v23',runId}).accepted,false,
   'cannot duplicate a clan donation or change its history');
 assert.equal(launch(saved).accepted,false,'same derelict cannot be carried away twice');
 for(const mutate of [
  x=>x.derelictV23.returnedToClan.runId=999,
  x=>x.derelictV23.returnedToClan.restitutionRevision=x.derelictV23.recovered.recoveredRevision,
  x=>x.derelictV23.returnedToClan.extra='new vehicle',
  x=>x.derelictV23.commissioned={runId,restorationMarks:210,commissionRevision:999,vehicle:{}},
 ]) {
   const forged=structuredClone(returnedToClan.state);mutate(forged);
   assert.equal(ledger.inspectMobilityLedger(forged,OWNER).status,'invalid-save');
 }
});
