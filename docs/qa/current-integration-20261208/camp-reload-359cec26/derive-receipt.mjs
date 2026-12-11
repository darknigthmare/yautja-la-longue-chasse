import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
const repository = path.resolve(process.argv[2] || path.join(directory, '..', 'yautja-planets'));
const {runtimeCandidateReceipt20261208, runtimeCandidateLog20261208} = await import(
  pathToFileURL(path.join(repository, 'scripts/lib/runtime-candidate-receipt-20261208.mjs')));
const read = name => readFile(path.join(directory, name));
const fallback = async (name, admittedName) => {
  try { return await read(name); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return readFile(path.join(directory, '..', admittedName));
  }
};
const raw = await fallback('runtime-inputs.candidate.json', 'runtime-inputs.json');
const previous = await fallback('previous-admitted-runtime-inputs.json', 'history/323774a6/runtime-inputs.json');
const api = JSON.parse(await read('official-api-evidence.json'));
const archive = JSON.parse(await read('artifact-extraction.json'));
const log = await read('official-job.log').then(value => value.toString('utf8'), async error => {
  if (error.code !== 'ENOENT') throw error;
  return gunzipSync(await read('official-job.log.gz')).toString('utf8');
});
const sha = value => createHash('sha256').update(value).digest('hex');
const source = '359cec2608c572e363d158f4eb7e42177fb87166';
assert.equal(api.run.head_sha, source);
assert.equal(api.run.id, 48769284754);
assert.equal(api.run.run_attempt, 1);
assert.equal(api.job.id, 149928950765);
assert.equal(api.job.conclusion, 'failure');
assert.equal(api.artifact.id, 16519706915);
assert.equal(api.artifact.workflow_run.head_sha, source);
assert.equal(api.artifact.digest, 'sha256:' + archive.archiveSha256);
assert.equal(archive.rawReceiptInArtifact, false);
assert.deepEqual(archive.members, ['runtime-inputs.json']);
assert.equal(sha(previous), '7c2f121ebdc19fc09a9d30dfc44be26194aad4e276c2e99772454b3fb1d33f32');
assert.equal(sha(raw), '779c42cba2c86d9c86953841108795ae075d47d725ede61b4ba756c879b4166c');
assert.ok(log.includes('SHIP_INTERIOR_QA_SOURCE_COMMIT: ' + source));
const lines = log.split('\n');
const produced = lines.filter(line => line.includes('"status":"SNAPSHOT_WRITTEN"'));
assert.equal(produced.length, 1);
const record = JSON.parse(produced[0].slice(produced[0].indexOf('{')));
assert.equal(record.path, 'outputs/qa-ship-interior-25d/runtime-inputs.json');
assert.equal(record.bytes, raw.length);
assert.equal(record.sha256, sha(raw));
const materializationLine = lines.find(line => line.includes('"declaredPairs":800') && line.includes('"sourceAppTree"'));
assert.ok(materializationLine);
const materialized = JSON.parse(materializationLine.slice(materializationLine.indexOf('{')));
assert.equal(materialized.sourceCommit, source);
assert.equal(materialized.sourceAppTree, '17a5e08f0600498f49af30dc5dcc16878ad19d5b');
assert.equal(materialized.sourceInputsUnchanged, true);
const failedLine = lines.find(line => line.includes('Runtime changed since V113 freeze;'));
assert.ok(failedLine);
const matched = /expected (\d+) bytes sha256=([a-f0-9]{64}); current (\d+) bytes sha256=([a-f0-9]{64})/.exec(failedLine);
assert.ok(matched);
assert.equal(Number(matched[1]), previous.length);
assert.equal(matched[2], sha(previous));
assert.equal(Number(matched[3]), raw.length);
assert.equal(matched[4], sha(raw));
assert.ok(log.includes('Process completed with exit code 1'));
for (const name of ['Build the actual production application including its TypeScript check',
  'Walk the ship through real Next, keyboard, touch, services and physical doors']) {
  assert.equal(api.job.steps.find(step => step.name === name).conclusion, 'skipped');
}
const metadata = {
  sourceCommit: source,
  sourceTree: '573c232f6075cb2fe12ad6651afbdddae23a7c33',
  sourceAppTree: '17a5e08f0600498f49af30dc5dcc16878ad19d5b',
  command: ['node', 'scripts/snapshot-runtime-v113.mjs', '--write', record.path],
  officialGenerator: 'scripts/snapshot-runtime-v113.mjs', exitCode: 0, path: record.path,
  workflowRunId: '48769284754', workflowRunAttempt: '1', workflowJobId: '149928950765', artifactId: '16519706915',
  artifactSha256: archive.archiveSha256,
  receiptKind: 'DERIVED_FROM_OFFICIAL_CI_LOG_AND_DOWNLOADED_ARTIFACT', rawReceiptInArtifact: false,
  producerSuccessEvidence: 'SNAPSHOT_WRITTEN line at ' + produced[0].split(' ')[0],
  workflowJobConclusion: 'failure',
  workflowFailure: 'The following unchanged committed-inventory check recomputed these exact recharge-source bytes and rejected the preceding admitted inventory.',
  officialCheck: {
    command: ['node', 'scripts/snapshot-runtime-v113.mjs', '--check', 'docs/qa/current-integration-20261208/runtime-inputs.json'],
    exitCode: 1, expectedBytes: Number(matched[1]), expectedSha256: matched[2],
    currentBytes: Number(matched[3]), currentSha256: matched[4], observedAt: failedLine.split(' ')[0],
  },
  standaloneCandidateCheckExecuted: false,
};
const receipt = runtimeCandidateReceipt20261208(raw, metadata);
await writeFile(path.join(directory, 'derived-receipt-metadata.json'), JSON.stringify(metadata, null, 2) + '\n');
await writeFile(path.join(directory, 'runtime-generator-receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
await writeFile(path.join(directory, 'runtime-generator.log'), runtimeCandidateLog20261208(receipt));
console.log(JSON.stringify({kind: receipt.receiptKind, status: receipt.status, sourceCommit: receipt.sourceCommit,
  bytes: receipt.bytes, sha256: receipt.sha256, gitBlob: receipt.gitBlob,
  runtimeFiles: receipt.runtimeFiles, runtimeBytes: receipt.runtimeBytes, officialFollowingCheckExitCode: receipt.officialCheck.exitCode}));
