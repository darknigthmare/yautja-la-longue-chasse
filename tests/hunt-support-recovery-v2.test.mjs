import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

// Production campaign/scout/storage code and the real GameClient callbacks.
// Only browser storage and React publication are represented by fixtures.
const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const mimicryReferences = qa.load('app/game/systems/mimicrySaveReferencesV276.ts');
const bridge = qa.load('app/game/huntSupportCampaignV2.ts');
const fieldSupply = qa.load('app/game/systems/fieldSupplyV3.ts');
const fieldCampaign = qa.load('app/game/fieldSupplyCampaignV3.ts');
const biomaskCampaign = qa.load('app/game/systems/biomaskCampaignV2.ts');
const biomaskBridge = qa.load('app/game/biomaskCampaignBridgeV2.ts');
const biomaskIdentity = qa.load('app/game/systems/biomaskIdentityV2.ts');
const arsenal = qa.load('app/game/systems/arsenal.ts');
const active = qa.load('app/game/systems/activeHuntSave.ts');
const exploration = qa.load('app/game/systems/explorationProgress.ts');
const { confirmedMainlineYearV1 } = qa.load('app/game/systems/galacticChronologyV1.ts');
const source = fs.readFileSync('app/game/GameClient.tsx', 'utf8');
const ast = ts.createSourceFile('GameClient.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function native(name, environment) {
  let expression;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) expression = node.initializer.arguments[0].getText(ast);
    else if (ts.isFunctionDeclaration(node) && node.name?.text === name) expression = node.getText(ast);
    else ts.forEachChild(node, visit);
  };
  visit(ast); assert.ok(expression, `production ${name} exists`);
  const code = ts.transpileModule(`return (${expression});`, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None,
  } }).outputText;
  return new Function(...Object.keys(environment), code)(...Object.values(environment));
}
const OWNER = '2026-12-08T12:00:00.000Z';
const FALCONER = 'falconer-drone', WITCH = 'witch-scout-drone-phg', ANIMAL = 'clan-wing-scout-original';
const copy = value => JSON.parse(JSON.stringify(value));
function departure(kind = FALCONER, withSupplies = false) {
  const save = saves.defaultSave(OWNER);
  save.profile.clanMarks = 100;
  save.inventory.unlockedWeaponIds.push('recon-drone');
  save.loadout.weaponIds = kind ? ['wristblades', 'recon-drone'] : ['wristblades', 'combistick'];
  save.appearance.producedArsenalSelections = kind ? { 'recon-drone': kind } : {};
  save.supportFacilitiesV2 = bridge.campaignHuntSupportStateV2(save).state;
  save.supportFacilitiesV2.machines[FALCONER].health = 21;
  save.supportFacilitiesV2.machines[FALCONER].resource = 0.6;
  save.supportFacilitiesV2.animals[ANIMAL].health = 32;
  save.supportFacilitiesV2.animals[ANIMAL].endurance = 0.6;
  const started = bridge.prepareCampaignHuntSupportV2(save, 'support-recovery-original', 'jungle-vey');
  assert.equal(started.ok, true, started.message);
  save.supportFacilitiesV2 = started.state;
  if (withSupplies) {
    save.inventory.unlockedGearIds.push('wolf-trace-syringe', 'wolf-cleaner');
    save.loadout.gearIds = ['wolf-trace-syringe', 'audio-decoy'];
    const supply = fieldCampaign.prepareCampaignFieldSupplyV3(save, started.flight.lease.runId, 'jungle-vey');
    assert.equal(supply.ok, true, supply.message); save.fieldSupplyV3 = supply.state;
    const runtime = fieldSupply.seedFieldSupplyArsenalV3(arsenal.createArsenalRuntimeFromSave(save), supply.flight);
    assert.ok(runtime);
    return { save, configuration: { supportSortieV2: started.flight, fieldSupplyFlightV3: supply.flight },
      flight: started.flight, fieldSupplyFlight: supply.flight, arsenal: runtime };
  }
  return { save, configuration: { supportSortieV2: started.flight }, flight: started.flight };
}
function checkpoint(f) {
  const body = { bossMechanics: { missionId: 'jungle-vey' }, supportLeaseV2: f.flight.lease,
    player: { weaponMechanics: { scoutsV1: f.flight.scoutsV1 } },
    ...(f.fieldSupplyFlight ? { fieldSupplyFlightV3: f.fieldSupplyFlight, arsenal: f.arsenal } : {}) };
  return { version: 1, nextCheckpointIndex: 0, checkpoint: body,
    checksum: active.activeHuntSnapshotChecksum(JSON.stringify(body)) };
}

