"""Rebuild the offline elevation grids with Python 3 (standard library)."""
import base64
import hashlib
import io
import json
import math
import struct
import urllib.request
import zipfile
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "app/game/spee/data"
SRTM = ("https://raw.githubusercontent.com/graphhopper/graphhopper/"
        "0259d12b51ec924f397cdcbf4d6f2f49cec6e562/core/files/N43E007.hgt.zip")
ETOPO = ("https://raw.githubusercontent.com/ajnisbet/opentopodata/"
         "2f365f8d9018aea7b3d70a762bc8c29515c9dd1b/tests/data/datasets/"
         "test-etopo1-resampled-1deg/ETOPO1_Ice_g_geotiff.resampled-1deg.tif")
COP30 = ("https://raw.githubusercontent.com/radiopath/testfiles/"
         "72cacdc6d64636d11c99cd599bc214734f94dbfa/srtm1/N47E009.hgt")
VOID = -32768


def fetch(url, expected, limit=2_000_000):
    with urllib.request.urlopen(url, timeout=60) as response:
        data = response.read(limit)
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Unverified source {url}")
    return data


def write(name, grid, **metadata):
    width = len(grid[0])
    binary = b"".join(struct.pack(f">{width}h", *row) for row in grid)
    payload = dict(metadata, width=width, height=len(grid),
                   int16BE=base64.b64encode(binary).decode("ascii"))
    path = OUTPUT / f"elevation{name}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(name, path.stat().st_size, hashlib.sha256(binary).hexdigest())


def regional():
    data = fetch(SRTM, "ba877c24063e98b0d73684b811c880ef89010258588c48ecabd1c0da739ce3cb")
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        raw = archive.read("N43E007.hgt")
    # Upper half, including both boundary nodes. Each row runs west to east.
    rows = list(struct.iter_unpack(">1201h", raw))[:601]
    output = [list(row) for row in rows]
    filled = missing = 0
    for y, row in enumerate(rows):
        for x, h in enumerate(row):
            if h != VOID:
                continue
            # Only original neighbours, no recursive propagation across voids.
            weight = total = 0
            for j in range(max(0, y - 4), min(601, y + 5)):
                for i in range(max(0, x - 4), min(1201, x + 5)):
                    d2 = (i - x) ** 2 + (j - y) ** 2
                    if d2 <= 16 and rows[j][i] != VOID:
                        total += rows[j][i] / d2
                        weight += 1 / d2
            if weight:
                output[y][x] = round(total / weight)
                filled += 1
            else:
                missing += 1
    write("Riviera", output, source=SRTM, datum="EGM96",
          credit="SRTM data courtesy of the U.S. Geological Survey. NASA/NGA, February 2000.",
          west=7, north=44, samplesPerDegree=1200, filled=filled, missing=missing)


def vaduz():
    # Copernicus GLO-30, already resampled into HGT layout by radiopath.
    raw = fetch(COP30, "cab85ff4f6e564b5c9bfe6c87584effbfdf9ab7a8b08d32cb5df5f6ee7de467a", 26_000_000)
    # 9.42..9.62 east, 47.04..47.24 north. Keep the 1 arcsecond posts.
    rows = [struct.unpack_from(">721h", raw, 2 * (y * 3601 + 1512)) for y in range(2736, 3457)]
    write("Vaduz", rows, source=COP30, datum="EGM2008",
          credit="produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence "
                 "and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; "
                 "all rights reserved",
          notice="The organisations in charge of the Copernicus programme by law or by delegation "
                 "do not incur any liability for any use of the Copernicus WorldDEM-30",
          licence="https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf",
          west=9.42, north=47.24, samplesPerDegree=3600)


def world():
    data = fetch(ETOPO, "98abba252a7c03fa19b99c620cbb826c3a2f3cc49fc3183bd828aa1f1d57dc63")
    # These offsets are specific to the hash-checked, uncompressed GeoTIFF.
    # EPSG:4326, first pixel centre (-180, 90), 1 degree, contiguous strips.
    samples = list(struct.iter_unpack("<361f", data[772:]))
    if len(samples) != 181 or not all(math.isfinite(h) for row in samples for h in row):
        raise ValueError("Unexpected ETOPO1 layout")
    # The last column repeats the antimeridian. Use the western copy for both.
    grid = [[round(h) for h in row[:-1]] for row in samples]
    write("World", grid, source=ETOPO, datum="sea level",
          credit="ETOPO1 Ice Surface, NOAA/NCEI. Resampled to 1 degree by Open Topo Data.",
          west=-180, north=90, samplesPerDegree=1)


if __name__ == "__main__":
    regional()
    world()
    vaduz()
