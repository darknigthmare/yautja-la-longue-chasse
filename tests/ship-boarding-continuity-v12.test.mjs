import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { boardingNativeRuntimeV14, boardingSourceContractV14 } from "./helpers/ship-boarding-contract-v14.mjs";

const qa=homeworldSceneSsrV78();
const continuity=qa.load("app/game/systems/shipBoardingContinuityV12.ts");
const escape=qa.load("app/game/systems/shipBoardingEscapeV9.ts");
const boarding=qa.load("app/game/systems/shipBoardingInteriorsV5.ts");
const closures=qa.load("app/game/systems/shipBoardingAftermathV9.ts");

const plan={
  version:1,classId:"escorte-coloniale",direction:"attack",width:4500,
  rooms:Array.from({length:14},(_,i)=>({
    id:"room-"+i,startX:i*320,width:320,
    kind:i===12?"reactor":i===0?"airlock":"corridor",
    atmosphere:"stable",
  })),
  doorways:Array.from({length:13},(_,i)=>({
    x:(i+1)*320,leftRoomId:"room-"+i,rightRoomId:"room-"+(i+1),
    locked:[3,7,11].includes(i),plateId:"sh5-plate-"+i,
  })),
  fixtures:[],
};
const primitives=[
  ...[3,7,11].map(i=>({kind:"sealed-door",id:"sh5-sealed-"+i,x:(i+1)*320,
    width:36,height:224,plateId:"sh5-plate-"+i})),
  {kind:"vacuum-leak",id:"sh5-breach-5",x:1835,width:110,height:235,
    force:310,damagePerSecond:12,cycle:{periodSeconds:10,activeSeconds:7},
    sealPlateId:"sh5-pressure-5"},
  {kind:"pressure-plate",id:"sh5-pressure-5",x:2020,width:58},
];
const captured={
  "sh5-sealed-3":82.5,"sh5-sealed-7":95,"sh5-sealed-11":97,
  "sh5-breach-5":103,
};

test("native openedAt is sanitized to known doors and repaired pressure leaks, not an arbitrary JSON sidecar",()=>{
  const snapshot=continuity.snapshotBoardingTerrainV12({
    ...captured,"not-a-door":2,"sh5-sealed--1":8,
    "sh5-breach-7":Infinity,"sh5-sealed-999":NaN,
    "sh5-sealed-27":-5,
  });
  assert.deepEqual(snapshot.openedAt,captured);
  assert.deepEqual(continuity.snapshotBoardingTerrainV12({}).openedAt,{});
  assert.equal(continuity.snapshotBoardingTerrainV12(
    {"sh5-sealed-3":86401}).openedAt["sh5-sealed-3"],undefined);
});

test("an intact retreat inherits actual opened doors and repairs without spawning new equipment or reward",()=>{
  const intact=continuity.boardingTerrainContinuityV12(plan,primitives,"intact",{openedAt:captured});
  assert.deepEqual(intact.openedGateIds,[
    "escape-gate-3","escape-gate-7","escape-gate-11",
  ]);
  assert.deepEqual(intact.sealedLeakTimesV10,{"sh5-breach-5":0});
  assert.equal(intact.alreadyOpenDoors,3);
  assert.equal(intact.alreadySealedLeaks,1);
  const result=escape.createShipEscapeV9(plan,"furtif","intact",primitives,
    {openedAt:captured});
  assert.deepEqual(result.openedGateIds,intact.openedGateIds);
  assert.deepEqual(result.sealedLeakTimesV10,intact.sealedLeakTimesV10);
  assert.equal(result.status,"running");
  assert.equal(result.secondsLeft,0);
  assert(!("ownedShip" in result));
  assert(!("clanMarks" in result));
});

test("sabotage emergency lockdown re-locks every other pressure door while preserving genuine repairs",()=>{
  const attack=continuity.boardingTerrainContinuityV12(plan,primitives,"sabotage",{openedAt:captured});
  assert.deepEqual(attack.openedGateIds,["escape-gate-3","escape-gate-11"]);
  assert.deepEqual(attack.sealedLeakTimesV10,{"sh5-breach-5":0});
  const bomb=escape.createShipEscapeV9(plan,"assaut","sabotage",primitives,
    {openedAt:captured});
  assert.equal(bomb.status,"arming");
  assert(bomb.openedGateIds.includes("escape-gate-3"));
  assert(!bomb.openedGateIds.includes("escape-gate-7"));
  assert(bomb.sealedLeakTimesV10["sh5-breach-5"]===0);
});