test('ordinary returns reject corrupted proof and explicit renouncement closes only the verified sortie', () => {
  for (const kind of [FALCONER, WITCH, ANIMAL, null]) {
    const f = departure(kind), before = copy(f.save), bad = { ...checkpoint(f), checksum: 'corrupted' };
    assert.equal(bridge.abandonCampaignHuntSupportV2(f.save, f.configuration, bad).ok, false);
    assert.deepEqual(f.save, before, 'failed ordinary settlement does not mutate or refill');
    const result = bridge.renounceUnreadableHuntSupportV2(f.save, f.configuration, f.save.supportFacilitiesV2.revision);
    assert.equal(result.ok, true, result.message);
    assert.equal(result.state.activeSortie, null);
    assert.equal(result.state.lastReturn.outcome, 'abandoned');
    assert.equal(f.save.profile.clanMarks, 100);
    if (kind === WITCH) assert.equal(result.state.machines[WITCH].charges, 0);
    if (kind === FALCONER) {
      assert.equal(result.state.machines[FALCONER].condition, 'lost');
      assert.equal(result.state.machines[FALCONER].health, 21);
      assert.equal(result.state.machines[FALCONER].resource, 0.6);
    }
    if (kind === ANIMAL) {
      assert.equal(result.state.animals[ANIMAL].condition, 'missing');
      assert.equal(result.state.animals[ANIMAL].id, before.supportFacilitiesV2.animals[ANIMAL].id);
      assert.equal(result.state.animals[ANIMAL].health, 32);
    }
    assert.deepEqual(f.save, before, 'the pure action waits for the campaign transaction');
  }
});

test('renouncement refuses another owner, lease, model, seed, revision or absent legacy contract', () => {
  const f = departure();
  const variants = [
    { supportSortieV2: { ...f.flight, lease: { ...f.flight.lease, runId: 'other' } } },
    { supportSortieV2: { ...f.flight, lease: { ...f.flight.lease, missionId: 'other' } } },
    { supportSortieV2: { ...f.flight, lease: { ...f.flight.lease, ownerCreatedAt: 'foreign' } } },
    { supportSortieV2: { ...f.flight, scoutsV1: { [FALCONER]: { ...f.flight.scoutsV1[FALCONER], health: 35 } } } },
    {}, null,
  ];
  for (const configuration of variants) assert.equal(bridge.renounceUnreadableHuntSupportV2(f.save, configuration, f.save.supportFacilitiesV2.revision).ok, false);
  for (const revision of [-1, NaN, 0, f.save.supportFacilitiesV2.revision + 1]) {
    assert.equal(bridge.renounceUnreadableHuntSupportV2(f.save, f.configuration, revision).ok, false);
  }
  const old = saves.defaultSave(OWNER);
  assert.equal(bridge.readCampaignHuntSupportFlightV2(old, {}).ok, true);
  assert.equal(bridge.renounceUnreadableHuntSupportV2(old, {}, 0).ok, false);
  assert.equal(old.supportFacilitiesV2, undefined);
});

test('repeating a confirmed loss cannot spend again or retire a later sortie', () => {
  const f = departure(WITCH), revision = f.save.supportFacilitiesV2.revision;
  const first = bridge.renounceUnreadableHuntSupportV2(f.save, f.configuration, revision);
  const settledSave = { ...f.save, supportFacilitiesV2: first.state };
  const again = bridge.renounceUnreadableHuntSupportV2(settledSave, f.configuration, revision);
  assert.equal(again.ok, true); assert.equal(again.repeated, true);
  assert.deepEqual(again.state, first.state);
  const next = bridge.prepareCampaignHuntSupportV2(settledSave, 'new-sortie', 'jungle-vey');
  assert.equal(next.ok, true); assert.equal(next.flight.lease.kind, null);
  assert.equal(bridge.renounceUnreadableHuntSupportV2({ ...settledSave, supportFacilitiesV2: next.state }, f.configuration, next.state.revision).ok, false);
});

