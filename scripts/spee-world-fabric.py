"""Compile the global WSF 3D version 02 building rasters (DLR, CC BY 4.0).
Run with NumPy and GDAL. Supply both original files in height, fraction order.
Output is a separate, lossy statistical model, never a set of surveyed lots.

Cells are 4 x 4 native posts. A code is a pair of bins for footprint fraction
and mean height weighted by the built area, or an instruction to read four
(2 x 2) or sixteen (native) codes from the detail stream. The native grid is
not resampled into another projection. Edges shared by scales stay aligned.
"""
import argparse
import hashlib
import json
from math import ceil
from pathlib import Path
import zlib

import numpy as np
from osgeo import gdal

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/game/spee/relief'
ATLAS = ROOT / 'app/game/spee/data/fabric.json'
URL = 'https://download.geoservice.dlr.de/WSF3D/files/global/WSF3D_V02_Building'
SOURCES = [
    dict(url=URL+'Height.tif', sha256='33e8ac2fe1665c9e2005a507c49cfce5942765bb991e631b8f13892e75ba4b03'),
    dict(url=URL+'Fraction.tif', sha256='911fd30e89821813453aa36a60278250addd5b3e268b55f7e73108ceee8052c0')]
REFERENCE = 'Esch et al. (2022), Remote Sensing of Environment 270, 112877. https://doi.org/10.1016/j.rse.2021.112877'
CREDIT = ('WSF® 3D v02 · DLR · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ · '
          'Agrégation, quantification et volumes de jeu. Sols occupés 2017–2019, hauteurs 2011–2013.')
FRACTIONS = [0, .125, .375, .875, 1.65, 2.8, 4.5, 7, 10.5, 15, 21, 28, 36, 46, 60, 79]
HEIGHTS = [0, 2.8, 4, 5.2, 6.7, 8.5, 10.6, 13.2, 16.7, 21.3, 27, 35, 48, 69, 107, 178]
BLOCK = 512
ROOTS = BLOCK//4
SIDE = 1024
PAGES = SIDE//ROOTS


def edges(values):
    return np.convolve(np.array(values, dtype='f8'), [.5, .5], mode='valid')


def encode(area, volume, count):
    # area in hundredths of a native post. Pressure at the ground derives
    # from footprint alone, so missing heights don't imply missing squares.
    f = np.searchsorted(edges(FRACTIONS), area/count, side='right')
    h = np.searchsorted(edges(HEIGHTS), volume/np.maximum(1, area)*.1, side='right')
    return np.where(f > 0, 16*f+h, 0).astype('B')


