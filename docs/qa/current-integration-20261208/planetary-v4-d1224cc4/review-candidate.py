"""Review retained official CI bytes and immutable Git objects; no generation."""
import datetime
import gzip
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys
import zipfile

HERE = pathlib.Path(__file__).resolve().parent
REPO = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path('/workspace/scratch/4d274cd880e5/yautja-planets')
CONFIG = json.loads((HERE / 'expected-source-delta.json').read_bytes())
SOURCE = CONFIG['sourceCommit']
SOURCE_TREE = CONFIG['sourceTree']
APP_TREE = CONFIG['sourceAppTree']
PARENT = CONFIG['sourceDirectParent']
PREVIOUS_ADMISSION = CONFIG['previousAdmissionCommit']
OLD_SOURCE = CONFIG['previousGenerationSource']
PREFIX = 'docs/qa/current-integration-20261208/'
EXPECTED_ADDED = CONFIG['expectedAdded']
EXPECTED_MODIFIED = CONFIG['expectedModified']
EXPECTED = sorted(EXPECTED_ADDED + EXPECTED_MODIFIED)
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
    return subprocess.check_output(['git', *args], cwd=REPO, env={**os.environ, 'GIT_NO_LAZY_FETCH': '1', 'GIT_OPTIONAL_LOCKS': '0'})


def facts(raw):
    return {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(),
            'gitBlob': hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()}


def tree(ref):
    result = {}
    for row in git('ls-tree', '-r', '-z', '--full-tree', ref).split(b'\0'):
        if row:
            meta, name = row.split(b'\t', 1)
            mode, kind, oid = meta.decode().split()
            result[name.decode()] = {'mode': mode, 'type': kind, 'gitBlob': oid}
    return result


def retained(name, admission_name=None):
    local = HERE / name
    if local.exists():
        return local.read_bytes()
    assert admission_name is not None, 'Missing retained proof: ' + name
    return (HERE.parent / admission_name).read_bytes()


assert git('rev-parse', SOURCE + '^{tree}').decode().strip() == SOURCE_TREE
assert git('rev-parse', SOURCE + ':app').decode().strip() == APP_TREE
assert git('show', '-s', '--format=%P', SOURCE).decode().strip() == PARENT
api = json.loads((HERE / 'official-api-evidence.json').read_bytes())
run, job, artifact = api['run'], api['job'], api['artifact']
producers = CONFIG['allowedProducers']
assert str(run['id']) in producers and run['head_sha'] == SOURCE and run['run_attempt'] == 1
producer = producers[str(run['id'])]
producer_job, artifact_prefix, producer_kind = producer['jobId'], producer['artifactPrefix'], producer['kind']
assert job['id'] == producer_job and job['run_id'] == run['id']
assert job['status'] == 'completed'
assert artifact['workflow_run']['id'] == run['id']
assert artifact['workflow_run']['head_sha'] == SOURCE and not artifact['expired']
assert artifact['name'] == artifact_prefix + SOURCE
archive_path = HERE / 'official-artifact.zip'
archive = archive_path.read_bytes()
assert len(archive) == artifact['size_in_bytes']
assert 'sha256:' + facts(archive)['sha256'] == artifact['digest']
with zipfile.ZipFile(archive_path) as z:
    assert z.testzip() is None
    members = z.namelist()
    candidate_member, = [p for p in members if pathlib.PurePosixPath(p).name in ['runtime-inputs.candidate.json', 'runtime-inputs.json']]
    receipt_members = [p for p in members if pathlib.PurePosixPath(p).name == 'runtime-generator-receipt.json']
    generator_members = [p for p in members if pathlib.PurePosixPath(p).name == 'runtime-generator.log']
    raw = z.read(candidate_member)
    if producer_kind == 'raccords':
        receipt_member, = receipt_members
        generator_member, = generator_members
        receipt_raw, generator_raw = z.read(receipt_member), z.read(generator_member)
    else:
        assert not receipt_members and not generator_members
        receipt_member, generator_member = None, None
        receipt_raw = retained('runtime-generator-receipt.json', 'runtime-generator-receipt.json')
        generator_raw = retained('runtime-generator.log', 'runtime-generator.log')
