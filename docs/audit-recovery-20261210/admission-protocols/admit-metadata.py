import argparse, datetime, hashlib, json, shutil, subprocess, zipfile, os
os.environ["GIT_NO_LAZY_FETCH"]="1"
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument('--source', required=True)
p.add_argument('--root-review', required=True)
p.add_argument('--secondary-review', required=True)
p.add_argument('--metadata', required=True)
p.add_argument('--zip', required=True)
p.add_argument('--repo', required=True)
p.add_argument('--out', required=True)
a = p.parse_args()
repo = Path(a.repo).resolve()
prefix = 'docs/qa/current-integration-20261208/'
dest = Path(a.out).resolve()
assert not dest.exists(), 'Admission preparation requires a new output directory'
dest.mkdir(parents=True)
def git(*args): return subprocess.check_output(['git', '--no-lazy-fetch', *args], cwd=repo)
def sha(b): return hashlib.sha256(b).hexdigest()
def write_json(path, value): path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')

assert git('cat-file', '-t', a.source).decode().strip() == 'commit'
root = json.loads(Path(a.root_review).read_text())
secondary = json.loads(Path(a.secondary_review).read_text())
meta = json.loads(Path(a.metadata).read_text())
assert root['status'] == 'ROOT_INDEPENDENT_BYTE_REVIEW_PASS'
assert secondary['status'] == 'INDEPENDENT_V113_BYTE_REVIEW_PASS'
assert root['sourceCommit'] == secondary['sourceCommit'] == a.source
assert root['candidate'] == secondary['candidate']
assert root['zip']['sha256'] == secondary['zipSha256'] == sha(Path(a.zip).read_bytes())
assert meta['run']['head_sha'] == a.source and meta['run']['conclusion'] == 'success'
assert meta['artifact']['digest'] == 'sha256:' + root['zip']['sha256']
assert secondary['sourceFingerprint']['matchesOfficialLog'] is True

old = json.loads(git('show', a.source + ':' + prefix + 'admission.json'))
archive_name = old['sourceCommit'][:8]
archive = dest / 'history' / archive_name
archive.mkdir(parents=True, exist_ok=True)
records = []
for row in git('ls-tree', a.source + ':' + prefix.rstrip('/')).decode().splitlines():
    info, name = row.split('\t', 1)
    mode, kind, oid = info.split()
    if kind != 'blob': continue
    b = git('cat-file', 'blob', oid)
    target = archive / name
    assert not target.exists() or target.read_bytes() == b, name
    target.write_bytes(b)
    records.append({'path': prefix + name, 'archive': 'history/' + archive_name + '/' + name,
                    'bytes': len(b), 'sha256': sha(b), 'gitBlob': oid})

with zipfile.ZipFile(a.zip) as z:
    def raw(name):
        hits = [n for n in z.namelist() if n.endswith('/' + name)]
        assert len(hits) == 1, (name, hits)
        return z.read(hits[0])
    candidate_raw = raw('runtime-inputs.candidate.json')
    assert sha(candidate_raw) == root['candidate']['sha256']
    (dest / 'runtime-inputs.json').write_bytes(candidate_raw)
    for name in ['runtime-generator-receipt.json', 'runtime-generator.log',
                 'runtime-reproduction.log', 'current-source-check.log', 'consolidation-regressions.log']:
        (dest / name).write_bytes(raw(name))

