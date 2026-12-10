import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const bulkhead=qa.load("app/game/systems/shipEscapeBulkheadVisionV13.ts");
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
const gate="escape-gate-0";
const frame=(openedGateIds)=>escape.stepShipEscapeV9({
    ...escape.createShipEscapeV9(sample,"furtif","intact"),
    x:695,elapsed:2.15,openedGateIds,
  },{move:0,sprint:false,interact:false,crouch:false},1/60,sample);

test("only genuinely unopened, geometrically intervening bulkheads block enemy vision",()=>{
  assert.equal(bulkhead.shipEscapeLineOfSightV13(sample,[],695,786).clear,false);
  assert.deepEqual(bulkhead.shipEscapeLineOfSightV13(sample,[],695,786).blockingGateIds,[gate]);
  assert.equal(bulkhead.shipEscapeLineOfSightV13(sample,[gate],695,786).clear,true);
  assert.equal(bulkhead.shipEscapeLineOfSightV13(sample,[],800,786).clear,true,
    "two actors within the same compartment see each other");
  assert.equal(bulkhead.shipEscapeLineOfSightV13(sample,[],1000,1110).clear,true,
    "unlocked corridor passages do not obstruct sight");
  assert.equal(bulkhead.shipEscapeLineOfSightV13(sample,[],Number.NaN,786).clear,false);
  assert.equal(bulkhead.shipEscapeGuardCanSeeV13(sample,[gate],695,786,120),true);
  assert.equal(bulkhead.shipEscapeGuardCanSeeV13(sample,[gate],695,786,20),false);
  assert.equal(bulkhead.shipEscapeGuardCanSeeV13(sample,[],695,786,120),false);
});

test("colonial guards cannot see or damage Yautja through a sealed bulkhead",()=>{
  const guard=crew.shipEscapeCrewContactsV10(sample,2.15,"furtif",8)[0];
  assert(guard,"expected a real patrol in corridor");
  assert.equal(guard.roomId,"corridor");
  assert(guard.x>700&&guard.x-695<guard.attackRange,
    "fixture must be within weapon range if the door were open");
  const sealed=frame([]);
  const open=frame([gate]);
  assert.equal(sealed.nearbyGuards,0);
  assert.equal(sealed.healthLoss,0);
  assert.equal(sealed.state.health,100);
  assert(open.nearbyGuards>0,"opening the physical door restores crew detection");
  assert(open.healthLoss>0,"crew weapons should regain direct LOS when the door opens");
  assert(open.state.health<100);
  assert(open.state.alarm>sealed.state.alarm);
  assert.equal(sealed.state.status,"running");
  assert.equal(open.state.status,"running");
});

test("a forged gate id never grants vision through an actual sealed compartment",()=>{
  const forged=bulkhead.shipEscapeLineOfSightV13(sample,["escape-gate-999"],695,786);
  assert.equal(forged.clear,false);
  assert.deepEqual(forged.blockingGateIds,[gate]);
  const opened=bulkhead.shipEscapeLineOfSightV13(sample,[gate,"escape-gate-999"],695,786);
  assert.equal(opened.clear,true);
});

test("native extraction AI invokes real geometric visibility for guard alerts and damage",()=>{
  const src=fs.readFileSync("app/game/systems/shipBoardingEscapeV9.ts","utf8");
  assert.match(src,/shipEscapeGuardCanSeeV13/);
  assert.match(src,/const detected=guards\.filter\(guard=>shipEscapeGuardCanSeeV13/);
  assert.match(src,/const guardsHarming=guards\.filter\(guard=>shipEscapeGuardCanSeeV13/);
  const view=fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx","utf8");
  const css=fs.readFileSync("app/game/ShipBoardingEscapeV9.module.css","utf8");
  assert.match(view,/data-occluded-v13=/);
  assert.match(css,/data-occluded-v13="true"/);
});
