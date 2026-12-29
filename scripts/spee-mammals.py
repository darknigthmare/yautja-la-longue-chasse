#!/usr/bin/env python3
"""Aggregate potential game encounters from public GBIF grid summaries.

Run /usr/bin/python3 scripts/spee-mammals.py --cache /tmp/spee-occurrences
Requires curl and GDAL (MVT). Empty caches request two overview tiles,
occupied quadrants at zoom 1, and an independent count per taxon. Only CC0 human observations are included. No
individual observation, precise coordinate or observer name is collected.
The game ships this snapshot. Regenerating later can change counts as GBIF
indexes records. Zeroes do not mean absence. Ranges and habitat constraints
live in regionalWildlife.ts, independently from these sampling weights.
"""
import argparse
import hashlib
import json
import re
import subprocess
import time
from pathlib import Path
from urllib.parse import urlencode

from osgeo import ogr, gdal

gdal.UseExceptions()
ogr.UseExceptions()

TAXA = """
agouti 2437577 Dasyprocta leporina
antilocapre 2440902 Antilocapra americana
antilope 2441144 Aepyceros melampus
bison 2441176 Bison bison
blaireau 2433875 Meles meles
boeuf-musque 2441108 Ovibos moschatus
bouquetin 2441055 Capra ibex
capybara 5786666 Hydrochoerus hydrochaeris
castor 2439838 Castor canadensis
cerf-de-virginie 2440965 Odocoileus virginianus
chevreuil 5220126 Capreolus capreolus
elan 2440940 Alces alces
elephant 2435350 Loxodonta africana
gazelle 7261427 Eudorcas thomsonii
girafe 2441205 Giraffa camelopardalis
glouton 5219073 Gulo gulo
gnou 2441105 Connochaetes taurinus
guepard 2435270 Acinonyx jubatus
hippopotame 2441247 Hippopotamus amphibius
hyene 5218781 Crocuta crocuta
leopard 5219436 Panthera pardus
loup 5219173 Canis lupus
lycaon 5219317 Lycaon pictus
lynx 2435240 Lynx lynx
ocelot 2434982 Leopardus pardalis
ours-noir 2433407 Ursus americanus
pecari 2440995 Pecari tajacu
phacochere 2441212 Phacochoerus africanus
raton-laveur 5218786 Procyon lotor
renard-arctique 5219303 Vulpes lagopus
renard 5219243 Vulpes vulpes
renne 5220114 Rangifer tarandus
rhinoceros 2440880 Ceratotherium simum
sanglier 7705930 Sus scrofa
tapir 2440898 Tapirus terrestris
zebre 2440892 Equus quagga
grand-dos 2433433 Ursus arctos
buffle 2441034 Syncerus caffer
lionne 5219404 Panthera leo
nuit-ronde 5219426 Panthera onca
maki-catta 2436412 Lemur catta
maki-brun 9092265 Eulemur fulvus
kangourou-roux 5219963 Osphranter rufus
kangourou-gris 5219981 Macropus giganteus
wallaby-agile 5219975 Notamacropus agilis
dingo 5219214 Canis dingo
guanaco 5706328 Lama guanicoe
vigogne 5220192 Vicugna vicugna
chital 2440934 Axis axis
cerf-elaphe 2440958 Cervus elaphus
gazelle-dorcas 5220149 Gazella dorcas
springbok 2441064 Antidorcas marsupialis
bighorn 2441119 Ovis canadensis
cerf-sika 2440954 Cervus nippon
sambar 7261386 Rusa unicolor
elephant-asie 5219461 Elephas maximus
lapin 2436940 Oryctolagus cuniculus
marmotte 2437377 Marmota marmota
caracal 2435010 Caracal caracal
ombre-du-salar 2435099 Puma concolor
saiga 2441067 Saiga tatarica
cerf-marais 2440963 Blastocerus dichotomus
cerf-pampa 2440978 Ozotoceros bezoarticus
oryx 5220166 Oryx gazella
oryx-arabie 5220164 Oryx leucoryx
gaur 4262588 Bos gaurus
tahr 5220174 Hemitragus jemlahicus
koudou 5220183 Tragelaphus strepsiceros
bharal 2441008 Pseudois nayaur
tigresse-du-delta 5219416 Panthera tigris
nebulosa 2435079 Neofelis nebulosa
maki-roux 5786413 Eulemur rufifrons
dorcopsis 2440139 Dorcopsis muelleri
argali 2441122 Ovis ammon
mouflon 9542814 Ovis gmelini
orycterope 5218416 Orycteropus afer
dromadaire 9055455 Camelus dromedarius
lievre 7952072 Lepus europaeus
loup-criniere 2434450 Chrysocyon brachyurus
wapiti 4262380 Cervus canadensis
muntjac 2440943 Muntiacus muntjak
gazelle-mongole 2441147 Procapra gutturosa
mara 2437619 Dolichotis patagonum
cerf-mulet 2440974 Odocoileus hemionus
anoa 8085503 Bubalus depressicornis
sanglier-java 7985855 Sus verrucosus
kinkajou 2433573 Potos flavus
lievre-arctique 2436696 Lepus arcticus
lemming 5219840 Lemmus lemmus
"""
BASE = 'https://api.gbif.org'
FILTER = dict(license='CC0_1_0', year='1990,2025', occurrenceStatus='PRESENT',
              hasCoordinate='true', hasGeospatialIssue='false', basisOfRecord='HUMAN_OBSERVATION')
GRID = dict(srs='EPSG:4326', bin='square', squareSize=16)
SIZE = 4096 // GRID['squareSize']
ALPHABET = '0123456789bcdefghjkmnpqrstuvwxyz'


