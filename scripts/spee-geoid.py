"""Grilles verticales de la Terre. /usr/bin/python3 scripts/spee-geoid.py EGM08.tif EGM96.gtx
Les deux entrées sont les grilles publiques distribuées par PROJ, avec en-tête GDAL.
"""
import base64
import hashlib
import json
from pathlib import Path
import sys
import zlib

import numpy as np
from osgeo import gdal

gdal.UseExceptions()
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/game/spee/relief'
INDEX = ROOT / 'app/game/spee/data/geoid.json'
URL = 'https://cdn.proj.org/us_nga_egm08_25.tif'
SHA08 = '4191d471eefebf24091b56dbc604353cb3b8cf8cc70e448bb9ae56a272bef17a'
SHA96 = 'c02a6eb70a7a78efebe5adf3ade626eb75390e170bb8b3f36136a2c28f5326a0'
SPAN, HALO, COLS, ROWS = 10, 6, 36, 18


def read(name, sha, rate):
    with open(name, 'rb') as src:
        if hashlib.file_digest(src, 'sha256').hexdigest() != sha:
            raise ValueError(f'Empreinte inattendue {name}')
    ds = gdal.Open(str(name))
    x0, dx, ux, y0, uy, dy = ds.GetGeoTransform()
    assert abs(x0 + dx/2 + 180) < 1e-10 and abs(y0 + dy/2 - 90) < 1e-10
    assert ux == uy == 0 and abs(dx - 1/rate) < 1e-10 and abs(dy + dx) < 1e-10
    src = ds.ReadAsArray().astype('float64')
    assert src.shape == (180*rate+1, 360*rate)
    assert np.isfinite(src).all() and np.abs(src).max() < 130
    assert np.ptp(src[0]) < .001 and np.ptp(src[-1]) < .001
    cm = np.rint(src*100).astype('<i2')
    assert np.max(np.abs(cm*.01 - src)) <= .005001
    return cm


def pack(values):
    # Independent row deltas, split into low and high byte planes.
    delta = values.copy()
    delta[:, 1:] -= values[:, :-1]
    raw = (delta & 255).astype('uint8').tobytes() + (delta >> 8).astype('uint8').tobytes()
    data = zlib.compress(raw, 9)
    check = np.frombuffer(zlib.decompress(data), dtype='uint8').astype('<i2').reshape(2, *delta.shape)
    restored = np.cumsum(check[0] | (check[1] << 8), axis=1, dtype='<i2')
    assert np.array_equal(restored, values)
    return data


def part(a, row, col, rate, halo=0):
    idx = np.arange(-halo, SPAN*rate+halo+1)
    y = (row*SPAN*rate+idx).clip(0, a.shape[0]-1)
    x = (col*SPAN*rate+idx) % a.shape[1]
    return a[np.ix_(y, x)]


def bake(geo8, geo6):
    full, older = read(geo8, SHA08, 24), read(geo6, SHA96, 4)
    coarse = full[::6, ::6]
    OUT.mkdir(parents=True, exist_ok=True)
    records, chunks = [], []
    for row in range(ROWS):
        for col in range(COLS):
            ref = np.vstack([part(coarse, row, col, 4), part(older, row, col, 4)])
            chunks.append(base64.b64encode(pack(ref)).decode('ascii'))
            name = 'geoide-%03d.bin' % (row*COLS+col)
            page = pack(part(full, row, col, 24, HALO))
            (OUT / name).write_bytes(page)
            assert (OUT / name).read_bytes() == page
            records.append(dict(file='relief/'+name, size=len(page), sha256=hashlib.sha256(page).hexdigest()))
    manifest = dict(version=1,source='NGA · EGM2008 2.5′, EGM96 15′',url=URL,
                    credit='NGA · EGM2008 et EGM96, grilles diffusées par PROJ. Domaine public.',
                    license='https://github.com/OSGeo/PROJ-data/blob/master/us_nga/us_nga_README.txt',
                    sourceSha256=SHA08,egm96Sha256=SHA96,
                    coarseRate=4, rate=24, halo=HALO, span=SPAN, rows=ROWS, columns=COLS,
                    egm08cm=hashlib.sha256(full.tobytes()).hexdigest(),
                    egm96cm=hashlib.sha256(older.tobytes()).hexdigest(),
                    files=records, base=chunks)
    INDEX.write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')
    print(len(records),sum(e['size'] for e in records),INDEX.stat().st_size,
          'posts',full.size,older.size,'cm',int(full.min()),int(full.max()))


if __name__ == '__main__':
    bake(*sys.argv[1:])
