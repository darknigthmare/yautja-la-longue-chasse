import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const C = homeworldSceneSsrV78().load("app/game/systems/originCompanionsO6M27.ts");
const origin = (extra = {}) => ({ version: 1, originId: "O6", source: "creation", transitions: {}, relations: {}, consumed: [], ...extra });

test("V217 : O6-M27 ouvre O6-M28 après les gestes et le choix", () => {
  let o = origin();
  assert.equal(C.o6M28UnlockedV217(o), false);
  assert.equal(C.o6M27OpenV217(o, false), false, "Elite requis");
  assert.equal(C.o6M27ChooseV217(o, "A", true).ok, false, "accompagner Yena d'abord");
  o = C.o6M27StepV217(o, "yena", true).state;
  assert.equal(C.o6M27StepV217(o, "yena", true).ok, false, "une seule fois");
  const done = C.o6M27ChooseV217(o, "A", true);
  assert.ok(done.ok);
  const v = C.o6M27ViewV217(done.state);
  assert.deepEqual([v.resolved, v.success, v.choice], [true, true, "A"]);
  assert.equal(C.o6M28UnlockedV217(done.state), true);
  assert.equal(C.o6M27ChooseV217(done.state, "B", true).ok, false, "aucune réécriture");
});

test("V217 : place proposée sans passer chez Tov = issue partielle, résolue quand même", () => {
  const o = C.o6M27StepV217(origin(), "yena", true).state;
  const r = C.o6M27ChooseV217(o, "B", true);
  const v = C.o6M27ViewV217(r.state);
  assert.deepEqual([v.resolved, v.success], [true, false]);
  assert.match(r.message, /Je garde mon atelier/);
});

test("V217 : une partie aux préparatifs déjà engagés garde son suivi", () => {
  assert.equal(C.o6M28UnlockedV217(origin({ horizonsO6: { version: 1 } })), true);
  assert.equal(C.o6M27OpenV217({ ...origin(), originId: "O2" }, true), false);
});
