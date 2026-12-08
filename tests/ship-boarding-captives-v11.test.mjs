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

test("V11 freed civilian uses ONLY the witnessed ladder to reach the hunter's upper deck",()=>{
  const level=world();
  let body=captive();
  const startY=body.y;
  let enteredLadder=false;
  for(let n=0;n<18;n++){
    const prev={...body};
    body=m.stepBoardingCaptiveNavigationV11(body,hunter(),level,.1,95,false);
    if(body.climbing)enteredLadder=true;
    assert.ok(body.x>=0&&body.x+body.width<=level.width);
    assert.ok(Math.abs(body.x-prev.x)<=17.1,
      "civilian's horizontal movement cannot jump between ships/decks");
    assert.ok(Math.abs(body.y-prev.y)<=100,
      "climb must be a physical vertical movement, not an instant evacuation");
  }
  assert.ok(enteredLadder,"civilian must physically enter the real ladder");
  assert.ok(body.y<startY-95,"actual body has ascended toward the upper catwalk");
  assert.ok(body.y>=level.minY);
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
