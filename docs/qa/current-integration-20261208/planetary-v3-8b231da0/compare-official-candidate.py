"""Read exact official candidate bytes; write only a separate review report.

Usage: python compare-official-candidate.py /path/to/extracted/runtime-inputs.json
ZIP/run/job provenance must be reviewed separately. This does not admit bytes.
"""
from pathlib import Path
import hashlib
import json
import os
import posixpath
import re
import subprocess
import sys

AREA = Path('/tmp/planetary-v3-admission-review-24f872a9a2b1')
ROOT = Path('/workspace/scratch/24f872a9a2b1/yautja-planets')
SOURCE = '8b231da0f4eb6768df0185f0a6de7b266b076617'
ENV = {**os.environ, 'GIT_NO_LAZY_FETCH': '1'}
assert len(sys.argv) == 2, __doc__
candidate_path = Path(sys.argv[1]).resolve()
raw = candidate_path.read_bytes()
digest = hashlib.sha256(raw).hexdigest()
assert len(raw) == 1301124
assert digest == 'cb66dfb4a797a90f34fcd1776b7b94ed7c49eb76b24716ec7d20ef1a9d87398d'
new = json.loads(raw)
old = json.loads((AREA / 'published-D/runtime-inputs.json').read_bytes())
precheck = json.loads((AREA / 'source-delta-precheck.json').read_bytes())
assert precheck['sourceCommit'] == SOURCE
assert set(new) == set(old) == {'scope', 'baseline', 'files', 'bytes', 'entries'}
assert new['scope'] == old['scope'] and new['baseline'] == old['baseline']
delta = {row['path']: row for row in precheck['delta']}
old_rows = {row['path']: row for row in old['entries']}
rows = {}
for row in new['entries']:
    assert set(row) == {'path', 'bytes', 'sha256'}
    path = row['path']
    assert isinstance(path, str) and path and not path.startswith('/') and '\\' not in path
    assert posixpath.normpath(path) == path and all(p not in ('', '.', '..') for p in path.split('/'))
    assert not path.startswith('docs/qa/current-integration-20261208/')
    assert type(row['bytes']) is int and row['bytes'] >= 0
    assert re.fullmatch('[0-9a-f]{64}', row['sha256'])
    assert path not in rows
    rows[path] = row
assert list(rows) == sorted(rows)
assert new['files'] == len(rows) == precheck['sourceDerivedExpectation']['files']
assert new['bytes'] == sum(row['bytes'] for row in rows.values()) == precheck['sourceDerivedExpectation']['inputBytes']
assert set(rows) == set(old_rows) | set(delta)
assert not set(old_rows) - set(rows)

tree = {}
out = subprocess.check_output(['git', '-C', str(ROOT), 'ls-tree', '-rz', SOURCE], env=ENV)
for record in out.split(b'\0'):
    if not record:
        continue
    meta, path = record.split(b'\t', 1)
    mode, kind, blob = meta.decode().split()
    tree[path.decode()] = {'mode': mode, 'type': kind, 'gitBlob': blob}

for path, row in rows.items():
    assert tree[path]['type'] == 'blob' and tree[path]['mode'] in ('100644', '100755'), path
    if path not in delta:
        assert row == old_rows[path], path
        continue
    expected = delta[path]['after']
    assert tree[path] == {k: expected[k] for k in ('mode', 'type', 'gitBlob')}, path
    data = subprocess.check_output(['git', '-C', str(ROOT), 'cat-file', 'blob', tree[path]['gitBlob']], env=ENV)
    assert row['bytes'] == len(data) == expected['bytes'], path
    assert row['sha256'] == hashlib.sha256(data).hexdigest() == expected['sha256'], path
assert all(path in rows for path, meta in tree.items()
           if path.startswith('app/') and meta['type'] == 'blob' and meta['mode'] in ('100644', '100755'))

result = {
    'status': 'EXACT_CANDIDATE_BYTES_MATCH_SOURCE_PROVENANCE_REVIEW_STILL_REQUIRED',
    'sourceCommit': SOURCE, 'sourceTree': precheck['sourceTree'],
    'candidateBytes': len(raw), 'candidateSha256': digest,
    'candidateGitBlob': hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest(),
    'files': new['files'], 'inputBytes': new['bytes'],
    'added': [p for p, row in delta.items() if row['change'] == 'added'],
    'modified': [p for p, row in delta.items() if row['change'] == 'modified'],
    'removed': [], 'unchangedRows': len(rows) - len(delta),
    'unchangedPublicRows': sum(p.startswith('public/') and p not in delta for p in rows),
    'scopeAndBaselineIdentical': True, 'allRegularApplicationFilesIncluded': True,
    'officialProvenanceVerifiedByThisScript': False,
    'admissionPerformed': False, 'generatorExecuted': False,
    'candidateModifiedOrReserialized': False,
    'requiredSeparateChecks': [
        'Official run, job and artifact metadata bind the archive to this exact source.',
        'Downloaded ZIP size/digest and CRC match official metadata; exact member bytes match this candidate.',
        'Official write success and following check failure retain their historical statuses.',
        'Guard precheck and previous admission archives remain byte-exact.',
        'Root review, independent provenance review and separately authorized admission remain distinct.']}
target = Path('/workspace/scratch/24f872a9a2b1/official-v3/candidate-byte-comparison.json')
target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(result, ensure_ascii=False))
