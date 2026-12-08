import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {RUNTIME_AUDIO_ADMISSION_20261208 as audioAdmission, verifyRuntimeAudioAdmission20261208} from '../scripts/lib/runtime-audio-admission-20261208.mjs';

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

test('historical youngling admission retains one immutable origin and exactly four declared public paths', () => {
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

const historicalAudioBytes = gitBytes(['show', declaration.historicalMain + ':' + audioAdmission.path]);
const currentAudioBytes = gitBytes(['show', audioAdmission.sourceCommit + ':' + audioAdmission.path]);
const audioInput = {
  historicalPin: historicalRows.get(audioAdmission.path), historicalBytes: historicalAudioBytes,
  currentBytes: currentAudioBytes, headGitBlob: git(['rev-parse', 'HEAD:' + audioAdmission.path]),
};

test('current audio admission preserves the immutable historical pin and exact source revision', async () => {
  assert.equal(audioAdmission.historicalCommit, declaration.historicalMain);
  assert.deepEqual(git(['cat-file', '-p', audioAdmission.sourceCommit]).split('\n').filter(line => line.startsWith('parent ')),
    ['parent ' + audioAdmission.sourceParent]);
  assert.equal(git(['rev-parse', audioAdmission.sourceParent + ':' + audioAdmission.path]), audioAdmission.previous.gitBlob);
  assert.equal(git(['rev-parse', audioAdmission.sourceCommit + ':' + audioAdmission.path]), audioAdmission.current.gitBlob);
  const mounted = await fs.readFile(path.join(root, audioAdmission.path));
  assert(mounted.equals(currentAudioBytes));
  const receipt = verifyRuntimeAudioAdmission20261208({...audioInput, currentBytes: mounted});
  assert.deepEqual(receipt.historical, {...audioAdmission.previous, sourceCommit: declaration.historicalMain});
  assert.deepEqual(receipt.current, {...audioAdmission.current, sourceCommit: audioAdmission.sourceCommit});
  assert.equal(receipt.change.preservedSlots, 56);
  assert.equal(receipt.change.recordedSourcesUnchanged, true);
  assert.deepEqual(receipt.change.addedSlot, {
    id: 'homeworld-city', category: 'ambience', folder: 'ambience/homeworld-city', sources: [], fallback: 'procedural',
  });
});

test('the original audio producer reproduces the admitted current bytes without writing any assets', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-audio-origin-'));
  t.after(() => fs.rm(directory, {recursive: true, force: true}));
  const scriptBytes = gitBytes(['show', audioAdmission.sourceCommit + ':' + audioAdmission.producer.script]);
  const soundBytes = gitBytes(['show', audioAdmission.sourceCommit + ':' + audioAdmission.producer.source]);
  assert.equal(blob(scriptBytes), audioAdmission.producer.scriptGitBlob);
  assert.equal(blob(soundBytes), audioAdmission.producer.sourceGitBlob);
  const script = path.join(directory, 'scripts/build-audio-manifest.mjs');
  const sound = path.join(directory, 'app/game/sound.ts');
  await fs.mkdir(path.dirname(script), {recursive: true});
  await fs.mkdir(path.dirname(sound), {recursive: true});
  await fs.writeFile(script, scriptBytes);
  await fs.writeFile(sound, soundBytes);
  const producer = await import(pathToFileURL(script).href);
  const slots = await producer.expectedAudioSlots(sound);
  const result = await producer.buildAudioManifest({root: path.join(root, 'public/audio'), slots, write: false});
  assert.deepEqual(result.ignored, []);
  assert.equal(result.changed, false);
  assert.equal(JSON.stringify(result.manifest, null, 2) + '\n', currentAudioBytes.toString('utf8'));
});

test('current audio rejects changed size, same-size corruption, historical substitution and wrong HEAD', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-audio-corrupt-'));
  t.after(() => fs.rm(directory, {recursive: true, force: true}));
  const file = path.join(directory, 'manifest.json');
  const altered = Buffer.from(currentAudioBytes);
  altered[altered.indexOf('homeworld-city')] = 'H'.charCodeAt(0);
  assert.equal(altered.length, currentAudioBytes.length);
  await fs.writeFile(file, altered);
  const reread = await fs.readFile(file);
  assert.throws(() => verifyRuntimeAudioAdmission20261208({...audioInput, currentBytes: reread}), /Current audio manifest SHA256 changed/);
  assert.throws(() => verifyRuntimeAudioAdmission20261208({...audioInput, currentBytes: currentAudioBytes.subarray(1)}), /Current audio manifest size changed/);
  assert.throws(() => verifyRuntimeAudioAdmission20261208({...audioInput, currentBytes: historicalAudioBytes}), /Current audio manifest size changed/);
  assert.throws(() => verifyRuntimeAudioAdmission20261208({...audioInput, headGitBlob: audioAdmission.previous.gitBlob}), /HEAD must preserve/);
});

test('current audio admission cannot bless a rewritten historical receipt or corrupted original blob', () => {
  const historicalBytes = Buffer.from(historicalAudioBytes);
  historicalBytes[10] ^= 1;
  assert.throws(() => verifyRuntimeAudioAdmission20261208({...audioInput, historicalBytes}), /Historical audio manifest SHA256 changed/);
  assert.throws(() => verifyRuntimeAudioAdmission20261208({...audioInput, historicalBytes: historicalAudioBytes.subarray(1)}), /Historical audio manifest size changed/);
  assert.throws(() => verifyRuntimeAudioAdmission20261208({...audioInput, historicalPin: {
    path: audioAdmission.path, bytes: audioAdmission.current.bytes, sha256: audioAdmission.current.sha256,
  }}), /original audio inventory pin must stay unchanged/);
});

test('all 837 historical public paths admit exactly four original PNG replacements and one audio revision', () => {
  const tree = commit => new Map(git(['ls-tree', '-r', '-z', commit]).split('\0').filter(Boolean).map(row => {
    const [metadata, file] = row.split('\t');
    return [file, metadata.split(' ')[2]];
  }));
  const old = tree(declaration.historicalMain), current = tree('HEAD');
  const changed = [...historicalRows.keys()].filter(file => file.startsWith('public/') && old.get(file) !== current.get(file));
  assert.deepEqual(changed.sort(), [audioAdmission.path, ...declaration.replacements.map(row => row.path)].sort());
  assert.equal(837 - changed.length, 832);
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
