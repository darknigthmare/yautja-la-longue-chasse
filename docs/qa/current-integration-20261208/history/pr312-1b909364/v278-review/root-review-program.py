import hashlib
import json
import pathlib
import stat
import subprocess
import sys
import zipfile
from datetime import datetime, timezone

ROOT = pathlib.Path('/workspace/scratch/56ef028fbb44/yautja-vocalisations')
WORK = pathlib.Path(__file__).parent
SOURCE = '648a12082152edb9309630912ac0dfdde391e50b'
TREE = '194970d69621a43be1657eae22d6634e564cdb39'
BASE = 'daca980d071ca43e1b1a2656bd7d34f39136dc9c'
RUN = 48503918465

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def blob_sha(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)

def git_tree(ref):
    result = {}
    for line in git('ls-tree', '-r', '-z', '--full-tree', ref).split(b'\0'):
        if not line:
            continue
        meta, name = line.split(b'\t', 1)
        mode, kind, value = meta.decode().split(' ')
        result[name.decode()] = {'mode': mode, 'type': kind, 'blob': value}
    return result

def safe(name):
    return bool(name) and not name.startswith('/') and '\\' not in name and all(x not in ('', '.', '..') for x in name.split('/'))

def write(name, data):
    (WORK/name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')

zip_path = pathlib.Path(sys.argv[1])
remote = json.loads(pathlib.Path(sys.argv[2]).read_text())
artifact, run, jobs = remote['artifact'], remote['run'], remote['jobs']['jobs']
assert run['id'] == RUN and run['head_sha'] == SOURCE and run['head_commit']['tree_id'] == TREE
assert run['path'] == '.github/workflows/assets-raccords-20261120.yml'
assert artifact['workflow_run']['id'] == RUN and artifact['workflow_run']['head_sha'] == SOURCE
assert artifact['name'] == 'asset-raccords-runtime-' + SOURCE
raw_zip = zip_path.read_bytes()
assert len(raw_zip) == artifact['size_in_bytes']
assert 'sha256:' + sha(raw_zip) == artifact['digest']
job = next(x for x in jobs if x['name'] == 'Official current runtime candidate and required inventory check')
assert job['head_sha'] == SOURCE
for name in ['Generate the candidate only through the official V113 program', 'Reproduce the candidate and fingerprint the exact current source']:
    step = next(x for x in job['steps'] if x['name'] == name)
    assert step['conclusion'] == 'success', name

with zipfile.ZipFile(zip_path) as archive:
    members = archive.infolist()
    assert len({x.filename for x in members}) == len(members)
    assert archive.testzip() is None
    for member in members:
        name = member.filename.rstrip('/') if member.is_dir() else member.filename
        assert safe(name), name
        assert not stat.S_ISLNK(member.external_attr >> 16), name
    def item(suffix):
        matches = [x for x in members if x.filename.endswith('/' + suffix) or x.filename == suffix]
        assert len(matches) == 1, (suffix, [x.filename for x in matches])
        return archive.read(matches[0])
    raw_candidate = item('runtime-inputs.candidate.json')
    raw_receipt = item('runtime-generator-receipt.json')
    raw_current = item('current-source-check.log')
    raw_reproduction = item('runtime-reproduction.log')
    # Extraction follows path, duplicate-name and symlink validation above.
    target = WORK/'official-extracted'
    target.mkdir(exist_ok=True)
    archive.extractall(target)

receipt = json.loads(raw_receipt)
candidate = json.loads(raw_candidate)
assert receipt['sourceCommit'] == SOURCE
assert str(receipt['workflowRunId']) == str(RUN)
assert str(receipt['workflowRunAttempt']) == str(run['run_attempt'])
assert receipt['officialGenerator'] == 'scripts/snapshot-runtime-v113.mjs'
assert receipt['exitCode'] == 0 and receipt['committedInventoryUnchanged'] is True
assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
assert receipt['admission'] == 'pending-independent-review'
assert receipt['completeInventoryInArtifact'] is True and receipt['admittedInventorySelfReference'] is False
assert receipt['bytes'] == len(raw_candidate) and receipt['sha256'] == sha(raw_candidate)
assert receipt['gitBlob'] == blob_sha(raw_candidate)
entries = candidate['entries']
paths = [x['path'] for x in entries]
assert paths == sorted(paths) and len(paths) == len(set(paths))
assert all(safe(x) for x in paths)
assert candidate['files'] == receipt['runtimeFiles'] == len(entries)
assert candidate['bytes'] == receipt['runtimeBytes'] == sum(x['bytes'] for x in entries)
assert all(not x.startswith('docs/qa/current-integration-20261208/') for x in paths)
reproduction = json.loads(raw_reproduction.decode().strip())
assert reproduction['status'] == 'PASS' and reproduction['bytes'] == len(raw_candidate) and reproduction['sha256'] == sha(raw_candidate)
current = json.loads(raw_current.decode().strip())
root_current = json.loads((WORK/'root-current-source-check.log').read_text().strip())
assert current == root_current and current['sourceRef'] == SOURCE
assert current['currentSourceCovered'] is True and current['runtimeExecuted'] is False

previous_raw = (WORK/'previous/runtime-inputs.json').read_bytes()
previous = json.loads(previous_raw)
previous_admission_raw = (WORK/'previous/admission.json').read_bytes()
previous_admission = json.loads(previous_admission_raw)
assert previous_admission['sourceCommit'] == BASE
assert sha(previous_raw) == '4c88f56e0f52ac36b9cbd1099ab2fc1b743ac62685b794db0bf7ca69e481d029'
assert {k:v for k,v in previous.items() if k not in ('files','bytes','entries')} == {k:v for k,v in candidate.items() if k not in ('files','bytes','entries')}
old_rows, new_rows = ({x['path']: x for x in value['entries']} for value in (previous, candidate))
old_tree, new_tree = git_tree(BASE), git_tree(SOURCE)
added, removed, changed, unchanged, direct = [], [], [], [], []
for path in sorted(set(old_rows) | set(new_rows)):
    if path not in new_rows:
        removed.append(path)
        continue
    row = new_rows[path]
    tree_row = new_tree[path]
    assert tree_row['type'] == 'blob' and tree_row['mode'] in ('100644','100755'), path
    if path in old_rows and old_rows[path] == row:
        assert old_tree[path] == tree_row, path
        unchanged.append(path)
    else:
        (changed if path in old_rows else added).append(path)
        raw = git('cat-file','blob',tree_row['blob'])
        assert row == {'path':path,'bytes':len(raw),'sha256':sha(raw)}, path
        assert blob_sha(raw) == tree_row['blob']
        direct.append({**row,'gitBlob':tree_row['blob'],'status':'MATCH'})
assert not added and not removed
expected = {'app/game/HuntCanvas.tsx','app/game/systems/mimicryAudioV275.ts','app/game/systems/sceneAudio.ts','app/game/systems/yautjaVocalAudio.ts','.github/workflows/modular-weapons-gameplay.yml','scripts/test-phg-continuation-v276.mjs','tests/mimicry-audio-v275.test.mjs','docs/gameplay/mimicry-audio-v275-20261209.md','docs/gameplay/reprise-vocalisations-phg-v277-20261209.md'}
assert set(changed) == expected, changed
app_paths = {x for x in new_tree if x.startswith('app/')}
assert app_paths <= set(paths)
declaration = json.loads(git('show',SOURCE+':scripts/runtime-v113-inputs.json'))
assert set(declaration['sourceInputs']) <= set(paths)
native = [x for x in paths if x.startswith(('public/','art-source/'))]
assert set(native) <= set(unchanged)
subprocess.run(['git','merge-base','--is-ancestor',BASE,SOURCE],cwd=ROOT,check=True)
historical = [x for x in new_tree if x.startswith('docs/qa/current-integration-20261103/')]
assert all(new_tree[x] == old_tree[x] for x in historical)
for protected in receipt['protectedInventories']:
    raw = git('show',SOURCE+':'+protected['path'])
    assert len(raw) == protected['bytes'] and sha(raw) == protected['sha256']

report = {
    'schemaVersion':1,'status':'ROOT_INDEPENDENT_BYTE_REVIEW_PASS',
    'reviewedAtUtc':datetime.now(timezone.utc).isoformat(),
    'sourceCommit':SOURCE,'sourceTree':TREE,'workflowRunId':RUN,
    'jobId':job['id'],'artifactId':artifact['id'],
    'zip':{'bytes':len(raw_zip),'sha256':sha(raw_zip),'crc':'PASS','safeUniquePaths':True,'digestMatchesGitHub':True},
    'candidate':{'bytes':len(raw_candidate),'sha256':sha(raw_candidate),'gitBlob':blob_sha(raw_candidate),'files':len(entries),'entryBytes':candidate['bytes']},
    'baselineSourceCommit':BASE,'baselineInventorySha256':sha(previous_raw),
    'unchangedRowsAndGitObjects':len(unchanged),'added':added,'changed':changed,'removed':removed,
    'directlyHashed':len(direct),'hashedBytes':sum(x['bytes'] for x in direct),
    'historicalFilesUnchanged':len(historical),'nativeRowsUnchanged':len(native),'nativeChanged':[],
    'allAppFilesCovered':len(app_paths),'declaredInputsCovered':len(declaration['sourceInputs']),
    'sourceFingerprint':current,
    'ancestry':{'previousSourceIsAncestor':True,'command':['git','merge-base','--is-ancestor',BASE,SOURCE],'exitCode':0},
    'retainedPriorSourceHeads':{'count':previous_admission['retainedSourcePrHeads'],'method':'Transitive ancestry through the byte-preserved prior independent admission and its retained source heads','previousAdmissionSha256':sha(previous_admission_raw)},
    'receiptPreservedRaw':True,'rawReceiptSha256':sha(raw_receipt),
    'runtimeGameplayExecutedByThisReview':False,'artworkCertified':False,
    'scope':'Exact official declared runtime inventory, direct hashes for every changed row, unchanged Git objects for the remainder, source fingerprint and retained prior ancestry. Gameplay and artwork qualification remain separate.'
}
write('root-review.json',report)
write('candidate-git-byte-review.json',direct)
print(json.dumps({k:report[k] for k in ['status','candidate','unchangedRowsAndGitObjects','changed','sourceFingerprint']},ensure_ascii=False))