receipt = json.loads((dest / 'runtime-generator-receipt.json').read_text())
assert receipt['status'] == 'CANDIDATE_GENERATED_NOT_ADMITTED'
assert receipt['admission'] == 'pending-independent-review'
assert receipt['sourceCommit'] == a.source
zip_name = 'official-artifact-' + a.source[:8] + '.zip'
shutil.copyfile(a.zip, dest / zip_name)
shutil.copyfile(a.root_review, dest / 'root-review.json')
shutil.copyfile(a.secondary_review, dest / 'candidate-review.json')
delta = Path(a.root_review).with_name('root-delta-git-byte-checks.json')
shutil.copyfile(delta, dest / 'candidate-git-byte-review.json')
write_json(dest / 'remote-evidence.json', meta)
write_json(dest / 'previous-admission-archive.json', {
    'sourceCommit': a.source, 'previousGenerationSource': old['sourceCommit'],
    'status': 'PRESERVED_BYTE_FOR_BYTE', 'files': records,
    'earlierHistoryDirectoriesUnchanged': True, 'postAdmissionV274Unchanged': True,
})

entries = {e['path'] for e in json.loads(candidate_raw)['entries']}
v17 = old.get('v17Boundary', {})
v17_remaining = [n for n in old.get('v17RemainingDeclaredExclusions', v17.get('declaredInventoryExclusions', [])) if n not in entries]
evidence_names = ['root-review.json', 'candidate-review.json', 'candidate-git-byte-review.json',
                  'runtime-inputs.json', 'runtime-generator-receipt.json', 'runtime-generator.log',
                  'runtime-reproduction.log', 'current-source-check.log', 'consolidation-regressions.log',
                  'remote-evidence.json', 'previous-admission-archive.json', zip_name]
