import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsCheckpointV238';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const { createRtsCheckpointStoreV238 } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const key = 'yautja.clan-war.rts25d.v238', legacy = 'yautja.clan-war.rts25d.v237';
const encode = (name, time = 0, version = 238) => JSON.stringify({ version, name, time });
const decode = raw => {
  const parsed = JSON.parse(raw);
  return [237, 238].includes(parsed.version) && typeof parsed.name === 'string' && Number.isFinite(parsed.time) ? parsed : null;
};
class Storage {
  data = new Map(); fail = null;
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { if (this.fail?.(key, value)) throw new Error('Storage unavailable'); this.data.set(key, value); }
}
function locks() {
  let tail = Promise.resolve();
  return (_name, work) => { const result = tail.then(work); tail = result.then(() => undefined, () => undefined); return result; };
}
let archive = 0;
const make = (storage, lock = locks(), extra = {}) => createRtsCheckpointStoreV238({ storage, key, previousKeys: [legacy], decode, lock, archiveId: () => `2026-12-04-${++archive}`, ...extra });

test('a fresh slot saves only a decodable state and keeps the exact serialized payload', async () => {
  const storage = new Storage(), guard = make(storage);
  assert.equal(guard.inspect().automatic, true);
  assert.equal((await guard.write('not a checkpoint')).saved, false);
  assert.equal(storage.length, 0);
  const raw = encode('mandat', 1);
  assert.equal((await guard.write(raw)).saved, true);
  assert.equal(storage.getItem(key), raw);
  assert.equal(guard.inspect().issue, 'none');
});

test('a pre-existing battle stays protected until the user actually resumes it', async () => {
  const storage = new Storage(), original = encode('saved', 12); storage.setItem(key, original);
  const guard = make(storage);
  assert.equal(guard.inspect().readable, true);
  assert.equal(guard.inspect().automatic, false);
  assert.equal((await guard.write(encode('new', 2))).issue, 'occupied');
  assert.equal(storage.getItem(key), original);
  assert.deepEqual(guard.resume(), decode(original));
  assert.equal((await guard.write(encode('saved', 13))).saved, true);
});

test('an invalid or future newer slot is never replaced by autosave or skipped for a legacy save', async () => {
  for (const raw of ['{broken', encode('future', 4, 999), '']) {
    const storage = new Storage(); storage.setItem(key, raw); storage.setItem(legacy, encode('old', 3, 237));
    const guard = make(storage);
    assert.equal(guard.inspect().slot.raw, raw);
    assert.equal(guard.inspect().readable, false);
    assert.equal(guard.resume(), null);
    assert.equal((await guard.write(encode('new', 5))).saved, false);
    assert.equal(storage.getItem(key), raw);
    assert.equal(guard.archives().length, 0);
  }
});

test('two tabs serialize writes and a stale tab cannot overwrite the winning checkpoint', async () => {
  const storage = new Storage(), lock = locks(), one = make(storage, lock), two = make(storage, lock);
  const results = await Promise.all([one.write(encode('one', 5)), two.write(encode('two', 6))]);
  assert.deepEqual(results.map(r => r.saved), [true, false]);
  assert.equal(results[1].issue, 'conflict');
  assert.equal(storage.getItem(key), encode('one', 5));
  assert.equal(two.inspect().issue, 'conflict');
  assert.deepEqual(two.resume(), decode(encode('one', 5)));
  assert.equal((await two.write(encode('one', 7))).saved, true);
  assert.equal((await one.write(encode('one', 8))).issue, 'conflict');
  assert.equal(storage.getItem(key), encode('one', 7));
});

test('explicit replacement archives the exact latest bytes, including unreadable or concurrent data', async () => {
  const storage = new Storage(); storage.setItem(key, '{future-or-broken');
  const guard = make(storage);
  storage.setItem(key, '{concurrently-newer');
  const result = await guard.write(encode('replacement', 2), true);
  assert.equal(result.saved, true); assert(result.archivedKey.startsWith(key + '.archive.'));
  assert.equal(storage.getItem(result.archivedKey), '{concurrently-newer');
  assert.equal(storage.getItem(key), encode('replacement', 2));
  assert.deepEqual(guard.archives(), [{ key: result.archivedKey, raw: '{concurrently-newer' }]);
});