test("forged, foreign or ungenerated door/valve IDs cannot enter the evacuation handoff",()=>{
  const hostile=continuity.boardingTerrainContinuityV12(plan,primitives,"intact",{
    openedAt:{
      ...captured,"sh5-sealed-0":5,"sh5-sealed-13":9,
      "sh5-breach-8":11,"sh5-breach-55":14,
    },
  });
  assert.deepEqual(hostile.openedGateIds,[
    "escape-gate-3","escape-gate-7","escape-gate-11",
  ]);
  assert.deepEqual(hostile.sealedLeakTimesV10,{"sh5-breach-5":0});
  for(const raw of [null,{}, {openedAt:[]}, {openedAt:captured,extra:true},
    {openedAt:Object.fromEntries(Array.from({length:129},(_,i)=>["sh5-sealed-"+i,i]))}]){
    assert.deepEqual(continuity.boardingTerrainContinuityV12(
      plan,primitives,"intact",raw).openedGateIds,[]);
  }
});

test("native return preserves the live world and V12 receipts remain readable",async()=>{
  const hunter=fs.readFileSync("app/game/HuntCanvas.tsx","utf8");
  const shell=boardingSourceContractV14();
  const visual=fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx","utf8");
  assert.match(hunter,/onBoardingTerrainV12/);
  assert.match(hunter,/snapshotBoardingTerrainV12/);
  assert.match(hunter,/boardingTerrainRefV12\.current/);
  const canvases=shell.elements("HuntCanvas");
  assert.equal(canvases.length,1,"combat, decision and return share one native mount");
  for(const [name,value] of Object.entries({key:"level.id",customLevel:"level",
    nativeBoardingV13:"nativeEnabled",boardingReturnRequestV13:"nativeRequest",
    onBoardingDecisionV13:"nativeDecision",onBoardingCheckpointV13:"nativeCheckpoint"}))
    assert.equal(canvases[0].props.get(name),value);
  const {r,ship,make,plan:prepare}=await boardingNativeRuntimeV14();
  const state=make(),primitives=ship.level.terrain.primitives;
  const door=primitives.find(p=>p.kind==="sealed-door"),leak=primitives.find(p=>p.kind==="vacuum-leak");
  assert.ok(door&&leak);
  state.elapsed=110;
  state.customTerrainV1={state:r.createHuntTerrainStateV1(),footDepth:0};
  state.customTerrainV1.state.openedAt={[door.id]:82.5,[leak.id]:103};
  const world=state.world,terrain=state.customTerrainV1,player=state.player,enemies=state.enemies;
  const opened=JSON.stringify(terrain.state.openedAt);
  assert.equal(r.beginBoardingDecisionV13(state,"abandoned"),true);
  assert.equal(r.beginBoardingReturnV13(state,{id:1,decision:"withdraw",initial:prepare(state)}),true);
  assert.equal(state.world,world);assert.equal(state.customTerrainV1,terrain);
  assert.equal(state.player,player);assert.equal(state.enemies,enemies);
  assert.equal(state.customLevel.terrain.primitives,primitives);
  assert.equal(JSON.stringify(terrain.state.openedAt),opened,"opened doors and repaired leaks are not reset at departure");
  assert.equal(state.boardingReturnV13.escape.hazards.length,0,"native actors do not receive duplicate abstract gates");
  assert.equal(state.boardingReturnV13.escape.cleared.length,0,"departure does not fabricate cleared obstacles");
  assert.match(visual,/createShipEscapeV9\(plan,approach,mode,pressurePrimitives,initialTerrainV12\)/);
  const legacy={
    tripId:"voyage-v159-3",contactId:"test-contact",
    shipClassId:"escorte-coloniale",aftermath:{
      approach:"furtif",fate:"intact",secondsLeft:null,alarmCount:1,
    },
  };
  assert.deepEqual(closures.readShipBoardingClosuresV9([legacy],3),[legacy]);
});

test("new hull geometry still contains a real door and pressure continuity source",()=>{
  const found=boarding.createDeepShipBoardingV5({
    direction:"attack",shipClassId:"escorte-coloniale",seed:42,enemyName:"Continuité QA",
  });
  assert.deepEqual(found.errors,[],found.errors.join("; "));
  const native=found.level.terrain?.primitives??[];
  assert(native.some(item=>item.kind==="sealed-door"));
  assert(native.some(item=>item.kind==="vacuum-leak"));
  const anyDoor=native.find(item=>item.kind==="sealed-door");
  const anyLeak=native.find(item=>item.kind==="vacuum-leak");
  const actuallyOpened={
    [anyDoor.id]:50,
    [anyLeak.id]:55,
  };
  const inherited=continuity.boardingTerrainContinuityV12(
    found.interior,native,"intact",{openedAt:actuallyOpened});
  assert.equal(inherited.alreadyOpenDoors,1);
  assert.equal(inherited.alreadySealedLeaks,1);
});


