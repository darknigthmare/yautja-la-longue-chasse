import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { attachGameClientCaptureWriteV1 } from './helpers/game-client-capture-write-v1.mjs';
import { reserveCaptureCampaignV2, reserveCaptureNativeStateV2, RESERVE_CAPTURE_FIXTURE_V2 } from './helpers/reserve-capture-runtime-v2.mjs';

const source = homeworldSceneSsrV78();
const harness = reserveCaptureCampaignV2({ source, key: 'biomask-capture-v3-prerequisites' });
const saves = harness.saves, runtime = harness.runtime;
const masks = source.load('app/game/systems/biomaskCampaignV2.ts');
const lifecycle = source.load('app/game/systems/biomaskLifecycleV1.ts');
const boarding = source.load('app/game/systems/biomaskBoardingV3.ts');
const supports = source.load('app/game/systems/shipBoardingSupportCampaignV14.ts');
const layout = source.load('app/game/systems/shipBoardingLayoutV14.ts');
const routes = source.load('app/game/systems/spaceTravelBoardingV1.ts');
const ships = source.load('app/game/systems/spaceRoutesV159.ts');
const native = source.load('app/game/systems/shipBoardingNativeResumeV14.ts');
const boardingResult = source.load('app/game/systems/shipBoardingV1.ts');
const boardingResolution = source.load('app/game/systems/shipBoardingResolutionV2.ts');
const campaignFixture = source.load('scripts/fixtures/ship-boarding-campaign-v15.ts');
const checksum = source.load('app/game/systems/activeHuntSave.ts').activeHuntSnapshotChecksum;

/** Execute real host closures, retaining their React publication slots in the
 * fixture. The command reducer, snapshot codec, main writer and uncertain-write
 * reconciliation remain production code. No second persistence model exists. */
function actualClosures(file, names, environment) {
  const filename = path.resolve(file), ast = ts.createSourceFile(filename, readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const imports = new Map(), declarations = new Map(), identifiers = new Set();
  for (const statement of ast.statements) if (ts.isImportDeclaration(statement) && statement.importClause?.namedBindings && ts.isNamedImports(statement.importClause.namedBindings))
    for (const entry of statement.importClause.namedBindings.elements) imports.set(entry.name.text, { from: statement.moduleSpecifier.text, name: entry.propertyName?.text ?? entry.name.text });
  function remember(name, expression) {
    assert(ts.isArrowFunction(expression) || ts.isFunctionExpression(expression), name);
    declarations.set(name, expression.getText(ast));
    const identifiersIn = part => { if (ts.isIdentifier(part)) identifiers.add(part.text); ts.forEachChild(part, identifiersIn); };
    identifiersIn(expression);
  }
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && names.includes(node.name.text)) {
      const init = node.initializer, expression = ts.isCallExpression(init) ? init.arguments[0] : init;
      remember(node.name.text, expression);
    }
    if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name) && names.includes(node.name.text) && ts.isJsxExpression(node.initializer)) {
      const expression = node.initializer.expression;
      remember(node.name.text, ts.isConditionalExpression(expression) ? expression.whenFalse : expression);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast); assert.equal(declarations.size, names.length);
  for (const name of identifiers) if (!Object.hasOwn(environment, name) && imports.has(name)) {
    const binding = imports.get(name);
    if (!binding.from.startsWith('.')) continue;
    const base = path.resolve(path.dirname(filename), binding.from), resolved = [base, base + '.ts', base + '.tsx'].find(existsSync);
    assert(resolved, binding.from); environment[name] = source.load(path.relative(process.cwd(), resolved))[binding.name];
  }
  const code = ts.transpileModule(names.map(name => `const ${name} = ${declarations.get(name)};`).join('\n') + `\nreturn { ${names.join(',')} };`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  return new Function(...Object.keys(environment), code)(...Object.values(environment));
}
const HOSTS = ['persistSocialProgress', 'commitCaptureExpeditionV2', 'checkpointCaptureExpeditionV2', 'finishCaptureExpeditionV2',
  'suspendCaptureExpeditionV2', 'retryCaptureExpeditionV2', 'exitCaptureExpeditionV2', 'settleCaptureExpeditionV2',
  'returnFromUnavailableCaptureV3',
  'spaceRouteRefusalV159', 'saveSpaceBoardingNativeCheckpointV14', 'settleSpaceTravelContactV1'];
