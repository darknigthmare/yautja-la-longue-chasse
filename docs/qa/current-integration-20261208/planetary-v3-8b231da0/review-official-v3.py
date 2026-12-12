"""Independent read-only review of the downloaded official V3 candidate.

No inventory is generated, rewritten, admitted or published by this script.
The only outputs are this review's JSON and its console summary.
"""
from pathlib import Path
import datetime
import hashlib
import json
import os
import posixpath
import re
import subprocess
import zipfile

ROOT = Path('/workspace/scratch/24f872a9a2b1/yautja-planets')
EVIDENCE = Path('/workspace/scratch/24f872a9a2b1/official-v3')
OUTPUT = Path('/workspace/scratch/24f872a9a2b1/inventory-review')
SOURCE = '8b231da0f4eb6768df0185f0a6de7b266b076617'
BASE = 'd390d16e99d6abdd9d750ed6e2830df5ee2c6b22'
S2 = '70d8f6f58d964b885b858bd61bc6a830b9ae7904'
FOLDER = 'docs/qa/current-integration-20261208'
RUN = 48676331208
JOB = 149615224289
ARTIFACT = 16470599353
ENV = {**os.environ, 'GIT_NO_LAZY_FETCH': '1'}


def git(*args):
    return subprocess.check_output(['git', '-C', str(ROOT), *args], env=ENV)


def blob(ref, path):
    return git('cat-file', 'blob', ref + ':' + path)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def fingerprint(raw):
    return {
        'bytes': len(raw), 'sha256': digest(raw),
        'gitBlob': hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest(),
    }


def no_duplicate_keys(pairs):
    result = {}
    for key, value in pairs:
        assert key not in result, 'Duplicate JSON key: ' + key
        result[key] = value
    return result


def decode(raw):
    return json.loads(raw, object_pairs_hook=no_duplicate_keys)


def load(name):
    return decode((EVIDENCE / name).read_bytes())


def tree(ref):
    result = {}
    for record in git('ls-tree', '-rz', ref).split(b'\0'):
        if not record:
            continue
        meta, rawpath = record.split(b'\t', 1)
        mode, kind, oid = meta.decode().split()
        result[rawpath.decode()] = {'mode': mode, 'type': kind, 'gitBlob': oid}
    return result


run = load('official-run.github.json')
artifacts = load('official-artifacts.github.json')['artifacts']
jobs = load('official-jobs.github.json')['jobs']
source = load('official-source.github.json')
assert run['id'] == RUN and run['run_attempt'] == 1
assert run['head_sha'] == SOURCE and run['event'] == 'pull_request'
assert run['repository']['full_name'] == 'darknigthmare/yautja-la-longue-chasse'
assert run['head_repository']['id'] == run['repository']['id'] == 1305104232
assert run['path'] == '.github/workflows/ship-interior-25d.yml'
assert run['name'] == 'Physical ship interior 2.5D'
assert run['status'] == 'completed' and run['conclusion'] == 'failure'
assert source['sha'] == SOURCE and [p['sha'] for p in source['parents']] == [BASE]
assert source['tree']['sha'] == git('rev-parse', SOURCE + '^{tree}').decode().strip()
assert source['tree']['sha'] == 'be12fa37c88776d20d58ab24a5e74fc5b40a36da'
app_tree = git('rev-parse', SOURCE + ':app').decode().strip()
assert app_tree == '12ddd4dc0f8e8982f97bebbc3c972cbd31496f21'
job = next(j for j in jobs if j['id'] == JOB)
assert job['run_id'] == RUN and job['conclusion'] == 'failure' and job['status'] == 'completed'
steps = {s['number']: s for s in job['steps']}
assert all(steps[n]['conclusion'] == 'success' for n in range(1, 6))
assert steps[6]['name'] == 'Generate and verify the canonical runtime inventory with the official script'
assert steps[6]['conclusion'] == 'failure'
assert all(steps[n]['conclusion'] == 'skipped' for n in range(7, 13))
assert steps[13]['conclusion'] == 'success'
artifact = next(a for a in artifacts if a['id'] == ARTIFACT)
assert artifact['name'] == 'ship-interior-25d-' + SOURCE
assert artifact['workflow_run']['id'] == RUN
assert artifact['workflow_run']['head_sha'] == SOURCE
assert artifact['workflow_run']['repository_id'] == artifact['workflow_run']['head_repository_id'] == 1305104232
assert artifact['expired'] is False

