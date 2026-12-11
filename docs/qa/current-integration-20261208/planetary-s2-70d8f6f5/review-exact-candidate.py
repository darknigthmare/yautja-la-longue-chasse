from pathlib import Path
import json, hashlib, subprocess, os, zipfile, posixpath

root = Path('/tmp/yautja-planets-v3-60a4955ce4c8')
area = Path('/workspace/scratch/60a4955ce4c8/planetary-s2-root-review')
other = Path('/workspace/scratch/60a4955ce4c8/planetary-v2-independent-review-s2')
env = {**os.environ, 'GIT_NO_LAZY_FETCH': '1'}
def git(*args):
    return subprocess.check_output(['git', '-C', str(root), *args], env=env)
def listing(tree):
    out = {}
    for raw in git('ls-tree', '-rz', tree).split(b'\0'):
        if not raw: continue
        a, b = raw.split(b'\t', 1)
        mode, typ, sha = a.decode().split()
        out[b.decode()] = {'mode': mode, 'type': typ, 'sha': sha}
    return out

newtree = listing('45bb4a74646d21cb58617f093d4083ee68c41ad9')
oldtree = listing('451cb3402f82044b38a07d0bb56f9fd7b04e70b7')
basetree = listing('47e43fe35612d761af98f25980b3b424db43290c')
meta = json.loads((area / 'official-metadata.root.json').read_text())
artifact = meta['artifact']['artifacts'][0]
zipbytes = (other / 'official-artifact-70d8f6f5.zip').read_bytes()
assert len(zipbytes) == artifact['size_in_bytes']
assert hashlib.sha256(zipbytes).hexdigest() == artifact['digest'].split(':')[1]
assert artifact['workflow_run']['head_sha'] == meta['source'] == '70d8f6f58d964b885b858bd61bc6a830b9ae7904'
with zipfile.ZipFile(other / 'official-artifact-70d8f6f5.zip') as z:
    assert z.namelist() == ['runtime-inputs.json']
    assert z.testzip() is None
    candidate = z.read('runtime-inputs.json')
assert candidate == (other / 'runtime-inputs.candidate.json').read_bytes()
# The committed admission is read at the PR base. Its rows describe source
# 74a20326, whose own historical inventory necessarily predates its admission.
old = git('cat-file', 'blob', basetree['docs/qa/current-integration-20261208/runtime-inputs.json']['sha'])
assert hashlib.sha256(old).hexdigest() == '2d10352a02539aeb35fea216161bb529939f769fc4877fce98263724987748de'
a, b = json.loads(candidate), json.loads(old)
assert set(a) == set(b)
assert a['baseline'] == b['baseline'] and a['scope'] == b['scope']
def entries(obj):
    out, n = {}, 0
    for row in obj['entries']:
        assert set(row) == {'path', 'bytes', 'sha256'}
        p = row['path']
        assert p and '\\' not in p and not p.startswith('/') and posixpath.normpath(p) == p
        assert not any(t in ['.', '..', ''] for t in p.split('/'))
        assert not p.startswith('docs/qa/current-integration-20261208/')
        assert p not in out and isinstance(row['bytes'], int) and row['bytes'] >= 0
        assert len(row['sha256']) == 64
        int(row['sha256'], 16)
        out[p] = row
        n += row['bytes']
    assert obj['files'] == len(out) and obj['bytes'] == n
    assert list(out) == sorted(out)
    return out
na, ob = entries(a), entries(b)
assert not set(ob) - set(na)
unchanged, changed, added = [], [], []
for p, row in na.items():
    assert p in newtree and newtree[p]['type'] == 'blob' and newtree[p]['mode'] in ['100644', '100755']
    if ob.get(p) == row:
        assert newtree[p] == oldtree[p], p
        unchanged.append(p)
    else:
        data = git('cat-file', 'blob', newtree[p]['sha'])
        assert len(data) == row['bytes'], p
        assert hashlib.sha256(data).hexdigest() == row['sha256'], p
        assert hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest() == newtree[p]['sha'], p
        (changed if p in ob else added).append(p)
assert all(p in na for p, row in newtree.items() if p.startswith('app/') and row['type'] == 'blob' and row['mode'] in ['100644', '100755'])
protected = ['scripts/snapshot-runtime-v113.mjs', 'scripts/snapshot-runtime-v112.mjs', 'scripts/runtime-v113-inputs.json',
    'docs/v113-runtime-public-inputs.json', '.github/workflows/assets-raccords-20261120.yml',
    'scripts/materialize-asset-raccords-20261120.mjs', 'scripts/lib/runtime-candidate-receipt-20261208.mjs',
    '.github/workflows/ship-interior-25d.yml', 'scripts/lib/exact-runtime-materialization-20261209.mjs',
    'tests/runtime-candidate-receipt-20261208.test.mjs', 'tests/runtime-fingerprint-bounds-v113.test.mjs',
    'tests/production-evidence-v112.test.mjs', 'tests/production-evidence-v113.test.mjs']
assert all(newtree[p] == basetree[p] for p in protected)
assert all(v == newtree[p] for p, v in basetree.items() if p.startswith('docs/qa/current-integration-20261208/'))
log = (area / 'official-job-149555763461.root.log').read_text()
digest = hashlib.sha256(candidate).hexdigest()
assert '"status":"SNAPSHOT_WRITTEN"' in log and digest in log
assert 'current 1300420 bytes sha256=' + digest in log
out = {'status': 'REVIEWED_CANDIDATE_NOT_ADMITTED', 'source': meta['source'], 'sourceTree': meta['tree'],
    'previousSource': '74a2032654278ad877e38f68ececc9d2a208ab14', 'artifactId': artifact['id'],
    'artifactSha256': hashlib.sha256(zipbytes).hexdigest(), 'candidateBytes': len(candidate),
    'candidateSha256': digest, 'candidateGitBlob': hashlib.sha1(b'blob ' + str(len(candidate)).encode() + b'\0' + candidate).hexdigest(),
    'files': a['files'], 'inputBytes': a['bytes'], 'added': added, 'modified': changed, 'removed': [],
    'unchangedRowsAndObjects': len(unchanged), 'unchangedPublicRowsAndObjects': sum(p.startswith('public/') for p in unchanged),
    'allRegularApplicationFilesIncluded': True, 'protectedFilesUnchanged': protected,
    'previousAdmissionUnchangedAtSource': True, 'officialWrite': 'success',
    'officialCheck': 'failure against previous inventory; recomputed bytes match candidate',
    'scope': 'Independent exact official candidate, immutable Git objects and byte comparison; no local full generator execution.'}
(area / 'candidate-root-review.json').write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n')
(area / 'runtime-inputs.reviewed.json').write_bytes(candidate)
print(json.dumps({k: v for k, v in out.items() if k not in ['added', 'modified', 'protectedFilesUnchanged']}, ensure_ascii=False))
print({'added': len(added), 'modified': len(changed)})