let serial = 0;
function host(initial, screen = 'reserve-command') {
  const key = 'biomask-specialized-v3:' + (++serial), values = new Map(), view = { messages: [], writes: 0, failure: null, captureFailure: '', exit: 0, menuReturns: 0 };
  const device = { fail: false, uncertain: false, pendingReadback: false,
    getItem(id) { if (id === key && this.pendingReadback) { this.pendingReadback = false; throw Error('Readback failed'); } return values.get(id) ?? null; },
    setItem(id, value) { if (id === key && this.fail) throw Error('Quota'); values.set(id, value);
      if (id === key) { view.writes++; if (this.uncertain) { this.uncertain = false; this.pendingReadback = true; } } },
    removeItem(id) { values.delete(id); } };
  const first = saves.writeSaveWithStatus(structuredClone(initial), device, key); assert(first.persisted, first.failure);
  const env = attachGameClientCaptureWriteV1({
    saveRef: { current: first.save }, entry: { ownerCreatedAt: first.save.createdAt }, sessionAliveRef: { current: true },
    activeHuntSessionRef: { current: null }, pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null },
    pendingSocialWriteRef: { current: null }, pendingTemporalProgressionRefV1: { current: null }, campaignOperationRef: { current: false },
    archiveSelectionRef: { current: 0 }, onMainMenu() { view.menuReturns++; },
    captureExpeditionCandidateRefV2: { current: null }, captureExpeditionFinishRefV2: { current: null }, captureExpeditionSuspendRefV2: { current: false },
    screen, settingsOpen: false, gameFocusedV89: true, trophyWorkshop: null, archiveTransferBusy: false, archiveRecoveryIssue: null, campaignSaveBusy: false,
    window: { localStorage: device },
    writeCampaignAfterMimicryV276: candidate => saves.writeSaveWithStatus(candidate, device, key),
    reconcileSaveWrite: (attempt, owner) => saves.reconcileSaveWrite(attempt, owner, device, key),
    setSave(value) { view.rendered = value; }, setSaveFailure(value) { view.failure = value; }, setToast(value) { view.messages.push(value); },
    setPendingTemporalProgressionV1() { assert.fail('No temporal change in this fixture'); },
    setCaptureExpeditionWritePendingV2(value) { view.capturePending = value; }, setCaptureExpeditionFailureV2(value) { view.captureFailure = value; },
    setCaptureExpeditionMessageV2(value) { view.messages.push(value); }, setCaptureExpeditionExitRevisionV2(value) { view.exit = value(view.exit); },
  });
  const actions = actualClosures('app/game/GameClient.tsx', HOSTS, env);
  return { actions, env, device, values, view, key, get save() { return env.saveRef.current; },
    reload() { const loaded = saves.loadSaveWithStatus(device, key); assert(loaded.save, loaded.failure); return loaded.save; } };
}
function checkpoint(state) {
  const snapshot = runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(state, 'resume'), state.nextCheckpointIndex);
  assert(snapshot); return { snapshot, retryCheckpoint: null, elapsed: state.elapsed };
}
function capture(initial = harness.game.save) {
  const h = host(initial);
  assert(h.actions.commitCaptureExpeditionV2({ type: 'start', expectedRevision: h.save.reserveCaptureExpeditionV2?.revision ?? 0,
    commandId: `biomask-capture-start:${serial}`, profileSource: RESERVE_CAPTURE_FIXTURE_V2.source, profileDefinitionId: RESERVE_CAPTURE_FIXTURE_V2.definitionId }), h.view.captureFailure);
  const f = reserveCaptureNativeStateV2(harness, h.save, h.save.reserveCaptureExpeditionV2);
  assert(h.actions.checkpointCaptureExpeditionV2(checkpoint(f.state)), h.view.captureFailure);
  return { h, ...f };
}
function headHit(f, amount = 12) {
  const p = f.state.player, before = p.biomaskV1.condition;
  runtime.hurtPlayer(f.state, amount, f.scene.mission, p.x - 50, undefined, { x: p.x + p.width / 2, y: p.y + p.height * .2 });
  assert.equal(p.biomaskV1.condition, Math.max(0, before - Math.min(60, amount * 2.5)));
}
function drop(f) {
  assert(runtime.commandHunterBiomaskV1(f.state, { type: 'drop' }));
  runtime.updateHunterBiomaskV1(f.state, f.input, 2);
  assert.equal(f.state.player.biomaskV1.location, 'ground');
}
function priorWear(save, condition) {
  const initial = masks.initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  const started = masks.startBiomaskSortieV2(initial.state, { ownerCreatedAt: save.createdAt, expectedRevision: initial.state.revision,
    runId: 'earlier-proven-sortie', missionId: 'jungle-vey', maskId: save.appearance.biomaskId }); assert(started.ok);
  const damaged = lifecycle.damageBiomaskV1(started.flight.seed, { amount: 100 - condition, hit: 'head' },
    { x: 100, y: 440, alive: true, grounded: true }); assert(damaged.accepted);
  const settled = masks.settleBiomaskSortieV2(started.state, masks.biomaskReturnFromRuntimeV2(started.flight, damaged.state, 1, 'extracted'));
  assert(settled.ok); return { ...save, biomaskCampaignV2: settled.state };
}
function captureWrapper(h) {
  const file = 'app/game/ReserveCaptureExpeditionRunV2.tsx', ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'ReserveCaptureExpeditionRunV2'); assert(declaration);
  const code = ts.transpileModule(`return (${declaration.getText(ast).replace(/^export default /, '')});`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React } }).outputText;
  const Canvas = Symbol('HuntCanvas prop boundary'), env = {
    useState: initial => [typeof initial === 'function' ? initial() : initial, () => assert.fail('No state update while rendering')],
    React: { createElement: (type, props, ...children) => ({ type, props, children }) }, HuntCanvas: Canvas,
    shipReceiptV161: source.load('app/game/systems/shipReceiptV161.ts').shipReceiptV161,
    reserveCaptureExpeditionSceneV2: harness.api.reserveCaptureExpeditionSceneV2,
    reserveCaptureBiomaskEntryIssueV3: source.load('app/game/systems/biomaskReserveEntryV3.ts').reserveCaptureBiomaskEntryIssueV3,
    previewReserveCaptureBiomaskReconciliationV4: source.load('app/game/systems/biomaskReserveReconciliationV4.ts').previewReserveCaptureBiomaskReconciliationV4,
    mimicryCapturedGoalsV276: source.load('app/game/systems/mimicryCapturedGoalsV276.ts').mimicryCapturedGoalsV276,
  };
  const component = new Function(...Object.keys(env), code)(...Object.values(env));
  return { Canvas, element: component({ save: h.save, appearance: h.save.appearance, session: h.save.reserveCaptureExpeditionV2,
    externallyPaused: false, onUnavailableReturn: h.actions.returnFromUnavailableCaptureV3 }) };
}

