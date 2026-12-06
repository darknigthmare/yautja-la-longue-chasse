import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsCheckpointV238';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const { createRtsCheckpointStoreV238 } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const key = 'yautja.clan-war.rts25d.v239', old = 'yautja.clan-war.rts25d.v238';
class Storage {
  data = new Map();
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, value); }
}
const make = storage => createRtsCheckpointStoreV238({ storage, key, previousKeys: [old, 'yautja.clan-war.rts25d.v237'], decode: raw => JSON.parse(raw), lock: async (_, work) => work(), archiveId: () => '2026-12-04T12-00-00-000Z' });

test('new-version archive menu retains exact legacy archives, including unreadable data, in date order', () => {
  const storage = new Storage();
  const legacy = old + '.archive.2026-12-04T10-00-00Z', current = key + '.archive.2026-12-03T10-00-00Z';
  storage.setItem(legacy, '{unreadable-but-recoverable'); storage.setItem(current, '{"old":1}');
  storage.setItem('different-project.archive.2026-12-04T11-00-00Z', 'unrelated');
  const before = [...storage.data], guard = make(storage);
  assert.deepEqual(guard.archives(), [{ key: legacy, raw: '{unreadable-but-recoverable' }, { key: current, raw: '{"old":1}' }]);
  assert.deepEqual([...storage.data], before, 'inspection must never rewrite a historical archive');
});

test('a legacy battle appearing after opening an empty slot blocks automatic migration', async () => {
  const storage = new Storage(), guard = make(storage);
  assert.equal(guard.inspect().automatic, true);
  storage.setItem(old, '{"battle":"arrived-later"}');
  assert.equal((await guard.write('{"battle":"new-tab"}')).issue, 'conflict');
  assert.equal(storage.getItem(key), null);
  assert.equal(storage.getItem(old), '{"battle":"arrived-later"}');
});

test('resuming a legacy slot writes the new version without changing the prior source or its archives', async () => {
  const storage = new Storage(), source = '{"battle":"existing","time":12}', archived = old + '.archive.saved';
  storage.setItem(old, source); storage.setItem(archived, '{broken');
  const guard = make(storage);
  assert.equal(guard.inspect().automatic, false);
  assert.deepEqual(guard.resume(), JSON.parse(source));
  assert.equal((await guard.write('{"battle":"existing","time":13}')).saved, true);
  assert.equal(storage.getItem(old), source); assert.equal(storage.getItem(archived), '{broken');
  assert.equal(guard.archives().length, 1);
});
