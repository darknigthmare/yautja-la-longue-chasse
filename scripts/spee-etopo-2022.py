"""Prépare le relief mondial signé et vérifie chaque secteur relu.
Usage sous Linux avec GDAL et NumPy
    /usr/bin/python3 scripts/spee-etopo-2022.py /tmp/ETOPO_2022_v1_60s_N90W180_surface.tif
"""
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
INDEX = ROOT / 'app/game/spee/data/etopo2022.json'
SOURCE = ('https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/'
          '60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif')
SHA = '9d27d4b8ea8e76977e2988bca667d7c8fa68b927355feffcddd6b4875a7fd08e'
W, H, COLS, ROWS = 1200, 900, 18, 12


def encode(height):
    # Horizontal and vertical prediction are exactly reversible, modulo 2^16.
    diff = height.copy()
    diff[1:] -= diff[:-1].copy()
    diff[:, 1:] -= diff[:, :-1].copy()
    zz = ((diff << 1) ^ (diff >> 15)).astype('<u2')
    # Separate the high bytes so flat and gently sloping areas stay small.
    return zlib.compress(zz.view('u1').reshape(-1, 2).T.tobytes(), level=7)


def verify(data, expected):
    planes = np.frombuffer(zlib.decompress(data), dtype='u1').reshape(2, -1)
    unsigned = planes[0].astype('i4') + 256 * planes[1].astype('i4')
    diff = ((unsigned >> 1) ^ -(unsigned & 1)).reshape(H + 2, W + 2)
    restored = np.cumsum(np.cumsum(diff, axis=1, dtype='<i2'), axis=0, dtype='<i2')
    if not np.array_equal(expected, restored):
        raise ValueError('Perte de précision inattendue')


def process(path):
    with open(path, 'rb') as src:
        if hashlib.file_digest(src, 'sha256').hexdigest() != SHA:
            raise ValueError('Empreinte invalide. Source attendue ' + SOURCE)
    image = gdal.Open(str(path))
    if (image.RasterXSize, image.RasterYSize) != (COLS*W, ROWS*H):
        raise ValueError('Dimensions de grille inattendues')
    if not np.allclose(image.GetGeoTransform(), [-180, 1/60, 0, 90, 0, -1/60]):
        raise ValueError('Origine ou pas géographique invalide')
    OUT.mkdir(parents=True, exist_ok=True)
    records, polar = [], []
    verification = hashlib.sha256()
    for j in range(ROWS):
        row = max(0, j*H-1)
        y = np.clip(np.arange(j*H-1, (j+1)*H+1), 0, ROWS*H-1) - row
        values = image.ReadAsArray(0, row, COLS*W, int(y[-1]+1))
        if not np.isfinite(values).all() or values.min() < -11500 or values.max() > 9000:
            raise ValueError('Poste hors limites')
        band = np.rint(values[y, :]).astype('<i2')
        if j == 0:
            polar.append(round(float(np.mean(band[0])), 3))
        if j == ROWS-1:
            polar.append(round(float(np.mean(band[-1])), 3))
        verification.update(band[1:-1].tobytes())
        for i in range(COLS):
            x = np.arange(i*W-1, (i+1)*W+1) % (COLS*W)
            tile = np.ascontiguousarray(band[:, x])
            encoded = encode(tile)
            verify(encoded, tile)
            if len(encoded) > 1800000:
                raise ValueError('Secteur trop gros pour le lecteur local')
            name = 'relief/terre-%03d.bin' % (j*COLS+i)
            (OUT.parent / name).write_bytes(encoded)
            records.append(dict(file=name, size=len(encoded), sha256=hashlib.sha256(encoded).hexdigest()))
        print('%d/%d' % (j+1, ROWS), sum(r['size'] for r in records), flush=True)
    manifest = dict(version=1, source='NOAA ETOPO 2022 · 60″', url=SOURCE, sourceSha256=SHA,
                    credit='NOAA National Centers for Environmental Information (2022). ETOPO 2022 15 Arc-Second Global Relief Model. NOAA National Centers for Environmental Information. https://doi.org/10.25921/fd45-gt74 · Grille de surface dérivée à 60 secondes d’arc, arrondie au mètre et découpée pour SPEE.',
                    datum='WGS84 · EGM2008', cellsPerDegree=60, width=W, height=H, columns=COLS, rows=ROWS,
                    halo=1, poles=polar, int16leSha256=verification.hexdigest(), files=records)
    INDEX.write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
    print(manifest['int16leSha256'], polar)


if __name__ == '__main__':
    process(sys.argv[1])
