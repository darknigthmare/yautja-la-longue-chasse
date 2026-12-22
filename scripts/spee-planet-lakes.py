#!/usr/bin/env python3
"""Build the SPEE inland water catalogue from pinned archives, using Python's standard library."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from urllib.request import urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'app/game/spee/data'
OUT = DATA / 'planetLakes.json'
OUTPUT_SHA = '95ec58ad9411ac36dc3e5841c6dab270d615d9c5518eb1f93190a3792242521f'
RAW = 'https://raw.githubusercontent.com/'
NE = RAW + 'nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/'
MONDIAL = RAW + 'ullenboom/mondial-database/22dfe550027f8882038ea2ec6f8e045acd7c76fd/'
SOURCES = {
    'ne_10m_lakes.geojson': (NE + 'ne_10m_lakes.geojson',
                             '2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9'),
    'ne_10m_land.geojson': (NE + 'ne_10m_land.geojson',
                            '1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416'),
    'mondial.xml': (MONDIAL + 'mondial.xml',
                    '2efdd5f79d52f4b025519071dcc0a522cad0900568c0dc764b48b385f9970226'),
    'mondial-readme.md': (MONDIAL + 'README.md',
                          '63d6d839a2df97cf6efa0cf2baddc9435902455ebba0354f0953a1b3109e55cf'),
    'smallwood.txt': (RAW + 'chapmanjacobd/wiki-welcome/45baa1750c34e0e6f43b9e2bd419a74daa7140fa/articles/Smallwood_Reservoir.txt',
                      'd44e186b7497e2f456b12e9d7c9eecb4160a6cab2032202169c42dbef251979c'),
}
CREDIT = """Lacs et réservoirs · Natural Earth 1:10M · Nathaniel V. Kelso, Tom Patterson, NACIS · Domaine public.
Niveaux historiques, sélection et rapprochement SPEE · Wolfgang May, MONDIAL, Université de Göttingen. https://www.dbis.informatik.uni-goettingen.de/Mondial/ · CC BY 3.0 https://creativecommons.org/licenses/by/3.0/
Cote de Smallwood · contributeurs de Wikipédia, Smallwood Reservoir. https://en.wikipedia.org/wiki/Smallwood_Reservoir"""

# Reviewed Natural Earth feature -> MONDIAL lake identifier. Matching only by
# similar names or nearest coordinates confuses adjacent and homonymous lakes.
LEVELS = {
    1159113545: 'Inarisee', 1159123301: 'Oulujaervi', 1159113295: 'Saimaa',
    1159113395: 'Paeijaenne', 1159123435: 'MjoesaSee', 1159116249: 'Siljan',
    1159122891: 'Maelarsee', 1159113235: 'Vaenersee', 1159114173: 'Vaetternsee',
    1159114155: 'LoughNeagh', 1159115833: 'LochNess', 1159114259: 'Bodensee',
    1159114143: 'Genfer_See', 1159116693: 'Lago_Maggiore', 1159116699: 'Gardasee',
    1159118119: 'Bolsena', 1159114609: 'Balaton', 1159115429: 'Skutarisee',
    1159118183: 'Prespasee', 1159116675: 'Ohridsee', 1159124965: 'RybinskReservoir',
    1159125013: 'KuybyshevReservoir', 1159123899: 'LowerKamaReservoir', 1159113095: 'Ladogasee',
    1159113251: 'Onegasee', 1159113563: 'Pskowsee', 1159114189: 'Taimyrsee',
    1159113127: 'Baikalsee', 1159113423: 'Chanka', 1159126747: 'DeadSea',
    1159114879: 'SeeGenezareth', 1159126829: 'Vansee', 1159115109: 'Sevan',
    1159126761: 'Urmia', 1729982865: 'NorthernAral', 1159126555: 'Aralsee',
    1159113111: 'Balchaschsee', 1159126655: 'Issyk-Kul', 1159126709: 'UwsNuur',
    1159113373: 'ChowsgolNuur', 1159113513: 'HulunNur', 1159126725: 'Qinghai',
    1159113637: 'NamCo', 1159114553: 'Manasarovar', 1159114537: 'Rakshastal',
    1159113359: 'Hongze', 1159113611: 'TaiHu', 1159114015: 'PoyangHu',
    1159115641: 'Biwa', 1159119059: 'Taal', 1159117069: 'LagunaDeBay',
    1159114361: 'Toba', 1159113439: 'TonleSap', 1159125929: 'Bhumibol',
    1159125943: 'Sirikit', 1159125095: 'Nassersee', 1159125571: 'Kossou',
    1159113219: 'Tschadsee', 1159126901: 'Assalsee', 1159126991: 'LakeAbbe',
    1159126967: 'Stefaniesee', 1159126669: 'Rudolfsee', 1159113265: 'Tanasee',
    1159113145: 'Albertsee', 1159113595: 'Rutanzige', 1159114279: 'Kiogasee',
    1159113191: 'Victoriasee', 1159113577: 'Kiwusee', 1159113185: 'Tanganjikasee',
    1159113405: 'Mwerusee', 1159113531: 'Bangweolosee', 1159114299: 'Rukwasee',
    1159127005: 'Ejassisee', 1159127021: 'Natronsee', 1159113163: 'Malawi',
    1159117255: 'MaiNdombe', 1159125323: 'Cabora-Bassa-See', 1159107149: 'Hazen',
    1159106925: 'Nettilling', 1159106721: 'GreatBearLake', 1159106729: 'Great_Slave_Lake',
    1159106863: 'Athabasca', 1159106747: 'Lake_Winnipeg', 1159106833: 'Lake_Nipigon',
    1159123939: 'Manicouagan', 1159106765: 'Lake_Ontario', 1159106757: 'Lake_Erie',
    1159113021: 'Lake_Huron', 1159113005: 'Lake_Michigan', 1159112991: 'Lake_Superior',
    1159106953: 'Champlain', 1159107675: 'Lake_Winnipesaukee', 1159106781: 'Lake_Okeechobee',
    1159126421: 'Great_Salt_Lake', 1159106907: 'Lake_Tahoe', 1159126491: 'PyramidLake',
    1159124813: 'Oroville', 1159123979: 'Lake_Powell', 1159123963: 'Lake_Mead',
    1159107251: 'Lago_de_Chapala', 1159124757: 'PresaMalpaso', 1159124581: 'PresaAngostura',
    1159107241: 'Lago_de_Izabal', 1159126465: 'Enriquillo', 1159106791: 'Nicaragua_See',
    1159107259: 'Managua', 1159113279: 'Titicaca', 1159126951: 'Poopo',
    1159113323: 'GeneralCarrera', 1159126805: 'LagunaMarChiquita', 1159126091: 'Eyre_See',
    1159127099: 'LakeTaupo', 1159127213: 'Wanaka', 1159126865: 'DeadSea',
    1159106739: 'Great_Slave_Lake', 1159113451: 'Pskowsee',
}

