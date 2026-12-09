import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const crew=qa.load("app/game/systems/shipEscapeCrewV10.ts");
const escape=qa.load("app/game/systems/shipBoardingEscapeV9.ts");
const interiors=qa.load("app/game/systems/shipBoardingInteriorsV5.ts");

const classes=[
  ["escorte-coloniale","colonial"],
  ["transport-synth","synthetic"],
  ["brouilleur-renegat","bad-blood"],
];

test("three ORIGINAL ship classes use distinct patrol doctrines, not film protagonists",()=>{
  assert.deepEqual(crew.auditShipEscapeCrewV10(),[]);
  for(const [classId,expected] of classes){
    assert.equal(crew.shipEscapeDoctrineV10(classId),expected);
    const boarded=interiors.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed:42,enemyName:"Vaisseau test",
    });
    assert.deepEqual(boarded.errors,[],boarded.errors.join("; "));
    const guards=crew.shipEscapeCrewContactsV10(boarded.interior,8,"furtif",20);
    assert(guards.length>0,classId);
    assert(guards.every(item=>item.doctrine===expected));
    assert(guards.every(item=>item.damagePerSecond>0&&item.attackRange>0));
    assert(guards.every(item=>item.crouchDetectionRange<item.detectionRange));
    assert(guards.every(item=>boarded.interior.rooms.some(room=>room.id===item.roomId)));
  }
  assert.equal(crew.shipEscapeDoctrineV10("redeemed-canon-movie-ship"),"generic");
});

test("assault alerts can call additional armed units; quiet approach does not spawn free enemies",()=>{
  for(const [classId] of classes){
    const boarded=interiors.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed:42,enemyName:"Alerte QA",
    });
    const quiet=crew.shipEscapeCrewContactsV10(boarded.interior,4,"furtif",10);
    const loud=crew.shipEscapeCrewContactsV10(boarded.interior,4,"assaut",95);
    assert(loud.length>=quiet.length);
    assert(loud.some(item=>item.reinforcement),classId+" missing alarm reinforcements");
    assert(quiet.every(item=>item.reinforcement===false));
    const ids=new Set(loud.map(item=>item.id));
    assert.equal(ids.size,loud.length);
  }
});

test("security threats are deterministic for a save and bounded in large ships",()=>{
  for(const [classId] of classes){
    const plan=interiors.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed:57,enemyName:"Patrouille QA",
    }).interior;
    const a=crew.shipEscapeCrewContactsV10(plan,20.5,"assaut",85);
    const b=crew.shipEscapeCrewContactsV10(plan,20.5,"assaut",85);
    assert.deepEqual(a,b);
    assert(a.length<=24);
    for(const guard of a){
      const room=plan.rooms.find(r=>r.id===guard.roomId);
      assert(room);
      assert(guard.x>=room.startX+21);
      assert(guard.x<=room.startX+room.width-21);
    }
  }
});

test("marine, synth and outlaw security deals genuinely different damage during a retreat",()=>{
  const damage=[];
  for(const [classId] of classes){
    const plan=interiors.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed:45,enemyName:"Combat QA",
    }).interior;
    const first=crew.shipEscapeCrewContactsV10(plan,4,"assaut",86)[0];
    assert(first,classId);
    const starting=escape.createShipEscapeV9(plan,"assaut","intact");
    const state={...starting,elapsed:4,x:first.x,alarm:86};
    const frame=escape.stepShipEscapeV9(state,
      {move:0,sprint:false,interact:false,crouch:false},
      1/60,plan);
    assert(frame.healthLoss>0,classId);
    assert(frame.state.health<100,classId);
    assert(frame.nearbyGuards>0,classId);
    damage.push(frame.healthLoss);
  }
  assert(new Set(damage.map(v=>Math.round(v*1000))).size>1,
    "guard attacks must differ by class");
});

test("UI visually distinguishes armed colonial, drone and Bad Blood reinforcements",()=>{
  const ui=fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx","utf8");
  const css=fs.readFileSync("app/game/ShipBoardingEscapeV9.module.css","utf8");
  const domain=fs.readFileSync("app/game/systems/shipBoardingEscapeV9.ts","utf8");
  assert.match(ui,/shipEscapeCrewContactsV10/);
  assert.match(ui,/data-guard-doctrine-v10=/);
  assert.match(ui,/data-reinforcement-v10=/);
  assert.match(ui,/data-evac-guards-v10/);
  assert.match(css,/data-guard-doctrine-v10="colonial"/);
  assert.match(css,/data-guard-doctrine-v10="synthetic"/);
  assert.match(css,/data-guard-doctrine-v10="bad-blood"/);
  assert.match(domain,/detected\.reduce/);
});
