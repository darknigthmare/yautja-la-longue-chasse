import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/systems/clanWarAssaultArtV234';",
  "export * from './app/game/systems/clanWarOperationsV115';",
  "export * from './app/game/systems/clanWarBibleV6';",
].join("\n"), resolveDir: process.cwd() }, bundle: true, write: false,
format: "esm", platform: "node", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

test("an unavailable strike preserves the same masked identity and authored facing", () => {
  for (const id of ["W3-U07", "W3-U14"]) for (const facing of ["left", "right"]) {
    const idle = api.clanWarAssaultArtV234(id, facing, "idle");
    const strike = api.clanWarAssaultArtV234(id, facing, "attack");
    assert(idle, `${id} ${facing} idle`);
    assert.equal(strike.src, idle.src);
    assert.equal(strike.motion, "idle");
    assert.equal(strike.unitId, id);
    assert.equal(strike.facing, facing);
    assert.notEqual(strike.src, api.clanWarAssaultArtV234(id, facing === "left" ? "right" : "left", "idle").src);
  }
  assert.equal(api.clanWarAssaultArtV234("UNKNOWN", "right", "attack"), null);
});

test("lancer and plasma sprites are reachable through the real assault roster and paid recruitment", () => {
  const rules = api.DEFAULT_WAR_RULES_V6;
  const initial = api.createWarOperationsV115(rules);
  assert(initial.teams.some(team => team.unitId === "W3-U07"));
  assert(!initial.teams.some(team => team.unitId === "W3-U14"));
  const source = rules.units.find(unit => unit.id === "W3-U14");
  const recruitment = api.queueWarRecruitmentV115(initial, "W3-U14", 1000, rules);
  assert.equal(recruitment.accepted, true, recruitment.message);
  assert.equal(recruitment.state.rav, initial.rav - source.recruitmentRav);
  const dueAt = recruitment.state.pendingRecruits[0].dueAt;
  assert.equal(api.settleWarRecruitmentsV115(recruitment.state, dueAt - 1, rules).accepted, false);
  const arrived = api.settleWarRecruitmentsV115(recruitment.state, dueAt, rules);
  assert.equal(arrived.accepted, true, arrived.message);
  const team = arrived.state.teams.find(unit => unit.unitId === "W3-U14");
  assert(team);
  const target = rules.territories.find(site => site.id !== initial.baseId &&
    api.warMissionEligibleV115(arrived.state, rules, site.id, [team.id]) === null);
  assert(target);
  const operation = api.beginWarOperationV115(arrived.state, "assault", target.id, [team.id], rules, dueAt);
  assert.equal(operation.accepted, true, operation.message);
  let state = operation.state;
  const cost = Math.max(8, Math.min(72, source.commandPoints * 8));
  for (let n = 0; state.active.assault.ap < cost && n < 8; n++) state = api.stepAssaultV115(state, rules).state;
  const deployment = api.deployAssaultUnitV115(state, team.id, rules);
  assert.equal(deployment.accepted, true, deployment.message);
  assert(deployment.state.active.assault.actors.some(actor => actor.unitId === "W3-U14" && actor.teamId === team.id));
});
