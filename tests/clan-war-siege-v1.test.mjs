import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const read=path=>readFileSync(root+path,"utf8");
const bundle=await build({stdin:{
  contents:"export * from './app/game/systems/clanWarSiegeV1';",
  resolveDir:root,
},bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent"});
const M=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const {SIEGE_CONFIG_V1:C,createSiegeStateV1,stepSiegeV1,applySiegeCommandV1,validateSiegeConfigV1,siegeScanFreshV1,createSiegeRngV1}=M;
const rawData=JSON.parse(read("app/game/data/clanWarSiegeV1.json"));
const SEEDS=[1,7,42,1337,90210];
const MAX_TICKS=Math.ceil(C.timeLimitSeconds/C.tickSeconds)+10;

/** Runs a policy (state, issue) each tick until the siege resolves. */
function play(seed,policy){
  let s=createSiegeStateV1(seed);const log=[];
  const issue=command=>{const before=s;const r=applySiegeCommandV1(s,command);s=r.state;log.push({command,accepted:r.accepted,before});return r;};
  for(let i=0;i<MAX_TICKS&&!s.outcome;i++){policy(s,issue,i);s=stepSiegeV1(s);}
  return {state:s,log};
}
const MAIN=C.squads.filter(q=>!q.reserve).map(q=>q.id);
/** A deliberate plan: one breach on the north rampart, cloaks through the killing ground,
 *  hold the breach, reserve thrown into it, then march on the brazier. */
const deliberate=(s,issue,i)=>{
  if(i===0)for(const id of MAIN){issue({type:"lane",squadId:id,lane:"rempart"});issue({type:"advance",squadId:id});}
  if(s.phase==="approche")for(const q of s.squads)if(q.mode==="advance"&&q.x>=26&&q.x<40&&!q.cloaked)issue({type:"cloak",squadId:q.id,on:true});
  if(s.phase!=="approche"&&!s.reserveCommitted)issue({type:"commitReserve"});
  if(s.phase==="breche")for(const q of s.squads)if(q.mode==="advance"&&q.x>=C.field.wallX)issue({type:"hold",squadId:q.id});
  if(s.phase==="donjon")for(const q of s.squads)if(q.mode!=="advance"&&q.mode!=="down")issue({type:"advance",squadId:q.id});
};
const idle=()=>{};
const strip=s=>JSON.stringify(s);

test("siege data validates and the shipped config is the JSON file",()=>{
  assert.deepEqual(validateSiegeConfigV1(rawData),[]);
  assert.equal(C.schema,"yautja.clan-war-siege.v1");
  assert.ok(C.lanes.length>=3&&C.waves.length>=3);
  assert.equal(C.squads.filter(q=>q.reserve).length,1);
  const broken=structuredClone(rawData);broken.field.wallX=999;broken.lanes[0].unarmedMax=-1;broken.routFraction=2;
  const problems=validateSiegeConfigV1(broken);
  assert.ok(problems.length>=3,problems.join(" | "));
  assert.ok(validateSiegeConfigV1(null).length>0);
});

test("same seed and same orders give the same siege; different seeds differ",()=>{
  for(const seed of SEEDS){
    const a=play(seed,deliberate).state,b=play(seed,deliberate).state;
    assert.equal(strip(a),strip(b),`seed ${seed}`);
  }
  const unarmed=SEEDS.map(seed=>createSiegeStateV1(seed).lanes.map(l=>l.unarmed).join(","));
  assert.ok(new Set(unarmed).size>1,"seeds must vary the sector population");
  const r1=createSiegeRngV1(5),r2=createSiegeRngV1(5);
  for(let i=0;i<20;i++)assert.equal(r1(),r2());
});

test("an injected generator drives the rolls without touching rngState",()=>{
  let s=createSiegeStateV1(3);
  for(const id of MAIN)s=applySiegeCommandV1(s,{type:"advance",squadId:id}).state;
  const rand=createSiegeRngV1(99);
  let t=s;for(let i=0;i<120;i++)t=stepSiegeV1(t,C,rand);
  assert.equal(t.rngState,s.rngState);
  assert.ok(t.time>s.time);
});

test("victory is reachable with a deliberate plan on every tested seed",()=>{
  for(const seed of SEEDS){
    const {state}=play(seed,deliberate);
    assert.equal(state.outcome,"victory",`seed ${seed}: ${state.outcomeReason}`);
    assert.equal(state.phase,"fin");
    assert.ok(state.captureProgress>=C.captureSeconds-1e-9);
    assert.ok(state.lanes.some(l=>l.breached));
  }
});

test("defeat is reachable: idle war party is overtaken by the rival reinforcements",()=>{
  const {state}=play(11,idle);
  assert.equal(state.outcome,"defeat");
  assert.ok(state.time>=C.timeLimitSeconds-1e-9);
});

test("defeat is reachable: a war party broken under the walls",()=>{
  // All squads, reserve included, sit uncloaked at the foot of the gate forever.
  const {state}=play(4,(s,issue,i)=>{
    if(i===0){issue({type:"commitReserve",lane:"porte"});for(const q of C.squads)issue({type:"advance",squadId:q.id});}
    if(s.phase!=="approche")for(const q of s.squads)if(q.mode==="advance"&&q.x>=C.field.wallX)issue({type:"hold",squadId:q.id});
  });
  assert.equal(state.outcome,"defeat");
});

test("retreat is reachable at any time and freezes the state",()=>{
  let s=createSiegeStateV1(8);
  for(let i=0;i<50;i++)s=stepSiegeV1(s);
  const r=applySiegeCommandV1(s,{type:"retreat"});
  assert.ok(r.accepted);assert.equal(r.state.outcome,"retreat");
  assert.equal(stepSiegeV1(r.state),r.state);
  assert.equal(applySiegeCommandV1(r.state,{type:"advance",squadId:MAIN[0]}).accepted,false);
});

test("honour: no fire order is accepted while unarmed people remain in the sector",()=>{
  const seed=SEEDS.find(x=>createSiegeStateV1(x).lanes.find(l=>l.id==="chenils").unarmed>0);
  let s=createSiegeStateV1(seed);
  let r=applySiegeCommandV1(s,{type:"barrage",lane:"chenils"});
  assert.equal(r.accepted,false,"unscanned sector: refused");
  s=applySiegeCommandV1(s,{type:"thermal",lane:"chenils"}).state;
  assert.ok(siegeScanFreshV1(s,"chenils"));
  r=applySiegeCommandV1(s,{type:"barrage",lane:"chenils"});
  assert.equal(r.accepted,false);assert.match(r.message,/désarmés/);
  assert.equal(r.state.honour.refusedShots,1);
  assert.equal(r.state.barrageCharges,C.barrage.charges);
  // Once the kennel keepers have left and the scan is renewed, fire is lawful.
  while(s.lanes.find(l=>l.id==="chenils").unarmed>0)s=stepSiegeV1(s);
  while(s.time<s.thermalReadyAt)s=stepSiegeV1(s);
  s=applySiegeCommandV1(s,{type:"thermal",lane:"chenils"}).state;
  r=applySiegeCommandV1(s,{type:"barrage",lane:"chenils"});
  assert.equal(r.accepted,true,r.message);
});

test("honour: random play never lands a barrage on a sector holding unarmed people",()=>{
  const types=["advance","hold","lane","cloak","thermal","barrage","commitReserve"];
  for(const seed of [2,3,5,8,13,21]){
    const rand=createSiegeRngV1(seed*7919);
    const pick=a=>a[Math.floor(rand()*a.length)];
    const {state,log}=play(seed,(s,issue)=>{
      if(rand()>0.15)return;
      const type=pick(types),q=pick(C.squads).id,lane=pick(C.lanes).id;
      issue(type==="cloak"?{type,squadId:q,on:rand()<0.7}:type==="thermal"||type==="barrage"?{type,lane}:type==="commitReserve"?{type,lane}:{type,squadId:q,lane});
    });
    for(const entry of log.filter(e=>e.command.type==="barrage"&&e.accepted)){
      const lane=entry.before.lanes.find(l=>l.id===entry.command.lane);
      assert.equal(lane.unarmed,0,`seed ${seed}: barrage on ${lane.id} with unarmed present`);
      assert.ok(siegeScanFreshV1(entry.before,lane.id));
    }
    assert.equal(state.honour.unarmedHarmed,0);
  }
});

test("honour: cloaks drop on melee contact and cannot be relit in melee",()=>{
  let saw=false;
  play(7,(s,issue,i)=>{
    deliberate(s,issue,i);
    for(const q of s.squads)if(q.engaged){
      assert.equal(q.cloaked,false,"engaged squads are never cloaked");
      const r=applySiegeCommandV1(s,{type:"cloak",squadId:q.id,on:true});
      assert.equal(r.accepted,false);assert.match(r.message,/Armes égales/);saw=true;
    }
  });
  assert.ok(saw,"the scenario must produce melee contact");
  // Force a cloaked squad into contact: the step itself drops the cloak and records it.
  let s=createSiegeStateV1(1);
  s=applySiegeCommandV1(s,{type:"advance",squadId:MAIN[0]}).state;
  s=applySiegeCommandV1(s,{type:"cloak",squadId:MAIN[0],on:true}).state;
  s.lanes.forEach(l=>{l.breached=true;l.shooters=0;});
  const q=s.squads.find(x=>x.id===MAIN[0]);q.x=C.field.keepX-1;
  s=stepSiegeV1(s);
  assert.equal(s.squads.find(x=>x.id===MAIN[0]).cloaked,false);
  assert.equal(s.honour.cloakDrops,1);
});

test("honour: yielding adversaries are spared and leave as unarmed",()=>{
  const {state}=play(42,deliberate);
  assert.ok(state.honour.spared>0);
  assert.ok(state.events.some(e=>e.kind==="honour"&&/épargné/.test(e.text)));
});

test("orders follow the transition rules",()=>{
  let s=createSiegeStateV1(1);
  const reserve=C.squads.find(q=>q.reserve).id;
  assert.equal(applySiegeCommandV1(s,{type:"advance",squadId:reserve}).accepted,false);
  assert.equal(applySiegeCommandV1(s,{type:"hold",squadId:MAIN[0]}).accepted,false);
  s=applySiegeCommandV1(s,{type:"advance",squadId:MAIN[0]}).state;
  while(s.squads[0].x<C.field.killZoneStartX)s=stepSiegeV1(s);
  assert.equal(applySiegeCommandV1(s,{type:"lane",squadId:MAIN[0],lane:"chenils"}).accepted,false);
  s=applySiegeCommandV1(s,{type:"commitReserve"}).state;
  assert.equal(applySiegeCommandV1(s,{type:"commitReserve"}).accepted,false);
  assert.equal(s.squads.find(q=>q.id===reserve).mode,"advance");
});

test("component keeps the exact contract and French UI",()=>{
  const src=read("app/game/ClanWarSiegeV1.tsx");
  assert.match(src,/^"use client";/);
  assert.match(src,/export function ClanWarSiegeV1\(\{ seed, regionName, enemyClanName, onComplete, onExit \}: ClanWarSiegeV1Props\)/);
  assert.match(src,/onComplete\(result: \{ outcome: "victory" \| "defeat" \| "retreat" \}\): void;/);
  assert.match(src,/onExit\?\(\): void;/);
  assert.match(src,/prefers-reduced-motion/);
  assert.match(src,/Lancer l’assaut/);
  assert.doesNotMatch(src,/Math\.random/);
  assert.doesNotMatch(read("app/game/systems/clanWarSiegeV1.ts"),/Math\.random|Date\.now|performance\.now/);
});
