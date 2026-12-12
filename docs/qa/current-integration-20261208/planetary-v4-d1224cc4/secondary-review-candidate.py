"""Read-only secondary review of official d122 bytes; never generate an inventory.

Replay against a checkout of the exact source SHA and the preserved official
artifact/API/log files. The only writes are this review's JSON report and log.
"""
import argparse
import datetime
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import traceback
import zipfile

SOURCE = 'd1224cc4a2b20de44df9972c663fe23a199b0552'
PARENT = 'd0029e98450a982659b99e319528736cbfd984e3'
BASE = '2678629878aa8983c9c9f3e447a47a278a08c7bf'
TREE = 'b9052af701fee374930a1cb3e7beb37f3e7b178e'
APP = 'bd2af478e1c57338e061749391c6b8347c7eddf6'
CANDIDATE_SHA = 'f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514'
CANDIDATE_BLOB = '3567c83a5d3f8b19b3d7a98255f8f387e4fb3a68'
ZIP_SHA = 'c0fcabbb4dfcc68fdda5bfeb122051370c53d7d78d50b388924768c681e748ab'
BASE_SHA = '779c42cba2c86d9c86953841108795ae075d47d725ede61b4ba756c879b4166c'
OLD_SHA = 'e97873540d0241373af2fa7a11011bb0b1b25784943ea86dccc8f773eaca7c78'
CORRECTED = 'app/game/systems/planetaryFaunaV4.ts'
ADDED = {
    'app/game/huntPlanetaryFaunaSpriteV4.ts',
    'app/game/systems/planetaryExpeditionV4.ts', CORRECTED,
    'app/game/systems/planetarySceneCheckpointV4.ts',
}
MODIFIED = {
    'app/dev/recent-additions.ts', 'app/game/GameClient.tsx',
    'app/game/HuntCanvas.tsx', 'app/game/PlanetaryExpeditionV1.tsx',
    'app/game/save.ts', 'app/game/systems/huntAuthoredObjectivesV1.ts',
    'app/game/systems/huntCaptureCheckpointCodecV2.ts',
    'app/game/systems/planetaryCampCargoV1.ts',
    'app/game/systems/planetaryJournalV2.ts',
    'app/game/systems/planetaryPersistenceV1.ts', 'app/game/types.ts',
}
IMMUTABLE = [
    *[f'app/game/systems/planetaryExpeditionV{v}.ts' for v in [1, 2, 3]],
    'app/game/systems/planetaryFaunaV3.ts',
    'app/game/systems/planetarySceneCheckpointV1.ts',
    'app/game/systems/planetarySceneCheckpointV3.ts',
    'app/game/huntPlanetaryFaunaSpriteV3.ts',
    'app/game/systems/planetaryRegionsV2.ts',
    *[f'public/game/sprites/v8/ecology/common/{name}-sheet.png' for name in [
        'interplanetary-scavenger', 'spore-tick', 'colonial-patrol',
        'weyland-security-synth', 'wandering-xeno-drone', 'bad-blood-scout']],
    *[f'scripts/snapshot-runtime-v{v}.mjs' for v in range(105, 114)],
    'scripts/lib/excel-followup-evidence.mjs',
    'scripts/lib/runtime-candidate-receipt-20261208.mjs',
    'scripts/lib/exact-runtime-materialization-20261209.mjs',
    'scripts/runtime-v113-inputs.json', 'docs/v113-runtime-public-inputs.json',
    'scripts/publish-validation-v113.mjs', 'scripts/check-production-history-v113.mjs',
    'scripts/materialize-asset-raccords-20261120.mjs',
    '.github/workflows/assets-raccords-20261120.yml', '.github/workflows/pod-systems.yml',
    '.github/workflows/audit-v94.yml', '.github/workflows/clan-quest-dialogue.yml',
    '.github/workflows/ship-interior-25d.yml', 'tsconfig.json',
    'docs/qa/current-integration-20261208/runtime-inputs.json',
    'docs/qa/current-integration-20261208/admission.json',
]

