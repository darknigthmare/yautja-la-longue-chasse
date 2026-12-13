"""Read the official S2 candidate and compare its bytes with published Git objects.

This script never generates an inventory and never writes to the repository or
to the admitted inventory. Its output is a byte review, not an admission.
"""
from pathlib import Path
import argparse
import hashlib
import json
import os
import subprocess

SOURCE = '70d8f6f58d964b885b858bd61bc6a830b9ae7904'
TREE = '45bb4a74646d21cb58617f093d4083ee68c41ad9'
BASE = '47e43fe35612d761af98f25980b3b424db43290c'
PREVIOUS_SOURCE = '74a2032654278ad877e38f68ececc9d2a208ab14'
REPO = Path('/workspace/scratch/60a4955ce4c8/yautja-planets-v3')
PREP = Path('/workspace/scratch/60a4955ce4c8/planetary-v2-admission-prep')
OUT = Path('/workspace/scratch/60a4955ce4c8/planetary-v2-independent-review-s2')
ADMISSION = 'docs/qa/current-integration-20261208/'
ENV = {**os.environ, 'GIT_NO_LAZY_FETCH': '1'}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=REPO, env=ENV)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def pin(raw):
    return {'bytes': len(raw), 'sha256': sha(raw), 'gitBlob': blob(raw)}


def tree(ref):
    result = {}
    for item in git('ls-tree', '-r', '-z', '--full-tree', ref).split(b'\0'):
        if not item:
            continue
        info, name = item.split(b'\t', 1)
        mode, kind, object_id = info.decode().split()
        result[name.decode()] = {'mode': mode, 'type': kind, 'gitBlob': object_id}
    return result


def regular(row):
    return row is not None and row['type'] == 'blob' and row['mode'] in ['100644', '100755']


def local(name):
    return isinstance(name, str) and bool(name) and not name.startswith('/') and '\\' not in name and '\0' not in name and all(part not in ['', '.', '..'] for part in name.split('/'))


parser = argparse.ArgumentParser()
parser.add_argument('candidate', type=Path)
args = parser.parse_args()
source_metadata = json.loads((OUT / 'source-commit.github.json').read_bytes())
assert source_metadata['sha'] == SOURCE
assert source_metadata['tree']['sha'] == TREE
assert [item['sha'] for item in source_metadata['parents']] == ['ea096803dab2b37b32d1e30ba968820dd75714da']
candidate_raw = args.candidate.read_bytes()
candidate = json.loads(candidate_raw)
old_raw = (PREP / 'runtime-inputs.previous.json').read_bytes()
assert pin(old_raw) == {
    'bytes': 1297106,
    'sha256': '2d10352a02539aeb35fea216161bb529939f769fc4877fce98263724987748de',
    'gitBlob': '2091d60d9c7d5977767e55cbfec5b2a48c8d2ca1',
}
previous = json.loads(old_raw)
assert set(candidate) == {'scope', 'baseline', 'files', 'bytes', 'entries'}
assert candidate['scope'] == previous['scope']
assert candidate['baseline'] == previous['baseline']
assert type(candidate['files']) is int and candidate['files'] > 0
assert type(candidate['bytes']) is int and candidate['bytes'] > 0
assert len(candidate['entries']) == candidate['files']
paths = []
for row in candidate['entries']:
    assert set(row) == {'path', 'bytes', 'sha256'}
    assert local(row['path']) and not row['path'].startswith(ADMISSION), row['path']
    assert type(row['bytes']) is int and row['bytes'] >= 0
    assert isinstance(row['sha256'], str) and len(row['sha256']) == 64 and all(c in '0123456789abcdef' for c in row['sha256'])
    paths.append(row['path'])
assert paths == sorted(set(paths)), 'Candidate paths must be unique and sorted'
assert sum(row['bytes'] for row in candidate['entries']) == candidate['bytes']

base_tree, current_tree, admitted_source_tree = tree(BASE), tree(TREE), tree(PREVIOUS_SOURCE)
old_rows = {row['path']: row for row in previous['entries']}
new_rows = {row['path']: row for row in candidate['entries']}
added = sorted(new_rows.keys() - old_rows.keys())
removed = sorted(old_rows.keys() - new_rows.keys())
modified = sorted(name for name in old_rows.keys() & new_rows.keys() if old_rows[name] != new_rows[name])
unchanged = sorted(name for name in old_rows.keys() & new_rows.keys() if old_rows[name] == new_rows[name])
for name in old_rows:
    assert regular(admitted_source_tree.get(name)), name
    assert admitted_source_tree[name] == base_tree.get(name), 'Base changed an admitted source object: ' + name
