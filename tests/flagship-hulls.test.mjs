import assert from "node:assert/strict";
import { test } from "node:test";
import source from "../app/game/data/flagshipHullsV1.json" with { type: "json" };
import { isShipId } from "../app/game/shipCatalogue.ts";
import {
  FLAGSHIP_HULL_IDS, NEUTRAL_FLIGHT, clampFlightCoefficient, flagshipHull,
  flagshipHulls, isFlagshipHullId, validateFlagshipHulls,
} from "../app/game/systems/flagshipHulls.ts";

test("les quatre coques V1 suivent l'ordre prévu et portent des ShipId existants", () => {
  assert.deepEqual(validateFlagshipHulls(source), []);
  assert.deepEqual(FLAGSHIP_HULL_IDS, ["classic-predator-spaceship", "wolf-ship", "feral-spaceship", "kwei-ship"]);
  assert.deepEqual(flagshipHulls(), source.hulls);
  assert.deepEqual(flagshipHulls().map(hull => hull.id), FLAGSHIP_HULL_IDS);
  for (const hull of flagshipHulls()) {
    assert.ok(isShipId(hull.id));
    assert.ok(isFlagshipHullId(hull.id));
    assert.equal(flagshipHull(hull.id), hull);
  }
});

test("ni un autre ShipId ni un identifiant inconnu ne sélectionnent la classique par défaut", () => {
  assert.ok(isShipId("lost-tribe-spaceship"));
  for (const id of ["lost-tribe-spaceship", "inconnu", "__proto__"]) {
    assert.equal(isFlagshipHullId(id), false);
    assert.equal(flagshipHull(id), null);
  }
});

test("le catalogue public est gelé jusqu'aux points, sections et listes de mots-clés", () => {
  function checkFrozen(value) {
    if (value === null || typeof value !== "object") return;
    assert.ok(Object.isFrozen(value));
    Object.values(value).forEach(checkFrozen);
  }
  checkFrozen(FLAGSHIP_HULL_IDS);
  checkFrozen(NEUTRAL_FLIGHT);
  checkFrozen(flagshipHulls());
  assert.throws(() => { flagshipHull("wolf-ship").anchors.dropPodCradle.y = 0; }, TypeError);
});

test("repère du skiff, berceau exclusif à Wolf et implantation des propulseurs", () => {
  const [classic, wolf, feral, kwei] = flagshipHulls();
  const sections = classic.silhouette.sections;
  assert.deepEqual([sections[0].z, sections.at(-1).z, classic.dimensions.length], [-7, 5, 12]);
  assert.ok(wolf.dimensions.length < classic.dimensions.length);
  assert.deepEqual(flagshipHulls().filter(h => "dropPodCradle" in h.anchors), [wolf]);
  assert.ok(wolf.anchors.dropPodCradle.y < 0);
  assert.equal(wolf.anchors.thrusters.length, 1);
  assert.equal(classic.anchors.thrusters.length, 2);
  const [left, right] = feral.anchors.thrusters;
  assert.ok(left.x < 0 && left.x === -right.x && left.z === right.z);
  assert.ok(kwei.anchors.thrusters.slice(0, 2).every(p => p.z > 0));
  assert.ok(kwei.anchors.thrusters.slice(2).every(p => p.y < 0));
});

test("vol neutre de la classique et profils de vol distincts à ±20 %", () => {
  const [classic, wolf, feral, kwei] = flagshipHulls();
  assert.deepEqual(NEUTRAL_FLIGHT, { thrust: 1, turn: 1, drag: 1, hover: 1, mass: 1 });
  assert.deepEqual(classic.flight, NEUTRAL_FLIGHT);
  for (const { flight } of flagshipHulls()) {
    for (const key of Object.keys(NEUTRAL_FLIGHT)) assert.ok(flight[key] >= 0.8 && flight[key] <= 1.2);
  }
  assert.ok(wolf.flight.turn > 1 && wolf.flight.mass < 1);
  assert.ok(feral.flight.hover > 1 && feral.flight.thrust < 1);
  assert.ok(kwei.flight.thrust > wolf.flight.thrust);
  assert.deepEqual([0, 0.8, 1.06, 1.2, 2, NaN].map(clampFlightCoefficient), [0.8, 0.8, 1.06, 1.2, 1.2, 1]);
});

function rejectsAt(path, edit) {
  const copy = structuredClone(source);
  edit(copy);
  const errors = validateFlagshipHulls(copy);
  assert.ok(errors.some(error => error.startsWith(`${path} :`)), `${path} non signalé : ${errors.join("; ")}`);
}

function rejectsHull(index, field, edit) {
  rejectsAt(`hulls[${index}].${field}`, data => edit(data.hulls[index]));
}

