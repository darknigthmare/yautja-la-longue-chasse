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
const workshopAccess = source.load('app/game/systems/biomaskWorkshopAccessV2.ts');
const shipInterior = source.load('app/game/systems/shipInterior25d.ts');
const customization = source.load('app/game/systems/hunterCustomizationV146.ts');
const appearanceIdentityV3 = source.load('app/game/systems/hunterAppearanceIdentityV3.ts');
const tribunal = source.load('app/game/systems/honorTribunalV147.ts');
const client = ts.createSourceFile('GameClient.tsx', readFileSync(new URL('../app/game/GameClient.tsx', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const callbacks = ['persistSocialProgress', 'persistActiveHunt', 'persistActiveHuntCheckpoint',
  'suspendActiveHunt', 'retireArrivalRecovery', 'completeMission'];
const workshopCallbacks = ['biomaskWorkshopContextV2', 'openBiomaskWorkshopV2', 'commitBiomaskWorkshopV2'];
const displayValues = ['biomaskWorkshopDisplayPresenceV2', 'biomaskWorkshopDisplayContextV2'];
const declarations = new Map(), displayDeclarations = new Map();
function visit(node) {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && [...callbacks, ...workshopCallbacks].includes(node.name.text)) {
    assert.equal(declarations.has(node.name.text), false, `one production callback: ${node.name.text}`);
    assert(node.initializer && ts.isCallExpression(node.initializer));
    const callback = node.initializer.arguments[0];
    assert(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback));
    declarations.set(node.name.text, callback.getText(client));
  }
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && displayValues.includes(node.name.text)) {
    assert.equal(displayDeclarations.has(node.name.text), false, `one production display value: ${node.name.text}`);
    assert(node.initializer);
    displayDeclarations.set(node.name.text, node.initializer.getText(client));
  }
  ts.forEachChild(node, visit);
}
visit(client);
assert.equal(declarations.size, callbacks.length + workshopCallbacks.length);
assert.equal(displayDeclarations.size, displayValues.length);
function productionHelper(name) {
  const found = client.statements.filter(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.equal(found.length, 1, `one production helper: ${name}`);
  return found[0].getText(client);
}
const helpers = ['isJsonObject', 'legacyHuntBiomaskIdentityV2', 'reserveIntakeStateChangedV1'].map(productionHelper);
const compiled = ts.transpileModule([
  ...helpers,
  ...callbacks.map(name => `const ${name} = ${declarations.get(name)};`),
  `return { ${callbacks.join(', ')} };`,
].join('\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const compiledWorkshop = ts.transpileModule([
  productionHelper('campaignAppearanceV146'),
  ...displayValues.map(name => `const ${name} = ${displayDeclarations.get(name)};`),
  ...workshopCallbacks.map(name => `const ${name} = ${declarations.get(name)};`),
  `return { displayContext: biomaskWorkshopDisplayContextV2, ${workshopCallbacks.join(', ')} };`,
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
    captureHunterAppearanceForDepartureV3: appearanceIdentityV3.captureHunterAppearanceForDepartureV3,
    resolveHunterPresentationV3: appearanceIdentityV3.resolveHunterPresentationV3,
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

/** Re-render the actual display expressions and callbacks with React state
 * inputs. Live refs, physical observation, reducers and the campaign writer
 * remain separate, so an earlier displayed quote cannot become authority. */
function mountWorkshop() {
  const setup = mount();
  const returned = masks.settleBiomaskSortieV2(setup.saveRef.current.biomaskCampaignV2,
    masks.biomaskReturnFromRuntimeV2(setup.flight, setup.runtime, 1, 'extracted'));
  assert(returned.ok, returned.message);
  const written = saves.writeSaveWithStatus({ ...setup.saveRef.current,
    biomaskCampaignV2: returned.state, profile: { ...setup.saveRef.current.profile, clanMarks: 100 } }, setup.device, MAIN_KEY);
  assert(written.persisted, written.failure);
  setup.saveRef.current = setup.view.renderedSave = written.save;
  setup.environment.activeHuntSessionRef.current = null;
  setup.device.events.length = 0;
  const physical = { current: { roomId: 'wall-armory', ...shipInterior.SHIP_INTERIOR_25D_ROOMS['wall-armory'].station.approach }, reads: 0 };
  const observed = workshopAccess.shipBiomaskWorkshopPresenceV2(physical.current);
  assert.deepEqual(observed, { kind: 'ship-armory', inInteractionRange: true });
  const environment = { ...setup.environment, ...masks, ...workshopAccess, ...customization, ...tribunal,
    persistSocialProgress: setup.host.persistSocialProgress,
    hydrated: true, hubLocation: 'deck', screen: 'armory', newGamePhase: null,
    gameFocusedV89: true, settingsOpen: false, archiveTransferBusy: false, archiveRecoveryIssue: null,
    campaignSaveBusy: false, pendingHuntResult: null, resumableHunt: null, biomaskWorkshopOpenV2: false,
    biomaskWorkshopDisplayV2: { ownerCreatedAt: OWNER, presence: observed },
    biomaskWorkshopObserverRefV2: { current: () => { physical.reads++; return physical.current; } },
    // Rescue ownership is an independent activity gate, as in the other host
    // fixtures above. Its current refusal must still be obeyed by this callback.
    rescuePhysicalActivityRefusalR1EE: () => setup.view.rescueRefusal ?? null,
    setBiomaskWorkshopOpenV2: value => { environment.biomaskWorkshopOpenV2 = value; },
  };
  const render = (overrides = {}) => {
    const values = { ...environment, save: setup.view.renderedSave, ...overrides };
    return new Function(...Object.keys(values), compiledWorkshop)(...Object.values(values));
  };
  const command = { type: 'repair', maskId: 'jungle', expectedRevision: returned.state.revision };
  const open = () => {
    render().openBiomaskWorkshopV2();
    assert.equal(environment.biomaskWorkshopOpenV2, true);
    const host = render();
    const quote = masks.quoteBiomaskWorkshopV2(setup.saveRef.current.biomaskCampaignV2, command,
      host.displayContext, setup.saveRef.current.profile.clanMarks);
    assert(quote.ok, quote.message); assert(quote.cost > 0);
    return { host, quote };
  };
  return { ...setup, environment, physical, render, command, open };
}

test('workshop display reads only React save and confirmed owner observation, never refs or the live observer', () => {
  const setup = mountWorkshop();
  const forbidden = { get current() { assert.fail('A display expression read a live ref'); } };
  const refs = { saveRef: forbidden, sessionAliveRef: forbidden, activeHuntSessionRef: forbidden,
    biomaskWorkshopObserverRefV2: forbidden };
  const confirmed = setup.render(refs).displayContext;
  assert.equal(confirmed.kind, 'ship-armory'); assert.equal(confirmed.inInteractionRange, true);
  assert.equal(confirmed.active, true); assert.equal(confirmed.huntActive, false);
  for (const observation of [null, { ownerCreatedAt: 'another-owner', presence: { kind: 'ship-armory', inInteractionRange: true } }]) {
    const display = setup.render({ ...refs, biomaskWorkshopDisplayV2: observation }).displayContext;
    assert.equal(display.kind, 'remote'); assert.equal(display.inInteractionRange, false);
  }
  const foreign = setup.render({ ...refs, save: { ...setup.view.renderedSave, createdAt: 'another-owner' } }).displayContext;
  assert.equal(foreign.kind, 'remote'); assert.equal(foreign.active, false);
  assert.equal(setup.render({ ...refs, hydrated: false }).displayContext.active, false);
  assert.equal(setup.physical.reads, 0, 'Rendering cannot ask the ship actor for transaction authority');
  assert.equal(setup.device.events.length, 0);
});

for (const [label, change] of [
  ['observer removed', setup => { setup.environment.biomaskWorkshopObserverRefV2.current = null; }],
  ['actor leaves the post', setup => { setup.physical.current = null; }],
  ['actor is out of range', setup => { setup.physical.current = { roomId: 'wall-armory', x: 32, y: 32 }; }],
  ['campaign owner changes', setup => { setup.saveRef.current = { ...setup.saveRef.current, createdAt: 'another-owner' }; }],
  ['session expires', setup => { setup.environment.sessionAliveRef.current = false; }],
  ['live hunt starts before React publication', setup => { setup.environment.activeHuntSessionRef.current = setup.session; }],
  ['focus is lost', setup => { setup.environment.gameFocusedV89 = false; }],
  ['settings pause opens', setup => { setup.environment.settingsOpen = true; }],
  ['archive transfer starts', setup => { setup.environment.archiveTransferBusy = true; }],
  ['archive recovery blocks the save', setup => { setup.environment.archiveRecoveryIssue = 'Pending recovery'; }],
  ['campaign checkpoint starts', setup => { setup.environment.campaignSaveBusy = true; }],
  ['hunt result becomes pending', setup => { setup.environment.pendingHuntResult = { result: {} }; }],
  ['a resumable hunt appears', setup => { setup.environment.resumableHunt = { runId: 'new-hunt' }; }],
  ['physical rescue takes ownership', setup => { setup.view.rescueRefusal = 'Recovery owns the actor'; }],
  ['workshop is closed', setup => { setup.environment.biomaskWorkshopOpenV2 = false; }],
]) {
  test(`a favourable displayed biomask quote cannot pay after ${label}`, () => {
    const setup = mountWorkshop(), { host } = setup.open();
    const displayed = structuredClone(host.displayContext), before = setup.device.data.get(MAIN_KEY);
    change(setup);
    const currentBeforeClick = JSON.stringify(setup.saveRef.current);
    const result = setup.render().commitBiomaskWorkshopV2(setup.command);
    assert.equal(result.ok, false, label);
    assert.deepEqual(host.displayContext, displayed, 'The earlier display remains only an observation');
    assert.equal(JSON.stringify(setup.saveRef.current), currentBeforeClick, 'A refused click cannot alter current memory');
    assert.equal(setup.device.data.get(MAIN_KEY), before, 'A refused click cannot charge or repair the durable record');
    assert.equal(setup.device.events.length, 0);
  });
}

test('a same-turn biomask callback reobserves the actor even while its rendered quote remains favourable', () => {
  const setup = mountWorkshop(), { host } = setup.open();
  const reads = setup.physical.reads, before = setup.device.data.get(MAIN_KEY);
  setup.physical.current = null;
  assert.equal(host.displayContext.inInteractionRange, true);
  assert.equal(host.commitBiomaskWorkshopV2(setup.command).ok, false);
  assert.equal(setup.physical.reads, reads + 1);
  assert.equal(setup.device.data.get(MAIN_KEY), before); assert.equal(setup.device.events.length, 0);
});

test('a same-turn biomask callback refuses the old displayed price after the live balance is spent', () => {
  const setup = mountWorkshop(), { host, quote } = setup.open();
  assert(quote.ok); assert.equal(setup.view.renderedSave.profile.clanMarks, 100);
  setup.saveRef.current = { ...setup.saveRef.current, profile: { ...setup.saveRef.current.profile, clanMarks: 0 } };
  const before = setup.device.data.get(MAIN_KEY), current = JSON.stringify(setup.saveRef.current);
  assert.equal(host.commitBiomaskWorkshopV2(setup.command).ok, false);
  assert.equal(JSON.stringify(setup.saveRef.current), current);
  assert.equal(setup.device.data.get(MAIN_KEY), before); assert.equal(setup.device.events.length, 0);
});

test('confirmed biomask repair debits once and replay after a real save reload does not write again', () => {
  const setup = mountWorkshop(), { host, quote } = setup.open();
  assert.equal(host.commitBiomaskWorkshopV2(setup.command).ok, true);
  const first = setup.device.data.get(MAIN_KEY), ledger = setup.saveRef.current.biomaskCampaignV2;
  assert.equal(setup.saveRef.current.profile.clanMarks, 100 - quote.cost);
  assert.equal(ledger.pieces[0].condition, 100); assert.equal(ledger.lastWorkshop.cost, quote.cost);
  assert.equal(host.commitBiomaskWorkshopV2(setup.command).ok, true, 'An already recorded command is idempotent');
  setup.saveRef.current = setup.view.renderedSave = saves.normalizeSave(JSON.parse(first));
  assert.equal(setup.render().commitBiomaskWorkshopV2(setup.command).ok, true);
  assert.equal(setup.device.data.get(MAIN_KEY), first);
  assert.equal(setup.saveRef.current.profile.clanMarks, 100 - quote.cost);
  // The confirmed writer also keeps one recovery copy; neither replay writes.
  assert.deepEqual(setup.device.events.filter(event => event.type === 'write').map(event => event.key),
    [MAIN_KEY, `${MAIN_KEY}.backup`]);
});

for (const failure of ['blocked write', 'uncertain confirmation']) {
  test(`biomask repair retries a ${failure} through the real campaign writer without double debit`, () => {
    const setup = mountWorkshop(), { host, quote } = setup.open();
    if (failure === 'blocked write') setup.device.blockMain = true;
    else setup.device.uncertainMainOnce = true;
    const before = setup.device.data.get(MAIN_KEY);
    assert.equal(host.commitBiomaskWorkshopV2(setup.command).ok, false);
    assert.equal(setup.saveRef.current.profile.clanMarks, 100);
    assert.equal(setup.saveRef.current.biomaskCampaignV2.pieces[0].condition, 37);
    if (failure === 'blocked write') assert.equal(setup.device.data.get(MAIN_KEY), before);
    setup.device.blockMain = false;
    assert.equal(host.commitBiomaskWorkshopV2(setup.command).ok, true);
    assert.equal(setup.saveRef.current.profile.clanMarks, 100 - quote.cost);
    assert.equal(setup.saveRef.current.biomaskCampaignV2.pieces[0].condition, 100);
    const confirmed = setup.device.data.get(MAIN_KEY);
    assert.equal(host.commitBiomaskWorkshopV2(setup.command).ok, true);
    assert.equal(setup.device.data.get(MAIN_KEY), confirmed);
    assert.deepEqual(setup.device.events.filter(event => event.type === 'write').map(event => event.key),
      failure === 'blocked write' ? [MAIN_KEY, MAIN_KEY, `${MAIN_KEY}.backup`] : [MAIN_KEY]);
  });
}
