#!/usr/bin/env python3
"""Extrait des surfaces et tracés OpenStreetMap sans réseau, sans tuiles ni adresses."""
import argparse
from datetime import datetime
import hashlib
import json
import math
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

import osmium
import shapely as geom

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'app/game/spee/data'
RIVIERA = 'https://raw.githubusercontent.com/Project-OSRM/osrm-backend/c694f3e9cf8c389b7fe20fdc3740ca91aca91618/test/data/monaco.osm.pbf'
PBF_SHA = '36c0f0029ed838897322382611b67e8e5e7bcb07d5b17a25f3574dec54f1c23c'
# [longitude, latitude], fenêtre W/S/E/N, puis un point en mer par bassin découpé.
ZONES = [
    ('monaco', 'Monaco · Port Hercule', [7.422074, 43.735143],
     [7.412, 43.727, 7.432, 43.743], [[7.43, 43.7317], [7.431, 43.73805]]),
    ('cap-d-ail', 'Cap-d’Ail', [7.40568, 43.719089],
     [7.394, 43.716, 7.408, 43.728], [[7.401, 43.717]]),
    ('roquebrune', 'Roquebrune-Cap-Martin', [7.467312, 43.761756],
     [7.458, 43.753, 7.473, 43.764], [[7.463, 43.7566]]),
]
VALHALLA = 'https://raw.githubusercontent.com/valhalla/valhalla/266e7d5da262cba675e2170904cc20e8c14b9a5e/test/data/'
MARINA = '30f5aa5d983145aa05f0e135807aa55366612ba7fa1382e745ab6a1cbb23f2f0'
CATALOGUE = [
    (RIVIERA, PBF_SHA, ZONES),
    (VALHALLA + 'nyc.osm.pbf', 'fa53d4df3c721f1eee7cc541e0c169ea9acbc85a7e4c9cd02fe5e7f142bb4ca1', [
        ('new-york', 'New York · West Village', [-74.005463, 40.737308],
         [-74.0135, 40.7331, -73.9997, 40.7396], [[-74.01202, 40.737208]])]),
    (VALHALLA + 'bayfront_singapore.osm.pbf', MARINA, [
        ('singapore', 'Singapour · Marina Bay', [103.859796, 1.281625],
         [103.8568, 1.2806, 103.8612, 1.2909], [])]),
    (VALHALLA + 'liechtenstein-latest.osm.pbf', 'b8b6c7f2122bd46a65b1d1c669b47c20df4f784a501ace3221d5ea6053121ecc', [
        ('vaduz', 'Vaduz · Centre', [9.520317, 47.140129],
         [9.512, 47.13, 9.5298, 47.1432], [])]),
    (VALHALLA + 'baltimore.osm.pbf', 'cd68a7279cf160c10267b96eea42c4f7a6a9ba90593a70e780dd66e905e5e710', [
        ('baltimore', 'Baltimore · Fell’s Point', [-76.5886, 39.28384],
         [-76.6055, 39.2735, -76.5745, 39.2915], [[-76.5905978, 39.2789424], [-76.5981549, 39.2736902]])]),
]
WIDTHS = {'motorway': 9, 'primary': 8, 'secondary': 7, 'tertiary': 6,
          'service': 3.5, 'footway': 1.8, 'path': 1.4, 'steps': 1.5, 'cycleway': 2.5,
          'pedestrian': 4, 'track': 3, 'living_street': 4}
LIMITS = dict(buildings=3000, roads=5000, parks=300, water=300, coast=5000, trees=2000)


def rounded(value, digits):
    # Keep compact JSON byte-identical to the browser's JSON.stringify export.
    n = round(value, digits)
    return int(n) if n.is_integer() else n


def metres(value):
    match = re.fullmatch(r'([0-9]+(?:[.,][0-9]+)?)\s*(?:m)?', (value or '').strip())
    if match:
        n = float(match[1].replace(',', '.'))
        if 0 < n <= 1000:
            return rounded(n, 2)


def building(tags, polygon):
    height = metres(tags.get('height'))
    levels = metres(tags.get('building:levels'))
    if height:
        return {'height': height, 'heightSource': 'height'}
    if levels and levels <= 250:
        return {'height': rounded(levels * 3, 1), 'heightSource': 'levels'}
    # Footprint area is only a scale cue for fictional geometry.
    area = polygon.area * 111320**2 * math.cos(math.radians(polygon.centroid.y))
    return {'height': 3 if area < 40 else 6 if area < 100 else 10 if area < 240 else 15,
            'heightSource': 'estimate'}


