import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { skillNeedleV208, skillInZoneV208, nextZoneV208 } from "../app/game/systems/skillCheckV208.ts";

test("V208 : l'aiguille balaie 0 → 1 → 0 sur une période", () => {
  assert.equal(skillNeedleV208(0, 2), 0);
  assert.equal(skillNeedleV208(.5, 2), .5);
  assert.equal(skillNeedleV208(1, 2), 1);
  assert.equal(skillNeedleV208(2, 2), 0);
});
test("V208 : zone, puis zone suivante plus étroite et déplacée", () => {
  assert.ok(skillInZoneV208(.5, [.4, .6]) && !skillInZoneV208(.7, [.4, .6]));
  const z = nextZoneV208([.4, .6], 1);
  assert.ok(z[1] - z[0] < .2 && z[1] - z[0] >= .08 && Math.abs((z[0] + z[1]) / 2 - .7) < 1e-9);
});
test("V208 : M039 joue les trois gestes d'atelier au cadran", () => {
  const src = readFileSync(new URL("../app/game/HomeworldReturnM039.tsx", import.meta.url), "utf8");
  for (const kind of ["receive-part", "mount", "test"]) assert.match(src, new RegExp('<SkillCheckV208 [^\\n]*onAction\\(\\{ kind: "' + kind + '" \\}\\)'));
});