test('verified returns preserve worn reserves across a new departure and a renewed browser run', () => {
  const f = departure(FALCONER), scout = { ...f.flight.scoutsV1[FALCONER], elapsedSeconds: 10, health: 18, resource: 0.4 };
  const report = { lease: f.flight.lease, outcome: 'extracted', scout };
  const result = bridge.settleCampaignHuntSupportV2(f.save, f.configuration, {
    missionId: 'jungle-vey', outcome: 'success', supportSortieV2: report,
  });
  assert.equal(result.ok, true, result.message);
  const persisted = saves.parseSaveImport(saves.exportSave({ ...f.save, supportFacilitiesV2: result.state })).save;
  const next = bridge.prepareCampaignHuntSupportV2(persisted, 'another-browser-run', 'jungle-vey');
  assert.equal(next.ok, true);
  assert.equal(next.flight.scoutsV1[FALCONER].health, 18);
  assert.equal(next.flight.scoutsV1[FALCONER].resource, 0.4);
  assert.equal(bridge.readCampaignHuntSupportFlightV2({ ...persisted, supportFacilitiesV2: next.state }, { supportSortieV2: next.flight }).ok, true);
  assert.equal(bridge.settleCampaignHuntSupportV2(persisted, f.configuration, {
    missionId: 'jungle-vey', outcome: 'failed', supportSortieV2: { ...report, outcome: 'failed' },
  }).ok, false, 'a repeated callback cannot replace the original outcome');
});

function client(kind = FALCONER, withSupplies = false, withBiomask = false) {
  const f = departure(kind, withSupplies), data = new Map(), writes = [], clears = [], publications = [], toasts = [], capturePendingStates = [];
  if (withBiomask) {
    // A separate current-departure scenario. Existing legacy fixtures keep
    // their original absence of both a mask ledger and a mask contract.
    const mask = biomaskBridge.prepareCampaignBiomaskV2(f.save, f.flight.lease.runId, 'jungle-vey', f.save.appearance);
    assert.equal(mask.ok, true, mask.message);
    f.save.biomaskCampaignV2 = mask.state;
    f.configuration = { ...f.configuration, biomaskFlightV2: mask.flight, biomaskAppearanceV2: copy(f.save.appearance) };
  }
  const disk = {
    failCampaign: false, failClear: false, uncertain: false, denyReadback: false,
    get length() { return data.size; }, key: i => [...data.keys()][i] ?? null,
    getItem(key) { if (key === saves.SAVE_STORAGE_KEY && this.denyReadback) { this.denyReadback = false; throw Error('readback'); } return data.get(key) ?? null; },
    setItem(key, value) {
      if (key === saves.SAVE_STORAGE_KEY && this.failCampaign || key === active.ACTIVE_HUNT_STORAGE_KEY && this.failClear && value === '') throw Error('quota');
      data.set(key, value);
      if (key === saves.SAVE_STORAGE_KEY) { writes.push(JSON.parse(value)); if (this.uncertain) { this.uncertain = false; this.denyReadback = true; } }
    },
    removeItem(key) { if (key === active.ACTIVE_HUNT_STORAGE_KEY && this.failClear) throw Error('locked'); clears.push(key); data.delete(key); },
  };
  const stored = saves.writeSaveWithStatus(f.save, disk); assert.equal(stored.persisted, true, stored.failure); writes.length = 0;
  const sidecar = active.writeActiveHuntSave({ version: 1, runtimeRevision: active.ACTIVE_HUNT_RUNTIME_REVISION,
    ownerSaveCreatedAt: OWNER, missionId: 'jungle-vey', encounterRun: 0, difficultyId: 'hunter',
    runId: 'renewed-browser-session', sequence: 1, startedAt: OWNER, savedAt: OWNER,
    configuration: f.configuration, snapshot: { ...checkpoint(f), checksum: 'corrupted' }, retryCheckpoint: null }, { storage: disk });
  assert.equal(sidecar.persisted, true, sidecar.failure);
  const env = {
    ...bridge, ...fieldCampaign, ...biomaskCampaign, ...biomaskBridge, ...biomaskIdentity, ...mimicryReferences,
    forfeitFieldSupplySortieV3: fieldSupply.forfeitFieldSupplySortieV3,
    isFieldSupplyFlightV3: fieldSupply.isFieldSupplyFlightV3, restoreFieldSupplyV3: fieldSupply.restoreFieldSupplyV3,
    normalizeHunterAppearanceV146: saves.normalizeHunterAppearanceV146,
    isExplorationMission: exploration.isExplorationMission, confirmedMainlineYearV1,
    entry: { ownerCreatedAt: stored.save.createdAt }, mimicryWriteAttemptRefV276: { current: null },
    sessionAliveRef: { current: true }, saveRef: { current: stored.save }, activeHuntWriteFailureRef: { current: null },
    activeHuntSessionRef: { current: { ...sidecar.save, lastPersisted: sidecar.save, lastAttempted: sidecar.save } },
    pendingSocialWriteRef: { current: null }, pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null },
    reserveCapturePendingUpdateRefV1: { current: null },
    setReserveCaptureWritePendingV1: value => capturePendingStates.push(value),
    reserveIntakeStateChangedV1: native('reserveIntakeStateChangedV1', {}),
    unreadableHuntRecoveryV2: null, archiveTransferBusy: false, campaignSaveBusy: false,
    setUnreadableHuntRecoveryV2: value => { env.unreadableHuntRecoveryV2 = value; },
    setToast: value => toasts.push(value), setSave: value => publications.push(value), setSaveFailure: () => {},
    setResumableHunt: value => { env.resumableHunt = value; }, setHuntResumePayload: () => {}, setHuntRuntimeSave: () => {},
    setSelectedMission: () => {}, setScreen: value => { env.screen = value; },
    loadActiveHuntSave: () => active.loadActiveHuntSave({ storage: disk }),
    reconcileHuntWrite: () => active.loadActiveHuntSave({ storage: disk }),
    writeSaveWithStatus: save => saves.writeSaveWithStatus(save, disk),
    reconcileSaveWrite: (attempt, owner) => saves.reconcileSaveWrite(attempt, owner, disk),
    clearActiveHuntSave: options => active.clearActiveHuntSave({ ...options, storage: disk }),
    clearHuntSession: () => assert.fail('managed corruption must offer a choice before any automatic deletion'),
  };
  attachGameClientPlanetaryWriteV1(env);
  env.isJsonObject = native('isJsonObject', env);
  env.legacyHuntBiomaskIdentityV2 = native('legacyHuntBiomaskIdentityV2', env);
  env.explorationWriteFailure = native('explorationWriteFailure', env);
  env.trackReserveCaptureWriteV1 = native('trackReserveCaptureWriteV1', env);
  env.reconcileMimicryAttemptV276 = native('reconcileMimicryAttemptV276', env);
  env.writeCampaignAfterMimicryV276 = native('writeCampaignAfterMimicryV276', env);
  env.persistSocialProgress = native('persistSocialProgress', env);
  env.retireArrivalRecovery = native('retireArrivalRecovery', env);
  env.offerUnreadableHuntRecoveryV2 = native('offerUnreadableHuntRecoveryV2', env);
  return { f, env, disk, data, writes, clears, publications, toasts, capturePendingStates,
    reject: () => native('rejectActiveHuntResume', env)(),
    confirm: () => native('confirmUnreadableHuntRecoveryV2', env)(),
    keep: () => native('keepUnreadableHuntRecoveryV2', env)(),
  };
}