zip_path = EVIDENCE / 'official-artifact-8b231da0.zip'
zip_raw = zip_path.read_bytes()
assert len(zip_raw) == artifact['size_in_bytes'] == 352910
assert 'sha256:' + digest(zip_raw) == artifact['digest']
assert digest(zip_raw) == '393c0c9440b0678acff412259aa15371fa0c509214dba84c173cb37c1e70b2ef'
with zipfile.ZipFile(zip_path) as archive:
    assert archive.testzip() is None
    assert archive.namelist() == ['runtime-inputs.json']
    assert not archive.getinfo('runtime-inputs.json').flag_bits & 1
    raw = archive.read('runtime-inputs.json')
assert raw == (EVIDENCE / 'runtime-inputs.candidate.json').read_bytes()
assert len(raw) == 1301124
assert digest(raw) == 'cb66dfb4a797a90f34fcd1776b7b94ed7c49eb76b24716ec7d20ef1a9d87398d'
candidate_fingerprint = fingerprint(raw)
assert candidate_fingerprint['gitBlob'] == 'cc44e4a183ed6c354832aae5a792620034b7c845'

log_raw = (EVIDENCE / 'official-job-149615224289.log').read_bytes()
log = re.sub(r'\x1b\[[0-9;]*m', '', log_raw.decode())
lines = log.splitlines()
checkout = next(i for i, line in enumerate(lines) if '[command]/usr/bin/git log -1 --format=%H' in line)
assert lines[checkout + 1].split(' ', 1)[1] == SOURCE
assert 'SHIP_INTERIOR_QA_SOURCE_COMMIT: ' + SOURCE in log
assert '"sourceAppTree":"' + app_tree + '"' in log
write_lines = [line for line in lines if '{"status":"SNAPSHOT_WRITTEN"' in line]
assert len(write_lines) == 1
written_at, written_json = write_lines[0].split(' ', 1)
write_receipt = decode(written_json)
assert write_receipt == {
    'status': 'SNAPSHOT_WRITTEN',
    'path': 'outputs/qa-ship-interior-25d/runtime-inputs.json',
    'bytes': len(raw), 'sha256': digest(raw),
}
check_lines = [line for line in lines if 'AssertionError [ERR_ASSERTION]: Runtime changed since V113 freeze;' in line]
assert len(check_lines) == 1
check_at = check_lines[0].split(' ', 1)[0]
old_raw = blob(BASE, FOLDER + '/runtime-inputs.json')
old_fingerprint = fingerprint(old_raw)
expected_failure = (
    f"Runtime changed since V113 freeze; expected {len(old_raw)} bytes sha256={digest(old_raw)}; "
    f"current {len(raw)} bytes sha256={digest(raw)}"
)
assert expected_failure in check_lines[0]
assert '##[error]Process completed with exit code 1.' in log
assert 'SHA256 digest of uploaded artifact zip is ' + digest(zip_raw) in log
assert 'Final size is 352910 bytes. Artifact ID is 16470599353' in log
assert 'node scripts/snapshot-runtime-v113.mjs --write outputs/qa-ship-interior-25d/runtime-inputs.json' in log
assert 'node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json' in log

new = decode(raw)
old = decode(old_raw)
assert set(new) == set(old) == {'scope', 'baseline', 'files', 'bytes', 'entries'}
assert new['scope'] == old['scope'] and new['baseline'] == old['baseline']
assert type(new['files']) is int and type(new['bytes']) is int
assert new['files'] == 6714 and new['bytes'] == 2761235683
old_rows = {row['path']: row for row in old['entries']}
rows = {}
for row in new['entries']:
    assert set(row) == {'path', 'bytes', 'sha256'}
    path = row['path']
    assert isinstance(path, str) and re.fullmatch(r'[A-Za-z0-9._/-]+', path)
    assert not path.startswith('/') and posixpath.normpath(path) == path
    assert all(part not in ('', '.', '..') for part in path.split('/'))
    assert not path.startswith(FOLDER + '/')
    assert type(row['bytes']) is int and 0 <= row['bytes'] < 2**53
    assert re.fullmatch(r'[0-9a-f]{64}', row['sha256'])
    assert path not in rows
    rows[path] = row
