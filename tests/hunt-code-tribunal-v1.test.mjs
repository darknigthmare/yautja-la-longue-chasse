import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const output = await build({
  stdin: {
    contents: 'export * from "./app/game/save"; export { MISSION_BY_ID } from "./app/game/data";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
});
const { applyMissionResult, defaultSave, MISSION_BY_ID } =
  await import("data:text/javascript;base64," + Buffer.from(output.outputFiles[0].text).toString("base64"));

const owner = "2026-12-05T10:00:00.000Z";
const completedAt = "2026-12-05T10:30:00.000Z";
const mission = MISSION_BY_ID["jungle-vey"];

function huntResult(honorEvents) {
  return {
    missionId: mission.id, difficultyId: "hunter", outcome: "failed", completedAt,
    score: 10, elapsedSeconds: 120, kills: 1, scans: 0, discoveredEnemyIds: [],
    completedObjectiveIds: [], honorEvents, trophyQuality: null, trophyClaims: [],
  };
}

test("a defenceless human killed in a hunt is entered in the clan tribunal with the mask recording", () => {
  // Arrange
  const save = defaultSave(owner);
  const violation = { id: "infraction:kill-defenseless-or-unworthy:colonist-a", label: "Code rompu", value: -15, kind: "violation" };

  // Act
  const after = applyMissionResult(save, huntResult([violation]));

  // Assert
  const infractions = after.tribunalV147?.infractions ?? [];
  assert.equal(infractions.length, 1);
  assert.equal(infractions[0].kind, "kill-defenseless-or-unworthy");
  assert.equal(infractions[0].jurisdiction, "internal");
  assert.equal(infractions[0].recordedAt, completedAt);
  assert.equal(infractions[0].verdictId, null);
  assert.deepEqual(infractions[0].traces.map(trace => [trace.kind, trace.shows]), [["mask-recording", "act"]]);
});

test("each defenceless kill is a separate case, and a hunt without one leaves the tribunal untouched", () => {
  // Arrange
  const save = defaultSave(owner);
  const events = ["colonist-a", "colonist-b"].map(id => ({
    id: `infraction:kill-defenseless-or-unworthy:${id}`, label: "Code rompu", value: -15, kind: "violation",
  }));

  // Act
  const twoKills = applyMissionResult(save, huntResult(events));
  const clean = applyMissionResult(save, huntResult([{ id: "kill:armed", label: "Proie armée", value: 5, kind: "bonus" }]));

  // Assert
  assert.equal(twoKills.tribunalV147.infractions.length, 2);
  assert.equal(clean.tribunalV147 ?? null, save.tribunalV147 ?? null);
});