assert raw == retained('runtime-inputs.candidate.json', 'runtime-inputs.json')
assert receipt_raw == retained('runtime-generator-receipt.json', 'runtime-generator-receipt.json')
assert generator_raw == retained('runtime-generator.log', 'runtime-generator.log')
candidate, receipt = json.loads(raw), json.loads(receipt_raw)
old_raw = git('show', PREVIOUS_ADMISSION + ':' + PREFIX + 'runtime-inputs.json')
assert old_raw == git('show', SOURCE + ':' + PREFIX + 'runtime-inputs.json')
if (HERE / 'previous-admitted-runtime-inputs.json').exists():
    assert old_raw == (HERE / 'previous-admitted-runtime-inputs.json').read_bytes()
elif (HERE.parent / 'history/359cec26/runtime-inputs.json').exists():
    assert old_raw == (HERE.parent / 'history/359cec26/runtime-inputs.json').read_bytes()
assert facts(old_raw)['sha256'] == '779c42cba2c86d9c86953841108795ae075d47d725ede61b4ba756c879b4166c'
old = json.loads(old_raw)
assert set(candidate) == set(old) == {'scope', 'baseline', 'files', 'bytes', 'entries'}
assert candidate['scope'] == old['scope'] and candidate['baseline'] == old['baseline']
assert candidate['files'] == len(candidate['entries']) == CONFIG['expectedRuntimeFiles']
assert candidate['bytes'] == CONFIG['expectedRuntimeBytes']
assert candidate['bytes'] == sum(row['bytes'] for row in candidate['entries'])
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
assert added == EXPECTED_ADDED and removed == [] and modified == EXPECTED_MODIFIED
current_tree, old_tree = tree(SOURCE), tree(OLD_SOURCE)
changed, unchanged = [], []
for path, row in after.items():
    assert current_tree[path]['type'] == 'blob' and current_tree[path]['mode'] in ('100644', '100755')
    if path in EXPECTED:
        actual = facts(git('show', SOURCE + ':' + path))
        assert actual['gitBlob'] == current_tree[path]['gitBlob']
        assert actual['bytes'] == row['bytes'] and actual['sha256'] == row['sha256']
        changed.append({'path': path, **actual})
    else:
        assert row == before[path] and current_tree[path] == old_tree[path]
        unchanged.append(path)
assert len(unchanged) == CONFIG['expectedUnchangedRows']
public = [p for p in after if p.startswith('public/')]
assert len(public) == 1796 and all(p in unchanged for p in public)
application = {p for p, o in current_tree.items() if p.startswith('app/') and o['type'] == 'blob'}
assert len(application) == CONFIG['expectedAppFiles'] and application <= after.keys()
assert sorted(p for p in set(current_tree) | set(old_tree)
              if p.startswith('app/') and current_tree.get(p) != old_tree.get(p)) == EXPECTED
protected = []
for p in PROTECTED:
    assert current_tree[p] == old_tree[p]
    protected.append({'path': p, **facts(git('show', SOURCE + ':' + p))})
# The canonical inventory does not include every PNG in the repository.
# Six reused common sheets are independently bound to source Git objects.
png_proof = []
for slug in ['interplanetary-scavenger', 'spore-tick', 'colonial-patrol',
             'weyland-security-synth', 'wandering-xeno-drone', 'bad-blood-scout']:
    p = 'public/game/sprites/v8/ecology/common/' + slug + '-sheet.png'
    assert current_tree[p] == old_tree[p]
    local = REPO / p
    raw_png = local.read_bytes() if local.exists() else git('show', SOURCE + ':' + p)
    observed = facts(raw_png)
    assert observed['gitBlob'] == current_tree[p]['gitBlob']
    png_proof.append({'path': p, **observed, 'inCanonicalInventory': p in after,
                      'sourceAndPreviousGitObjectIdentical': True})
