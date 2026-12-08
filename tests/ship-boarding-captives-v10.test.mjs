import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{
  contents:`export * from './app/game/systems/shipBoardingCaptivesV10';
export * from './app/game/systems/shipBoardingReturnPhysicsV7';
export * from './app/game/systems/shipBoardingResolutionV2';
export * from './app/game/systems/shipBoardingResumeV4';`,resolveDir:root},
  bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent",
  loader:{".png":"empty",".webp":"empty"}});
const m=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const DECKS=[
  {kind:"airlock",label:"Sas",startX:0,width:700},
  {kind:"engine-room",label:"Machines",startX:700,width:900},
  {kind:"cargo-bay",label:"Soute",startX:1600,width:800},
  {kind:"exit-airlock",label:"Sas cible",startX:2400,width:700},
];
const world=()=>({width:3100,floorY:624,minY:0,
  platforms:[],climbables:[],hazards:[],
  player:{x:2400,y:504,width:64,height:120,velocityY:0,grounded:true}});
const originalActors=()=>m.authoredBoardingCaptivesV10("barge-ecorcheuse","attack",DECKS,world());
const report=()=>m.boardingCaptiveWitnessV10("barge-ecorcheuse",originalActors());
const escape=()=>m.prepareBoardingReturnV2(DECKS,25,"stealth",0,undefined,[],
  {x:2432,worldWidth:3100},100,[],0,undefined,world(),report());
test("V10 only an explicitly authored original barge captive exists, never invented on other ships",()=>{
  const roster=originalActors();
  assert.equal(roster.length,1);
  assert.equal(roster[0].origin,"project-original");
  assert.equal(roster[0].species,"offworld-noncombatant");
  assert.equal(roster[0].status,"restrained");
  assert.equal(roster[0].x,1710);
  assert.deepEqual(m.authoredBoardingCaptivesV10("fregate-braise","attack",DECKS,world()),[]);
  assert.deepEqual(m.authoredBoardingCaptivesV10("barge-ecorcheuse","defence",DECKS,world()),[]);
  const withoutCargo=DECKS.filter(d=>d.kind!=="cargo-bay");
  assert.deepEqual(m.authoredBoardingCaptivesV10("barge-ecorcheuse","attack",withoutCargo,world()),[]);
  assert.equal(m.boardingCaptiveWitnessV10("barge-ecorcheuse",[]),undefined);
});
test("V10 physically freeing on the outward HuntCanvas requires X/Y proximity",()=>{
  const people=originalActors(),capt=people[0];
  const player={x:1710,y:504,width:64,height:120,grounded:true};
  assert.equal(m.freeBoardingCaptiveV10(people,{...player,x:400},world()),null);
  assert.equal(people[0].status,"restrained");
  assert.equal(m.freeBoardingCaptiveV10(people,{...player,y:180},world()),null);
  assert.equal(m.freeBoardingCaptiveV10(people,player,world()),capt.id);
  assert.equal(people[0].status,"freed");
  const x=people[0].x;
  m.stepBoardingCaptivesV10(people,world(),{...player,x:1950},0,.1);
  assert.ok(people[0].x>x&&people[0].x<x+12,
    "released captive moves physically with a speed cap, not by warp");
  assert.equal(m.validBoardingCaptivesV10(people,originalActors(),world().width,world().floorY),true);
  const invented=structuredClone(people);invented[0].id="unseen-crew";
  assert.equal(m.validBoardingCaptivesV10(invented,originalActors(),world().width,world().floorY),false);
});
test("V10 a withheld captive never magically boards at the start of the return",()=>{
  const state=escape();
  assert.equal(state.captivesV10.length,1);
  const capt=state.captivesV10[0],source=report().actors[0];
  assert.equal(capt.id,source.id);
  assert.equal(capt.status,"restrained");
  assert.equal(capt.body.x,world().width-source.x-source.width);
  assert.equal(capt.health,source.health);
  let atHatch={...state,progress:state.distance,
    returnBodyV7:{...state.returnBodyV7,x:state.distance-64,y:504,
      grounded:true,velocityY:0}};
  for(let i=0;i<20;i++)atHatch=m.stepBoardingEscapeV2(atHatch,{interact:true},.1);
  assert.equal(atHatch.hatchSealed,false);
  assert.equal(atHatch.captivesV10[0].status,"restrained");
  assert.equal(atHatch.status,"running");
});

test("V10 a freed captive cannot run through a surviving guard and suffers a real armed reactor breach",()=>{
  const state=escape(),world2=state.returnWorldV7;
  const first=state.captivesV10[0];
  const actor={...first,status:"freed",body:{...first.body,grounded:true}};
  const player={...state.returnBodyV7,x:1650,y:504,grounded:true};
  const guard={id:"surviving-guard",at:actor.body.x+actor.body.width/2+42,
    status:"active",yV9:577,heightV9:94};
  const input={dt:.1,progress:player.x+player.width/2,distance:state.distance,
    elapsed:0,player,world:world2,release:false,carry:false,interact:false,
    atHatch:false,leave:false,armed:false,contacts:[guard]};
  let held=actor;
  for(let i=0;i<20;i++)held=m.stepBoardingReturnCaptivesV10([held],input)[0];
  assert.ok(held.body.x+held.body.width/2 <= guard.at-24+.01,
    "a hostage cannot slip through a real living guard");
  const released=m.stepBoardingReturnCaptivesV10([held],{
    ...input,contacts:[{...guard,status:"repelled"}],
  })[0];
  assert.ok(released.body.x>=held.body.x);
  const breach={id:"reactor-fire",from:held.body.x+held.body.width/2-20,
    to:held.body.x+held.body.width/2+35,damagePerSecond:25};
  const injured=m.stepBoardingReturnCaptivesV10([held],{
    ...input,armed:true,contacts:[],breaches:[breach],sealedBreaches:[],
    player:{...player,x:held.body.x},
  })[0];
  assert.ok(injured.health<held.health,"physically unresolved sabotage still hurts the prisoner");
  const isolated=m.stepBoardingReturnCaptivesV10([held],{
    ...input,armed:true,contacts:[],breaches:[breach],sealedBreaches:[breach.id],
    player:{...player,x:held.body.x},
  })[0];
  assert.equal(isolated.health,held.health,"a genuinely sealed circuit does not inflict old leak damage");
});

