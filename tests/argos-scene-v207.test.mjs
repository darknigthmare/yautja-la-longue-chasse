import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const { argosNeighbourV207 } = homeworldSceneSsrV78().load("app/game/systems/argosLayoutV207.ts");

test("V207 ARGOS : les directions mènent aux salles reliées, jamais à une salle non reliée", () => {
  assert.equal(argosNeighbourV207("cell", 1, 0), "passage");
  assert.equal(argosNeighbourV207("cell", -1, 0), null);
  assert.equal(argosNeighbourV207("passage", 0, -1), "lockers");
  assert.equal(argosNeighbourV207("passage", -1, 0), "cell");
  assert.equal(argosNeighbourV207("control", 1, 0), "roof");
  assert.equal(argosNeighbourV207("roof", 1, 0), null);
});
