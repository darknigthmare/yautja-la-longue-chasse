"""Verify historical evidence and current configuration as distinct byte contracts."""
import hashlib
import json
import pathlib
import subprocess

SOURCE_COMMIT = '2f71674e80ef8bc039f3d3f0fb7a3780f270177d'
HISTORICAL_COMMIT = '843c3e21a7a7f4f7e23facdeff85818a2e623f84'
PREVIOUS_CONFIG_COMMIT = '9d4d8059810d121a6e7ec365c10ac943c51d7262'
INVENTORY_PATH = 'docs/qa/current-integration-20261103/runtime-inputs.json'
PREVIOUS_PATH = 'dlc/the-predator-2018/production/integration-20261204/runtime-config-pin.json'
CURRENT_PATH = 'dlc/the-predator-2018/production/integration-20261208/runtime-config-pin.json'
TYPESCRIPT_SOURCE_COMMIT = '421688b0a9f614d7d25589a84ac86c98ffd0bbea'
TYPESCRIPT_PATH = 'dlc/the-predator-2018/production/integration-20261209/typescript-config-pin.json'
ARCHIVED_FIXTURE_EXCLUSION = 'production/continuity-20261208-v272/optics-clock/attempt01/isles-optics-clock-v272.fixture.tsx'
CURRENT_TYPESCRIPT_SOURCE_COMMIT = '1c23e1f21ea03f189f118fa2b54896fb91181e95'
CURRENT_TYPESCRIPT_PATH = 'dlc/the-predator-2018/production/integration-20261211/typescript-config-pin.json'
ARCHIVED_V284_FIXTURE_EXCLUSION = 'production/phg-mimicry-arsenal-20261210/v284/isles/compile-diagnostic-01/harness-source/tests/browser/isles-phg-v284.fixture.tsx'


def git_bytes(root, *arguments):
    return subprocess.check_output(['git', *arguments], cwd=root, stderr=subprocess.PIPE)


def ensure_commit(root, commit):
    exists = subprocess.run(['git', 'cat-file', '-e', commit + '^{commit}'],
                            cwd=root, capture_output=True)
    if exists.returncode:
        subprocess.run(['git', 'fetch', '--depth=1', '--filter=blob:none', '--no-tags',
                        '--no-write-fetch-head', 'origin', commit], cwd=root,
                       capture_output=True, check=True)
    assert git_bytes(root, 'rev-parse', commit + '^{commit}').decode().strip() == commit


def regular_bytes(root, name):
    path = root / name
    assert path.is_file() and not path.is_symlink() and path.resolve() == path, \
        'Runtime input must be a regular file without symlink traversal: ' + name
    return path.read_bytes()


def verify_pin(raw, pin, label):
    assert len(raw) == pin['bytes'], 'Runtime input size mismatch: ' + label
    assert hashlib.sha256(raw).hexdigest() == pin['sha256'], \
        'Runtime input SHA256 mismatch: ' + label
    if 'gitBlobSha1' in pin:
        blob = hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()
        assert blob == pin['gitBlobSha1'], 'Runtime input Git blob mismatch: ' + label


def verify_previous_typescript(root, git_root, historical_pin):
    """Keep the v1 admission and its exact published archive exclusion verifiable."""
    admission = json.loads(regular_bytes(root, TYPESCRIPT_PATH))
    assert admission['schema'] == 'yautja.the-predator-2018.typescript-config-pin.v1'
    assert admission['sourceCommit'] == TYPESCRIPT_SOURCE_COMMIT, 'Unexpected TypeScript config source'
    assert admission['historicalInventorySourceCommit'] == HISTORICAL_COMMIT
    assert admission['historicalPin'] == historical_pin, 'Historical TypeScript pin changed'
    ensure_commit(git_root, TYPESCRIPT_SOURCE_COMMIT)

    historical_raw = git_bytes(git_root, 'show', HISTORICAL_COMMIT + ':tsconfig.json')
    verify_pin(historical_raw, historical_pin, 'historical tsconfig.json')
    previous_pin = admission['previousDeploymentAdmission']
    assert previous_pin['path'] == CURRENT_PATH
    assert previous_pin['gitBlobSha1'] == git_bytes(
        git_root, 'rev-parse', TYPESCRIPT_SOURCE_COMMIT + ':' + CURRENT_PATH).decode().strip()
    verify_pin(regular_bytes(root, CURRENT_PATH), previous_pin, 'preserved deployment admission')

    current_pin = admission['currentPin']
    assert current_pin['path'] == 'tsconfig.json'
    assert current_pin['gitBlobSha1'] == git_bytes(
        git_root, 'rev-parse', TYPESCRIPT_SOURCE_COMMIT + ':tsconfig.json').decode().strip(), \
        'The TypeScript admission must bind the exact published source blob'
    current_raw = git_bytes(git_root, 'show', TYPESCRIPT_SOURCE_COMMIT + ':tsconfig.json')
    verify_pin(current_raw, current_pin, 'current TypeScript source')

    historical, current = json.loads(historical_raw), json.loads(current_raw)
    assert current['exclude'] == historical['exclude'] + [ARCHIVED_FIXTURE_EXCLUSION]
    assert {key: value for key, value in current.items() if key != 'exclude'} == \
        {key: value for key, value in historical.items() if key != 'exclude'}, \
        'The archive-only admission must preserve every other TypeScript option'
    return {'role': 'preserved-v1-admission', 'sourceCommit': TYPESCRIPT_SOURCE_COMMIT,
            'gitBlobSha1': current_pin['gitBlobSha1'],
            'historicalPinPreserved': True, 'archiveOnlyExclusion': ARCHIVED_FIXTURE_EXCLUSION}


