import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const system = file => qa.load("app/game/systems/" + file + ".ts");
const { lastLooksFieldSite: siteFor, hasLastLooksFieldSite, lastLooksHomeworldMarker, lastLooksEarthMarker } = system("lastLooksFieldSites");
const site = n => siteFor("regard-" + String(n).padStart(2, "0"));

test("five world discoveries have walkable ground and an individual regional entrance", () => {
  const { HOMEWORLD_REGIONS_V68, isHomeworldRegionWalkableV68 } = system("homeworldRegionsV68");
  for (let i = 1; i <= 5; i++) {
    const [region, zone] = site(i).split(":");
    const definition = HOMEWORLD_REGIONS_V68[region];
    const marker = lastLooksHomeworldMarker(region, zone, definition);
    assert.ok(marker && isHomeworldRegionWalkableV68(region, zone, marker), site(i));
    assert.equal(lastLooksHomeworldMarker(region, "interior", definition), null);
  }
});

test("each Earth signal can be reached from its contract entrance without walking through a wall", () => {
  const { EARTH_FIELD_ROUTES } = system("earthFieldJournal");
  for (let i = 6; i <= 10; i++) {
    const routes = EARTH_FIELD_ROUTES.filter(contract => lastLooksEarthMarker(contract)?.site === site(i));
    assert.ok(routes.length, site(i));
    for (const contract of routes) {
      const marker = lastLooksEarthMarker(contract);
      const visited = new Set();
      const queue = [contract.start];
      for (let n = 0; n < queue.length; n++) {
        const { x, lane } = queue[n], key = x + ":" + lane;
        if (visited.has(key)) continue;
        const tile = contract.tiles[lane]?.[x];
        if (!tile || tile === "#") continue;
        visited.add(key);
        queue.push({ x: x - 1, lane }, { x: x + 1, lane }, { x, lane: lane - 1 }, { x, lane: lane + 1 });
      }
      assert.ok(visited.has(marker.x + ":" + marker.lane), contract.id);
    }
  }
});

test("the five reserve finds use sectors the player can actually enter", () => {
  const { GAME_RESERVE_V66_SECTORS } = system("gameReserveV66");
  const { GAME_RESERVE_EXPEDITION_V108_SECTORS } = system("gameReserveExpeditionV108");
  const { GAME_RESERVE_STRING_CATALOGUE } = system("gameReserveExpeditionV109");
  const sectors = [...GAME_RESERVE_V66_SECTORS, ...GAME_RESERVE_EXPEDITION_V108_SECTORS, ...GAME_RESERVE_STRING_CATALOGUE.flatMap(r => r.sectors)];
  for (let i = 11; i <= 15; i++) assert.ok(sectors.some(s => s.name === site(i) && s.right - s.left >= 360), site(i));
});

test("ship, temple, clan, Warp and PIT sites exist in their shipped runtime catalogues", () => {
  const rooms = system("bloodedTempleV174").BLOODED_ROOMS;
  for (const i of [16, 17, 18, 37, 38, 39, 40]) {
    assert.match(site(i), /^temple-\d$/);
    assert.ok(rooms[Number(site(i).slice(7))], site(i));
  }
  const ship = system("clanShipInterior").CLAN_SHIP_INTERIOR_ROOM_ORDER;
  for (let i = 19; i <= 24; i++) assert.ok(ship.includes(site(i)), site(i));
  const warp = system("warpEpochsV165").WARP_BRANCHES_V165;
  for (let i = 25; i <= 28; i++) assert.ok(warp.some(b => b.id === site(i) && b.status === "jouable"), site(i));
  const arenas = system("pitCombat").PIT_ARENA_IDS;
  for (let i = 29; i <= 32; i++) assert.ok(arenas.includes(site(i)), site(i));
  const territories = system("clanWarV85Data").WAR_TERRITORIES_V85;
  for (let i = 33; i <= 36; i++) assert.ok(territories.some(t => t.id === site(i)), site(i));
  assert.equal(siteFor("constructor"), undefined);
  assert.equal(hasLastLooksFieldSite("W-02"), false);
});

test("les quatre défis des masques respectent la passe choisie et s’arrêtent au constat", () => {
  const { lastLookDuel } = system("lastLooksDuels");
  const { createEarthHunt, advanceEarthHunt } = system("earthFieldHunts");
  assert.equal(lastLookDuel("regard-08", 1), undefined);
  assert.equal(lastLookDuel("regard-29", 0), undefined);
  const cases = [
    ["regard-06", 0, ["parry", "feint"], "Riposter à la seconde attaque", /la lame à la main/],
    ["regard-06", 1, ["parry", "feint"], "Désarmer le pilleur", /ouvre les mains/],
    ["regard-08", 0, ["feint", "dodge", "parry"], "Écarter Rolk du trophée", /renonce à sa prise/],
    ["regard-29", 1, ["dodge", "parry", "feint"], "Forcer le porteur à rompre", /abaisse ses lames et salue/],
  ];
  for (const [id, ending, counters, lastAction, close] of cases) {
    const duel = lastLookDuel(id, ending);
    assert.equal(duel.lastAction, lastAction);
    let state = createEarthHunt(duel.hunt);
    for (const counter of counters) {
      state = advanceEarthHunt(duel.hunt, state, counter);
      assert.ok(state.opening);
      state = advanceEarthHunt(duel.hunt, state, "strike");
    }
    assert.equal(state.phase, "decision");
    assert.match(state.lastEvent, close);
    assert.equal(advanceEarthHunt(duel.hunt, state, "strike"), null);
  }
});