assert list(rows) == sorted(rows)
assert len(rows) == len(new['entries']) == new['files']
assert sum(row['bytes'] for row in rows.values()) == new['bytes']
trees = {'source': tree(SOURCE), 'base': tree(BASE), 's2': tree(S2)}
added = sorted(set(rows) - set(old_rows))
removed = sorted(set(old_rows) - set(rows))
modified = sorted(p for p in set(old_rows) & set(rows) if old_rows[p] != rows[p])
unchanged = sorted(p for p in set(old_rows) & set(rows) if old_rows[p] == rows[p])
assert len(added) == 4 and len(modified) == 12 and removed == [] and len(unchanged) == 6698
byte_checks = []
for path, row in rows.items():
    meta = trees['source'][path]
    assert meta['type'] == 'blob' and meta['mode'] in ['100644', '100755']
    if path in unchanged:
        assert meta == trees['base'][path] == trees['s2'][path]
    else:
        content = blob(SOURCE, path)
        assert len(content) == row['bytes'] and digest(content) == row['sha256'], path
        assert fingerprint(content)['gitBlob'] == meta['gitBlob']
        item = {'path': path, 'change': 'added' if path in added else 'modified', 'after': {**meta, **fingerprint(content)}}
        if path in modified:
            before = blob(BASE, path)
            assert len(before) == old_rows[path]['bytes'] and digest(before) == old_rows[path]['sha256']
            item['before'] = {**trees['base'][path], **fingerprint(before)}
        byte_checks.append(item)
assert all(path in rows for path, meta in trees['source'].items()
           if path.startswith('app/') and meta['type'] == 'blob' and meta['mode'] in ['100644', '100755'])
assert sum(p.startswith('public/') for p in unchanged) == 1796
assert all(p.startswith('app/') for p in added)

source_review_raw = (OUTPUT / 'independent-source-review.json').read_bytes()
source_review = decode(source_review_raw)
for guard in source_review['protectedFiles']:
    path = guard['path']
    baseline = blob(BASE, path)
    current = blob(SOURCE, path)
    assert baseline == current and fingerprint(current) == {k: guard[k] for k in ['bytes', 'sha256', 'gitBlob']}
assert len(source_review['protectedFiles']) == 13
assert source_review['commits']['V3']['commit'] == SOURCE
assert git('rev-parse', BASE + ':' + FOLDER) == git('rev-parse', SOURCE + ':' + FOLDER)
assert source_review['added'] == added and source_review['modified'] == modified

metadata = load('derived-receipt-metadata.json')
receipt_raw = (EVIDENCE / 'derived-runtime-generator-receipt.json').read_bytes()
receipt = decode(receipt_raw)
expected_check = {
    'command': ['node', 'scripts/snapshot-runtime-v113.mjs', '--check', FOLDER + '/runtime-inputs.json'],
    'exitCode': 1, 'expectedBytes': len(old_raw), 'expectedSha256': digest(old_raw),
    'currentBytes': len(raw), 'currentSha256': digest(raw), 'observedAt': check_at,
}
assert set(metadata) == {
    'sourceCommit', 'command', 'officialGenerator', 'exitCode', 'path', 'workflowRunId', 'workflowJobId',
    'artifactId', 'artifactSha256', 'receiptKind', 'rawReceiptInArtifact', 'producerSuccessEvidence',
    'workflowJobConclusion', 'workflowFailure', 'officialCheck', 'standaloneCandidateCheckExecuted',
}
assert metadata['sourceCommit'] == SOURCE
assert metadata['command'] == ['node', 'scripts/snapshot-runtime-v113.mjs', '--write', write_receipt['path']]
assert metadata['officialGenerator'] == 'scripts/snapshot-runtime-v113.mjs'
assert metadata['exitCode'] == 0 and metadata['path'] == write_receipt['path']
assert metadata['workflowRunId'] == str(RUN) and metadata['workflowJobId'] == str(JOB)
assert metadata['artifactId'] == str(ARTIFACT) and metadata['artifactSha256'] == digest(zip_raw)
assert metadata['receiptKind'] == 'DERIVED_FROM_OFFICIAL_CI_LOG_AND_DOWNLOADED_ARTIFACT'
assert metadata['rawReceiptInArtifact'] is False
assert metadata['producerSuccessEvidence'] == 'SNAPSHOT_WRITTEN line at ' + written_at
assert metadata['workflowJobConclusion'] == 'failure'
assert metadata['officialCheck'] == expected_check
assert metadata['standaloneCandidateCheckExecuted'] is False
assert metadata['workflowFailure'] == 'The following unchanged committed-inventory check recomputed this exact candidate, then rejected the preceding admitted inventory.'
boundary = 'scripts/lib/runtime-candidate-receipt-20261208.mjs'
assert (ROOT / boundary).read_bytes() == blob(SOURCE, boundary)
receipt_function = '''import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const {runtimeCandidateReceipt20261208,runtimeCandidateLog20261208}=await import(pathToFileURL(process.argv[1]));
const raw=fs.readFileSync(process.argv[2]);
const metadata=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const receipt=runtimeCandidateReceipt20261208(raw,metadata);
process.stdout.write(JSON.stringify({pretty:JSON.stringify(receipt,null,2)+'\\n',log:runtimeCandidateLog20261208(receipt)}));'''
reproduced = decode(subprocess.check_output([
    'node', '--input-type=module', '-e', receipt_function, str(ROOT / boundary),
    str(EVIDENCE / 'runtime-inputs.candidate.json'), str(EVIDENCE / 'derived-receipt-metadata.json'),
]))
assert reproduced['pretty'].encode() == receipt_raw
assert reproduced['log'].encode() == (EVIDENCE / 'derived-runtime-generator-receipt.log').read_bytes()
assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
assert receipt['admission'] == 'pending-independent-review'
assert receipt['runtimeFiles'] == new['files'] and receipt['runtimeBytes'] == new['bytes']
assert all(receipt[k] == candidate_fingerprint[k] for k in ['bytes', 'sha256', 'gitBlob'])
assert receipt['completeInventoryInArtifact'] is True and receipt['admittedInventorySelfReference'] is False

