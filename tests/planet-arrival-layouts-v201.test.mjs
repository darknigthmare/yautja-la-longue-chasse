import test from "node:test";
import assert from "node:assert/strict";
import { ARRIVAL_PLANET_LAYOUTS, arrivalPlanetLayoutFor, arrivalPlanetFrame, arrivalFlightPose, arrivalFormationFlightPose, arrivalInsertionShipPose, arrivalPodTarget } from "../app/game/systems/planetArrivalSpatial.ts";

test("V201 : six cadrages, tirage stable par arrivée et tous atteints", () => {
  assert.equal(ARRIVAL_PLANET_LAYOUTS.length, 6);
  assert.equal(arrivalPlanetLayoutFor("run-42"), arrivalPlanetLayoutFor("run-42"));
  const seen = new Set(Array.from({ length: 120 }, (_, i) => arrivalPlanetLayoutFor("run-" + i)));
  assert.equal(seen.size, 6);
});

test("V201 : dans chaque cadrage les capsules finissent sur la cible et s'éloignent (taille décroissante)", () => {
  const origin = { x: 700, y: 320 };
  for (const layout of ARRIVAL_PLANET_LAYOUTS) {
    const start = arrivalFlightPose("release", 0, origin, layout), end = arrivalFlightPose("descent", 1, origin, layout);
    const target = arrivalPodTarget(layout);
    assert.ok(Math.hypot(end.x - target.x, end.y - target.y) < 1e-6, layout);
    assert.ok(end.scale < start.scale, layout);
    const mid = arrivalFlightPose("release", 1, origin, layout), join = arrivalFlightPose("descent", 0, origin, layout);
    for (const k of ["x", "y", "scale"]) assert.ok(Math.abs(mid[k] - join[k]) < 1e-9, layout + k);
    assert.ok(arrivalFormationFlightPose("descent", 1, origin, 2, 400, layout).scale < start.scale);
    assert.ok(arrivalInsertionShipPose("descent", 1, layout).scale < arrivalInsertionShipPose("release", 0, layout).scale);
    const f0 = arrivalPlanetFrame("descent", 0, false, layout), f1 = arrivalPlanetFrame("descent", 1, false, layout);
    assert.ok(f1.width > f0.width, layout + " : le disque grossit pendant la descente");
  }
});
