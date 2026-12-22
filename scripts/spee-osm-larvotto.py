#!/usr/bin/env python3
"""Vérifie le PBF de Monaco et extrait les références du pont du Larvotto hors ligne."""
import argparse
import hashlib
import json
from pathlib import Path
import runpy

import osmium
from shapely import LineString

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'app/game/spee/data'
DECK = 92627405


def extract(source):
    meta = json.loads((OUT / 'osm-riviera-source.json').read_bytes())
    original = runpy.run_path(str(ROOT / 'scripts/spee-osm-import.py'))
    if (hashlib.sha256(source.read_bytes()).hexdigest() != original['PBF_SHA']
            or meta['sourceSha256'] != original['PBF_SHA'] or meta['url'] != original['RIVIERA']):
        raise ValueError('Le PBF ou sa référence ne correspond pas à la source de Monaco.')
    if hashlib.sha256((OUT / meta['file']).read_bytes()).hexdigest() != meta['sha256']:
        raise ValueError('Empreinte de la carte régionale incorrecte.')

    # Reuse the same WGS84 tangent plane as the Riviera path checks.
    region = runpy.run_path(str(ROOT / 'scripts/spee-osm-riviera-test.py'))
    roads = {road['id']: road for road in region['MAP']['roads']}
    lines = {key: LineString(list(map(region['local'], road['line']))) for key, road in roads.items()}
    axis = lines[f'w{DECK}.0']
    entries = {}
    for key, line in lines.items():
        if line.crosses(axis):
            point = axis.intersection(line)
            entries[int(key[1:].split('.')[0])] = {
                'id': key, 'alongM': round(axis.project(point), 3),
                'x': round(point.x, 3), 'z': round(point.y, 3),
            }

    # Keep only road attributes. No names of contributors or editing accounts.
    deck = {'id': f'w{DECK}.0', 'lengthM': round(axis.length, 3)}
    for way in osmium.FileProcessor(str(source)).with_locations():
        if not way.is_way() or (way.id != DECK and way.id not in entries):
            continue
        item = deck if way.id == DECK else entries[way.id]
        road = roads[item['id']]
        if road['line'] != [[node.lon, node.lat] for node in way.nodes]:
            raise ValueError(f"Géométrie régionale différente du PBF pour {item['id']}.")
        item.update(version=way.version, tags=dict(sorted(way.tags)),
                    widthM=road['width'], widthSource=road['widthSource'])
        if way.id == DECK:
            deck['nodes'] = [node.ref for node in way.nodes]
            deck['lineXZ'] = [[round(x, 3), round(z, 3)] for x, z in axis.coords]

    links = []
    for way in osmium.FileProcessor(str(source), osmium.osm.WAY):
        if way.id == DECK or 'highway' not in way.tags:
            continue
        common = set(deck['nodes']).intersection(node.ref for node in way.nodes)
        if way.id in entries and common:
            raise ValueError('Le croisement partage un nœud du pont.')
        for node in sorted(common):
            links.append({'node': node, 'way': way.id, 'tags': dict(sorted(way.tags)),
                          'inRegion': f'w{way.id}.0' in roads})
    if not all('tags' in item for item in entries.values()):
        raise ValueError('Voie absente du PBF.')
    return {
        'id': 'larvotto', 'region': meta['id'], 'regionSha256': meta['sha256'],
        **{key: meta[key] for key in ('source', 'date', 'url', 'sourceSha256', 'licence', 'licenceUrl',
                                      'attribution', 'attributionUrl', 'origin')},
        'deck': deck, 'crossings': sorted(entries.values(), key=lambda item: item['alongM']),
        'connections': links,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', nargs='?', type=Path, default=ROOT / 'work/spee-osm/monaco.osm.pbf')
    parser.add_argument('--out', type=Path, default=OUT / 'osm-larvotto-source.json')
    parser.add_argument('--check', action='store_true', help='Comparer le JSON sur disque sans le remplacer.')
    args = parser.parse_args()
    data = (json.dumps(extract(args.source), ensure_ascii=False, indent=2) + '\n').encode()
    if args.check:
        if data != args.out.read_bytes():
            parser.error('Le fichier de provenance diffère de la nouvelle extraction.')
    else:
        args.out.write_bytes(data)
    print(f'{args.out} · {len(data)} octets · {hashlib.sha256(data).hexdigest()}')


if __name__ == '__main__':
    main()
