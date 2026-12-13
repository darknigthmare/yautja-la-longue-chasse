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
const { applyMissionResult, applyTribunalActionToSaveV147, defaultSave, MISSION_BY_ID } =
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

test("Hunt evidence requires the worn mask and deduplicates only the same target in the same report", () => {
  const save = defaultSave(owner);
  const violation = id => ({ id: "infraction:kill-defenseless-or-unworthy:" + id, label: "Code rompu", value: -15, kind: "violation" });
  const [a,b] = [violation("colonist-a"), violation("colonist-b")];
  const bare = { ...save, appearance: {...save.appearance, biomaskId:null} };
  assert.equal(applyMissionResult(bare, huntResult([a])).tribunalV147 ?? null, null);
  const first = applyMissionResult(save, huntResult([a,a,b]));
  const cases = first.tribunalV147.infractions;
  assert.equal(cases.length, 2);
  assert.deepEqual(cases[0].source, {owner:"hunt-v1",missionId:mission.id,target:"colonist-a"});
  assert.deepEqual(cases[1].source, {owner:"hunt-v1",missionId:mission.id,target:"colonist-b"});
  const later = applyMissionResult(first, {...huntResult([a]), completedAt:"2026-12-05T11:00:00.000Z"});
  assert.equal(later.tribunalV147.infractions.length, 3);
});

test("each infraction retains the sensor state at the instant of the act across a native resume", async () => {
  const { biomaskHuntRuntimeV1: r, createBiomaskHuntFixtureV1: fixture } =
    await import("./helpers/biomask-hunt-runtime-v1.mjs");
  const f = fixture();
  const infraction = id => {
    const actor = r.makeEnemy(id, "rifle-soldier", mission.id, 500, f.state.world.width, 8, 8, 70, 1, 1);
    actor.surrendered = true;
    f.state.enemies.push(actor);
    r.damageEnemy(f.state, f.mission, actor, actor.health, "melee");
  };
  assert.equal(f.state.player.maskOn, true);
  infraction("witnessed");
  assert.equal(f.command("remove"), true);
  f.advance(.5);
  assert.equal(r.hunterBiomaskWornV1(f.state.player), true);
  assert.equal(f.state.player.maskOn, false, "disconnect precedes physical removal");
  infraction("offline");
  f.advance(1.5);
  assert.equal(f.command("equip"), true);
  f.advance(1.15);
  f.advance(.3);
  assert.equal(f.state.player.maskOn, true);

  const snapshot = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, "resume"), 0);
  assert(snapshot);
  const json = JSON.stringify(snapshot);
  for (const decode of [r.decodeStoredCheckpoint, r.decodeCaptureCheckpoint]) {
    const decoded = decode(json);
    assert(decoded);
    const events = Array.from(decoded.checkpoint.honorEvents);
    assert.deepEqual(events.map(e => e.maskRecordingV147), [true, false]);
    assert(events.every(e => e.kind === "violation" && e.value < 0));
    assert.equal(events[0].value, events[1].value, "evidence must not affect the penalty");
    const legacy = JSON.parse(json);
    for (const event of legacy.checkpoint.honorEvents) delete event.maskRecordingV147;
    legacy.checksum = r.activeHuntSnapshotChecksum(JSON.stringify(legacy.checkpoint));
    assert(decode(JSON.stringify(legacy)));
    for (const edit of [{ maskRecordingV147: "false" }, { maskRecordingV147: null },
                        { kind: "scan" }, { id: "kill-armed" }, { value: "invalid" }, { label: 3 }]) {
      const bad = JSON.parse(json);
      Object.assign(bad.checkpoint.honorEvents[0], edit);
      bad.checksum = r.activeHuntSnapshotChecksum(JSON.stringify(bad.checkpoint));
      assert.equal(decode(JSON.stringify(bad)), null);
    }
  }
  const resumed = r.restoreCheckpoint(fixture().state, r.decodeStoredCheckpoint(json).checkpoint, "resume");
  const report = JSON.parse(JSON.stringify(r.resultFor(resumed, f.mission, "hunter", "failed")));
  const save = defaultSave(owner);
  for (const biomaskId of [save.appearance.biomaskId, null]) {
    const current = { ...save, appearance: { ...save.appearance, biomaskId } };
    const after = applyMissionResult(current, { ...report, completedAt });
    assert.deepEqual(after.tribunalV147?.infractions.map(i => i.source.target), ["witnessed"]);
  }
  const malformed = { ...report.honorEvents[0], maskRecordingV147: "true" };
  assert.equal(applyMissionResult(save, huntResult([malformed])).tribunalV147 ?? null, null);
});

test("SYS06 · a real hunt report exposes two independent local relays without copying knowledge", () => {
  const report = huntResult(["a", "b"].map(target => ({
    id: "infraction:kill-defenseless-or-unworthy:" + target, kind: "violation",
    label: "Code rompu", value: -15, maskRecordingV147: true,
  })));
  const save = applyMissionResult(defaultSave(owner), report);
  const [a, b] = save.tribunalV147.infractions;
  const step = (s, action) => {
    const { result, update } = applyTribunalActionToSaveV147(s, action, completedAt);
    assert.equal(result.ok, true, result.message);
    return { ...s, ...update };
  };
  const stopped = step(save, { type: "destroy-relay", infractionId: a.id, revision: 0 });
  const sent = step(stopped, { type: "transmit-trace", infractionId: b.id, judge: "clan-elder",
    traceId: b.traces[0].id, revision: 1 });
  assert.equal(sent.tribunalV147.relay.events[1].source.target, "b");
  assert.equal(sent.profile.honor, save.profile.honor);
  assert.equal(sent.tribunalV147.trial, null);
  assert.equal(applyTribunalActionToSaveV147(sent, {
    type: "open-received-trial", infractionId: a.id, receipt: 2,
  }, completedAt).result.ok, false);
});
