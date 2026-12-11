import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({
  stdin: { contents: `export * from './app/game/save.ts';
    export * from './app/game/systems/honorTribunalV147.ts';
    export { settleTribunalReparationHuntV147 } from './app/game/systems/tribunalReparationHuntV147.ts';
    export { bindTribunalReparationDepartureV147 } from './app/game/systems/tribunalReparationSaveV147.ts';
    export { createPlanetArrival } from './app/game/systems/planetArrival.ts';
    export { MISSION_BY_ID } from './app/game/data.ts';`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const OWNER = "2026-01-01T00:00:00.000Z";
const moment = Date.now();
const SENTENCE = new Date(moment - 120_000).toISOString();
const RETURN = new Date(moment - 60_000).toISOString();
const PRESENT = new Date(moment - 30_000).toISOString();
const missionId = "jungle-vey";

function sentence(save = api.defaultSave(OWNER), kind = "kill-defenseless-or-unworthy", at = SENTENCE) {
  let state = { ...save, profile: { ...save.profile, honor: 3000, rankId: "elder", acquiredRankIdV166: "elder" } };
  const record = api.recordInfractionOnSaveV147(state, {
    kind, jurisdiction: "internal", recordedAt: at, witnesses: [],
    traces: [{ id: "record-" + (state.tribunalV147?.nextId ?? 0), kind: "mask-recording", label: "Le geste enregistré", shows: "act" }],
  });
  assert.ok(record);
  state.tribunalV147 = record.tribunalV147;
  const actions = [
    { type: "open-trial", infractionId: record.infractionId }, { type: "hear-accusation" },
    { type: "close-evidence" }, { type: "close-witnesses" }, { type: "hear-verdict" },
  ];
  for (const action of actions) {
    const result = api.applyTribunalActionToSaveV147(state, action, at);
    assert.ok(result.result.ok, result.result.message);
    state = { ...state, ...result.update, updatedAt: at };
  }
  return departure(state).save;
}

function departure(save, startedAt = new Date(moment - 90_000).toISOString()) {
  const arrival = { ownerCreatedAt: save.createdAt, missionId, runId: "tribunal-test-departure",
    encounterRun: save.missionProgress[missionId].attempts };
  const run = { ownerCreatedAt: save.createdAt, runId: arrival.runId, startedAt };
  const tribunalV147 = api.bindTribunalReparationDepartureV147(save, arrival, run);
  return { save: { ...save, tribunalV147 }, arrival, run };
}

function report(save, overrides = {}) {
  const mission = api.MISSION_BY_ID[missionId];
  return {
    missionId, difficultyId: "hunter", outcome: "success", score: 80, elapsedSeconds: 60,
    completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === "extract").map(item => item.id),
    honorEvents: mission.honorRules.map(rule => ({ id: "honor-rule:" + rule.id, label: rule.label,
      kind: rule.condition === "target-scanned-before-strike" ? "scan" : "objective", value: rule.bonus })),
    trophyQuality: "blooded", trophyClaims: [{ id: "apex:" + save.missionProgress[missionId].attempts,
      definitionId: mission.trophy.id, targetName: mission.targetName, targetKind: mission.targetKind,
      partId: mission.trophy.partId, condition: "intact", quality: "blooded" }],
    kills: 1, scans: 1, secondWindUsed: false, completedAt: RETURN,
    harvestEncounterRunV112: save.missionProgress[missionId].attempts,
    ...overrides,
  };
}

function disk(seed) {
  const values = new Map(seed ? [[api.SAVE_STORAGE_KEY, JSON.stringify(seed)]] : []);
  let blocked = false;
  return {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) { if (blocked && key === api.SAVE_STORAGE_KEY) throw Error("quota"); values.set(key, value); },
    removeItem: key => values.delete(key), block: value => { blocked = value; },
  };
}
const proof = save => save.tribunalV147.reparation?.hunt?.outcome === "success" ? save.tribunalV147.reparation.hunt : undefined;
function settled(save, result) {
  const hunt = save.tribunalV147?.reparation?.hunt;
  const progressed = api.applyMissionResult(save, result);
  return api.settleTribunalReparationHuntV147(save, progressed, result, {
    ownerSaveCreatedAt: save.createdAt, missionId: result.missionId,
    encounterRun: hunt?.encounterRun ?? save.missionProgress[result.missionId].attempts,
    startedAt: hunt?.startedAt ?? SENTENCE, runId: "tribunal-test-return",
  });
}
const present = save => api.applyTribunalActionToSaveV147(save, { type: "complete-reparation" }, PRESENT);

function readyForVerdict(save, kind = "leave-tech-or-fallen", shows = "act") {
  const recorded = api.recordInfractionOnSaveV147(save, {
    kind, jurisdiction: "internal", recordedAt: PRESENT, witnesses: [],
    traces: [{ id: "hearing-" + save.tribunalV147.nextId, kind: "mask-recording", label: "Trace examinée", shows }],
  });
  assert.ok(recorded);
  let state = { ...save, tribunalV147: recorded.tribunalV147 };
  for (const action of [{ type: "open-trial", infractionId: recorded.infractionId },
    { type: "hear-accusation" }, { type: "close-evidence" }, { type: "close-witnesses" }]) {
    const played = api.applyTribunalActionToSaveV147(state, action, PRESENT);
    assert.ok(played.result.ok, played.result.message);
    state = { ...state, ...played.update, updatedAt: PRESENT };
  }
  return state;
}

function hearVerdict(save) {
  const played = api.applyTribunalActionToSaveV147(save, { type: "hear-verdict" }, PRESENT);
  assert.ok(played.result.ok, played.result.message);
  return { ...save, ...played.update, updatedAt: PRESENT };
}

test("only a newly settled successful hunt supplies a receipt, with no automatic release or extra reward", () => {
  const before = sentence(), result = report(before), after = settled(before, result);
  assert.equal(proof(before), undefined);
  assert.deepEqual(proof(after), {
    ownerCreatedAt: OWNER, missionId, encounterRun: 0, completionsAtDeparture: 0,
    startedAt: before.tribunalV147.reparation.hunt.startedAt, outcome: "success", completedAt: RETURN,
    settledRunId: "tribunal-test-return", honoredRuleIds: api.MISSION_BY_ID[missionId].honorRules.map(rule => rule.id),
  });
  assert.deepEqual(after.tribunalV147.freeze, before.tribunalV147.freeze);
  const ordinary = api.applyMissionResult({ ...before, tribunalV147: undefined }, result);
  assert.equal(after.profile.honor, ordinary.profile.honor, "the receipt does not pay additional honour");
  const repeated = settled(after, result);
  assert.deepEqual(repeated.statistics, after.statistics);
  assert.deepEqual(repeated.tribunalV147, after.tribunalV147);
  const done = present(after);
  assert.ok(done.result.ok, done.result.message);
  assert.equal(done.update.tribunalV147.freeze, null);
  assert.equal(done.update.profile.honor, after.profile.honor);
  assert.equal(present({ ...after, ...done.update }).result.ok, false);
});

for (const [label, mutate] of [
  ["failed hunt", r => { r.outcome = "failed"; }],
  ["abandoned hunt", r => { r.outcome = "abandoned"; }],
  ["missing extraction", r => { r.completedObjectiveIds = []; }],
  ["old aggregate result", r => { delete r.harvestEncounterRunV112; }],
  ["previous return", r => { r.completedAt = SENTENCE; }],
  ["invalid return date", r => { r.completedAt = "not-a-date"; }],
  ["missing promises", r => { r.honorEvents = []; }],
  ["one missing promise", r => { r.honorEvents = r.honorEvents.filter(event => event.id !== "honor-rule:" + api.MISSION_BY_ID[missionId].honorRules.find(rule => rule.violationPenalty > 0).id); }],
  ["duplicated promise", r => { r.honorEvents.push({ ...r.honorEvents[0] }); }],
  ["broken promise despite positive total", r => { r.honorEvents.push({ id: "bad-act", label: "Code rompu", value: -1, kind: "violation" }); }],
]) test(`reparation refuses ${label} without turning a counter into proof`, () => {
  const before = sentence(), r = report(before); mutate(r);
  const after = settled(before, r);
  assert.equal(proof(after), undefined);
  assert.equal(present(after).result.ok, false);
});

test("a failed write keeps the pending trial; retry, reload and export preserve one hunt receipt", () => {
  const storage = disk(sentence()), initial = api.loadSave(storage);
  const request = settled(initial, report(initial));
  const bytes = storage.getItem(api.SAVE_STORAGE_KEY);
  storage.block(true);
  const failed = api.writeSaveWithStatus(request, storage);
  assert.equal(failed.failure, "write-failed");
  assert.equal(storage.getItem(api.SAVE_STORAGE_KEY), bytes);
  storage.block(false);
  const committed = api.writeSaveWithStatus(failed.save, storage);
  assert.ok(committed.persisted, committed.failure);
  const loaded = api.loadSave(storage);
  assert.deepEqual(proof(loaded), proof(request));
  const imported = api.parseSaveImport(api.exportSave(loaded));
  assert.equal(imported.failure, null);
  assert.deepEqual(proof(imported.save), proof(loaded));
  assert.equal(api.writeSaveWithStatus(loaded, storage).persisted, true);
});

test("stale writes cannot erase or replace a stored return, nor invent a return by increasing a counter", () => {
  const storage = disk(sentence()), initial = api.loadSave(storage);
  const request = settled(initial, report(initial));
  const committed = api.writeSaveWithStatus(request, storage);
  assert.ok(committed.persisted, committed.failure);
  for (const mutation of [
    s => { s.tribunalV147.reparation.hunt = null; },
    s => { s.tribunalV147.reparation.hunt.completedAt = PRESENT; },
  ]) {
    const stale = structuredClone(committed.save); mutation(stale);
    // Re-observe the current disk, as an independent reader would; protection
    // must not depend solely on the module's last-read cache.
    api.loadSave(storage);
    const result = api.writeSaveWithStatus(stale, storage);
    assert.equal(result.failure, "save-conflict");
  }
  const otherDisk = disk(initial); api.loadSave(otherDisk);
  const counterOnly = { ...initial, statistics: { ...initial.statistics, missionsCompleted: 999 }, tribunalV147: request.tribunalV147 };
  assert.equal(api.writeSaveWithStatus(counterOnly, otherDisk).failure, "invalid-save");
});

test("a sanction cannot disappear before its hunt and a finished reparation cannot be resurrected", () => {
  const storage = disk(sentence()), initial = api.loadSave(storage);
  const erased = structuredClone(initial); erased.tribunalV147.reparation = null; erased.tribunalV147.freeze = null;
  assert.equal(api.writeSaveWithStatus(erased, storage).failure, "save-conflict");
  const earned = api.writeSaveWithStatus(settled(initial, report(initial)), storage);
  assert.ok(earned.persisted, earned.failure);
  const done = present(earned.save);
  assert.ok(done.result.ok);
  const final = api.writeSaveWithStatus({ ...earned.save, ...done.update }, storage);
  assert.ok(final.persisted, final.failure);
  api.loadSave(storage);
  assert.equal(api.writeSaveWithStatus(earned.save, storage).failure, "save-conflict");
  assert.equal(api.loadSave(storage).tribunalV147.reparation, null);
});

test("legacy pending reparations remain untouched on read and acquire proof only from a new modern hunt", () => {
  const legacy = sentence(); legacy.tribunalV147.version = 1; delete legacy.tribunalV147.reparation.orderedAt; delete legacy.tribunalV147.reparation.hunt;
  const storage = disk(legacy), beforeBytes = storage.getItem(api.SAVE_STORAGE_KEY);
  const before = api.loadSave(storage);
  assert.equal(before.tribunalV147.version, api.HONOR_TRIBUNAL_VERSION_V147);
  assert.equal(before.tribunalV147.reparation.hunt, null);
  assert.equal(storage.getItem(api.SAVE_STORAGE_KEY), beforeBytes);
  const bound = departure(before).save;
  const after = settled(bound, report(bound));
  assert.equal(after.tribunalV147.reparation.orderedAt, SENTENCE);
  // The actual departure callback is covered by the GameClient suite; this
  // fixture seeds its already accepted binding before the terminal transaction.
  storage.setItem(api.SAVE_STORAGE_KEY, JSON.stringify(bound)); api.loadSave(storage);
  const committed = api.writeSaveWithStatus(after, storage);
  assert.ok(committed.persisted, committed.failure);
  assert.ok(present(committed.save).result.ok);
});

test("a receipt from another owner cannot repair this campaign", () => {
  const before = sentence(), earned = settled(before, report(before));
  earned.tribunalV147.reparation.hunt.ownerCreatedAt = "2026-02-01T00:00:00.000Z";
  assert.equal(present(earned).result.ok, false);
  const storage = disk(before); api.loadSave(storage);
  assert.equal(api.writeSaveWithStatus(earned, storage).failure, "invalid-save");
  assert.equal(api.parseSaveImport(JSON.stringify(earned)).failure, "invalid-save");
});

test("a hunt without a bound post-sentence departure cannot supply reparation proof", () => {
  const before = sentence(); before.tribunalV147.reparation.hunt = null;
  const after = settled(before, report(before));
  assert.equal(proof(after), undefined);
  assert.equal(present(after).result.ok, false);
  assert.equal(api.bindTribunalReparationDepartureV147(before,
    { ownerCreatedAt: OWNER, missionId, runId: "old-departure", encounterRun: 0 },
    { ownerCreatedAt: OWNER, runId: "old-departure", startedAt: new Date(moment - 180_000).toISOString() }), before.tribunalV147);
});

test("a durable deliberation commits its exact blame, judgment or exile once", () => {
  for (const [kind, outcome] of [["leave-tech-or-fallen", "blame"],
    ["steal-merit-or-trophy", "judgment"], ["kill-pregnant-or-child", "exile"]]) {
    const before = readyForVerdict(sentence(), kind);
    const expected = hearVerdict(before), storage = disk(before);
    api.loadSave(storage);
    const committed = api.writeSaveWithStatus(expected, storage);
    assert.ok(committed.persisted, `${outcome}: ${committed.failure}`);
    assert.equal(committed.save.tribunalV147.verdicts.at(-1).outcome, outcome);
    assert.deepEqual(committed.save.tribunalV147, expected.tribunalV147);
    assert.equal(committed.save.profile.honor, expected.profile.honor);
    assert.equal(committed.save.justice.declaration, expected.justice.declaration);
    const repeated = api.writeSaveWithStatus(committed.save, storage);
    assert.ok(repeated.persisted, repeated.failure);
    assert.equal(repeated.save.profile.honor, committed.save.profile.honor);
    assert.equal(repeated.save.tribunalV147.verdicts.length, before.tribunalV147.verdicts.length + 1);
  }
});

test("a new blame cannot erase the pending sentence, refund its cost or change the acquired rank and declaration", () => {
  const before = readyForVerdict(sentence()), expected = hearVerdict(before);
  assert.ok(expected.tribunalV147.reparation);
  assert.ok(expected.tribunalV147.freeze);
  assert.ok(expected.profile.honor < before.profile.honor);
  for (const [label, mutate] of [
    ["erased sentence", s => { s.tribunalV147.reparation = null; s.tribunalV147.freeze = null; }],
    ["refunded honour", s => { s.profile.honor = before.profile.honor; }],
    ["lost rank floor", s => { s.tribunalV147.rankFloor = null; }],
    ["changed declaration", s => { s.justice.declaration = "bad-blood"; }],
  ]) {
    const requested = structuredClone(expected); mutate(requested);
    const storage = disk(before); api.loadSave(storage);
    const bytes = storage.getItem(api.SAVE_STORAGE_KEY);
    assert.equal(api.writeSaveWithStatus(requested, storage).failure, "save-conflict", label);
    assert.equal(storage.getItem(api.SAVE_STORAGE_KEY), bytes, label);
  }
});

test("a verdict cannot skip the durable hearing or carry another unplayed case", () => {
  const ready = readyForVerdict(sentence()), expected = hearVerdict(ready);
  for (const step of [null, "accusation", "defense", "witnesses"]) {
    const before = structuredClone(ready);
    if (step === null) before.tribunalV147.trial = null;
    else before.tribunalV147.trial.step = step;
    const storage = disk(before); api.loadSave(storage);
    assert.equal(api.writeSaveWithStatus(expected, storage).failure, "save-conflict", String(step));
  }
  const unrelated = api.recordInfractionOnSaveV147(expected, {
    kind: "leave-tech-or-fallen", jurisdiction: "internal", recordedAt: PRESENT, witnesses: [],
    traces: [{ id: "unplayed-case", kind: "mask-recording", label: "Autre dossier", shows: "act" }],
  });
  const storage = disk(ready); api.loadSave(storage);
  assert.equal(api.writeSaveWithStatus({ ...expected, tribunalV147: unrelated.tribunalV147 }, storage).failure, "save-conflict");
});

test("a played acquittal preserves an existing reparation receipt through the verdict transaction", () => {
  const sentenced = sentence(), returned = settled(sentenced, report(sentenced));
  const before = readyForVerdict(returned, "leave-tech-or-fallen", "constraint");
  const expected = hearVerdict(before), storage = disk(before); api.loadSave(storage);
  assert.equal(expected.tribunalV147.verdicts.at(-1).outcome, "acquitted");
  const committed = api.writeSaveWithStatus(expected, storage);
  assert.ok(committed.persisted, committed.failure);
  assert.deepEqual(proof(committed.save), proof(returned));
  assert.deepEqual(committed.save.tribunalV147.freeze, returned.tribunalV147.freeze);
  assert.equal(committed.save.profile.honor, returned.profile.honor);
  const erased = structuredClone(expected); erased.tribunalV147.reparation.hunt = null;
  const secondDisk = disk(before); api.loadSave(secondDisk);
  assert.equal(api.writeSaveWithStatus(erased, secondDisk).failure, "save-conflict");
});
