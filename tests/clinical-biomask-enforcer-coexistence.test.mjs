import assert from "node:assert/strict";
import test from "node:test";
import { apprenticeTrialQaV5 } from "./helpers/apprentice-trial-v5-fixture.mjs";
import { enforcerEligibleCampaignV5, enforcerFixtureCanvasExportsV5 } from "./helpers/enforcer-pursuit-v5-fixture.mjs";
import { lifeClientSessionV5 } from "./helpers/game-client-life-v5.mjs";

// Compose actual clinical and mask reducers with the current GameClient
// departure/Enforcer closures and durable writer. The existing native fixture
// earns its warrant through combat and a physical return, not a forged ledger.
const modules = ["systems/enforcerPursuitV5", "systems/lifeActivitiesV2", "systems/galacticChronologyV1",
  "systems/mimicrySaveReferencesV276", "systems/blackGodV162", "systems/spaceRoutesV159", "systems/progression",
  "systems/honorTribunalV147", "systems/apprenticeFieldDossierV3",
  "systems/spaceRescuePresenceR1EF", "systems/spaceRescuePresenceR1EE", "systems/spaceRescueRecoveryPresenceR1EH",
  "systems/playerProstheticsV1", "systems/biomaskCampaignV2", "systems/biomaskLifecycleV1"];
const qa = await apprenticeTrialQaV5({ canvas: true, canvasExports: enforcerFixtureCanvasExportsV5,
  modules: modules.map(file => `app/game/${file}.ts`) });
const saves = qa.load("app/game/save.ts"), clinical = qa.load("app/game/systems/playerProstheticsV1.ts");
const masks = qa.load("app/game/systems/biomaskCampaignV2.ts"), lifecycle = qa.load("app/game/systems/biomaskLifecycleV1.ts");
const enforcer = qa.load("app/game/systems/enforcerPursuitV5.ts");
const api = Object.assign({}, saves, qa.load("app/game/data.ts"), qa.load("app/game/systems/apprenticeMentorshipV2.ts"),
  qa.load("app/game/systems/planetInsertion.ts"), qa.load("app/game/systems/apprenticeTrialV5.ts"),
  qa.load("app/game/systems/companionResidence.ts"), ...modules.map(file => qa.load(`app/game/${file}.ts`)));
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
Object.defineProperty(globalThis, "document", { configurable: true, value: { hidden: false, hasFocus: () => true } });
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { getGamepads: () => [] } });
test.after(() => {
  for (const [key, descriptor] of [["document", originalDocument], ["navigator", originalNavigator]])
    if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
});

