#!/usr/bin/env python3
"""Export reviewed series03 characters and conservatively merge their catalogues.

Images are generated separately. This command reuses the established anatomical
extractor and registrations, never calls either earlier series' CLI, and owns only
series03 identities. --no-aggregate exports a reviewed character without changing
the game catalogues; --check is read-only. An absent or failed drawing is pending,
not a playable body. Every admitted body has all fifteen anatomical segments.
"""
from __future__ import annotations

import argparse
import copy
import fcntl
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile
from contextlib import contextmanager

ROOT = Path(__file__).resolve().parents[1]
PROD = ROOT / 'production/user-variants-series03'
PUBLIC = ROOT / 'public/assets/user-variants'
CATALOGUE = ROOT / 'app/game/data/userHunterVariants.json'
ARSENAL = ROOT / 'app/game/data/producedArsenal.json'
SERIES = 'series03'
PREFIX = SERIES + '-'
WEAPON_PREFIX = 'user-' + PREFIX
SAFE_ID = re.compile(r'^[a-z0-9][a-z0-9-]*$')
# Match HUNTER_RIG_BIND_POINTS in app/game/hunterRig.ts, including optional
# articulated cannon joints accepted by the runtime's partial bind override.
RIG_BIND_BONES = frozenset({
    'root', 'pelvis', 'torso', 'head',
    'armBackUpper', 'armBackLower', 'handBack', 'legBackUpper', 'legBackLower', 'footBack',
    'armFrontUpper', 'armFrontLower', 'handFront', 'legFrontUpper', 'legFrontLower', 'footFront',
    'casterShoulderMount', 'casterUpperArm', 'casterLowerArm', 'casterYoke',
    'casterCannon', 'casterBarrel', 'casterMuzzle',
})
# The equipment collection coordinates use the historical zero-phase bind.
# The linked-equipment test compares these values with the runtime's source of
# truth before checking its actual retargeted layer matrices.
EQUIPMENT_BIND_POINTS = {
    'root': (128, 366), 'pelvis': (127, 199), 'torso': (127, 199), 'head': (133, 95),
    'armBackUpper': (88, 114), 'armBackLower': (55, 149), 'handBack': (45, 219),
    'armFrontUpper': (161, 126), 'armFrontLower': (185, 161), 'handFront': (212, 216),
    'legBackUpper': (108, 222), 'legBackLower': (90, 280), 'footBack': (70, 346),
    'legFrontUpper': (153, 221), 'legFrontLower': (169, 283), 'footFront': (175, 344),
}
BODY_JOINT_CAPS = [('head', 'torso', 'head', .075), ('torso', 'pelvis', 'pelvis', .13)]
for _side, _arm, _leg in [('back', 'Back', 'Back'), ('front', 'Front', 'Front')]:
    BODY_JOINT_CAPS.extend([
        ('torso', f'upper-arm-{_side}', f'arm{_arm}Upper', .075),
        (f'upper-arm-{_side}', f'forearm-{_side}', f'arm{_arm}Lower', .065),
        (f'forearm-{_side}', f'hand-{_side}', f'hand{_arm}', .045),
        ('pelvis', f'thigh-{_side}', f'leg{_leg}Upper', .095),
        (f'thigh-{_side}', f'shin-{_side}', f'leg{_leg}Lower', .08),
        (f'shin-{_side}', f'foot-{_side}', f'foot{_leg}', .055),
    ])

spec = importlib.util.spec_from_file_location('series03_existing_exporter', ROOT / 'scripts/build-user-variants-series02.py')
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)
legacy, arsenal_sources = shared.legacy, shared.arsenal_sources
load, digest, record_digest, write, upsert = shared.load, shared.digest, shared.record_digest, shared.write, shared.upsert
# New garments belong to this importer only; the historical exporter file and
# existing slots keep their exact previous definitions and ordering.
NET_EQUIPMENT = {
    'torso-net': ('torso', 26, (.28, .195, .44, .255)),
    'upper-arm-net-back': ('armBackUpper', 19, (.10, .22, .20, .16)),
    'upper-arm-net-front': ('armFrontUpper', 36, (.70, .22, .20, .16)),
    'thigh-net-back': ('legBackUpper', 13, (.20, .50, .21, .19)),
    'thigh-net-front': ('legFrontUpper', 29, (.59, .50, .21, .19)),
}
legacy.BONES.update({slot: data[0] for slot, data in NET_EQUIPMENT.items()})
legacy.Z.update({slot: data[1] for slot, data in NET_EQUIPMENT.items()})
legacy.TARGETS.update({slot: data[2] for slot, data in NET_EQUIPMENT.items()})


def configure_exporter():
    # Separate module instance: this never reconfigures another running importer.
    legacy.ROOT, legacy.PROD, legacy.PUBLIC = ROOT, PROD, PUBLIC


def production_source(relative):
    if not isinstance(relative, str) or not relative or Path(relative).is_absolute() or '..' in Path(relative).parts:
        raise ValueError(f'Invalid series03 source path: {relative!r}')
    source = PROD / relative
    if source.is_symlink() or not source.resolve().is_relative_to(PROD.resolve()) or not source.is_file():
        raise ValueError(f'Unavailable series03 production source: {relative}')
    return source


def safe_asset(src):
    if not isinstance(src, str) or not re.fullmatch(r'/assets/user-variants/(?:[a-z0-9-]+/)*[a-z0-9-]+\.(?:png|webp|jpg|jpeg)', src):
        raise ValueError(f'Invalid series03 asset source: {src!r}')
    path = ROOT / 'public' / src.lstrip('/')
    if path.is_symlink() or not path.resolve().is_relative_to(PUBLIC.resolve()) or not path.is_file():
        raise ValueError(f'Unavailable series03 asset: {src}')
    return path


