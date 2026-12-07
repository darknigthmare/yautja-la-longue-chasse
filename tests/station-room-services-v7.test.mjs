import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";

const qa=homeworldSceneSsrV78();
const services=qa.load("app/game/systems/stationRoomServicesV7.ts");
const ports=qa.load("app/game/systems/spaceStationPortV6.ts");
const walking=qa.load("app/game/systems/stationInteriorTraversalV7.ts");
const routes=qa.load("app/game/systems/spaceRoutesV159.ts");
const recon=qa.load("app/game/systems/spaceStationOpsV3.ts");
const saves=qa.load("app/game/save.ts");
const owner="2026-12-07T11:04:00.000Z";
const seed=saves.defaultSave(owner);
seed.profile.honor=900;seed.profile.rankId="blooded";
const acquired=playShipAcquisitionV161(qa,seed);
const hull=routes.spacePersonalShipV159(acquired).shipId;
assert(hull);
const ctx=()=>({ownerCreatedAt:owner,ship:routes.spacePersonalShipV159(acquired)});
const act=(state,action)=>{
  const result=routes.actSpaceRoutesV159(state,action,ctx());
  assert.equal(result.accepted,true,result.message);
  return result.state;
};
const roomAction=(state,target)=>{
  const port=ports.stationPortSpecV6(state.stationPortV6.active.stationId);
  const room=port.rooms.find(item=>item.id===state.stationPortV6.active.roomId);
  const exit=walking.stationRoomDoorsV7(room,port.rooms).find(door=>door.target===target);
  assert(exit,"missing passage to "+target);
  return {kind:"station-move",roomId:target,flightHull:hull,
    position:{x:exit.x,y:exit.y}};
};
const docked=(stationId)=>{
  const systemId=recon.stationLocationV3(stationId).systemId;
  let state={...routes.createSpaceRoutesV159(owner),
    currentSystemId:systemId,location:{kind:"system",systemId}};
  for(const step of recon.stationReconStepsV3(stationId))
    state=act(state,{kind:step.order,systemId,stationId,flightHull:hull,
      position:step.position,aspect:16/9});
  state=act(state,{kind:"station-dock",stationId,flightHull:hull,
    position:recon.stationLocationV3(stationId).station.position,aspect:16/9});
  return state;
};

test("each of twelve original station terminals belongs to one real accessible room",()=>{
  assert.deepEqual(services.auditStationRoomServicesV7(),[]);
  assert.equal(services.STATION_ROOM_SERVICES_V7.length,12);
  assert.equal(new Set(services.STATION_ROOM_SERVICES_V7.map(x=>x.id)).size,12);
  for(const item of services.STATION_ROOM_SERVICES_V7){
    const port=ports.stationPortSpecV6(item.stationId);
    assert(port,item.id);
    assert(port.rooms.some(room=>room.id===item.roomId),item.id);
    assert(services.stationServiceInReachV7(item,item.position));
    assert(!services.stationServiceInReachV7(item,{x:50,y:350}));
    assert(services.stationServicesInRoomV7(item.stationId,item.roomId).includes(item));
  }
});

test("archives require a visited room, the physical console and one durable report",()=>{
  let state=docked("station-pilgrim-relay");
  const service=services.stationRoomServiceV7("pilgrim-archive-index");
  const use={kind:"station-service",serviceId:service.id,flightHull:hull,
    position:service.position};
  assert.equal(routes.actSpaceRoutesV159(state,use,ctx()).accepted,false);
  state=act(state,roomAction(state,"concourse"));
  state=act(state,roomAction(state,"archive"));
  assert.equal(routes.actSpaceRoutesV159(state,{...use,position:{x:55,y:350}},ctx()).accepted,false);
  state=act(state,use);
  assert.equal(state.stationPortV6.servicesV7[0].serviceId,service.id);
  assert.equal(routes.inspectSpaceRoutesV159(state,owner).status,"valid");
  assert.equal(routes.actSpaceRoutesV159(state,use,ctx()).accepted,false,
    "same terminal may not be credited twice");
  const saved=routes.normalizeSpaceRoutesV159(structuredClone(state),owner);
  assert.deepEqual(saved.stationPortV6.servicesV7,state.stationPortV6.servicesV7);
  const legacy=structuredClone(state);
  delete legacy.stationPortV6.servicesV7;
  assert.equal(routes.inspectSpaceRoutesV159(legacy,owner).status,"valid");
});

test("station ownership and session prevent foreign station events or fictional rewards",()=>{
  let state=docked("station-herd-sanctuary");
  state=act(state,roomAction(state,"concourse"));
  state=act(state,roomAction(state,"archive"));
  const service=services.stationRoomServiceV7("herd-bestiary");
  state=act(state,{kind:"station-service",serviceId:service.id,flightHull:hull,position:service.position});
  assert(!("profile" in state));
  assert(!("inventory" in state));
  assert(!("ownedShip" in state));
  assert.equal(state.stationPortV6.servicesV7.length,1);
  const outsider=services.stationRoomServiceV7("acheron-civil-log");
  assert.equal(routes.actSpaceRoutesV159(state,{kind:"station-service",
    serviceId:outsider.id,flightHull:hull,position:outsider.position},ctx()).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(state,{kind:"station-service",
    serviceId:service.id,flightHull:"fabricated",position:service.position},ctx()).accepted,false);
});

test("forged terminal receipts and duplicate claims are refused on save import",()=>{
  let state=docked("station-pilgrim-relay");
  state=act(state,roomAction(state,"concourse"));
  state=act(state,roomAction(state,"archive"));
  const service=services.stationRoomServiceV7("pilgrim-archive-index");
  state=act(state,{kind:"station-service",serviceId:service.id,flightHull:hull,position:service.position});
  const fake=structuredClone(state);
  fake.stationPortV6.servicesV7[0].serviceId="engineer-secret-loot";
  assert.equal(routes.inspectSpaceRoutesV159(fake,owner).status,"invalid-save");
  const duplicated=structuredClone(state);
  duplicated.stationPortV6.servicesV7.push({...duplicated.stationPortV6.servicesV7[0]});
  assert.equal(routes.inspectSpaceRoutesV159(duplicated,owner).status,"invalid-save");
  const miss=structuredClone(state);
  miss.stationPortV6.servicesV7[0].roomId="hangar";
  assert.equal(routes.inspectSpaceRoutesV159(miss,owner).status,"invalid-save");
});

test("UI renders physical service terminals instead of an inert lore-only catalogue",()=>{
  const stage=fs.readFileSync("app/game/StationInteriorTraverseV7.tsx","utf8");
  const panel=fs.readFileSync("app/game/SpaceStationPortV6.tsx","utf8");
  const client=fs.readFileSync("app/game/GameClient.tsx","utf8");
  assert.match(stage,/data-station-service-beacon=/);
  assert.match(stage,/onServicesNearChange/);
  assert.match(panel,/data-station-service=/);
  assert.match(panel,/kind:"station-service"/);
  assert.match(client,/action.kind === "station-service"/);
});

test("archive terminals are initially out of the spawn's interaction range",()=>{
  const first=services.stationRoomServiceV7("pilgrim-archive-index");
  assert(first);
  assert(!services.stationServiceInReachV7(first,walking.stationWalkSpawnV7()));
  assert(services.stationServiceInReachV7(first,{x:360,y:276}));
});
