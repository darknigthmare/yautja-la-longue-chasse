#!/usr/bin/env python3
"""Compact the two public Copernicus coverage lists into one 1° index.

Use tileList.txt from https://copernicus-dem-30m.s3.amazonaws.com/ and
https://copernicus-dem-90m.s3.amazonaws.com/ as positional arguments.
"""
from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import json
import re


def addresses(path, spacing):
    data = path.read_bytes()
    pattern = re.compile(r'Copernicus_DSM_COG_' + spacing +
                         r'_([NS])(\d{2})_00_([EW])(\d{3})_00_DEM')
    grid = set()
    for line in data.decode('ascii').splitlines():
        record = pattern.fullmatch(line)
        if not record:
            raise ValueError(f'Identifiant de dalle inconnu dans {path}')
        ns, y, ew, x = record.groups()
        lat = int(y) * (1 if ns == 'N' else -1)
        lon = int(x) * (1 if ew == 'E' else -1)
        index = (lat + 90) * 360 + lon + 180
        if not (-90 <= lat < 90 and -180 <= lon < 180) or index in grid:
            raise ValueError(f'Dalle en double ou hors limites {line}')
        grid.add(index)
    if not grid:
        raise ValueError('Index vide')
    return grid, {'sha256': sha256(data).hexdigest(), 'tiles': len(grid)}


def compile_index(glo30, glo90):
    # One bit per address for GLO-30, plus the small set exclusive to GLO-90.
    fine, a = addresses(glo30, '10')
    coarse, b = addresses(glo90, '30')
    mask = bytearray(180 * 360 // 8)
    for index in fine:
        mask[index >> 3] |= 1 << (index & 7)
    return dict(glo30=a, glo90=b, fallback=sorted(coarse - fine), cover=b64encode(mask).decode())


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('glo30', type=Path)
    cli.add_argument('glo90', type=Path)
    result = compile_index(**vars(cli.parse_args()))
    dest = Path(__file__).resolve().parents[1] / 'app/game/spee/data/copernicus.json'
    dest.write_text(json.dumps(result, separators=(',', ':')) + '\n')
    print(result['glo30'], result['glo90'], len(result['fallback']), 'dalles GLO-90 seules')
