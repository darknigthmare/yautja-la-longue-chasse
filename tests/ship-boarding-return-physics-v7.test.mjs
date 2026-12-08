import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const bundle=await build({stdin:{
  contents:`export * from './app/game/systems/shipBoardingReturnPhysicsV7';
export * from './app/game/systems/platformCollision';
export * from './app/game/systems/shipBoardingCaptiveNavigationV11';
export * from './app/game/systems/shipBoardingCaptivesV10';
export * from './app/game/systems/shipBoardingCrewPhysicsV8';
export * from './app/game/systems/shipBoardingResolutionV2';
export * from './app/game/systems/shipBoardingResumeV4';`,
  resolveDir:root,
},bundle:true,format:"esm",platform:"node",write:false,logLevel:"silent",
  loader:{".png":"empty",".webp":"empty"}});
const m=await import("data:text/javascript;base64,"+
  Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const DECKS=[
  {kind:"airlock",label:"Sas",startX:0,width:700},
  {kind:"corridor",label:"Coursive",startX:700,width:900},
  {kind:"engine-room",label:"Machines",startX:1600,width:800},
  {kind:"exit-airlock",label:"Porte",startX:2400,width:700},
];
const original=()=>({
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
const returnState=(world=original())=>
  m.prepareBoardingReturnV2(DECKS,19,"stealth",0,undefined,[],
    {x:world.player.x+world.player.width/2,worldWidth:world.width},
    100,[],0,undefined,world);

test("V7 reuses exactly the original platforms and ladder in the reversed hull",()=>{
  const source=original();
  const physical=m.projectBoardingReturnWorldV7(source,3100);
  assert.ok(physical);
  assert.equal(physical.world.platforms[0].x,1376);
  assert.equal(physical.world.climbables[0].x,1614);
  assert.equal(physical.world.hazards[0].x,1910);
  assert.equal(physical.body.x,696);
  assert.equal(physical.body.y,504);
  assert.equal(physical.body.grounded,true);
  assert.equal(m.sameBoardingWorldV7(physical.world,source),true);
  assert.equal(m.projectBoardingReturnWorldV7(source,3200),null);
  const altered={...source,platforms:[{...source.platforms[0],x:1690},source.platforms[1]]};
  assert.equal(m.sameBoardingWorldV7(physical.world,altered),false);
  const decorated={...source,platforms:source.platforms.map(p=>({...p,material:"metal",routeId:"ground"})),
    climbables:source.climbables.map(z=>({...z,staminaPerSecond:2})),
    hazards:source.hazards.map(h=>({...h,noisePerSecond:0.4}))};
  assert.equal(m.sameBoardingWorldV7(physical.world,decorated),true,
    "non-physical metadata must not reject an identical genuine ship");
});

test("V7 the real swept 2D collider blocks solid bulkhead but permits a deliberate jump",()=>{
  const world=m.projectBoardingReturnWorldV7(original(),3100).world;
  const near={...m.projectBoardingReturnWorldV7(original(),3100).body,
    x:1300,y:504,grounded:true,velocityY:0};
  const blocked=m.stepBoardingReturnMotionV7(near,world,{
    desiredProgress:1395,dt:.1,jump:false,climbUp:false,climbDown:false});
  assert.equal(blocked.hitWall,true);
  assert.ok(blocked.progress<=1344.001,"cannot go through a closed original solid wall");
  let airborne=near;
  for(let i=0;i<2;i++)airborne=m.stepBoardingReturnMotionV7(airborne,world,{
    desiredProgress:airborne.x+airborne.width/2,dt:.1,jump:i===0,
    climbUp:false,climbDown:false}).body;
  assert.ok(airborne.y+airborne.height<544,"hunter is genuinely above the lower bulkhead");
  const leap=m.stepBoardingReturnMotionV7(airborne,world,{
    desiredProgress:1395,dt:.1,jump:false,climbUp:false,climbDown:false});
  assert.ok(leap.progress>1344,"only a physical arc can cross the low wall");
});

test("V7 original ladder produces vertical movement without a fictional teleport",()=>{
  const world=m.projectBoardingReturnWorldV7(original(),3100).world;
  let body={...m.projectBoardingReturnWorldV7(original(),3100).body,
    x:1614,y:504,grounded:true,velocityY:0};
  for(let i=0;i<5;i++){
    body=m.stepBoardingReturnMotionV7(body,world,{
      desiredProgress:body.x+body.width/2,dt:.1,jump:false,
      climbUp:true,climbDown:false}).body;
  }
  assert.ok(body.y<460,"the original ladder must move the body upwards");
  assert.ok(body.y+body.height>414,"five ticks cannot teleport to an upper platform");
  assert.equal(body.climbing,true);
});

test("V7 height-aware hazards damage floor traversal, not a hunter on an upper catwalk",()=>{
  const world=m.projectBoardingReturnWorldV7(original(),3100).world;
  const grounded={x:1930,y:504,width:64,height:120,velocityX:0,
    velocityY:0,grounded:true,climbing:false};
  const elevated={...grounded,y:300,grounded:false};
  assert.equal(m.boardingReturnHazardDamageV7(world,grounded,grounded,0,.1,0).damage,3);
  assert.equal(m.boardingReturnHazardDamageV7(world,elevated,elevated,0,.1,0).damage,0);
  assert.equal(m.boardingReturnHazardDamageV7(world,grounded,grounded,5,.1,0).damage,0,
    "original machine cycle is not active in this phase");
  assert.equal(m.boardingReturnHazardDamageV7(world,grounded,grounded,10,.1,0).damage,3);
});

test("V7 an actual foot or shoulder overlap is harmful even when the body centre is outside",()=>{
  const body={x:100,y:504,width:64,height:120,velocityX:0,velocityY:0,
    grounded:true,climbing:false};
  const world={width:1000,floorY:624,minY:0,platforms:[],climbables:[],hazards:[{
    id:"floor-fire",kind:"fire",x:155,y:610,width:100,height:14,
    damagePerSecond:30,cycle:null,
  }]};
  assert.equal(m.boardingReturnHazardDamageV7(world,body,body,0,.1,0).damage,3);
  const touching={...body,x:91};
  assert.equal(m.boardingReturnHazardDamageV7(world,touching,touching,0,.1,0).damage,0,
    "touching an edge with no overlapping body area is not exposure");
});

test("V7 a diagonal near miss is not an invented hazard hit",()=>{
  const before={x:0,y:0,width:10,height:10,velocityX:0,velocityY:0,
    grounded:false,climbing:false};
  const after={...before,x:100,y:100};
  const world={width:1000,floorY:624,minY:0,platforms:[],climbables:[],hazards:[{
    id:"corner-fire",kind:"fire",x:50,y:0,width:10,height:10,
    damagePerSecond:100,cycle:null,
  }]};
  assert.equal(m.boardingReturnHazardDamageV7(world,before,after,0,.1,0).damage,0,
    "the path bounding box intersects, but the swept body never does");
});

test("V7 crossing a narrow hazard accounts for exposure time independently of frame subdivision",()=>{
  const before={x:0,y:500,width:10,height:100,velocityX:1000,velocityY:0,
    grounded:false,climbing:false};
  const after={...before,x:100};
  const world={width:1000,floorY:624,minY:0,platforms:[],climbables:[],hazards:[{
    id:"thin-leak",kind:"fire",x:50,y:500,width:10,height:100,
    damagePerSecond:100,cycle:null,
  }]};
  const full=m.boardingReturnHazardDamageV7(world,before,after,0,.1,0);
  assert.equal(full.damage,2,"only 20ms of the 100ms sweep overlaps the leak");
  let total=0,residual=0;
  for(let n=0;n<20;n++){
    const part=m.boardingReturnHazardDamageV7(world,{...before,x:n*5},
      {...before,x:(n+1)*5},n*.005,.005,residual);
    total+=part.damage;residual=part.residual;
  }
  assert.equal(total,full.damage);
  assert.ok(Math.abs(residual-full.residual)<1e-8);
});

test("V7 cyclic damage integrates switch-off and wraparound within a frame",()=>{
  const body={x:100,y:504,width:64,height:120,velocityX:0,velocityY:0,
    grounded:true,climbing:false};
  const world={width:1000,floorY:624,minY:0,platforms:[],climbables:[],hazards:[{
    id:"cyclic-surge",kind:"electrical-surge",x:100,y:500,width:100,height:124,
    damagePerSecond:100,cycle:{periodSeconds:1,activeSeconds:.2,phaseSeconds:0},
  }]};
  assert.equal(m.boardingReturnHazardDamageV7(world,body,body,.15,.1,0).damage,5);
  assert.equal(m.boardingReturnHazardDamageV7(world,body,body,.95,.1,0).damage,5);
  assert.equal(m.boardingReturnHazardDamageV7(world,body,body,.3,.1,0).damage,0);
  const resumed=m.boardingReturnHazardDamageV7(world,body,body,.175,.05,.5);
  assert.equal(resumed.damage,3,"fractional damage survives a saved cycle boundary");
});

const traceBodyV13=()=>({x:0,y:100,width:10,height:10,
  velocityX:1000,velocityY:820,grounded:false,climbing:false});
const traceWorldV13=(hazards=[],floorY=624)=>({width:1000,floorY,minY:0,
  platforms:[{id:"trace-wall",x:50,y:100,width:10,height:300,collision:"solid"}],
  climbables:[],hazards,
});
const traceHazardV13=(x,y,extra={})=>({id:"trace-fire",kind:"fire",x,y,width:5,height:10,
  damagePerSecond:100,cycle:null,...extra});
const tracedReturnV13=world=>m.stepBoardingReturnMotionV7(traceBodyV13(),world,{
  desiredProgress:105,dt:.1,jump:false,climbUp:false,climbDown:false,
});
const doseV13=value=>value.damage+value.residual;

test("V13 native trace preserves the old solve and records wall, floor and stationary time",()=>{
  const before=traceBodyV13(),world=traceWorldV13([],170),desired={x:100,y:200};
  const traced=m.resolvePlatformMotionWithTraceV13(before,desired,world.platforms,world.floorY);
  assert.deepEqual(traced.motion,m.resolvePlatformMotion(before,desired,world.platforms,world.floorY));
  assert.equal(traced.motion.x,40);
  assert.equal(traced.motion.y,160);
  assert.equal(traced.motion.grounded,true);
  assert.equal(traced.motion.hitWall,true);
  assert.deepEqual(traced.trace.map(segment=>[segment.from,segment.to]),[
    [{x:0,y:100},{x:40,y:140}],
    [{x:40,y:140},{x:40,y:160}],
    [{x:40,y:160},{x:40,y:160}],
  ]);
  assert.equal(traced.trace[0].startTime,0);
  assert.ok(Math.abs(traced.trace[0].endTime-.4)<1e-12);
  assert.ok(Math.abs(traced.trace[1].endTime-.6)<1e-12);
  assert.equal(traced.trace[2].endTime,1);
  for(let i=1;i<traced.trace.length;i++)
    assert.equal(traced.trace[i].startTime,traced.trace[i-1].endTime);
  const waiting=m.resolvePlatformMotionWithTraceV13(before,{x:before.x,y:before.y},[],624);
  assert.deepEqual(waiting.trace,[{
    from:{x:0,y:100},to:{x:0,y:100},startTime:0,endTime:1,
  }],"a motionless body still occupies the whole hazard interval");
});

test("V13 wall sliding follows the real path instead of the endpoint diagonal",()=>{
  const before=traceBodyV13();
  const missedWorld=traceWorldV13([traceHazardV13(20,155)]);
  const missed=tracedReturnV13(missedWorld);
  assert.ok(doseV13(m.boardingReturnHazardDamageV7(missedWorld,before,missed.body,0,.1,0))>0,
    "the fixture distinguishes the old endpoint diagonal");
  assert.equal(doseV13(m.boardingReturnHazardDamageV7(
    missedWorld,before,missed.body,0,.1,0,missed.trace)),0,
    "a hazard inside the chord but outside the actual slide is untouched");
  const hitWorld=traceWorldV13([traceHazardV13(45,160)]);
  const hit=tracedReturnV13(hitWorld);
  assert.equal(doseV13(m.boardingReturnHazardDamageV7(hitWorld,before,hit.body,0,.1,0)),0);
  assert.ok(Math.abs(doseV13(m.boardingReturnHazardDamageV7(
    hitWorld,before,hit.body,0,.1,0,hit.trace))-2)<1e-8,
    "the wall-side body actually spends 20ms crossing this hazard");
});

test("V13 the actual return lifecycle applies traced slide damage to the hunter",()=>{
  const world={...traceWorldV13([traceHazardV13(18,140,{width:2})]),width:3100,
    platforms:[{id:"near-wall",x:20,y:100,width:10,height:300,collision:"solid"}]};
  const state={...returnState(),progress:5,returnWorldV7:world,returnBodyV7:traceBodyV13()};
  const next=m.stepBoardingEscapeV2(state,{forward:true,sprint:true},.1);
  assert.equal(next.returnBodyV7.x,10);
  assert.equal(next.returnBodyV7.y,200);
  assert.equal(next.integrity,98,
    "the lifecycle must pass the retained physical trace, not just its endpoints");
  assert.equal("trace" in next,false);
  assert.equal("trace" in next.returnBodyV7,false);
});

test("V13 stopped time in a hazard still counts, including a cycle active only after landing",()=>{
  const before=traceBodyV13();
  const world=traceWorldV13([traceHazardV13(45,165,{height:5})],170);
  const moved=tracedReturnV13(world);
  assert.ok(Math.abs(doseV13(m.boardingReturnHazardDamageV7(
    world,before,moved.body,0,.1,0,moved.trace))-4.5)<1e-8);
  world.hazards[0].cycle={periodSeconds:.1,activeSeconds:.02,phaseSeconds:0};
  assert.equal(doseV13(m.boardingReturnHazardDamageV7(
    world,before,moved.body,.04,.1,0,moved.trace)),2,
    "the machine activates during the stationary part after both collisions");
});

test("V13 subdividing the same native collision trajectory preserves cyclic exposure",()=>{
  for(const cycle of [null,{periodSeconds:.1,activeSeconds:.02,phaseSeconds:0}]){
    const world=traceWorldV13([traceHazardV13(45,165,{height:5,cycle})],170);
    const before={...traceBodyV13(),velocityY:1000};
    const full=m.resolvePlatformMotionWithTraceV13(before,{x:100,y:200},world.platforms,world.floorY);
    const expected=m.boardingReturnHazardDamageV7(world,before,{...before,...full.motion},
      .04,.1,.25,full.trace);
    for(const parts of [2,5,20]){
      let body=before,damage=0,residual=.25;
      const dt=.1/parts;
      for(let n=0;n<parts;n++){
        const moved=m.resolvePlatformMotionWithTraceV13(body,{
          x:body.x+body.velocityX*dt,y:body.y+body.velocityY*dt,
        },world.platforms,world.floorY);
        const after={...body,...moved.motion};
        const received=m.boardingReturnHazardDamageV7(world,body,after,.04+n*dt,dt,residual,moved.trace);
        damage+=received.damage;residual=received.residual;body=after;
      }
      assert.equal(body.x,full.motion.x);
      assert.equal(body.y,full.motion.y);
      assert.ok(Math.abs(damage+residual-doseV13(expected))<1e-8,
        `exposure matches across ${parts} subframes`);
    }
  }
});

test("V13 a follower's final ladder sub-step preserves elapsed time and is not saved with its body",()=>{
  const world={width:1000,floorY:624,minY:0,
    platforms:[{id:"deck",x:380,y:414,width:380,height:20,collision:"one-way"}],
    climbables:[{id:"ladder",kind:"ladder",x:420,y:414,width:40,height:210}],
    hazards:[traceHazardV13(350,200,{width:500,height:424,
      cycle:{periodSeconds:1,activeSeconds:.04,phaseSeconds:0}})],
  };
  const player={x:600,y:294,width:64,height:120,velocityX:0,velocityY:0,grounded:true,climbing:false};
  const body={x:416,y:326,width:48,height:94,velocityX:0,velocityY:-210,grounded:false,climbing:true};
  const trace=[];
  const moved=m.stepBoardingCaptiveNavigationV11(body,player,world,.1,95,false,trace);
  assert.equal(trace[0].startTime,0);
  assert.ok(Math.abs(trace[0].endTime-2/7)<1e-12);
  assert.ok(Math.abs(trace.at(-1).endTime-1)<1e-12);
  assert.ok(Math.abs(doseV13(m.boardingReturnHazardDamageV7(world,body,moved,.97,.1,0,trace))-4)<1e-8);
  assert.deepEqual(Object.keys(moved).sort(),Object.keys(body).sort(),
    "trace remains transient; the physical save schema has no new fields");
  const [captive]=m.stepBoardingReturnCaptivesV10([{
    id:"barge-ecorcheuse-captive-01",status:"freed",health:60,maxHealth:60,damageRemainder:0,body,
  }],{dt:.1,progress:632,distance:1000,elapsed:.97,player,world,
    release:false,carry:false,interact:false,atHatch:false,leave:false,armed:false});
  assert.equal(captive.health,56,"the real captive damage caller uses the composed trace");
});

test("V13 followers do not receive damage from paths cut off by a live guard or sealed gate",()=>{
  const player={x:800,y:504,width:64,height:120,velocityX:0,velocityY:0,grounded:true,climbing:false};
  const world={width:1000,floorY:624,minY:0,platforms:[],climbables:[],
    hazards:[traceHazardV13(493,550,{width:10,height:74})]};
  const guard={id:"guard",at:480,status:"active",yV9:568,heightV9:112};
  const crew={id:"karhek",at:452,status:"active",order:"follow",health:100,maxHealth:100,
    damageRemainderV8:0,physicalBodyV8:{x:420,y:512,width:64,height:112,
      velocityX:0,velocityY:0,grounded:true,climbing:false}};
  const fields={dt:.1,progress:832,distance:1000,atHatch:false,interact:false,
    recall:false,carry:false,leave:false,sabotageArmed:false,reactorDisarmed:false,
    cleared:[],breaches:[],sealedBreaches:[],nativeHazards:[],nativeElapsed:0,
    physicalWorldV8:world,physicalHunterV8:player};
  for(const blocker of [
    {hazards:[],contacts:[guard]},
    {hazards:[{id:"gate",kind:"bulkhead",at:480}],contacts:[]},
  ]){
    const [next]=m.stepBoardingCrewPhysicsV8([crew],{...fields,...blocker});
    assert.ok(next.at<=458);
    assert.equal(next.health,100);
    assert.equal(next.damageRemainderV8,0);
  }
  const captiveWorld={...world,hazards:[traceHazardV13(483,550,{width:5,height:74})]};
  const [captive]=m.stepBoardingReturnCaptivesV10([{
    id:"barge-ecorcheuse-captive-01",status:"freed",health:60,maxHealth:60,damageRemainder:0,
    body:{x:430,y:530,width:48,height:94,velocityX:0,velocityY:0,grounded:true,climbing:false},
  }],{dt:.1,progress:832,distance:1000,elapsed:0,player,world:captiveWorld,
    release:false,carry:false,interact:false,atHatch:false,leave:false,armed:false,contacts:[guard]});
  assert.equal(captive.body.x+24,456);
  assert.equal(captive.health,60);
  assert.equal(captive.damageRemainder,0);
});

test("V7 real return state and V4 checkpoint preserve body, altitude, collision and geometry",()=>{
  let state=returnState();
  assert.ok(state.returnWorldV7);
  assert.equal(state.returnBodyV7.y,504);
  assert.equal(state.progress,728);
  assert.equal(state.returnWorldV7.platforms.length,2);
  assert.equal(state.hazards.length,0,"observed geometry must not invent a security gate");
  assert.deepEqual(state.nativeHazardsV5,[],"V7 clock has independent physical source");
  state=m.stepBoardingEscapeV2(state,{forward:true,sprint:true},.1);
  assert.ok(state.progress>728);
  assert.equal(state.returnBodyV7.x+state.returnBodyV7.width/2,state.progress);
  const owner="2026-12-08T07:00:00.000Z";
  const contact={tripId:"voyage-v159-4",contactId:"epine-ronce-grise",
    routeId:"route-oseris-cinder",atLeg:2,shipClassId:"rodeur-epine",seed:19};
  const base={outcome:"captured",dishonour:0};
  const checkpoint=m.captureShipBoardingResumeV4(owner,contact,"stealth","leave",base,state);
  assert.ok(checkpoint,"the legitimate physical state must remain recoverable");
  assert.equal(m.inspectShipBoardingResumeV4(checkpoint,owner).status,"valid");
  const changed=structuredClone(checkpoint);
  changed.escape.returnWorldV7.platforms[0].x-=40;
  assert.equal(m.inspectShipBoardingResumeV4(changed,owner).status,"valid",
    "snapshot schema validates shape; sameBoardingWorldV7 must reject the wrong authored topology");
  assert.equal(m.sameBoardingWorldV7(changed.escape.returnWorldV7,original()),false);
  const impossible=structuredClone(checkpoint);
  impossible.escape.returnBodyV7.x=100;
  assert.equal(m.inspectShipBoardingResumeV4(impossible,owner).status,"invalid-save");
  const legacy=m.prepareBoardingReturnV2(DECKS,19,"stealth");
  assert.equal(legacy.returnWorldV7,undefined);
  assert.equal(legacy.returnBodyV7,undefined);
});


test("V9 a real survivor on an upper catwalk is physically evaded, not a phantom ground-level roadblock",()=>{
  const enemy={id:"remaining-crew",kind:"human",archetype:"guard",
    x:1300,yV9:358,heightV9:112,health:50,maxHealth:100,damage:12};
  const known=(observed)=>m.prepareBoardingReturnV2(DECKS,19,"stealth",0,
    undefined,[observed],{x:2372,worldWidth:3100},100,[],0,undefined,original());
  const high=known(enemy);
  assert.equal(high.contacts.length,1);
  assert.equal(high.contacts[0].at,1800);
  assert.equal(high.contacts[0].yV9,358);
  const approach={...high,progress:1768,returnBodyV7:{
    ...high.returnBodyV7,x:1736,y:504,grounded:true,velocityY:0}};
  const evaded=m.stepBoardingEscapeV2(approach,{forward:true,sprint:true},.1);
  assert.equal(evaded.contacts[0].status,"evaded",
    "never fabricate an encounter with an enemy on a physically different deck");
  assert.equal(evaded.integrity,approach.integrity);
  assert.ok(evaded.progress>1776);
  const close=known({...enemy,yV9:568});
  const nearby={...close,progress:1768,returnBodyV7:{
    ...close.returnBodyV7,x:1736,y:504,grounded:true,velocityY:0}};
  const blocked=m.stepBoardingEscapeV2(nearby,{forward:true,sprint:true},.1);
  assert.equal(blocked.contacts[0].status,"active",
    "same-floor genuine surviving crew still blocks the route until confronted");
  assert.ok(blocked.progress<=blocked.contacts[0].at-24);
  const legacyEnemy={...enemy};
  delete legacyEnemy.yV9;
  delete legacyEnemy.heightV9;
  const historical=known(legacyEnemy);
  assert.equal(historical.contacts[0].yV9,undefined);
  assert.equal(m.stepBoardingEscapeV2({...historical,progress:1768,
    returnBodyV7:{...historical.returnBodyV7,x:1736,y:504,grounded:true,velocityY:0}},
    {forward:true,sprint:true},.1).contacts[0].status,"active",
    "an old V3 survivor with no physical Y evidence remains subject to legacy safety rules");
});

test("V9 a lower-corridor wall prevents claiming an upper-deck evade before actually crossing X",()=>{
  const enemy={id:"remaining-crew",kind:"human",archetype:"guard",
    x:1710,yV9:358,heightV9:112,health:50,maxHealth:100,damage:12};
  const state=m.prepareBoardingReturnV2(DECKS,19,"stealth",0,undefined,
    [enemy],{x:2372,worldWidth:3100},100,[],0,undefined,original());
  assert.equal(state.contacts[0].at,1390);
  const approach={...state,progress:1336,
    returnBodyV7:{...state.returnBodyV7,
      x:1304,y:504,grounded:true,velocityY:0}};
  const blocked=m.stepBoardingEscapeV2(approach,{forward:true,sprint:true},.15);
  assert.equal(blocked.contacts[0].status,"active",
    "a wall must prevent crediting an unvisited enemy as physically evaded");
  assert.ok(blocked.progress<=1344.01);
});

test("V9 a saved survivor cannot be moved to a different floor to bypass a confrontation",()=>{
  const enemy={id:"remaining-crew",kind:"human",archetype:"guard",
    x:1300,yV9:358,heightV9:112,health:50,maxHealth:100,damage:12};
  const escape=m.prepareBoardingReturnV2(DECKS,19,"stealth",0,undefined,
    [enemy],{x:2372,worldWidth:3100},100,[],0,undefined,original());
  const owner="2026-12-08T09:00:00.000Z";
  const contact={tripId:"voyage-v159-4",contactId:"epine-ronce-grise",
    routeId:"route-oseris-cinder",atLeg:2,shipClassId:"rodeur-epine",seed:19};
  const base={outcome:"captured",dishonour:0,survivingHostilesV3:[enemy]};
  const saved=m.captureShipBoardingResumeV4(owner,contact,"stealth","leave",base,escape);
  assert.ok(saved);
  assert.equal(m.inspectShipBoardingResumeV4(saved,owner).status,"valid");
  const fake=structuredClone(saved);
  fake.escape.contacts[0].yV9=568;
  assert.equal(m.inspectShipBoardingResumeV4(fake,owner).status,"invalid-save");
  const incomplete=structuredClone(saved);
  delete incomplete.escape.contacts[0].heightV9;
  assert.equal(m.inspectShipBoardingResumeV4(incomplete,owner).status,"invalid-save");
  const sourceMoved=structuredClone(saved);
  sourceMoved.baseResult.survivingHostilesV3[0].heightV9=240;
  assert.equal(m.inspectShipBoardingResumeV4(sourceMoved,owner).status,"invalid-save");
});

test("V7 a high platform cannot close the physical floor-level docking airlock",()=>{
  const originalState=returnState();
  const width=originalState.returnBodyV7.width;
  let state={...originalState,progress:originalState.distance,
    returnBodyV7:{...originalState.returnBodyV7,
      x:originalState.distance-width,y:294,grounded:true,velocityY:0}};
  for(let i=0;i<2;i++) state=m.stepBoardingEscapeV2(state,{interact:true},.1);
  assert.equal(state.hatchSealed,false);
  assert.equal(state.status,"running");
  assert.match(state.event,/niveau inférieur|sas/i);
});
