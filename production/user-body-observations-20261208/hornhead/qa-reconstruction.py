#!/usr/bin/env python3
"""Mechanical reconstruction, source-pixel QA and contact sheet, no new artwork."""
from __future__ import annotations

import hashlib
import importlib.util
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

PROD = Path(__file__).resolve().parent
ROOT = PROD.parents[2]
QA = PROD / 'qa'
PUBLIC = ROOT / 'public/assets/user-variants/observations-hornhead'
VID = 'observations-hornhead'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def render(layers, allowed=None):
    canvas = Image.new('RGBA', (1024, 1536))
    for layer in layers:
        part = layer['part']
        if allowed is not None and part['slot'] not in allowed:
            continue
        source = Image.open(ROOT / 'public' / part['src'].lstrip('/')).convert('RGBA')
        p, m = part['placement'], layer['matrix']
        a = 4 * m['a'] * p['width'] / source.width
        b = 4 * m['b'] * p['width'] / source.width
        c = 4 * m['c'] * p['height'] / source.height
        d = 4 * m['d'] * p['height'] / source.height
        e = 4 * (m['a'] * p['x'] + m['c'] * p['y'] + m['e'])
        f = 4 * (m['b'] * p['x'] + m['d'] * p['y'] + m['f'])
        det = a*d-b*c
        inverse = (d/det, -c/det, (c*f-d*e)/det, -b/det, a/det, (b*e-a*f)/det)
        transformed = source.transform(canvas.size, Image.Transform.AFFINE, inverse, Image.Resampling.BICUBIC)
        canvas.alpha_composite(transformed)
    return canvas


