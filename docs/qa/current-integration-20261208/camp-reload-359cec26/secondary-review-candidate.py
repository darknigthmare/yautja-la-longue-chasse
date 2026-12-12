#!/usr/bin/env python3
"""Independent read-only review of the downloaded official inventory.

This program does not import or run a runtime snapshot generator, does not
materialize Git objects, and does not change repository files or the index.
Only its final review JSON is created next to this script.
"""
import datetime
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import zipfile

HERE = Path(__file__).resolve().parent
REPO = HERE.parent / 'yautja-planets'
SOURCE = '359cec2608c572e363d158f4eb7e42177fb87166'
PARENT = 'b281d31fac0823dd44636b9988153128db9fb7dd'
TREE = '573c232f6075cb2fe12ad6651afbdddae23a7c33'
APP_TREE = '17a5e08f0600498f49af30dc5dcc16878ad19d5b'
ADMISSION_DIR = 'docs/qa/current-integration-20261208/'
INVENTORY = ADMISSION_DIR + 'runtime-inputs.json'
EXPECTED_MODIFIED = sorted([
    'app/dev/recent-additions.ts',
    'app/game/PlanetaryCampCargoPanelV1.module.css',
    'app/game/PlanetaryCampCargoPanelV1.tsx',
    'app/game/PlanetaryExpeditionV1.tsx',
    'app/game/systems/planetaryCampCargoV1.ts',
])
GUARDS = [
    'scripts/snapshot-runtime-v113.mjs',
    'scripts/snapshot-runtime-v112.mjs',
    'scripts/runtime-v113-inputs.json',
    'docs/v113-runtime-public-inputs.json',
    '.github/workflows/assets-raccords-20261120.yml',
    'scripts/materialize-asset-raccords-20261120.mjs',
    'scripts/lib/runtime-candidate-receipt-20261208.mjs',
    '.github/workflows/ship-interior-25d.yml',
    'scripts/lib/exact-runtime-materialization-20261209.mjs',
    'tests/runtime-candidate-receipt-20261208.test.mjs',
    'tests/runtime-fingerprint-bounds-v113.test.mjs',
    'tests/production-evidence-v112.test.mjs',
    'tests/production-evidence-v113.test.mjs',
]
ENV = {**os.environ, 'GIT_NO_LAZY_FETCH': '1', 'GIT_OPTIONAL_LOCKS': '0'}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def object_id(kind, raw):
    return hashlib.sha1(kind.encode() + b' ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def fingerprint(raw):
    return {'bytes': len(raw), 'sha256': sha(raw), 'gitBlob': object_id('blob', raw)}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=REPO, env=ENV)


def read(name):
    return (HERE / name).read_bytes()


def parsed(name):
    return json.loads(read(name))


def tree_at(commit):
    entries = {}
    for row in git('ls-tree', '-r', '-z', '--full-tree', commit).split(b'\0'):
        if not row:
            continue
        header, name = row.split(b'\t', 1)
        mode, kind, blob = header.decode().split(' ')
        path = name.decode('utf-8')
        assert path not in entries, path
        entries[path] = {'mode': mode, 'type': kind, 'gitBlob': blob}
    return entries


def prefix(tree, name):
    return {k: v for k, v in tree.items() if k.startswith(name)}


def validate_inventory(raw):
    value = json.loads(raw)
    assert set(value) == {'scope', 'baseline', 'files', 'bytes', 'entries'}
    assert type(value['files']) is int and value['files'] == len(value['entries'])
    assert type(value['bytes']) is int and value['bytes'] > 0
    entries = {}
    names = []
    for row in value['entries']:
        assert set(row) == {'path', 'bytes', 'sha256'}
        path = row['path']
        assert isinstance(path, str) and re.fullmatch(r'[A-Za-z0-9._/-]+', path), path
        assert not path.startswith('/') and all(p not in ('', '.', '..') for p in path.split('/')), path
        assert not path.startswith(ADMISSION_DIR), path
        assert type(row['bytes']) is int and row['bytes'] >= 0
        assert re.fullmatch(r'[a-f0-9]{64}', row['sha256'])
        assert path not in entries, path
        entries[path] = row
        names.append(path)
    assert names == sorted(names)
    assert sum(row['bytes'] for row in entries.values()) == value['bytes']
    return value, entries


