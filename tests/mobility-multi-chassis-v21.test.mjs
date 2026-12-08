import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {mobilitySourceLoader} from './mobility/load-source.mjs';

const load=mobilitySourceLoader();
const ledger=load('app/game/systems/mobility/ledger.ts');
const chassis=load('app/game/systems/mobility/chassisV21.ts');
const catalogue=load('app/game/systems/mobility/catalogue.ts');
const livery=load('app/game/systems/mobility/vehicleLiveryV20.ts');
const workshop=load('app/game/systems/mobility/workshop.ts');
const {MobilityDriveController}=load('app/game/systems/mobility/controller.ts');
const OWNER='2026-12-08T09:18:00.000Z';
const BIKE=ledger.FORGE_DELIVERY_MODEL;
const PRICE=catalogue.mobilityDefinition(BIKE).purchasePrice;
const INPUT={throttle:1,steer:0,brake:false,boost:false,interact:false};

function fixture(){
 const state=ledger.createMobilityLedger(OWNER);
 state.circulationPermit=true;state.spentMarks=PRICE;
 state.owned.push({id:BIKE,acquiredBy:'purchase',condition:74,energy:65,bond:0,
  upgrades:{drive:2,armor:1,cargo:1,cooling:0},distance:418,
  liveryV20:{body:'#335566',trim:null,signal:null}});
 assert.equal(ledger.inspectMobilityLedger(state,OWNER).status,'valid');
 return {createdAt:OWNER,prologue:null,profile:{clanMarks:5000,rankId:'blooded',honor:100},
   mobilityV1:state};
}
const command=(s,order)=>ledger.actMobility(s,{
 // Preserve deliberately stale or foreign values supplied by rejection tests.
 ownerCreatedAt:s.createdAt,expectedRevision:s.mobilityV1.revision,...order,
});
const advance=(s,result)=>({...s,profile:{...s.profile,clanMarks:result.clanMarks},mobilityV1:result.state});
const buy=s=>command(s,{type:'buy-chassis-v21',modelId:BIKE,expectedCost:PRICE});

test('V21 buys a genuinely second and third chassis with separate strict paid receipts',()=>{
 const s=fixture(),original=JSON.stringify(s);
 const a=buy(s);
 assert.equal(a.accepted,true,a.message);
 assert.equal(JSON.stringify(s),original,'native reducer cannot mutate original save');
 assert.equal(a.state.owned.length,1,'legacy primary unchanged and remains first physical vehicle');
 assert.equal(a.state.chassisV21.version,1);
 assert.equal(a.state.chassisV21.nextSerial,2);
 assert.equal(a.state.chassisV21.entries.length,1);
 assert.equal(a.state.chassisV21.entries[0].chassisIdV21,'chassis-v21-0001');
 assert.equal(a.state.chassisV21.entries[0].purchaseRevisionV21,1);
 assert.equal(a.state.chassisV21.entries[0].purchaseCostV21,PRICE);
 assert.equal(a.state.chassisV21.entries[0].condition,100);
 assert.equal(a.state.chassisV21.entries[0].energy,100);
 assert.equal(a.state.chassisV21.entries[0].distance,0);
 assert.equal(a.state.owned[0].condition,74);
 assert.equal(a.state.owned[0].distance,418);
 assert.equal(a.clanMarks,s.profile.clanMarks-PRICE);
 assert.equal(a.state.spentMarks,2*PRICE);
 assert.equal(chassis.chassisCountV21(a.state,BIKE),2);
 assert.equal(ledger.inspectMobilityLedger(a.state,OWNER).status,'valid');
 const b=buy(advance(s,a));
 assert.equal(b.accepted,true,b.message);
 assert.equal(b.state.chassisV21.entries[1].chassisIdV21,'chassis-v21-0002');
 assert.equal(b.state.chassisV21.nextSerial,3);
 assert.equal(chassis.chassisCountV21(b.state,BIKE),3);
 assert.equal(b.state.owned.length,1);
 assert.equal(ledger.inspectMobilityLedger(b.state,OWNER).status,'valid');
 assert.equal(buy(advance(s,b)).accepted,false,'3 physical vehicles per model is the real cap');
});

