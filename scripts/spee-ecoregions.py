#!/usr/bin/env python3
"""Build a sparse ecoregion lookup for SPEE. Requires GDAL and NumPy.

Input (CC BY 4.0, RESOLVE, Dinerstein et al. 2017) from
https://storage.googleapis.com/teow2016/Ecoregions2017.zip
Run from the root with /usr/bin/python3 scripts/spee-ecoregions.py Ecoregions2017.zip
The original vegetation zones are potential habitat, never sightings.
"""
from pathlib import Path
import argparse
import base64
import hashlib
import json
import zlib

import numpy as np
from osgeo import gdal, ogr

gdal.UseExceptions()
ogr.UseExceptions()
SOURCE = 'be36d6209e443038d02e309f0447c6e7f2a62f5fe60c605ffe90d064952f2a60'
SCALE = 120
SIDE = 10 * SCALE
OVERVIEW = 4


def runs(image):
    flat = image.ravel()
    changes = np.concatenate(([0], np.flatnonzero(flat[1:] != flat[:-1]) + 1))
    assert changes[-1] < (1 << 22)
    # 22-bit first pixel, 10-bit region code. 0 is water / no data.
    return ((changes << 10) | flat[changes]).astype('<u4').tobytes()


def raster(path, scale, meta):
    with path.open('rb') as f:
        assert hashlib.file_digest(f, 'sha256').hexdigest() == SOURCE
    src = ogr.Open('/vsizip/' + str(path.resolve()))
    layer = src.GetLayer(0)
    assert layer.GetSpatialRef().GetAuthorityCode(None) == '4326'
    assert layer.GetFeatureCount() == 847
    layer.SetIgnoredFields(['OGR_GEOMETRY'])
    zones = {}
    for feature in layer:
        assert feature['LICENSE'] == 'CC-BY 4.0'
        idx = int(feature['ECO_ID'])
        zones[idx] = {'name': feature['ECO_NAME'], 'realm': feature['REALM'], 'biome': int(feature['BIOME_NUM'])}
    assert sorted(zones.keys()) == list(range(847))
    meta['zones'] = [zones[n] for n in range(847)]
    layer.SetIgnoredFields([])
    layer.ResetReading()
    y = scale * 180
    grid = gdal.GetDriverByName('MEM').Create('', scale * 360, y, 1, gdal.GDT_UInt16)
    grid.SetGeoTransform((-180., 1 / scale, 0., 90., 0., -1 / scale))
    grid.SetProjection(layer.GetSpatialRef().ExportToWkt())
    # Cell centres. Burn a sentinel distinct from ECO_ID=0 (a valid region).
    grid.GetRasterBand(1).Fill(65535)
    gdal.RasterizeLayer(grid, [1], layer, options=['ATTRIBUTE=ECO_ID', 'CHUNKYSIZE=' + str(y)])
    return grid


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('archive', type=Path)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    out = args.root / 'public/game/spee/relief'
    index = args.root / 'app/game/spee/data/ecoregions.json'
    out.mkdir(exist_ok=True, parents=True)
    index.parent.mkdir(exist_ok=True, parents=True)
    meta = {
        'credit': 'RESOLVE · Dinerstein et al. (2017), An Ecoregion-Based Approach to Protecting Half the Terrestrial Realm · adaptation SPEE en grilles de 30 secondes et 15 minutes d’arc',
        'reference': 'https://doi.org/10.1093/biosci/bix014',
        'source': 'https://storage.googleapis.com/teow2016/Ecoregions2017.zip',
        'sha256': SOURCE, 'license': 'CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/',
        'scale': SCALE, 'side': SIDE, 'overviewScale': OVERVIEW,
    }
    grid = raster(args.archive, SCALE, meta)
    print('Raster', grid.RasterXSize, grid.RasterYSize, flush=True)
    small = grid.ReadAsArray(buf_xsize=360 * OVERVIEW, buf_ysize=180 * OVERVIEW)
    small += 1  # 65535 wraps to zero in uint16
    meta['coarse'] = base64.b64encode(runs(small)).decode('ascii')
    meta['files'] = files = {}
    areas = np.zeros(848, dtype=np.int64)
    for row in range(18):
        for col in range(36):
            tile = grid.ReadAsArray(col * SIDE, row * SIDE, SIDE, SIDE)
            tile += 1
            if not np.any(tile):
                continue
            areas += np.bincount(tile.ravel(), minlength=848)
            key = row * 36 + col
            data = runs(tile)
            packed = zlib.compress(data, 9)
            name = 'habitats-%03d.bin' % key
            (out / name).write_bytes(packed)
            files[key] = {'file': 'relief/' + name, 'size': len(packed), 'count': len(data) // 4,
                          'sha256': hashlib.sha256(packed).hexdigest()}
    print('Regions', np.count_nonzero(areas[1:]), 'posts', np.sum(areas[1:]))
    print('Zones without samples', [i for i in range(847) if not areas[i+1]])
    print('Files', len(files), 'bytes', sum(x['size'] for x in files.values()),
          'max records', max(x['count'] for x in files.values()))
    index.write_text(json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
