import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

// Lightweight source-wiring checks only. Native checkpoint/resource behavior
// is exercised by field-supply-native-v3 and hunt-support-native-v1; actual
// campaign callbacks and durable transactions by game-client-ship-flow and
// hunt-support-recovery-v2. Keep this suite independent of their compilation.
const source = (await readFile(
  new URL("../app/game/GameClient.tsx", import.meta.url),
  "utf8",
)).replace(/\r\n/g, "\n");
const huntSource = (await readFile(
  new URL("../app/game/HuntCanvas.tsx", import.meta.url),
  "utf8",
)).replace(/\r\n/g, "\n");

test("GameClient validates and exposes a compatible interrupted hunt", () => {
  assert.match(source, /loadActiveHuntSave\(\)/);
  assert.match(source, /checkActiveHuntCompatibility\(candidate,[\s\S]*?ownerSaveCreatedAt: loadedSave\.createdAt/);
  assert.match(source, /missionAvailable: progress\.status !== "locked"/);
  assert.match(source, /encounterRun: progress\.attempts/);
  assert.match(source, /allowedDifficultyIds/);
  assert.match(source, /normalizeHuntConfiguration\(loadedSave, candidate\)/);
  assert.match(source, />\s*Reprendre la chasse\s*</);
  assert.match(source, /activeHuntElapsed\(resumableHunt\)/);
});

test("GameClient freezes one departure before mounting its monotonic hunt session", () => {
  const launchBlock = source.match(
    /const launchMission = useCallback[\s\S]*?(?=\n\n  const resumeActiveHunt)/,
  )?.[0];
  const mountBlock = source.match(/const mountArrivalHunt = useCallback[\s\S]*?(?=\n\n  const checkpointPlanetArrival)/)?.[0];
  assert.ok(launchBlock);
  assert.ok(mountBlock);
  assert.match(
    launchBlock,
    /const runtimeWrite = writeCampaignAfterMimicryV276\(normalizeSave\(saveRef\.current\)\)/,
  );
  // The departure still requires the durable native writer. V276 reconciles
  // pending capture/mimicry ownership before it can reach that same writer.
  const campaignWriter = source.match(
    /const writeCampaignAfterMimicryV276 = useCallback[\s\S]*?(?=\n\n  const persist = useCallback)/,
  )?.[0];
  assert.ok(campaignWriter);
  assert.match(campaignWriter, /const failure = reconcileMimicryAttemptV276\(\)/);
  assert.match(campaignWriter, /if \(failure\) return \{ save: next, persisted: false, failure \}/);
  assert.match(campaignWriter, /return writeSaveWithStatus\(requested\)/);
  assert.match(launchBlock, /if \(!runtimeWrite\.persisted\) \{[\s\S]*?return;\s*\}/);
  assert(launchBlock.indexOf("if (!runtimeWrite.persisted)") < launchBlock.indexOf("const runId = createHuntRunId()"));
  assert.match(launchBlock, /const runtimeSave = runtimeWrite\.save/);
  assert.match(launchBlock, /setSave\(runtimeSave\)/);
  assert.match(launchBlock, /setSaveFailure\(runtimeWrite\.failure\)/);
  assert.match(launchBlock, /const runId = createHuntRunId\(\)/);
  assert.match(launchBlock, /persistSocialProgress\(\{ planetArrival: arrival, planetArrivalRun: run/);
  assert.match(launchBlock, /prepareCampaignHuntSupportV2\(runtimeSave, runId, selectedMission\.id\)/);
  assert.match(launchBlock, /prepareCampaignFieldSupplyV3\(runtimeSave, runId, selectedMission\.id\)/);
  assert.match(launchBlock, /supportSortieV2: supportDeparture\.flight/);
  assert.match(launchBlock, /fieldSupplyFlightV3: fieldSupplyDeparture\.flight/);
  assert.match(launchBlock, /persistSocialProgress\(\{[\s\S]*?supportFacilitiesV2: supportDeparture\.state,[\s\S]*?fieldSupplyV3: fieldSupplyDeparture\.state/);
  assert.match(launchBlock, /activeHuntSessionRef\.current = null/);
  assert.match(launchBlock, /setScreen\("planet-arrival"\)/);
  assert.doesNotMatch(launchBlock, /setScreen\(['"]mission['"]\)/);
  assert.match(mountBlock, /activeHuntSessionRef\.current = \{/);
  assert.match(mountBlock, /runId: arrival\.runId, departureRunId: arrival\.runId, sequence: 0/);
  assert.match(mountBlock, /configuration: run\.configuration/);
  assert.match(launchBlock, /clearActiveHuntSave\(\)/);
  assert.match(source, /const sequence = session\.sequence \+ 1/);
  assert.match(source, /writeActiveHuntSave\(\{[\s\S]*?snapshot: payload\.snapshot,[\s\S]*?retryCheckpoint: payload\.retryCheckpoint/);
  assert.match(source, /elapsedSeconds: Math\.max/);
  assert.match(
    source,
    /if \(result\.persisted && result\.save\) \{\s*session\.sequence = sequence/,
  );
  assert.match(source, /result\.failure === "stale-sequence"[\s\S]*?"stale-run"[\s\S]*?"protected-save"\) return null/);
});

test("GameClient resumes exact normalized configuration without applying a result", () => {
  assert.match(source, /inventory: save\.inventory/);
  // V3: the hunt freezes the departure capture of the campaign's shared look and loadout.
  assert.match(source, /const departure = captureHunterAppearanceForDepartureV3\(save, "campaign", normalizeHunterAppearanceV146\);/);
  assert.match(source, /loadout: departure\.loadout as unknown as JsonObject/);
  assert.match(source, /appearance: departure\.appearance as unknown as JsonObject/);
  assert.match(source, /visualOptions:/);
  assert.match(source, /const resumeActiveHunt = useCallback[\s\S]*?setSelectedMission\(mission\)[\s\S]*?setHuntResumePayload/);
  assert.match(source, /resumeSnapshot=\{huntResumePayload\?\.snapshot \?\? null\}/);
  assert.match(source, /resumeRetryCheckpoint=/);
  assert.match(source, /onPersistHunt=\{persistActiveHuntCheckpoint\}/);
  const checkpointAdapter = source.match(
    /const persistActiveHuntCheckpoint = useCallback[\s\S]*?(?=\n\n  const mountArrivalHunt)/,
  )?.[0];
  assert.ok(checkpointAdapter);
  assert.match(checkpointAdapter, /const sidecar = persistActiveHunt\(payload\)/);
  assert.match(source, /onSuspendHunt=\{suspendActiveHunt\}/);
  assert.match(source, /onInvalidateHunt=\{invalidateActiveHuntPersistence\}/);
  assert.match(source, /onResumeFailure=\{rejectActiveHuntResume\}/);
  assert.match(source, /supportSortieV2=\{huntResumePayload\?\.supportSortieV2\}/);
  assert.match(source, /fieldSupplyFlightV3=\{huntResumePayload\?\.fieldSupplyFlightV3\}/);

  const suspendBlock = source.match(
    /const suspendActiveHunt = useCallback\([\s\S]*?\n  \);\n\n  const checkHuntSessionForSettlement/,
  )?.[0];
  assert.ok(suspendBlock);
  assert.doesNotMatch(suspendBlock, /applyMissionResult/);
  assert.match(
    suspendBlock,
    /if \(!sidecar\) \{[\s\S]*?la chasse reste ouverte en pause[\s\S]*?return;/,
  );
  assert.match(suspendBlock, /setScreen\("title"\)/);
});

test("terminal paths clear a durably settled hunt and reset uses explicit replacement", () => {
  assert.match(source, /const completeMission = useCallback[\s\S]*?clearHuntSession\(\)/);
  assert.match(source, /onAbort=\{\(result\) => completeMission\(result, true\)\}/);
  assert.match(source, /const resetProgress = useCallback[\s\S]*?replaceSaveWithStatus\(fresh\)[\s\S]*?if \(!written\.persisted \|\| written\.failure\)[\s\S]*?clearHuntSession\(\)/);
});

test("HuntCanvas captures bounded snapshots at safe lifecycle boundaries", () => {
  assert.match(huntSource, /serializeActiveHuntCheckpoint\(/);
  assert.match(huntSource, /spawnedWaves: \[\.\.\.checkpoint\.spawnedWaves\]/);
  assert.match(huntSource, /isBoundedJsonValue\(detached\)/);
  assert.match(huntSource, /activeHuntSnapshotChecksum\(checkpointSerialized\)/);
  assert.match(
    huntSource,
    /if \(resumeSnapshot == null && !restoredHunt\) \{\s*emitPersistence\(persistHuntRef\.current\)/,
  );
  assert.match(huntSource, /game\.elapsed - lastPersistedElapsed >= 15/);
  assert.match(huntSource, /window\.addEventListener\("pagehide", onBlur\)/);
  assert.match(huntSource, /emitPersistence\(suspendHuntRef\.current\)/);
  const invalidResumeBlock = huntSource.match(/let invalidResume =[\s\S]*?(?=\n    if \(restoredHunt && !invalidResume\))/)?.[0];
  assert.ok(invalidResumeBlock);
  assert.match(invalidResumeBlock, /\(resumeSnapshot != null && !restoredHunt\)/);
  assert.match(invalidResumeBlock, /\(resumeRetryCheckpoint != null && !restoredRetry\)/);
  assert.match(invalidResumeBlock, /\[restoredHunt, restoredRetry\]\.some\(saved => saved &&/);
  assert.match(invalidResumeBlock, /!huntSupportCheckpointMatchesV2\(game, saved\.checkpoint\)/);
  assert.match(invalidResumeBlock, /!fieldSupplyCheckpointMatchesV3\(game, saved\.checkpoint\)/);
  assert.match(invalidResumeBlock, /!restoreHuntInsertion\(saved\.checkpoint\.insertion, game\.insertion\.runId, game\.world\)/);
  assert.match(invalidResumeBlock, /!samePlanetInsertion\(saved\.checkpoint\.insertion\?\.plan, game\.insertion\.plan\)/);
  assert.match(huntSource, /else if \(invalidResume\) \{\s*game\.paused = true;\s*window\.queueMicrotask\(\(\) => resumeFailureRef\.current\?\.\(\)\)/);
  assert.match(huntSource, /!restoreConfirmedCompanionDeathsV4\(game, companionDeathCallbacksRefV4\.current\.known \?\? \[\], encounterRun\)/);
  assert.match(huntSource, />\s*Suspendre et sauvegarder\s*</);
});

test("active resume stays paused and never grants retry healing", () => {
  assert.match(
    huntSource,
    /restoreCheckpoint\(game, restoredHunt\.checkpoint, "resume"\)/,
  );
  assert.match(huntSource, /paused: mode === "resume"/);
  assert.match(huntSource, /mode === "resume"\s*\? checkpoint\.projectiles\.map/);
  assert.match(huntSource, /worldScreenId: getWorldScreenAtX\(/);
  assert.match(huntSource, /if \(mode === "retry"\) \{[\s\S]*?player\.health = Math\.max/);
  assert.match(
    huntSource,
    /player\.invulnerability = mode === "retry" \? 2 : player\.invulnerability/,
  );
  assert.doesNotMatch(huntSource, /KEY_ACTIONS/);
});

test("retry immediately replaces the pre-death active sidecar", () => {
  const restartBlock = huntSource.match(
    /const restart = \(\) => \{[\s\S]*?\n    \};\n    restartRef\.current/,
  )?.[0];
  assert.ok(restartBlock);
  assert.match(restartBlock, /lastPersistedElapsed = game\.elapsed/);
  assert.match(restartBlock, /emitPersistence\(persistHuntRef\.current\)/);
});

test("managed death preserves a durable retry while terminal and legacy retirement clear only their owned sidecar", () => {
  const invalidateBlock = source.match(/const invalidateActiveHuntPersistence = useCallback\([\s\S]*?(?=\n\n  const offerUnreadableHuntRecoveryV2)/)?.[0];
  assert.ok(invalidateBlock);
  assert.match(invalidateBlock, /supportReport\?: HuntSupportSortieReportV2, fieldSupplyReport\?: FieldSupplyReportV3,\s*biomaskReportV2\?: BiomaskSortieReportV2/);
  assert.match(invalidateBlock, /reconcileHuntWrite\(\)/);
  assert.match(invalidateBlock, /if \(\(session\?\.configuration\.supportSortieV2 !== undefined \|\| session\?\.configuration\.fieldSupplyFlightV3 !== undefined \|\| session\?\.configuration\.biomaskFlightV2 !== undefined\) &&\s*!supportReport && !fieldSupplyReport && !biomaskReportV2\) return;/);
  assert.match(invalidateBlock, /if \(!retireArrivalRecovery\(session, false, \{ supportReport, fieldSupplyReport, biomaskReportV2 \}\)\) \{[\s\S]*?return;[\s\S]*?\}\s*const result = session \? clearActiveHuntSave\(\{ expectedRunId: session\.runId, expectedSequence: session\.sequence \}\)/);
  assert.match(invalidateBlock, /if \(session\) session\.lastPersisted = null/);
  const deathBlock = huntSource.match(/if \(game\.phase !== lastObservedPhase\) \{[\s\S]*?(?=\n      if \(game\.paused !== lastObservedPaused\))/)?.[0];
  assert.ok(deathBlock);
  // Route-owned boarding, Bad Blood encounters and Enforcer interceptions own their durable settlement.
  // The ordinary managed retry stays inside the encounter ownership guards and its exact resource gate.
  assert.match(deathBlock, /if \(game\.phase === "dead"\) \{\s*if \(!game\.badBloodNativeV3 && !game\.enforcerPursuitV5 && !boardingNativeHuntLifecycleV14\.has\(game\)\) \{\s*if \(\(game\.supportLeaseV2 \|\| game\.fieldSupplyFlightV3 \|\| game\.biomaskFlightV2\) && !hardcoreHunt\) \{/);
  assert.match(deathBlock, /const retryPayload = supportRetryPayloadV2\(game, insertionRetryCheckpointV2\);\s*if \(retryPayload\) persistHuntRef\.current\?\.\(retryPayload\)/);
  assert.match(deathBlock, /invalidateHuntRef\.current\?\.\(hardcoreHunt \? huntSupportReportV2\(game, "failed"\) : undefined,/);
  assert.match(deathBlock, /hardcoreHunt && game\.fieldSupplyFlightV3 \? fieldSupplyReportFromArsenalV3\(game\.fieldSupplyFlightV3, game\.arsenal, "failed"\) \?\? undefined : undefined/);
  assert.match(deathBlock, /hardcoreHunt && game\.biomaskFlightV2 \? biomaskReturnFromRuntimeV2\(game\.biomaskFlightV2, game\.player\.biomaskV1, 1, "failed"\) \?\? undefined : undefined/);
  assert(deathBlock.indexOf('persistHuntRef.current?.(retryPayload)') < deathBlock.indexOf('invalidateHuntRef.current?.('));
  assert(deathBlock.indexOf('invalidateHuntRef.current?.(') < deathBlock.indexOf('hardcoreDeathRef.current?.()'));
  assert.match(
    huntSource,
    /const restart = \(\) => \{[\s\S]*?lastObservedPhase = game\.phase[\s\S]*?emitPersistence\(persistHuntRef\.current\)/,
  );
});

test("a corrupt managed resume offers a choice and explicit renunciation persists before deleting the exact sidecar", () => {
  const rejectBlock = source.match(/const rejectActiveHuntResume = useCallback\([\s\S]*?(?=\n\n  const confirmUnreadableHuntRecoveryV2)/)?.[0];
  const confirmBlock = source.match(/const confirmUnreadableHuntRecoveryV2 = useCallback\([\s\S]*?(?=\n\n  const keepUnreadableHuntRecoveryV2)/)?.[0];
  assert.ok(rejectBlock); assert.ok(confirmBlock);
  assert.match(rejectBlock, /if \(offerUnreadableHuntRecoveryV2\(session, session\?\.configuration\)\) return;/);
  assert(rejectBlock.indexOf('offerUnreadableHuntRecoveryV2(') < rejectBlock.indexOf('retireArrivalRecovery('));
  assert.match(confirmBlock, /saveRef\.current\.createdAt !== expected\.ownerSaveCreatedAt\) return false/);
  assert.match(confirmBlock, /if \(!retireArrivalRecovery\(expected, true, \{ renounce: expected \}\)\) return false/);
  assert.match(confirmBlock, /clearActiveHuntSave\(\{ expectedRunId: expected\.runId, expectedSequence: expected\.sequence \}\)/);
  assert(confirmBlock.indexOf('retireArrivalRecovery(') < confirmBlock.indexOf('clearActiveHuntSave('));
  assert.match(confirmBlock, /if \(!cleared\.cleared\) \{[\s\S]*?return false;\s*\}\s*activeHuntSessionRef\.current = null/);
});
