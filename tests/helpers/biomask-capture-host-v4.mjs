import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './homeworld-scene-ssr-v78.mjs';
import { attachGameClientCaptureWriteV1 } from './game-client-capture-write-v1.mjs';
import { reserveCaptureCampaignV2, reserveCaptureNativeStateV2, RESERVE_CAPTURE_FIXTURE_V2 } from './reserve-capture-runtime-v2.mjs';

const source = homeworldSceneSsrV78();
const harness = reserveCaptureCampaignV2({ source, key: 'biomask-capture-v3-prerequisites' });
const saves = harness.saves, runtime = harness.runtime;
const masks = source.load('app/game/systems/biomaskCampaignV2.ts');
const lifecycle = source.load('app/game/systems/biomaskLifecycleV1.ts');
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
  'returnFromUnavailableCaptureV3', 'reconcileCaptureBiomaskV4'];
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
    externallyPaused: false, onUnavailableReturn: h.actions.returnFromUnavailableCaptureV3, onReconcileBiomaskV4: h.actions.reconcileCaptureBiomaskV4 }) };
}

export { source, harness, saves, runtime, masks, lifecycle, checksum, host, capture, checkpoint, headHit, drop, priorWear, captureWrapper };