report = {
    'schemaVersion': 1,
    'status': 'PASS_READY_FOR_SEPARATE_ADMISSION',
    'reviewer': '/root/planet_inventory_review',
    'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'sourceCommit': SOURCE, 'sourceTree': source['tree']['sha'], 'sourceAppTree': app_tree,
    'parentAdmissionCommit': BASE, 'previousGenerationSource': S2,
    'officialRun': {'id': RUN, 'attempt': 1, 'url': run['html_url'], 'workflow': run['path'], 'conclusion': 'failure'},
    'officialJob': {'id': JOB, 'checkoutSource': SOURCE, 'producerWrite': 'success',
                    'committedInventoryCheck': 'failure against previous D inventory', 'exitCode': 1,
                    'buildAndBrowser': 'skipped', 'upload': 'success'},
    'officialArtifact': {'id': ARTIFACT, 'name': artifact['name'], **fingerprint(zip_raw),
                         'metadataSizeAndDigestMatch': True, 'crcValid': True,
                         'members': ['runtime-inputs.json'], 'rawReceiptInArtifact': False},
    'candidate': {**candidate_fingerprint, 'runtimeFiles': new['files'], 'runtimeBytes': new['bytes'],
                  'exactZipMember': True, 'reserialized': False},
    'comparison': {'added': added, 'modified': modified, 'removed': removed,
                   'unchangedRowsAndGitObjects': len(unchanged), 'unchangedPublicRowsAndGitObjects': 1796,
                   'scopeAndBaselineIdentical': True, 'allRegularApplicationFilesIncluded': True,
                   'everyCandidatePathSafeUniqueSorted': True, 'allSixteenSourceBlobsReadAndHashed': True,
                   'bytesOfUnchangedObjectsNotReread': True,
                   'unchangedObjectMethod': 'Every unchanged row equals the exact published D inventory row, and mode/type/blob equals S2, D and V3.'},
    'sourceByteChecks': byte_checks,
    'protectedFiles': source_review['protectedFiles'],
    'previousAdmissionFolderUnchangedAtSource': True,
    'previousAdmissionDirectFilesVerified': {'files': 43, 'bytes': 17587342,
                                           'precheck': 'independent-source-review.json', 'precheckSha256': digest(source_review_raw)},
    'officialLog': {**fingerprint(log_raw), 'snapshotWrittenAt': written_at, 'expectedCheckFailureAt': check_at},
    'derivedReceiptReview': {**fingerprint(receipt_raw), 'kind': metadata['receiptKind'],
                             'metadataAgreesWithOfficialLogAndArtifact': True,
                             'unchangedBoundedFunctionReproducedExactReceiptBytes': True,
                             'receiptLogReproducedExactly': True,
                             'statusPreserved': receipt['status'], 'admissionPreserved': receipt['admission']},
    'runtimeGeneratorExecutedByReview': False,
    'candidateModifiedByReview': False, 'repositoryModifiedByReview': False,
    'admissionPerformed': False, 'mergePerformed': False, 'deploymentPerformed': False,
    'limits': [
        'This review qualifies the exact official inventory and provenance, not gameplay, build, global CI or artwork.',
        'The source producer job remains failed because its committed inventory check compared against D; build and browser stayed skipped.',
        'A documentary admission must preserve prior evidence and be followed by the unchanged official check on that new commit.',
    ],
}
(OUTPUT / 'independent-candidate-review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({
    'status': report['status'], 'candidate': report['candidate'],
    'added': len(added), 'modified': len(modified), 'removed': len(removed),
    'unchangedRowsAndGitObjects': len(unchanged), 'guards': 13,
    'receiptReproducedExactly': True, 'admissionPerformed': False,
}, ensure_ascii=False, indent=2))