parser = argparse.ArgumentParser()
parser.add_argument('--repo', type=Path, default=Path('/workspace/scratch/4d274cd880e5/yautja-planets'))
parser.add_argument('--evidence', type=Path, default=Path(__file__).parent)
parser.add_argument('--d002-inventory', type=Path, default=Path('/workspace/scratch/4d274cd880e5/v4-inventory-d0029e98/runtime-inputs.candidate.json'))
args = parser.parse_args()
repo, evidence = args.repo.resolve(), args.evidence.resolve()
env = {**os.environ, 'GIT_NO_LAZY_FETCH': '1', 'GIT_OPTIONAL_LOCKS': '0'}
sha = lambda data: hashlib.sha256(data).hexdigest()
blob = lambda data: hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()


def git(*arguments):
    return subprocess.check_output(['git', '--no-optional-locks', *arguments], cwd=repo, env=env)


def tree_rows(ref, paths):
    result = {}
    for row in git('ls-tree', '-r', '-z', '--full-tree', ref, '--', *paths).split(b'\0'):
        if not row:
            continue
        metadata, name = row.split(b'\t', 1)
        mode, kind, object_id = metadata.decode().split()
        result[name.decode()] = {'mode': mode, 'kind': kind, 'gitBlob': object_id}
    return result


def inventory(raw):
    value = json.loads(raw)
    assert set(value) == {'scope', 'baseline', 'files', 'bytes', 'entries'}
    paths = [row['path'] for row in value['entries']]
    assert paths == sorted(set(paths)), 'Unsafe ordering or duplicate path'
    assert len(paths) == value['files']
    assert sum(row['bytes'] for row in value['entries']) == value['bytes']
    for row in value['entries']:
        assert set(row) == {'path', 'bytes', 'sha256'}
        path = row['path']
        assert path and not path.startswith('/') and '\\' not in path and '\0' not in path
        assert all(part not in ('', '.', '..') for part in path.split('/'))
        assert isinstance(row['bytes'], int) and not isinstance(row['bytes'], bool) and row['bytes'] >= 0
        assert re.fullmatch('[a-f0-9]{64}', row['sha256'])
        assert not path.startswith('docs/qa/current-integration-20261208/'), 'Admitted inventory self-reference'
    return value, {row['path']: row for row in value['entries']}


