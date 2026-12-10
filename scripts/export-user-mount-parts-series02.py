#!/usr/bin/env python3
"""Extract already-generated mount studies using the reviewed sprite pipeline.

No artwork is generated or painted. Each crop has a stable owner/role, provenance,
source-space pivot and a measurable output. Two complete mounted studies are
explicitly distinct from the two bare bodies and eleven independent equipment PNGs.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PROD = ROOT / 'production/user-variants-series02/mounts'
PUBLIC = ROOT / 'public/assets/user-variants'
RUNTIME = ROOT / 'app/game/data/userHunterMountParts.json'
MANIFEST = PROD / 'parts-manifest.json'
SAFE_ID = re.compile(r'^[a-z0-9][a-z0-9-]*$')
SPEC = importlib.util.spec_from_file_location('mount_sprite_export', ROOT / 'scripts/build-user-variants-20261205.py')
legacy = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(legacy)


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def publish(path, data, check):
    if check:
        if not path.is_file() or path.read_bytes() != data:
            raise ValueError(f'Stale or missing mount export: {path.relative_to(ROOT)}')
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def export(check=False):
    layouts = load(PROD / 'parts-layouts.json')
    sources = {item['id']: item for item in load(PROD / 'manifest.json')['assets']}
    inventory = {item['filename']: item for item in load(PROD.parent / 'reference-inventory.json')['references']}
    parts, proof = [], []
    identities = set()
    for mount in layouts['mounts']:
        variant_id = mount['variantId']
        if not SAFE_ID.fullmatch(variant_id) or variant_id not in sources:
            raise ValueError(f'Unregistered mount owner: {variant_id}')
        source_record = sources[variant_id]
        source = (PROD / mount['source']).resolve()
        if source.parent != PROD.resolve() or digest(source) != source_record['sha256']:
            raise ValueError(f'Mount source changed: {variant_id}')
        reference = PROD.parent / 'source' / source_record['sourceFilename']
        if digest(reference) != source_record['sourceSha256']:
            raise ValueError(f'Original reference changed: {variant_id}')
        original = Image.open(source).convert('RGBA')
        image = legacy.clean(original, layouts['alphaCutoff'])
        source_pixels = np.asarray(original)
        for definition in mount['parts']:
            role = definition['role']
            ident = f'{variant_id}-{role}'
            if not SAFE_ID.fullmatch(role) or ident in identities:
                raise ValueError(f'Invalid or repeated mount part: {ident}')
            identities.add(ident)
            piece, bounds = legacy.crop(image, definition['rect'], primary=not definition.get('keepDisconnected', False),
                                        polygon=definition.get('polygon'))
            x, y = definition['rect'][:2]
            if definition.get('excludePolygons'):
                # This generated head plate still carried visible rhino anatomy.
                # Remove only those source pixels; the occluded armor is left open.
                exclusion = Image.new('L', piece.size)
                for polygon in definition['excludePolygons']:
                    ImageDraw.Draw(exclusion).polygon([(px-x, py-y) for px, py in polygon], fill=255)
                pixels = np.array(piece).copy()
                pixels[np.asarray(exclusion) > 0] = 0
                piece = Image.fromarray(pixels)
                bounds = piece.getchannel('A').getbbox()
                if bounds is None:
                    raise ValueError(f'Exclusion removed entire mount part: {ident}')
            piece = piece.crop(bounds)
            origin = [x + bounds[0], y + bounds[1]]
            pivot = {'x': definition['pivotSource'][0] - origin[0], 'y': definition['pivotSource'][1] - origin[1]}
            if not 0 <= pivot['x'] < piece.width or not 0 <= pivot['y'] < piece.height:
                raise ValueError(f'Pivot outside exported part: {ident}')
            rgba = np.asarray(piece)
            visible = rgba[:, :, 3] > 0
            native = source_pixels[origin[1]:origin[1]+piece.height, origin[0]:origin[0]+piece.width]
            if not np.array_equal(rgba[:, :, :3][visible], native[:, :, :3][visible]):
                raise ValueError(f'Artwork RGB was changed: {ident}')
            if np.count_nonzero(rgba[:, :, 3] > 64) < 400:
                raise ValueError(f'Empty mount part: {ident}')
            path = PUBLIC / variant_id / 'mount-parts' / f'{role}.png'
            buffer = io.BytesIO()
            piece.save(buffer, format='PNG')
            binary = buffer.getvalue()
            publish(path, binary, check)
            record = {
                'id': ident, 'variantId': variant_id, 'role': role, 'kind': definition['kind'], 'name': definition['name'],
                'src': '/' + path.relative_to(ROOT / 'public').as_posix(), 'width': piece.width, 'height': piece.height,
                'pivot': pivot, 'pivotKind': definition['pivotKind'], 'artStatus': layouts['artStatus'],
                'fidelityNote': definition.get('fidelityNote', mount['fidelityNote']),
            }
            parts.append(record)
            proof.append({**record,
                'sourcePath': str(source.relative_to(ROOT)), 'sourceSha256': source_record['sha256'],
                'referencePath': str(reference.relative_to(ROOT)), 'referenceSha256': source_record['sourceSha256'],
                'referenceId': inventory[source_record['sourceFilename']]['reference_id'],
                'cropRect': definition['rect'], 'polygon': definition.get('polygon'),
                'excludePolygons': definition.get('excludePolygons', []),
                'trimBoundsWithinCrop': list(bounds), 'sourceOrigin': origin,
                'pivotSource': definition['pivotSource'], 'keepDisconnected': definition.get('keepDisconnected', False),
                'sha256': hashlib.sha256(binary).hexdigest(), 'bytes': len(binary),
                'visiblePixelsAlphaAbove64': int(np.count_nonzero(rgba[:, :, 3] > 64)),
                'fullyTransparentPixels': int(np.count_nonzero(rgba[:, :, 3] == 0)),
                'retainedRgbPixelsEqualSource': True,
            })
    runtime = {'schemaVersion': 1, 'playableMountedRig': False, 'parts': parts}
    counts = {kind: sum(item['kind'] == kind for item in parts) for kind in ['complete-study', 'body', 'equipment']}
    manifest = {
        'schemaVersion': 1, 'artStatus': layouts['artStatus'], 'playableMountedRig': False,
        'registrationStatus': layouts['registrationStatus'], 'layoutSha256': digest(PROD / 'parts-layouts.json'),
        'pipeline': 'scripts/build-user-variants-20261205.py: clean + crop; no painting or resampling',
        'alphaProcessing': {'cutoffBelow': layouts['alphaCutoff'], 'opaqueAbove': 240, 'connectedComponentThreshold': 100,
                            'edgeDilationPixels': 2, 'rgbRetainedUnchanged': True},
        'counts': {'totalPng': len(parts), **counts}, 'notes': layouts['notes'], 'parts': proof,
    }
    publish(RUNTIME, encoded(runtime), check)
    publish(MANIFEST, encoded(manifest), check)
    return {'checked': check, 'counts': manifest['counts'], 'nativeSourceHashesVerified': len(layouts['mounts']),
            'retainedRgbPixelsEqualSource': True, 'artStatus': layouts['artStatus'], 'playableMountedRig': False}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    print(json.dumps(export(parser.parse_args().check), ensure_ascii=False))
