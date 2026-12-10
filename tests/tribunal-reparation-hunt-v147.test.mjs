import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundled = await build({ stdin: { contents: `
export * from "./app/game/systems/tribunalReparationHuntV147.ts";
export * from "./app/game/systems/honorTribunalV147.ts";
export * from "./app/game/save.ts";
export { MISSION_BY_ID } from "./app/game/data.ts";
export { evaluateMissionHonorRules } from "./app/game/honorRules.ts";
`, loader: "ts", resolveDir: root }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));
const CREATED = "2026-12-01T10:00:00.000Z";
const SENTENCED = "2026-12-05T10:00:00.000Z";
const DEPARTED = "2026-12-05T11:00:00.000Z";
const RETURNED = "2026-12-05T12:00:00.000Z";
const mission = api.MISSION_BY_ID["jungle-vey"];

function sentence(kind = "kill-defenseless-or-unworthy", initialSave = api.defaultSave(CREATED)) {
  let save = initialSave;
  const recorded = api.recordInfractionOnSaveV147(save, { kind, jurisdiction: "internal", recordedAt: SENTENCED,
    witnesses: [], traces: [{ id: "played-act", kind: "mask-recording", label: "Acte enregistré dans la scène de test", shows: "act" }] });
  save = { ...save, tribunalV147: recorded.tribunalV147 };
  for (const action of [{ type: "open-trial", infractionId: recorded.infractionId }, { type: "hear-accusation" },
    { type: "close-evidence" }, { type: "close-witnesses" }, { type: "hear-verdict" }]) {
    const played = api.applyTribunalActionToSaveV147(save, action, SENTENCED);
    assert.ok(played.result.ok, played.result.message);
    save = api.normalizeSave({ ...save, ...played.update });
  }
  return save;
}
function departure(save = sentence(), overrides = {}) {
  const missionId = overrides.missionId ?? mission.id;
  const session = { ownerSaveCreatedAt: save.createdAt, missionId,
    encounterRun: save.missionProgress[missionId].attempts, missionCompletions: save.missionProgress[missionId].completions,
    startedAt: DEPARTED, runId: "departure-lease", ...overrides };
  const before = { ...save, tribunalV147: api.bindTribunalReparationHuntV147(save.tribunalV147, session) };
  return { before, session };
}
function result(session, overrides = {}) {
  const mission = api.MISSION_BY_ID[session.missionId];
  return { missionId: session.missionId, difficultyId: "hunter", outcome: "success", score: 80, elapsedSeconds: 300,
    completedObjectiveIds: mission.objectives.map(objective => objective.id),
    honorEvents: mission.honorRules.map(rule => ({ id: `honor-rule:${rule.id}`, label: rule.label, value: rule.bonus,
      kind: rule.condition === "target-scanned-before-strike" ? "scan" : "objective" })),
    trophyQuality: "blooded", trophyClaims: [{ id: `trial-apex-${session.encounterRun}`, definitionId: mission.trophy.id,
      targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: "intact", quality: "blooded" }],
    harvestEncounterRunV112: session.encounterRun, kills: 4, scans: 3, secondWindUsed: false, completedAt: RETURNED, ...overrides };
}
function returned(fixture, overrides = {}, session = fixture.session) {
  const report = result(fixture.session, overrides);
  const progressed = api.applyMissionResult(fixture.before, report);
  return { report, progressed, save: api.settleTribunalReparationHuntV147(fixture.before, progressed, report, session) };
}
const present = save => api.applyTribunalActionToSaveV147(save, { type: "complete-reparation" },
  save.tribunalV147?.reparation?.hunt?.completedAt ?? RETURNED);

test("a recorded departure and its actual accepted return make the trial presentable, including a real scan event", () => {
  const fixture = departure();
  assert.equal(fixture.before.tribunalV147.reparation.hunt.outcome, "active");
  const { save } = returned(fixture);
  assert.equal(save.tribunalV147.reparation.hunt.outcome, "success");
  assert.ok(save.tribunalV147.freeze, "the return alone does not lift the sentence");
  assert.equal(save.missionProgress[mission.id].attempts, 1);
  assert.equal(save.missionProgress[mission.id].completions, 1);
  const completed = present(save);
  assert.ok(completed.result.ok, completed.result.message);
  assert.equal(completed.update.tribunalV147.freeze, null);
  assert.equal(present({ ...save, ...completed.update }).result.ok, false, "one presentation per trial");
});

