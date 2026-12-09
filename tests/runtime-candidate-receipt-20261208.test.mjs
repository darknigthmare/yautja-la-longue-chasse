import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import {CURRENT_RUNTIME_INVENTORY_20261208, RUNTIME_CANDIDATE_LOG_LIMIT_BYTES,
  runtimeCandidateReceipt20261208, runtimeCandidateLog20261208} from '../scripts/lib/runtime-candidate-receipt-20261208.mjs';
import {collectRecipeInputsV113} from '../scripts/snapshot-runtime-v113.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const sha = raw => createHash('sha256').update(raw).digest('hex');
const metadata = {sourceCommit: '9c72129534e7ffa95962d8780eefa73124b8493f',
  officialGenerator: 'scripts/snapshot-runtime-v113.mjs', exitCode: 0,
  path: 'outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json'};
const encode = entries => Buffer.from(JSON.stringify({scope: 'Synthetic receipt boundary test, no delivered assets.',
  files: entries.length, bytes: entries.reduce((total, row) => total + row.bytes, 0), entries}, null, 2) + '\n');
const row = index => ({path: 'app/fixture-' + String(index).padStart(6, '0') + '.ts', bytes: 1, sha256: sha('x')});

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