def inventory_subjects():
    inventory = load(PROD / 'reference-inventory.json')
    if not isinstance(inventory, dict) or not isinstance(inventory.get('references'), list):
        raise ValueError('Series03 needs a reference inventory')
    references, found = set(), {}
    for reference in inventory['references']:
        ident, filename = reference.get('reference_id'), reference.get('filename')
        if not isinstance(ident, str) or not SAFE_ID.fullmatch(ident) or not ident.startswith(PREFIX) or ident in references:
            raise ValueError(f'Invalid or repeated series03 reference: {ident}')
        if not isinstance(filename, str) or Path(filename).name != filename or not isinstance(reference.get('subjects'), list):
            raise ValueError(f'Invalid series03 reference file/subjects: {ident}')
        references.add(ident)
        for subject in reference['subjects']:
            owner = subject.get('id')
            if not isinstance(owner, str) or not SAFE_ID.fullmatch(owner) or not owner.startswith(PREFIX) or owner in found:
                raise ValueError(f'Invalid or repeated series03 subject: {owner}')
            if (not isinstance(subject.get('label'), str) or not subject['label'].strip()
                    or any(not isinstance(subject.get(field), list)
                           or not all(isinstance(text, str) for text in subject[field])
                           for field in ('visible_details', 'hidden_or_cropped'))):
                raise ValueError(f'Series03 subject lacks its descriptive reference: {owner}')
            found[owner] = (subject, reference)
    return inventory, found


def finite_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def transfer_body_segments(image, masks, geometry):
    """Move reviewed source pixels between masks after the existing joint caps."""
    original = masks
    result = [mask.copy() for mask in masks]
    visible = legacy.np.asarray(image)[:, :, 3] > 0
    alpha = legacy.np.asarray(image)[:, :, 3]
    selected_union = legacy.np.zeros(visible.shape, dtype=bool)
    operations = []
    x0, y0, x1, y1 = geometry['bounds']
    for transfer in geometry['transfers']:
        source, target = (legacy.BODY_SLOTS.index(transfer[key]) for key in ('from', 'to'))
        polygon = [[round(x0 + x * (x1 - x0)), round(y0 + y * (y1 - y0))]
                   for x, y in transfer['polygon']]
        region = legacy.Image.new('L', image.size)
        legacy.ImageDraw.Draw(region).polygon([tuple(point) for point in polygon], fill=255)
        selected = (legacy.np.asarray(region) > 0) & original[source] & visible
        count = int(selected.sum())
        if not count:
            raise ValueError('Body segment transfer selects no visible source pixels')
        if legacy.np.any(selected & selected_union):
            raise ValueError('Body segment transfers overlap on visible source pixels')
        already_shared = int((selected & original[target]).sum())
        result[source][selected] = False
        result[target][selected] = True
        selected_union |= selected
        operations.append({
            'from': transfer['from'], 'to': transfer['to'],
            'normalizedPolygon': transfer['polygon'], 'sourcePixelPolygon': polygon,
            'transferredVisiblePixels': count,
            'transferredPartialAlphaPixels': int((selected & (alpha < 255)).sum()),
            'alreadySharedWithDestinationPixels': already_shared,
            'newDestinationPixels': count - already_shared,
            'sourcePixelsRemainingInRegion': int((result[source] & visible & (legacy.np.asarray(region) > 0)).sum()),
            'sourceRgbaSha256': hashlib.sha256(legacy.np.asarray(image)[selected].tobytes()).hexdigest(),
        })
    coverage_unchanged = legacy.np.array_equal(legacy.np.logical_or.reduce(original) & visible,
                                               legacy.np.logical_or.reduce(result) & visible)
    outside_unchanged = all(legacy.np.array_equal(before[~selected_union], after[~selected_union])
                            for before, after in zip(original, result))
    if not coverage_unchanged or not outside_unchanged:
        raise ValueError('Body segment transfer changed unrelated pixels or source coverage')
    proof = {
        'coordinateSpace': 'normalized-alpha-bounds-within-extracted-body',
        'bodyCanvasSize': list(image.size), 'alphaBoundsWithinBody': list(geometry['bounds']),
        'polygonRasterization': 'round(alphaOrigin + normalizedCoordinate * alphaExtent); Pillow polygon fill',
        'appliedAfterJointCaps': True, 'selectionAlpha': '>0-after-source-cleanup',
        'transfers': operations, 'visibleCoverageUnchanged': coverage_unchanged,
        'nonSelectedPixelsUnchanged': outside_unchanged,
        'resultMaskSha256': {slot: hashlib.sha256(legacy.np.packbits(mask).tobytes()).hexdigest()
                            for slot, mask in zip(legacy.BODY_SLOTS, result)},
    }
    return result, proof


