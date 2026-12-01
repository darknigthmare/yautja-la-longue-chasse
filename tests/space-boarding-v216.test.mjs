import test from "node:test";
import assert from "node:assert/strict";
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
    assert.equal(B.replaySpaceBoardingV216(kind, path).phase, "success");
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
