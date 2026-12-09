import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyPlayerProstheticsV1, inspectPlayerProstheticsV1, normalizePlayerProstheticsV1,
  transactPlayerProstheticsV1, recordPlayerSevereInjuryV1, playerTraumaFromFailedHuntV1,
  playerProstheticsEffectsV1, playerProstheticsSavePatchV1, quotePlayerProsthesisV1,
} from "../app/game/systems/playerProstheticsV1.ts";

const owner = "2026-12-08T10:00:00.000Z";
const at = "2026-12-08T12:00:00.000Z";
const clinic = { kind: "homeworld-interior", buildingId: "clan-lodge", pointId: "medbay-service", inInteractionRange: true };
const ship = { kind: "ship", roomId: "medbay", atTreatmentStation: true };
const context = extra => ({ ownerCreatedAt: owner, clanMarks: 80, isBadBlood: false, presence: clinic, now: at, ...extra });
const act = (state, command, extra = {}) => transactPlayerProstheticsV1(state, context(extra), {
  id: `action-${state?.revision ?? 0}`, expectedRevision: state?.revision ?? 0,
  electiveConsentKey: command.acknowledgeElective && command.slot && command.modelId
    ? quotePlayerProsthesisV1(state ?? emptyPlayerProstheticsV1(owner), command.slot, command.modelId, extra.isBadBlood ?? false)?.consentKey
    : undefined,
  ...command,
});
const event = extra => ({ id: "trauma-hunt-1", sessionId: "hunt-1", missionId: "m1", slot: "left-arm", source: "boss-finisher", severity: "serious", at, ...extra });
const wound = (state, extra = {}) => recordPlayerSevereInjuryV1(state, owner, event(extra), { confirmedSevere: true, protectedEncounter: false }).state;

test("legacy campaigns gain neither invented wounds, implants nor retrospective penalties", () => {
  assert.deepEqual(inspectPlayerProstheticsV1(undefined, owner), { status: "legacy", state: null });
  const fresh = emptyPlayerProstheticsV1(owner);
  assert.equal(fresh.traditionalistStanding, 0);
  assert.equal(fresh.traumas.length, 0);
  assert.equal(Object.values(fresh.limbs).filter(x => x.prosthesis).length, 0);
  assert.deepEqual(normalizePlayerProstheticsV1(JSON.parse(JSON.stringify(fresh)), owner), fresh);
});

test("severe trauma requires explicit campaign evidence; protected encounters and ordinary hits cause no persistent damage", () => {
  const fresh = emptyPlayerProstheticsV1(owner);
  assert.equal(recordPlayerSevereInjuryV1(fresh, owner, event(), { confirmedSevere: false, protectedEncounter: false }).ok, false);
  assert.equal(recordPlayerSevereInjuryV1(fresh, owner, event(), { confirmedSevere: true, protectedEncounter: true }).ok, false);
  assert.equal(recordPlayerSevereInjuryV1(fresh, owner, event({ source: "ordinary-hit" }), { confirmedSevere: true, protectedEncounter: false }).ok, false);
  assert.equal(recordPlayerSevereInjuryV1(fresh, owner, event({ source: "severe-incapacitation", severity: "severed" }), { confirmedSevere: true, protectedEncounter: false }).ok, false);
  assert.equal(fresh.limbs["left-arm"].condition, "sound");
});

test("medical reconstruction has zero cost and zero cultural penalty, including at the ship's medbay", () => {
  const injured = wound(null);
  const quote = quotePlayerProsthesisV1(injured, "left-arm", "clan-arm", false);
  assert.equal(quote.reason, "medical"); assert.equal(quote.cost, 0); assert.equal(quote.standingDelta, 0);
  const result = act(injured, { action: "install", slot: "left-arm", modelId: "clan-arm" }, { presence: ship, clanMarks: 0 });
  assert.equal(result.ok, true);
  assert.equal(result.clanMarks, 0);
  assert.equal(result.state.limbs["left-arm"].prosthesis.reason, "medical");
  assert.equal(result.state.limbs["left-arm"].condition, "missing");
  assert.equal(playerProstheticsEffectsV1(result.state).moveSpeedMultiplier, 1);
  assert.equal(result.state.traditionalistStanding, 0);
  assert.deepEqual(inspectPlayerProstheticsV1(result.state, owner).state, result.state);
});