for (const archivedSnapshot of [false, true]) test(`legacy capture ${archivedSnapshot ? 'snapshot100' : 'without snapshot'} against campaign37 refuses Canvas before mounting and preserves a real menu exit`, () => {
  const f = capture(), historical = structuredClone(f.h.save), session = historical.reserveCaptureExpeditionV2;
  historical.biomaskCampaignV2 = priorWear(harness.game.save, 37).biomaskCampaignV2;
  delete session.biomaskV3;
  if (archivedSnapshot) {
    delete session.snapshot.checkpoint.biomaskFlightV2;
    session.snapshot.checksum = checksum(JSON.stringify(session.snapshot.checkpoint)); session.lastCommand.checksum = session.snapshot.checksum;
  } else {
    session.snapshot = null; session.elapsed = 0; session.revision = 1;
    session.lastCommand = { type: 'start', expectedRevision: 0, commandId: 'legacy-capture:unplayed' };
  }
  const h = host(historical), before = JSON.stringify(h.save), bytes = h.values.get(h.key), writes = h.view.writes;
  const { element, Canvas } = captureWrapper(h);
  assert.notEqual(element.type, Canvas); assert.equal(element.props['data-biomask-entry-conflict-v3'], true);
  assert.match(JSON.stringify(element), /37 %/);
  assert.equal(JSON.stringify(h.save), before); assert.equal(h.values.get(h.key), bytes); assert.equal(h.view.writes, writes);
  const button = element.children.find(child => child?.type === 'button'); assert(button);
  button.props.onClick(); assert.equal(h.view.menuReturns, 1); assert.equal(h.env.sessionAliveRef.current, false);
  assert.equal(h.values.get(h.key), bytes); assert.equal(h.view.writes, writes);
  assert.deepEqual(h.reload(), h.save);
});

test('capture departure uses prior campaign wear and the next sortie keeps a returned carried mask at that exact integrity', () => {
  const f = capture(priorWear(harness.game.save, 37)), { h } = f;
  assert.equal(f.state.player.biomaskV1.condition, 37);
  const mounted = captureWrapper(h); assert.equal(mounted.element.type, mounted.Canvas);
  h.actions.finishCaptureExpeditionV2(runtime.resultFor(f.state, f.scene.mission, h.save.settings.difficultyId, 'abandoned'));
  assert.equal(h.save.biomaskCampaignV2.pieces[0].disposition, 'carried');
  h.actions.settleCaptureExpeditionV2(); assert.equal(h.save.reserveCaptureExpeditionV2.status, 'settled', h.view.captureFailure);
  const next = capture(h.reload()); assert.equal(next.state.player.biomaskV1.condition, 37);
  assert.equal(next.h.save.biomaskCampaignV2.pieces.length, 1);
});

test('capture uses one real departure and keeps head wear, ground object and frozen identity after a durable reload', () => {
  const f = capture(), { h } = f, flight = h.save.reserveCaptureExpeditionV2.biomaskV3.flight;
  assert.equal(f.state.biomaskFlightV2.lease.runId, h.save.reserveCaptureExpeditionV2.config.sourceRunId);
  headHit(f); drop(f);
  const payload = checkpoint(f.state); assert(h.actions.checkpointCaptureExpeditionV2(payload), h.view.captureFailure);
  const reloaded = h.reload(), object = f.state.player.biomaskV1;
  assert.deepEqual(reloaded.biomaskCampaignV2.activeSortie.latest.runtime, object);
  const seeded = reserveCaptureNativeStateV2(harness, reloaded, reloaded.reserveCaptureExpeditionV2);
  const decoded = runtime.deserializeActiveHuntCheckpoint(reloaded.reserveCaptureExpeditionV2.snapshot, seeded.scene.level); assert(decoded);
  const restored = runtime.restoreCheckpoint(seeded.state, decoded.checkpoint, 'resume');
  assert.deepEqual(restored.player.biomaskV1, object); assert.equal(restored.player.maskOn, false);
  assert.equal(restored.biomaskFlightV2.lease.serial, flight.lease.serial); assert.equal(reloaded.biomaskCampaignV2.pieces.length, 1);
});