function assertNoBiomaskCreated(c) {
  for (const save of [c.env.saveRef.current, JSON.parse(c.data.get(saves.SAVE_STORAGE_KEY)), ...c.writes]) {
    assert.equal(Object.hasOwn(save, 'biomaskCampaignV2'), false,
      'an untracked legacy mask must remain absent in memory and every persisted campaign');
  }
}
function assertRefusedUnchanged(c, operation, label) {
  const before = [...c.data], memory = JSON.stringify(c.env.saveRef.current);
  const writes = c.writes.length, clears = c.clears.length;
  assert.equal(operation(), false, label);
  assert.deepEqual([...c.data], before, label + ': exact campaign and sidecar bytes remain');
  assert.equal(JSON.stringify(c.env.saveRef.current), memory, label + ': live campaign remains');
  assert.equal(c.writes.length, writes, label + ': no campaign write');
  assert.equal(c.clears.length, clears, label + ': no sidecar retirement');
}

test('the actual invalid-resume callback offers a choice, then saves loss before deleting its sidecar', () => {
  const c = client(ANIMAL), original = c.data.get(active.ACTIVE_HUNT_STORAGE_KEY);
  assertNoBiomaskCreated(c);
  c.reject(); assert.ok(c.env.unreadableHuntRecoveryV2);
  assert.equal(c.writes.length, 0); assert.equal(c.clears.length, 0);
  assert.equal(c.data.get(active.ACTIVE_HUNT_STORAGE_KEY), original);
  assert.equal(c.confirm(), true);
  assert.equal(c.writes.length, 1);
  assert.equal(c.writes[0].supportFacilitiesV2.animals[ANIMAL].condition, 'missing');
  assert.equal(c.writes[0].profile.clanMarks, 100);
  assert.equal(c.data.has(active.ACTIVE_HUNT_STORAGE_KEY), false);
  assert.equal(c.env.activeHuntSessionRef.current, null); assert.equal(c.env.unreadableHuntRecoveryV2, null);
  assert.equal(c.env.screen, 'title');
  assertNoBiomaskCreated(c);
  const settled = [...c.data];
  assert.equal(c.confirm(), false, 'a consumed confirmation cannot repeat its loss');
  assert.deepEqual([...c.data], settled);
  assert.equal(c.writes.length, 1);
});

