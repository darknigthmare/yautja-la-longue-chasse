import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const traffic = qa.load("app/game/systems/interstellarTrafficV2.ts");
const ships = qa.load("app/game/shipCatalogue.ts");
const war = qa.load("app/game/systems/clanWarPlanetsV96.ts");
const registry = qa.load("app/game/galaxyRegistry.ts");
const reserves = qa.load("app/game/systems/gameReserveExpeditionV109.ts");
const grand = qa.load("app/game/systems/gameReserveGrandHunt.ts");

const scene = (systemId = "system-oseris", confirmedYear = null, campaignOwner = "2026-12-07T08:00:00.000Z") =>
  traffic.interstellarTrafficForV2({ systemId, campaignOwner, confirmedYear, voyageSequence: 4 });

test("route chart keeps every existing ClanWars world, with its own strategic atlas", () => {
  assert.equal(war.WAR_PLANETS_V96.length, 30);
  assert.equal(new Set(war.WAR_PLANETS_V96.map(x => x.id)).size, 30);
  assert(war.WAR_PLANETS_V96.every(x => x.regions.length > 0 && x.territories.length > 0));
  const game = fs.readFileSync("app/game/InterstellarAtlasV2.tsx", "utf8");
  assert.match(game, /WAR_PLANETS_V96/);
  assert.match(game, /onOpenClanWar/);
  assert.match(game, /onOpenReserveDossier/);
  assert.match(game, /onLocateStation/);
});

test("reserve atlas is based on registered real playable expedition IDs", () => {
  const available = [...reserves.GAME_RESERVE_CATALOGUE_V109, ...grand.GAME_RESERVE_GRAND_CATALOGUE];
  assert.equal(available.length, 6);
  assert.equal(new Set(available.map(x => x.id)).size, 6);
  for (const x of available) assert(x.name && x.biome, x.id);
  const component = fs.readFileSync("app/game/InterstellarAtlasV2.tsx", "utf8");
  assert.match(component, /GAME_RESERVE_CATALOGUE_V109/);
  assert.match(component, /GAME_RESERVE_GRAND_CATALOGUE/);
  assert.match(component, /vharuun-first-expedition/);
});

test("ambient Yautja traffic uses real top-view hulls and never invents recruitable ships", () => {
  for (const sys of registry.GALAXY_SYSTEM_REGISTRY) {
    const contacts = scene(sys.id);
    assert(contacts.some(x => x.faction === "yautja"), sys.id);
    assert(contacts.every(x => x.systemId === sys.id), sys.id);
    assert(contacts.every(x => x.x >= 0 && x.x <= 100 && x.y >= 0 && x.y <= 100), sys.id);
    for (const contact of contacts) {
      if (contact.shipId !== null) assert(ships.isShipId(contact.shipId), contact.shipId);
      assert(!contact.id.includes("uss-sulaco"));
    }
    assert.deepEqual(contacts, scene(sys.id), sys.id);
  }
  assert.deepEqual(scene("invented-system"), []);
  assert.deepEqual(scene("system-oseris", null, ""), []);
});

test("unconfirmed chronology blocks military, human and Engineer sightings", () => {
  for (const sys of registry.GALAXY_SYSTEM_REGISTRY) {
    for (const year of [null, 1719, 1942, 2050]) {
      const result = scene(sys.id, year);
      assert(result.every(x => !["uscm", "human-civilian", "engineer"].includes(x.faction)), sys.id + year);
    }
  }
});

