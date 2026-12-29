"""Build the offline inland water mask from JRC Global Surface Water 1.4.
Requires GDAL, NumPy 2 and the game's WSF 3D directory. Run from the root:

    /usr/bin/python3 scripts/spee-world-water.py /path/to/work --download --jobs 2

The work directory stores a small receipt per input for resuming. For an
offline rebuild put the 504 seasonality_*.tif files and the Google Storage
listing (catalog.json) in that directory and omit --download. With --download
missing rasters are streamed to disposable individual files, never all at once.

4x4 Landsat posts per record. The base bit plane stores wet cells with at
least 6 wet posts (11 or 12 reported months in 2021). A sparse patch stream
retains exact 4x4 patterns along mixed banks near WSF building observations.
These are footprints of visible surface water. No depth or navigability is
inferred from the number of months, and 255 is never classified as wet.
"""
import argparse
import base64
import concurrent.futures
import hashlib
import json
from pathlib import Path
import re
import tempfile
import time
from urllib.request import urlopen
import zlib

import numpy as np
from osgeo import gdal

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/game/spee/relief'
ATLAS = ROOT / 'app/game/spee/data/surfaceWater.json'
FABRIC = ROOT / 'app/game/spee/data/fabric.json'
URL = 'https://storage.googleapis.com/global-surface-water/'
CATALOG = ('https://storage.googleapis.com/storage/v1/b/global-surface-water/o?'
           'prefix=downloads2021%2Fseasonality%2F&fields=nextPageToken%2Citems%28name%2Csize%2Cmd5Hash%29&maxResults=1000')
CREDIT = ('Source: EC JRC/Google · Global Surface Water v1.4 · Seasonality 2021 · '
          'Occlusion et agrégation pour le jeu, eau observée au moins 11 mois. '
          'Sélection des rives détaillées avec WSF® 3D v02 · DLR · CC BY 4.0 · '
          'https://creativecommons.org/licenses/by/4.0/')
REFERENCE = ('Pekel J.-F., Cottam A., Gorelick N., Belward A.S. (2016). '
             'High-resolution mapping of global surface water and its long-term changes. '
             'Nature 540, 418–422. https://doi.org/10.1038/nature20584')
INPUT = re.compile(r'downloads2021/seasonality/seasonality_(\d+)([WE])_(\d+)([NS])v1_4_2021\.tif')
WSF = json.loads(FABRIC.read_text(encoding='utf-8'))
SIZE = 40000
STEP = .00025
SIDE = 5000
COLS = 72
ROWS = 28
VERSION = 1
gdal.UseExceptions()
gdal.SetCacheMax(48 << 20)


