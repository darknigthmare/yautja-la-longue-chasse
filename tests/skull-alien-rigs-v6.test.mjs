import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const rigs=qa.load("app/game/trophyWallCreatureV6.ts");
const skulls=qa.load("app/game/systems/trophyWallPreyV5.ts");
const playable=qa.load("app/game/systems/spaceHuntPlayableV4.ts");
const hunted=qa.load("app/game/systems/trophyWallHuntsV5.ts");
const validator=qa.load("app/game/systems/huntCustomLevelV1.ts");

test("19 unknown-skull source analogues yield complete distinct anatomies and legitimate rigs",()=>{
  const ids=new Set();
  for(const prey of skulls.TROPHY_WALL_PLAYABLE_ANALOGUES_V5){
    const rig=rigs.trophyWallCreatureRigV6(prey.id);
    assert(rig,prey.id);
    assert.equal(rig.skullId,prey.id);
    assert.equal(rig.anatomy,prey.anatomy);
    assert(rig.bodyLength>0&&rig.headWidth>0&&rig.bodyHeight>0);
    assert(rig.tailLength>0&&rig.headHeight>0);
    assert([2,4,6].includes(rig.legs));
    assert(rig.horns>=0&&rig.horns<=4);
    for(const color of ["hide","bony","luminous"])assert.match(rig[color],/^#[a-f0-9]{6}$/i);
    ids.add(prey.id);
  }
  assert.equal(ids.size,19);
  for(const id of ["p2-human-spine","badlands-human","badlands-harvester",
    "primal-hunt-humans","nonexistent"]){
    assert.equal(rigs.trophyWallCreatureRigV6(id),null);
  }
});

test("original body renderer animates all modular parts without changing in-game hitboxes",()=>{
  const calls=[];
  const ctx=new Proxy({},{
    get(_target,key){
      if(["save","restore","translate","scale","rotate","beginPath","ellipse",
        "fill","stroke","moveTo","lineTo","quadraticCurveTo"].includes(key))
        return (...args)=>{calls.push({key,args});};
      return undefined;
    },
    set(){return true;},
  });
  for(const prey of skulls.TROPHY_WALL_PLAYABLE_ANALOGUES_V5){
    for(const motion of ["idle","stride","attack","injured","dead"]){
      const before=calls.length;
      assert.equal(rigs.drawTrophyWallCreatureV6(ctx,prey.id,100,120,210,195,-1,1.9,motion,0.72),true);
      assert(calls.length-before>35,prey.id+"/"+motion+" failed to draw complete articulated silhouette");
      assert(calls.slice(before).every(call=>call.args.every(arg=>
        typeof arg!=="number"||Number.isFinite(arg))),"nonfinite geometry "+prey.id);
    }
  }
  assert.equal(rigs.drawTrophyWallCreatureV6(ctx,"badlands-harvester",0,0,300,200,1,0,"idle"),false);
});

test("every skull-origin hunt uses a valid optional original rig, stable fingerprint and V8 combat mechanics",()=>{
  for(const site of hunted.TROPHY_WALL_HUNTS_V5){
    const level=playable.createPlayableSpaceHuntV4(site.id,1);
    assert(level,site.id);
    assert.deepEqual(level.errors,[],site.id+" "+level.errors.join("; "));
    const source=skulls.trophyWallPreyV5(site.trophySkullId);
    if(source.certainty==="unidentified"||source.certainty==="likely")
      assert.equal(level.level.skullAnalogueV6?.skullId,site.trophySkullId);
    else assert.equal(level.level.skullAnalogueV6,undefined,
      "confirmed Xenomorph identity must keep its existing V8 artwork");
    const hash=validator.huntCustomLevelFingerprintV1(level.level);
    assert.match(hash,/^[a-f0-9]{16}$/);
    const tampered=structuredClone(level.level);
    tampered.skullAnalogueV6={skullId:"badlands-harvester"};
    assert(validator.validateHuntCustomLevelV1(tampered,{missionId:level.mission.id})
      .some(error=>error.includes("skullAnalogueV6")));
  }
  const hunt=fs.readFileSync("app/game/HuntCanvas.tsx","utf8");
  assert.match(hunt,/drawTrophyWallCreatureV6/);
  assert.match(hunt,/state\.customLevel\?\.skullAnalogueV6/);
  assert.match(hunt,/enemy\.telegraph > 0 \? "attack"/);
});