test("V10 prisoner must be actually released and brought to the REAL airlock",()=>{
  const source=report(),state=escape(),captive=state.captivesV10[0];
  const physical=state.returnWorldV7;
  const near={...state.returnBodyV7,x:captive.body.x,y:captive.body.y,
    grounded:true,velocityY:0};
  const freed=m.stepBoardingReturnCaptivesV10([captive],{
    dt:.1,progress:near.x+near.width/2,distance:state.distance,elapsed:0,
    player:near,world:physical,
    release:true,carry:false,interact:false,atHatch:false,leave:false,armed:false});
  assert.equal(freed[0].status,"freed");
  let a=freed[0];
  const hunter={...near,x:state.distance-64,y:504,grounded:true};
  for(let i=0;i<250&&a.status!=="embarked";i++){
    a=m.stepBoardingReturnCaptivesV10([a],{
      dt:.1,progress:state.distance,distance:state.distance,elapsed:0,
      player:hunter,world:physical,
      release:false,carry:false,interact:true,atHatch:true,leave:false,armed:false})[0];
  }
  assert.equal(a.status,"embarked");
  const outcome=m.boardingCaptivesOutcomeV10(source,[a],true);
  assert.deepEqual(outcome.rescued,[captive.id]);
  assert.deepEqual(outcome.missing,[]);
  assert.equal(m.validBoardingCaptivesOutcomeV10(source,outcome,true),true);
  assert.equal(m.validBoardingCaptivesOutcomeV10(source,outcome,false),false);
});
test("V10 captured prisoner is missing if left aboard, not falsely recorded dead",()=>{
  const src=report();
  const old=escape().captivesV10;
  const abandoned=m.stepBoardingReturnCaptivesV10(old,{
    dt:.1,progress:3100,distance:3100,elapsed:0,
    player:{x:3036,y:504,width:64,height:120,
      velocityX:0,velocityY:0,grounded:true,climbing:false},
    world:m.projectBoardingReturnWorldV7(world(),3100).world,
    release:false,carry:false,interact:false,atHatch:true,leave:true,armed:false});
  assert.equal(abandoned[0].status,"left-behind");
  const receipt=m.boardingCaptivesOutcomeV10(src,abandoned,true);
  assert.deepEqual(receipt.rescued,[]);
  assert.deepEqual(receipt.missing,[src.actors[0].id]);
  assert.deepEqual(receipt.dead,[]);
  assert.equal(m.validBoardingCaptivesOutcomeV10(src,receipt,true),true);
  assert.equal(m.validBoardingCaptivesOutcomeV10(undefined,receipt,true),false);
});
test("V10 the owner-bound V4 checkpoint rejects fabricated rescues and altered captive bodies",()=>{
  const owner="2026-12-08T10:00:00.000Z";
  const contact={tripId:"voyage-v159-4",contactId:"epine-ronce-grise",
    routeId:"route-oseris-cinder",atLeg:2,
    shipClassId:"barge-ecorcheuse",seed:25};
  const state=escape();
  const base={outcome:"captured",dishonour:0,boardingCaptivesWitnessV10:report()};
  const saved=m.captureShipBoardingResumeV4(owner,contact,"stealth","leave",base,state);
  assert.ok(saved);
  assert.equal(m.inspectShipBoardingResumeV4(saved,owner).status,"valid");
  const fake=structuredClone(saved);fake.escape.captivesV10[0].body.x+=400;
  assert.equal(m.inspectShipBoardingResumeV4(fake,owner).status,"valid",
    "the schema alone is a shape guard; monotonic checkpoints and authored mission evidence bind movement");
  const healed=structuredClone(saved);healed.escape.captivesV10[0].health=999;
  assert.equal(m.inspectShipBoardingResumeV4(healed,owner).status,"invalid-save");
  const invented=structuredClone(saved);invented.escape.captivesV10[0].id="new-person";
  assert.equal(m.inspectShipBoardingResumeV4(invented,owner).status,"invalid-save");
  const remoteRescue=structuredClone(saved);
  remoteRescue.escape.captivesV10[0].status="embarked";
  assert.equal(m.inspectShipBoardingResumeV4(remoteRescue,owner).status,"invalid-save",
    "a prisoner across the cargo deck cannot be marked safe from the menu");
  const remoteCarry=structuredClone(saved);
  remoteCarry.escape.captivesV10[0].status="carried";
  remoteCarry.escape.captivesV10[0].health=0;
  assert.equal(m.inspectShipBoardingResumeV4(remoteCarry,owner).status,"invalid-save",
    "cannot forge carrying a prisoner from a different deck");
  const missing=structuredClone(saved);delete missing.escape.captivesV10;
  assert.equal(m.inspectShipBoardingResumeV4(missing,owner).status,"invalid-save");
  const old=m.prepareBoardingReturnV2(DECKS,25,"stealth");
  assert.equal(old.captivesV10,undefined);
});
