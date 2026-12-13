"""Independent root review of official bytes; never run the runtime generator."""
import datetime
import hashlib
import json
import pathlib
import re
import subprocess
import zipfile

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent / 'yautja-planets'
SOURCE = '323774a60313772dfe65fc0eaafb34eeff3630ad'
OLD_SOURCE = '8b231da0f4eb6768df0185f0a6de7b266b076617'
OLD_ADMISSION = 'e50e74396db848d02850e6fceccf8decec92fc01'
PREFIX = 'docs/qa/current-integration-20261208/'
PROTECTED = [
    'scripts/snapshot-runtime-v113.mjs', 'scripts/snapshot-runtime-v112.mjs',
    'scripts/runtime-v113-inputs.json', 'docs/v113-runtime-public-inputs.json',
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


def git(*args):
    return subprocess.check_output(['git', *args], cwd=REPO)


def fact(raw):
    return {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(),
            'gitBlob': hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()}


def tree(ref):
    result = {}
    for row in git('ls-tree', '-r', '-z', ref).split(b'\0'):
        if row:
            left, name = row.split(b'\t', 1)
            mode, kind, oid = left.decode().split()
            result[name.decode()] = {'mode': mode, 'type': kind, 'gitBlob': oid}
    return result


api = json.loads((HERE / 'root-official-api-evidence.json').read_bytes())
run = api['run']
assert (run['id'], run['head_sha'], run['run_attempt'], run['conclusion']) == (48749883394, SOURCE, 1, 'failure')
artifact, = api['artifacts']['artifacts']
assert artifact['id'] == 16502254319 and artifact['workflow_run']['head_sha'] == SOURCE
assert artifact['workflow_run']['id'] == run['id'] and not artifact['expired']
job, = api['jobs']['jobs']
assert job['id'] == 149862730579 and job['conclusion'] == 'failure'
for step in job['steps']:
    if step['number'] in range(7, 13):
        assert step['conclusion'] == 'skipped'

archive = (HERE / 'official-artifact-16502254319.zip').read_bytes()
assert len(archive) == artifact['size_in_bytes'] == 353059
assert 'sha256:' + fact(archive)['sha256'] == artifact['digest']
with zipfile.ZipFile(HERE / 'official-artifact-16502254319.zip') as z:
    assert z.namelist() == ['runtime-inputs.json'] and z.testzip() is None
    extracted = z.read('runtime-inputs.json')
raw = (HERE / 'runtime-inputs.candidate.json').read_bytes()
assert raw == extracted
facts = fact(raw)
assert facts == {'bytes': 1301654, 'sha256': '7c2f121ebdc19fc09a9d30dfc44be26194aad4e276c2e99772454b3fb1d33f32',
                 'gitBlob': '49df6166103619e8ffc7daf79c4d994bf6bb455d'}
candidate = json.loads(raw)
old_raw = git('show', OLD_ADMISSION + ':' + PREFIX + 'runtime-inputs.json')
assert old_raw == git('show', SOURCE + ':' + PREFIX + 'runtime-inputs.json')
old = json.loads(old_raw)
assert set(candidate) == set(old) == {'scope', 'baseline', 'files', 'bytes', 'entries'}
assert candidate['scope'] == old['scope'] and candidate['baseline'] == old['baseline']
assert candidate['files'] == len(candidate['entries']) == 6717
assert candidate['bytes'] == sum(row['bytes'] for row in candidate['entries']) == 2761290292
paths = [row['path'] for row in candidate['entries']]
assert paths == sorted(set(paths))
for row in candidate['entries']:
    assert set(row) == {'path', 'bytes', 'sha256'}
    assert re.fullmatch(r'[A-Za-z0-9._/-]+', row['path'])
    assert all(p not in ('', '.', '..') for p in row['path'].split('/'))
    assert not row['path'].startswith(PREFIX)
    assert type(row['bytes']) is int and row['bytes'] >= 0
    assert re.fullmatch(r'[a-f0-9]{64}', row['sha256'])
before = {row['path']: row for row in old['entries']}
after = {row['path']: row for row in candidate['entries']}
added = sorted(after.keys() - before.keys())
removed = sorted(before.keys() - after.keys())
modified = sorted(p for p in before.keys() & after.keys() if before[p] != after[p])
assert added == ['app/game/PlanetaryCampCargoPanelV1.module.css', 'app/game/PlanetaryCampCargoPanelV1.tsx',
                 'app/game/systems/planetaryCampCargoV1.ts']
assert modified == ['app/dev/recent-additions.ts', 'app/game/GameClient.tsx', 'app/game/HuntCanvas.tsx',
                    'app/game/PlanetaryExpeditionV1.module.css', 'app/game/PlanetaryExpeditionV1.tsx',
                    'app/game/save.ts', 'app/game/types.ts']
assert removed == []
source_tree, old_tree = tree(SOURCE), tree(OLD_SOURCE)
changed = []
unchanged = []
for path, row in after.items():
    assert source_tree[path]['type'] == 'blob' and source_tree[path]['mode'] in ('100644', '100755')
    if path in added or path in modified:
        content = git('show', SOURCE + ':' + path)
        actual = fact(content)
        assert actual['gitBlob'] == source_tree[path]['gitBlob']
        assert actual['bytes'] == row['bytes'] and actual['sha256'] == row['sha256']
        changed.append({'path': path, **actual})
    else:
        assert row == before[path] and source_tree[path] == old_tree[path]
        unchanged.append(path)
assert len(unchanged) == 6707
public = [p for p in after if p.startswith('public/')]
assert len(public) == 1796 and all(p in unchanged for p in public)
application = {p for p, obj in source_tree.items() if p.startswith('app/') and obj['type'] == 'blob'}
assert application <= after.keys()
protected = []
for p in PROTECTED:
    assert source_tree[p] == old_tree[p]
    protected.append({'path': p, **fact(git('show', SOURCE + ':' + p))})

log = (HERE / 'official-job-149862730579.log').read_text()
assert 'git checkout --progress --force ' + SOURCE in log
assert 'SHIP_INTERIOR_QA_SOURCE_COMMIT: ' + SOURCE in log
written_line, = [line for line in log.splitlines() if '"status":"SNAPSHOT_WRITTEN"' in line]
written = json.loads(written_line[written_line.index('{'):])
assert written['bytes'] == facts['bytes'] and written['sha256'] == facts['sha256']
assert written['path'] == 'outputs/qa-ship-interior-25d/runtime-inputs.json'
error_line, = [line for line in log.splitlines() if 'Runtime changed since V113 freeze;' in line]
assert 'expected 1301124 bytes sha256=' + fact(old_raw)['sha256'] in error_line
assert 'current 1301654 bytes sha256=' + facts['sha256'] in error_line

receipt_raw = (HERE / 'derived-runtime-generator-receipt.json').read_bytes()
receipt = json.loads(receipt_raw)
assert receipt['sourceCommit'] == SOURCE and receipt['exitCode'] == 0
assert receipt['receiptKind'] == 'DERIVED_FROM_OFFICIAL_CI_LOG_AND_DOWNLOADED_ARTIFACT'
assert receipt['rawReceiptInArtifact'] is False
assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
assert receipt['admission'] == 'pending-independent-review'
assert all(receipt[k] == facts[k] for k in ('bytes', 'sha256', 'gitBlob'))
assert receipt['runtimeFiles'] == candidate['files'] and receipt['runtimeBytes'] == candidate['bytes']
assert receipt['completeInventoryInArtifact'] is True and receipt['admittedInventorySelfReference'] is False
metadata = json.loads((HERE / 'derived-receipt-metadata.json').read_bytes())
node_program = '''import fs from 'node:fs'; import {runtimeCandidateReceipt20261208} from './scripts/lib/runtime-candidate-receipt-20261208.mjs';
const raw=fs.readFileSync(process.argv[1]); const meta=JSON.parse(fs.readFileSync(process.argv[2]));
process.stdout.write(JSON.stringify(runtimeCandidateReceipt20261208(raw,meta),null,2)+'\\n');'''
reproduced = subprocess.check_output(['node', '--input-type=module', '-e', node_program,
    str(HERE / 'runtime-inputs.candidate.json'), str(HERE / 'derived-receipt-metadata.json')], cwd=REPO)
assert reproduced == receipt_raw
assert metadata['artifactId'] == str(artifact['id']) and metadata['workflowJobId'] == str(job['id'])
assert metadata['workflowRunId'] == str(run['id'])

report = {
    'schemaVersion': 1, 'status': 'PASS_INDEPENDENT_ROOT_REVIEW',
    'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'reviewer': 'root', 'sourceCommit': SOURCE,
    'sourceTree': git('rev-parse', SOURCE + '^{tree}').decode().strip(),
    'sourceAppTree': git('rev-parse', SOURCE + ':app').decode().strip(),
    'comparisonSource': OLD_SOURCE, 'previousAdmissionCommit': OLD_ADMISSION,
    'officialRunId': run['id'], 'officialJobId': job['id'], 'officialArtifactId': artifact['id'],
    'githubApiIndependentlyRead': True, 'apiSnapshot': 'camp-cargo-323774a6/official-api-evidence.json',
    'originalArchive': fact(archive), 'archiveDigestAndSizeMatchGithub': True,
    'archiveCrcChecked': True, 'archiveMembers': ['runtime-inputs.json'],
    'candidate': facts, 'candidateIsExactZipMember': True, 'candidateReserialized': False,
    'runtimeFiles': candidate['files'], 'runtimeBytes': candidate['bytes'],
    'added': added, 'modified': modified, 'removed': removed,
    'unchangedInventoryRowsAndSourceGitObjects': len(unchanged),
    'unchangedPublicEntries': len(public), 'changedSourceBytes': changed,
    'allApplicationFilesIncluded': True, 'applicationFiles': len(application),
    'scopeAndBaselineIdentical': True, 'protectedFiles': protected,
    'receipt': fact(receipt_raw), 'receiptKind': receipt['receiptKind'],
    'rawReceiptInArtifact': False, 'receiptReproducedWithUnchangedBoundedFunction': True,
    'receiptPriorStatusPreserved': True, 'producerWritePassed': True,
    'followingCheckRejectedOnlyPreviousInventory': True, 'officialJobConclusion': 'failure',
    'lintBuildAndBrowserInProducerJob': 'skipped',
    'runtimeGeneratorExecutedByReview': False, 'runtimeGameplayExecutedByReview': False,
    'humanArtReview': 'NOT_GRANTED_BY_THIS_REVIEW',
    'decision': 'Candidate may be admitted in a documentation-only direct child of the source after preservation of the preceding admission.',
    'unchangedBytesMethod': 'Inventory rows and Git mode/type/blob identity against the previous admitted generation source; large unchanged contents are not downloaded again.',
}
(HERE / 'root-review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({k: report[k] for k in ('status', 'sourceCommit', 'candidate', 'runtimeFiles',
    'runtimeBytes', 'added', 'modified', 'unchangedPublicEntries')}, ensure_ascii=False))
