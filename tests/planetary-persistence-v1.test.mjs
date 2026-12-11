import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, contents: `
export { defaultSave, normalizeSave, parseSaveImport, writeSaveWithStatus, loadSaveWithStatus, reconcileSaveWrite } from './app/game/save';
export * from './app/game/systems/planetaryPersistenceV1';
export * from './app/game/systems/planetaryExpeditionV1';
export { PLANETARY_DESTINATIONS_V1 } from './app/game/systems/planetaryDestinationsV1';
` }, bundle: true, write: false, format: 'esm', platform: 'node', resolveExtensions: ['.ts','.tsx','.js','.jsx','.json'], logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-10T12:00:00.000Z', KEY = 'planetary-save-qa';
const BODY = api.PLANETARY_DESTINATIONS_V1.find(body => body.access === 'survey-expedition').bodyId;
class MemoryStorage {
  values = new Map(); failAfterNextPrimary = false; unreadable = false; primaryWrites = 0;
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { if (key === KEY && this.unreadable) throw new Error('readback unavailable'); return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); if (key === KEY) {
    this.primaryWrites++; if (this.failAfterNextPrimary) { this.unreadable = true; this.failAfterNextPrimary = false; }
  } }
  removeItem(key) { this.values.delete(key); }
  clear() { this.values.clear(); }
}
const make = () => api.defaultSave(OWNER);
function beginSave(save = make()) {
  const change = api.beginPlanetaryExpeditionV1(save.planetaryExpeditionsV1, OWNER, BODY, 'low');
  assert.equal(change.accepted, true, change.message);
  return { ...save, planetaryExpeditionsV1: change.state };
}
function ports(storage) { return { ownerCreatedAt: OWNER,
  write: candidate => api.writeSaveWithStatus(candidate, storage, KEY),
  reconcile: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, storage, KEY) }; }

test('legacy saves migrate only the active clock and retain optional reconnaissance absence', () => {
  const legacy = make(); delete legacy.planetaryClockV1; delete legacy.planetaryExpeditionsV1;
  const imported = api.parseSaveImport(JSON.stringify(legacy));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.planetaryClockV1, { version: 1, ownerCreatedAt: OWNER, elapsedGameMs: 0 });
  assert.equal(imported.save.planetaryExpeditionsV1, undefined);
  const active = beginSave(imported.save);
  const reloaded = api.parseSaveImport(JSON.stringify(active));
  assert.equal(reloaded.failure, null);
  assert.deepEqual(reloaded.save.planetaryExpeditionsV1, active.planetaryExpeditionsV1);
});

test('foreign, future or malformed planetary fields are refused and never repaired into empty progress', () => {
  for (const [field, raw, expected] of [
    ['planetaryClockV1', { version: 1, ownerCreatedAt: 'foreign', elapsedGameMs: 0 }, 'invalid-save'],
    ['planetaryClockV1', { version: 2, ownerCreatedAt: OWNER, elapsedGameMs: 0 }, 'future-version'],
    ['planetaryClockV1', { version: 1, ownerCreatedAt: OWNER, elapsedGameMs: -1 }, 'invalid-save'],
    ['planetaryExpeditionsV1', { version: 5, ownerCreatedAt: OWNER }, 'future-version'],
    ['planetaryExpeditionsV1', { version: 2, ownerCreatedAt: OWNER }, 'invalid-save'],
    ['planetaryExpeditionsV1', null, 'invalid-save'],
  ]) {
    const rawSave = { ...make(), [field]: raw };
    const result = api.parseSaveImport(JSON.stringify(rawSave));
    assert.equal(result.save, null, field); assert.equal(result.failure, expected, field);
    assert.equal(result.protectedPlanetaryV1, true, field);
    assert.throws(() => api.normalizeSave(rawSave));
  }
});

test('invalid planetary journal preserves the primary and refuses an older automatic backup', () => {
  const storage = new MemoryStorage(), invalid = { ...beginSave(), planetaryExpeditionsV1: { version: 1, ownerCreatedAt: OWNER } };
  storage.values.set(KEY, JSON.stringify(invalid)); storage.values.set(KEY + '.backup', JSON.stringify(make()));
  const before = [...storage.values];
  const loaded = api.loadSaveWithStatus(storage, KEY);
  assert.equal(loaded.loaded, false); assert.equal(loaded.failure, 'invalid-save');
  assert.equal(api.writeSaveWithStatus(make(), storage, KEY).failure, 'protected-save');
  assert.deepEqual([...storage.values], before);
});

