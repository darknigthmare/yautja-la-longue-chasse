import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {
  fingerprintV112, verifyNativeInputsV112, assertSnapshotBytesV112,
  RUNTIME_FINGERPRINT_CONCURRENCY_V112, RUNTIME_FINGERPRINT_CHUNK_BYTES_V112,
} from '../scripts/snapshot-runtime-v112.mjs';
import {collectRecipeInputsV113} from '../scripts/snapshot-runtime-v113.mjs';

async function temporaryRoot(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'runtime-fingerprint-'));
  t.after(() => fs.rm(root, {recursive: true, force: true}));
  return root;
}

test('snapshot rejection compares every byte and reports both exact identities without a Buffer diff', () => {
  const original = Buffer.alloc(1024, 0x2a);
  assert.doesNotThrow(() => assertSnapshotBytesV112(original, Buffer.from(original), 'Frozen inventory changed'));
  const lastByte = Buffer.from(original); lastByte[lastByte.length - 1] ^= 0xff;
  for (const changed of [Buffer.alloc(1024, 0x2b), lastByte, original.subarray(0, -1), Buffer.concat([original, Buffer.from([0])])]) {
    assert.throws(() => assertSnapshotBytesV112(original, changed, 'Frozen inventory changed'), error => {
      assert.equal(error.code, 'ERR_ASSERTION');
      assert.ok(error.message.startsWith('Frozen inventory changed;'));
      assert.ok(error.message.length < 300, 'Failure output must not grow with the inventory');
      assert.ok(error.message.includes(`expected ${original.length} bytes sha256=${createHash('sha256').update(original).digest('hex')}`));
      assert.ok(error.message.includes(`current ${changed.length} bytes sha256=${createHash('sha256').update(changed).digest('hex')}`));
      assert.ok(!error.message.includes('Buffer('));
      return true;
    });
  }
});

test('streamed fingerprints preserve exact legacy bytes, hashes, schema and caller order', async t => {
  const root = await temporaryRoot(t);
  const data = [
    ['empty.bin', Buffer.alloc(0)],
    ['text.txt', Buffer.from('Chasseur yautja · mémoire 🦷\r\n')],
    ['binary.bin', Buffer.from(Array.from({length: 256}, (_, i) => i))],
    ['many-blocks.bin', Buffer.alloc(RUNTIME_FINGERPRINT_CHUNK_BYTES_V112 * 3 + 17, 0xa7)],
  ];
  for (const [file, bytes] of data) await fs.writeFile(path.join(root, file), bytes);
  const expected = data.map(([file, bytes]) => ({
    path: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
  }));
  const actual = await Promise.all(data.map(([file]) => fingerprintV112(root, file)));
  assert.equal(JSON.stringify(actual), JSON.stringify(expected));
  await assert.rejects(fingerprintV112(root, '../outside.bin'), /AssertionError/);
});

test('concurrent inventory hashing bounds real open handles and read buffers without whole-file reads', async t => {
  const root = await temporaryRoot(t);
  const files = Array.from({length: 17}, (_, i) => `input-${i}.bin`);
  const bytes = Buffer.alloc(RUNTIME_FINGERPRINT_CHUNK_BYTES_V112 * 2 + 7, 0x3c);
  for (const file of files) await fs.writeFile(path.join(root, file), bytes);
  const open = fs.open.bind(fs);
  let active = 0, peak = 0, largestBuffer = 0, readCalls = 0;
  t.mock.method(fs, 'readFile', () => { throw new Error('Whole-file reads are forbidden while hashing'); });
  t.mock.method(fs, 'open', async (...args) => {
    const handle = await open(...args), read = handle.read.bind(handle), close = handle.close.bind(handle);
    active += 1; peak = Math.max(peak, active);
    handle.read = async (buffer, ...rest) => {
      largestBuffer = Math.max(largestBuffer, buffer.length); readCalls += 1;
      return read(buffer, ...rest);
    };
    handle.close = async () => { try { await close(); } finally { active -= 1; } };
    return handle;
  });
  const rows = await Promise.all(files.map(file => fingerprintV112(root, file)));
  assert.equal(active, 0);
  assert.ok(peak > 1 && peak <= RUNTIME_FINGERPRINT_CONCURRENCY_V112, `Open handles peaked at ${peak}`);
  assert.equal(RUNTIME_FINGERPRINT_CONCURRENCY_V112, 4);
  assert.equal(largestBuffer, 256 * 1024);
  assert.ok(readCalls >= files.length * 4, 'Three data blocks and EOF must all be read');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  assert.deepEqual(rows, files.map(file => ({path: file, bytes: bytes.length, sha256})));
});

test('missing inputs and close failures propagate while queued fingerprints still finish', {timeout: 5000}, async t => {
  const root = await temporaryRoot(t);
  await fs.writeFile(path.join(root, 'valid.bin'), 'unchanged native bytes');
  const open = fs.open.bind(fs);
  let closeFailure = true, active = 0;
  t.mock.method(fs, 'open', async (...args) => {
    const handle = await open(...args), close = handle.close.bind(handle);
    active += 1;
    handle.close = async () => {
      try { await close(); } finally { active -= 1; }
      if (closeFailure) { closeFailure = false; throw new Error('Observed close failure'); }
    };
    return handle;
  });
  const results = await Promise.allSettled([
    fingerprintV112(root, 'missing.bin'),
    ...Array.from({length: 12}, () => fingerprintV112(root, 'valid.bin')),
  ]);
  assert.equal(results[0].status, 'rejected');
  assert.equal(results[0].reason.code, 'ENOENT');
  const rejected = results.slice(1).filter(result => result.status === 'rejected');
  assert.equal(rejected.length, 1);
  assert.match(rejected[0].reason.message, /Observed close failure/);
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 11);
  assert.equal(active, 0);
});

test('native pins and V113 source boundaries still reject changed, truncated and symlinked inputs', async t => {
  const root = await temporaryRoot(t);
  const asset = 'public/game/sprites/v112/source.bin', provenance = 'art-source/v112/receipt.json';
  for (const file of [asset, provenance]) await fs.mkdir(path.dirname(path.join(root, file)), {recursive: true});
  const original = Buffer.from('unaltered native source');
  await fs.writeFile(path.join(root, asset), original);
  await fs.writeFile(path.join(root, provenance), '{}');
  const inventory = {release: 'V112', schemaVersion: 1, runtimeAssets: [],
    assets: [await fingerprintV112(root, asset)], provenance: [await fingerprintV112(root, provenance)]};
  assert.equal((await verifyNativeInputsV112(root, [], inventory)).length, 2);
  const changed = Buffer.from(original); changed[2] ^= 0xff;
  await fs.writeFile(path.join(root, asset), changed);
  await assert.rejects(verifyNativeInputsV112(root, [], inventory), /Declared native bytes changed/);
  await fs.writeFile(path.join(root, asset), original.subarray(0, -1));
  await assert.rejects(verifyNativeInputsV112(root, [], inventory), /Declared native bytes changed/);
  await fs.mkdir(path.join(root, 'scripts'));
  await fs.writeFile(path.join(root, 'scripts/source.mjs'), 'export const value=1;');
  await fs.symlink(path.join(root, 'scripts/source.mjs'), path.join(root, 'scripts/link.mjs'));
  await assert.rejects(collectRecipeInputsV113(root, ['scripts/link.mjs']), /regular files/);
  await assert.rejects(collectRecipeInputsV113(root, ['../outside.mjs']), /Unsafe recipe source/);
});
