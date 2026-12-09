import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { boardingSourceContractV14 } from "./helpers/ship-boarding-contract-v14.mjs";

const qa=homeworldSceneSsrV78();
const cloak=qa.load("app/game/systems/shipEscapeCloakV14.ts");
const escape=qa.load("app/game/systems/shipBoardingEscapeV9.ts");
const crew=qa.load("app/game/systems/shipEscapeCrewV10.ts");

const sample={
  classId:"escorte-coloniale",width:1740,
  rooms:[
    {id:"airlock",kind:"airlock",startX:0,width:700,atmosphere:"stable"},
    {id:"corridor",kind:"corridor",startX:700,width:240,atmosphere:"stable"},
    {id:"reactor",kind:"reactor",startX:940,width:800,atmosphere:"stable"},
  ],
  doorways:[
    {x:700,leftRoomId:"airlock",rightRoomId:"corridor",locked:true,plateId:"seal-0"},
    {x:940,leftRoomId:"corridor",rightRoomId:"reactor",locked:false,plateId:null},
  ],
  fixtures:[],
};
const tick=(s,cloakedButton=false,plan=sample)=>escape.stepShipEscapeV9(s,
  {move:0,sprint:false,interact:false,crouch:false,cloak:cloakedButton},
  1/60,plan);

test("wrist cloak activation is edge-triggered and cannot oscillate 60 times a second",()=>{
  const ready=cloak.createShipEscapeCloakV14();
  assert.equal(ready.cloakedV14,false);
  assert.equal(ready.cloakChargeV14,100);
  const started=cloak.stepShipEscapeCloakV14(ready,true,1/60,false);
  assert.equal(started.event,"activated");
  assert.equal(started.state.cloakedV14,true);
  assert(started.state.cloakChargeV14<100);
  const held=cloak.stepShipEscapeCloakV14(started.state,true,1/60,false);
  assert.equal(held.event,null);
  assert.equal(held.state.cloakedV14,true);
  const released=cloak.stepShipEscapeCloakV14(held.state,false,1/60,false);
  const stopped=cloak.stepShipEscapeCloakV14(released.state,true,1/60,false);
  assert.equal(stopped.event,"deactivated");
  assert.equal(stopped.state.cloakedV14,false);
});

test("optical battery depletes, auto-disables and cannot activate without recharging",()=>{
  let state=cloak.stepShipEscapeCloakV14(cloak.createShipEscapeCloakV14(),true,1/60,false).state;
  let depleted=false;
  for(let i=0;i<600&&!depleted;i++){
    const frame=cloak.stepShipEscapeCloakV14(state,false,1/60,false);
    state=frame.state;
    depleted=frame.event==="depleted";
  }
  assert.equal(depleted,true);
  assert.equal(state.cloakedV14,false);
  assert.equal(state.cloakChargeV14,0);
  const refused=cloak.stepShipEscapeCloakV14(state,true,1/60,false);
  assert.equal(refused.state.cloakedV14,false);
  assert(refused.state.cloakChargeV14<cloak.SHIP_ESCAPE_CLOAK_MIN_ACTIVATION_V14);
  let charge=cloak.stepShipEscapeCloakV14(refused.state,false,1/60,false).state;
  for(let i=0;i<150;i++)charge=cloak.stepShipEscapeCloakV14(charge,false,1/60,false).state;
  assert(charge.cloakChargeV14>cloak.SHIP_ESCAPE_CLOAK_MIN_ACTIVATION_V14);
  assert.equal(cloak.stepShipEscapeCloakV14(charge,true,1/60,false).state.cloakedV14,true);
});

test("synth sensor sees more cloaked shimmer than human riflemen, with sprint disturbance",()=>{
  const colonial=cloak.shipEscapeCloakDetectionFactorV14("colonial",true,false,false);
  const synthetic=cloak.shipEscapeCloakDetectionFactorV14("synthetic",true,false,false);
  const renegade=cloak.shipEscapeCloakDetectionFactorV14("bad-blood",true,false,false);
  assert(colonial<synthetic);
  assert(synthetic<renegade);
  assert(cloak.shipEscapeCloakDetectionFactorV14("colonial",true,true,false)>colonial);
  assert(cloak.shipEscapeCloakDetectionFactorV14("colonial",true,false,true)<colonial);
  assert.equal(cloak.shipEscapeCloakDetectionFactorV14("colonial",false,false,false),1);
});

