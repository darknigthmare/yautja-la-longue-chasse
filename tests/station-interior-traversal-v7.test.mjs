import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const walk=qa.load("app/game/systems/stationInteriorTraversalV7.ts");
const port=qa.load("app/game/systems/spaceStationPortV6.ts");
const start=()=>walk.stationWalkSpawnV7();

test("all six station interiors have walkable adjacent exits; their room links remain authoritative",()=>{
  for(const station of port.SPACE_STATION_PORTS_V6){
    const idMap=new Map(station.rooms.map(room=>[room.id,room]));
    for(const room of station.rooms){
      const doors=walk.stationRoomDoorsV7(room,station.rooms);
      assert.equal(doors.length,room.links.length,station.stationId+"/"+room.id);
      for(const door of doors){
        assert(idMap.has(door.target));
        assert(walk.stationWalkCanEnterV7(room,door.target,door,station.rooms),
          "standing at the real doorway must allow its own adjacent passage");
      }
      for(const other of station.rooms.filter(other=>!room.links.includes(other.id)))
        assert.equal(walk.stationWalkCanEnterV7(room,other.id,start(),station.rooms),false);
    }
  }
});

test("walker moves in floor coordinates, collides with furniture and cannot cross room limits",()=>{
  const bounds=walk.STATION_INTERIOR_BOUNDS_V7;
  let pos=start();
  const empty=[];
  for(let n=0;n<200;n++)pos=walk.stationWalkStepV7(pos,{x:1,y:1},1/60,empty);
  assert(pos.x<=bounds.right&&pos.y<=bounds.front);
  for(let n=0;n<200;n++)pos=walk.stationWalkStepV7(pos,{x:-1,y:-1},1/60,empty);
  assert(pos.x>=bounds.left&&pos.y>=bounds.back);
  const obstacles=walk.stationRoomObstaclesV7("market");
  const desk=obstacles.find(o=>o.id==="vendor-desk");
  assert(desk);
  const below={x:360,y:270};
  const blocked=walk.stationWalkStepV7(below,{x:0,y:-1},.08,obstacles);
  assert(blocked.y>=below.y-15.21);
  assert(!walk.stationWalkNearV7(below,{x:40,y:350},30));
  assert(walk.stationWalkNearV7(below,{x:360,y:260},30));
  assert.deepEqual(walk.stationWalkStepV7(start(),{x:Number.NaN,y:0},.02,empty),start());
});

test("the station viewer requires actual walking to nearby doors and vendor counter",()=>{
  const screen=fs.readFileSync("app/game/StationInteriorTraverseV7.tsx","utf8");
  const panel=fs.readFileSync("app/game/SpaceStationPortV6.tsx","utf8");
  assert.match(screen,/requestAnimationFrame/);
  assert.match(screen,/navigator\.getGamepads/);
  assert.match(screen,/stationWalkCanEnterV7/);
  assert.match(screen,/data-walk-door=/);
  assert.match(screen,/onPointerDown=/);
  assert.match(panel,/<StationInteriorTraverseV7/);
  assert.match(panel,/atCounter/);
  assert.match(panel,/!atCounter\?"Approcher le comptoir"/);
  assert.doesNotMatch(panel,/data-enter-station-room=/,
    "old teleport-to-room UI must not remain active");
});

test("an imported station cannot claim nonadjacent rooms without visiting the connecting corridor",()=>{
  const raw=port.createStationPortJournalV6();
  raw.active={stationId:"station-pilgrim-relay",shipId:"classic-predator-spaceship",
    roomId:"market",visited:["airlock","market"]};
  assert.equal(port.readStationPortV6(raw),null);
  const real=structuredClone(raw);
  real.active.visited=["airlock","concourse","market"];
  assert(port.readStationPortV6(real));
});


test("guided walk finds a collision-aware physical route to every station door",()=>{
  for(const station of port.SPACE_STATION_PORTS_V6){
    for(const room of station.rooms){
      const obstacles=walk.stationRoomObstaclesV7(room.id);
      const source=start();
      for(const door of walk.stationRoomDoorsV7(room,station.rooms)){
        if(walk.stationWalkNearV7(source,door))continue;
        const path=walk.stationWalkRouteV7(source,door,obstacles);
        assert(path.length>0,station.stationId+"/"+room.id+"→"+door.target);
        const last=path.at(-1);
        assert(walk.stationWalkNearV7(last,door,58),
          "assisted walking must stop near the real doorway");
        for(const point of path){
          assert(point.x>=walk.STATION_INTERIOR_BOUNDS_V7.left);
          assert(point.x<=walk.STATION_INTERIOR_BOUNDS_V7.right);
          assert(point.y>=walk.STATION_INTERIOR_BOUNDS_V7.back);
          assert(point.y<=walk.STATION_INTERIOR_BOUNDS_V7.front);
          for(const furniture of obstacles){
            const radius=walk.STATION_INTERIOR_BOUNDS_V7.avatarRadius;
            assert(point.x+radius<=furniture.x || point.x-radius>=furniture.x+furniture.width ||
              point.y+radius<=furniture.y || point.y-radius>=furniture.y+furniture.height,
              "route clipped furniture "+furniture.id);
          }
        }
      }
    }
  }
  assert.deepEqual(walk.stationWalkRouteV7(start(),{x:Number.NaN,y:0},[]),[]);
});

test("assisted routing still requires a separate physical door action",()=>{
  const src=fs.readFileSync("app/game/StationInteriorTraverseV7.tsx","utf8");
  assert.match(src,/stationWalkRouteV7/);
  assert.match(src,/stationWalkStepV7/);
  assert.match(src,/autoRoute\.current/);
  assert.match(src,/onEnterRoom\(target,positionRef\.current\)/);
  assert.match(src,/confirme l'entrée au sas/);
  assert.match(src,/setGuidance/);
});

test("counter requires a real approach from room entry, not simply having boarded", () => {
  const spawn=walk.stationWalkSpawnV7();
  assert.equal(walk.stationWalkNearV7(spawn,{x:360,y:261},43),false);
  assert.equal(walk.stationWalkNearV7({x:360,y:277},{x:360,y:261},43),true);
});