# The separate API query was made by this reviewer, not read from a prior review.
api = parsed('secondary-api-evidence.json')
run, job, artifact, commit_api = (api[k] for k in ('run', 'job', 'artifact', 'sourceCommitApi'))
assert api['sourceCommit'] == SOURCE
assert run['id'] == 48769284754 and run['run_attempt'] == 1
assert run['head_sha'] == SOURCE and run['head_commit']['tree_id'] == TREE
assert run['path'] == '.github/workflows/ship-interior-25d.yml'
assert run['repository']['full_name'] == 'darknigthmare/yautja-la-longue-chasse'
assert job['id'] == 149928950765 and job['run_id'] == run['id'] and job['run_attempt'] == 1
assert job['head_sha'] == SOURCE and job['conclusion'] == run['conclusion'] == 'failure'
assert artifact['id'] == 16519706915 and artifact['workflow_run']['id'] == run['id']
assert artifact['workflow_run']['head_sha'] == SOURCE and not artifact['expired']
assert artifact['name'] == 'ship-interior-25d-' + SOURCE
assert commit_api['sha'] == SOURCE and commit_api['tree']['sha'] == TREE
assert [p['sha'] for p in commit_api['parents']] == [PARENT]
peer_api = parsed('official-api-evidence.json')
for key in ('id', 'head_sha', 'run_attempt', 'path', 'conclusion'):
    assert peer_api['run'][key] == run[key]
for key in ('id', 'name', 'size_in_bytes', 'digest', 'workflow_run'):
    assert peer_api['artifact'][key] == artifact[key]

archive = read('official-artifact.zip')
archive_pin = fingerprint(archive)
assert len(archive) == artifact['size_in_bytes'] == 353066
assert artifact['digest'] == 'sha256:' + sha(archive)
assert sha(archive) == '355659ac242d5ca3222c7c796dc845e2668e2c076a055cbde065ce5df3d032a0'
with zipfile.ZipFile(io.BytesIO(archive)) as zipped:
    assert zipped.testzip() is None
    assert zipped.namelist() == ['runtime-inputs.json']
    info = zipped.getinfo('runtime-inputs.json')
    assert not info.is_dir()
    candidate_raw = zipped.read(info)
assert candidate_raw == read('runtime-inputs.candidate.json')
candidate_pin = fingerprint(candidate_raw)
assert candidate_pin == {
    'bytes': 1301654,
    'sha256': '779c42cba2c86d9c86953841108795ae075d47d725ede61b4ba756c879b4166c',
    'gitBlob': '6857a09036712e6fdcff28fc0310cce57bdb9c7d',
}
candidate, current = validate_inventory(candidate_raw)
assert candidate['files'] == 6717 and candidate['bytes'] == 2761302077

# Local Git reads deliberately disable partial-clone lazy fetches.
source_commit_raw = git('cat-file', 'commit', SOURCE)
assert object_id('commit', source_commit_raw) == SOURCE
source_header = source_commit_raw.split(b'\n\n', 1)[0].decode()
assert re.findall(r'^tree (.*)$', source_header, re.M) == [TREE]
assert re.findall(r'^parent (.*)$', source_header, re.M) == [PARENT]
assert git('rev-parse', SOURCE + ':app').decode().strip() == APP_TREE
previous_raw = git('show', PARENT + ':' + INVENTORY)
assert previous_raw == read('previous-admitted-runtime-inputs.json')
assert sha(previous_raw) == '7c2f121ebdc19fc09a9d30dfc44be26194aad4e276c2e99772454b3fb1d33f32'
assert len(previous_raw) == 1301654
previous, old = validate_inventory(previous_raw)
previous_admission_raw = git('show', PARENT + ':' + ADMISSION_DIR + 'admission.json')
previous_admission = json.loads(previous_admission_raw)
assert previous_admission['candidate']['sha256'] == sha(previous_raw)
assert previous_admission['candidate']['bytes'] == len(previous_raw)
assert previous_admission['candidate']['runtimeFiles'] == len(old)
previous_source = previous_admission['sourceCommit']
assert previous_source == '323774a60313772dfe65fc0eaafb34eeff3630ad'
assert git('rev-parse', PARENT + ':app') == git('rev-parse', previous_source + ':app')
source_tree, parent_tree, previous_tree = (tree_at(commit) for commit in (SOURCE, PARENT, previous_source))
assert source_tree[INVENTORY] == parent_tree[INVENTORY]
assert prefix(source_tree, ADMISSION_DIR) == prefix(parent_tree, ADMISSION_DIR)
assert prefix(source_tree, 'public/') == prefix(parent_tree, 'public/')
assert prefix(source_tree, 'art-source/') == prefix(parent_tree, 'art-source/')
assert source_tree['docs/qa/current-integration-20261103/runtime-inputs.json'] == parent_tree['docs/qa/current-integration-20261103/runtime-inputs.json']