test('failed confirmation retains the exact departure and another action cannot overwrite it', () => {
  const storage = new MemoryStorage(), state = { pending: null };
  assert.equal(api.writeSaveWithStatus(make(), storage, KEY).persisted, true);
  const candidate = beginSave(); storage.failAfterNextPrimary = true;
  const first = api.commitPlanetaryWriteV1(state, 'departure', candidate, ports(storage));
  assert.equal(first.confirmed, false); assert.equal(first.failure, 'write-failed');
  const bytes = storage.values.get(KEY), count = storage.primaryWrites;
  const wrong = api.commitPlanetaryWriteV1(state, 'clock', make(), ports(storage));
  assert.equal(wrong.confirmed, false); assert.equal(wrong.failure, 'protected-save');
  assert.equal(storage.primaryWrites, count); assert.equal(storage.values.get(KEY), bytes);
  storage.unreadable = false;
  const retry = api.commitPlanetaryWriteV1(state, 'departure', make(), ports(storage));
  assert.equal(retry.confirmed, true); assert.equal(state.pending, null);
  assert.equal(storage.primaryWrites, count, 'confirmed readback must not write or issue a second departure');
  assert.deepEqual(retry.save.planetaryExpeditionsV1, candidate.planetaryExpeditionsV1);
});

test('a concurrent campaign writer prevents the retained candidate from replacing foreign progress', () => {
  const storage = new MemoryStorage(), state = { pending: null };
  assert.equal(api.writeSaveWithStatus(make(), storage, KEY).persisted, true);
  storage.failAfterNextPrimary = true;
  assert.equal(api.commitPlanetaryWriteV1(state, 'departure', beginSave(), ports(storage)).confirmed, false);
  storage.unreadable = false;
  const other = { ...make(), updatedAt: '2026-12-10T19:00:00.000Z' };
  const otherBytes = JSON.stringify(other); storage.values.set(KEY, otherBytes);
  const retry = api.commitPlanetaryWriteV1(state, 'departure', beginSave(), ports(storage));
  assert.equal(retry.confirmed, false); assert.equal(retry.failure, 'save-conflict');
  assert.equal(storage.values.get(KEY), otherBytes); assert.ok(state.pending);
});

test('ordinary writers cannot rewind astronomy, delete a sortie or mint a completed visit', () => {
  const storage = new MemoryStorage(), current = { ...make(), planetaryClockV1: { version: 1, ownerCreatedAt: OWNER, elapsedGameMs: 600_000 } };
  assert.equal(api.writeSaveWithStatus(current, storage, KEY).persisted, true);
  assert.equal(api.writeSaveWithStatus(make(), storage, KEY).failure, 'save-conflict');
  const active = beginSave(current);
  assert.equal(api.writeSaveWithStatus(active, storage, KEY).persisted, true);
  assert.equal(api.writeSaveWithStatus(current, storage, KEY).failure, 'save-conflict');
  const erased = structuredClone(active); erased.planetaryExpeditionsV1.active = null;
  assert.equal(api.writeSaveWithStatus(erased, storage, KEY).failure, 'save-conflict');
});

test('a refused contract returning the previous save cannot be acknowledged as the requested action', () => {
  const previous = make(), desired = beginSave(previous), state = { pending: null };
  let first = true; const attempted = [];
  const contractPorts = { ownerCreatedAt: OWNER,
    write(candidate) {
      attempted.push(candidate);
      if (first) { first = false; return { save: previous, persisted: false, failure: 'save-conflict' }; }
      return { save: candidate, persisted: true, failure: null };
    },
    reconcile() { assert.fail('an unattempted contract refusal has no readback receipt'); },
  };
  assert.equal(api.commitPlanetaryWriteV1(state, 'departure', desired, contractPorts).confirmed, false);
  assert.equal(state.pending.candidate, desired);
  const confirmed = api.commitPlanetaryWriteV1(state, 'departure', previous, contractPorts);
  assert.equal(confirmed.confirmed, true);
  assert.deepEqual(confirmed.save.planetaryExpeditionsV1, desired.planetaryExpeditionsV1);
  assert.equal(attempted[1], desired);
});