@contextmanager
def source_segmentation(geometry):
    """Keep every optional source operation local to one extraction invocation."""
    previous_bind, previous_masks = legacy.bind_points, legacy.body_masks
    evidence = {}
    if geometry and geometry['points']:
        def measured_bind(x, y, width, height, anatomy_top=0):
            points = previous_bind(x, y, width, height, anatomy_top)
            for bone, point in geometry['points'].items():
                points[bone] = {'x': round(x + point['x'] / geometry['size'][0] * width, 5),
                                'y': round(y + point['y'] / geometry['size'][1] * height, 5)}
            return points
        legacy.bind_points = measured_bind
    if geometry and geometry['radii']:
        def reviewed_caps(image, hand_side_boundary=None, anatomy_top=0, head_polygon=None):
            binding = legacy.bind_points
            try:
                legacy.bind_points = lambda *args: {bone: {'x': 1e9, 'y': 1e9} for bone in RIG_BIND_BONES}
                base_masks = previous_masks(image, hand_side_boundary, anatomy_top, head_polygon)
            finally:
                legacy.bind_points = binding
            width, height = image.size
            yy, xx = legacy.np.mgrid[0:height, 0:width]
            nx, ny = xx / max(1, width - 1), yy / max(1, height - 1)
            ny = (ny - anatomy_top) / (1 - anatomy_top)
            central_cloth = (nx >= .42) & (nx <= .58) & (ny >= .45) & (ny <= .84)
            opaque = legacy.np.asarray(image)[:, :, 3] == 255
            points = binding(0, 0, width, height, anatomy_top)
            masks = [mask.copy() for mask in base_masks]
            for parent, child, bone, default_radius in BODY_JOINT_CAPS:
                radius = geometry['radii'].get(bone, default_radius) * width
                if radius == 0:
                    continue
                a, b = legacy.BODY_SLOTS.index(parent), legacy.BODY_SLOTS.index(child)
                point = points[bone]
                cap = (xx - point['x']) ** 2 + (yy - point['y']) ** 2 <= radius ** 2
                shared_pixels = cap & opaque & ~central_cloth & (base_masks[a] | base_masks[b])
                masks[a] |= shared_pixels
                masks[b] |= shared_pixels
            return masks
        legacy.body_masks = reviewed_caps
    if geometry and geometry['transfers']:
        capped_masks = legacy.body_masks
        def reviewed_transfers(image, hand_side_boundary=None, anatomy_top=0, head_polygon=None):
            masks = capped_masks(image, hand_side_boundary, anatomy_top, head_polygon)
            masks, evidence['bodySegmentTransfers'] = transfer_body_segments(image, masks, geometry)
            return masks
        legacy.body_masks = reviewed_transfers
    try:
        yield evidence
    finally:
        legacy.bind_points, legacy.body_masks = previous_bind, previous_masks


def source_geometry(layout, ident):
    """Measure optional source joints inside the actual extracted body, not its kit."""
    points = layout.get('sourceBindPoints', {})
    radii = layout.get('sourceJointCapRadii', {})
    transfers = layout.get('bodySegmentTransfers', [])
    if (not isinstance(points, dict) or any(bone not in RIG_BIND_BONES or not isinstance(point, dict)
            or set(point) != {'x', 'y'} or any(not finite_number(point[axis]) or not 0 <= point[axis] <= 1
            for axis in ('x', 'y')) for bone, point in points.items())):
        raise ValueError(f'{ident}: invalid normalized source bind points')
    if (not isinstance(radii, dict) or any(bone not in {row[2] for row in BODY_JOINT_CAPS}
            or not finite_number(radius) or not 0 <= radius <= .2 for bone, radius in radii.items())):
        raise ValueError(f'{ident}: invalid source joint cap radii')
    if (not isinstance(transfers, list) or len(transfers) > 2
            or any(not isinstance(transfer, dict) or set(transfer) != {'from', 'to', 'polygon'}
                   or transfer['from'] != 'torso' or transfer['to'] not in ('upper-arm-back', 'upper-arm-front')
                   or not isinstance(transfer['polygon'], list) or not 3 <= len(transfer['polygon']) <= 64
                   or any(not isinstance(point, (list, tuple)) or len(point) != 2
                          or any(not finite_number(value) or not 0 <= value <= 1 for value in point)
                          for point in transfer['polygon']) for transfer in transfers)):
        raise ValueError(f'{ident}: invalid normalized body segment transfers')
    if len({transfer['to'] for transfer in transfers}) != len(transfers):
        raise ValueError(f'{ident}: duplicate body segment transfer destination')
    for transfer in transfers:
        polygon = transfer['polygon']
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(polygon, polygon[1:] + polygon[:1]))
        if abs(area) < 1e-12:
            raise ValueError(f'{ident}: body segment transfer polygon has no area')
    if not points and not radii and not transfers:
        return None
    if layout.get('bodyFile'):
        # Match the established bodyFile operation exactly, including its cutoff.
        body = legacy.clean(legacy.Image.open(production_source(layout['bodyFile'])))
        bounds = body.getchannel('A').getbbox()
        if not bounds:
            raise ValueError(f'{ident}: empty source body')
        body = body.crop(bounds)
    else:
        if 'body' not in layout:
            raise ValueError(f'{ident}: source joints require an explicit body rectangle')
        image = legacy.clean(legacy.Image.open(production_source(f'generated/{ident}-kit.png')),
                             layout.get('alphaCutoff', 16))
        body, _ = legacy.crop(image, layout['body'], polygon=layout.get('bodyPolygon'))
    bounds = body.getchannel('A').getbbox()
    if not bounds:
        raise ValueError(f'{ident}: empty source body')
    x0, y0, x1, y1 = bounds
    pixels = {bone: {'x': x0 + point['x'] * (x1 - x0), 'y': y0 + point['y'] * (y1 - y0)}
              for bone, point in points.items()}
    geometry = {'size': body.size, 'bounds': bounds, 'points': pixels, 'radii': radii, 'transfers': transfers}
    if transfers:
        # Reject empty/ambiguous ownership before writing any public output, and
        # derive the exact evidence again during every compiled-source check.
        with source_segmentation(geometry) as evidence:
            legacy.body_masks(body, layout.get('bodyHandSideBoundary'), layout.get('bodyAnatomyTop', 0),
                              layout.get('bodyHeadPolygon'))
        geometry['transferProof'] = evidence['bodySegmentTransfers']
    return geometry