function campaignWithIndependentHistories() {
  const save = enforcerEligibleCampaignV5(qa), owner = save.createdAt, now = "2026-12-10T12:06:00.000Z";
  const context = { ownerCreatedAt: owner, now, clanMarks: save.profile.clanMarks, isBadBlood: true,
    presence: { kind: "ship", roomId: "medbay", atTreatmentStation: true } };
  const severe = clinical.transactPlayerProstheticsV1(null, context,
    { id: "coexist-mode", expectedRevision: 0, action: "set-mode", mode: "severe" });
  assert.equal(severe.ok, true);
  const injured = clinical.recordPlayerSevereInjuryV1(severe.state, owner, {
    id: "coexist-clinical-trauma", sessionId: "coexist-prior-clinical-sortie", missionId: "ruins-ancient-guardian",
    slot: "right-arm", source: "boss-finisher", severity: "severed", at: now,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(injured.ok, true);
  const restored = clinical.transactPlayerProstheticsV1(injured.state, context,
    { id: "coexist-reconstruction", expectedRevision: injured.state.revision, action: "restore", slot: "right-arm" });
  assert.equal(restored.ok, true);
  assert.equal(restored.state.limbs["right-arm"].condition, "missing");
  assert.equal(restored.state.limbs["right-arm"].prosthesis.reason, "medical");
  assert.equal(restored.clanMarks, save.profile.clanMarks);

  const initialized = masks.initializeBiomaskCampaignV2(undefined, owner);
  assert.equal(initialized.ok, true);
  const start = masks.startBiomaskSortieV2(initialized.state, { ownerCreatedAt: owner, expectedRevision: 0,
    maskId: "jungle", missionId: "jungle-vey", runId: "coexist-prior-mask-sortie" });
  assert.equal(start.ok, true);
  const actor = { x: 90, y: 440, alive: true, grounded: true, dropPosition: { x: 114, y: 440 } };
  const runtime = lifecycle.damageBiomaskV1(start.flight.seed, { amount: 63, hit: "head" }, actor).state;
  const returned = masks.settleBiomaskSortieV2(start.state,
    masks.biomaskReturnFromRuntimeV2(start.flight, runtime, 12, "extracted"));
  assert.equal(returned.ok, true, returned.message);
  assert.equal(returned.state.pieces.find(piece => piece.maskId === "jungle").condition, 37);
  assert.equal(returned.state.activeSortie, null);
  return { ...save, prostheticsV1: restored.state, biomaskCampaignV2: returned.state };
}
const initial = campaignWithIndependentHistories();
const destination = save => enforcer.enforcerHuntDepartureV5(save, "jungle-vey");
const clone = value => JSON.parse(JSON.stringify(value));

function historySentinel(save) {
  return { medical: JSON.stringify(save.prostheticsV1), mask: JSON.stringify(save.biomaskCampaignV2),
    marks: save.profile.clanMarks, owner: save.createdAt };
}
function assertHistories(save, before, label) {
  assert.equal(save.createdAt, before.owner, label + ": same owner");
  assert.equal(JSON.stringify(save.prostheticsV1), before.medical, label + ": reconstruction and medical receipts are unchanged");
  assert.equal(JSON.stringify(save.biomaskCampaignV2), before.mask, label + ": wear and mask return receipt are unchanged");
  assert.equal(save.profile.clanMarks, before.marks, label + ": no unrelated clinical or mask debit");
}
function assertDurableAndPortable(host, before, label) {
  assertHistories(host.save, before, label + " host");
  const reloaded = saves.loadSaveWithStatus(host.storage, host.key);
  assert.equal(reloaded.loaded, true, reloaded.failure);
  assertHistories(reloaded.save, before, label + " reload");
  assert.deepEqual(reloaded.save.enforcerPursuitV5, host.save.enforcerPursuitV5, label + ": current Enforcer state is durable");
  const imported = saves.parseSaveImport(saves.exportSave(reloaded.save));
  assert.ok(imported.save, imported.failure);
  assertHistories(imported.save, before, label + " import");
  assert.deepEqual(imported.save.enforcerPursuitV5, host.save.enforcerPursuitV5, label + ": import keeps the same Enforcer state");
  assert.equal(enforcer.enforcerPursuitJusticeConsistentV5(imported.save), true);
}

test("actual Enforcer departure and surrender preserve clinical reconstruction and mask wear across failed writes, retry and import", () => {
  for (const fault of ["quota", "readback"]) {
    const host = lifeClientSessionV5(api, clone(initial)), before = historySentinel(host.save);
    host.storage.faults[fault] = true;
    assert.equal(host.scope.checkEnforcerDepartureV5(destination(host.save)), false);
    assert.equal(host.save.enforcerPursuitV5, undefined, "an unconfirmed departure exposes no active interception");
    assert.equal(host.trace.screens.length, 0);
    assertHistories(host.save, before, fault + " pending departure");
    host.storage.faults[fault] = false;
    assert.equal(host.scope.checkEnforcerDepartureV5(destination(host.save)), false);
    assert.equal(host.trace.screens.at(-1), "enforcer-pursuit");
    assert.ok(host.save.enforcerPursuitV5.active);
    assertDurableAndPortable(host, before, fault + " confirmed departure");

    const runId = host.save.enforcerPursuitV5.active.runId;
    assert.equal(host.scope.onEnforcerPursuitCommandV5({ type: "surrender", runId,
      expectedRevision: host.save.enforcerPursuitV5.revision }), true);
    assert.ok(host.save.justice.detention);
    assertDurableAndPortable(host, before, fault + " surrender");
    const last = host.save, command = { type: "settle", runId, expectedRevision: last.enforcerPursuitV5.revision };
    host.storage.faults.readback = true;
    assert.equal(host.scope.onEnforcerPursuitCommandV5(command), false);
    assert.equal(host.save, last, "an unconfirmed settlement retains the current host state");
    const writes = host.storage.writes.length;
    assert.equal(host.scope.onEnforcerPursuitCommandV5(command), true);
    assert.equal(host.storage.writes.length, writes, "the already stored settlement is acknowledged without a duplicate write");
    assert.equal(host.save.enforcerPursuitV5.active, null);
    assert.equal(host.trace.screens.at(-1), "justice");
    assertDurableAndPortable(host, before, fault + " settled interception");
    assert.equal(host.scope.onEnforcerPursuitCommandV5(command), false, "the same interception cannot settle twice");
  }
});

test("a live interception cannot admit deletion of either independent medical or mask history", () => {
  const host = lifeClientSessionV5(api, clone(initial)), before = historySentinel(host.save);
  host.scope.checkEnforcerDepartureV5(destination(host.save));
  assert.ok(host.save.enforcerPursuitV5.active);
  const durable = [...host.storage.values];
  for (const field of ["prostheticsV1", "biomaskCampaignV2"]) {
    const candidate = clone(host.save);
    delete candidate[field];
    const result = saves.writeSaveWithStatus(candidate, host.storage, host.key);
    assert.equal(result.persisted, false, field + ": deletion refused while Enforcer history remains valid");
    assert.equal(result.failure, "save-conflict");
    assert.deepEqual([...host.storage.values], durable, field + ": durable campaign remains intact");
  }
  assertDurableAndPortable(host, before, "refused history deletion");
});
