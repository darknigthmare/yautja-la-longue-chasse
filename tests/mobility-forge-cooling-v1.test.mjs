import test from 'node:test';
import assert from 'node:assert/strict';
import { mobilitySourceLoader } from './mobility/load-source.mjs';

const load=mobilitySourceLoader();
const m=load('app/game/systems/mobility/ledger.ts');
const d=load('app/game/systems/mobility/catalogue.ts');
const OWNER='2026-12-07T08:00:00.000Z';
const BIKE=m.FORGE_DELIVERY_MODEL;
const base=(cooling=0)=>{
  const state=m.createMobilityLedger(OWNER);
  state.circulationPermit=true;
  state.nextRunId=2;
  state.spentMarks=420+d.MOBILITY_MODULES.filter(x=>x.id==='cooling').reduce((sum,mod)=>
    sum+Array.from({length:cooling},(_,n)=>mod.price*2**n).reduce((a,b)=>a+b,0),0);
  state.forgeDelivery={runId:1,marks:m.FORGE_DELIVERY_MARKS};
  state.owned.push({id:BIKE,acquiredBy:'purchase',condition:83,energy:67,bond:0,
    upgrades:{drive:1,armor:0,cargo:1,cooling},distance:387.5});
  assert.equal(m.inspectMobilityLedger(state,OWNER).status,'valid');
  return {createdAt:OWNER,prologue:null,profile:{clanMarks:1200,rankId:'blooded',honor:300},mobilityV1:state};
};
const run=(save,overrides={})=>m.actMobility(save,{
  type:'claim-forge-cooling',runId:save.mobilityV1.forgeDelivery?.runId ?? 1,
  expectedRevision:save.mobilityV1.revision,ownerCreatedAt:OWNER,...overrides,
});
test('a completed physical Forge delivery offers one salvage cooling module on the same bike',()=>{
  const save=base(),previous=JSON.stringify(save);
  const offer=m.mobilityForgeCoolingOfferV1(save.mobilityV1);
  assert.equal(offer.eligible,true,offer.reason);
  assert.equal(offer.runId,1);
  const original=d.mobilityStats(BIKE,save.mobilityV1.owned[0].upgrades);
  const done=run(save);
  assert.equal(done.accepted,true,done.message);
  assert.equal(done.clanMarks,save.profile.clanMarks,'no purchase price or bonus marks');
  assert.equal(JSON.stringify(save),previous,'pure reducer retains original save');
  const after=done.state;
  assert.equal(after.revision,save.mobilityV1.revision+1);
  assert.deepEqual(after.forgeCoolingRewardV1,{
    runId:1,modelId:BIKE,module:'cooling',priorLevel:0,newLevel:1,
  });
  assert.equal(after.owned.length,1,'no extra vehicle');
  assert.equal(after.owned[0].condition,83,'no free repair');
  assert.equal(after.owned[0].energy,67,'no free recharge');
  assert.equal(after.owned[0].distance,387.5,'no odometer reset');
  assert.equal(after.owned[0].upgrades.cooling,1);
  assert.equal(m.inspectMobilityLedger(after,OWNER).status,'valid');
  const improved=d.mobilityStats(BIKE,after.owned[0].upgrades);
  assert(improved.cooling>original.cooling,'the real game formula reflects the installed module');
  assert.equal(after.spentMarks,save.mobilityV1.spentMarks,'no money spent on earned part');
});
test('stale commands, foreign save owner and repeat redemption never produce a second module',()=>{
  const save=base(),done=run(save);
  assert.equal(done.accepted,true);
  assert.equal(run(save,{expectedRevision:100}).accepted,false);
  assert.equal(run(save,{ownerCreatedAt:'another-save'}).accepted,false);
  assert.equal(run(save,{runId:2}).accepted,false);
  const second={...save,mobilityV1:done.state};
  assert.equal(m.mobilityForgeCoolingOfferV1(second.mobilityV1).eligible,false);
  const repeated=run(second);
  assert.equal(repeated.accepted,false);
  assert.equal(repeated.state,null);
  assert.equal(done.state.owned[0].upgrades.cooling,1);
});
test('the reward cannot overfill cooling cap or bypass garage repairs and unsettled debt',()=>{
  assert.equal(m.mobilityForgeCoolingOfferV1(base(3).mobilityV1).eligible,false);
  assert.equal(run(base(3)).accepted,false);
  const busy=base();
  busy.mobilityV1.nextRunId=3;
  busy.mobilityV1.active={id:2,modelId:BIKE,loaned:false,
    course:{x:140,y:490,heading:0,speed:0,tick:0,energy:67,heat:0,condition:83,
      distance:0,impacts:0,hitCooldown:0,npcTicks:[0,0],checkpoint:0,cargoKg:0,cargoDelivered:false,overheated:false}};
  assert.equal(m.inspectMobilityLedger(busy.mobilityV1,OWNER).status,'valid');
  assert.equal(run(busy).accepted,false);
  const debt=base();debt.mobilityV1.recoveryDebt=21;
  assert.equal(m.inspectMobilityLedger(debt.mobilityV1,OWNER).status,'valid');
  assert.equal(run(debt).accepted,false);
  const unearned=base();delete unearned.mobilityV1.forgeDelivery;
  assert.equal(m.inspectMobilityLedger(unearned.mobilityV1,OWNER).status,'valid');
  assert.equal(m.mobilityForgeCoolingOfferV1(unearned.mobilityV1).eligible,false);
  assert.equal(run(unearned,{runId:1}).accepted,false);
});
test('old saves stay readable; tampering with receipt or module level blocks the whole write',()=>{
  const old=base().mobilityV1;
  assert.equal(m.inspectMobilityLedger(old,OWNER).status,'valid');
  const grant=run(base()).state;
  for(const mutate of [
    r=>r.forgeCoolingRewardV1.runId=2,
    r=>r.forgeCoolingRewardV1.modelId='blade_fighter_viper',
    r=>r.forgeCoolingRewardV1.module='armor',
    r=>r.forgeCoolingRewardV1.priorLevel=3,
    r=>r.forgeCoolingRewardV1.newLevel=3,
    r=>r.forgeCoolingRewardV1.unexpected=true,
    r=>r.owned[0].upgrades.cooling=0,
    r=>delete r.forgeDelivery,
  ]) {
    const invalid=structuredClone(grant);
    mutate(invalid);
    assert.equal(m.inspectMobilityLedger(invalid,OWNER).status,'invalid-save');
  }
});
test('an already upgraded bike only gains one next level, not a full preset',()=>{
  const save=base(2);
  const before=structuredClone(save.mobilityV1.owned[0].upgrades);
  const done=run(save);
  assert.equal(done.accepted,true,done.message);
  assert.equal(done.state.owned[0].upgrades.cooling,3);
  assert.equal(done.state.forgeCoolingRewardV1.priorLevel,2);
  assert.equal(done.state.forgeCoolingRewardV1.newLevel,3);
  assert.equal(done.state.owned[0].upgrades.drive,before.drive);
  assert.equal(done.state.owned[0].upgrades.armor,before.armor);
  assert.equal(done.state.owned[0].upgrades.cargo,before.cargo);
});
