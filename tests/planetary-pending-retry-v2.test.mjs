import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { build } from 'esbuild';

// Extract the actual root callbacks, then supply only their React/ref boundaries.
// The journal reducers, transaction retention, storage writer and readback
// reconciliation below are production code, not replacement implementations.
const root = fileURLToPath(new URL('../', import.meta.url));
const source = ts.createSourceFile('GameClient.tsx', readFileSync(new URL('../app/game/GameClient.tsx', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = new Set(['commitPlanetaryCampaignV1', 'retryPlanetaryPendingWriteV1']);
const callbacks = new Map();
function visit(node) {
  if (ts.isVariableDeclaration(node) && names.has(node.name.getText(source))) {
    assert.ok(ts.isCallExpression(node.initializer));
    assert.equal(node.initializer.expression.getText(source), 'useCallback');
    callbacks.set(node.name.getText(source), ts.transpileModule(`(${node.initializer.arguments[0].getText(source)})`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    }).outputText);
  }
  ts.forEachChild(node, visit);
}
visit(source);
assert.equal(callbacks.size, names.size);
const built = await build({ stdin: { resolveDir: root, contents: `
export { defaultSave, writeSaveWithStatus, loadSaveWithStatus, reconcileSaveWrite } from './app/game/save';
export * from './app/game/systems/planetaryExpeditionV2';
export * from './app/game/systems/planetaryPersistenceV1';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-10T23:45:00.000Z', KEY = 'planetary-root-retry-v2', BODY = 'planet-oseris-vi';
class MemoryStorage {
  values = new Map(); primaryWrites = 0; unreadable = false; failAfterPrimary = false;
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { if (key === KEY && this.unreadable) throw new Error('unconfirmed primary readback'); return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); if (key === KEY) {
    this.primaryWrites++; if (this.failAfterPrimary) { this.unreadable = true; this.failAfterPrimary = false; }
  } }
  removeItem(key) { this.values.delete(key); }
  clear() { this.values.clear(); }
}
const mount = (name, environment) => new Function(...Object.keys(environment), `return ${callbacks.get(name)}`)(...Object.values(environment));
function fixture() {
  const storage = new MemoryStorage();
  const initial = api.writeSaveWithStatus(api.defaultSave(OWNER), storage, KEY);
  assert.equal(initial.persisted, true);
  const facts = { openings: [], screens: [], failures: [], pendingKeys: [], reconciliations: 0 };
  const environment = {
    sessionAliveRef: { current: true }, entry: { ownerCreatedAt: OWNER }, campaignOperationRef: { current: null },
    pendingTrophyCommitRef: { current: null }, nurseryWriteAttemptRef: { current: null }, pendingSocialWriteRef: { current: null },
    reserveCapturePendingUpdateRefV1: { current: null }, pendingTerminalRunRef: { current: null },
    planetaryWriterOwnsRefV1: { current: false }, planetaryWriteStateRefV1: { current: { pending: null } },
    saveRef: { current: initial.save }, commitPlanetaryWriteV1: api.commitPlanetaryWriteV1,
    writeCampaignAfterMimicryV276: candidate => api.writeSaveWithStatus(candidate, storage, KEY),
    reconcileSaveWrite: (attempt, owner) => { facts.reconciliations++; return api.reconcileSaveWrite(attempt, owner, storage, KEY); },
    retainUnchangedSaveReferencesV276: (_before, confirmed) => confirmed,
    setSave: () => {}, setSaveFailure: failure => facts.failures.push(failure),
    setPlanetaryPendingWriteKeyV1: key => facts.pendingKeys.push(key),
    setScreen: screen => facts.screens.push(screen), setPlanetarySceneOpenV1: opened => facts.openings.push(opened),
    planetaryExpeditionAccessV1: () => assert.fail('retrying already accepted bytes cannot revalidate a new approach'),
    beginPlanetaryExpeditionV2: () => assert.fail('a retry must not rebuild a new regional departure'),
  };
  environment.commitPlanetaryCampaignV1 = mount('commitPlanetaryCampaignV1', environment);
  const retry = mount('retryPlanetaryPendingWriteV1', environment);
  return { storage, facts, environment, retry, commit: environment.commitPlanetaryCampaignV1,
    pending: () => environment.planetaryWriteStateRefV1.current.pending };
}
function nextDeparture(save) {
  const change = api.beginPlanetaryExpeditionV2(save.planetaryExpeditionsV1, OWNER,
    { bodyId: BODY, regionId: BODY + '-region-1', routeId: 'low' }, { elapsedGameMsAtDeparture: 123_456 });
  assert.equal(change.accepted, true, change.message);
  return { ...save, planetaryExpeditionsV1: change.state };
}
const departureKey = `begin:${BODY}:${BODY}-region-1:low:landing:false`;

test('the actual root retry confirms exactly the already-written departure without a second write or new access check', () => {
  const f = fixture(), before = f.environment.saveRef.current, candidate = nextDeparture(before);
  f.storage.failAfterPrimary = true;
  assert.equal(f.commit(departureKey, candidate), false);
  const count = f.storage.primaryWrites, retained = f.pending().candidate, bytes = f.storage.values.get(KEY);
  assert.equal(f.environment.saveRef.current, before); assert.deepEqual(f.facts.openings, []);
  f.storage.unreadable = false;
  assert.equal(f.retry(), true);
  assert.equal(f.pending(), null); assert.equal(f.storage.primaryWrites, count); assert.equal(f.storage.values.get(KEY), bytes);
  assert.equal(f.facts.reconciliations, 1);
  assert.deepEqual(f.environment.saveRef.current.planetaryExpeditionsV1, retained.planetaryExpeditionsV1);
  assert.equal(f.environment.saveRef.current.planetaryExpeditionsV1.active.runId, candidate.planetaryExpeditionsV1.active.runId);
  assert.deepEqual(f.facts.screens, ['map']); assert.deepEqual(f.facts.openings, [true]);
  assert.equal(f.environment.planetaryWriterOwnsRefV1.current, false);
  assert.equal(f.retry(), false, 'a second click cannot issue a second departure');
  assert.equal(f.storage.primaryWrites, count);
});

test('an unreadable retry retains the identical candidate and keeps the scene closed until exact readback succeeds', () => {
  const f = fixture(), before = f.environment.saveRef.current;
  f.storage.failAfterPrimary = true; assert.equal(f.commit(departureKey, nextDeparture(before)), false);
  const pending = f.pending(), count = f.storage.primaryWrites;
  assert.equal(f.retry(), false);
  assert.equal(f.pending(), pending); assert.equal(f.environment.saveRef.current, before);
  assert.equal(f.storage.primaryWrites, count); assert.deepEqual(f.facts.openings, []);
  assert.equal(f.facts.failures.at(-1), 'read-failed');
  f.storage.unreadable = false; assert.equal(f.retry(), true);
  assert.equal(f.storage.primaryWrites, count); assert.deepEqual(f.facts.openings, [true]);
});

test('a clock retry outside any expedition confirms its retained active time without opening a scene', () => {
  const f = fixture(), current = f.environment.saveRef.current;
  const candidate = { ...current, planetaryClockV1: { ...current.planetaryClockV1, elapsedGameMs: 30_321.25 } };
  f.storage.failAfterPrimary = true; assert.equal(f.commit('clock', candidate), false);
  const count = f.storage.primaryWrites; f.storage.unreadable = false;
  assert.equal(f.retry(), true); assert.equal(f.storage.primaryWrites, count);
  assert.equal(f.environment.saveRef.current.planetaryClockV1.elapsedGameMs, 30_321.25);
  assert.deepEqual(f.facts.screens, []); assert.deepEqual(f.facts.openings, []);
  assert.equal(f.environment.saveRef.current.planetaryExpeditionsV1, undefined);
});

test('native checkpoint and report keys keep their own retry owner and cannot pass through the generic callback', () => {
  const f = fixture();
  for (const key of ['checkpoint:retained-run', 'report:retained-run', 'unknown-operation']) {
    const candidate = nextDeparture(f.environment.saveRef.current);
    const pending = { key, candidate, attempt: { save: candidate, persisted: false, failure: 'write-failed' } };
    f.environment.planetaryWriteStateRefV1.current.pending = pending;
    const count = f.storage.primaryWrites;
    assert.equal(f.retry(), false);
    assert.equal(f.pending(), pending); assert.equal(f.storage.primaryWrites, count); assert.equal(f.facts.reconciliations, 0);
    assert.deepEqual(f.facts.openings, []);
  }
});

test('an in-flight campaign operation prevents retry without releasing the retained departure', () => {
  const f = fixture(); f.storage.failAfterPrimary = true;
  assert.equal(f.commit(departureKey, nextDeparture(f.environment.saveRef.current)), false);
  const pending = f.pending(); f.storage.unreadable = false;
  f.environment.campaignOperationRef.current = 'another-operation';
  assert.equal(f.retry(), false); assert.equal(f.pending(), pending); assert.equal(f.facts.reconciliations, 0);
  f.environment.campaignOperationRef.current = null;
  assert.equal(f.retry(), true); assert.equal(f.pending(), null); assert.deepEqual(f.facts.openings, [true]);
});

test('a conflicting primary never opens a retained departure or rewrites the other session', () => {
  const f = fixture(); f.storage.failAfterPrimary = true;
  assert.equal(f.commit(departureKey, nextDeparture(f.environment.saveRef.current)), false);
  f.storage.unreadable = false;
  const other = JSON.stringify({ ...f.environment.saveRef.current, updatedAt: '2026-12-10T23:59:59.000Z' });
  f.storage.values.set(KEY, other); const count = f.storage.primaryWrites, pending = f.pending();
  assert.equal(f.retry(), false); assert.equal(f.facts.failures.at(-1), 'save-conflict');
  assert.equal(f.storage.primaryWrites, count); assert.equal(f.storage.values.get(KEY), other);
  assert.equal(f.pending(), pending); assert.deepEqual(f.facts.openings, []);
});
