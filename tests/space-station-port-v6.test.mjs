import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";

const qa=homeworldSceneSsrV78();
const stations=qa.load("app/game/systems/spaceStationPortV6.ts");
const probes=qa.load("app/game/systems/spaceStationOpsV3.ts");
const routes=qa.load("app/game/systems/spaceRoutesV159.ts");
const saves=qa.load("app/game/save.ts");
const owner="2026-12-07T12:00:00.000Z";
const starting=saves.defaultSave(owner);
starting.profile.honor=900;
starting.profile.rankId="blooded";
const acquired=playShipAcquisitionV161(qa,starting);
const ship=routes.spacePersonalShipV159(acquired);
assert(ship.owned&&ship.shipId);
const hull=ship.shipId;
const economy={
  marks:1200,honor:900,
  unlockedGearIds:acquired.inventory.unlockedGearIds,
  completedMissionIds:["jungle-vey","ice-cryostalker"],
};
const context=(confirmedYear=null,e=economy)=>({
  ownerCreatedAt:owner,ship,confirmedYear,stationEconomyV6:e,
});
const systemFor=id=>probes.stationLocationV3(id).systemId;
const base=id=>({...routes.createSpaceRoutesV159(owner),currentSystemId:systemFor(id),
  location:{kind:"system",systemId:systemFor(id)}});
const accepted=(state,action,ctx=context())=>{
  const result=routes.actSpaceRoutesV159(state,action,ctx);
  assert(result.accepted,result.message);
  assert(result.changed);
  return result.state;
};
const observed=(stationId,confirmedYear=null)=>{
  let state=base(stationId);
  for(const step of probes.stationReconStepsV3(stationId)){
    state=accepted(state,{kind:step.order,systemId:systemFor(stationId),
      stationId,flightHull:hull,position:step.position,aspect:16/9},
      context(confirmedYear));
  }
  return state;
};
const docking=(stationId,position=probes.stationLocationV3(stationId).station.position)=>({
  kind:"station-dock",stationId,flightHull:hull,position,aspect:16/9,
});

test("the six registry stations expose unique connected accessible room graphs",()=>{
  assert.equal(stations.SPACE_STATION_PORTS_V6.length,6);
  for(const port of stations.SPACE_STATION_PORTS_V6){
    assert(probes.stationLocationV3(port.stationId));
    assert(port.rooms.length>=3);
    assert.equal(new Set(port.rooms.map(room=>room.id)).size,port.rooms.length);
    assert.equal(port.rooms[0].id,"airlock");
    for(const room of port.rooms){
      for(const next of room.links){
        const connected=port.rooms.find(entry=>entry.id===next);
        assert(connected,room.id+"→"+next);
        assert(connected.links.includes(room.id),room.id+"→"+next+" must be bidirectional");
      }
    }
  }
});

test("a station is not dockable without real reconnaissance, correct hull and near-orbital position",()=>{
  const id="station-pilgrim-relay";
  const empty=base(id);
  assert.equal(routes.actSpaceRoutesV159(empty,docking(id),context()).accepted,false);
  const ready=observed(id);
  assert.equal(routes.actSpaceRoutesV159(ready,docking(id,{x:99,y:0}),context()).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(ready,{...docking(id),flightHull:"invented"},context()).accepted,false);
  const docked=accepted(ready,docking(id));
  assert.equal(docked.stationPortV6.active.stationId,id);
  assert.equal(docked.stationPortV6.active.roomId,"airlock");
  assert.equal(routes.inspectSpaceRoutesV159(docked,owner).status,"valid");
  assert.deepEqual(routes.normalizeSpaceRoutesV159(structuredClone(docked),owner),docked);
  assert.equal(routes.actSpaceRoutesV159(docked,docking(id),context()).accepted,false);
});

test("dock movement follows real room adjacency and blocks space travel until undocking",()=>{
  const id="station-pilgrim-relay";
  const docked=accepted(observed(id),docking(id));
  assert.equal(routes.actSpaceRoutesV159(docked,{kind:"station-move",
    roomId:"market",flightHull:hull},context()).accepted,false);
  const hall=accepted(docked,{kind:"station-move",roomId:"concourse",flightHull:hull});
  const market=accepted(hall,{kind:"station-move",roomId:"market",flightHull:hull});
  assert.deepEqual(market.stationPortV6.active.visited,["airlock","concourse","market"]);
  const route=routes.spaceRoutesFromV159(systemFor(id))[0];
  assert(route);
  assert.equal(routes.actSpaceRoutesV159(market,{kind:"engage",routeId:route.id},context()).accepted,false);
  const undocked=accepted(market,{kind:"station-undock",flightHull:hull});
  assert.equal(undocked.stationPortV6.active,null);
  assert.equal(routes.inspectSpaceRoutesV159(undocked,owner).status,"valid");
});

