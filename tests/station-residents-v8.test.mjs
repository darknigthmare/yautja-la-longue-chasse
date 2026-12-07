import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const residents=qa.load("app/game/systems/stationResidentsV8.ts");
const ports=qa.load("app/game/systems/spaceStationPortV6.ts");
const walk=qa.load("app/game/systems/stationInteriorTraversalV7.ts");

test("11 original station NPCs are placed only in registered, accessible rooms",()=>{
  assert.equal(residents.STATION_RESIDENTS_V8.length,11);
  assert.deepEqual(residents.auditStationResidentsV8(),[]);
  const unique=new Set();
  for(const resident of residents.STATION_RESIDENTS_V8){
    assert(!unique.has(resident.id));unique.add(resident.id);
    const station=ports.stationPortSpecV6(resident.stationId);
    assert(station,resident.id);
    assert(station.rooms.some(room=>room.id===resident.roomId),resident.id);
    assert(resident.lines.length>=2);
    assert(residents.residentsInStationRoomV8(resident.stationId,resident.roomId).includes(resident));
    assert(["yautja","alien","synthetic","drone"].includes(resident.look));
  }
});

test("abandoned human stations host only autonomous devices, not living film survivors",()=>{
  for(const stationId of ["station-watcher-platform","station-acheron-orbital-city"]){
    const members=residents.STATION_RESIDENTS_V8.filter(item=>item.stationId===stationId);
    assert(members.length>0);
    assert(members.every(member=>["drone","synthetic"].includes(member.look)));
  }
  assert(residents.STATION_RESIDENTS_V8.filter(x=>x.stationId==="station-pulsar-beacon")
    .every(x=>x.look==="drone"));
});

test("NPC trajectories loop deterministically and do not cut through room furniture",()=>{
  for(const resident of residents.STATION_RESIDENTS_V8){
    const t=resident.patrol.periodSeconds;
    assert.deepEqual(residents.residentPositionV8(resident,0),
      residents.residentPositionV8(resident,t));
    const top=residents.residentPositionV8(resident,t/2);
    assert(Math.abs(top.x-resident.patrol.to.x)<1e-7);
    for(const elapsed of [0,t/4,t/2,t*3/4]){
      const pos=residents.residentPositionV8(resident,elapsed);
      assert(pos.x>=walk.STATION_INTERIOR_BOUNDS_V7.left);
      assert(pos.x<=walk.STATION_INTERIOR_BOUNDS_V7.right);
      assert(pos.y>=walk.STATION_INTERIOR_BOUNDS_V7.back);
      assert(pos.y<=walk.STATION_INTERIOR_BOUNDS_V7.front);
      const obstacles=walk.stationRoomObstaclesV7(resident.roomId);
      assert(obstacles.every(item=>
        pos.x+17<=item.x||pos.x-17>=item.x+item.width||
        pos.y+17<=item.y||pos.y-17>=item.y+item.height),
        "NPC crosses furniture "+resident.id);
    }
    const route=walk.stationWalkRouteV7(walk.stationWalkSpawnV7(),
      residents.residentPositionV8(resident,t/2),
      walk.stationRoomObstaclesV7(resident.roomId));
    assert(route.length>0,resident.id+" cannot be reached for dialogue");
  }
});

test("NPCs must be physically nearby to talk; a distant click assists walking instead",()=>{
  const npc=residents.STATION_RESIDENTS_V8.find(item=>item.id==="pilgrim-warden");
  assert(npc);
  assert.equal(residents.residentInConversationRangeV8(npc,0,{x:40,y:350}),false);
  assert.equal(residents.residentInConversationRangeV8(npc,0,npc.patrol.from),true);
  const scene=fs.readFileSync("app/game/StationInteriorTraverseV7.tsx","utf8");
  assert.match(scene,/residentInConversationRangeV8/);
  assert.match(scene,/stationWalkRouteV7\(positionRef\.current,current,obstacles\)/);
  assert.match(scene,/data-station-resident=/);
  assert.match(scene,/data-station-dialogue=/);
  assert.match(scene,/setSpeakingTo/);
});

test("ambient NPC encounters are original and never mint campaign property or rewards",()=>{
  const source=fs.readFileSync("app/game/systems/stationResidentsV8.ts","utf8");
  const scene=fs.readFileSync("app/game/StationInteriorTraverseV7.tsx","utf8");
  assert.doesNotMatch(source,/giveReward|clanMarks\s*[\+\-]=|unlockGear|grantShip/);
  assert.doesNotMatch(scene,/spaceRoutesV159\s*=|setSave\(/);
  assert.match(source,/NOT historical crew members resurrected/);
});
