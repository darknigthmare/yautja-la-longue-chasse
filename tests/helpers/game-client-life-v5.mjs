import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { attachGameClientPlanetaryWriteV1 } from './game-client-planetary-write-v1.mjs';

const source = ts.createSourceFile('GameClient.tsx', readFileSync('app/game/GameClient.tsx', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

/** Execute the current production closure. Tests provide React state/refs and
 * browser I/O; no reducer, save transaction or retry implementation is copied. */
export function nativeLifeCallbackV5(name, scope) {
  let expression;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name)
      expression = (ts.isCallExpression(node.initializer) ? node.initializer.arguments[0] : node.initializer).getText(source);
    else if (ts.isFunctionDeclaration(node) && node.name?.text === name) expression = node.getText(source);
    else ts.forEachChild(node, visit);
  };
  visit(source); assert.ok(expression, `production closure ${name}`);
  const code = ts.transpileModule(`const callback = (${expression}); return callback;`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  // The lexical host is deliberately explicit and mutable, like React refs.
  // Missing dependencies throw instead of being replaced by permissive stubs.
  return new Function('scope', `with (scope) { ${code} }`)(scope);
}

export function lifeStorageV5() {
  const values = new Map(), writes = [], faults = { quota: false, readback: false, nextRead: false };
  return { values, writes, faults,
    getItem(key) { if (faults.nextRead) { faults.nextRead = false; throw Error('unconfirmed readback'); } return values.get(key) ?? null; },
    setItem(key, value) { if (faults.quota) throw new DOMException('Full', 'QuotaExceededError'); values.set(key, value); writes.push([key, value]);
      if (faults.readback) { faults.readback = false; faults.nextRead = true; } },
    removeItem(key) { values.delete(key); },
  };
}

export function lifeClientSessionV5(api, initial, { screen = 'briefing', storage = lifeStorageV5(), key = api.SAVE_STORAGE_KEY } = {}) {
  const initialized = api.writeSaveWithStatus(initial, storage, key);
  assert.equal(initialized.persisted, true, initialized.failure);
  const trace = { rendered: initialized.save, failure: null, toast: '', screens: [], selectedMission: null,
    temporalRoute: null, temporalProgression: null, jurisdiction: null, justiceReturn: null };
  const scope = { ...api, screen, gameFocusedV89: true, settingsOpen: false, archiveTransferBusy: false,
    archiveRecoveryIssue: null, campaignSaveBusy: false, resumableHunt: null, pendingHuntResult: null, trophyWorkshop: null,
    lifePathsOpen: true, entry: { ownerCreatedAt: initial.createdAt }, saveRef: { current: initialized.save },
    sessionAliveRef: { current: true }, pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null },
    pendingSocialWriteRef: { current: null }, mimicryWriteAttemptRefV276: { current: null }, reserveCapturePendingUpdateRefV1: { current: null },
    pendingTemporalRouteRefV1: { current: null }, pendingTemporalProgressionRefV1: { current: null },
    activeHuntSessionRef: { current: null }, campaignOperationRef: { current: null },
    setSave(value) { trace.rendered = value; }, setSaveFailure(value) { trace.failure = value; }, setToast(value) { trace.toast = value; },
    setScreen(value) { trace.screens.push(value); scope.screen = value; }, setSelectedMission(value) { trace.selectedMission = value; },
    setPendingTemporalRouteV1(value) { trace.temporalRoute = value; }, setPendingTemporalProgressionV1(value) { trace.temporalProgression = value; },
    setJusticeJurisdiction(value) { trace.jurisdiction = value; }, setJusticeReturnScreen(value) { trace.justiceReturn = value; },
    setPreparingFirstVoyage() {}, setBriefingAtAirlock() {}, setNewGamePhase() {}, setReserveCaptureWritePendingV1() {},
    writeSaveWithStatus: next => api.writeSaveWithStatus(next, storage, key),
    reconcileSaveWrite: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, storage, key),
  };
  attachGameClientPlanetaryWriteV1(scope);
  for (const name of ['reserveIntakeStateChangedV1', 'reconcileMimicryAttemptV276', 'writeCampaignAfterMimicryV276',
    'trackReserveCaptureWriteV1', 'persistSocialProgress', 'elderRiteAvailable', 'onApprenticeActionV2',
    'onApprenticeTrialActionV5', 'checkEnforcerDepartureV5', 'onEnforcerPursuitCommandV5']) scope[name] = nativeLifeCallbackV5(name, scope);
  return { scope, trace, storage, key, get save() { return scope.saveRef.current; } };
}
