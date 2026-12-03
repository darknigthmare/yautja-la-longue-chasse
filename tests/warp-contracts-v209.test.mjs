import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const source = homeworldSceneSsrV78();
const c = source.load("app/game/systems/warpContractsR2.ts");
const airfield = source.load("app/game/systems/warpAirfieldW05.ts");
const greyback = source.load("app/game/systems/warpGreybackWGB.ts");

test("V209 : contrats rejouables pour W-05 (1942) et la crique de Greyback, trois variantes chacun", () => {
  assert.deepEqual([...c.WARP_CONTRACT_BRANCHES], ["W-01", "W-02", "W-03", "W-04", "W-05", "W-GB"]);
  for (const branch of ["W-05", "W-GB"]) {
    assert.ok(c.isWarpContractBranch(branch));
    const titles = new Set([1, 2, 3].map(serial => c.warpContractRoute({ branch, serial }).title));
    assert.equal(titles.size, 3);
    assert.equal(c.warpContractRoute({ branch, serial: 4 }).title, c.warpContractRoute({ branch, serial: 1 }).title);
    for (const serial of [1, 2, 3]) {
      const run = { branch, tripId: "warp-trip-9", serial, orders: [] };
      const route = c.warpContractRoute(run);
      for (const post of route.posts) assert.ok(!c.warpContractBlocked(run, post), branch + " : poste accessible");
    }
  }
  const panel = readFileSync(new URL("../app/game/WarpEpochsPanelV165.tsx", import.meta.url), "utf8");
  assert.equal(airfield.W05_AIRFIELD_JOURNAL.branch, "W-05");
  assert.equal(greyback.WGB_GREYBACK_JOURNAL.branch, "W-GB");
  assert.equal(panel.match(/renderContracts\(W05_AIRFIELD_JOURNAL\.branch\)/g)?.length, 1);
  assert.equal(panel.match(/renderContracts\(WGB_GREYBACK_JOURNAL\.branch\)/g)?.length, 1);
});