test('keeping an unreadable reprise preserves its exact bytes and returns to the title without mutations', () => {
  const c = client(), before = [...c.data]; c.reject(); c.keep();
  assert.deepEqual([...c.data], before); assert.equal(c.writes.length, 0); assert.equal(c.clears.length, 0);
  assert.equal(c.env.screen, 'title'); assert.ok(c.env.resumableHunt);
  assert.equal(c.env.activeHuntSessionRef.current, null); assert.equal(c.env.unreadableHuntRecoveryV2, null);
});

test('a failed or uncertain campaign write cannot erase the hunt and retries without another loss', () => {
  for (const mode of ['failCampaign', 'uncertain']) {
    const c = client(WITCH, true); c.reject(); c.disk[mode] = true;
    const before = copy(c.env.saveRef.current);
    assert.equal(c.confirm(), false);
    assert.deepEqual(c.env.saveRef.current, before);
    assert.equal(c.clears.length, 0); assert.ok(c.data.has(active.ACTIVE_HUNT_STORAGE_KEY));
    assertNoBiomaskCreated(c);
    c.disk[mode] = false;
    assert.equal(c.confirm(), true);
    assert.equal(c.writes.length, 1);
    assert.equal(c.env.saveRef.current.supportFacilitiesV2.machines[WITCH].charges, 0);
    assert.equal(c.env.saveRef.current.fieldSupplyV3.activeSortie, null);
    assert.equal(c.env.saveRef.current.fieldSupplyV3.lastReturn.forfeited, true);
    assert.equal(c.env.saveRef.current.fieldSupplyV3.supplies['wolf-trace-syringe'], 0);
    assert.equal(c.env.saveRef.current.fieldSupplyV3.supplies['wolf-cleaner'], 2);
    assert.equal(c.env.saveRef.current.profile.clanMarks, 100);
    assertNoBiomaskCreated(c);
  }
});

test('stale consumable consent preserves both live registries and the original sidecar', () => {
  const c = client(FALCONER, true); c.reject();
  const current = copy(c.env.saveRef.current); current.fieldSupplyV3.revision++;
  const stored = saves.writeSaveWithStatus(current, c.disk); assert.equal(stored.persisted, true);
  c.env.saveRef.current = stored.save; c.writes.length = 0;
  const before = [...c.data];
  assert.equal(c.confirm(), false); assert.equal(c.writes.length, 0); assert.equal(c.clears.length, 0);
  assert.deepEqual([...c.data], before);
  assert.ok(c.env.saveRef.current.supportFacilitiesV2.activeSortie); assert.ok(c.env.saveRef.current.fieldSupplyV3.activeSortie);
});

test('hardcore invalidation requires both live reports and commits their real remaining resources together', () => {
  const c = client(FALCONER, true);
  const supportReport = { lease: c.f.flight.lease, outcome: 'failed', scout: c.f.flight.scoutsV1[FALCONER] };
  c.f.arsenal.slots.find(slot => slot.gearId === 'wolf-trace-syringe').charges = 1;
  const suppliesReport = fieldSupply.fieldSupplyReportFromArsenalV3(c.f.fieldSupplyFlight, c.f.arsenal, 'failed');
  assert.ok(suppliesReport);
  native('invalidateActiveHuntPersistence', c.env)(supportReport);
  assert.equal(c.writes.length, 0); assert.equal(c.clears.length, 0);
  native('invalidateActiveHuntPersistence', c.env)(supportReport, suppliesReport);
  assert.equal(c.writes.length, 1);
  assert.equal(c.env.saveRef.current.supportFacilitiesV2.activeSortie, null);
  assert.equal(c.env.saveRef.current.fieldSupplyV3.activeSortie, null);
  assert.equal(c.env.saveRef.current.fieldSupplyV3.lastReturn.forfeited, false);
  assert.equal(c.env.saveRef.current.fieldSupplyV3.lastReturn.report.outcome, 'failed');
  assert.equal(c.env.saveRef.current.fieldSupplyV3.supplies['wolf-trace-syringe'], 1);
  assert.equal(c.env.saveRef.current.fieldSupplyV3.supplies['wolf-cleaner'], 2);
  assert.equal(c.data.has(active.ACTIVE_HUNT_STORAGE_KEY), false);
});

