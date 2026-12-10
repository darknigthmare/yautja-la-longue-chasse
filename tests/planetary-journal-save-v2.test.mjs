import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const compiled = await build({ stdin: { resolveDir: root, contents: `
export { defaultSave, normalizeSave, parseSaveImport, writeSaveWithStatus, loadSaveWithStatus, reconcileSaveWrite } from './app/game/save';
export * from './app/game/systems/planetaryPersistenceV1';
export * from './app/game/systems/planetaryJournalV2';
export * from './app/game/systems/planetaryExpeditionV1';
export * from './app/game/systems/planetaryExpeditionV2';
export * from './app/game/systems/planetaryRegionsV2';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-10T23:14:17.000Z', KEY = 'planetary-v2-save-qa', BODY = 'planet-oseris-vi';
class MemoryStorage {
  values = new Map(); unreadable = false; failAfterPrimary = false; primaryWrites = 0;
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { if (key === KEY && this.unreadable) throw new Error('unconfirmed readback'); return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); if (key === KEY) {
    this.primaryWrites++; if (this.failAfterPrimary) { this.unreadable = true; this.failAfterPrimary = false; }
  } }
  removeItem(key) { this.values.delete(key); }
  clear() { this.values.clear(); }
}
const make = () => api.defaultSave(OWNER);
function begin(save, index = 1, options = {}) {
  const change = api.beginPlanetaryExpeditionV2(save.planetaryExpeditionsV1, OWNER,
    { bodyId: BODY, regionId: `${BODY}-region-${index}`, routeId: 'low', ...options });
  assert.equal(change.accepted, true, change.message);
  return { ...save, planetaryExpeditionsV1: change.state };
}
function complete(save, elapsedSeconds = 71.234567891) {
  const a = save.planetaryExpeditionsV1.active, level = api.buildPlanetaryExpeditionLevelV2(a);
  const result = { missionId: level.world.missionId, outcome: 'success', elapsedSeconds,
    completedObjectiveIds: [...level.authoredScene.objectives.map(o => o.id), level.authoredScene.extractionObjectiveId] };
  const change = api.settlePlanetaryExpeditionV2(save.planetaryExpeditionsV1, OWNER, a.runId, result);
  assert.equal(change.accepted, true, change.message);
  return { ...save, planetaryExpeditionsV1: change.state };
}
function write(save, storage) {
  const result = api.writeSaveWithStatus(save, storage, KEY);
  assert.equal(result.failure, null); assert.equal(result.persisted, true);
  return result.save;
}
const ports = storage => ({ ownerCreatedAt: OWNER,
  write: candidate => api.writeSaveWithStatus(candidate, storage, KEY),
  reconcile: (attempt, owner) => api.reconcileSaveWrite(attempt, owner, storage, KEY) });

test('real campaign writer imports, persists and reloads three regions without automatic cache awards', () => {
  const storage = new MemoryStorage(); let save = write(make(), storage);
  for (const index of [1, 2, 3]) {
    save = write(begin(save, index), storage);
    const imported = api.parseSaveImport(JSON.stringify(save));
    assert.equal(imported.failure, null); assert.deepEqual(imported.save.planetaryExpeditionsV1, save.planetaryExpeditionsV1);
    assert.equal(api.planetaryLogisticsV2(save.planetaryExpeditionsV1, BODY).earned, index - 1);
    save = write(complete(save), storage);
  }
  const loaded = api.loadSaveWithStatus(storage, KEY);
  assert.equal(loaded.loaded, true); assert.deepEqual(loaded.save.planetaryExpeditionsV1, save.planetaryExpeditionsV1);
  assert.deepEqual(api.planetaryLogisticsV2(save.planetaryExpeditionsV1, BODY),
    { earned: 3, established: 0, reserved: 0, available: 3, capacity: 3 });
  assert.deepEqual(save.inventory, make().inventory, 'regional supplies do not change weapons or equipment');
  assert.equal(save.profile.clanMarks, make().profile.clanMarks, 'regional supplies are not free campaign currency');
});

test('V1 active sorties round-trip unchanged and migrate only after their confirmed legacy return', () => {
  const storage = new MemoryStorage(), base = write(make(), storage);
  const started = api.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'high');
  const legacy = write({ ...base, planetaryExpeditionsV1: started.state }, storage);
  const bytes = JSON.stringify(legacy.planetaryExpeditionsV1);
  const loaded = api.loadSaveWithStatus(storage, KEY);
  assert.equal(JSON.stringify(loaded.save.planetaryExpeditionsV1), bytes);
  assert.equal(api.normalizePlanetaryExpeditionsV2(legacy.planetaryExpeditionsV1, OWNER), null);
  const level = api.buildPlanetaryExpeditionLevelV1(BODY, 'high');
  const ended = api.settlePlanetaryExpeditionV1(legacy.planetaryExpeditionsV1, OWNER, started.state.active.runId,
    { missionId: level.world.missionId, outcome: 'success', elapsedSeconds: 88.01234,
      completedObjectiveIds: [...level.authoredScene.objectives.map(o => o.id), level.authoredScene.extractionObjectiveId] });
  assert.equal(ended.accepted, true, ended.message);
  const oldClosed = write({ ...legacy, planetaryExpeditionsV1: ended.state }, storage);
  const next = write(begin(oldClosed, 2), storage);
  const region = next.planetaryExpeditionsV1.bodies[BODY].regions[`${BODY}-region-1`];
  assert.equal(region.extractions, 1); assert.deepEqual(region.completedRouteIds, ['high']);
  assert.equal(api.planetaryLogisticsV2(next.planetaryExpeditionsV1, BODY).earned, 0);
  assert.equal(api.writeSaveWithStatus(oldClosed, storage, KEY).failure, 'save-conflict');
});

test('failed readback keeps exactly the reserved kit and reconciles the same departure without a second debit', () => {
  const storage = new MemoryStorage(); let save = write(make(), storage);
  save = write(begin(save), storage); save = write(complete(save), storage);
  const candidate = begin(save, 2, { allocateCampKit: true }), state = { pending: null };
  storage.failAfterPrimary = true;
  const first = api.commitPlanetaryWriteV1(state, 'region-2-kit', candidate, ports(storage));
  assert.equal(first.confirmed, false); assert.equal(first.failure, 'write-failed');
  const count = storage.primaryWrites;
  assert.equal(api.commitPlanetaryWriteV1(state, 'different-region', save, ports(storage)).failure, 'protected-save');
  storage.unreadable = false;
  const retry = api.commitPlanetaryWriteV1(state, 'region-2-kit', begin(save), ports(storage));
  assert.equal(retry.confirmed, true); assert.equal(storage.primaryWrites, count);
  assert.deepEqual(retry.save.planetaryExpeditionsV1, candidate.planetaryExpeditionsV1);
  assert.deepEqual(api.planetaryLogisticsV2(retry.save.planetaryExpeditionsV1, BODY),
    { earned: 1, established: 0, reserved: 1, available: 0, capacity: 3 });
  const installed = write(complete(retry.save), storage);
  assert.deepEqual(api.planetaryLogisticsV2(installed.planetaryExpeditionsV1, BODY),
    { earned: 2, established: 1, reserved: 0, available: 1, capacity: 3 });
  const revisit = write(begin(installed, 2, { insertionSiteId: 'camp' }), storage);
  assert.equal(api.buildPlanetaryExpeditionLevelV2(revisit.planetaryExpeditionsV1.active).world.spawn.x, 720);
  const returned = write(complete(revisit), storage);
  assert.equal(api.planetaryLogisticsV2(returned.planetaryExpeditionsV1, BODY).earned, 2, 'revisiting another route cannot remint the cache');
});

test('V2 corrupt or future primary remains protected against normalization, backup and ordinary writes', () => {
  const active = begin(make());
  for (const mutate of [
    journal => { journal.version = 3; },
    journal => { journal.ownerCreatedAt = 'foreign'; },
    journal => { journal.bodies[BODY].claimedCacheRegionIds.push(`${BODY}-region-2`); },
    journal => { journal.active.allocatedCampKit = true; },
    journal => { journal.active.insertionSiteId = 'camp'; },
  ]) {
    const bad = structuredClone(active); mutate(bad.planetaryExpeditionsV1);
    const result = api.parseSaveImport(JSON.stringify(bad));
    assert.equal(result.save, null); assert.equal(result.protectedPlanetaryV1, true);
    assert.throws(() => api.normalizeSave(bad));
    const storage = new MemoryStorage(); storage.values.set(KEY, JSON.stringify(bad));
    storage.values.set(KEY + '.backup', JSON.stringify(make())); const bytes = [...storage.values];
    assert.equal(api.loadSaveWithStatus(storage, KEY).loaded, false);
    assert.equal(api.writeSaveWithStatus(make(), storage, KEY).failure, 'protected-save');
    assert.deepEqual([...storage.values], bytes);
  }
});

test('ordinary campaign writes cannot fabricate a region report or drop a V2 journal', () => {
  const storage = new MemoryStorage(); let save = write(make(), storage);
  save = write(begin(save), storage); save = write(complete(save), storage);
  const missing = { ...save }; delete missing.planetaryExpeditionsV1;
  assert.equal(api.writeSaveWithStatus(missing, storage, KEY).failure, 'save-conflict');
  const phantom = structuredClone(save); phantom.planetaryExpeditionsV1.bodies[BODY].regions[`${BODY}-region-1`].extractions++;
  phantom.planetaryExpeditionsV1.bodies[BODY].regions[`${BODY}-region-1`].visits++;
  assert.equal(api.writeSaveWithStatus(phantom, storage, KEY).failure, 'save-conflict');
  assert.deepEqual(api.loadSaveWithStatus(storage, KEY).save.planetaryExpeditionsV1, save.planetaryExpeditionsV1);
});
