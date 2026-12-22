#!/usr/bin/env python3
"""Build the synchronous SPEE relief grid from the pinned NCAR ETOPO5 archive."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import struct
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'app/game/spee/data/planetRelief.json'
REV = 'ad7bedcc2a14a37f08da1a5ce3f0859ad9e51023'
BASE = f'https://raw.githubusercontent.com/NCAR/geocat-datafiles/{REV}/'
DATA = 'binary_files/ETOPO5.DAT'
SHA = '471d3dd534144aa9a6551fe3e76320a06a45dade6fd8d45f7d6ad981d59f93c3'
LICENSE_SHA = '0dc7f2d972bfa83425ccfa6ecbaf59c93d11424cc629c59477d3ee86c5827d46'
CREDIT = """NOAA NGDC · ETOPO5 · Altitudes et profondeurs mondiales. Ne pas utiliser pour la navigation.
Visualization & Analysis Systems Technologies (2020). Geoscience Community Analysis Toolkit: GeoCAT-datafiles. NSF NCAR Computational and Information Systems Lab. https://doi.org/10.5281/zenodo.6684782
Copyright 2019 University Corporation for Atmospheric Research. Apache License 2.0.
Adaptation SPEE · Origine à 180° O, pôle Sud complété selon la notice NOAA, arrondi à 10 m au-delà de ±100 m et compression différentielle."""


def source(directory, name, digest, fetch):
    path = directory / Path(name).name
    if not path.exists() and fetch:
        with urlopen(BASE + name, timeout=60) as response:
            data = response.read(18_662_401)
    else:
        data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'Empreinte invalide pour {path.name}.')
    if not path.exists():
        directory.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return data


def encode(data):
    """Elias gamma on signed second differences. Bits are emitted MSB first."""
    packed = bytearray()
    word = bits = 0
    above = [0] * 4320
    for y in range(2161):
        # The file begins at the north pole. NOAA explicitly gives 2810 m
        # for the absent south pole. Shift the meridian by exactly 180°.
        row = struct.unpack_from('>4320h', data, y * 8640) if y < 2160 else (2810,) * 4320
        delta = 0
        for x, h in enumerate(row[2160:] + row[:2160]):
            q = h if abs(h) <= 100 else (90 + (abs(h) + 5) // 10) * (1 if h > 0 else -1)
            change = q - above[x]
            residual = change - delta
            above[x] = q
            delta = change
            code = 2 * abs(residual) + (residual >= 0)
            size = 2 * code.bit_length() - 1
            if size > 23:
                raise ValueError('Résidu hors des limites du décodeur.')
            word = (word << size) | code
            bits += size
            while bits >= 8:
                bits -= 8
                packed.append(word >> bits)
                word &= (1 << bits) - 1
    if bits:
        packed.append(word << (8 - bits))
    return base64.b64encode(packed).decode('ascii')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dir', type=Path, default=ROOT / 'work/spee-relief')
    parser.add_argument('--fetch', action='store_true', help='Télécharger les sources manquantes.')
    parser.add_argument('--check', action='store_true', help='Comparer sans remplacer le JSON.')
    args = parser.parse_args()
    data = source(args.dir, DATA, SHA, args.fetch)
    licence = source(args.dir, 'LICENSE', LICENSE_SHA, args.fetch)
    grid = {
        'source': 'NOAA ETOPO5', 'url': BASE + DATA, 'sourceSha256': SHA,
        'credit': CREDIT, 'licenseText': licence.decode('utf-8'),
        'width': 4320, 'height': 2161, 'samplesPerDegree': 12,
        'north': 90, 'west': -180, 'gamma': encode(data),
    }
    encoded = (json.dumps(grid, ensure_ascii=False, separators=(',', ':')) + '\n').encode()
    if args.check:
        if encoded != OUT.read_bytes():
            parser.error('Données distribuées différentes du résultat de la préparation.')
    else:
        OUT.write_bytes(encoded)
    print(f'{len(encoded):,} octets · {hashlib.sha256(encoded).hexdigest()}')


if __name__ == '__main__':
    main()
