#!/usr/bin/env python3
"""Additive Hornhead extraction; never runs the historical aggregate writer.

Reuses the reviewed source-pixel masks and opaque joint caps from the existing
extractor. All writable outputs belong to this subject's production/asset paths.
"""
from __future__ import annotations

import hashlib
import importlib.util
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

PROD = Path(__file__).resolve().parent
ROOT = PROD.parents[2]
VID = 'observations-hornhead'
PUBLIC = ROOT / 'public/assets/user-variants'


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def install_hornhead_body_masks(extractor) -> None:
    """Keep the shared extractor, but limit its long-pagne rule to this short cover.

    The reviewed source cover ends at 52% of body height. The generic extractor
    reserves the central column down to 84%, which would pin inner-thigh skin to
    the pelvis. Reassign only that column to the original leg slots, then share
    the same opaque source pixels across the two hip joint caps. No pixels drawn.
    """
    original_masks = extractor.body_masks

    def hornhead_masks(image, hand_side_boundary=None):
        masks = original_masks(image, hand_side_boundary)
        width, height = image.size
        yy, xx = np.mgrid[0:height, 0:width]
        x, y = xx / max(1, width - 1), yy / max(1, height - 1)
        central = (x >= .42) & (x <= .58) & (y > .52) & (y <= .84)
        pelvis = extractor.BODY_SLOTS.index('pelvis')
        masks[pelvis] &= ~central
        for side, condition in [('back', x < .5), ('front', x >= .5)]:
            masks[extractor.BODY_SLOTS.index('thigh-' + side)] |= central & condition & (y < .70)
            masks[extractor.BODY_SLOTS.index('shin-' + side)] |= central & condition & (y >= .70)
        opaque = np.asarray(image)[:, :, 3] == 255
        short_cover = (x >= .42) & (x <= .58) & (y >= .45) & (y <= .52)
        points = extractor.bind_points(0, 0, width, height)
        for side, bone in [('back', 'legBackUpper'), ('front', 'legFrontUpper')]:
            thigh = extractor.BODY_SLOTS.index('thigh-' + side)
            point = points[bone]
            cap = (xx-point['x'])**2 + (yy-point['y'])**2 <= (.095*width)**2
            shared = cap & opaque & ~short_cover & (masks[pelvis] | masks[thigh])
            masks[pelvis] |= shared
            masks[thigh] |= shared
        return masks

    extractor.body_masks = hornhead_masks


