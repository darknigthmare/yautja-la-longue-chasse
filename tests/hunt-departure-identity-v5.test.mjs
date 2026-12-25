import assert from 'node:assert/strict';
import test from 'node:test';
import { apprenticeTrialQaV5, apprenticeTrialFixtureV5, apprenticeTrialBrowserGlobalsV5 } from './helpers/apprentice-trial-v5-fixture.mjs';
import { lifeClientSessionV5, nativeLifeCallbackV5 } from './helpers/game-client-life-v5.mjs';

const extra = ['systems/activeHuntSave', 'systems/hunterAppearanceIdentityV3', 'systems/huntDepartureIdentityV5', 'systems/playerProstheticsV1',
  'systems/huntAccessibilityV112', 'systems/clanShipOperations', 'systems/shipInsertionEnergy',
  'systems/companionDeathCampaignV4', 'systems/huntGauntletIdentityV142', 'systems/explorationProgress',
  'systems/lifeActivitiesV2', 'systems/galacticChronologyV1', 'systems/mimicrySaveReferencesV276',
  'systems/blackGodV162', 'systems/exileFinaleStateV1', 'systems/spaceRoutesV159', 'systems/progression', 'systems/enforcerPursuitV5',
  'systems/huntRetreatV1', 'systems/harvestInventoryV112', 'systems/tribunalReparationHuntV147',
  'systems/spaceRescuePresenceR1EF', 'systems/spaceRescuePresenceR1EE', 'systems/spaceRescueRecoveryPresenceR1EH',
  'huntSupportCampaignV2', 'fieldSupplyCampaignV3', 'biomaskCampaignBridgeV2', 'systems/biomaskIdentityV2', 'shipCatalogue'];
const qa = await apprenticeTrialQaV5({ modules: extra.map(file => `app/game/${file}.ts`) });
const restoreGlobals = apprenticeTrialBrowserGlobalsV5(); test.after(restoreGlobals);
const saves = qa.load('app/game/save.ts'), active = qa.load('app/game/systems/activeHuntSave.ts');
const identity = qa.load('app/game/systems/huntDepartureIdentityV5.ts');
const api = Object.assign({}, saves, qa.load('app/game/data.ts'), qa.load('app/game/systems/planetInsertion.ts'),
  qa.load('app/game/systems/companionResidence.ts'), qa.load('app/game/systems/apprenticeMentorshipV2.ts'),
  qa.load('app/game/systems/apprenticeTrialV5.ts'), qa.load('app/game/systems/apprenticeTrialNativeV5.ts'),
  ...extra.map(file => qa.load(`app/game/${file}.ts`)));
const fixture = apprenticeTrialFixtureV5(qa, { id: 'apprentice-narek' }), f = fixture.departure();
f.configuration.departureRunIdV5 = f.runId;
const initialState = qa.canvas.makeGameState(f.mission, f.before.loadout, f.before.inventory,
  f.before.planetArrivalRun.difficultyId, f.before.appearance, true, false, f.encounterRun, f.before.exploration,
  fixture.plan, f.runId, fixture.shipId);
assert.equal(qa.canvas.configureApprenticeTrialV5(initialState, f.intent, f.encounterRun), true);
const payload = qa.canvas.persistencePayloadFor(initialState); assert.ok(payload);
const originalSidecar = { version: active.ACTIVE_HUNT_SAVE_VERSION, runtimeRevision: active.ACTIVE_HUNT_RUNTIME_REVISION,
  ownerSaveCreatedAt: f.before.createdAt, missionId: f.mission.id, difficultyId: f.before.planetArrivalRun.difficultyId,
  encounterRun: f.encounterRun, runId: f.runId, sequence: 1, startedAt: fixture.now, savedAt: fixture.now,
  configuration: f.configuration, snapshot: payload.snapshot, retryCheckpoint: payload.retryCheckpoint };
const copy = value => JSON.parse(JSON.stringify(value));