def source_geometry_evidence(result, layout, geometry):
    if not geometry:
        return {}
    ident = result['variant']['id']
    if list(geometry['size']) != result['verification']['sourceBodySize']:
        raise ValueError(f'{ident}: source body geometry changed during export')
    evidence = {}
    if geometry['points']:
        width, height = geometry['size']
        rig_height = float(layout.get('rigHeight', 342))
        rig_width = width * (rig_height / height)
        ox, oy = 128 - rig_width / 2, 366 - rig_height
        rig_points = {bone: {'x': round(ox + point['x'] / width * rig_width, 5),
                             'y': round(oy + point['y'] / height * rig_height, 5)}
                      for bone, point in geometry['points'].items()}
        if any(result['variant']['bindPoints'].get(bone) != point for bone, point in rig_points.items()):
            raise ValueError(f'{ident}: runtime bind differs from measured body joints')
        evidence['sourceBindPoints'] = {
            'coordinateSpace': 'normalized-alpha-bounds-within-extracted-body',
            'bodyCanvasSize': list(geometry['size']), 'alphaBoundsWithinBody': list(geometry['bounds']),
            'normalizedPoints': layout['sourceBindPoints'], 'sourcePixelPoints': geometry['points'],
            'rigPoints': rig_points, 'usedForOpaqueJointCaps': True,
        }
    if geometry['radii']:
        evidence['sourceJointCapRadii'] = {
            'coordinateSpace': 'fraction-of-extracted-body-canvas-width',
            'widthFractions': geometry['radii'],
            'sourcePixelRadii': {bone: radius * geometry['size'][0] for bone, radius in geometry['radii'].items()},
            'opaqueSourcePixelsOnly': True,
        }
    if geometry['transfers']:
        evidence['bodySegmentTransfers'] = geometry['transferProof']
    return evidence


def linked_equipment(owner, ident, reference_id):
    """Resolve an already admitted collection; its records keep their own owner."""
    collection_id = owner.get('equipmentCollectionId')
    excluded = owner.get('defaultEquipmentExcludedSlots', [])
    if collection_id is None:
        if 'defaultEquipmentExcludedSlots' in owner or 'linkedEquipmentAnchors' in owner:
            raise ValueError(f'{ident}: equipment exclusions or anchors require a linked collection')
        return None
    if not isinstance(collection_id, str) or not SAFE_ID.fullmatch(collection_id) or not collection_id.startswith(PREFIX):
        raise ValueError(f'{ident}: invalid linked equipment collection')
    if (not isinstance(excluded, list) or not all(isinstance(slot, str) and slot in legacy.BONES
            and slot not in legacy.BODY_SLOTS for slot in excluded) or len(set(excluded)) != len(excluded)):
        raise ValueError(f'{ident}: invalid default equipment exclusions')
    path = production_source(f'accessory-compiled/{collection_id}.json')
    compiled = arsenal_sources.validate_accessory_compiled(load(path), path, ROOT)
    collection = compiled['collection']
    collection_layout = load(production_source(f'layouts/{collection_id}.json'))
    if (compiled['verification'].get('characterSubjectId') != ident
            or collection_layout.get('characterSubjectId') != ident
            or collection['referenceId'] != reference_id):
        raise ValueError(f'{ident}: linked equipment must belong to the same subject and reference')
    installed = load(CATALOGUE)
    current = [row for row in installed.get('accessoryCollections', []) if row.get('id') == collection_id]
    current_parts = [row for row in installed.get('parts', []) if row.get('variantId') == collection_id]
    if (current != [collection] or len(current_parts) != len(compiled['parts'])
            or {row['id']: row for row in current_parts} != {row['id']: row for row in compiled['parts']}):
        raise ValueError(f'{ident}: linked equipment collection is not already admitted unchanged')
    available_slots = {part['slot'] for part in compiled['parts']}
    if not set(excluded).issubset(available_slots):
        raise ValueError(f'{ident}: equipment exclusion does not exist in the linked collection')
    anchors = owner.get('linkedEquipmentAnchors', {})
    if not isinstance(anchors, dict):
        raise ValueError(f'{ident}: invalid linked equipment anchors')
    for part_id, bone in anchors.items():
        part = next((part for part in compiled['parts'] if part['id'] == part_id), None)
        weapon = next((weapon for weapon in compiled['weapons']
                       if part and weapon['id'] == part.get('carriedWeaponEntryId')), None)
        asset = next((asset for asset in compiled['weaponAssets']
                      if weapon and asset['id'] == weapon['defaultAssetId']), None)
        if (bone not in ('armBackUpper', 'armFrontUpper') or not part or not part['removable']
                or not weapon or weapon['binding'] != {'kind': 'weapon', 'id': 'plasma-caster'}
                or not asset or asset['registration'].get('shoulderBone', 'armFrontUpper') != bone):
            raise ValueError(f'{ident}: linked equipment anchor must match its carried cannon shoulder')
    parts = [part for part in compiled['parts'] if part['slot'] not in excluded]
    proof = {
        'collectionId': collection_id, 'compiledPath': str(path.relative_to(ROOT)), 'compiledSha256': digest(path),
        'excludedSlots': excluded, 'defaultPartIds': [part['id'] for part in parts],
    }
    if 'linkedEquipmentAnchors' in owner:
        proof['partAnchors'] = anchors
    return {'parts': parts, 'anchors': anchors, 'proof': proof}


