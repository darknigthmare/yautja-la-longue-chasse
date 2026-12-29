#!/usr/bin/env python3
"""SCAR Antarctic Digital Database v7.13 · 2026.

    /usr/bin/python3 scripts/spee-antarctique.py med.zip high.zip

Python 3 + NumPy, SciPy, pyproj and GDAL. Supply the official zipped
shapefiles in EPSG:3031. The input archives are not part of the game.
Each 64 km page has 1024 cells. A query crosses only the segments in its
cell, from a precomputed interior reference. Shared edges carry both
surface bits. Grounding lines therefore never become beaches.
"""
from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
import zlib

import numpy as np
from osgeo import ogr
from pyproj import Transformer
from scipy import ndimage

ogr.UseExceptions()
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/game/spee/relief'
DATA = ROOT / 'app/game/spee/data'
MED = ('10.5285/96ffb7ba-69a9-4ec3-aede-07e746f1555a',
       'fa283fba862c3d80829d992a999a8775fa983fca52bd263d1647127ce079b1d3')
HIGH = ('10.5285/1c81cf24-576f-43df-be72-a5c7dbb51ffb',
        '1e9103e9afaa012b0746eec487c0a473c70834bfc85220f89082e747658aaa66')
SURFACES = {'land': 1, 'ice shelf': 2, 'ice tongue': 4, 'rumple': 8}
# Coordinates stored in decimetres. Offset the ray origins from vertices.
STEP = 20000
HALF = STEP // 2
CELLS = 32
PAGES = 96
SIDE = CELLS * PAGES
ORIGIN = SIDE * HALF
SX, SY = .31415926535, .27182818284
HALO = 1500


def digest(b):
    return sha256(b).hexdigest()


def read(path, metadata):
    doi, checksum = metadata
    if digest(path.read_bytes()) != checksum:
        raise ValueError(f'Archive SCAR v7.13 incorrecte · {doi}')
    ds = ogr.Open('/vsizip/' + str(path.resolve()))
    layer = ds.GetLayer()
    assert layer.GetSpatialRef().GetAuthorityCode(None) == '3031'
    counts = dict.fromkeys(SURFACES, 0)
    vertices = 0
    pieces = []
    for item in layer:
        name = item['surface']
        flag = SURFACES[name]
        counts[name] += 1
        g = item.geometry()
        assert g.GetGeometryName() == 'POLYGON'
        for ring in g:
            xy = np.rint(np.asarray(ring.GetPoints())[:, :2]*10).astype('i4')
            assert np.all(xy[0] == xy[-1])
            vertices += len(xy)
            a, b = xy[:-1], xy[1:]
            flip = ((a[:, 0] == b[:, 0]) & (a[:, 1] > b[:, 1])) | (a[:, 0] > b[:, 0])
            r = np.empty((len(xy)-1, 5), dtype='i4')
            r[:, :2] = a
            r[:, 2:4] = b
            r[:, 4] = flag
            r[flip, :2] = b[flip]
            r[flip, 2:4] = a[flip]
            pieces.append(r)
    rows = np.vstack(pieces)
    del pieces
    rows = rows[(rows[:, 0] != rows[:, 2]) | (rows[:, 1] != rows[:, 3])]
    order = np.lexsort((rows[:, 3], rows[:, 2], rows[:, 1], rows[:, 0]))
    rows = rows[order]
    del order
    first = np.flatnonzero(np.r_[True, np.any(rows[1:, :4] != rows[:-1, :4], axis=1)])
    flags = np.bitwise_xor.reduceat(rows[:, 4], first)
    rows = rows[first]
    rows[:, 4] = flags
    rows = rows[flags > 0]
    info = dict(doi=doi, sha256=checksum, counts=counts, vertices=vertices, edges=len(rows))
    return rows, info


def split(rows):
    # Shorten exceptionally long edges before using local signed int16.
    span = np.max(np.abs(rows[:, 2:4]-rows[:, :2]), axis=1)
    runs = [rows[span <= STEP]]
    for d, (x, y, u, v, k) in zip(span[span > STEP], rows[span > STEP]):
        n = (d+STEP-1)//STEP
        a = np.rint(np.linspace(x, u, n+1)).astype('i4')
        b = np.rint(np.linspace(y, v, n+1)).astype('i4')
        runs.append(np.column_stack((a[:-1], b[:-1], a[1:], b[1:], np.full(n, k, dtype='i4'))))
    return np.vstack(runs)