def verify_current_typescript(root, git_root, previous_report):
    """Bind the mounted configuration to v2 without admitting any other change."""
    admission = json.loads(regular_bytes(root, CURRENT_TYPESCRIPT_PATH))
    assert admission['schema'] == 'yautja.the-predator-2018.typescript-config-pin.v2'
    assert admission['sourceCommit'] == CURRENT_TYPESCRIPT_SOURCE_COMMIT, \
        'Unexpected current TypeScript config source'
    assert admission['historicalInventorySourceCommit'] == HISTORICAL_COMMIT
    assert admission['previousTypescriptSourceCommit'] == TYPESCRIPT_SOURCE_COMMIT
    assert admission['archiveOnlyExclusion'] == ARCHIVED_V284_FIXTURE_EXCLUSION, \
        'Unexpected current TypeScript archive exclusion'
    ensure_commit(git_root, CURRENT_TYPESCRIPT_SOURCE_COMMIT)

    previous_pin = admission['previousTypescriptAdmission']
    assert previous_pin['path'] == TYPESCRIPT_PATH
    assert previous_pin['gitBlobSha1'] == git_bytes(
        git_root, 'rev-parse', CURRENT_TYPESCRIPT_SOURCE_COMMIT + ':' + TYPESCRIPT_PATH).decode().strip(), \
        'The v1 TypeScript admission must remain the immutable published source object'
    previous_raw = git_bytes(git_root, 'show', CURRENT_TYPESCRIPT_SOURCE_COMMIT + ':' + TYPESCRIPT_PATH)
    verify_pin(previous_raw, previous_pin, 'published v1 TypeScript admission')
    verify_pin(regular_bytes(root, TYPESCRIPT_PATH), previous_pin, TYPESCRIPT_PATH)
    previous = json.loads(previous_raw)
    assert previous['sourceCommit'] == previous_report['sourceCommit'] == TYPESCRIPT_SOURCE_COMMIT
    assert previous['currentPin']['gitBlobSha1'] == previous_report['gitBlobSha1']

    current_pin = admission['currentPin']
    assert current_pin['path'] == 'tsconfig.json'
    assert current_pin['gitBlobSha1'] == git_bytes(
        git_root, 'rev-parse', CURRENT_TYPESCRIPT_SOURCE_COMMIT + ':tsconfig.json').decode().strip(), \
        'The current TypeScript admission must bind the exact published source blob'
    current_raw = git_bytes(git_root, 'show', CURRENT_TYPESCRIPT_SOURCE_COMMIT + ':tsconfig.json')
    verify_pin(current_raw, current_pin, 'current TypeScript v2 source')
    verify_pin(regular_bytes(root, 'tsconfig.json'), current_pin, 'tsconfig.json')

    previous_config = json.loads(git_bytes(git_root, 'show', TYPESCRIPT_SOURCE_COMMIT + ':tsconfig.json'))
    current_config = json.loads(current_raw)
    assert current_config['exclude'] == previous_config['exclude'] + [ARCHIVED_V284_FIXTURE_EXCLUSION], \
        'The v2 admission permits only the archived V284 diagnostic exclusion'
    assert {key: value for key, value in current_config.items() if key != 'exclude'} == \
        {key: value for key, value in previous_config.items() if key != 'exclude'}, \
        'The v2 archive-only admission must preserve every other TypeScript option'
    return {'role': 'current-v2-admission', 'sourceCommit': CURRENT_TYPESCRIPT_SOURCE_COMMIT,
            'gitBlobSha1': current_pin['gitBlobSha1'], 'sha256': current_pin['sha256'],
            'bytes': current_pin['bytes'], 'previousAdmissionGitBlob': previous_pin['gitBlobSha1'],
            'previousConfigGitBlob': previous_report['gitBlobSha1'],
            'historicalPinPreserved': previous_report['historicalPinPreserved'],
            'archiveOnlyExclusion': ARCHIVED_V284_FIXTURE_EXCLUSION}


