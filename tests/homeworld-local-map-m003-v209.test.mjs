import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const city = qa.load("app/game/systems/youthCityErrandV172.ts");
const world = qa.load("app/game/systems/homeworldWorldV77.ts");
const geometry = qa.load("app/game/systems/homeworldGeometryV64.ts");
const rooms = qa.load("app/game/systems/homeworldInteriorsV64.ts");
const places = qa.load("app/game/systems/youthCityPlacesM003.ts");
const streets = qa.load("app/game/systems/homeworldStreetContactsV100.ts");
const component = "app/game/HomeworldLocalMapM003.tsx";
const actor = { x: 1350, y: 900 };
const render = (errand, levelId = "0") => qa.render(component, { errand, levelId, actor, visitedDistrictIds: ["memory"], districtName: "Mémoire" });
const markers = html => [...html.matchAll(/data-m003-map-place="([^"]+)"/g)].map(match => match[1]);
const owner = "2026-11-28T10:00:00.000Z";

for (const route of ["escort", "archives"]) test("M003 plots acknowledged places in order on the " + route + " route", () => {
  let errand = city.startYouthCityErrandV172(owner, route);
  assert.deepEqual(markers(render(errand)), []);
  assert.deepEqual(markers(render(undefined)), []);
  const expected = new Set();
  for (const stop of city.YOUTH_CITY_ROUTES_V172[route]) {
    errand = city.acknowledgeYouthCityStopV172(errand, stop);
    assert.ok(errand);
    if (stop !== "forge-service") expected.add(stop);
    const frozen = JSON.stringify(errand);
    assert.deepEqual(new Set(markers(render(errand))), expected);
    assert.equal(JSON.stringify(errand), frozen);
    assert.deepEqual(markers(render(errand, "+1")), []);
  }
  assert.match(render(errand), /Foyer · Indiqué par l’instructeur/);
  const visited = city.visitYouthCityHearthM003(errand);
  const restored = city.normalizeYouthCityErrandV172(JSON.parse(JSON.stringify(visited)));
  assert.deepEqual(restored, visited);
  assert.match(render(restored), /Foyer · Visité/);
  assert.match(render(undefined), /1 quartier visité/);
});

test("M003 uses the native exterior doors and handler post on the same projection as the actor", () => {
  const door = buildingId => {
    const building = world.HOMEWORLD_BUILDINGS_V77.find(item => item.id === buildingId);
    return geometry.homeworldBuildingDoorwayV64(building).approach;
  };
  const native = {
    kennel: streets.homeworldStreetContactV100("urban-v84:kennel-return").path[0],
    "memory-service": door(rooms.homeworldInteriorForPointV64("memory-service").buildingId),
    "training-service": door(places.YOUTH_CITY_HEARTH_M003),
  };
  let errand = city.startYouthCityErrandV172(owner, "archives");
  for (const stop of city.YOUTH_CITY_ROUTES_V172.archives) errand = city.acknowledgeYouthCityStopV172(errand, stop);
  const html = render(errand);
  const cssPosition = point => "left:" + point.x / world.HOMEWORLD_WORLD_V77.width * 100 + "%;top:" + point.y / world.HOMEWORLD_WORLD_V77.height * 100 + "%";
  for (const [id, point] of Object.entries(native)) {
    const img = html.match(new RegExp("<img[^>]*data-m003-map-place=\"" + id + "\"[^>]*>"))[0];
    assert.ok(img.includes(cssPosition(point)));
    assert.ok(img.includes('/game/hud/v208/field-signs/civic-'));
  }
  assert.ok(html.includes(cssPosition(actor)));
});