test('a sidecar deletion failure leaves a repeatable closure and never applies it twice', () => {
  const c = client(); c.reject(); c.disk.failClear = true;
  assert.equal(c.confirm(), false); assert.equal(c.writes.length, 1);
  const returned = copy(c.env.saveRef.current.supportFacilitiesV2);
  assert.ok(c.data.has(active.ACTIVE_HUNT_STORAGE_KEY));
  assertNoBiomaskCreated(c);
  c.disk.failClear = false; assert.equal(c.confirm(), true);
  assert.equal(c.writes.length, 1); assert.deepEqual(c.env.saveRef.current.supportFacilitiesV2, returned);
  assertNoBiomaskCreated(c);
});

test('a failed sidecar deletion preserves the already forfeited support and supplies without another write', () => {
  const c = client(FALCONER, true); c.reject(); c.disk.failClear = true;
  assert.equal(c.confirm(), false); assert.equal(c.writes.length, 1);
  const settled = copy(c.env.saveRef.current);
  assert.equal(settled.fieldSupplyV3.lastReturn.forfeited, true);
  assert.equal(settled.fieldSupplyV3.activeSortie, null);
  assertNoBiomaskCreated(c);
  c.disk.failClear = false;
  assert.equal(c.confirm(), true); assert.equal(c.writes.length, 1);
  assert.deepEqual(c.env.saveRef.current, settled);
  assert.deepEqual(JSON.parse(c.data.get(saves.SAVE_STORAGE_KEY)), settled);
  assert.equal(c.data.has(active.ACTIVE_HUNT_STORAGE_KEY), false);
  assertNoBiomaskCreated(c);
});

test('a different pending transaction is retained instead of being flushed or replaced by legacy renouncement', () => {
  const c = client(); c.reject(); c.disk.failCampaign = true;
  assert.equal(c.env.persistSocialProgress({ profile: { ...c.env.saveRef.current.profile, honor: 7 } }), false);
  const pending = c.env.pendingSocialWriteRef.current; assert.ok(pending);
  c.disk.failCampaign = false;
  assertRefusedUnchanged(c, c.confirm, 'different pending progression');
  assert.equal(c.env.pendingSocialWriteRef.current, pending);
  assertNoBiomaskCreated(c);
});

test('a retirement with no campaign patch cannot authorize clearing an unconfirmed pending write', () => {
  const c = client();
  const retire = () => c.env.retireArrivalRecovery(c.env.activeHuntSessionRef.current, false);
  assert.equal(retire(), true, 'the existing no-op remains available with no pending transaction');
  assert.equal(c.writes.length, 0); assert.equal(c.clears.length, 0);
  c.disk.failCampaign = true;
  assert.equal(c.env.persistSocialProgress({ profile: { ...c.env.saveRef.current.profile, honor: 7 } }), false);
  const pending = c.env.pendingSocialWriteRef.current; assert.ok(pending);
  c.disk.failCampaign = false;
  assertRefusedUnchanged(c, retire, 'no-op retirement with an unconfirmed progression');
  assert.equal(c.env.pendingSocialWriteRef.current, pending);
  assertNoBiomaskCreated(c);
});