def main() -> None:
    script = ROOT / 'scripts/build-user-variants-20261205.py'
    spec = importlib.util.spec_from_file_location('hornhead_existing_extractor', script)
    extractor = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(extractor)
    extractor.ROOT = ROOT
    extractor.PROD = PROD
    extractor.PUBLIC = PUBLIC
    install_hornhead_body_masks(extractor)

    kit = PROD / 'generated/observations-hornhead-kit.png'
    shutil.copyfile(PROD / 'generated/observations-hornhead-kit-v1.png', kit)
    # Keep the source JPEG verbatim; this separate WebP is the reference-view
    # derivative expected by the existing extractor, not new character artwork.
    Image.open(PROD / 'source/hornhead-product-unmasked.jpeg').convert('RGB').save(
        PROD / 'source/hornhead-neca-reference.webp', 'WEBP', quality=92)

    subject = {
        'id': VID,
        'label': 'Hornhead · Life & Death / NECA Series 18',
        'visible_details': [
            'crâne allongé à couronne de nodules et deux bases frontales de cornes observés sur la figurine NECA',
            'peau ocre brune mouchetée et mandibules ivoire propres à cette adaptation',
            'masque amovible, dreads annelées et armure argent à creux bleutés',
        ],
        'hidden_or_cropped': [
            'peau sous les pièces d’armure et sous le filet',
            'arrière du crâne, racines des dreads, dos et attaches non visibles',
            'surfaces articulaires et orientation neutre des membres',
        ],
    }
    reference = {
        # A nested reference output keeps the old extractor within this subject's
        # asset folder. The public catalogue reference ID is normalized below.
        'reference_id': VID + '/reference',
        'filename': 'hornhead-neca-reference.webp',
        'quality': 'Photographies de la figurine NECA et images antérieures du jeu comparées. Adaptation dessinée, pas scan 1:1.',
        'sourceUrls': [
            'https://avp.fandom.com/wiki/Hornhead',
            'https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1',
            'https://www.toyark.com/wp-content/uploads/2017/06/NECA-Series-18-Predator-Figures-015.jpg',
            'https://i5.walmartimages.com/asr/36c4dc31-9eff-4836-86c8-75ce80c9c012_3.2fb33ab2a23a15308294e8dd6d4b5cb2.jpeg',
        ],
        'subjects': [subject],
    }
    layout = {
        'alphaCutoff': 16,
        'full': [30, 10, 448, 1008],
        'body': [488, 10, 466, 1008],
        'bodyHandSideBoundary': .18,
        'bodyPelvisClothEnd': .52,
        'rigHeight': 342,
        'gear': [
            {'slot': 'mask', 'name': 'Biomask Hornhead', 'crop': [1000, 10, 180, 215],
             'target': [.325, .002, .35, .18], 'rotationDegrees': 0},
            {'slot': 'dreads', 'name': 'Dreadlocks annelées Hornhead', 'crop': [1190, 8, 280, 252],
             'target': [.225, .025, .55, .28], 'rotationDegrees': 0, 'z': 39},
            {'slot': 'shoulder-back', 'name': 'Épaulière gauche à lames', 'crop': [965, 240, 140, 120],
             'target': [.12, .17, .245, .115], 'rotationDegrees': 0},
            {'slot': 'shoulder-front', 'name': 'Épaulière droite à lames', 'crop': [1370, 240, 140, 120],
             'target': [.635, .17, .245, .115], 'rotationDegrees': 0},
            {'slot': 'chest', 'name': 'Col et sangle du fourreau Hornhead', 'crop': [1120, 240, 235, 225],
             'target': [.30, .177, .43, .25], 'rotationDegrees': 0},
            {'slot': 'gauntlet-back', 'name': 'Gantelet gauche Hornhead', 'crop': [994, 360, 114, 163],
             'target': [.025, .335, .16, .14], 'rotationDegrees': -15},
            {'slot': 'gauntlet-front', 'name': 'Gantelet droit Hornhead', 'crop': [1375, 360, 112, 163],
             'target': [.815, .335, .16, .14], 'rotationDegrees': 15},
            {'slot': 'belt', 'name': 'Ceinture et garde du bassin Hornhead', 'crop': [1110, 474, 250, 169],
             'target': [.26, .397, .48, .16], 'rotationDegrees': 0},
            {'slot': 'thigh-armor-back', 'name': 'Plaques de cuisse gauche Hornhead', 'crop': [989, 531, 117, 280],
             'target': [.21, .44, .145, .22], 'rotationDegrees': 0},
            {'slot': 'thigh-armor-front', 'name': 'Plaques de cuisse droite Hornhead', 'crop': [1378, 529, 116, 282],
             'target': [.645, .44, .145, .22], 'rotationDegrees': 0},
            {'slot': 'greave-back', 'name': 'Grève gauche Hornhead', 'crop': [1080, 710, 125, 272],
             'target': [.17, .65, .225, .27], 'rotationDegrees': -4},
            {'slot': 'greave-front', 'name': 'Grève droite Hornhead', 'crop': [1260, 710, 125, 272],
             'target': [.605, .65, .225, .27], 'rotationDegrees': 4},
            {'slot': 'backpack', 'name': 'Fourreau Hornhead — asset existant',
             'sourceFile': 'source/hornhead-back-sheath-neca.png', 'preserveNativeCanvas': True,
             'target': [.70, .21, .17, .42], 'z': 6},
        ],
        'notes': [
            'Corps autonome en quinze segments; caps articulaires de pixels source opaques partagés.',
            'Masque et armure détachables. Cornes et nodules d’après la figurine NECA, pas preuve d’une race héréditaire.',
            'Le filet de la vue équipée de référence n’est pas livré comme calque indépendant dans cette version.',
            'Les gants de la figurine sont remplacés ici par les mains anatomiques; greffes et vues opposées restent à revoir.',
            'Les régions cachées sous l’équipement, le dos et les contacts sont interprétés; aucune certification 1:1.',
        ],
    }
    write(PROD / 'reference-inventory.json', {'schemaVersion': 1, 'references': [reference]})
    write(PROD / 'layouts' / (VID + '.json'), layout)
    result = extractor.build_one(subject, reference, layout)
    result['variant']['referenceId'] = 'observations-hornhead-neca-series18'
    result['variant']['weaponEntryIds'] = ['hornhead-champion-sword-neca']
    result['verification']['extractor'] = {
        'path': 'scripts/build-user-variants-20261205.py', 'sha256': sha(script),
        'method': 'build_one only, invoked additively; aggregate main never executed',
        'adapter': 'build-hornhead.py: short-cover ownership ends at normalized y=.52; same source-pixel hip caps',
    }
    result['verification']['existingEquipmentLinks'] = [{
        'entryId': 'hornhead-champion-sword-neca',
        'assetIds': ['hornhead-champion-sword-neca', 'hornhead-back-sheath-neca'],
        'newGameplayItems': False,
        'sourcePixelsModified': False,
    }]
    result['verification']['limitation'] = 'Neutral frontal adaptation. Hidden surfaces inferred; net layer and dedicated directional views absent; no human 1:1 certification.'
    write(PROD / 'compiled' / (VID + '.json'), result)
    # Separate fragment for root to validate/merge into the live catalogue.
    write(PROD / 'manifest-fragment.json', {
        'schemaVersion': 1, 'variants': [result['variant']], 'parts': result['parts'],
    })
    source_files = []
    for path in sorted((PROD / 'source').glob('*')):
        if path.is_file():
            with Image.open(path) as image:
                source_files.append({'path': str(path.relative_to(ROOT)), 'sha256': sha(path),
                                     'bytes': path.stat().st_size, 'size': list(image.size), 'mode': image.mode})
    write(PROD / 'provenance.json', {
        'id': VID, 'created': '2026-12-08', 'method': 'built-in image_gen',
        'imagegenCall': 'exec-f0758dd8-3ab5-4e54-bc10-583d314d5c4c',
        'prompt': 'prompt-01.txt', 'promptSha256': sha(PROD / 'prompt-01.txt'),
        'sourceKitSha256': sha(kit), 'sourceUrls': reference['sourceUrls'], 'sourceFiles': source_files,
        'referenceRoles': {
            'hornhead-neca-promotional.jpg': 'NECA promotional figure photograph; equipped shape and removable mask',
            'hornhead-product-unmasked.jpeg': 'Product figure photograph hosted on Walmart image CDN; exposed face and body',
            'existing-pit-unmasked.png': 'Existing game illustration, source-labelled Hornhead; secondary game painting style',
            'existing-pit-masked.png': 'Existing game illustration inspected for comparison only',
            'existing-biomask-front.png': 'Existing game mask inspected for comparison only, not silently substituted',
        },
        'accessLimitations': [
            'Fandom page inaccessible to the browsing tool; not treated as visually inspected.',
            'Toyark 2019 gallery and ToyHypeUSA original image pages returned HTTP 403 to local fetch.',
            'Pinned external game-asset/custom-engine guide URLs were inaccessible; local project contracts were used.',
        ],
        'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1',
        'hiddenSurfacesInferred': subject['hidden_or_cropped'],
    })
    print(json.dumps({'id': VID, 'bodyParts': 15, 'equipmentParts': len(layout['gear']),
                      'bodyReconstructionMaxRGBAError': result['verification']['bodyReconstructionMaxRGBAError'],
                      'aggregateModified': False}, ensure_ascii=False))


if __name__ == '__main__':
    main()
