import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{
  contents:`export * from './app/game/systems/shipBoardingCrewV6';
export * from './app/game/systems/shipBoardingCrewPhysicsV8';
export * from './app/game/systems/shipBoardingResolutionV2';
export * from './app/game/systems/shipBoardingReturnPhysicsV7';
export * from './app/game/systems/shipBoardingResumeV4';`,
  resolveDir:root,
},bundle:true,format:"esm",platform:"node",write:false,logLevel:"silent",
  loader:{".png":"empty",".webp":"empty"}});
const m=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const DECKS=[
  {kind:"airlock",label:"Sas",startX:0,width:700},
  {kind:"corridor",label:"Coursive",startX:700,width:900},
  {kind:"engine-room",label:"Machines",startX:1600,width:800},
  {kind:"exit-airlock",label:"Porte",startX:2400,width:700},
];
const source=()=>({
  width:3100,floorY:624,minY:0,
  player:{x:2340,y:504,width:64,height:120,velocityY:0,grounded:true},
  platforms:[
    {id:"wall-1",x:1700,y:544,width:24,height:80,collision:"solid"},
    {id:"catwalk-1",x:1200,y:414,width:320,height:20,collision:"one-way"},
  ],
  climbables:[{id:"ladder-1",kind:"ladder",x:1450,y:414,width:36,height:210}],
  hazards:[{id:"plasma-leak",kind:"electrical-surge",x:1100,y:550,
    width:90,height:74,damagePerSecond:30,
    cycle:{periodSeconds:10,activeSeconds:2,phaseSeconds:0}}],
});
const crewWitness=()=>({
  runId:"boarding-v6:voyage-v159-4:epine-ronce-grise",
  plan:{version:1,method:"ship",team:"triad",memberIds:["karhek","saketh"]},
  members:[
    {id:"karhek",x:2300,y:568,health:100,maxHealth:100,status:"active",order:"follow"},
    {id:"saketh",x:1420,y:358,health:120,maxHealth:120,status:"active",order:"hold"},
  ],
});
const projected=()=>m.projectBoardingReturnWorldV7(source(),3100);
const started=()=>m.prepareBoardingReturnV2(DECKS,19,"stealth",0,undefined,[],
  {x:2372,worldWidth:3100},100,[],0,crewWitness(),source());
const fields=(world,hunter,extra={})=>({
  progress:hunter.x+hunter.width/2,distance:world.width,dt:.1,
  atHatch:false,interact:false,recall:false,carry:false,leave:false,
  sabotageArmed:false,reactorDisarmed:false,
  hazards:[],cleared:[],contacts:[],breaches:[],sealedBreaches:[],
  nativeHazards:[],nativeElapsed:0,physicalWorldV8:world,
  physicalHunterV8:hunter,...extra,
});
test("V8 two known HuntCanvas allies are spawned on their actual Y platforms, not floor-projected",()=>{
  const state=started(), actors=state.crewV6;
  assert.equal(actors.length,2);
  assert.equal(actors[0].at,800);
  assert.equal(actors[0].physicalBodyV8.y,512);
  assert.equal(actors[0].physicalBodyV8.grounded,true);
  assert.equal(actors[1].at,1680);
  assert.equal(actors[1].physicalBodyV8.y,302);
  assert.equal(actors[1].physicalBodyV8.grounded,true,
    "the second real companion stands on the authored upper catwalk");
  assert.equal(actors[0].damageRemainderV8,0);
  assert.equal(state.returnBodyV7.y,504);
  assert.equal(state.returnWorldV7.climbables[0].x,1614);
});

test("V8 an active Yautja cannot pass a real bulkhead without a ballistic jump",()=>{
  const world=projected().world;
  const companion={...started().crewV6[0],at:1332,
    physicalBodyV8:{x:1300,y:512,width:64,height:112,
      velocityX:0,velocityY:0,grounded:true,climbing:false}};
  const hunter={...projected().body,x:1460,y:504,
    grounded:true,velocityX:0,velocityY:0};
  let members=[companion];
  let sawJump=false;
  for(let i=0;i<36;i++){
    members=m.stepBoardingCrewPhysicsV8(members,fields(world,hunter));
    const now=members[0];
    assert.equal(now.at,now.physicalBodyV8.x+now.physicalBodyV8.width/2);
    assert.ok(now.at>=1300&&now.at<=hunter.x+hunter.width/2,
      "no teleport beyond hunter's real position");
    if(now.physicalBodyV8.y<512)sawJump=true;
  }
  assert.equal(sawJump,true,"a blocked real wall forces a genuine airborne arc");
  assert.ok(members[0].at>1344,"only actual jump navigation can cross the low wall");
});

