import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { boardingSourceContractV14 } from "./helpers/ship-boarding-contract-v14.mjs";

const qa=homeworldSceneSsrV78();
const escape=qa.load("app/game/systems/shipBoardingEscapeV9.ts");
const pressure=qa.load("app/game/systems/shipPressureNetworkV8.ts");
const boarding=qa.load("app/game/systems/shipBoardingInteriorsV5.ts");
const plan={
  version:1,classId:"qa-pressure-ship",direction:"attack",width:3200,
  rooms:[
    {id:"room-0",kind:"airlock",startX:0,width:800,atmosphere:"stable"},
    {id:"room-1",kind:"maintenance",startX:800,width:800,atmosphere:"stable"},
    {id:"room-2",kind:"reactor",startX:1600,width:800,atmosphere:"stable"},
    {id:"room-3",kind:"extraction",startX:2400,width:800,atmosphere:"stable"},
  ],
  doorways:[
    {x:800,locked:false,plateId:null},
    {x:1600,locked:true,plateId:"qa-plate"},
    {x:2400,locked:false,plateId:null},
  ],
  fixtures:[],
};
const leak={kind:"vacuum-leak",id:"qa-breach",x:900,width:110,
  height:235,force:-300,damagePerSecond:14,
  cycle:{periodSeconds:10,activeSeconds:8},sealPlateId:"qa-repair"};
const pad={kind:"pressure-plate",id:"qa-repair",x:1050,width:60};
const primitives=[leak,pad];
const step=(s,keys={})=>escape.stepShipEscapeV9(s,{
  move:keys.move??0,sprint:keys.sprint??false,
  interact:keys.interact??false,crouch:keys.crouch??false,
},1/60,plan,primitives);

test("pressure risks in the evacuation reuse actual authored boarding leak primitives",()=>{
  const state=escape.createShipEscapeV9(plan,"furtif","intact");
  const before=step({...state,x:1080,elapsed:50}).state;
  assert(before.pressurePercentV10<100,JSON.stringify(before));
  assert(before.pressurePercentV10>0);
  const inOther=step({...state,x:1820,elapsed:50}).state;
  assert.equal(inOther.pressurePercentV10,100,
    "an unopened emergency bulkhead contains the pressure loss");
  const opened=step({...state,x:1820,elapsed:50,
    openedGateIds:["escape-gate-1"]}).state;
  assert(opened.pressurePercentV10<100,
    "opening an emergency bulkhead transmits depressurization");
  const exact=pressure.shipPressureNetworkV8(plan,primitives,{"sh5-sealed-1":50},50);
  assert(exact.rooms[2].pressurePercent<100);
});

test("repair valve must be physically reached and held; pressure recovers afterwards",()=>{
  const initial=escape.createShipEscapeV9(plan,"furtif","intact");
  let far={...initial,x:1750,elapsed:40};
  for(let i=0;i<100;i++)far=step(far,{interact:true}).state;
  assert.equal(Object.keys(far.sealedLeakTimesV10).length,0,
    "no remote repair or power granted through a floor panel");

  let s={...initial,x:1080,elapsed:40};
  const initialPressure=step(s).state.pressurePercentV10;
  for(let i=0;i<84;i++)s=step(s,{interact:true}).state;
  assert(s.sealedLeakTimesV10["qa-breach"]>40,
    "the actual leak ID needs a sustained local interaction");
  assert.equal(s.activeRepairIdV10,null);
  assert.equal(s.repairSecondsV10,0);
  const repaired=step({...s,elapsed:s.elapsed+35}).state;
  assert(repaired.pressurePercentV10>initialPressure,
    "life support recovers air after the real repair timestamp");
  assert.equal(repaired.pressurePercentV10,100);
});

test("physical sabotage and intact return keep different countdown behavior under the same leak",()=>{
  const undamaged=escape.createShipEscapeV9(plan,"furtif","intact");
  const s=step({...undamaged,x:1080,elapsed:50}).state;
  assert.equal(s.status,"running");
  assert.equal(s.secondsLeft,0);
  assert.equal(s.mode,"intact");
  const explosive=escape.createShipEscapeV9(plan,"assaut","sabotage");
  assert.equal(explosive.status,"arming");
  const fakeStep=step(explosive,{interact:false}).state;
  assert.equal(fakeStep.status,"arming");
  assert.equal(fakeStep.secondsLeft,explosive.totalSeconds);
});

test("native boardings pass their real leak and repair primitives to the route-back screen",()=>{
  const game=boarding.createDeepShipBoardingV5({
    direction:"attack",shipClassId:"escorte-coloniale",seed:42,enemyName:"Vaisseau QA",
  });
  assert.deepEqual(game.errors,[],game.errors.join("; "));
  const primitiveCount=game.level.terrain?.primitives?.filter(p=>p.kind==="vacuum-leak").length??0;
  assert(primitiveCount>0);
  const ui=fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx","utf8");
  const shell=boardingSourceContractV14();
  assert.match(ui,/pressurePrimitives=EMPTY_ESCAPE_PRIMITIVES_V10/);
  assert.match(ui,/data-pressure-repair-v10=/);
  assert.match(ui,/game\.pressurePercentV10/);
  assert.match(ui,/stepShipEscapeV9\(gameRef\.current/);
  const request={direction:"attack",shipClassId:"escorte-coloniale",seed:42,enemyName:"Vaisseau QA"};
  const layout=qa.load("app/game/systems/shipBoardingLayoutV14.ts");
  const mounted=shell.callback("boarding",{...request,effectiveApproach:"stealth",
    nativeSnapshot:null,legacyResume:null,createIntegratedShipBoardingV14:layout.createIntegratedShipBoardingV14})();
  assert.equal(mounted.level,layout.createIntegratedShipBoardingV14({...request,approach:"stealth"}).level);
  assert.ok(mounted.level.terrain.primitives.some(p=>p.kind==="vacuum-leak"));
  assert.ok(mounted.level.terrain.primitives.some(p=>p.kind==="pressure-plate"));
  const canvas=shell.elements("HuntCanvas");
  assert.equal(canvas.length,1);
  assert.equal(canvas[0].props.get("customLevel"),"level",
    "the return keeps the authored native terrain, including its actual leak and valve IDs");
  assert.equal(canvas[0].props.get("boardingReturnRequestV13"),"nativeRequest");
  const historical=shell.callback("boarding",{...request,effectiveApproach:"stealth",
    nativeSnapshot:null,legacyResume:{version:1},createIntegratedShipBoardingV14:layout.createIntegratedShipBoardingV14})();
  assert.equal(historical.interior,null,"a legacy saved escape must retain its historical geometry");
  assert.equal(shell.elements("ShipBoardingEscapeV2")[0].props.get("world"),"level.world");
});