def linked_preview_parts(variant, equipment):
    """Use the same zero-phase translation as the existing runtime retarget."""
    translated, evidence = [], []
    for part in equipment['parts']:
        anchor = equipment['anchors'].get(part['id'], part['bone'])
        source = EQUIPMENT_BIND_POINTS[anchor]
        target = variant['bindPoints'][anchor]
        dx, dy = target['x'] - source[0], target['y'] - source[1]
        placement = {**part['placement'], 'x': part['placement']['x'] + dx, 'y': part['placement']['y'] + dy}
        translated.append({**part, 'placement': placement})
        evidence.append({'partId': part['id'], 'bone': part['bone'], 'sourceBindPoint': list(source),
                         'targetBindPoint': [target['x'], target['y']], 'placement': placement})
        if anchor != part['bone']:
            evidence[-1]['attachmentBone'] = anchor
    return translated, evidence


def compose_linked_preview(result, equipment):
    variant = result['variant']
    translated, evidence = linked_preview_parts(variant, equipment)
    preview = legacy.Image.new('RGBA', (1024, 1536))
    for part in sorted(result['parts'] + translated, key=lambda part: (part['z'], list(legacy.BONES).index(part['slot']))):
        p = part['placement']
        source = legacy.Image.open(safe_asset(part['src'])).convert('RGBA')
        resized = source.resize((max(1, round(p['width'] * 4)), max(1, round(p['height'] * 4))), legacy.Image.Resampling.LANCZOS)
        preview.alpha_composite(resized, (round(p['x'] * 4), round(p['y'] * 4)))
    path = safe_asset(variant['fullBodySrc'])
    preview.save(path)
    result['verification']['assets'] = [legacy.asset_record(path) if row['path'] == str(path.relative_to(ROOT)) else row
                                        for row in result['verification']['assets']]
    return evidence


def validate_layout(subject, reference, layout):
    ident = subject['id']
    if not isinstance(layout, dict) or layout.get('id', ident) != ident:
        raise ValueError(f'Layout identity differs from subject: {ident}')
    source = production_source('source/' + reference['filename'])
    if not isinstance(reference.get('sha256'), str) or digest(source) != reference['sha256']:
        raise ValueError(f'Original reference bytes changed or lack an identity hash: {ident}')
    if not isinstance(reference.get('quality'), str) or not reference['quality'].strip():
        raise ValueError(f'Reference needs its visibility/quality note: {ident}')
    production_source('generated/' + ident + '-kit.png')
    if layout.get('bodyFile'):
        production_source(layout['bodyFile'])
    for gear in layout.get('gear', []):
        if gear.get('sourceFile'):
            production_source(gear['sourceFile'])
    available = {entry['binding']['id'] for entry in load(ARSENAL)['entries'] if entry['binding']['kind'] == 'weapon'}
    for weapon in layout.get('weapons', []):
        if weapon.get('type') not in available:
            raise ValueError(f'{ident}: weapon family lacks an existing gameplay binding: {weapon.get("type")}')
    geometry = source_geometry(layout, ident)
    equipment = linked_equipment(layout, ident, reference['reference_id'])
    if equipment and {part['slot'] for part in equipment['parts']} & {part['slot'] for part in layout.get('gear', [])}:
        raise ValueError(f'{ident}: linked equipment duplicates an owned default slot')
    return geometry, equipment


