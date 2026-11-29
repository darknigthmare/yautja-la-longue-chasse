import assert from "node:assert/strict";
import test from "node:test";
import * as api from "../app/game/systems/earthFieldContracts.ts";
import { ADJUTANT_FIELD_CONTRACTS } from "../app/game/systems/earthFieldAdjutant.ts";
import { solveEarthField } from "./helpers/earth-field-route.mjs";

const move = direction => ({ kind: "move", direction });
const mode = value => ({ kind: "mode", mode: value });
const interact = { kind: "interact" };
const wait = { kind: "wait" };
const extract = { kind: "extract" };

const point = (x, lane = 0) => ({ x, lane });
const exercise = {
  id: "fixture", title: "Passage test", region: "Rive", rank: "adjutant", briefing: "Reviens au dépôt.",
  lanes: ["Haute", "Terrasse", "Rive"], tiles: ["++++", "....", "####"], start: point(0), exits: [point(0)],
  goals: [
    {
      id: "signal", label: "Signal", at: point(1), action: "Relever", report: "Le signal est coupé.",
      mode: "movement", crouched: true, window: { label: "Le signal n’est pas ouvert.", period: 3, open: [1] },
    },
    { id: "choix", label: "Garde", at: point(2), action: "Conclure", report: "Conclu.",
      choices: [{ id: "honore", label: "Honorer", report: "Garde épargné." }] },
  ],
  gates: [{ at: point(2), after: "signal" }],
  hazards: [
    { label: "Signal enregistré", period: 1, active: [0], cells: [point(1)], alert: 1,
      cover: true, until: "signal", discretionEvidence: true },
    { label: "Vent transversal", period: 1, active: [0], cells: [point(2)], alert: 1 },
  ],
};

test("Vision, posture, fenêtre et autorisation du passage sont appliquées dans le moteur", () => {
  let view = api.createEarthFieldView(exercise);
  const advance = command => {
    const next = api.advanceEarthField(exercise, view, command);
    assert(next, JSON.stringify(command));
    view = next;
  };
  assert.equal(api.advanceEarthField(exercise, view, interact), null);
  assert.equal(api.advanceEarthField(exercise, view, extract), null);
  assert.equal(api.earthFieldDangerAt(exercise, view, point(1)), true);
  advance({ kind: "crouch" });
  assert.equal(api.earthFieldDangerAt(exercise, view, point(1)), false);
  advance(move("right"));
  assert.equal(view.exposure, 0);
  assert.equal(api.advanceEarthField(exercise, view, interact), null);
  assert.equal(api.earthFieldMove(exercise, view, "right"), null);
  advance(mode("movement"));
  advance(wait);
  assert.equal(api.advanceEarthField(exercise, view, interact), null);
  advance(wait);
  advance(wait);
  advance(interact);
  assert.deepEqual(view.completed, ["signal"]);
  advance(move("right"));
  assert.equal(view.exposure, 0);
  assert.equal(view.alert, 1);
  assert.equal(api.advanceEarthField(exercise, view, interact), null);
  assert.equal(api.advanceEarthField(exercise, view, { kind: "interact", choice: "autre" }), null);
  advance({ kind: "interact", choice: "honore" });
  assert.equal(view.choices.choix, "honore");
  assert.equal(api.advanceEarthField(exercise, view, extract), null);
  advance(move("left"));
  advance(move("left"));
  advance(extract);
  assert.equal(view.stage, "archived");
  assert.equal(api.advanceEarthField(exercise, view, wait), null);
});

test("Une preuve d’exposition humaine compte et un retrait ne produit pas d’archive", () => {
  const contract = { ...exercise, alertLimit: 2, visorModes: ["normal"] };
  let view = api.createEarthFieldView(contract);
  assert.equal(api.advanceEarthField(contract, view, mode("thermal")), null);
  view = api.advanceEarthField(contract, view, move("right"));
  assert.equal(view.alert, 1);
  assert.equal(view.exposure, 1);
  view = api.advanceEarthField(contract, view, wait);
  assert.equal(view.stage, "withdrawn");
  assert.equal(view.exposure, 2);
  assert.equal(api.advanceEarthField(contract, view, extract), null);
  assert.equal(api.advanceEarthField(exercise, api.createEarthFieldView(exercise), { kind: "withdraw" }).stage, "withdrawn");
  for (const value of [null, [], { kind: "mode", mode: "scan" }, { kind: "interact", choice: " " }]) {
    assert.equal(api.readEarthFieldCommand(value), null);
  }
});

test("Une fenêtre expirée ne peut ni être validée ni être contournée par extraction", () => {
  const contract = { ...exercise, goals: [{ ...exercise.goals[0], beforeTurn: 1, window: undefined }] };
  let view = api.createEarthFieldView(contract);
  for (const order of [{ kind: "crouch" }, mode("movement"), move("right")]) view = api.advanceEarthField(contract, view, order);
  assert.equal(api.earthFieldInteractionBlocker(contract, view), "La fenêtre a expiré. Replie-toi pour reprendre l’approche.");
  assert.equal(api.advanceEarthField(contract, view, interact), null);
  assert.equal(api.advanceEarthField(contract, view, extract), null);
});

for (const contract of ADJUTANT_FIELD_CONTRACTS) {
  test(contract.id + " " + contract.title + " atteint son retour de terrain et rejoue chaque ordre", () => {
    assert.equal(contract.rank, "adjutant");
    assert.ok(contract.tiles.every(row => row.length === contract.tiles[0].length && /^[.#+]+$/.test(row)));
    const goalIds = contract.goals.map(goal => goal.id);
    assert.equal(new Set(goalIds).size, goalIds.length);
    for (const location of [contract.start, ...contract.exits, ...contract.goals.map(goal => goal.at)]) {
      assert.notEqual(api.earthFieldTile(contract, location), "#");
    }
    const route = solveEarthField(api, contract);
    assert(route, "La mission doit disposer d’un retour complet avec un indice intact.");
    assert(route.orders.some(order => order.kind === "move"));
    assert.deepEqual(route.view.completed, goalIds);
    assert.equal(route.view.stage, "archived");
    assert.equal(route.view.exposure, 0);
    let replayed = api.createEarthFieldView(contract);
    for (const value of JSON.parse(JSON.stringify(route.orders))) {
      const command = api.readEarthFieldCommand(value);
      assert(command);
      replayed = api.advanceEarthField(contract, replayed, command);
      assert(replayed);
    }
    assert.deepEqual(replayed, route.view);
  });
}
