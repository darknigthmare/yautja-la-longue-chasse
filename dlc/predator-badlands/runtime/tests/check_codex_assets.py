#!/usr/bin/env python3
"""Verify shipped Codex originals and runtime exports, without art approval claims."""
import hashlib
import json
from pathlib import Path
from PIL import Image

RUNTIME = Path(__file__).resolve().parents[1]
ROOT = RUNTIME.parents[2]


def check(path, entry, alpha=False):
    content = path.read_bytes()
    assert hashlib.sha256(content).hexdigest() == entry['sha256'], f'Hash mismatch: {path}'
    with Image.open(path) as image:
        assert image.size == (entry['width'], entry['height']), f'Dimensions: {path}'
        image.load()
        if alpha:
            assert 'A' in image.getbands(), f'Missing alpha: {path}'
            channel = image.getchannel('A')
            assert channel.getextrema()[0] == 0 and channel.getextrema()[1] > 16, f'Empty or opaque sprite: {path}'
            box = channel.point(lambda value: 255 if value > 16 else 0).getbbox()
            assert box and box[0] > 0 and box[1] > 0 and box[2] < image.width and box[3] < image.height, f'Clipped silhouette: {path}'


sprites = json.loads((RUNTIME / 'new-sprites.json').read_text())['sprites']
backdrops = json.loads((RUNTIME / 'new-backdrops.json').read_text())
assert len(sprites) == 6 and len(backdrops) == 4
assert len({item['id'] for item in sprites + backdrops}) == 10
for item in sprites + backdrops:
    assert item['status'] == 'generated-review-pending'
    check(ROOT / 'public' / item['path'].lstrip('/'), item, item in sprites)
    export = item.get('runtime')
    if export:
        check(RUNTIME / export['path'], export, item in sprites)

source = (RUNTIME / 'codex-data.js').read_text()
codex, _ = json.JSONDecoder().raw_decode(source.split('Object.freeze(', 1)[1])
ids = {item['id'] for item in codex['entries']}
sources = {item['id'] for item in codex['sources']}
assert len(ids) == len(codex['entries']) == 26
assert len(sources) == len(codex['sources'])
for entry in codex['entries']:
    assert set(entry['sourceIds']) <= sources, entry['id']
    assert entry['artStatus'] in codex['statusLabels'], entry['id']
    assert entry['gameplayStatus'] in codex['statusLabels'], entry['id']
print(f'PASS: {len(sprites)} sprite originals/exports, {len(backdrops)} backdrop originals/exports, 26 codex entries, hashes/dimensions/alpha/statuses.')
