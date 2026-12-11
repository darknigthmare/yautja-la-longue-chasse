import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { runtimeCandidateReceipt20261208, runtimeCandidateLog20261208 } from '../yautja-planets/scripts/lib/runtime-candidate-receipt-20261208.mjs';

const directory = new URL('./', import.meta.url);
const read = name => readFile(new URL(name, directory));
const raw = await read('runtime-inputs.candidate.json');
const archive = JSON.parse(await read('artifact-extraction.json'));
const source = JSON.parse(await read('source-binding-review.json'));
const log = (await read('official-job-149862730579.log')).toString('utf8');
const jobs = JSON.parse(await read('official-jobs.json'));
const job = jobs.jobs.find(row => row.id === 149862730579);
assert.equal(job.conclusion, 'failure');
assert.match(log, /git checkout --progress --force 323774a60313772dfe65fc0eaafb34eeff3630ad/);
assert.match(log, /SHIP_INTERIOR_QA_SOURCE_COMMIT: 323774a60313772dfe65fc0eaafb34eeff3630ad/);
const lines = log.split('\n');
const produced = lines.find(line => line.includes('"status":"SNAPSHOT_WRITTEN"'));
assert.ok(produced);
const record = JSON.parse(produced.slice(produced.indexOf('{')));
assert.equal(record.path, 'outputs/qa-ship-interior-25d/runtime-inputs.json');
assert.equal(record.bytes, raw.length);
assert.equal(record.sha256, createHash('sha256').update(raw).digest('hex'));
assert.equal(record.sha256, archive.candidateSha256);
const materializationLine = lines.find(line => line.includes('"declaredPairs":800') && line.includes('"sourceAppTree"'));
assert.ok(materializationLine);
const materialized = JSON.parse(materializationLine.slice(materializationLine.indexOf('{')));
assert.equal(materialized.sourceCommit, source.sourceCommit);
assert.equal(materialized.sourceAppTree, source.sourceAppTree);
assert.equal(materialized.sourceInputsUnchanged, true);
const failedLine = lines.find(line => line.includes('Runtime changed since V113 freeze;'));
const matched = /expected (\d+) bytes sha256=([a-f0-9]{64}); current (\d+) bytes sha256=([a-f0-9]{64})/.exec(failedLine);
assert.ok(matched);
assert.equal(Number(matched[1]), source.baseInventory.bytes);
assert.equal(matched[2], source.baseInventory.sha256);
assert.equal(Number(matched[3]), raw.length);
assert.equal(matched[4], record.sha256);
assert.match(log, /Process completed with exit code 1/);
for (const name of ['Build the actual production application including its TypeScript check',
  'Walk the ship through real Next, keyboard, touch, services and physical doors'])
  assert.equal(job.steps.find(step => step.name === name).conclusion, 'skipped');
assert.deepEqual(archive.members, ['runtime-inputs.json']);
assert.equal(archive.rawReceiptInArtifact, false);

const metadata = {
  sourceCommit: source.sourceCommit,
  command: ['node', 'scripts/snapshot-runtime-v113.mjs', '--write', record.path],
  officialGenerator: 'scripts/snapshot-runtime-v113.mjs', exitCode: 0, path: record.path,
  workflowRunId: '48749883394', workflowJobId: '149862730579', artifactId: '16502254319',
  artifactSha256: archive.archiveSha256,
  receiptKind: 'DERIVED_FROM_OFFICIAL_CI_LOG_AND_DOWNLOADED_ARTIFACT', rawReceiptInArtifact: false,
  producerSuccessEvidence: 'SNAPSHOT_WRITTEN line at ' + produced.split(' ')[0],
  workflowJobConclusion: 'failure',
  workflowFailure: 'The following unchanged committed-inventory check recomputed this exact cargo candidate and rejected the preceding admitted inventory.',
  officialCheck: {
    command: ['node', 'scripts/snapshot-runtime-v113.mjs', '--check', 'docs/qa/current-integration-20261208/runtime-inputs.json'],
    exitCode: 1, expectedBytes: Number(matched[1]), expectedSha256: matched[2],
    currentBytes: Number(matched[3]), currentSha256: matched[4], observedAt: failedLine.split(' ')[0],
  },
  standaloneCandidateCheckExecuted: false,
};
const receipt = runtimeCandidateReceipt20261208(raw, metadata);
await writeFile(new URL('derived-receipt-metadata.json', directory), JSON.stringify(metadata, null, 2) + '\n');
await writeFile(new URL('derived-runtime-generator-receipt.json', directory), JSON.stringify(receipt, null, 2) + '\n');
await writeFile(new URL('derived-runtime-generator-receipt.log', directory), runtimeCandidateLog20261208(receipt));
console.log(JSON.stringify({ kind: receipt.receiptKind, status: receipt.status, sourceCommit: receipt.sourceCommit,
  bytes: receipt.bytes, sha256: receipt.sha256, gitBlob: receipt.gitBlob, runtimeFiles: receipt.runtimeFiles,
  runtimeBytes: receipt.runtimeBytes, officialFollowingCheckExitCode: receipt.officialCheck.exitCode }));
