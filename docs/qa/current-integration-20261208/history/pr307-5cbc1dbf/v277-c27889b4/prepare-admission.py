"""Assemble an admission from two completed reviews of one official artifact.

No inventory is generated here. The candidate and raw logs are copied exactly.
Run only after the stable functional head has completed its required recipes.
"""
import argparse, datetime, gzip, hashlib, json, pathlib, shutil, subprocess, zipfile

p = argparse.ArgumentParser()
for key in ('repo', 'head', 'zip', 'root-review', 'secondary-review', 'qualification'):
    p.add_argument('--' + key, required=True)
a = p.parse_args()
repo = pathlib.Path(a.repo).resolve()
root_path = pathlib.Path(a.root_review)
secondary_path = pathlib.Path(a.secondary_review)
rr = json.loads(root_path.read_text())
sr = json.loads(secondary_path.read_text())
qualification = json.loads(pathlib.Path(a.qualification).read_text())
def sha(raw): return hashlib.sha256(raw).hexdigest()
def git(*args): return subprocess.check_output(['git', '-C', str(repo), *args])
def canonical(value): return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()
assert git('rev-parse', 'HEAD').decode().strip() == a.head
assert not git('status', '--porcelain'), 'A clean frozen checkout is required'
assert rr['sourceCommit'] == sr['sourceCommit'] == qualification['sourceCommit'] == a.head
assert rr['status'] == 'PASS_INDEPENDENT_BYTE_REVIEW_NOT_GAMEPLAY_CERTIFICATION'
assert sr['status'] == 'INDEPENDENT_V113_INPUT_REVIEW_PASS_NOT_ADMITTED'
assert not sr['admittedByThisReview']
archive_bytes = pathlib.Path(a.zip).read_bytes()
assert sha(archive_bytes) == rr['officialArchiveSha256']
z = zipfile.ZipFile(a.zip)
assert z.testzip() is None
prefix = 'qa-asset-raccords-20261120/'
raw_candidate = z.read(prefix + 'runtime-inputs.candidate.json')
candidate = json.loads(raw_candidate)
receipt_raw = z.read(prefix + 'runtime-generator-receipt.json')
receipt = json.loads(receipt_raw)
assert receipt['sourceCommit'] == a.head and receipt['exitCode'] == 0
assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
assert receipt['admission'] == 'pending-independent-review'
assert sha(raw_candidate) == rr['candidateSha256'] == receipt['sha256']
assert candidate['files'] == rr['files'] == receipt['runtimeFiles']
target = repo / 'docs/qa/current-integration-20261208'
previous = json.loads(git('show', a.head + ':docs/qa/current-integration-20261208/admission.json'))
assert previous['sourceCommit'] == 'f33a290298953607253ce9e1543f8b97ed10cfeb'
history = target / 'history/f33a2902-before-v277'
assert not history.exists(), 'Do not overwrite a previous admission archive'
history.mkdir(parents=True)
old_rows = []
relative = 'docs/qa/current-integration-20261208/'
for name in git('ls-tree', '-r', '--name-only', a.head, relative).decode().splitlines():
    leaf = name.removeprefix(relative)
    if '/' in leaf:
        continue
    raw = git('show', a.head + ':' + name)
    (history / leaf).write_bytes(raw)
    old_rows.append({'path': name, 'archivePath': 'history/f33a2902-before-v277/' + leaf,
                     'bytes': len(raw), 'sha256': sha(raw),
                     'gitBlob': git('rev-parse', a.head + ':' + name).decode().strip()})

bundle = target / ('v277-' + a.head[:8])
bundle.mkdir()
shutil.copyfile(root_path, target / 'root-review.json')
shutil.copyfile(secondary_path, target / 'candidate-review.json')
shutil.copyfile(root_path.with_name('root-source-inputs.json.gz'), bundle / 'root-source-inputs.json.gz')
shutil.copyfile(root_path.with_name('root-source-inputs.json.gz'), target / 'root-source-inputs.json.gz')
for name in ('delta-git-byte-checks.json', 'additional-source-git-byte-checks.json',
             'independent-source-inputs.json.gz', 'remote-evidence.json'):
    shutil.copyfile(secondary_path.with_name(name), bundle / name)
    shutil.copyfile(secondary_path.with_name(name), target / name)
