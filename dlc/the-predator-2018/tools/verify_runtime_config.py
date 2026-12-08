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
    verify_pin(regular_bytes(root, 'tsconfig.json'), by_path['tsconfig.json'], 'tsconfig.json')
    return {'historicalInventoryGitBlob': inventory_pin['gitBlobSha1'],
            'previousAdmissionGitBlob': previous_pin['gitBlobSha1'],
            'previousConfigGitBlob': previous['currentPin']['gitBlobSha1'],
            'currentConfigGitBlob': current_pin['gitBlobSha1'],
            'sourceCommit': SOURCE_COMMIT, 'currentConfigPinsVerified': 2}


if __name__ == '__main__':
    print(json.dumps(verify_runtime_config(pathlib.Path(__file__).resolve().parents[3])))