test('V21 rejects free/unowned models, wrong ranks, debt, driving and repeat or forged purchases',()=>{
 const s=fixture();
 for(const order of [
   {type:'buy-chassis-v21',modelId:BIKE,expectedCost:0},
   {type:'buy-chassis-v21',modelId:'ghost_vehicle',expectedCost:PRICE},
   {type:'buy-chassis-v21',modelId:'scout_grav_sled',expectedCost:PRICE},
 ])assert.equal(command(s,order).accepted,false,JSON.stringify(order));
 const wrong={...s,mobilityV1:{...s.mobilityV1,owned:[]}};
 assert.equal(command(wrong,{type:'buy-chassis-v21',modelId:BIKE,expectedCost:PRICE}).accepted,false);
 const permit={...s,mobilityV1:{...s.mobilityV1,circulationPermit:false}};
 assert.equal(buy(permit).accepted,false);
 const debt={...s,mobilityV1:{...s.mobilityV1,recoveryDebt:25}};
 assert.equal(buy(debt).accepted,false);
 const rank={...s,profile:{...s.profile,rankId:'young-blood'}};
 assert.equal(buy(rank).accepted,false);
 const marks={...s,profile:{...s.profile,clanMarks:PRICE-1}};
 assert.equal(buy(marks).accepted,false);
 const paid=buy(s);
 assert.equal(command(advance(s,paid),{type:'buy-chassis-v21',modelId:BIKE,
  expectedCost:PRICE,expectedRevision:0}).accepted,false);
 assert.equal(command(s,{type:'buy-chassis-v21',modelId:BIKE,
  expectedCost:PRICE,ownerCreatedAt:'another-save'}).accepted,false);
 const driven=command(s,{type:'start',modelId:BIKE,loaned:false});
 assert.equal(driven.accepted,true,driven.message);
 assert.equal(buy(advance(s,driven)).accepted,false,'never buy while already driving');
});

test('V21 paints, repairs and upgrades ONLY the selected extra physical instance',()=>{
 const s=fixture(),bought=buy(s),current=advance(s,bought),id='chassis-v21-0001';
 const expected=ledger.mobilityServiceQuote(current.mobilityV1,BIKE,'upgrade','armor',id);
 assert.equal(expected,catalogue.MOBILITY_MODULES.find(m=>m.id==='armor').price);
 assert.equal(workshop.mobilityUpgradePreview(current.mobilityV1,BIKE,'armor',id).level,1);
 const result=command(current,{type:'upgrade',modelId:BIKE,module:'armor',
   expectedCost:expected,chassisIdV21:id});
 assert.equal(result.accepted,true,result.message);
 assert.equal(result.state.chassisV21.entries[0].upgrades.armor,1);
 assert.equal(result.state.owned[0].upgrades.armor,1);
 assert.equal(result.state.owned[0].upgrades.drive,2);
 const after=advance(current,result);
 const paint=command(after,{type:'paint',modelId:BIKE,chassisIdV21:id,
   expectedCost:livery.VEHICLE_LIVERY_COST_V20,
   paint:{body:'#aabbcc',trim:'#ddbb88',signal:'#3388ff'}});
 assert.equal(paint.accepted,true,paint.message);
 assert.equal(paint.state.chassisV21.entries[0].liveryV20.body,'#aabbcc');
 assert.equal(paint.state.owned[0].liveryV20.body,'#335566');
 assert.equal(command(after,{type:'paint',modelId:BIKE,chassisIdV21:'chassis-v21-9999',
   expectedCost:livery.VEHICLE_LIVERY_COST_V20,
   paint:{body:'#aabbcc',trim:null,signal:null}}).accepted,false);
 const low=structuredClone(paint.state);
 low.chassisV21.entries[0].condition=70;
 const fixed=command({...after,mobilityV1:low,profile:{...after.profile,clanMarks:paint.clanMarks}},
   {type:'repair',modelId:BIKE,chassisIdV21:id,
    expectedCost:ledger.mobilityServiceQuote(low,BIKE,'repair',undefined,id)});
 assert.equal(fixed.accepted,true,fixed.message);
 assert.equal(fixed.state.chassisV21.entries[0].condition,100);
 assert.equal(fixed.state.owned[0].condition,74,'old bike not repaired for free');
 assert.equal(chassis.ownedChassisV21(fixed.state,BIKE,'chassis-v21-0001').id,BIKE);
 assert.equal(chassis.ownedChassisV21(fixed.state,BIKE,'chassis-v21-9999'),null);
});

