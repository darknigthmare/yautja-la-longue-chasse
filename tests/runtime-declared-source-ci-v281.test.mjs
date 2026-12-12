import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';
import {lstat, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const script = 'scripts/materialize-current-source-inputs-v281.mjs';
const declaration = 'scripts/runtime-v113-inputs.json';
const current = 'docs/qa/current-integration-20261208/runtime-inputs.json';
const historical = 'docs/qa/current-integration-20261103/runtime-inputs.json';
const newArt = 'production/phg-mimicry-arsenal-20261210/v280/art/compiled-revisions.json';
const nativeArt = 'public/assets/produced-arsenal/crossbolt-fixture.png';
const unrelated = 'production/unrelated/never-requested.json';
const output = 'outputs/runtime-inputs-fixture/materialization.json';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'runtime-source-v281-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const git = (args, options = {}) => execFileSync('git', args, {cwd: directory, encoding: 'utf8', ...options}).trim();
  const put = async (file, bytes) => {
    await mkdir(path.dirname(path.join(directory, file)), {recursive: true});
    await writeFile(path.join(directory, file), bytes);
  };
  const oldInventory = JSON.stringify({files: 1, bytes: 1,
    entries: [{path: 'app/old.ts', bytes: 1, sha256: sha('x')}]}) + '\n';
  const newArtBytes = '{"source":"V280 fixture absent from the previous inventory"}\n';
  const nativeBytes = Buffer.from([137, 80, 78, 71, 0, 7, 255]);
  git(['init', '--quiet']);
  git(['config', 'user.name', 'Runtime source fixture']);
  git(['config', 'user.email', 'fixture@example.invalid']);
  await put('app/old.ts', 'x');
  await put(historical, oldInventory);
  await put(current, oldInventory);
  await put(newArt, newArtBytes);
  await put(nativeArt, nativeBytes);
  await put(unrelated, '{"retained":true}\n');
  await put(declaration, JSON.stringify({schemaVersion: 1, release: 'V113',
    sourceInputs: ['app/old.ts', newArt, nativeArt]}) + '\n');
  git(['add', '.']);
  git(['commit', '--quiet', '-m', 'Current declaration with a retained previous inventory']);
  const sourceCommit = git(['rev-parse', 'HEAD']);
  git(['sparse-checkout', 'init', '--no-cone']);
  git(['sparse-checkout', 'set', '--stdin'], {input: '/app/\n/scripts/\n/docs/\n'});
  const run = (target = output) => spawnSync(process.execPath, [path.join(root, script), target],
    {cwd: directory, encoding: 'utf8'});
  return {directory, git, put, run, sourceCommit, oldInventory, newArtBytes, nativeBytes};
}

test('the CI command hydrates newly declared files and native bytes while preserving both admitted inventories', async t => {
  const f = await fixture(t);
  await assert.rejects(lstat(path.join(f.directory, newArt)), {code: 'ENOENT'});
  const result = f.run();
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(await readFile(path.join(f.directory, output), 'utf8'));
  assert.equal(report.sourceCommit, f.sourceCommit);
  assert.equal(report.substituteAssets, false);
  assert.equal(report.humanArtReview, false);
  assert.deepEqual(report.entries.map(row => row.path), ['app/old.ts', declaration, newArt, nativeArt].sort());
  for (const row of report.entries) {
    const bytes = await readFile(path.join(f.directory, row.path));
    assert.equal(row.sha256, sha(bytes));
    assert.equal(row.bytes, bytes.length);
    assert.equal(row.gitBlob, f.git(['rev-parse', f.sourceCommit + ':' + row.path]));
  }
  assert.equal(await readFile(path.join(f.directory, newArt), 'utf8'), f.newArtBytes);
  assert.deepEqual(await readFile(path.join(f.directory, nativeArt)), f.nativeBytes);
  for (const file of [current, historical]) assert.equal(await readFile(path.join(f.directory, file), 'utf8'), f.oldInventory);
  await assert.rejects(lstat(path.join(f.directory, unrelated)), {code: 'ENOENT'});
  assert.equal(f.git(['status', '--porcelain', '--untracked-files=no']), '');
});

test('a tampered working declaration cannot extend checkout scope or receive a successful receipt', async t => {
  const f = await fixture(t);
  await f.put(declaration, JSON.stringify({schemaVersion: 1, release: 'V113', sourceInputs: [unrelated]}));
  const result = f.run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Working bytes differ from exact checkout: scripts\/runtime-v113-inputs.json/);
  await assert.rejects(lstat(path.join(f.directory, unrelated)), {code: 'ENOENT'});
  await assert.rejects(lstat(path.join(f.directory, output)), {code: 'ENOENT'});
});

test('changed native bytes and attempts to write an admission path are rejected', async t => {
  const f = await fixture(t);
  f.git(['sparse-checkout', 'add', '--stdin'], {input: '/' + nativeArt + '\n'});
  await f.put(nativeArt, Buffer.from('not the tracked asset'));
  const result = f.run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Working bytes differ from exact checkout: public\/assets/);
  await assert.rejects(lstat(path.join(f.directory, output)), {code: 'ENOENT'});
  for (const target of [current, 'outputs/../' + current, '/tmp/runtime-source-test.json']) {
    const rejected = f.run(target);
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /Usage: materialize-current-source-inputs/);
  }
  assert.equal(await readFile(path.join(f.directory, current), 'utf8'), f.oldInventory);
});

test('every affected snapshot workflow hydrates current declarations and keeps the required inventory comparison', async () => {
  for (const file of ['ship-interior-25d.yml', 'pod-systems.yml', 'clan-quest-dialogue.yml', 'audit-v94.yml']) {
    const workflow = await readFile(path.join(root, '.github/workflows', file), 'utf8');
    const hydration = workflow.indexOf('node ' + script + ' outputs/');
    const snapshot = workflow.indexOf('node scripts/snapshot-runtime-v113.mjs --check ' + current);
    assert.ok(hydration >= 0 && snapshot > hydration, file + ': current declared inputs must exist before comparison');
    assert.match(workflow.slice(hydration, snapshot), /node scripts\/materialize-current-prop-catalogue-20261203.mjs/);
    assert.ok(workflow.includes('node --test tests/runtime-declared-source-ci-v281.test.mjs'), file + ': execute the sparse regression');
  }
});