test("counters, unbound victories and pre-sentence departures cannot establish reparation", () => {
  const save = sentence();
  assert.equal(present({ ...save, statistics: { ...save.statistics, missionsCompleted: 999 } }).result.ok, false);
  const old = departure(save, { startedAt: "2026-12-05T09:00:00.000Z" });
  assert.equal(old.before.tribunalV147.reparation.hunt, null);
  const unbound = returned({ before: save, session: departure(save).session }).save;
  assert.equal(unbound.missionProgress[mission.id].completions, 1);
  assert.equal(present(unbound).result.ok, false);
  const fresh = api.defaultSave(CREATED);
  assert.equal(api.bindTribunalReparationHuntV147(fresh.tribunalV147, departure().session), undefined);
  assert.equal("tribunalV147" in returned({ before: fresh, session: departure().session }).save, false);
});

test("owner, mission, encounter and stable departure time must all match the settled session", () => {
  const fixture = departure();
  const report = result(fixture.session), progressed = api.applyMissionResult(fixture.before, report);
  for (const change of [{ ownerSaveCreatedAt: SENTENCED }, { missionId: "ice-cryostalker" }, { encounterRun: 1 },
    { startedAt: "2026-12-05T11:01:00.000Z" }, { runId: "" }]) {
    assert.equal(api.settleTribunalReparationHuntV147(fixture.before, progressed, report, { ...fixture.session, ...change }), progressed);
  }
  for (const change of [{ harvestEncounterRunV112: undefined }, { harvestEncounterRunV112: 1 },
    { missionId: "ice-cryostalker" }, { completedAt: SENTENCED }]) {
    assert.equal(api.settleTribunalReparationHuntV147(fixture.before, progressed, { ...report, ...change }, fixture.session), progressed);
  }
  assert.equal(api.settleTribunalReparationHuntV147(fixture.before, fixture.before, report, fixture.session), fixture.before, "unapplied result");
});

test("missing, contradicted or duplicated conduct events keep the sentence even after a victory", () => {
  const fixture = departure(), complete = result(fixture.session).honorEvents;
  const requiredId = `honor-rule:${mission.honorRules.find(rule => rule.violationPenalty > 0).id}`;
  const cases = [[], complete.filter(event => event.id !== requiredId), [...complete, complete[0]],
    complete.map((event, index) => index ? event : { ...event, value: event.value + 1 }),
    [...complete, { id: "actual-breach", label: "Consigne rompue", value: -10, kind: "violation" }]];
  for (const honorEvents of cases) {
    const { save } = returned(fixture, { honorEvents });
    assert.equal(save.missionProgress[mission.id].completions, 1, "the hunt still counts as a completed hunt");
    assert.equal(save.tribunalV147.reparation.hunt.outcome, "conduct-breached");
    assert.equal(present(save).result.ok, false);
    const retry = departure(save, { startedAt: "2026-12-05T13:00:00.000Z" });
    assert.equal(retry.before.tribunalV147.reparation.hunt.encounterRun, 1);
    assert.equal(retry.before.tribunalV147.reparation.hunt.completionsAtDeparture, 1);
  }
});

test("an optional pre-strike scan bonus may be absent or missed without invalidating the return", () => {
  const fixture = departure(), complete = result(fixture.session).honorEvents;
  const bonus = mission.honorRules.find(rule => rule.condition === "target-scanned-before-strike");
  assert.equal(bonus.violationPenalty, 0);
  const required = complete.filter(event => event.id !== `honor-rule:${bonus.id}`);
  for (const honorEvents of [required,
    [...required, { id: `honor-rule:${bonus.id}`, label: bonus.label, value: -bonus.violationPenalty, kind: "violation" }]]) {
    const { save } = returned(fixture, { honorEvents });
    assert.equal(save.tribunalV147.reparation.hunt.outcome, "success");
    assert.deepEqual(save.tribunalV147.reparation.hunt.honoredRuleIds,
      mission.honorRules.filter(rule => rule.violationPenalty > 0).map(rule => rule.id));
    const imported = api.parseSaveImport(api.exportSave(save));
    assert.equal(imported.failure, null);
    assert.ok(present(imported.save).result.ok);
  }
});

