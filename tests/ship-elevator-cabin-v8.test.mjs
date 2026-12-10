import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const elevator=qa.load("app/game/systems/shipElevatorCabinV8.ts");
const terrain=qa.load("app/game/systems/huntCustomRuntimeV1.ts");
const ships=qa.load("app/game/systems/shipBoardingInteriorsV5.ts");

const spec={rise:262,periodSeconds:14,travelSeconds:4,dwellSeconds:3,phase:0};
const p={kind:"ship-cabin-lift",id:"qa-cabin",x:500,width:90,...spec};
const frame=t=>elevator.shipElevatorFrameV8(spec,624,t);

test("two-stop cabin dwells at each floor and returns to the lower stop in a loop",()=>{
  assert.equal(elevator.shipElevatorSpecValidV8(spec),true);
  assert.equal(frame(0).phase,"lower-stop");
  assert.equal(frame(2.5).topY,624);
  assert.equal(frame(5).phase,"ascending");
  assert(Math.abs(frame(5).topY-(624-131))<0.01);
  assert.equal(frame(7).phase,"upper-stop");
  assert.equal(frame(8.5).topY,362);
  assert.equal(frame(11).phase,"descending");
  assert(Math.abs(frame(12).topY-(624-131))<0.01);
  assert.equal(frame(14).topY,624);
  assert.deepEqual(frame(19),frame(5));
  assert.deepEqual(frame(-9),frame(5));
  assert.equal(elevator.shipElevatorSpecValidV8({...spec,periodSeconds:17}),false);
  assert.equal(elevator.shipElevatorSpecValidV8({...spec,travelSeconds:0}),false);
});

test("cabins carry a character standing on the moving deck without teleporting distant actors",()=>{
  const delta=1/60,t=4;
  const previous=elevator.shipElevatorFrameV8(spec,624,t-delta);
  const supported=elevator.shipElevatorSupportV8(spec,624,t,delta,
    previous.topY,515,72,500,90,0);
  assert(supported.supported);
  assert(supported.carryY<0);
  assert(Math.abs(supported.carryY)<4);
  const out=elevator.shipElevatorSupportV8(spec,624,t,delta,
    previous.topY,30,72,500,90,0);
  assert.equal(out.supported,false);
  assert.equal(out.carryY,0);
  const jumping=elevator.shipElevatorSupportV8(spec,624,t,delta,
    previous.topY,515,72,500,90,-300);
  assert.equal(jumping.supported,false);
  const atTop=elevator.shipElevatorSupportV8(spec,624,8,delta,362,515,72,500,90,0);
  assert.equal(atTop.supported,true);
  assert.equal(atTop.carryY,0);
});

test("the native terrain evaluator returns cabin carry and holds at upper-floor stops",()=>{
  const before=terrain.stepHuntTerrainV1(terrain.createHuntTerrainStateV1(),[p],{
    body:{x:515,y:624-116,width:72,height:116,grounded:true,velocityX:0,velocityY:0},
    floorY:624,elapsed:1,deltaSeconds:1/60,
  });
  assert.equal(before.cabinSupported,true);
  assert.equal(before.carryY,0);
  const t=4,feet=elevator.shipElevatorFrameV8(spec,624,t-1/60).topY;
  const during=terrain.stepHuntTerrainV1(before.state,[p],{
    body:{x:515,y:feet-116,width:72,height:116,grounded:false,velocityX:0,velocityY:0},
    floorY:624,elapsed:t,deltaSeconds:1/60,
  });
  assert.equal(during.cabinSupported,true);
  assert(during.carryY<0);
  const outside=terrain.stepHuntTerrainV1(during.state,[p],{
    body:{x:30,y:feet-116,width:72,height:116,grounded:false,velocityX:0,velocityY:0},
    floorY:624,elapsed:t,deltaSeconds:1/60,
  });
  assert.equal(outside.cabinSupported,false);
  assert.equal(outside.carryY,0);
});

test("new original hulls use real cabin geometry; previous three authored classes remain stable",()=>{
  for(const classId of ["escorte-coloniale","transport-synth","brouilleur-renegat"]){
    const game=ships.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed:42,enemyName:"Cargo QA",
    });
    assert.deepEqual(game.errors,[],classId+" "+game.errors.join("; "));
    const cabins=game.level.terrain.primitives.filter(x=>x.kind==="ship-cabin-lift");
    assert(cabins.length>0,classId+" needs a real cabin");
    for(const cabin of cabins) {
      assert(elevator.shipElevatorSpecValidV8(cabin));
      assert(game.level.world.platforms.some(platform=>
        Math.abs(platform.y-(game.level.world.floorY-cabin.rise))<1 &&
        platform.x<cabin.x+cabin.width&&platform.x+platform.width>cabin.x),
        "cabins must deliver the player onto a real upper platform");
    }
  }
  for(const classId of ["rodeur-epine","barge-ecorcheuse","fregate-braise"]){
    const game=ships.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed:42,enemyName:"Legacy QA",
    });
    assert(!game.level.terrain?.primitives?.some(p=>p.kind==="ship-cabin-lift"),
      "older save/fingerprints must not receive V8 elevators");
  }
});

test("HuntCanvas and draw-pass both use the same cabin displacement contract",()=>{
  const client=fs.readFileSync("app/game/HuntCanvas.tsx","utf8");
  const render=fs.readFileSync("app/game/huntTerrainPrimitivesDrawV1.ts","utf8");
  const level=fs.readFileSync("app/game/systems/huntCustomLevelV1.ts","utf8");
  assert.match(client,/frame\.cabinSupported/);
  assert.match(client,/player\.y \+= frame\.carryY/);
  assert.match(render,/shipElevatorFrameV8/);
  assert.match(level,/"ship-cabin-lift"/);
});
