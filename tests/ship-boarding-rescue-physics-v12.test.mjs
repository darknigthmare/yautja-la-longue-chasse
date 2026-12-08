import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{contents:`
  export * from './app/game/systems/shipBoardingResolutionV2';
  export * from './app/game/systems/shipBoardingCaptivesV10';
  export * from './app/game/systems/shipBoardingResumeV4';
`,resolveDir:root},bundle:true,format:"esm",platform:"node",write:false,logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const DECKS=[
  {kind:"airlock",label:"Sas",startX:0,width:700},
  {kind:"cargo-bay",label:"Soute",startX:700,width:900},
  {kind:"engine-room",label:"Machines",startX:1600,width:800},
  {kind:"exit-airlock",label:"Sortie",startX:2400,width:700},
];
const original=()=>({width:3100,floorY:624,minY:0,
  player:{x:2400,y:504,width:64,height:120,velocityY:0,grounded:true},
  platforms:[],climbables:[],hazards:[]});
function rescue(){
  const world=original();
  const people=m.authoredBoardingCaptivesV10("barge-ecorcheuse","attack",DECKS,world);
  Object.assign(people[0],{x:2400,health:0,status:"downed"});
  const captiveWitness=m.boardingCaptiveWitnessV10("barge-ecorcheuse",people);
  const crewWitness={runId:"boarding-v6:voyage-v159-4:rescue",
    plan:{version:1,method:"ship",team:"triad",memberIds:["karhek","saketh"]},
    members:[
      {id:"karhek",x:2420,y:568,health:0,maxHealth:100,status:"downed",order:"follow"},
      {id:"saketh",x:2300,y:568,health:100,maxHealth:120,status:"active",order:"hold"},
    ]};
  return m.prepareBoardingReturnV2(DECKS,25,"stealth",0,undefined,[],
    {x:2432,worldWidth:3100},100,[],0,crewWitness,world,captiveWitness);
}
const carriedCount=s=>[...s.crewV6,...s.captivesV10]
  .filter(actor=>actor.status==="carried").length;

test("V12 simultaneous rescue controls lift only one real injured body",()=>{
  let state=m.stepBoardingEscapeV2(rescue(),{carryCrew:true,carryCaptive:true},.1);
  assert.equal(state.crewV6[0].status,"carried");
  assert.equal(state.captivesV10[0].status,"downed");
  assert.equal(carriedCount(state),1);
  state=m.stepBoardingEscapeV2(state,{carryCaptive:true},.1);
  assert.equal(carriedCount(state),1);
  assert.equal(state.captivesV10[0].health,0);
});

test("V12 an already carried captive prevents picking up an acolyte",()=>{
  let state=m.stepBoardingEscapeV2(rescue(),{carryCaptive:true},.1);
  assert.equal(state.captivesV10[0].status,"carried");
  state=m.stepBoardingEscapeV2(state,{carryCrew:true},.1);
  assert.equal(state.crewV6[0].status,"downed");
  assert.equal(carriedCount(state),1);
});

test("V12 carrying either passenger has the same physical walking and sprint cost",()=>{
  for(const carry of ["carryCrew","carryCaptive"]){
    const lifted=m.stepBoardingEscapeV2(rescue(),{[carry]:true},.1);
    for(const sprint of [false,true]){
      const step=m.stepBoardingEscapeV2(lifted,{forward:true,sprint},.1);
      assert.ok(Math.abs(step.progress-lifted.progress-(sprint?15.5:12.5))<1e-8);
      const passenger=carry==="carryCrew"?step.crewV6[0].physicalBodyV8:
        step.captivesV10[0].body;
      assert.equal(passenger.y+passenger.height,
        step.returnBodyV7.y+step.returnBodyV7.height);
      assert.equal(carriedCount(step),1);
    }
  }
});

