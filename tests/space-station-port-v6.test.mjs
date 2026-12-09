import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";

const qa=homeworldSceneSsrV78();
const stations=qa.load("app/game/systems/spaceStationPortV6.ts");
const walking=qa.load("app/game/systems/stationInteriorTraversalV7.ts");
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
  gearUpgrades:acquired.inventory.gearUpgrades,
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
const walkTo=(state,roomId)=>{
  const port=stations.stationPortSpecV6(state.stationPortV6.active.stationId);
  const from=port.rooms.find(room=>room.id===state.stationPortV6.active.roomId);
  const door=walking.stationRoomDoorsV7(from,port.rooms).find(door=>door.target===roomId);
  return {kind:"station-move",roomId,flightHull:hull,
    position:door?{x:door.x,y:door.y}:walking.stationWalkSpawnV7()};
};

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
    roomId:"market",flightHull:hull,position:walking.stationWalkSpawnV7()},context()).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(docked,{kind:"station-move",roomId:"concourse",
    flightHull:hull,position:{x:0,y:0}},context()).accepted,false,
    "no transition from across the room");
  const hall=accepted(docked,walkTo(docked,"concourse"));
  const market=accepted(hall,walkTo(hall,"market"));
  assert.deepEqual(market.stationPortV6.active.visited,["airlock","concourse","market"]);
  const route=routes.spaceRoutesFromV159(systemFor(id))[0];
  assert(route);
  assert.equal(routes.actSpaceRoutesV159(market,{kind:"engage",routeId:route.id},context()).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(market,{
    kind:"survey-pulse",systemId:systemFor(id),flightHull:hull,
    position:probes.stationLocationV3(id).station.position,aspect:16/9,
  },context()).accepted,false,"docked ship must not scan or pilot from the station");
  assert.equal(routes.actSpaceRoutesV159(market,{kind:"station-undock",flightHull:hull},
    context()).accepted,false,"must return to the airlock first");
  const corridor=accepted(market,walkTo(market,"concourse"));
  const returned=accepted(corridor,walkTo(corridor,"airlock"));
  const undocked=accepted(returned,{kind:"station-undock",flightHull:hull});
  assert.equal(undocked.stationPortV6.active,null);
  assert.equal(routes.inspectSpaceRoutesV159(undocked,owner).status,"valid");
});