test("free treatment can recover a disabled natural member without forcing an implant", () => {
  const injured = wound(null);
  const result = act(injured, { action: "restore", slot: "left-arm" }, { clanMarks: 0 });
  assert.equal(result.ok, true);
  assert.equal(result.state.limbs["left-arm"].condition, "sound");
  assert.equal(result.state.limbs["left-arm"].prosthesis, null);
  assert.equal(result.state.traumas.length, 1);
});

test("elective replacement needs the real clan workshop, explicit consent and enough marks", () => {
  const command = { action: "install", slot: "right-arm", modelId: "clan-arm" };
  assert.equal(act(null, command).reason, "elective-confirmation-required");
  assert.equal(act(null, { ...command, acknowledgeElective: true }, { presence: { kind: "remote" } }).reason, "not-at-workshop");
  assert.equal(act(null, { ...command, acknowledgeElective: true }, { presence: { ...clinic, inInteractionRange: false } }).ok, false);
  assert.equal(act(null, { ...command, acknowledgeElective: true }, { presence: ship }).reason, "full-workshop-required");
  assert.equal(act(null, { ...command, acknowledgeElective: true }, { clanMarks: 39 }).reason, "insufficient-marks");
  const result = act(null, { ...command, acknowledgeElective: true });
  assert.equal(result.ok, true); assert.equal(result.clanMarks, 40);
  assert.equal(result.state.traditionalistStanding, -4);
  assert.equal(result.state.limbs["right-arm"].prosthesis.reason, "elective");
  const profile = { clanMarks: 80, honor: 120, rankId: "elite", hunterName: "Test" };
  const patch = playerProstheticsSavePatchV1(result, profile);
  assert.equal(patch.profile.honor, 120); assert.equal(patch.profile.rankId, "elite");
  assert.equal(patch.profile.clanMarks, 40); assert.equal(profile.clanMarks, 80);
});

test("Bad Blood elective choice records its motive without traditionalist penalty", () => {
  const result = act(null, { action: "install", slot: "left-eye", modelId: "clan-eye", acknowledgeElective: true }, { isBadBlood: true });
  assert.equal(result.ok, true); assert.equal(result.clanMarks, 50);
  assert.equal(result.state.traditionalistStanding, 0);
  assert.deepEqual(result.state.electiveSlots, ["left-eye"]);
  assert.equal(inspectPlayerProstheticsV1(result.state, owner).status, "ready");
});

test("elective consent belongs to the reviewed owner, dossier, member, model and consequences", () => {
  const initial = emptyPlayerProstheticsV1(owner);
  const consentKey = quotePlayerProsthesisV1(initial, "left-arm", "clan-arm", true).consentKey;
  const command = { id: "reviewed-elective", expectedRevision: 0, action: "install", slot: "left-arm", modelId: "clan-arm",
    acknowledgeElective: true, electiveConsentKey: consentKey };
  const changedDossier = act(initial, { action: "set-mode", mode: "severe" }).state;
  const anotherOwner = emptyPlayerProstheticsV1(at);
  for (const [label, before, current, nextCommand] of [
    ["Bad Blood exemption ended", initial, context(), command],
    ["another campaign owner", anotherOwner, context({ ownerCreatedAt: at, isBadBlood: true }), command],
    ["new dossier with refreshed command revision", changedDossier, context({ isBadBlood: true }), { ...command, expectedRevision: changedDossier.revision }],
    ["another member at the same price", initial, context({ isBadBlood: true }), { ...command, slot: "right-arm" }],
    ["another reconstruction model", initial, context({ isBadBlood: true }), { ...command, slot: "left-eye", modelId: "clan-eye" }],
    ["bare boolean without a reviewed quote", initial, context({ isBadBlood: true }), { ...command, electiveConsentKey: undefined }],
  ]) {
    const snapshot = structuredClone(before);
    const rejected = transactPlayerProstheticsV1(before, current, nextCommand);
    assert.equal(rejected.ok, false, label);
    assert.equal(rejected.reason, "elective-quote-changed", label);
    assert.equal(rejected.clanMarks, current.clanMarks, label);
    assert.deepEqual(rejected.state, before, label);
    assert.deepEqual(before, snapshot, label);
  }
  const freshQuote = quotePlayerProsthesisV1(initial, "left-arm", "clan-arm", false);
  const consented = transactPlayerProstheticsV1(initial, context({ clanMarks: 100 }), { ...command, electiveConsentKey: freshQuote.consentKey });
  assert.equal(consented.ok, true);
  assert.equal(consented.clanMarks, 60, "an unrelated balance update does not invalidate identical quoted consequences");
  assert.equal(consented.state.traditionalistStanding, -4);
  assert.equal(consented.state.receipts.length, 1);
});

