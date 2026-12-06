#!/usr/bin/env python3
"""Recover the producer's two current LOT11/12 sources without reviving archives.

Run from the repository root. An optional --source-repo can name another local
checkout with the pinned commit. Only immutable Git blobs are read from it.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import subprocess

from PIL import Image

SOURCE_COMMIT = '6198593cf9357e267ae1f0a8d03ce7171a7dd69a'
BASE_COMMIT = 'aa40d5039fa6d96a8cece63963ddfe8d84945886'
DIRECTORY = Path('production/customisation-lot12-recovery-20261205')
DATA_PATH = Path('app/game/data/archiveRecoveredCustomisationPr257Lot12.json')
PACK_ID = 'customisation-lot11-12-pr257-sources-20261205'
PACK_LABEL = 'Customisation · sélection LOT11–12 (PR257)'
SOURCE_PATHS = [
    'app/game/data/producedBodyStudies.json',
    'app/game/data/producedArsenal.json',
    'production/customisation-lot11/generation-summary.json',
    'production/customisation-lot11/arsenal-art-cross-review.json',
    'production/customisation-lot12/generation-summary.json',
    'production/customisation-lot12/greyback-blob-receipt.json',
    'production/customisation-lot12/body-generation-greyback-scar.json',
    'production/customisation-lot12/greyback-scar-cross-review.json',
    'production/customisation-lot12/berserker-cross-review.json',
    'production/produced-arsenal/lot11-generated-review.json',
    'production/produced-arsenal/lot11-github-blob-receipts.json',
    'docs/customisation-lot11-delivery.md',
    'docs/customisation-lot12-delivery.md',
]
CATALOGUES = [
    'app/game/data/archiveRecoveredCustomisationPr257.json',
    'app/game/data/archiveRecoveredCustomisationPr257Lot09.json',
    'app/game/data/archiveRecoveredCustomisationPr257Lot10.json',
]


def sha256(raw):
    return hashlib.sha256(raw).hexdigest()


def blob_sha(raw):
    return hashlib.sha1(f'blob {len(raw)}\0'.encode() + raw).hexdigest()


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-repo', default='.')
    args = parser.parse_args()
    before_head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
    if before_head != BASE_COMMIT:
        raise RuntimeError('Run this historical recovery only on its recorded integration baseline.')
    source_files = []
    staged = {}
    decoded = {}

    def source_bytes(path):
        return subprocess.check_output(['git', '-C', args.source_repo, 'show', f'{SOURCE_COMMIT}:{path}'])

    def source_blob(path):
        return subprocess.check_output(['git', '-C', args.source_repo, 'rev-parse', f'{SOURCE_COMMIT}:{path}'], text=True).strip()

    for path in SOURCE_PATHS:
        raw = source_bytes(path)
        destination = DIRECTORY / 'source-records' / path
        expected = source_blob(path)
        if blob_sha(raw) != expected:
            raise RuntimeError(f'Git blob mismatch: {path}')
        staged[destination] = raw
        source_files.append({'sourcePath': path, 'path': str(destination), 'sourceCommit': SOURCE_COMMIT,
                             'bytes': len(raw), 'sha256': sha256(raw), 'gitBlob': expected})
        if path.endswith('.json'):
            decoded[path] = json.loads(raw)

    body = decoded['app/game/data/producedBodyStudies.json']
    arsenal = decoded['app/game/data/producedArsenal.json']
    body_by_src = {row['src']: row for row in body['assets']}
    policies = {row['studyId']: row for row in body['studyPolicies']}
    archived = {src: row for src, row in body_by_src.items()
                if policies.get(row['studyId'], {}).get('disposition', '').startswith('archived-')}
    old_catalogues = []
    retired = []
    all_existing_ids = set()
    all_existing_sources = set()
    for path in CATALOGUES:
        raw = Path(path).read_bytes()
        old_catalogues.append({'path': path, 'bytes': len(raw), 'sha256': sha256(raw), 'gitBlob': blob_sha(raw)})
        for row in json.loads(raw)['assets']:
            all_existing_ids.add(row['id'])
            all_existing_sources.add(row['src'])
            producer = archived.get(row['src'])
            if producer:
                if producer['sha256'] != row['sha256']:
                    raise RuntimeError(f'Producer changed bytes for archived existing source: {row["id"]}')
                policy = policies[producer['studyId']]
                retired.append({'id': row['id'], 'src': row['src'], 'sourceAssetId': producer['id'],
                                'sourceStudyId': producer['studyId'], 'sourceCatalogue': path,
                                'sha256': row['sha256'], 'sourceCommit': SOURCE_COMMIT,
                                'producerDisposition': policy['disposition'], 'reason': policy['reason']})
    if len(retired) != 14:
        raise RuntimeError(f'Expected the 14 existing archived selections, found {len(retired)}')

    delivery = {'kind': 'git-commit', 'repository': 'darknigthmare/yautja-la-longue-chasse',
                'commit': SOURCE_COMMIT, 'pullRequest': 257,
                'url': f'https://github.com/darknigthmare/yautja-la-longue-chasse/tree/{SOURCE_COMMIT}'}
    assassin = next(row for row in arsenal['assets'] if row['id'] == 'assassin-wrist-cannon-neca')
    assassin_entry = next(row for row in arsenal['entries'] if row['id'] == assassin['id'])
    assassin_review = decoded['production/produced-arsenal/lot11-generated-review.json']['images'][0]
    greyback = next(row for row in body['assets'] if row['id'] == 'elder-balanced-greyback-equipped-front-lot12')
    greyback_review = decoded['production/customisation-lot12/greyback-scar-cross-review.json']['assets'][0]
    assets = []
    selected = []
    image_checks = []
    for producer, kind, label, view, group, note, limits in [
        (assassin, 'equipment', assassin_entry['label'], assassin_review['view'], 'assassin',
         assassin_entry['note'], assassin_review['reviewFr']),
        (greyback, 'reference', greyback['label'], greyback['view'], 'elder',
         greyback['note'], list(greyback_review['findings'].values()) + greyback_review['limits']),
    ]:
        source_path = 'public' + producer['src']
        raw = source_bytes(source_path)
        git_blob = source_blob(source_path)
        if sha256(raw) != producer['sha256'] or blob_sha(raw) != git_blob:
            raise RuntimeError(f'Selected image differs from producer: {source_path}')
        image = Image.open(io.BytesIO(raw))
        image.load()
        if image.mode != 'RGBA' or image.size != (producer['width'], producer['height']):
            raise RuntimeError(f'Native format mismatch: {source_path}')
        alpha = image.getchannel('A')
        histogram = alpha.histogram()
        if histogram[0] == 0 or sum(histogram[8:]) == 0:
            raise RuntimeError(f'No usable transparency or foreground: {source_path}')
        image_checks.append({'path': source_path, 'dimensions': list(image.size), 'mode': image.mode,
                             'alphaExtrema': list(alpha.getextrema()), 'alphaZeroPixels': histogram[0],
                             'alphaBoundsAtLeast8': list(alpha.point(lambda a: 255 if a >= 8 else 0).getbbox()),
                             'alphaBorderMax': max(alpha.crop((0, 0, image.width, 1)).getextrema()[1],
                                                   alpha.crop((0, image.height - 1, image.width, image.height)).getextrema()[1],
                                                   alpha.crop((0, 0, 1, image.height)).getextrema()[1],
                                                   alpha.crop((image.width - 1, 0, image.width, image.height)).getextrema()[1]),
                             'nativePixelsModified': False})
        asset_id = 'archive-20261205:' + producer['id']
        if asset_id in all_existing_ids or producer['src'] in all_existing_sources:
            raise RuntimeError(f'Duplicate selection: {asset_id}')
        asset = {
            'id': asset_id, 'identityId': asset_id, 'label': label, 'packId': PACK_ID, 'packLabel': PACK_LABEL,
            'version': '2026-12-05 · sélection LOT11–12', 'priority': 223, 'preferredVersion': True,
            'kind': kind, 'groupId': 'customisation-' + group,
            'groupLabel': 'Assassin · équipement' if kind == 'equipment' else 'Greyback · étude équipée',
            'role': '', 'roleLabel': 'Module de poignet · source fixe' if kind == 'equipment' else 'Étude équipée · face',
            'lifeStage': '', 'regionId': '', 'morphotypeId': 'elder' if kind == 'reference' else '', 'masked': '',
            'src': producer['src'], 'width': image.width, 'height': image.height, 'bytes': len(raw),
            'sha256': sha256(raw), 'sourceGitBlob': git_blob,
            'sourceArchive': 'Livraison Git PR #257 · sélection LOT12', 'insideArchive': None,
            'sourcePath': source_path, 'sourceStatus': 'published-native-source-newly-connected',
            'producerStatus': producer['artStatus'], 'pose': view + ' · pose native statique',
            'motionStatus': 'single-pose-static', 'canonicalFidelity': producer['canonicalFidelity'],
            'sourceNote': note + ' PNG natif conservé à l’octet ; ce raccord concerne la consultation des sources.',
            'sourceLimits': limits + ['Le raccord de gameplay de PR257 reste distinct de cette galerie ; aucune animation, validation artistique humaine ou certification 1:1 ajoutée.'],
            'supersedesIdentityId': '', 'supersededByIdentityId': '', 'canonicalSubject': label,
            'canonicalState': view, 'fullBody': True if kind == 'reference' else None,
            'bodyComposition': 'reference-image', 'nativeNature': 'generated-native-rgba',
            'selectionPolicy': 'exact-current-selection-from-producer-manifest', 'runtimeUse': 'source-library-review',
            'sourceDelivery': delivery, 'sourceReferences': producer['sourceUrls'],
            'sourceReferenceBasis': 'Références fabricant documentées par le producteur ; photographies et limites identifiées dans les reçus de production conservés.',
            'sourceAssetId': producer['id'], 'sourceStudyId': producer.get('studyId', ''), 'sourceView': view,
            'rigReady': False, 'animationReady': False, 'humanArtValidated': False,
        }
        assets.append(asset)
        staged[Path(source_path)] = raw
        source_files.append({'sourcePath': source_path, 'path': source_path, 'sourceCommit': SOURCE_COMMIT,
                             'bytes': len(raw), 'sha256': sha256(raw), 'gitBlob': git_blob})
        selected.append({'id': asset_id, 'sourceAssetId': producer['id'], 'path': source_path,
                         'gitBlob': git_blob, 'sha256': sha256(raw), 'bytes': len(raw), 'producerRecord': producer})

    excluded = []
    for src, row in archived.items():
        if src in all_existing_sources:
            continue
        path = 'public' + src
        excluded.append({'sourceAssetId': row['id'], 'sourceStudyId': row['studyId'], 'sourcePath': path,
                         'sha256': row['sha256'], 'sourceGitBlob': source_blob(path), 'copied': False,
                         'sourceCommit': SOURCE_COMMIT, 'producerDisposition': policies[row['studyId']]['disposition'],
                         'reason': policies[row['studyId']]['reason']})
    if len(excluded) != 7:
        raise RuntimeError(f'Expected 7 unimported archived images, found {len(excluded)}')

    summary = {'selectedPngs': 2, 'nativeBytes': sum(row['bytes'] for row in assets), 'equipmentSources': 1,
               'bodyViewSources': 1, 'existingSelectionsNowArchived': 14, 'producerArchivedPngs': 21,
               'archivedProducerPngsNotImported': 7, 'newGenerationsRequested': 0, 'archiveImported': False,
               'alreadyPublishedInGitHub': True, 'gameplayMergedFromPr257': False, 'sourceImagesReplaced': 0,
               'humanArtValidated': False, 'oneToOneCertified': False}
    pack = {'id': PACK_ID, 'label': PACK_LABEL, 'version': '2026-12-05', 'priority': 223,
            'archive': 'Livraison Git PR #257 · sélection LOT11–12', 'insideArchive': None, 'sha256': '',
            'sourceDelivery': delivery, 'pngEntriesImported': 2, 'recordEntries': 2, 'status': 'source-library-review'}
    data = {'schemaVersion': 'yautja.customisation-lot12-source-recovery.20261205.v1', 'date': '2026-12-05',
            'sourceDelivery': delivery, 'summary': summary, 'packs': [pack], 'assets': assets,
            'existingRecordsToArchive': retired}
    receipt = {'schemaVersion': 1, 'date': '2026-12-05', 'baselineCommit': BASE_COMMIT,
               'sourceDelivery': delivery, 'summary': summary, 'selected': selected,
               'existingRecordsToArchive': retired, 'excludedProducerImages': excluded,
               'historicalCataloguesPreserved': old_catalogues, 'sourceFiles': source_files,
               'scope': 'Exact source recovery and current producer selection; no gameplay, new generation, pixel edit, rig, animation or human art approval.'}
    staged[DATA_PATH] = json_bytes(data)
    staged[DIRECTORY / 'manifest.json'] = json_bytes(receipt)
    staged[DIRECTORY / 'image-integrity.json'] = json_bytes({'schemaVersion': 1, 'date': '2026-12-05', 'images': image_checks})
    for path, raw in staged.items():
        if path.exists() and path.read_bytes() != raw:
            raise RuntimeError(f'Refusing to replace different bytes: {path}')
    for path, raw in staged.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    if subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip() != before_head:
        raise RuntimeError('HEAD changed during recovery')
    print(json.dumps({'selectedPngs': 2, 'nativeBytes': summary['nativeBytes'], 'retiredSelections': len(retired),
                      'excludedUnimportedPngs': len(excluded), 'copiedSourceFiles': len(source_files),
                      'writtenFiles': len(staged), 'headUnchanged': before_head}, ensure_ascii=False))


if __name__ == '__main__':
    main()