for (const fault of ['quota', 'readback']) test(`capture ${fault} refuses suspension until mask and checkpoint share the confirmed write`, () => {
  const f = capture(), { h } = f; headHit(f); drop(f); const payload = checkpoint(f.state), before = JSON.stringify(h.save);
  h.device[fault === 'quota' ? 'fail' : 'uncertain'] = true;
  h.actions.suspendCaptureExpeditionV2(payload);
  assert.equal(JSON.stringify(h.save), before); assert.equal(h.view.exit, 0); assert(h.env.captureExpeditionCandidateRefV2.current);
  assert.equal(h.env.captureExpeditionSuspendRefV2.current, true);
  const writes = h.view.writes; h.device.fail = false; h.actions.retryCaptureExpeditionV2();
  assert.equal(h.view.exit, 1); assert.equal(h.env.captureExpeditionCandidateRefV2.current, null);
  assert.equal(h.view.writes, writes + (fault === 'quota' ? 1 : 0));
  assert.deepEqual(h.reload().biomaskCampaignV2.activeSortie.latest.runtime, f.state.player.biomaskV1);
});

test('abandoning a capture on the ground keeps loss and wear into the next real sortie without respawning the mask', () => {
  const f = capture(), { h } = f; headHit(f); drop(f); assert(h.actions.checkpointCaptureExpeditionV2(checkpoint(f.state)));
  const report = runtime.resultFor(f.state, f.scene.mission, h.save.settings.difficultyId, 'abandoned');
  h.actions.finishCaptureExpeditionV2(report); assert.equal(h.save.reserveCaptureExpeditionV2.status, 'terminal', h.view.captureFailure);
  assert.equal(h.save.biomaskCampaignV2.pieces[0].disposition, 'lost'); assert.equal(h.save.biomaskCampaignV2.pieces[0].condition, 70);
  const receipt = structuredClone(h.save.biomaskCampaignV2.lastReturn);
  h.actions.finishCaptureExpeditionV2(report); assert.deepEqual(h.save.biomaskCampaignV2.lastReturn, receipt);
  h.actions.settleCaptureExpeditionV2(); assert.equal(h.save.reserveCaptureExpeditionV2.status, 'settled', h.view.captureFailure);
  const next = capture(h.reload()); assert.equal(next.state.player.biomaskV1, null); assert.equal(next.state.player.maskOn, false);
  assert.equal(next.h.save.biomaskCampaignV2.pieces.length, 1); assert.equal(next.h.save.biomaskCampaignV2.pieces[0].condition, 70);
});

test('capture writer/import refuse host erasure, detached ledgers, healing, foreign identities and future optional schema', () => {
  const f = capture(), { h } = f; headHit(f); assert(h.actions.checkpointCaptureExpeditionV2(checkpoint(f.state)));
  const payload = checkpoint(f.state); payload.snapshot.checkpoint.player.biomaskV1.condition++;
  payload.snapshot.checksum = checksum(JSON.stringify(payload.snapshot.checkpoint));
  assert.equal(h.actions.checkpointCaptureExpeditionV2(payload), false);
  // Refused source validation creates no retained write candidate.
  assert.equal(h.env.captureExpeditionCandidateRefV2.current, null);
  const mutations = [save => { delete save.reserveCaptureExpeditionV2; }, save => { delete save.biomaskCampaignV2; },
    save => { save.reserveCaptureExpeditionV2.biomaskV3.flight.lease.ownerCreatedAt = 'foreign'; },
    save => { save.reserveCaptureExpeditionV2.biomaskV3.version = 4; }];
  for (const mutate of mutations) {
    const candidate = structuredClone(h.save); mutate(candidate);
    const parsed = saves.parseSaveImport(JSON.stringify(candidate)); assert.equal(parsed.save, null); assert.equal(parsed.protectedBiomaskCampaignV2, true);
    assert.equal(saves.writeSaveWithStatus(candidate, h.device, h.key).persisted, false);
  }
  assert.deepEqual(h.reload(), h.save);
});