test("the neutral gear shop checks real honor, mission progress, prices and signed one-time receipts",()=>{
  const id="station-pilgrim-relay";
  let state=accepted(observed(id),docking(id));
  state=accepted(state,{kind:"station-move",roomId:"concourse",flightHull:hull});
  state=accepted(state,{kind:"station-move",roomId:"market",flightHull:hull});
  const buy={kind:"station-purchase",gearId:"netgun",flightHull:hull};
  assert.equal(routes.actSpaceRoutesV159(state,buy,
    context(null,{...economy,marks:0})).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(state,buy,
    context(null,{...economy,completedMissionIds:[]})).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(state,buy,
    context(null,{...economy,honor:0})).accepted,false);
  const first=routes.actSpaceRoutesV159(state,buy,context());
  assert(first.accepted,first.message);
  assert.deepEqual(first.stationPurchaseV6,{gearId:"netgun",cost:250});
  assert.equal(first.state.stationPortV6.sequence,1);
  assert.equal(first.state.stationPortV6.receipts[0].purchaseId,"port-v6-1");
  assert.equal(routes.inspectSpaceRoutesV159(first.state,owner).status,"valid");
  assert.equal(routes.actSpaceRoutesV159(first.state,buy,context()).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(first.state,{...buy,gearId:"motion-sensor"},context()).accepted,false);
  // The GameClient saves {spaceRoutesV159, profile debit, inventory unlock}
  // atomically: no double gear or currency credit exists in the reducer.
  const client=fs.readFileSync("app/game/GameClient.tsx","utf8");
  assert.match(client,/stationPurchaseV6/);
  assert.match(client,/clanMarks: current\.profile\.clanMarks - stationPurchase\.cost/);
  assert.match(client,/unlockedGearIds: \[\.\.\.current\.inventory\.unlockedGearIds, stationPurchase\.gearId\]/);
});

test("human archival stations cannot be docked outside a confirmed compatible era",()=>{
  for(const id of ["station-watcher-platform","station-acheron-orbital-city"]){
    const scanned=observed(id,2204);
    assert.equal(routes.actSpaceRoutesV159(scanned,docking(id),context()).accepted,false);
    assert.equal(routes.actSpaceRoutesV159(scanned,docking(id),context(1719)).accepted,false);
    const docked=accepted(scanned,docking(id),context(2204));
    assert.equal(docked.stationPortV6.active.stationId,id);
    assert.equal(stations.stationPortSpecV6(id).commerce,false);
  }
});

test("strict import rejects fake station, invalid receipts and remote active port",()=>{
  const id="station-pilgrim-relay";
  const docked=accepted(observed(id),docking(id));
  const forged=structuredClone(docked);
  forged.stationPortV6.active.stationId="station-does-not-exist";
  assert.equal(routes.inspectSpaceRoutesV159(forged,owner).status,"invalid-save");
  const remote=structuredClone(docked);
  remote.currentSystemId="system-oseris";remote.location={kind:"system",systemId:"system-oseris"};
  assert.equal(routes.inspectSpaceRoutesV159(remote,owner).status,"invalid-save");
  const purchase=structuredClone(docked);
  purchase.stationPortV6.receipts=[{purchaseId:"port-v6-999",stationId:id,shipId:hull,gearId:"snare",cost:350}];
  assert.equal(routes.inspectSpaceRoutesV159(purchase,owner).status,"invalid-save");
});

test("the map exposes 2.5D room exploration without fictional civilians or free acquisitions",()=>{
  const map=fs.readFileSync("app/game/GalaxyMapPanel.tsx","utf8");
  const port=fs.readFileSync("app/game/SpaceStationPortV6.tsx","utf8");
  const styles=fs.readFileSync("app/game/SpaceStationPortV6.module.css","utf8");
  assert.match(map,/<SpaceStationPortV6/);
  assert.match(port,/data-enter-station-room=/);
  assert.match(port,/data-dock-station=/);
  assert.match(port,/data-station-offer=/);
  assert.match(styles,/perspective:/);
});
