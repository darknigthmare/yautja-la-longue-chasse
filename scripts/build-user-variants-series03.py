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

spec = importlib.util.spec_from_file_location('series03_existing_exporter', ROOT / 'scripts/build-user-variants-series02.py')
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)
legacy, arsenal_sources = shared.legacy, shared.arsenal_sources
load, digest, record_digest, write, upsert = shared.load, shared.digest, shared.record_digest, shared.write, shared.upsert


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
    if (not isinstance(defaults, list) or len(set(defaults)) != len(defaults) or set(defaults) != seen_ids
            or variant.get('fullBodySrc') != f'/assets/user-variants/{ident}/full.png'):
        raise ValueError(f'Incomplete series03 default assembly: {ident}')
    safe_asset(variant['fullBodySrc'])
    if variant.get('referenceSrc') != f'/assets/user-variants/{variant.get("referenceId")}.webp':
        raise ValueError(f'Invalid series03 public reference: {ident}')
    safe_asset(variant['referenceSrc'])
    arsenal_sources.validate_compiled_weapon_records(variant, item)


def build_one(subject, reference, layout):
    validate_layout(subject, reference, layout)
    configure_exporter()
    previous_write = legacy.write_json
    legacy.write_json = lambda path, value: None
    try:
        result = legacy.build_one(subject, reference, layout)
    finally:
        legacy.write_json = previous_write
    ident = subject['id']
    result['verification'].update(series=SERIES,
        sourceReferenceSha256=digest(production_source('source/' + reference['filename'])),
        layoutSha256=digest(PROD / 'layouts' / (ident + '.json')),
        inventorySubjectSha256=record_digest([subject, reference]))
    if layout.get('bodyFile'):
        source = production_source(layout['bodyFile'])
        result['verification']['sourceBodyOverride'] = {'path': str(source.relative_to(ROOT)), 'sha256': digest(source)}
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
