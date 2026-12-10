import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const scale=qa.load("app/game/systems/galaxyShipScaleV4.ts");
const catalogue=qa.load("app/game/shipCatalogue.ts");

test("all real catalogue hulls have bounded tactical sizes on mobile and desktop",()=>{
  const ids=catalogue.SHIP_CATALOGUE.map(ship=>ship.id);
  assert(ids.length>30);
  assert.deepEqual(scale.auditGalaxyShipScaleV4(ids),[]);
  for(const id of ids){
    const mobile=scale.galaxyShipScreenScaleV4(id,"system",1.15,390);
    const desktop=scale.galaxyShipScreenScaleV4(id,"system",1.15,1440);
    assert(mobile.widthPx<=60&&desktop.widthPx<=75);
    assert(mobile.contactWidthPx<=49&&desktop.contactWidthPx<=61);
    assert(mobile.widthPx<=desktop.widthPx);
    assert.equal(mobile.role,catalogue.shipForId(id).role);
  }
});

test("drones and capsules remain smaller than scouts, while clans and motherships are larger",()=>{
  const pod=scale.galaxyShipScreenScaleV4("emergency-escape-pod","system",1,1440);
  const scout=scale.galaxyShipScreenScaleV4("classic-predator-spaceship","system",1,1440);
  const mother=scale.galaxyShipScreenScaleV4("avp-predator-mothership","system",1,1440);
  assert(pod.widthPx<scout.widthPx);
  assert(scout.widthPx<mother.widthPx);
  assert.equal(pod.label,"Capsule");
  assert.equal(mother.label,"Grande coque");
});

test("zoom grows ships slowly while preserving visible planet/star chart area",()=>{
  const ship="avp-predator-mothership";
  const z1=scale.galaxyShipScreenScaleV4(ship,"system",1,1440);
  const z2=scale.galaxyShipScreenScaleV4(ship,"system",1.75,1440);
  assert(z1.widthPx<=z2.widthPx);
  assert(z2.widthPx<=75);
  const galaxy=scale.galaxyShipScreenScaleV4(ship,"galaxy",1,1440);
  assert(galaxy.widthPx<z1.widthPx);
});

test("runtime player and NPC icons bind role-specific scale through existing top-down art",()=>{
  const map=fs.readFileSync("app/game/GalaxyMapPanel.tsx","utf8");
  const css=fs.readFileSync("app/game/GalaxyStrategicV1.module.css","utf8");
  assert.match(map,/data-ship-role-v4=/);
  assert.match(map,/data-ship-size-v4=/);
  assert.match(map,/"--map-ship-width"/);
  assert.match(map,/"--traffic-icon-width"/);
  assert.match(map,/galaxyShipScreenScaleV4\(contact.shipId/);
  assert.match(css,/var\(--map-ship-width/);
  assert.match(css,/var\(--traffic-icon-width/);
  assert.match(map,/shipTopAssetPath\(contact.shipId\)/);
});

test("operational radar is a flight destination, never a shortcut to own an encounter or ship",()=>{
  const map=fs.readFileSync("app/game/GalaxyMapPanel.tsx","utf8");
  const panel=fs.readFileSync("app/game/GalaxyOperationalRadarV4.tsx","utf8");
  assert.match(map,/<GalaxyOperationalRadarV4/);
  assert.match(map,/traceFlightTarget\("radar-"\+contact.id/);
  assert.match(map,/galaxyFlightPointFromMapPosition\(contact.position/);
  assert.match(panel,/data-radar-contact=/);
  assert.match(panel,/data-radar-approach=/);
  assert.match(panel,/data-radar-filter=/);
  assert.doesNotMatch(panel,/grantShip|purchaseUpgrade|markMissionCompleted/);
});