test("Marine and Engineer windows are narrow; Engineer draw remains exceptional and unidentified", () => {
  assert(!traffic.interstellarEraMatchesV2(1719, "uscm"));
  assert(traffic.interstellarEraMatchesV2(2179, "uscm"));
  assert(traffic.interstellarEraMatchesV2(2204, "uscm"));
  assert(!traffic.interstellarEraMatchesV2(2104, "uscm"));
  assert(traffic.interstellarEraMatchesV2(2093, "engineer"));
  assert(!traffic.interstellarEraMatchesV2(2179, "engineer"));
  const militaryContacts = registry.GALAXY_SYSTEM_REGISTRY.flatMap(sys => scene(sys.id, 2179));
  assert(militaryContacts.every(c => c.faction !== "engineer"));
  assert(militaryContacts.filter(c => c.faction === "uscm").every(c => c.shipId === null));
  let engineer = 0;
  let nonEngineer = 0;
  for (let i = 0; i < 50; i++) {
    for (const sys of registry.GALAXY_SYSTEM_REGISTRY) {
      const entries = scene(sys.id, 2093, "survey-" + i);
      engineer += entries.filter(x => x.faction === "engineer").length;
      nonEngineer += entries.filter(x => x.faction !== "engineer").length;
      assert(entries.filter(x => x.faction === "engineer").every(x =>
        x.label === "Signature inconnue" && x.shipId === null));
    }
  }
  assert(engineer < nonEngineer / 10, "Engineer appearances must remain exceptional");
});

test("map UI uses authentic pending route contact and scaled small hull, not new boarding engine", () => {
  const game = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  const shell = fs.readFileSync("app/game/GameClient.tsx", "utf8");
  const css = fs.readFileSync("app/game/GalaxyStrategicV1.module.css", "utf8");
  assert.match(game, /data-real-route-contact/);
  assert.match(game, /space-routes-v159-title/);
  assert.match(game, /onOpenClanWar=\{onOpenClanWar\}/);
  assert.match(game, /onOpenReserveDossier=\{onOpenReserveDossier\}/);
  assert.match(game, /zoomAnchor/);
  assert.match(css, /clamp\(35px, 3\.2vw, 58px\)/);
  assert.match(shell, /routeContact=\{spaceTravelContactV1\}/);
  assert.match(shell, /onOpenClanWar=/);
});


test("fleet archive lists the existing catalogue instead of spawning every historical unique hull", () => {
  const component = fs.readFileSync("app/game/InterstellarAtlasV2.tsx", "utf8");
  assert(ships.SHIP_CATALOGUE.length > 30);
  assert.match(component, /SHIP_CATALOGUE/);
  assert.match(component, /shipTopAssetPath/);
  assert.match(component, /data-catalogue-ship/);
  assert.match(component, /Fiche patrimoniale, non sélectionnable/);
});


test("selecting a ClanWars planet opens its actual V96 world rather than a detached visual card", () => {
  const component = fs.readFileSync("app/game/InterstellarAtlasV2.tsx", "utf8");
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  const game = fs.readFileSync("app/game/GameClient.tsx", "utf8");
  const warPanel = fs.readFileSync("app/game/ClanWarPanelV85.tsx", "utf8");
  assert.match(component, /data-open-war-planet=\{planet\.id\}/);
  assert.match(component, /onOpenClanWar\?\.\(planet\.id\)/);
  assert.match(map, /onOpenClanWar=\{onOpenClanWar\}/);
  assert.match(game, /setSpaceWarPlanetId\(planetId \?\? null\)/);
  assert.match(game, /initialPlanetId=\{spaceWarPlanetId \?\? undefined\}/);
  assert.match(warPanel, /preferredWarPlanetV96\(initialPlanetId\)/);
});


test("ambient contact views never reuse a unique historical movie ship as a generic NPC", () => {
  for (const system of registry.GALAXY_SYSTEM_REGISTRY) {
    for (const contact of scene(system.id)) {
      if (contact.shipId !== null) {
        assert.match(contact.shipId, /^project-original-/,
          "Generic patrol must use an explicitly original adaptation, not a named movie hull");
        assert(ships.PROJECT_ORIGINAL_SHIP_IDS.includes(contact.shipId));
      }
    }
  }
});


test("saved space boarding aftermaths are shown in the atlas from the authoritative V159 route journal", () => {
  const component = fs.readFileSync("app/game/InterstellarAtlasV2.tsx", "utf8");
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  assert.match(component, /data-space-boardings-v9/);
  assert.match(component, /data-boarding-closure-v9=/);
  assert.match(component, /boardingClosuresV9/);
  assert.match(component, /une coque détruite[\s\S]{0,80}ne devient pas capturée/i);
  assert.match(map, /boardingClosuresV9=\{orbitalLog\?\.routes\.boardingClosuresV9\}/);
});
