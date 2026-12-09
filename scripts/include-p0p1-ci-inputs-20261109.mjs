/** Include and verify the exact non-source files exercised by the regression
 * suite, without checking out the multi-gigabyte public asset tree. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { buildAudioManifest } from './build-audio-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const options = args.slice(1);
const currentAudio = options.includes('--current-audio');
const currentInputs = options.includes('--current-inputs');
assert.ok(['--include', '--check'].includes(args[0]) && options.length <= 2 &&
  new Set(options).size === options.length && options.every(option => ['--current-audio', '--current-inputs'].includes(option)));
const audioManifestPath = 'public/audio/manifest.json';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifestFile = process.env.P0P1_CI_MANIFEST || 'production/p0p1-20261109/qa/ci/runtime-file-inputs.json';
assert.match(manifestFile, /^production\/(?:p0p1-20261109\/qa\/ci|clan-war-command-20261109\/qa\/ci)\/[A-Za-z0-9._-]+\.json$/);
const historicalManifestBytes = fs.readFileSync(path.join(root, manifestFile));
const manifest = JSON.parse(historicalManifestBytes);
assert.equal(manifest.schemaVersion, 1);
assert.match(manifest.selection, /^production\/(?:p0p1-20261109\/qa\/root|clan-war-command-20261109\/qa\/ci)\/[A-Za-z0-9._-]+\.json$/);
assert.equal(sha(fs.readFileSync(path.join(root, manifest.selection))), manifest.selectionSha256);
assert.ok(Array.isArray(manifest.files) && manifest.files.length > 0);
assert.equal(new Set(manifest.files.map(file => file.path)).size, manifest.files.length);
for (const file of manifest.files) {
  assert.match(file.path, /^(public|docs|art-source|production)\/[A-Za-z0-9._/-]+$/);
  assert.ok(file.path.split('/').every(part => part && part !== '.' && part !== '..'));
  assert.match(file.sha256, /^[a-f0-9]{64}$/); assert.ok(Number.isSafeInteger(file.bytes) && file.bytes > 0);
}
if (currentAudio) assert.ok(manifest.files.some(file => file.path === audioManifestPath), 'Audio manifest must be selected');
if (args[0] === '--include') {
  const paths = manifest.files.map(file => '/' + file.path);
  if (currentAudio) paths.push('/public/audio/');
  execFileSync('git', ['sparse-checkout', 'add', '--stdin'], { cwd: root,
    input: paths.join('\n') + '\n', stdio: ['pipe', 'inherit', 'inherit'] });
}
let sourceCommit, sourceTree;
const gitPins = new Map(), currentPins = [];
if (currentInputs) {
  sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  sourceTree = execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd: root, encoding: 'utf8' }).trim();
  assert.match(sourceCommit, /^[a-f0-9]{40}$/); assert.match(sourceTree, /^[a-f0-9]{40}$/);
  const entries = execFileSync('git', ['ls-tree', '-rz', sourceCommit, '--', ...manifest.files.map(file => file.path)],
    { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  for (const entry of entries.split('\0').filter(Boolean)) {
    const pin = /^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(entry);
    assert.ok(pin, 'Current inputs must be regular Git files');
    gitPins.set(pin[3], { mode: pin[1], gitBlob: pin[2] });
  }
  assert.equal(gitPins.size, manifest.files.length, 'Every selected input must exist in the exact current commit');
}
let verifiedBytes = 0;
for (const file of manifest.files) {
  const data = fs.readFileSync(path.join(root, file.path));
  if (currentInputs) {
    const pin = gitPins.get(file.path);
    assert.ok(pin, file.path);
    const gitBlob = createHash('sha1').update('blob ' + data.length + '\0').update(data).digest('hex');
    assert.equal(gitBlob, pin.gitBlob, 'Checked-out input differs from current Git source: ' + file.path);
    currentPins.push({ path: file.path, ...pin, bytes: data.length, sha256: sha(data),
      changedFromHistoricalSeed: data.length !== file.bytes || sha(data) !== file.sha256 });
  }
  if (currentAudio && file.path === audioManifestPath) {
    // This workflow tests current source and the audio it actually serves.
    // Historical readers still verify the original size and digest below.
    const { manifest: generated } = await buildAudioManifest({
      root: path.join(root, 'public/audio'), publicBase: '/audio', write: false,
    });
    assert.ok(data.equals(Buffer.from(JSON.stringify(generated, null, 2) + '\n')),
      'Current audio manifest does not match its source and tracked audio files');
  } else if (!currentInputs) {
    assert.equal(data.length, file.bytes, file.path);
    assert.equal(sha(data), file.sha256, file.path);
  }
  verifiedBytes += data.length;
}
let evidenceFile = null;
if (currentInputs && args[0] === '--include') {
  const output = path.resolve(root, process.env.P0P1_CI_OUTPUT || 'outputs/p0p1-current-inputs-20261203');
  assert.ok(output.startsWith(path.join(root, 'outputs') + path.sep), 'Current proof must stay in outputs');
  fs.mkdirSync(output, { recursive: true });
  evidenceFile = path.join(output, 'current-runtime-file-inputs-20261203.json');
  fs.writeFileSync(evidenceFile, JSON.stringify({
    schemaVersion: 2, sourceCommit, sourceTree, selection: manifest.selection, selectionSha256: manifest.selectionSha256,
    historicalSeed: { path: manifestFile, sha256: sha(historicalManifestBytes), schemaVersion: manifest.schemaVersion },
    scope: 'Current selected inputs verified against immutable Git blobs; historical proof is unchanged. This inventory does not certify test outcomes.',
    files: currentPins,
  }, null, 2) + '\n');
}
console.log(JSON.stringify({ passed: true, files: manifest.files.length, bytes: verifiedBytes,
  scope: currentInputs ? 'Current Git input verification only; no historical PASS is reused' : manifest.scope,
  sourceCommit, evidenceFile: evidenceFile && path.relative(root, evidenceFile),
  changedFromHistoricalSeed: currentInputs ? currentPins.filter(file => file.changedFromHistoricalSeed).map(file => file.path) : undefined }));
