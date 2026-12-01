import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const E = homeworldSceneSsrV78().load("app/game/systems/endgameV213.ts");
const owner = "2026-01-01T00:00:00.000Z";
const ctx = completions => ({ owner, clanLeader: true, reserveCeded: true, longMemory: false, successor: false, huntCompletions: completions });

test("V221 : une prise vivante par chasse planétaire réussie, puis lâcher dans la réserve", () => {
  let r = E.actEndgameV213(null, { type: "hunt-capture", missionId: "swamp-hydra" }, ctx({ "swamp-hydra": 0 }));
  assert.equal(r.ok, false);
  r = E.actEndgameV213(null, { type: "hunt-capture", missionId: "swamp-hydra" }, ctx({ "swamp-hydra": 1 }));
  assert.equal(r.ok, true);
  assert.deepEqual(r.state.hold, ["mire-hydra-young"]);
  assert.equal(E.actEndgameV213(r.state, { type: "hunt-capture", missionId: "swamp-hydra" }, ctx({ "swamp-hydra": 1 })).ok, false, "une seule par réussite");
  const rel = E.actEndgameV213(r.state, { type: "release", captive: "mire-hydra-young" }, ctx({ "swamp-hydra": 1 }));
  assert.deepEqual(rel.state.reserve, ["mire-hydra-young"]);
  assert.ok(E.normalizeEndgameV213(JSON.parse(JSON.stringify(rel.state)), owner));
  assert.equal(E.normalizeEndgameV213({ ...rel.state, huntCaptures: { inconnue: 1 } }, owner), undefined);
  for (const id of Object.values(E.HUNT_CAPTIVES_V221)) assert.ok(id in E.RESERVE_CAPTIVES_V213);
});
