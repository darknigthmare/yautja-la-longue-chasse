import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{
  contents:`export * from './app/game/systems/shipBoardingCaptiveNavigationV11';
export * from './app/game/systems/shipBoardingCaptivesV10';
export * from './app/game/systems/shipBoardingReturnPhysicsV7';`,
  resolveDir:root,
},bundle:true,format:"esm",platform:"node",write:false,logLevel:"silent",
  loader:{".png":"empty",".webp":"empty"}});
const m=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));

const world=()=>({width:1000,floorY:624,minY:0,
  platforms:[{id:"upper-deck",x:380,y:414,width:380,height:20,collision:"one-way"}],
  climbables:[{id:"real-ladder",kind:"ladder",x:420,y:414,width:40,height:210}],
  hazards:[],
});
const captive=()=>({x:428,y:530,width:48,height:94,velocityX:0,
  velocityY:0,grounded:true,climbing:false});
const hunter=()=>({x:600,y:294,width:64,height:120,velocityX:0,
  velocityY:0,grounded:true,climbing:false});

test("V11 freed civilian completes the witnessed ladder and stands on the upper deck",()=>{
  for(const dt of [.016,.08,.15]){
    const level=world();
    let body=captive();
    let enteredLadder=false;
    for(let n=0;n<Math.ceil(8/dt);n++){
      const prev={...body};
      body=m.stepBoardingCaptiveNavigationV11(body,hunter(),level,dt,95,false);
      if(body.climbing)enteredLadder=true;
      assert.ok(body.x>=0&&body.x+body.width<=level.width);
      assert.ok(Math.abs(body.x-prev.x)<=130*dt+.001,
        "walking and ladder alignment remain bounded by physical speed");
      assert.ok(Math.abs(body.y-prev.y)<=1400*dt+.001,
        "the body never snaps between decks");
    }
    assert.ok(enteredLadder,"civilian must physically enter the real ladder");
    assert.equal(body.y+body.height,414,`upper-deck arrival at dt=${dt}`);
    assert.equal(body.grounded,true);
    assert.equal(body.climbing,false);
    assert.ok(Math.abs(body.x+body.width/2-(hunter().x+hunter().width/2-62))<.001,
      "civilian has left the ladder and reached the leader's follow position");
  }
});

test("V11 descending stops on the selected intermediate deck instead of falling through it",()=>{
  for(const dt of [.016,.1,.15]){
    const level={...world(),platforms:[
      {id:"highest-deck",x:380,y:204,width:380,height:20,collision:"one-way"},
      ...world().platforms,
    ],climbables:[{id:"three-deck-ladder",kind:"ladder",x:420,y:204,width:40,height:420}]};
    let body={...captive(),y:110};
    let descended=false;
    for(let n=0;n<Math.ceil(8/dt);n++){
      body=m.stepBoardingCaptiveNavigationV11(body,hunter(),level,dt,65,false);
      if(body.climbing&&body.y>110)descended=true;
      assert.ok(body.y+body.height<=414+.00001,
        "descent must not skip the target deck while one-way collision is disabled");
    }
    assert.ok(descended);
    assert.equal(body.y+body.height,414,`intermediate-deck arrival at dt=${dt}`);
    assert.equal(body.grounded,true);
    assert.equal(body.climbing,false);
  }
});

test("V11 leaving a ladder onto solid support does not launch a new jump",()=>{
  const level={...world(),platforms:world().platforms.map(platform=>
    ({...platform,collision:"solid"})),climbables:[
    {id:"upper-to-solid-deck",kind:"ladder",x:420,y:204,width:40,height:210},
  ]};
  let body={...captive(),y:306,grounded:false,climbing:true,velocityY:175};
  for(let n=0;n<40;n++){
    body=m.stepBoardingCaptiveNavigationV11(body,hunter(),level,.1,95,false);
    assert.ok(body.y>=306-.00001,"detaching onto support must not create upward launch velocity");
  }
  assert.equal(body.y+body.height,414);
  assert.equal(body.grounded,true);
  assert.equal(body.climbing,false);
});

test("V11 a nearby short ladder cannot hijack the observed full-height ladder",()=>{
  const level={...world(),climbables:[
    {id:"short-adjacent-ladder",kind:"ladder",x:390,y:550,width:40,height:74},
    ...world().climbables,
  ]};
  let body=captive();
  for(let n=0;n<80;n++)
    body=m.stepBoardingCaptiveNavigationV11(body,hunter(),level,.1,95,false);
  assert.equal(body.y+body.height,414);
  assert.equal(body.grounded,true);
  assert.equal(body.climbing,false);
});

test("V11 the ladder never pulls a captive through a solid ceiling",()=>{
  const level={...world(),platforms:[
    {id:"sealed-solid-deck",x:380,y:400,width:380,height:14,collision:"solid"},
  ]};
  const leader={...hunter(),y:280};
  let body=captive();
  for(let n=0;n<80;n++){
    body=m.stepBoardingCaptiveNavigationV11(body,leader,level,.1,95,false);
    assert.ok(body.y>=414-.00001,"the real solid deck blocks the head throughout the climb");
  }
  assert.ok(body.y+body.height>leader.y+leader.height);
});