def mask(r):
    # One horizontal ray from minus infinity per row of cell centres.
    x, y, u, v, flags = r.T
    south = np.minimum(y, v)
    row = (south+ORIGIN-HALF+STEP-1)//STEP
    t = row.astype('f8')*STEP+HALF+SY-ORIGIN
    crossed = np.flatnonzero(t < np.maximum(y, v))
    col = x[crossed]+(t[crossed]-y[crossed])*(u[crossed]-x[crossed])/(v[crossed]-y[crossed])
    col = np.floor((col+ORIGIN-HALF-SX)/STEP).astype('i4')+1
    grid = np.zeros((SIDE, SIDE), dtype='u1')
    np.bitwise_xor.at(grid, (row[crossed], col), flags[crossed].astype('u1'))
    # Explicit row prefix avoids NumPy bool accumulation special cases.
    np.bitwise_xor.accumulate(grid, axis=1, out=grid)
    assert not np.any(grid[:, -1])
    return grid


def partition(r):
    # A halo covers the range test for a 65 m landing strip in adjacent
    # cells. Long, purely interior boundaries only affect point parity.
    cells, indices = [], []
    for start in range(0, len(r), 250000):
        batch = r[start:start+250000]
        flag = batch[:, 4]
        ring = (((flag & (flag-1)) == 0)*HALO).astype('i4')[:, None]
        lo = (np.minimum(batch[:, :2], batch[:, 2:4])+ORIGIN-ring)//STEP
        hi = (np.maximum(batch[:, :2], batch[:, 2:4])+ORIGIN+ring)//STEP
        assert lo.min() >= 0 and hi.max() < SIDE
        for dy in range(int(np.max(hi[:, 1]-lo[:, 1]))+1):
            for dx in range(int(np.max(hi[:, 0]-lo[:, 0]))+1):
                ids = np.flatnonzero((lo[:, 0]+dx <= hi[:, 0]) & (lo[:, 1]+dy <= hi[:, 1]))
                cx = lo[ids, 0]+dx
                cy = lo[ids, 1]+dy
                pages = (cy//CELLS)*PAGES+cx//CELLS
                cells.append(pages*CELLS**2+cy%CELLS*CELLS+cx%CELLS)
                indices.append(ids.astype('i4')+start)
    keys = np.concatenate(cells)
    order = np.argsort(keys, kind='stable')
    histogram = np.bincount(keys, minlength=SIDE**2)
    assert histogram.max() < 65536
    return histogram.reshape(PAGES**2, -1), np.concatenate(indices)[order]


def pack(page, status, counts, records):
    # A run of identical empty cells shares one header. A cell crossed by
    # edges has its own end address, surface bits and number of edges.
    last = np.flatnonzero(np.r_[(status[1:] != status[:-1]) | (counts[1:] != 0) | (counts[:-1] != 0), True])
    header = np.column_stack(((last << 4) | status[last], counts[last])).astype('<u2')
    head = (len(last)).to_bytes(2, 'little')+header.tobytes()
    if not len(records):
        return head
    cells = np.repeat(np.arange(CELLS**2, dtype='i4'), counts)
    x = (page%PAGES*CELLS+cells%CELLS)*STEP+HALF-ORIGIN
    y = (page//PAGES*CELLS+cells//CELLS)*STEP+HALF-ORIGIN
    fields = np.column_stack((records[:, 0]-x, records[:, 1]-y,
                              records[:, 2]-records[:, 0], records[:, 3]-records[:, 1]))
    assert fields.min() >= -32768 and fields.max() < 32768
    # 16-bit coordinates as four contiguous columns + one surface bit mask.
    return head+fields.T.astype('<i2').tobytes()+records[:, 4].astype('u1').tobytes()


def build(path, metadata, resident):
    rows, info = read(path, metadata)
    r = split(rows)
    del rows
    print(info, 'tronçons', len(r), flush=True)
    reference = mask(r)
    table = reference.reshape(PAGES, CELLS, PAGES, CELLS).transpose(0, 2, 1, 3).reshape(PAGES**2, -1)
    sizes, ids = partition(r)
    defaults = table[:, 0].copy()
    pages = {}
    start = 0
    for page in range(PAGES**2):
        counts, ref = sizes[page], table[page]
        count = int(counts.sum())
        if not count and np.all(ref == ref[0]):
            continue
        raw = pack(page, ref, counts, r[ids[start:start+count]])
        start += count
        if resident:
            pages[page] = b64encode(raw).decode()
        else:
            body = zlib.compress(raw, 7)
            assert zlib.decompress(body) == raw
            file = f'antarctique-{page:04d}.bin'
            (OUT/file).write_bytes(body)
            pages[page] = dict(file='relief/'+file, size=len(body), sha256=digest(body), raw=len(raw))
    assert start == len(ids)
    info.update(defaults=b64encode(defaults).decode(), pages=pages, segments=len(r), entries=len(ids))
    print(len(pages), 'pages', len(ids), 'entrées, max', max(sizes.sum(axis=1)), flush=True)
    return info, reference


def heights(surface):
    # The legacy five-minute world map records zero over many floating
    # shelves. Preserve representative NOAA surface heights for bookmarks
    # even before the full 60″ observation is loaded.
    atlas = json.loads((DATA/'etopo2022.json').read_bytes())
    assert atlas['cellsPerDegree'] == 60 and atlas['width'] == 1200
    ice = (surface.reshape(SIDE//2, 2, SIDE//2, 2) > 1).any(axis=(1, 3))
    keep = ndimage.binary_dilation(ice, iterations=2)
    y, x = np.where(keep)
    transform = Transformer.from_crs(3031, 4326, always_xy=True)
    lon, lat = transform.transform((x+.5)*4000-ORIGIN/10, (y+.5)*4000-ORIGIN/10)
    col = ((lon+180)*60).astype(int) % 21600
    row = ((90-lat)*60).astype(int)
    tiles = row//900*18+col//1200
    h = np.zeros(keep.shape, dtype='<i2')
    for key in np.unique(tiles):
        item = atlas['files'][key]
        raw = (OUT.parent/item['file']).read_bytes()
        assert digest(raw) == item['sha256']
        a, b = np.frombuffer(zlib.decompress(raw), dtype='u1').reshape(2, -1).astype('i4')
        z = a+256*b
        delta = ((z >> 1)^-(z & 1)).reshape(902, 1202)
        profile = np.cumsum(np.cumsum(delta, axis=1, dtype='<i2'), axis=0, dtype='<i2')
        take = tiles == key
        h[y[take], x[take]] = profile[row[take]%900+1, col[take]%1200+1]
    # At a sea-facing edge avoid interpolating soundings into the ice.
    nearest = ndimage.distance_transform_edt(h <= 0, return_distances=False, return_indices=True)
    h = h[tuple(nearest)]
    values = h[keep]
    assert values.min() >= 1 and values.max() < 5000
    rows = {}
    for j in np.flatnonzero(keep.any(axis=1)):
        line = bytearray()
        changes = np.flatnonzero(np.diff(np.r_[False, keep[j], False]))
        for l, r in changes.reshape(-1, 2):
            line += np.asarray([l, r], dtype='<u2').tobytes()+h[j, l:r].tobytes()
        rows[int(j)] = b64encode(line).decode()
    return dict(rows=rows, posts=len(values), source=atlas['sourceSha256'])


def main(medium, high):
    OUT.mkdir(parents=True, exist_ok=True)
    coarse, reference = build(medium, MED, True)
    low = heights(reference)
    fine, _ = build(high, HIGH, False)
    atlas = dict(crs=3031, published='2026-11-12', edition='7.13',
                 credit='Data from the SCAR Antarctic Digital Database, 2026',
                 license='https://creativecommons.org/licenses/by/4.0/',
                 fine=fine, coarse=coarse, heights=low)
    dest = DATA/'antarctica.json'
    dest.write_text(json.dumps(atlas, separators=(',', ':'))+'\n')
    print(dest.stat().st_size, 'index ·', low['posts'], 'hauteurs ·',
          sum(f['size'] for f in fine['pages'].values()), 'octets de détail')


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('medium', type=Path)
    cli.add_argument('high', type=Path)
    main(**vars(cli.parse_args()))
