import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { boardingSourceContractV14 } from "./helpers/ship-boarding-contract-v14.mjs";

const qa=homeworldSceneSsrV78();
const escape=qa.load("app/game/systems/shipBoardingEscapeV9.ts");
const closure=qa.load("app/game/systems/shipBoardingAftermathV9.ts");
const ship=qa.load("app/game/systems/shipBoardingInteriorsV5.ts");

const sample={
  version:1,classId:"test-ship",direction:"attack",width:4200,
  rooms:[
    {id:"a0",startX:0,width:700,kind:"airlock",atmosphere:"stable"},
    {id:"a1",startX:700,width:700,kind:"corridor",atmosphere:"stable"},
    {id:"a2",startX:1400,width:700,kind:"maintenance",atmosphere:"stable"},
    {id:"a3",startX:2100,width:700,kind:"reactor",atmosphere:"stable"},
    {id:"a4",startX:2800,width:700,kind:"bridge",atmosphere:"stable"},
    {id:"a5",startX:3500,width:700,kind:"extraction",atmosphere:"stable"},
  ],
  fixtures:[],
  doorways:[
    {x:700,locked:false,plateId:null},
    {x:1400,locked:true,plateId:"qa-plate"},
    {x:2100,locked:false,plateId:null},
    {x:2800,locked:false,plateId:null},
    {x:3500,locked:false,plateId:null},
  ],
};
const tick=(s,input={})=>escape.stepShipEscapeV9(s,
  {move:input.move??-1,sprint:input.sprint??false,interact:input.interact??false,
    crouch:input.crouch??false},1/60,sample);
const travel=(init,opts={})=>{
  let s=init;
  for(let i=0;i<8000&&s.status==="running";i++){
    const nearby=escape.shipEscapeGatesV9(sample).some(gate=>
      !s.openedGateIds.includes(gate.id)&&Math.abs(gate.x-s.x)<70);
    s=tick(s,{move:-1,interact:nearby,crouch:opts.crouch??false}).state;
  }
  return s;
};

test("intact boarding no longer completes in a menu: a real journey starts at the boss",()=>{
  const returnState=escape.createShipEscapeV9(sample,"furtif","intact");
  const bombState=escape.createShipEscapeV9(sample,"furtif","sabotage");
  assert.equal(returnState.status,"running");
  assert.equal(returnState.mode,"intact");
  assert.equal(returnState.secondsLeft,0);
  assert.equal(returnState.totalSeconds,0);
  assert.equal(bombState.status,"arming");
  assert.equal(bombState.mode,"sabotage");
  assert(returnState.startingX>returnState.shuttleX+1000);
  assert.equal(tick(returnState,{move:0}).completed,false);
  assert.equal(tick(returnState,{move:0}).state.status,"running",
    "no fictitious zero-second countdown on peaceful withdrawal");
});

test("return intact physically crosses a real sealed gate before reaching own shuttle",()=>{
  const start=escape.createShipEscapeV9(sample,"furtif","intact");
  const blockedGate=escape.shipEscapeGatesV9(sample)[0];
  let s=start;
  for(let i=0;i<200&&s.x>blockedGate.x+25;i++)s=tick(s).state;
  assert(s.x>=blockedGate.x+19);
  assert(!s.openedGateIds.includes(blockedGate.id));
  const blocked=tick(s);
  assert(blocked.state.x>=blockedGate.x+19);
  s=travel(s);
  assert.equal(s.status,"escaped",JSON.stringify({x:s.x,health:s.health,elapsed:s.elapsed}));
  assert(s.x<=s.shuttleX+1);
  assert(s.openedGateIds.includes(blockedGate.id));
  assert(s.health>0);
  assert.equal(s.secondsLeft,0);
  assert(escape.validateShipEscapeResultV9({
    approach:"furtif",fate:"intact",secondsLeft:null,alarmCount:s.alarmCount,
  }));
});

test("crouching reduces guard detection while sacrificing travel speed",()=>{
  const stealth=escape.createShipEscapeV9(sample,"furtif","intact");
  const guards=escape.shipEscapeGuardPositionsV9(sample,0);
  assert(guards.length>0);
  const target=guards[0];
  const common={...stealth,x:target+30};
  const crouching=tick(common,{move:0,crouch:true}).state;
  const walking=tick(common,{move:0}).state;
  assert(crouching.alarm<=walking.alarm,
    "crouching reduces alert from the same nearby guard");
  const slow=tick(stealth,{move:-1,crouch:true}).state;
  const fast=tick(stealth,{move:-1}).state;
  assert(slow.x>fast.x,
    "crouching traverses less distance than a normal step");
  assert.equal(escape.validateShipEscapeResultV9({
    approach:"furtif",fate:"intact",secondsLeft:23,alarmCount:0,
  }),false);
});