test("validation : version, nombre de coques, identité et ordre", () => {
  assert.ok(validateFlagshipHulls(null).length > 0);
  rejectsAt("version", data => { data.version = 2; });
  rejectsAt("hulls", data => data.hulls.pop());
  rejectsHull(0, "id", h => { h.id = "inconnu"; });
  rejectsHull(2, "id", h => { h.id = "wolf-ship"; });
  rejectsAt("hulls[0].id", data => data.hulls.reverse());
  rejectsHull(3, "label", h => { h.label = " "; });
});

test("validation : dimensions, nombre de sections, profil, ordre strict et longueur en Z", () => {
  for (const key of ["length", "height", "beam"]) rejectsHull(1, "dimensions", h => { h.dimensions[key] = 0; });
  rejectsHull(1, "dimensions", h => { h.dimensions.height = Infinity; });
  rejectsHull(1, "silhouette.sections", h => { h.silhouette.sections.length = 4; });
  rejectsHull(0, "silhouette.sections", h => h.silhouette.sections.push(h.silhouette.sections.at(-1)));
  rejectsHull(0, "silhouette.sections[1].z", h => { h.silhouette.sections[1].z = -7; });
  rejectsHull(0, "silhouette.sections[2].z", h => { h.silhouette.sections[2].z = -6; });
  rejectsHull(0, "silhouette.sections", h => { h.silhouette.sections[0].z = -7.1; });
  rejectsHull(2, "silhouette.sections[0]", h => { h.silhouette.sections[0].halfWidth = -1; });
  rejectsHull(2, "silhouette.sections[0]", h => { h.silhouette.sections[0].top = -1; });
});

test("validation : vocabulaire fermé, couleurs de la coque, des écrans et de la cabine", () => {
  rejectsHull(2, "silhouette.features", h => { h.silhouette.features[0] = "open-u"; });
  rejectsHull(1, "palette.hull", h => { h.palette.hull = "#fff"; });
  rejectsHull(0, "palette.thruster", h => { delete h.palette.thruster; });
  rejectsHull(3, "cockpit.displays", h => { h.cockpit.displays[1] = "#ffaaZZ"; });
  rejectsHull(3, "cockpit.seat", h => { h.cockpit.seat = "single-tall"; });
  rejectsHull(2, "cockpit.props", h => { h.cockpit.props = []; });
  rejectsHull(0, "interior.light", h => { h.interior.light = "ffaa00"; });
  rejectsHull(2, "interior.theme", h => { h.interior.theme = "classic"; });
  rejectsHull(0, "interior", h => { delete h.interior.wall; });
  rejectsHull(1, "interior.props", h => { h.interior.props[0] = null; });
});

test("validation : la marge de 0,5 m est inclusive sur les trois axes, même avec un Z décentré", () => {
  const copy = structuredClone(source);
  const { anchors, dimensions } = copy.hulls[0];
  anchors.pilotEye.y = dimensions.height / 2 + 0.5;
  anchors.thrusters[0].x = -dimensions.beam / 2 - 0.5;
  anchors.cockpitViewport.z = -7.5;
  anchors.ramp.z = 5.5;
  assert.deepEqual(validateFlagshipHulls(copy), []);
  rejectsHull(0, "anchors.ramp", h => { h.anchors.ramp.z = 5.51; });
  rejectsHull(0, "anchors.cockpitViewport", h => { h.anchors.cockpitViewport.z = -7.51; });
  rejectsHull(0, "anchors.thrusters[0]", h => { h.anchors.thrusters[0].x = -4.21; });
  rejectsHull(0, "anchors.landingPads[1]", h => { h.anchors.landingPads[1].y = -2.31; });
});

test("validation : ancres obligatoires, propulseurs, patins et berceau de capsule", () => {
  rejectsHull(0, "anchors.aftHatch", h => { delete h.anchors.aftHatch; });
  rejectsHull(2, "anchors.pilotSeat", h => { h.anchors.pilotSeat.x = NaN; });
  rejectsHull(3, "anchors.thrusters", h => h.anchors.thrusters.pop());
  rejectsHull(1, "anchors.landingPads", h => h.anchors.landingPads.pop());
  rejectsHull(0, "anchors.landingPads[1]", h => { delete h.anchors.landingPads[1]; });
  rejectsHull(1, "anchors.dropPodCradle", h => { delete h.anchors.dropPodCradle; });
  rejectsHull(1, "anchors.dropPodCradle", h => { h.anchors.dropPodCradle.y = -5; });
  rejectsHull(3, "anchors.dropPodCradle", h => { h.anchors.dropPodCradle = h.anchors.ramp; });
});

test("validation : aucun écrêtage silencieux et aucune dérive du skiff", () => {
  rejectsHull(1, "flight.turn", h => { h.flight.turn = 1.21; });
  rejectsHull(2, "flight.mass", h => { h.flight.mass = 0.79; });
  rejectsHull(3, "flight.drag", h => { h.flight.drag = NaN; });
  rejectsHull(3, "flight.hover", h => { delete h.flight.hover; });
  rejectsHull(0, "flight.thrust", h => { h.flight.thrust = 1.01; });
  rejectsHull(1, "flightNote", h => { h.flightNote = ""; });
});
