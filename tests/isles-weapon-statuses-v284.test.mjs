import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {build,stop} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesWeaponStatusesV284';
  export * from './app/game/systems/phgWeaponBurnV275';
  export * from './app/game/systems/weaponModelGameplay';
  export * from './app/game/isles/islesBossV1';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));stop();
const bossRules=JSON.parse(await readFile("app/game/data/islesBossesV1.json","utf8"));
const CITY={weaponId:"wrist-cannon",modelId:"city-wrist-launcher-phg",contact:"projectile"};
const FATHER={weaponId:"sword",modelId:"father-yautja-sword-phg",contact:"blade"};
const SAMURAI={weaponId:"sword",modelId:"samurai-katana-phg",contact:"blade"};
const target=(extra={})=>({id:"prey",health:90,active:true,...extra});
const receipt=(model,extra={})=>({targetId:"prey",healthBefore:100,healthAfter:90,source:"hunter",...model,...extra});
const fresh=()=>G.createIslesWeaponStatusesV284();
const confirm=(state,model,extra={})=>G.confirmIslesWeaponStatusContactV284(state,receipt(model,extra));
const views=state=>G.islesWeaponStatusViewsV284(state);
const step=(state,dt,extra={})=>G.stepIslesWeaponStatusesV284(state,{dt,targets:[target()],...extra});
const total=pulses=>pulses.reduce((sum,pulse)=>sum+pulse.amount,0);

test("confirmed surviving contacts install the actual native profiles without immediate damage",()=>{
  for(const model of [CITY,FATHER,SAMURAI]){
    const state=fresh(),contact=Object.freeze(receipt(model));
    assert.equal(G.confirmIslesWeaponStatusContactV284(state,contact),true);
    const view=views(state)[0];
    if(model===SAMURAI)assert.deepEqual(view.bleed,G.applyWeaponBleed(null,model.weaponId,model.modelId));
    else assert.deepEqual(view.burn,G.applyWeaponBurnV275(null,model.weaponId,model.modelId,model.contact));
    assert.deepEqual(step(state,0),[]);
    assert.equal(contact.healthAfter,90,"the status owner never mutates authoritative health");
  }
});

test("throws, wrong model families, support attacks and unsupported contacts cannot install effects",()=>{
  const invalid=[receipt(FATHER,{contact:"throw"}),receipt(SAMURAI,{contact:"throw"}),receipt(CITY,{contact:"blade"}),
    receipt(FATHER,{contact:"projectile"}),receipt(SAMURAI,{contact:"projectile"}),receipt(SAMURAI,{weaponId:"wristblades"}),
    receipt(FATHER,{modelId:"elder-sword-phg"}),receipt(FATHER,{source:"hound"}),receipt(FATHER,{source:"companion"})];
  for(const contact of invalid){const state=fresh();assert.equal(G.confirmIslesWeaponStatusContactV284(state,contact),false);assert.deepEqual(views(state),[]);}
});

test("zero, blocked, healed, nonfinite and fatal contacts cannot manufacture a status",()=>{
  for(const health of [{healthAfter:100},{healthAfter:101},{healthAfter:0},{healthBefore:0},{healthBefore:NaN},
    {healthAfter:NaN},{healthBefore:Infinity},{healthAfter:Infinity}]){
    const state=fresh();assert.equal(confirm(state,FATHER,health),false);assert.deepEqual(views(state),[]);
  }
  const state=fresh();confirm(state,SAMURAI);
  assert.equal(confirm(state,FATHER,{healthBefore:2,healthAfter:0}),false);
  assert.equal(state.targets.size,0,"a confirmed death clears effects immediately");
});