test('a current biomask renouncement retries its exact quota or uncertain write without becoming permanently blocked', () => {
  for (const mode of ['failCampaign', 'uncertain']) {
    const c = client(WITCH, true, true), before = copy(c.env.saveRef.current);
    assert.ok(before.biomaskCampaignV2.activeSortie);
    c.reject(); assert.ok(c.env.unreadableHuntRecoveryV2.biomaskRunIdV2);
    c.disk[mode] = true;
    assert.equal(c.confirm(), false);
    assert.deepEqual(c.env.saveRef.current, before);
    assert.ok(c.env.pendingSocialWriteRef.current);
    assert.equal(c.clears.length, 0);
    c.disk[mode] = false;
    assert.equal(c.confirm(), true); assert.equal(c.writes.length, 1);
    assert.equal(c.env.pendingSocialWriteRef.current, null);
    const settled = c.env.saveRef.current;
    assert.equal(settled.biomaskCampaignV2.activeSortie, null);
    assert.equal(settled.biomaskCampaignV2.lastReturn.forfeited, true);
    assert.equal(settled.biomaskCampaignV2.lastReturn.report.lease.runId,
      before.biomaskCampaignV2.activeSortie.flight.lease.runId);
    assert.deepEqual(settled.biomaskCampaignV2.pieces, before.biomaskCampaignV2.pieces,
      'unreadable sidecar abandonment preserves the last campaign-confirmed mask without inventing damage or loss');
    assert.equal(settled.fieldSupplyV3.lastReturn.forfeited, true);
    assert.equal(c.data.has(active.ACTIVE_HUNT_STORAGE_KEY), false);
  }
});

test('a matching legacy loss receipt keeps read refusals and a replacement campaign protected', () => {
  for (const mode of ['unreadable', 'foreign-owner']) {
    const c = client(WITCH, true); c.reject(); c.disk.failCampaign = true;
    assert.equal(c.confirm(), false);
    const pending = c.env.pendingSocialWriteRef.current; assert.ok(pending);
    c.disk.failCampaign = false;
    if (mode === 'unreadable') c.disk.denyReadback = true;
    else c.data.set(saves.SAVE_STORAGE_KEY, JSON.stringify(saves.defaultSave('2026-12-08T15:00:00.000Z')));
    assertRefusedUnchanged(c, c.confirm, mode + ' while the exact loss receipt is pending');
    assert.equal(c.env.pendingSocialWriteRef.current, pending);
    assertNoBiomaskCreated(c);
    if (mode === 'unreadable') {
      assert.equal(c.confirm(), true); assert.equal(c.writes.length, 1);
      assertNoBiomaskCreated(c);
    }
  }
});

test('the repeated cleanup verifies the fresh sidecar owner and both actual resource receipts', () => {
  for (const changed of ['owner', 'support-receipt', 'supply-receipt']) {
    const c = client(FALCONER, true); c.reject(); c.disk.failClear = true;
    assert.equal(c.confirm(), false); assert.equal(c.writes.length, 1);
    c.disk.failClear = false;
    if (changed === 'owner') {
      const sidecar = active.loadActiveHuntSave({ storage: c.disk }).save;
      c.data.set(active.ACTIVE_HUNT_STORAGE_KEY, JSON.stringify({ ...sidecar, ownerSaveCreatedAt: '2026-12-08T16:00:00.000Z' }));
    } else {
      const replacement = copy(c.env.saveRef.current);
      const lease = changed === 'support-receipt' ? replacement.supportFacilitiesV2.lastReturn.lease
        : replacement.fieldSupplyV3.lastReturn.report.lease;
      lease.runId = 'different-return';
      c.env.saveRef.current = replacement;
      c.data.set(saves.SAVE_STORAGE_KEY, JSON.stringify(replacement));
    }
    assertRefusedUnchanged(c, c.confirm, changed + ' after the original loss was confirmed');
    assertNoBiomaskCreated(c);
  }
});

test('legacy renouncement never bypasses a biomask ledger that appears after consent, including invalid data', () => {
  const empty = biomaskCampaign.initializeBiomaskCampaignV2(undefined, OWNER);
  assert.equal(empty.ok, true);
  const registered = biomaskCampaign.registerBiomaskPieceV2(empty.state,
    { ownerCreatedAt: OWNER, expectedRevision: empty.state.revision, maskId: 'jungle-hunter' });
  assert.equal(registered.ok, true);
  for (const [label, ledger] of [['valid empty ledger', empty.state], ['registered piece', registered.state],
    ['null ledger', null], ['malformed ledger', {}], ['future ledger', { ...empty.state, version: 3 }]]) {
    const c = client(); c.reject(); assert.ok(c.env.unreadableHuntRecoveryV2);
    // Model newly observed or malformed data after consent; the actual callbacks
    // must retain it rather than normalize it into the legacy absence case.
    c.env.saveRef.current = { ...c.env.saveRef.current, biomaskCampaignV2: copy(ledger) };
    c.data.set(saves.SAVE_STORAGE_KEY, JSON.stringify(c.env.saveRef.current));
    assertRefusedUnchanged(c, c.confirm, label);
  }
});

