import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { actAtPlayerAnchorage, hasPlayerAnchorageRank, openPlayerAnchorage } = qa.load("app/game/systems/playerAnchorage.ts");
const { defaultSave, exportSave, parseSaveImport } = qa.load("app/game/save.ts");

test("the private anchorage unlocks at Elite and requires all three service checks and a physical dock return", () => {
  const save = defaultSave("2026-11-29T10:00:00.000Z");
  assert.equal(hasPlayerAnchorageRank(save), false);
  save.profile.rankId = "elite";
  assert.equal(hasPlayerAnchorageRank(save), true);

  let visit = openPlayerAnchorage();
  assert.equal(actAtPlayerAnchorage(visit, { type: "commission" }), null);
  for (const post of ["forge", "gallery", "kennel"]) {
    visit = actAtPlayerAnchorage(visit, { type: "walk", direction: 1 });
    assert.equal(visit.position, post);
    visit = actAtPlayerAnchorage(visit, { type: "test" });
    assert.equal(actAtPlayerAnchorage(visit, { type: "test" }), null);
  }
  assert.equal(actAtPlayerAnchorage(visit, { type: "commission" }), null);
  const replay = parseSaveImport(exportSave({ ...save, playerAnchorage: visit }));
  assert.equal(replay.failure, null);
  assert.deepEqual(replay.save.playerAnchorage, visit);
  for (let step = 0; step < 3; step++) visit = actAtPlayerAnchorage(visit, { type: "walk", direction: -1 });
  const commissioned = actAtPlayerAnchorage(visit, { type: "commission" });
  assert.equal(commissioned.commissioned, true);
  assert.equal(actAtPlayerAnchorage(commissioned, { type: "commission" }), null);
});
