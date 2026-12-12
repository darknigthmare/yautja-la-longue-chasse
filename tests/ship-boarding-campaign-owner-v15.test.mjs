import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";
import { build } from "esbuild";

// Execute the actual GameClient owner callbacks in the same realm as their
// production dependencies. Only React notifications and the unrelated screen
// gates are fixture bindings; the transaction, writer and reconciler are real.
const source = await readFile(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function callback(name) {
  let initializer;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name)
      initializer = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(initializer, "The production callback must exist: " + name);
  const expression = ts.isCallExpression(initializer) ? initializer.arguments[0] : initializer;
  assert.ok(ts.isArrowFunction(expression) || ts.isFunctionExpression(expression), name);
  return expression.getText(ast);
}
function nativeHelper(name) {
  const declarations = ast.statements.filter(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.equal(declarations.length, 1, "The production helper must exist exactly once: " + name);
  return declarations[0].getText(ast);
}
const compiled = await build({ stdin: { contents: `
import { attachGameClientPlanetaryWriteV1 } from "./tests/helpers/game-client-planetary-write-v1.mjs";
import { writeSaveWithStatus as writeCampaign, reconcileSaveWrite as reconcileCampaign,
  loadSaveWithStatus, SAVE_STORAGE_KEY } from "./app/game/save";
import { retainUnchangedSaveReferencesV276 } from "./app/game/systems/mimicrySaveReferencesV276";
import { archiveTransferPending } from "./app/game/systems/archiveTransferGuard";
import { firstInterstellarInFlightV173 } from "./app/game/systems/firstInterstellarV173";
import { tribunalBlocksChroniclePromotionV147 } from "./app/game/systems/honorTribunalV147";
import { getChronicleRank } from "./app/game/systems/clanChronicle";
import { isExplorationMission } from "./app/game/systems/explorationProgress";
import { hardcoreStatusV155 } from "./app/game/systems/hardcoreV155";
import { confirmedMainlineYearV1 } from "./app/game/systems/galacticChronologyV1";
import { historicalDepartureOnArrivalV1 } from "./app/game/systems/historicalDepartureV1";
import { temporalDepartureWarningV1, temporalDeparturePreflightBlockV1,
  temporalHistoricalSaveIntegrityV1, temporalConsentMatchesV1,
  temporalWarningFingerprintV1 } from "./app/game/systems/temporalDepartureWarningV1";
import { inspectSpaceRoutesV159 } from "./app/game/systems/spaceRoutesV159";
import { settleBoardingSupportV14 } from "./app/game/systems/shipBoardingSupportCampaignV14";
import { settleBoardingBiomaskV3 } from "./app/game/systems/biomaskBoardingV3";
import { prepareSpaceTravelContactSettlementV15 } from "./app/game/systems/shipBoardingCampaignSettlementV15";
export { createBoardingCampaignV15, createBoardingResultFixtureV15 } from "./scripts/fixtures/ship-boarding-campaign-v15";
export { pendingSpaceTravelContactV1 } from "./app/game/systems/spaceTravelBoardingV1";
export { spacePersonalShipV159 } from "./app/game/systems/spaceRoutesV159";
export { writeCampaign, loadSaveWithStatus, SAVE_STORAGE_KEY };
${nativeHelper("reserveIntakeStateChangedV1")}
export function owner(save, storage, options = {}) {
  const saveRef = { current: save };
  const { planetaryWriteStateRefV1, planetaryWriterOwnsRefV1, planetaryClockRefV1, readPlanetaryClockV1 }
    = attachGameClientPlanetaryWriteV1({ saveRef });
  const entry = { ownerCreatedAt: options.ownerCreatedAt ?? save.createdAt };
  const sessionAliveRef = { current: options.alive !== false };
  const campaignOperationRef = { current: options.operation ?? null };
  const pendingSocialWriteRef = { current: null };
  const mimicryWriteAttemptRefV276 = { current: null };
  const reserveCapturePendingUpdateRefV1 = { current: null };
  const pendingTrophyCommitRef = { current: options.trophyCommit ?? null };
  const pendingTerminalRunRef = { current: options.terminalRun ?? null };
  const pendingTemporalProgressionRefV1 = { current: null };
  const setPendingTemporalProgressionV1 = value => { pendingTemporalProgressionRefV1.current = value; };
  const activeHuntSessionRef = { current: null };
  const settingsOpen = options.settingsOpen ?? false;
  const trophyWorkshop = options.trophyWorkshop ?? null;
  const archiveTransferBusy = options.archiveTransferBusy ?? false;
  const archiveRecoveryIssue = options.archiveRecoveryIssue ?? null;
  const campaignSaveBusy = options.campaignSaveBusy ?? false;
  const window = { localStorage: storage };
  const events = { toasts: [], failures: [], saves: [], writes: 0, reconciles: 0, captureWritePending: false };
  const setReserveCaptureWritePendingV1 = value => { events.captureWritePending = value; };
  const setToast = value => events.toasts.push(value);
  const setSaveFailure = value => events.failures.push(value);
  const setSave = value => events.saves.push(value);
  const writeSaveWithStatus = next => { events.writes++; return writeCampaign(next, storage); };
  const reconcileSaveWrite = (attempt, ownerCreatedAt) => {
    events.reconciles++; return reconcileCampaign(attempt, ownerCreatedAt, storage);
  };
  const reconcileHuntWrite = () => { throw new Error("No planetary hunt is mounted in this boarding owner fixture"); };
  const explorationWriteFailure = reconcileHuntWrite;
  let spaceTravelBoardingV1 = options.boarding ?? null;
  const setSpaceTravelBoardingV1 = value => {
    spaceTravelBoardingV1 = typeof value === "function" ? value(spaceTravelBoardingV1) : value;
  };
  const trackReserveCaptureWriteV1 = ${callback("trackReserveCaptureWriteV1")};
  const reconcileMimicryAttemptV276 = ${callback("reconcileMimicryAttemptV276")};
  const writeCampaignAfterMimicryV276 = ${callback("writeCampaignAfterMimicryV276")};
  const persistSocialProgress = ${callback("persistSocialProgress")};
  const spaceRouteRefusalV159 = ${callback("spaceRouteRefusalV159")};
  const settleSpaceTravelContactV1 = ${callback("settleSpaceTravelContactV1")};
  const concludeSpaceTravelBoardingV1 = ${callback("concludeSpaceTravelBoardingV1")};
  return { saveRef, pendingSocialWriteRef, reserveCapturePendingUpdateRefV1, planetaryWriteStateRefV1, events, settle: settleSpaceTravelContactV1,
    persist: persistSocialProgress, conclude: concludeSpaceTravelBoardingV1,
    boarding: () => spaceTravelBoardingV1 };
}
`, resolveDir: fileURLToPath(new URL("../", import.meta.url)), loader: "ts" },
bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].text).toString("base64"));