test('V21 starts the selected chassis, applies its modules and records actual wear',()=>{
 const s=fixture(),bought=buy(s),current=advance(s,bought),id='chassis-v21-0001';
 const launched=command(current,{type:'start',modelId:BIKE,loaned:false,chassisIdV21:id});
 assert.equal(launched.accepted,true,launched.message);
 assert.equal(launched.state.active.chassisIdV21,id);
 assert.equal(launched.state.active.course.energy,100);
 assert.equal(launched.state.active.course.condition,100);
 assert.equal(ledger.inspectMobilityLedger(launched.state,OWNER).status,'valid');
 const original=JSON.stringify(launched.state.owned[0]);
 const game=advance(current,launched);
 const driving=command(game,{type:'drive',runId:launched.state.active.id,inputs:[INPUT,INPUT,INPUT]});
 assert.equal(driving.accepted,true,driving.message);
 assert.equal(JSON.stringify(driving.state.owned[0]),original,'primary chassis untouched by extra run');
 assert.equal(driving.state.active.chassisIdV21,id);
 assert.equal(driving.state.chassisV21.entries[0].energy,driving.state.active.course.energy);
 assert(driving.state.chassisV21.entries[0].distance>=0);
 assert.equal(ledger.inspectMobilityLedger(driving.state,OWNER).status,'valid');
 const controller=new MobilityDriveController(launched.state);
 assert.equal(controller.step(INPUT),true);
 const flush=controller.flush(receipt=>ledger.actMobility(game,receipt));
 assert.equal(flush,true,'predictive controller must reconcile the selected real chassis');
 assert.equal(controller.confirmed.active.chassisIdV21,id);
 const forbidden=command(current,{type:'start',modelId:BIKE,loaned:false,
   chassisIdV21:id,route:'forge-delivery'});
 assert.equal(forbidden.accepted,false,'unique Sevrak/Forge reward stays with the historical bike');
});

test('V21 receipt and active-run tampering invalidates saves without erasing old saves',()=>{
 const s=fixture(),a=buy(s);
 assert.equal(ledger.inspectMobilityLedger(s.mobilityV1,OWNER).status,'valid');
 const base=a.state;
 const changes=[
   state=>state.chassisV21.nextSerial=9,
   state=>state.chassisV21.entries[0].chassisIdV21='__proto__',
   state=>state.chassisV21.entries[0].purchaseCostV21=0,
   state=>state.chassisV21.entries[0].purchaseRevisionV21=9999,
   state=>state.chassisV21.entries[0].acquiredBy='quest',
   state=>state.chassisV21.entries[0].upgrades.armor=4,
   state=>state.chassisV21.entries[0].liveryV20={body:'url(bad)',trim:null,signal:null},
   state=>state.chassisV21.entries[0].foreignKey=1,
   state=>state.chassisV21.entries.push(structuredClone(state.chassisV21.entries[0])),
   state=>state.chassisV21.version=2,
   state=>state.spentMarks=0,
 ];
 for(const change of changes){
   const altered=structuredClone(base);change(altered);
   assert.notEqual(ledger.inspectMobilityLedger(altered,OWNER).status,'valid',
     JSON.stringify(altered.chassisV21?.entries?.[0]));
 }
 const launched=command(advance(s,a),{type:'start',modelId:BIKE,loaned:false,
   chassisIdV21:'chassis-v21-0001'});
 const wrong=structuredClone(launched.state);
 wrong.active.chassisIdV21='chassis-v21-9999';
 assert.equal(ledger.inspectMobilityLedger(wrong,OWNER).status,'invalid-save');
 const wrongLoan=structuredClone(launched.state);wrongLoan.active.loaned=true;
 assert.equal(ledger.inspectMobilityLedger(wrongLoan,OWNER).status,'invalid-save');
});