test("ice Second Wind forfeits its optional bonus but keeps a presentable return across export and import", () => {
  const ice = api.MISSION_BY_ID["ice-cryostalker"];
  const priorHunt = api.applyMissionResult(api.defaultSave(CREATED), result({ missionId: mission.id, encounterRun: 0 },
    { completedAt: "2026-12-05T09:00:00.000Z" }));
  const sentenced = sentence(undefined, priorHunt);
  assert.equal(sentenced.missionProgress[ice.id].status, "available");
  const fixture = departure(sentenced, { missionId: ice.id });
  const report = result(fixture.session, { secondWindUsed: true });
  const resolutions = api.evaluateMissionHonorRules(ice, {
    completedObjectiveIds: new Set(report.completedObjectiveIds), targetScannedBeforeStrike: true,
    plasmaUsedOnRegularPrey: false, environmentalArmorBreaks: 1, duelViolated: false,
    purgeStopped: false, secondWindUsed: true,
  });
  const honorEvents = resolutions.map(resolution => ({ id: `honor-rule:${resolution.ruleId}`, label: resolution.label,
    value: resolution.value, kind: resolution.honored ? "objective" : "violation" }));
  const endurance = honorEvents.find(event => event.id === "honor-rule:no-second-wind-ice");
  assert.equal(endurance.kind, "violation");
  assert.ok(endurance.value === 0, "the authored missed bonus can emit negative zero");
  honorEvents.push({ id: "second-wind", label: "Soin d’urgence : medicomp consommé", value: 0, kind: "objective" });
  const { save } = returned(fixture, { honorEvents, secondWindUsed: true });
  assert.equal(save.missionProgress[ice.id].completions, 1);
  assert.equal(save.tribunalV147.reparation.hunt.outcome, "success");
  assert.deepEqual(save.tribunalV147.reparation.hunt.honoredRuleIds, ["study-alpha", "break-armor-cleanly"]);
  assert.ok(save.tribunalV147.freeze, "the hunter must still present the actual return");
  const imported = api.parseSaveImport(api.exportSave(save));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.tribunalV147.reparation.hunt, save.tribunalV147.reparation.hunt);
  assert.ok(present(imported.save).result.ok);
});

test("the zero-penalty exception rejects negative, malformed, unknown and contradictory events", () => {
  const fixture = departure(), report = result(fixture.session);
  const progressed = api.applyMissionResult(fixture.before, report);
  const bonus = report.honorEvents.find(event => event.id === "honor-rule:study-vey");
  const required = report.honorEvents.filter(event => event.id !== bonus.id);
  const missed = { ...bonus, value: 0, kind: "violation" };
  const invalidCases = [
    ["negative optional violation", [...required, { ...missed, value: -1 }]],
    ["negative non-violation", [...required, missed, { id: "actual-loss", label: "Faute", value: -1, kind: "objective" }]],
    ["string zero", [...required, { ...missed, value: "0" }]],
    ["non-finite value", [...required, { ...missed, value: NaN }]],
    ["wrong optional kind", [...required, { ...missed, kind: "objective" }]],
    ["unknown kind", [...required, { ...missed, kind: "missed-bonus" }]],
    ["duplicate missed bonus", [...required, missed, missed]],
    ["earned and missed together", [...required, bonus, missed]],
    ["unknown zero violation", [...required, missed, { id: "unknown-breach", label: "Faute", value: 0, kind: "violation" }]],
    ["another mission's optional rule", [...required, missed, { id: "honor-rule:no-second-wind-ice", label: "Bonus", value: 0, kind: "violation" }]],
    ["missing violation id", [...required, missed, { value: 0, kind: "violation" }]],
    ["malformed entry", [...required, missed, null]],
    ["wrong required kind", required.map(event => ({ ...event, kind: "honorable-kill" }))],
  ];
  for (const [label, honorEvents] of invalidCases) {
    const save = api.settleTribunalReparationHuntV147(fixture.before, progressed, { ...report, honorEvents }, fixture.session);
    assert.equal(save.tribunalV147.reparation.hunt.outcome, "conduct-breached", label);
    assert.equal(present(save).result.ok, false, label);
  }
});