test("V8 an ally climbs the actual ladder to follow a hunter on the upper catwalk",()=>{
  const world=projected().world;
  let member={...started().crewV6[0],at:1646,order:"follow",
    physicalBodyV8:{x:1614,y:512,width:64,height:112,
      velocityX:0,velocityY:0,grounded:true,climbing:false}};
  const hunter={...projected().body,x:1770,y:294,
    velocityX:0,velocityY:0,grounded:true};
  const initialY=member.physicalBodyV8.y;
  for(let i=0;i<10;i++){
    member=m.stepBoardingCrewPhysicsV8([member],fields(world,hunter))[0];
    assert.ok(member.physicalBodyV8.y>=world.minY,
      "the native solver never sends the Yautja above the original ceiling");
  }
  assert.ok(member.physicalBodyV8.y<initialY-70,
    "real ladder climbing changes the actor's collision body, not merely the sprite");
  assert.ok(member.at<1700);
});

test("V8 altitude prevents an unconscious ally from being remotely carried or airlock-teleported",()=>{
  const world=projected().world;
  const elevated={...started().crewV6[1],status:"downed",health:0,order:"hold"};
  const hunter={...projected().body,x:elevated.physicalBodyV8.x,y:504,
    grounded:true,velocityX:0,velocityY:0};
  const refused=m.stepBoardingCrewPhysicsV8([elevated],
    fields(world,hunter,{carry:true,atHatch:true,interact:true}));
  assert.equal(refused[0].status,"downed",
    "vertical gap greater than a body cannot authorize carrying");
  const near={...hunter,y:294,grounded:true};
  const lifted=m.stepBoardingCrewPhysicsV8(refused,fields(world,near,{carry:true}));
  assert.equal(lifted[0].status,"carried");
  assert.equal(lifted[0].health,0);
  assert.equal(lifted[0].physicalBodyV8.y,near.y+near.height-112,
    "carried body follows the actual physical hunter, not a fictional lane marker");
  const upperHatch={...elevated,at:3068,
    physicalBodyV8:{...elevated.physicalBodyV8,x:3036,y:302,grounded:true}};
  const atExit={...near,x:3036,y:504,grounded:true};
  const stillOutside=m.stepBoardingCrewPhysicsV8([upperHatch],
    fields(world,atExit,{atHatch:true,interact:true}));
  assert.notEqual(stillOutside[0].status,"embarked",
    "an upper-deck actor cannot be rescued through the lower-deck airlock");
});

test("V8 real 2D hazard hits only when companion's collision body enters its bounds",()=>{
  const world=projected().world;
  const a=started().crewV6[0];
  const floor={...a,at:1942,order:"hold",
    physicalBodyV8:{...a.physicalBodyV8,x:1910,y:512,grounded:true}};
  const catwalk={...floor,physicalBodyV8:{...floor.physicalBodyV8,y:302}};
  const hunter={...projected().body,x:1800,y:504};
  const hit=m.stepBoardingCrewPhysicsV8([floor],fields(world,hunter))[0];
  const safe=m.stepBoardingCrewPhysicsV8([catwalk],fields(world,hunter))[0];
  assert.ok(hit.health<floor.health);
  assert.equal(safe.health,catwalk.health);
  assert.equal(hit.damageRemainderV8,0);
  const inactive=m.stepBoardingCrewPhysicsV8([floor],
    fields(world,hunter,{nativeElapsed:5}))[0];
  assert.equal(inactive.health,floor.health,"preserve the actual original hazard phase");
});