def validate_character(item, ident):
    """Match the runtime admission rules before touching either game catalogue."""
    variant, parts = item.get('variant'), item.get('parts')
    if (not isinstance(variant, dict) or variant.get('id') != ident
            or variant.get('artStatus') != 'generated-unvalidated'
            or not isinstance(variant.get('fidelityNote'), str) or not variant['fidelityNote'].strip()
            or not isinstance(parts, list)):
        raise ValueError(f'Invalid series03 character: {ident}')
    if 'bindPoints' in variant:
        points = variant['bindPoints']
        if not isinstance(points, dict):
            raise ValueError(f'Invalid series03 bind points: {ident}')
        for bone, point in points.items():
            if (bone not in RIG_BIND_BONES or not isinstance(point, dict)
                    or any(not isinstance(point.get(axis), (int, float))
                           or isinstance(point[axis], bool) for axis in ('x', 'y'))
                    or not -256 <= point['x'] <= 512 or not -384 <= point['y'] <= 768
                    or not math.isfinite(point['x']) or not math.isfinite(point['y'])):
                raise ValueError(f'Invalid series03 bind points: {ident}/{bone}')
    seen_ids, seen_slots = set(), set()
    body_slots = set(legacy.BODY_SLOTS)
    for part in parts:
        slot, part_id = part.get('slot'), part.get('id')
        if (slot not in legacy.BONES or part.get('bone') != legacy.BONES[slot]
                or part.get('variantId') != ident or part_id != ident + '-' + slot
                or part_id in seen_ids or slot in seen_slots
                or part.get('removable') is not (slot not in body_slots)
                or not isinstance(part.get('name'), str) or not part['name'].strip()):
            raise ValueError(f'Invalid or duplicate series03 part: {part_id}')
        seen_ids.add(part_id)
        seen_slots.add(slot)
        carried = part.get('carriedWeaponEntryId')
        if carried is not None:
            weapon = next((entry for entry in item.get('weapons', []) if entry.get('id') == carried), None)
            if (slot not in ('backpack', 'chest-accent') or carried not in variant.get('weaponEntryIds', [])
                    or not weapon or weapon.get('binding') != {'kind': 'weapon', 'id': 'plasma-caster'}):
                raise ValueError(f'Invalid explicit carried cannon link: {part_id}')
        p, z = part.get('placement'), part.get('z')
        if (not isinstance(p, dict) or any(not isinstance(p.get(key), (int, float))
                or isinstance(p[key], bool) or not math.isfinite(p[key]) for key in ('x', 'y', 'width', 'height'))
                or p['width'] <= 0 or p['height'] <= 0 or p['x'] < -256 or p['y'] < -384
                or p['x'] + p['width'] > 512 or p['y'] + p['height'] > 768
                or not isinstance(z, (int, float)) or isinstance(z, bool) or not math.isfinite(z) or not 0 <= z <= 100):
            raise ValueError(f'Invalid series03 part geometry: {part_id}')
        if part.get('src') != f'/assets/user-variants/{ident}/{slot}.png':
            raise ValueError(f'Series03 part points outside its own output: {part_id}')
        safe_asset(part['src'])
    if not body_slots.issubset(seen_slots) or len([part for part in parts if part['slot'] in body_slots]) != 15:
        raise ValueError(f'{ident}: a playable character requires fifteen anatomy segments')
    defaults = variant.get('defaultPartIds')
    equipment = linked_equipment(variant, ident, variant.get('referenceId'))
    linked_ids = {part['id'] for part in equipment['parts']} if equipment else set()
    if equipment:
        if seen_slots & {part['slot'] for part in equipment['parts']}:
            raise ValueError(f'{ident}: linked equipment duplicates an owned default slot')
        expected = {**equipment['proof'], 'previewPlacements': linked_preview_parts(variant, equipment)[1]}
        if item.get('verification', {}).get('linkedEquipment') != expected:
            raise ValueError(f'{ident}: stale or incomplete linked equipment dependency')
    elif 'linkedEquipment' in item.get('verification', {}):
        raise ValueError(f'{ident}: unbound linked equipment dependency')
    if (not isinstance(defaults, list) or not all(isinstance(part_id, str) for part_id in defaults)
            or len(set(defaults)) != len(defaults) or set(defaults) != seen_ids | linked_ids
            or variant.get('fullBodySrc') != f'/assets/user-variants/{ident}/full.png'):
        raise ValueError(f'Incomplete series03 default assembly: {ident}')
    safe_asset(variant['fullBodySrc'])
    if variant.get('referenceSrc') != f'/assets/user-variants/{variant.get("referenceId")}.webp':
        raise ValueError(f'Invalid series03 public reference: {ident}')
    safe_asset(variant['referenceSrc'])
    arsenal_sources.validate_compiled_weapon_records(variant, item)


def build_one(subject, reference, layout):
    geometry, equipment = validate_layout(subject, reference, layout)
    configure_exporter()
    previous_write = legacy.write_json
    legacy.write_json = lambda path, value: None
    try:
        with source_segmentation(geometry) as evidence:
            result = legacy.build_one(subject, reference, layout)
    finally:
        legacy.write_json = previous_write
    if geometry and geometry['transfers'] and evidence.get('bodySegmentTransfers') != geometry['transferProof']:
        raise ValueError(f'{subject["id"]}: source segment transfer changed during export')
    ident = subject['id']
    result['verification'].update(series=SERIES,
        sourceReferenceSha256=digest(production_source('source/' + reference['filename'])),
        layoutSha256=digest(PROD / 'layouts' / (ident + '.json')),
        inventorySubjectSha256=record_digest([subject, reference]))
    if layout.get('bodyFile'):
        source = production_source(layout['bodyFile'])
        result['verification']['sourceBodyOverride'] = {'path': str(source.relative_to(ROOT)), 'sha256': digest(source)}
    result['verification'].update(source_geometry_evidence(result, layout, geometry))
    if equipment:
        result['variant']['equipmentCollectionId'] = layout['equipmentCollectionId']
        result['variant']['defaultEquipmentExcludedSlots'] = list(layout.get('defaultEquipmentExcludedSlots', []))
        if 'linkedEquipmentAnchors' in layout:
            result['variant']['linkedEquipmentAnchors'] = dict(layout['linkedEquipmentAnchors'])
        result['variant']['defaultPartIds'].extend(part['id'] for part in equipment['parts'])
        result['verification']['linkedEquipment'] = {**equipment['proof'],
            'previewPlacements': compose_linked_preview(result, equipment)}
    validate_character(result, ident)
    write(PROD / 'compiled' / (ident + '.json'), result)
    return result


def foreign_sections(catalogue, arsenal):
    return {
        'variants': [row for row in catalogue['variants'] if not row['id'].startswith(PREFIX)],
        'parts': [row for row in catalogue['parts'] if not row['variantId'].startswith(PREFIX)],
        'accessoryCollections': [row for row in catalogue.get('accessoryCollections', []) if not row['id'].startswith(PREFIX)],
        'arsenalAssets': [row for row in arsenal['assets'] if not row['id'].startswith(WEAPON_PREFIX)],
        'arsenalEntries': [row for row in arsenal['entries'] if not row['id'].startswith(WEAPON_PREFIX)],
    }


