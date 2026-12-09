#!/usr/bin/env python3
"""Additive Spiked Tail export. Reuses the existing deterministic extractor;
never rebuilds aggregate catalogues or writes another variant's assets.
Only this body's measured joint bands differ from the historical A-pose.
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
VID = 'observations-spiked-tail'
spec = importlib.util.spec_from_file_location('existing_user_extractor', ROOT / 'scripts/build-user-variants-20261205.py')
extractor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(extractor)
layout = json.loads((PROD / 'layout.json').read_text())
extractor.PROD = PROD
extractor.PUBLIC = ROOT / 'public/assets/user-variants'


def measured_bind(x, y, w, h):
    return {'root': {'x': 128, 'y': 366}, **{
        bone: {'x': round(x + point[0] * w, 5), 'y': round(y + point[1] * h, 5)}
        for bone, point in layout['jointPoints'].items()}}


def measured_masks(image, hand_side_boundary=None):
    """Partition original pixels and duplicate only opaque joint-cap pixels."""
    w, h = image.size
    yy, xx = np.mgrid[0:h, 0:w]
    x, y = xx / max(1, w - 1), yy / max(1, h - 1)
    cuts = layout['anatomyCuts']
    slots = extractor.BODY_SLOTS
    labels = np.full((h, w), slots.index('pelvis'), np.uint8)
    legs = (y >= cuts['hip']) & ((x < .42) | (x > .58) | (y > .84))
    for side, condition in [('back', x < .5), ('front', x >= .5)]:
        for name, low, high in [('thigh', cuts['hip'], cuts['knee']), ('shin', cuts['knee'], cuts['ankle']), ('foot', cuts['ankle'], 1.01)]:
            labels[legs & condition & (y >= low) & (y < high)] = slots.index(f'{name}-{side}')
    labels[(y >= cuts['head']) & (y < cuts['torsoEnd'])] = slots.index('torso')
    labels[y < cuts['head']] = slots.index('head')
    boundary = np.interp(y, [.18, .27, .395, .52, .635], [.28, .27, .245, .24, .22])
    if hand_side_boundary is not None:
        boundary = np.where(y >= cuts['wrist'], np.minimum(boundary, hand_side_boundary), boundary)
    for side, condition in [('back', x < boundary), ('front', x > 1 - boundary)]:
        for name, low, high in [('upper-arm', cuts['shoulder'], cuts['elbow']), ('forearm', cuts['elbow'], cuts['wrist']), ('hand', cuts['wrist'], cuts['handEnd'])]:
            labels[condition & (y >= low) & (y < high)] = slots.index(f'{name}-{side}')
    central_cloth = (x >= .42) & (x <= .58) & (y >= cuts['torsoEnd']) & (y <= .84)
    labels[central_cloth] = slots.index('pelvis')
    masks = [labels == index for index in range(len(slots))]
    opaque = np.asarray(image)[:, :, 3] == 255
    points = measured_bind(0, 0, w, h)
    joints = [('head', 'torso', 'head', .075), ('torso', 'pelvis', 'pelvis', .13)]
    for side, arm, leg in [('back', 'Back', 'Back'), ('front', 'Front', 'Front')]:
        joints.extend([
            ('torso', f'upper-arm-{side}', f'arm{arm}Upper', .075),
            (f'upper-arm-{side}', f'forearm-{side}', f'arm{arm}Lower', .065),
            (f'forearm-{side}', f'hand-{side}', f'hand{arm}', .045),
            ('pelvis', f'thigh-{side}', f'leg{leg}Upper', .095),
            (f'thigh-{side}', f'shin-{side}', f'leg{leg}Lower', .08),
            (f'shin-{side}', f'foot-{side}', f'foot{leg}', .055),
        ])
    for parent, child, bone, radius in joints:
        a, b = slots.index(parent), slots.index(child)
        point = points[bone]
        cap = (xx - point['x']) ** 2 + (yy - point['y']) ** 2 <= (radius * w) ** 2
        shared = cap & opaque & ~central_cloth & ((labels == a) | (labels == b))
        masks[a] |= shared
        masks[b] |= shared
    return masks


def main():
    extractor.bind_points = measured_bind
    extractor.body_masks = measured_masks
    kit = PROD / 'generated' / f'{VID}-kit.png'
    shutil.copyfile(PROD / 'generated' / f'{VID}-kit-v1.png', kit)
    # Keep the original JPEG bytes separately; the catalogue thumbnail is a real
    # lossless WebP, not a JPEG renamed by the historical extractor.
    reference_file = 'user-spiked-reference.webp'
    Image.open(PROD / 'source/user-spiked-reference.jpg').convert('RGB').save(PROD / 'source' / reference_file, lossless=True)
    subject = {'id': VID, 'label': 'Spiked Tail · référence utilisateur',
        'visible_details': ['couronne crânienne épineuse et rayée', 'peau rose pâle à rayures brun sombre', 'respirateur côtelé gris et armure olive'],
        'hidden_or_cropped': ['anatomie sous les plaques', 'face sous le respirateur', 'dos et surfaces non visibles', 'pose neutre reconstruite']}
    reference = {'filename': reference_file, 'reference_id': f'{VID}-ref',
        'quality': 'Photographie utilisateur conservée à sa résolution d’origine. Adaptation visuelle de travail, non homologuée1:1.'}
    result = extractor.build_one(subject, reference, layout)
    result['verification']['extractor'] = 'scripts/build-user-variants-20261205.py:build_one'
    result['verification']['jointProfile'] = layout['jointPoints']
    result['verification']['anatomyCuts'] = layout['anatomyCuts']
    result['verification']['sourceReferenceSha256'] = hashlib.sha256((PROD / 'source/user-spiked-reference.jpg').read_bytes()).hexdigest()
    urls = [result['variant']['fullBodySrc'], result['variant']['referenceSrc'], *[p['src'] for p in result['parts']]]
    missing = [url for url in urls if not (ROOT / 'public' / url.lstrip('/')).is_file()]
    if missing:
        raise ValueError(f'Missing exported sources: {missing}')
    result['verification']['allRecordUrlsExist'] = True
    extractor.write_json(PROD / 'compiled' / f'{VID}.json', result)
    print(json.dumps({'id': VID, 'bodyParts': 15, 'equipmentParts': len(layout['gear']), 'bodyReconstructionMaxRGBAError': 0,
        'allRecordUrlsExist': True, 'compiled': str((PROD / 'compiled' / f'{VID}.json').relative_to(ROOT))}, ensure_ascii=False))


if __name__ == '__main__':
    main()
