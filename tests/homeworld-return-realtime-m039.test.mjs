import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

/**
 * R2-M039 « Revenir chez les siens » played in real time (2026-12-06): the quay,
 * the workshop, the relay and the witness as a hunt-engine level; its result is
 * written as the SAME actions the dock buttons write (`actHomeworldReturnM039`).
 */
const bundle = await build({
  stdin: {
    contents: "export * from './app/game/systems/homeworldReturnRealtimeM039'; export * from './app/game/systems/homeworldReturnM039';",
    resolveDir: process.cwd(), loader: "ts",
  },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const CREATED = "2026-11-30T08:00:00.000Z";
const saveFixture = () => ({
  createdAt: CREATED, profile: { rankId: "blooded" }, prologue: null,
  missionProgress: { "jungle-vey": { status: "completed", completions: 1 } },
});
const stateAt = (phase) => ({ version: 1, ownerCreatedAt: CREATED, huntIds: ["jungle-vey"], phase });
const ids = (bundle, ...kinds) => bundle.mission.objectives.filter((o) => kinds.includes(o.kind)).map((o) => o.id);
const result = (outcome, completedObjectiveIds = [], honorEvents = []) => ({ outcome, completedObjectiveIds, honorEvents, elapsedSeconds: 90 });

test("the return level validates in the hunt runtime, is stable and keeps quay/workshop/relay/witness", () => {
  const level = api.createHomeworldReturnActionM039V1(["Vey"]);
  assert.deepEqual(level.errors, []);
  assert.equal(api.createHomeworldReturnActionM039V1(["Vey"]), level);
  const kinds = level.mission.objectives.map((o) => o.kind);
  assert.deepEqual(kinds, ["scan", "boss", "extract"]);
  assert.equal(level.mission.objectives.find((o) => o.kind === "scan").targetCount, api.HOMEWORLD_RETURN_REALTIME_DATA_M039.stations.length);
  assert.match(level.briefing.text, /Vey/, "residents comment the hunts actually made");
  assert.ok(level.mission.honorRules.every((rule) => rule.bonus === 0 && rule.violationPenalty === 0));
});

test("only a lived-through full run commissions the relay", () => {
  const level = api.createHomeworldReturnActionM039V1(["Vey"]);
  const all = ids(level, "scan", "boss", "extract");
  assert.equal(api.homeworldReturnActionOutcomeM039V1(result("success", all)).outcome, "commissioned");
  assert.equal(api.homeworldReturnActionOutcomeM039V1(result("abandoned", ids(level, "scan"))).outcome, "interrupted");
  assert.equal(api.homeworldReturnActionOutcomeM039V1(result("failure", all)).outcome, "interrupted");
  assert.equal(api.homeworldReturnActionOutcomeM039V1(null).outcome, "interrupted");
});

test("a commissioned receipt replays the remaining dock actions through the button reducer", () => {
  for (const phase of ["assigned", "part-ready", "mounted"]) {
    assert.equal(api.homeworldReturnActionOfferedM039V1(stateAt(phase), CREATED), true, phase);
    const out = api.settleHomeworldReturnActionM039V1(stateAt(phase), saveFixture(), { outcome: "commissioned" });
    assert.equal(out.state.phase, "commissioned", phase);
    assert.deepEqual(api.normalizeHomeworldReturnM039(JSON.parse(JSON.stringify(out.state))), out.state);
    const expected = ["receive-part", "mount", "test"].slice(["assigned", "part-ready", "mounted"].indexOf(phase));
    assert.deepEqual(out.actions, expected);
  }
  // The link choice stays at the dock officer (classic button).
  assert.equal(api.homeworldReturnActionOfferedM039V1(stateAt("commissioned"), CREATED), false);
});

test("an interrupted run or a foreign / missing state writes nothing", () => {
  assert.equal(api.settleHomeworldReturnActionM039V1(stateAt("assigned"), saveFixture(), { outcome: "interrupted" }).state, undefined);
  assert.equal(api.settleHomeworldReturnActionM039V1(undefined, saveFixture(), { outcome: "commissioned" }).state, undefined);
  assert.equal(api.settleHomeworldReturnActionM039V1(stateAt("commissioned"), saveFixture(), { outcome: "commissioned" }).state, undefined);
  const foreign = { ...stateAt("assigned"), ownerCreatedAt: "2025-01-01T00:00:00.000Z" };
  assert.equal(api.homeworldReturnActionOfferedM039V1(foreign, CREATED), false);
  assert.equal(api.settleHomeworldReturnActionM039V1(foreign, saveFixture(), { outcome: "commissioned" }).state, undefined);
  assert.equal(api.homeworldReturnActionOfferedM039V1(undefined, CREATED), false);
});
