import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {build} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesEquipmentV268';
  export * from './app/game/isles/islesWeaponStatusesV284';
  export * from './app/game/isles/islesFreeHuntV1';
  export * from './app/game/isles/islesReverseHuntV1';
  export {parseIslesMapV1} from './app/game/isles/islesMapV1';
  export {defaultIslesProfileV1} from './app/game/isles/islesSaveV1';
  export {cancelHuntMeleeAttack,requestHuntMeleeTechniqueAttack} from './app/game/systems/huntMeleeCombat';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const dt=1/60;
const fixture=(model="samurai-katana-phg",options={})=>{
  const loadout={armorId:"hunter",weaponIds:["sword","wristblades"],gearIds:["netgun","snare"]};
  const state=m.createIslesEquipmentV268(loadout,model===null?{}:{modelSelections:{sword:model},...options});
  return {state,input:{dt,actor:{x:10,y:0,z:10,facing:0,grounded:true},loadout,
    targets:[{id:"prey",x:10,y:0,z:11.2,health:1000}],clear:()=>true,health:100,maxHealth:100}};
};
const step=(f,extra={})=>m.stepIslesEquipmentV268(f.state,{...f.input,...extra});
function ticks(f,seconds,extra={}){
  const hits=[];
  for(let left=seconds;left>1e-8;left-=dt)hits.push(...step(f,{...extra,dt:Math.min(dt,left)}).hits);
  return hits;
}
function contact(f,{start=true}={}){
  const first=start?step(f,{melee:true}):null;
  let hit=first?.hits.find(h=>!h.status);
  for(let n=0;!hit&&n<90;n++)hit=step(f).hits.find(h=>!h.status);
  assert.ok(hit,"a real active melee frame must reach the target");
  return hit;
}
const confirm=(f,hit,feedback={})=>m.confirmIslesWeaponHitV268(f.state,hit,
  {accepted:true,healthBefore:1000,healthAfter:1000-hit.amount,...feedback});
function freshContact(f){
  ticks(f,1);
  return contact(f);
}
const json=async path=>JSON.parse(await readFile(path,"utf8"));
const [mapData,tuning,freeRules,reverseRules]=await Promise.all([
  json("app/game/data/islesMapVerdantV1.json"),json("app/game/data/islesTuningV1.json"),
  json("app/game/data/islesFreeHuntV1.json"),json("app/game/data/islesReverseHuntV1.json")]);
const map=m.parseIslesMapV1(mapData,2),movement={movement:tuning.movement,cloak:tuning.cloak};

test("only explicit selected Samurai blade contacts propose bleeding, never a cosmetic or default sword",()=>{
  const legacy=fixture(null),generic=fixture("elder-sword-neca"),samurai=fixture();
  assert.equal(Object.hasOwn(legacy.state,"weaponBleeding"),false);
  assert.equal(Object.hasOwn(legacy.state,"pendingBleedContacts"),false);
  for(const f of [legacy,generic]){
    const hit=contact(f);
    assert.equal(Object.hasOwn(hit,"bleedContactId"),false);
    assert.equal(confirm(f,hit),false);
    assert.equal(ticks(f,4).filter(h=>h.status).length,0);
  }
  const hit=contact(samurai);
  assert.ok(Number.isSafeInteger(hit.bleedContactId));
  assert.deepEqual(samurai.state.weaponBleeding,{},"a hit request does not yet injure the target");
  assert.equal(samurai.state.pendingBleedContacts[hit.bleedContactId].modelId,"samurai-katana-phg");
});

test("confirmation requires accepted real health loss, a surviving active target, and an unconsumed receipt",()=>{
  for(const feedback of [
    {accepted:false},{healthAfter:1000},{healthAfter:Infinity},{healthBefore:NaN},
    {active:false},{dead:true},{healthAfter:0},{healthBefore:0},
  ]){
    const f=fixture(),hit=contact(f);
    assert.equal(confirm(f,hit,feedback),false,JSON.stringify(feedback));
    assert.deepEqual(f.state.weaponBleeding,{});
    assert.equal(confirm(f,hit),false,"a refused receipt is consumed once too");
  }
  const f=fixture(),hit=contact(f);
  assert.equal(confirm(f,{...hit,targetId:"different-body"}),false);
  assert.equal(confirm(f,hit),true);
  assert.equal(confirm(f,hit),false);
  assert.equal(f.state.weaponBleeding.prey.stacks,1);
  const stale=fixture(),staleHit=contact(stale);step(stale,{dt:0});
  assert.equal(confirm(stale,staleHit),false,"unacknowledged geometric requests expire at the next step");
});