test("V12 a passenger must actually embark before freeing the carrying slot",()=>{
  const initial=rescue();
  const hunter={...initial.returnBodyV7,x:3036};
  let state={...initial,progress:3100,returnBodyV7:hunter,
    crewV6:initial.crewV6.map((actor,index)=>index?{
      ...actor,status:"embarked",at:3042,physicalBodyV8:{...actor.physicalBodyV8,x:3010},
    }:{...actor,status:"carried",at:3044,
      physicalBodyV8:{...actor.physicalBodyV8,x:3012}}),
    captivesV10:initial.captivesV10.map(actor=>({...actor,body:{...actor.body,x:3030}}))};
  state=m.stepBoardingEscapeV2(state,{carryCaptive:true},.1);
  assert.equal(state.crewV6[0].status,"carried");
  assert.equal(state.captivesV10[0].status,"downed");
  state=m.stepBoardingEscapeV2(state,{interact:true,carryCaptive:true},.1);
  assert.equal(state.crewV6[0].status,"embarked");
  assert.equal(state.captivesV10[0].status,"embarked");
  assert.equal(state.captivesV10[0].health,0,"boarding never heals the casualty");
  assert.equal(state.hatchSealed,false,"boarding still requires the separate hatch hold");
});

test("V12 the sabotage console keeps physical X and checkpoint progress aligned",()=>{
  const world=original();
  let state=m.prepareBoardingEscapeV2(DECKS,25,"charges","stealth",0,
    undefined,[],{x:2432,worldWidth:3100},100,[],0,undefined,world);
  for(let n=0;n<100&&!state.sabotageArmed;n++){
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true,interact:true},.1);
    assert.ok(Math.abs(state.progress-(state.returnBodyV7.x+32))<1e-8,
      "stopping at a console must stop the real body in the same frame");
  }
  assert.equal(state.sabotageArmed,true,"the physical console remains usable");
});

test("V12 a real handoff beyond the console walks back without a position reset or remote arming",()=>{
  const world=original();world.player.x=1700;
  const initial=m.prepareBoardingEscapeV2(DECKS,25,"charges","stealth",0,
    undefined,[],{x:1732,worldWidth:3100},100,[],0,undefined,world);
  assert.ok(initial.progress>initial.armingAt);
  for(const input of [{},{interact:true},{forward:true},{backward:true}]){
    const stepped=m.stepBoardingEscapeV2(initial,input,.1);
    assert.ok(Math.abs(stepped.progress-initial.progress)<=23.5+.001);
    assert.ok(Math.abs(stepped.progress-(stepped.returnBodyV7.x+32))<1e-8);
    assert.equal(stepped.sabotageArmed,false);
    assert.equal(stepped.armingSeconds,0);
  }
  let state=initial;
  for(let n=0;n<100&&!state.sabotageArmed;n++)
    state=m.stepBoardingEscapeV2(state,{backward:true,interact:true},.1);
  assert.equal(state.sabotageArmed,true,"approaching from the far side still reaches the console");
  assert.ok(Math.abs(state.progress-(state.armingAt-24))<1e-8);
  let unarmedAtHatch={...initial,progress:initial.distance,
    returnBodyV7:{...initial.returnBodyV7,x:initial.distance-64}};
  for(let n=0;n<30;n++)unarmedAtHatch=m.stepBoardingEscapeV2(unarmedAtHatch,{interact:true},.1);
  assert.equal(unarmedAtHatch.hatchSealed,false);
  assert.equal(unarmedAtHatch.status,"running");
});

function armed(world=original()){
  let state=m.prepareBoardingEscapeV2(DECKS,25,"charges","stealth",0,
    undefined,[],{x:2432,worldWidth:3100},100,[],0,undefined,world);
  for(let n=0;n<100&&!state.sabotageArmed;n++)
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true,interact:true},.1);
  assert.equal(state.sabotageArmed,true);
  return state;
}

