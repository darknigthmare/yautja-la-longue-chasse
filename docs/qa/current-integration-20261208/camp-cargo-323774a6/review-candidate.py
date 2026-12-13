"""Read exact official candidate bytes against admitted rows and public Git objects.
This program never calls the runtime generator and never writes an admission.
"""
import datetime
import hashlib
import json
import pathlib
import re
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
REPO = pathlib.Path('/workspace/scratch/24f872a9a2b1/yautja-planets')
SOURCE = '323774a60313772dfe65fc0eaafb34eeff3630ad'
BASE = '2f00adf86d07e29bdcf4a50a9ffb60a9202c4ec2'
ADMISSION = 'docs/qa/current-integration-20261208/'


def git(*args):
    return subprocess.check_output(['git', *args], cwd=REPO)


def fingerprint(raw):
    return {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(),
            'gitBlob': hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()}


def tree(ref):
    found = {}
    for entry in git('ls-tree', '-r', '-z', '--full-tree', ref).split(b'\0'):
        if not entry:
            continue
        header, name = entry.split(b'\t', 1)
        mode, kind, oid = header.decode().split(' ')
        found[name.decode()] = {'mode': mode, 'type': kind, 'gitBlob': oid}
    return found


def safe_path(value):
    return isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9._/-]+', value) and all(
        part not in ('', '.', '..') for part in value.split('/'))


candidate_path = pathlib.Path(sys.argv[1]).resolve()
receipt_path = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
raw = candidate_path.read_bytes()
candidate = json.loads(raw)
baseline_raw = git('show', BASE + ':' + ADMISSION + 'runtime-inputs.json')
baseline = json.loads(baseline_raw)
source_check = json.loads((HERE / 'source-binding-review.json').read_text())
assert source_check['sourceCommit'] == SOURCE
assert set(candidate) == set(baseline) == {'scope', 'baseline', 'files', 'bytes', 'entries'}
assert candidate['scope'] == baseline['scope']
assert candidate['baseline'] == baseline['baseline']
assert candidate['files'] == source_check['expectedRuntimeFiles'] == len(candidate['entries'])
assert candidate['bytes'] == source_check['expectedRuntimeBytes']
assert sum(row['bytes'] for row in candidate['entries']) == candidate['bytes']
names = [row['path'] for row in candidate['entries']]
assert names == sorted(set(names))
for row in candidate['entries']:
    assert set(row) == {'path', 'bytes', 'sha256'}
    assert safe_path(row['path']) and not row['path'].startswith(ADMISSION)
    assert type(row['bytes']) is int and row['bytes'] >= 0
    assert re.fullmatch(r'[a-f0-9]{64}', row['sha256'])
before = {row['path']: row for row in baseline['entries']}
after = {row['path']: row for row in candidate['entries']}
added = sorted(set(after) - set(before))
removed = sorted(set(before) - set(after))
modified = sorted(p for p in set(before) & set(after) if before[p] != after[p])
assert added == sorted(row['path'] for row in source_check['changes'] if row['status'] == 'A')
assert modified == sorted(row['path'] for row in source_check['changes'] if row['status'] == 'M')
assert not removed
source_tree, base_tree = tree(SOURCE), tree(BASE)
unchanged = []
source_bytes = []
for p, row in after.items():
    obj = source_tree[p]
    assert obj['mode'] in ('100644', '100755') and obj['type'] == 'blob'
    if p not in added and p not in modified:
        assert row == before[p]
        assert obj == base_tree[p]
        unchanged.append(p)
    else:
        facts = fingerprint(git('show', SOURCE + ':' + p))
        assert facts['bytes'] == row['bytes'] and facts['sha256'] == row['sha256']
        assert facts['gitBlob'] == obj['gitBlob']
        source_bytes.append({'path': p, **obj, **facts})
application = {p for p, obj in source_tree.items() if p.startswith('app/') and
               obj['type'] == 'blob' and obj['mode'] in ('100644', '100755')}
assert application <= set(after)
public = [p for p in after if p.startswith('public/')]
assert len(public) == 1796 and all(p in unchanged for p in public)
assert len(unchanged) == 6707
protected = []
for old in source_check['protectedFiles']:
    p = old['path']
    facts = fingerprint(git('show', SOURCE + ':' + p))
    assert facts == {k: old[k] for k in ('bytes', 'sha256', 'gitBlob')}
    assert source_tree[p] == base_tree[p]
    protected.append({'path': p, **facts})
assert len(protected) == 13
assert git('show', SOURCE + ':' + ADMISSION + 'runtime-inputs.json') == baseline_raw

receipt = None
if receipt_path:
    receipt_raw = receipt_path.read_bytes()
    receipt = json.loads(receipt_raw)
    facts = fingerprint(raw)
    assert receipt['sourceCommit'] == SOURCE
    assert receipt['officialGenerator'] == 'scripts/snapshot-runtime-v113.mjs'
    assert receipt['exitCode'] == 0
    assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
    assert receipt['admission'] == 'pending-independent-review'
    assert receipt['completeInventoryInArtifact'] is True
    assert receipt['admittedInventorySelfReference'] is False
    assert receipt['runtimeFiles'] == candidate['files']
    assert receipt['runtimeBytes'] == candidate['bytes']
    assert all(receipt[key] == facts[key] for key in ('bytes', 'sha256', 'gitBlob'))

report = {
    'schemaVersion': 1, 'status': 'PASS_EXACT_OFFICIAL_CANDIDATE_REQUIRES_INDEPENDENT_ADMISSION',
    'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'sourceCommit': SOURCE, 'sourceTree': source_check['sourceTree'],
    'sourceAppTree': source_check['sourceAppTree'], 'baseCommit': BASE,
    'candidatePath': str(candidate_path), 'candidate': fingerprint(raw),
    'runtimeFiles': candidate['files'], 'runtimeBytes': candidate['bytes'],
    'added': added, 'modified': modified, 'removed': removed,
    'unchangedRowsAndGitObjects': len(unchanged), 'unchangedPublicRowsAndGitObjects': len(public),
    'allApplicationFilesIncluded': True, 'applicationFiles': len(application),
    'scopeAndBaselineIdentical': True, 'candidateNamesSafeUniqueSorted': True,
    'changedSourceBytes': source_bytes, 'protectedFiles': protected,
    'receiptPath': str(receipt_path) if receipt_path else None,
    'receipt': fingerprint(receipt_path.read_bytes()) if receipt_path else None,
    'receiptProvidedAndValidated': receipt is not None,
    'rawReceiptInArtifact': receipt.get('rawReceiptInArtifact') if receipt else None,
    'receiptKind': receipt.get('receiptKind') if receipt else None,
    'generatorExecutedByReview': False,
    'candidateReserialized': False, 'admissionModified': False,
    'unchangedObjectMethod': 'Each unchanged candidate row equals the admitted row; mode, type and blob equal the admitted base and public source. Large unchanged resource bytes are not reread.',
    'limits': ['The original archive and producer job must be bound separately to this public source.',
               'Inventory evidence does not establish typecheck, production build, browser gameplay or artistic validation.',
               'A separate independent review and documentary admission must precede unchanged official check success.'],
}
(HERE / 'candidate-byte-review.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({key: report[key] for key in ('status', 'sourceCommit', 'candidate', 'runtimeFiles',
      'runtimeBytes', 'added', 'modified', 'unchangedRowsAndGitObjects', 'unchangedPublicRowsAndGitObjects')}))