test("breaking the local plasma obligation still blocks reparation when an optional bonus is missed", () => {
  const fixture = departure(), complete = result(fixture.session).honorEvents;
  const plasma = mission.honorRules.find(rule => rule.condition === "no-plasma-on-regular-prey");
  assert.ok(plasma.violationPenalty > 0);
  for (const value of [-plasma.violationPenalty, 0]) {
    const honorEvents = complete.map(event => event.id === "honor-rule:study-vey"
      ? { ...event, value: 0, kind: "violation" }
      : event.id === `honor-rule:${plasma.id}` ? { ...event, value, kind: "violation" } : event);
    const { save } = returned(fixture, { honorEvents });
    assert.equal(save.missionProgress[mission.id].completions, 1);
    assert.equal(save.tribunalV147.reparation.hunt.outcome, "conduct-breached");
    const imported = api.parseSaveImport(api.exportSave(save));
    assert.equal(imported.failure, null);
    assert.equal(present(imported.save).result.ok, false);
  }
});

test("missing objectives and refused successes cannot manufacture a tribunal receipt", () => {
  const fixture = departure();
  for (const changes of [{ completedObjectiveIds: [] }, { trophyQuality: null, trophyClaims: [] }]) {
    const { save } = returned(fixture, changes);
    assert.equal(save.missionProgress[mission.id].attempts, 0);
    assert.equal(save.tribunalV147.reparation.hunt.outcome, "active");
    assert.equal(present(save).result.ok, false);
  }
});

test("failure and retreat allow a real new attempt without an extra penalty", () => {
  for (const outcome of ["failed", "abandoned"]) {
    const fixture = departure();
    const { save } = returned(fixture, { outcome, trophyClaims: [], trophyQuality: null });
    assert.equal(save.tribunalV147.reparation.hunt.outcome, outcome);
    assert.equal(save.missionProgress[mission.id].attempts, 1);
    assert.equal(save.missionProgress[mission.id].completions, 0);
    assert.equal(save.tribunalV147.verdicts.length, 1);
    assert.equal(present(save).result.ok, false);
    const retry = departure(save, { startedAt: "2026-12-05T13:00:00.000Z" });
    const accepted = returned(retry, { completedAt: "2026-12-05T14:00:00.000Z" }).save;
    assert.ok(present(accepted).result.ok);
  }
});

test("a suspended hunt survives real export/import and a renewed session lease", () => {
  const fixture = departure();
  const imported = api.parseSaveImport(api.exportSave(fixture.before));
  assert.equal(imported.failure, null);
  const resumed = { ...fixture, before: imported.save };
  const { save } = returned(resumed, {}, { ...fixture.session, runId: "renewed-lease" });
  assert.equal(save.tribunalV147.reparation.hunt.startedAt, DEPARTED);
  assert.equal(save.tribunalV147.reparation.hunt.settledRunId, "renewed-lease");
  assert.ok(present(api.parseSaveImport(api.exportSave(save)).save).result.ok);
});

test("a successful return is not consumed by another departure or a duplicate result", () => {
  const fixture = departure(), { save, report } = returned(fixture);
  const next = departure(save, { startedAt: "2026-12-05T13:00:00.000Z" });
  assert.equal(next.before.tribunalV147, save.tribunalV147);
  assert.equal(api.settleTribunalReparationHuntV147(save, save, report, fixture.session), save);
  const afterOtherHunt = api.applyMissionResult(save, result(next.session, { completedAt: "2026-12-05T14:00:00.000Z" }));
  assert.equal(afterOtherHunt.missionProgress[mission.id].completions, 2);
  assert.ok(present(afterOtherHunt).result.ok, "an earned trial can be presented after a later hunt");
});