test("a stealth retreat can fail without inventing a reactor explosion",()=>{
  const s=escape.createShipEscapeV9(sample,"assaut","intact");
  const guardX=escape.shipEscapeGuardPositionsV9(sample,4)[0];
  assert(guardX);
  let hurt={...s,x:guardX,health:1,alarm:88,elapsed:4};
  for(let i=0;i<100&&hurt.status==="running";i++)
    hurt=tick(hurt,{move:0}).state;
  assert.equal(hurt.status,"killed");
  assert.equal(hurt.secondsLeft,0);
  assert(escape.validateShipEscapeResultV9({
    approach:"assaut",fate:"lost-on-retreat",secondsLeft:null,alarmCount:hurt.alarmCount,
  }));
  assert(!escape.validateShipEscapeResultV9({
    approach:"assaut",fate:"lost-on-retreat",secondsLeft:0,alarmCount:0,
  }));
});

test("V9 closure reader accepts new withdrawal loss but rejects forged fate/extra rewards",()=>{
  const valid={approach:"furtif",fate:"lost-on-retreat",secondsLeft:null,alarmCount:2};
  const entry={tripId:"voyage-v159-2",contactId:"enemy-scouter",
    shipClassId:"rodeur-epine",aftermath:valid};
  assert.deepEqual(closure.readShipBoardingClosuresV9([entry],2),[entry]);
  assert.equal(closure.readShipBoardingClosuresV9([{
    ...entry,aftermath:{...valid,reward:"new ship"},
  }],2),null);
  assert.equal(closure.readShipBoardingClosuresV9([{
    ...entry,aftermath:{...valid,secondsLeft:10},
  }],2),null);
});

test("legacy V10 presentation and native departure callbacks preserve both physical trajectories",()=>{
  const shell=boardingSourceContractV14();
  const view=fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx","utf8");
  const travel=fs.readFileSync("app/game/systems/spaceTravelBoardingV1.ts","utf8");
  const css=fs.readFileSync("app/game/ShipBoardingEscapeV9.module.css","utf8");
  assert.match(view,/data-return-intact=\{mode==="intact"\}/);
  assert.match(view,/data-return-mode-v10=\{mode\}/);
  assert.match(view,/data-ship-escape-v9-success/);
  assert.match(css,/data-return-intact="true"/);
  assert.match(travel,/lost-on-retreat/);
  const resolution=qa.load("app/game/systems/shipBoardingResolutionV2.ts");
  const authored=ship.createDeepShipBoardingV5({direction:"attack",shipClassId:"escorte-coloniale",seed:42});
  const requests=[],inputChanges=[],checkpointFlags=[];
  const requestBindings={nativeDurableV14:false,cargoLog:undefined,checkpointError:false,nativeRequestId:{current:0},
    setCheckpointError:value=>checkpointFlags.push(value),setNativeInput:value=>inputChanges.push(value),
    setNativeRequest:value=>requests.push(value)};
  const baseResult={outcome:"captured",dishonour:0,
    exitVitalsV2:{health:27,maxHealth:100,energy:9,maxEnergy:100},
    exitPositionV3:{x:authored.level.world.width-300,worldWidth:authored.level.world.width}};
  const bindings={...resolution,baseResult,briefing:authored.briefing,seed:42,effectiveApproach:"stealth",
    playerHullPercent:81,returnHazards:authored.level.world.hazards,worldHazardElapsedV5:110,
    returnGeometry:undefined,nativeEnabled:true,method:"overload",
    requestNativeReturn:shell.callback("requestNativeReturn",requestBindings)};
  const select=shell.callback("selectDeparture",bindings),sabotage=shell.callback("sabotage",bindings);
  // Neither a renderer, a result writer nor a phase-changing setter exists in
  // this context. A choice must request a physical return, never settle it.
  select("leave");select("claim");sabotage();
  assert.deepEqual(requests.map(request=>request.decision),["leave","claim","sabotage"]);
  assert.deepEqual(requests.map(request=>request.id),[1,2,3]);
  for(const request of requests){
    const state=request.initial;
    assert.equal(state.status,"running");assert.equal(state.sabotageArmed,false);
    assert.equal(state.hatchSealed,false);assert.equal(state.shipSeparation,0);
    assert.equal(state.progress,300);assert.equal(state.integrity,27);
    assert.equal(state.energyPercent,9);assert.equal(state.playerHullPercent,81);
    assert.equal(state.nativeElapsedV5,110);
    assert.equal(state.mission,request.decision==="sabotage"?"sabotage":"return");
    assert.equal(state.secondsLeft,request.decision==="sabotage"?state.secondsTotal:0);
    assert.throws(()=>resolution.resolveBoardingDepartureV2(baseResult,request.decision,"stealth",state),
      /completed return|unfinished reactor escape/,"the decision alone grants neither extraction nor prize");
  }
  assert.deepEqual(checkpointFlags,[false,false,false]);assert.equal(inputChanges.length,3);
  // A refused durable decision keeps the same receipt and cannot submit the
  // next route. The real callback performs its retry before any state setter.
  const pinned={snapshot:{checkpoint:{phase:"extraction"}}},attempts=[];
  const refused=shell.callback("requestNativeReturn",{...requestBindings,nativeDurableV14:true,
    checkpointError:true,nativeDecisionPersistenceV14:{current:pinned},
    nativeCheckpoint:payload=>{attempts.push(payload);return false;}});
  refused("leave",requests[0].initial);
  assert.deepEqual(attempts,[pinned]);assert.equal(requests.length,3);
  assert.equal(checkpointFlags.length,3);assert.equal(inputChanges.length,3);
  const canvas=shell.elements("HuntCanvas")[0];
  assert.equal(canvas.props.get("boardingReturnRequestV13"),"nativeRequest");
  assert.equal(canvas.props.get("boardingInputV13"),"nativeInput");
  const legacy=shell.elements("ShipBoardingEscapeV2")[0];
  assert.equal(legacy.props.get("initial"),"escape");
  assert.equal(legacy.props.get("onFinish"),"finishEscape");
});