def parts(shape, kind):
    if shape.is_empty:
        return
    if isinstance(shape, kind):
        yield shape
    elif hasattr(shape, 'geoms'):
        for item in shape.geoms:
            yield from parts(item, kind)


def ring(coords):
    return [list(point) for point in coords]


def polygons(target, key, polygon, bounds, attrs):
    clipped = geom.make_valid(polygon).intersection(bounds)
    for i, shape in enumerate(parts(geom.set_precision(clipped, 1e-7), geom.Polygon)):
        item = {'id': f'{key}.{i}', 'ring': ring(shape.exterior.coords), **attrs}
        if shape.interiors:
            item['holes'] = [ring(hole.coords) for hole in shape.interiors]
        target.append(item)


def category(tags):
    if tags.get('building') not in (None, 'no', 'construction', 'ruins') and tags.get('location') != 'underground':
        return 'buildings'
    if (tags.get('natural') == 'water' or tags.get('waterway') == 'riverbank'
            or tags.get('landuse') in ('reservoir', 'basin') or tags.get('leisure') == 'swimming_pool'):
        return 'water'
    if (tags.get('leisure') in ('park', 'garden', 'pitch', 'common', 'nature_reserve')
            or tags.get('landuse') in ('forest', 'meadow', 'grass', 'recreation_ground')
            or tags.get('natural') in ('wood', 'grassland', 'scrub')):
        return 'parks'


def road_style(tags):
    result = {}
    if tags.get('oneway') in ('yes', 'true', '1', '-1'):
        result['oneway'] = -1 if tags['oneway'] == '-1' else 1
    match = re.fullmatch(r'(\d{1,3})(?:\s*(mph|km/h|kph))?', tags.get('maxspeed', ''), re.I)
    if match:
        speed = round(int(match[1]) * (1.609344 if (match[2] or '').lower() == 'mph' else 1))
        if 5 <= speed <= 160:
            result['speedKmh'] = speed
    return result


def crossing(tags):
    kind, mark = tags.get('highway'), tags.get('crossing')
    if kind == 'stop':
        return 'stop'
    if kind == 'traffic_signals' and not mark:
        return 'signal'
    if kind == 'traffic_signals' or mark == 'traffic_signals' or tags.get('crossing:signals') == 'yes':
        return 'lights'
    if kind == 'crossing' and mark not in ('no', 'unmarked') and tags.get('crossing:markings') != 'no':
        return 'marked'


def point_key(point):
    return tuple(round(v, 7) for v in point)


def apply_marks(road, marks):
    refs = [[j, mark] for j, p in enumerate(road['line']) if (mark := marks.get(point_key(p)))]
    if refs:
        road['crossings'] = refs


def restricted_building(tags):
    return tags.get('access') not in (None, 'yes', 'public') or tags.get('building') in (
        'private', 'apartments', 'house', 'residential', 'detached', 'semidetached_house', 'terrace',
        'bungalow', 'dormitory', 'military', 'prison', 'barracks', 'garage', 'garages', 'hut', 'cabin',
        'farm', 'farmhouse')


