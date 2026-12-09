import assert from "node:assert/strict";
import test from "node:test";
import * as engine from "../app/game/systems/earthFieldContracts.ts";
import { ELITE_FIELD_CONTRACTS } from "../app/game/systems/earthFieldElite.ts";
import { solveEarthField } from "./helpers/earth-field-route.mjs";

const { advanceEarthField, createEarthFieldView, readEarthFieldCommand } = engine;
const extract = { kind: "extract" };

function play(contract, outcome = "honore") {
  const goals = contract.goals.map(goal => goal.choices
    ? { ...goal, choices: goal.choices.filter(choice => choice.id === outcome) }
    : goal);
  const solved = solveEarthField(engine, { ...contract, goals });
  assert.ok(solved, "Aucune route d’archive pour " + contract.id + " / " + outcome);
  return { view: solved.view, commands: solved.orders };
}

for (const contract of ELITE_FIELD_CONTRACTS) {
  test(contract.id + " joue tous les objectifs de terrain et rejoue son archive", () => {
    const initial = createEarthFieldView(contract);
    assert.equal(advanceEarthField(contract, initial, extract), null);
    assert.equal(advanceEarthField(contract, initial, { kind: "interact" }), null);
    const proven = play(contract);
    assert.equal(proven.view.stage, "archived");
    assert.deepEqual(proven.view.completed, contract.goals.map(goal => goal.id));
    assert.ok(proven.commands.some(command => command.kind === "move"));
    if (contract.id === "T-CT-16A" || contract.id === "T-CT-16C") assert.equal(proven.view.exposure, 0);
    const replayed = JSON.parse(JSON.stringify(proven.commands)).map(readEarthFieldCommand);
    assert.ok(replayed.every(Boolean));
    assert.deepEqual(replayed.reduce((state, command) => advanceEarthField(contract, state, command), initial), proven.view);
  });
}

test("Le Gobi refuse un rapport après un passage dans le territoire de l’ours", () => {
  const contract = ELITE_FIELD_CONTRACTS.find(item => item.id === "T-CT-13A");
  const move = (state, direction) => advanceEarthField(contract, state, { kind: "move", direction });
  const initial = createEarthFieldView(contract);
  const after = ["right", "right", "down", "down"].reduce(move, initial);
  assert.equal(after.stage, "withdrawn");
  assert.deepEqual(after.completed, []);
  assert.equal(advanceEarthField(contract, after, extract), null);
});

test("Alang garde la plage des ouvriers impraticable pendant la marée des coques", () => {
  const contract = ELITE_FIELD_CONTRACTS.find(item => item.id === "T-CT-14B");
  const descend = { kind: "move", direction: "down" };
  const belowCrane = advanceEarthField(contract, createEarthFieldView(contract), descend);
  assert.equal(belowCrane.lane, 1);
  assert.equal(advanceEarthField(contract, belowCrane, descend), null);
});

test("Après le duel au col, les choix de Strand sont distincts et gouvernent le retour de l’élève", () => {
  const contract = ELITE_FIELD_CONTRACTS.find(item => item.id === "T-CT-17A");
  const pupil = ELITE_FIELD_CONTRACTS.find(item => item.id === "T-CT-17C");
  const gate = pupil.requiresChoice;
  assert.equal(gate.contractId, contract.id);
  for (const choice of ["honore", "epargne", "refus"]) {
    const { view } = play(contract, choice);
    assert.ok(view.completed.includes("duel-guide"));
    assert.equal(view.choices[gate.goalId], choice);
    assert.equal(gate.choiceIds.includes(view.choices[gate.goalId]), choice !== "refus");
  }
});

test("Iakoutie conserve la réserve thermique entre les tours et distingue les deux abris du blizzard", () => {
  const contract = ELITE_FIELD_CONTRACTS.find(item => item.id === "T-CT-18A");
  const initial = createEarthFieldView(contract);
  const wait = view => advanceEarthField(contract, view, { kind: "wait" });
  assert.equal(initial.bodyHeat, 100);
  assert.equal(wait(initial).bodyHeat, 96);
  const cold = { ...initial, x: 2, lane: 0, bodyHeat: 50, turn: 2 };
  assert.equal(wait(cold).bodyHeat, 34);
  const fire = { ...cold, x: 3 };
  const engineShelter = { ...cold, x: 7, lane: 1 };
  assert.equal(wait(fire).bodyHeat, 74);
  assert.equal(wait(engineShelter).bodyHeat, 66);
  assert.equal(wait({ ...fire, bodyHeat: 99 }).bodyHeat, 100);
  assert.equal(wait({ ...cold, bodyHeat: 4 }).bodyHeat, 0);
  assert.equal(advanceEarthField(contract, cold, { kind: "mode", mode: "thermal" }).bodyHeat, 50);
  assert.equal(createEarthFieldView(ELITE_FIELD_CONTRACTS[0]).bodyHeat, undefined);
});
