import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import ts from "typescript";

// Extract the actual campaign boundaries, rather than duplicating their ordering
// or substituting a successful save. Only storage faults and React setters are
// controlled here; campaign/sidecar persistence and settlement remain native.
const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/GameClient.tsx", "utf8");
const ast = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const callbacks = ["reconcileHuntWrite", "reconcileMimicryAttemptV276", "writeCampaignAfterMimicryV276",
  "persist", "commitMimicryProgramV276", "checkHuntSessionForSettlement", "clearHuntSession",
  "persistExplorationProgress", "completeMission", "updateSettings"];
function implementation(name, named = false) {
  const found = [];
  function visit(node) {
    if (named && ts.isFunctionDeclaration(node) && node.name?.text === name) found.push(node.getText(ast));
    if (!named && ts.isVariableDeclaration(node) && node.name.getText(ast) === name && node.initializer &&
      ts.isCallExpression(node.initializer) && ts.isArrowFunction(node.initializer.arguments[0]))
      found.push(node.initializer.arguments[0].getText(ast));
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(found.length, 1, `one production implementation of ${name}`);
  return found[0];
}
const built = await build({ stdin: { contents: `
import {attachGameClientPlanetaryWriteV1} from "../../tests/helpers/game-client-planetary-write-v1.mjs";
import {defaultSave,writeSaveWithStatus as nativeWrite,reconcileSaveWrite as nativeReconcile,
  loadSaveWithStatus,applyMissionResult as nativeApply,normalizeHunterAppearanceV146} from './save';
import {MISSION_BY_ID} from './data';
import {createMimicryProfileV276} from './systems/mimicryProfileV276';
import {mimicryCapturedGoalsV276} from './systems/mimicryCapturedGoalsV276';
import {availableMimicryClipsV275} from './systems/mimicryTrapsV275';
import {retainUnchangedSaveReferencesV276} from './systems/mimicrySaveReferencesV276';
import {isExplorationMission,mergeExplorationProgress,explorationForMission} from './systems/explorationProgress';
import {loadActiveHuntSave as nativeLoadHunt,clearActiveHuntSave as nativeClearHunt,
  writeActiveHuntSave,ACTIVE_HUNT_STORAGE_KEY} from './systems/activeHuntSave';
import {settleCampaignHuntSupportV2} from './huntSupportCampaignV2';
import {settleCampaignFieldSupplyV3} from './fieldSupplyCampaignV3';
import {settleCampaignBiomaskV2} from './biomaskCampaignBridgeV2';
import {hunterBiomaskIdentityV2} from './systems/biomaskIdentityV2';
import {settleApprenticeTrialV5} from './systems/apprenticeTrialV5';
import {deliverHarvestV112} from './systems/harvestInventoryV112';
import {huntCargoWasExtractedV1} from './systems/huntRetreatV1';
import {evaluateClanShipAccess,settleClanShipMission} from './systems/clanShipOperations';
import {settlePlayerProstheticsHuntV1} from './systems/playerProstheticsV1';
import {normalizePlanetInsertionPlan,settleExpeditionOutcome} from './systems/planetInsertion';
import {isShipId} from './shipCatalogue';
import {settleCompanionResidenceMission} from './systems/companionResidence';
import {settleQueenHuntMissionV163} from './systems/queenHuntV163';
import {settleTribunalReparationHuntV147} from './systems/tribunalReparationHuntV147';
export {defaultSave,nativeWrite,loadSaveWithStatus,writeActiveHuntSave,ACTIVE_HUNT_STORAGE_KEY,MISSION_BY_ID};
${implementation("explorationWriteFailure", true)}
${implementation("isJsonObject", true)}
${implementation("legacyHuntBiomaskIdentityV2", true)}
export function createCampaignHarness(host) {
  const entry={ownerCreatedAt:host.save.createdAt},ui={save:host.save,failure:null,pendingHuntResult:null,
    toasts:[],screen:'hunt',settlements:0,writes:[],clears:[]};
  const refs={saveRef:{current:host.save},sessionAliveRef:{current:true},
    activeHuntSessionRef:{current:host.session},activeHuntWriteFailureRef:{current:null},
    mimicryWriteAttemptRefV276:{current:null},campaignOperationRef:{current:null},
    pendingTrophyCommitRef:{current:null},nurseryWriteAttemptRef:{current:null},
    pendingSocialWriteRef:{current:null},reserveCapturePendingUpdateRefV1:{current:null},pendingTerminalRunRef:{current:null},
    pendingTerminalWriteAttemptRef:{current:null},missionSettlementRef:{current:false}};
  const {saveRef,sessionAliveRef,activeHuntSessionRef,activeHuntWriteFailureRef,
    mimicryWriteAttemptRefV276,campaignOperationRef,pendingTrophyCommitRef,nurseryWriteAttemptRef,
    pendingSocialWriteRef,reserveCapturePendingUpdateRefV1,pendingTerminalRunRef,pendingTerminalWriteAttemptRef,missionSettlementRef}=refs;
  const {planetaryWriteStateRefV1,planetaryWriterOwnsRefV1,planetaryClockRefV1,readPlanetaryClockV1}=attachGameClientPlanetaryWriteV1(refs);
  const setSave=next=>{ui.save=next;},setSaveFailure=next=>{ui.failure=next;};
  const setToast=message=>ui.toasts.push(message),setPendingHuntResult=next=>{ui.pendingHuntResult=next;};
  const setNurseryPersistenceError=next=>{ui.nurseryError=next;};
  const setHuntResumePayload=next=>{ui.resume=next;},setHuntRuntimeSave=next=>{ui.runtime=next;};
  const setResumableHunt=next=>{ui.resumable=next;},setSelectedMission=next=>{ui.selected=next;};
  const setScreen=next=>{ui.screen=next;},setLastResult=next=>{ui.result=next;};
  const setLastRewardSummary=next=>{ui.rewards=next;},playSound=next=>{ui.sound=next;};
  const setLastMedicalReturnRunIdV1=next=>{ui.medicalReturnRunId=next;};
  const writeSaveWithStatus=next=>{const result=nativeWrite(next,host.storage,host.key);ui.writes.push(result);return result;};
  const reconcileSaveWrite=(attempt,owner)=>nativeReconcile(attempt,owner,host.storage,host.key);
  const loadActiveHuntSave=()=>nativeLoadHunt({storage:host.storage});
  const clearActiveHuntSave=options=>{
    const result=nativeClearHunt({...options,storage:host.storage});
    ui.clears.push({result,primary:host.storage.disk.get(host.key)});return result;
  };
  const applyMissionResult=(...args)=>{ui.settlements++;return nativeApply(...args);};
  ${callbacks.map(name => `const ${name}=${implementation(name)};`).join("\n")}
  return {refs,ui,${callbacks.join(",")}};
}
`, resolveDir: root + "app/game", loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node",
  logLevel: "silent" });
const loaded = { exports: {} };
// One realm keeps the native plain-object validators intact. No browser globals
// or GameClient mount are needed for these extracted synchronous boundaries.
new Function("module", "exports", "require", built.outputFiles[0].text)(loaded, loaded.exports, createRequire(import.meta.url));
const m = loaded.exports;
const key = "mimicry-campaign-boundary-v276";
const owner = "2026-12-09T14:00:00.000Z";
const missionId = "jungle-vey";
const requested = { version: 1,
  "audio-decoy": { clipId: "yautja-roar", trigger: "repeat", placement: "corpse" },
  snare: { clipId: "yautja-click", trigger: "proximity", placement: "ground" } };
const discovery = { abilityIds: [], openedGateIds: [], secretIds: [], discoveredRoomIds: ["jungle-pilot-underpass"] };

function storage(disk = new Map()) {
  return { disk, fault: null, blocked: false, lostRead: false,
    get length() { return disk.size; }, key: index => [...disk.keys()][index] ?? null,
    getItem(name) {
      if (name === key && (this.blocked || this.lostRead)) {
        this.lostRead = false; throw Error("QA primary read unavailable");
      }
      return disk.get(name) ?? null;
    },
    setItem(name, value) {
      const fault = name === key ? this.fault : null;
      if (name === key) this.fault = null;
      if (fault === "before") throw Error("QA primary setItem refused");
      disk.set(name, value);
      if (fault === "after") this.lostRead = true;
    },
    removeItem: name => disk.delete(name), clear: () => disk.clear(),
  };
}
function fixture() {
  const store = storage();
  const seeded = m.nativeWrite(m.defaultSave(owner), store, key);
  assert.equal(seeded.persisted, true, seeded.failure);
  const session = { ownerSaveCreatedAt: owner, missionId, difficultyId: "hunter", encounterRun: 0,
    runId: "mimicry-campaign-run-v276", sequence: 1, startedAt: "2026-12-09T14:01:00.000Z",
    configuration: {}, lastAttempted: null, lastPersisted: null };
  const checkpoint = m.writeActiveHuntSave({ version: 1, runtimeRevision: 1,
    ...session, savedAt: "2026-12-09T14:02:00.000Z", snapshot: { nativeFixture: "campaign-boundary" },
    retryCheckpoint: null }, { storage: store });
  assert.equal(checkpoint.persisted, true, checkpoint.failure);
  session.lastPersisted = checkpoint.save;
  const h = m.createCampaignHarness({ save: seeded.save, session, storage: store, key });
  return { ...h, store, session, saved: () => JSON.parse(store.disk.get(key)),
    sidecar: () => store.disk.get(m.ACTIVE_HUNT_STORAGE_KEY) ?? null };
}
function result() {
  const mission = m.MISSION_BY_ID[missionId];
  return { missionId, difficultyId: "hunter", outcome: "success", score: 80, scans: 3,
    elapsedSeconds: 180, kills: 3, secondWindUsed: false, honorEvents: [], trophyQuality: "elite",
    completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === "extract").map(item => item.id),
    completedAt: "2026-12-09T14:05:00.000Z" };
}
function expectProgram(save) { assert.deepEqual(save.mimicryProfileV276, { version: 1, owner, program: requested }); }
function expectSettledOnce(f) {
  expectProgram(f.saved());
  assert.equal(f.saved().missionProgress[missionId].attempts, 1);
  assert.equal(f.saved().missionProgress[missionId].completions, 1);
  assert.equal(f.ui.settlements, 1, "terminal callback applies native rewards once");
  assert.equal(f.ui.medicalReturnRunId, f.session.runId, "the integrated medical return remains bound to this settled hunt");
  assert.equal(f.sidecar(), null, "native sidecar retires only after campaign confirmation");
  assert.equal(f.refs.pendingTerminalRunRef.current, null);
  assert.equal(f.refs.pendingTerminalWriteAttemptRef.current, null);
  assert.equal(f.refs.mimicryWriteAttemptRefV276.current, null);
  assert.equal(f.ui.failure, null);
  assert.equal(f.ui.clears.length, 1);
  assert.equal(JSON.parse(f.ui.clears[0].primary).missionProgress[missionId].attempts, 1,
    "terminal campaign bytes exist before the hunt is cleared");
}

for (const fault of [null, "after"]) test(`program ${fault ? "readback reconciliation" : "confirmation"} preserves unchanged hunt dependency identities`, () => {
  const f = fixture(), before = f.refs.saveRef.current;
  f.store.fault = fault;
  assert.equal(f.commitMimicryProgramV276(requested), fault === null);
  if (fault) {
    assert.strictEqual(f.refs.saveRef.current, before, "unconfirmed values do not become active");
    assert.equal(f.reconcileMimicryAttemptV276(), null);
  }
  expectProgram(f.saved()); expectProgram(f.refs.saveRef.current);
  for (const field of ["loadout", "inventory", "appearance", "exploration", "settings"])
    assert.strictEqual(f.refs.saveRef.current[field], before[field], `${field} cannot restart an unchanged admitted hunt`);
  assert.equal(f.refs.mimicryWriteAttemptRefV276.current, null);
});

test("refusal before setItem can be followed by a discovery and settings without stranding the program retry", () => {
  const f = fixture(), before = f.refs.saveRef.current;
  f.store.fault = "before";
  assert.equal(f.commitMimicryProgramV276(requested), false);
  assert.equal(f.ui.failure, "write-failed");
  assert.strictEqual(f.refs.saveRef.current, before);
  assert.equal(f.saved().mimicryProfileV276, undefined);
  f.persistExplorationProgress(discovery);
  assert.equal(f.refs.mimicryWriteAttemptRefV276.current, null);
  assert.ok(f.saved().exploration.discoveredRoomIds.includes("jungle-pilot-underpass"));
  f.updateSettings({ musicVolume: 0.21 });
  assert.equal(f.saved().settings.musicVolume, 0.21);
  assert.equal(f.commitMimicryProgramV276(requested), true);
  expectProgram(f.saved());
  assert.ok(f.saved().exploration.discoveredRoomIds.includes("jungle-pilot-underpass"));
  assert.equal(f.ui.failure, null);
});

test("an accepted program with lost readback is reconciled before discovery and an older settings snapshot", () => {
  const f = fixture(), old = f.refs.saveRef.current;
  f.store.fault = "after";
  assert.equal(f.commitMimicryProgramV276(requested), false);
  expectProgram(f.saved());
  assert.equal(old.mimicryProfileV276, undefined);
  f.persistExplorationProgress(discovery);
  expectProgram(f.saved());
  assert.equal(f.refs.mimicryWriteAttemptRefV276.current, null);
  f.persist({ ...old, settings: { ...old.settings, musicVolume: 0.27 } });
  expectProgram(f.saved());
  assert.ok(f.saved().exploration.discoveredRoomIds.includes("jungle-pilot-underpass"));
  assert.equal(f.saved().settings.musicVolume, 0.27);
  assert.equal(f.ui.failure, null);
});

test("a terminal callback directly reconciles the accepted program before settling native rewards", () => {
  const f = fixture();
  f.store.fault = "after";
  assert.equal(f.commitMimicryProgramV276(requested), false);
  f.completeMission(result());
  expectSettledOnce(f);
  const settled = f.store.disk.get(key);
  f.completeMission(result());
  assert.equal(f.ui.settlements, 1);
  assert.equal(f.store.disk.get(key), settled);
});

for (const terminalFault of ["before", "after"]) test(`pending program read and terminal ${terminalFault}-setItem failure recover through the real global retry`, () => {
  const f = fixture(), terminal = result();
  f.store.fault = "after";
  assert.equal(f.commitMimicryProgramV276(requested), false);
  const receipt = f.refs.mimicryWriteAttemptRefV276.current;
  f.store.blocked = true;
  f.completeMission(terminal);
  assert.strictEqual(f.ui.pendingHuntResult.result, terminal, "retain the raw result while storage is unreadable");
  assert.equal(f.refs.missionSettlementRef.current, false, "do not consume the settlement guard on refusal");
  assert.equal(f.refs.pendingTerminalRunRef.current, null);
  assert.equal(f.refs.pendingTerminalWriteAttemptRef.current, null, "a read refusal is not a native write receipt");
  assert.strictEqual(f.refs.mimicryWriteAttemptRefV276.current, receipt);
  assert.equal(f.ui.settlements, 0);
  assert.equal(f.ui.writes.length, 1);
  assert.ok(f.sidecar());
  f.persistExplorationProgress(discovery);
  f.updateSettings({ musicVolume: 0.11 });
  assert.equal(f.ui.writes.length, 1, "discovery and settings cannot supersede the uncertain bytes");
  f.store.blocked = false;
  f.store.fault = terminalFault;
  f.completeMission(f.ui.pendingHuntResult.result, f.ui.pendingHuntResult.returnToDeck);
  assert.equal(f.ui.settlements, 1);
  assert.equal(f.ui.failure, "write-failed");
  assert.equal(f.refs.mimicryWriteAttemptRefV276.current, null);
  assert.ok(f.refs.pendingTerminalWriteAttemptRef.current);
  assert.ok(f.refs.pendingTerminalRunRef.current);
  assert.ok(f.sidecar(), "unconfirmed terminal result keeps its recovery archive");
  expectProgram(f.refs.saveRef.current);
  f.persist(f.refs.saveRef.current);
  expectSettledOnce(f);
  const settled = f.saved();
  f.completeMission(terminal);
  f.persist(f.refs.saveRef.current);
  assert.equal(f.saved().profile.honor, settled.profile.honor);
  assert.equal(f.saved().profile.clanMarks, settled.profile.clanMarks);
  assert.equal(f.saved().missionProgress[missionId].attempts, 1);
  assert.equal(f.ui.settlements, 1);
});

for (const fault of ["before", "after"]) test(`another tab after the ${fault}-setItem program attempt is never overwritten by discovery, terminal or global retry`, () => {
  const f = fixture();
  f.store.fault = fault;
  assert.equal(f.commitMimicryProgramV276(requested), false);
  const receipt = f.refs.mimicryWriteAttemptRefV276.current;
  const other = storage(f.store.disk);
  const opened = m.loadSaveWithStatus(other, key);
  assert.equal(opened.failure, null);
  const changed = m.nativeWrite({ ...opened.save, settings: { ...opened.save.settings, musicVolume: 0.39 } }, other, key);
  assert.equal(changed.persisted, true, changed.failure);
  const foreignBytes = f.store.disk.get(key), sidecar = f.sidecar();
  f.persistExplorationProgress(discovery);
  f.updateSettings({ musicVolume: 0.13 });
  f.completeMission(result());
  f.persist(f.refs.saveRef.current);
  assert.equal(f.ui.failure, "save-conflict");
  assert.strictEqual(f.refs.mimicryWriteAttemptRefV276.current, receipt);
  assert.equal(f.ui.writes.length, 1, "no subsequent campaign writer runs after the exact receipt conflicts");
  assert.equal(f.ui.settlements, 0);
  assert.equal(f.refs.missionSettlementRef.current, false);
  assert.ok(f.ui.pendingHuntResult, "terminal result remains reviewable");
  assert.equal(f.refs.pendingTerminalWriteAttemptRef.current, null);
  assert.equal(f.store.disk.get(key), foreignBytes);
  assert.equal(f.sidecar(), sidecar);
  assert.equal(f.ui.clears.length, 0);
});

for (const pendingProgram of [false, true]) test(`an unconfirmed Reserve capture blocks programme ${pendingProgram ? "reconciliation" : "creation"} before any write`, () => {
  const f = fixture();
  if (pendingProgram) {
    f.store.fault = "after";
    assert.equal(f.commitMimicryProgramV276(requested), false);
    assert.ok(f.refs.mimicryWriteAttemptRefV276.current);
  }
  const capture = "reserve-capture-awaiting-exact-confirmation";
  f.refs.reserveCapturePendingUpdateRefV1.current = capture;
  const before = f.refs.saveRef.current, bytes = f.store.disk.get(key), sidecar = f.sidecar();
  const receipt = f.refs.mimicryWriteAttemptRefV276.current, writes = f.ui.writes.length;
  assert.equal(f.refs.pendingSocialWriteRef.current, null, "capture read failures also retain their own boundary");
  assert.equal(f.commitMimicryProgramV276(requested), false);
  assert.strictEqual(f.refs.saveRef.current, before);
  assert.strictEqual(f.refs.mimicryWriteAttemptRefV276.current, receipt);
  assert.equal(f.refs.reserveCapturePendingUpdateRefV1.current, capture);
  assert.equal(f.ui.writes.length, writes);
  assert.equal(f.store.disk.get(key), bytes);
  assert.equal(f.sidecar(), sidecar);
});