def traffic_layers(folder, dest):
    """Use only the original, version-pinned road sources for the five game surveys."""
    result = {'attribution': '© OpenStreetMap contributors', 'licence': 'ODbL-1.0', 'districts': {}, 'closed': {}}
    for url, digest, zones in CATALOGUE:
        source = folder / Path(url).name
        if hashlib.sha256(source.read_bytes()).hexdigest() != digest:
            raise ValueError(f'Source modifiée · {source.name}')
        name = 'riviera' if digest == PBF_SHA else zones[0][0]
        district = json.loads((OUT / f'osm-{name}.json').read_text(encoding='utf-8'))
        if district['sourceSha256'] != digest:
            raise ValueError(f'Extrait modifié · {name}')
        marks, ways = {}, {}
        closed, doors = set(), set()
        for obj in osmium.FileProcessor(str(source)).with_locations():
            if obj.is_node() and obj.tags.get('entrance'):
                doors.add(point_key((obj.location.lon, obj.location.lat)))
            if (obj.is_way() or obj.is_relation()) and restricted_building(obj.tags):
                closed.add(('w' if obj.is_way() else 'r') + str(obj.id))
            if obj.is_node() and (mark := crossing(obj.tags)):
                marks[obj.id] = mark
            if obj.is_way() and 'highway' in obj.tags:
                # Match shared node references first. Rounding is used only
                # to relocate a tagged vertex after clipping the same way.
                ways[f'w{obj.id}'] = (road_style(obj.tags), {
                    point_key((n.lon, n.lat)): marks[n.ref] for n in obj.nodes
                    if n.ref in marks and n.location.valid()})
        controls = {}
        for road in district['roads']:
            style, at = ways.get(road['id'].split('.')[0], ({}, {}))
            row = {'line': road['line'], **style}
            apply_marks(row, at)
            del row['line']
            if row:
                controls[road['id']] = row
        result['districts'][name] = controls
        # The historical extracts retain no tagged public door. Exclude all
        # mapped entrances and restricted footprints from fictional entry.
        # Store only indices into the fixed survey, never the reason or a door.
        west, south, east, north = district['bounds']
        result['closed'][name] = [
            i for i, b in enumerate(district['buildings'])
            if b['id'].split('.')[0] in closed or any(
                point_key((x, y)) in doors or not (west < x < east and south < y < north) for x, y in b['ring'])]
        print(name, len(controls), 'voies,', sum(len(row.get('crossings', [])) for row in controls.values()), 'repères')
    dest.mkdir(parents=True, exist_ok=True)
    (dest / 'osm-traffic.json').write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


def read_features(source, rect):
    layers = {key: [] for key in LIMITS}
    coast = []
    marks, doors = {}, {}
    for obj in osmium.FileProcessor(str(source)).with_areas():
        tags = obj.tags
        if obj.is_node():
            if mark := crossing(tags):
                marks[obj.id] = mark
            if tags.get('entrance'):
                doors[point_key((obj.location.lon, obj.location.lat))] = (
                    tags.get('entrance') in ('main', 'yes') and tags.get('access') in ('yes', 'public'))
            if tags.get('natural') == 'tree' and rect.covers(geom.Point(obj.location.lon, obj.location.lat)):
                layers['trees'].append([obj.location.lon, obj.location.lat])
        elif obj.is_way():
            shore = tags.get('natural') == 'coastline'
            road = tags.get('highway')
            if not shore and (not road or road in ('construction', 'proposed', 'services', 'rest_area') or
                              tags.get('tunnel') not in (None, 'no') or tags.get('area') == 'yes'):
                continue
            if len(obj.nodes) < 2:
                continue
            if any(not n.location.valid() for n in obj.nodes):
                raise ValueError(f'Voie incomplète w{obj.id}. Fournir ses nœuds, y compris hors cadre.')
            line = geom.LineString([(n.lon, n.lat) for n in obj.nodes])
            at = {point_key((n.lon, n.lat)): marks[n.ref] for n in obj.nodes if n.ref in marks}
            for i, segment in enumerate(parts(line.intersection(rect), geom.LineString)):
                if shore:
                    coast.append(segment)
                rounded = geom.set_precision(segment, 1e-7)
                if rounded.is_empty:
                    continue
                item = {'id': f'w{obj.id}.{i}', 'line': ring(rounded.coords)}
                if shore:
                    layers['coast'].append(item)
                else:
                    width = metres(tags.get('width'))
                    item.update(kind=road, width=width or WIDTHS.get(road, 5),
                                widthSource='width' if width else 'estimate')
                    item.update(road_style(tags))
                    apply_marks(item, at)
                    if tags.get('bridge') not in (None, 'no'):
                        item['bridge'] = True
                        ele = metres(tags.get('ele'))
                        clearance = metres(tags.get('bridge:clearance'))
                        if ele is not None and 0 <= ele <= 9000:
                            item['elevation'] = ele
                        if clearance and 0 < clearance <= 300:
                            item['clearance'] = clearance
                    layers['roads'].append(item)
        elif obj.is_area() and (layer := category(tags)):
            key = ('w' if obj.from_way() else 'r') + str(obj.orig_id())
            for i, outer in enumerate(obj.outer_rings()):
                poly = geom.Polygon([(n.lon, n.lat) for n in outer],
                                   [[(n.lon, n.lat) for n in h] for h in obj.inner_rings(outer)])
                if not poly.intersects(rect):
                    continue
                attrs = building(tags, poly) if layer == 'buildings' else {}
                start = len(layers[layer])
                polygons(layers[layer], f'{key}.{i}', poly, rect, attrs)
                if layer == 'buildings':
                    restricted = restricted_building(tags)
                    for item in layers[layer][start:]:
                        nodes = [doors.get(point_key(p)) for p in item['ring'][:-1]]
                        if restricted or not rect.covers(poly) or False in nodes and True not in nodes:
                            item['closed'] = True
                        elif True in nodes:
                            item['publicDoor'] = nodes.index(True)
    return layers, coast