def verify_retention(baseline, catalogue, arsenal):
    sections, result = foreign_sections(catalogue, arsenal), {}
    for name, expected in baseline['sections'].items():
        ids = {row['id'] for row in expected}
        observed = shared.signatures([row for row in sections[name] if row['id'] in ids])
        if observed != expected:
            raise ValueError(f'Existing {name} changed identity, value or order from the retention baseline')
        result[name] = {'preserved': len(expected), 'status': 'PASS'}
    return result


def compiled_characters(subjects):
    compiled, present = [], set()
    for path in (PROD / 'compiled').glob('*.json'):
        if path.stem not in subjects or path.is_symlink():
            raise ValueError(f'Unknown or unsafe series03 compiled character: {path.name}')
        present.add(path.stem)
    for ident, (subject, reference) in subjects.items():
        if ident not in present:
            continue
        item = load(PROD / 'compiled' / (ident + '.json'))
        validate_character(item, ident)
        proof = item['verification']
        for field, source in [('sourceKitSha256', production_source('generated/' + ident + '-kit.png')),
                              ('layoutSha256', production_source('layouts/' + ident + '.json')),
                              ('sourceReferenceSha256', production_source('source/' + reference['filename']))]:
            if proof.get(field) != digest(source):
                raise ValueError(f'{ident}: stale compiled {field}')
        if proof.get('inventorySubjectSha256') != record_digest([subject, reference]):
            raise ValueError(f'{ident}: reference/subject description changed after compilation')
        layout = load(PROD / 'layouts' / (ident + '.json'))
        if (item['variant'].get('equipmentCollectionId') != layout.get('equipmentCollectionId')
                or item['variant'].get('defaultEquipmentExcludedSlots', []) != layout.get('defaultEquipmentExcludedSlots', [])
                or item['variant'].get('linkedEquipmentAnchors') != layout.get('linkedEquipmentAnchors')):
            raise ValueError(f'{ident}: linked equipment declaration changed after compilation')
        geometry_evidence = source_geometry_evidence(item, layout, source_geometry(layout, ident))
        if any(proof.get(key) != geometry_evidence.get(key)
               for key in ('sourceBindPoints', 'sourceJointCapRadii', 'bodySegmentTransfers')):
            raise ValueError(f'{ident}: measured source segmentation evidence changed after compilation')
        if proof.get('bodyPartCount') != 15 or proof.get('bodyReconstructionMaxRGBAError') != 0:
            raise ValueError(f'{ident}: body extraction is incomplete')
        for source, expected in proof.get('equipmentSources', {}).items():
            if digest(production_source(source)) != expected:
                raise ValueError(f'{ident}: equipment source changed after compilation')
        body = proof.get('sourceBodyOverride')
        if body:
            path = ROOT / body['path']
            if not path.resolve().is_relative_to(PROD.resolve()) or path.is_symlink() or digest(path) != body['sha256']:
                raise ValueError(f'{ident}: body source changed after compilation')
        if digest(safe_asset(item['variant']['referenceSrc'])) != reference['sha256']:
            raise ValueError(f'{ident}: public reference differs from original')
        required = {'public' + part['src'] for part in item['parts']}
        required.add('public' + item['variant']['fullBodySrc'])
        required.update('public' + asset['src'] for asset in item['weaponAssets'])
        records = proof.get('assets', [])
        if len({row['path'] for row in records}) != len(records) or {row['path'] for row in records} != required:
            raise ValueError(f'{ident}: native evidence coverage differs from installed outputs')
        for record in records:
            path = ROOT / record['path']
            if path.is_symlink() or not path.resolve().is_relative_to((ROOT / 'public/assets').resolve()):
                raise ValueError(f'{ident}: unsafe exported output')
            if digest(path) != record['sha256'] or path.stat().st_size != record['bytes']:
                raise ValueError(f'Exported series03 component changed: {record["path"]}')
            if not record.get('visiblePixels'):
                raise ValueError(f'{ident}: empty exported component')
        compiled.append(item)
    return compiled


def standalone_equipment():
    items, owners = [], set()
    for path in sorted((PROD / 'accessory-compiled').glob('*.json')):
        item = arsenal_sources.validate_accessory_compiled(load(path), path, ROOT)
        ident = item['collection']['id']
        if not ident.startswith(PREFIX) or ident in owners:
            raise ValueError(f'Invalid or repeated series03 accessory identity: {ident}')
        owners.add(ident)
        items.append(item)
    return items


