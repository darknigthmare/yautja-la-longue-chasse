import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceEarthField, createEarthFieldView, earthFieldCanInteract, earthFieldGoal, readEarthFieldCommand,
} from "../app/game/systems/earthFieldContracts.ts";
import { ELDER_FIELD_CONTRACTS } from "../app/game/systems/earthFieldElder.ts";

const contractOf = id => ELDER_FIELD_CONTRACTS.find(contract => contract.id === id);
const directions = ["left", "right", "up", "down"];
const navigation = [
  ...directions.map(direction => ({ kind: "move", direction })),
  { kind: "wait" }, { kind: "crouch" },
];

function approach(contract, initial, accept) {
  const queue = [{ view: initial, path: [] }];
  const visited = new Set();
  for (let index = 0; index < queue.length; index++) {
    const { view, path } = queue[index];
    const key = [view.x, view.lane, view.turn % 4, view.alert, view.crouched];
    if (visited.has(key.join("/"))) continue;
    visited.add(key.join("/"));
    if (accept(view)) return { view, path };
    for (const command of navigation) {
      const next = advanceEarthField(contract, view, command);
      if (next && next.stage !== "withdrawn") queue.push({ view: next, path: [...path, command] });
    }
  }
  assert.fail("Aucun trajet praticable dans " + contract.id);
}

function play(contract, outcome = "honorer", departure = contract.exits[0]) {
  let view = createEarthFieldView(contract);
  const path = [];
  const apply = command => {
    path.push(command);
    view = advanceEarthField(contract, view, command);
    assert.ok(view, contract.id + " refuse " + JSON.stringify(command));
  };
  for (const goal of contract.goals) {
    if (goal.mode && goal.mode !== view.mode) apply({ kind: "mode", mode: goal.mode });
    const walked = approach(contract, view, point => earthFieldCanInteract(contract, point) &&
      advanceEarthField(contract, point, goal.choices ? { kind: "interact", choice: outcome } :
        { kind: "interact" })?.stage !== "withdrawn");
    for (const command of walked.path) apply(command);
    assert.equal(earthFieldGoal(contract, view)?.id, goal.id);
    if (goal.choices) {
      assert.equal(advanceEarthField(contract, view, { kind: "interact" }), null);
      assert.equal(advanceEarthField(contract, view, { kind: "interact", choice: "unknown" }), null);
    }
    apply(goal.choices ? { kind: "interact", choice: outcome } : { kind: "interact" });
  }
  for (const command of approach(contract, view, point => point.x === departure.x && point.lane === departure.lane).path) {
    apply(command);
  }
  apply({ kind: "extract" });
  const decoded = JSON.parse(JSON.stringify(path)).map(readEarthFieldCommand);
  assert.ok(decoded.every(Boolean));
  assert.deepEqual(decoded.reduce((state, order) => advanceEarthField(contract, state, order), createEarthFieldView(contract)), view);
  return view;
}

for (const contract of ELDER_FIELD_CONTRACTS) {
  test(contract.id + " enchaîne le déplacement, les objectifs et le retour rejouable", () => {
    const initial = createEarthFieldView(contract);
    assert.equal(advanceEarthField(contract, initial, { kind: "extract" }), null);
    assert.equal(advanceEarthField(contract, initial, { kind: "interact" }), null);
    const result = play(contract);
    assert.equal(result.stage, "archived");
    assert.deepEqual(result.completed, contract.goals.map(goal => goal.id));
  });
}

test("Norilsk distingue les deux issues et l’ouverture vers la disciple", () => {
  const norilsk = contractOf("T-CT-19A");
  const honoured = play(norilsk);
  const defeated = play(norilsk, "conclure");
  assert.equal(honoured.choices["issue-duel"], "honorer");
  assert.equal(defeated.choices["issue-duel"], "conclure");
  const disciple = contractOf("T-CT-20A").requiresChoice;
  assert.equal(disciple.contractId, norilsk.id);
  assert.ok(disciple.choiceIds.includes(honoured.choices[disciple.goalId]));
  assert.ok(!disciple.choiceIds.includes(defeated.choices[disciple.goalId]));
});

test("La route du puma refuse les visions augmentées et accepte le retour par le refuge", () => {
  const puma = contractOf("T-CT-20C");
  const initial = createEarthFieldView(puma);
  assert.equal(advanceEarthField(puma, initial, { kind: "mode", mode: "thermal" }), null);
  assert.equal(advanceEarthField(puma, initial, { kind: "mode", mode: "movement" }), null);
  assert.equal(play(puma, undefined, puma.exits.at(-1)).stage, "archived");
});

test("Les caméras peuvent fournir une preuve alors qu’une rafale n’expose pas le chasseur aux humains", () => {
  const norilsk = contractOf("T-CT-19A");
  let view = createEarthFieldView(norilsk);
  for (const command of [{ kind: "move", direction: "right" }, { kind: "move", direction: "right" },
    { kind: "wait" }, { kind: "wait" }]) {
    view = advanceEarthField(norilsk, view, command);
  }
  assert.equal(view.exposure, 1);
  const puma = contractOf("T-CT-20C");
  const windy = advanceEarthField(puma, { ...createEarthFieldView(puma), x: 7, lane: 1 }, { kind: "wait" });
  assert.equal(windy.alert, 1);
  assert.equal(windy.exposure, 0);
});