test('an old flightless capture imports its actual worn mask once at return and keeps its wear for the next departure', () => {
  const f = capture(); headHit(f); assert(f.h.actions.checkpointCaptureExpeditionV2(checkpoint(f.state)));
  const legacy = structuredClone(f.h.save); delete legacy.biomaskCampaignV2; delete legacy.reserveCaptureExpeditionV2.biomaskV3;
  const snapshot = legacy.reserveCaptureExpeditionV2.snapshot; delete snapshot.checkpoint.biomaskFlightV2;
  snapshot.checksum = checksum(JSON.stringify(snapshot.checkpoint));
  legacy.reserveCaptureExpeditionV2.lastCommand.checksum = snapshot.checksum;
  const parsed = saves.parseSaveImport(JSON.stringify(legacy)); assert(parsed.save, parsed.failure);
  const h = host(parsed.save), mounted = reserveCaptureNativeStateV2(harness, h.save, h.save.reserveCaptureExpeditionV2);
  const decoded = runtime.deserializeActiveHuntCheckpoint(snapshot, mounted.scene.level); assert(decoded);
  const state = runtime.restoreCheckpoint(mounted.state, decoded.checkpoint, 'resume');
  h.actions.finishCaptureExpeditionV2(runtime.resultFor(state, mounted.scene.mission, h.save.settings.difficultyId, 'abandoned'));
  assert.equal(h.save.reserveCaptureExpeditionV2.status, 'terminal', h.view.captureFailure);
  assert.equal(h.save.reserveCaptureExpeditionV2.biomaskV3.flight, null);
  assert.equal(h.save.biomaskCampaignV2.lastReturn.legacy, true); assert.equal(h.save.biomaskCampaignV2.pieces[0].condition, 70);
  h.actions.settleCaptureExpeditionV2(); const next = capture(h.reload()); assert.equal(next.state.player.biomaskV1.condition, 70);
});

function boardingState(scene, configuration, contact) {
  const state = runtime.makeGameState(scene.mission, configuration.loadout, configuration.inventory, configuration.difficulty, configuration.appearance,
    false, false, scene.encounterRun, undefined, undefined, `boarding-v6:${contact.tripId}:${contact.contactId}`, undefined, scene.level,
    undefined, scene.captivesV10, 1, configuration.supportSortieV2, configuration.fieldSupplyFlightV3, 'standard', false, undefined, configuration.biomaskFlightV2);
  state.nativeBoardingV13 = true; return state;
}
function board(initial) {
  const h = host(initial ?? campaignFixture.createBoardingCampaignV15('2026-12-10T18:00:00.024Z', false), 'space-routes');
  const contact = routes.pendingSpaceTravelContactV1(h.save.spaceRoutesV159, ships.spacePersonalShipV159(h.save)); assert.equal(contact.direction, 'attack');
  const support = supports.prepareBoardingSupportDepartureV14(h.save, contact), mask = boarding.prepareBoardingBiomaskDepartureV3(h.save, contact);
  assert(support.ok, support.message); assert(mask.ok, mask.message);
  const configuration = { loadout: h.save.loadout, inventory: h.save.inventory, appearance: h.save.appearance,
    difficulty: h.save.settings.difficultyId, ...support.configuration, ...mask.configuration };
  const scene = layout.createIntegratedShipBoardingV14({ direction: 'attack', shipClassId: contact.shipClassId, seed: contact.seed, approach: 'assault' });
  assert.equal(scene.errors.length, 0);
  const state = boardingState(scene, configuration, contact);
  const input = { keyboardHeld: new Set(), touchHeld: new runtime.HuntHeldControls(), gamepadHeld: new Set(), pressed: new Set() };
  const f = { h, contact, configuration, scene, state, input, base: null };
  f.commit = () => h.actions.saveSpaceBoardingNativeCheckpointV14(contact, 'assault', configuration, f.base, checkpoint(f.state));
  return f;
}
test('boarding departure keeps an already broken carried shell unavailable instead of healing it', () => {
  const f = board(priorWear(campaignFixture.createBoardingCampaignV15('2026-12-10T18:00:00.024Z', false), 0));
  assert.equal(f.state.player.biomaskV1.condition, 0); assert.equal(f.state.player.biomaskV1.location, 'stowed');
  assert.equal(f.state.player.maskOn, false); assert(f.commit(), f.h.view.messages.at(-1));
  assert.equal(f.h.reload().biomaskCampaignV2.pieces[0].condition, 0);
});
test('boarding briefing writes nothing, initial native checkpoint atomically owns the mask and later checkpoints restore its exact ground state', () => {
  const f = board(), { h } = f, writes = h.view.writes;
  assert.equal(h.save.biomaskCampaignV2, undefined); assert.equal(h.view.writes, writes);
  assert(f.commit(), h.view.messages.at(-1)); assert.equal(h.save.biomaskCampaignV2.revision, 1);
  assert.equal(h.save.biomaskCampaignV2.activeSortie.latest.sequence, 0);
  headHit(f); drop(f); assert(f.commit(), h.view.messages.at(-1));
  assert.equal(h.save.biomaskCampaignV2.pieces[0].condition, 70);
  const reloaded = h.reload(), resume = reloaded.spaceBoardingResumeV4;
  assert.equal(native.inspectShipBoardingNativeResumeV14(resume, reloaded.createdAt).status, 'valid');
  assert.equal(boarding.prepareBoardingBiomaskDepartureV3(reloaded, f.contact).ok, true);
  const decoded = runtime.deserializeActiveHuntCheckpoint(resume.nativeV14.snapshot, f.scene.level); assert(decoded);
  assert.deepEqual(runtime.restoreCheckpoint(f.state, decoded.checkpoint, 'resume').player.biomaskV1, h.save.biomaskCampaignV2.activeSortie.latest.runtime);
  const forged = structuredClone(reloaded); forged.spaceBoardingResumeV4 = null;
  assert.equal(saves.parseSaveImport(JSON.stringify(forged)).save, null);
  assert.equal(saves.writeSaveWithStatus(forged, h.device, h.key).persisted, false);
});