def aggregate(check=False):
    # Share the earlier importer's lock, since both commands own the same files.
    lock_name = 'yautja-series02-' + hashlib.sha256(str(ROOT).encode()).hexdigest()[:16] + '.lock'
    with open(Path(tempfile.gettempdir()) / lock_name, 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        inventory, subjects = inventory_subjects()
        before_catalogue, before_arsenal = load(CATALOGUE), load(ARSENAL)
        catalogue_hash, arsenal_hash = digest(CATALOGUE), digest(ARSENAL)
        baseline_path = PROD / 'baseline-retention.json'
        if baseline_path.exists():
            baseline = load(baseline_path)
        elif check:
            raise ValueError('No series03 retention baseline; aggregate the reviewed exports first')
        else:
            head = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()
            baseline = {'schemaVersion': 1, 'baseCommit': head,
                        'method': 'Ordered identities and SHA-256 of all existing non-series03 records',
                        'sections': {name: shared.signatures(rows) for name, rows in foreign_sections(before_catalogue, before_arsenal).items()}}
        verify_retention(baseline, before_catalogue, before_arsenal)
        compiled, equipment = compiled_characters(subjects), standalone_equipment()
        variants, collections = [item['variant'] for item in compiled], [item['collection'] for item in equipment]
        produced_owners = {row['id'] for row in variants + collections}
        installed_owners = {row['id'] for row in before_catalogue['variants'] + before_catalogue.get('accessoryCollections', [])
                            if row['id'].startswith(PREFIX)}
        if installed_owners - produced_owners:
            raise ValueError('Missing compiled series03 sources: ' + ', '.join(sorted(installed_owners - produced_owners)))
        if ({row['id'] for row in collections} & {row['id'] for row in variants + before_catalogue['variants']}
                or {row['id'] for row in variants} & {row['id'] for row in before_catalogue.get('accessoryCollections', [])}):
            raise ValueError('An accessory collection cannot become a playable character identity')
        catalogue, arsenal = copy.deepcopy(before_catalogue), copy.deepcopy(before_arsenal)
        catalogue['variants'] = upsert(catalogue['variants'], variants)
        catalogue['parts'] = upsert(catalogue['parts'], [part for item in compiled + equipment for part in item['parts']],
                                    lambda row: row['variantId'] in produced_owners)
        if collections or 'accessoryCollections' in catalogue:
            catalogue['accessoryCollections'] = upsert(catalogue.get('accessoryCollections', []), collections)
        weapon_prefixes = tuple('user-' + owner + '-weapon-' for owner in produced_owners)
        for field, incoming in [('assets', 'weaponAssets'), ('entries', 'weapons')]:
            arsenal[field] = upsert(arsenal[field], [row for item in compiled + equipment for row in item[incoming]],
                                    lambda row: bool(weapon_prefixes) and row['id'].startswith(weapon_prefixes))
        retention = verify_retention(baseline, catalogue, arsenal)
        if foreign_sections(before_catalogue, before_arsenal) != foreign_sections(catalogue, arsenal):
            raise ValueError('Aggregation changed a record outside series03')
        report = {'schemaVersion': 1, 'series': SERIES, 'sourceReferenceCount': len(inventory['references']),
                  'expectedCharacters': len(subjects), 'installedCharacters': len(variants),
                  'pendingCharacters': [ident for ident in subjects if ident not in produced_owners],
                  'bodyParts': len(variants) * 15,
                  'gearParts': sum(len(item['parts']) - 15 for item in compiled),
                  'weaponModels': sum(len(item['weapons']) for item in compiled + equipment),
                  'standaloneEquipment': {'collectionCount': len(collections),
                      'partCount': sum(len(item['parts']) for item in equipment),
                      'weaponModels': sum(len(item['weapons']) for item in equipment)},
                  'retention': retention, 'variants': [item['verification'] for item in compiled],
                  'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1',
                  'runtimeGameplayTestedByThisScript': False}
        if check:
            if catalogue != before_catalogue or arsenal != before_arsenal:
                raise ValueError('Game catalogues differ from deterministic series03 aggregation')
        else:
            if digest(CATALOGUE) != catalogue_hash or digest(ARSENAL) != arsenal_hash:
                raise ValueError('A catalogue changed concurrently; reread before aggregating')
            if not baseline_path.exists():
                write(baseline_path, baseline)
            write(CATALOGUE, catalogue)
            write(ARSENAL, arsenal)
            write(PROD / 'verification.json', report)
        return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', action='append', help='Build these subject IDs; repeat or comma-separate')
    parser.add_argument('--aggregate-only', action='store_true', help='Merge already reviewed compiled exports')
    parser.add_argument('--no-aggregate', action='store_true', help='Export only; leave both game catalogues unchanged')
    parser.add_argument('--check', action='store_true', help='Read-only source, output and preservation check')
    parser.add_argument('--detect', action='store_true', help='Write source component bounds for reviewing crops')
    args = parser.parse_args()
    if args.check and (args.only or args.no_aggregate or args.detect or args.aggregate_only):
        parser.error('--check cannot build, detect or select exports')
    if args.aggregate_only and (args.only or args.no_aggregate or args.detect):
        parser.error('--aggregate-only cannot select, detect or export images')
    _, subjects = inventory_subjects()
    selected = {ident for group in args.only or [] for ident in group.split(',')}
    if selected - set(subjects):
        parser.error('Unknown series03 subjects: ' + ', '.join(sorted(selected - set(subjects))))
    if args.detect:
        bounds = {path.stem: legacy.components(legacy.clean(legacy.Image.open(path)))
                  for path in sorted((PROD / 'generated').glob('*-kit.png')) if not selected or path.stem[:-4] in selected}
        write(PROD / 'component-bounds.json', bounds)
        print(json.dumps({'detectedKits': len(bounds), 'cataloguesModified': False}))
        return
    built = []
    if not args.check and not args.aggregate_only:
        for ident, (subject, reference) in subjects.items():
            if selected and ident not in selected:
                continue
            path = PROD / 'layouts' / (ident + '.json')
            if not path.exists():
                if selected:
                    raise ValueError(f'No reviewed layout for selected subject: {ident}')
                continue
            build_one(subject, reference, load(path))
            built.append(ident)
    if args.no_aggregate:
        print(json.dumps({'built': built, 'cataloguesModified': False}, ensure_ascii=False))
        return
    report = aggregate(check=args.check)
    print(json.dumps({'built': built, 'checked': args.check,
        **{field: report[field] for field in ('installedCharacters', 'pendingCharacters', 'bodyParts', 'gearParts',
                                             'weaponModels', 'standaloneEquipment', 'retention')}}, ensure_ascii=False))


if __name__ == '__main__':
    main()
