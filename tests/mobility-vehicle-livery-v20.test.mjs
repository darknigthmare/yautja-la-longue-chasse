import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mobilitySourceLoader} from './mobility/load-source.mjs';

const load=mobilitySourceLoader();
const ledger=load('app/game/systems/mobility/ledger.ts');
const livery=load('app/game/systems/mobility/vehicleLiveryV20.ts');
const catalogue=load('app/game/systems/mobility/catalogue.ts');
const OWNER='2026-12-08T08:30:00.000Z';
const BIKE=ledger.FORGE_DELIVERY_MODEL;
const PAINT={body:'#406E79',trim:'#B78A56',signal:'#7BC8D6'};

function campaign(){
 const owned=ledger.createMobilityLedger(OWNER);
 owned.circulationPermit=true;
 owned.spentMarks=420;
 owned.owned.push({id:BIKE,acquiredBy:'purchase',condition:74,energy:61,bond:0,
   upgrades:{drive:1,armor:2,cargo:1,cooling:0},distance:358});
 assert.equal(ledger.inspectMobilityLedger(owned,OWNER).status,'valid');
 return {createdAt:OWNER,prologue:null,
   profile:{clanMarks:180,rankId:'blooded',honor:1400},mobilityV1:owned};
}
const paint=(save,color=PAINT,patch={})=>ledger.actMobility(save,{
 type:'paint',modelId:BIKE,paint:color,
 expectedCost:livery.VEHICLE_LIVERY_COST_V20,ownerCreatedAt:save.createdAt,
 expectedRevision:save.mobilityV1.revision,...patch,
});
test('real garage repaints an already owned bike, pays once and preserves every physical stat',()=>{
 const save=campaign(),before=JSON.stringify(save);
 const stats=catalogue.mobilityStats(BIKE,save.mobilityV1.owned[0].upgrades,save.mobilityV1.owned[0].condition);
 const done=paint(save);
 assert.equal(done.accepted,true,done.message);
 assert.equal(JSON.stringify(save),before,'pure reducer must not mutate the source save');
 assert.equal(done.state.revision,1);
 assert.equal(done.clanMarks,180-livery.VEHICLE_LIVERY_COST_V20);
 assert.equal(done.state.spentMarks,420+livery.VEHICLE_LIVERY_COST_V20);
 assert.equal(done.state.owned.length,1);
 const result=done.state.owned[0];
 assert.equal(result.id,BIKE);
 assert.equal(result.condition,74);
 assert.equal(result.energy,61);
 assert.equal(result.distance,358);
 assert.deepEqual(result.upgrades,save.mobilityV1.owned[0].upgrades);
 assert.deepEqual(catalogue.mobilityStats(BIKE,result.upgrades,result.condition),stats);
 assert.deepEqual(result.liveryV20,{body:'#406e79',trim:'#b78a56',signal:'#7bc8d6'});
 assert.equal(ledger.inspectMobilityLedger(done.state,OWNER).status,'valid');
});