def water_faces(target, rect, origin, lines, seeds, prefix, attrs):
    linework = geom.union_all([rect.exterior, *lines])
    faces, cuts, dangles, invalid = geom.polygonize_full(geom.get_parts(linework))
    if not (cuts.is_empty and dangles.is_empty and invalid.is_empty):
        raise ValueError('Rive ouverte ou incohérente. Élargir la source autour du cadre.')
    selected = set()
    for i, coords in enumerate(seeds):
        face = next((p for p in faces.geoms if p.contains(geom.Point(coords))), None)
        if face is None or face in selected or face.covers(origin):
            raise ValueError(f'Point en eau hors cadre, en double ou dans la zone de départ {coords}.')
        selected.add(face)
        polygons(target, f'{prefix}{i}', face, rect, attrs)


def marina_reservoir(source, target, rect, origin):
    # The pinned Singapore PBF cuts relation 95 outside the frame. Close its
    # shore segments only against the edges of this frame, never across a gap.
    refs = set()
    for obj in osmium.FileProcessor(str(source)):
        if obj.is_relation() and obj.id == 95 and obj.tags.get('natural') == 'water':
            refs = {m.ref for m in obj.members if m.type == 'w' and m.role == 'outer'}
    lines = []
    for obj in osmium.FileProcessor(str(source)).with_locations():
        if obj.is_way() and obj.id in refs:
            lines.append(geom.LineString([(n.lon, n.lat) for n in obj.nodes]).intersection(rect))
    water_faces(target, rect, origin, lines, [[103.8578437, 1.2855644], [103.8568546, 1.2818652]], 'r95.', {})


def extract(source, metadata, seeds):
    w, s, e, n = metadata['bounds']
    if not (-180 <= w < e <= 180 and -90 <= s < n <= 90):
        raise ValueError('Emprise invalide. Scinder les zones traversant l’antéméridien.')
    rect = geom.box(w, s, e, n)
    origin = geom.Point(metadata['origin'])
    if not rect.contains(origin):
        raise ValueError('L’origine doit être à l’intérieur de l’emprise.')
    layers, coast = read_features(source, rect)
    if bool(coast) != bool(seeds):
        raise ValueError('Si le littoral traverse l’emprise, indiquer --sea LON LAT par bassin maritime.')
    if coast:
        water_faces(layers['water'], rect, origin, coast, seeds, 'sea', {'kind': 'sea'})
    if metadata['sourceSha256'] == MARINA and metadata['bounds'] == [103.8568, 1.2806, 103.8612, 1.2909]:
        marina_reservoir(source, layers['water'], rect, origin)
    if not any(layers.values()):
        raise ValueError('Aucune donnée dans cette emprise.')
    for layer, maximum in LIMITS.items():
        if len(layers[layer]) > maximum:
            raise ValueError(f'{layer} dépasse {maximum} objets. Réduire le cadre.')
        if layer == 'trees':
            layers[layer].sort()
        else:
            layers[layer].sort(key=lambda obj: obj['id'])
    for item in layers['buildings'] + layers['water']:
        if geom.Polygon(item['ring'], item.get('holes')).covers(origin):
            raise ValueError(f'Origine bloquée par {item["id"]}.')
    return layers


