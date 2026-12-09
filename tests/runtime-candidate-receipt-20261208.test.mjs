import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import {CURRENT_RUNTIME_INVENTORY_20261208, RUNTIME_CANDIDATE_LOG_LIMIT_BYTES,
  runtimeCandidateReceipt20261208, runtimeCandidateLog20261208} from '../scripts/lib/runtime-candidate-receipt-20261208.mjs';
import {collectRecipeInputsV113} from '../scripts/snapshot-runtime-v113.mjs';
import {declaredRuntimeSourceInputs, materializeExactGitInputs} from '../scripts/lib/exact-runtime-materialization-20261209.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const sha = raw => createHash('sha256').update(raw).digest('hex');
const metadata = {sourceCommit: '9c72129534e7ffa95962d8780eefa73124b8493f',
  officialGenerator: 'scripts/snapshot-runtime-v113.mjs', exitCode: 0,
  path: 'outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json'};
const encode = entries => Buffer.from(JSON.stringify({scope: 'Synthetic receipt boundary test, no delivered assets.',
  files: entries.length, bytes: entries.reduce((total, row) => total + row.bytes, 0), entries}, null, 2) + '\n');
const row = index => ({path: 'app/fixture-' + String(index).padStart(6, '0') + '.ts', bytes: 1, sha256: sha('x')});

