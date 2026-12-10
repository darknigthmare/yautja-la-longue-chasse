/** Optional sparse-checkout reader for the existing runtime fingerprint tools.
 * Present files always win. Only an absent, skip-worktree regular blob from the
 * exact current HEAD may be read from Git. No file is written or fetched here. */
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { assertNoExternalGitPathOverrides, historicalGitEnvironment } from './historical-git.mjs';

const contexts = new AsyncLocalStorage();
const safe = file => typeof file === 'string' && file.length > 0 && !path.isAbsolute(file) &&
  !/[\0\\]/.test(file) && file.split('/').every(part => part && part !== '.' && part !== '..');
const git = (root, args) => execFileSync('git', ['-C', root, ...args], {
  env: historicalGitEnvironment(), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  timeout: 45000, stdio: ['ignore', 'pipe', 'pipe'],
});
const stateFor = root => {
  const state = contexts.getStore();
  return state?.root === path.resolve(root) ? state : null;
};

async function currentFile(root, file) {
  assert.ok(safe(file), 'Unsafe runtime input: ' + file);
  const absolute = path.resolve(root, file);
  try { return await fs.lstat(absolute); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  // A missing child of a symlink must never inherit the target's Git identity.
  let parent = path.dirname(absolute);
  for (;;) {
    try {
      assert.equal(await fs.realpath(parent), parent, 'Runtime input traverses a symlinked directory: ' + file);
      break;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      assert.notEqual(parent, path.resolve(root));
      parent = path.dirname(parent);
    }
  }
  return null;
}

export async function sparseGitRuntimeEntryV6(root, file) {
  const state = stateFor(root);
  if (!state || await currentFile(root, file)) return null;
  const entry = state.entries.get(file);
  if (!entry || !state.skipped.has(file)) return null;
  assert.ok(entry.type === 'blob' && ['100644', '100755'].includes(entry.mode),
    'Sparse runtime input must be a regular Git blob: ' + file);
  assert.equal(state.stages.get(file), entry.mode + ' ' + entry.oid + ' 0',
    'Sparse runtime input differs between the index and declared HEAD: ' + file);
  return entry;
}

async function blobFingerprint(state, entry, collect = false) {
  if (!collect && state.verified.has(entry.oid)) return state.verified.get(entry.oid);
  const work = (async () => {
    const child = spawn('git', ['-C', state.root, 'cat-file', '--batch'], {
      env: historicalGitEnvironment(), stdio: ['pipe', 'pipe', 'pipe'],
    });
    let failure = '', header = Buffer.alloc(0), size = null, consumed = 0, trailer = Buffer.alloc(0);
    const sha256 = createHash('sha256'); let oid; const chunks = [];
    child.stderr.on('data', chunk => { if (failure.length < 2048) failure += chunk.toString(); });
    const exit = new Promise((resolve, reject) => {
      child.once('error', reject); child.once('close', (code, signal) => resolve({code, signal}));
    });
    const timer = setTimeout(() => child.kill('SIGTERM'), 45000);
    child.stdin.end(entry.oid + '\n');
    try {
      for await (let chunk of child.stdout) {
        if (size === null) {
          header = Buffer.concat([header, chunk]);
          const newline = header.indexOf(10);
          assert.ok(header.length <= 2048 || newline >= 0, 'Invalid Git object header');
          if (newline < 0) continue;
          const fields = header.subarray(0, newline).toString('utf8').split(' ');
          assert.equal(fields[0], entry.oid, 'Git returned a different runtime object');
          assert.equal(fields[1], 'blob', 'The exact runtime blob is absent; fetch its declared OID before retrying');
          size = Number(fields[2]); assert.ok(Number.isSafeInteger(size) && size >= 0);
          if (collect) assert.ok(size <= 16 * 1024 * 1024, 'Text runtime input exceeds the bounded reader');
          oid = createHash('sha1').update('blob ' + size + '\0');
          chunk = header.subarray(newline + 1); header = Buffer.alloc(0);
        }
        const body = chunk.subarray(0, Math.max(0, size - consumed));
        if (body.length) { consumed += body.length; sha256.update(body); oid.update(body); if (collect) chunks.push(body); }
        if (body.length < chunk.length) trailer = Buffer.concat([trailer, chunk.subarray(body.length)]);
        assert.ok(trailer.length <= 1, 'Unexpected bytes after the exact Git blob');
      }
      const result = await exit;
      assert.equal(result.code, 0, 'Unable to read exact runtime Git object (' + (result.signal ?? result.code) + ')');
      assert.ok(size !== null && consumed === size, 'Truncated runtime Git object');
      assert.equal(trailer.toString(), '\n', 'Invalid Git object boundary');
      assert.equal(oid.digest('hex'), entry.oid, 'Runtime Git object bytes do not match their declared OID');
      return { bytes: size, sha256: sha256.digest('hex'), ...(collect ? { content: Buffer.concat(chunks) } : {}) };
    } catch (error) {
      child.kill('SIGTERM'); await exit.catch(() => {});
      // Do not include raw transport diagnostics, which can contain credentials.
      void failure; throw error;
    } finally { clearTimeout(timer); }
  })();
  if (!collect) state.verified.set(entry.oid, work);
  try { return await work; } catch (error) { state.verified.delete(entry.oid); throw error; }
}

export async function fingerprintSparseGitRuntimeV6(root, file) {
  const entry = await sparseGitRuntimeEntryV6(root, file);
  if (!entry) return null;
  const state = stateFor(root), result = await blobFingerprint(state, entry);
  const row = { path: file, bytes: result.bytes, sha256: result.sha256 };
  state.used.set(file, { ...row, gitBlob: entry.oid, mode: entry.mode });
  return row;
}

export async function readRuntimeInputV6(root, file, encoding = 'utf8') {
  const entry = await sparseGitRuntimeEntryV6(root, file);
  if (!entry) return fs.readFile(path.join(root, file), encoding);
  const state = stateFor(root), result = await blobFingerprint(state, entry, true);
  state.used.set(file, { path: file, bytes: result.bytes, sha256: result.sha256, gitBlob: entry.oid, mode: entry.mode });
  return encoding ? result.content.toString(encoding) : result.content;
}

export async function runtimeInputIsFileV6(root, file) {
  const current = await currentFile(root, file);
  return current ? current.isFile() : !!await sparseGitRuntimeEntryV6(root, file);
}

/** Complete the native-bank enumeration from the exact sparse index. A missing
 * non-sparse file is still absent and will fail its usual immutable byte pin. */
export function sparseRuntimePathsV6(root, directory) {
  const state = stateFor(root); if (!state) return [];
  return [...state.skipped].filter(file => file.startsWith(directory + '/') && state.entries.has(file));
}

export async function withSparseGitRuntimeV6({root, sourceCommit}, action) {
  assertNoExternalGitPathOverrides(); assert.match(sourceCommit, /^[a-f0-9]{40}$/);
  const canonicalRoot = await fs.realpath(root);
  assert.equal(path.resolve(root), canonicalRoot, 'Sparse runtime root must be canonical');
  assert.equal(git(root, ['rev-parse', 'HEAD']).trim(), sourceCommit, 'Sparse runtime reader requires the exact current HEAD');
  const index = git(root, ['ls-files', '-v', '-z']);
  const stages = git(root, ['ls-files', '--stage', '-z']);
  const indexed = new Map(stages.split('\0').filter(Boolean).map(line => {
    const at = line.indexOf('\t'); return [line.slice(at + 1), line.slice(0, at)];
  }));
  const skipped = new Set(index.split('\0').filter(line => line.startsWith('S ')).map(line => line.slice(2)));
  const entries = new Map(git(root, ['ls-tree', '-r', '-z', '--full-tree', sourceCommit]).split('\0').filter(Boolean).map(line => {
    const at = line.indexOf('\t'), [mode, type, oid] = line.slice(0, at).split(' '), file = line.slice(at + 1);
    assert.ok(safe(file)); return [file, { mode, type, oid }];
  }));
  const state = { root: canonicalRoot, entries, skipped, stages: indexed, verified: new Map(), used: new Map() };
  const value = await contexts.run(state, action);
  assert.equal(git(root, ['rev-parse', 'HEAD']).trim(), sourceCommit, 'HEAD changed during runtime fingerprinting');
  assert.equal(git(root, ['ls-files', '-v', '-z']), index, 'Sparse index changed during runtime fingerprinting');
  assert.equal(git(root, ['ls-files', '--stage', '-z']), stages, 'Sparse index content changed during runtime fingerprinting');
  const used = [...state.used.values()].sort((a, b) => a.path.localeCompare(b.path));
  return { value, gitRead: { sourceCommit, files: used.length, bytes: used.reduce((sum, row) => sum + row.bytes, 0),
    materializedFiles: 0, fetchedObjects: 0, entries: used } };
}