freeze_raw = (HERE.parent / 'planetary-camp-reload-publication-freeze.json').read_bytes()
freeze = json.loads(freeze_raw)
assert freeze['baseCommit'] == PARENT and freeze['treeSha'] == TREE
frozen_files = {row['path']: row for row in freeze['files']}
source_changes = sorted(p for p in source_tree.keys() | parent_tree.keys() if source_tree.get(p) != parent_tree.get(p))
assert source_changes == sorted(frozen_files)
for path, row in frozen_files.items():
    assert source_tree[path]['gitBlob'] == row['gitBlobSha'] and source_tree[path]['mode'] == row['mode']

assert candidate['scope'] == previous['scope'] and candidate['baseline'] == previous['baseline']
added, removed = sorted(current.keys() - old.keys()), sorted(old.keys() - current.keys())
modified = sorted(p for p in current.keys() & old.keys() if current[p] != old[p])
assert added == [] and removed == [] and modified == EXPECTED_MODIFIED
unchanged = sorted(p for p in current if current[p] == old[p])
assert len(unchanged) == 6712
for path in current:
    assert source_tree[path]['type'] == 'blob' and source_tree[path]['mode'] in ('100644', '100755'), path
for path in unchanged:
    assert source_tree[path] == parent_tree[path] == previous_tree[path], path
public = [p for p in current if p.startswith('public/')]
assert len(public) == 1796 and all(p in unchanged for p in public)
app = sorted(p for p in source_tree if p.startswith('app/'))
assert len(app) == 2843 and app == sorted(p for p in current if p.startswith('app/'))
assert sorted(p for p in source_changes if p.startswith('app/')) == EXPECTED_MODIFIED

changed_bytes = []
for path in modified:
    raw = git('cat-file', 'blob', source_tree[path]['gitBlob'])
    old_raw = git('cat-file', 'blob', previous_tree[path]['gitBlob'])
    pin, old_pin = fingerprint(raw), fingerprint(old_raw)
    assert pin['gitBlob'] == source_tree[path]['gitBlob']
    assert old_pin['gitBlob'] == previous_tree[path]['gitBlob']
    assert current[path] == {'path': path, 'bytes': pin['bytes'], 'sha256': pin['sha256']}
    assert old[path] == {'path': path, 'bytes': old_pin['bytes'], 'sha256': old_pin['sha256']}
    assert pin['bytes'] == frozen_files[path]['bytes'] and pin['sha256'] == frozen_files[path]['sha256']
    changed_bytes.append({'path': path, **source_tree[path], **pin, 'previous': old_pin})
assert candidate['bytes'] - previous['bytes'] == sum(x['bytes'] - x['previous']['bytes'] for x in changed_bytes) == 11785

protected = []
for path in GUARDS:
    assert source_tree[path] == parent_tree[path] == previous_tree[path], path
    raw = git('cat-file', 'blob', source_tree[path]['gitBlob'])
    pin = fingerprint(raw)
    assert pin['gitBlob'] == source_tree[path]['gitBlob']
    working_guard = REPO / path
    if working_guard.exists():
        assert working_guard.read_bytes() == raw, 'Working guard differs: ' + path
    if path in current:
        assert current[path] == {'path': path, 'bytes': pin['bytes'], 'sha256': pin['sha256']}
    protected.append({'path': path, **pin, 'workingCopyPresentAndChecked': working_guard.exists()})
assert len(protected) == 13

job_log = read('official-job.log')
assert gzip.decompress(read('official-job.log.gz')) == job_log
text = job_log.decode('utf-8')
assert 'ref: ' + SOURCE in text and 'HEAD is now at 359cec2' in text
assert 'SHIP_INTERIOR_QA_SOURCE_COMMIT: ' + SOURCE in text
lines = text.splitlines()
produced = [line for line in lines if '"status":"SNAPSHOT_WRITTEN"' in line]
assert len(produced) == 1
production = json.loads(produced[0][produced[0].index('{'):])
assert production == {'status': 'SNAPSHOT_WRITTEN', 'path': 'outputs/qa-ship-interior-25d/runtime-inputs.json', 'bytes': len(candidate_raw), 'sha256': sha(candidate_raw)}
errors = [line for line in lines if 'AssertionError [ERR_ASSERTION]: Runtime changed since V113 freeze;' in line]
assert len(errors) == 1
match = re.search(r'expected (\d+) bytes sha256=([a-f0-9]{64}); current (\d+) bytes sha256=([a-f0-9]{64})', errors[0])
assert match and (int(match[1]), match[2], int(match[3]), match[4]) == (len(previous_raw), sha(previous_raw), len(candidate_raw), sha(candidate_raw))
assert 'Process completed with exit code 1.' in text
assert 'Artifact ID 16519706915' in text and 'Final size is 353066 bytes' in text
steps = {step['name']: step for step in job['steps']}
for name in ['Strictly lint the new scene, geometry, browser recipe and loading contract',
             'Build the actual production application including its TypeScript check',
             'Walk the ship through real Next, keyboard, touch, services and physical doors']:
    assert steps[name]['conclusion'] == 'skipped'

