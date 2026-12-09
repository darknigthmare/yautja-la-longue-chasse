#!/usr/bin/env python3
"""Compile the referenced Radiant equipment without inventing a modular body.

The equipped character is a static study. Thirteen independent equipment records
use historical bind-space registration; a hollow native chest image replaces the
skin-filled kit torso. Only one referenced pair of wristblades is admitted.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import io
import json
import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PROD = ROOT / 'production/user-variants-series02'
PUBLIC = ROOT / 'public/assets/user-variants'
LAYOUT = PROD / 'layouts/series02-radiant-equipment.json'
COMPILED = PROD / 'accessory-compiled/series02-radiant-equipment.json'
SPEC = importlib.util.spec_from_file_location('radiant_legacy_export', ROOT / 'scripts/build-user-variants-20261205.py')
legacy = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(legacy)


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def output(path, binary, checking):
    if checking:
        if not path.is_file() or path.read_bytes() != binary:
            raise ValueError(f'Stale Radiant equipment output: {path.relative_to(ROOT)}')
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(binary)


def png(path, image, checking):
    buffer = io.BytesIO()
    image.save(buffer, format='PNG')
    output(path, buffer.getvalue(), checking)
    return legacy.asset_record(path)


def source_file(relative):
    path = (PROD / relative).resolve()
    if not path.is_relative_to(PROD.resolve()) or not path.is_file():
        raise ValueError(f'Unavailable source inside production: {relative}')
    return path


def extract(image, definition):
    piece, bounds = legacy.crop(image, definition['crop'], primary=not definition.get('keepDisconnected', False),
                                polygon=definition.get('polygon'))
    return piece.crop(bounds), bounds


def build(check=False):
    layout = load(LAYOUT)
    ident = layout['id']
    if ident != 'series02-radiant-equipment':
        raise ValueError('This compiler owns the Radiant accessory collection only')
    kit = source_file(layout['sourceKit'])
    reference = source_file(layout['sourceReference'])
    reference_id = layout['referenceId']
    inventory = next(row for row in load(PROD / 'reference-inventory.json')['references'] if row['reference_id'] == reference_id)
    if inventory['filename'] != reference.name or digest(reference) != inventory['sha256']:
        raise ValueError('Reference identity or native reference bytes changed')
    image = legacy.clean(Image.open(kit), layout['alphaCutoff'])
    folder = PUBLIC / ident
    records, parts, registration = [], [], {}
    sources = {}
    full, full_bounds = extract(image, layout['equippedStudy'])
    records.append(png(folder / 'equipped-study.png', full, check))
    reference_target = PUBLIC / f'{reference_id}.webp'
    output(reference_target, reference.read_bytes(), check)
    records.append(legacy.asset_record(reference_target))
    used = set()
    for gear in layout['gear']:
        slot = gear['slot']
        if slot in used or slot not in legacy.BONES or slot in legacy.BODY_SLOTS:
            raise ValueError(f'Invalid accessory slot: {slot}')
        used.add(slot)
        gear_image = image
        if gear.get('sourceFile'):
            own_source = source_file(gear['sourceFile'])
            sources[gear['sourceFile']] = digest(own_source)
            gear_image = legacy.clean(Image.open(own_source), layout['alphaCutoff'])
        piece, bounds = extract(gear_image, gear)
        native_size = piece.size
        r = gear['registration']
        source_pivot = (r['sourcePivot'][0] * piece.width, r['sourcePivot'][1] * piece.height)
        target_x, target_y = r['targetPivot']
        axis = piece.width if r['dimension'] == 'width' else piece.height
        scale = r['size'] / axis
        rotation = r.get('rotationDegrees', 0)
        if rotation:
            if r['sourcePivot'] != [.5, .5]:
                raise ValueError('Rotated accessory registration currently requires its source center')
            piece = piece.rotate(rotation, Image.Resampling.BICUBIC, expand=True)
            source_pivot = (piece.width / 2, piece.height / 2)
        if not math.isfinite(scale) or scale <= 0:
            raise ValueError(f'Invalid uniform scale: {slot}')
        placement = {'x': round(target_x - source_pivot[0] * scale, 5),
                     'y': round(target_y - source_pivot[1] * scale, 5),
                     'width': round(piece.width * scale, 5), 'height': round(piece.height * scale, 5)}
        path = folder / f'{slot}.png'
        records.append(png(path, piece, check))
        parts.append({'id': f'{ident}-{slot}', 'variantId': ident, 'slot': slot, 'name': gear['name'],
                      'src': f'/assets/user-variants/{ident}/{slot}.png', 'bone': legacy.BONES[slot],
                      'z': legacy.Z[slot], 'placement': placement, 'removable': True})
        registration[slot] = {'sourceFile': gear.get('sourceFile', layout['sourceKit']), 'crop': gear['crop'],
                              'trimBoundsWithinCrop': list(bounds), 'sourceSizeBeforeRotation': list(native_size),
                              'sourceSizeAfterRotation': list(piece.size), 'sourcePivotAfterRotation': list(source_pivot),
                              'targetPivotRig': r['targetPivot'], 'uniformScale': scale,
                              'sourceRotationDegrees': rotation, 'space': layout['registrationSpace'],
                              'status': 'working-placement'}
    weapons, weapon_assets = [], []
    for index, weapon in enumerate(layout['weapons'], 1):
        piece, bounds = extract(image, weapon)
        wid = f'user-{ident}-weapon-{index}'
        path = ROOT / 'public/assets/produced-arsenal' / f'{wid}.png'
        record = png(path, piece, check)
        records.append(record)
        family = weapon['type']
        if family not in ['combistick', 'wristblades']:
            raise ValueError('This source only attests a lance and one wristblade assembly')
        opaque = piece.getchannel('A').point(lambda alpha: 255 if alpha >= 128 else 0).getbbox()
        if not opaque:
            raise ValueError(f'Empty native weapon: {wid}')
        x0, y0, x1, y1 = opaque
        asset = {'id': wid, 'src': f'/assets/produced-arsenal/{wid}.png', 'width': piece.width, 'height': piece.height,
                 'bounds': {'x': x0, 'y': y0, 'width': x1-x0, 'height': y1-y0},
                 'pivot': {'x': weapon['pivot'][0] * piece.width, 'y': weapon['pivot'][1] * piece.height},
                 'pivotStatus': 'source-kit-grip-working-registration',
                 'registration': {'anchor': 'wrist-blades' if family == 'wristblades' else 'hand-grip',
                                  'rigPivot': {'x': weapon['rigPivot'][0], 'y': weapon['rigPivot'][1]},
                                  'longSideRigPx': weapon['longSideRigPx'], 'rotationDegrees': weapon['rotationDegrees'],
                                  'status': 'working-placement'},
                 'sha256': record['sha256'], 'bytes': record['bytes'], 'referenceIds': [reference_id],
                 'sourceUrls': [], 'revisionOf': None, 'artStatus': 'generated-unvalidated',
                 'canonicalFidelity': 'not-certified-1-to-1'}
        weapon_assets.append(asset)
        weapons.append({'id': wid, 'label': weapon['name'] + ' · Biomask argenté à yeux rouges',
                        'family': family, 'character': 'Biomask à yeux rouges et dreadlocks rayonnants',
                        'binding': {'kind': 'weapon', 'id': family}, 'referenceIds': [reference_id], 'sourceUrls': [],
                        'defaultAssetId': wid, 'visuals': [{'assetId': wid, 'role': 'main', 'state': 'default'}],
                        'grouping': 'single-component',
                        'note': 'Adaptation de la référence utilisateur ' + reference.name + '. '
                                + ('Une seule paire de lames attestée, extraite sous la manchette pour laisser le gantelet indépendant. '
                                   if family == 'wristblades' else 'Lance indépendante ; pivot à la prise centrale. ')
                                + 'Surfaces cachées et petits détails reconstruits. Calage de travail.',
                        'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1',
                        'balanceSource': 'la-longue-chasse-game-design'})
        registration[f'weapon-{index}'] = {'crop': weapon['crop'], 'trimBoundsWithinCrop': list(bounds),
                                          'sourceAssembly': 'upper-wristblade-unit-only' if family == 'wristblades' else 'single-lance',
                                          'housingExcluded': family == 'wristblades'}
    result = {
        'collection': {'id': ident, 'name': 'Biomask argenté, yeux rouges et dreadlocks rayonnants',
                       'referenceId': reference_id, 'referenceSrc': f'/assets/user-variants/{reference_id}.webp',
                       'equippedStudySrc': f'/assets/user-variants/{ident}/equipped-study.png',
                       'artStatus': 'generated-unvalidated', 'fidelityNote': ' '.join(layout['notes']),
                       'weaponEntryIds': [weapon['id'] for weapon in weapons]},
        'parts': parts, 'weapons': weapons, 'weaponAssets': weapon_assets,
        'verification': {'id': ident, 'sourceKitPath': str(kit.relative_to(ROOT)), 'sourceKitSha256': digest(kit),
                         'layoutPath': str(LAYOUT.relative_to(ROOT)), 'layoutSha256': digest(LAYOUT),
                         'sourceReferencePath': str(reference.relative_to(ROOT)), 'sourceReferenceSha256': digest(reference),
                         'equipmentSources': sources, 'assets': records, 'registration': registration,
                         'equippedStudyCrop': layout['equippedStudy']['crop'], 'equippedStudyTrimBounds': list(full_bounds),
                         'bodyPartCount': 0, 'gearCount': len(parts), 'weaponCount': len(weapons),
                         'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1'},
    }
    output(COMPILED, (json.dumps(result, ensure_ascii=False, indent=2) + '\n').encode(), check)
    return {'checked': check, 'id': ident, 'bodyPartCount': 0, 'equipmentCount': len(parts), 'weaponCount': len(weapons),
            'equippedStudy': True, 'artStatus': 'generated-unvalidated'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    print(json.dumps(build(parser.parse_args().check), ensure_ascii=False))
