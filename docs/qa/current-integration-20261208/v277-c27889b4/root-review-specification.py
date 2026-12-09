import argparse, datetime, gzip, hashlib, json, pathlib, re, subprocess, zipfile

p = argparse.ArgumentParser()
for key in ('repo', 'zip', 'digest', 'head', 'base', 'out'):
    p.add_argument('--' + key, required=True)
a = p.parse_args()
def sha(b): return hashlib.sha256(b).hexdigest()
def git(*args): return subprocess.check_output(['git', '-C', a.repo, *args])
def blob(ref, path): return git('show', ref + ':' + path)
def tree(ref):
    result = {}
    for row in git('ls-tree', '-r', '-z', ref).split(b'\0'):
        if not row: continue
        meta, name = row.split(b'\t', 1)
        mode, kind, oid = meta.decode().split()
        result[name.decode()] = (mode, kind, oid)
    return result
zbytes = pathlib.Path(a.zip).read_bytes()
assert sha(zbytes) == a.digest, 'Official archive digest differs'
z = zipfile.ZipFile(a.zip)
prefix = 'qa-asset-raccords-20261120/'
raw = z.read(prefix + 'runtime-inputs.candidate.json')
candidate = json.loads(raw)
receipt = json.loads(z.read(prefix + 'runtime-generator-receipt.json'))
assert receipt['sourceCommit'] == a.head and receipt['exitCode'] == 0
assert receipt['officialGenerator'] == 'scripts/snapshot-runtime-v113.mjs'
assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
assert receipt['admission'] == 'pending-independent-review'
assert receipt['committedInventoryUnchanged'] and receipt['completeInventoryInArtifact']
assert not receipt['admittedInventorySelfReference']
assert len(raw) == receipt['bytes'] and sha(raw) == receipt['sha256']
assert hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest() == receipt['gitBlob']
old_path = 'docs/qa/current-integration-20261208/runtime-inputs.json'
previous_raw = blob(a.base, old_path)
previous = json.loads(previous_raw)
old = {row['path']: row for row in previous['entries']}
now = {row['path']: row for row in candidate['entries']}
assert len(now) == len(candidate['entries']) == candidate['files'] == receipt['runtimeFiles']
assert list(now) == sorted(now)
assert candidate['bytes'] == sum(r['bytes'] for r in now.values()) == receipt['runtimeBytes']
assert candidate['scope'] == previous['scope'] and candidate['baseline'] == previous['baseline']
bt, ht = tree(a.base), tree(a.head)
# The private checkout is shallow. Read immutable parent records directly
# instead of treating shallow traversal boundaries as absent ancestry.
pending = [(a.head, [a.head])]
seen = set()
base_chain = None
while pending:
    ref, chain = pending.pop(0)
    if ref == a.base: base_chain = chain; break
    if ref in seen or len(chain) > 12: continue
    seen.add(ref)
    try: commit = git('cat-file', 'commit', ref).split(b'\n\n', 1)[0].decode()
    except subprocess.CalledProcessError: continue
    for parent in re.findall(r'^parent ([a-f0-9]{40})$', commit, re.M):
        pending.append((parent, chain + [parent]))
assert base_chain is not None, 'Previous integration was not found in immutable parent records'
assert not set(old) - set(now), 'Previous declared runtime inputs were removed'
assert not {x for x in ht if x.startswith('app/')} - set(now), 'Application inputs omitted'
changed, reused, added = [], [], []
for name, row in now.items():
    assert not name.startswith('/') and all(x not in ('', '.', '..') for x in name.split('/'))
    assert not name.startswith('docs/qa/current-integration-20261208/')
    assert name in ht and ht[name][0] in ('100644', '100755') and ht[name][1] == 'blob'
    assert set(row) == {'path', 'bytes', 'sha256'}
    if name in old and old[name] == row and bt.get(name) == ht[name]:
        reused.append(name)
    else:
        b = blob(a.head, name)
        assert row == {'path': name, 'bytes': len(b), 'sha256': sha(b)}, name
        record = {**row, 'gitBlob': ht[name][2]}
        (changed if name in old else added).append(record)
public_changes = sorted(n for n in set(bt) | set(ht) if n.startswith('public/') and bt.get(n) != ht.get(n))
assert not public_changes, 'Native asset changes need separate explicit review'
protected = []
for row in receipt['protectedInventories']:
    b = blob(a.head, row['path'])
    assert len(b) == row['bytes'] and sha(b) == row['sha256']
    assert bt.get(row['path']) == ht.get(row['path'])
    protected.append(row)
