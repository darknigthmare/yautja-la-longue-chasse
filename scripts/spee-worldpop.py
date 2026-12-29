"""Build the 30" activity grid.
 /usr/bin/python3 scripts/spee-worldpop.py /tmp/s21-worldpop2020.tif /tmp/s21-urban.zip
Requires GDAL and NumPy. Both rasters and density use the WGS84 ellipsoid.
"""
import hashlib
import json
from pathlib import Path
import sys
import zlib

import numpy as np
from osgeo import gdal, ogr, osr

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/game/spee/relief'
ATLAS = ROOT / 'app/game/spee/data/settlement.json'
POP = '5132a0399d62e75670594f5cfabd6fa6a1ec75b019735797b809d682f60f95c7'
CITY = '2c593114e954ce1adb297ddee5465f05d9e81fa0a26deb13f8500d58a00d7051'
W, H, SIDE = 2400, 1800, 120
LIMITS = [0.01, 10, 70, 250, 1000, 4000, 10000]
POPSRC = 'https://data.worldpop.org/GIS/Population/Global_2000_2020_1km_UNadj/2020/0_Mosaicked/global_2020_1km_UNadj_uncounstrained.tif'
URBANSRC = 'https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_urban_areas.zip'


def identify(path, reference):
    with open(path, 'rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != reference:
            raise ValueError(f'Empreinte invalide {path}')


def sample(src, target):
    """Select the nearest post, respecting WorldPop's own half-cell offset.
    Divide by the local (latitude-dependent) source cell area before binning.
    """
    west, dx, _, north, _, dy = src.GetGeoTransform()
    xx = np.floor(((np.arange(360 * SIDE) + .5) / SIDE - 180 - west) / dx).astype('i')
    yy = np.floor((90 - (np.arange(180 * SIDE) + .5) / SIDE - north) / dy).astype('i')
    select = np.clip(xx, 0, src.RasterXSize - 1)
    # Half of the last cell straddles the anti-meridian.
    valid = np.nonzero((yy >= 0) & (yy < src.RasterYSize))[0]
    population = 0.
    for j in range(0, len(valid), 192):
        rows = valid[j:j+192]
        first, last = yy[rows[0]], yy[rows[-1]]
        counts = src.ReadAsArray(0, int(first), src.RasterXSize, int(last-first+1))
        counts[counts < 0] = 0
        population += float(counts.sum(dtype=np.float64))
        lat = np.radians(north + dy * (yy[rows] + .5))
        e2 = 6.6943799901413165e-3
        cell = abs(np.radians(dx) * np.radians(dy)) * 6378.137**2
        area = cell * (1-e2) * np.cos(lat) / (1-e2*np.sin(lat)**2)**2
        estimates = counts[(yy[rows] - first)[:, None], select[None, :]]
        estimates[:, xx >= src.RasterXSize] = 0
        estimates[:, xx < 0] = 0
        target[rows] = np.searchsorted(LIMITS, estimates / area[:, None], side='right').astype('B')
    return round(population)


def main(pop, urban):
    gdal.UseExceptions()
    ogr.UseExceptions()
    identify(pop, POP)
    identify(urban, CITY)
    world = gdal.Open(str(pop))
    cities = ogr.Open('/vsizip/' + str(urban.resolve()))
    outlines = cities.GetLayer(0)
    count = outlines.GetFeatureCount()
    projection = osr.SpatialReference()
    projection.ImportFromEPSG(4326)
    area = gdal.GetDriverByName('MEM').Create('', 360 * SIDE, 180 * SIDE, 1, gdal.GDT_Byte)
    area.SetProjection(projection.ExportToWkt())
    area.SetGeoTransform((-180., 1/SIDE, 0., 90., 0., -1/SIDE))
    if gdal.RasterizeLayer(area, [1], outlines, burn_values=[8]):
        raise RuntimeError('Urbanisation non lue')
    ranks = np.zeros((180*SIDE, 360*SIDE), dtype='B')
    population = sample(world, ranks)
    for r in range(0, 180*SIDE, H):
        ranks[r:r+H] |= area.ReadAsArray(0, r, 360*SIDE, H)
    print('Total estimé', population, 'Limites urbaines', count, flush=True)
    stats = np.bincount(ranks.reshape(-1), minlength=16).tolist()
    files, grid = [], hashlib.sha256()
    OUT.mkdir(parents=True, exist_ok=True)
    for y in range(12):
        for x in range(18):
            chunk = ranks[y*H:(y+1)*H, x*W:(x+1)*W]
            raw = (chunk[:, ::2] | (chunk[:, 1::2] << 4)).tobytes()
            grid.update(raw)
            if not np.any(chunk):
                files.append(None)
                continue
            data = zlib.compress(raw, 7)
            name = f'habitat-{len(files):03d}.bin'
            (OUT / name).write_bytes(data)
            files.append(dict(file='relief/'+name, size=len(data), sha256=hashlib.sha256(data).hexdigest()))
    result = dict(source='WorldPop 2020 · Natural Earth', width=W, height=H, cellsPerDegree=SIDE,
                  limits=LIMITS, urbanFeatures=count, estimatedPopulation=population,
                  credit='WorldPop, University of Southampton (2020) · Unconstrained population counts, adjusted to 2019 UN estimates, 30 arc seconds. CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Classes de densité adaptées pour le jeu. Limites urbaines Natural Earth 1:10m v4.1.0, domaine public.',
                  populationURL=POPSRC, settlementURL=URBANSRC, populationSHA256=POP, settlementSHA256=CITY,
                  bins=stats, rawSHA256=grid.hexdigest(), files=files)
    ATLAS.write_text(json.dumps(result, separators=(',', ':'), ensure_ascii=False)+'\n', encoding='utf-8')
    print(len([q for q in files if q]), 'secteurs', sum(q['size'] for q in files if q), 'octets', grid.hexdigest())


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