test('real boarding autosave key changes at mask action boundaries while time inside one gesture segment remains quiet', () => {
  const f = board(), key = () => runtime.boardingNativeHuntPersistenceKeyV14(f.state);
  const worn = key(); assert(runtime.commandHunterBiomaskV1(f.state, { type: 'drop' }));
  const requested = key(); assert.notEqual(requested, worn);
  runtime.updateHunterBiomaskV1(f.state, f.input, .05); const moving = key();
  runtime.updateHunterBiomaskV1(f.state, f.input, .05); assert.equal(key(), moving);
  runtime.updateHunterBiomaskV1(f.state, f.input, .4); const released = key(); assert.notEqual(released, moving);
  runtime.updateHunterBiomaskV1(f.state, f.input, 2); const ground = key(); assert.notEqual(ground, released);
  assert.equal(f.state.player.biomaskV1.location, 'ground');
  assert(runtime.commandHunterBiomaskV1(f.state, { type: 'recover' })); assert.notEqual(key(), ground);
  runtime.updateHunterBiomaskV1(f.state, f.input, 1); const recovered = key(); assert.notEqual(recovered, ground);
  assert.equal(f.state.player.biomaskV1.location, 'stowed');
});

for (const fault of ['quota', 'readback']) test(`boarding ${fault} keeps its native checkpoint unacknowledged and retries the same lease`, () => {
  const f = board(), { h } = f, before = JSON.stringify(h.save);
  h.device[fault === 'quota' ? 'fail' : 'uncertain'] = true;
  assert.equal(f.commit(), false); assert.equal(JSON.stringify(h.save), before); assert(h.env.pendingSocialWriteRef.current);
  const writes = h.view.writes; h.device.fail = false;
  assert(f.commit(), h.view.messages.at(-1)); assert.equal(h.view.writes, writes + (fault === 'quota' ? 1 : 0));
  assert.deepEqual(h.reload().biomaskCampaignV2.activeSortie.flight, f.configuration.biomaskFlightV2);
});

function boardingCallbacks(f) {
  const { h } = f;
  const bindings = { nativeFinished: { current: false }, nativeDurableV14: true, direction: 'attack', effectiveApproach: 'assault',
    nativeOutboundTerminalV14: { current: false }, settled: { current: false }, nativeResultCommitted: { current: false },
    baseResultRef: { current: f.base }, nativeSessionRef: { current: f.state.boardingReturnV13 },
    terminalSupportReportsV14: { current: undefined }, setNativeResumeError: () => assert.fail('Valid native loss'),
    setNativeResultSaveError(value) { bindings.saveError = value; }, setResult(value) { bindings.result = value; }, setPhase(value) { bindings.phase = value; },
    onNativeResult(result, evidence) { return h.actions.settleSpaceTravelContactV1({ kind: 'boarding', contactId: f.contact.contactId,
      tripId: f.contact.tripId, result }, f.contact, evidence); } };
  const wrapper = actualClosures('app/game/ShipBoardingV1.tsx', ['commitNativeResult', 'finishNativeHuntV14', 'finishNative'], bindings);
  return { wrapper, bindings };
}
test('real boarding loss wrapper carries the terminal mask receipt through a refused writer, then closes route and ledger together', () => {
  const f = board(), { h } = f; assert(f.commit()); headHit(f); drop(f); assert(f.commit());
  // A controlled lethal hit uses the actual body damage resolver. The fixture
  // expends its real second wind first; no result, death or mask state is forged.
  for (let attempt = 0; f.state.phase !== 'dead' && attempt < 4; attempt++) runtime.hurtPlayer(f.state, 10_000, f.scene.mission, true);
  assert.equal(f.state.phase, 'dead');
  const report = runtime.resultFor(f.state, f.scene.mission, f.configuration.difficulty, 'failed');
  const { wrapper, bindings } = boardingCallbacks(f);
  const before = JSON.stringify(h.save); h.device.fail = true; wrapper.finishNativeHuntV14(report);
  assert.equal(bindings.saveError, true); assert.equal(bindings.nativeResultCommitted.current, false); assert.equal(JSON.stringify(h.save), before);
  assert.deepEqual(bindings.terminalSupportReportsV14.current.biomaskRuntimeV1, f.state.player.biomaskV1);
  h.device.fail = false; assert(wrapper.commitNativeResult(bindings.result), h.view.messages.at(-1));
  assert.equal(h.save.spaceBoardingResumeV4, null); assert.equal(h.save.biomaskCampaignV2.activeSortie, null);
  assert.equal(h.save.biomaskCampaignV2.lastReturn.report.outcome, 'failed');
  assert.equal(h.save.biomaskCampaignV2.pieces[0].condition, 70); assert.equal(h.save.biomaskCampaignV2.pieces[0].disposition, 'lost');
  const writes = h.view.writes; assert(wrapper.commitNativeResult(bindings.result)); assert.equal(h.view.writes, writes);
  assert.deepEqual(h.reload(), h.save);
});