test("actual hunter HP and stamina survive the HuntCanvas → evacuation scene boundary",()=>{
  const vitals={healthRatio:.27,staminaRatio:.46};
  const snap=continuity.snapshotBoardingTerrainV12(captured,vitals);
  assert.equal(snap.healthRatio,.27);
  assert.equal(snap.staminaRatio,.46);
  const state=continuity.boardingTerrainContinuityV12(plan,primitives,"intact",snap);
  assert.equal(state.hunterHealthPercent,27);
  assert.equal(state.hunterStaminaPercent,46);
  const started=escape.createShipEscapeV9(plan,"furtif","intact",primitives,snap);
  assert.equal(started.health,27);
  assert.equal(started.stamina,46);
  assert.equal(started.status,"running");
  assert.equal(escape.createShipEscapeV9(plan,"furtif","intact").health,100,
    "older missions without V12 handoff retain their historical starting state");
  const client=fs.readFileSync("app/game/HuntCanvas.tsx","utf8");
  assert.match(client,/healthRatio:game\.player\.maxHealth>0/);
  assert.match(client,/staminaRatio:game\.player\.maxStamina>0/);
});

test("corrupt vitals are refused without altering source-of-truth ship property",()=>{
  for(const ratios of [
    {healthRatio:2,staminaRatio:.5},
    {healthRatio:-.1,staminaRatio:.5},
    {healthRatio:NaN,staminaRatio:.5},
    {healthRatio:.5,staminaRatio:Infinity},
  ]){
    const continuityState=continuity.boardingTerrainContinuityV12(
      plan,primitives,"intact",{openedAt:captured,...ratios});
    assert.equal(continuityState.hunterHealthPercent,100);
    assert.equal(continuityState.hunterStaminaPercent,100);
    assert.deepEqual(continuityState.openedGateIds,[]);
  }
  const clean=continuity.snapshotBoardingTerrainV12({},{
    healthRatio:NaN,staminaRatio:Infinity,
  });
  assert.equal(clean.healthRatio,undefined);
  assert.equal(clean.staminaRatio,undefined);
});


test("energy and wrist cloak survive both legacy handoff and native return without a free reset",async()=>{
  const snap=continuity.snapshotBoardingTerrainV12(captured,{
    healthRatio:.27,staminaRatio:.46,energyRatio:.09,cloaked:true,
  });
  assert.equal(snap.energyRatio,.09);
  assert.equal(snap.cloaked,true);
  const legacyState=continuity.boardingTerrainContinuityV12(plan,primitives,"intact",snap);
  assert.equal(legacyState.hunterEnergyPercent,9);
  assert.equal(legacyState.hunterCloaked,true);
  const started=escape.createShipEscapeV9(plan,"furtif","intact",primitives,snap);
  assert.equal(started.health,27);
  assert.equal(started.stamina,46);
  assert.equal(started.cloakChargeV14,9);
  assert.equal(started.cloakedV14,true,
    "a cloak already active with 9% energy remains active until its cell drains");
  const noSnapshot=escape.createShipEscapeV9(plan,"furtif","intact");
  assert.equal(noSnapshot.cloakChargeV14,100,
    "legacy V9 games without an energy snapshot keep their original fallback");
  assert.equal(noSnapshot.cloakedV14,false);
  const hunter=fs.readFileSync("app/game/HuntCanvas.tsx","utf8");
  assert.match(hunter,/energyRatio:game\.player\.maxEnergy>0/);
  assert.match(hunter,/cloaked:game\.player\.cloaked/);
  const {r,make,plan:prepare}=await boardingNativeRuntimeV14();
  const state=make(),player=state.player;
  Object.assign(player,{health:player.maxHealth*.27,stamina:player.maxStamina*.46,
    energy:player.maxEnergy*.09,cloaked:true});
  const before=JSON.stringify(player);
  assert.equal(r.beginBoardingDecisionV13(state,"abandoned"),true);
  assert.equal(r.beginBoardingReturnV13(state,{id:1,decision:"withdraw",initial:prepare(state)}),true);
  assert.equal(state.player,player);assert.equal(JSON.stringify(player),before);
  assert.ok(Math.abs(state.boardingReturnV13.escape.energyPercent-9)<1e-8);
  assert.equal(state.boardingReturnV13.escape.cloaked,true);
  const checkpoint=r.captureCheckpoint(state,"resume");
  assert.equal(checkpoint.player.health,player.health);
  assert.equal(checkpoint.player.stamina,player.stamina);
  assert.equal(checkpoint.player.energy,player.energy);
  assert.equal(checkpoint.player.cloaked,true);
});

test("fake energy ratios and nonboolean cloak state are rejected at the scene boundary",()=>{
  for(const fake of [
    {energyRatio:1.2,cloaked:true},
    {energyRatio:-.3,cloaked:false},
    {energyRatio:Infinity,cloaked:true},
    {energyRatio:.5,cloaked:"yes"},
  ]){
    const read=continuity.boardingTerrainContinuityV12(plan,primitives,"intact",{
      openedAt:captured,...fake,
    });
    assert.equal(read.hunterEnergyPercent,100);
    assert.equal(read.hunterCloaked,false);
    assert.deepEqual(read.openedGateIds,[]);
  }
  const dirty=continuity.snapshotBoardingTerrainV12({},{
    healthRatio:1,staminaRatio:1,energyRatio:NaN,cloaked:true,
  });
  assert.equal(dirty.energyRatio,undefined);
  assert.equal(dirty.cloaked,true);
});
