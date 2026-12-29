"""Spatial index of openly licensed OIN imagery. No pixels, names, email
addresses, arbitrary URLs or titles are stored. Usage from repository root
  python3 scripts/spee-aerial.py --pages /tmp/oin-speE
"""
import argparse
import collections
import hashlib
import json
import math
from pathlib import Path
import re
import struct
import subprocess
import zlib

URL = "https://api.openaerialmap.org/meta?limit=100&page="
FILTER = re.compile(r"https?://oin-hotosm-temp\.s3(?:[.-]us-east-1)?\.amazonaws\.com/([a-f0-9]{24})/(\d{1,5})/([a-f0-9]{24})\.tif")
CREDIT = "Contributeurs de l’Open Imagery Network · OpenAerialMap / HOT · CC BY 4.0 · catalogue et vues recadrées"


def page(root, number):
    path = root / f"{number:04d}.json"
    if path.exists():
        return json.loads(path.read_text())
    for endpoint in [URL+str(number), f"https://api.openaerialmap.org/meta?page={number}&limit=100",
                     URL+str(number)+"&fields=uuid,bbox,gsd,acquisition_start", URL+str(number)+"&order_by=asc"]:
        raw = subprocess.check_output([
            "curl", "--retry", "4", "--compressed", "--max-time", "65", "--max-filesize", str(80 * 1024**2),
            "--silent", "--show-error", "--fail", endpoint])
        data = json.loads(raw)
        meta = data["meta"]
        if meta["license"] != "CC-BY 4.0":
            raise ValueError(f"Vérifier les droits de la page {number}")
        if int(meta["page"]) == number and int(meta["limit"]) == 100:
            break
    else:
        raise ValueError(f"Vérifier la pagination {number}, page reçue {meta['page']}")
    tiles = []
    for r in data["results"]:
        match = FILTER.fullmatch(r.get("uuid", ""))
        bounds = r.get("bbox", [])
        if not match or len(bounds) != 4 or not all(isinstance(v, (int, float)) and math.isfinite(v) for v in bounds):
            continue
        w, s, e, n = bounds
        if not -180 <= w < e <= 180 or not -85 <= s < n <= 85 or e-w > 3 or n-s > 3:
            continue
        resolution = r.get("gsd") or 0
        if not isinstance(resolution, (int, float)) or not math.isfinite(resolution):
            continue
        # Older records sometimes express pixel size in geographic degrees.
        if 0 < resolution < .0005:
            resolution *= 111320 * math.cos((s+n) * math.pi/360)
        if not 0 < resolution < 8:
            continue
        try:
            year = int(r["acquisition_start"][:4])
        except (ValueError, KeyError, TypeError):
            year = 0
        layer = int(match[2])
        if layer > 65535:
            continue
        tiles.append([*[round(x*1e7) for x in bounds], min(255, max(0, year-1900)),
                      max(1, round(1000*resolution)), match[1], layer, match[3]])
    result = [meta["found"], len(data["results"]), tiles]
    path.write_text(json.dumps(result, separators=(",", ":")))
    return result


def gather(root):
    root.mkdir(exist_ok=True, parents=True)
    total = page(root, 1)[0]
    tiles = {}
    seen = 0
    for i in range(1, math.ceil(total/100)+1):
        _, count, rows = page(root, i)
        for t in rows:
            tiles[tuple(t[-3:])] = t
        seen += count
        if i%10 == 0:
            print(f"{seen}/{total} · {len(tiles)} références géographiques", flush=True)
    return list(tiles.values()), seen


def build(tiles, seen):
    boxes = collections.defaultdict(list)
    records = bytearray()
    for i, t in enumerate(tiles):
        w, s, e, n, year, mm, bucket, layer, image = t
        records.extend(struct.pack("<iiiiBHH12s12s", w, s, e, n, year, mm, layer, bytes.fromhex(bucket), bytes.fromhex(image)))
        for y in range(math.floor(s/1e7), math.ceil(n/1e7)):
            for x in range(math.floor(w/1e7), math.ceil(e/1e7)):
                boxes[(y+90)*360+x+180].append(i)
    indexes = [i for k in sorted(boxes) for i in boxes[k]]
    if len(tiles) >= 65536 or not len(tiles):
        raise ValueError("Nombre de relevés incompatible")
    headers = bytearray()
    offset = 0
    for k in sorted(boxes):
        headers.extend(struct.pack("<HHI", k, len(boxes[k]), offset))
        offset += len(boxes[k])
    plain = headers + struct.pack(f"<{len(indexes)}H", *indexes) + records
    packed = zlib.compress(plain, 9)
    name = "relief/aerien.bin"
    path = Path("public/game/spee") / name
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_bytes(packed)
    meta = dict(credit=CREDIT, source="https://openaerialmap.org/about/", url=URL,
                records=len(tiles), inspected=seen, cells=len(boxes), indices=len(indexes), raw=len(plain),
                file=name, size=len(packed), sha256=hashlib.sha256(packed).hexdigest())
    Path("app/game/spee/data/aerial.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False)+"\n")
    print(meta)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pages", type=Path, required=True, help="Cache local des seules références géographiques")
    build(*gather(parser.parse_args().pages))
