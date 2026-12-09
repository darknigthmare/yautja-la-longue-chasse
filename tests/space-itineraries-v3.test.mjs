import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const course = qa.load("app/game/systems/spaceItineraryProfilesV3.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const atlas = qa.load("app/game/galaxyRegistry.ts").GALAXY_SYSTEM_REGISTRY;
const ids = atlas.map(system => system.id);
const weights = {
  rapide: { clan: 0, humaine: 0, sauvage: 0, interdite: 0 },
  prudent: { clan: 0, humaine: 2, sauvage: 5, interdite: 10 },
  clan: { clan: 0, humaine: 5, sauvage: 9, interdite: 16 },
};
const modes = ["rapide", "prudent", "clan"];

test("short, cautious and clan-based routes all traverse only actual V159 edges", () => {
  assert.equal(ids.length, 12);
  for (const from of ids) {
    for (const to of ids) {
      for (const mode of modes) {
        const path = course.planSpaceCourseV3(from, to, mode);
        assert(path, from + " -> " + to + " " + mode);
        assert.equal(path.preference, mode);
        assert.deepEqual(path, course.planSpaceCourseV3(from, to, mode));
        assert.equal(path.legs, path.segments.reduce((sum, item) => sum + item.route.legs, 0));
        assert.equal(path.riskWeight, path.segments.reduce((sum, item) => sum + weights[mode][item.route.type], 0));
        assert.equal(path.score, path.legs + path.riskWeight);
        assert.equal(path.hazardousSegments, path.segments.filter(
          item => ["sauvage", "interdite"].includes(item.route.type)).length);
        let cursor = from;
        for (const segment of path.segments) {
          assert.equal(segment.fromSystemId, cursor);
          assert(routes.spaceRouteV159(segment.route.id));
          assert(segment.route.systems.includes(cursor));
          assert(segment.route.systems.includes(segment.toSystemId));
          cursor = segment.toSystemId;
        }
        assert.equal(cursor, to);
        if (from === to) assert.equal(path.segments.length, 0);
        if (mode === "rapide")
          assert.equal(path.legs, routes.planSpaceRouteV159(from, to).legs);
      }
    }
  }
});

test("cautious and clan itinerary scores do not exceed the short-path score under their own risk preference", () => {
  for (const from of ids) for (const to of ids) {
    const fast = course.planSpaceCourseV3(from, to, "rapide");
    for (const mode of ["prudent", "clan"]) {
      const alternative = course.planSpaceCourseV3(from, to, mode);
      const shortScore = fast.segments.reduce((sum, segment) =>
        sum + segment.route.legs + weights[mode][segment.route.type], 0);
      assert(alternative.score <= shortScore, from + "/" + to + "/" + mode);
    }
  }
});

test("invalid systems or travel preferences cannot fabricate a route", () => {
  assert.equal(course.planSpaceCourseV3("system-absent", ids[0], "rapide"), null);
  assert.equal(course.planSpaceCourseV3(ids[0], "system-absent", "rapide"), null);
  assert.equal(course.planSpaceCourseV3(ids[0], ids[1], "teleport"), null);
});

test("map UI previews and highlights routes, while leaving engagement to V159 / W3-S18", () => {
  const view = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  assert.match(view, /planSpaceCourseV3/);
  assert.match(view, /aria-label="Type d'itinéraire interstellaire"/);
  assert.match(view, /preferredRoutes/);
  assert.match(view, /Passage à engager dans le poste de route ci-dessous/);
  assert.match(view, /SPACE_ROUTE_TYPES_V159/);
});
