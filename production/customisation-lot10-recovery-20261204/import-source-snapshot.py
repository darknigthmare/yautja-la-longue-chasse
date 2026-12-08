#!/usr/bin/env python3
"""Recover pinned LOT10 native bytes and producer records, without runtime import."""

import argparse
import hashlib
import json
import shutil
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
PACK = 'customisation-lot10-pr257-sources'
SNAPSHOTS = [
    'app/game/data/producedArsenal.json',
    'app/game/data/producedBodyStudies.json',
    'production/arsenal-lot07/inventory.json',
    'production/arsenal-lot07/native-assets.json',
]


def read(path):
    return json.loads(path.read_text())


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')


def git(repo, *args):
    return subprocess.check_output(['git', *args], cwd=repo)


def tree(repo, revision):
    result = {}
    for row in git(repo, 'ls-tree', '-r', '-z', '--full-tree', revision).split(b'\0'):
        if not row:
            continue
        head, name = row.split(b'\t', 1)
        mode, kind, sha = head.decode().split()
        result[name.decode()] = {'mode': mode, 'type': kind, 'sha': sha}
    return result


def blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def sha256(raw):
    return hashlib.sha256(raw).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source_root', type=Path)
    args = parser.parse_args()
    source = args.source_root.resolve(strict=True)
    delivery = read(HERE / 'source-delivery.json')
    commit = delivery['sourceCommit']
    if git(source, 'rev-parse', commit + '^{tree}').decode().strip() != delivery['sourceTree']:
        raise ValueError('Source Git tree differs from the remotely observed commit')
    if git(source, 'rev-parse', commit + '^').decode().strip() != delivery['previousCommit']:
        raise ValueError('Source parent differs from LOT09')
    if git(ROOT, 'rev-parse', 'HEAD').decode().strip() != delivery['baselineCommit']:
        raise ValueError('Destination moved since the frozen baseline')
    source_tree, target_tree = tree(source, commit), tree(ROOT, 'HEAD')
    published = [f['filename'] for f in delivery['comparison']['files'] if f['status'] == 'added']
    allowed = ('public/assets/produced-', 'production/customisation-lot10/', 'production/produced-arsenal/lot10-')
    if any(not (p.startswith(allowed) or p == 'docs/customisation-lot10-delivery.md') for p in published):
        raise ValueError('Unexpected added path outside the source-only scope')
    mappings = [(p, p) for p in published] + [
        (p, str((HERE / 'source-records' / p).relative_to(ROOT))) for p in SNAPSHOTS
    ]
    verified = []
    payloads = {}
    # Verify every input and destination before copying any file.
    for source_path, target_path in mappings:
        original = source / source_path
        entry = source_tree[source_path]
        if entry['type'] != 'blob' or original.is_symlink() or not original.is_file():
            raise ValueError('Expected regular published source: ' + source_path)
        raw = original.read_bytes()
        if blob(raw) != entry['sha']:
            raise ValueError('Working source differs from the pinned commit: ' + source_path)
        destination = ROOT / target_path
        if destination.exists() and destination.read_bytes() != raw:
            raise ValueError('Refusing to overwrite different bytes: ' + target_path)
        payloads[source_path] = raw
        verified.append({'sourcePath': source_path, 'path': target_path, **entry,
                         'bytes': len(raw), 'sha256': sha256(raw)})
    images = [row for row in verified if row['sourcePath'].endswith('.png')]
    if len(images) != 10 or sum(row['bytes'] for row in images) != 10_393_848:
        raise ValueError('Unexpected native image selection')
    target_blobs = {row['sha'] for row in target_tree.values() if row['type'] == 'blob'}
    if any(row['path'] in target_tree or row['sha'] in target_blobs for row in images):
        raise ValueError('A selected image is already present in the baseline')
    for row in verified:
        destination = ROOT / row['path']
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / row['sourcePath'], destination)
        if blob(destination.read_bytes()) != row['sha']:
            raise ValueError('Copy differs from source: ' + row['path'])

    bodies = json.loads(payloads['app/game/data/producedBodyStudies.json'])['assets']
    arsenal = json.loads(payloads['app/game/data/producedArsenal.json'])
    weapon_review = json.loads(payloads['production/produced-arsenal/lot10-generated-review.json'])
    old_fronts = read(ROOT / 'app/game/data/archiveRecoveredCustomisationPr257Lot09.json')['assets']
    source_delivery = {'kind': 'git-commit', 'repository': delivery['repository'], 'commit': commit,
                       'pullRequest': 257, 'url': 'https://github.com/' + delivery['repository'] + '/tree/' + commit}
    angles = {'profile-left': 'profil gauche', 'profile-right': 'profil droit', 'rear': 'dos'}
    assets, selected = [], []
    for image in images:
        source_id = Path(image['path']).stem
        body = next((a for a in bodies if a['id'] == source_id), None)
        source_record = body or next(a for a in arsenal['assets'] if a['id'] == source_id)
        identifier = 'archive-20261204:' + source_id
        references = []
        if body:
            front = next(a for a in old_fronts if a['sourcePath'].endswith('/' + body['studyId'] + '-front-lot09.png'))
            front_bytes = (ROOT / front['sourcePath']).read_bytes()
            if sha256(front_bytes) != front['sha256'] or blob(front_bytes) != source_tree[front['sourcePath']]['sha']:
                raise ValueError('The retained LOT09 face differs: ' + front['sourcePath'])
            references.append({
                'id': front['id'], 'label': front['label'] + ' · face LOT09 conservée',
                'src': front['src'], 'sourcePath': front['sourcePath'], 'sha256': front['sha256'],
                'width': front['width'], 'height': front['height'],
                'publicationUrl': 'https://github.com/' + delivery['repository'] + '/blob/' + delivery['previousCommit'] + '/' + front['sourcePath'],
                'publicationLabel': 'LOT09 · face conservée',
            })
            references.extend(body['sourceUrls'])
            label = body['label'] + ' · ' + angles[body['view']]
            if body['bodyMorphId'] == 'young':
                label += ' · novice adulte'
            limits = [
                'Vue fixe d’une étude existante ; aucune nouvelle anatomie, aucun corps de PNJ ni cycle animé n’est créé par ce raccord.',
                'Les vêtements anthracite sont une création du projet ; les parties cachées, plis et détails latéraux restent reconstruits.',
                'Les marges et faibles franges alpha natives sont conservées sans retouche ; validation artistique humaine et fidélité canonique 1:1 non acquises.',
            ]
            if body['bodyMorphId'] == 'huntress':
                limits.append('Cette étude possède sa face et ses deux profils. La demande de dos LOT10 a été refusée sans image et aucun dos n’est ajouté.')
            group = 'customisation-' + body['bodyMorphId']
            group_label = {'elder': 'Ancien · études de corps', 'huntress': 'Chasseresse · études de corps', 'young': 'Jeune sang adulte · études de corps'}[body['bodyMorphId']]
            note, role, pose = body['note'], 'Étude de corps · ' + angles[body['view']], angles[body['view']] + ' · pose native statique'
        else:
            review = next(a for a in weapon_review['images'] if a['id'] == source_id)
            entry = next(a for a in arsenal['entries'] if a['id'] == source_id)
            references.extend(source_record['sourceUrls'])
            label = review['labelFr']
            limits = list(review['reviewFr']) + ['Le raccord des prises et comportements décrit par la branche productrice reste distinct de cette consultation statique. Aucun équipement ou défaut de sauvegarde n’est modifié ici.']
            group = 'customisation-' + ('ahab' if source_id.startswith('ahab') else 'exiled')
            group_label = 'Ahab · équipement' if source_id.startswith('ahab') else 'Exiled · équipement'
            note = ('Une configuration d’un seul modèle Ahab, composée de deux lames, avec leurs racines visibles et sans boîtier. ' if source_id.startswith('ahab') else 'Hook, apparence du War Club PHG, conservé comme un seul modèle distinct du crochet Alpha. ')
            note += 'PNG natif publié, conservé à l’octet ; consultation des sources uniquement. Les pivots et prises restent des propositions sans validation artistique humaine ni certification 1:1.'
            role, pose = 'Modèle d’équipement · source fixe', review['view'] + ' · pose native statique'
        asset = {
            'id': identifier, 'identityId': identifier, 'label': label,
            'packId': PACK, 'packLabel': 'Customisation · LOT10 (PR257)', 'version': '2026-12-04 · LOT10',
            'priority': 219, 'preferredVersion': True, 'kind': 'reference' if body else 'equipment',
            'groupId': group, 'groupLabel': group_label, 'role': '', 'roleLabel': role,
            'lifeStage': 'adulte' if body and body['bodyMorphId'] == 'young' else '',
            'regionId': '', 'morphotypeId': body['bodyMorphId'] if body else '', 'masked': '',
            'src': source_record['src'], 'width': source_record['width'], 'height': source_record['height'],
            'bytes': image['bytes'], 'sha256': image['sha256'], 'sourceGitBlob': image['sha'],
            'sourceArchive': 'Livraison Git PR #257 · LOT10', 'insideArchive': None,
            'sourcePath': image['path'], 'sourceStatus': 'published-native-source-newly-connected',
            'producerStatus': source_record['artStatus'], 'pose': pose, 'motionStatus': 'single-pose-static',
            'canonicalFidelity': source_record['canonicalFidelity'], 'sourceNote': note, 'sourceLimits': limits,
            'supersedesIdentityId': '', 'supersededByIdentityId': '',
            'canonicalSubject': body['label'] if body else label, 'canonicalState': body['view'] if body else review['view'],
            'fullBody': True if body else None, 'bodyComposition': 'reference-image',
            'nativeNature': 'generated-native-rgba', 'selectionPolicy': 'latest-selected-only',
            'runtimeUse': 'source-library-review', 'sourceDelivery': source_delivery,
            'sourceReferences': references,
            'sourceReferenceBasis': 'Face LOT09 retenue, conservée à l’identique, et référence secondaire officielle ; la nouvelle vue reste une étude indépendante.' if body else 'Références officielles documentées par la livraison productrice ; liens conservés avec les limites de sa revue.',
            'sourceAssetId': source_id, 'sourceStudyId': body['studyId'] if body else '',
            'sourceView': body['view'] if body else review['view'],
            'rigReady': False, 'animationReady': False, 'humanArtValidated': False,
        }
        if asset['sha256'] != source_record['sha256']:
            raise ValueError('Producer metadata hash differs: ' + source_id)
        assets.append(asset)
        selected.append({'id': identifier, 'sourceAssetId': source_id, 'path': image['path'],
                         'bytes': image['bytes'], 'sha256': image['sha256'], 'gitBlob': image['sha'],
                         'producerRecord': source_record, **({'producerEntry': entry} if not body else {})})
    if len({a['sourceStudyId'] for a in assets if a['kind'] == 'reference'}) != 3:
        raise ValueError('Expected three existing body studies')
    summary = {'selectedPngs': 10, 'nativeBytes': 10_393_848, 'bodyViewSources': 8, 'existingBodyStudies': 3,
               'equipmentSources': 2, 'newGenerationsRequested': 0, 'archiveImported': False,
               'alreadyPublishedInGitHub': True, 'gameplayMergedFromPr257': False,
               'sourceImagesReplaced': 0, 'producerBlockedBodyViews': 1,
               'preservedPreviousRecords': 2794, 'humanArtValidated': False, 'oneToOneCertified': False}
    manifest = {'schemaVersion': 'yautja.customisation-lot10-source-recovery.20261204.v1', 'date': '2026-12-04',
                'sourceDelivery': source_delivery, 'summary': summary,
                'packs': [{'id': PACK, 'label': 'Customisation · LOT10 (PR257)', 'version': '2026-12-04',
                           'priority': 219, 'archive': 'Livraison Git PR #257 · LOT10', 'insideArchive': None,
                           'sha256': '', 'sourceDelivery': source_delivery, 'pngEntriesImported': 10,
                           'recordEntries': 10, 'status': 'source-library-review'}], 'assets': assets}
    write(ROOT / 'app/game/data/archiveRecoveredCustomisationPr257Lot10.json', manifest)
    write(HERE / 'known-tree.json', [{'path': row['path'], 'mode': row['mode'], 'type': 'blob', 'sha': row['sha']} for row in verified])
    write(HERE / 'source-files.json', {'sourceCommit': commit, 'sourceTree': delivery['sourceTree'], 'files': verified})
    write(HERE / 'tree-comparison.json', {
        'sourceTree': delivery['sourceTree'], 'sourceTreeEntries': len(source_tree),
        'sourceBlobEntries': sum(a['type'] == 'blob' for a in source_tree.values()),
        'targetCommit': delivery['baselineCommit'], 'targetTreeEntries': len(target_tree),
        'targetBlobEntries': len([a for a in target_tree.values() if a['type'] == 'blob']),
        'comparedPngs': 10, 'samePathPresent': 0, 'sameBlobPresent': 0,
        'images': [{'path': a['path'], 'sha': a['sha'], 'bytes': a['bytes'], 'sha256': a['sha256']} for a in images],
    })
    write(HERE / 'manifest.json', {
        'schema': 'yautja.customisation-lot10-recovery.receipt.20261204.v1', 'date': '2026-12-04',
        'baselineCommit': delivery['baselineCommit'], 'sourceDelivery': source_delivery, 'summary': summary,
        'preservedLibraryRegistry': read(HERE / 'baseline.json'), 'selected': selected, 'publishedFiles': verified,
        'blockedBodyViews': [{'sourceId': 'huntress-balanced-training-rear-lot10', 'status': 'producer-refusal-without-image',
                             'selected': False, 'report': 'production/customisation-lot10/body-generation-summary.json'}],
        'method': 'Verify the local source Git object against the remotely observed commit tree, then verify every copied file against its blob. Copy native PNGs once to their published public paths. Preserve added producer records; archive modified catalogues and LOT07 producer inventories under source-records without overwriting active catalogues or historical receipts.',
        'limits': ['Eight angles belong to three existing body studies; they do not represent eight new characters or animations.',
                   'Two equipment models comprise one Ahab blade pair and one Exiled Hook/War Club; producer gameplay and save-default changes are not imported.',
                   'Producer tests, prompts, review logs and runtime claims describe the source branch. Recovery verification is recorded separately.',
                   'No human art approval, rig approval or canonical 1:1 certification is inferred from exact-byte recovery.'],
    })
    print(json.dumps({'status': 'PASS', 'images': len(images), 'nativeBytes': summary['nativeBytes'],
                      'publishedPathsPreserved': len(published), 'archivedProducerSnapshots': len(SNAPSHOTS),
                      'knownBlobs': len(verified), 'allCopiedBytes': sum(a['bytes'] for a in verified)}))


if __name__ == '__main__':
    main()
