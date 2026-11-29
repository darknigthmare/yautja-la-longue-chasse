import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceEarthField, createEarthFieldView, earthFieldCanInteract, earthFieldGoal, readEarthFieldCommand,
} from "../app/game/systems/earthFieldContracts.ts";
import { ELITE_FIELD_CONTRACTS } from "../app/game/systems/earthFieldElite.ts";

const footsteps = ["right", "up", "down", "left"].map(direction => ({ kind: "move", direction }));
const actions = [...footsteps, { kind: "wait" }, { kind: "crouch" }];
const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
const extract = { kind: "extract" };

function play(contract, outcome = "honore") {
  const cycle = [
    ...(contract.hazards ?? []).map(hazard => hazard.period),
    ...contract.goals.flatMap(goal => goal.window ? [goal.window.period] : []),
  ].reduce((lcm, period) => lcm * period / gcd(lcm, period), 1);
  const deadline = Math.max(0, ...contract.goals.map(goal => goal.beforeTurn ?? 0));
  const initial = createEarthFieldView(contract);
  const key = view => [
    view.x, view.lane, view.turn <= deadline ? view.turn : deadline + 1 + view.turn % cycle,
    view.alert, view.mode, view.crouched, view.completed.length,
  ].join("/");
  const queue = [{ view: initial, parent: -1 }];
  const seen = new Set([key(initial)]);
  for (let i = 0; i < queue.length; i++) {
    const { view } = queue[i];
    const archived = advanceEarthField(contract, view, extract);
    if (archived?.stage === "archived") {
      const commands = [extract];
      for (let j = i; queue[j].parent >= 0; j = queue[j].parent) commands.push(queue[j].command);
      return { view: archived, commands: commands.reverse() };
    }
    const goal = earthFieldGoal(contract, view);
    if (goal?.beforeTurn !== undefined && view.turn > goal.beforeTurn) continue;
    const next = [...actions];
    if (goal?.mode && goal.mode !== view.mode) next.push({ kind: "mode", mode: goal.mode });
    if (goal && earthFieldCanInteract(contract, view)) {
      next.unshift(goal.choices ? { kind: "interact", choice: outcome } : { kind: "interact" });
    }
    for (const command of next) {
      const after = advanceEarthField(contract, view, command);
      if (!after || after.stage === "withdrawn") continue;
      const k = key(after);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ view: after, parent: i, command });
    }
  }
  assert.fail("Aucune route d’archive pour " + contract.id + " / " + outcome);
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