test('physical boarding withdrawal carries its mask through decision, hatch sealing and real terminal callback without changing the outcome', () => {
  const f = board(); assert(f.commit()); headHit(f); assert(f.commit());
  assert(runtime.beginBoardingDecisionV13(f.state, 'abandoned'));
  const decision = runtime.boardingDecisionReportV13(f.state, f.scene.mission, f.configuration.difficulty);
  f.base = { ...boardingResult.shipBoardingOutcomeV1(decision, 'attack'), approach: 'assault' };
  assert(f.commit(), f.h.view.messages.at(-1));
  const initial = boardingResolution.prepareBoardingReturnV2(f.scene.briefing.decks, f.contact.seed, 'assault',
    f.base.hostileAlertsV2 ?? 0, f.base.exitVitalsV2, f.base.survivingHostilesV3 ?? [], f.base.exitPositionV3,
    100, decision.boardingWorldHazardsV5, f.state.elapsed, f.base.boardingCrewWitnessV6, decision.boardingWorldGeometryV7, f.base.boardingCaptivesWitnessV10);
  assert(runtime.beginBoardingReturnV13(f.state, { id: 1, decision: 'withdraw', initial }));
  assert(f.commit(), f.h.view.messages.at(-1));
  // This isolated return fixture starts at the real insertion airlock. It
  // requests the native seal and waits its real timer; no hatch/result is set.
  let terminal;
  for (let frame = 0; frame < 60 && !f.state.boardingReturnV13.escape.hatchSealed; frame++) {
    f.state.elapsed += .1;
    runtime.stepBoardingNativeReturnV13(f.state, f.scene.mission, f.configuration.difficulty,
      { interact: true, ...(frame === 0 ? { leaveCaptives: true } : {}) }, .1, result => { terminal = result; });
  }
  assert.equal(f.state.boardingReturnV13.escape.hatchSealed, true); assert.equal(terminal, undefined);
  assert(f.commit(), f.h.view.messages.at(-1));
  const { wrapper, bindings } = boardingCallbacks(f);
  for (let frame = 0; frame < 100 && !terminal; frame++) {
    f.state.elapsed += .1;
    runtime.stepBoardingNativeReturnV13(f.state, f.scene.mission, f.configuration.difficulty, { forward: true }, .1, result => { terminal = result; });
  }
  assert(terminal); assert.equal(terminal.biomaskCampaignV2.outcome, 'abandoned');
  wrapper.finishNative({ report: terminal, escape: f.state.boardingReturnV13.escape });
  assert.equal(bindings.nativeResultCommitted.current, true, f.h.view.messages.at(-1));
  assert.equal(f.h.save.biomaskCampaignV2.activeSortie, null); assert.equal(f.h.save.biomaskCampaignV2.lastReturn.report.outcome, 'abandoned');
  assert.equal(f.h.save.biomaskCampaignV2.pieces[0].condition, 70); assert.equal(f.h.save.biomaskCampaignV2.pieces[0].disposition, 'carried');
  assert.equal(f.h.save.spaceBoardingResumeV4, null); assert.deepEqual(f.h.reload(), f.h.save);
});

test('native boarding validators preserve absent legacy fields and reject corrupt/future contracts without migrating them', () => {
  const f = board(); assert(f.commit()); const saved = f.h.save, resume = saved.spaceBoardingResumeV4;
  for (const mutation of [copy => { copy.configuration.biomaskFlightV2 = null; },
    copy => { copy.configuration.biomaskFlightV2.version = 3; },
    copy => { copy.configuration.biomaskFlightV2.lease.ownerCreatedAt = 'other-owner'; }]) {
    const copy = structuredClone(resume); mutation(copy);
    assert.notEqual(native.inspectShipBoardingNativeResumeV14(copy, saved.createdAt).status, 'valid');
    const parsed = saves.parseSaveImport(JSON.stringify({ ...saved, spaceBoardingResumeV4: copy }));
    assert.equal(parsed.save, null); assert.equal(parsed.protectedBiomaskCampaignV2, true);
  }
  const legacy = structuredClone(saved); delete legacy.biomaskCampaignV2;
  delete legacy.spaceBoardingResumeV4.configuration.biomaskFlightV2;
  const snapshot = legacy.spaceBoardingResumeV4.nativeV14.snapshot; delete snapshot.checkpoint.biomaskFlightV2;
  snapshot.checksum = checksum(JSON.stringify(snapshot.checkpoint));
  assert.equal(native.inspectShipBoardingNativeResumeV14(legacy.spaceBoardingResumeV4, legacy.createdAt).status, 'valid');
  const parsed = saves.parseSaveImport(JSON.stringify(legacy)); assert(parsed.save, parsed.failure);
  assert.equal(boarding.prepareBoardingBiomaskDepartureV3(parsed.save, f.contact).legacy, true);
  assert.equal(parsed.save.biomaskCampaignV2, undefined);
});

