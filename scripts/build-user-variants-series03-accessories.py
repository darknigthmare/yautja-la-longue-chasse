#!/usr/bin/env python3
"""Compile reviewed series03 mask collections without creating character bodies.

Only native crops, technical alpha segmentation and uniform registration are
performed here. The shared series03 aggregator admits these proofs separately.
--check compares all deterministic outputs without writing files or catalogues.
"""
from __future__ import annotations

import sys
sys.dont_write_bytecode = True

import argparse
import importlib.util
import io
import json
import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PROD = ROOT / 'production/user-variants-series03'
PUBLIC = ROOT / 'public/assets/user-variants'
IDS = ('series03-black-bronze-biomask', 'series03-ivory-gold-engraved-mask',
       'series03-white-slotted-tusk-mask')
spec = importlib.util.spec_from_file_location('series03_accessory_shared', ROOT / 'scripts/build-user-variants-series03.py')
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)
legacy, validator = shared.legacy, shared.arsenal_sources
load, digest = shared.load, shared.digest


def configure():
    legacy.ROOT, legacy.PROD, legacy.PUBLIC = ROOT, PROD, PUBLIC


def source_file(relative):
    if not isinstance(relative, str) or Path(relative).is_absolute() or '..' in Path(relative).parts:
        raise ValueError(f'Invalid series03 accessory source: {relative!r}')
    path = PROD / relative
    if path.is_symlink() or not path.resolve().is_relative_to(PROD.resolve()) or not path.is_file():
        raise ValueError(f'Unavailable series03 accessory source: {relative}')
    return path


def output(path, binary, checking):
    if checking:
        if not path.is_file() or path.read_bytes() != binary:
            raise ValueError(f'Stale series03 accessory output: {path.relative_to(ROOT)}')
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(binary)


def png(path, image, checking):
    buffer = io.BytesIO()
    image.save(buffer, format='PNG')
    output(path, buffer.getvalue(), checking)
    return legacy.asset_record(path)


def extract(image, definition):
    piece, bounds = legacy.crop(image, definition['crop'], primary=not definition.get('keepDisconnected', False),
                                polygon=definition.get('polygon'))
    return piece.crop(bounds), bounds


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def placement(piece, registration, slot):
    if (not isinstance(registration, dict) or registration.get('dimension') not in ('width', 'height')
            or not finite(registration.get('size')) or registration['size'] <= 0
            or any(not isinstance(registration.get(key), list) or len(registration[key]) != 2
                   or not all(finite(value) for value in registration[key]) for key in ('sourcePivot', 'targetPivot'))
            or any(value < 0 or value > 1 for value in registration['sourcePivot'])
            or registration.get('rotationDegrees', 0) != 0):
        raise ValueError(f'Invalid uniform accessory registration: {slot}')
    scale = registration['size'] / (piece.width if registration['dimension'] == 'width' else piece.height)
    source_pivot = [registration['sourcePivot'][0] * piece.width, registration['sourcePivot'][1] * piece.height]
    target_x, target_y = registration['targetPivot']
    return {'x': round(target_x - source_pivot[0] * scale, 5),
            'y': round(target_y - source_pivot[1] * scale, 5),
            'width': round(piece.width * scale, 5), 'height': round(piece.height * scale, 5)}, source_pivot, scale


