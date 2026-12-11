#!/usr/bin/env python3
"""Review an already-downloaded official ZIP. No generation, admission, or Git mutation."""
import datetime
import json
import re
import sys
import zipfile
from pathlib import Path, PurePosixPath

from prepare_review import (OUT, PREVIOUS, REPO, SOURCE, TREE, blob_sha, direct_bytes,
                            encoded, git, in_source_scope, save, sha256, tree_map)


def index_inventory(raw):
    inventory = json.loads(raw)
    entries = inventory['entries']
    assert inventory['files'] == len(entries)
    assert inventory['bytes'] == sum(row['bytes'] for row in entries)
    names = [row['path'] for row in entries]
    assert names == sorted(set(names))
    for row in entries:
        name = row['path']
        assert not name.startswith('/') and '\\' not in name and '\0' not in name
        assert all(part not in ['', '.', '..'] for part in name.split('/'))
        assert not name.startswith('docs/qa/current-integration-20261208/')
        assert type(row['bytes']) is int and row['bytes'] >= 0
        assert re.fullmatch('[a-f0-9]{64}', row['sha256'])
    return inventory, {row['path']: row for row in entries}


def main():
    assert len(sys.argv) == 3, 'Usage: review_artifact.py OFFICIAL.zip REMOTE_METADATA.json'
    archive_path, metadata_path = map(Path, sys.argv[1:])
    metadata = json.loads(metadata_path.read_bytes())
    artifact, run = metadata['artifact'], metadata['run']
    assert artifact['workflow_run']['head_sha'] == SOURCE
    assert run['head_sha'] == SOURCE and run['id'] == artifact['workflow_run']['id']
    assert run['path'] == '.github/workflows/assets-raccords-20261120.yml'
    assert artifact['expired'] is False
    assert artifact['name'] == f'asset-raccords-runtime-{SOURCE}'
    archive_raw = archive_path.read_bytes()
    assert len(archive_raw) == artifact['size_in_bytes']
    archive_digest = sha256(archive_raw)
    assert artifact['digest'] == 'sha256:' + archive_digest
    independent_remote = json.loads((OUT / 'independent-remote-verification.json').read_bytes())
    remote_artifact, producer_job = independent_remote['artifact'], independent_remote['job']
    for key in ['id', 'name', 'size_in_bytes', 'digest', 'expired', 'workflow_run']:
        assert remote_artifact[key] == artifact[key]
    assert producer_job['run_id'] == run['id'] and producer_job['head_sha'] == SOURCE
    assert producer_job['status'] == 'completed'
    steps = {step['name']: step for step in producer_job['steps']}
    required_successes = [
        'Check bounded candidate receipts and input scope before production',
        'Check merged optics, voices, carcass transport and physical signatures',
        'Generate the candidate only through the official V113 program',
        'Reproduce the candidate and fingerprint the exact current source',
        'Preserve the official bytes, generator receipt and materialization pins',
    ]
    for name in required_successes:
        assert steps[name]['status'] == 'completed' and steps[name]['conclusion'] == 'success', name
    stale_gate = 'Require the committed current inventory to match the official generator'
    assert steps[stale_gate]['conclusion'] == 'failure'
    assert not [step for step in producer_job['steps'] if step['conclusion'] == 'failure' and step['name'] != stale_gate]
    assert git('rev-parse', SOURCE + '^{tree}').decode().strip() == TREE
    git('merge-base', '--is-ancestor', PREVIOUS, SOURCE)
    current, old_tree = tree_map(SOURCE), tree_map(PREVIOUS)
    with zipfile.ZipFile(archive_path) as z:
        members = [info for info in z.infolist() if not info.is_dir()]
        assert len({info.filename for info in members}) == len(members)
        assert sum(info.file_size for info in members) < 250_000_000
        for info in members:
            path = PurePosixPath(info.filename)
            assert not path.is_absolute() and all(part not in ['', '.', '..'] for part in path.parts)
            assert '\\' not in info.filename and ((info.external_attr >> 16) & 0o170000) != 0o120000
        def exact_suffix(suffix):
            matches = [info for info in members if info.filename.endswith(suffix)]
            assert len(matches) == 1, (suffix, [item.filename for item in matches])
            return z.read(matches[0]), matches[0].filename
        candidate_raw, candidate_member = exact_suffix('/runtime-inputs.candidate.json')
        receipt_raw, receipt_member = exact_suffix('/runtime-generator-receipt.json')
        check_raw, check_member = exact_suffix('/current-source-check.log')
        reproduction_raw, reproduction_member = exact_suffix('/runtime-reproduction.log')
        member_receipts = [{'path': info.filename, 'bytes': info.file_size, 'sha256': sha256(z.read(info))}
                           for info in members]
    receipt = json.loads(receipt_raw)
    assert receipt['sourceCommit'] == SOURCE
    assert receipt['officialGenerator'] == 'scripts/snapshot-runtime-v113.mjs'
    assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
    assert receipt['admission'] == 'pending-independent-review'
    assert receipt['exitCode'] == 0
    assert str(receipt['workflowRunId']) == str(run['id'])
    assert str(receipt['workflowRunAttempt']) == str(run['run_attempt'])
    assert receipt['committedInventoryUnchanged'] is True
    assert receipt['completeInventoryInArtifact'] is True
    assert receipt['admittedInventorySelfReference'] is False
    assert receipt['bytes'] == len(candidate_raw)
    assert receipt['sha256'] == sha256(candidate_raw)
    assert receipt['gitBlob'] == blob_sha(candidate_raw)
    candidate, rows = index_inventory(candidate_raw)
    previous_raw = (OUT / 'previous-runtime-inputs.raw.json').read_bytes()
    previous, previous_rows = index_inventory(previous_raw)
    assert receipt['runtimeFiles'] == candidate['files'] and receipt['runtimeBytes'] == candidate['bytes']
    assert candidate['baseline'] == previous['baseline'] and candidate['scope'] == previous['scope']
    protected = {row['path']: row for row in receipt['protectedInventories']}
    current_inventory_path = 'docs/qa/current-integration-20261208/runtime-inputs.json'
    assert protected[current_inventory_path]['bytes'] == len(previous_raw)
    assert protected[current_inventory_path]['sha256'] == sha256(previous_raw)
    old_admission = json.loads((OUT / 'previous-admission.raw.json').read_bytes())
    assert old_admission['sourceCommit'] == PREVIOUS
    unchanged, direct, removed = [], [], sorted(set(previous_rows) - set(rows))
    for name, row in rows.items():
        entry = current.get(name)
        assert entry and entry['type'] == 'blob' and entry['mode'] in ['100644', '100755'], name
        before, before_git = previous_rows.get(name), old_tree.get(name)
        if before == row and before_git == entry:
            unchanged.append({'path': name, 'gitBlob': entry['blob'], 'bytes': row['bytes'], 'sha256': row['sha256']})
            continue
        raw, origin = direct_bytes(name, entry)
        assert row['bytes'] == len(raw) and row['sha256'] == sha256(raw), name
        if before is not None:
            before_raw, _ = direct_bytes(name, before_git, allow_checkout=False)
            assert before['bytes'] == len(before_raw) and before['sha256'] == sha256(before_raw), name
        direct.append({**row, 'gitBlob': entry['blob'], 'previousGitBlob': before_git['blob'] if before_git else None,
                       'change': 'added' if before is None else 'modified', 'readFrom': origin})
    assert not removed, 'Current admission unexpectedly removes inherited inputs: ' + repr(removed)
    fingerprint_raw = (OUT / 'source-inputs-independent.json').read_bytes()
    fingerprint = json.loads(fingerprint_raw)
    current_records = []
    for line in check_raw.decode().splitlines():
        try:
            item = json.loads(line)
        except json.JSONDecodeError:
            continue
        if item.get('result') == 'PASS_CURRENT_SOURCE_INPUTS':
            current_records.append(item)
    assert current_records
    for checked in current_records:
        assert checked['sourceRef'] == SOURCE
        assert checked['files'] == fingerprint['files'] and checked['bytes'] == fingerprint['bytes']
        assert checked['inventorySha256'] == sha256(fingerprint_raw)
        assert checked['currentSourceCovered'] is True
        assert checked['runtimeExecuted'] is False and checked['historicalInventoryRewritten'] is False
    reproductions = []
    for line in reproduction_raw.decode().splitlines():
        try:
            item = json.loads(line)
        except json.JSONDecodeError:
            continue
        if item.get('status') == 'PASS':
            reproductions.append(item)
    assert any(item.get('sha256') == sha256(candidate_raw) and item.get('bytes') == len(candidate_raw) for item in reproductions)
    declaration_raw, _ = direct_bytes('scripts/runtime-v113-inputs.json', current['scripts/runtime-v113-inputs.json'])
    declaration = json.loads(declaration_raw)
    assert declaration['schemaVersion'] == 1 and declaration['release'] == 'V113'
    assert len(set(declaration['sourceInputs'])) == len(declaration['sourceInputs'])
    assert not (set(declaration['sourceInputs']) - set(rows)), 'Declared V113 source omitted by official candidate'
    source_entries = {row['path']: row for row in fingerprint['entries']}
    assert not (set(name for name in current if name.startswith('app/')) - set(rows)), 'Current application input omitted'
    new_tests = ['tests/mimicry-occlusion-v278.test.mjs', 'tests/phg-device-flight-native-v278.test.mjs']
    extra_source_review = []
    for name in new_tests:
        assert name in source_entries
        raw, origin = direct_bytes(name, current[name])
        assert source_entries[name]['sha256'] == sha256(raw)
        extra_source_review.append({**source_entries[name], 'gitBlob': current[name]['blob'],
                                   'inV113Candidate': name in rows, 'inCompleteSourceFingerprint': True, 'readFrom': origin})
    for name, raw in [('official-runtime-inputs.raw.json', candidate_raw),
                      ('official-runtime-generator-receipt.raw.json', receipt_raw),
                      ('official-current-source-check.raw.log', check_raw),
                      ('official-runtime-reproduction.raw.log', reproduction_raw)]:
        (OUT / name).write_bytes(raw)
    save('official-archive-members.json', member_receipts)
    save('changed-runtime-inputs-direct-review.json', direct)
    save('unchanged-runtime-inputs-git-object-review.json', unchanged)
    report = {
        'status': 'INDEPENDENT_REVIEW_COMPLETE_NO_ADMISSION_WRITTEN',
        'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'sourceCommit': SOURCE, 'sourceTree': TREE, 'previousSourceCommit': PREVIOUS,
        'previousSourceIsAncestor': True,
        'officialArtifact': {'id': artifact['id'], 'name': artifact['name'], 'bytes': len(archive_raw),
                             'sha256': archive_digest, 'workflowRunId': run['id'], 'workflowRunAttempt': run['run_attempt'],
                             'workflowStatus': run['status'], 'workflowConclusion': run.get('conclusion')},
        'officialCandidate': {'member': candidate_member, 'files': candidate['files'], 'runtimeBytes': candidate['bytes'],
                              'bytes': len(candidate_raw), 'sha256': sha256(candidate_raw), 'gitBlob': blob_sha(candidate_raw)},
        'comparison': {'unchangedSameGitObject': len(unchanged), 'added': sum(row['change'] == 'added' for row in direct),
                       'modified': sum(row['change'] == 'modified' for row in direct), 'removed': len(removed),
                       'allChangedInputsDirectlyHashed': True, 'allPreviousChangedInputsDirectlyVerified': True},
        'sourceFingerprint': {'files': fingerprint['files'], 'bytes': fingerprint['bytes'],
                              'inventorySha256': sha256(fingerprint_raw), 'matchesOfficialCurrentLog': True},
        'newTestsReviewedSeparately': extra_source_review,
        'generatorReceipt': {'member': receipt_member, 'sha256': sha256(receipt_raw), 'status': receipt['status'],
                             'admission': receipt['admission'], 'preservedRaw': True},
        'officialReproductionConfirmed': True, 'declaredSourceCoverageConfirmed': True,
        'independentRemoteArtifactMetadataMatched': True,
        'officialGeneratorJob': {'id': producer_job['id'], 'status': producer_job['status'],
                                 'conclusion': producer_job['conclusion'],
                                 'requiredProducerStepsAllSucceeded': True,
                                 'onlyFailedStep': stale_gate,
                                 'wholeJobSuccessClaimed': False},
        'candidateManufacturedLocally': False, 'gitRefsModified': False, 'repositoryFilesModified': False,
        'runtimeGameplayExecutedByThisReview': False, 'humanArtReview': False,
        'admissionDecisionWritten': False,
    }
    save('secondary-review.json', report)
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