test("real extraction combat reduces detection and bullets under cloak, but not through sealed doors",()=>{
  const origin={...escape.createShipEscapeV9(sample,"furtif","intact"),
    x:695,elapsed:2.15,openedGateIds:["escape-gate-0"]};
  const exposed=tick(origin).state;
  const cloaked=tick(origin,true).state;
  assert.equal(cloaked.cloakedV14,true);
  assert(cloaked.cloakChargeV14<100);
  assert(exposed.alarm>cloaked.alarm,
    "marine should detect an uncovered Yautja at this range");
  assert(exposed.health<cloaked.health,
    "optical camouflage should prevent shots while its charge lasts");

  const closed=tick({...origin,openedGateIds:[]},true).state;
  assert.equal(closed.health,origin.health,
    "a closed bulkhead must block fire even when the hunter is visible");
  const synthPlan={...sample,classId:"transport-synth"};
  const synthetic=tick({...escape.createShipEscapeV9(synthPlan,"furtif","intact"),
    x:695,elapsed:2.15,openedGateIds:["escape-gate-0"]},true,synthPlan);
  assert(synthetic.nearbyGuards>0,"synthetic infrared still detects some cloak shimmer");
});

test("old V9/V10 callsites remain valid when no cloak input is provided",()=>{
  const s=escape.createShipEscapeV9(sample,"furtif","intact");
  const frame=escape.stepShipEscapeV9(s,{move:0,sprint:false,interact:false},1/60,sample);
  assert.equal(frame.state.cloakedV14,false);
  assert.equal(frame.state.cloakButtonHeldV14,false);
  assert(frame.state.cloakChargeV14<=100);
});

test("legacy F and native configured keyboard, gamepad and touch keep their actual cloak controls",()=>{
  const ui=fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx","utf8");
  const shell=boardingSourceContractV14();
  const css=fs.readFileSync("app/game/ShipBoardingEscapeV9.module.css","utf8");
  assert.match(ui,/if\(k==="f"\)return "cloak"/);
  assert.match(ui,/pad\?\.buttons\[cloakButton\]/);
  assert.match(ui,/data-wrist-cloak-v14=/);
  assert.match(ui,/data-cloaked-v14=/);
  assert.match(ui,/cloak:"Basculer le camouflage optique"/);
  const controls=qa.load("app/game/systems/controlBindings.ts");
  const bindings={...controls.DEFAULT_CONTROL_BINDINGS,"hunt.toggleCloak":["KeyZ"]};
  const accessibility={gamepadButtons:{cloak:7}};
  const runtime=shell.stateValue("runtime",{configuration:{},
    props:{controlBindings:bindings,huntAccessibility:accessibility}});
  const mounted=shell.elements("HuntCanvas")[0];
  assert.ok(mounted.spreads.includes("runtime"));
  assert.equal(mounted.props.has("controlBindings"),false,"no later prop may replace the pinned configuration");
  assert.equal(mounted.props.has("huntAccessibility"),false);
  assert.equal(runtime.controlBindings,bindings);assert.equal(runtime.huntAccessibility,accessibility);
  assert.equal(controls.matchesControlAction("hunt.toggleCloak","KeyZ",runtime.controlBindings),true);
  assert.equal(controls.matchesControlAction("hunt.toggleCloak","KeyC",runtime.controlBindings),false);
  assert.equal(runtime.huntAccessibility.gamepadButtons.cloak,7);
  const canvas=boardingSourceContractV14("app/game/HuntCanvas.tsx");
  const touch=canvas.elements("ActionButton").find(node=>node.props.get("shortcut")?.includes('"hunt.toggleCloak"'));
  assert.ok(touch);assert.equal(touch.props.get("active"),"ui.cloaked");
  const pressed=[];canvas.evaluate(touch.props.get("onPress"),{pressAction:action=>pressed.push(action)})();
  assert.deepEqual(pressed,["cloak"]);
  assert.match(canvas.source,/\[buttons\.cloak,\s*"cloak"\]/,
    "the native gamepad uses the forwarded button mapping, not a hard-coded index");
  assert.match(css,/data-cloaked-v14="true"/);
  assert.doesNotMatch(ui,/grantShip|grantMarks|lootCredits/);
});


test("initial battery cannot be minted during the HuntCanvas-to-extraction handoff",()=>{
  const inherited=cloak.createShipEscapeCloakV14(8,true);
  assert.equal(inherited.cloakChargeV14,8);
  assert.equal(inherited.cloakedV14,true);
  const depleted=cloak.createShipEscapeCloakV14(0,true);
  assert.equal(depleted.cloakChargeV14,0);
  assert.equal(depleted.cloakedV14,false);
  const corrupt=cloak.createShipEscapeCloakV14(Number.NaN,true);
  assert.equal(corrupt.cloakChargeV14,0);
  assert.equal(corrupt.cloakedV14,false);
  const full=cloak.createShipEscapeCloakV14();
  assert.equal(full.cloakChargeV14,100);
  assert.equal(full.cloakedV14,false);
});
