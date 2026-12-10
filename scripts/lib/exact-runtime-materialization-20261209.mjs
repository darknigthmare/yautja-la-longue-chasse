import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {CURRENT_RUNTIME_INVENTORY_20261208} from './runtime-candidate-receipt-20261208.mjs';

const declarationPath = 'scripts/runtime-v113-inputs.json';
const local = file => typeof file === 'string' && /^[A-Za-z0-9._/-]+$/.test(file) &&
  !path.isAbsolute(file) && file.split('/').every(part => part && part !== '.' && part !== '..');
const sha = raw => createHash('sha256').update(raw).digest('hex');
const blob = raw => createHash('sha1').update('blob ' + raw.length + '\0').update(raw).digest('hex');
const git = (root, args) => execFileSync('git', args, {cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024}).trim();
const regular = entry => entry?.type === 'blob' && ['100644', '100755'].includes(entry.mode);
function treeAt(root, sourceCommit) {
  assert.match(sourceCommit, /^[a-f0-9]{40}$/);
  assert.equal(git(root, ['rev-parse', 'HEAD']), sourceCommit, 'Materialization must use the exact checkout HEAD.');
  return new Map(git(root, ['ls-tree', '-r', '-z', '--full-tree', sourceCommit]).split('\0').filter(Boolean).map(line => {
    const at = line.indexOf('\t'), [mode, type, id] = line.slice(0, at).split(' ');
    return [line.slice(at + 1), {mode, type, id}];
  }));
}

/** Read the declaration from HEAD; modified working JSON cannot extend its scope. */
export function declaredRuntimeSourceInputs({root, sourceCommit}) {
  const entry = treeAt(root, sourceCommit).get(declarationPath);
  assert.ok(regular(entry), 'Missing regular HEAD blob: ' + declarationPath);
  const raw = execFileSync('git', ['cat-file', 'blob', entry.id], {cwd: root, maxBuffer: 16 * 1024 * 1024});
  assert.equal(blob(raw), entry.id, 'The declaration must match its exact HEAD blob.');
  const declaration = JSON.parse(raw);
  assert.equal(declaration.schemaVersion, 1);
  assert.equal(declaration.release, 'V113');
  assert.ok(Array.isArray(declaration.sourceInputs) && declaration.sourceInputs.length > 0 &&
    declaration.sourceInputs.every(local), 'The current declaration must contain explicit local source inputs.');
  assert.equal(new Set(declaration.sourceInputs).size, declaration.sourceInputs.length, 'Declared source inputs must be unique.');
  const admissionDirectory = path.posix.dirname(CURRENT_RUNTIME_INVENTORY_20261208) + '/';
  assert.ok(declaration.sourceInputs.every(file => !file.startsWith(admissionDirectory)),
    'Candidate materialization must not create its own admission.');
  return [...new Set([declarationPath, ...declaration.sourceInputs])].sort();
}

/** Hydrate only explicit regular HEAD blobs, retaining the existing byte and public-pin checks. */
export async function materializeExactGitInputs({root, sourceCommit, files, immutable = new Map(), scope}) {
  const ordered = [...new Set(files)].sort();
  assert.ok(ordered.length > 0 && ordered.every(local), 'Only explicit local Git paths may be materialized.');
  assert.equal(git(root, ['config', '--bool', '--default', 'false', '--get', 'core.sparseCheckoutCone']), 'false');
  const tree = treeAt(root, sourceCommit);
  for (const file of ordered) assert.ok(regular(tree.get(file)), 'Missing regular HEAD blob: ' + file);
  execFileSync('git', ['sparse-checkout', 'add', '--stdin'], {
    cwd: root, input: ordered.map(file => '/' + file).join('\n') + '\n',
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  const rows = [];
  for (const file of ordered) {
    const absolute = path.join(root, file), info = await fs.lstat(absolute);
    assert.ok(info.isFile() && !info.isSymbolicLink(), file);
    assert.equal(await fs.realpath(absolute), absolute, 'Materialized input traverses a symlink: ' + file);
    const raw = await fs.readFile(absolute), fingerprint = {path: file, bytes: raw.length, sha256: sha(raw), gitBlob: blob(raw)};
    assert.equal(fingerprint.gitBlob, tree.get(file).id, 'Working bytes differ from exact checkout: ' + file);
    const pin = immutable.get(file);
    if (pin) {
      assert.equal(fingerprint.bytes, pin.bytes, 'Published public input size changed: ' + file);
      assert.equal(fingerprint.sha256, pin.sha256, 'Published public input changed: ' + file);
    }
    rows.push(fingerprint);
  }
  assert.equal(git(root, ['rev-parse', 'HEAD']), sourceCommit, 'Materialization must retain the exact checkout HEAD.');
  return {schemaVersion: 1, sourceCommit, scope, files: rows.length,
    bytes: rows.reduce((sum, row) => sum + row.bytes, 0), substituteAssets: false,
    immutablePublicPinsVerified: immutable.size, humanArtReview: false, entries: rows};
}
