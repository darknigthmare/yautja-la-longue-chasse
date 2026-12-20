"""Preserve all of Natural Earth's 10M coast vertices at source precision."""
import argparse
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = ('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/'
            'ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_land.geojson')
SHA = '1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416'
CACHE = ROOT / 'work/spee-hydro/land.geojson'
OUT = ROOT / 'app/game/spee/data/planetShore.json'


def number(data, value):
    while value >= 128:
        data.append((value & 127) | 128)
        value >>= 7
    data.append(value)


def generate(raw):
    assert sha256(raw).hexdigest() == SHA
    count, polygons = 0, 0
    data = bytearray()
    for feature in json.loads(raw)['features']:
        if feature['properties']['featurecla'] == 'Null island':
            continue  # Sentinel for bad coordinates in the Gulf of Guinea.
        geom = feature['geometry']
        rings = geom['coordinates']
        for polygon in rings if geom['type']=='MultiPolygon' else [rings]:
            polygons += 1
            number(data, len(polygon))
            for path in polygon:
                assert len(path) >= 4 and path[0] == path[-1]
                number(data, len(path))
                count += len(path)-1
                x, y = 0, 0
                for a, b in path:
                    u, v = round(a*1000000), round(b*1000000)
                    for d in [u-x, v-y]:
                        number(data, 2*abs(d)-(d < 0))
                    x, y = u, v
    result = dict(source=UPSTREAM, sha256=SHA, credit='Natural Earth · public domain',
                  segments=count, polygons=polygons, data=b64encode(data).decode())
    print(polygons, 'polygons,', count, 'segments,', len(data), 'packed bytes')
    return (json.dumps(result, ensure_ascii=False, separators=(',', ':'))+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.fetch:
        with urlopen(UPSTREAM, timeout=60) as response:
            content = response.read()
        if sha256(content).hexdigest() != SHA:
            raise ValueError('Source hash mismatch')
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        CACHE.write_bytes(content)
    packed = generate(CACHE.read_bytes())
    if args.check:
        if OUT.read_bytes() != packed:
            parser.error('Coast data differs from the pinned source')
    else:
        OUT.write_bytes(packed)
