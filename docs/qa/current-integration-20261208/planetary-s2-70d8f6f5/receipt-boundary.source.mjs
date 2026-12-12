/** A complete inventory stays in its artifact; only this bounded receipt goes to the job log. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import path from 'node:path';

export const HISTORICAL_RUNTIME_INVENTORY_20261103 = 'docs/qa/current-integration-20261103/runtime-inputs.json';
export const CURRENT_RUNTIME_INVENTORY_20261208 = 'docs/qa/current-integration-20261208/runtime-inputs.json';
export const RUNTIME_CANDIDATE_LOG_LIMIT_BYTES = 16_384;
const sha = raw => createHash('sha256').update(raw).digest('hex');
const local = file => typeof file === 'string' && file && !path.isAbsolute(file) &&
  !file.includes('\\') && !file.includes('\0') && file.split('/').every(part => part && part !== '.' && part !== '..');

export function runtimeCandidateReceipt20261208(raw, metadata) {
  assert.ok(Buffer.isBuffer(raw) && raw.length > 0, 'The official candidate must be nonempty bytes.');
  assert.match(metadata.sourceCommit, /^[a-f0-9]{40}$/);
  assert.equal(metadata.officialGenerator, 'scripts/snapshot-runtime-v113.mjs');
  assert.equal(metadata.exitCode, 0, 'A failed producer cannot issue a candidate receipt.');
  assert.ok(local(metadata.path));
  const inventory = JSON.parse(raw.toString('utf8'));
  assert.ok(Number.isSafeInteger(inventory.files) && inventory.files > 0);
  assert.ok(Number.isSafeInteger(inventory.bytes) && inventory.bytes > 0);
  assert.ok(Array.isArray(inventory.entries));
  assert.equal(inventory.entries.length, inventory.files, 'The full candidate entry count must match.');
  let previous = '', total = 0;
  for (const row of inventory.entries) {
    assert.ok(local(row.path) && row.path > previous, 'Candidate paths must be safe, unique and sorted.');
    assert.match(row.sha256 ?? '', /^[a-f0-9]{64}$/);
    assert.ok(Number.isSafeInteger(row.bytes) && row.bytes >= 0);
    assert.ok(!row.path.startsWith('docs/qa/current-integration-20261208/'),
      'The admitted inventory and its receipt must be excluded from their own input scope.');
    previous = row.path;
    total += row.bytes;
  }
  assert.equal(total, inventory.bytes, 'The full candidate byte total must match.');
  return {
    ...metadata,
    schemaVersion: 1,
    status: 'CANDIDATE_GENERATED_NOT_ADMITTED',
    admission: 'pending-independent-review',
    runtimeFiles: inventory.files,
    runtimeBytes: inventory.bytes,
    bytes: raw.length,
    sha256: sha(raw),
    gitBlob: createHash('sha1').update('blob ' + raw.length + '\0').update(raw).digest('hex'),
    completeInventoryInArtifact: true,
    admittedInventorySelfReference: false,
  };
}

export function runtimeCandidateLog20261208(receipt) {
  const log = 'ASSET_RUNTIME_CANDIDATE_RECEIPT ' + JSON.stringify(receipt) + '\n';
  assert.ok(Buffer.byteLength(log) <= RUNTIME_CANDIDATE_LOG_LIMIT_BYTES,
    'The candidate summary log must remain bounded; the complete inventory belongs in the artifact.');
  return log;
}