assert [r['path'].split('/')[-1] for r in png_proof if not r['inCanonicalInventory']] == [
    'spore-tick-sheet.png', 'colonial-patrol-sheet.png',
    'weyland-security-synth-sheet.png', 'bad-blood-scout-sheet.png']
candidate_facts = facts(raw)
assert receipt['sourceCommit'] == SOURCE and receipt['exitCode'] == 0
assert receipt['officialGenerator'] == 'scripts/snapshot-runtime-v113.mjs'
assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
assert receipt['admission'] == 'pending-independent-review'
assert receipt['workflowRunId'] == str(run['id']) and receipt['workflowRunAttempt'] == str(run['run_attempt'])
assert receipt['runtimeFiles'] == candidate['files'] and receipt['runtimeBytes'] == candidate['bytes']
assert all(receipt[k] == candidate_facts[k] for k in ('bytes', 'sha256', 'gitBlob'))
assert receipt['completeInventoryInArtifact'] is True and receipt['admittedInventorySelfReference'] is False
if producer_kind == 'raccords':
    assert receipt['committedInventoryUnchanged'] is True
    protected_inventory, = [p for p in receipt['protectedInventories'] if p['path'] == PREFIX + 'runtime-inputs.json']
    assert all(protected_inventory[k] == facts(old_raw)[k] for k in ('bytes', 'sha256'))
else:
    assert receipt['officialCheck']['exitCode'] == 1
    assert receipt['officialCheck']['expectedBytes'] == len(old_raw)
    assert receipt['officialCheck']['expectedSha256'] == facts(old_raw)['sha256']
    assert receipt['officialCheck']['currentBytes'] == len(raw)
    assert receipt['officialCheck']['currentSha256'] == candidate_facts['sha256']
log = ((HERE / 'official-job.log').read_text() if (HERE / 'official-job.log').exists()
       else gzip.decompress((HERE / 'official-job.log.gz').read_bytes()).decode())
write_line, = [line for line in (generator_raw.decode() if producer_kind == 'raccords' else log).splitlines()
               if '"status":"SNAPSHOT_WRITTEN"' in line]
write = json.loads(write_line[write_line.index('{'):])
assert all(write[k] == candidate_facts[k] for k in ('bytes', 'sha256'))
assert pathlib.PurePosixPath(write['path']).name == pathlib.PurePosixPath(candidate_member).name
assert SOURCE in log
if producer_kind == 'raccords':
    assert 'ASSET_RUNTIME_CANDIDATE_RECEIPT ' in log
else:
    assert receipt['receiptKind'] == 'DERIVED_FROM_OFFICIAL_CI_LOG_AND_DOWNLOADED_ARTIFACT'
    assert receipt['rawReceiptInArtifact'] is False
    assert receipt['workflowJobId'] == str(job['id']) and receipt['artifactId'] == str(artifact['id'])
    assert ('SHIP_INTERIOR_QA_SOURCE_COMMIT: ' if producer_kind == 'interior' else 'POD_SYSTEMS_SOURCE_COMMIT: ') + SOURCE in log
    materialized_line, = [line for line in log.splitlines() if '"declaredPairs":800' in line and '"sourceAppTree"' in line]
    materialized = json.loads(materialized_line[materialized_line.index('{'):])
    assert materialized['sourceCommit'] == SOURCE and materialized['sourceAppTree'] == APP_TREE
    assert materialized['sourceInputsUnchanged'] is True
    metadata = json.loads((HERE / 'derived-receipt-metadata.json').read_bytes())
    program = "import fs from 'node:fs'; import {runtimeCandidateReceipt20261208} from './scripts/lib/runtime-candidate-receipt-20261208.mjs'; process.stdout.write(JSON.stringify(runtimeCandidateReceipt20261208(fs.readFileSync(process.argv[1]),JSON.parse(fs.readFileSync(process.argv[2]))),null,2)+'\\n');"
    candidate_path = HERE / 'runtime-inputs.candidate.json'
    if not candidate_path.exists():
        candidate_path = HERE.parent / 'runtime-inputs.json'
    reproduced = subprocess.check_output(['node', '--input-type=module', '-e', program, str(candidate_path), str(HERE / 'derived-receipt-metadata.json')], cwd=REPO)
    assert reproduced == receipt_raw
