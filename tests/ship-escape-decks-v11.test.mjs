import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const decks=qa.load("app/game/systems/shipEscapeDeckV11.ts");
const boarding=qa.load("app/game/systems/shipBoardingInteriorsV5.ts");
const escape=qa.load("app/game/systems/shipBoardingEscapeV9.ts");
const lifts=qa.load("app/game/systems/shipElevatorCabinV8.ts");
const classes=["escorte-coloniale","transport-synth","brouilleur-renegat"];
const mockPlan={classId:"escorte-coloniale",width:3200,rooms:[],doorways:[]};
const cabin=(id,x)=>({kind:"ship-cabin-lift",id,x,width:90,rise:262,
  periodSeconds:14,travelSeconds:4,dwellSeconds:3,phase:0});
const mockTerrain=[cabin("lift-one",1900),cabin("lift-two",950)];
const mockRoute=decks.shipEscapeLiftPassagesV11(mockPlan,mockTerrain,2600,180);

test("extraction selects only genuine V8 cabin geometry, orders the floors and keeps old ships legacy",()=>{
  assert.equal(mockRoute.length,2);
  assert.deepEqual(mockRoute.map(item=>[item.id,item.from,item.to]),
    [["lift-one","command","upper"],["lift-two","upper","lower"]]);
  assert(mockRoute.every(item=>lifts.shipElevatorSpecValidV8(item)));
  const unsupported={...mockPlan,classId:"fregate-braise"};
  assert.deepEqual(decks.shipEscapeLiftPassagesV11(unsupported,mockTerrain,2600,180),[]);
  assert.deepEqual(decks.shipEscapeLiftPassagesV11(mockPlan,[],2600,180),[]);
  assert.deepEqual(decks.shipEscapeLiftPassagesV11(mockPlan,mockTerrain,500,180),[]);
});

test("a staged lift physically blocks corridor crossing until upper landing and deliberate embarkation",()=>{
  let state=decks.startShipEscapeDeckV11(mockRoute);
  assert.equal(state.deckV11,"command");
  const blocked=decks.stepShipEscapeDeckV11(state,mockRoute,1942,1905,false,3);
  assert.equal(blocked.blocked,true);
  assert(blocked.x>=mockRoute[0].x+21);
  assert.equal(blocked.state.deckV11,"command");
  assert.equal(blocked.state.activeLiftIdV11,null);
  const bogus=decks.stepShipEscapeDeckV11(state,mockRoute,1770,1720,false,3);
  assert.equal(bogus.blocked,true,
    "an invalid transient X must not bypass a cabin that is still required");
  assert(bogus.x>=mockRoute[0].x+21);
  const unavailable=decks.stepShipEscapeDeckV11(state,mockRoute,1942,1915,true,3);
  assert.equal(unavailable.state.activeLiftIdV11,null,
    "lift is still at the lower floor when timer t=3");
  const boarded=decks.stepShipEscapeDeckV11(state,mockRoute,1942,1914,true,8);
  assert.equal(boarded.riding,true);
  assert.equal(boarded.state.activeLiftIdV11,"lift-one");
  const moveWhileRiding=decks.stepShipEscapeDeckV11(boarded.state,mockRoute,
    1900,100,true,11);
  assert.equal(moveWhileRiding.riding,true);
  assert.equal(moveWhileRiding.x,1900,"the character cannot teleport out mid-flight");
  assert(moveWhileRiding.state.liftProgressV11<1);
  const landed=decks.stepShipEscapeDeckV11(moveWhileRiding.state,mockRoute,1900,100,true,14);
  assert.equal(landed.blocked,true);
  assert.equal(landed.riding,false);
  assert.equal(landed.state.deckV11,"upper");
  assert.equal(landed.state.activeLiftIdV11,null);
  assert.deepEqual(landed.state.completedLiftIdsV11,["lift-one"]);
  assert(landed.x<1900);
  const repeat=decks.stepShipEscapeDeckV11(landed.state,mockRoute,1800,1750,true,14.1);
  assert.deepEqual(repeat.state.completedLiftIdsV11,["lift-one"]);
});

test("the second real lower-deck lift is mandatory before reaching the shuttle",()=>{
  const onUpper={...decks.startShipEscapeDeckV11(mockRoute),
    deckV11:"upper",completedLiftIdsV11:["lift-one"]};
  const denial=decks.stepShipEscapeDeckV11(onUpper,mockRoute,980,930,false,8);
  assert(denial.x>=972);
  assert.equal(denial.state.deckV11,"upper");
  const boardingSecond=decks.stepShipEscapeDeckV11(onUpper,mockRoute,980,948,true,8);
  assert.equal(boardingSecond.state.activeLiftIdV11,"lift-two");
  const completed=decks.stepShipEscapeDeckV11(boardingSecond.state,mockRoute,950,910,false,14);
  assert.equal(completed.state.deckV11,"lower");
  assert.deepEqual(completed.state.completedLiftIdsV11,["lift-one","lift-two"]);
  const exit=decks.stepShipEscapeDeckV11(completed.state,mockRoute,880,750,false,15);
  assert.equal(exit.x,750,"after both platforms the shuttle corridor is open");
});