test("V8 an ally downed DURING the return remains a medical rescue if carried aboard",()=>{
  const witness=crewWitness();
  assert.equal(witness.members[0].health,100);
  const state=started();
  const returned=state.crewV6.map((actor,i)=>i===0
    ? {...actor,status:"embarked",health:0,
        physicalBodyV8:{...actor.physicalBodyV8,
          x:state.distance-64,y:512,grounded:true},
        at:state.distance-32}
    : {...actor,status:"left-behind"});
  const receipt=m.boardingCrewOutcomeV6(witness,returned,true);
  assert.equal(receipt.members[0].health,0);
  assert.deepEqual(receipt.injured,["karhek"]);
  assert.deepEqual(receipt.extracted,["karhek"]);
  assert.equal(m.validBoardingCrewOutcomeV6(witness,receipt,true),true,
    "a healthy outward witness does not disprove a real return-path casualty");
  assert.equal(m.validBoardingCrewOutcomeV6(witness,receipt,false),false,
    "an exploding escape cannot record a safe medical delivery");
});

test("V8 a following Yautja can physically close the final 90-unit gap and board",()=>{
  const world={width:1000,floorY:624,minY:0,platforms:[],climbables:[],hazards:[]};
  const hunter={x:936,y:504,width:64,height:120,
    velocityX:0,velocityY:0,grounded:true,climbing:false};
  let members=[{
    id:"karhek",at:232,health:100,maxHealth:100,
    order:"follow",status:"active",
    physicalBodyV8:{x:200,y:512,width:64,height:112,
      velocityX:0,velocityY:0,grounded:true,climbing:false},
    damageRemainderV8:0,
  }];
  for(let i=0;i<130&&members[0].status!=="embarked";i++)
    members=m.stepBoardingCrewPhysicsV8(members,fields(world,hunter,{
      progress:1000,distance:1000,atHatch:true,interact:true,
    }));
  assert.equal(members[0].status,"embarked",
    "no companion may soft-lock exactly 96 units from the real hatch");
  assert.ok(members[0].at>=910&&members[0].at<=968);
  assert.equal(members[0].health,100);
});

test("V8 source-bound companions roundtrip through checkpoint with exact 2D bodies",()=>{
  const state=started();
  const owner="2026-12-08T09:00:00.000Z";
  const contact={tripId:"voyage-v159-4",contactId:"epine-ronce-grise",
    routeId:"route-oseris-cinder",atLeg:2,shipClassId:"rodeur-epine",seed:19};
  const base={outcome:"captured",dishonour:0,boardingCrewWitnessV6:crewWitness()};
  const saved=m.captureShipBoardingResumeV4(owner,contact,"stealth","leave",base,state);
  assert.ok(saved,"native checkpoint validates actual 2D bodies");
  const restored=m.inspectShipBoardingResumeV4(JSON.parse(JSON.stringify(saved)),owner);
  assert.equal(restored.status,"valid");
  assert.equal(restored.state.escape.crewV6[1].physicalBodyV8.y,302);
  const forged=structuredClone(saved);
  forged.escape.crewV6[1].physicalBodyV8.y=9000;
  assert.equal(m.inspectShipBoardingResumeV4(forged,owner).status,"invalid-save");
  const remote=structuredClone(saved);
  remote.escape.crewV6[0].physicalBodyV8.x+=120;
  assert.equal(m.inspectShipBoardingResumeV4(remote,owner).status,"invalid-save",
    "outbound x receipt and physical x position must remain consistent");
  const healed=structuredClone(saved);
  healed.escape.crewV6[0].health=300;
  assert.equal(m.inspectShipBoardingResumeV4(healed,owner).status,"invalid-save");
  const falseBoarding=structuredClone(saved);
  falseBoarding.escape.crewV6[0].status="embarked";
  assert.equal(m.inspectShipBoardingResumeV4(falseBoarding,owner).status,"invalid-save",
    "no companion can appear at the airlock before reaching its physical floor");
  const falseCarry=structuredClone(saved);
  falseCarry.escape.crewV6[0].status="carried";
  falseCarry.escape.crewV6[0].health=0;
  assert.equal(m.inspectShipBoardingResumeV4(falseCarry,owner).status,"invalid-save",
    "a remotely carried ally may not be minted from a floor across the ship");
  const backward=m.prepareBoardingReturnV2(DECKS,19,"stealth");
  assert.equal(backward.crewV6,undefined,"old solo boarding saves remain solo");
});