test("V12 closing a real breach valve keeps the body at the control until the hold completes",()=>{
  let state=armed();
  const breach=state.breaches[0];
  assert.ok(breach);
  for(let n=0;n<80&&!state.sealedBreaches.includes(breach.id);n++){
    state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true,interact:true},.1);
    assert.ok(Math.abs(state.progress-(state.returnBodyV7.x+32))<1e-8,
      "the valve cannot pin a counter while the body walks past it");
  }
  assert.ok(state.sealedBreaches.includes(breach.id));
  assert.equal(state.status,"running");
});

test("V12 a valve resolves footing after a surviving guard constrains the requested motion",()=>{
  const initial=armed();
  const world={...initial.returnWorldV7,platforms:[{
    id:"nearby-upper-deck",x:1055,y:600,width:200,height:20,collision:"one-way",
  }]};
  const state={...initial,progress:1000,returnWorldV7:world,
    returnBodyV7:{...initial.returnBodyV7,x:968,y:390,velocityY:1000,grounded:false},
    contacts:[{id:"living-guard",kind:"human",archetype:"guard",at:1040,
      yV9:568,heightV9:112,healthRatio:1,damage:12,status:"active",
      encounterSeconds:0,retaliationSeconds:0}],
    breaches:[{...initial.breaches[0],from:1030,to:1200}]};
  const step=m.stepBoardingEscapeV2(state,{forward:true,sprint:true,interact:true},.1);
  assert.equal(step.returnBodyV7.y+step.returnBodyV7.height,624);
  assert.ok(Math.abs(step.progress-(step.returnBodyV7.x+32))<1e-8);
  assert.equal(step.progress,1006);
});

test("V12 returning through an open breach to disarm hurts in both directions",()=>{
  const initial=armed();
  const progress=initial.breaches[0].from+75;
  const inside={...initial,progress,
    returnBodyV7:{...initial.returnBodyV7,x:progress-32}};
  const forward=m.stepBoardingEscapeV2(inside,{forward:true},.1);
  const backward=m.stepBoardingEscapeV2(inside,{backward:true},.1);
  assert.ok(backward.integrity<inside.integrity);
  assert.ok(backward.oxygenPercent<inside.oxygenPercent);
  assert.equal(backward.integrity,forward.integrity);
  assert.equal(backward.oxygenPercent,forward.oxygenPercent);
  assert.equal(backward.pressureDamageRemainder,forward.pressureDamageRemainder);
});

test("V12 the disarming frame advances the same hazard clock and physical injury",()=>{
  const world=original();
  world.hazards=[{id:"console-leak",kind:"fire",x:1960,y:510,width:120,height:114,
    damagePerSecond:2,cycle:null}];
  let state=armed(world);
  let observed=false;
  for(let n=0;n<60&&!state.reactorDisarmedV5;n++){
    const before=state;
    state=m.stepBoardingEscapeV2(state,{disarm:true},.1);
    if(state.reactorDisarmedV5){
      observed=true;
      assert.ok(Math.abs(state.nativeElapsedV5-before.nativeElapsedV5-.1)<1e-8);
      const beforeDamage=100-before.integrity+before.returnDamageRemainderV7;
      const afterDamage=100-state.integrity+state.returnDamageRemainderV7;
      assert.ok(Math.abs(afterDamage-beforeDamage-.2)<1e-8,
        "shutdown does not give a free frame of immunity at a burning console");
    }
  }
  assert.equal(observed,true);
  assert.equal(state.mission,"return");
  assert.equal(state.sabotageArmed,false);
  assert.equal(state.secondsLeft,0);
  assert.equal(state.breaches.length,1,"existing damage remains after shutdown");
  const saved=m.captureShipBoardingResumeV4("2026-12-08T10:00:00.000Z",{
    tripId:"voyage-v159-4",contactId:"rescue",routeId:"route-oseris-cinder",
    atLeg:2,shipClassId:"barge-ecorcheuse",seed:25,
  },"stealth","leave",{outcome:"captured",dishonour:0},state);
  assert.ok(saved,"the finished physical disarm frame remains a valid checkpoint");
});