test("coarse and fine steps preserve the native bounded damage, duration and launch attribution",()=>{
  for(const model of [CITY,FATHER,SAMURAI]){
    const coarse=fresh(),fine=fresh();confirm(coarse,model);confirm(fine,model);
    const expected=model===SAMURAI?G.tickWeaponBleed(G.applyWeaponBleed(null,model.weaponId,model.modelId),20)
      :G.tickWeaponBurnV275(G.applyWeaponBurnV275(null,model.weaponId,model.modelId,model.contact),20);
    const all=step(coarse,20);let fineDamage=0;
    for(let i=0;i<500;i++)fineDamage+=total(step(fine,.01));
    assert.equal(total(all),expected.damage);assert.equal(fineDamage,expected.damage);
    assert.equal(all.reduce((sum,pulse)=>sum+pulse.pulses,0),expected.pulses);
    for(const pulse of all){assert.equal(pulse.weapon,model.weaponId);assert.equal(pulse.weaponModelId,model.modelId);
      assert.equal(pulse.melee,model.contact==="blade");assert.equal(pulse.source,"hunter");assert.equal(pulse.restrain,0);assert.equal(pulse.pull,0);}
    assert.deepEqual(views(coarse),[]);assert.deepEqual(views(fine),[]);assert.deepEqual(step(coarse,20),[]);
  }
});

test("pause, stopped sessions, inactive targets and invalid time do not accumulate pulses",()=>{
  const state=fresh();confirm(state,FATHER);confirm(state,SAMURAI);step(state,.2);
  const before=views(state);
  for(const extra of [{paused:true},{stopped:true},{targets:[target({active:false})]}]){
    assert.deepEqual(step(state,50,extra),[]);assert.deepEqual(views(state),before);
  }
  for(const dt of [-1,0,NaN,Infinity]){assert.deepEqual(step(state,dt),[]);assert.deepEqual(views(state),before);}
  assert.equal(total(step(state,.3)),2.5,"the paused interval did not catch up on resume");
});

test("Samurai stacks and refresh cadence come from the native wound helper",()=>{
  const state=fresh();confirm(state,SAMURAI);step(state,.6);
  let native=G.tickWeaponBleed(G.applyWeaponBleed(null,"sword",SAMURAI.modelId),.6).state;
  for(let i=0;i<8;i++){confirm(state,SAMURAI);native=G.applyWeaponBleed(native,"sword",SAMURAI.modelId);}
  assert.deepEqual(views(state)[0].bleed,native);assert.equal(views(state)[0].bleed.stacks,3);
  const pulse=step(state,.4);assert.equal(total(pulse),G.tickWeaponBleed(native,.4).damage);
  assert.equal(pulse[0].pulses,1,"refresh did not postpone the wound's pending pulse");
});

test("model changes preserve inflicted identity and native burn replacement preserves cadence",()=>{
  const state=fresh(),contact=receipt(FATHER);G.confirmIslesWeaponStatusContactV284(state,contact);
  contact.modelId="elder-sword-phg";contact.weaponId="wristblades";
  assert.equal(views(state)[0].burn.modelId,FATHER.modelId);
  step(state,.25);const pending=views(state)[0].burn;
  confirm(state,{weaponId:"sword",modelId:"elder-sword-phg",contact:"blade"});
  assert.deepEqual(views(state)[0].burn,pending,"another ordinary hit cannot refresh the burn");
  confirm(state,CITY);
  const expected=G.applyWeaponBurnV275(pending,CITY.weaponId,CITY.modelId,"projectile");
  assert.deepEqual(views(state)[0].burn,expected);
  const pulse=step(state,.25)[0];assert.equal(pulse.weaponModelId,CITY.modelId);assert.equal(pulse.melee,false);assert.equal(pulse.amount,2);
});

test("coexisting wounds and burns use the native order and their own clocks",()=>{
  const state=fresh();confirm(state,FATHER);confirm(state,SAMURAI);
  const pulses=step(state,1);
  assert.deepEqual(pulses.map(pulse=>pulse.status),["bleed","burn"]);
  assert.deepEqual(pulses.map(pulse=>pulse.amount),[3,5]);
  assert.equal(views(state)[0].bleed.remainingSeconds,3);assert.equal(views(state)[0].burn.remainingSeconds,1.5);
});

test("the owner's applied status damage cannot refresh itself or add wound stacks",()=>{
  const state=fresh();confirm(state,SAMURAI);confirm(state,FATHER);
  const pulses=step(state,1),before=views(state);
  for(const pulse of pulses){
    const contact={...pulse,weaponId:pulse.weapon,modelId:pulse.weaponModelId,healthBefore:90,healthAfter:90-pulse.amount};
    assert.equal(G.confirmIslesWeaponStatusContactV284(state,contact),false);
    assert.equal(G.confirmIslesWeaponStatusContactV284(state,{...contact,contact:"blade"}),false,
      "the explicit pulse flag still prevents accidental melee reclassification");
  }
  assert.deepEqual(views(state),before);
});