test("forced augmentation trauma is repaired without voluntary consent, payment or traditionalist sanction", () => {
  for (const mode of ["assisted", "standard", "severe"]) {
    const initial = mode === "standard" ? emptyPlayerProstheticsV1(owner) : act(null, { action: "set-mode", mode }).state;
    const injured = wound(initial, { source: "forced-augmentation", severity: "severed" });
    const quote = quotePlayerProsthesisV1(injured, "left-arm", "clan-arm", false);
    assert.equal(quote.needsConsent, false, mode);
    assert.equal(quote.consentKey, null, mode);
    const result = act(injured, { action: "install", slot: "left-arm", modelId: "clan-arm" }, { presence: ship, clanMarks: 0 });
    assert.equal(result.ok, true, mode);
    assert.equal(result.clanMarks, 0, mode);
    assert.equal(result.state.traditionalistStanding, 0, mode);
    assert.equal(result.state.limbs["left-arm"].prosthesis.reason, "medical", mode);
    assert.equal(result.state.traumas[0].source, "forced-augmentation", mode);
    assert.equal(inspectPlayerProstheticsV1(JSON.parse(JSON.stringify(result.state)), owner).status, "ready", mode);
  }
});

test("a repeated command cannot charge twice, and reusing its identity for a different action is refused", () => {
  const command = { id: "same-operation", expectedRevision: 0, action: "install", slot: "left-leg", modelId: "clan-leg", acknowledgeElective: true,
    electiveConsentKey: quotePlayerProsthesisV1(emptyPlayerProstheticsV1(owner), "left-leg", "clan-leg", false).consentKey };
  const first = transactPlayerProstheticsV1(null, context(), command);
  const repeated = transactPlayerProstheticsV1(first.state, context({ clanMarks: first.clanMarks }), command);
  assert.equal(repeated.ok, true); assert.equal(repeated.alreadyApplied, true);
  assert.equal(repeated.clanMarks, 40); assert.equal(repeated.state.traditionalistStanding, -4);
  assert.equal(repeated.state.receipts.length, 1);
  assert.equal(transactPlayerProstheticsV1(first.state, context(), { ...command, slot: "right-leg" }).reason, "command-id-conflict");
  assert.equal(transactPlayerProstheticsV1(first.state, context(), { ...command, id: "new-but-stale" }).reason, "stale");
});

test("recovery choices have an idempotent identity and cannot be changed through an old receipt", () => {
  const command = { id: "mode-choice", expectedRevision: 0, action: "set-mode", mode: "severe" };
  const first = transactPlayerProstheticsV1(null, context(), command);
  assert.equal(first.ok, true);
  assert.equal(transactPlayerProstheticsV1(first.state, context(), command).alreadyApplied, true);
  assert.equal(transactPlayerProstheticsV1(first.state, context(), { ...command, mode: "assisted" }).reason, "command-id-conflict");
  assert.equal(inspectPlayerProstheticsV1({ ...first.state, mode: "assisted" }, owner).status, "invalid");
});

test("repairs keep elective origin but never repeat its cost or cultural consequence", () => {
  const implanted = act(null, { action: "install", slot: "left-arm", modelId: "clan-arm", acknowledgeElective: true });
  const damaged = wound(implanted.state);
  assert.equal(damaged.limbs["left-arm"].prosthesis.damaged, true);
  const repaired = act(damaged, { action: "restore", slot: "left-arm" }, { clanMarks: implanted.clanMarks, presence: ship });
  assert.equal(repaired.ok, true); assert.equal(repaired.clanMarks, 40);
  assert.equal(repaired.state.traditionalistStanding, -4);
  assert.equal(repaired.state.limbs["left-arm"].prosthesis.reason, "elective");
  assert.equal(inspectPlayerProstheticsV1(repaired.state, owner).status, "ready");
});

