import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const B = await homeworldSceneSsrV78().load("app/game/systems/spaceBoardingV216.ts");

function solve(kind) {
  // Recherche en largeur sur les actions : une route sûre existe.
  const key = v => [v.x, v.deck, v.turn % 4, v.cloaked, v.alarms, v.taken, v.guards.map(g => g.down).join()].join("|");
  let frontier = [[B.createSpaceBoardingV216(kind), []]]; const seen = new Set();
  while (frontier.length) {
    const next = [];
    for (const [v, path] of frontier) for (const a of B.SPACE_BOARDING_ACTIONS_V216) {
      const n = B.actSpaceBoardingV216(v, a);
      if (n.phase === "success") return [...path, a];
      if (n.phase !== "inside" || n === v) continue;
      const k = key(n); if (seen.has(k)) continue; seen.add(k); next.push([n, [...path, a]]);
    }
    frontier = next;
  }
  return null;
}

test("V216 : l'abordage se gagne pour l'interception et la récupération", () => {
  for (const kind of ["interception", "recovery"]) {
    const path = solve(kind);
    assert.ok(path, kind);
    const result = B.replaySpaceBoardingV216(kind, path);
    assert.equal(result.phase, "success");
    assert.equal(result.x, 0); assert.equal(result.deck, B.SPACE_BOARDING_TUNING_V216.airlockDeck);
    assert.equal(result.taken, true);
  }
});

test("V216 : sans camouflage, trois alertes font échouer", () => {
  let v = B.actSpaceBoardingV216(B.createSpaceBoardingV216("recovery"), "cloak");
  for (let i = 0; i < 10 && v.phase === "inside"; i++) v = B.actSpaceBoardingV216(v, "wait");
  for (let i = 0; i < 4 && v.phase === "inside"; i++) v = B.actSpaceBoardingV216(v, "forward");
  assert.ok(v.alarms > 0);
});

test("V216 : prendre l'objectif exige d'être au fond", () => {
  const v = B.actSpaceBoardingV216(B.createSpaceBoardingV216("recovery"), "take");
  assert.equal(v.taken, false);
});

const centralPickupRoute = [
  "forward", "forward", "forward", "forward", "forward", "wait", "forward", "forward", "take",
];
const wrongPickupRoutes = {
  0: ["forward", "forward", "forward", "forward", "forward", "down", "forward", "forward"],
  2: ["forward", "forward", "forward", "forward", "forward", "up", "strike", "forward", "forward"],
};

for (const kind of ["recovery", "interception"]) {
  for (const deck of [0, 2]) {
    test(`V216 : ${kind} ne prend pas l'objectif depuis le pont ${deck}`, () => {
      const before = B.replaySpaceBoardingV216(kind, wrongPickupRoutes[deck]);
      assert.equal(before.phase, "inside"); assert.equal(before.taken, false);
      assert.equal(before.x, B.SPACE_BOARDING_TUNING_V216.length - 1);
      assert.equal(before.deck, deck);
      const after = B.actSpaceBoardingV216(before, "take");
      const { log: beforeLog, ...beforeState } = before;
      const { log: afterLog, ...afterState } = after;
      assert.deepEqual(afterState, beforeState,
        "An unavailable pickup preserves position, inventory, alerts, guards, turn and phase");
      assert.match(afterLog, /coursive/);
      assert.equal(typeof beforeLog, "string");
    });

    test(`V216 : ${kind} reste à bord au pont ${deck} et ressort par le sas central`, () => {
      let view = B.replaySpaceBoardingV216(kind, centralPickupRoute);
      assert.equal(view.phase, "inside"); assert.equal(view.taken, true);
      assert.equal(view.deck, B.SPACE_BOARDING_TUNING_V216.objectiveDeck);
      const detour = deck === 0 ? ["down"] : ["up", "wait"];
      view = [...detour, ...Array(7).fill("back")].reduce(B.actSpaceBoardingV216, view);
      assert.equal(view.x, 0); assert.equal(view.deck, deck);
      assert.equal(view.taken, true, "The recovered objective remains in hand on the wrong deck");
      assert.equal(view.phase, "inside", "A different deck cannot trigger the successful return");
      assert.match(view.log, /sas de retour.*coursive centrale/);
      const returned = B.actSpaceBoardingV216(view, deck === 0 ? "up" : "down");
      assert.equal(returned.x, 0); assert.equal(returned.deck, B.SPACE_BOARDING_TUNING_V216.airlockDeck);
      assert.equal(returned.taken, true); assert.equal(returned.phase, "success");
      assert.strictEqual(B.actSpaceBoardingV216(returned, "take"), returned,
        "A completed boarding cannot execute another action");
    });
  }
}

test("V216 : les cellules visibles de l'objectif et du sas suivent les règles de leurs ponts", async () => {
  const Scene = (await homeworldSceneSsrV78().load("app/game/SpaceBoardingV216.tsx")).default;
  const html = renderToStaticMarkup(createElement(Scene, { kind: "recovery", onDone() {} }));
  const cells = [...html.matchAll(/<span\b[^>]*role="gridcell"[^>]*>/g)].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/\b(data-space-boarding-[\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])));
  assert.equal(cells.length, B.SPACE_BOARDING_TUNING_V216.length * B.SPACE_BOARDING_TUNING_V216.decks);
  const goals = cells.filter(cell => cell["data-space-boarding-goal"] === "true");
  const airlocks = cells.filter(cell => cell["data-space-boarding-airlock"] === "true");
  assert.equal(goals.length, 1); assert.equal(airlocks.length, 1);
  assert.equal(goals[0]["data-space-boarding-cell-x"], String(B.SPACE_BOARDING_TUNING_V216.length - 1));
  assert.equal(goals[0]["data-space-boarding-cell-deck"], String(B.SPACE_BOARDING_TUNING_V216.objectiveDeck));
  assert.equal(airlocks[0]["data-space-boarding-cell-x"], "0");
  assert.equal(airlocks[0]["data-space-boarding-cell-deck"], String(B.SPACE_BOARDING_TUNING_V216.airlockDeck));
});
