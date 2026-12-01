import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const E = homeworldSceneSsrV78().load("app/game/systems/endgameV213.ts");
const ctx = extra => ({ owner: "2026-01-01T00:00:00.000Z", clanLeader: true, reserveCeded: true, longMemory: false, successor: false, ...extra });

test("V218 : la réserve ne reçoit que des proies de mondes réellement chassés", () => {
  const refused = E.actEndgameV213(null, { type: "capture-start", captive: "cryostalker" }, ctx({ huntedOrigins: ["Oseris-IV"] }));
  assert.equal(refused.ok, false);
  assert.match(refused.reason ?? refused.message ?? "", /Nivalis-K/);
  const okRun = E.actEndgameV213(null, { type: "capture-start", captive: "cryostalker" }, ctx({ huntedOrigins: ["Nivalis-K"] }));
  assert.equal(okRun.ok, true);
  assert.equal(E.captiveAvailableV218("mercenary", { huntedOrigins: ["Terre"] }), true);
  assert.equal(E.captiveAvailableV218("mercenary", {}), true, "ancien appel sans restriction");
});