test('legacy renouncement never bypasses a present or invalid biomask contract in the current sidecar', () => {
  const actual = biomaskBridge.prepareCampaignBiomaskV2(saves.defaultSave(OWNER),
    'separate-mask-departure', 'jungle-vey', saves.defaultSave(OWNER).appearance);
  assert.equal(actual.ok, true);
  for (const [label, contract] of [['valid orphan contract', actual.flight], ['null contract', null],
    ['malformed contract', {}], ['wrong contract type', 'unreadable']]) {
    const c = client(); c.reject(); assert.ok(c.env.unreadableHuntRecoveryV2);
    const sidecar = active.loadActiveHuntSave({ storage: c.disk }).save;
    // This is an adverse replacement, not a fabricated departure for the
    // successful legacy fixture. The original corrupt checksum remains intact.
    c.data.set(active.ACTIVE_HUNT_STORAGE_KEY, JSON.stringify({ ...sidecar,
      configuration: { ...sidecar.configuration, biomaskFlightV2: contract } }));
    assertRefusedUnchanged(c, c.confirm, label);
    assertNoBiomaskCreated(c);
  }
});

test('ordinary retirement and terminal reports cannot use the legacy renouncement exception', () => {
  const ordinary = client();
  assertRefusedUnchanged(ordinary, () => ordinary.env.retireArrivalRecovery(
    ordinary.env.activeHuntSessionRef.current, true), 'ordinary retirement without consent');
  for (const [field, value] of [['supportReport', null], ['fieldSupplyReport', null], ['biomaskReportV2', null],
    ['biomaskReportV2', {}], ['supportReport', 'actual']]) {
    const c = client(); c.reject(); assert.ok(c.env.unreadableHuntRecoveryV2);
    const report = value === 'actual'
      ? { lease: c.f.flight.lease, outcome: 'failed', scout: c.f.flight.scoutsV1[FALCONER] } : value;
    assertRefusedUnchanged(c, () => c.env.retireArrivalRecovery(c.env.activeHuntSessionRef.current, true,
      { renounce: c.env.unreadableHuntRecoveryV2, [field]: report }), field + ':' + String(value));
    assertNoBiomaskCreated(c);
  }
});

test('legacy renouncement preserves a missing or invalid configuration instead of treating it as an empty contract', () => {
  for (const [label, configuration] of [['missing', undefined], ['null', null], ['array', []]]) {
    const c = client(); c.reject(); assert.ok(c.env.unreadableHuntRecoveryV2);
    const sidecar = active.loadActiveHuntSave({ storage: c.disk }).save;
    c.data.set(active.ACTIVE_HUNT_STORAGE_KEY, JSON.stringify({ ...sidecar, configuration }));
    assertRefusedUnchanged(c, c.confirm, label + ' configuration');
    assertNoBiomaskCreated(c);
  }
});

test('legacy renouncement cannot settle a replaced owner even when run and sequence match the consent', () => {
  const c = client(); c.reject(); assert.ok(c.env.unreadableHuntRecoveryV2);
  const sidecar = active.loadActiveHuntSave({ storage: c.disk }).save;
  const foreign = { ...sidecar, ownerSaveCreatedAt: '2026-12-08T14:00:00.000Z' };
  c.data.set(active.ACTIVE_HUNT_STORAGE_KEY, JSON.stringify(foreign));
  const observed = active.loadActiveHuntSave({ storage: c.disk });
  assert.equal(observed.failure, null, 'the sidecar is readable but belongs to another campaign');
  assert.equal(observed.save.runId, sidecar.runId);
  assert.equal(observed.save.sequence, sidecar.sequence);
  assertRefusedUnchanged(c, c.confirm, 'foreign owner with otherwise matching consent');
  assertNoBiomaskCreated(c);
});

test('a confirmation from an old browser run cannot retire or erase a newly claimed hunt', () => {
  const c = client(); c.reject();
  const original = active.loadActiveHuntSave({ storage: c.disk }).save;
  const claim = active.claimActiveHuntSave(original, 'newer-browser-session', { storage: c.disk });
  assert.equal(claim.persisted, true, claim.failure);
  const before = c.data.get(active.ACTIVE_HUNT_STORAGE_KEY);
  assert.equal(c.confirm(), false); assert.equal(c.writes.length, 0); assert.equal(c.clears.length, 0);
  assert.equal(c.data.get(active.ACTIVE_HUNT_STORAGE_KEY), before);
  assert.ok(c.env.saveRef.current.supportFacilitiesV2.activeSortie);
});
