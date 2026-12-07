#!/usr/bin/env python3
"""Compile reviewed series03 equipment collections without creating character bodies.

Only native crops, technical alpha segmentation, exact pixel reflections and
uniform registration are performed here. The shared series03 aggregator admits
these proofs separately.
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
MASK_IDS = ('series03-black-bronze-biomask', 'series03-ivory-gold-engraved-mask',
            'series03-white-slotted-tusk-mask')
CHARACTER_COLLECTIONS = {
    'series03-bronze-engraved-equipment': 'series03-bronze-engraved',
    'series03-green-chitin-warrior-equipment': 'series03-green-chitin-warrior',
}
IDS = MASK_IDS + tuple(CHARACTER_COLLECTIONS)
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


def collection_reference(ident, layout):
    """Resolve an existing subject without reclassifying its reference as a mask."""
    inventory = load(PROD / 'reference-inventory.json')['references']
    subject = None
    if ident in CHARACTER_COLLECTIONS:
        subject_id = layout.get('characterSubjectId')
        if not isinstance(subject_id, str) or not subject_id:
            raise ValueError(f'Unknown character subject for equipment collection: {subject_id!r}')
        matches = [(row, candidate) for row in inventory for candidate in row.get('subjects', [])
                   if candidate.get('id') == subject_id]
        if not matches:
            raise ValueError(f'Unknown character subject for equipment collection: {subject_id!r}')
        if len(matches) != 1:
            raise ValueError(f'Ambiguous character subject for equipment collection: {subject_id}')
        reference, subject = matches[0]
        if subject_id != CHARACTER_COLLECTIONS[ident]:
            raise ValueError(f'Character subject does not own equipment collection: {ident}')
        name = layout.get('name', subject['label'] + ' — équipements')
    else:
        matches = [row for row in inventory if row.get('accessory_id') == ident]
        if (len(matches) != 1 or matches[0].get('subjects') != []
                or 'characterSubjectId' in layout):
            raise ValueError(f'Accessory collection needs one source reference: {ident}')
        reference = matches[0]
        name = reference['accessory_label']
    reference_matches = [row for row in inventory if row.get('reference_id') == layout.get('referenceId')]
    if len(reference_matches) != 1 or reference_matches[0] is not reference:
        raise ValueError(f'Ambiguous or mismatched collection reference: {ident}')
    if not isinstance(name, str) or not name.strip():
        raise ValueError(f'Invalid equipment collection name: {ident}')
    return reference, subject, name


def normalized_point(value):
    return (isinstance(value, list) and len(value) == 2
            and all(finite(number) and 0 <= number <= 1 for number in value))


def validate_weapon(weapon):
    """Weapon identity and registration must be authored, never inferred from art."""
    families = set(validator.FAMILY_BINDINGS.values()) | {'energy-rifle'}
    if (not isinstance(weapon, dict) or not isinstance(weapon.get('type'), str) or weapon['type'] not in families
            or not isinstance(weapon.get('name'), str) or not weapon['name'].strip()
            or not normalized_point(weapon.get('pivot'))
            or not isinstance(weapon.get('rigPivot'), dict)
            or any(not finite(weapon['rigPivot'].get(key)) for key in ('x', 'y'))
            or not -256 <= weapon['rigPivot']['x'] <= 512 or not -384 <= weapon['rigPivot']['y'] <= 768
            or not finite(weapon.get('longSideRigPx')) or weapon['longSideRigPx'] <= 0
            or not finite(weapon.get('rotationDegrees'))
            or ('flipX' in weapon and not isinstance(weapon['flipX'], bool))
            or ('shoulderBone' in weapon and (weapon['type'] != 'plasma-caster'
                or weapon['shoulderBone'] not in ('armBackUpper', 'armFrontUpper')))):
        raise ValueError('Invalid explicit equipment weapon registration')
    if (weapon['type'] in ('plasma-caster', 'rifle', 'energy-rifle', 'spear-gun', 'wrist-cannon')
            and not normalized_point(weapon.get('muzzle'))):
        raise ValueError('Ranged equipment weapon needs an explicit source muzzle')


def build_weapon(ident, index, definition, piece, reference, label, check):
    """Use the existing native user-variant arsenal contract, with no body export."""
    wid = f'user-{ident}-weapon-{index}'
    record = png(ROOT / 'public/assets/produced-arsenal' / f'{wid}.png', piece, check)
    family = definition['type']
    anchor = {'plasma-caster': 'shoulder-cannon', 'wristblades': 'wrist-blades',
              'wrist-cannon': 'wrist-cannon', 'netgun': 'gear-mount'}.get(family, 'hand-grip')
    bounds = piece.getchannel('A').point(lambda alpha: 255 if alpha >= 128 else 0).getbbox()
    if not bounds:
        raise ValueError(f'Equipment weapon has no opaque silhouette: {wid}')
    x0, y0, x1, y1 = bounds
    asset = {
        'id': wid, 'src': f'/assets/produced-arsenal/{wid}.png', 'width': piece.width, 'height': piece.height,
        'bounds': {'x': x0, 'y': y0, 'width': x1 - x0, 'height': y1 - y0},
        'pivot': {'x': definition['pivot'][0] * piece.width, 'y': definition['pivot'][1] * piece.height},
        'pivotStatus': 'source-kit-grip-working-registration',
        'registration': {'anchor': anchor, 'rigPivot': definition['rigPivot'],
                         'longSideRigPx': definition['longSideRigPx'], 'rotationDegrees': definition['rotationDegrees'],
                         'status': 'working-placement'},
        'sha256': record['sha256'], 'bytes': record['bytes'], 'referenceIds': [reference['reference_id']],
        'sourceUrls': [], 'revisionOf': None, 'artStatus': 'generated-unvalidated',
        'canonicalFidelity': 'not-certified-1-to-1',
    }
    for key in ('flipX', 'shoulderBone'):
        if key in definition:
            asset['registration'][key] = definition[key]
    if family in ('plasma-caster', 'rifle', 'energy-rifle', 'spear-gun', 'wrist-cannon'):
        asset['muzzle'] = {'x': definition['muzzle'][0] * piece.width, 'y': definition['muzzle'][1] * piece.height}
    entry = {
        'id': wid, 'label': definition['name'] + ' · ' + label, 'family': family, 'character': label,
        'binding': {'kind': 'gear' if family == 'netgun' else 'weapon', 'id': family},
        'referenceIds': [reference['reference_id']], 'sourceUrls': [], 'defaultAssetId': wid,
        'visuals': [{'assetId': wid, 'role': 'main', 'state': 'default'}], 'grouping': 'single-component',
        'note': ('Adaptation de la référence utilisateur ' + reference['filename']
                 + '. Arme séparée du personnage ; surfaces cachées et petits détails reconstruits. Calage de travail.'),
        'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1',
        'balanceSource': 'la-longue-chasse-game-design',
    }
    return entry, asset, record


def placement(piece, registration, slot):
    if (not isinstance(registration, dict) or registration.get('dimension') not in ('width', 'height')
            or not finite(registration.get('size')) or registration['size'] <= 0
            or any(not isinstance(registration.get(key), list) or len(registration[key]) != 2
                   or not all(finite(value) for value in registration[key]) for key in ('sourcePivot', 'targetPivot'))
            or any(value < 0 or value > 1 for value in registration['sourcePivot'])
            or not finite(registration.get('rotationDegrees', 0))):
        raise ValueError(f'Invalid uniform accessory registration: {slot}')
    scale = registration['size'] / (piece.width if registration['dimension'] == 'width' else piece.height)
    source_pivot = [registration['sourcePivot'][0] * piece.width, registration['sourcePivot'][1] * piece.height]
    target_x, target_y = registration['targetPivot']
    rotation = registration.get('rotationDegrees', 0)
    if rotation:
        if registration['sourcePivot'] != [.5, .5]:
            raise ValueError(f'Rotated accessory registration requires its source center: {slot}')
        # Match Radiant: size defines the original crop, not its expanded canvas.
        piece = piece.rotate(rotation, Image.Resampling.BICUBIC, expand=True)
        source_pivot = [piece.width / 2, piece.height / 2]
    return piece, {'x': round(target_x - source_pivot[0] * scale, 5),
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
            or any(key in layout for key in ('body', 'bodyFile', 'full', 'bindPoints', 'fullBodySrc', 'defaultPartIds'))
            or not isinstance(layout.get('weapons', []), list)
            or (ident in MASK_IDS and layout.get('weapons', []) != [])
            or (ident in CHARACTER_COLLECTIONS and 'weapons' not in layout)):
        raise ValueError(f'Invalid accessory-only layout: {ident}')
    reference_row, subject, collection_name = collection_reference(ident, layout)
    kit, reference = source_file(layout['sourceKit']), source_file(layout['sourceReference'])
    reference_id = layout['referenceId']
    if (reference_row['reference_id'] != reference_id
            or reference_row['filename'] != reference.name or digest(reference) != reference_row['sha256']
            or not kit.is_relative_to(PROD / 'generated') or not reference.is_relative_to(PROD / 'source')):
        raise ValueError(f'Reference identity or native reference bytes changed: {ident}')
    for weapon in layout.get('weapons', []):
        validate_weapon(weapon)
    weapon_ids = {f'user-{ident}-weapon-{index}': weapon for index, weapon in enumerate(layout.get('weapons', []), 1)}
    for gear in layout['gear']:
        if 'flipX' in gear and not isinstance(gear['flipX'], bool):
            raise ValueError(f'Invalid native accessory reflection: {gear.get("slot")}')
        if ('carriedWeaponEntryId' in gear
                and (not isinstance(gear['carriedWeaponEntryId'], str) or gear['carriedWeaponEntryId'] not in weapon_ids
                     or gear.get('slot') not in ('backpack', 'chest-accent')
                     or weapon_ids[gear['carriedWeaponEntryId']]['type'] != 'plasma-caster')):
            raise ValueError(f'Carried equipment weapon must belong to this collection and be a carried plasma-caster: {gear.get("slot")}')
    study = source_file(layout['equippedStudyFile']) if 'equippedStudyFile' in layout else None
    if study is not None and (not study.is_relative_to(PROD / 'generated') or study == kit):
        raise ValueError(f'Equipped study must be separate reviewed generated art: {ident}')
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
        native_size = piece.size
        if gear.get('flipX', False):
            # Registration pivots are authored in the reflected image space.
            # Transpose moves complete RGBA pixels without any interpolation.
            piece = piece.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        piece, p, pivot, scale = placement(piece, gear.get('registration'), slot)
        records.append(png(folder / f'{slot}.png', piece, check))
        parts.append({'id': f'{ident}-{slot}', 'variantId': ident, 'slot': slot, 'name': gear['name'],
                      'src': f'/assets/user-variants/{ident}/{slot}.png', 'bone': legacy.BONES[slot],
                      'z': legacy.Z[slot], 'placement': p, 'removable': True})
        if 'carriedWeaponEntryId' in gear:
            parts[-1]['carriedWeaponEntryId'] = gear['carriedWeaponEntryId']
        registration[slot] = {'sourceFile': gear.get('sourceFile', layout['sourceKit']), 'crop': gear['crop'],
                              'trimBoundsWithinCrop': list(bounds), 'sourceSizeBeforeRotation': list(native_size),
                              'sourceSizeAfterRotation': list(piece.size), 'sourcePivotAfterRotation': pivot,
                              'targetPivotRig': gear['registration']['targetPivot'], 'uniformScale': scale,
                              'sourceRotationDegrees': gear['registration'].get('rotationDegrees', 0),
                              'space': layout['registrationSpace'], 'status': 'working-placement'}
        if 'flipX' in gear:
            after_reflection = [gear['registration']['sourcePivot'][0] * native_size[0],
                                gear['registration']['sourcePivot'][1] * native_size[1]]
            registration[slot]['sourcePivotAfterReflection'] = after_reflection
            registration[slot]['sourceReflection'] = {
                'flipX': gear['flipX'], 'resampled': False,
                # Integer pixel indices use width-1-x; continuous image-edge
                # coordinates (including pivots) use width-x.
                'pixelIndexAffine': {'a': -1 if gear['flipX'] else 1, 'b': 0, 'c': 0, 'd': 1,
                                     'e': native_size[0] - 1 if gear['flipX'] else 0, 'f': 0},
                'pivotCoordinateSpace': 'continuous-image-edges',
            }
        if gear.get('polygon'):
            registration[slot]['technicalSegmentationPolygon'] = gear['polygon']
        previews.append((legacy.Z[slot], piece, p))
    weapon_entries, weapon_assets = [], []
    for index, definition in enumerate(layout.get('weapons', []), 1):
        weapon_image = image
        if definition.get('sourceFile'):
            own_source = source_file(definition['sourceFile'])
            if not own_source.is_relative_to(PROD / 'generated'):
                raise ValueError(f'Weapon crop must come from reviewed generated art: {index}')
            sources[definition['sourceFile']] = digest(own_source)
            weapon_image = legacy.clean(Image.open(own_source), layout.get('alphaCutoff', 16))
        piece, bounds = extract(weapon_image, definition)
        entry, asset, record = build_weapon(ident, index, definition, piece, reference_row,
                                           subject['label'] if subject else collection_name, check)
        weapon_entries.append(entry)
        weapon_assets.append(asset)
        records.append(record)
        registration[f'weapon-{index}'] = {
            'sourceFile': definition.get('sourceFile', layout['sourceKit']), 'crop': definition['crop'],
            'trimBoundsWithinCrop': list(bounds), 'sourceSizeBeforeRotation': list(piece.size),
            'sourceSizeAfterRotation': list(piece.size), 'sourceRotationDegrees': 0,
            'sourcePivotAfterRotation': [asset['pivot']['x'], asset['pivot']['y']],
            'targetPivotRig': [definition['rigPivot']['x'], definition['rigPivot']['y']],
            'uniformScale': definition['longSideRigPx'] / max(piece.size),
            'uniformScaleConvention': 'longSideRigPx / max(native canvas width, native canvas height)',
            'runtimeUniformScale': definition['longSideRigPx'] / max(asset['bounds']['width'], asset['bounds']['height']),
            'runtimeUniformScaleConvention': 'longSideRigPx / max(asset.bounds.width, asset.bounds.height); bounds use alpha >= 128',
            'space': layout['registrationSpace'], 'status': 'working-placement',
        }
        if definition.get('polygon'):
            registration[f'weapon-{index}']['technicalSegmentationPolygon'] = definition['polygon']
    result = {
        'collection': {'id': ident, 'name': collection_name, 'referenceId': reference_id,
                       'referenceSrc': f'/assets/user-variants/{reference_id}.webp',
                       'artStatus': 'generated-unvalidated', 'fidelityNote': ' '.join(layout['notes']),
                       'weaponEntryIds': [entry['id'] for entry in weapon_entries]},
        'parts': parts, 'weapons': weapon_entries, 'weaponAssets': weapon_assets,
        'verification': {'id': ident, 'sourceKitPath': str(kit.relative_to(ROOT)), 'sourceKitSha256': digest(kit),
                         'layoutPath': str(layout_path.relative_to(ROOT)), 'layoutSha256': digest(layout_path),
                         'sourceReferencePath': str(reference.relative_to(ROOT)), 'sourceReferenceSha256': digest(reference),
                         'equipmentSources': sources, 'assets': records, 'registration': registration,
                         'bodyPartCount': 0, 'gearCount': len(parts), 'weaponCount': len(weapon_entries),
                         'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1'},
    }
    if subject is not None:
        result['verification']['characterSubjectId'] = subject['id']
    if study is not None:
        # This is source evidence only, never a body preset or a crop donor.
        target = folder / 'equipped-study.png'
        output(target, study.read_bytes(), check)
        sources[layout['equippedStudyFile']] = digest(study)
        records.append(legacy.asset_record(target))
        result['collection']['equippedStudySrc'] = f'/assets/user-variants/{ident}/equipped-study.png'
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
    preview = Image.new('RGBA', (1024, 1536 if subject is not None else 768))
    for _, piece, p in sorted(previews, key=lambda row: row[0]):
        scaled = piece.resize((max(1, round(p['width'] * 4)), max(1, round(p['height'] * 4))), Image.Resampling.LANCZOS)
        preview.alpha_composite(scaled, (round(p['x'] * 4), round(p['y'] * 4)))
    buffer = io.BytesIO()
    preview.save(buffer, format='PNG')
    output(PROD / 'previews' / f'{ident}-accessories.png', buffer.getvalue(), check)
    return {'checked': check, 'id': ident, 'bodyPartCount': 0, 'equipmentCount': len(parts),
            'weaponCount': len(weapon_entries), 'artStatus': 'generated-unvalidated'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', choices=IDS)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    print(json.dumps([build(ident, args.check) for ident in ([args.only] if args.only else IDS)], ensure_ascii=False))
