import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

/** Execute GameClient's actual closures. Only their React publication slots,
 * storage device and unrelated activity gates are supplied by this fixture.
 * The checkpoint writer, campaign writer, reconciliation, bridge and mask
 * reducers are production code; no copied retry state machine lives here. */
const source = homeworldSceneSsrV78();
const saves = source.load('app/game/save.ts');
const active = source.load('app/game/systems/activeHuntSave.ts');
const masks = source.load('app/game/systems/biomaskCampaignV2.ts');
const lifecycle = source.load('app/game/systems/biomaskLifecycleV1.ts');
const bridge = source.load('app/game/biomaskCampaignBridgeV2.ts');
const identity = source.load('app/game/systems/biomaskIdentityV2.ts');
const client = ts.createSourceFile('GameClient.tsx', readFileSync(new URL('../app/game/GameClient.tsx', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const callbacks = ['persistSocialProgress', 'persistActiveHunt', 'persistActiveHuntCheckpoint',
  'suspendActiveHunt', 'retireArrivalRecovery', 'completeMission'];
const declarations = new Map();
function visit(node) {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && callbacks.includes(node.name.text)) {
    assert.equal(declarations.has(node.name.text), false, `one production callback: ${node.name.text}`);
    assert(node.initializer && ts.isCallExpression(node.initializer));
    const callback = node.initializer.arguments[0];
    assert(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback));
    declarations.set(node.name.text, callback.getText(client));
  }
  ts.forEachChild(node, visit);
}
visit(client);
assert.equal(declarations.size, callbacks.length);
const helpers = ['isJsonObject', 'legacyHuntBiomaskIdentityV2', 'reserveIntakeStateChangedV1'].map(name => {
  const found = client.statements.filter(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.equal(found.length, 1, `one production helper: ${name}`);
  return found[0].getText(client);
});
const compiled = ts.transpileModule([
  ...helpers,
  ...callbacks.map(name => `const ${name} = ${declarations.get(name)};`),
  `return { ${callbacks.join(', ')} };`,
].join('\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;

const OWNER = '2026-12-10T12:00:00.000Z';
const MAIN_KEY = 'biomask-host-main-v2';
const HUNT_KEY = 'biomask-host-hunt-v2';
const actor = { x: 120, y: 440, alive: true, grounded: true, dropPosition: { x: 144, y: 440 } };
function storage() {
  const data = new Map(), events = [];
  return { data, events, blockMain: false, blockHunt: false, uncertainMainOnce: false, pendingMainReadback: false,
    getItem(key) {
      if (key === MAIN_KEY && this.pendingMainReadback) {
        this.pendingMainReadback = false; throw Error('A single confirmation read failed');
      }
      return data.get(key) ?? null;
    },
    setItem(key, text) {
      events.push({ type: 'write', key });
      if (key === MAIN_KEY && this.blockMain || key === HUNT_KEY && this.blockHunt) throw Error('Quota');
      data.set(key, text);
      if (key === MAIN_KEY && this.uncertainMainOnce) {
        this.uncertainMainOnce = false; this.pendingMainReadback = true;
      }
    },
    removeItem(key) { events.push({ type: 'remove', key }); data.delete(key); },
  };
}
function checkpoint(runtime, flight = null) {
  const state = { bossMechanics: { missionId: 'jungle-vey' },
    player: { biomaskV1: runtime, maskOn: lifecycle.biomaskOnlineV1(runtime) },
    ...(flight ? { biomaskFlightV2: flight } : {}) };
  return { version: 1, nextCheckpointIndex: 0, checkpoint: state,
    checksum: active.activeHuntSnapshotChecksum(JSON.stringify(state)) };
}
function mount({ legacy = false } = {}) {
  const device = storage();
  let initial = saves.defaultSave(OWNER);
  const recordedAppearance = structuredClone(initial.appearance);
  let flight = null;
  if (!legacy) {
    const started = bridge.prepareCampaignBiomaskV2(initial, 'host:1', 'jungle-vey', initial.appearance);
    assert(started.ok, started.message); flight = started.flight;
    initial.biomaskCampaignV2 = started.state;
  } else initial.appearance = { ...initial.appearance, presetId: 'custom', biomaskId: 'feral' };
  const firstWrite = saves.writeSaveWithStatus(initial, device, MAIN_KEY);
  assert(firstWrite.persisted, firstWrite.failure); initial = firstWrite.save;
  device.events.length = 0;
  const saveRef = { current: initial };
  const session = { ownerSaveCreatedAt: OWNER, missionId: 'jungle-vey', difficultyId: 'hunter', encounterRun: 0,
    runId: 'host:1', sequence: 0, startedAt: OWNER,
    configuration: { appearance: recordedAppearance, ...(flight ? { biomaskFlightV2: flight, biomaskAppearanceV2: recordedAppearance } : {}) },
    lastAttempted: null, lastPersisted: null };
  const view = { screen: 'mission', toasts: [], failure: null, pendingResult: null, resumable: null,
    checksAfterReconciliation: 0, renderedSave: initial };
  const environment = {
    ...bridge,
    saveRef, entry: { ownerCreatedAt: OWNER },
    sessionAliveRef: { current: true }, activeHuntSessionRef: { current: session },
    activeHuntWriteFailureRef: { current: null }, pendingSocialWriteRef: { current: null },
    pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null },
    reserveCapturePendingUpdateRefV1: { current: null }, missionSettlementRef: { current: false },
    normalizeHunterAppearanceV146: saves.normalizeHunterAppearanceV146,
    hunterBiomaskIdentityV2: identity.hunterBiomaskIdentityV2,
    ACTIVE_HUNT_SAVE_VERSION: active.ACTIVE_HUNT_SAVE_VERSION,
    ACTIVE_HUNT_RUNTIME_REVISION: active.ACTIVE_HUNT_RUNTIME_REVISION,
    writeActiveHuntSave: candidate => active.writeActiveHuntSave(candidate, { storage: device, key: HUNT_KEY }),
    reconcileHuntWrite: () => active.loadActiveHuntSave({ storage: device, key: HUNT_KEY }),
    writeCampaignAfterMimicryV276: candidate => saves.writeSaveWithStatus(candidate, device, MAIN_KEY),
    reconcileSaveWrite: (attempt, owner) => saves.reconcileSaveWrite(attempt, owner, device, MAIN_KEY),
    setSave: next => { view.renderedSave = next; },
    setSaveFailure: failure => { view.failure = failure; },
    setToast: message => { view.toasts.push(message); },
    setPendingHuntResult: value => { view.pendingResult = value; },
    setHuntResumePayload: value => { view.resumePayload = value; },
    setHuntRuntimeSave: value => { view.runtimeSave = value; },
    setSelectedMission: value => { view.selectedMission = value; },
    setResumableHunt: value => { view.resumable = value; },
    setScreen: value => { view.screen = value; },
    // These fixtures are normal adult hunts without a simultaneous rite,
    // temporal jump, capture admission or mimicry transaction.
    isExplorationMission: () => false,
    confirmedMainlineYearV1: () => 2026,
    trackReserveCaptureWriteV1: () => {},
    reconcileMimicryAttemptV276: () => null,
    checkHuntSessionForSettlement: () => { view.checksAfterReconciliation++; return false; },
  };
  const host = new Function(...Object.keys(environment), compiled)(...Object.values(environment));
  const runtime = lifecycle.damageBiomaskV1(flight?.seed ?? lifecycle.createBiomaskLifecycleV1('jungle'),
    { amount: 63, hit: 'head' }, actor).state;
  const payload = { snapshot: checkpoint(runtime, flight), retryCheckpoint: null, elapsed: 12 };
  return { device, saveRef, session, view, environment, host, flight, runtime, payload };
}

test('host checkpoints commit the sidecar first and a refused campaign write blocks suspension', () => {
  const setup = mount(); setup.device.blockMain = true;
  assert.equal(setup.host.persistActiveHuntCheckpoint(setup.payload), false);
  assert.equal(setup.session.sequence, 1);
  const persistedHunt = active.loadActiveHuntSave({ storage: setup.device, key: HUNT_KEY }).save;
  assert(persistedHunt); assert.equal(persistedHunt.snapshot.checkpoint.player.biomaskV1.condition, 37);
  assert.equal(JSON.parse(setup.device.data.get(MAIN_KEY)).biomaskCampaignV2.pieces[0].condition, 100);
  const writes = setup.device.events.filter(event => event.type === 'write').map(event => event.key);
  assert(writes.indexOf(HUNT_KEY) < writes.indexOf(MAIN_KEY));
  assert(setup.environment.pendingSocialWriteRef.current);
  setup.host.suspendActiveHunt(setup.payload);
  assert.equal(setup.view.screen, 'mission');
  assert.strictEqual(setup.environment.activeHuntSessionRef.current, setup.session);
  assert.equal(setup.view.resumable, null);
  assert.equal(setup.device.events.some(event => event.type === 'remove'), false);
  assert.equal(setup.environment.activeHuntWriteFailureRef.current, 'write-failed');

  setup.device.blockMain = false;
  setup.host.suspendActiveHunt(setup.payload);
  assert.equal(setup.view.screen, 'title');
  assert.equal(setup.environment.activeHuntSessionRef.current, null);
  assert(setup.view.resumable);
  const ledger = JSON.parse(setup.device.data.get(MAIN_KEY)).biomaskCampaignV2;
  assert.equal(ledger.pieces[0].condition, 37); assert.equal(ledger.pieces.length, 1);
  assert.equal(ledger.activeSortie.latest.sequence, setup.view.resumable.sequence);
});

test('a failed sidecar write cannot publish campaign wear ahead of its recoverable checkpoint', () => {
  const setup = mount(); setup.device.blockHunt = true;
  const before = setup.device.data.get(MAIN_KEY);
  assert.equal(setup.host.persistActiveHuntCheckpoint(setup.payload), false);
  assert.equal(setup.device.data.get(MAIN_KEY), before);
  assert.equal(setup.session.sequence, 0); assert.equal(setup.session.lastPersisted, null);
  assert.equal(setup.environment.pendingSocialWriteRef.current, null);
  assert.equal(setup.device.events.some(event => event.type === 'write' && event.key === MAIN_KEY), false);
});

test('completeMission retains the terminal result while a prior campaign checkpoint still cannot be confirmed', () => {
  const setup = mount(); setup.device.blockMain = true;
  assert.equal(setup.host.persistActiveHuntCheckpoint(setup.payload), false);
  const result = { missionId: 'jungle-vey', outcome: 'failed' };
  setup.host.completeMission(result, true);
  assert.deepEqual(setup.view.pendingResult, { result, returnToDeck: true });
  assert.equal(setup.view.checksAfterReconciliation, 0);
  assert.equal(setup.environment.missionSettlementRef.current, false);
  assert.equal(setup.environment.pendingTerminalRunRef.current, null);
  assert.strictEqual(setup.environment.activeHuntSessionRef.current, setup.session);
  assert(setup.environment.pendingSocialWriteRef.current);
  assert.equal(setup.view.screen, 'mission');
});

test('completeMission reconciles an actually stored checkpoint before entering terminal settlement', () => {
  const setup = mount(); setup.device.uncertainMainOnce = true;
  assert.equal(setup.host.persistActiveHuntCheckpoint(setup.payload), false);
  assert.equal(setup.saveRef.current.biomaskCampaignV2.pieces[0].condition, 100);
  assert.equal(JSON.parse(setup.device.data.get(MAIN_KEY)).biomaskCampaignV2.pieces[0].condition, 37);
  const writes = setup.device.events.filter(event => event.type === 'write' && event.key === MAIN_KEY).length;
  const result = { missionId: 'jungle-vey', outcome: 'failed' };
  setup.host.completeMission(result);
  assert.equal(setup.environment.pendingSocialWriteRef.current, null);
  assert.equal(setup.saveRef.current.biomaskCampaignV2.pieces[0].condition, 37);
  assert.equal(setup.view.renderedSave.biomaskCampaignV2.pieces[0].condition, 37);
  assert.equal(setup.view.checksAfterReconciliation, 0);
  assert.deepEqual(setup.view.pendingResult, { result, returnToDeck: false });
  assert.equal(setup.environment.pendingTerminalRunRef.current, null);
  assert.equal(setup.device.events.filter(event => event.type === 'write' && event.key === MAIN_KEY).length, writes);
  setup.host.completeMission(result);
  assert.equal(setup.view.checksAfterReconciliation, 1);
  assert.equal(setup.environment.missionSettlementRef.current, false);
});

for (const outcome of ['extracted', 'failed', 'abandoned']) {
  test(`retireArrivalRecovery can clean an already settled ${outcome} sidecar without rewriting its receipt`, () => {
    const setup = mount(); assert(setup.host.persistActiveHuntCheckpoint(setup.payload));
    const report = masks.biomaskReturnFromRuntimeV2(setup.flight, setup.runtime, setup.session.sequence + 1, outcome);
    const settled = masks.settleBiomaskSortieV2(setup.saveRef.current.biomaskCampaignV2, report);
    assert(settled.ok, settled.message);
    const written = saves.writeSaveWithStatus({ ...setup.saveRef.current, biomaskCampaignV2: settled.state }, setup.device, MAIN_KEY);
    assert(written.persisted, written.failure); setup.saveRef.current = written.save;
    const before = structuredClone(written.save.biomaskCampaignV2);
    setup.environment.activeHuntSessionRef.current = null;
    assert.equal(setup.host.retireArrivalRecovery(setup.session, true), true);
    assert.deepEqual(setup.saveRef.current.biomaskCampaignV2, before);
    assert.equal(setup.saveRef.current.biomaskCampaignV2.lastReturn.report.outcome, outcome);
    assert.equal(setup.saveRef.current.biomaskCampaignV2.pieces[0].condition, 37);
  });
}

test('legacy retirement binds damage to the frozen departure appearance after the current wardrobe changes', () => {
  const setup = mount({ legacy: true });
  assert(setup.host.persistActiveHuntCheckpoint(setup.payload));
  assert.equal(setup.saveRef.current.biomaskCampaignV2, undefined);
  assert.equal(setup.saveRef.current.appearance.biomaskId, 'feral');
  assert.equal(setup.host.retireArrivalRecovery(setup.session, true), true);
  assert.deepEqual(setup.saveRef.current.biomaskCampaignV2.pieces, [
    { maskId: 'jungle', condition: 37, disposition: 'carried' },
  ]);
  assert.equal(setup.saveRef.current.appearance.biomaskId, 'feral');
  assert.equal(setup.saveRef.current.biomaskCampaignV2.lastReturn.legacy, true);
});

function settledLegacyHost(outcome) {
  const setup = mount({ legacy: true });
  const earlier = lifecycle.damageBiomaskV1(lifecycle.createBiomaskLifecycleV1('jungle'), { amount: 20, hit: 'head' }, actor).state;
  setup.payload = { ...setup.payload, snapshot: checkpoint(earlier) };
  assert(setup.host.persistActiveHuntCheckpoint(setup.payload));
  const terminal = outcome === 'failed'
    ? lifecycle.stepBiomaskV1(lifecycle.commandBiomaskV1(setup.runtime, { type: 'drop' }, actor).state, 5, actor).state
    : setup.runtime;
  const ledger = masks.initializeBiomaskCampaignV2(undefined, OWNER).state;
  const imported = masks.importLegacyBiomaskReturnV2(ledger, { ownerCreatedAt: OWNER,
    runId: setup.session.runId, missionId: setup.session.missionId, expectedRevision: ledger.revision,
    maskId: 'jungle', runtime: terminal, sequence: setup.session.sequence + 1, outcome });
  assert(imported.ok, imported.message);
  const written = saves.writeSaveWithStatus({ ...setup.saveRef.current, biomaskCampaignV2: imported.state }, setup.device, MAIN_KEY);
  assert(written.persisted, written.failure); setup.saveRef.current = written.save;
  setup.environment.activeHuntSessionRef.current = null;
  return setup;
}

for (const outcome of ['extracted', 'failed']) {
  test(`legacy ${outcome} cleanup preserves the exact terminal receipt despite an older healthier sidecar`, () => {
    const setup = settledLegacyHost(outcome);
    const before = structuredClone(setup.saveRef.current.biomaskCampaignV2);
    const oldSidecar = active.loadActiveHuntSave({ storage: setup.device, key: HUNT_KEY }).save;
    assert.equal(oldSidecar.snapshot.checkpoint.player.biomaskV1.condition, 80);
    assert.equal(before.lastReturn.report.runtime.condition, 37);
    assert.equal(setup.host.retireArrivalRecovery(setup.session, true), true);
    assert.deepEqual(setup.saveRef.current.biomaskCampaignV2, before);
    assert.deepEqual(JSON.parse(setup.device.data.get(MAIN_KEY)).biomaskCampaignV2, before);
    assert.equal(setup.saveRef.current.biomaskCampaignV2.lastReturn.report.outcome, outcome);
    assert.equal(setup.saveRef.current.biomaskCampaignV2.pieces[0].disposition, outcome === 'failed' ? 'lost' : 'carried');
  });
}

test('legacy cleanup cannot retire a different owner, run, mission or piece through its repeated-return shortcut', () => {
  const setup = settledLegacyHost('extracted');
  const before = setup.device.data.get(MAIN_KEY);
  for (const patch of [
    { ownerSaveCreatedAt: '2026-01-01T00:00:00.000Z' },
    { runId: 'another-sidecar' },
    { missionId: 'another-mission' },
  ]) {
    assert.equal(setup.host.retireArrivalRecovery({ ...setup.session, ...patch }, true), false);
    assert.equal(setup.device.data.get(MAIN_KEY), before);
  }
  const wrongPiece = bridge.abandonCampaignBiomaskV2(setup.saveRef.current, setup.session.configuration,
    setup.payload.snapshot, setup.session.sequence + 1, undefined, false,
    { runId: setup.session.runId, missionId: setup.session.missionId, maskId: 'feral' });
  assert.equal(wrongPiece.ok, false); assert.equal(wrongPiece.repeated, false);
  const futureSequence = bridge.abandonCampaignBiomaskV2(setup.saveRef.current, setup.session.configuration,
    setup.payload.snapshot, setup.session.sequence + 2, undefined, false,
    { runId: setup.session.runId, missionId: setup.session.missionId, maskId: 'jungle' });
  assert.equal(futureSequence.ok, false); assert.equal(futureSequence.repeated, false);
  assert.equal(setup.device.data.get(MAIN_KEY), before);
});

test('a later authenticated legacy run imports its own damage instead of replaying the old terminal receipt', () => {
  const setup = settledLegacyHost('extracted');
  const previous = structuredClone(setup.saveRef.current.biomaskCampaignV2);
  const cleared = active.clearActiveHuntSave({ storage: setup.device, key: HUNT_KEY,
    expectedRunId: setup.session.runId, expectedSequence: setup.session.sequence });
  assert(cleared.cleared);
  const later = { ...setup.session, runId: 'host:authentic-legacy-2', sequence: 0,
    lastAttempted: null, lastPersisted: null };
  setup.environment.activeHuntSessionRef.current = later;
  const runtime = lifecycle.damageBiomaskV1(lifecycle.createBiomaskLifecycleV1('jungle'), { amount: 80, hit: 'head' }, actor).state;
  assert(setup.host.persistActiveHuntCheckpoint({ ...setup.payload, snapshot: checkpoint(runtime) }));
  assert.equal(setup.host.retireArrivalRecovery(later, true), true);
  const after = setup.saveRef.current.biomaskCampaignV2;
  assert.equal(after.revision, previous.revision + 1);
  assert.equal(after.nextSortieSerial, previous.nextSortieSerial + 1);
  assert.equal(after.lastReturn.report.lease.runId, later.runId);
  assert.equal(after.lastReturn.report.outcome, 'abandoned');
  assert.equal(after.pieces[0].condition, 20);
});