test('a quota failure at either archive or primary write preserves the previous checkpoint', async () => {
  for (const failArchive of [true, false]) {
    const storage = new Storage(), original = encode('previous', 33); storage.setItem(key, original);
    const guard = make(storage);
    storage.fail = candidate => failArchive ? candidate.startsWith(key + '.archive.') : candidate === key;
    const result = await guard.write(encode('new', 1), true);
    assert.equal(result.saved, false); assert.equal(result.issue, 'unavailable');
    assert.equal(storage.getItem(key), original);
    if (!failArchive) assert.equal(guard.archives()[0].raw, original);
  }
});

test('a transient failure on an empty slot can be retried explicitly without rearming stale autosaves', async () => {
  const storage = new Storage(), guard = make(storage);
  storage.fail = () => true;
  assert.equal((await guard.write(encode('live', 5))).issue, 'unavailable');
  storage.fail = null;
  assert.equal(guard.inspect().slot, null);
  assert.equal(guard.inspect().canWrite, true);
  assert.equal(guard.inspect().automatic, false);
  assert.equal((await guard.write(encode('live', 6))).saved, false);
  assert.equal((await guard.write(encode('live', 7), true)).saved, true);
  assert.equal(guard.inspect().automatic, true);
  assert.equal(storage.getItem(key), encode('live', 7));
  // A checkpoint appearing before the explicit retry is still preserved.
  storage.fail = () => true;
  assert.equal((await guard.write(encode('live', 8))).saved, false);
  storage.fail = null; storage.setItem(key, '{newer-future-checkpoint');
  const result = await guard.write(encode('live', 9), true);
  assert.equal(result.saved, true);
  assert.equal(storage.getItem(result.archivedKey), '{newer-future-checkpoint');
});

test('migrating a resumed legacy save never edits its original slot or grants storage permission to a new battle', async () => {
  const storage = new Storage(), original = encode('legacy', 42, 237); storage.setItem(legacy, original);
  const guard = make(storage);
  assert.equal((await guard.write(encode('new', 1))).saved, false);
  assert.equal(guard.resume().name, 'legacy');
  assert.equal((await guard.write(encode('legacy', 43))).saved, true);
  assert.equal(storage.getItem(legacy), original);
  guard.startNew();
  assert.equal((await guard.write(encode('different', 1))).issue, 'occupied');
  assert.equal(storage.getItem(key), encode('legacy', 43));
});

test('a queued write from a previous battle is rejected after restart or resume', async () => {
  const storage = new Storage(), guard = make(storage), pending = guard.write(encode('old-request', 1));
  guard.startNew();
  assert.equal((await pending).issue, 'superseded');
  assert.equal(storage.getItem(key), null);
  assert.equal((await guard.write(encode('new-request', 2))).saved, true);
});

test('lack of an exclusive lock leaves local data intact and available for export', async () => {
  const storage = new Storage(), original = encode('saved', 9); storage.setItem(key, original);
  const guard = make(storage, undefined, { lock: undefined });
  assert.equal(guard.resume().time, 9);
  assert.equal((await guard.write(encode('new', 10), true)).issue, 'no-lock');
  assert.equal(guard.inspect().slot.raw, original);
  assert.equal(storage.getItem(key), original);
});

test('an archive identity collision cannot destroy either the existing backup or current save', async () => {
  const storage = new Storage(), original = encode('current', 7), backup = encode('backup', 3);
  storage.setItem(key, original); storage.setItem(key + '.archive.fixed', backup);
  const guard = make(storage, locks(), { archiveId: () => 'fixed' });
  assert.equal((await guard.write(encode('new', 1), true)).saved, false);
  assert.equal(storage.getItem(key), original);
  assert.equal(storage.getItem(key + '.archive.fixed'), backup);
});