test("scene ownership consumes the equipment receipt and gives V284 exactly one native bleed clock",()=>{
  const f=fixture("samurai-katana-phg",{weaponStatusOwner:"scene"});
  const statuses=m.createIslesWeaponStatusesV284(),hit=contact(f);
  assert.ok(Number.isSafeInteger(hit.bleedContactId));
  assert.equal(confirm(f,hit),false,"the equipment must not install a second wound");
  assert.equal(f.state.pendingBleedContacts[hit.bleedContactId],undefined,"the scene receipt is consumed once");
  assert.equal(confirm(f,hit),false);
  assert.deepEqual(f.state.weaponBleeding,{});
  const healthAfter=1000-hit.amount;
  assert.equal(m.confirmIslesWeaponStatusContactV284(statuses,{targetId:hit.targetId,weaponId:hit.weapon,
    modelId:hit.weaponModelId,contact:hit.contact,healthBefore:1000,healthAfter,source:"hunter",identity:"same-body"}),true);
  assert.equal(m.islesWeaponStatusViewsV284(statuses)[0].bleed.stacks,1);
  const internal=[],external=[];
  for(let n=0;n<300;n++){
    internal.push(...step(f).hits.filter(item=>item.status));
    external.push(...m.stepIslesWeaponStatusesV284(statuses,{dt,targets:[{id:hit.targetId,health:healthAfter,identity:"same-body"}]}));
  }
  assert.deepEqual(internal,[],"only the scene owner emits status damage");
  assert.equal(external.length,4);assert.equal(external.reduce((sum,pulse)=>sum+pulse.amount,0),12);
  assert.ok(external.every(pulse=>pulse.status==="bleed"&&pulse.contact==="status"&&pulse.statusPulse));
  assert.deepEqual(f.state.weaponBleeding,{});assert.equal(statuses.targets.size,0);
  const stale=fixture("samurai-katana-phg",{weaponStatusOwner:"scene"}),staleHit=contact(stale);
  step(stale,{dt:0});assert.equal(stale.state.pendingBleedContacts[staleHit.bleedContactId],undefined);
});

test("a real 3D blade hit emits four native pulses through the normal hit channel, without touching health",()=>{
  const f=fixture();f.input.actor.y=6;f.input.targets[0].y=6;
  const hit=contact(f);assert.equal(confirm(f,hit),true);
  assert.equal(ticks(f,.99).filter(h=>h.status).length,0);
  const pulse=step(f,{dt:.01}).hits;
  assert.equal(pulse.length,1);assert.equal(pulse[0].amount,3);
  assert.equal(pulse[0].status,"bleeding");assert.equal(pulse[0].weapon,"sword");
  assert.equal(pulse[0].melee,true);assert.equal(pulse[0].restrain,0);assert.equal(pulse[0].pull,0);
  assert.equal(Object.hasOwn(pulse[0],"bleedContactId"),false);
  assert.equal(confirm(f,pulse[0]),false,"damage-over-time cannot recursively apply a contact wound");
  const rest=ticks(f,6).filter(h=>h.status);
  assert.equal(rest.reduce((sum,h)=>sum+h.amount,0)+pulse[0].amount,12);
  assert.deepEqual(f.state.weaponBleeding,{});
  assert.equal(f.input.targets[0].health,1000,"equipment never owns or changes host health");
});

test("refresh and stacking keep the native next-pulse deadline and cap at three stacks",()=>{
  const f=fixture();assert.equal(confirm(f,contact(f)),true);
  // Four real independent swings, confirmed immediately. A refresh must not restart its cadence.
  for(let index=0;index<3;index++){
    const hit=freshContact(f),before=f.state.weaponBleeding.prey.pulseRemainingSeconds;
    assert.equal(confirm(f,hit),true);
    assert.equal(f.state.weaponBleeding.prey.pulseRemainingSeconds,before);
    assert.equal(f.state.weaponBleeding.prey.stacks,Math.min(index+2,3));
  }
  const next=f.state.weaponBleeding.prey.pulseRemainingSeconds;
  const pulses=ticks(f,next+.001).filter(h=>h.status);
  assert.equal(pulses.length,1);assert.equal(pulses[0].amount,9);
  const all=ticks(f,8).filter(h=>h.status);
  assert.ok(all.every(h=>h.amount===9));assert.deepEqual(f.state.weaponBleeding,{});
});

test("pause and inactive targets freeze wounds; death, removal and dead-hunter time cannot fabricate damage",()=>{
  const f=fixture();confirm(f,contact(f));
  const frozen=JSON.stringify(f.state);assert.deepEqual(ticks(f,2,{paused:true}),[]);
  assert.equal(JSON.stringify(f.state),frozen);
  const wound=JSON.stringify(f.state.weaponBleeding);
  f.input.targets[0].active=false;ticks(f,2);assert.equal(JSON.stringify(f.state.weaponBleeding),wound);
  f.input.targets[0].active=true;ticks(f,2,{health:0});assert.equal(JSON.stringify(f.state.weaponBleeding),wound);
  step(f,{dt:500});assert.equal(f.state.weaponBleeding.prey.remainingSeconds,3.95,"the existing 50ms step bound still applies");
  f.input.targets[0].health=0;assert.deepEqual(step(f).hits,[]);assert.deepEqual(f.state.weaponBleeding,{});
  f.input.targets[0].health=1000;assert.equal(ticks(f,5).filter(h=>h.status).length,0,"revival does not restore a purged wound");
  const removed=fixture();confirm(removed,contact(removed));step(removed,{targets:[]});
  assert.deepEqual(removed.state.weaponBleeding,{});
});