function resumeHost() {
  const h = lifeClientSessionV5(api, copy(f.before), { screen: 'title' }), s = h.scope;
  assert.equal(active.writeActiveHuntSave(originalSidecar, { storage: h.storage }).persisted, true);
  Object.assign(s, { save: h.save, resumableHunt: active.loadActiveHuntSave({ storage: h.storage }).save,
    hunterGauntlet: { equippedId: 'jungle-hunter' }, missionSettlementRef: { current: false }, activeHuntWriteFailureRef: { current: null },
    loadActiveHuntSave: () => active.loadActiveHuntSave({ storage: h.storage }),
    claimActiveHuntSave: (old, next) => active.claimActiveHuntSave(old, next, { storage: h.storage }),
    setResumableHunt: value => s.resumableHunt = value,
    setHuntRuntimeSave: value => h.trace.runtime = value,
    setHuntResumePayload: value => h.trace.payload = value,
    setPendingHuntResult: value => s.pendingHuntResult = value,
    playSound() {},
    offerUnreadableHuntRecoveryV2() { assert.fail('an intact accepted departure must remain readable'); },
    retireArrivalRecovery() { assert.fail('a reload cannot retire this intact departure'); },
    clearHuntSession() { assert.fail('a reload cannot clear this intact departure'); },
  });
  for (const name of ['createHuntRunId', 'isJsonObject', 'legacyHuntBiomaskIdentityV2', 'normalizeHuntConfiguration', 'rescuePhysicalActivityRefusalR1EE',
    'resumeActiveHunt', 'reconcileHuntWrite', 'checkHuntSessionForSettlement']) s[name] = nativeLifeCallbackV5(name, s);
  return h;
}

test('two actual resume callbacks rotate writer ownership while preserving the original personal-trial departure and native checkpoint', () => {
  const h = resumeHost(), s = h.scope, leases = [f.runId];
  const campaignBytes = h.storage.values.get(h.key);
  for (let turn = 0; turn < 2; turn++) {
    s.activeHuntSessionRef.current = null;
    s.resumableHunt = active.loadActiveHuntSave({ storage: h.storage }).save;
    s.resumeActiveHunt();
    const lease = active.loadActiveHuntSave({ storage: h.storage }).save;
    assert.ok(lease); assert.ok(!leases.includes(lease.runId)); leases.push(lease.runId);
    assert.equal(s.activeHuntSessionRef.current.runId, lease.runId);
    assert.equal(s.activeHuntSessionRef.current.departureRunId, f.runId);
    assert.equal(h.trace.payload.insertionRunId, f.runId); assert.equal(h.trace.payload.apprenticeTrialV5.runId, f.runId);
    assert.equal(identity.huntDepartureRunIdV5(h.save, lease), f.runId);
    assert.ok(s.normalizeHuntConfiguration(h.save, lease));
    const fresh = qa.canvas.makeGameState(f.mission, f.before.loadout, f.before.inventory,
      f.before.planetArrivalRun.difficultyId, f.before.appearance, true, false, f.encounterRun, f.before.exploration,
      fixture.plan, h.trace.payload.insertionRunId, fixture.shipId);
    assert.equal(qa.canvas.configureApprenticeTrialV5(fresh, h.trace.payload.apprenticeTrialV5, f.encounterRun), true);
    const decoded = qa.canvas.deserializeActiveHuntCheckpoint(lease.snapshot); assert.ok(decoded);
    assert.equal(qa.canvas.apprenticeTrialCheckpointMatchesV5(fresh, decoded.checkpoint), true);
    const restored = qa.canvas.restoreCheckpoint(fresh, decoded.checkpoint, 'resume');
    assert.equal(restored.insertion.apprenticeTrialV5.intent.runId, f.runId);
    assert.equal(restored.insertion.apprenticeTrialV5.nativeRunId, restored.insertion.runId);
    assert.deepEqual(restored.insertion.apprenticeTrialV5.opponents, [], 'resume invents no personal combat');
    assert.equal(h.storage.values.get(h.key), campaignBytes, 'claim does not replay the paid campaign departure');
  }
  assert.equal(s.checkHuntSessionForSettlement(), true);
  const old = { ...s.activeHuntSessionRef.current, runId: leases[1] };
  s.activeHuntSessionRef.current = old;
  assert.equal(s.checkHuntSessionForSettlement(), false, 'the obsolete tab still cannot settle rewards');
  assert.equal(active.loadActiveHuntSave({ storage: h.storage }).save.runId, leases[2]);
});

