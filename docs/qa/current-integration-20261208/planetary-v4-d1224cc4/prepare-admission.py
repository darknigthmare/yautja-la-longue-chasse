"""Prepare reviewed official inventory evidence, using immutable Git trees.

This never generates an inventory, writes a Git object/index/ref, edits the source
checkout, or admits a candidate before independent reviews and source qualification.
"""
import argparse
import datetime
import gzip
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import subprocess

HERE = Path(__file__).resolve().parent
REPO = Path('/workspace/scratch/4d274cd880e5/yautja-planets')
ENV = {**os.environ, 'GIT_NO_LAZY_FETCH': '1', 'GIT_OPTIONAL_LOCKS': '0'}
PREFIX = 'docs/qa/current-integration-20261208/'
PROOF = 'planetary-v4-d1224cc4/'
CONFIG = json.loads((HERE / 'expected-source-delta.json').read_bytes())
SOURCE, SOURCE_TREE, APP_TREE = (CONFIG[k] for k in ('sourceCommit', 'sourceTree', 'sourceAppTree'))


def git(*args):
    return subprocess.check_output(['git', *args], cwd=REPO, env=ENV)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def digest(kind, raw):
    return hashlib.sha1(kind.encode() + b' ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def facts(raw):
    return {'bytes': len(raw), 'sha256': sha(raw), 'gitBlobSha': digest('blob', raw)}


def tree_hash(entries):
    ordered = sorted(entries.items(), key=lambda row: row[0].encode() + (b'/' if row[1]['type'] == 'tree' else b''))
    raw = b''.join(('40000' if row['type'] == 'tree' else row['mode']).encode() + b' ' + name.encode() + b'\0' + bytes.fromhex(row['sha']) for name, row in ordered)
    return digest('tree', raw)


TREE_CACHE = {}


def read_tree(oid):
    if oid is None:
        return {}
    if oid not in TREE_CACHE:
        found = {}
        for record in git('ls-tree', '-z', oid).split(b'\0'):
            if record:
                meta, name = record.split(b'\t', 1)
                mode, kind, value = meta.decode().split()
                found[name.decode()] = {'mode': mode, 'type': kind, 'sha': value}
        assert tree_hash(found) == oid
        TREE_CACHE[oid] = found
    return dict(TREE_CACHE[oid])


def flat_tree(ref):
    found = {}
    for record in git('ls-tree', '-r', '-z', ref).split(b'\0'):
        if record:
            meta, name = record.split(b'\t', 1)
            mode, kind, oid = meta.decode().split()
            found[name.decode()] = {'mode': mode, 'type': kind, 'sha': oid}
    return found


def read_json(name):
    return json.loads((HERE / name).read_bytes())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('output_directory', type=Path)
    args = parser.parse_args()
    args.output_directory = args.output_directory.resolve()
    assert args.output_directory.parent == HERE.resolve(), 'Freeze must be a new direct child of this isolated proof workspace'
    assert not args.output_directory.is_relative_to(REPO.resolve()), 'Freeze must remain outside the source checkout'
    assert not args.output_directory.exists(), 'A frozen publication directory must never be overwritten'
    assert git('rev-parse', 'HEAD').decode().strip() == SOURCE
    assert git('rev-parse', SOURCE + '^{tree}').decode().strip() == SOURCE_TREE
    assert git('rev-parse', SOURCE + ':app').decode().strip() == APP_TREE
    assert not git('status', '--porcelain'), 'Source worktree must remain clean'
    index_path = Path(git('rev-parse', '--git-path', 'index').decode().strip())
    if not index_path.is_absolute():
        index_path = REPO / index_path
    index_hash = sha(index_path.read_bytes())
    primary, secondary, root, ci, api, archive = [read_json(p) for p in [
        'primary-candidate-review.json', 'secondary-candidate-review.json',
        'root-review.json', 'source-ci-summary.json', 'official-api-evidence.json',
        'previous-admission-source-proof.json']]
    for review in [primary, secondary, root]:
        assert review['sourceCommit'] == SOURCE and review['status'].startswith('PASS')
    assert primary['status'] == 'PASS_PRIMARY_OFFICIAL_CANDIDATE_REVIEW'
    assert ci['status'] == 'PASS_SOURCE_QUALIFICATION' and ci['sourceCommit'] == SOURCE
    assert ci['tests']['total'] == 513 and ci['tests']['suites'] == 28 and ci['tests']['failed'] == 0
    assert ci['fauna']['checks'] == 56 and ci['cargo']['checks'] == 106 and ci['reload']['checks'] == 111
    assert ci['regionalV4']['status'] == 'passed' and ci['regionalV4']['scenariosPassed'] == 4
    assert ci['directSourceProductionQualification']['actualCheckout'] == SOURCE
    assert ci['directSourceProductionQualification']['typecheck'] == 'success'
    assert ci['directSourceProductionQualification']['nextBuild'] == 'success'
    old_flat = flat_tree(SOURCE)
    direct = {p for p in old_flat if p.startswith(PREFIX) and '/' not in p[len(PREFIX):]}
    nested = {p for p in old_flat if p.startswith(PREFIX) and '/' in p[len(PREFIX):]}
    assert direct == {r['path'] for r in archive['files']} and len(direct) == 43
    assert nested == {r['path'] for r in archive['nestedFiles']} and len(nested) == 1094
    for row in archive['files'] + archive['nestedFiles']:
        assert old_flat[row['path']] == {k: row[{'sha': 'gitBlob'}.get(k, k)] for k in ['mode', 'type', 'sha']}
    payload = {}

    def put(relative, raw):
        assert not relative.startswith('/') and '..' not in relative.split('/')
        assert not relative.endswith(('.ts', '.tsx', '.jsx')), 'Source proofs must be compressed, never compiled from docs'
        path = PREFIX + relative
        assert path not in payload, 'Duplicate proof destination: ' + path
        payload[path] = raw

    def js(relative, value):
        put(relative, (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode())

    for src, dst in [
        ('runtime-inputs.candidate.json', 'runtime-inputs.json'),
        ('runtime-generator-receipt.json', 'runtime-generator-receipt.json'),
        ('runtime-generator.log', 'runtime-generator.log'),
        ('root-review.json', 'root-review.json'),
        ('secondary-candidate-review.json', 'candidate-git-byte-review.json'),
        ('previous-admission-source-proof.json', 'previous-admission-archive.json'),
    ]:
        put(dst, (HERE / src).read_bytes())
    mandatory = ['official-artifact.zip', 'official-api-evidence.json', 'artifact-extraction.json',
        'official-job.log.gz', 'official-job-log-receipt.json',
        'primary-candidate-review.json', 'secondary-candidate-review.json', 'root-review.json', 'root-candidate-review.json',
        'review-candidate.py', 'root-review-candidate.py', 'root-official-api-evidence.json',
        'secondary-review-candidate.py', 'secondary-api-evidence.json', 'secondary-review.log', 'secondary-SHA256SUMS',
        'expected-source-delta.json', 'source-ci-summary.json', 'prepare-admission.py']
    if not primary['rawReceiptInArtifact']:
        mandatory += ['derived-receipt-metadata.json', 'derive-receipt.mjs']
    for name in mandatory:
        put(PROOF + name, (HERE / name).read_bytes())
    retained = read_json('source-proof-manifest.json')
    assert retained['sourceCommit'] == SOURCE
    for row in retained['files']:
        source = Path(row['sourcePath'])
        raw = source.read_bytes()
        assert len(raw) == row['bytes'] and sha(raw) == row['sha256']
        put(PROOF + row['retainedPath'], raw)
    put(PROOF + 'source-proof-manifest.json', (HERE / 'source-proof-manifest.json').read_bytes())
    candidate = facts(payload[PREFIX + 'runtime-inputs.json'])
    assert all(candidate[k] == primary['candidate'][{'gitBlobSha': 'gitBlob'}.get(k, k)] for k in candidate)
    receipt = json.loads(payload[PREFIX + 'runtime-generator-receipt.json'])
    assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
    assert receipt['admission'] == 'pending-independent-review'
    js('candidate-review.json', {'schemaVersion': 1, 'status': 'PASS_REVIEWED_OFFICIAL_CANDIDATE',
        'sourceCommit': SOURCE, 'primaryReview': PROOF + 'primary-candidate-review.json',
        'secondaryReview': PROOF + 'secondary-candidate-review.json', 'rootReview': 'root-review.json',
        'candidate': candidate, 'decision': 'The original candidate receipt is preserved; admission is recorded separately in admission.json.'})
    js(PROOF + 'review-input-map.json', {'purpose': 'Published proof locations preserve exact reviewed inputs; replay only in a separate scratch workspace.',
        'pathsRelativeToThisProofDirectory': {'runtime-inputs.candidate.json': '../runtime-inputs.json',
            'previous-admitted-runtime-inputs.json': '../history/359cec26/runtime-inputs.json',
            'runtime-generator-receipt.json': '../runtime-generator-receipt.json',
            'runtime-generator.log': '../runtime-generator.log',
            'secondary --d002-inventory': {'extractArchive': 'historical-d002/candidate-not-admitted/official-candidate-16526493876.zip',
                'member': 'qa-asset-raccords-20261120/runtime-inputs.candidate.json',
                'destination': 'a separate scratch file', 'passExtractedPathAs': '--d002-inventory'}},
        'repository': {'commit': SOURCE, 'tree': SOURCE_TREE, 'gitLazyFetchDisabled': True},
        'reviewReportsRemainHistorical': True, 'reviewScriptsPreservedVerbatim': True,
        'portabilityValidated': False,
        'originalRepositoryPath': '/workspace/scratch/4d274cd880e5/yautja-planets',
        'originalEvidencePath': '/tmp/planetary-v4-admission-d1224cc4-20261211',
        'rootScriptRequiresCleanHead': SOURCE,
        'originalPlanetaryExtractionPath': '/tmp/planetary-v4-ci-d1224cc4-20261211',
        'planetaryReplayInputs': 'Extract the three retained official planetary ZIPs into separate regressions, reload and fauna-v4 directories using their preserved archive members; the root/browser/source-binding scripts retain these original paths.',
        'replayRequiresSeparateCopiesAndExplicitPathAdaptation': True,
        'independentApiReadsArePreservedSeparatelyAndNotReplayedByAllScripts': True,
        'runtimeGeneratorExecuted': False})
    api_run, api_job, artifact = api['run'], api['job'], api['artifact']
    receipt_origin = ('Le reçu brut est un membre officiel du ZIP, préservé exactement.' if primary['rawReceiptInArtifact'] else
        'Le ZIP ne contient pas de reçu brut : celui conservé est explicitement dérivé du journal et du candidat officiels par la fonction bornée inchangée, puis reproduit par les revues indépendantes.')
    readme = f'''# Inventaire courant — rencontres régionales V4, source d1224cc4

L'inventaire reprend exactement le membre officiel du ZIP produit sur `{SOURCE}`,
arbre `{SOURCE_TREE}`, application `{APP_TREE}`. Le commit documentaire a cette
source pour parent direct et ne modifie que ce dossier.

## Production et revue

Le [producteur officiel](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/{api_run['id']}/job/{api_job['id']})
est conservé avec ses métadonnées, son journal intégral compressé et son archive exacte
[ici](planetary-v4-d1224cc4/README.md).

| Élément | Valeur vérifiée |
| --- | --- |
| Artefact officiel | `{artifact['id']}` ; {artifact['size_in_bytes']} octets ; `{artifact['digest']}` |
| Inventaire extrait | {candidate['bytes']} octets ; SHA256 `{candidate['sha256']}` |
| Runtime déclaré | {primary['runtimeFiles']} entrées / {primary['runtimeBytes']} octets |
| Delta depuis la précédente admission | 4 ajouts, 11 modifications, aucun retrait |
| Lignes et objets Git identiques | 6 706, dont 1 796 ressources publiques |
| Fichiers applicatifs | 2 847, tous inclus |
| Gardes protégées | 13 fichiers identiques |

Les quinze nouveaux contenus ont été comparés aux objets Git source. Les six PNG
communs réutilisés possèdent une preuve distincte d'identité Git et de contenu.
Quatre de ces PNG ne font pas partie du périmètre canonique : spore-tick,
colonial-patrol, weyland-security-synth et bad-blood-scout. Cet inventaire ne prétend
pas recenser chaque PNG du dépôt. Aucun inventaire n'a été généré localement.

La revue [principale](planetary-v4-d1224cc4/primary-candidate-review.json), la revue
[secondaire](planetary-v4-d1224cc4/secondary-candidate-review.json) et la
[revue racine](root-review.json) précèdent la décision distincte d'[admission](admission.json).
Le producteur a généré puis reproduit le candidat, mais son contrôle de l'ancien
inventaire engagé a échoué ; ce job conserve donc son statut d'échec.
{receipt_origin} Son statut `CANDIDATE_GENERATED_NOT_ADMITTED` reste historique.

## Qualification de la source

Les [preuves CI exactes](planetary-v4-d1224cc4/source-ci-summary.json) établissent
513 tests répartis en 28 suites, ainsi que les parcours faune V3 (56 contrôles),
cargaison (106), recharge (111) et les quatre scénarios V4. Les rapports conservent
les erreurs console observées et leurs attributions, sans transformer une absence
de champ en preuve de zéro erreur. Le typage de toute l'application et la construction
Next de production portent sur le checkout exact `d1224cc4`.

La nouvelle recette V4 compte 110 contrôles et 19 captures. Les cinq images
observation montrent les acteurs ; les cinq images blessure sont masquées par
Pause. Les quatre carnets mobiles et la vue dépôt sont lisibles. Seize images ont
été inspectées ; les trois autres vues reprise sont seulement hachées et conservées.
Les assertions `drawImage`, la frame native blessée et la santé persistée restent
qualifiées techniquement ; les PNG masqués ne prouvent pas cette pose visuellement.
Aucune approbation artistique humaine ou fidélité 1:1 n'est déduite. Les retours V4
navigateur sont des abandons ; l'extraction physique appartient aux tests natifs
séparés. La cargaison historique conserve son unique console 404 non attribuée ;
l'absence de champ console dans le rapport V3 reste inconnue, pas zéro.

Les échecs et corrections de `d0029e98` restent des preuves historiques séparées :
ce candidat antérieur n'est pas admis pour l'application corrigée. Les essais locaux
V4 01/02/03 restent non qualifiants. Le nouveau contrôle officiel de l'inventaire
engagé est encore à observer sur la tête documentaire finale, après le complément
distinct des quatre notes de campagne hors inventaire :

```sh
node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json
```

## Conservation

Les 43 fichiers directs précédents, {archive['totalBytes']} octets, sont archivés
par réutilisation de leurs objets exacts sous [history/359cec26](history/359cec26/README.md).
Les 1 094 preuves imbriquées antérieures restent identiques. Les anciens reçus directs
non remplacés conservent leur portée d'origine. Le dossier d'admission est exclu du
périmètre du générateur inchangé. Application, ressources de jeu, gardes, index et
historique déjà admis n'ont pas été réécrits par cette préparation documentaire.
Cette admission ne constitue ni revue artistique humaine, ni fusion, ni déploiement.
'''
    put('README.md', readme.encode())
    proof_readme = f'''# Preuves officielles — rencontres V4, source d1224cc4

Source `{SOURCE}` ; run `{api_run['id']}` ; tentative `{api_run['run_attempt']}` ;
job `{api_job['id']}` ; artefact `{artifact['id']}`.

`official-artifact.zip` conserve les octets exacts vérifiés contre les métadonnées
GitHub et leur CRC. `artifact-extraction.json` fixe les membres et leurs empreintes.
`official-api-evidence.json` et `official-job.log.gz` conservent la provenance et
le journal intégral, avec son reçu. {receipt_origin}

Les trois revues et leurs scripts sont conservés sans réécriture après exécution.
`review-input-map.json` indique les emplacements des entrées publiées ; reproduire
une revue nécessite un espace de travail distinct, les objets source exacts et les
preuves brutes. Aucun script de revue ne lance le générateur d'inventaire.
Les scripts gardent leurs chemins et conditions d'origine : notamment le programme
racine exige un checkout propre sur d122 et emploie les chemins absolus de l'espace
de revue. Leur portabilité n'a pas été qualifiée. Une reproduction nécessite des copies
isolées et une adaptation explicite des chemins, sans modifier les sources historiques
conservées ici ; les lectures API indépendantes restent des pièces séparées. La carte
indique aussi l'extraction exacte du candidat d002 et l'argument `--d002-inventory`
attendus par la revue secondaire.

`source-ci-summary.json` décrit chaque contrôle et le commit réellement exécuté.
`source-proof-manifest.json` fixe les octets des archives officielles, rapports,
JUnit et journaux retenus. Les archives conservent aussi leurs captures brutes ;
aucune réécriture ou duplication de chaque capture n'est nécessaire pour établir
la traçabilité. Les copies de code de diagnostic éventuelles sont archivées en gzip
pour rester hors compilation TypeScript, sans modifier tsconfig ni une garde.
`ci-source/second-producer-corroboration.json` et son journal intégral compressé
conservent le second producteur intérieur : il écrit le même candidat, puis refuse
l'ancien inventaire engagé. Son ZIP n'a pas été téléchargé ; aucune égalité de ses
octets ZIP n'est revendiquée. Le candidat admis reste exclusivement rattaché au
premier producteur raccords identifié ci-dessus.

`historical-d002/` conserve séparément les quatre archives officielles de la première
source : trois archives planétaires et le candidat qui n'a jamais été admis pour
l'application corrigée. Leurs échecs et réussites gardent cette portée historique.
Le nouveau contrôle d'inventaire après admission reste en attente au gel documentaire.
'''
    put(PROOF + 'README.md', proof_readme.encode())
    admission = {'schemaVersion': 1, 'status': 'ADMITTED_FOR_CURRENT_INTEGRATION',
        'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'sourceCommit': SOURCE, 'sourceTree': SOURCE_TREE, 'sourceAppTree': APP_TREE,
        'sourcePullRequest': 322, 'admissionDirectParent': SOURCE,
        'onlyAdmissionFolderChangedAfterGeneration': True, 'officialGenerator': 'scripts/snapshot-runtime-v113.mjs',
        'previousGenerationSource': CONFIG['previousGenerationSource'],
        'previousAdmissionCommit': CONFIG['previousAdmissionCommit'], 'previousAdmission': 'history/359cec26/admission.json',
        'rootReview': 'root-review.json', 'primaryReview': PROOF + 'primary-candidate-review.json',
        'secondaryReview': PROOF + 'secondary-candidate-review.json',
        'candidate': {'path': 'runtime-inputs.json', 'bytes': candidate['bytes'], 'sha256': candidate['sha256'],
            'gitBlob': candidate['gitBlobSha'], 'runtimeFiles': primary['runtimeFiles'], 'runtimeBytes': primary['runtimeBytes'],
            'exactZipMember': True, 'reserialized': False},
        'comparisonToPreviousAdmission': {'added': 4, 'modified': 11, 'removed': 0,
            'identicalInventoryRowsAndGitObjects': 6706, 'unchangedPublicEntries': 1796,
            'scopeAndBaselineIdentical': True, 'allFifteenSourceBlobsVerified': True,
            'allApplicationFilesIncluded': True, 'canonicalInventoryIsNotAllRepositoryPNGs': True},
        'officialGeneration': {'runId': api_run['id'], 'runAttempt': api_run['run_attempt'], 'jobId': api_job['id'],
            'artifactId': artifact['id'], 'producerExitCode': 0, 'overallJobConclusion': api_job['conclusion'],
            'inventoryCheckExitCode': 1, 'postAdmissionCommitCheck': 'PENDING_ON_FINAL_DOCUMENTARY_HEAD'},
        'generatorReceipt': {'path': 'runtime-generator-receipt.json',
            'kind': 'EXACT_OFFICIAL_ARTIFACT_MEMBER' if primary['rawReceiptInArtifact'] else 'DERIVED_FROM_OFFICIAL_CI_LOG_AND_DOWNLOADED_ARTIFACT',
            'rawReceiptInArtifact': primary['rawReceiptInArtifact'], 'receiptBytesPreservedAfterIndependentReview': True,
            'statusPreserved': 'CANDIDATE_GENERATED_NOT_ADMITTED'},
        'previousAdmissionArchivedByteForByte': {'path': 'previous-admission-archive.json', 'files': 43, 'bytes': archive['totalBytes']},
        'earlierAdmissionHistoryPreservedByteForByte': True, 'unchangedNestedEvidenceFiles': 1094,
        'historical20261103InventoryUntouched': True, 'postAdmissionV274Untouched': True,
        'admissionFolderExcludedFromInventory': True, 'runtimeInputsAndGateSourcesUnchangedByThisAdmission': True,
        'fullPrQualification': 'SOURCE_QUALIFIED_PENDING_POST_ADMISSION_INVENTORY_CHECK',
        'humanArtReview': 'NOT_GRANTED_BY_THIS_ADMISSION', 'runtimeGameplayExecutedByThisAdmission': False,
        'sourceCiEvidence': PROOF + 'source-ci-summary.json',
        'plannedDocumentarySuccessor': {'scope': 'Four campaign Markdown notes only, outside canonical inputs',
            'admissionFolderUnchanged': True, 'runtimeInputsUnchanged': True,
            'firstOfficialCheckTarget': 'FINAL_DOCUMENTARY_HEAD',
            'guardReview': PROOF + 'documentary-successor-guard-review.json'}, 'evidenceFiles': []}
    for path, raw in sorted(payload.items()):
        f = facts(raw)
        admission['evidenceFiles'].append({'path': path[len(PREFIX):], 'bytes': f['bytes'], 'sha256': f['sha256'], 'gitBlob': f['gitBlobSha']})
    js('admission.json', admission)
    # Reuse old archive blobs without hydrating or copying them.
    reuse = [{'path': r['archivePath'], 'mode': r['mode'], 'gitBlobSha': r['gitBlob'],
        'bytes': r['bytes'], 'sha256': r['sha256'], 'previousPath': r['path']} for r in archive['files']]
    written = [{'path': p, 'mode': '100644', **facts(raw)} for p, raw in sorted(payload.items())]
    changes = {}
    for row in written + reuse:
        path = row['path']
        assert path.startswith(PREFIX)
        assert path not in nested, 'Earlier nested evidence must remain identical'
        cursor = changes
        for segment in path.split('/')[:-1]:
            cursor = cursor.setdefault(segment, {})
        cursor[path.split('/')[-1]] = {'mode': row['mode'], 'type': 'blob', 'sha': row['gitBlobSha']}
    trees = []

    def build(path, base_sha, node):
        entries = read_tree(base_sha)
        updates = []
        for name, value in sorted(node.items()):
            if 'sha' in value:
                entry = value
            else:
                prior = entries.get(name)
                assert prior is None or prior['type'] == 'tree'
                child = build((path + '/' + name).strip('/'), prior['sha'] if prior else None, value)
                entry = {'mode': '040000', 'type': 'tree', 'sha': child}
            assert entries.get(name) != entry, 'Descriptor must contain only real changes: ' + path + '/' + name
            entries[name] = entry
            updates.append({'path': name, **entry})
        result = tree_hash(entries)
        assert result != base_sha
        trees.append({'path': path, 'baseTreeSha': base_sha, 'treeSha': result, 'updates': updates, 'immediateEntryCount': len(entries)})
        return result

    prepared = build('', SOURCE_TREE, changes)
    assert not any(r['path'] == 'app' for r in trees)
    root_entries = read_tree(SOURCE_TREE)
    assert root_entries['app']['sha'] == APP_TREE
    assert sha(index_path.read_bytes()) == index_hash and not git('status', '--porcelain')
    args.output_directory.mkdir(parents=False, exist_ok=False)
    retained_dir = args.output_directory / 'files'
    for path, raw in payload.items():
        p = retained_dir / path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(raw)
    descriptor = {'kind': 'EXACT_REVIEWED_DOCUMENTARY_ADMISSION', 'repository': 'darknigthmare/yautja-la-longue-chasse',
        'branch': 'feature/planetes-vivantes-suite-20261210', 'baseCommit': SOURCE, 'expectedSha': SOURCE,
        'treeSha': prepared, 'sourceTreeSha': SOURCE_TREE, 'sourceAppTreeSha': APP_TREE, 'appTreeSha': APP_TREE,
        'message': 'docs(qa): admit official regional encounters V4 inventory',
        'files': written, 'reusedObjects': reuse, 'treesBottomUp': trees,
        'totalFiles': len(written) + len(reuse), 'totalBytes': sum(r['bytes'] for r in written),
        'frozenFilesDirectory': str(retained_dir), 'sourceWorktreeIndexUnchanged': True,
        'sharedIndexSha256BeforeAndAfter': index_hash, 'noGitObjectsWritten': True,
        'noIndexWritten': True, 'noRemoteMutation': True, 'noLazyFetch': True,
        'unchangedNestedEvidenceFiles': len(nested), 'construction': 'Pure in-memory Git hashes from immutable existing trees; bottom-up API trees after root review only.'}
    path = args.output_directory / 'publication.json'
    path.write_text(json.dumps(descriptor, ensure_ascii=False, indent=2) + '\n')
    assert sha(index_path.read_bytes()) == index_hash, 'Source index changed during frozen-file retention'
    assert not git('status', '--porcelain'), 'Source checkout changed during frozen-file retention'
    assert git('rev-parse', 'HEAD').decode().strip() == SOURCE
    print(json.dumps({'descriptor': str(path), 'sha256': sha(path.read_bytes()), 'treeSha': prepared,
        'writtenFiles': len(written), 'reusedFiles': len(reuse), 'writtenBytes': descriptor['totalBytes']}))


if __name__ == '__main__':
    main()
