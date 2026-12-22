"""Pack Natural Earth 1:10M linework as delta-coded coordinates at 0.00001 degree."""
import argparse
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = ('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/'
            'ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_rivers_lake_centerlines.geojson')
SHA = 'bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a'
CACHE = ROOT / 'work/spee-hydro/rivers.geojson'
OUT = ROOT / 'app/game/spee/data/planetRivers.json'


def number(data, value):
    while value >= 128:
        data.append((value & 127) | 128)
        value >>= 7
    data.append(value)


def generate(raw):
    assert sha256(raw).hexdigest() == SHA
    rows = []
    data = bytearray()
    count = 0
    for feature in json.loads(raw)['features']:
        p = feature['properties']
        if p['featurecla'] != 'River':
            continue
        paths = []
        for line in feature['geometry']['coordinates']:
            points = []
            for x, y in line:
                q = (round(x*100000), round(y*100000))
                if not points or q != points[-1]:
                    points.append(q)
            if len(points) > 1:
                paths.append(points)
        if not paths:
            continue
        rows.append([p.get('name_en') or p.get('name') or '', int(p['scalerank']), len(paths)])
        for path in paths:
            count += len(path)-1
            number(data, len(path))
            x, y = 0, 0
            for u, v in path:
                for delta in [u-x, v-y]:
                    number(data, 2*abs(delta)-(delta < 0))
                x, y = u, v
    result = dict(source=UPSTREAM, sha256=SHA, credit='Natural Earth · public domain',
                  segments=count, features=rows, data=b64encode(data).decode())
    print(len(rows), 'river features,', count, 'segments,', len(data), 'packed bytes')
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
            parser.error('River data differs from the pinned source')
    else:
        OUT.write_bytes(packed)