def tile(bands, x, y):
    w = min(BLOCK, bands[0].XSize-x*BLOCK)
    h = min(BLOCK, bands[0].YSize-y*BLOCK)
    area = bands[1].ReadAsArray(x*BLOCK, y*BLOCK, w, h)
    iy, ix = np.nonzero((area > 0) & (area <= 100))
    if not len(ix):
        return
    heights = bands[0].ReadAsArray(x*BLOCK, y*BLOCK, w, h)
    hh = np.maximum(0, heights[iy, ix])
    a = area[iy, ix].astype(np.int32)
    rows = (iy//4)*ROOTS + ix//4
    keys, group = np.unique(rows, return_inverse=True)
    total = np.bincount(group, a)
    volume = np.bincount(group, a*hh)
    # A scattered group of dwellings gets one summary. Densely built
    # centres and tall ensembles retain native posts. Coarser cells are
    # not used where the average would swallow a tower.
    native = total >= 520
    native[group[((hh >= 260) & (a >= 7)) | (hh >= 450)]] = True
    medium = ~native & ((total >= 128) | ((total >= 45) & (volume >= 90*total)))
    values = encode(total, volume, 16)
    values[medium] = 1
    values[native] = 2
    xy = np.stack((keys//ROOTS, keys%ROOTS))
    counts = np.array([len(ix), int(total.sum()), int(volume.sum()),
                       int((values >= 16).sum()), int(medium.sum()), int(native.sum())], dtype='int64')
    details = {}
    for test, n in [(medium, 2), (native, 4)]:
        k = test.sum()
        if not k:
            continue
        take = test[group]
        slot = (iy%4)//(4//n)*n+(ix%4)//(4//n)
        dest = (np.cumsum(test)[group[take]]-1)*n*n+slot[take]
        f = np.bincount(dest, a[take], minlength=k*n*n)
        v = np.bincount(dest, (a*hh)[take], minlength=k*n*n)
        details[n] = encode(f, v, 16//(n*n)).reshape(-1, n*n)
    return xy, values, details, counts


def pack(blocks):
    # Presence bitmap, one byte per occupied parent, then all quadrants
    # and all native arrays, each in raster order. No offsets from input.
    base = np.zeros((SIDE, SIDE), dtype='B')
    extra = {n: [] for n in (2, 4)}
    for dx, dy, (xy, values, children, _) in blocks:
        ys, xs = xy[0]+dy*ROOTS, xy[1]+dx*ROOTS
        base[ys, xs] = values
        for n, data in children.items():
            pos = ys*SIDE + xs
            extra[n].append((pos[values == n//2], data))
    buf = bytearray(np.packbits(base, bitorder='little'))
    buf.extend(base[base > 0].tobytes())
    for n, parts in extra.items():
        if parts:
            ids, data = zip(*parts)
            order = np.argsort(np.concatenate(ids))
            buf.extend(np.concatenate(data)[order].tobytes())
    return bytes(buf)


def original(path, source):
    with path.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != source['sha256']:
            raise ValueError(f'Empreinte invalide {path}')
    raster = gdal.Open(str(path))
    if raster.GetRasterBand(1).GetBlockSize() != [BLOCK, BLOCK]:
        raise ValueError('Taille des tuiles inattendue')
    return raster


def main(height, fraction):
    gdal.UseExceptions()
    layers = [original(path, src) for path, src in zip([height, fraction], SOURCES)]
    a, b = layers
    gt = a.GetGeoTransform()
    width, height = a.RasterXSize, a.RasterYSize
    if ((b.RasterXSize, b.RasterYSize) != (width, height) or
            not np.allclose(gt, b.GetGeoTransform(), atol=1e-8, rtol=0)):
        raise ValueError('Les deux grilles ne coïncident pas')
    west, step, _, north, _, _ = gt
    cols, rows = ceil(width/4/SIDE), ceil(height/4/SIDE)
    bands = [t.GetRasterBand(1) for t in layers]
    coverage = bands[1]
    # The common all-nodata tile has an identical compressed payload across
    # the two oceans. Check its actual bytes, not just its stored size.
    def compressed(which, x, y):
        return int(coverage.GetMetadataItem(f'BLOCK_{which}_{x}_{y}', 'TIFF'))
    filesize = compressed('SIZE', 0, 0)
    if not np.all(coverage.ReadAsArray(0, 0, BLOCK, BLOCK) == 255):
        raise ValueError('Le premier bloc devrait être vide')
    sources = {}
    with fraction.open('rb') as f:
        f.seek(compressed('OFFSET', 0, 0))
        empty = f.read(filesize)
        for y in range(ceil(height/BLOCK)):
            for x in range(ceil(width/BLOCK)):
                if compressed('SIZE', x, y) == filesize:
                    f.seek(compressed('OFFSET', x, y))
                    if f.read(filesize) == empty:
                        continue
                page = y//PAGES*cols+x//PAGES
                sources.setdefault(page, []).append((x, y))
    output, counts = {}, np.zeros(6, dtype='int64')
    checksum = hashlib.sha256()
    outbytes = 0
    for i, (page, offsets) in enumerate(sorted(sources.items())):
        cells = []
        for x, y in offsets:
            block = tile(bands, x, y)
            if block is None:
                continue
            counts += block[-1]
            cells.append((x%PAGES, y%PAGES, block))
        if not cells:
            continue
        raw = pack(cells)
        checksum.update(page.to_bytes(4, 'little')+raw)
        encoded = zlib.compress(raw, 7)
        filename = f'quartiers-{page:04d}.bin'
        (OUT/filename).write_bytes(encoded)
        output[page] = dict(file='relief/'+filename, size=len(encoded), raw=len(raw),
                            sha256=hashlib.sha256(encoded).hexdigest())
        outbytes += len(encoded)
        if i%50 == 0:
            print(i, '/', len(sources), counts.tolist(), outbytes, flush=True)
    info = dict(version=1, sources=SOURCES, credit=CREDIT, reference=REFERENCE,
                width=width, height=height, west=west, north=north, step=step,
                cols=cols, rows=rows, side=SIDE, fractions=FRACTIONS, heights=HEIGHTS,
                stats=counts.tolist(), rawSha256=checksum.hexdigest(), files=output)
    ATLAS.write_text(json.dumps(info, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
    print(len(output), 'secteurs', outbytes, 'octets', counts.tolist(), info['rawSha256'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('height', type=Path)
    parser.add_argument('fraction', type=Path)
    main(**vars(parser.parse_args()))