for name in unchanged:
    assert regular(current_tree.get(name)), name
    assert base_tree[name] == current_tree[name], 'Unchanged row has a different Git object: ' + name
for name in removed:
    assert name not in current_tree, 'Removed inventory input still exists at source: ' + name
verified = []
for name in sorted(added + modified):
    source_object = current_tree.get(name)
    assert regular(source_object), 'Missing regular source object: ' + name
    raw = git('cat-file', 'blob', source_object['gitBlob'])
    actual = pin(raw)
    assert actual['gitBlob'] == source_object['gitBlob'], name
    assert {'path': name, 'bytes': actual['bytes'], 'sha256': actual['sha256']} == new_rows[name], name
    verified.append({'path': name, 'change': 'added' if name in added else 'modified',
                     'before': old_rows.get(name), 'after': new_rows[name], **source_object,
                     'rawSourceBytesRehashed': True})

application_paths = sorted(name for name in current_tree if name.startswith('app/'))
assert all(regular(current_tree[name]) for name in application_paths)
assert application_paths == sorted(name for name in new_rows if name.startswith('app/')), 'Application source coverage is incomplete'
protected = json.loads((OUT / 'source-tree-precheck.json').read_bytes())['protectedGateObjectsUnchanged']
for row in protected:
    name = row['path']
    assert base_tree[name] == current_tree[name] == {key: row[key] for key in ['mode', 'type', 'gitBlob']}, name
assert {p: row for p, row in base_tree.items() if p.startswith(ADMISSION)} == {p: row for p, row in current_tree.items() if p.startswith(ADMISSION)}
historical = 'docs/qa/current-integration-20261103/runtime-inputs.json'
assert base_tree[historical] == current_tree[historical]

archive = json.loads((PREP / 'previous-admission-archive.preliminary.json').read_bytes())
assert archive['sourceV2'] is None and archive['admissionPerformed'] is False
assert archive['archiveReadCommit'] == BASE and archive['fileCount'] == 43
assert archive['fileBytes'] == 17585184
for row in archive['files']:
    raw = (PREP / row['archive']).read_bytes()
    assert pin(raw) == {key: row[key] for key in ['bytes', 'sha256', 'gitBlob']}, row['path']
    assert base_tree[row['path']]['gitBlob'] == row['gitBlob'], row['path']
    assert base_tree[row['path']]['mode'] == row['gitMode'], row['path']

report = {
    'schemaVersion': 1,
    'status': 'GIT_BYTE_REVIEW_PASS_PENDING_OFFICIAL_PROVENANCE',
    'reviewer': 'planet_repo_audit independent agent',
    'sourceCommit': SOURCE,
    'sourceTree': TREE,
    'sourceAppTree': git('rev-parse', TREE + ':app').decode().strip(),
    'baseCommit': BASE,
    'previousGenerationSource': PREVIOUS_SOURCE,
    'candidate': {'path': str(args.candidate), **pin(candidate_raw), 'runtimeFiles': candidate['files'], 'runtimeBytes': candidate['bytes']},
    'previousInventory': pin(old_raw),
    'comparison': {'added': len(added), 'modified': len(modified), 'removed': len(removed),
                   'identicalInventoryRowsAndGitObjects': len(unchanged),
                   'unchangedPublicEntries': sum(name.startswith('public/') for name in unchanged),
                   'entryByteDelta': candidate['bytes'] - previous['bytes'],
                   'scopeAndBaselineIdentical': True, 'allChangedSourceBlobsVerified': True,
                   'completeApplicationSourceCoverage': True, 'candidateDoesNotAdmitItself': True},
    'added': added,
    'modified': modified,
    'removed': removed,
    'verifiedSourceBlobs': verified,
    'unchangedProtectedGates': protected,
    'previousAdmissionArchiveVerified': {'files': 43, 'bytes': 17585184, 'sourceV2StillNull': True},
    'historical20261103InventoryUnchanged': True,
    'previousAdmissionTreeUnchanged': True,
    'sourceReadMethod': 'Read exact changed Git blobs; compare every unchanged row and its mode/type/blob triple to the admitted source. No substitute inputs and no local snapshot generation.',
    'planetaryPublicPathsInCandidate': [name for name in paths if name.startswith('public/game/planetary-')],
    'planetaryTestPathsInCandidate': [name for name in paths if name.startswith('tests/planetary-')],
    'localFullSnapshotExecuted': False,
    'admissionPerformed': False,
}
(OUT / 'candidate-git-byte-review.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({'status': report['status'], 'candidate': report['candidate'], 'comparison': report['comparison'], 'admissionPerformed': False}, indent=2))
