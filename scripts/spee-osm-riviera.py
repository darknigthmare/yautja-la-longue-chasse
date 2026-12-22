#!/usr/bin/env python3
"""Reproduit la carte continue de la Riviera à partir du PBF local de Project OSRM."""
import argparse
import json
from pathlib import Path
import runpy
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'app/game/spee/data'
BOUNDS = [7.394, 43.716, 7.473, 43.764]
ORIGIN = [7.422074, 43.735143]
ZONE = ('riviera', 'Riviera · Cap-d’Ail à Roquebrune', ORIGIN, BOUNDS, [[7.43, 43.7317]])


def generate(source, destination):
    etl = runpy.run_path(str(ROOT / 'scripts/spee-osm-import.py'))
    # This one independently hash-checked regional source exceeds the normal
    # per-neighbourhood budget. Never relax the general or runtime importer.
    etl['LIMITS']['buildings'] = 12500
    exports, manifest = {}, []
    etl['process_source'](source, etl['RIVIERA'], etl['PBF_SHA'], [ZONE], exports, manifest)
    exports['osm-riviera-source.json'] = (json.dumps(manifest[0], ensure_ascii=False, indent=2) + '\n').encode()
    destination.mkdir(parents=True, exist_ok=True)
    for name, data in exports.items():
        (destination / name).write_bytes(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', nargs='?', type=Path, default=ROOT / 'work/spee-osm/monaco.osm.pbf')
    parser.add_argument('--out', type=Path, default=OUT, help='Répertoire de destination des deux JSON.')
    args = parser.parse_args()
    generate(args.source, args.out)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, RuntimeError) as error:
        sys.exit(f'Extraction de la Riviera interrompue. {error}')