test('same colour, stale revision, wrong receipt/cost and foreign campaign do not debit or clone a bike',()=>{
 const save=campaign(),done=paint(save),again={...save,mobilityV1:done.state,
   profile:{...save.profile,clanMarks:done.clanMarks}};
 assert.equal(paint(again).accepted,false,'repainting same colors must be no-op');
 assert.equal(paint(again,PAINT,{expectedRevision:0}).accepted,false);
 assert.equal(paint(again,PAINT,{ownerCreatedAt:'foreign'}).accepted,false);
 assert.equal(paint(again,{body:'#234567',trim:null,signal:null},{expectedCost:0}).accepted,false);
 assert.equal(paint(again,PAINT,{modelId:'nonexistent'}).accepted,false);
 assert.equal(done.state.owned.length,1);
 assert.equal(done.state.spentMarks,438);
});
test('paint never turns a catalogue item, borrowed machine or mount into property',()=>{
 const save=campaign();
 const unknown=paint(save,PAINT,{modelId:'unknown-model'});
 assert.equal(unknown.accepted,false);
 const other=catalogue.MOBILITY_CATALOGUE.find(x=>x.kind==='machine'&&x.id!==BIKE);
 assert.equal(paint(save,PAINT,{modelId:other.id}).accepted,false,'catalogue is not ownership');
 const mounted=catalogue.MOBILITY_CATALOGUE.find(x=>x.kind==='mount');
 assert.equal(paint(save,PAINT,{modelId:mounted.id}).accepted,false,'animal paint is different');
 const debt=campaign();debt.mobilityV1.recoveryDebt=14;
 assert.equal(paint(debt).accepted,false);
 const blocked=campaign();blocked.mobilityV1.circulationPermit=false;
 assert.equal(paint(blocked).accepted,false);
 const poor=campaign();poor.profile.clanMarks=17;
 assert.equal(paint(poor).accepted,false);
 const noRank=campaign();noRank.profile.rankId='young-blood';
 assert.equal(paint(noRank).accepted,false);
 const active=campaign();active.mobilityV1.nextRunId=2;
 active.mobilityV1.active={id:1,modelId:BIKE,loaned:false,
  course:{x:140,y:490,heading:0,speed:0,tick:0,energy:61,heat:0,condition:74,
   distance:0,impacts:0,hitCooldown:0,npcTicks:[0,0],checkpoint:0,cargoKg:0,cargoDelivered:false,overheated:false}};
 assert.equal(ledger.inspectMobilityLedger(active.mobilityV1,OWNER).status,'valid');
 assert.equal(paint(active).accepted,false,'real drive must be parked before garage');
});

test('legacy save is readable, forged extra fields or pigment invalidates future writes',()=>{
 const save=campaign();
 assert.equal(ledger.inspectMobilityLedger(save.mobilityV1,OWNER).status,'valid');
 const done=paint(save).state;
 for(const change of [
   x=>x.owned[0].liveryV20.body='url(evil)',
   x=>x.owned[0].liveryV20.signal='red',
   x=>x.owned[0].liveryV20.extra='#AABBCC',
   x=>delete x.owned[0].liveryV20.trim,
   x=>x.owned[0].liveryV20=null,
   x=>x.owned[0].bogus='fake property',
   x=>x.owned.push(structuredClone(x.owned[0])),
 ]) {
   const altered=structuredClone(done);change(altered);
   assert.equal(ledger.inspectMobilityLedger(altered,OWNER).status,'invalid-save');
 }
 assert.equal(paint(save,{body:'url(bad)',trim:'#B78A56',signal:'#7BC8D6'}).accepted,false);
});
test('returning to original is a real paid service, without losing installed modules',()=>{
 const save=campaign();const first=paint(save),next={...save,mobilityV1:first.state,
   profile:{...save.profile,clanMarks:first.clanMarks}};
 const cleared=paint(next,livery.DEFAULT_VEHICLE_LIVERY_V20);
 assert.equal(cleared.accepted,true);
 assert.equal(cleared.state.owned[0].liveryV20,undefined);
 assert.equal(cleared.clanMarks,180-2*livery.VEHICLE_LIVERY_COST_V20);
 assert.deepEqual(cleared.state.owned[0].upgrades,save.mobilityV1.owned[0].upgrades);
 assert.equal(paint({...next,mobilityV1:cleared.state,
   profile:{...next.profile,clanMarks:cleared.clanMarks}},livery.DEFAULT_VEHICLE_LIVERY_V20).accepted,false);
});
test('V20 used in actual garage service and driving SVG, not an imaginary instant unlock',()=>{
 const garage=readFileSync('app/game/MobilityGarage.tsx','utf8');
 const yard=readFileSync('app/game/MobilityDrivingYard.tsx','utf8');
 const editor=readFileSync('app/game/MobilityLiveryPanelV20.tsx','utf8');
 assert.match(garage,/type:'paint'/);
 assert.match(garage,/owned&&model.kind==='machine'/);
 assert.match(yard,/data-owned-vehicle-livery-v20/);
 assert.match(yard,/active.loaned\?null/);
 assert.match(editor,/data-vehicle-paint-commit-v20/);
 assert.match(editor,/VEHICLE_LIVERY_COST_V20/);
});