# Four exact copies, two enclosed fragments and four bays already represented
# by the larger polygons of Lake Superior and Lake Huron.
REDUNDANT = {
    1159110107, 1159110121, 1159110133, 1159122435,
    1159107185, 1159121323,
    1159113039, 1159113055, 1159113071, 1159113081,
}
# Two source labels describe neighbouring Italian lakes. Three other
# geometries have no source label. The coordinates match the indicated lake.
NAMES = {
    1159116693: 'lac Majeur', 1159118119: 'Bolsena',
    1159118183: 'Prespa', 1159116675: 'Ohrid', 1159107149: 'Hazen',
    1159106721: 'Grand lac de l’Ours', 1159106729: 'Grand lac des Esclaves',
}


def checked(data, digest, name):
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'Empreinte invalide pour {name}.')
    return data


def source(directory, name, fetch):
    path = directory / name
    url, digest = SOURCES[name]
    if path.exists() or not fetch:
        return checked(path.read_bytes(), digest, name)
    with urlopen(url, timeout=60) as response:
        data = checked(response.read(10_500_000), digest, name)
    directory.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return data


def encode(points):
    out = []
    x = y = 0
    for lon, lat in points:
        u, v = round(lon * 1e6), round(lat * 1e6)
        if out and x == u and y == v:
            continue
        if abs(u) > 180000000 or abs(v) > 90000000 or (out and abs(u - x) > 180000000):
            raise ValueError('Coordonnées hors domaine ou traversée de date inattendue.')
        out.extend((u - x, v - y))
        x, y = u, v
    if len(out) < 8 or out[:2] != [x, y]:
        raise ValueError('Anneau incomplet.')
    return out


def polygon(key, rings):
    # Split the triangular hole at its exact point of contact with the shore.
    # This preserves area and all original segments without adding coordinates.
    start = {1159112221: 11, 1159125163: 447}.get(key)
    if start is not None:
        ring, = rings
        if ring[start] != ring[start + 3]:
            raise ValueError('Jonction de rive introuvable.')
        rings = [ring[:start] + ring[start + 3:], ring[start:start + 4]]
    return [encode(ring) for ring in rings]