test("actual immersion extinguishes fire without healing a Samurai wound or reigniting on exit",()=>{
  const state=fresh();confirm(state,FATHER);confirm(state,SAMURAI);step(state,.2);
  const wound=views(state)[0].bleed;
  assert.deepEqual(step(state,0,{targets:[target({immersed:true})]}),[]);
  assert.equal(views(state)[0].burn,undefined);assert.deepEqual(views(state)[0].bleed,wound);
  assert.equal(confirm(state,CITY,{immersed:true}),false);
  assert.equal(views(state)[0].burn,undefined);
  const pulses=step(state,.8,{targets:[target({immersed:true})]});assert.equal(total(pulses),3);
  assert.equal(pulses[0].status,"bleed");step(state,.1);assert.equal(views(state)[0].burn,undefined);
});

test("death, target removal and ID reuse remove the old effects even without elapsed time",()=>{
  for(const targets of [[],[target({dead:true})],[target({health:0})],[target({health:NaN})],
    [target({identity:"replacement"})]]){
    const state=fresh();confirm(state,CITY);
    assert.deepEqual(step(state,0,{targets,paused:true}),[]);assert.equal(state.targets.size,0);
  }
  const state=fresh();confirm(state,SAMURAI,{identity:"first-life"});
  assert.deepEqual(step(state,1,{targets:[target({identity:"second-life"})]}),[]);
  confirm(state,FATHER,{identity:"second-life"});
  assert.equal(views(state)[0].bleed,undefined);assert.equal(views(state)[0].burn.modelId,FATHER.modelId);
  assert.equal(confirm(state,FATHER,{identity:"first-life",healthAfter:0,statusPulse:true,contact:"status"}),false);
  assert.equal(views(state)[0].burn.modelId,FATHER.modelId,"a stale death receipt cannot clear a replacement actor");
});

test("visual and thermal views are independent snapshots and do not advance simulation",()=>{
  const state=fresh();confirm(state,CITY);confirm(state,SAMURAI);const before=views(state);
  const visible=G.islesWeaponStatusViewsV284(state,[target()]);
  visible[0].burn.remainingSeconds=0;visible[0].bleed.stacks=99;
  assert.deepEqual(views(state),before);
  for(const targets of [[],[target({dead:true})],[target({active:false})],[target({identity:"replacement"})]])
    assert.deepEqual(G.islesWeaponStatusViewsV284(state,targets),[]);
  const underwater=G.islesWeaponStatusViewsV284(state,[target({immersed:true})]);
  assert.equal(underwater[0].burn,undefined);assert.ok(underwater[0].bleed);
  assert.deepEqual(views(state),before,"visibility filtering does not consume or erase status clocks");
});

const origin={x:100,y:0,z:100};
const bossStep=(state,hits)=>G.stepIslesBossV1(bossRules,state,{hunter:{x:200,y:0,z:100},cloaked:true,moving:false,lineOfSight:false,hits},0);
test("native boss part-only hits and a real holdHealth block never install body effects",()=>{
  const statuses=fresh(),boss=G.createIslesBossV1(bossRules,"hale",origin,284);
  const partResult=bossStep(boss,[{damage:20,weapon:"plasma",target:"shoulderGun"}]),part=partResult.state;
  assert.ok(part.parts.shoulderGun<boss.parts.shoulderGun);assert.equal(part.health,boss.health);
  assert.deepEqual(partResult.appliedHitsV284,[{index:0,target:"shoulderGun",healthBefore:boss.parts.shoulderGun,healthAfter:part.parts.shoulderGun}]);
  assert.equal(confirm(statuses,CITY,{healthBefore:boss.health,healthAfter:part.health}),false);
  const held=bossStep(part,[{damage:10000,weapon:"blade"}]).state;
  assert.equal(held.health,bossRules.bosses.hale.health*bossRules.bosses.hale.phases[0].holdHealth);
  const blockedResult=bossStep(held,[{damage:20,weapon:"blade"}]),blocked=blockedResult.state;
  assert.equal(blocked.health,held.health);
  assert.deepEqual(blockedResult.appliedHitsV284,[{index:0,target:"body",healthBefore:held.health,healthAfter:held.health}]);
  assert.equal(confirm(statuses,SAMURAI,{healthBefore:held.health,healthAfter:blocked.health}),false);
  assert.deepEqual(views(statuses),[]);
});