def zones(west, north):
    """Use a halo of one coarse WSF parent around any detected built cell."""
    span = 4*WSF['step']
    n = WSF['side']
    x0 = int((west-WSF['west'])/span)-2
    y0 = int((WSF['north']-north)/span)-2
    width = int(10/span)+6
    zone = np.zeros((width, width), dtype='B')
    for j in range(y0//n, (y0+width-1)//n + 1):
        for i in range(x0//n, (x0+width-1)//n + 1):
            if not (0 <= i < WSF['cols'] and 0 <= j < WSF['rows']):
                continue
            entry = WSF['files'].get(str(j*WSF['cols']+i))
            if not entry:
                continue
            raw = zlib.decompress((OUT.parent/entry['file']).read_bytes())
            grid = np.unpackbits(np.frombuffer(raw, 'u1', count=n*n//8), bitorder='little').reshape(n, n)
            l, t = i*n-x0, j*n-y0
            x, y = max(0, l), max(0, t)
            h, w = min(t+n, width)-y, min(l+n, width)-x
            zone[y:y+h, x:x+w] = grid[y-t:y-t+h, x-l:x-l+w]
    zone[1:-1] = zone[:-2] | zone[1:-1] | zone[2:]
    zone[:, 1:-1] = zone[:, :-2] | zone[:, 1:-1] | zone[:, 2:]
    offsets = (np.arange(SIDE*2)+.5)*4*STEP
    xx = ((west-WSF['west']+offsets)/span).astype('i4')-x0
    yy = ((WSF['north']-north+offsets)/span).astype('i4')-y0
    return zone, xx, yy


def quadrants(west, north, path):
    dataset = gdal.Open(str(path))
    geo = dataset.GetGeoTransform()
    if (dataset.RasterXSize, dataset.RasterYSize) != (SIZE, SIZE) or not np.allclose(
            geo, (west, STEP, 0, north, 0, -STEP), rtol=0, atol=1e-10):
        raise ValueError(f'Unexpected grid {path} {geo}')
    band = dataset.GetRasterBand(1)
    if band.GetBlockSize() != [256, 256] or band.DataType != gdal.GDT_Byte:
        raise ValueError(f'Unexpected tiles {path}')
    grid = np.zeros((SIDE*2, SIDE*2), dtype='<u2')
    known = {}
    raw = path.read_bytes()
    # Sparse Landsat data can be mostly ocean. Skip LZW blocks only if their
    # bytes exactly match a decoded constant block in the same file.
    for y in range(0, SIZE, 256):
        h = min(SIZE-y, 256)
        for x in range(0, SIZE, 256):
            w = min(SIZE-x, 256)
            key = f'{x//256}_{y//256}'
            n = int(band.GetMetadataItem('BLOCK_SIZE_'+key, 'TIFF') or 0)
            if n == 0:
                raise ValueError(f'Missing block {path} {key}')
            coded = None
            if n <= 512 and h == w == 256:
                pos = int(band.GetMetadataItem('BLOCK_OFFSET_'+key, 'TIFF'))
                coded = raw[pos:pos+n]
                if coded in known:
                    if known[coded]:
                        grid[y//4:y//4+64, x//4:x//4+64] = 65535
                    continue
            posts = band.ReadAsArray(x, y, w, h)
            low = posts.min()
            high = posts.max()
            if high < 11 or low > 12 or low == high:
                wet = 11 <= low <= 12
                if coded is not None and low == high:
                    known[coded] = wet
                if wet:
                    grid[y//4:(y+h)//4, x//4:(x+w)//4] = 65535
                continue
            # Consecutive bits run west to east, then north to south.
            a = ((posts >= 11) & (posts <= 12)).reshape(h//4, 4, w//4, 4).transpose(0, 2, 1, 3)
            bits = np.packbits(a.reshape(h*w//16, 16), axis=1, bitorder='little')
            grid[y//4:(y+h)//4, x//4:(x+w)//4] = bits.view('<u2').reshape(h//4, w//4)
    return grid


def page(words, zone, xx, yy):
    pop = np.bitwise_count(words)
    native = int(pop.sum())
    if not native:
        return None
    bits = np.packbits(pop >= 6, bitorder='little')
    coarse = int(np.bitwise_count(bits).sum())
    y, x = np.nonzero((pop != 0) & (pop != 16))
    total = len(x)
    keep = zone[yy[y], xx[x]] != 0
    y, x = y[keep], x[keep]
    patches = words[y, x]
    offsets = np.diff(y*SIDE+x, prepend=-1)
    if not (coarse or len(x)):
        return None
    buf = bytearray(bits)
    for skip, pattern in zip(offsets.tolist(), patches.tolist()):
        while skip >= 128:
            buf.append(128+(skip & 127))
            skip >>= 7
        buf.extend((skip, pattern & 255, pattern >> 8))
    return bytes(buf), dict(native=native, coarse=coarse, mixed=total, details=len(x))


def convert(west, north, path):
    packed = quadrants(west, north, path)
    zone, xx, yy = zones(west, north)
    parts = {}
    for y in range(2):
        for x in range(2):
            rows = slice(y*SIDE, (y+1)*SIDE)
            columns = slice(x*SIDE, (x+1)*SIDE)
            sub = page(packed[rows, columns], zone, xx[columns], yy[rows])
            if not sub:
                continue
            data, counts = sub
            number = ((80-north)//5+y)*COLS+(west+180)//5+x
            name = f'eaux-{number:04d}.bin'
            results = zlib.compress(data, 7)
            (OUT/name).write_bytes(results)
            parts[str(number)] = dict(file='relief/'+name, size=len(results), raw=len(data),
                                      sha256=hashlib.sha256(results).hexdigest(), **counts)
    return parts


def acquire(entry, target):
    size = int(entry['size'])
    if size <= 0 or size > 200 << 20:
        raise ValueError(f'Unexpected source length {size}')
    with urlopen(URL+entry['name'], timeout=90) as response, target.open('wb') as f:
        left = size
        while left > 0:
            data = response.read(min(1024*1024, left))
            if not data:
                raise IOError('Incomplete input')
            f.write(data)
            left -= len(data)
        if response.read(1):
            raise IOError('Excess data')


def check(entry, path):
    if path.stat().st_size != int(entry['size']):
        raise ValueError('Bad source length')
    with path.open('rb') as f:
        digest = hashlib.file_digest(f, lambda: hashlib.md5(usedforsecurity=False)).digest()
    if base64.b64encode(digest).decode() != entry['md5Hash']:
        raise ValueError('Source differs from object metadata')
    return hashlib.sha256(path.read_bytes()).hexdigest()


def task(folder, download, entry):
    name = entry['name']
    match = INPUT.fullmatch(name)
    if not match:
        raise ValueError(name)
    lon, ew, lat, ns = match.groups()
    west = int(lon)*(-1 if ew == 'W' else 1)
    north = int(lat)*(-1 if ns == 'S' else 1)
    if west not in range(-180, 180, 10) or north not in range(-50, 90, 10):
        raise ValueError(name)
    local = folder/Path(name).name
    marker = local.with_suffix('.json')
    stamp = [VERSION, WSF['rawSha256'], entry['md5Hash']]
    if marker.is_file():
        saved = json.loads(marker.read_text())
        if saved['stamp'] == stamp and all((OUT.parent/p['file']).is_file() and
                hashlib.sha256((OUT.parent/p['file']).read_bytes()).hexdigest() == p['sha256']
                for p in saved['files'].values()):
            return saved
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        path = local if local.exists() else Path(temp)/local.name
        if not local.exists() and download:
            for attempt in range(4):
                try:
                    acquire(entry, path)
                    digest = check(entry, path)
                    break
                except (OSError, ValueError):
                    if attempt == 3:
                        raise
                    time.sleep(2**attempt)
        else:
            digest = check(entry, path)
        report = dict(stamp=stamp, source=dict(name=name, sha256=digest), files=convert(west, north, path))
    marker.write_text(json.dumps(report))
    return report


def main(folder, download, jobs):
    folder.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    listing = folder/'catalog.json'
    if download and not listing.is_file():
        with urlopen(CATALOG, timeout=60) as f:
            listing.write_bytes(f.read(2 << 20))
    entries = [item for item in json.loads(listing.read_text())['items'] if INPUT.fullmatch(item['name'])]
    if len(entries) != 504 or len(set(e['name'] for e in entries)) != 504:
        raise ValueError('Need 504 original 2021 seasonality objects')
    sources, files, errors = [], {}, []
    t = time.monotonic()
    size = 0
    with concurrent.futures.ProcessPoolExecutor(max_workers=jobs) as pool:
        futures = {pool.submit(task, folder, download, e): e for e in entries}
        for i, job in enumerate(concurrent.futures.as_completed(futures)):
            try:
                value = job.result()
            except Exception as error:
                errors.append(futures[job]['name'])
                print('ERR', errors[-1], repr(error), flush=True)
                continue
            sources.append(value['source'])
            files.update(value['files'])
            size += sum(f['size'] for f in value['files'].values())
            print(i+1, len(files), size, round(time.monotonic()-t, 1), value['source']['name'], flush=True)
    if errors:
        raise ValueError(f'Retry {len(errors)} missing source files')
    ordered = dict(sorted(files.items(), key=lambda p: int(p[0])))
    checksum = hashlib.sha256()
    for number, p in ordered.items():
        raw = zlib.decompress((OUT.parent/p['file']).read_bytes())
        checksum.update(int(number).to_bytes(4, 'little')+raw)
    stats = {k: sum(f[k] for f in files.values()) for k in ('native', 'coarse', 'mixed', 'details', 'size')}
    info = dict(version=VERSION, url=URL, sources=sorted(sources, key=lambda e: e['name']),
                credit=CREDIT, reference=REFERENCE, fabric=WSF['rawSha256'],
                west=-180, north=80, step=STEP, side=SIDE, cols=COLS, rows=ROWS,
                stats=stats, rawSha256=checksum.hexdigest(), files=ordered)
    ATLAS.write_text(json.dumps(info, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
    print(stats, len(files), info['rawSha256'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--download', action='store_true')
    parser.add_argument('--jobs', type=int, default=2, choices=range(1, 5))
    main(**vars(parser.parse_args()))