receipt_raw = read('runtime-generator-receipt.json')
receipt = json.loads(receipt_raw)
metadata = parsed('derived-receipt-metadata.json')
assert receipt['sourceCommit'] == SOURCE and receipt['sourceTree'] == TREE and receipt['sourceAppTree'] == APP_TREE
assert receipt['command'] == ['node', 'scripts/snapshot-runtime-v113.mjs', '--write', production['path']]
assert receipt['exitCode'] == 0 and receipt['officialGenerator'] == 'scripts/snapshot-runtime-v113.mjs'
assert receipt['workflowRunId'] == str(run['id']) and receipt['workflowRunAttempt'] == '1'
assert receipt['workflowJobId'] == str(job['id']) and receipt['artifactId'] == str(artifact['id'])
assert receipt['artifactSha256'] == sha(archive)
assert receipt['receiptKind'] == 'DERIVED_FROM_OFFICIAL_CI_LOG_AND_DOWNLOADED_ARTIFACT'
assert receipt['rawReceiptInArtifact'] is False and receipt['standaloneCandidateCheckExecuted'] is False
assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED' and receipt['admission'] == 'pending-independent-review'
assert receipt['workflowJobConclusion'] == 'failure'
check = receipt['officialCheck']
assert check['command'] == ['node', 'scripts/snapshot-runtime-v113.mjs', '--check', INVENTORY]
assert check['exitCode'] == 1 and check['expectedBytes'] == len(previous_raw) and check['expectedSha256'] == sha(previous_raw)
assert check['currentBytes'] == len(candidate_raw) and check['currentSha256'] == sha(candidate_raw)
assert check['observedAt'] == errors[0].split(' ')[0]
assert receipt['producerSuccessEvidence'] == 'SNAPSHOT_WRITTEN line at ' + produced[0].split(' ')[0]
assert receipt['runtimeFiles'] == candidate['files'] and receipt['runtimeBytes'] == candidate['bytes']
assert all(receipt[key] == value for key, value in candidate_pin.items())
assert all(receipt[key] == value for key, value in metadata.items())

# This imports only the bounded receipt formatter, never a snapshot generator.
node_program = r'''
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [directory, repository] = process.argv.slice(1);
const {runtimeCandidateReceipt20261208, runtimeCandidateLog20261208} = await import(pathToFileURL(path.join(repository, 'scripts/lib/runtime-candidate-receipt-20261208.mjs')));
const raw = await readFile(path.join(directory, 'runtime-inputs.candidate.json'));
const metadata = JSON.parse(await readFile(path.join(directory, 'derived-receipt-metadata.json'), 'utf8'));
const receipt = runtimeCandidateReceipt20261208(raw, metadata);
assert.ok(Buffer.from(JSON.stringify(receipt, null, 2) + '\n').equals(await readFile(path.join(directory, 'runtime-generator-receipt.json'))));
assert.ok(Buffer.from(runtimeCandidateLog20261208(receipt)).equals(await readFile(path.join(directory, 'runtime-generator.log'))));
console.log(JSON.stringify({receiptMatchesExactBytes:true, boundedLogMatchesExactBytes:true, generatorExecuted:false}));
'''
formatter = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', node_program, str(HERE), str(REPO)], env=ENV, cwd=REPO))
assert formatter == {'receiptMatchesExactBytes': True, 'boundedLogMatchesExactBytes': True, 'generatorExecuted': False}

