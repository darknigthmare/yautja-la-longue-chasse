import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = relative => readFileSync(root + relative, "utf8");

const entry = `
export * from "./app/game/systems/honorTribunalV147.ts";
export * from "./app/game/systems/tribunalReparationHuntV147.ts";
export { MISSION_BY_ID } from "./app/game/data.ts";
export { normalizeSave, defaultSave, parseSaveImport, applyMissionResult, applyTribunalActionToSaveV147, recordInfractionOnSaveV147, RANK_THRESHOLDS } from "./app/game/save.ts";
`;
const bundle = build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false,
  loader: { ".json": "json" }, logLevel: "silent",
}).then(result => import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64")));

const NOW = "2026-11-06T10:00:00.000Z";
const OWNER = "2026-11-06T09:00:00.000Z";
const DEPARTED = "2026-11-06T11:00:00.000Z";
const RETURNED = "2026-11-06T11:05:00.000Z";
const witnesses = [
  { id: "accuser", name: "Evar", role: "accuser", account: "confirms-accusation" },
  { id: "yena", name: "Yena", role: "companion", account: "confirms-player" },
  { id: "tov", name: "Tov", role: "pack", account: "confirms-accusation" },
];
const traces = (extra = []) => [
  { id: "mask-1", kind: "mask-recording", label: "Enregistrement du masque de l'accusateur", shows: "act" },
  ...extra,
];
const constraint = { id: "trace-c", kind: "trace", label: "Traces d'un piège ennemi", shows: "constraint" };
const contrary = { id: "trophy-c", kind: "trophy-provenance", label: "Provenance du trophée", shows: "contrary" };

function record(m, t, kind, extra = [], jurisdiction = "internal") {
  const r = m.recordInfractionV147(t, { kind, jurisdiction, witnesses, traces: traces(extra), recordedAt: NOW });
  assert.ok(r, "record accepted");
  return r;
}
function ctx(over = {}) {
  return { ownerCreatedAt: OWNER, missionProgress: { "jungle-vey": { attempts: 1, completions: 1 } }, honor: 3000, rankId: "elder", currentRankThreshold: 1800, missionsCompleted: 4, declaration: "recognized", now: NOW, ...over };
}
function huntFixture(m, tribunal, { ownerCreatedAt = OWNER, startedAt = DEPARTED, report = {} } = {}) {
  const mission = m.MISSION_BY_ID["jungle-vey"];
  const session = { ownerSaveCreatedAt: ownerCreatedAt, missionId: mission.id, encounterRun: 0, missionCompletions: 0,
    startedAt, runId: "reparation-run" };
  const bound = m.bindTribunalReparationHuntV147(tribunal, session);
  const before = m.normalizeSave({ ...m.defaultSave(ownerCreatedAt), tribunalV147: bound });
  const events = mission.honorRules.map(r => ({ id: `honor-rule:${r.id}`, label: r.label, kind: "objective", value: r.bonus }));
  const result = { missionId: mission.id, difficultyId: "hunter", outcome: "success", score: 80, elapsedSeconds: 300,
    completedObjectiveIds: mission.objectives.map(o => o.id), honorEvents: events,
    trophyQuality: "blooded", trophyClaims: [{ id: "reparation-apex", definitionId: mission.trophy.id,
      targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: "intact", quality: "blooded" }],
    harvestEncounterRunV112: 0, kills: 4, scans: 3, secondWindUsed: false, completedAt: RETURNED, ...report };
  // Malformed event cases exercise the receipt boundary after an independently
  // accepted result; the ordinary reward reducer requires an event array.
  const rewardEvents = Array.isArray(result.honorEvents) && result.honorEvents.every(event => event && typeof event === "object")
    ? result.honorEvents : events;
  const progressed = m.applyMissionResult(before, { ...result, honorEvents: rewardEvents });
  const settled = m.settleTribunalReparationHuntV147(before, progressed, result, session);
  return { before, result, session, progressed, settled };
}
function withHuntReturn(m, tribunal, ownerCreatedAt = OWNER) {
  if (tribunal.reparation?.hunt?.outcome === "success") return tribunal;
  const settled = huntFixture(m, tribunal, { ownerCreatedAt }).settled;
  assert.equal(settled.tribunalV147.reparation.hunt.outcome, "success");
  return settled.tribunalV147;
}
/** Plays a whole trial and returns the last result. */
function playTrial(m, t, infractionId, { present = [], call = [] } = {}, context = ctx()) {
  let r = m.applyTribunalActionV147(t, { type: "open-trial", infractionId }, context); assert.ok(r.ok, r.message);
  r = m.applyTribunalActionV147(r.tribunal, { type: "hear-accusation" }, context); assert.ok(r.ok, r.message);
  for (const traceId of present) { r = m.applyTribunalActionV147(r.tribunal, { type: "present-evidence", traceId }, context); assert.ok(r.ok, r.message); }
  r = m.applyTribunalActionV147(r.tribunal, { type: "close-evidence" }, context); assert.ok(r.ok, r.message);
  for (const witnessId of call) { r = m.applyTribunalActionV147(r.tribunal, { type: "call-witness", witnessId }, context); assert.ok(r.ok, r.message); }
  r = m.applyTribunalActionV147(r.tribunal, { type: "close-witnesses" }, context); assert.ok(r.ok, r.message);
  return m.applyTribunalActionV147(r.tribunal, { type: "hear-verdict" }, context);
}

test("V147 the eight local clan infractions carry the campaign bible's gravity", async () => {
  const m = await bundle;
  assert.equal(m.INFRACTIONS_V147.length, 8);
  const g = Object.fromEntries(m.INFRACTIONS_V147.map(d => [d.id, d.gravity]));
  assert.equal(g["kill-pregnant-or-child"], "exile");
  assert.equal(g["kill-yautja-outside-duel"], "exile");
  assert.equal(g["forbidden-hybrid-or-tech"], "exile");
  assert.equal(g["unblooded-hunts-humans"], "judgment");
  assert.equal(g["leave-tech-or-fallen"], "blame");
  assert.equal(m.INFRACTIONS_V147.find(d => d.id === "leave-tech-or-fallen").repeatGravity, "judgment");
});

test("V147 an infraction needs real witnesses or traces; the judge depends on the jurisdiction", async () => {
  const m = await bundle;
  assert.equal(m.recordInfractionV147(null, { kind: "steal-merit-or-trophy", jurisdiction: "internal", witnesses: [], traces: [], recordedAt: NOW }), null);
  assert.equal(m.recordInfractionV147(null, { kind: "honor-low", jurisdiction: "internal", witnesses, traces: traces(), recordedAt: NOW }), null);
  const { tribunal, infractionId } = record(m, null, "steal-merit-or-trophy", [], "inter-clan");
  const r = m.applyTribunalActionV147(tribunal, { type: "open-trial", infractionId }, ctx());
  assert.equal(r.tribunal.trial.judge, "adjudicator");
  const internal = record(m, null, "steal-merit-or-trophy");
  assert.equal(m.applyTribunalActionV147(internal.tribunal, { type: "open-trial", infractionId: internal.infractionId }, ctx()).tribunal.trial.judge, "clan-elder");
});

test("V147 trial steps run in order and evidence is limited to the defence file", async () => {
  const m = await bundle;
  const { tribunal, infractionId } = record(m, null, "steal-merit-or-trophy", [constraint]);
  let r = m.applyTribunalActionV147(tribunal, { type: "hear-verdict" }, ctx());
  assert.equal(r.ok, false);
  r = m.applyTribunalActionV147(tribunal, { type: "open-trial", infractionId }, ctx());
  assert.equal(m.applyTribunalActionV147(r.tribunal, { type: "present-evidence", traceId: "trace-c" }, ctx()).ok, false, "accusation speaks first");
  r = m.applyTribunalActionV147(r.tribunal, { type: "hear-accusation" }, ctx());
  assert.equal(m.applyTribunalActionV147(r.tribunal, { type: "present-evidence", traceId: "mask-1" }, ctx()).ok, false, "accusation's piece");
  assert.equal(m.applyTribunalActionV147(r.tribunal, { type: "call-witness", witnessId: "yena" }, ctx()).ok, false, "witnesses come after evidence");
  r = m.applyTribunalActionV147(r.tribunal, { type: "close-evidence" }, ctx());
  assert.equal(m.applyTribunalActionV147(r.tribunal, { type: "call-witness", witnessId: "accuser" }, ctx()).ok, false, "accuser is not a defence witness");
});

test("V147 blame costs 100 honour and nothing else; repeated abandonment becomes a judgment", async () => {
  const m = await bundle;
  let { tribunal, infractionId } = record(m, null, "leave-tech-or-fallen");
  let v = playTrial(m, tribunal, infractionId);
  assert.equal(v.verdict.outcome, "blame");
  assert.equal(v.honor, 2900);
  assert.equal(v.tribunal.freeze, null);
  ({ tribunal, infractionId } = record(m, v.tribunal, "leave-tech-or-fallen"));
  v = playTrial(m, tribunal, infractionId, {}, ctx({ honor: v.honor }));
  assert.equal(v.verdict.baseGravity, "judgment");
  assert.equal(v.verdict.outcome, "judgment");
});

test("V147 pending, acquitted or unlinked accusations do not establish repetition", async () => {
  const m = await bundle;
  const first = record(m, null, "leave-tech-or-fallen", [contrary]);
  const second = record(m, first.tribunal, "leave-tech-or-fallen");
  const later = second.tribunal.infractions.find(i => i.id === second.infractionId);
  assert.equal(m.baseGravityV147(second.tribunal, later), "blame", "an earlier pending accusation is not a conviction");
  assert.equal(playTrial(m, second.tribunal, second.infractionId).verdict.outcome, "blame");
  const acquitted = playTrial(m, second.tribunal, first.infractionId, { present: ["trophy-c"] });
  assert.equal(playTrial(m, acquitted.tribunal, second.infractionId).verdict.outcome, "blame", "an acquitted act is not a precedent");
  const imported = structuredClone(second.tribunal);
  imported.infractions[0].verdictId = "missing-verdict";
  const normalized = m.normalizeHonorTribunalV147(imported);
  assert.equal(playTrial(m, normalized, second.infractionId).verdict.outcome, "blame", "a missing verdict grants no established status");
});

test("V147 judgment: 500 to 1500 honour, rank frozen until reparation, acquired rank kept", async () => {
  const m = await bundle;
  const { tribunal, infractionId } = record(m, null, "kill-defenseless-or-unworthy");
  const v = playTrial(m, tribunal, infractionId);
  assert.equal(v.verdict.outcome, "judgment");
  assert.ok(v.verdict.honorLost >= 500 && v.verdict.honorLost <= 1500);
  assert.equal(v.honor, 3000 - v.verdict.honorLost);
  assert.deepEqual(v.tribunal.freeze, { verdictId: v.verdict.id, rankId: "elder" });
  assert.equal(m.effectiveRankV147("elite", v.tribunal), "elder", "rank acquired stays");
  assert.equal(m.rankTrialsBlockedV147(v.tribunal), true);
  // Counts alone never prove the departure or its conduct.
  assert.equal(m.applyTribunalActionV147(v.tribunal, { type: "complete-reparation" }, ctx({ missionsCompleted: 4 })).ok, false);
  assert.equal(m.applyTribunalActionV147(v.tribunal, { type: "complete-reparation" }, ctx({ missionsCompleted: 5, now: RETURNED })).ok, false);
  const done = m.applyTribunalActionV147(withHuntReturn(m, v.tribunal), { type: "complete-reparation" }, ctx({ missionsCompleted: 5, now: RETURNED }));
  assert.equal(done.ok, true);
  assert.equal(done.tribunal.freeze, null);
  assert.equal(m.rankTrialsBlockedV147(done.tribunal), false);
  assert.equal(m.effectiveRankV147("blooded", done.tribunal), "elder", "floor survives the freeze");
});

test("V147 a well-conducted trial lowers the penalty one notch; contrary proof acquits", async () => {
  const m = await bundle;
  let { tribunal, infractionId } = record(m, null, "kill-yautja-outside-duel", [constraint, contrary]);
  const only = playTrial(m, tribunal, infractionId, { present: ["trace-c"] });
  assert.equal(only.verdict.outcome, "exile", "constraint alone is not enough");
  const well = playTrial(m, tribunal, infractionId, { present: ["trace-c"], call: ["yena"] });
  assert.equal(well.verdict.outcome, "judgment");
  assert.equal(well.verdict.reduced, true);
  const freed = playTrial(m, tribunal, infractionId, { present: ["trophy-c"] });
  assert.equal(freed.verdict.outcome, "acquitted");
  assert.equal(freed.honor, 3000);
  ({ tribunal, infractionId } = record(m, null, "leave-tech-or-fallen", [constraint]));
  assert.equal(playTrial(m, tribunal, infractionId, { present: ["trace-c"], call: ["yena"] }).verdict.outcome, "blame", "blame is the floor");
});

test("V147 exile: honour of the current rank, Bad Blood, no city or clan ship, one second chance", async () => {
  const m = await bundle;
  let { tribunal, infractionId } = record(m, null, "kill-pregnant-or-child");
  const v = playTrial(m, tribunal, infractionId);
  assert.equal(v.verdict.outcome, "exile");
  assert.equal(v.honor, 1800);
  assert.equal(v.declaration, "bad-blood");
  assert.deepEqual(m.tribunalAccessV147(v.tribunal), { city: false, clanShip: false });
  let r = m.applyTribunalActionV147(v.tribunal, { type: "complete-reparation" }, ctx({ missionsCompleted: 9 }));
  assert.equal(r.ok, false, "no trial before surrender");
  r = m.applyTribunalActionV147(v.tribunal, { type: "surrender" }, ctx({ honor: 1800, declaration: "bad-blood" }));
  assert.equal(r.ok, true);
  r = m.applyTribunalActionV147(withHuntReturn(m, r.tribunal), { type: "complete-reparation" }, ctx({ honor: 1800, declaration: "bad-blood", missionsCompleted: 5, now: RETURNED }));
  assert.equal(r.ok, true);
  assert.equal(r.declaration, "recognized");
  assert.equal(r.tribunal.secondChanceUsed, true);
  assert.deepEqual(m.tribunalAccessV147(r.tribunal), { city: true, clanShip: true });
  // A second fault makes the exile definitive.
  ({ tribunal, infractionId } = record(m, r.tribunal, "steal-merit-or-trophy"));
  const second = playTrial(m, tribunal, infractionId, {}, ctx({ honor: 1800 }));
  assert.equal(second.verdict.outcome, "exile");
  assert.equal(second.verdict.definitive, true);
  assert.equal(second.declaration, "exiled", "the later theft expels membership without inventing a new Bad Blood verdict");
  assert.equal(second.tribunal.exile.sanctionDeclaration, "exiled");
  assert.equal(m.tribunalExileDeclarationV147(second.tribunal), "exiled");
  assert.deepEqual(m.normalizeHonorTribunalV147(JSON.parse(JSON.stringify(second.tribunal))), second.tribunal);
  assert.equal(m.applyTribunalActionV147(second.tribunal, { type: "surrender" }, ctx()).ok, false);
  assert.equal(m.tribunalStatusV147(second.tribunal).definitiveExile, true);
});

test("new exile declarations preserve historical verdicts and cannot launder a grave offence", async () => {
  const m = await bundle;
  const recorded = record(m, null, "kill-yautja-outside-duel");
  const sentenced = playTrial(m, recorded.tribunal, recorded.infractionId);
  assert.equal(sentenced.tribunal.exile.sanctionDeclaration, "bad-blood");
  const legacy = structuredClone(sentenced.tribunal);
  delete legacy.exile.sanctionDeclaration;
  const original = JSON.stringify(legacy);
  const restored = m.normalizeHonorTribunalV147(JSON.parse(original));
  assert.equal(m.tribunalExileDeclarationV147(restored), "bad-blood");
  assert.equal(JSON.stringify(restored), original, "no new declaration is backfilled into the archive");
  const damaged = structuredClone(sentenced.tribunal);
  damaged.exile.sanctionDeclaration = "exiled";
  assert.equal(m.normalizeHonorTribunalV147(damaged), null);
  damaged.exile.sanctionDeclaration = "unknown";
  assert.equal(m.normalizeHonorTribunalV147(damaged), null);
});

test("returning from this tribunal does not erase a Bad Blood declaration that preceded its case", async () => {
  const m = await bundle;
  const recorded = record(m, null, "kill-yautja-outside-duel");
  const sentenced = playTrial(m, recorded.tribunal, recorded.infractionId, {}, ctx({ declaration: "bad-blood" }));
  assert.equal(sentenced.tribunal.exile.previousDeclaration, "bad-blood");
  const restored = m.normalizeHonorTribunalV147(JSON.parse(JSON.stringify(sentenced.tribunal)));
  assert.equal(restored.exile.previousDeclaration, "bad-blood");
  const surrendered = m.applyTribunalActionV147(restored, { type: "surrender" }, ctx({ declaration: "bad-blood" }));
  const completed = m.applyTribunalActionV147(withHuntReturn(m, surrendered.tribunal), { type: "complete-reparation" }, ctx({ declaration: "bad-blood", now: RETURNED }));
  assert.equal(completed.ok, true, completed.message);
  assert.equal(completed.declaration, "bad-blood");
  assert.equal(completed.tribunal.exile, null);
});

test("V147 save: field only when present, rank frozen in the profile, future version refused", async () => {
  const m = await bundle;
  const base = m.defaultSave();
  const fresh = m.normalizeSave(base);
  assert.equal("tribunalV147" in fresh, false);
  const legacy = { ...base, profile: { ...base.profile, honor: 3000 }, statistics: { ...base.statistics, missionsCompleted: 2 } };
  delete legacy.profile.acquiredRankIdV166;
  const save = m.normalizeSave(legacy);
  assert.equal(save.profile.rankId, "elder");
  const rec = m.recordInfractionOnSaveV147(save, { kind: "kill-defenseless-or-unworthy", jurisdiction: "internal", witnesses, traces: traces(), recordedAt: NOW });
  let current = m.normalizeSave({ ...save, tribunalV147: rec.tribunalV147 });
  for (const action of [{ type: "open-trial", infractionId: rec.infractionId }, { type: "hear-accusation" }, { type: "close-evidence" }, { type: "close-witnesses" }, { type: "hear-verdict" }]) {
    const { update, result } = m.applyTribunalActionToSaveV147(current, action, NOW);
    assert.ok(result.ok, result.message);
    current = m.normalizeSave({ ...current, ...update });
  }
  assert.ok(current.profile.honor < 3000 && current.profile.honor >= 1500);
  assert.equal(current.profile.rankId, "elder");
  // Gaining honour while frozen does not change the rank; losing it does not drop it.
  assert.equal(m.normalizeSave({ ...current, profile: { ...current.profile, honor: 0 } }).profile.rankId, "elder");
  const round = m.parseSaveImport(JSON.stringify(current));
  assert.equal(round.failure, null);
  assert.deepEqual(round.save.tribunalV147, current.tribunalV147);
  const future = m.parseSaveImport(JSON.stringify({ ...current, tribunalV147: { ...current.tribunalV147, version: m.HONOR_TRIBUNAL_VERSION_V147 + 1 } }));
  assert.equal(future.failure, "future-version");
});

test("V166 keeps a migrated freeze through an honour threshold and promotes only after reparation", async () => {
  const m = await bundle;
  const { tribunal, infractionId } = record(m, null, "kill-defenseless-or-unworthy");
  const sentenced = playTrial(m, tribunal, infractionId, {}, ctx({
    rankId: "blooded", honor: 1800, currentRankThreshold: 1500,
  }));
  assert.equal(sentenced.verdict.outcome, "judgment");
  const save = m.defaultSave(NOW);
  save.profile.honor = 5200;
  delete save.profile.acquiredRankIdV166;
  save.statistics.missionsCompleted = 5;
  save.tribunalV147 = withHuntReturn(m, sentenced.tribunal, save.createdAt);
  save.missionProgress["jungle-vey"] = { ...save.missionProgress["jungle-vey"], status: "completed", attempts: 1, completions: 1 };

  const frozen = m.normalizeSave(save);
  assert.equal(frozen.profile.rankId, "blooded");
  assert.equal(frozen.profile.acquiredRankIdV166, "blooded");
  assert.equal(m.normalizeSave(frozen).profile.acquiredRankIdV166, "blooded");

  const { result, update } = m.applyTribunalActionToSaveV147(frozen, { type: "complete-reparation" }, RETURNED);
  assert.equal(result.ok, true, result.message);
  assert.equal(update.tribunalV147.freeze, null);
  assert.equal(update.profile.rankId, "elite");
  assert.equal(update.profile.acquiredRankIdV166, "elite");
  const later = m.normalizeSave({ ...frozen, ...update, profile: { ...update.profile, honor: 1200 } });
  assert.equal(later.profile.rankId, "elite", "a legally acquired rank survives lower honour");
});

test("V147 normalisation drops inconsistent records instead of inventing state", async () => {
  const m = await bundle;
  assert.equal(m.normalizeHonorTribunalV147({ version: 9 }), null);
  const t = m.normalizeHonorTribunalV147({ version: 1, infractions: [], verdicts: [{ id: "ver-1", infractionId: "nope" }],
    freeze: { verdictId: "ver-1", rankId: "elder" }, exile: { verdictId: "ver-1" }, reparation: { verdictId: "ver-1", kind: "imposed", missionsCompletedAtSentence: 0 } });
  assert.equal(t.verdicts.length, 0);
  assert.equal(t.freeze, null);
  assert.equal(t.exile, null);
  assert.equal(t.reparation, null);
});

test("V147 the tribunal is wired into the justice screen and the exile closes the city", () => {
  const client = read("app/game/GameClient.tsx");
  assert.match(client, /HonorTribunalPanelV147/);
  assert.match(client, /tribunalAccessV147/);
  const panel = read("app/game/HonorTribunalPanelV147.tsx");
  for (const step of ["hear-accusation", "present-evidence", "call-witness", "hear-verdict", "complete-reparation", "surrender"])
    assert.ok(panel.includes(step), step);
});

test("V147 a judgment during an exile keeps the exile's freeze and imposed trial", async () => {
  const m = await bundle;
  let { tribunal, infractionId } = record(m, null, "kill-pregnant-or-child");
  const exile = playTrial(m, tribunal, infractionId);
  let r = m.applyTribunalActionV147(exile.tribunal, { type: "surrender" }, ctx({ honor: 1800, declaration: "bad-blood" }));
  ({ tribunal, infractionId } = record(m, r.tribunal, "steal-merit-or-trophy"));
  const v = playTrial(m, tribunal, infractionId, {}, ctx({ honor: 1800, declaration: "bad-blood" }));
  assert.equal(v.verdict.outcome, "judgment");
  assert.equal(v.honor, 1800 - v.verdict.honorLost);
  assert.equal(v.tribunal.freeze.verdictId, exile.verdict.id);
  assert.equal(v.tribunal.reparation.kind, "imposed");
  assert.equal(v.tribunal.exile.surrendered, true);
  assert.deepEqual(m.normalizeHonorTribunalV147(JSON.parse(JSON.stringify(v.tribunal))), v.tribunal);
});

test("V147 import refuses an unreadable tribunal record instead of clearing it", async () => {
  const m = await bundle;
  const base = m.normalizeSave(m.defaultSave());
  assert.equal(m.parseSaveImport(JSON.stringify({ ...base, tribunalV147: { version: 0 } })).failure, "invalid-save");
  assert.equal(m.parseSaveImport(JSON.stringify({ ...base, tribunalV147: "x" })).failure, "invalid-save");
  assert.equal(m.parseSaveImport(JSON.stringify({ ...base, tribunalV147: null })).failure, null);
});

test("V147 stays separate from the C-37 trophy hearing", async () => {
  const m = await bundle;
  const source = read("app/game/systems/honorTribunalV147.ts");
  assert.doesNotMatch(source, /from\s+["'][^"']*clanShipTrophy/);
  for (const file of ["app/game/systems/clanShipTrophyHearing.ts", "app/game/systems/clanShipTrophyCase.ts", "app/game/systems/clanShipIncidents.ts"])
    assert.doesNotMatch(read(file), /honorTribunalV147|tribunalV147/, file);
  // A tribunal update never carries or alters the hearing ledger.
  const base = m.normalizeSave(m.defaultSave());
  const rec = m.recordInfractionOnSaveV147(base, { kind: "leave-tech-or-fallen", jurisdiction: "internal", witnesses, traces: traces(), recordedAt: NOW });
  const { update } = m.applyTribunalActionToSaveV147({ ...base, tribunalV147: rec.tribunalV147 }, { type: "open-trial", infractionId: rec.infractionId }, NOW);
  assert.deepEqual(Object.keys(update).sort(), ["justice", "profile", "tribunalV147"]);
});

test("V147 exile permits only the current berth departure and freeze preserves established chronicle ranks", async () => {
  const m = await bundle;
  assert.equal(m.tribunalClanShipDepartureV147(undefined), null);
  assert.equal(m.tribunalClanShipDepartureV147("free-flight"), null);
  assert.equal(m.tribunalClanShipDepartureV147("approach"), "cancel-approach");
  assert.equal(m.tribunalClanShipDepartureV147("docked"), "undock");
  assert.equal(m.tribunalClanShipDepartureV147("aboard"), "return-to-personal");
  const { tribunal, infractionId } = record(m, null, "kill-defenseless-or-unworthy");
  const sentenced = playTrial(m, tribunal, infractionId).tribunal;
  assert.equal(m.tribunalBlocksChroniclePromotionV147(sentenced, "elder", "ancient"), true);
  assert.equal(m.tribunalBlocksChroniclePromotionV147(sentenced, "blooded", "blooded"), false);
  assert.equal(m.tribunalBlocksChroniclePromotionV147(sentenced, "elder", null), false);
  const reparated = m.applyTribunalActionV147(withHuntReturn(m, sentenced), { type: "complete-reparation" }, ctx({ missionsCompleted: 5, now: RETURNED }));
  assert.equal(reparated.ok, true);
  assert.equal(m.tribunalBlocksChroniclePromotionV147(reparated.tribunal, "elder", "ancient"), false);
});

test("V147 campaign resume, berth actions and rank writes enforce the same ruling", () => {
  const client = read("app/game/GameClient.tsx");
  const hub = read("app/game/ClanShipHub.tsx");
  assert.match(client, /exileDeparture = tribunalClanShipDepartureV147\(loadedSave\.clanShipDocking\?\.status\)/);
  assert.match(client, /action\.type !== tribunalClanShipDepartureV147\(state\.status\)/);
  assert.match(client, /tribunalBlocksChroniclePromotionV147\(current\.tribunalV147,\s+getChronicleRank\(current\.prologue\?\.chronicle\), getChronicleRank\(next\.prologue\?\.chronicle\)/);
  assert.match(client, /update\.prologue && tribunalBlocksChroniclePromotionV147/);
  assert.match(client, /worldResume && worldResume !== "game-reserve"/);
  for (const handler of ["commitClanShipOperations", "commitClanShipIncident", "commitClanShipTrophyHearing",
    "commitClanShipReturnEscort", "openClanShipService"]) {
    const declaration = client.indexOf(`  const ${handler} = useCallback(`);
    assert.ok(declaration !== -1, handler);
    assert.match(client.slice(declaration, declaration + 420), /!tribunalAccessV147\(current\.tribunalV147\)\.clanShip/);
  }
  // The rescue return already had a restricted recovery exit in PR291; it does
  // not reopen clan services. Match that existing compound gate explicitly.
  assert.match(hub, /const recoveryDepartureOnly = rescueArrival && clanShipClosed && !!rescueRecovery/);
  assert.match(hub, /if \(clanShipClosed && !recoveryDepartureOnly\)[\s\S]+data-clan-ship-action=\{departure \?\? undefined\}/);
});

test("a case with no supporting accusation is acquitted without loss, freeze or invented contrary proof", async () => {
  const m = await bundle;
  for (const evidence of [
    { witnesses: [], traces: [constraint] },
    { witnesses: [{ id: "withdrawn", name: "Evar", role: "accuser", account: "confirms-player" }], traces: [] },
    { witnesses: [witnesses[1]], traces: [] },
  ]) {
    const recorded = m.recordInfractionV147({ ...m.emptyHonorTribunalV147(), secondChanceUsed: true }, {
      kind: "kill-yautja-outside-duel", jurisdiction: "internal", recordedAt: NOW, ...evidence,
    });
    const result = playTrial(m, recorded.tribunal, recorded.infractionId);
    assert.equal(result.verdict.outcome, "acquitted");
    assert.equal(result.verdict.honorLost, 0);
    assert.equal(result.honor, 3000);
    assert.equal(result.tribunal.freeze, null);
    assert.equal(result.tribunal.exile, null);
    assert.equal(result.tribunal.rankFloor, null);
    assert.match(result.message, /Aucune pièce ni aucun témoignage entendu/);
    assert.doesNotMatch(result.message, /Preuve contraire présentée/);
  }
});

test("a companion's adverse testimony counts only when that witness is actually heard", async () => {
  const m = await bundle;
  const recorded = m.recordInfractionV147(null, { kind: "kill-defenseless-or-unworthy", jurisdiction: "internal",
    recordedAt: NOW, traces: [], witnesses: [witnesses[2]] });
  assert.equal(playTrial(m, recorded.tribunal, recorded.infractionId).verdict.outcome, "acquitted");
  const heard = playTrial(m, recorded.tribunal, recorded.infractionId, { call: [witnesses[2].id] });
  assert.equal(heard.verdict.outcome, "judgment");
  assert.equal(heard.verdict.honorLost, 500);
});


test("reparation keeps the published return owner, encounter and time, and can be presented only once", async () => {
  const m = await bundle, recorded = record(m, null, "kill-defenseless-or-unworthy");
  const sentenced = playTrial(m, recorded.tribunal, recorded.infractionId).tribunal;
  const returned = withHuntReturn(m, sentenced);
  assert.equal(sentenced.reparation.hunt, null);
  assert.equal(returned.reparation.hunt.ownerCreatedAt, OWNER);
  assert.equal(returned.reparation.hunt.encounterRun, 0);
  assert.equal(returned.reparation.hunt.startedAt, DEPARTED);
  assert.equal(returned.reparation.hunt.completedAt, RETURNED);
  assert.equal(returned.reparation.hunt.outcome, "success");
  assert.strictEqual(withHuntReturn(m, returned), returned);
  const round = m.normalizeHonorTribunalV147(JSON.parse(JSON.stringify(returned)));
  assert.deepEqual(round, returned);
  for (const context of [ctx(), ctx({ now: RETURNED, ownerCreatedAt: undefined }),
    ctx({ now: RETURNED, ownerCreatedAt: "2026-11-06T09:00:01.000Z" })])
    assert.equal(m.applyTribunalActionV147(round, { type: "complete-reparation" }, context).ok, false);
  const done = m.applyTribunalActionV147(round, { type: "complete-reparation" }, ctx({ now: RETURNED }));
  assert.ok(done.ok, done.message);
  assert.equal(done.tribunal.reparation, null);
  assert.equal(done.honor, 3000);
  assert.equal(m.applyTribunalActionV147(done.tribunal, { type: "complete-reparation" }, ctx({ now: RETURNED })).ok, false);
});

test("failed, old, violating or malformed hunt reports cannot repair a sentence", async () => {
  const m = await bundle, recorded = record(m, null, "kill-defenseless-or-unworthy");
  const sentenced = playTrial(m, recorded.tribunal, recorded.infractionId).tribunal;
  const required = m.MISSION_BY_ID["jungle-vey"].honorRules.find(rule => rule.violationPenalty > 0);
  const event = { id: "honor-rule:" + required.id, label: required.label, kind: "objective", value: required.bonus };
  for (const report of [
    { outcome: "failed" }, { outcome: "abandoned" }, { completedAt: NOW }, { completedAt: "invalid" },
    { harvestEncounterRunV112: undefined }, { harvestEncounterRunV112: -1 }, { harvestEncounterRunV112: 0.1 },
    { honorEvents: undefined }, { honorEvents: [] }, { honorEvents: [null] },
    { honorEvents: [{ ...event, kind: "violation", value: 0 }] },
    { honorEvents: [{ ...event, value: -1 }] }, { honorEvents: [{ ...event, value: NaN }] },
    { completedObjectiveIds: [] }, { completedObjectiveIds: ["extract-jungle", "extract-jungle"] },
  ]) {
    const result = huntFixture(m, sentenced, { report }).settled;
    assert.notEqual(result.tribunalV147.reparation.hunt?.outcome, "success", JSON.stringify(report));
    assert.equal(m.applyTribunalActionToSaveV147(result, { type: "complete-reparation" }, RETURNED).result.ok, false);
  }
  assert.equal(m.applyTribunalActionV147(sentenced, { type: "complete-reparation" }, ctx({ missionsCompleted: 999, now: RETURNED })).ok, false);
});

test("legacy pending reparation migrates without inventing a hunt and can earn a new return", async () => {
  const m = await bundle, recorded = record(m, null, "kill-defenseless-or-unworthy");
  const legacy = playTrial(m, recorded.tribunal, recorded.infractionId).tribunal;
  legacy.version = 1; delete legacy.reparation.orderedAt; delete legacy.reparation.hunt;
  const serialized = JSON.stringify(legacy), restored = m.normalizeHonorTribunalV147(JSON.parse(serialized));
  assert.equal(JSON.stringify(legacy), serialized);
  assert.equal(restored.version, m.HONOR_TRIBUNAL_VERSION_V147);
  assert.equal(restored.reparation.orderedAt, NOW);
  assert.equal(restored.reparation.hunt, null);
  assert.equal(m.applyTribunalActionV147(restored, { type: "complete-reparation" }, ctx({ missionsCompleted: 999, now: RETURNED })).ok, false);
  const returned = withHuntReturn(m, restored);
  assert.ok(m.applyTribunalActionV147(returned, { type: "complete-reparation" }, ctx({ now: RETURNED })).ok);
});

test("surrender opens a new hunt and a later conviction renews it without treating an accusation as guilt", async () => {
  const m = await bundle, recorded = record(m, null, "kill-pregnant-or-child");
  const exile = playTrial(m, recorded.tribunal, recorded.infractionId).tribunal;
  const surrendered = m.applyTribunalActionV147(exile, { type: "surrender" }, ctx({ now: RETURNED })).tribunal;
  assert.equal(huntFixture(m, surrendered).settled.tribunalV147.reparation.hunt, null, "a pre-surrender departure is not the imposed trial");
  const after = "2026-11-06T11:30:00.000Z";
  const repaired = huntFixture(m, surrendered, { startedAt: "2026-11-06T11:10:00.000Z", report: { completedAt: after } }).settled.tribunalV147;
  assert.equal(repaired.reparation.hunt.outcome, "success");
  const allegation = record(m, repaired, "leave-tech-or-fallen", [contrary]);
  assert.deepEqual(allegation.tribunal.reparation.hunt, repaired.reparation.hunt);
  const acquittal = playTrial(m, allegation.tribunal, allegation.infractionId, { present: [contrary.id] }, ctx({ now: after }));
  assert.deepEqual(acquittal.tribunal.reparation.hunt, repaired.reparation.hunt);
  const conviction = playTrial(m, allegation.tribunal, allegation.infractionId, {}, ctx({ now: after }));
  assert.equal(conviction.verdict.outcome, "blame");
  assert.equal(conviction.tribunal.reparation.hunt, null);
  assert.equal(conviction.tribunal.reparation.kind, "imposed");
  assert.equal(conviction.tribunal.reparation.orderedAt, after);
  assert.equal(m.applyTribunalActionV147(conviction.tribunal, { type: "complete-reparation" }, ctx({ now: after, missionsCompleted: 99 })).ok, false);
});

test("damaged v2 proof is refused without silently clearing its historical penalty", async () => {
  const m = await bundle, recorded = record(m, null, "kill-defenseless-or-unworthy");
  const sentenced = playTrial(m, recorded.tribunal, recorded.infractionId).tribunal;
  const returned = withHuntReturn(m, sentenced);
  for (const changes of [{ completedAt: NOW }, { encounterRun: -1 }, { ownerCreatedAt: "unknown" },
    { honoredRuleIds: ["duplicate", "duplicate"] }]) {
    const damaged = structuredClone(returned); Object.assign(damaged.reparation.hunt, changes);
    const bytes = JSON.stringify(damaged);
    assert.equal(m.normalizeHonorTribunalV147(damaged), null);
    assert.equal(JSON.stringify(damaged), bytes);
    assert.deepEqual(damaged.freeze, returned.freeze);
    assert.deepEqual(damaged.verdicts, returned.verdicts);
  }
});

test("V147 one contrary original removes its copies without clearing the second observation", async () => {
  const m = await bundle;
  const [first] = traces();
  const copy = { ...first, id: "mask-print", copyOf: first.id };
  const second = { ...first, id: "mask-2", label: "Autre angle" };
  const rebuttal = { ...contrary, refutes: first.id };
  const recorded = m.recordInfractionV147(null, { kind: "steal-merit-or-trophy", jurisdiction: "internal",
    recordedAt: NOW, witnesses: [], traces: [copy, first, second, rebuttal] });
  const t = m.normalizeHonorTribunalV147(structuredClone(recorded.tribunal));
  assert.deepEqual(t, recorded.tribunal);
  assert.equal(playTrial(m, t, recorded.infractionId).verdict.honorLost, 1000, "the print does not add another 500");
  const judged = playTrial(m, t, recorded.infractionId, { present: [rebuttal.id] });
  assert.equal(judged.verdict.outcome, "judgment");
  assert.equal(judged.verdict.honorLost, 500);
  assert.equal(judged.tribunal.verdicts.length, 1);
  assert.equal(m.applyTribunalActionV147(judged.tribunal, {type:"hear-verdict"}, ctx()).ok, false);
  const only = m.recordInfractionV147(null, { kind: "steal-merit-or-trophy", jurisdiction: "internal",
    recordedAt: NOW, witnesses: [], traces: [first, copy, rebuttal] });
  assert.equal(playTrial(m, only.tribunal, only.infractionId, { present: [rebuttal.id] }).verdict.outcome, "acquitted");
});

test("V147 a targeted rebuttal does not erase an independent witness or another case", async () => {
  const m = await bundle;
  const first = record(m, null, "steal-merit-or-trophy", [{...contrary, refutes:"mask-1"}]);
  const second = record(m, first.tribunal, "leave-tech-or-fallen");
  const judged = playTrial(m, second.tribunal, first.infractionId, { present: [contrary.id] });
  assert.equal(judged.verdict.honorLost, 500, "only the accuser remains");
  assert.equal(judged.tribunal.infractions[1].verdictId, null);
  assert.equal(playTrial(m, judged.tribunal, second.infractionId).verdict.outcome, "blame");
});

test("V147 copies, targets and origins cannot dangle, cycle, switch roles or change on reload", async () => {
  const m = await bundle;
  const [first] = traces(), copy = { ...first, id: "copy", copyOf: first.id };
  const input = {kind: "kill-defenseless-or-unworthy", jurisdiction: "internal", recordedAt: NOW,
    witnesses: [], traces: [first, copy] };
  const record = m.recordInfractionV147(null, input);
  for (const change of [{copyOf:"missing"}, {copyOf:"copy"}, {shows:"contrary"}, {refutes:first.id},
    {kind:"trace"}, {copyOf:null}, {copyOf:""}, {copyOf:"x".repeat(65)}]) {
    const bad = structuredClone(record.tribunal);
    Object.assign(bad.infractions[0].traces[1], change);
    assert.equal(m.normalizeHonorTribunalV147(bad), null);
    assert.equal(m.recordInfractionV147(null, {...input,traces:bad.infractions[0].traces}), null);
  }
  for (const refutes of ["copy", "foreign", contrary.id])
    assert.equal(m.recordInfractionV147(null, {...input,traces:[first,copy,{...contrary,refutes}]}), null);
  for (const source of [null, {owner:"unknown"}, {owner:"reserve-v213"}, {owner:"earth-pack"}]) {
    const bad = structuredClone(record.tribunal);
    bad.infractions[0].source = source;
    assert.equal(m.normalizeHonorTribunalV147(bad), null);
    assert.equal(m.recordInfractionV147(null, {...input,source}), null);
  }
});

test("V147 v3 imports preserve verdicts and unresolved legacy cases without guessing an emitter", async () => {
  const m = await bundle, first = record(m, null, "leave-tech-or-fallen");
  const old = record(m, playTrial(m, first.tribunal, first.infractionId).tribunal, "steal-merit-or-trophy").tribunal;
  const restored = m.normalizeHonorTribunalV147({ ...old, version: 3 });
  assert.deepEqual(restored, old);
  assert.ok(restored.infractions.every(i => i.source === undefined));
  assert.equal(m.tribunalVersionStatusV147({...old, version: m.HONOR_TRIBUNAL_VERSION_V147 + 1}), "future-version");
});