function storageView(bytes = new Map()) {
  const faults = { refusePrimary: false, failConfirmation: false, unreadConfirmation: false };
  const storage = {
    get length() { return bytes.size; },
    key: index => [...bytes.keys()][index] ?? null,
    getItem(key) {
      if (key === api.SAVE_STORAGE_KEY && faults.unreadConfirmation) {
        faults.unreadConfirmation = false;
        throw new Error("The primary was written but its confirmation read failed");
      }
      return bytes.get(key) ?? null;
    },
    setItem(key, value) {
      if (key === api.SAVE_STORAGE_KEY && faults.refusePrimary) throw new Error("Controlled storage quota refusal");
      bytes.set(key, String(value));
      if (key === api.SAVE_STORAGE_KEY && faults.failConfirmation) {
        faults.failConfirmation = false;
        faults.unreadConfirmation = true;
      }
    },
    removeItem: key => bytes.delete(key),
    clear: () => bytes.clear(),
  };
  return { storage, bytes, faults };
}
function fixture(options = {}) {
  const memory = storageView();
  const written = api.writeCampaign(api.createBoardingCampaignV15(), memory.storage);
  assert.equal(written.persisted, true, written.failure);
  const loaded = api.loadSaveWithStatus(memory.storage);
  assert.equal(loaded.loaded, true);
  const contact = api.pendingSpaceTravelContactV1(loaded.save.spaceRoutesV159, api.spacePersonalShipV159(loaded.save));
  assert.ok(contact);
  const result = api.createBoardingResultFixtureV15(loaded.save);
  const resolution = { kind: "boarding", contactId: contact.contactId, tripId: contact.tripId, result };
  const client = api.owner(loaded.save, memory.storage, options);
  return { ...memory, ...client, contact, result, resolution,
    initial: loaded.save, disk: () => JSON.parse(memory.bytes.get(api.SAVE_STORAGE_KEY)) };
}
function assertSettled(save, initial, contact) {
  assert.equal(save.profile.clanMarks, initial.profile.clanMarks + 60);
  assert.equal(save.spaceBoardingResumeV4, null);
  assert.equal(save.spaceBoardingJournalV2.entries.length, 1);
  const entry = save.spaceBoardingJournalV2.entries[0];
  assert.equal(entry.tripId, contact.tripId);
  assert.equal(entry.contactId, contact.contactId);
  assert.equal(entry.crewExtractedV6, 2);
  assert.equal(entry.captivesRescuedV10, 1);
  assert.equal(save.expeditionRoster.members.find(member => member.id === "karhek").availability, "recovering");
  assert.equal(save.expeditionRoster.members.find(member => member.id === "saketh").availability, "ready");
  assert.equal(api.pendingSpaceTravelContactV1(save.spaceRoutesV159, api.spacePersonalShipV159(save)), null);
}