test('real garage, driving controller, overlay and ownership registry all use the same V21 identity',()=>{
 const garage=readFileSync('app/game/MobilityGarage.tsx','utf8');
 const yard=readFileSync('app/game/MobilityDrivingYard.tsx','utf8');
 const controller=readFileSync('app/game/systems/mobility/controller.ts','utf8');
 const registry=readFileSync('app/game/systems/ownershipRegistryV1.ts','utf8');
 const progression=readFileSync('app/game/systems/acquisitionProgressionV1.ts','utf8');
 assert.match(garage,/buy-chassis-v21/);
 assert.match(garage,/data-owned-chassis-v21/);
 assert.match(garage,/chassisArg/);
 assert.match(yard,/data-physical-chassis-v21/);
 assert.match(yard,/data-mobility-module-overlay-v21/);
 assert.match(yard,/ownedChassisV21/);
 assert.match(controller,/state.active.chassisIdV21!==active.chassisIdV21/);
 assert.match(registry,/Achat de châssis V21/);
 assert.match(registry,/!machines\.state\.active\.chassisIdV21/,
  'primary vehicle cannot appear deployed alongside another chassis of same model');
 assert.match(progression,/vehicle-instance:/);
 assert.match(progression,/chassis.purchaseCostV21/);
 assert.match(progression,/mobileStats\(model,chassis\)/);
});

test('V21 physical recovery archives the exact chassis and bills towing without restoring it',()=>{
 const s=fixture(),purchased=buy(s),current=advance(s,purchased),id='chassis-v21-0001';
 const launched=command(current,{type:'start',modelId:BIKE,loaned:false,chassisIdV21:id});
 assert.equal(launched.accepted,true,launched.message);
 const running=advance(current,launched);
 const simulated=command(running,{type:'drive',runId:launched.state.active.id,
  inputs:Array.from({length:12},()=>({...INPUT}))});
 assert.equal(simulated.accepted,true,simulated.message);
 const beforeExtra=structuredClone(simulated.state.chassisV21.entries[0]);
 const beforePrimary=structuredClone(simulated.state.owned[0]);
 const recovered=command(advance(running,simulated),{type:'recover',runId:launched.state.active.id});
 assert.equal(recovered.accepted,true,recovered.message);
 assert.equal(recovered.state.active,null);
 assert.equal(recovered.state.lastReport.chassisIdV21,id);
 assert.equal(recovered.state.lastReport.modelId,BIKE);
 assert.equal(recovered.state.lastReport.result,'recovered');
 assert(recovered.state.recoveryDebt>=20);
 assert.deepEqual(recovered.state.chassisV21.entries[0],beforeExtra,
  'towing never fixes or resets the actual transported vehicle');
 assert.deepEqual(recovered.state.owned[0],beforePrimary,
  'another bike is not changed by recovering the extra one');
 assert.equal(ledger.inspectMobilityLedger(recovered.state,OWNER).status,'valid');
 const debtSave=advance(running,recovered);
 assert.equal(buy(debtSave).accepted,false,'unpaid towing locks additional purchases');
 const paid=command(debtSave,{type:'settle-recovery',expectedCost:recovered.state.recoveryDebt});
 assert.equal(paid.accepted,true,paid.message);
 assert.equal(paid.state.recoveryDebt,0);
 assert.deepEqual(paid.state.chassisV21.entries[0],beforeExtra,'payment never repairs the bike');
 assert.equal(ledger.inspectMobilityLedger(paid.state,OWNER).status,'valid');
});
