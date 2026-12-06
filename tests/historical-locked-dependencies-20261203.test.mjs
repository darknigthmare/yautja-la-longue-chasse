/** Real npm-ci on tiny local Git fixtures; production R7/V113 replay is separate. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createHistoricalLockedDependencyInstaller20261203} from '../scripts/lib/historical-locked-dependencies-20261203.mjs';

const blob = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
let sequence = 0;
async function fixture(t, {brokenPackage = false} = {}) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'historical-dependency-unit-'));
  t.after(() => fs.rm(base, {recursive: true, force: true}));
  const repository = path.join(base, 'repository'); await fs.mkdir(repository);
  const name = 'historical-empty-proof-' + (++sequence);
  const pkg = {name, version: '1.0.0', private: true};
  const lock = {name, version: '1.0.0', lockfileVersion: 3, requires: true, packages: {'': {name, version: '1.0.0'}}};
  const bytes = [Buffer.from(brokenPackage ? '{ "name": ' : JSON.stringify(pkg, null, 2) + '\n'), Buffer.from(JSON.stringify(lock, null, 2) + '\n')];
  for (const [i, file] of ['package.json', 'package-lock.json'].entries()) await fs.writeFile(path.join(repository, file), bytes[i]);
  const git = args => execFileSync('git', ['-C', repository, ...args], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
  git(['init', '--quiet']); git(['add', 'package.json', 'package-lock.json']);
  git(['-c', 'user.name=Historical unit fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'Pinned fixture']);
  const source = git(['rev-parse', 'HEAD']);
  await fs.writeFile(path.join(repository, 'fixture-marker.txt'), 'A separate source with the same package pair\n'); git(['add', 'fixture-marker.txt']);
  git(['-c', 'user.name=Historical unit fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'Same dependency identity']);
  const second = git(['rev-parse', 'HEAD']);
  await fs.mkdir(path.join(repository, 'node_modules'));
  await fs.writeFile(path.join(repository, 'node_modules/current-sentinel.txt'), 'This is not a historical installation.');
  const evidenceDirectory = path.resolve('outputs/qa-historical-locked-dependencies-20261203/unit', name);
  const options = {packageBlob: blob(bytes[0]), lockBlob: blob(bytes[1]), sourceCommits: [source, second], evidenceDirectory, timeout: 60000};
  return {base, repository, bytes, source, second, options, evidenceDirectory};
}

test('real npm-ci installs privately and identical pinned sources share only their verified content cache', {timeout: 120000}, async t => {
  const f = await fixture(t);
  const first = createHistoricalLockedDependencyInstaller20261203({...f.options, sourceCommits: [f.source]});
  const handle = await first.prepare({sourceRoot: f.repository, sourceCommit: f.source});
  const checked = await first.verify(handle);
  assert.equal(checked.receipt.status, 'PASS'); assert.equal(checked.receipt.exitCode, 0);
  assert.deepEqual(checked.receipt.command.slice(1), ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--include=dev']);
  assert.notEqual(checked.root, f.repository);
  assert.notEqual(await fs.realpath(checked.nodeModules), await fs.realpath(path.join(f.repository, 'node_modules')));
  const second = createHistoricalLockedDependencyInstaller20261203({...f.options, sourceCommits: [f.second]});
  const other = await second.prepare({sourceRoot: f.repository, sourceCommit: f.second});
  assert.equal(other.root, handle.root); assert.equal(other.key, handle.key);
  assert.equal((await second.verify(other)).receipt.startedAt, checked.receipt.startedAt, 'The same pair reuses its one actual installation');
  await assert.rejects(second.verify(handle), /Unrecognized historical dependency installation/);
  await assert.rejects(first.verify({...handle}), /Unrecognized historical dependency installation/);
  for (const [i, file] of ['package.json', 'package-lock.json'].entries()) assert((await fs.readFile(path.join(f.repository, file))).equals(f.bytes[i]));
  assert.equal(await fs.readFile(path.join(f.repository, 'node_modules/current-sentinel.txt'), 'utf8'), 'This is not a historical installation.');
  process.stdout.write(JSON.stringify({scenario: 'real empty-lock npm-ci', status: checked.receipt.status, private: true, sourcesVerified: 2, productionReplay: false}) + '\n');
});

test('cache reuse refuses changed source pins, a substituted module directory and a modified install receipt', {timeout: 120000}, async t => {
  const f = await fixture(t), installer = createHistoricalLockedDependencyInstaller20261203(f.options);
  const handle = await installer.prepare({sourceRoot: f.repository, sourceCommit: f.source});
  const installed = await installer.verify(handle), lock = path.join(f.repository, 'package-lock.json');
  try {
    await fs.appendFile(lock, '\n');
    await assert.rejects(installer.prepare({sourceRoot: f.repository, sourceCommit: f.source}), /lock bytes changed/);
    await assert.rejects(installer.verify(handle), /lock bytes changed/);
  } finally {await fs.writeFile(lock, f.bytes[1]);}
  const moved = path.join(installed.root, 'original-node-modules');
  await fs.rename(installed.nodeModules, moved);
  try {
    await fs.symlink(path.join(f.repository, 'node_modules'), installed.nodeModules, 'dir');
    await assert.rejects(installer.verify(handle), /private and regular|traverses a symlink/);
  } finally {await fs.unlink(installed.nodeModules); await fs.rename(moved, installed.nodeModules);}
  const receiptPath = path.join(installed.root, 'installation.json'), receipt = await fs.readFile(receiptPath);
  try {
    await fs.chmod(receiptPath, 0o644); await fs.appendFile(receiptPath, '\n');
    await assert.rejects(installer.verify(handle), /installation receipt changed/);
  } finally {await fs.writeFile(receiptPath, receipt); await fs.chmod(receiptPath, 0o444);}
  await installer.verify(handle);
});

test('unreviewed commits and inherited Git overrides fail before any private install or evidence write', async t => {
  const f = await fixture(t), installer = createHistoricalLockedDependencyInstaller20261203(f.options);
  await assert.rejects(installer.prepare({sourceRoot: f.repository, sourceCommit: '0'.repeat(40)}), /Unreviewed historical dependency source commit/);
  const previous = process.env.GIT_DIR;
  try {
    process.env.GIT_DIR = path.join(f.base, 'unrelated.git');
    await assert.rejects(installer.prepare({sourceRoot: f.repository, sourceCommit: f.source}), /Historical Git isolation refuses external path overrides/);
  } finally {if (previous === undefined) delete process.env.GIT_DIR; else process.env.GIT_DIR = previous;}
  await assert.rejects(fs.stat(f.evidenceDirectory), {code: 'ENOENT'});
  assert((await fs.readFile(path.join(f.repository, 'package-lock.json'))).equals(f.bytes[1]));
});

test('failed real npm-ci keeps its complete diagnostic logs and cannot become a reusable installation', {timeout: 120000}, async t => {
  const f = await fixture(t, {brokenPackage: true}), installer = createHistoricalLockedDependencyInstaller20261203(f.options);
  {
    for (let attempt = 0; attempt < 2; attempt++) {
      let failure;
      try {await installer.prepare({sourceRoot: f.repository, sourceCommit: f.source});}
      catch (error) {failure = error;}
      assert(failure, 'The deliberately malformed package cannot install');
      assert.match(failure.message, /Historical npm-ci failed/);
      const receipt = JSON.parse(await fs.readFile(failure.receiptPath, 'utf8'));
      assert.equal(receipt.status, 'FAIL'); assert.notEqual(receipt.exitCode, 0);
      assert.equal(await fs.readFile(path.join(path.dirname(failure.receiptPath), receipt.stdout), 'utf8'), failure.stdout);
      assert.equal(await fs.readFile(path.join(path.dirname(failure.receiptPath), receipt.stderr), 'utf8'), failure.stderr);
      assert(failure.stderr.length > 0);
    }
    const keyDirectories = await fs.readdir(f.evidenceDirectory);
    assert.equal(keyDirectories.length, 1);
    assert.equal((await fs.readdir(path.join(f.evidenceDirectory, keyDirectories[0]))).length, 2, 'A failed install is retried in a fresh private directory');
  }
  assert((await fs.readFile(path.join(f.repository, 'package-lock.json'))).equals(f.bytes[1]));
});

test('command capture preserves both complete streams from a real failed child without Node inspection truncation', {timeout: 120000}, async t => {
  const f = await fixture(t), installer = createHistoricalLockedDependencyInstaller20261203(f.options);
  const handle = await installer.prepare({sourceRoot: f.repository, sourceCommit: f.source});
  const code = 'process.stdout.write("OUT".repeat(9000)+"END-OUT");process.stderr.write("ERR".repeat(9000)+"END-ERR");process.exitCode=7';
  const args = ['-e', code]; let failed;
  try {execFileSync(process.execPath, args, {encoding: 'utf8', maxBuffer: 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe']});}
  catch (error) {failed = error;}
  assert.equal(failed.status, 7);
  const receiptPath = await installer.recordCommand(handle, {args, stdout: failed.stdout, stderr: failed.stderr, exitCode: failed.status, signal: failed.signal});
  const receipt = JSON.parse(await fs.readFile(receiptPath, 'utf8'));
  assert.equal(receipt.exitCode, 7);
  const stdout = await fs.readFile(path.join(path.dirname(receiptPath), receipt.stdout), 'utf8');
  const stderr = await fs.readFile(path.join(path.dirname(receiptPath), receipt.stderr), 'utf8');
  assert.equal(stdout, failed.stdout); assert.equal(stderr, failed.stderr);
  assert(stdout.length > 27000 && stdout.endsWith('END-OUT'));
  assert(stderr.length > 27000 && stderr.endsWith('END-ERR'));
});