def process_source(source, url, expected_digest, zones, exports, manifest, date=None):
    with source.open('rb') as stream:
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    if expected_digest and digest != expected_digest:
        raise ValueError(f'Le fichier {source.name} diffère de la révision documentée.')
    if not date:
        with osmium.io.Reader(str(source)) as reader:
            date = reader.header().get('osmosis_replication_timestamp')
    latest_edit = not date
    if latest_edit:
        last = max(obj.timestamp for obj in osmium.FileProcessor(str(source)))
        date = last.isoformat().replace('+00:00', 'Z')
    for key, name, origin, bounds, seeds in zones:
        file = 'osm.json' if key == 'monaco' else f'osm-{key}.json'
        meta = dict(id=key, name=name, file=file, origin=origin, bounds=bounds,
                    source='OpenStreetMap', attribution='© OpenStreetMap contributors', licence='ODbL-1.0',
                    licenceUrl='https://opendatacommons.org/licenses/odbl/1-0/',
                    attributionUrl='https://www.openstreetmap.org/copyright', date=date, url=url,
                    sourceSha256=digest, crs='OGC:CRS84')
        if latest_edit:
            meta['dateBasis'] = 'latest-edit'
        layers = extract(source, meta, seeds)
        if expected_digest:
            # Keep the byte-identical catalogue. Controls for the pinned
            # surveys live in a separate layer generated by --traffic.
            for record in layers['roads']:
                for field in ('oneway', 'speedKmh', 'crossings'):
                    record.pop(field, None)
            for record in layers['buildings']:
                record.pop('closed', None)
                record.pop('publicDoor', None)
        counts = {k: len(v) for k, v in layers.items()}
        content = json.dumps({**meta, **layers}, ensure_ascii=False, allow_nan=False, separators=(',', ':')) + '\n'
        exports[file] = content.encode()
        manifest.append({**meta, 'counts': counts, 'sha256': hashlib.sha256(exports[file]).hexdigest()})
        print(key, counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__, epilog=(
        'La zone utilise des degrés WGS84, longitude avant latitude. '
        'Voir docs/spee-livraison/osm.md pour les exemples et la licence ODbL.'))
    parser.add_argument('source', type=Path, help='Fichier local .osm ou .osm.pbf, ou dossier des PBF du catalogue')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--traffic', action='store_true', help='Produire les contrôles de voirie depuis les PBF locaux du catalogue.')
    mode.add_argument('--catalogue', action='store_true', help='Reproduire le catalogue complet à partir des PBF documentés.')
    mode.add_argument('--riviera', action='store_true', help='Reproduire uniquement les trois secteurs de la Côte d’Azur.')
    parser.add_argument('--id', help='Identifiant stable du secteur, par exemple mon-quartier')
    parser.add_argument('--name', help='Nom affiché')
    parser.add_argument('--origin', type=float, nargs=2, metavar=('LON', 'LAT'))
    parser.add_argument('--bbox', type=float, nargs=4, metavar=('W', 'S', 'E', 'N'))
    parser.add_argument('--sea', type=float, nargs=2, action='append', default=[], metavar=('LON', 'LAT'))
    parser.add_argument('--date', help='Date de l’extrait au format ISO 8601')
    parser.add_argument('--url', help='Page publique de provenance des données OSM')
    parser.add_argument('--out', type=Path, help='Par défaut, work/spee-osm/export ou app/game/spee/data avec --catalogue.')
    args = parser.parse_args()
    dest = args.out or (OUT if args.catalogue else ROOT / 'work/spee-osm/export')
    if args.traffic:
        traffic_layers(args.source, args.out or OUT)
        return
    if not args.catalogue and dest.resolve() == OUT.resolve():
        parser.error('Exporter dans un dossier de préparation pour préserver le manifeste embarqué.')
    exports, manifest = {}, []
    if args.catalogue or args.riviera:
        if any((args.id, args.name, args.origin, args.bbox, args.sea, args.date, args.url)):
            parser.error('Seule l’option --out accompagne --riviera ou --catalogue.')
        for url, digest, zones in (CATALOGUE if args.catalogue else CATALOGUE[:1]):
            source = args.source / Path(url).name if args.catalogue else args.source
            process_source(source, url, digest, zones, exports, manifest)
    else:
        if not all([args.id, args.name, args.origin, args.bbox, args.date, args.url]):
            parser.error('Préciser --id, --name, --origin, --bbox, --date, --url ou utiliser --riviera ou --catalogue.')
        if not re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*', args.id) or args.id == 'sources':
            parser.error('Identifiant attendu en minuscules ASCII, chiffres et tirets.')
        parsed = urlsplit(args.url)
        if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.query:
            parser.error('Indiquer une URL HTTPS publique sans clé ni jeton.')
        datetime.fromisoformat(args.date)
        zones = [(args.id, args.name, args.origin, args.bbox, args.sea)]
        process_source(args.source, args.url, None, zones, exports, manifest, args.date)
    dest.mkdir(parents=True, exist_ok=True)
    for file, data in exports.items():
        (dest / file).write_bytes(data)
    (dest / 'osm-sources.json').write_bytes((json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode())


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, RuntimeError, geom.errors.GEOSException) as error:
        sys.exit(f'Import OSM interrompu. {error}')
