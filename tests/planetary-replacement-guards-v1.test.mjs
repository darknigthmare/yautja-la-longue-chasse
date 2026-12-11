import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

/** Execute GameClient's actual replacement callbacks with storage boundaries
 * supplied by the test. This does not load the full save/UI dependency graph. */
const source = ts.createSourceFile('GameClient.tsx', readFileSync(new URL('../app/game/GameClient.tsx', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = new Set(['resetProgress', 'readArchiveFile', 'confirmImport', 'confirmCompleteImport']);
const callbacks = new Map();
let clockCheckpoint;
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'planetaryElapsedGameMsV1') {
    const options = node.initializer.arguments[0];
    const property = options.properties.find(item => item.name?.getText(source) === 'onCheckpoint');
    assert.ok(property && ts.isPropertyAssignment(property));
    clockCheckpoint = ts.transpileModule(`(${property.initializer.getText(source)})`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    }).outputText;
  }
  if (ts.isVariableDeclaration(node) && names.has(node.name.getText(source))) {
    assert.ok(ts.isCallExpression(node.initializer));
    assert.equal(node.initializer.expression.getText(source), 'useCallback');
    assert.equal(callbacks.has(node.name.getText(source)), false);
    const body = node.initializer.arguments[0];
    callbacks.set(node.name.getText(source), ts.transpileModule(`(${body.getText(source)})`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    }).outputText);
  }
  ts.forEachChild(node, visit);
}
visit(source);
assert.equal(callbacks.size, names.size);
assert.ok(clockCheckpoint);
const mount = (name, environment) => new Function(...Object.keys(environment), `return ${callbacks.get(name)}`)(...Object.values(environment));

test('a pending planetary result blocks all replacement entry points before any storage or file access', async () => {
  for (const name of names) {
    const pending = { key: 'report:pending', candidate: { evidence: 'retained' } };
    const state = { current: { pending } }, notices = [];
    const callback = mount(name, { planetaryWriteStateRefV1: state,
      setToast: message => notices.push(message), setSaveTransferMessage: message => notices.push(message) });
    await callback({ get currentTarget() { assert.fail('an unconfirmed result must be guarded before reading a replacement file'); } });
    assert.equal(state.current.pending, pending, name);
    assert.equal(notices.length, 1, name);
    assert.match(notices[0], /planétaire en attente/);
  }
});

function replacementEnvironment() {
  const owner = '2026-12-10T12:00:00.000Z';
  const previous = { createdAt: owner, planetaryClockV1: { version: 1, ownerCreatedAt: owner, elapsedGameMs: 60_000 } };
  const replacement = { ...previous, planetaryClockV1: { ...previous.planetaryClockV1, elapsedGameMs: 12_000 } };
  const facts = { resets: 0, writes: 0, notices: [], previous, replacement };
  const environment = {
    planetaryWriteStateRefV1: { current: { pending: null } }, saveRef: { current: previous },
    reserveCapturePendingUpdateRefV1: { current: null }, pendingTrophyCommitRef: { current: null },
    sessionAliveRef: { current: true }, archiveTransferBusy: false, screen: 'title',
    importCandidate: replacement, resetArmed: true,
    resetPlanetaryRuntimeV1: () => { facts.resets++; },
    setToast: message => facts.notices.push(message), setSaveTransferMessage: message => facts.notices.push(message),
    setSaveFailure: () => {}, exportSave: candidate => JSON.stringify(candidate), defaultSave: () => replacement,
    importSaveWithStatus: () => { facts.writes++; return { persisted: false, save: replacement, failure: 'write-failed' }; },
    replaceSaveWithStatus: () => { facts.writes++; return { persisted: false, save: replacement, failure: 'write-failed' }; },
  };
  return { facts, environment };
}

test('failed import and reset confirmations preserve the old clock and never clear planetary runtime state', () => {
  for (const name of ['confirmImport', 'resetProgress']) {
    const { environment, facts } = replacementEnvironment();
    mount(name, environment)();
    assert.equal(facts.writes, 1, name);
    assert.equal(facts.resets, 0, name);
    assert.equal(environment.saveRef.current, facts.previous);
    assert.equal(environment.saveRef.current.planetaryClockV1.elapsedGameMs, 60_000);
    assert.match(facts.notices[0], /non confirmé/);
  }
});

test('an integral import rechecks pending planetary writes after acquiring its asynchronous archive lock', async () => {
  const { environment, facts } = replacementEnvironment();
  const pending = { key: 'clock', candidate: facts.previous };
  Object.assign(environment, {
    completeImportPlan: {}, setArchiveTransferBusy: () => {},
    withArchiveTransferLock: async callback => {
      environment.planetaryWriteStateRefV1.current.pending = pending;
      return { acquired: true, value: callback() };
    },
    importCompleteArchive: () => { assert.fail('the retained clock attempt must be confirmed before replacement'); },
  });
  await mount('confirmCompleteImport', environment)();
  assert.equal(environment.planetaryWriteStateRefV1.current.pending, pending);
  assert.equal(facts.writes, 0);
  assert.equal(facts.resets, 0);
  assert.match(facts.notices[0], /résultat planétaire attend sa confirmation/);
});

test('clock confirmation only acknowledges the requested active time after an older write is reconciled', () => {
  const environment = {
    archiveTransferBusy: false, archiveRecoveryIssue: null, campaignSaveBusy: false,
    sessionAliveRef: { current: true },
    planetaryWriteStateRefV1: { current: { pending: null } },
    planetaryClockRefV1: { current: { elapsedGameMs: 12_000 } },
    saveRef: { current: { planetaryClockV1: { elapsedGameMs: 10_000 } } },
    commitPlanetaryCampaignV1: () => true,
  };
  const confirm = new Function(...Object.keys(environment), `return ${clockCheckpoint}`)(...Object.values(environment));
  assert.equal(confirm(), false, 'confirming older durable bytes must retain the remaining 2 seconds');
  environment.saveRef.current.planetaryClockV1.elapsedGameMs = 12_000;
  assert.equal(confirm(), true);
  environment.planetaryWriteStateRefV1.current.pending = { key: 'report:pending' };
  assert.equal(confirm(), false, 'the clock cannot take over an unconfirmed scene report');
});