declaration = json.loads(blob(a.head, 'scripts/runtime-v113-inputs.json'))
assert set(declaration['sourceInputs']) <= set(now)
native = json.loads(blob(a.head, 'docs/v113-runtime-public-inputs.json'))
for row in native['originalRuntimeInputs'] + native['assets'] + native['provenance']:
    assert now[row['path']] == row

# Independent reconstruction of the current-source fingerprint from Git bytes;
# this is a byte review, not a local execution of the checkout-based generator.
source_check = json.loads(z.read(prefix + 'current-source-check.log').decode().strip())
assert source_check['sourceRef'] == a.head and source_check['result'] == 'PASS_CURRENT_SOURCE_INPUTS'
in_scope = re.compile(r'^(app|scripts|tests|build|worker)/|^(package(?:-lock)?\.json|(?:next|vite|eslint|postcss)\.config\.[a-z]+|tsconfig\.json|\.openai/hosting\.json|\.github/workflows/(audit-v94|hunt-closure-v112)\.yml)$')
names = sorted((n for n in ht if in_scope.search(n)), key=lambda s: s.encode('utf-16-be'))
process = subprocess.Popen(['git', '-C', a.repo, 'cat-file', '--batch'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
entries = []
for name in names:
    mode, kind, oid = ht[name]
    assert mode in ('100644', '100755') and kind == 'blob'
    process.stdin.write((oid + '\n').encode()); process.stdin.flush()
    header = process.stdout.readline().decode().strip().split()
    assert header[:2] == [oid, 'blob']
    data = process.stdout.read(int(header[2])); assert process.stdout.read(1) == b'\n'
    entries.append({'path': name, 'bytes': len(data), 'sha256': sha(data)})
process.stdin.close(); process.stdout.close(); assert process.wait() == 0
source_script = blob(a.head, 'scripts/check-hunt-integration-source-v112.mjs').decode()
scope = re.search(r"const result=\{schemaVersion:1,sourceRef,scope:'([^']+)'", source_script).group(1)
source = {'schemaVersion': 1, 'sourceRef': a.head, 'scope': scope, 'files': len(entries),
          'bytes': sum(r['bytes'] for r in entries), 'entries': entries}
source_raw = (json.dumps(source, ensure_ascii=False, indent=2) + '\n').encode()
assert source['files'] == source_check['files'] and source['bytes'] == source_check['bytes']
assert sha(source_raw) == source_check['inventorySha256'], 'Current source fingerprint differs'
source_archive = pathlib.Path(a.out).with_name('root-source-inputs.json.gz')
source_archive.write_bytes(gzip.compress(source_raw, mtime=0))
for log in ('runtime-generator.log', 'runtime-reproduction.log'):
    lines = z.read(prefix + log).decode().splitlines()
    assert not any('AssertionError' in l or 'Error:' in l for l in lines), log
result = {'schemaVersion': 1, 'reviewer': '/root', 'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'status': 'PASS_INDEPENDENT_BYTE_REVIEW_NOT_GAMEPLAY_CERTIFICATION',
    'sourceCommit': a.head, 'sourceTree': git('rev-parse', a.head + '^{tree}').decode().strip(),
    'previousIntegrationCommit': a.base, 'previousInventorySha256': sha(previous_raw),
    'baseAncestryFromRawCommitParents': base_chain,
    'officialArchiveSha256': a.digest, 'candidateSha256': sha(raw), 'candidateGitBlob': receipt['gitBlob'],
    'files': len(now), 'bytes': candidate['bytes'], 'reusedRowsAndIdenticalGitObjects': len(reused),
    'rehashedChangedInputs': changed, 'rehashedAddedInputs': added, 'removedInputs': [],
    'allApplicationFilesCovered': True, 'explicitSourceInputsCovered': True,
    'originalNativePinsPreserved': True, 'publicChanges': public_changes,
    'protectedInventories': protected, 'currentSourceCheck': source_check,
    'recomputedCurrentSourceSha256': sha(source_raw), 'rawReceiptKeptUnmodified': True,
    'limits': ['Official recipe import closure is checked by the unchanged generator on the runner; this review checks its output and explicitly declared inputs.',
               'Unchanged runtime rows are reused only when both the previous admitted row and the complete Git entry are identical.',
               'No gameplay, hardware audio, artistic fidelity or deployment is certified by this byte review.']}
pathlib.Path(a.out).write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({k:result[k] for k in ('status', 'sourceCommit', 'files', 'bytes', 'reusedRowsAndIdenticalGitObjects', 'candidateSha256', 'recomputedCurrentSourceSha256')}))
