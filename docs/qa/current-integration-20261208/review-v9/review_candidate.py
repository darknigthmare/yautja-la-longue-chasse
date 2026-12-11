#!/usr/bin/env python3
"""Independent byte/delta review only; never generates or admits an inventory."""
import datetime
import hashlib
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(__file__).resolve().parent
BASE = 'd51d165e76fbd6731d8d6d38e4ee7270bc70e909'
SOURCE = 'b1b95cb70b925251f4edcd374646c47f3459d24c'
TREE = 'fc26bb1f4bf7d6ce7a01237b5dec82a4365343d3'
RUN = '48768225846'
BASE_INVENTORY = 'docs/qa/current-integration-20261208/runtime-inputs.json'
BASE_SHA = '300fa98fe638680702a7dd7ddd4b625a441a05a0ad267ef27bd102ad633a3a1c'
BASE_BLOB = '94daa058531c8e9e49ba0531da5d844f5d06b331'

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def blob_sha(raw):
    return hashlib.sha1(f'blob {len(raw)}\0'.encode() + raw).hexdigest()

def save(name, value):
    (OUT / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')

def regular_path(file):
    return isinstance(file, str) and file != '' and not file.startswith('/') and '\\' not in file and '\0' not in file and all(p not in ('', '.', '..') for p in file.split('/'))

def tree_map(commit):
    result = {}
    for row in git('ls-tree', '-r', '-z', commit).split(b'\0'):
        if not row:
            continue
        metadata, raw_path = row.split(b'\t', 1)
        mode, kind, oid = metadata.decode().split(' ')
        result[raw_path.decode()] = {'mode': mode, 'type': kind, 'gitBlob': oid}
    return result

def fingerprint_git_object(oid):
    process = subprocess.Popen(['git', 'cat-file', 'blob', oid], cwd=ROOT, stdout=subprocess.PIPE)
    digest, size = hashlib.sha256(), 0
    while True:
        chunk = process.stdout.read(256 * 1024)
        if not chunk:
            break
        digest.update(chunk)
        size += len(chunk)
    assert process.wait() == 0, oid
    return {'bytes': size, 'sha256': digest.hexdigest()}

def validate_inventory(inventory):
    assert isinstance(inventory['files'], int) and inventory['files'] > 0
    rows = inventory['entries']
    assert len(rows) == inventory['files']
    paths = [r['path'] for r in rows]
    assert paths == sorted(set(paths)), 'Unsorted or duplicate inventory paths'
    assert all(regular_path(p) for p in paths), 'Unsafe inventory path'
    assert all(not p.startswith('docs/qa/current-integration-20261208/') for p in paths), 'Admission self reference'
    for row in rows:
        assert isinstance(row['bytes'], int) and row['bytes'] >= 0
        assert re.fullmatch('[a-f0-9]{64}', row['sha256'])
    assert sum(r['bytes'] for r in rows) == inventory['bytes']
    return {r['path']: r for r in rows}

def main(candidate_path, receipt_path):
    source_tree = git('rev-parse', SOURCE + '^{tree}').decode().strip()
    assert source_tree == TREE
    base_raw = git('show', BASE + ':' + BASE_INVENTORY)
    assert len(base_raw) == 1379172 and sha(base_raw) == BASE_SHA and blob_sha(base_raw) == BASE_BLOB
    baseline = json.loads(base_raw)
    raw = candidate_path.read_bytes()
    candidate, receipt = json.loads(raw), json.loads(receipt_path.read_bytes())
    before, after = validate_inventory(baseline), validate_inventory(candidate)
    assert candidate['baseline'] == baseline['baseline']
    assert candidate['scope'] == baseline['scope']
    for key, expected in {
        'sourceCommit': SOURCE, 'workflowRunId': RUN, 'schemaVersion': 1,
        'status': 'CANDIDATE_GENERATED_NOT_ADMITTED', 'admission': 'pending-independent-review',
        'officialGenerator': 'scripts/snapshot-runtime-v113.mjs', 'exitCode': 0,
        'runtimeFiles': candidate['files'], 'runtimeBytes': candidate['bytes'],
        'bytes': len(raw), 'sha256': sha(raw), 'gitBlob': blob_sha(raw),
        'completeInventoryInArtifact': True, 'admittedInventorySelfReference': False,
        'committedInventoryUnchanged': True,
        'path': 'outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json',
    }.items():
        assert receipt[key] == expected, (key, receipt[key], expected)
    assert receipt['command'][1:] == ['scripts/snapshot-runtime-v113.mjs', '--write', receipt['path']]
    assert receipt['workflowRunAttempt'] == '1'
    old_tree, new_tree = tree_map(BASE), tree_map(SOURCE)
    missing, invalid = [], []
    for file in after:
        obj = new_tree.get(file)
        if not obj:
            missing.append(file)
        elif obj['type'] != 'blob' or obj['mode'] not in ['100644', '100755']:
            invalid.append(file)
    assert not missing and not invalid, (missing, invalid)
    added, removed, changed, same = [], [], [], []
    for file in sorted(set(before) | set(after)):
        if file not in before:
            added.append(file)
        elif file not in after:
            removed.append(file)
        elif before[file] != after[file]:
            changed.append(file)
        else:
            assert old_tree[file] == new_tree[file], ('Unchanged row but different Git object', file)
            same.append(file)
    assert not removed, removed
    assert all(not p.startswith(('public/', 'art-source/', 'docs/suivi-production/')) for p in changed), 'Historical native bytes changed'
    byte_rows = []
    for file in sorted(added + changed):
        actual = fingerprint_git_object(new_tree[file]['gitBlob'])
        assert actual == {k: after[file][k] for k in ['bytes', 'sha256']}, (file, actual, after[file])
        byte_rows.append({'path': file, **actual, **new_tree[file], 'change': 'added' if file in added else 'modified', 'status': 'MATCH'})
    declaration = json.loads(git('show', SOURCE + ':scripts/runtime-v113-inputs.json'))
    old_declaration = json.loads(git('show', BASE + ':scripts/runtime-v113-inputs.json'))
    assert declaration['schemaVersion'] == 1 and declaration['release'] == 'V113'
    assert len(declaration['sourceInputs']) == len(set(declaration['sourceInputs']))
    assert not (set(old_declaration['sourceInputs']) - set(declaration['sourceInputs']))
    assert not (set(declaration['sourceInputs']) - set(after))
    closure_report = json.loads((OUT / 'source-closure-review.json').read_text())
    closure_paths = json.loads((OUT / 'source-import-closure-paths.json').read_text())
    assert closure_report['sourceCommit'] == SOURCE and closure_report['status'] == 'EXACT_GIT_SOURCE_CLOSURE_RESOLVED'
    assert not (set(closure_paths) - set(after)), ('Real source import closure missing', sorted(set(closure_paths) - set(after)))
    app_paths = {p for p, obj in new_tree.items() if p.startswith('app/') and obj['type'] == 'blob' and obj['mode'] in ['100644', '100755']}
    assert not (app_paths - set(after)), sorted(app_paths - set(after))
    protected = set(p for p in old_tree if p.startswith(('docs/qa/current-integration-20261208/', 'docs/qa/current-integration-20261103/', 'docs/qa/reserve-continuation-v8-20261210/')))
    protected.update(['scripts/snapshot-runtime-v113.mjs', 'scripts/snapshot-runtime-v112.mjs', 'scripts/lib/runtime-candidate-receipt-20261208.mjs', 'scripts/lib/exact-runtime-materialization-20261209.mjs', 'scripts/materialize-asset-raccords-20261120.mjs', '.github/workflows/assets-raccords-20261120.yml', 'docs/v111-runtime-freeze.json', 'docs/v112-runtime-public-inputs.json', 'docs/v113-runtime-public-inputs.json'])
    for file in sorted(protected):
        assert old_tree[file] == new_tree[file], ('Protected Git object changed', file)
    for pin in receipt['protectedInventories']:
        current = git('show', SOURCE + ':' + pin['path'])
        assert len(current) == pin['bytes'] and sha(current) == pin['sha256']
    assert {p['path'] for p in receipt['protectedInventories']} == {'docs/qa/current-integration-20261103/runtime-inputs.json', BASE_INVENTORY}
    browser_path = ROOT / 'outputs/reserve-native-models-v9-final/report.json'
    browser_raw = browser_path.read_bytes()
    browser = json.loads(browser_raw)
    assert browser['status'] == 'passed' and browser['failure'] is None
    for key in ['errors', 'missing', 'changedSources', 'changedAssets', 'assetFailures']:
        assert len(browser[key]) == 0, key
    browser_rows = []
    for kind, entries in [('source', browser['sourceHashes']), ('asset', browser['assetHashes'])]:
        for file, digest in entries.items():
            file = ('public' + file) if kind == 'asset' else file
            assert file in after, ('Browser input absent', file)
            assert after[file]['sha256'] == digest, ('Browser input differs', file)
            browser_rows.append({'path': file, 'sha256': digest, 'kind': kind, 'gitBlob': new_tree[file]['gitBlob'], 'status': 'MATCH'})
    provenance = json.loads(git('show', SOURCE + ':app/game/data/reserveIslesNativeArtV9.json'))
    native_rows = []
    for model in provenance['models']:
        file = 'public' + model['modelUrl']
        assert after[file]['bytes'] == model['bytes'] and after[file]['sha256'] == model['sha256']
        assert old_tree[file] == new_tree[file], ('Original model replaced', file)
        native_rows.append({'path': file, 'bytes': model['bytes'], 'sha256': model['sha256'], 'kind': 'original GLB', 'unchangedGitObject': True})
        for view in model['views'].values():
            file = 'public' + view['src']
            assert after[file]['bytes'] == view['bytes'] and after[file]['sha256'] == view['sha256']
            native_rows.append({'path': file, 'bytes': view['bytes'], 'sha256': view['sha256'], 'kind': 'native projection PNG'})
    diff_paths = sorted(p for p in set(old_tree) | set(new_tree) if old_tree.get(p) != new_tree.get(p))
    excluded_changed = [p for p in diff_paths if p not in after]
    allowed_excluded = ['production/reserve-isles-v9-20261211/contact-sheet.png', 'production/reserve-isles-v9-20261211/export-receipt.json']
    assert excluded_changed == allowed_excluded, ('Unexplained changed path excluded', excluded_changed)
    summary = {
        'schemaVersion': 1, 'status': 'INDEPENDENT_V113_BYTE_REVIEW_PASS',
        'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'sourceCommit': SOURCE, 'sourceTree': TREE, 'runId': int(RUN), 'generatorJobId': 149925348970,
        'candidate': {'path': str(candidate_path.relative_to(ROOT)), 'bytes': len(raw), 'sha256': sha(raw), 'gitBlob': blob_sha(raw), 'files': candidate['files'], 'entryBytes': candidate['bytes']},
        'rawReceipt': {'path': str(receipt_path.relative_to(ROOT)), 'bytes': receipt_path.stat().st_size, 'sha256': sha(receipt_path.read_bytes()), 'statusPreserved': receipt['status'], 'admissionPreserved': receipt['admission']},
        'comparisonToPreviousAdmission': {'sourceCommit': BASE, 'sha256': BASE_SHA, 'gitBlob': BASE_BLOB, 'files': baseline['files'], 'entryBytes': baseline['bytes'], 'unchangedRowsAndExactGitObjects': len(same), 'added': added, 'modified': changed, 'removed': removed},
        'scope': {'scopeTextUnchanged': True, 'baselineUnchanged': True, 'admissionSelfReference': False, 'allCandidateEntriesRegularGitBlobs': True, 'allApplicationFilesIncluded': len(app_paths), 'allDeclaredSourceInputsIncluded': len(declaration['sourceInputs']), 'actualSourceImportClosurePathsIncluded': len(closure_paths), 'actualSourceImportEdgesReviewed': closure_report['relativeImportEdges'], 'sourceDeclarationAdded': sorted(set(declaration['sourceInputs']) - set(old_declaration['sourceInputs'])), 'sourceDeclarationRemoved': [], 'changedFilesExcludedOnlyAsGeneratedEvidence': excluded_changed},
        'protected': {'exactGitObjectsUnchanged': len(protected), 'historicalNativeRowsUnchanged': sum(p.startswith(('public/', 'art-source/', 'docs/suivi-production/')) for p in same), 'generatorAndGatesUnchanged': True, 'receiptProtectedInventoryPinsMatchExactSource': True},
        'browser': {'report': str(browser_path.relative_to(ROOT)), 'reportSha256': sha(browser_raw), 'sourceBasis': browser['sourceBasis'], 'sourceHashes': len(browser['sourceHashes']), 'assetHashes': len(browser['assetHashes']), 'allCoveredWithIdenticalBytes': True, 'checks': len(browser['checks']), 'screenshots': len(browser['screenshots']), 'missing': [], 'different': []},
        'nativeProvenance': {'models': len(provenance['models']), 'views': len(native_rows) - len(provenance['models']), 'allManifestPinsMatchCandidate': True, 'originalModelsUnchanged': True},
        'method': 'Every added/modified inventory row was hashed directly from its exact published source Git blob. Every unchanged row was compared in full with the admitted V8 row and its same Git object in both source trees. This review does not claim a second local full rehash of all inherited 2.86 GB, nor generate/admit an inventory.',
        'admission': 'pending-root-review-and-separate-admission',
    }
    save('candidate-git-byte-review.json', byte_rows)
    save('browser-input-review.json', browser_rows)
    save('native-provenance-review.json', native_rows)
    save('protected-input-review.json', [{'path': p, **new_tree[p]} for p in sorted(protected)])
    save('independent-review.json', summary)
    print(json.dumps({k: summary[k] for k in ['status', 'sourceCommit', 'candidate', 'browser', 'nativeProvenance']}))
    print(json.dumps({'unchanged': len(same), 'added': len(added), 'modified': len(changed), 'removed': len(removed), 'protected': len(protected), 'deltaBytesHashed': sum(r['bytes'] for r in byte_rows)}))

if __name__ == '__main__':
    assert len(sys.argv) == 3, 'Provide downloaded candidate path and raw receipt path'
    main(pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve())