test("station shop uses native armory upgrade prices, level progression and signed one-time receipts",()=>{
  const id="station-pilgrim-relay";
  let state=accepted(observed(id),docking(id));
  state=accepted(state,walkTo(state,"concourse"));
  state=accepted(state,walkTo(state,"market"));
  const buy={kind:"station-purchase",gearId:"motion-sensor",flightHull:hull,
    position:{x:360,y:261}};
  assert.equal(routes.actSpaceRoutesV159(state,{...buy,position:{x:55,y:350}},
    context()).accepted,false,"remote purchase refused");
  assert(acquired.inventory.unlockedGearIds.includes("motion-sensor"));
  assert.equal(acquired.inventory.gearUpgrades["motion-sensor"],0);
  assert.equal(routes.actSpaceRoutesV159(state,buy,
    context(null,{...economy,marks:0})).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(state,{...buy,gearId:"netgun"},
    context(null,{...economy,unlockedGearIds:["motion-sensor","audio-decoy"]})).accepted,false);

  const first=routes.actSpaceRoutesV159(state,buy,context());
  assert(first.accepted,first.message);
  assert.deepEqual(first.stationPurchaseV6,{gearId:"motion-sensor",nextLevel:1,cost:150});
  assert.equal(first.state.stationPortV6.sequence,1);
  assert.deepEqual(first.state.stationPortV6.receipts[0],{
    purchaseId:"port-v6-1",stationId:id,shipId:hull,
    gearId:"motion-sensor",level:1,cost:150,
  });
  assert.equal(routes.inspectSpaceRoutesV159(first.state,owner).status,"valid");
  // Replaying the same level against the exact same owner inventory is denied.
  assert.equal(routes.actSpaceRoutesV159(first.state,buy,context()).accepted,false);

  const nextEconomy={...economy,marks:1050,
    gearUpgrades:{...economy.gearUpgrades,"motion-sensor":1}};
  const second=routes.actSpaceRoutesV159(first.state,buy,context(null,nextEconomy));
  assert(second.accepted,second.message);
  assert.deepEqual(second.stationPurchaseV6,{gearId:"motion-sensor",nextLevel:2,cost:350});
  assert.equal(second.state.stationPortV6.receipts.length,2);
  assert.equal(second.state.stationPortV6.receipts[1].level,2);
  assert.equal(routes.inspectSpaceRoutesV159(second.state,owner).status,"valid");
  assert.equal(routes.actSpaceRoutesV159(second.state,buy,
    context(null,{...nextEconomy,gearUpgrades:{...nextEconomy.gearUpgrades,"motion-sensor":2}})).accepted,false);

  const client=fs.readFileSync("app/game/GameClient.tsx","utf8");
  assert.match(client,/quoteUpgrade\(current, stationRequest\)/);
  assert.match(client,/purchaseUpgrade\(current, stationRequest\)/);
  assert.match(client,/stationUpgrade\.save\.inventory/);
  assert.match(client,/spaceRoutesV159: result\.state/);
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
  purchase.stationPortV6.receipts=[{purchaseId:"port-v6-999",stationId:id,shipId:hull,gearId:"snare",level:2,cost:999}];
  assert.equal(routes.inspectSpaceRoutesV159(purchase,owner).status,"invalid-save");
});

test("the map exposes 2.5D room exploration without fictional civilians or free acquisitions",()=>{
  const map=fs.readFileSync("app/game/GalaxyMapPanel.tsx","utf8");
  const port=fs.readFileSync("app/game/SpaceStationPortV6.tsx","utf8");
  const styles=fs.readFileSync("app/game/SpaceStationPortV6.module.css","utf8");
  assert.match(map,/<SpaceStationPortV6/);
  assert.match(port,/<StationInteriorTraverseV7/);
  assert.doesNotMatch(port,/data-enter-station-room=/);
  assert.match(port,/data-dock-station=/);
  assert.match(port,/data-station-offer=/);
  assert.match(styles,/perspective:/);
});


test("native armory quotes equal the station purchase receipts, and full save import preserves the dock",()=>{
  const arsenal=qa.load("app/game/systems/arsenal.ts");
  const funded={...acquired,profile:{...acquired.profile,clanMarks:1200}};
  const first=arsenal.quoteUpgrade(funded,{domain:"gear",id:"motion-sensor"});
  assert(first.canPurchase);
  assert.equal(first.cost,150);
  assert.equal(first.nextLevel,1);
  const upgrade=arsenal.purchaseUpgrade(funded,{domain:"gear",id:"motion-sensor"});
  assert(upgrade.ok);
  assert.equal(upgrade.spentClanMarks,150);
  assert.equal(upgrade.save.inventory.gearUpgrades["motion-sensor"],1);
  const second=arsenal.quoteUpgrade(upgrade.save,{domain:"gear",id:"motion-sensor"});
  assert(second.canPurchase);
  assert.equal(second.cost,350);
  assert.equal(second.nextLevel,2);
  const docked=accepted(observed("station-pilgrim-relay"),docking("station-pilgrim-relay"));
  const imported=saves.parseSaveImport(JSON.stringify({...acquired,spaceRoutesV159:docked}));
  assert(imported.save,JSON.stringify(imported.failure));
  assert.equal(imported.save.spaceRoutesV159.stationPortV6.active.stationId,"station-pilgrim-relay");
  assert.equal(imported.save.spaceRoutesV159.stationPortV6.active.shipId,hull);
});
