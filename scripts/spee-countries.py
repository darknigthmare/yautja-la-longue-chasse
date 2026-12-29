"""Lightweight coverage lookup for aerial imagery and geographic labels.
/usr/bin/python3 scripts/spee-countries.py /path/to/ne_10m_admin_0_countries.zip
"""
import hashlib
import json
from pathlib import Path
import sys
import zlib

import numpy as np
from osgeo import gdal, ogr, osr

gdal.UseExceptions()
URL = "https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_0_countries.zip"
SHA256 = "ce1ac7036499a0edd641fbc093cd209a98f96a49d2eca8480aaacad35138a7f6"
archive = Path(sys.argv[1]).resolve()
if hashlib.sha256(archive.read_bytes()).hexdigest() != SHA256:
    raise ValueError("Vérifier la version de Natural Earth")

source = ogr.Open("/vsizip/"+str(archive))
layer = source.GetLayer()
world = osr.SpatialReference()
world.ImportFromEPSG(4326)
world.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
res = 120
width, height = 360*res, 180*res
# A temporary in-memory raster, encoded into row offsets + horizontal
# transitions. At runtime the client never decompresses the full 1.8 GB.
ds = gdal.GetDriverByName("MEM").Create("", width, height, 1, gdal.GDT_UInt16)
ds.SetGeoTransform([-180, 1/res, 0, 90, 0, -1/res])
ds.SetProjection(world.ExportToWkt())
catalog = [["", ""]]
for f in layer:
    catalog.append([f["ADM0_A3"], f["NAME_FR"] or f["NAME"]])
# Use an in-memory copy to add a unique consecutive integer to each record.
mem = ogr.GetDriverByName("Memory").CreateDataSource("regions")
copied = mem.CreateLayer("regions", srs=world)
copied.CreateField(ogr.FieldDefn("place", ogr.OFTInteger))
layer.ResetReading()
for i, f in enumerate(layer, 1):
    rec = ogr.Feature(copied.GetLayerDefn())
    rec.SetField("place", i)
    rec.SetGeometry(f.GetGeometryRef())
    copied.CreateFeature(rec)
gdal.RasterizeLayer(ds, [1], copied, options=["ATTRIBUTE=place"])
offsets = [0]
runs = []
for k in range(0, height, 120):
    rows = ds.ReadAsArray(0, k, width, res)
    for row in rows:
        first = np.r_[0, np.flatnonzero(row[:-1] != row[1:])+1]
        offsets.append(offsets[-1]+len(first))
        runs.append(np.column_stack((first, row[first])).astype("<u2").tobytes())

plain = np.asarray(offsets, dtype="<u4").tobytes()+b"".join(runs)
encoded = zlib.compress(plain, 9)
file = "relief/regions.bin"
out = Path("public/game/spee") / file
out.parent.mkdir(exist_ok=True, parents=True)
out.write_bytes(encoded)
meta = dict(file=file, url=URL, credit="Natural Earth · contours administratifs au 1:10 000 000 · domaine public · rééchantillonnage à 30″",
            sourceSha256=SHA256, sha256=hashlib.sha256(encoded).hexdigest(),
            width=width, height=height, size=len(encoded), raw=len(plain), regions=catalog)
Path("app/game/spee/data/countries.json").write_text(json.dumps(meta, separators=(",", ":"), ensure_ascii=False)+"\n")
print(len(catalog)-1, "polygones régionaux,", offsets[-1], "plages,", len(plain), "octets décompressés,", len(encoded), "octets stockés")
