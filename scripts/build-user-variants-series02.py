#!/usr/bin/env python3
"""Export series02 kits and merge their records without rebuilding earlier art.

Artwork is generated elsewhere. This imports the project's existing deterministic
sprite extractor for reviewed layouts; its original destructive aggregate is never
called. Native standalone masks are measured/read and registered without changing
their pixels. All records from other series retain their identities and order.
"""
from __future__ import annotations

import argparse
import copy
import fcntl
import hashlib
import importlib.util
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PROD = ROOT / 'production/user-variants-series02'
PUBLIC = ROOT / 'public/assets/user-variants'
CATALOGUE = ROOT / 'app/game/data/userHunterVariants.json'
ARSENAL = ROOT / 'app/game/data/producedArsenal.json'
PREFIX = 'series02-'
WEAPON_PREFIX = 'user-series02-'
SAFE_ID = re.compile(r'^[a-z0-9][a-z0-9-]*$')

spec = importlib.util.spec_from_file_location('user_variant_export', ROOT / 'scripts/build-user-variants-20261205.py')
legacy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(legacy)
legacy.ROOT, legacy.PROD, legacy.PUBLIC = ROOT, PROD, PUBLIC
arsenal_spec = importlib.util.spec_from_file_location('user_variant_arsenal_sources', ROOT / 'scripts/build-produced-arsenal-manifest.py')
arsenal_sources = importlib.util.module_from_spec(arsenal_spec)
arsenal_spec.loader.exec_module(arsenal_sources)
# A short shoulder cloth is a separate foreground piece; a rear cape must not
# become an opaque shirt over exposed skin. Keep this additive mapping local to
# the series02 importer rather than rerunning or changing older exports.
legacy.BONES['neck-wrap'] = 'torso'
legacy.Z['neck-wrap'] = 66
legacy.TARGETS['neck-wrap'] = (.16, .15, .68, .18)
legacy.BONES['chest-accent'] = 'torso'
legacy.Z['chest-accent'] = 45
legacy.TARGETS['chest-accent'] = (.30, .19, .40, .15)
legacy.BONES['cables'] = 'torso'
legacy.Z['cables'] = 45
legacy.TARGETS['cables'] = (.30, .30, .40, .25)
legacy.BONES['upper-arm-armor-back'] = 'armBackUpper'
legacy.BONES['upper-arm-armor-front'] = 'armFrontUpper'
legacy.Z['upper-arm-armor-back'] = legacy.Z['upper-arm-armor-front'] = 43
legacy.TARGETS['upper-arm-armor-back'] = (.12, .24, .20, .14)
legacy.TARGETS['upper-arm-armor-front'] = (.68, .24, .20, .14)


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def record_digest(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def write(path, value):
    """Publish complete JSON, including when another layout finishes concurrently."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, prefix=path.name + '.', suffix='.tmp', delete=False) as handle:
        temporary = Path(handle.name)
        json.dump(value, handle, ensure_ascii=False, indent=2)
        handle.write('\n')
    try:
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


legacy.write_json = write


def safe_asset(src):
    if not isinstance(src, str) or not re.fullmatch(r'/assets/user-variants/(?:[a-z0-9-]+/)*[a-z0-9-]+\.(?:png|webp|jpg|jpeg)', src):
        raise ValueError(f'Unsafe variant source: {src!r}')
    path = (ROOT / 'public' / src.lstrip('/')).resolve()
    if not path.is_relative_to(PUBLIC.resolve()) or not path.is_file():
        raise ValueError(f'Variant source is not installed: {src}')
    return path


def production_source(relative):
    source = (PROD / relative).resolve()
    if not source.is_relative_to(PROD.resolve()) or not source.is_file():
        raise ValueError(f'Production source is unavailable: {relative}')
    return source


def inventory_subjects():
    inventory = load(PROD / 'reference-inventory.json')
    found = {}
    for reference in inventory['references']:
        if not reference['reference_id'].startswith(PREFIX):
            raise ValueError('Series02 reference IDs must be namespaced to preserve older source files')
        for subject in reference.get('subjects', []):
            ident = subject['id']
            if not isinstance(ident, str) or not ident.startswith(PREFIX) or not SAFE_ID.fullmatch(ident) or ident in found:
                raise ValueError(f'Invalid or repeated series02 subject: {ident}')
            found[ident] = (subject, reference)
    return inventory, found


def validate_layout(subject, reference, layout):
    ident = subject['id']
    if layout.get('id', ident) != ident:
        raise ValueError(f'Layout identity differs from its subject: {ident}')
    source = production_source('source/' + reference['filename'])
    if reference.get('sha256') and digest(source) != reference['sha256']:
        raise ValueError(f'Original reference bytes changed: {ident}')
    available_families = {entry['binding']['id'] for entry in load(ARSENAL)['entries'] if entry['binding']['kind'] == 'weapon'}
    for weapon in layout.get('weapons', []):
        family = weapon['type']
        if family not in available_families:
            raise ValueError(f'{ident}: weapon family {family!r} has no existing arsenal binding')
        # The supplied blue-horned portrait shows only the cut-off portion of a
        # firearm. A completed gun would be invented; do not silently equip it.
        if ident == 'series02-blue-horns' and family in {
            'rifle', 'energy-rifle', 'spear-gun', 'wrist-cannon', 'plasma-caster', 'grappling-hook',
        }:
            raise ValueError('series02-blue-horns: source firearm is cropped; no complete firearm may be registered')


def build_one(subject, reference, layout):
    validate_layout(subject, reference, layout)
    # Keep a failed optional-source check from publishing a half-compiled record.
    # build_one's only metadata write is its compiled result, which this wrapper
    # publishes once the series-specific checks and optional study are complete.
    previous_write = legacy.write_json
    legacy.write_json = lambda path, value: None
    try:
        result = legacy.build_one(subject, reference, layout)
    finally:
        legacy.write_json = previous_write
    result['verification']['series'] = 'series02'
    result['verification']['sourceReferenceSha256'] = digest(PROD / 'source' / reference['filename'])
    result['verification']['layoutSha256'] = digest(PROD / 'layouts' / (subject['id'] + '.json'))
    if layout.get('bodyFile'):
        source = production_source(layout['bodyFile'])
        result['verification']['sourceBodyOverride'] = {'path': str(source.relative_to(ROOT)), 'sha256': digest(source)}
    mount = layout.get('mountStudy')
    if mount:
        if not isinstance(mount, dict) or not mount.get('name') or not mount.get('fidelityNote'):
            raise ValueError(f"{subject['id']}: mount study needs a name and a fidelity note")
        if mount.get('src'):
            path = safe_asset(mount['src'])
        else:
            source = production_source(mount['sourceFile'])
            suffix = '.png' if mount.get('crop') else source.suffix.lower()
            path = PUBLIC / subject['id'] / ('mount-study' + suffix)
            if mount.get('crop'):
                image = legacy.clean(legacy.Image.open(source), mount.get('alphaCutoff', layout.get('alphaCutoff', 16)))
                piece, bounds = legacy.crop(image, mount['crop'], primary=not mount.get('keepDisconnected', True), polygon=mount.get('polygon'))
                piece.crop(bounds).save(path)
            else:
                shutil.copyfile(source, path)
            result['verification']['mountSource'] = {'path': str(source.relative_to(ROOT)), 'sha256': digest(source)}
        result['variant']['mountStudy'] = {'name': mount['name'], 'src': '/' + path.relative_to(ROOT / 'public').as_posix(),
                                         'fidelityNote': mount['fidelityNote']}
        result['verification']['assets'].append(legacy.asset_record(path))
    write(PROD / 'compiled' / (subject['id'] + '.json'), result)
    return result


def signatures(rows):
    return [{'id': row['id'], 'sha256': record_digest(row)} for row in rows]


def foreign_sections(catalogue, arsenal):
    return {
        'variants': [row for row in catalogue['variants'] if not row['id'].startswith(PREFIX)],
        'parts': [row for row in catalogue['parts'] if not row['variantId'].startswith(PREFIX)],
        'accessoryCollections': [row for row in catalogue.get('accessoryCollections', []) if not row['id'].startswith(PREFIX)],
        'arsenalAssets': [row for row in arsenal['assets'] if not row['id'].startswith(WEAPON_PREFIX)],
        'arsenalEntries': [row for row in arsenal['entries'] if not row['id'].startswith(WEAPON_PREFIX)],
    }


def baseline_for(catalogue, arsenal, checking):
    path = PROD / 'baseline-retention.json'
    if path.exists():
        return load(path)
    if checking:
        raise ValueError('No immutable retention baseline exists; run the first aggregation before --check')
    head = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()
    baseline = {'schemaVersion': 1, 'baseCommit': head,
                'method': 'Ordered IDs and SHA-256 of recursively key-sorted JSON records; immutable after first aggregation',
                'sections': {name: signatures(rows) for name, rows in foreign_sections(catalogue, arsenal).items()}}
    write(path, baseline)
    return baseline


def verify_retention(baseline, catalogue, arsenal):
    sections = foreign_sections(catalogue, arsenal)
    result = {}
    for name, expected in baseline['sections'].items():
        ids = {row['id'] for row in expected}
        observed = signatures([row for row in sections[name] if row['id'] in ids])
        if observed != expected:
            raise ValueError(f'Existing {name} lost an identity, value or order compared with the retention baseline')
        result[name] = {'preserved': len(expected), 'status': 'PASS'}
    return result


def upsert(existing, incoming, remove_managed=lambda row: False):
    by_id = {}
    for row in incoming:
        if row['id'] in by_id:
            raise ValueError(f"Incoming identity repeated: {row['id']}")
        by_id[row['id']] = row
    result, seen = [], set()
    for row in existing:
        ident = row['id']
        if ident in seen:
            raise ValueError(f'Existing identity repeated: {ident}')
        seen.add(ident)
        if ident in by_id:
            result.append(by_id[ident])
        elif not remove_managed(row):
            result.append(row)
    result.extend(row for row in incoming if row['id'] not in seen)
    return result


def standalone_masks():
    manifest_path = PROD / 'masks/manifest.json'
    if not manifest_path.exists():
        return [], [], [], {'status': 'awaiting-manifest', 'count': 0}
    manifest = load(manifest_path)
    collection, parts = manifest['collection'], manifest['parts']
    if collection['id'] != 'series02-masks' or collection.get('artStatus') != 'generated-unvalidated':
        raise ValueError('The standalone masks must belong to the series02-masks collection')
    safe_asset(collection['referenceSrc'])
    recorded = {row['path']: row for row in manifest.get('assets', [])}
    records = []
    for part in parts:
        if not part['id'].startswith(PREFIX + 'mask-') or part['variantId'] != collection['id'] \
                or part['slot'] != 'mask' or part['bone'] != 'head' or part['removable'] is not True:
            raise ValueError(f"Invalid standalone mask registration: {part.get('id')}")
        path = safe_asset(part['src'])
        record = legacy.asset_record(path)
        declared = recorded.get(record['path'])
        if not declared or declared.get('sha256') != record['sha256']:
            raise ValueError(f"Native mask has changed since its generation manifest: {part['id']}")
        if not record['visiblePixels'] or not record['transparentPixels']:
            raise ValueError(f"Standalone mask lacks a visible transparent silhouette: {part['id']}")
        geometry = part['placement']
        if not all(isinstance(geometry.get(key), (int, float)) and math.isfinite(geometry[key]) for key in ['x', 'y', 'width', 'height']) \
                or geometry['width'] <= 0 or geometry['height'] <= 0 or geometry['x'] < -256 or geometry['y'] < -384 \
                or geometry['x'] + geometry['width'] > 512 or geometry['y'] + geometry['height'] > 768:
            raise ValueError(f"Invalid standalone mask geometry: {part['id']}")
        if abs(geometry['width'] / record['width'] - geometry['height'] / record['height']) > 1e-6:
            raise ValueError(f"Standalone mask registration must use a uniform scale: {part['id']}")
        records.append({'id': part['id'], **record})
    return [collection], parts, records, {'status': 'generated-unvalidated', 'count': len(parts),
                                        'missing': manifest.get('missing', []),
                                        'manifestSha256': digest(manifest_path), 'nativePixelsRewritten': False}


def standalone_equipment():
    """Admit real equipment handoffs without adding incomplete body variants."""
    compiled = []
    identities = set()
    for path in sorted((PROD / 'accessory-compiled').glob('*.json')):
        item = arsenal_sources.validate_accessory_compiled(load(path), path, ROOT)
        ident = item['collection']['id']
        if not ident.startswith(PREFIX) or ident == 'series02-masks' or ident in identities:
            raise ValueError(f'Invalid or repeated series02 standalone equipment identity: {ident}')
        identities.add(ident)
        compiled.append(item)
    return compiled, {'status': 'generated-unvalidated' if compiled else 'none-installed',
                      'collectionCount': len(compiled),
                      'partCount': sum(len(item['parts']) for item in compiled),
                      'weaponModels': sum(len(item['weapons']) for item in compiled),
                      'collections': [item['collection']['id'] for item in compiled],
                      'nativePixelsRewritten': False}


def aggregate(check=False):
    lock_name = 'yautja-series02-' + hashlib.sha256(str(ROOT).encode()).hexdigest()[:16] + '.lock'
    with open(Path(tempfile.gettempdir()) / lock_name, 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        inventory, subjects = inventory_subjects()
        before_catalogue, before_arsenal = load(CATALOGUE), load(ARSENAL)
        catalogue_sha, arsenal_sha = digest(CATALOGUE), digest(ARSENAL)
        baseline = baseline_for(before_catalogue, before_arsenal, check)
        verify_retention(baseline, before_catalogue, before_arsenal)
        compiled = []
        # Source inventory order is stable, unlike directory arrival order during generation.
        for ident in subjects:
            path = PROD / 'compiled' / (ident + '.json')
            if not path.exists():
                continue
            item = load(path)
            if item['variant']['id'] != ident:
                raise ValueError(f'Compiled identity does not match {path.name}')
            if item['verification']['sourceKitSha256'] != digest(PROD / 'generated' / (ident + '-kit.png')):
                raise ValueError(f'{ident}: compiled data predates its current generated kit')
            if item['verification'].get('layoutSha256') != digest(PROD / 'layouts' / (ident + '.json')):
                raise ValueError(f'{ident}: compiled data predates its current reviewed layout')
            reference = subjects[ident][1]
            if item['verification'].get('sourceReferenceSha256') != digest(PROD / 'source' / reference['filename']):
                raise ValueError(f'{ident}: original reference changed after compilation')
            for source, expected_sha in item['verification'].get('equipmentSources', {}).items():
                if digest(production_source(source)) != expected_sha:
                    raise ValueError(f'{ident}: an equipment source changed after compilation')
            body_source = item['verification'].get('sourceBodyOverride')
            if body_source and digest(ROOT / body_source['path']) != body_source['sha256']:
                raise ValueError(f'{ident}: the body underlayer changed after compilation')
            for record in item['verification']['assets']:
                if digest(ROOT / record['path']) != record['sha256']:
                    raise ValueError(f"Exported component changed after compilation: {record['path']}")
            compiled.append(item)
        collections, masks, mask_records, mask_status = standalone_masks()
        equipment, equipment_status = standalone_equipment()
        equipment_ids = {item['collection']['id'] for item in equipment}
        # A missing production file is not an instruction to erase an installed
        # collection. Stale parts/weapons within present owners are removed below.
        previous_equipment_ids = {item['id'] for item in before_catalogue.get('accessoryCollections', [])
                                  if item['id'].startswith(PREFIX) and 'weaponEntryIds' in item}
        if previous_equipment_ids - equipment_ids:
            raise ValueError('Missing compiled standalone equipment sources: ' + ', '.join(sorted(previous_equipment_ids - equipment_ids)))
        collections += [item['collection'] for item in equipment]
        variants = [item['variant'] for item in compiled]
        if {item['id'] for item in collections} & {item['id'] for item in before_catalogue['variants'] + variants}:
            raise ValueError('A standalone equipment collection cannot become a playable body variant')
        managed_owners = {item['id'] for item in variants} | {item['id'] for item in collections}
        catalogue, arsenal = copy.deepcopy(before_catalogue), copy.deepcopy(before_arsenal)
        catalogue['variants'] = upsert(catalogue['variants'], variants)
        catalogue['parts'] = upsert(catalogue['parts'], [part for item in compiled for part in item['parts']] + masks
                                    + [part for item in equipment for part in item['parts']],
                                    lambda row: row['variantId'] in managed_owners)
        if collections or 'accessoryCollections' in catalogue:
            catalogue['accessoryCollections'] = upsert(catalogue.get('accessoryCollections', []), collections)
        weapon_prefixes = tuple('user-' + owner['id'] + '-weapon-' for owner in variants + collections)
        for field, incoming in [('assets', 'weaponAssets'), ('entries', 'weapons')]:
            arsenal[field] = upsert(arsenal[field], [row for item in compiled + equipment for row in item[incoming]],
                                    lambda row: bool(weapon_prefixes) and row['id'].startswith(weapon_prefixes))
        retention = verify_retention(baseline, catalogue, arsenal)
        if foreign_sections(before_catalogue, before_arsenal) != foreign_sections(catalogue, arsenal):
            raise ValueError('Aggregation changed a record outside series02')
        missing = [ident for ident in subjects if not any(item['variant']['id'] == ident for item in compiled)]
        report = {'schemaVersion': 1, 'series': 'series02', 'sourceReferenceCount': inventory.get('reference_count'),
                  'expectedCharacters': len(subjects), 'installedCharacters': len(variants), 'pendingCharacters': missing,
                  'bodyParts': sum(item['verification']['bodyPartCount'] for item in compiled),
                  'gearParts': sum(item['verification']['gearCount'] for item in compiled),
                  'weaponModels': sum(len(item['weapons']) for item in compiled + equipment), 'standaloneMasks': mask_status,
                  'standaloneEquipment': equipment_status,
                  'mountStudies': sum(bool(item.get('mountStudy')) for item in variants), 'retention': retention,
                  'variants': [item['verification'] for item in compiled], 'maskAssets': mask_records,
                  'equipmentCollections': [item['verification'] for item in equipment],
                  'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1',
                  'runtimeGameplayTestedByThisScript': False}
        if check:
            if catalogue != before_catalogue or arsenal != before_arsenal:
                raise ValueError('Current game catalogues differ from the deterministic series02 aggregation')
        else:
            if digest(CATALOGUE) != catalogue_sha or digest(ARSENAL) != arsenal_sha:
                raise ValueError('A game catalogue changed concurrently; re-read it before aggregating')
            write(CATALOGUE, catalogue)
            write(ARSENAL, arsenal)
            write(PROD / 'verification.json', report)
        return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', action='append', help='Build only this subject; repeat or comma-separate for several')
    parser.add_argument('--aggregate-only', action='store_true', help='Merge already compiled layouts and installed standalone masks')
    parser.add_argument('--no-aggregate', action='store_true', help='Export selected layouts only; leave game catalogues untouched')
    parser.add_argument('--check', action='store_true', help='Read-only aggregation/retention/native-file verification')
    parser.add_argument('--detect', action='store_true', help='Record connected-component bounds as layout aids without exporting')
    args = parser.parse_args()
    if args.check and (args.only or args.no_aggregate or args.detect):
        parser.error('--check is a read-only aggregate and cannot select or export layouts')
    inventory, subjects = inventory_subjects()
    selected = {ident for selection in args.only or [] for ident in selection.split(',')}
    unknown = selected - set(subjects)
    if unknown:
        parser.error('Unknown series02 subjects: ' + ', '.join(sorted(unknown)))
    if args.detect:
        bounds = {path.stem: legacy.components(legacy.clean(legacy.Image.open(path)))
                  for path in sorted((PROD / 'generated').glob('*-kit.png')) if not selected or path.stem[:-4] in selected}
        write(PROD / 'component-bounds.json', bounds)
        print(json.dumps({'detectedKits': len(bounds), 'output': str((PROD / 'component-bounds.json').relative_to(ROOT))}))
        return
    built = []
    if not args.aggregate_only and not args.check:
        for ident, (subject, reference) in subjects.items():
            if selected and ident not in selected:
                continue
            layout_path = PROD / 'layouts' / (ident + '.json')
            if not layout_path.exists():
                if selected:
                    raise ValueError(f'No reviewed layout for explicitly selected subject: {ident}')
                continue
            build_one(subject, reference, load(layout_path))
            built.append(ident)
    if args.no_aggregate:
        print(json.dumps({'built': built, 'cataloguesModified': False}, ensure_ascii=False))
        return
    report = aggregate(check=args.check)
    print(json.dumps({'built': built, 'checked': args.check, 'installedCharacters': report['installedCharacters'],
                      'pendingCharacters': report['pendingCharacters'], 'standaloneMasks': report['standaloneMasks'],
                      'standaloneEquipment': report['standaloneEquipment'],
                      'weaponModels': report['weaponModels'], 'retention': report['retention']}, ensure_ascii=False))


if __name__ == '__main__':
    main()
