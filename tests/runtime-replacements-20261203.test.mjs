import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const gitBytes = args => execFileSync('git', args, {cwd: root, maxBuffer: 8 * 1024 * 1024});
const git = args => gitBytes(args).toString('utf8').trim();
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const blob = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const declarationPath = 'production/RUNTIME_REPLACEMENTS_20261203.json';
const rawDeclaration = await fs.readFile(path.join(root, declarationPath));
const declaration = JSON.parse(rawDeclaration);
const sourceRaw = await fs.readFile(path.join(root, declaration.manifest.path));
const source = JSON.parse(sourceRaw);
const historicalRaw = gitBytes(['show', declaration.historicalMain + ':' + declaration.inventoryPath]);
const historical = JSON.parse(historicalRaw);
const sourceRows = new Map(source.files.map(row => [row.path, row]));
const historicalRows = new Map(historical.entries.map(row => [row.path, row]));

test('current admission has one immutable origin and exactly the four changed historical public paths', () => {
  assert.equal(declaration.schema, 'yautja.bible-runtime-replacements.v1');
  assert.equal(blob(rawDeclaration), '651b98ec0048a88aaaf49fad9407eadd1c5c2d06');
  assert.equal(git(['rev-parse', 'HEAD:' + declarationPath]), blob(rawDeclaration));
  assert.equal(declaration.historicalMain, '843c3e21a7a7f4f7e23facdeff85818a2e623f84');
  assert.equal(blob(historicalRaw), '398edafcc7e9e059fd9d60ec981e7c33a619a3d8');
  assert.equal(declaration.historicalInventoryGitBlob, blob(historicalRaw));
  assert.equal(blob(sourceRaw), declaration.manifest.gitBlob);
  assert.equal(declaration.manifest.gitBlob, '016223d100dd0e9e7194a01764ded00841ad07ec');
  assert.equal(declaration.manifest.sourceCommit, source.sourceCommit);
  assert.equal(source.sourceCommit, '5048a684368fd3f233650124ef5e9bfe50fd3f1e');
  assert.equal(git(['rev-parse', source.sourceCommit + ':app']), declaration.manifest.sourceAppTree);
  assert.deepEqual(declaration.replacements.map(row => row.path).sort(), [
    'public/game/prologue/v47/youngling-player-left.png', 'public/game/prologue/v47/youngling-player-right.png',
    'public/game/prologue/v47/youngling-rival-left.png', 'public/game/prologue/v47/youngling-rival-right.png',
  ]);
  assert.equal(historicalRows.size, historical.files);
  assert.equal(historical.entries.filter(row => row.path.startsWith('public/')).length, 837);
  assert.equal(historicalRows.has(declaration.inventoryPath), false, 'The output inventory is not its own input');
});

for (const row of declaration.replacements) {
  test(row.path + ': exact historical, immutable source and current mounted bytes remain distinct', async () => {
    const old = gitBytes(['show', declaration.historicalMain + ':' + row.path]);
    assert.deepEqual({bytes: old.length, sha256: sha256(old), gitBlob: blob(old)}, row.previous);
    const oldInventory = historicalRows.get(row.path);
    assert.deepEqual({path: row.path, bytes: old.length, sha256: sha256(old)}, oldInventory);
    const original = gitBytes(['show', source.sourceCommit + ':' + row.path]);
    assert.deepEqual({bytes: original.length, sha256: sha256(original), gitBlob: blob(original)}, row.current);
    const declaredSource = sourceRows.get(row.path);
    assert.equal(declaredSource.gitBlob, row.current.gitBlob);
    assert.equal(declaredSource.previousGitBlob, row.previous.gitBlob);
    assert.equal(declaredSource.bytes, row.current.bytes);
    assert.equal(declaredSource.mode, '100644');
    assert.equal(git(['rev-parse', 'HEAD:' + row.path]), row.current.gitBlob);
    const absolute = path.join(root, row.path), stat = await fs.lstat(absolute);
    assert(stat.isFile() && !stat.isSymbolicLink());
    assert.equal(await fs.realpath(absolute), absolute);
    const mounted = await fs.readFile(absolute);
    assert(mounted.equals(original), 'The current resource is the original source object, without substitution');
    assert.deepEqual({bytes: mounted.length, sha256: sha256(mounted), gitBlob: blob(mounted)}, row.current);
    assert.notEqual(row.previous.gitBlob, row.current.gitBlob);
    assert.notEqual(row.previous.sha256, row.current.sha256);
    assert(!mounted.equals(old), 'Historical input bytes must never masquerade as the current resource');
  });
}