test("the actual GameClient owner writes the complete settlement once and refuses the same stale callback", () => {
  const f = fixture();
  assert.equal(f.settle(f.resolution, f.contact), true);
  assertSettled(f.saveRef.current, f.initial, f.contact);
  assertSettled(f.disk(), f.initial, f.contact);
  assert.equal(f.events.writes, 1);
  const bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
  assert.equal(f.settle(f.resolution, f.contact), false);
  assert.equal(f.events.writes, 1);
  assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
});

test("a planetary save awaiting confirmation prevents boarding from overwriting it", () => {
  const f = fixture(), bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
  f.planetaryWriteStateRefV1.current.pending = { key: "clock", candidate: f.initial };
  assert.equal(f.settle(f.resolution, f.contact), false);
  assert.equal(f.events.writes, 0);
  assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
  f.planetaryWriteStateRefV1.current.pending = null;
  assert.equal(f.settle(f.resolution, f.contact), true);
  assert.equal(f.events.writes, 1);
  assertSettled(f.disk(), f.initial, f.contact);
});

test("a refused primary preserves all old campaign fields and the actual owner retries its exact receipt", () => {
  const f = fixture(), bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
  f.faults.refusePrimary = true;
  assert.equal(f.settle(f.resolution, f.contact), false);
  assert.equal(f.saveRef.current, f.initial);
  assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
  assert.equal(f.events.saves.length, 0);
  assert.ok(f.pendingSocialWriteRef.current);
  f.faults.refusePrimary = false;
  assert.equal(f.settle(f.resolution, f.contact), true);
  assert.equal(f.events.reconciles, 1);
  assert.equal(f.pendingSocialWriteRef.current, null);
  assertSettled(f.saveRef.current, f.initial, f.contact);
  assertSettled(api.loadSaveWithStatus(f.storage).save, f.initial, f.contact);
});