report = {
    'schemaVersion': 1, 'status': 'RUNNING_SECONDARY_OFFICIAL_CANDIDATE_REVIEW',
    'sourceCommit': SOURCE, 'sourceTree': TREE, 'sourceAppTree': APP,
    'parentCommit': PARENT, 'previousAdmissionCommit': BASE,
    'startedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'qualificationScope': 'Independent official inventory provenance, byte identity, source coverage and expected deltas only.',
    'admissionPerformed': False, 'runtimeGeneratorExecuted': False,
    'candidateReserialized': False, 'remoteMutation': False,
    'sourceBuildOrBrowserQualificationClaimed': False,
}
try:
    assert git('rev-parse', 'HEAD').decode().strip() == SOURCE
    assert git('rev-parse', SOURCE + '^{tree}').decode().strip() == TREE
    assert git('rev-parse', SOURCE + ':app').decode().strip() == APP
    assert git('rev-list', '--parents', '-n', '1', SOURCE).decode().split() == [SOURCE, PARENT]
    assert not git('status', '--porcelain', '--untracked-files=no')
    index_name = git('rev-parse', '--git-path', 'index').decode().strip()
    index_path = Path(index_name) if Path(index_name).is_absolute() else repo / index_name
    index_before = sha(index_path.read_bytes())
    api_bytes = (evidence / 'secondary-api-evidence.json').read_bytes()
    api = json.loads(api_bytes)
    commit, remote_root = api['sourceCommit'], api['sourceRootTree']
    assert commit['sha'] == SOURCE and commit['tree']['sha'] == TREE
    assert [row['sha'] for row in commit['parents']] == [PARENT]
    assert remote_root['sha'] == TREE and not remote_root.get('truncated', False)
    assert next(row for row in remote_root['tree'] if row['path'] == 'app')['sha'] == APP
    artifact = next(row for row in api['artifacts']['artifacts'] if row['id'] == 16530656146)
    job = next(row for row in api['jobs']['jobs'] if row['id'] == 150030798613)
    assert artifact['workflow_run']['id'] == job['run_id'] == 48798757627
    assert artifact['workflow_run']['head_sha'] == SOURCE
    assert artifact['name'] == 'asset-raccords-runtime-' + SOURCE
    assert not artifact['expired'] and job['conclusion'] == 'failure'
    steps = {row['name']: row['conclusion'] for row in job['steps']}
    assert steps['Generate the candidate only through the official V113 program'] == 'success'
    assert steps['Reproduce the candidate and fingerprint the exact current source'] == 'success'
    assert steps['Preserve the official bytes, generator receipt and materialization pins'] == 'success'
    assert steps['Require the committed current inventory to match the official generator'] == 'failure'
    archive_path = evidence / 'official-artifact.zip'
    zip_bytes = archive_path.read_bytes()
    assert len(zip_bytes) == artifact['size_in_bytes'] == 1312444
    assert sha(zip_bytes) == ZIP_SHA and artifact['digest'] == 'sha256:' + ZIP_SHA
    candidate_raw = (evidence / 'runtime-inputs.candidate.json').read_bytes()
    receipt_raw = (evidence / 'runtime-generator-receipt.json').read_bytes()
    receipt = json.loads(receipt_raw)
    with zipfile.ZipFile(archive_path) as archive:
        names = archive.namelist()
        assert len(names) == len(set(names)) == 11 and archive.testzip() is None
        for name in names:
            assert not name.startswith('/') and all(part not in ('', '.', '..') for part in name.split('/'))
        for name in ['runtime-inputs.candidate.json', 'runtime-generator-receipt.json', 'runtime-generator.log']:
            assert archive.read('qa-asset-raccords-20261120/' + name) == (evidence / name).read_bytes()
        reproduction = json.loads(archive.read('qa-asset-raccords-20261120/runtime-reproduction.log'))
        member_hashes = {name: sha(archive.read(name)) for name in names}
    assert len(candidate_raw) == 1302358 and sha(candidate_raw) == CANDIDATE_SHA
    assert blob(candidate_raw) == CANDIDATE_BLOB
    assert reproduction['status'] == 'PASS' and reproduction['sha256'] == CANDIDATE_SHA
    assert receipt['sourceCommit'] == SOURCE and receipt['workflowRunId'] == '48798757627'
    assert receipt['workflowRunAttempt'] == '1' and receipt['exitCode'] == 0
    assert receipt['officialGenerator'] == 'scripts/snapshot-runtime-v113.mjs'
    assert receipt['command'][1:] == ['scripts/snapshot-runtime-v113.mjs', '--write', 'outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json']
    assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
    assert receipt['admission'] == 'pending-independent-review'
    assert receipt['committedInventoryUnchanged'] and receipt['completeInventoryInArtifact']
    assert receipt['admittedInventorySelfReference'] is False
    assert receipt['sha256'] == CANDIDATE_SHA and receipt['gitBlob'] == CANDIDATE_BLOB
    assert receipt['bytes'] == len(candidate_raw)
    assert receipt['path'] == 'outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json'
    assert receipt['protectedInventories'] == [
        {'path': 'docs/qa/current-integration-20261103/runtime-inputs.json', 'bytes': 630955,
         'sha256': '82f1b95b3e074bb33006b52dc70ab615c3f8b9d536b586810bf04a2666cf6372'},
        {'path': 'docs/qa/current-integration-20261208/runtime-inputs.json', 'bytes': 1301654,
         'sha256': BASE_SHA},
    ]
    log_gzip = (evidence / 'official-job.log.gz').read_bytes()
    log_raw = gzip.decompress(log_gzip)
    log_receipt = json.loads((evidence / 'official-job-log-receipt.json').read_text())
    assert sha(log_gzip) == log_receipt['gzipSha256'] and sha(log_raw) == log_receipt['rawUtf8Sha256']
    assert len(log_gzip) == log_receipt['gzipBytes'] and len(log_raw) == log_receipt['rawUtf8Bytes']
    lines = log_raw.decode().splitlines()
    assert any('[command]/usr/bin/git checkout --progress --force ' + SOURCE in line for line in lines)
    commit_observed = any('[command]/usr/bin/git log -1 --format=%H' in line and
        any(next_line.endswith(' ' + SOURCE) for next_line in lines[index + 1:index + 4])
        for index, line in enumerate(lines))
    assert commit_observed, 'Actual checked-out source SHA not established by log'
    log_text = log_raw.decode()
    assert 'Runtime changed since V113 freeze' in log_text and BASE_SHA in log_text and CANDIDATE_SHA in log_text
    base_raw = (repo / 'docs/qa/current-integration-20261208/runtime-inputs.json').read_bytes()
    d002_raw = args.d002_inventory.read_bytes()
    assert sha(base_raw) == BASE_SHA and len(base_raw) == 1301654
    assert blob(base_raw) == '6857a09036712e6fdcff28fc0310cce57bdb9c7d'
    assert sha(d002_raw) == OLD_SHA
    base, old = inventory(base_raw)
    d002, prior = inventory(d002_raw)
    current, new = inventory(candidate_raw)
    assert current['files'] == receipt['runtimeFiles'] == 6721
    assert current['bytes'] == receipt['runtimeBytes'] == 2761388199
    assert current['scope'] == base['scope'] == d002['scope']
    assert current['baseline'] == base['baseline'] == d002['baseline']
    added, removed = set(new) - set(old), set(old) - set(new)
    modified = {name for name in old.keys() & new.keys() if old[name] != new[name]}
    assert added == ADDED and modified == MODIFIED and not removed
    assert set(prior) == set(new)
    from_d002 = [name for name in new if prior[name] != new[name]]
    assert from_d002 == [CORRECTED]
    assert new[CORRECTED]['bytes'] - prior[CORRECTED]['bytes'] == 267
    assert current['bytes'] - d002['bytes'] == 267
    assert new[CORRECTED]['bytes'] == 19373
    assert new[CORRECTED]['sha256'] == 'a5bd1082b7c4ed54c5370c5b72d48a882d0a3e6dd6fd8c88d07cc01739123aa2'
    source_tree = tree_rows(SOURCE, ['app'])
    app_rows = {name: row for name, row in new.items() if name.startswith('app/')}
    assert set(source_tree) == set(app_rows) and len(source_tree) == 2847
    app_git_checks = []
    for name, row in sorted(app_rows.items()):
        file = repo / name
        assert file.is_file() and not file.is_symlink() and file.resolve() == repo / name
        data = file.read_bytes()
        assert len(data) == row['bytes'] and sha(data) == row['sha256'], name
        git_row = source_tree[name]
        assert git_row['kind'] == 'blob' and git_row['mode'] == '100644'
        assert blob(data) == git_row['gitBlob'], name
        app_git_checks.append({'path': name, 'sha256': row['sha256'], 'gitBlob': git_row['gitBlob']})
    assert git('diff', '--name-only', PARENT, SOURCE, '--', 'app').decode().splitlines() == [CORRECTED]
    immutable_old, immutable_new = tree_rows(BASE, IMMUTABLE), tree_rows(SOURCE, IMMUTABLE)
    assert set(immutable_old) == set(immutable_new) == set(IMMUTABLE)
    immutable_checks = []
    for name in IMMUTABLE:
        assert immutable_old[name] == immutable_new[name], name
        file = repo / name
        local_verified = file.is_file()
        if local_verified:
            data = file.read_bytes()
            assert blob(data) == immutable_new[name]['gitBlob'], name
        included = name in old
        if included:
            assert new[name] == old[name], name
        else:
            assert name not in new, name
        immutable_checks.append({'path': name, 'gitBlob': immutable_new[name]['gitBlob'],
            'sameAs267': True, 'localBytesVerified': local_verified, 'inInventory': included})
    changed_source_paths = git('diff', '--name-only', BASE, SOURCE).decode().splitlines()
    raw_doc_probes = [name for name in changed_source_paths if name.startswith('docs/') and name.endswith(('.ts', '.tsx'))]
    assert not raw_doc_probes, 'Raw TypeScript evidence would enter the global compiler scope'
    assert sha(index_path.read_bytes()) == index_before and git('rev-parse', 'HEAD').decode().strip() == SOURCE
    assert not git('status', '--porcelain', '--untracked-files=no')
    assert (evidence / 'runtime-inputs.candidate.json').read_bytes() == candidate_raw
    assert (evidence / 'runtime-generator-receipt.json').read_bytes() == receipt_raw
    report.update({
        'status': 'PASS_SECONDARY_OFFICIAL_CANDIDATE_REVIEW',
        'archive': {'artifactId': artifact['id'], 'bytes': len(zip_bytes), 'sha256': ZIP_SHA,
            'memberCount': len(names), 'crc': 'PASS', 'officialMembersExact': True, 'memberSha256': member_hashes},
        'candidate': {'bytes': len(candidate_raw), 'sha256': CANDIDATE_SHA, 'gitBlob': CANDIDATE_BLOB,
            'files': current['files'], 'runtimeBytes': current['bytes']},
        'provenance': {'runId': 48798757627, 'attempt': 1, 'jobId': 150030798613,
            'actualCheckoutFromLog': SOURCE, 'directSourceNotMerge': True, 'steps': steps,
            'generatorExitCode': 0, 'producerJobConclusion': job['conclusion'],
            'unchangedRequiredInventoryGuardFailedAfterSuccessfulProduction': True,
            'generatorReceiptRawStatus': receipt['status'], 'generatorReceiptRawAdmission': receipt['admission'],
            'generatorReceiptSha256': sha(receipt_raw), 'logRawSha256': sha(log_raw), 'reproduction': reproduction},
        'schemaScope': {'safeUniqueSortedPathsAndTotals': True, 'scopeAndBaselineUnchanged': True,
            'admittedInventorySelfReference': False},
        'vs267': {'baselineSha256': BASE_SHA, 'added': [new[name] for name in sorted(added)],
            'modified': [{'path': name, 'before': old[name], 'after': new[name]} for name in sorted(modified)],
            'removed': sorted(removed), 'unchanged': sum(old[name] == new[name] for name in old.keys() & new.keys()),
            'runtimeDeltaBytes': current['bytes'] - base['bytes'], 'inventoryFileDeltaBytes': len(candidate_raw) - len(base_raw)},
        'vsD002': {'baselineSha256': OLD_SHA, 'added': [], 'removed': [],
            'modified': [{'path': CORRECTED, 'before': prior[CORRECTED], 'after': new[CORRECTED]}],
            'unchanged': len(new) - 1, 'runtimeDeltaBytes': 267},
        'applicationSourceBytes': {'filesVerified': len(app_rows), 'bytesVerified': sum(row['bytes'] for row in app_rows.values()),
            'allPathsMatchSourceGitTree': True, 'allSha256MatchCandidate': True, 'allGitBlobsMatchPublishedTree': True,
            'orderedChecksSha256': sha(json.dumps(app_git_checks, separators=(',', ':'), sort_keys=True).encode()),
            'changedSourceBlobChecks': [row for row in app_git_checks if row['path'] in ADDED | MODIFIED]},
        'historicalSourceChecks': immutable_checks,
        'packageChecks': {'newRawDocsTsTsx': raw_doc_probes, 'tsconfigSameAs267': True},
        'readOnlyEvidence': {'headBeforeAndAfter': SOURCE, 'indexSha256BeforeAndAfter': index_before,
            'repositoryCleanBeforeAndAfter': True, 'noLazyFetch': True, 'candidateAndRawReceiptUnchanged': True},
        'evidence': {'independentApi': 'secondary-api-evidence.json', 'independentApiSha256': sha(api_bytes),
            'script': Path(__file__).name, 'scriptSha256': sha(Path(__file__).read_bytes())},
        'limits': [
            'This review does not certify a production build, browser journey, deployment or admission.',
            'Generation/reproduction succeed; the producer job fails on the unchanged committed-inventory guard.',
            'Four common PNGs remain outside both declared inventories; their Git and local-byte checks are recorded separately.',
            'Historical V1-V3 contracts and guarded inventory producers remain unchanged; d002 is only a comparison baseline.'
        ],
    })
except Exception as error:
    report.update({'status': 'FAIL_SECONDARY_OFFICIAL_CANDIDATE_REVIEW',
        'failure': str(error), 'traceback': traceback.format_exc()})
finally:
    report['finishedAtUtc'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    target = evidence / 'secondary-candidate-review.json'
    target.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'status': report['status'], 'report': str(target),
        'sha256': sha(target.read_bytes()), 'failure': report.get('failure'),
        'applicationFilesVerified': report.get('applicationSourceBytes', {}).get('filesVerified'),
        'vs267': {key: report.get('vs267', {}).get(key) for key in ['unchanged', 'runtimeDeltaBytes']},
        'vsD002': report.get('vsD002')}, indent=2))
if not report['status'].startswith('PASS'):
    raise SystemExit(1)