function legacyBoarding(f, v13 = false) {
  const legacy = structuredClone(f.h.save); delete legacy.biomaskCampaignV2;
  delete legacy.spaceBoardingResumeV4.configuration.biomaskFlightV2;
  const snapshot = legacy.spaceBoardingResumeV4.nativeV14.snapshot; delete snapshot.checkpoint.biomaskFlightV2;
  snapshot.checksum = checksum(JSON.stringify(snapshot.checkpoint));
  const configuration = legacy.spaceBoardingResumeV4.configuration;
  if (v13) {
    const api = source.load('app/game/systems/shipBoardingNativeResumeV13.ts');
    legacy.spaceBoardingResumeV4 = api.captureShipBoardingNativeResumeV13(legacy.createdAt, f.contact, 'assault', f.base,
      { snapshot, retryCheckpoint: null, elapsed: f.state.elapsed });
    assert(legacy.spaceBoardingResumeV4, 'the old native return archive is valid');
  }
  const parsed = saves.parseSaveImport(JSON.stringify(legacy)); assert(parsed.save, parsed.failure);
  const h = host(parsed.save, 'space-routes'), fresh = boardingState(f.scene, configuration, f.contact);
  const decoded = runtime.deserializeActiveHuntCheckpoint(snapshot, f.scene.level); assert(decoded);
  return { ...f, h, configuration, state: runtime.restoreCheckpoint(fresh, decoded.checkpoint, 'resume') };
}
test('legacy boarding terminal closure imports the actual damaged object and refuses naked archive deletion', () => {
  const modern = board(); assert(modern.commit()); headHit(modern); drop(modern); assert(modern.commit());
  const f = legacyBoarding(modern), before = JSON.stringify(f.h.save);
  assert.equal(saves.writeSaveWithStatus({ ...f.h.save, spaceBoardingResumeV4: null }, f.h.device, f.h.key).persisted, false);
  assert.equal(JSON.stringify(f.h.reload()), before);
  for (let attempt = 0; f.state.phase !== 'dead' && attempt < 4; attempt++) runtime.hurtPlayer(f.state, 10_000, f.scene.mission, true);
  const report = runtime.resultFor(f.state, f.scene.mission, f.configuration.difficulty, 'failed');
  assert.equal(report.biomaskCampaignV2, undefined);
  const { wrapper, bindings } = boardingCallbacks(f); wrapper.finishNativeHuntV14(report);
  assert.equal(bindings.nativeResultCommitted.current, true, f.h.view.messages.at(-1));
  assert.equal(f.h.save.spaceBoardingResumeV4, null); assert.equal(f.h.save.biomaskCampaignV2.lastReturn.legacy, true);
  assert.equal(f.h.save.biomaskCampaignV2.pieces[0].condition, 70); assert.equal(f.h.save.biomaskCampaignV2.pieces[0].disposition, 'lost');
});

test('actual old V13 discard callback confirms wear and loss before deleting its archive and permits a fresh contact departure', () => {
  const modern = board(); assert(modern.commit()); headHit(modern); drop(modern); assert(modern.commit());
  assert(runtime.beginBoardingDecisionV13(modern.state, 'abandoned'));
  modern.base = { ...boardingResult.shipBoardingOutcomeV1(runtime.boardingDecisionReportV13(modern.state, modern.scene.mission, modern.configuration.difficulty), 'attack'), approach: 'assault' };
  assert(modern.commit()); const f = legacyBoarding(modern, true);
  const env = { ...f.h.env, ...f.h.actions, spaceTravelContactV1: f.contact, resumeSpaceBoardingV4: f.h.save.spaceBoardingResumeV4 };
  const discard = actualClosures('app/game/GameClient.tsx', ['onDiscardResume'], env).onDiscardResume;
  const before = JSON.stringify(f.h.save); f.h.device.fail = true; discard();
  assert.equal(JSON.stringify(f.h.save), before); assert(f.h.save.spaceBoardingResumeV4);
  f.h.device.fail = false; discard();
  assert.equal(f.h.save.spaceBoardingResumeV4, null, f.h.view.messages.at(-1));
  assert.equal(f.h.save.biomaskCampaignV2.lastReturn.legacy, true); assert.equal(f.h.save.biomaskCampaignV2.pieces[0].condition, 70);
  assert.equal(f.h.save.biomaskCampaignV2.pieces[0].disposition, 'lost');
  const next = boarding.prepareBoardingBiomaskDepartureV3(f.h.reload(), f.contact); assert(next.ok, next.message);
  assert.equal(next.configuration.biomaskFlightV2.seed, null); assert.equal(next.legacy, false);
});