test("a committed primary with failed confirmation is acknowledged by the real GameClient retry without another write", () => {
  const f = fixture();
  f.faults.failConfirmation = true;
  assert.equal(f.settle(f.resolution, f.contact), false);
  assert.equal(f.saveRef.current, f.initial);
  assert.equal(f.events.saves.length, 0);
  assert.ok(f.pendingSocialWriteRef.current);
  assertSettled(f.disk(), f.initial, f.contact);
  const bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
  assert.equal(f.settle(f.resolution, f.contact), true);
  assert.equal(f.events.writes, 1);
  assert.equal(f.events.reconciles, 1);
  assert.equal(f.pendingSocialWriteRef.current, null);
  assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
  assertSettled(f.saveRef.current, f.initial, f.contact);
  assert.equal(f.settle(f.resolution, f.contact), false);
  assert.equal(f.events.writes, 1);
});

test("recovering a written boarding refuses a different stale request before it can erase the recovered progress", () => {
  const f = fixture();
  f.faults.failConfirmation = true;
  assert.equal(f.settle(f.resolution, f.contact), false);
  const bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
  assert.equal(f.persist({ profile: { ...f.initial.profile, hunterName: "Another pending action" } }), false);
  assert.equal(f.events.writes, 1);
  assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
  assertSettled(f.saveRef.current, f.initial, f.contact);
  assert.equal(f.pendingSocialWriteRef.current, null);
  assert.notEqual(f.saveRef.current.profile.hunterName, "Another pending action");
});

test("the actual GameClient callback preserves a separately confirmed owner write instead of paying a stale result", () => {
  const f = fixture();
  const peer = storageView(f.bytes);
  const loadedPeer = api.loadSaveWithStatus(peer.storage);
  assert.equal(loadedPeer.loaded, true);
  const changed = api.writeCampaign({ ...loadedPeer.save,
    profile: { ...loadedPeer.save.profile, hunterName: "Confirmed by the other owner" } }, peer.storage);
  assert.equal(changed.persisted, true, changed.failure);
  const bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
  assert.equal(f.settle(f.resolution, f.contact), false);
  assert.equal(f.events.failures.at(-1), "save-conflict");
  assert.equal(f.saveRef.current, f.initial);
  assert.equal(f.pendingSocialWriteRef.current, null);
  assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
  assert.equal(f.disk().spaceBoardingJournalV2 ?? null, null);
});

test("the actual GameClient launch identity and every relevant session gate refuse settlement before storage", () => {
  const blocked = [
    { alive: false }, { ownerCreatedAt: "foreign-owner" }, { operation: {} },
    { settingsOpen: true }, { trophyWorkshop: {} }, { archiveTransferBusy: true },
    { archiveRecoveryIssue: "pending" }, { campaignSaveBusy: true },
    { trophyCommit: {} }, { terminalRun: {} },
  ];
  for (const options of blocked) {
    const f = fixture(options), bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
    assert.equal(f.settle(f.resolution, f.contact), false, JSON.stringify(options));
    assert.equal(f.events.writes, 0);
    assert.equal(f.saveRef.current, f.initial);
    assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
  }
  const f = fixture(), bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
  assert.equal(f.settle(f.resolution, { ...f.contact, seed: f.contact.seed + 1 }), false);
  assert.equal(f.events.writes, 0);
  assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
});

test("closing the actual already-recorded native report performs no second settlement or campaign write", () => {
  const f = fixture();
  assert.equal(f.settle(f.resolution, f.contact), true);
  const bytes = f.bytes.get(api.SAVE_STORAGE_KEY);
  const client = api.owner(f.saveRef.current, f.storage, {
    boarding: { contact: f.contact, fighting: true, result: f.result, resultRecordedV13: true },
  });
  client.conclude(f.contact, f.result);
  assert.equal(client.boarding(), null);
  assert.equal(client.events.writes, 0);
  assert.equal(client.events.toasts.length, 0);
  assert.equal(f.bytes.get(api.SAVE_STORAGE_KEY), bytes);
});