def generate(directory, fetch):
    archive = json.loads(source(directory, 'ne_10m_lakes.geojson', fetch))
    manifest = source(directory, 'mondial-readme.md', fetch)
    if b'creativecommons.org/licenses/by/3.0/' not in manifest:
        raise ValueError('Licence MONDIAL non reconnue.')
    mondial = ET.fromstring(source(directory, 'mondial.xml', fetch))
    levels = {lake.attrib['id'].removeprefix('lake-'): json.loads(lake.findtext('elevation'))
              for lake in mondial.findall('lake') if lake.findtext('elevation') is not None}
    smallwood = int(re.search(rb'Surface elevation (\d+) m', source(directory, 'smallwood.txt', fetch))[1])
    known = {key: levels[identifier] for key, identifier in LEVELS.items()}
    known[1159123999] = smallwood
    lakes = []
    for feature in archive['features']:
        tags, geom = feature['properties'], feature['geometry']
        key, kind = tags['ne_id'], tags['featurecla']
        if key in REDUNDANT:
            continue
        if kind not in ('Lake', 'Reservoir', 'Alkaline Lake') or geom['type'] not in ('Polygon', 'MultiPolygon'):
            raise ValueError(f'Objet inattendu {key}.')
        coords = geom['coordinates']
        pieces = coords if geom['type'] == 'MultiPolygon' else [coords]
        lakes.append({
            'id': f'ne{key}', 'name': NAMES.get(key, tags['name_fr'] or tags['name'] or ''),
            'level': known.get(key),
            'reservoir': kind == 'Reservoir', 'alkaline': kind == 'Alkaline Lake',
            'polygons': [polygon(key, rings) for rings in pieces],
        })

    # The Caspian is the only interior ring in the pinned 10M land layer.
    # Preserve all sixteen land polygons wholly contained by that ring.
    land = json.loads(source(directory, 'ne_10m_land.geojson', fetch))['features']
    islands = [(0, 35), (0, 58), (0, 59), (0, 60), (1, 512), (1, 513), (2, 591), (2, 592),
               (3, 1632), (4, 417), (4, 418), (7, 2054), (7, 2056), (7, 2060), (7, 2062), (7, 2064)]
    rings = [encode(land[0]['geometry']['coordinates'][4][1])]
    rings.extend(encode(land[i]['geometry']['coordinates'][j][0]) for i, j in islands)
    lakes.append({'id': 'ne10m-caspian', 'name': 'mer Caspienne', 'level': levels['KaspischesMeer'],
                  'reservoir': False, 'alkaline': False, 'polygons': [rings]})
    if len(lakes) != 1346 or len({lake['id'] for lake in lakes}) != 1346 or sum(
            lake['level'] is not None for lake in lakes) != 118:
        raise ValueError('Catalogue incomplet ou identifiant en double.')
    sources = [{'url': url, 'sha256': digest} for url, digest in SOURCES.values()]
    return {'version': 1, 'credit': CREDIT, 'sources': sources, 'crs': 'OGC:CRS84',
            'unit': '1e-6 degree', 'lakes': lakes}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dir', type=Path, default=ROOT / 'work/spee-lakes')
    parser.add_argument('--fetch', action='store_true', help='Télécharger les archives manquantes.')
    parser.add_argument('--check', action='store_true', help='Comparer sans remplacer le catalogue.')
    args = parser.parse_args()
    missing = [name for name in SOURCES if not (args.dir / name).is_file()]
    if args.check and missing and not args.fetch:
        # A fresh checkout contains the compact catalogue but not the archives.
        for name in SOURCES.keys() - set(missing):
            source(args.dir, name, False)
        data = checked(OUT.read_bytes(), OUTPUT_SHA, OUT.name)
        result = json.loads(data)
        print('Empreinte du catalogue vérifiée. Extraction non rejouée, archives absentes ·', ', '.join(missing))
    else:
        result = generate(args.dir, args.fetch)
        data = (json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
        checked(data, OUTPUT_SHA, OUT.name)
        if args.check:
            if data != OUT.read_bytes():
                parser.error('Catalogue distribué différent de la nouvelle extraction.')
            print('Archives vérifiées et catalogue reproduit à l’octet près.')
        else:
            OUT.write_bytes(data)
    lakes = result['lakes']
    parts = [polygon for lake in lakes for polygon in lake['polygons']]
    print(len(lakes), 'objets ·', len(parts), 'polygones ·', sum(len(p) - 1 for p in parts), 'trous')
    print(sum(l['level'] is not None for l in lakes), 'niveaux ·', sum(bool(l['name']) for l in lakes), 'noms')
    print(len(data), 'octets ·', hashlib.sha256(data).hexdigest())


if __name__ == '__main__':
    main()