test('the trial or its immutable identity cannot be grafted onto a different departure or removed from its sidecar', () => {
  const h = resumeHost(), s = h.scope;
  for (const mutate of [v => v.configuration.departureRunIdV5 = 'another-departure',
    v => delete v.configuration.departureRunIdV5, v => delete v.configuration.apprenticeTrialV5,
    v => v.configuration.apprenticeTrialV5.encounterRun++, v => v.configuration.apprenticeTrialV5.runId = 'another-departure',
    v => v.missionId = 'jungle-vey', v => v.encounterRun++]) {
    const candidate = copy(originalSidecar); mutate(candidate);
    assert.equal(s.normalizeHuntConfiguration(h.save, candidate), null);
  }
  const legacy = saves.defaultSave('2026-12-10T09:00:00.000Z');
  assert.equal(identity.huntDepartureRunIdV5(legacy, { runId: 'legacy-writer', configuration: {} }), 'legacy-writer');
  assert.equal(identity.huntDepartureRunIdV5(legacy, originalSidecar), null);
});

test('the actual mission settlement after two claims records the personal proof and both physical returns exactly once', () => {
  const completed = fixture.returned(), h = resumeHost(), s = h.scope;
  // Both scenarios use the same reducer-admitted departure. Only this fixture's
  // native body loop supplies the terminal result; it is not a fabricated proof.
  assert.equal(completed.runId, f.runId); assert.equal(completed.encounterRun, f.encounterRun);
  for (let turn = 0; turn < 2; turn++) {
    s.activeHuntSessionRef.current = null;
    s.resumableHunt = active.loadActiveHuntSave({ storage: h.storage }).save;
    s.resumeActiveHunt();
  }
  Object.assign(s, {
    clearActiveHuntSave: options => active.clearActiveHuntSave({ ...options, storage: h.storage }),
    setLastMedicalReturnRunIdV1: value => h.trace.medicalRunId = value,
    setLastResult: value => h.trace.result = value,
    setLastRewardSummary: value => h.trace.rewards = value,
    pendingTerminalWriteAttemptRef: { current: null },
  });
  s.clearHuntSession = nativeLifeCallbackV5('clearHuntSession', s);
  s.completeMission = nativeLifeCallbackV5('completeMission', s);
  s.completeMission(completed.result);
  assert.equal(h.trace.failure, null); assert.equal(s.pendingHuntResult, null);
  assert.equal(h.trace.screens.at(-1), 'debrief'); assert.equal(h.trace.medicalRunId, f.runId);
  assert.equal(h.save.planetArrivalRun, null);
  assert.equal(h.save.missionProgress[f.mission.id].attempts, f.encounterRun + 1);
  const record = h.save.apprenticeMentorshipV2.records.find(row => row.id === fixture.id).trialV5;
  assert.equal(record.status, 'awaiting-ceremony'); assert.equal(record.receipt.native.intent.runId, f.runId);
  assert.ok(h.save.expeditionRoster.settledRunIds.includes(f.runId));
  assert.equal(active.loadActiveHuntSave({ storage: h.storage }).save, null);
  const bytes = h.storage.values.get(h.key), writes = h.storage.writes.length;
  s.completeMission(completed.result);
  assert.equal(h.storage.values.get(h.key), bytes); assert.equal(h.storage.writes.length, writes);
  assert.ok(saves.parseSaveImport(bytes).save, 'the final campaign must reload with its trial receipt');
});
