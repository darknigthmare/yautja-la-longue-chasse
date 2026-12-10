#!/usr/bin/env python3
"""Independent, read-only V113 artifact/Git review; never generates or admits an inventory.

The accepted baseline supplies prior SHA-256 proofs. Reuse requires an identical
row AND an identical regular Git object. Changed objects are read from Git and
rehash independently. This avoids hydrating the 2.7 GB historical native bank.
"""
import argparse
import base64
import gzip
import hashlib
import io
import json
import os
import pathlib
import posixpath
import re
import subprocess
import sys
import tarfile
import traceback
import zipfile
from datetime import datetime, timezone

ADMISSION = 'docs/qa/current-integration-20261208/'
INVENTORY = ADMISSION + 'runtime-inputs.json'
HISTORICAL = 'docs/qa/current-integration-20261103/runtime-inputs.json'
GENERATOR = 'scripts/snapshot-runtime-v113.mjs'
SOURCE_CHECK = 'scripts/check-hunt-integration-source-v112.mjs'
PRODUCER_JOB = 'Official current runtime candidate and required inventory check'
GATE = 'Require the committed current inventory to match the official generator'

def require(condition, message):
    if not condition:
        raise ValueError(message)

def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def git_blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()

def canonical(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()

def safe_path(value):
    return isinstance(value, str) and bool(value) and not value.startswith('/') and '\\' not in value and '\0' not in value and all(x not in ('', '.', '..') for x in value.split('/'))

def row_map(value, label):
    require(isinstance(value, dict) and isinstance(value.get('entries'), list), label + ': entries missing')
    entries = value['entries']
    names = [row.get('path') for row in entries]
    require(all(safe_path(p) for p in names), label + ': unsafe path')
    require(names == sorted(set(names)), label + ': unordered or duplicate paths')
    require(value.get('files') == len(entries), label + ': entry count differs')
    for row in entries:
        require(type(row.get('bytes')) is int and row['bytes'] >= 0 and bool(re.fullmatch('[a-f0-9]{64}', row.get('sha256', ''))), label + ': bad row ' + row['path'])
    require(value.get('bytes') == sum(row['bytes'] for row in entries), label + ': byte sum differs')
    return {row['path']: row for row in entries}

def source_scope(name):
    return bool(re.match(r'^(app|scripts|tests|build|worker)/', name) or re.fullmatch(r'(package(?:-lock)?\.json|(?:next|vite|eslint|postcss)\.config\.[a-z]+|tsconfig\.json|\.openai/hosting\.json|\.github/workflows/(audit-v94|hunt-closure-v112)\.yml)', name))

def normalize_admitted_candidate(value):
    """Accept only the two observed admission identity schemas, without coercion."""
    require(isinstance(value, dict), 'Admission candidate must be an object')
    common = {'bytes', 'sha256', 'gitBlob'}
    legacy = common | {'files', 'entryBytes'}
    current = common | {'path', 'runtimeFiles', 'runtimeBytes'}
    keys = set(value)
    if keys == legacy:
        files, entry_bytes = value['files'], value['entryBytes']
    elif keys == current:
        require(value['path'] == 'runtime-inputs.json', 'Unexpected admitted inventory path')
        files, entry_bytes = value['runtimeFiles'], value['runtimeBytes']
    else:
        raise ValueError('Unknown or mixed admission candidate schema: ' + repr(sorted(keys)))
    require(type(value['bytes']) is int and value['bytes'] > 0, 'Invalid admitted JSON byte count')
    require(type(files) is int and files > 0, 'Invalid admitted runtime file count')
    require(type(entry_bytes) is int and entry_bytes >= 0, 'Invalid admitted runtime byte count')
    require(isinstance(value['sha256'], str) and bool(re.fullmatch('[a-f0-9]{64}', value['sha256'])), 'Invalid admitted SHA-256')
    require(isinstance(value['gitBlob'], str) and bool(re.fullmatch('[a-f0-9]{40}', value['gitBlob'])), 'Invalid admitted Git blob')
    return {'bytes': value['bytes'], 'sha256': value['sha256'], 'gitBlob': value['gitBlob'],
            'files': files, 'entryBytes': entry_bytes}


def main(args):
    repo = pathlib.Path(args.repo).resolve()
    output = pathlib.Path(args.output).resolve()
    require(not output.is_relative_to(repo), 'Review outputs must remain outside the repository')
    require(re.fullmatch('[a-f0-9]{40}', args.head) and re.fullmatch('[a-f0-9]{40}', args.baseline), 'Exact source/base commits required')
    require(not (output / 'review.json').exists(), 'Use a fresh output directory; do not overwrite a dated review')
    output.mkdir(parents=True, exist_ok=True)
    report = {'schemaVersion': 1, 'status': 'REVIEW_IN_PROGRESS_NOT_ADMITTED', 'reviewer': '/root/reserve_ci_v4',
              'mode': args.mode, 'sourceCommit': args.head, 'baselineAdmissionCommit': args.baseline,
              'reviewedAtUtc': datetime.now(timezone.utc).isoformat(), 'runtimeExecutedByThisReview': False,
              'officialGeneratorExecutedByThisReview': False, 'artworkCertified': False,
              'historicalNativeRematerialized': False, 'admittedByThisReview': False}
    raw_cache = {}
    hashed = {}
    remote = json.loads(pathlib.Path(args.remote).read_text())
    git_env = dict(os.environ, GIT_NO_LAZY_FETCH='1', GIT_ALLOW_PROTOCOL='', GIT_TERMINAL_PROMPT='0')
    def git(*command):
        return subprocess.check_output(['git', *command], cwd=repo, stderr=subprocess.PIPE, env=git_env)
    def tree(ref):
        result = {}
        for line in git('ls-tree', '-r', '-z', '--full-tree', ref).split(b'\0'):
            if not line:
                continue
            metadata, name = line.split(b'\t', 1)
            mode, kind, oid = metadata.decode().split(' ')
            result[name.decode()] = {'mode': mode, 'type': kind, 'blob': oid}
        return result
    def read_at(ref, path):
        key = (ref, path)
        if key not in raw_cache:
            raw_cache[key] = git('show', ref + ':' + path)
        return raw_cache[key]
    def regular(entries, path):
        item = entries.get(path)
        require(item and item['type'] == 'blob' and item['mode'] in ('100644', '100755'), 'Not a regular Git file: ' + path)
        return item
    def proof(path, entries, ref):
        item = regular(entries, path)
        if item['blob'] not in hashed:
            raw = read_at(ref, path)
            require(git_blob(raw) == item['blob'], 'Git object bytes differ: ' + path)
            hashed[item['blob']] = {'bytes': len(raw), 'sha256': digest(raw)}
        return {'path': path, **hashed[item['blob']]}
    commit_cache = {}
    def explicit_ancestry(ancestor, descendant):
        # Read immutable commit objects directly. Git revision walkers treat a
        # shallow boundary as parentless, even when those parent objects exist.
        pending = [(descendant, [])]
        visited, missing = set(), []
        while pending and len(visited) < 256:
            oid, chain = pending.pop(0)
            if oid in visited:
                continue
            visited.add(oid)
            if oid not in commit_cache:
                try:
                    raw = git('cat-file', 'commit', oid)
                except subprocess.CalledProcessError:
                    missing.append(oid)
                    continue
                actual = hashlib.sha1(b'commit ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()
                require(actual == oid, 'Commit object identity differs: ' + oid)
                header = raw.split(b'\n\n', 1)[0].splitlines()
                parents = [line[7:].decode('ascii') for line in header if line.startswith(b'parent ')]
                trees = [line[5:].decode('ascii') for line in header if line.startswith(b'tree ')]
                require(len(trees) == 1 and all(re.fullmatch('[a-f0-9]{40}', item) for item in parents + trees),
                        'Invalid immutable commit header: ' + oid)
                commit_cache[oid] = {'commit': oid, 'tree': trees[0], 'parents': parents, 'objectHashVerified': True}
            item = commit_cache[oid]
            current = chain + [item]
            if oid == ancestor:
                return {'method': 'SHA-1-verified immutable commit objects and explicit parent links; independent of shallow revision traversal',
                        'ancestor': ancestor, 'descendant': descendant, 'chain': current}
            pending.extend((parent, current) for parent in item['parents'] if parent not in visited)
        raise ValueError('Ancestry was not proven by local immutable commit objects: ' + ancestor + ' -> ' + descendant +
                         '; visited=' + str(len(visited)) + '; missing=' + repr(missing))
    try:
        head_tree, base_tree = tree(args.head), tree(args.baseline)
        report['sourceTree'] = git('rev-parse', args.head + '^{tree}').decode().strip()
        baseline_ancestry = explicit_ancestry(args.baseline, args.head)
        base_admission_raw = read_at(args.baseline, ADMISSION + 'admission.json')
        base_admission = json.loads(base_admission_raw)
        require(base_admission['status'] == 'ADMITTED_FOR_CURRENT_INTEGRATION', 'Baseline is not an admitted inventory')
        prior_source = base_admission['sourceCommit']
        prior_tree = tree(prior_source)
        require(git('rev-parse', prior_source + '^{tree}').decode().strip() == base_admission['sourceTree'], 'Previous source tree differs')
        prior_ancestry = explicit_ancestry(prior_source, args.baseline)
        previous_raw = read_at(args.baseline, INVENTORY)
        previous = json.loads(previous_raw)
        previous_rows = row_map(previous, 'Previous admitted runtime')
        previous_identity = {'bytes': len(previous_raw), 'sha256': digest(previous_raw), 'gitBlob': git_blob(previous_raw), 'files': previous['files'], 'entryBytes': previous['bytes']}
        require(previous_identity == normalize_admitted_candidate(base_admission['candidate']), 'Previous raw inventory differs from its admission')
        for name in previous_rows:
            require(regular(prior_tree, name) == regular(base_tree, name), 'Baseline changed an admitted input after generation: ' + name)
        referenced_prior = None
        if 'previousAdmission' in base_admission:
            referenced_path = base_admission['previousAdmission']
            require(safe_path(referenced_path) and referenced_path.startswith('history/') and referenced_path.endswith('/admission.json'),
                    'Previous admission reference must be an existing safe historical admission path')
            referenced_raw = read_at(args.baseline, ADMISSION + referenced_path)
            referenced = json.loads(referenced_raw)
            require(referenced['status'] == 'ADMITTED_FOR_CURRENT_INTEGRATION', 'Referenced prior admission is not admitted')
            require(referenced['sourceCommit'] == base_admission['previousGenerationSource'], 'Referenced prior source differs')
            referenced_inventory_path = posixpath.join(posixpath.dirname(referenced_path), 'runtime-inputs.json')
            referenced_inventory_raw = read_at(args.baseline, ADMISSION + referenced_inventory_path)
            referenced_inventory = json.loads(referenced_inventory_raw)
            row_map(referenced_inventory, 'Referenced historical runtime')
            referenced_identity = {'bytes': len(referenced_inventory_raw), 'sha256': digest(referenced_inventory_raw),
                                   'gitBlob': git_blob(referenced_inventory_raw), 'files': referenced_inventory['files'],
                                   'entryBytes': referenced_inventory['bytes']}
            require(referenced_identity == normalize_admitted_candidate(referenced['candidate']), 'Referenced historical inventory differs from its own admission')
            referenced_prior = {'path': referenced_path, 'sourceCommit': referenced['sourceCommit'],
                                'admissionBytes': len(referenced_raw), 'admissionSha256': digest(referenced_raw),
                                'admissionGitBlob': git_blob(referenced_raw), 'candidate': referenced_identity,
                                'declaredRetainedSourcePrHeads': referenced.get('retainedSourcePrHeads'),
                                'exactGitObjectPreserved': True,
                                'sourceToCurrentGeneration': explicit_ancestry(referenced['sourceCommit'], prior_source)}
        report['previousAdmission'] = {'sourceCommit': prior_source, 'sourceTree': base_admission['sourceTree'], 'candidate': previous_identity,
                                      'admissionDocument': {'path': ADMISSION + 'admission.json', 'bytes': len(base_admission_raw),
                                                            'sha256': digest(base_admission_raw), 'gitBlob': git_blob(base_admission_raw)},
                                      'candidateSchema': 'runtimeFiles/runtimeBytes/path' if 'runtimeFiles' in base_admission['candidate'] else 'files/entryBytes',
                                      'declaredSourcePullRequest': base_admission.get('sourcePullRequest'),
                                      'declaredRetainedSourcePrHeads': base_admission.get('retainedSourcePrHeads'),
                                      'referencedPriorAdmission': referenced_prior,
                                      'ancestryMethod': 'Both ancestry relations are proven through immutable commit objects and explicit parent links. Earlier reviewed source-head evidence remains in the exact archived admission documents; absent fields are not invented.',
                                      'priorSourceToBaseline': prior_ancestry, 'baselineToCandidate': baseline_ancestry}

        run, artifact = remote['run'], remote['artifact']
        require(run['head_sha'] == args.head and artifact['workflow_run']['head_sha'] == args.head, 'Remote run/artifact is for another source')
        require(run['path'] == '.github/workflows/assets-raccords-20261120.yml', 'Unexpected workflow producer')
        require(run['status'] in ('in_progress', 'completed') and artifact['name'] == 'asset-raccords-runtime-' + args.head, 'Artifact name or run status differs')
        jobs = [job for job in remote['jobs'] if job['name'] == PRODUCER_JOB]
        require(len(jobs) == 1, 'Expected exactly one official producer job')
        job = jobs[0]
        require(job['status'] == 'completed', 'The official input producer job has not completed')
        require(job.get('head_sha', args.head) == args.head and job.get('run_id', run['id']) == run['id'], 'Producer job source/run differs')
        require(job.get('run_attempt', run['run_attempt']) == run['run_attempt'], 'Producer job attempt differs')
        by_step = {step['name']: step for step in job['steps']}
        for name in ['Generate the candidate only through the official V113 program',
                     'Reproduce the candidate and fingerprint the exact current source',
                     'Preserve the official bytes, generator receipt and materialization pins']:
            require(by_step.get(name, {}).get('conclusion') == 'success', 'Official production step did not succeed: ' + name)
        failures = [step['name'] for step in job['steps'] if step.get('conclusion') in ('failure', 'cancelled', 'timed_out', 'action_required')]
        require(failures in ([], [GATE]), 'Producer failed outside the stale-inventory gate: ' + repr(failures))
        zip_raw = pathlib.Path(args.zip).read_bytes()
        require(len(zip_raw) == artifact['size_in_bytes'] and 'sha256:' + digest(zip_raw) == artifact['digest'], 'ZIP bytes differ from GitHub artifact metadata')
        report['remoteEvidence'] = {'run': run, 'artifact': artifact, 'producerJobId': job['id'], 'producerFailures': failures,
                                    'fullWorkflowStatus': run['status'], 'fullWorkflowConclusion': run['conclusion'], 'zipDigestMatchesApi': True}
        archive = zipfile.ZipFile(io.BytesIO(zip_raw))
        names = archive.namelist()
        require(len(names) == len(set(names)) and all(safe_path(p.rstrip('/')) for p in names), 'Unsafe or duplicate ZIP member')
        require(sum(entry.file_size for entry in archive.infolist()) < 64 * 1024 * 1024, 'Unexpectedly large input-only artifact')
        require(archive.testzip() is None, 'ZIP CRC failed')
        def artifact_bytes(name):
            matches = [p for p in names if p == 'qa-asset-raccords-20261120/' + name or p.endswith('/qa-asset-raccords-20261120/' + name)]
            require(len(matches) == 1, 'Missing or duplicate artifact member: ' + name)
            return archive.read(matches[0])
        candidate_raw = artifact_bytes('runtime-inputs.candidate.json')
        candidate = json.loads(candidate_raw)
        rows = row_map(candidate, 'Candidate')
        require(candidate_raw == canonical(candidate), 'Candidate is not canonical official JSON bytes')
        require(not any(p.startswith(ADMISSION) for p in rows), 'Admission folder occurs in its own inventory')
        receipt_raw = artifact_bytes('runtime-generator-receipt.json')
        receipt = json.loads(receipt_raw)
        candidate_identity = {'bytes': len(candidate_raw), 'sha256': digest(candidate_raw), 'gitBlob': git_blob(candidate_raw), 'files': candidate['files'], 'entryBytes': candidate['bytes']}
        for key in ('bytes', 'sha256', 'gitBlob'):
            require(receipt[key] == candidate_identity[key], 'Receipt mismatch: ' + key)
        require(receipt['sourceCommit'] == args.head and receipt['officialGenerator'] == GENERATOR and receipt['exitCode'] == 0, 'Receipt does not bind the successful official generator')
        require(receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED' and receipt['admission'] == 'pending-independent-review', 'Generator receipt was relabelled as admitted')
        require(receipt['runtimeFiles'] == candidate['files'] and receipt['runtimeBytes'] == candidate['bytes'], 'Receipt runtime totals differ')
        require(receipt['workflowRunId'] == str(run['id']) and receipt['workflowRunAttempt'] == str(run['run_attempt']), 'Receipt run/attempt differs')
        require(receipt['committedInventoryUnchanged'] is True and receipt['admittedInventorySelfReference'] is False, 'Receipt publication protections absent')
        require(receipt['command'][1:] == [GENERATOR, '--write', 'outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json'], 'Unexpected generator command')
        require(receipt['path'] == 'outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json', 'Unexpected candidate path')
        require({row['path'] for row in receipt['protectedInventories']} == {INVENTORY, HISTORICAL}, 'Protected inventories differ')
        for pin in receipt['protectedInventories']:
            raw = read_at(args.head, pin['path'])
            require(len(raw) == pin['bytes'] and digest(raw) == pin['sha256'], 'Protected inventory pin differs: ' + pin['path'])
        for filename, status in [('runtime-generator.log', 'SNAPSHOT_WRITTEN'), ('runtime-reproduction.log', 'PASS')]:
            logged = json.loads(artifact_bytes(filename))
            require(logged['status'] == status and logged['bytes'] == len(candidate_raw) and logged['sha256'] == digest(candidate_raw), 'Official log differs: ' + filename)
        source_log_raw = artifact_bytes('current-source-check.log')
        source_log = json.loads(source_log_raw)
        require(source_log['result'] == 'PASS_CURRENT_SOURCE_INPUTS' and source_log['sourceRef'] == args.head and source_log['currentSourceCovered'] is True, 'Current-source log differs')
        require(source_log['runtimeExecuted'] is False and source_log['historicalInventoryRewritten'] is False, 'Current-source scope was mislabelled')

        # A deliberately bounded differential scope proof. It refuses to certify
        # changed generator/declarations or changed non-app import closures.
        scope_guards = [GENERATOR, 'scripts/snapshot-runtime-v112.mjs', 'scripts/runtime-v113-inputs.json',
                        'docs/v111-runtime-freeze.json', 'docs/v112-runtime-public-inputs.json', 'docs/v113-runtime-public-inputs.json',
                        'scripts/lib/v112-hunt-native-scope.mjs', 'scripts/lib/excel-followup-evidence.mjs', SOURCE_CHECK]
        for name in scope_guards:
            require(regular(base_tree, name) == regular(head_tree, name), 'Scope specification changed; fresh scope review required: ' + name)
        fixed_fixture_prefix = 'tests/fixtures/homeworld-upgrade-v112/'
        require({p for p in base_tree if p.startswith(fixed_fixture_prefix)} == {p for p in head_tree if p.startswith(fixed_fixture_prefix)}, 'Dynamic V112 fixture set changed; scope review required')
        app_paths = {name for name in head_tree if name.startswith('app/')}
        expected_paths = {name for name in previous_rows if not name.startswith('app/')} | app_paths
        require(set(rows) == expected_paths, 'Candidate path set differs from fixed inherited scope plus exact current app: ' + repr({'missing': sorted(expected_paths - set(rows)), 'extra': sorted(set(rows) - expected_paths)}))
        require(candidate['scope'] == previous['scope'] and candidate['baseline'] == previous['baseline'], 'Scope or historical baseline changed')
        declaration = json.loads(read_at(args.head, 'scripts/runtime-v113-inputs.json'))
        declared = declaration['sourceInputs']
        require(declaration['schemaVersion'] == 1 and declaration['release'] == 'V113' and len(declared) == len(set(declared)), 'Invalid source declaration')
        require(set(declared) <= set(rows), 'A declared input is omitted')
        added = sorted(set(rows) - set(previous_rows))
        removed = sorted(set(previous_rows) - set(rows))
        changed = sorted(name for name in set(rows) & set(previous_rows) if rows[name] != previous_rows[name])
        import_checks = []
        for name in changed:
            if not name.startswith('app/') and re.search(r'\.[cm]?[jt]sx?$', name):
                import_checks.append({'path': name, 'before': read_at(args.baseline, name).decode(), 'after': read_at(args.head, name).decode()})
        node_script = """
const fs=require('node:fs');const ts=require(process.argv[1]);
const entries=JSON.parse(fs.readFileSync(0,'utf8'));
function imports(text,name){const found=new Set();const source=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true);
function visit(n){let s;if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n))s=n.moduleSpecifier;
else if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword&&n.arguments.length===1)s=n.arguments[0];
if(s&&ts.isStringLiteral(s)&&s.text.startsWith('.'))found.add(s.text);ts.forEachChild(n,visit);}visit(source);return [...found].sort();}
process.stdout.write(JSON.stringify(entries.map(e=>({path:e.path,before:imports(e.before,e.path),after:imports(e.after,e.path)}))));
"""
        parser_root = pathlib.Path(args.typescript_package).resolve() if args.typescript_package else repo / 'node_modules/typescript'
        parser_package = json.loads((parser_root / 'package.json').read_text())
        parser_lock = json.loads(read_at(args.head, 'package-lock.json'))['packages']['node_modules/typescript']
        require(parser_package['version'] == parser_lock['version'], 'Import parser differs from the locked TypeScript version')
        parser_raw = (parser_root / 'lib/typescript.js').read_bytes()
        parser_proof = {'version': parser_package['version'], 'path': str(parser_root), 'parserSha256': digest(parser_raw)}
        if args.typescript_package:
            require(not parser_root.is_relative_to(repo), 'Standalone parser must remain outside the repository')
            tarball = (parser_root / ('typescript-' + parser_package['version'] + '.tgz')).read_bytes()
            require(parser_lock['integrity'] == 'sha512-' + base64.b64encode(hashlib.sha512(tarball).digest()).decode(),
                    'Standalone TypeScript tarball differs from the committed lock integrity')
            with tarfile.open(fileobj=io.BytesIO(tarball), mode='r:gz') as archive:
                require(archive.extractfile('package/lib/typescript.js').read() == parser_raw,
                        'Standalone parser differs from the verified locked tarball')
            parser_proof.update({'lockedTarballIntegrityVerified': True, 'tarballSha256': digest(tarball),
                                 'tarballIntegrity': parser_lock['integrity'], 'installScriptsExecuted': False})
        report['qualificationImportParser'] = parser_proof
        checked_imports = json.loads(subprocess.check_output(['node', '-e', node_script, str(parser_root)], input=json.dumps(import_checks).encode(), cwd=repo))
        for item in checked_imports:
            def resolved(specifiers, entries):
                result = set()
                for specifier in specifiers:
                    base = posixpath.normpath(posixpath.join(posixpath.dirname(item['path']), specifier))
                    require(safe_path(base), 'Unsafe relative dependency: ' + base)
                    matches = [base + suffix for suffix in ('', '.mjs', '.js', '.ts', '.tsx', '.json') if base + suffix in entries]
                    require(matches, 'Missing real relative dependency: ' + base)
                    regular(entries, matches[0]); result.add(matches[0])
                return result
            previous_imports, current_imports = resolved(item['before'], base_tree), resolved(item['after'], head_tree)
            require({p for p in previous_imports if not p.startswith('app/')} == {p for p in current_imports if not p.startswith('app/')},
                    'Non-app qualification import closure changed; explicit scope review required: ' + item['path'])
            require({p for p in current_imports if p.startswith('app/')} <= app_paths, 'A relative app dependency is not covered')
            item['resolvedAppAdditions'] = sorted(current_imports - previous_imports)
        unchanged = []
        deltas = []
        for name, row in rows.items():
            item = regular(head_tree, name)
            if name in previous_rows and row == previous_rows[name] and item == base_tree.get(name):
                unchanged.append(name)
            else:
                require(proof(name, head_tree, args.head) == row, 'Candidate disagrees with exact Git bytes: ' + name)
                deltas.append({**row, 'gitBlob': item['blob'], 'status': 'MATCH'})
        report['candidate'] = candidate_identity
        report['comparisonToPreviousAdmission'] = {'sourceCommit': prior_source, 'admissionCommit': args.baseline,
            'candidateSha256': previous_identity['sha256'], 'unchangedRowsAndExactGitObjects': len(unchanged),
            'added': added, 'removed': removed, 'changed': changed,
            'deltaGitBlobsHashed': len(deltas), 'deltaBytesHashed': sum(row['bytes'] for row in deltas)}
        report['sourceDeclaration'] = {'declaredFiles': len(declared), 'allCovered': True, 'appFiles': len(app_paths), 'allCurrentAppFilesCovered': True,
            'scopeSpecificationsUnchanged': scope_guards, 'changedQualificationImportsChecked': [row['path'] for row in checked_imports],
            'resolvedAppImportAdditions': [row for row in checked_imports if row['resolvedAppAdditions']],
            'method': 'Inherited non-app set retained under unchanged scope declarations/generators and unchanged non-app relative imports of changed qualification sources; changed app references resolve to the independently substituted exact current Git app set.'}

        # Recompute every current source directly from exact immutable Git blobs.
        # Prior admissions have different documentary scopes. No inherited full
        # source fingerprint is required, assumed, or rewritten by this review.
        # This reads about 202 MB of source bytes, without hydrating native banks.
        expected_source_paths = sorted(p for p in head_tree if source_scope(p))
        source_rows, source_direct = [], []
        source_cache = {}
        process = subprocess.Popen(['git', 'cat-file', '--batch'], cwd=repo,
                                   stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                   stderr=subprocess.PIPE, env=git_env)
        try:
            for name in expected_source_paths:
                item = regular(head_tree, name)
                oid = item['blob']
                if oid not in source_cache:
                    process.stdin.write((oid + '\n').encode()); process.stdin.flush()
                    parts = process.stdout.readline().decode().strip().split(' ')
                    require(len(parts) == 3 and parts[0] == oid and parts[1] == 'blob',
                            'Missing or invalid exact Git source object: ' + name)
                    size = int(parts[2]); remaining = size
                    sha256 = hashlib.sha256()
                    sha1 = hashlib.sha1(b'blob ' + str(size).encode() + b'\0')
                    while remaining:
                        chunk = process.stdout.read(min(remaining, 256 * 1024))
                        require(bool(chunk), 'Truncated source object: ' + name)
                        remaining -= len(chunk); sha256.update(chunk); sha1.update(chunk)
                    require(process.stdout.read(1) == b'\n' and sha1.hexdigest() == oid,
                            'Source Git object hash differs: ' + name)
                    source_cache[oid] = {'bytes': size, 'sha256': sha256.hexdigest()}
                row = {'path': name, **source_cache[oid]}
                if name in rows:
                    require(rows[name] == row, 'Source differs from candidate: ' + name)
                source_rows.append(row)
                source_direct.append({**row, 'gitBlob': oid})
        finally:
            process.stdin.close()
            process.wait(timeout=15)
            require(process.returncode == 0, 'Git source hashing process failed')
        source_document = {'schemaVersion': 1, 'sourceRef': args.head,
                           'scope': 'Tracked application, runtime/build configuration, scripts, tests and their fixtures, and the two affected CI workflows. This source fingerprint does not execute archived browser journeys, certify all artwork, qualify physical hardware or replace the separate workbook checks. Historical Homeworld publications keep their own documents and identities.',
                           'files': len(source_rows), 'bytes': sum(row['bytes'] for row in source_rows), 'entries': source_rows}
        source_raw = canonical(source_document)
        require(source_document['files'] == source_log['files'] and source_document['bytes'] == source_log['bytes'] and digest(source_raw) == source_log['inventorySha256'], 'Independently hashed full current-source fingerprint disagrees with official log')
        source_gzip = gzip.compress(source_raw, mtime=0)
        (output / 'independent-source-inputs.json.gz').write_bytes(source_gzip)
        report['sourceFingerprint'] = {'files': source_document['files'], 'bytes': source_document['bytes'], 'sha256': digest(source_raw),
            'matchesOfficialLog': True, 'allCurrentSourceFilesDirectlyHashed': True,
            'uniqueGitBlobsHashed': len(source_cache), 'uniqueGitBlobBytesHashed': sum(row['bytes'] for row in source_cache.values()),
            'previousFullSourceProofReused': False, 'sourceSpecificationGitBlob': regular(head_tree, SOURCE_CHECK)['blob'],
            'independentInventoryFile': 'independent-source-inputs.json.gz', 'independentInventoryGzipSha256': digest(source_gzip)}

        immutable = [p for p in base_tree if p.startswith(ADMISSION) or p.startswith('docs/qa/current-integration-20261103/')]
        for name in immutable:
            require(base_tree[name] == head_tree.get(name), 'Historical/admitted proof changed before review: ' + name)
        native = lambda p: p.startswith(('public/', 'art-source/', 'docs/suivi-production/'))
        report['nativeInputs'] = {'unchanged': sum(native(p) for p in unchanged), 'added': [p for p in added if native(p)],
                                 'changed': [p for p in changed if native(p)], 'removed': [p for p in removed if native(p)]}
        report['historicalSourcesPreserved'] = {'files': len(immutable), 'exactGitObjects': True, 'previousAdmissionFolderUnchangedBeforeThisReview': True}
        report['generatorReceiptPreserved'] = {'bytes': len(receipt_raw), 'sha256': digest(receipt_raw), 'status': receipt['status'], 'admission': receipt['admission']}
        report['zip'] = {'bytes': len(zip_raw), 'sha256': digest(zip_raw), 'crc': 'PASS'}
        report['reviewSpecification'] = {'path': str(pathlib.Path(__file__).resolve()), 'sha256': digest(pathlib.Path(__file__).read_bytes()), 'adaptedFromGitPath': 'docs/qa/current-integration-20261208/history/pr307-5cbc1dbf/v277-c27889b4/independent-review/review-specification.py', 'adaptation': 'Full current source Git byte hashing replaces inherited source proof reuse. The two observed admission identity schemas are normalized strictly, and archived prior-admission references are verified without inventing absent source-head fields. No producer or historical evidence is changed.'}
        report['status'] = 'REHEARSAL_INPUT_REVIEW_PASS_SUPERSEDED_NOT_ADMITTED' if args.mode == 'rehearsal' else 'INDEPENDENT_V113_INPUT_REVIEW_PASS_NOT_ADMITTED'
        report['scope'] = 'Exact official artifact bytes and current Git input identity. This review does not generate an inventory, admit it, execute gameplay, replace application CI, or certify artwork.'
        (output / 'delta-git-byte-checks.json').write_bytes(canonical(deltas))
        (output / 'full-source-git-byte-checks.json').write_bytes(canonical(source_direct))
        (output / 'current-source-check.log').write_bytes(source_log_raw)
        (output / 'raw-generator-receipt.json').write_bytes(receipt_raw)
        (output / 'remote-evidence.json').write_bytes(canonical(remote))
        (output / 'review.json').write_bytes(canonical(report))
        print(json.dumps({key: report[key] for key in ('status', 'sourceCommit', 'baselineAdmissionCommit', 'candidate', 'comparisonToPreviousAdmission', 'sourceFingerprint', 'nativeInputs')}, ensure_ascii=False))
        return 0
    except Exception as error:
        report['status'] = 'INDEPENDENT_INPUT_REVIEW_FAILED_NOT_ADMITTED'
        report['error'] = {'type': type(error).__name__, 'message': str(error)}
        (output / 'review.json').write_bytes(canonical(report))
        print(json.dumps(report['error']), file=sys.stderr)
        traceback.print_exc()
        return 1

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True)
    parser.add_argument('--baseline', required=True)
    parser.add_argument('--head', required=True)
    parser.add_argument('--zip', required=True)
    parser.add_argument('--remote', required=True)
    parser.add_argument('--output', required=True)
    parser.add_argument('--mode', choices=['rehearsal', 'review'], required=True)
    parser.add_argument('--typescript-package', help='Optional standalone TypeScript directory with the exact locked tarball; never installs dependencies')
    sys.exit(main(parser.parse_args()))