test("new original ship classes preserve distinct physical return routes",()=>{
  for(const shipClassId of ["escorte-coloniale","transport-synth","brouilleur-renegat"]){
    const b=ship.createDeepShipBoardingV5({
      direction:"attack",shipClassId,seed:42,enemyName:"Test ship",
    });
    assert.deepEqual(b.errors,[],shipClassId+": "+b.errors.join("; "));
    const start=escape.createShipEscapeV9(b.interior,"assaut","intact");
    assert(start.x>start.shuttleX);
    assert.equal(start.mode,"intact");
    assert.equal(escape.shipEscapeTimeLimitV9(b.interior,"furtif")>=38,true);
  }
});


test("actual acquired player ship asset is used for the departure film, not a stolen enemy or invented hull",()=>{
  const client=fs.readFileSync("app/game/GameClient.tsx","utf8");
  const handoff=fs.readFileSync("app/game/SpaceTravelBoardingHandoffV1.tsx","utf8");
  const board=boardingSourceContractV14();
  const exit=fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx","utf8");
  const styles=fs.readFileSync("app/game/ShipBoardingEscapeV9.module.css","utf8");
  assert.match(client,/personalShipId: spacePersonalShipV159\(save\)\.owned/);
  assert.match(handoff,/"personalShipId"/);
  const catalogue=qa.load("app/game/shipCatalogue.ts");
  const own="classic-predator-spaceship";
  const selected=board.evaluate(board.initializer("playerShipId"),{props:{personalShipId:own}});
  assert.equal(selected,own);
  assert.equal(board.evaluate(board.initializer("playerShipId"),{props:{}}),undefined,
    "an absent ownership handoff cannot mint a hull");
  const nativeHull=board.elements("ShipHullImage").find(node=>node.props.get("src")?.includes("shipProfileAssetPath"));
  assert.ok(nativeHull);
  const nativePath=board.evaluate(nativeHull.props.get("src"),{playerShipId:selected,
    shipProfileAssetPath:catalogue.shipProfileAssetPath});
  assert.equal(nativePath,catalogue.shipProfileAssetPath(own));
  assert.equal(board.elements("ShipBoardingEscapeV2")[0].props.get("playerShipId"),"playerShipId",
    "legacy saved escapes receive that same owned ship");
  assert.match(exit,/shipTopAssetPath\(confirmedHull\)/);
  assert.match(exit,/data-personal-hull-v10=/);
  assert.match(exit,/personalHullImageFailed/);
  assert.match(styles,/personalHullArtV10/);
  // The existing V13 artwork is a material source in the real repository,
  // not a generated URI or a hard-coded stand-in for historical ownership.
  assert(fs.existsSync("public/game/ships/v13/classic-predator-spaceship-top.webp"));
});