def verify_runtime_config(root, *, git_root=None):
    """Check mounted inputs against immutable Git origins, including separate candidates."""
    root = pathlib.Path(root).resolve()
    git_root = pathlib.Path(git_root).resolve() if git_root is not None else root
    admission = json.loads(regular_bytes(root, CURRENT_PATH))
    assert admission['schema'] == 'yautja.the-predator-2018.runtime-config-pin.v2'
    assert admission['sourceCommit'] == SOURCE_COMMIT, 'Unexpected current config source'
    assert admission['historicalInventorySourceCommit'] == HISTORICAL_COMMIT
    for commit in (SOURCE_COMMIT, HISTORICAL_COMMIT, PREVIOUS_CONFIG_COMMIT):
        ensure_commit(git_root, commit)

    previous_pin = admission['previousAdmission']
    assert previous_pin['path'] == PREVIOUS_PATH
    assert previous_pin['gitBlobSha1'] == git_bytes(
        git_root, 'rev-parse', SOURCE_COMMIT + ':' + PREVIOUS_PATH).decode().strip(), \
        'The original admission must remain the immutable source object'
    previous_raw = regular_bytes(root, PREVIOUS_PATH)
    verify_pin(previous_raw, previous_pin, PREVIOUS_PATH)
    previous = json.loads(previous_raw)
    assert previous['schema'] == 'yautja.the-predator-2018.runtime-config-pin.v1'
    assert previous['sourceCommit'] == PREVIOUS_CONFIG_COMMIT
    assert previous['path'] == '.vercelignore'

    inventory_pin = previous['historicalInventory']
    assert inventory_pin['path'] == INVENTORY_PATH
    inventory_raw = git_bytes(git_root, 'show', HISTORICAL_COMMIT + ':' + INVENTORY_PATH)
    verify_pin(inventory_raw, inventory_pin, 'historical inventory')
    inventory = json.loads(inventory_raw)
    by_path = {entry['path']: entry for entry in inventory['entries']}
    assert len(by_path) == len(inventory['entries']) == inventory['files'], \
        'Runtime input inventory count or path uniqueness mismatch'
    assert previous['historicalPin'] == by_path['.vercelignore'], 'Historical config pin changed'
    previous_config = git_bytes(git_root, 'show', PREVIOUS_CONFIG_COMMIT + ':.vercelignore')
    verify_pin(previous_config, previous['currentPin'], 'previously admitted .vercelignore')

    current_pin = admission['currentPin']
    assert current_pin['path'] == '.vercelignore'
    assert current_pin['gitBlobSha1'] == git_bytes(
        git_root, 'rev-parse', SOURCE_COMMIT + ':.vercelignore').decode().strip(), \
        'The current admission must bind the exact published source blob'
    verify_pin(git_bytes(git_root, 'show', SOURCE_COMMIT + ':.vercelignore'),
               current_pin, 'current config source')
    verify_pin(regular_bytes(root, '.vercelignore'), current_pin, '.vercelignore')
    assert 'tsconfig.json' in by_path, 'Runtime input absent from inventory: tsconfig.json'
    typescript = verify_previous_typescript(root, git_root, by_path['tsconfig.json'])
    current_typescript = verify_current_typescript(root, git_root, typescript)
    return {'historicalInventoryGitBlob': inventory_pin['gitBlobSha1'],
            'previousAdmissionGitBlob': previous_pin['gitBlobSha1'],
            'previousConfigGitBlob': previous['currentPin']['gitBlobSha1'],
            'currentConfigGitBlob': current_pin['gitBlobSha1'],
            'sourceCommit': SOURCE_COMMIT, 'currentConfigPinsVerified': 2,
            'typescript': typescript, 'currentTypescript': current_typescript}


if __name__ == '__main__':
    print(json.dumps(verify_runtime_config(pathlib.Path(__file__).resolve().parents[3])))