test("switching weapons preserves the wound identity, while cover, vertical separation and body throws create no wound",()=>{
  const f=fixture(),hit=contact(f);assert.equal(confirm(f,hit),true);
  step(f,{switchWeapon:true});assert.equal(f.state.selected,1);
  assert.ok(ticks(f,1.1).some(h=>h.status==="bleeding"&&h.weapon==="sword"));
  for(const extra of [{clear:()=>false},{targets:[{...f.input.targets[0],y:12}]}]){
    const blocked=fixture();Object.assign(blocked.input,extra);step(blocked,{melee:true});
    assert.equal(ticks(blocked,1).length,0);assert.deepEqual(blocked.state.pendingBleedContacts,{});
  }
  const thrown=fixture();step(thrown,{melee:true});
  const profile=thrown.state.melee.profile;
  const request=m.requestHuntMeleeTechniqueAttack(m.cancelHuntMeleeAttack(thrown.state.melee),profile,1,"throw",
    {grounded:true,targetId:"prey",targetInRange:true,targetIsBoss:false,targetHealthRatio:1});
  assert.equal(request.accepted,true);thrown.state.melee=request.state;
  const throwHit=contact(thrown,{start:false});
  assert.equal(Object.hasOwn(throwHit,"bleedContactId"),false);assert.equal(confirm(thrown,throwHit),false);
});

test("the actual free-hunt host can reject damage and grants a pulse kill and honour only once",()=>{
  const world={map:{...map,markers:{...map.markers,spawn:[[5,5]],bounty:[[6,5]]}},sites:[]};
  const host=m.createFreeHuntV1(world,freeRules,movement,m.defaultIslesProfileV1(),7);
  const template=host.npcs.find(n=>n.role==="human"&&n.armed);
  assert.ok(template);
  const npc={...template,id:"native-prey",unique:undefined,spawnKey:null,health:1000,maxHealth:1000,x:10,z:11.2,lastSawAt:-999};
  host.npcs=[npc];
  const f=fixture();f.input.targets=[{id:npc.id,x:npc.x,y:0,z:npc.z,health:npc.health}];
  const hit=contact(f);npc.health=hit.amount+3;
  const deliver=request=>{
    const before=npc.health,accepted=m.applyFreeHuntWeaponHitV268(host,world,freeRules,request);
    return m.confirmIslesWeaponHitV268(f.state,request,{accepted,healthBefore:before,healthAfter:npc.health,dead:npc.state==="dead"});
  };
  assert.equal(deliver(hit),true);assert.ok(Math.abs(npc.health-3)<1e-10);
  const initialHonor=host.profile.honor;
  f.input.targets[0].health=npc.health;
  const pulses=ticks(f,1).filter(h=>h.status);assert.equal(pulses.length,1);
  deliver(pulses[0]);assert.equal(npc.state,"dead");assert.equal(npc.killedBy,"blade");
  assert.ok(host.profile.honor>initialHonor);assert.deepEqual(f.state.weaponBleeding,{},"the real lethal feedback purges immediately");
  const earned=host.profile.honor;deliver(pulses[0]);assert.equal(host.profile.honor,earned);
  const shielded=fixture(),blockedHit=contact(shielded);
  npc.id=blockedHit.targetId;npc.health=1000;npc.state="patrol";npc.role="helicopter";
  const before=npc.health,accepted=m.applyFreeHuntWeaponHitV268(host,world,freeRules,blockedHit);
  assert.equal(accepted,true,"the native host accepts the request but this target does not take this damage");
  assert.equal(m.confirmIslesWeaponHitV268(shielded.state,blockedHit,{accepted,healthBefore:before,healthAfter:npc.health}),false);
  assert.deepEqual(shielded.state.weaponBleeding,{});
});

test("actual reverse-hunt duel and surrender rules remain authoritative over a valid geometric blade contact",()=>{
  for(const mode of ["duel-other","surrendered"]){
    const host=m.createReverseHuntV1(map,reverseRules,movement,9),victim=host.humans[0],f=fixture();
    f.input.targets=[{id:victim.id,x:10,y:0,z:11.2,health:victim.health}];
    const hit=contact(f),before=victim.health;
    if(mode==="duel-other")host.yautja.duel={phase:"active",humanId:host.humans[1].id,timer:1};
    else victim.armed=false;
    const accepted=m.applyReverseWeaponHitV268(host,reverseRules,hit);
    assert.equal(m.confirmIslesWeaponHitV268(f.state,hit,{accepted,healthBefore:before,healthAfter:victim.health}),false,mode);
    assert.equal(victim.health,before);assert.deepEqual(f.state.weaponBleeding,{});
    if(mode==="surrendered")assert.equal(host.outcome.kind,"faute");
    else assert.equal(accepted,false);
  }
});