test("new ship boarding plans place authored cabins on the retreat line; no mid-air phantom crossing",()=>{
  for(const classId of classes)for(const seed of [1,7,42,57,95]){
    const game=boarding.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed,enemyName:"V11 QA hull",
    });
    assert.deepEqual(game.errors,[],game.errors.join("; "));
    const start=escape.shipEscapeStartX_V9(game.interior);
    const shuttle=escape.shipEscapeShuttleX_V9(game.interior);
    const plan=decks.shipEscapeLiftPassagesV11(game.interior,
      game.level.terrain?.primitives??[],start,shuttle);
    assert(plan.length>=2,classId+" seed "+seed+" missing two accessible authored cabins");
    assert.deepEqual(decks.auditShipEscapeLiftPassagesV11(
      game.interior,game.level.terrain?.primitives??[]),[]);
    const state=escape.createShipEscapeV9(game.interior,"assaut","intact",
      game.level.terrain?.primitives??[]);
    assert.equal(state.deckV11,"command");
    assert.equal(state.completedLiftIdsV11.length,0);
  }
});

test("V11 deck transitions actually block and carry the live V10 return simulation",()=>{
  const plan={...mockPlan,rooms:[
    {startX:0,width:1000,id:"r0",kind:"airlock",atmosphere:"stable"},
    {startX:1000,width:1000,id:"r1",kind:"maintenance",atmosphere:"stable"},
    {startX:2000,width:1200,id:"r2",kind:"reactor",atmosphere:"stable"},
  ]};
  const first=escape.createShipEscapeV9(plan,"furtif","intact",mockTerrain);
  assert.equal(first.deckV11,"command");
  const stop=mockRoute[0];
  const blocked=escape.stepShipEscapeV9({...first,x:stop.x+42,elapsed:8},
    {move:-1,sprint:true,interact:false,crouch:false},1/60,plan,mockTerrain);
  assert(blocked.state.x>=stop.x+21);
  assert.equal(blocked.state.completedLiftIdsV11.length,0);
  const boarded=escape.stepShipEscapeV9({...first,x:stop.x+40,elapsed:8},
    {move:-1,sprint:false,interact:true},1/60,plan,mockTerrain);
  assert.equal(boarded.state.activeLiftIdV11,stop.id);
  assert.equal(boarded.state.deckV11,"command");
  const riding=escape.stepShipEscapeV9({...boarded.state,elapsed:11},{
    move:-1,sprint:true,interact:true},1/60,plan,mockTerrain);
  assert.equal(riding.state.x,stop.x);
  assert.equal(riding.state.activeLiftIdV11,stop.id);
  assert(riding.state.liftProgressV11<1);
});

test("sabotage timer reserves time for actual cabins without exceeding the signed V9 115s bound",()=>{
  for(const classId of classes)for(const seed of [1,7,42,57,95]){
    const b=boarding.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed,enemyName:"Countdown QA",
    });
    const plain=escape.createShipEscapeV9(b.interior,"furtif","sabotage");
    const staged=escape.createShipEscapeV9(b.interior,"furtif","sabotage",
      b.level.terrain?.primitives??[]);
    assert(staged.totalSeconds>plain.totalSeconds,classId+" seed "+seed);
    assert(staged.totalSeconds<=115);
    assert(staged.totalSeconds>=38);
    const returnIntact=escape.createShipEscapeV9(b.interior,"furtif","intact",
      b.level.terrain?.primitives??[]);
    assert.equal(returnIntact.totalSeconds,0);
    assert.equal(returnIntact.secondsLeft,0);
  }
});

test("V11 multi-deck presentation shows real cabin, progress and reduced-motion accessibility",()=>{
  const ui=fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx","utf8");
  const css=fs.readFileSync("app/game/ShipBoardingEscapeV9.module.css","utf8");
  const engine=fs.readFileSync("app/game/systems/shipBoardingEscapeV9.ts","utf8");
  assert.match(ui,/data-deck-lift-v11=/);
  assert.match(ui,/data-ship-deck-v11/);
  assert.match(ui,/liftProgressV11/);
  assert.match(ui,/shipEscapeLiftPassagesV11/);
  assert.match(css,/\.liftCabinV11/);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(engine,/stepShipEscapeDeckV11/);
});