const newlyDeclared = 'art-source/predator-badlands/screen-20261209/generation.json';
const publicInput = 'public/fixture/original.bin';
const unrelatedInput = 'art-source/unrelated/not-declared.bin';
const declarationPath = 'scripts/runtime-v113-inputs.json';
const historicalPath = 'docs/qa/current-integration-20261103/runtime-inputs.json';
async function sparseSourceFixture(t, sourceInputs = ['app/old.ts', newlyDeclared, publicInput]) {
  const directory = await mkdtemp(path.join(tmpdir(), 'candidate-declared-inputs-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const git = (args, options = {}) => execFileSync('git', args, {cwd: directory, encoding: 'utf8', ...options}).trim();
  const put = async (file, raw) => {
    await mkdir(path.dirname(path.join(directory, file)), {recursive: true});
    await writeFile(path.join(directory, file), raw);
  };
  const declaration = inputs => JSON.stringify({schemaVersion: 1, release: 'V113', sourceInputs: inputs}) + '\n';
  const publicBytes = Buffer.from([0, 7, 255, 13, 10]);
  const historicalBytes = encode([{path: 'app/old.ts', bytes: 1, sha256: sha('x')},
    {path: publicInput, bytes: publicBytes.length, sha256: sha(publicBytes)}]);
  git(['init', '--quiet']);
  git(['config', 'user.name', 'Runtime materialization fixture']);
  git(['config', 'user.email', 'runtime-fixture@example.invalid']);
  await put('app/old.ts', 'x');
  await put(publicInput, publicBytes);
  await put(historicalPath, historicalBytes);
  await put(declarationPath, declaration(['app/old.ts']));
  git(['add', '.']);
  git(['commit', '--quiet', '-m', 'Previous retained inventory']);
  const previousCommit = git(['rev-parse', 'HEAD']);
  const newBytes = Buffer.from('{"source":"new tracked declaration fixture"}\n');
  await put(newlyDeclared, newBytes);
  await put(unrelatedInput, 'Must remain outside the sparse checkout.');
  await symlink('generation.json', path.join(directory, 'art-source/predator-badlands/screen-20261209/linked.json'));
  await put(declarationPath, declaration(sourceInputs));
  git(['add', '.']);
  git(['commit', '--quiet', '-m', 'New source inputs absent from the retained inventory']);
  const sourceCommit = git(['rev-parse', 'HEAD']);
  git(['sparse-checkout', 'init', '--no-cone']);
  git(['sparse-checkout', 'set', '--stdin'], {input: '/scripts/\n/app/\n/docs/\n'});
  return {root: directory, sourceCommit, previousCommit, git, put, declaration, newBytes, publicBytes, historicalBytes};
}

test('a sparse checkout hydrates newly declared HEAD inputs without expanding to unrelated assets or admission', async t => {
  const fixture = await sparseSourceFixture(t);
  const {root, sourceCommit, previousCommit, git, newBytes, publicBytes, historicalBytes} = fixture;
  assert.notEqual(sourceCommit, previousCommit);
  assert.ok(!JSON.parse(historicalBytes).entries.some(row => row.path === newlyDeclared));
  for (const file of [newlyDeclared, publicInput, unrelatedInput, CURRENT_RUNTIME_INVENTORY_20261208]) {
    await assert.rejects(lstat(path.join(root, file)), {code: 'ENOENT'});
  }
  const files = declaredRuntimeSourceInputs({root, sourceCommit});
  assert.deepEqual(files, ['app/old.ts', newlyDeclared, publicInput, declarationPath].sort());
  const immutable = new Map([[publicInput, {bytes: publicBytes.length, sha256: sha(publicBytes)}]]);
  const report = await materializeExactGitInputs({root, sourceCommit, files, immutable, scope: 'Isolated sparse checkout regression.'});
  assert.equal(report.sourceCommit, sourceCommit);
  assert.equal(report.immutablePublicPinsVerified, 1);
  assert.equal(report.substituteAssets, false);
  assert.equal(report.humanArtReview, false);
  assert.equal(report.files, files.length);
  assert.equal(report.bytes, report.entries.reduce((sum, row) => sum + row.bytes, 0));
  for (const row of report.entries) {
    const raw = await readFile(path.join(root, row.path));
    assert.equal(row.bytes, raw.length);
    assert.equal(row.sha256, sha(raw));
    assert.equal(row.gitBlob, git(['rev-parse', sourceCommit + ':' + row.path]));
  }
  assert.deepEqual(await readFile(path.join(root, newlyDeclared)), newBytes);
  assert.deepEqual(await readFile(path.join(root, publicInput)), publicBytes);
  assert.deepEqual(await readFile(path.join(root, historicalPath)), historicalBytes);
  for (const file of [unrelatedInput, CURRENT_RUNTIME_INVENTORY_20261208]) {
    await assert.rejects(lstat(path.join(root, file)), {code: 'ENOENT'});
  }
  assert.equal(git(['status', '--porcelain', '--untracked-files=no']), '');
});

test('a modified working declaration cannot authorize extra materialization and fails exact-byte validation', async t => {
  const fixture = await sparseSourceFixture(t);
  await fixture.put(declarationPath, fixture.declaration([unrelatedInput]));
  const files = declaredRuntimeSourceInputs(fixture);
  assert.ok(files.includes(newlyDeclared));
  assert.ok(!files.includes(unrelatedInput));
  await assert.rejects(materializeExactGitInputs({...fixture, files}), /Working bytes differ from exact checkout: scripts\/runtime-v113-inputs.json/);
  await assert.rejects(lstat(path.join(fixture.root, unrelatedInput)), {code: 'ENOENT'});
});

test('declared scope rejects duplicates, escapes and admission before any hydration', async t => {
  for (const sourceInputs of [['app/old.ts', 'app/old.ts'], ['../outside'],
    [CURRENT_RUNTIME_INVENTORY_20261208], ['docs/qa/current-integration-20261208/admission.json']]) {
    const fixture = await sparseSourceFixture(t, sourceInputs);
    assert.throws(() => declaredRuntimeSourceInputs(fixture), /unique|explicit local|own admission/);
    await assert.rejects(lstat(path.join(fixture.root, newlyDeclared)), {code: 'ENOENT'});
  }
});

test('missing HEAD inputs and tracked symlinks are rejected before materializing any path', async t => {
  for (const invalid of ['art-source/absent.json', 'art-source/predator-badlands/screen-20261209/linked.json']) {
    const fixture = await sparseSourceFixture(t, [newlyDeclared, invalid]);
    const files = declaredRuntimeSourceInputs(fixture);
    await assert.rejects(materializeExactGitInputs({...fixture, files}), /Missing regular HEAD blob/);
    await assert.rejects(lstat(path.join(fixture.root, newlyDeclared)), {code: 'ENOENT'});
  }
});

test('materialization still rejects changed working bytes and published public pins', async t => {
  const fixture = await sparseSourceFixture(t);
  const files = declaredRuntimeSourceInputs(fixture);
  await fixture.put('app/old.ts', 'changed');
  await assert.rejects(materializeExactGitInputs({...fixture, files}), /Working bytes differ from exact checkout: app\/old.ts/);
  await fixture.put('app/old.ts', 'x');
  for (const pin of [{bytes: fixture.publicBytes.length + 1, sha256: sha(fixture.publicBytes)},
    {bytes: fixture.publicBytes.length, sha256: sha('different')}]) {
    await assert.rejects(materializeExactGitInputs({...fixture, files, immutable: new Map([[publicInput, pin]])}), /Published public input/);
  }
});

test('a complete inventory above the old log cap stays byte-exact while its log is bounded metadata', () => {
  const raw = encode(Array.from({length: 8_000}, (_, index) => row(index)));
  assert.ok(raw.length > 1024 * 1024);
  const before = sha(raw), receipt = runtimeCandidateReceipt20261208(raw, metadata);
  assert.equal(receipt.bytes, raw.length);
  assert.equal(receipt.sha256, before);
  assert.equal(receipt.runtimeFiles, 8_000);
  assert.equal(receipt.runtimeBytes, 8_000);
  assert.equal(receipt.status, 'CANDIDATE_GENERATED_NOT_ADMITTED');
  assert.equal(receipt.admission, 'pending-independent-review');
  assert.equal(receipt.completeInventoryInArtifact, true);
  const log = runtimeCandidateLog20261208(receipt);
  assert.ok(Buffer.byteLength(log) <= RUNTIME_CANDIDATE_LOG_LIMIT_BYTES);
  assert.equal(log.trim().split('\n').length, 1);
  assert.doesNotMatch(log, /fixture-000000|ASSET_RUNTIME_CANDIDATE_CHUNK/);
  assert.equal(sha(raw), before, 'Producing a receipt never rewrites or truncates its full inventory.');
});

test('malformed, duplicated, reordered and incorrectly totaled candidates cannot get a receipt', () => {
  const first = row(0), second = row(1);
  for (const entries of [[first, first], [second, first], [{...first, path: '../outside'}],
    [{...first, bytes: -1}], [{...first, sha256: 'invalid'}]]) {
    assert.throws(() => runtimeCandidateReceipt20261208(encode(entries), metadata));
  }
  const good = JSON.parse(encode([first]));
  for (const invalid of [{...good, files: 2}, {...good, bytes: 2}]) {
    assert.throws(() => runtimeCandidateReceipt20261208(Buffer.from(JSON.stringify(invalid)), metadata));
  }
  assert.throws(() => runtimeCandidateReceipt20261208(encode([first]), {...metadata, exitCode: 1}));
});

test('neither an admitted inventory nor its receipt can be a source of its own snapshot', () => {
  for (const file of [CURRENT_RUNTIME_INVENTORY_20261208, 'docs/qa/current-integration-20261208/admission.json']) {
    assert.throws(() => runtimeCandidateReceipt20261208(encode([{...row(0), path: file}]), metadata), /own input scope/);
  }
});

test('the receipt log enforces its byte cap even for oversized or multibyte metadata', () => {
  const receipt = runtimeCandidateReceipt20261208(encode([row(0)]), metadata);
  assert.throws(() => runtimeCandidateLog20261208({...receipt, note: 'é'.repeat(RUNTIME_CANDIDATE_LOG_LIMIT_BYTES)}), /bounded/);
});

test('the actual producer wrapper dependencies are declared while admission output remains outside them', async () => {
  const source = JSON.parse(await readFile(path.join(root, 'scripts/runtime-v113-inputs.json'), 'utf8'));
  const entrypoints = ['scripts/materialize-asset-raccords-20261120.mjs',
    'scripts/qa-asset-raccords-browser-20261120.mjs', 'tests/runtime-candidate-receipt-20261208.test.mjs'];
  for (const file of entrypoints) assert.ok(source.sourceInputs.includes(file), file);
  assert.ok(source.sourceInputs.every(file => !file.startsWith('docs/qa/current-integration-20261208/')));
  const inputs = await collectRecipeInputsV113(root, entrypoints);
  assert.ok(inputs.includes('scripts/lib/runtime-candidate-receipt-20261208.mjs'));
  assert.ok(inputs.includes('scripts/lib/exact-runtime-materialization-20261209.mjs'));
  assert.ok(inputs.includes('scripts/lib/native-rig-equipment-observation-20261208.mjs'));
  assert.ok(inputs.includes('scripts/snapshot-runtime-v112.mjs'));
  assert.ok(inputs.includes('scripts/snapshot-runtime-v113.mjs'));
  assert.ok(inputs.every(file => !file.startsWith('docs/qa/current-integration-20261208/')));
});

test('only the two exact qualification branches or explicit dispatch disable admission and browser jobs', async () => {
  const workflow = await readFile(path.join(root, '.github/workflows/assets-raccords-20261120.yml'), 'utf8');
  assert.match(workflow, /push:\n    branches: \[qualification\/runtime-candidate-20261208, qualification\/runtime-candidate-20261209-consolidation-25\]/);
  const candidate = workflow.match(/^  RUNTIME_CANDIDATE_ONLY: (\$\{\{.*\}\})$/m)?.[1];
  const verify = workflow.match(/^  verify:\n    if: (\$\{\{.*\}\})$/m)?.[1];
  const admission = workflow.match(/name: Require the committed current inventory to match the official generator\n        if: (\$\{\{.*\}\})\n        run: ([^\n]+)/)?.slice(1);
  assert.ok(candidate && verify && admission);
  assert.equal(admission[1], 'node scripts/snapshot-runtime-v113.mjs --check ' + CURRENT_RUNTIME_INVENTORY_20261208);
  const evaluate = (expression, scope) => runInNewContext(expression.slice(3, -2), scope);
  for (const [event_name, ref, candidate_only, generationOnly] of [
    ['push', 'refs/heads/qualification/runtime-candidate-20261208', false, true],
    ['push', 'refs/heads/qualification/runtime-candidate-20261209-consolidation-25', false, true],
    ['push', 'refs/heads/qualification/runtime-candidate-unlisted', true, false],
    ['push', 'refs/heads/qualification/runtime-candidate-20261209-consolidation-25-extra', true, false],
    ['push', 'refs/heads/main', true, false],
    ['pull_request', 'refs/pull/291/merge', true, false],
    ['pull_request', 'refs/heads/qualification/runtime-candidate-20261209-consolidation-25', true, false],
    ['workflow_dispatch', 'refs/heads/qualification/runtime-candidate-20261208', true, true],
    ['workflow_dispatch', 'refs/heads/qualification/runtime-candidate-20261208', false, false],
    ['workflow_dispatch', 'refs/heads/qualification/runtime-candidate-20261209-consolidation-25', false, false],
  ]) {
    const scope = {github: {event_name, ref}, inputs: {candidate_only}, cancelled: () => false};
    assert.equal(evaluate(candidate, scope), generationOnly);
    assert.equal(evaluate(verify, scope), !generationOnly);
    for (const outcome of ['success', 'failure', 'skipped']) {
      assert.equal(evaluate(admission[0], {...scope, env: {RUNTIME_CANDIDATE_ONLY: String(generationOnly)},
        steps: {candidate: {outcome}}}), !generationOnly && outcome === 'success');
    }
  }
});