report = {
    'schemaVersion': 1,
    'status': 'PASS_EXACT_OFFICIAL_CANDIDATE_REQUIRES_INDEPENDENT_ADMISSION',
    'reviewer': 'planet_reload_browser',
    'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'sourceCommit': SOURCE, 'sourceTree': TREE, 'sourceAppTree': APP_TREE,
    'baseCommit': PARENT, 'previousGenerationSource': previous_source,
    'sourceCommitObjectHashVerified': True,
    'publicationFreeze': {'path': '../planetary-camp-reload-publication-freeze.json', **fingerprint(freeze_raw)},
    'sourceFilesMatchPublicationFreeze': len(source_changes),
    'officialRunId': run['id'], 'officialRunAttempt': 1, 'officialJobId': job['id'], 'officialArtifactId': artifact['id'],
    'githubApiIndependentlyRead': True, 'apiSnapshot': 'secondary-api-evidence.json',
    'apiSnapshotFingerprint': fingerprint(read('secondary-api-evidence.json')),
    'archive': {'path': 'official-artifact.zip', **archive_pin},
    'archiveDigestAndSizeMatchGithub': True, 'archiveCrcChecked': True,
    'archiveMembers': ['runtime-inputs.json'],
    'candidate': {'path': 'runtime-inputs.candidate.json', **candidate_pin},
    'candidateIsExactZipMember': True, 'candidateReserialized': False,
    'candidateNamesSafeUniqueSorted': True, 'admittedInventorySelfReference': False,
    'previousCandidate': {'source': PARENT + ':' + INVENTORY, **fingerprint(previous_raw)},
    'runtimeFiles': candidate['files'], 'runtimeBytes': candidate['bytes'], 'runtimeBytesDelta': 11785,
    'added': added, 'modified': modified, 'removed': removed,
    'unchangedInventoryRowsAndGitObjects': len(unchanged), 'unchangedPublicEntries': len(public),
    'allApplicationFilesIncluded': True, 'applicationFiles': len(app),
    'allPublicAndArtSourceGitObjectsUnchanged': True,
    'changedSourceBytes': changed_bytes, 'protectedFiles': protected,
    'scopeAndBaselineIdentical': True, 'admissionFolderUnchangedAtSource': True,
    'historical20261103InventoryUntouched': True,
    'officialJobLog': {'path': 'official-job.log.gz', **fingerprint(read('official-job.log.gz'))},
    'officialJobLogRaw': fingerprint(job_log), 'officialJobGzipMatchesRaw': True,
    'producerWritePassed': True, 'followingCheckRecomputedCandidateAndRejectedPreviousInventory': True,
    'officialJobConclusion': 'failure', 'lintBuildAndBrowserInProducerJob': 'skipped',
    'receipt': {'path': 'runtime-generator-receipt.json', **fingerprint(receipt_raw)},
    'receiptKind': receipt['receiptKind'], 'rawReceiptInArtifact': False,
    'receiptReproducedWithUnchangedBoundedFunction': True, 'receiptPriorStatusPreserved': True,
    'reviewScript': {'path': Path(__file__).name, **fingerprint(Path(__file__).read_bytes())},
    'generatorExecutedByReview': False, 'runtimeGameplayExecutedByReview': False,
    'admissionModifiedByReview': False, 'repositoryFilesModifiedByReview': False,
    'gitLazyFetchDisabled': True, 'fullIndexCreated': False,
    'reviewExecutionNotes': ['The initial reviewer harness stopped on a locally absent sparse-checkout copy of docs/v113-runtime-public-inputs.json. Its source Git blob was present and verified. Working-copy equality is now additionally checked only where a guard is materialized; every source Git guard check is unchanged. No file was hydrated. The initial reviewer script is preserved separately.'],
    'humanArtReview': 'NOT_GRANTED_BY_THIS_REVIEW',
    'unchangedBytesMethod': 'Every unchanged inventory row is byte-value identical to the prior admitted row, and its Git mode/type/blob identity equals the admitted generation, its documentary child and the new published source. No large unchanged blob is downloaded or rehashed.',
    'decision': 'The exact official candidate is suitable for a separate documentation-only admission after preserving the preceding admission. This review does not itself admit or publish it.',
    'limits': [
        'The producer job remains failed because the unchanged committed-inventory check rejected the previous admission; its lint, production build and browser steps remain skipped.',
        'The receipt is explicitly derived from the official log and exact ZIP member because the ZIP contains no raw receipt.',
        'This review establishes source and artifact identity, not gameplay, performance, artistic approval, production deployment or global pull-request qualification.',
    ],
}
target = HERE / 'secondary-candidate-review.json'
with target.open('x') as stream:
    json.dump(report, stream, ensure_ascii=False, indent=2)
    stream.write('\n')
print(json.dumps({key: report[key] for key in ['status', 'sourceCommit', 'runtimeFiles', 'runtimeBytes', 'added', 'modified', 'removed', 'unchangedInventoryRowsAndGitObjects', 'unchangedPublicEntries', 'applicationFiles', 'receiptReproducedWithUnchangedBoundedFunction']}, ensure_ascii=False, indent=2))
print('Review report: ' + str(target))