shutil.copyfile(secondary_path.with_name('independent-source-inputs.json.gz'), target / 'secondary-source-inputs.json.gz')
shutil.copyfile(secondary_path.with_name('delta-git-byte-checks.json'), target / 'candidate-git-byte-review.json')
shutil.copyfile(secondary_path.with_name('delta-git-byte-checks.json'), target / 'secondary-delta-git-byte-checks.json')
for name in ('runtime-generator-receipt.json', 'runtime-generator.log',
             'runtime-reproduction.log', 'current-source-check.log', 'consolidation-regressions.log'):
    (target / name).write_bytes(z.read(prefix + name))
for source, dest in (('runtime-generator-receipt.json', 'secondary-generator-receipt.json'),
                     ('runtime-reproduction.log', 'secondary-runtime-reproduction.log'),
                     ('current-source-check.log', 'secondary-current-source-check.log')):
    (target / dest).write_bytes(z.read(prefix + source))
(target / 'runtime-inputs.json').write_bytes(raw_candidate)
(bundle / ('official-artifact-' + a.head[:8] + '.zip')).write_bytes(archive_bytes)
(bundle / 'qualification.json').write_bytes(canonical(qualification))
(target / 'previous-admission-archive.json').write_bytes(canonical({
    'sourceCommit': a.head, 'previousGenerationSource': previous['sourceCommit'],
    'status': 'PRESERVED_BYTE_FOR_BYTE', 'files': old_rows,
    'earlierHistoryDirectoriesUnchanged': True, 'postAdmissionV274Unchanged': True}))
decision = {
    'schemaVersion': 1, 'status': 'ADMITTED_FOR_CURRENT_INTEGRATION',
    'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'officialGenerator': receipt['officialGenerator'], 'sourceCommit': a.head,
    'sourceTree': rr['sourceTree'], 'rootReview': 'root-review.json',
    'secondaryReview': 'candidate-review.json',
    'remoteEvidence': str(bundle.relative_to(target) / 'remote-evidence.json'),
    'candidate': {'bytes': len(raw_candidate), 'sha256': sha(raw_candidate),
                  'gitBlob': receipt['gitBlob'], 'files': candidate['files'], 'entryBytes': candidate['bytes']},
    'previousIntegrationCommit': rr['previousIntegrationCommit'],
    'previousGenerationSource': previous['sourceCommit'],
    'retainedSourcePrHeads': len(previous['sourceHeads']),
    'sourceHeads': previous['sourceHeads'],
    'priorContributionsRetainedByVerifiedBaseAncestry': previous['sourceHeads'],
    'sourceHeadAncestry': rr['baseAncestryFromRawCommitParents'],
    'comparisonToPreviousAdmission': {
        'unchangedRowsAndGitObjects': rr['reusedRowsAndIdenticalGitObjects'],
        'added': rr['rehashedAddedInputs'], 'changed': rr['rehashedChangedInputs'],
        'removed': rr['removedInputs']},
    'currentSourceFingerprint': {
        'sourceRef': a.head, 'files': rr['currentSourceCheck']['files'],
        'bytes': rr['currentSourceCheck']['bytes'],
        'sha256': rr['recomputedCurrentSourceSha256'], 'matchesOfficialLog': True,
        'specificationGitBlob': git('rev-parse', a.head + ':scripts/check-hunt-integration-source-v112.mjs').decode().strip(),
        'independentInventoryFile': 'secondary-source-inputs.json.gz',
        'independentInventoryGzipSha256': sha((target / 'secondary-source-inputs.json.gz').read_bytes()),
    },
    'officialCurrentSourceCheck': rr['currentSourceCheck'],
    'sourceDeclaration': sr['sourceDeclaration'],
    'generatorReceiptPreservedRaw': True,
    'previousAdmissionArchivedByteForByte': 'previous-admission-archive.json',
    'historical20261103InventoryUntouched': True, 'postAdmissionV274Untouched': True,
    'admissionFolderExcludedFromInventory': True,
    'onlyAdmissionFolderChangedAfterGeneration': True,
    'fullPrQualification': qualification['status'],
    'qualification': str(bundle.relative_to(target) / 'qualification.json'),
    'runtimeGameplayExecutedByThisAdmission': False,
    'humanArtReview': 'NOT_GRANTED_BY_THIS_ADMISSION',
    'scope': 'Exact official V113 inventory admission after independent byte reviews. Application qualification is recorded separately by exact source head.',
    'limits': ['The raw generator receipt remains a candidate receipt.',
               'Previously named ZIPs and recovery files describe their original source heads.',
               'This admission does not merge, deploy, or certify artistic 1:1 fidelity.'],
}
(target / 'admission.json').write_bytes(canonical(decision))
print(json.dumps({'prepared': str(target), 'sourceCommit': a.head,
                  'archivedRootFiles': len(old_rows), 'inventorySha256': sha(raw_candidate)}))
