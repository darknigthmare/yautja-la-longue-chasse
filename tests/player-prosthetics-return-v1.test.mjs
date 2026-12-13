import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import ts from "typescript";
import { emptyPlayerProstheticsV1, recordPlayerSevereInjuryV1, settlePlayerProstheticsHuntV1, transactPlayerProstheticsV1 } from "../app/game/systems/playerProstheticsV1.ts";
import { observePlayerAnatomicalTraumaV1 } from "../app/game/systems/playerProstheticsCombatV1.ts";
import { acheronReceivedSignal } from "../app/game/systems/acheronVacuum.ts";
import { playerMedicalReturnViewV1 } from "../app/game/systems/playerProstheticsReturnV1.ts";
import { retainUnchangedSaveReferencesV276 } from "../app/game/systems/mimicrySaveReferencesV276.ts";
import { playerMedicalContactXFixtureV1 } from "../scripts/helpers/player-prosthetics-hunt-fixture-v1.mjs";

// completeMission also settles a possible apprentice trial and the physical
// biomask. Keep both real admission boundaries: a clinical return without their
// departure evidence must not gain an invented trial or pristine mask record.
const returnBundle = await build({ stdin: {
  contents: `export { settleApprenticeTrialV5 } from "./systems/apprenticeTrialV5";
export { settleCampaignBiomaskV2 } from "./biomaskCampaignBridgeV2";
export { hunterBiomaskIdentityV2 } from "./systems/biomaskIdentityV2";
export { normalizeHunterAppearanceV146 } from "./save";`,
  resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), loader: "ts",
}, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const { settleApprenticeTrialV5, settleCampaignBiomaskV2, hunterBiomaskIdentityV2,
  normalizeHunterAppearanceV146 } = await import("data:text/javascript;base64," +
  Buffer.from(returnBundle.outputFiles[0].text).toString("base64"));

const owner = "2026-12-09T10:00:00.000Z", at = "2026-12-09T11:00:00.000Z";
const presence = { kind: "ship", roomId: "medbay", atTreatmentStation: true };
const identity = { sessionId: "actual-return", missionId: "ruins-ancient-guardian", completedAt: at };

test("the declared contact fixture respects native vacuum perception without a forged signal", () => {
  // Body geometry observed in the failed 1c68f2ed CI checkpoint. The original
  // 3px gap correctly cancelled the silent hunter's pending Guardian attack.
  const receiver = { x: 6910.8, y: 474, width: 156, height: 150 };
  const hunter = { x: 6835.8, y: 508, width: 72, height: 116 };
  const before = structuredClone(hunter);
  const input = { receiver, hunter, grounded: true, speed: 0, recentImpact: 0,
    energyEmission: 0, energyObstructed: true, floorY: 624, platforms: [] };
  assert.equal(acheronReceivedSignal(input), null);
  const contact = { ...hunter, x: playerMedicalContactXFixtureV1(hunter, receiver) };
  assert.deepEqual(acheronReceivedSignal({ ...input, hunter: contact }), { kind: "contact", strength: 1 });
  assert.deepEqual(hunter, before, "the declaration must not mutate a live body or a sensing rule");
});
function injured(mode = "severe", initial = null) {
  const context = { ownerCreatedAt: owner, now: at, clanMarks: 0, isBadBlood: false, presence };
  const state = initial ?? (mode === "standard" ? emptyPlayerProstheticsV1(owner) :
    transactPlayerProstheticsV1(null, context, { id: "choose-mode", expectedRevision: 0, action: "set-mode", mode }).state);
  const result = recordPlayerSevereInjuryV1(state, owner, {
    id: "impact", sessionId: identity.sessionId, missionId: identity.missionId,
    slot: "right-arm", source: "boss-finisher", severity: "severed", at,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(result.ok, true, result.reason);
  return result.state;
}

test("the exact confirmed sortie reports reconstruction; an unrelated identity cannot claim its wound", () => {
  const state = injured(), before = structuredClone(state);
  assert.deepEqual(playerMedicalReturnViewV1(state, owner, identity, true), {
    status: "confirmed", slot: "right-arm", label: "Bras droit", condition: "Membre perdu · assistance disponible",
    needsCare: true, action: "reconstruct", movementPenaltyPercent: 6,
  });
  for (const other of [null, { ...identity, sessionId: "other-run" }, { ...identity, missionId: "jungle-vey" },
    { ...identity, completedAt: owner }]) assert.equal(playerMedicalReturnViewV1(state, owner, other, true), null);
  assert.deepEqual(state, before);
});

test("an unconfirmed writer result exposes no saved clinical diagnosis", () => {
  assert.deepEqual(playerMedicalReturnViewV1(injured(), owner, identity, false), { status: "pending" });
  assert.equal(playerMedicalReturnViewV1(null, owner, identity, false), null);
});

test("legacy, foreign, invalid and future medical records produce no return claim", () => {
  const state = injured();
  for (const raw of [null, {}, { ...state, version: 2 }, { ...state, ownerCreatedAt: at }])
    assert.equal(playerMedicalReturnViewV1(raw, owner, identity, true), null);
  assert.equal(playerMedicalReturnViewV1(state, at, identity, true), null);
});

test("standard and assisted medical returns offer care while preserving the natural arm", () => {
  for (const mode of ["standard", "assisted"]) {
    const state = injured(mode), view = playerMedicalReturnViewV1(state, owner, identity, true);
    assert.equal(state.limbs["right-arm"].condition, "disabled");
    assert.equal(view.action, "restore");
    assert.equal(view.movementPenaltyPercent, mode === "assisted" ? 0 : 6);
  }
});

test("stabilization and actual free treatment update the same return without deleting the loss or history", () => {
  const state = injured(), context = { ownerCreatedAt: owner, now: at, clanMarks: 0, isBadBlood: false, presence };
  const stabilized = transactPlayerProstheticsV1(state, context,
    { id: "stabilize", expectedRevision: state.revision, action: "stabilize", slot: "right-arm" });
  assert.equal(stabilized.ok, true);
  assert.equal(playerMedicalReturnViewV1(stabilized.state, owner, identity, true).movementPenaltyPercent, 3);
  const restored = transactPlayerProstheticsV1(stabilized.state, context,
    { id: "restore", expectedRevision: stabilized.state.revision, action: "restore", slot: "right-arm" });
  assert.equal(restored.ok, true); assert.equal(restored.clanMarks, 0);
  const view = playerMedicalReturnViewV1(restored.state, owner, identity, true);
  assert.equal(view.action, "none"); assert.equal(view.needsCare, false); assert.equal(view.movementPenaltyPercent, 0);
  assert.equal(restored.state.limbs["right-arm"].condition, "missing");
  assert.equal(restored.state.traumas.length, 1);
});

// Execute the original callbacks. React setters and unrelated reward services
// are controlled boundaries; the medical settlement and return identity are real.
// These tests qualify callback routing, not a played browser encounter.
const source = readFileSync(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function nativeCallback(name, environment) {
  attachGameClientPlanetaryWriteV1(environment);

  let declaration;
  function visit(node) {
    if ((ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node)) && node.name?.getText(ast) === name) declaration = node;
    else ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(declaration, `actual ${name} callback exists`);
  const expression = ts.isFunctionDeclaration(declaration) ? declaration.getText(ast) : declaration.initializer.arguments[0].getText(ast);
  const compiled = ts.transpileModule(`return (${expression});`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } });
  return new Function(...Object.keys(environment), compiled.outputText)(...Object.values(environment));
}
function returnedClient(hasTrauma, writeFails = false) {
  const mode = transactPlayerProstheticsV1(null, { ownerCreatedAt: owner, now: at, clanMarks: 0, isBadBlood: false, presence },
    { id: "choose-mode", expectedRevision: 0, action: "set-mode", mode: "severe" }).state;
  const initial = { createdAt: owner, prostheticsV1: mode, profile: { honor: 5, clanMarks: 0 },
    missionProgress: { [identity.missionId]: { attempts: 0 } } };
  const session = { ownerSaveCreatedAt: owner, missionId: identity.missionId, runId: identity.sessionId, encounterRun: 0, sequence: 0, configuration: {} };
  const result = { missionId: identity.missionId, outcome: "abandoned", secondWindUsed: hasTrauma, completedAt: at,
    ...(hasTrauma ? { playerAnatomicalTraumaV1: observePlayerAnatomicalTraumaV1({ enabled: true, customLevel: false,
      missionId: identity.missionId, attackId: "guardian-blade", encounterRun: 0, mode: "severe", elapsed: 15,
      healthBefore: 8, appliedDamage: 32, maxHealth: 100, shieldAbsorbed: false, secondWindTriggered: true }) } : {}) };
  const c = { fail: writeFails, writes: [], screens: [], cleared: [], messages: [], pending: null,
    failure: null, returnRunId: null, lastResult: null, captureWritePending: false, stored: structuredClone(initial) };
  const env = {
    retainUnchangedSaveReferencesV276, entry: { ownerCreatedAt: owner }, mimicryWriteAttemptRefV276: { current: null },
    saveRef: { current: initial }, sessionAliveRef: { current: true }, missionSettlementRef: { current: false },
    pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null },
    pendingTerminalWriteAttemptRef: { current: null }, activeHuntSessionRef: { current: session },
    nurseryWriteAttemptRef: { current: null }, pendingSocialWriteRef: { current: null },
    reserveCapturePendingUpdateRefV1: { current: null },
    setReserveCaptureWritePendingV1: value => { c.captureWritePending = value; },
    reserveIntakeStateChangedV1: nativeCallback("reserveIntakeStateChangedV1", {}),
    checkHuntSessionForSettlement: () => true,
    deliverHarvestV112: () => ({ ok: true }), huntCargoWasExtractedV1: () => false,
    settleCampaignHuntSupportV2: () => ({ ok: true }), settleCampaignFieldSupplyV3: () => ({ ok: true }),
    applyMissionResult: (save, result) => ({ ...save, missionProgress: {
      ...save.missionProgress, [result.missionId]: { attempts: save.missionProgress[result.missionId].attempts + 1 } } }),
    evaluateClanShipAccess: () => ({ allowed: true }), settlePlayerProstheticsHuntV1, settleApprenticeTrialV5,
    settleCampaignBiomaskV2, hunterBiomaskIdentityV2, normalizeHunterAppearanceV146,
    isJsonObject: nativeCallback("isJsonObject", {}),
    normalizePlanetInsertionPlan: () => null, settleCompanionResidenceMission: () => ({ accepted: true, changed: false }),
    settleTribunalReparationHuntV147: (_before, next) => next,
    setPendingHuntResult: value => { c.pending = value; }, setToast: value => c.messages.push(value),
    setSave: () => {}, setSaveFailure: value => { c.failure = value; },
    writeSaveWithStatus: next => {
      c.writes.push(next);
      if (!c.fail) c.stored = structuredClone(next);
      return { save: next, persisted: !c.fail, failure: c.fail ? "write-failed" : null };
    },
    clearHuntSession: () => { c.cleared.push(session.runId); env.activeHuntSessionRef.current = null; },
    setHuntResumePayload: () => {}, setHuntRuntimeSave: () => {}, setResumableHunt: () => {},
    setLastMedicalReturnRunIdV1: value => { c.returnRunId = value; },
    setLastResult: value => { c.lastResult = value; }, setLastRewardSummary: () => {}, setSelectedMission: () => {},
    setScreen: value => c.screens.push(value), playSound: () => {},
    mergeExplorationProgress: (_before, next) => next, isExplorationMission: () => false,
    loadActiveHuntSave: () => ({ save: { runId: session.runId }, failure: null }),
    reconcileSaveWrite: () => ({ status: "retry", save: null, failure: null }),
    clearActiveHuntSave: ({ expectedRunId }) => c.cleared.push(expectedRunId),
  };
  env.trackReserveCaptureWriteV1 = nativeCallback("trackReserveCaptureWriteV1", env);
  env.reconcileMimicryAttemptV276 = nativeCallback("reconcileMimicryAttemptV276", env);
  env.writeCampaignAfterMimicryV276 = nativeCallback("writeCampaignAfterMimicryV276", env);
  env.legacyHuntBiomaskIdentityV2 = nativeCallback("legacyHuntBiomaskIdentityV2", env);
  return Object.assign(c, { env, result, complete: nativeCallback("completeMission", env), persist: nativeCallback("persist", env),
    social: nativeCallback("persistSocialProgress", env) });
}

test("the actual GameClient callback keeps an ordinary abandonment on its direct deck route", () => {
  const c = returnedClient(false);
  c.complete(c.result, true);
  assert.deepEqual(c.screens, ["deck"]);
  assert.equal(c.lastResult, null); assert.equal(c.returnRunId, null);
  assert.deepEqual(c.cleared, [identity.sessionId]);
  assert.equal(c.stored.prostheticsV1.traumas.length, 0);
  assert.equal(c.stored.biomaskCampaignV2, undefined, "a legacy clinical return without mask evidence creates no mask ledger");
});

test("the actual GameClient callback gives a newly recorded wound its native debrief", () => {
  const c = returnedClient(true);
  c.complete(c.result, true);
  assert.deepEqual(c.screens, ["debrief"]);
  assert.equal(c.lastResult, c.result); assert.equal(c.returnRunId, identity.sessionId);
  assert.equal(c.stored.prostheticsV1.traumas.length, 1);
  assert.equal(playerMedicalReturnViewV1(c.stored.prostheticsV1, owner, identity, !c.failure).action, "reconstruct");
  c.complete(c.result, true);
  assert.equal(c.writes.length, 1, "a duplicate terminal callback cannot settle again");
});

test("an unconfirmed native return retains its lease and blocks medical changes until retry confirms it", () => {
  const c = returnedClient(true, true);
  c.complete(c.result, true);
  assert.deepEqual(c.screens, ["debrief"]);
  assert.equal(c.failure, "write-failed"); assert.deepEqual(c.cleared, []);
  assert.equal(c.env.pendingTerminalRunRef.current, identity.sessionId);
  assert.equal(c.stored.prostheticsV1.traumas.length, 0, "the durable campaign is unchanged");
  assert.deepEqual(playerMedicalReturnViewV1(c.env.saveRef.current.prostheticsV1, owner, identity, !c.failure), { status: "pending" });
  assert.equal(c.social({ prostheticsV1: c.env.saveRef.current.prostheticsV1 }), false,
    "physical treatment cannot publish a dossier over the pending hunt return");
  c.complete(c.result, true);
  assert.equal(c.writes.length, 1, "retrying the completed callback does not invent a second attempt");
  c.fail = false;
  c.persist(c.env.saveRef.current);
  assert.equal(c.failure, null); assert.equal(c.env.pendingTerminalRunRef.current, null);
  assert.deepEqual(c.cleared, [identity.sessionId]);
  assert.equal(c.stored.missionProgress[identity.missionId].attempts, 1);
  assert.equal(c.stored.prostheticsV1.traumas.length, 1);
  assert.equal(playerMedicalReturnViewV1(c.stored.prostheticsV1, owner, identity, !c.failure).status, "confirmed");
});

test("an unresolved capture writer protects the confirmed medical dossier from a different social action", () => {
  const c = returnedClient(true);
  c.complete(c.result, true);
  const medicalBefore = structuredClone(c.stored.prostheticsV1), writesBefore = c.writes.length;
  assert.equal(c.env.reserveCapturePendingUpdateRefV1.current, null);
  assert.equal(c.captureWritePending, false);
  // This is the pending writer boundary, not a played capture. Execute its
  // real tracker so both synchronous protection and rendered state participate.
  c.env.trackReserveCaptureWriteV1("pending-capture-command");
  assert.equal(c.social({ prostheticsV1: c.env.saveRef.current.prostheticsV1 }), false);
  assert.equal(c.writes.length, writesBefore);
  assert.deepEqual(c.stored.prostheticsV1, medicalBefore);
  assert.equal(c.env.reserveCapturePendingUpdateRefV1.current, "pending-capture-command");
  assert.equal(c.captureWritePending, true);
  assert.match(c.messages.at(-1), /capture attend sa confirmation/);
});
