#!/usr/bin/env python3
"""Assemble a current admission from two reviews of the same official artifact.

This program never generates an inventory and never changes historical proofs.
It copies the official candidate exactly, preserves every replaced root document
in a fresh history directory, and leaves generation and gameplay claims separate.
It stages, commits, publishes and deploys nothing. A dry run is the default.
"""
import argparse
import datetime
import hashlib
import json
import pathlib
import re
import subprocess
import zipfile

ADMISSION = 'docs/qa/current-integration-20261208/'
HISTORICAL = 'docs/qa/current-integration-20261103/'
PREFIX = 'qa-asset-raccords-20261120/'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def canonical(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def require(condition, message):
    if not condition:
        raise ValueError(message)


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
    secondary_path = pathlib.Path(args.secondary_review).resolve()
    root_path = pathlib.Path(args.root_review).resolve()
    rr = json.loads(root_path.read_bytes())
    sr = json.loads(secondary_path.read_bytes())

    def git(*command):
        return subprocess.check_output(['git', *command], cwd=repo, stderr=subprocess.PIPE)

    require(git('rev-parse', 'HEAD').decode().strip() == args.head, 'HEAD is not the reviewed frozen source')
    require(not git('status', '--porcelain'), 'A clean frozen source checkout is required')
    require(rr['status'] == 'ROOT_INDEPENDENT_BYTE_REVIEW_PASS', 'Root review did not pass')
    require(sr['status'] == 'INDEPENDENT_V113_INPUT_REVIEW_PASS_NOT_ADMITTED', 'Secondary final review did not pass')
    require(sr['admittedByThisReview'] is False, 'Generation/review must not claim admission')
    require(rr['sourceCommit'] == sr['sourceCommit'] == args.head, 'Review source identities differ')
    require(rr['sourceTree'] == sr['sourceTree'] == git('rev-parse', args.head + '^{tree}').decode().strip(), 'Source trees differ')
    require(rr['candidate'] == sr['candidate'], 'Independent candidate identities differ')
    for key in ('bytes', 'sha256', 'crc'):
        require(rr['zip'][key] == sr['zip'][key], 'Independent ZIP identity differs: ' + key)
    require(rr['zip']['crc'] == 'PASS', 'ZIP CRC did not pass')
    for key in ('files', 'bytes', 'sha256', 'matchesOfficialLog'):
        require(rr['sourceFingerprint'][key] == sr['sourceFingerprint'][key], 'Independent source identity differs: ' + key)
    require(sr['sourceFingerprint']['allCurrentSourceFilesDirectlyHashed'] is True, 'Complete fresh source byte review is required')
    require(sr['sourceFingerprint']['matchesOfficialLog'] is True, 'Official source fingerprint differs')

    raw_zip = pathlib.Path(args.zip).read_bytes()
    require(len(raw_zip) == sr['zip']['bytes'] and sha(raw_zip) == sr['zip']['sha256'], 'Archive bytes differ from both reviews')
    archive = zipfile.ZipFile(args.zip)
    require(archive.testzip() is None, 'Archive CRC failed')
    candidate_raw = archive.read(PREFIX + 'runtime-inputs.candidate.json')
    candidate = json.loads(candidate_raw)
    candidate_identity = {'bytes': len(candidate_raw), 'sha256': sha(candidate_raw), 'gitBlob': blob(candidate_raw),
                          'files': candidate['files'], 'entryBytes': candidate['bytes']}
    require(candidate_identity == sr['candidate'], 'Raw official candidate differs from the reviews')
    receipt_raw = archive.read(PREFIX + 'runtime-generator-receipt.json')
    receipt = json.loads(receipt_raw)
    require(receipt['sourceCommit'] == args.head and receipt['exitCode'] == 0, 'Wrong or unsuccessful official generator')
    require(receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED' and receipt['admission'] == 'pending-independent-review', 'Do not relabel the generator receipt')
    require(receipt['sha256'] == candidate_identity['sha256'] and receipt['gitBlob'] == candidate_identity['gitBlob'], 'Receipt candidate identity differs')
    require(not any(row['path'].startswith(ADMISSION) for row in candidate['entries']), 'Admission folder occurs in its own inventory')

    target = repo / ADMISSION
    previous_raw = git('show', args.head + ':' + ADMISSION + 'admission.json')
    previous = json.loads(previous_raw)
    require(previous['status'] == 'ADMITTED_FOR_CURRENT_INTEGRATION', 'Previous current inventory is not admitted')
    previous_identity = normalize_admitted_candidate(previous['candidate'])
    require(previous_identity == sr['previousAdmission']['candidate'], 'Review baseline identity differs from current admission')
    require(previous_identity['sha256'] == sr['comparisonToPreviousAdmission']['candidateSha256'], 'Review baseline differs from previous admission')
    previous_document = {'path': ADMISSION + 'admission.json', 'bytes': len(previous_raw),
                         'sha256': sha(previous_raw), 'gitBlob': blob(previous_raw)}
    require(previous_document == sr['previousAdmission']['admissionDocument'], 'Current admission changed after source review')
    current_inventory_raw = git('show', args.head + ':' + ADMISSION + 'runtime-inputs.json')
    current_inventory = json.loads(current_inventory_raw)
    require(previous_identity == {'bytes': len(current_inventory_raw), 'sha256': sha(current_inventory_raw),
                                  'gitBlob': blob(current_inventory_raw), 'files': current_inventory['files'],
                                  'entryBytes': current_inventory['bytes']}, 'Current inventory no longer matches the reviewed prior admission')
    old_source = previous['sourceCommit']
    require(old_source == sr['previousAdmission']['sourceCommit'], 'Previous generation source changed')
    history_name = 'history/' + old_source[:8] + '-before-reserve-v4-' + args.head[:8]
    bundle_name = 'reserve-v4-' + args.head[:8]
    require(not (target / history_name).exists() and not (target / bundle_name).exists(), 'Do not overwrite a dated archive or review bundle')
    tracked = git('ls-tree', '-r', '--name-only', args.head, ADMISSION, HISTORICAL).decode().splitlines()
    immutable = [name for name in tracked if name.startswith(HISTORICAL) or '/' in name.removeprefix(ADMISSION)]
    immutable_blobs = {name: git('rev-parse', args.head + ':' + name).decode().strip() for name in immutable}
    planned = {}
    old_rows = []
    for name in tracked:
        if not name.startswith(ADMISSION):
            continue
        leaf = name.removeprefix(ADMISSION)
        if '/' in leaf:
            continue
        raw = git('show', args.head + ':' + name)
        planned[history_name + '/' + leaf] = raw
        old_rows.append({'path': name, 'archive': history_name + '/' + leaf,
                         'bytes': len(raw), 'sha256': sha(raw), 'gitBlob': blob(raw)})

    planned['root-review.json'] = root_path.read_bytes()
    planned['candidate-review.json'] = secondary_path.read_bytes()
    evidence_names = ('delta-git-byte-checks.json', 'full-source-git-byte-checks.json',
                      'independent-source-inputs.json.gz', 'remote-evidence.json')
    for name in evidence_names:
        raw = secondary_path.with_name(name).read_bytes()
        planned[bundle_name + '/' + name] = raw
        planned[name] = raw
    planned['candidate-git-byte-review.json'] = planned['delta-git-byte-checks.json']
    planned['secondary-delta-git-byte-checks.json'] = planned['delta-git-byte-checks.json']
    planned['secondary-source-inputs.json.gz'] = planned['independent-source-inputs.json.gz']
    require(sha(planned['independent-source-inputs.json.gz']) == sr['sourceFingerprint']['independentInventoryGzipSha256'], 'Independent source proof gzip differs')
    planned[bundle_name + '/root-review.json'] = planned['root-review.json']
    planned[bundle_name + '/candidate-review.json'] = planned['candidate-review.json']
    specification = pathlib.Path(sr['reviewSpecification']['path']).read_bytes()
    require(sha(specification) == sr['reviewSpecification']['sha256'], 'Review implementation changed after execution')
    planned[bundle_name + '/independent-review-specification.py'] = specification
    planned[bundle_name + '/prepare-admission.py'] = pathlib.Path(__file__).read_bytes()
    for name in ('runtime-generator-receipt.json', 'runtime-generator.log', 'runtime-reproduction.log',
                 'current-source-check.log', 'consolidation-regressions.log'):
        planned[name] = archive.read(PREFIX + name)
    for source, dest in (('runtime-generator-receipt.json', 'secondary-generator-receipt.json'),
                         ('runtime-reproduction.log', 'secondary-runtime-reproduction.log'),
                         ('current-source-check.log', 'secondary-current-source-check.log')):
        planned[dest] = planned[source]
    planned['runtime-inputs.json'] = candidate_raw
    planned[bundle_name + '/official-artifact-' + args.head[:8] + '.zip'] = raw_zip
    archived = {'sourceCommit': args.head, 'previousGenerationSource': old_source,
                'status': 'PRESERVED_BYTE_FOR_BYTE', 'files': old_rows,
                'earlierHistoryDirectoriesUnchanged': True, 'postAdmissionV274Unchanged': True,
                'existingNestedEvidenceObjects': immutable_blobs}
    planned['previous-admission-archive.json'] = canonical(archived)
    delta = sr['comparisonToPreviousAdmission']
    fingerprint = dict(sr['sourceFingerprint'])
    fingerprint['sourceRef'] = args.head
    fingerprint['specificationGitBlob'] = fingerprint['sourceSpecificationGitBlob']
    admission = {
        'schemaVersion': 1, 'status': 'ADMITTED_FOR_CURRENT_INTEGRATION',
        'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'officialGenerator': receipt['officialGenerator'], 'sourceCommit': args.head, 'sourceTree': sr['sourceTree'],
        'candidatePullRequest': 314, 'candidateBranch': 'codex/reserve-loadout-deployment-20261210',
        'baseCommit': sr['baselineAdmissionCommit'], 'previousGenerationSource': old_source,
        'previousAdmission': history_name + '/admission.json',
        'previousSourceAncestryEvidencePreserved': True,
        'priorContributionsRetainedByVerifiedBaseAncestry': sr['previousAdmission'],
        'rootReview': 'root-review.json', 'secondaryReview': 'candidate-review.json',
        'remoteEvidence': 'remote-evidence.json', 'candidate': candidate_identity,
        'comparisonToPreviousAdmission': delta, 'currentSourceFingerprint': fingerprint,
        'sourceDeclaration': sr['sourceDeclaration'], 'nativeInputs': sr['nativeInputs'],
        'ancestry': sr['previousAdmission'], 'generatorReceiptPreservedRaw': True,
        'previousAdmissionArchivedByteForByte': 'previous-admission-archive.json',
        'earlierAdmissionHistoryPreservedByteForByte': True, 'historical20261103InventoryUntouched': True,
        'postAdmissionV274Untouched': True, 'admissionFolderExcludedFromInventory': True,
        'onlyAdmissionFolderChangedAfterGeneration': True,
        'v17RemainingDeclaredExclusions': previous.get('v17RemainingDeclaredExclusions', []),
        'fullPrQualification': 'PENDING_ON_ADMISSION_COMMIT',
        'humanArtReview': 'NOT_GRANTED_BY_THIS_ADMISSION', 'runtimeGameplayExecutedByThisAdmission': False,
        'scope': 'Exact official V113 declared current runtime inputs after two independent artifact and Git byte reviews. Full application CI, native journeys, deployment, and artistic review remain separate evidence.',
        'limits': [
            'The raw generator receipt remains a generation receipt; admission is the separate decision recorded here.',
            'The complete current source fingerprint was recalculated directly from every exact Git source blob. Previous admissions retain their own documented scope; no inherited full source proof is assumed.',
            'The runtime inventory covers the unchanged declared V113 scope and every current app file. New tests and scripts outside that declaration are covered by the separate complete source fingerprint.',
            'Older gameplay, browser, deployment, and CI evidence remains tied to its original source. No older result is relabelled for this source.',
            'Earlier named ZIPs and recovery documents retained at the root continue to describe their original sources. Their previous root bytes are also archived.',
            'This admission neither merges nor deploys the branch and grants no human artistic approval.',
        ],
        'evidenceFiles': [{'path': name, 'bytes': len(raw), 'sha256': sha(raw)}
                          for name, raw in planned.items() if not name.startswith(history_name + '/')],
    }
    planned['admission.json'] = canonical(admission)
    run = sr['remoteEvidence']['run']
    artifact = sr['remoteEvidence']['artifact']
    planned['README.md'] = f'''# Inventaire courant admis — Réserve V4

L'inventaire provient exactement du générateur officiel exécuté sur `{args.head}`, arbre `{sr['sourceTree']}`. Deux revues indépendantes ont contrôlé l'artefact, les octets Git, la portée déclarée et l'ascendance depuis l'admission précédente.

## Production et vérifications

- [Exécution officielle {run['id']}](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/{run['id']}), tentative {run['run_attempt']} ; artefact `{artifact['id']}`.
- ZIP conservé dans `{bundle_name}/official-artifact-{args.head[:8]}.zip` : {len(raw_zip):,} octets ; SHA-256 `{sha(raw_zip)}`.
- Inventaire : {candidate['files']:,} entrées, {candidate['bytes']:,} octets inventoriés ; JSON de {len(candidate_raw):,} octets, SHA-256 `{sha(candidate_raw)}`.
- Différence depuis la source `{old_source}` : {len(delta['added'])} entrées ajoutées, {len(delta['changed'])} modifiées, {len(delta['removed'])} retirées ; {delta['unchangedRowsAndExactGitObjects']:,} lignes et objets Git identiques. Chaque delta a été rehashé depuis Git.
- L'empreinte complète a été recalculée directement sur les {fingerprint['files']:,} fichiers source / {fingerprint['bytes']:,} octets : SHA-256 `{fingerprint['sha256']}`, identique au journal officiel.

Le reçu brut garde `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`. La décision ultérieure est portée seulement par `admission.json`. Les journaux du producteur, de reproduction et de contrôle des sources sont copiés sans modification.

## Conservation

Les {len(old_rows)} anciens fichiers racine sont archivés octet pour octet dans `{history_name}/`. Les historiques préexistants, les preuves cliniques, `post-admission-v274/` et l'inventaire historique du 3 novembre restent inchangés. Le dossier courant d'admission est exclu du générateur afin d'éviter l'autoréférence.

## Portée

Cette décision valide les entrées V113 déclarées et les sources applicatives courantes. Les nouveaux tests et scripts absents de la déclaration V113 restent couverts par l'empreinte complète distincte ; la portée du générateur est inchangée. Les vérifications applicatives doivent encore être observées sur le commit d'admission. Les parcours navigateur, le déploiement et la revue artistique conservent leurs preuves propres. L'admission ne fusionne ni ne déploie la branche.
'''.encode()
    summary = {'mode': 'APPLY' if args.apply else 'DRY_RUN', 'sourceCommit': args.head,
               'archiveDirectory': history_name, 'evidenceBundle': bundle_name,
               'archivedRootFiles': len(old_rows), 'writes': len(planned), 'candidate': candidate_identity}
    if args.apply:
        require(git('rev-parse', 'HEAD').decode().strip() == args.head and not git('status', '--porcelain'), 'Source changed during preparation')
        for name, raw in planned.items():
            dest = target / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(raw)
        for name, raw in planned.items():
            require((target / name).read_bytes() == raw, 'Written bytes differ: ' + name)
        require(git('rev-parse', 'HEAD').decode().strip() == args.head, 'HEAD changed while writing admission')
        changed = git('diff', '--name-only').decode().splitlines()
        untracked = git('ls-files', '--others', '--exclude-standard').decode().splitlines()
        require(all(name.startswith(ADMISSION) for name in changed + untracked), 'Changes outside the admission folder appeared')
        require(not git('diff', '--name-only', '--', HISTORICAL, ADMISSION + 'history', ADMISSION + 'clinical-6e95ebd5', ADMISSION + 'post-admission-v274'), 'A previously tracked historical proof was modified')
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for argument in ('repo', 'head', 'zip', 'root-review', 'secondary-review'):
        parser.add_argument('--' + argument, required=True)
    parser.add_argument('--apply', action='store_true')
    main(parser.parse_args())