def build(ident, check=False):
    configure()
    if ident not in IDS:
        raise ValueError(f'This compiler does not own collection: {ident}')
    layout_path = PROD / 'layouts' / f'{ident}.json'
    compiled_path = PROD / 'accessory-compiled' / f'{ident}.json'
    layout = load(layout_path)
    if (layout.get('id') != ident or layout.get('registrationSpace') != 'historical-hunter-rig-256x384-bind'
            or not isinstance(layout.get('gear'), list) or not layout['gear']
            or not isinstance(layout.get('notes'), list) or not layout['notes']
            or not all(isinstance(note, str) and note.strip() for note in layout['notes'])
            or any(key in layout for key in ('body', 'bodyFile', 'full', 'bindPoints'))
            or layout.get('weapons', []) != []):
        raise ValueError(f'Invalid accessory-only layout: {ident}')
    references = [row for row in load(PROD / 'reference-inventory.json')['references']
                  if row.get('accessory_id') == ident]
    if len(references) != 1:
        raise ValueError(f'Accessory collection needs one source reference: {ident}')
    reference_row = references[0]
    kit, reference = source_file(layout['sourceKit']), source_file(layout['sourceReference'])
    reference_id = layout['referenceId']
    if (reference_row['reference_id'] != reference_id or reference_row.get('subjects') != []
            or reference_row['filename'] != reference.name or digest(reference) != reference_row['sha256']
            or not kit.is_relative_to(PROD / 'generated') or not reference.is_relative_to(PROD / 'source')):
        raise ValueError(f'Reference identity or native reference bytes changed: {ident}')
    image = legacy.clean(Image.open(kit), layout.get('alphaCutoff', 16))
    folder = PUBLIC / ident
    reference_target = PUBLIC / f'{reference_id}.webp'
    output(reference_target, reference.read_bytes(), check)
    records, parts, registration, sources, previews = [legacy.asset_record(reference_target)], [], {}, {}, []
    used = set()
    for gear in layout['gear']:
        slot = gear['slot']
        if slot in used or slot not in legacy.BONES or slot in legacy.BODY_SLOTS:
            raise ValueError(f'Invalid or duplicated accessory slot: {slot}')
        used.add(slot)
        gear_image = image
        if gear.get('sourceFile'):
            own_source = source_file(gear['sourceFile'])
            if not own_source.is_relative_to(PROD / 'generated'):
                raise ValueError(f'Equipment crop must come from reviewed generated art: {slot}')
            sources[gear['sourceFile']] = digest(own_source)
            gear_image = legacy.clean(Image.open(own_source), layout.get('alphaCutoff', 16))
        piece, bounds = extract(gear_image, gear)
        p, pivot, scale = placement(piece, gear.get('registration'), slot)
        records.append(png(folder / f'{slot}.png', piece, check))
        parts.append({'id': f'{ident}-{slot}', 'variantId': ident, 'slot': slot, 'name': gear['name'],
                      'src': f'/assets/user-variants/{ident}/{slot}.png', 'bone': legacy.BONES[slot],
                      'z': legacy.Z[slot], 'placement': p, 'removable': True})
        registration[slot] = {'sourceFile': gear.get('sourceFile', layout['sourceKit']), 'crop': gear['crop'],
                              'trimBoundsWithinCrop': list(bounds), 'sourceSizeBeforeRotation': list(piece.size),
                              'sourceSizeAfterRotation': list(piece.size), 'sourcePivotAfterRotation': pivot,
                              'targetPivotRig': gear['registration']['targetPivot'], 'uniformScale': scale,
                              'sourceRotationDegrees': 0, 'space': layout['registrationSpace'], 'status': 'working-placement'}
        if gear.get('polygon'):
            registration[slot]['technicalSegmentationPolygon'] = gear['polygon']
        previews.append((legacy.Z[slot], piece, p))
    result = {
        'collection': {'id': ident, 'name': reference_row['accessory_label'], 'referenceId': reference_id,
                       'referenceSrc': f'/assets/user-variants/{reference_id}.webp',
                       'artStatus': 'generated-unvalidated', 'fidelityNote': ' '.join(layout['notes']), 'weaponEntryIds': []},
        'parts': parts, 'weapons': [], 'weaponAssets': [],
        'verification': {'id': ident, 'sourceKitPath': str(kit.relative_to(ROOT)), 'sourceKitSha256': digest(kit),
                         'layoutPath': str(layout_path.relative_to(ROOT)), 'layoutSha256': digest(layout_path),
                         'sourceReferencePath': str(reference.relative_to(ROOT)), 'sourceReferenceSha256': digest(reference),
                         'equipmentSources': sources, 'assets': records, 'registration': registration,
                         'bodyPartCount': 0, 'gearCount': len(parts), 'weaponCount': 0,
                         'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1'},
    }
    # The shared validator checks that the compiled source itself is a regular
    # file. Roll back its previous bytes if any source/hash/geometry check fails.
    previous = compiled_path.read_bytes() if compiled_path.is_file() else None
    output(compiled_path, (json.dumps(result, ensure_ascii=False, indent=2) + '\n').encode(), check)
    try:
        validator.validate_accessory_compiled(result, compiled_path, ROOT)
    except Exception:
        if not check:
            if previous is None:
                compiled_path.unlink(missing_ok=True)
            else:
                compiled_path.write_bytes(previous)
        raise
    # A transparent technical montage only: this is never a playable body, a
    # catalogue record, or an equipped character study. Native exports stay intact.
    preview = Image.new('RGBA', (1024, 768))
    for _, piece, p in sorted(previews, key=lambda row: row[0]):
        scaled = piece.resize((round(p['width'] * 4), round(p['height'] * 4)), Image.Resampling.LANCZOS)
        preview.alpha_composite(scaled, (round(p['x'] * 4), round(p['y'] * 4)))
    buffer = io.BytesIO()
    preview.save(buffer, format='PNG')
    output(PROD / 'previews' / f'{ident}-accessories.png', buffer.getvalue(), check)
    return {'checked': check, 'id': ident, 'bodyPartCount': 0, 'equipmentCount': len(parts),
            'weaponCount': 0, 'artStatus': 'generated-unvalidated'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', choices=IDS)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    print(json.dumps([build(ident, args.check) for ident in ([args.only] if args.only else IDS)], ensure_ascii=False))
