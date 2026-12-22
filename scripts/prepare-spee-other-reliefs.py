"""Build the four SPEE mission grids. Requires NumPy, SpiceyPy and GDAL CLI.
Optional argument is a directory containing the original four files.
No data processing or downloads run in the game itself.
"""
from pathlib import Path
import base64
import hashlib
import json
import subprocess
import sys
import tempfile
import urllib.request

import numpy as np
import spiceypy as spice


OUTPUT = Path(__file__).resolve().parents[1] / 'app/game/spee/data'
WIDTH, HEIGHT = 1440, 720
GMT = 'https://oceania.generic-mapping-tools.org/server/'
NAIF = 'https://naif.jpl.nasa.gov/pub/naif/'
SOURCES = {
    'mercury': {
        'credit': 'NASA / USGS · MESSENGER · Becker et al. (2016) · GMT',
        'url': GMT + 'mercury/mercury_relief/mercury_relief_15m_p.grd',
        'sha256': '8f34b6bc03272e494db77394134c3714aef417cb762b4b120bb698f14279fc15',
        'scale': .5,
    },
    'venus': {
        'credit': 'NASA / USGS · Magellan · Sandwell (2012) · GMT',
        'url': GMT + 'venus/venus_relief/venus_relief_15m_p.grd',
        'sha256': '9bd84a30730bba18e9101d021a46297345258473d1713f9410eb068ef194d8c2',
        'scale': .5,
    },
    'ceres': {
        'credit': 'NASA / JPL · Dawn Gravity Team · DAWN_GRAV_SPC_0256ICQ_V2',
        'url': NAIF + 'DAWN/kernels/dsk/dawn_ceres_grv_icq0256_v2.bds',
        'sha256': '4adb76b07d87456bb2d06c48604a9e5c4b92cb4485129d43b21ad8d9c08f063f',
        'scale': 1, 'radius': 469700, 'frame': 'IAU_CERES',
    },
    'enceladus': {
        'credit': 'NASA / JPL · Cassini · Park et al. (2024) · SPC ICQ 256',
        'url': NAIF + 'CASSINI/kernels/dsk/cas_enceladus_ssd_spc_0256icq_v1.bds',
        'sha256': 'e608a57a1ffa3f796c84fc7bc6ec6a30e6f85b2aa8217645d0377bdb1d8ed129',
        'scale': .25, 'radius': 252100, 'frame': 'IAU_ENCELADUS',
    },
}


def gmt_grid(path, tmp):
    """Read physical metres. GDAL handles the north/south axis and packed offsets."""
    meta = json.loads(subprocess.check_output(['gdalinfo', '-json', path]))
    if (meta['size'] != [WIDTH, HEIGHT] or
            meta['geoTransform'] != [-180, .25, 0, 90, 0, -.25]):
        raise ValueError('Unexpected GMT projection')
    raw = tmp / 'grid.raw'
    subprocess.run(['gdal_translate', '-q', '-unscale', '-of', 'ENVI', '-ot',
                    'Float32', path, raw], check=True)
    heights = np.fromfile(raw, dtype='=f4').reshape((HEIGHT, WIDTH))
    # The GMT first pixel is at 179.875° W. SPEE starts at 0.125° E.
    return np.roll(heights, WIDTH // 2, axis=1)


def radial_grid(path, source):
    """First intersection of radial rays against the actual SPICE triangular mesh."""
    handle = spice.dasopr(str(path))
    try:
        segment = spice.dskgd(handle, spice.dlabfs(handle))
        frame = spice.frmnam(segment.frmcde)
        if frame != source['frame']:
            raise ValueError('Unexpected body-fixed frame')
    finally:
        spice.dascls(handle)
    lon = np.deg2rad((np.arange(WIDTH) + .5) / 4)
    lat = np.deg2rad(90 - (np.arange(HEIGHT) + .5) / 4)
    values = np.empty((HEIGHT, WIDTH))
    spice.furnsh(str(path))
    try:
        for i in range(0, HEIGHT, 8):
            phi = lat[i:i+8, None]
            unit = np.stack(np.broadcast_arrays(np.cos(phi)*np.cos(lon),
                                               np.cos(phi)*np.sin(lon), np.sin(phi)), -1)
            rays = unit.reshape((-1, 3))
            hit, found = spice.dskxv(False, str(segment.center), [], 0., frame,
                                     rays * (segment.co3max + 10), -rays)
            if not np.all(found):
                raise ValueError('Missing radius at row ' + str(i))
            radii = np.linalg.norm(hit, axis=1).reshape((-1, WIDTH))
            values[i:i+8] = radii * 1000 - source['radius']
    finally:
        spice.unload(str(path))
    return values


def prepare(body, source, tmp):
    name = source['url'].split('/')[-1]
    if len(sys.argv) > 1:
        path = Path(sys.argv[1]) / name
    else:
        path = tmp / name
        urllib.request.urlretrieve(source['url'], path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != source['sha256']:
        raise ValueError('Unexpected source revision for ' + body)
    metres = radial_grid(path, source) if 'radius' in source else gmt_grid(path, tmp)
    samples = np.rint(metres / source['scale'])
    if not np.isfinite(samples).all() or np.max(np.abs(samples)) >= 32768:
        raise ValueError('Invalid sample in ' + body)
    data = samples.astype('<i2').tobytes()
    atlas = dict(source, id=body, width=WIDTH, height=HEIGHT, littleEndian=True,
                 gridHash=hashlib.sha256(data).hexdigest(),
                 int16=base64.b64encode(data).decode('ascii'))
    (OUTPUT / (body+'DEM.json')).write_text(
        json.dumps(atlas, separators=(',', ':'), ensure_ascii=False)+'\n', encoding='utf8')
    print(body, 'metres', float(metres.min()), float(metres.max()), atlas['gridHash'], flush=True)


if __name__ == '__main__':
    for body, source in SOURCES.items():
        with tempfile.TemporaryDirectory() as folder:
            prepare(body, source, Path(folder))
