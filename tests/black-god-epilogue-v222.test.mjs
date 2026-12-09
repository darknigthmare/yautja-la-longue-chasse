import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { solvePrologue } from "./origin-prologues-v219.test.mjs";
const P = homeworldSceneSsrV78().load("app/game/systems/originProloguesV219.ts");

test("V222 : l'épilogue R2-M060 se joue pour chacun des trois gestes", () => {
  for (const g of ["partir", "accueillir", "transmettre"]) {
    const path = solvePrologue("R2-M060-" + g, "A");
    assert.ok(path, g);
    assert.equal(P.replayPrologueV219("R2-M060-" + g, "A", path).phase, "success");
  }
});