admission = {
    'schemaVersion': 1, 'status': 'ADMITTED_FOR_CURRENT_INTEGRATION',
    'reviewedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'officialGenerator': 'scripts/snapshot-runtime-v113.mjs',
    'sourceCommit': a.source, 'sourceTree': root['sourceTree'],
    'retainedSourcePrHeads': len(root['sourceHeads']), 'sourceHeads': root['sourceHeads'],
    'remoteEvidence': meta, 'rootReview': 'root-review.json', 'secondaryReview': 'candidate-review.json',
    'candidate': root['candidate'], 'comparisonToPreviousAdmission': secondary['comparisonToPreviousAdmission'],
    'currentSourceFingerprint': secondary['sourceFingerprint'],
    'sourceDeclaration': secondary['sourceDeclaration'],
    'generatorReceiptPreservedRaw': True,
    'previousAdmissionArchivedByteForByte': {'sourceCommit': a.source, 'previousGenerationSource': old['sourceCommit'], 'files': records},
    'earlierAdmissionHistoryPreservedByteForByte': sorted('history/' + row.split('\t', 1)[1] for row in git('ls-tree', a.source + ':' + prefix + 'history').decode().splitlines() if row.split('\t', 1)[0].split()[1] == 'tree' and row.split('\t', 1)[1] != archive_name),
    'historical20261103InventoryUntouched': True, 'postAdmissionV274Untouched': True,
    'admissionFolderExcludedFromInventory': True, 'onlyAdmissionFolderChangedAfterGeneration': True,
    'v17RemainingDeclaredExclusions': v17_remaining,
    'fullPrQualification': 'PENDING_ON_ADMISSION_COMMIT',
    'humanArtReview': 'NOT_GRANTED_BY_THIS_ADMISSION', 'runtimeGameplayExecutedByThisAdmission': False,
    'scope': 'Exact official V113 declared current runtime inputs, source ancestry and independently rehashed source fingerprint. Application CI, native journeys, production deployment and human art approval remain separate evidence.',
    'evidenceFiles': [{'path': n, 'bytes': (dest/n).stat().st_size, 'sha256': sha((dest/n).read_bytes())} for n in evidence_names],
    'limits': [
        'The raw generator receipt remains a generation receipt; this admission is the separate decision after two independent byte reviews.',
        'The official runtime generator checks its declared source and asset scope. It does not certify every repository asset, a complete campaign or artwork fidelity.',
        'Older clinical, browser, deployment and full-CI results remain tied to their own source commits and are not relabelled as results of this source.',
        f"All declared source PR heads through #{max(int(row['number']) for row in root['sourceHeads'])} are retained. New PRs or later branch updates require a separate verified integration.",
    ],
}
write_json(dest / 'admission.json', admission)
comp = secondary['comparisonToPreviousAdmission']
fingerprint = secondary['sourceFingerprint']
readme = f'''# Inventaire courant admis — consolidation de {len(root['sourceHeads'])} PR

L’inventaire courant reproduit exactement le fichier brut du générateur officiel sur `{a.source}`, arbre `{root['sourceTree']}`. Deux revues indépendantes vérifient les octets Git, les empreintes, la déclaration de sources et l’ascendance des PR retenues.

## Production officielle

- [Exécution {meta['run']['id']}]({meta['run']['html_url']}) : succès sur le SHA indiqué, tentative {meta['run']['run_attempt']}.
- Artefact `{meta['artifact']['id']}`, archive `{zip_name}` : {root['zip']['bytes']:,} octets ; SHA-256 `{root['zip']['sha256']}`.
- Inventaire : {root['candidate']['files']:,} entrées, {root['candidate']['entryBytes']:,} octets inventoriés ; JSON de {root['candidate']['bytes']:,} octets, SHA-256 `{root['candidate']['sha256']}`.
- {root['added']} entrées ajoutées, {root['changed']} modifiées, aucune retirée, {root['unchangedRowsAndGitObjects']} identiques avec le même objet Git. Les {root['directlyHashed']} entrées nouvelles ou modifiées ont été recalculées depuis les blobs de la source exacte.
- Empreinte indépendante des sources : {fingerprint['files']:,} fichiers, {fingerprint['bytes']:,} octets ; SHA-256 `{fingerprint['sha256']}`. La valeur correspond au journal officiel.

Les journaux bruts de génération, de reproduction, de contrôle des sources et des régressions sont conservés. Le reçu garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`, car il décrit la génération. La décision ultérieure est portée uniquement par `admission.json`.

## Conservation et ascendance

Les {len(root['sourceHeads'])} têtes de PR gelées jusqu’à #{max(int(row['number']) for row in root['sourceHeads'])} sont ancêtres de cette source. Les parcours de vie, la capture pour la Réserve et les soins partagent leurs protections de sauvegarde sans retirer les précédentes fonctionnalités.

Les {len(records)} anciens fichiers courants sont archivés octet pour octet dans `history/{archive_name}/`. Les archives antérieures, `post-admission-v274/` et l’inventaire historique du 3 novembre restent inchangés. Le dossier courant d’admission est exclu du générateur pour éviter toute autoréférence.

## Portée de la décision

Cette admission valide le contrat V113 déclaré. Les contrôles applicatifs de la PR doivent encore passer sur le commit d’admission, notamment la reproduction de l’inventaire courant. Les parcours navigateur, le build et le déploiement conservent leurs preuves distinctes. Aucun statut de fidélité artistique 1:1 n’est accordé par ce contrôle technique.

Le périmètre V17 conserve {len(v17_remaining)} exclusions de déclaration, énumérées dans `admission.json`. L’admission ne présente pas ces fichiers comme gelés par V113. Les résultats des anciennes sources restent dans leurs archives, avec leurs propres limitations.
'''
(dest / 'README.md').write_text(readme)
changes = sorted(prefix + str(path.relative_to(dest)) for path in dest.rglob('*') if path.is_file())
assert changes and all(path.startswith(prefix) and '..' not in Path(path).parts for path in changes)
write_json(dest.parent / (dest.name + '-file-map.json'), {'sourceCommit': a.source, 'sourceTree': root['sourceTree'], 'prefix': prefix, 'outputDirectory': str(dest), 'paths': changes, 'historicalArchiveRecords': records})
print(json.dumps({'status': 'ADMISSION_PREPARED', 'source': a.source, 'archivedFiles': len(records),
                  'changedPaths': len(changes), 'candidate': root['candidate'], 'sourcePrHeads': len(root['sourceHeads'])}))