def fetch(cache, path, query, ext):
    url = BASE + path + '?' + urlencode(query)
    token = hashlib.sha256(url.encode()).hexdigest()
    f = cache / (token + '.' + ext)
    if f.exists():
        return f
    response = subprocess.run(
        ['curl', '--silent', '--show-error', '--compressed', '--max-time', '40',
         '--max-filesize', '8388608', '--retry', '3', '--write-out', '%{response_code}', url],
        stdout=subprocess.PIPE, check=True).stdout
    body, status = response[:-3], response[-3:]
    # Empty vector tiles can also surface as an explicit missing layer.
    # No other server error is an empty result. The indexed total is
    # independently verified after reading the two halves of the globe.
    if ext == 'mvt' and status == b'400' and body.strip() == b'Tile is missing the expected layer: occurrence':
        body, status = b'', b'204'
    if status not in (b'200', b'204') or (not body and ext != 'mvt'):
        raise ValueError(f'GBIF response {status!r} for {path}')
    if ext == 'json':
        assert 'count' in json.loads(body)
    elif body:
        assert b'occurrence' in body[:32]
    f.write_bytes(body)
    time.sleep(.35)
    return f


def hemisphere(cache, east, query, counts):
    path = f'/v2/map/occurrence/adhoc/0/{east}/0.mvt'
    tile = fetch(cache, path, {**GRID, **query}, 'mvt')
    if not tile.stat().st_size:
        return
    source = ogr.Open(str(tile))
    layer = source.GetLayerByName('occurrence')
    for obs in layer:
        x0, x1, y0, y1 = obs.GetGeometryRef().GetEnvelope()
        n = GRID['squareSize']
        if x1 - x0 != n or y1 - y0 != n or x0 % n or y0 % n:
            raise ValueError('Unexpected GBIF grid geometry')
        # GDAL has already reflected the MVT y-coordinate. Address rows
        # from 90° S and columns eastwards from the antimeridian.
        col, row = int(x0 // n), int(y0 // n)
        if not (0 <= col < SIZE and 0 <= row < SIZE):
            continue  # map tile buffer
        key = 2 * SIZE * row + east * SIZE + col
        total = int(obs['total'])
        if total <= 0 or key in counts:
            raise ValueError('Unexpected GBIF cell')
        counts[key] = total


def cell_id(code):
    # Three-character geohashes have eight longitude bits and seven
    # latitude bits, i.e. 360° / 256 by 180° / 128. Use the actual region,
    # never the centroid returned by the renderer as a point observation.
    if len(code) != 3:
        raise ValueError(f'Unexpected precision for {code}')
    packed = sum(ALPHABET.index(c) << (10 - 5*i) for i, c in enumerate(code))
    col = sum(((packed >> (2*i)) & 1) << i for i in range(8))
    row = sum(((packed >> (2*i+1)) & 1) << i for i in range(7))
    return row * 256 + col


def quadrant(cache, x, y, query, counts):
    path = f'/v2/map/occurrence/adhoc/1/{x}/{y}.mvt'
    tile = fetch(cache, path, dict(mode='GEO_CENTROID', srs='EPSG:4326', **query), 'mvt')
    if not tile.stat().st_size:
        return
    source = ogr.Open(str(tile))
    for obs in source.GetLayerByName('occurrence'):
        key = cell_id(obs['geohash'])
        if key % 256 // 64 != x or 1 - key // 16384 != y:
            continue
        n = int(obs['total'])
        if n <= 0 or key in counts:
            raise ValueError(f'Invalid GBIF summary {key}')
        counts[key] = n


def collect(cache, number, scientific):
    query = {'taxonKey': number, **FILTER}
    search = fetch(cache, '/v1/occurrence/search', {**query, 'limit': 0}, 'json')
    wanted = json.loads(search.read_bytes())['count']
    overview, counts = {}, {}
    if wanted:
        for i in (0, 1):
            hemisphere(cache, i, query, overview)
        if sum(overview.values()) != wanted:
            raise ValueError(f'{scientific} has {sum(overview.values())} in overview vs {wanted} indexed')
        # The coarsest grid contains arbitrarily clumped centres of many
        # records. Use it only to skip whole empty map tiles.
        active = {(k % (2*SIZE) // (SIZE//2), 1 - k // (SIZE*SIZE)) for k in overview}
        for x, y in sorted(active):
            quadrant(cache, x, y, query, counts)
    total = sum(counts.values())
    if total != wanted:
        raise ValueError(f'{scientific} has {total} mapped records vs {wanted} indexed')
    return dict(name=scientific, key=number, total=total,
                cells=sorted(counts.items()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, required=True)
    parser.add_argument('--out', type=Path, default=Path('app/game/spee/data/mammals.json'))
    args = parser.parse_args()
    args.cache.mkdir(exist_ok=True, parents=True)
    result = {}
    failures = []
    for line in TAXA.strip().splitlines():
        model, key, name = line.split(' ', 2)
        assert re.fullmatch('[a-z0-9-]+', model) and model not in result
        try:
            row = collect(args.cache, int(key), name)
        except (ValueError, AssertionError, RuntimeError, subprocess.SubprocessError) as error:
            print('ERROR', model, error, flush=True)
            failures.append(model)
            continue
        result[model] = row
        print(model, row['total'], len(row['cells']), flush=True)
    if failures:
        raise SystemExit('No snapshot written. Check ' + ', '.join(failures))
    meta = dict(credit='GBIF.org', source=BASE + '/v2/map/occurrence/adhoc',
                filter=FILTER, precision=3, rows=128, records=result)
    args.out.write_text(json.dumps(meta, separators=(',', ':'), ensure_ascii=False) + '\n')
    print(len(result), 'taxa', sum(r['total'] for r in result.values()), 'CC0 observations')


if __name__ == '__main__':
    main()