test("boss receipts preserve each actual hit index and separate part damage from body status installation",()=>{
  const state=fresh(),boss=G.createIslesBossV1(bossRules,"hale",origin,284);
  const models=[FATHER,CITY,SAMURAI,FATHER],hits=[{damage:0,weapon:"blade"},
    {damage:20,weapon:"plasma",target:"shoulderGun"},{damage:12,weapon:"blade"},{damage:4,weapon:"blade"}];
  const result=bossStep(boss,hits),receipts=result.appliedHitsV284;
  const factor=bossRules.bosses.hale.phases[0].damageTaken.blade;
  assert.deepEqual(receipts,[{index:1,target:"shoulderGun",healthBefore:150,healthAfter:130},
    {index:2,target:"body",healthBefore:boss.health,healthAfter:boss.health-12*factor},
    {index:3,target:"body",healthBefore:boss.health-12*factor,healthAfter:boss.health-16*factor}]);
  for(const actual of receipts)if(actual.target==="body")confirm(state,models[actual.index],actual);
  assert.equal(views(state)[0].burn.modelId,FATHER.modelId);
  assert.equal(views(state)[0].bleed.modelId,SAMURAI.modelId);
  assert.equal(views(state)[0].bleed.stacks,1,"the unrelated part hit adds no wound");
});

test("native boss damage accepts a real contact then owns pulse damage, death and its single defeat event",()=>{
  const statuses=fresh(),boss=G.createIslesBossV1(bossRules,"kost",origin,284);
  const directResult=bossStep(boss,[{damage:boss.health-2,weapon:"blade"}]),direct=directResult.state;
  assert.equal(direct.health,2);assert.equal(direct.status,"fighting");
  assert.deepEqual(directResult.appliedHitsV284,[{index:0,target:"body",healthBefore:boss.health,healthAfter:2}]);
  assert.equal(confirm(statuses,FATHER,{targetId:"boss",identity:"kost-life",healthBefore:boss.health,healthAfter:direct.health}),true);
  const pulses=step(statuses,.5,{targets:[target({id:"boss",identity:"kost-life",health:direct.health})]});
  assert.equal(pulses.length,1);const pulse=pulses[0];
  assert.equal(pulse.identity,"kost-life","the owner can reject an obsolete pulse if it has replaced the boss");
  const applied=bossStep(direct,[{damage:pulse.amount,weapon:pulse.melee?"blade":"plasma",target:"body"}]);
  assert.equal(applied.state.status,"defeated");assert.equal(applied.events.filter(event=>event.type==="defeated").length,1);
  assert.deepEqual(applied.appliedHitsV284,[{index:0,target:"body",healthBefore:2,healthAfter:0}]);
  G.confirmIslesWeaponStatusContactV284(statuses,{...pulse,weaponId:pulse.weapon,modelId:pulse.weaponModelId,
    identity:"kost-life",healthBefore:direct.health,healthAfter:applied.state.health});
  assert.equal(statuses.targets.size,0);
  assert.deepEqual(step(statuses,10,{targets:[target({id:"boss",identity:"kost-life",health:0,dead:true})]}),[]);
  assert.equal(bossStep(applied.state,[]).events.length,0,"the scene owner cannot credit the defeated boss twice");
});

test("each expedition owns an independent transient table and leaving clears it",()=>{
  const a=fresh(),b=fresh();confirm(a,CITY);confirm(b,SAMURAI);
  G.clearIslesWeaponStatusesV284(a);assert.deepEqual(views(a),[]);
  assert.equal(views(b)[0].bleed.modelId,SAMURAI.modelId);
  assert.equal(total(step(b,1)),3);assert.deepEqual(step(a,10),[]);
});