test("a discarded arrival can rebind the same encounter to its new actual departure", () => {
  const fixture = departure();
  const retry = departure(fixture.before, { startedAt: "2026-12-05T11:30:00.000Z", runId: "new-arrival" });
  assert.equal(retry.before.tribunalV147.reparation.hunt.encounterRun, 0);
  assert.equal(retry.before.tribunalV147.reparation.hunt.startedAt, retry.session.startedAt);
  const report = result(retry.session), progressed = api.applyMissionResult(retry.before, report);
  assert.equal(api.settleTribunalReparationHuntV147(retry.before, progressed, report, fixture.session), progressed, "discarded arrival cannot settle its replacement");
  assert.ok(present(returned(retry).save).result.ok);
});

test("v1 pending sentences migrate without inventing conduct; completed sentences stay completed", () => {
  const legacy = sentence();
  legacy.tribunalV147.version = 1;
  delete legacy.tribunalV147.reparation.hunt;
  delete legacy.tribunalV147.reparation.orderedAt;
  legacy.statistics.missionsCompleted = 99;
  const imported = api.parseSaveImport(JSON.stringify(legacy));
  assert.equal(imported.failure, null);
  assert.equal(imported.save.tribunalV147.version, api.HONOR_TRIBUNAL_VERSION_V147);
  assert.equal(imported.save.tribunalV147.reparation.hunt, null);
  assert.ok(imported.save.tribunalV147.freeze);
  assert.equal(present(imported.save).result.ok, false);
  const completed = { ...legacy, tribunalV147: { ...legacy.tribunalV147, reparation: null, freeze: null } };
  const preserved = api.parseSaveImport(JSON.stringify(completed));
  assert.equal(preserved.failure, null);
  assert.equal(preserved.save.tribunalV147.freeze, null);
  assert.deepEqual(preserved.save.tribunalV147.verdicts, legacy.tribunalV147.verdicts);
});

test("v2 imports refuse impossible receipts and damaged sentences instead of erasing the penalty", () => {
  const { save } = returned(departure());
  for (const key of ["kind", "verdictId", "missionsCompletedAtSentence", "orderedAt", "hunt"]) {
    const damaged = structuredClone(save);
    delete damaged.tribunalV147.reparation[key];
    assert.equal(api.parseSaveImport(JSON.stringify(damaged)).failure, "invalid-save", key);
  }
  for (const mutate of [s => s.tribunalV147.reparation.hunt.encounterRun = 99,
    s => s.tribunalV147.reparation.hunt.ownerCreatedAt = SENTENCED,
    s => s.tribunalV147.reparation.hunt.completionsAtDeparture = 1,
    s => s.tribunalV147.reparation.hunt.honoredRuleIds = [],
    s => s.tribunalV147.reparation.hunt.honoredRuleIds = ["study-vey"],
    s => s.tribunalV147.reparation.hunt.honoredRuleIds.push("study-vey"),
    s => s.tribunalV147.reparation.hunt.honoredRuleIds.push("unknown-rule"),
    s => s.tribunalV147.reparation.hunt.startedAt = SENTENCED.replace("10:", "09:"),
    s => s.missionProgress[mission.id].completions = 0]) {
    const damaged = structuredClone(save); mutate(damaged);
    assert.equal(api.parseSaveImport(JSON.stringify(damaged)).failure, "invalid-save");
    assert.equal(present(damaged).result.ok, false);
  }
  const future = structuredClone(save); future.tribunalV147.version = api.HONOR_TRIBUNAL_VERSION_V147 + 1;
  assert.equal(api.parseSaveImport(JSON.stringify(future)).failure, "future-version");
  assert.ok(save.tribunalV147.freeze);
});

test("a surrendered exile earns its one return only through the new imposed hunt", () => {
  const exiled = sentence("kill-pregnant-or-child");
  assert.equal(departure(exiled).before.tribunalV147.reparation, null);
  const surrender = api.applyTribunalActionToSaveV147(exiled, { type: "surrender" }, DEPARTED);
  const awaiting = { ...exiled, ...surrender.update };
  assert.equal(present(awaiting).result.ok, false);
  const { save } = returned(departure(awaiting));
  const completed = present(save);
  assert.ok(completed.result.ok);
  assert.equal(completed.update.tribunalV147.secondChanceUsed, true);
  assert.equal(completed.update.tribunalV147.exile, null);
  assert.equal(completed.update.justice.declaration, exiled.tribunalV147.exile.previousDeclaration);
});