test("limb loss is opt-in and its free replacement never pretends that the natural limb regenerated", () => {
  const standard = wound(null, { severity: "severed" });
  assert.equal(standard.limbs["left-arm"].condition, "disabled");
  const severe = act(null, { action: "set-mode", mode: "severe" }).state;
  const missing = wound(severe, { severity: "severed" });
  assert.equal(missing.limbs["left-arm"].condition, "missing");
  const repaired = act(missing, { action: "restore", slot: "left-arm" }, { clanMarks: 0 });
  assert.equal(repaired.ok, true); assert.equal(repaired.clanMarks, 0);
  assert.equal(repaired.state.limbs["left-arm"].condition, "missing");
  assert.equal(repaired.state.limbs["left-arm"].prosthesis.reason, "medical");
  assert.equal(playerProstheticsEffectsV1(repaired.state).moveSpeedMultiplier, 1);
});

test("one severe event per encounter, bounded movement effects, stabilization and assisted recovery", () => {
  const a = wound(null);
  const duplicate = recordPlayerSevereInjuryV1(a, owner, event({ id: "another-id", slot: "right-leg" }), { confirmedSevere: true, protectedEncounter: false });
  assert.equal(duplicate.reason, "already-applied"); assert.equal(duplicate.state.traumas.length, 1);
  const b = wound(a, { id: "second-trauma", sessionId: "hunt-2", slot: "right-leg" });
  const effect = playerProstheticsEffectsV1(b);
  assert.equal(effect.unresolvedInjuries, 2); assert.equal(effect.moveSpeedMultiplier, .94);
  assert.equal(effect.canMove, true); assert.equal(effect.canUseEssentialActions, true);
  const stable = act(a, { action: "stabilize", slot: "left-arm" }).state;
  assert.equal(playerProstheticsEffectsV1(stable).moveSpeedMultiplier, .97);
  const assisted = act(b, { action: "set-mode", mode: "assisted" }).state;
  assert.equal(playerProstheticsEffectsV1(assisted).moveSpeedMultiplier, 1);
  assert.equal(assisted.traumas.length, 2);
});

test("failed-hunt bridge requires failure plus spent second wind and never invents anatomical dismemberment", () => {
  const result = { missionId: "m1", outcome: "failed", secondWindUsed: true, completedAt: at };
  const trauma = playerTraumaFromFailedHuntV1(result, "m1-attempt-4");
  assert.equal(trauma.slot, "torso"); assert.equal(trauma.severity, "serious");
  assert.equal(playerTraumaFromFailedHuntV1({ ...result, outcome: "success" }, "a"), null);
  assert.equal(playerTraumaFromFailedHuntV1({ ...result, secondWindUsed: false }, "a"), null);
  assert.equal(playerTraumaFromFailedHuntV1(result, "a", true), null);
});

test("future, malformed and foreign dossiers reject writes rather than overwriting recoverable data", () => {
  const fresh = emptyPlayerProstheticsV1(owner);
  for (const [state, expected] of [[{ ...fresh, version: 2 }, "future"], [{ ...fresh, ownerCreatedAt: at }, "foreign"], [{ ...fresh, revision: NaN }, "invalid"]]) {
    assert.equal(act(state, { action: "set-mode", mode: "severe" }).reason, expected);
    assert.equal(playerProstheticsEffectsV1(state, owner).moveSpeedMultiplier, 1);
  }
  const implanted = act(null, { action: "install", slot: "left-arm", modelId: "clan-arm", acknowledgeElective: true }).state;
  assert.equal(inspectPlayerProstheticsV1({ ...implanted, electiveSlots: [] }, owner).status, "invalid");
  assert.equal(inspectPlayerProstheticsV1({ ...implanted, traditionalistStanding: 0 }, owner).status, "invalid");
  assert.equal(act(fresh, { action: "install", slot: "left-leg", modelId: "clan-arm", acknowledgeElective: true }).reason, "incompatible-model");
  const restored = normalizePlayerProstheticsV1(JSON.parse(JSON.stringify(implanted)), owner);
  assert.deepEqual(restored, implanted);
});