test("V11 a serialized mid-ladder body resumes the same physical route without hidden navigation state",()=>{
  const level=world();
  let body=captive();
  for(let n=0;n<8;n++)
    body=m.stepBoardingCaptiveNavigationV11(body,hunter(),level,.1,95,false);
  assert.equal(body.climbing,true);
  assert.ok(body.y+body.height>414&&body.y+body.height<462,
    "checkpoint is inside the old 48px premature-detachment zone");
  let restored=JSON.parse(JSON.stringify(body));
  for(let n=0;n<80;n++){
    body=m.stepBoardingCaptiveNavigationV11(body,hunter(),level,.1,95,false);
    restored=m.stepBoardingCaptiveNavigationV11(restored,hunter(),level,.1,95,false);
    assert.deepEqual(restored,body);
  }
  assert.equal(restored.y+restored.height,414);
  assert.equal(restored.grounded,true);
  assert.equal(restored.climbing,false);
});

test("V11 a captive climbs up, returns down and physically reaches the lower hatch before boarding",()=>{
  const level=world();
  let actor={id:"barge-ecorcheuse-captive-01",status:"freed",
    health:60,maxHealth:60,damageRemainder:0,body:captive()};
  const step=(player,atHatch,elapsed)=>{
    const before=actor;
    [actor]=m.stepBoardingReturnCaptivesV10([actor],{
      dt:.08,progress:atHatch?1000:632,distance:1000,elapsed,
      player,world:level,release:false,carry:false,interact:true,
      atHatch,leave:false,armed:false,
    });
    assert.ok(Math.abs(actor.body.x-before.body.x)<=130*.08+.001);
    if(actor.body.y+actor.body.height<624-.001)
      assert.notEqual(actor.status,"embarked");
  };
  for(let n=0;n<100;n++)step(hunter(),false,n*.08);
  assert.equal(actor.body.y+actor.body.height,414);
  assert.equal(actor.body.grounded,true);
  const lowerHatch={...hunter(),x:936,y:504};
  let usedReturnLadder=false;
  for(let n=0;n<250&&actor.status!=="embarked";n++){
    step(lowerHatch,true,8+n*.08);
    if(actor.body.climbing)usedReturnLadder=true;
  }
  assert.ok(usedReturnLadder,"the captive must physically descend, not spawn at the hatch");
  assert.equal(actor.status,"embarked");
  assert.equal(actor.body.y+actor.body.height,624);
  assert.equal(actor.body.grounded,true);
  assert.ok(actor.body.x+actor.body.width/2>=910);
  assert.equal(actor.health,60);
});

test("V11 a higher deck WITHOUT an original ladder never causes a teleport",()=>{
  const level={...world(),climbables:[]};
  let body=captive();
  for(let n=0;n<25;n++)
    body=m.stepBoardingCaptiveNavigationV11(body,hunter(),level,.1,65,false);
  assert.ok(body.y>=530-1,
    "no climbable in HuntCanvas means the captive remains on the lower floor");
  assert.equal(body.climbing,false);
});

test("V11 a still-living hostile blocks the civilian in either travel direction",()=>{
  const level={width:1000,floorY:624,minY:0,
    platforms:[],climbables:[],hazards:[]};
  const guard={id:"true-hostile",at:480,status:"active",yV9:577,heightV9:94};
  const approaching={...captive(),x:500};
  const leader={...hunter(),x:200,y:504};
  let body=approaching;
  for(let n=0;n<22;n++){
    const stepped=m.stepBoardingCaptiveNavigationV11(body,leader,level,.1,95,false);
    body=m.blockBoardingCaptiveByHostilesV11(body,stepped,level,[guard]);
  }
  assert.ok(body.x+body.width/2>=guard.at+24-.01,
    "civilian does not pass through a hostile when retreating LEFT");
  const released=m.stepBoardingCaptiveNavigationV11(body,leader,level,.1,95,false);
  const passed=m.blockBoardingCaptiveByHostilesV11(
    body,released,level,[{...guard,status:"repelled"}]);
  assert.ok(passed.x<body.x,"repelling is not a fabricated death; route becomes passable");
});

test("V11 upper-deck enemy never becomes an invisible wall on lower passage",()=>{
  const level={width:1000,floorY:624,minY:0,
    platforms:[],climbables:[],hazards:[]};
  const before={...captive(),x:500};
  const leader={...hunter(),x:200,y:504};
  const stepped=m.stepBoardingCaptiveNavigationV11(before,leader,level,.1,95,false);
  const elevated=m.blockBoardingCaptiveByHostilesV11(before,stepped,level,
    [{id:"upper-enemy",at:500,status:"active",yV9:200,heightV9:94}]);
  assert.equal(elevated.x,stepped.x);
});

test("V11 rescue still requires the real LOWER-deck hatch after taking a ladder",()=>{
  const level=world();
  const occupant={id:"barge-ecorcheuse-captive-01",status:"freed",
    health:60,maxHealth:60,damageRemainder:0,
    body:{...captive(),x:928,y:320,grounded:true}};
  const player={...hunter(),x:936,y:504,grounded:true};
  const [next]=m.stepBoardingReturnCaptivesV10([occupant],{
    dt:.1,progress:1000,distance:1000,elapsed:0,
    player,world:level,release:false,carry:false,interact:true,
    atHatch:true,leave:false,armed:false,
  });
  assert.notEqual(next.status,"embarked",
    "elevated hostage is never rescued through another deck's exit");
  assert.equal(next.health,60);
});


test("V11 the HUD reports a direct observed ladder but never invents an escape route",()=>{
  assert.equal(m.boardingCaptiveRouteHintV11(captive(),hunter(),world()),
    "direct-ladder");
  assert.equal(m.boardingCaptiveRouteHintV11(captive(),hunter(),{
    ...world(),climbables:[],
  }),"no-direct-ladder");
  assert.equal(m.boardingCaptiveRouteHintV11(captive(),{
    ...hunter(),y:504,
  },world()),"same-deck");
});
