#!/usr/bin/env python3
"""Independent, read-only preparation. Does not generate or admit a V113 candidate."""
import datetime
import hashlib
import json
import os
import re
import stat
import subprocess
from pathlib import Path

REPO = Path('/workspace/scratch/56ef028fbb44/yautja-vocalisations')
OUT = Path('/workspace/scratch/56ef028fbb44/admission-review-v278')
SOURCE = '648a12082152edb9309630912ac0dfdde391e50b'
TREE = '194970d69621a43be1657eae22d6634e564cdb39'
PREVIOUS = 'daca980d071ca43e1b1a2656bd7d34f39136dc9c'
ENV = {**os.environ, 'GIT_NO_LAZY_FETCH': '1', 'GIT_OPTIONAL_LOCKS': '0'}
SCOPE = 'Tracked application, runtime/build configuration, scripts, tests and their fixtures, and the two affected CI workflows. This source fingerprint does not execute archived browser journeys, certify all artwork, qualify physical hardware or replace the separate workbook checks. Historical Homeworld publications keep their own documents and identities.'


def git(*args):
    return subprocess.run(['git', *args], cwd=REPO, env=ENV, check=True,
                          capture_output=True, timeout=30).stdout


def blob_sha(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def sha256(raw):
    return hashlib.sha256(raw).hexdigest()


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def save(name, value):
    raw = encoded(value)
    (OUT / name).write_bytes(raw)
    return {'path': name, 'bytes': len(raw), 'sha256': sha256(raw)}


def tree_map(commit):
    result = {}
    for row in git('ls-tree', '-r', '-z', '--full-tree', commit).split(b'\0'):
        if not row:
            continue
        meta, name = row.split(b'\t', 1)
        mode, kind, oid = meta.decode().split(' ')
        name = name.decode()
        assert name not in result
        result[name] = {'mode': mode, 'type': kind, 'blob': oid}
    return result


def in_source_scope(name):
    return bool(re.match(r'^(app|scripts|tests|build|worker)/', name) or re.fullmatch(
        r'(package(?:-lock)?\.json|(?:next|vite|eslint|postcss)\.config\.[a-z]+|tsconfig\.json|'
        r'\.openai/hosting\.json|\.github/workflows/(audit-v94|hunt-closure-v112)\.yml)', name))


def direct_bytes(name, entry, allow_checkout=True):
    assert entry['type'] == 'blob' and entry['mode'] in ['100644', '100755']
    assert not Path(name).is_absolute() and all(part not in ['', '.', '..'] for part in name.split('/'))
    target = REPO / name
    origin = 'git-blob'
    if allow_checkout and target.exists():
        current = REPO
        for i, part in enumerate(name.split('/')):
            current /= part
            mode = current.lstat().st_mode
            assert not stat.S_ISLNK(mode)
            assert stat.S_ISREG(mode) if i == len(name.split('/')) - 1 else stat.S_ISDIR(mode)
        raw = target.read_bytes()
        origin = 'regular-checkout-file'
    else:
        raw = git('cat-file', 'blob', entry['blob'])
    assert blob_sha(raw) == entry['blob'], f'Git blob mismatch: {name}'
    return raw, origin


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    assert git('rev-parse', 'HEAD').decode().strip() == SOURCE
    assert git('rev-parse', SOURCE + '^{tree}').decode().strip() == TREE
    git('merge-base', '--is-ancestor', PREVIOUS, SOURCE)
    current, old = tree_map(SOURCE), tree_map(PREVIOUS)
    source_paths = sorted(name for name in current if in_source_scope(name))
    index_paths = sorted(name.decode() for name in git('ls-files', '-z').split(b'\0')
                         if name and in_source_scope(name.decode()))
    assert source_paths == index_paths
    entries, origins, source_changes = [], {}, []
    for name in source_paths:
        raw, origin = direct_bytes(name, current[name])
        row = {'path': name, 'bytes': len(raw), 'sha256': sha256(raw)}
        entries.append(row)
        origins[origin] = origins.get(origin, 0) + 1
        if old.get(name) != current[name]:
            source_changes.append({**row, 'gitBlob': current[name]['blob'], 'mode': current[name]['mode'],
                                   'previousGitBlob': old.get(name, {}).get('blob'), 'readFrom': origin})
    fingerprint = {'schemaVersion': 1, 'sourceRef': SOURCE, 'scope': SCOPE, 'files': len(entries),
                   'bytes': sum(row['bytes'] for row in entries), 'entries': entries}
    fingerprint_file = save('source-inputs-independent.json', fingerprint)
    save('source-changes-independent.json', source_changes)
    save('current-tree-objects.json', current)
    save('previous-tree-objects.json', old)
    admission_dir = 'docs/qa/current-integration-20261208/'
    save('admission-tree-before.json', {name: row for name, row in current.items() if name.startswith(admission_dir)})
    previous_inventory_path = admission_dir + 'runtime-inputs.json'
    previous_raw, previous_origin = direct_bytes(previous_inventory_path, current[previous_inventory_path])
    (OUT / 'previous-runtime-inputs.raw.json').write_bytes(previous_raw)
    previous_inventory = json.loads(previous_raw)
    admission_raw, _ = direct_bytes(admission_dir + 'admission.json', current[admission_dir + 'admission.json'])
    admission = json.loads(admission_raw)
    assert admission['sourceCommit'] == PREVIOUS
    (OUT / 'previous-admission.raw.json').write_bytes(admission_raw)
    report = {
        'status': 'PREPARATION_ONLY_OFFICIAL_ARTIFACT_PENDING',
        'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'sourceCommit': SOURCE, 'sourceTree': TREE, 'previousSourceCommit': PREVIOUS,
        'previousSourceIsAncestor': True, 'officialGeneratorExecuted': False,
        'officialCurrentCheckerExecuted': False,
        'independentMethod': 'Independent Python scope enumeration from the committed Git tree and index, direct bytes from every available regular checkout source with Git SHA1 verification and SHA256. Sparse-only source blobs, if any, are read from exact Git objects and counted separately. No V113 candidate is produced.',
        'sourceFingerprint': {'files': fingerprint['files'], 'bytes': fingerprint['bytes'],
                              'inventorySha256': fingerprint_file['sha256'], 'readOrigins': origins},
        'sourceChanges': {'added': sum(row['previousGitBlob'] is None for row in source_changes),
                          'modified': sum(row['previousGitBlob'] is not None for row in source_changes),
                          'directlyHashed': len(source_changes)},
        'previousInventory': {'gitBlob': current[previous_inventory_path]['blob'], 'sha256': sha256(previous_raw),
                              'jsonBytes': len(previous_raw), 'files': previous_inventory['files'],
                              'runtimeBytes': previous_inventory['bytes'], 'readFrom': previous_origin},
        'rawGeneratorReceiptWillRemainPending': True,
        'admissionDecision': None,
    }
    local_check = OUT / 'official-current-local.log'
    if local_check.exists():
        checked = json.loads(local_check.read_bytes())
        assert checked['result'] == 'PASS_CURRENT_SOURCE_INPUTS'
        assert checked['sourceRef'] == SOURCE
        assert checked['files'] == fingerprint['files'] and checked['bytes'] == fingerprint['bytes']
        assert checked['inventorySha256'] == fingerprint_file['sha256']
        assert checked['runtimeExecuted'] is False and checked['historicalInventoryRewritten'] is False
        report['officialCurrentCheckerExecuted'] = True
        report['officialCurrentCheckerMatchesIndependent'] = True
        report['officialCurrentCheckerLogSha256'] = sha256(local_check.read_bytes())
    save('preparation.json', report)
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