def main():
    QA.mkdir(exist_ok=True)
    spec = importlib.util.spec_from_file_location('hornhead_qa_existing_extractor', ROOT / 'scripts/build-user-variants-20261205.py')
    extractor = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(extractor)
    adapter_spec = importlib.util.spec_from_file_location('hornhead_qa_adapter', PROD / 'build-hornhead.py')
    adapter = importlib.util.module_from_spec(adapter_spec)
    adapter_spec.loader.exec_module(adapter)
    adapter.install_hornhead_body_masks(extractor)
    record = json.loads((PROD / 'compiled' / (VID + '.json')).read_text())
    body = Image.open(PUBLIC / 'body-source.png').convert('RGBA')
    masks = extractor.body_masks(body, .18)
    # Reconstitute the actual exported PNGs at their original source positions.
    rebuilt = Image.new('RGBA', body.size)
    source = np.asarray(body)
    for slot, mask in zip(extractor.BODY_SLOTS, masks):
        masked_alpha = np.where(mask, source[:, :, 3], 0).astype(np.uint8)
        bbox = Image.fromarray(masked_alpha).getbbox()
        part = Image.open(PUBLIC / (slot + '.png')).convert('RGBA')
        assert part.size == (bbox[2]-bbox[0], bbox[3]-bbox[1]), slot
        rebuilt.alpha_composite(part, bbox[:2])
    delta = np.abs(np.asarray(rebuilt).astype(np.int16)-source.astype(np.int16))
    assert int(delta.max()) == 0
    rebuilt.save(QA / 'body-reconstructed.png')
    assert sha(PUBLIC / 'backpack.png') == sha(PROD / 'source/hornhead-back-sheath-neca.png')
    assert sha(PROD / 'source/hornhead-champion-sword-neca.png') == sha(ROOT / 'public/assets/produced-arsenal/hornhead-champion-sword-neca.png')

    pairs = [('head', 'torso'), ('torso', 'pelvis')]
    for side in ['back', 'front']:
        pairs += [('torso', f'upper-arm-{side}'), (f'upper-arm-{side}', f'forearm-{side}'),
                  (f'forearm-{side}', f'hand-{side}'), ('pelvis', f'thigh-{side}'),
                  (f'thigh-{side}', f'shin-{side}'), (f'shin-{side}', f'foot-{side}')]
    overlaps = []
    for a, b in pairs:
        shared = masks[extractor.BODY_SLOTS.index(a)] & masks[extractor.BODY_SLOTS.index(b)] & (source[:, :, 3] == 255)
        overlaps.append({'parts': [a, b], 'sharedOpaquePixels': int(shared.sum())})
    assert all(item['sharedOpaquePixels'] > 0 for item in overlaps)
    captures = json.loads((QA / 'rig-captures.json').read_text())
    idle = captures[0]['layers']
    equipped = render(idle)
    unmasked = render(idle, {part['slot'] for part in record['parts']} - {'mask'})
    anatomy = render(idle, set(extractor.BODY_SLOTS))
    walk, run = [render(capture['layers']) for capture in captures[1:]]
    products = {'assembled-rig.png': equipped, 'assembled-unmasked.png': unmasked,
                'assembled-anatomy.png': anatomy, 'walk-phase-025.png': walk, 'run-phase-075.png': run}
    painted_bounds = {}
    for name, image in products.items():
        image.save(QA / name)
        bb = image.getchannel('A').getbbox()
        assert bb and bb[0] > 0 and bb[1] > 0 and bb[2] < image.width and bb[3] < image.height, (name, bb)
        painted_bounds[name] = list(bb)
    fontfile = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    font = ImageFont.truetype(fontfile, 24)
    small = ImageFont.truetype(fontfile, 19)
    board = Image.new('RGB', (1560, 1536), '#101923')
    draw = ImageDraw.Draw(board)
    draw.text((24, 18), 'HORNHEAD — assemblage modulaire / contrôle technique', font=font, fill='#eff5fa')
    cards = [
        ('Référence : figurine NECA', Image.open(PROD / 'source/hornhead-product-unmasked.jpeg')),
        ('Assemblé avec masque', equipped), ('Masque retiré, tête conservée', unmasked),
        ('15 segments anatomiques', anatomy), ('Marche · phase 0,25', walk), ('Course · phase 0,75', run),
    ]
    for index, (label, image) in enumerate(cards):
        x, y = 16 + (index % 3)*516, 68 + (index // 3)*690
        draw.rounded_rectangle((x, y, x+500, y+678), 10, fill='#1a2633', outline='#35475a')
        draw.text((x+14, y+12), label, font=small, fill='#edf3f7')
        image = image.convert('RGBA')
        image.thumbnail((470, 620), Image.Resampling.LANCZOS)
        board.paste(image, (x+(500-image.width)//2, y+48+(620-image.height)//2), image)
    draw.text((24, 1472), 'Figurine → adaptation dessinée. Surfaces cachées reconstruites. Filet/gants spécifiques absents.', font=small, fill='#e7c68b')
    draw.text((24, 1500), 'Contrôle des exports et du rig ; fidélité 1:1 non certifiée ; aucune validation du jeu complet.', font=small, fill='#aebdcc')
    board.save(QA / 'hornhead-review-board.jpg', quality=92)
    report = {
        'scope': 'Exact exported source-pixel reconstruction and production rig contact sheet; not a new artwork generation.',
        'sourceBodySize': list(body.size), 'bodyParts': 15, 'equipmentParts': 13,
        'bodyReconstructionMaxRGBAError': int(delta.max()),
        'sourceBodyTransparentPixels': int((source[:, :, 3] == 0).sum()),
        'jointCaps': overlaps, 'nativeSheathBytesPreserved': True, 'existingSwordBytesPreserved': True,
        'paintedBounds': painted_bounds,
        'reviewBoard': 'qa/hornhead-review-board.jpg',
        'canonicalFidelity': 'not-certified-1-to-1', 'artStatus': 'generated-unvalidated',
        'limitations': ['Mechanical affine rig validation does not certify every animation seam or weapon contact.',
                        'Hidden under-armour skin, net-covered skin, back, dread roots and articulation surfaces inferred.',
                        'Independent net layer and specific partial gloves absent; frontal adaptation only.'],
    }
    (QA / 'reconstruction.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
    print(json.dumps({key: report[key] for key in ['bodyParts', 'equipmentParts', 'bodyReconstructionMaxRGBAError', 'nativeSheathBytesPreserved']}))


if __name__ == '__main__':
    main()
