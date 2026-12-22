import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { attachGameClientCaptureWriteV1 } from './helpers/game-client-capture-write-v1.mjs';
import { reserveIntakeStorageV1 } from './helpers/reserve-intake-campaign-v1.mjs';
import { reserveCaptureCampaignV2, playReserveCaptureV2, RESERVE_CAPTURE_FIXTURE_V2 } from './helpers/reserve-capture-runtime-v2.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const filename = path.join(root, 'app/game/GameClient.tsx');
const tree = ts.createSourceFile(filename, readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declarations = new Map(), imports = new Map(), effects = [];
function visit(node) {
  if (ts.isVariableDeclaration(node)) {
    const names = ts.isIdentifier(node.name) ? [node.name.text] : ts.isArrayBindingPattern(node.name)
      ? node.name.elements.filter(ts.isBindingElement).map(element => element.name.getText(tree)) : [];
    for (const name of names) if (!declarations.has(name)) declarations.set(name, node);
  }
  if (ts.isImportDeclaration(node) && node.importClause?.namedBindings && ts.isNamedImports(node.importClause.namedBindings))
    for (const entry of node.importClause.namedBindings.elements) imports.set(entry.name.text, {
      specifier: node.moduleSpecifier.text, name: entry.propertyName?.text ?? entry.name.text,
    });
  if (ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect') effects.push(node);
  ts.forEachChild(node, visit);
}
visit(tree);
function actual(expression, environment) {
  assert(expression, 'the production expression exists');
  const compiled = ts.transpileModule(`return (${expression.getText(tree)});`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  return new Function(...Object.keys(environment), compiled)(...Object.values(environment));
}
function callback(name, environment) {
  const initializer = declarations.get(name)?.initializer;
  assert(initializer && ts.isCallExpression(initializer), `actual ${name} callback exists`);
  return actual(initializer.arguments[0], environment);
}
const exitEffects = effects.filter(effect => effect.arguments[0]?.getText(tree).includes('captureExpeditionExitRevisionV2'));
assert.equal(exitEffects.length, 1, 'one real post-render suspension handoff');

// Hooks store values only. Every capture initializer and setter is extracted
// from GameClient, alongside the shared real navigation/write tracker.
function attachCaptureSession(environment) {
  const names = ['lifePathsOpen', 'captureExpeditionOpenV2', 'captureExpeditionWritePendingV2', 'captureExpeditionMessageV2',
    'captureExpeditionFailureV2', 'captureExpeditionExitRevisionV2', 'captureExpeditionCandidateRefV2',
    'captureExpeditionFinishRefV2', 'captureExpeditionSuspendRefV2', 'pendingSocialWriteRef', 'planetaryWriteStateRefV1', 'planetaryWriterOwnsRefV1',
    'planetaryClockRefV1', 'planetarySceneOpenV1', 'warHeroExitReadyRef',
    'mimicryWriteAttemptRefV276', 'nurseryWriteAttemptRef'];
  const values = [], exported = [], statements = [];
  let stateIndex = 0;
  for (const name of names) {
    const declaration = declarations.get(name); assert(declaration?.initializer, `real capture binding ${name}`);
    statements.push('const ' + declaration.getText(tree) + ';');
    if (ts.isArrayBindingPattern(declaration.name)) {
      const setter = declaration.name.elements[1].name.getText(tree);
      exported.push(`get ${name}(){return readState(${stateIndex++});}`, setter);
    } else exported.push(name);
  }
  const compiled = ts.transpileModule(statements.join('\n') + '\nreturn {' + exported.join(',') + '};', {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  const mounted = new Function('useRef', 'useState', 'readState', compiled)(current => ({ current }), initial => {
    const index = values.length; values.push(typeof initial === 'function' ? initial() : initial);
    return [values[index], next => { values[index] = typeof next === 'function' ? next(values[index]) : next; }];
  }, index => values[index]);
  Object.defineProperties(environment, Object.getOwnPropertyDescriptors(mounted));
  return attachGameClientCaptureWriteV1(environment);
}

let native, nativeFailure;
function playedCapture() {
  if (nativeFailure) throw nativeFailure;
  if (!native) {
    try {
      const source = homeworldSceneSsrV78(root), campaign = reserveCaptureCampaignV2({ source });
      const played = playReserveCaptureV2(campaign);
      native = { source, campaign, played, checkpoints: played.commands.filter(command => command.type === 'checkpoint') };
      assert(native.checkpoints.length > 1, 'the native capture records more than its initial state');
      assert(played.report.reserveCaptureDeliveryV2, 'the fixture has physically boarded its actual captive');
      assert(played.report.reserveCaptureReturnV2, 'the fixture carries its native body and charge report');
    } catch (error) { nativeFailure = error; throw error; }
  }
  return native;
}
function imported(name, source) {
  const binding = imports.get(name); assert(binding?.specifier.startsWith('.'), `real production import ${name}`);
  const base = path.resolve(path.dirname(filename), binding.specifier);
  const file = [base, base + '.ts', base + '.tsx'].find(existsSync); assert(file, binding.specifier);
  const value = source.load(path.relative(root, file))[binding.name]; assert.notEqual(value, undefined, name); return value;
}
let serial = 0;
function client(stage = 'ready') {
  const fixture = playedCapture(), { source, campaign, played } = fixture;
  const initial = stage === 'terminal' ? played.terminalSave : stage === 'active' ? played.preFinish : played.before;
  const key = 'game-client-reserve-capture-v2:' + (++serial), storage = reserveIntakeStorageV1(key);
  const first = campaign.saves.writeSaveWithStatus(structuredClone(initial), storage, key); assert(first.persisted, first.failure);
  const calls = { proposals: [], attempts: [], reconciliation: [], screens: [], messages: [], slots: [], menu: 0, failures: [] };
  const catalog = { slots: [{ id: 'capture-owned-slot', status: 'ready', ownerCreatedAt: first.save.createdAt, revision: 7 }] };
  const environment = attachCaptureSession({
    saveRef: { current: first.save }, sessionAliveRef: { current: true }, entry: { ownerCreatedAt: first.save.createdAt, slotId: 'capture-owned-slot' },
    screen: 'reserve-command', settingsOpen: false, gameFocusedV89: true, archiveTransferBusy: false, archiveRecoveryIssue: null,
    campaignSaveBusy: false, campaignCheckpointKind: null, pendingHuntResult: null, resumableHunt: null, activeHuntSessionRef: { current: null },
    pendingTrophyCommitRef: { current: null }, pendingTrophyCommit: null, pendingTerminalRunRef: { current: null },
    pendingTemporalProgressionRefV1: { current: null }, saveFailure: null, badlandsNativePlayingV1: false,
    hydrated: true, nurseryPersistenceHealthyRef: { current: true }, campaignOperationRef: { current: false },
    campaignCatalog: catalog, campaignLocation: 'deck', campaignMenuSceneKey: 'ship-deck', archiveSelectionRef: { current: 0 },
    setSave(value) { environment.renderedSave = value; },
    setSaveFailure(value) { environment.saveFailure = value; calls.failures.push(value); },
    setToast(value) { calls.messages.push(value); }, setCampaignSaveMessage(value) { calls.messages.push(value); },
    setScreen(value) { environment.screen = value; calls.screens.push(value); },
    setSettingsOpen(value) { environment.settingsOpen = value; },
    setCampaignCheckpointKind(value) { environment.campaignCheckpointKind = value; environment.campaignSaveBusy = value !== null; },
    setCampaignCatalog(value) { environment.campaignCatalog = value; }, loadCampaignSlots: () => catalog,
    // The async IndexedDB slot adapter is a controlled I/O boundary. Its
    // admission, ownership checks and ordering execute the actual callback.
    async saveCampaignCheckpoint(slotId, options) { calls.slots.push({ slotId, options }); return { ok: true, catalog, message: 'Stored' }; },
    onMainMenu() { calls.menu++; },
    setPendingTemporalProgressionV1(value) { environment.pendingTemporalProgressionRefV1.current = value; },
    writeSaveWithStatus(value) { calls.attempts.push(value); return campaign.saves.writeSaveWithStatus(value, storage, key); },
    reconcileSaveWrite(attempt, owner) { const result = campaign.saves.reconcileSaveWrite(attempt, owner, storage, key); calls.reconciliation.push(result.status); return result; },
    runReserveCaptureExpeditionCommandV2(save, command) {
      calls.proposals.push(structuredClone(command)); return campaign.api.runReserveCaptureExpeditionCommandV2(save, command);
    },
    reserveCaptureCheckpointCommandV2: campaign.api.reserveCaptureCheckpointCommandV2,
    reserveCaptureFinishCommandV2: campaign.api.reserveCaptureFinishCommandV2,
  });
  for (const name of ['readPlanetaryClockV1', 'activeLifeActivityV2', 'activeWarpPrototypeSearchV10', 'retainUnchangedSaveReferencesV276', 'confirmedMainlineYearV1', 'tribunalBlocksChroniclePromotionV147', 'getChronicleRank',
    'createMimicryProfileV276', 'availableMimicryClipsV275', 'mimicryCapturedGoalsV276',
    'temporalHistoricalSaveIntegrityV1', 'temporalDepartureWarningV1', 'temporalConsentMatchesV1', 'temporalWarningFingerprintV1',
    'temporalDeparturePreflightBlockV1', 'inspectSpaceRoutesV159', 'historicalDepartureOnArrivalV1', 'shipReceiptV161',
    'currentSpaceRescueRecoveryR1EH', 'spaceRescuePlayerPresenceR1EE', 'activeSpaceRescuePresenceR1EF'])
    environment[name] = imported(name, source);
  environment.planetaryClockRefV1.current = environment.readPlanetaryClockV1(first.save.planetaryClockV1, first.save.createdAt);
  for (const name of ['rescuePhysicalActivityRefusalR1EE', 'rescueRecoveryOwnsSceneR1EH'])
    environment[name] = actual(tree.statements.find(node => ts.isFunctionDeclaration(node)
      && node.name?.text === name), environment);
  Object.defineProperty(environment, 'save', { enumerable: true, get: () => environment.saveRef.current });
  function render() {
    // Primitives are copied per render, as in React; refs keep their identity.
    // This matters when saveFailure clears before the suspension effect runs.
    const values = { ...environment }, result = {};
    values.checkpointBlockedReason = actual(declarations.get('checkpointBlockedReason').initializer, values);
    for (const name of ['reconcileMimicryAttemptV276', 'writeCampaignAfterMimicryV276', 'commitMimicryProgramV276',
      'persistSocialProgress', 'saveManagedCheckpoint', 'returnToMainMenu', 'commitCaptureExpeditionV2',
      'launchCaptureExpeditionV2', 'checkpointCaptureExpeditionV2', 'finishCaptureExpeditionV2', 'exitCaptureExpeditionV2',
      'suspendCaptureExpeditionV2', 'retryCaptureExpeditionV2', 'settleCaptureExpeditionV2', 'commitCaptureMimicryProgramV2', 'go']) {
      result[name] = values[name] = callback(name, values);
    }
    result.exitEffect = actual(exitEffects[0].arguments[0], values);
    return result;
  }
  const invoke = (name, ...args) => render()[name](...args);
  const payload = checkpoint => ({ snapshot: structuredClone(checkpoint.snapshot), elapsed: checkpoint.elapsed, retryCheckpoint: null });
  function start() {
    invoke('launchCaptureExpeditionV2', RESERVE_CAPTURE_FIXTURE_V2.source, RESERVE_CAPTURE_FIXTURE_V2.definitionId);
    assert.equal(environment.saveRef.current.reserveCaptureExpeditionV2?.status, 'active', environment.captureExpeditionFailureV2);
  }
  return { environment, calls, storage, key, fixture, render, invoke, payload, start,
    get save() { return environment.saveRef.current; },
    primaryWrites: () => storage.writes.filter(write => write.key === key).length,
    restored() { const restored = campaign.saves.loadSaveWithStatus(storage, key); assert(restored.loaded, restored.failure); return restored.save; },
    handoff() { const session = environment.saveRef.current.reserveCaptureExpeditionV2;
      return { runId: session.config.sourceRunId, revision: session.revision, checksum: String(session.snapshot?.checksum) }; },
    async flushExit() { render().exitEffect(); await Promise.resolve(); await Promise.resolve(); },
  };
}

test('capture writes carry the current owner clock and a planetary scene owns its exit', async () => {
  const c = client();
  const { createPlanetaryClockV1 } = c.fixture.source.load('app/game/systems/planetaryClockV1.ts');
  const clock = createPlanetaryClockV1(c.save.createdAt, (c.save.planetaryClockV1?.elapsedGameMs ?? 0) + 100);
  c.environment.planetaryClockRefV1.current = clock;
  c.environment.setPlanetarySceneOpenV1(true);
  await c.invoke('returnToMainMenu');
  assert.equal(c.calls.menu, 0);
  assert.equal(c.calls.slots.length, 0);
  c.environment.setPlanetarySceneOpenV1(false);
  c.start();
  assert.deepEqual(c.calls.attempts.at(-1).planetaryClockV1, clock);
  assert.deepEqual(c.restored().planetaryClockV1, clock);
});

test('real GameClient callbacks persist start, native checkpoints, terminal return and one intake settlement', () => {
  const c = client(), before = structuredClone(c.save); c.start();
  for (const checkpoint of c.fixture.checkpoints) assert(c.invoke('checkpointCaptureExpeditionV2', c.payload(checkpoint)), c.environment.captureExpeditionFailureV2);
  c.invoke('finishCaptureExpeditionV2', structuredClone(c.fixture.played.report));
  assert.equal(c.save.reserveCaptureExpeditionV2.status, 'terminal', c.environment.captureExpeditionFailureV2);
  assert.deepEqual(c.save.reserveCaptureExpeditionV2.returnReportV2, c.fixture.played.report.reserveCaptureReturnV2);
  assert.deepEqual(c.save.missionProgress, before.missionProgress); assert.equal(c.save.profile.honor, before.profile.honor);
  assert.equal(c.save.profile.clanMarks, before.profile.clanMarks); assert.equal(c.calls.menu, 0);
  c.invoke('settleCaptureExpeditionV2');
  assert.equal(c.save.reserveCaptureExpeditionV2.status, 'settled', c.environment.captureExpeditionFailureV2);
  const view = c.fixture.campaign.domain.getReserveHuntView(c.save);
  assert.equal((view.intake.pendingCaptures ?? [view.intake.pending]).filter(Boolean).length, 1);
  assert.equal(view.captives.length, 0, 'settlement queues the same body; admission is still a separate command');
  assert.equal(c.save.reserveCaptureIntakeV2.batches.hunt, 1);
  const writes = c.primaryWrites(); c.invoke('settleCaptureExpeditionV2');
  assert.equal(c.primaryWrites(), writes, 'a repeated callback cannot consume the source a second time');
  assert.deepEqual(c.restored(), c.save);
});

test('quota departure retains its exact candidate and signature, including customization, and blocks navigation', () => {
  const c = client(), before = structuredClone(c.save); c.storage.failPrimary = true;
  c.invoke('launchCaptureExpeditionV2', RESERVE_CAPTURE_FIXTURE_V2.source, RESERVE_CAPTURE_FIXTURE_V2.definitionId);
  const retained = c.environment.captureExpeditionCandidateRefV2.current;
  assert(retained); assert.equal(c.environment.captureExpeditionWritePendingV2, true);
  assert.equal(c.environment.reserveCaptureWritePendingV1, true); assert(c.environment.reserveCapturePendingUpdateRefV1.current);
  assert.deepEqual(c.save, before); assert.deepEqual(c.restored(), before);
  const attempts = c.calls.attempts.length, proposals = c.calls.proposals.length, signature = c.environment.reserveCapturePendingUpdateRefV1.current;
  c.storage.failPrimary = false;
  const customization = c.fixture.source.load('app/game/systems/hunterCustomizationV146.ts').emptyCustomizationV146();
  assert.equal(c.invoke('persistSocialProgress', { ...retained.update, customizationV146: customization }), false,
    'a different complete delta cannot reconcile or replace the retained capture proposal');
  assert.equal(c.calls.attempts.length, attempts); assert.equal(c.environment.reserveCapturePendingUpdateRefV1.current, signature);
  assert.equal(c.invoke('commitCaptureExpeditionV2', { ...retained.command, commandId: retained.command.commandId + ':other' }), false);
  for (const destination of ['title', 'medbay', 'deck']) c.invoke('go', destination);
  assert.deepEqual(c.calls.screens, []); assert.equal(c.environment.captureExpeditionCandidateRefV2.current, retained);
  c.invoke('retryCaptureExpeditionV2');
  assert.equal(c.calls.proposals.length, proposals, 'retry does not rerun or regenerate the domain proposal');
  assert.equal(c.save.reserveCaptureExpeditionV2.status, 'active'); assert.equal(c.environment.captureExpeditionCandidateRefV2.current, null);
  assert.equal(c.environment.reserveCapturePendingUpdateRefV1.current, null); assert.equal(c.environment.captureExpeditionWritePendingV2, false);
  assert.equal(c.environment.reserveCaptureWritePendingV1, false); assert.deepEqual(c.restored(), c.save);
});

test('readback failure confirms a real checkpoint without another primary write or regenerated command', () => {
  const c = client(); c.start(); const before = structuredClone(c.save), payload = c.payload(c.fixture.checkpoints[0]);
  c.storage.failNextReadback = true; assert.equal(c.invoke('checkpointCaptureExpeditionV2', payload), false);
  const retained = c.environment.captureExpeditionCandidateRefV2.current, writes = c.primaryWrites(), proposals = c.calls.proposals.length;
  assert(retained); assert.deepEqual(c.save, before); assert.equal(c.environment.captureExpeditionWritePendingV2, true);
  assert.equal(c.invoke('checkpointCaptureExpeditionV2', c.payload(c.fixture.checkpoints[1])), false, 'later scene callbacks cannot displace the checkpoint');
  c.invoke('retryCaptureExpeditionV2');
  assert.equal(c.calls.reconciliation.at(-1), 'confirmed'); assert.equal(c.primaryWrites(), writes); assert.equal(c.calls.proposals.length, proposals);
  assert.deepEqual(c.save.reserveCaptureExpeditionV2.snapshot, payload.snapshot);
  assert.equal(c.invoke('checkpointCaptureExpeditionV2', payload), true); assert.equal(c.primaryWrites(), writes, 'the identical checkpoint is acknowledged once');
  assert.deepEqual(c.restored(), c.save);
});

for (const fault of ['quota', 'readback']) {
  test(`real terminal return survives ${fault} with its original report and cannot settle before confirmation`, () => {
    const c = client('active'), before = structuredClone(c.save), report = structuredClone(c.fixture.played.report);
    if (fault === 'quota') c.storage.failPrimary = true; else c.storage.failNextReadback = true;
    c.invoke('finishCaptureExpeditionV2', report);
    const retained = c.environment.captureExpeditionCandidateRefV2.current, writes = c.primaryWrites(), proposals = c.calls.proposals.length;
    assert(retained); assert.equal(c.environment.captureExpeditionFinishRefV2.current, report); assert.deepEqual(c.save, before);
    c.invoke('settleCaptureExpeditionV2'); assert.equal(c.calls.proposals.length, proposals);
    c.storage.failPrimary = false; c.invoke('retryCaptureExpeditionV2');
    assert.equal(c.calls.proposals.length, proposals); assert.equal(c.primaryWrites(), writes + (fault === 'quota' ? 1 : 0));
    assert.equal(c.save.reserveCaptureExpeditionV2.status, 'terminal', c.environment.captureExpeditionFailureV2);
    assert.deepEqual(c.save.reserveCaptureExpeditionV2.returnReportV2, report.reserveCaptureReturnV2);
    assert.deepEqual(c.save.reserveCaptureExpeditionV2.pendingDelivery, report.reserveCaptureDeliveryV2);
    assert.equal(c.environment.captureExpeditionFinishRefV2.current, null); assert.equal(c.environment.reserveCapturePendingUpdateRefV1.current, null);
    assert.deepEqual(c.restored(), c.save);
  });

  test(`real intake settlement survives ${fault} without duplicating or admitting its individual`, () => {
    const c = client('terminal'), before = structuredClone(c.save);
    if (fault === 'quota') c.storage.failPrimary = true; else c.storage.failNextReadback = true;
    c.invoke('settleCaptureExpeditionV2');
    const retained = c.environment.captureExpeditionCandidateRefV2.current, writes = c.primaryWrites(), proposals = c.calls.proposals.length;
    assert(retained); assert.deepEqual(c.save, before);
    c.storage.failPrimary = false; c.invoke('retryCaptureExpeditionV2');
    assert.equal(c.calls.proposals.length, proposals); assert.equal(c.primaryWrites(), writes + (fault === 'quota' ? 1 : 0));
    assert.equal(c.save.reserveCaptureExpeditionV2.status, 'settled');
    const view = c.fixture.campaign.domain.getReserveHuntView(c.save);
    assert.equal((view.intake.pendingCaptures ?? [view.intake.pending]).filter(Boolean).length, 1); assert.equal(view.captives.length, 0);
    const settledWrites = c.primaryWrites(); c.invoke('settleCaptureExpeditionV2'); assert.equal(c.primaryWrites(), settledWrites);
    assert.deepEqual(c.restored(), c.save);
  });
}

for (const stage of ['active', 'terminal']) test(`real ${stage} session owns navigation and refuses unproven menu/checkpoint exits`, async () => {
  const c = client(stage), before = JSON.stringify(c.save), proof = c.handoff();
  for (const destination of ['deck', 'title', 'medbay', 'clan-chronicle']) c.invoke('go', destination);
  assert.deepEqual(c.calls.screens, ['reserve-command', 'reserve-command', 'reserve-command', 'reserve-command']);
  const wrong = [undefined, { ...proof, runId: proof.runId + ':other' }, { ...proof, revision: proof.revision + 1 }, { ...proof, checksum: 'different-checksum' }];
  if (stage === 'terminal') wrong.push(proof);
  for (const attempt of wrong) {
    assert.equal(await c.invoke('saveManagedCheckpoint', 'auto', undefined, undefined, attempt), false);
    await c.invoke('returnToMainMenu', attempt);
  }
  assert.equal(c.calls.slots.length, 0); assert.equal(c.calls.menu, 0); assert.equal(JSON.stringify(c.save), before);
});

test('confirmed suspension uses its exact run, revision and checksum only after the retry render', async () => {
  const c = client(); c.start(); const payload = c.payload(c.fixture.checkpoints[0]);
  c.storage.failPrimary = true; c.invoke('suspendCaptureExpeditionV2', payload);
  assert.equal(c.environment.captureExpeditionSuspendRefV2.current, true); assert.equal(c.calls.slots.length, 0); assert.equal(c.calls.menu, 0);
  await c.flushExit(); assert.equal(c.calls.menu, 0, 'an unconfirmed native checkpoint cannot unmount the scene');
  const command = c.environment.captureExpeditionCandidateRefV2.current.command, proposals = c.calls.proposals.length;
  c.storage.failPrimary = false; c.invoke('retryCaptureExpeditionV2');
  assert.equal(c.calls.proposals.length, proposals); assert.equal(c.calls.menu, 0, 'retry requests a handoff without invoking the stale render closure');
  assert.equal(c.environment.captureExpeditionExitRevisionV2, 1); assert.equal(c.environment.saveFailure, null);
  assert.equal(c.save.reserveCaptureExpeditionV2.lastCommand.commandId, command.commandId);
  const proof = c.handoff(); assert.equal(proof.checksum, String(payload.snapshot.checksum));
  await c.flushExit();
  assert.equal(c.calls.slots.length, 1); assert.equal(c.calls.slots[0].options.kind, 'auto');
  assert.equal(c.calls.menu, 1); assert.equal(c.environment.sessionAliveRef.current, false);
  assert.equal(c.environment.captureExpeditionSuspendRefV2.current, false); assert.deepEqual(c.restored(), c.save);
});

function nativeProgram(c, clipId = 'yautja-roar') {
  const api = c.fixture.source.load('app/game/systems/mimicryProgramV275.ts');
  const goals = c.environment.mimicryCapturedGoalsV276(null, c.save.earthV171, c.save.createdAt);
  const available = c.environment.availableMimicryClipsV275(goals).map(clip => clip.id);
  return api.updateMimicryProgramV275(api.DEFAULT_MIMICRY_PROGRAM_V275, 'audio-decoy',
    { clipId, trigger: 'repeat', placement: 'corpse' }, available);
}

/** Execute the real wrapper while observing its HuntCanvas prop boundary.
 * Hook storage and JSX construction are controlled; this does not mount Canvas
 * or claim a second browser/bootstrap run. No gameplay helper is substituted. */
function captureWrapperRenderer(c) {
  const filename = path.join(root, 'app/game/ReserveCaptureExpeditionRunV2.tsx');
  const source = ts.createSourceFile(filename, readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declaration = source.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'ReserveCaptureExpeditionRunV2');
  assert(declaration, 'the production wrapper exists');
  const compiled = ts.transpileModule('return (' + declaration.getText(source).replace(/^export default /, '') + ');', {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React },
  }).outputText;
  const states = [], Canvas = Symbol('real-wrapper-canvas-boundary'); let cursor = 0;
  const bindings = {
    useState(initial) {
      const index = cursor++;
      if (index === states.length) states.push(typeof initial === 'function' ? initial() : initial);
      return [states[index], next => { states[index] = typeof next === 'function' ? next(states[index]) : next; }];
    },
    React: { createElement: (type, props) => ({ type, props }) }, HuntCanvas: Canvas,
    shipReceiptV161: c.environment.shipReceiptV161,
    reserveCaptureExpeditionSceneV2: c.fixture.campaign.api.reserveCaptureExpeditionSceneV2,
    reserveCaptureBiomaskEntryIssueV3: c.fixture.source.load('app/game/systems/biomaskReserveEntryV3.ts').reserveCaptureBiomaskEntryIssueV3,
    previewReserveCaptureBiomaskReconciliationV4: c.fixture.source.load('app/game/systems/biomaskReserveReconciliationV4.ts').previewReserveCaptureBiomaskReconciliationV4,
    mimicryCapturedGoalsV276: c.environment.mimicryCapturedGoalsV276,
    wornTrophyHuntV1: c.fixture.source.load('app/game/systems/wornTrophyHuntV1.ts').wornTrophyHuntV1,
  };
  const wrapper = new Function(...Object.keys(bindings), compiled)(...Object.values(bindings));
  return props => { cursor = 0; const element = wrapper(props); assert.equal(element.type, Canvas); return element.props; };
}

test('capture programming uses the native writer while the real wrapper retains every bootstrap input', () => {
  const c = client(), remembered = nativeProgram(c);
  assert.equal(c.invoke('commitMimicryProgramV276', remembered), true, 'the remembered profile is first confirmed by the native campaign callback');
  c.start();
  const render = captureWrapperRenderer(c), noAction = () => assert.fail('wrapper rendering does not play or save a hunt');
  const runProps = () => ({ save: c.save, appearance: c.save.appearance, session: c.save.reserveCaptureExpeditionV2,
    externallyPaused: false, onCheckpoint: noAction, onSuspend: noAction, onFinish: noAction, onResumeFailure: noAction,
    onPersistMimicryProgramV276: c.render().commitCaptureMimicryProgramV2 });
  const initial = render(runProps()), before = c.save, changed = nativeProgram(c, 'yautja-click');
  assert.deepEqual(initial.mimicryCompletedV275, c.environment.mimicryCapturedGoalsV276(null, before.earthV171, before.createdAt));
  assert.deepEqual(initial.mimicryProfileV276.program, remembered);
  assert.equal(initial.onPersistMimicryProgramV276(changed), true);
  assert.deepEqual(c.save.mimicryProfileV276.program, changed);
  assert.strictEqual(c.save.reserveCaptureExpeditionV2, before.reserveCaptureExpeditionV2, 'a programme-only write keeps the physical session identity');
  assert(c.invoke('checkpointCaptureExpeditionV2', c.payload(c.fixture.checkpoints[0])));
  const updated = render(runProps());
  for (const name of ['mission', 'customLevel', 'reserveCaptureV2', 'insertionPlan', 'loadout', 'inventory', 'appearance',
    'explorationProgress', 'heavyWearV146', 'resumeSnapshot', 'resumeRetryCheckpoint', 'controlBindings', 'huntAccessibility',
    'mimicryCompletedV275', 'mimicryProfileV276']) assert.strictEqual(updated[name], initial[name], name + ' stays frozen until a real remount');
  const reloaded = captureWrapperRenderer(c)(runProps());
  assert.deepEqual(reloaded.mimicryProfileV276.program, changed, 'a real remount receives the confirmed programme');
  assert.strictEqual(reloaded.resumeSnapshot, c.save.reserveCaptureExpeditionV2.snapshot);
  assert.deepEqual(c.restored(), c.save);
});

for (const fault of ['pre-writer', 'quota']) test(`capture ${fault} candidate blocks the native programme route until its exact retry`, () => {
  const c = client(); c.start(); const program = nativeProgram(c), payload = c.payload(c.fixture.checkpoints[0]);
  if (fault === 'pre-writer') c.environment.archiveTransferBusy = true; else c.storage.failPrimary = true;
  assert.equal(c.invoke('checkpointCaptureExpeditionV2', payload), false);
  const retained = c.environment.captureExpeditionCandidateRefV2.current, attempts = c.calls.attempts.length;
  const sourceSignature = c.environment.reserveCapturePendingUpdateRefV1.current;
  assert(retained);
  if (fault === 'pre-writer') assert.equal(sourceSignature, null, 'the retained source candidate can precede any writer receipt');
  c.environment.archiveTransferBusy = false; c.storage.failPrimary = false;
  assert.equal(c.invoke('commitCaptureMimicryProgramV2', program), false);
  assert.equal(c.calls.attempts.length, attempts); assert.equal(c.environment.mimicryWriteAttemptRefV276.current, null);
  assert.strictEqual(c.environment.captureExpeditionCandidateRefV2.current, retained);
  assert.equal(c.environment.reserveCapturePendingUpdateRefV1.current, sourceSignature);
  c.invoke('retryCaptureExpeditionV2');
  assert.equal(c.environment.captureExpeditionCandidateRefV2.current, null);
  assert.equal(c.invoke('commitCaptureMimicryProgramV2', program), true);
  assert.deepEqual(c.restored().mimicryProfileV276.program, program);
});

test('a refused programme keeps its native receipt and confirms through the same capture callback', () => {
  const c = client(); c.start(); const program = nativeProgram(c), before = c.save, writes = c.primaryWrites();
  c.storage.failPrimary = true;
  assert.equal(c.invoke('commitCaptureMimicryProgramV2', program), false);
  const receipt = c.environment.mimicryWriteAttemptRefV276.current;
  assert(receipt); assert.strictEqual(c.save, before); assert.equal(c.primaryWrites(), writes);
  assert.equal(c.environment.captureExpeditionCandidateRefV2.current, null);
  c.storage.failPrimary = false;
  assert.equal(c.invoke('commitCaptureMimicryProgramV2', program), true);
  assert.equal(c.calls.reconciliation.at(-1), 'retry'); assert.equal(c.primaryWrites(), writes + 1);
  assert.deepEqual(receipt.save.mimicryProfileV276.program, c.save.mimicryProfileV276.program);
  assert.equal(c.environment.mimicryWriteAttemptRefV276.current, null); assert.deepEqual(c.restored(), c.save);
});

test('a capture checkpoint reconciles the exact accepted programme before writing its own source command', () => {
  const c = client(); c.start(); const program = nativeProgram(c), before = c.save;
  c.storage.failNextReadback = true;
  assert.equal(c.invoke('commitCaptureMimicryProgramV2', program), false);
  const receipt = c.environment.mimicryWriteAttemptRefV276.current, writes = c.primaryWrites();
  assert(receipt); assert.strictEqual(c.save, before);
  const payload = c.payload(c.fixture.checkpoints[0]);
  assert.equal(c.invoke('checkpointCaptureExpeditionV2', payload), true);
  assert.equal(c.calls.reconciliation.at(-1), 'confirmed');
  assert.equal(c.primaryWrites(), writes + 1, 'only the checkpoint needs a new primary write; the programme is reconciled');
  assert.equal(c.environment.mimicryWriteAttemptRefV276.current, null);
  assert.deepEqual(c.save.mimicryProfileV276.program, program);
  assert.deepEqual(c.save.reserveCaptureExpeditionV2.snapshot, payload.snapshot);
  assert.deepEqual(c.restored(), c.save);
});