assert 'Runtime changed since V113 freeze;' in log
assert 'expected 1301654 bytes sha256=' + facts(old_raw)['sha256'] in log
assert 'current ' + str(len(raw)) + ' bytes sha256=' + candidate_facts['sha256'] in log
assert job['conclusion'] == 'failure'
for step in job['steps']:
    if producer_kind == 'raccords' and step['name'] in ['Generate the candidate only through the official V113 program',
                        'Reproduce the candidate and fingerprint the exact current source',
                        'Preserve the official bytes, generator receipt and materialization pins']:
        assert step['conclusion'] == 'success'
    if producer_kind == 'raccords' and step['name'] == 'Require the committed current inventory to match the official generator':
        assert step['conclusion'] == 'failure'
    if producer_kind == 'interior' and step['name'] == 'Generate and verify the canonical runtime inventory with the official script':
        assert step['conclusion'] == 'failure'

report = {
    'schemaVersion': 1, 'status': 'PASS_PRIMARY_OFFICIAL_CANDIDATE_REVIEW',
    'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'reviewer': 'planet_pr_audit', 'sourceCommit': SOURCE, 'sourceTree': SOURCE_TREE,
    'sourceAppTree': APP_TREE, 'sourceDirectParent': PARENT,
    'comparisonGenerationSource': OLD_SOURCE, 'previousAdmissionCommit': PREVIOUS_ADMISSION,
    'officialRunId': run['id'], 'officialRunAttempt': run['run_attempt'],
    'officialJobId': job['id'], 'officialArtifactId': artifact['id'],
    'officialJobConclusion': job['conclusion'],
    'archive': facts(archive), 'archiveDigestAndSizeMatchGithub': True,
    'archiveCrcChecked': True, 'archiveMembers': members,
    'candidateZipMember': candidate_member, 'receiptZipMember': receipt_member,
    'candidate': candidate_facts, 'candidateIsExactZipMember': True, 'candidateReserialized': False,
    'runtimeFiles': candidate['files'], 'runtimeBytes': candidate['bytes'],
    'added': added, 'modified': modified, 'removed': removed,
    'unchangedInventoryRowsAndSourceGitObjects': len(unchanged), 'unchangedPublicEntries': len(public),
    'changedSourceBytes': changed, 'allApplicationFilesIncluded': True,
    'applicationFiles': len(application), 'scopeAndBaselineIdentical': True,
    'protectedFiles': protected, 'separateCommonSpriteProof': png_proof,
    'canonicalInventoryIsNotAllRepositoryPNGs': True, 'receipt': facts(receipt_raw), 'rawReceiptInArtifact': producer_kind == 'raccords',
    'producerKind': producer_kind, 'generatorZipMember': generator_member,
    'receiptReproducedWithUnchangedBoundedFunction': producer_kind != 'raccords',
    'receiptPriorStatusPreserved': True, 'producerWritePassed': True,
    'followingCheckRejectedOnlyPreviousInventory': True,
    'runtimeGeneratorExecutedByReview': False, 'runtimeGameplayExecutedByReview': False,
    'humanArtReview': 'NOT_GRANTED_BY_THIS_REVIEW',
    'decision': 'Candidate bytes pass primary review; admission additionally requires independent/root review, retained source CI qualification, exact previous-admission preservation and final documentary-package approval.',
    'unchangedBytesMethod': 'Inventory row and Git mode/type/blob identity against the previous admitted generation source; unchanged large contents are not downloaded again.',
}
(HERE / 'primary-candidate-review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({k: report[k] for k in ['status', 'sourceCommit', 'candidate', 'runtimeFiles',
                                     'runtimeBytes', 'added', 'modified', 'removed']}, ensure_ascii=False))
