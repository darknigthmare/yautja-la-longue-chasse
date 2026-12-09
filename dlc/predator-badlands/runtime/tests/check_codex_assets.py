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
# Historical delivery counts remain unchanged. The final-screen additions have
# their own receipt so later production does not rewrite the previous evidence.
assert len(sprites) == 6 and len(backdrops) == 4
assert len({item['id'] for item in sprites + backdrops}) == 10
screen_sprites = json.loads((RUNTIME / 'screen-sprites-20261209.json').read_text())['sprites']
screen_backdrops = json.loads((RUNTIME / 'screen-backdrops-20261209.json').read_text())['backdrops']
assert len(screen_sprites) == 7 and len(screen_backdrops) == 1
screen_items = screen_sprites + screen_backdrops
assert len({item['id'] for item in sprites + backdrops + screen_items}) == 18
receipt = json.loads((ROOT / 'art-source/predator-badlands/screen-20261209/generation.json').read_text())
assert {item['id'] for item in receipt['assets']} == {item['id'] for item in screen_items}
native = json.loads((ROOT / 'app/game/data/badlandsScreenAssets20261209.json').read_text())
assert len(native['assets']) == 8
assert all(not item['preferredVersion'] and not item['humanArtValidated'] and not item['rigReady'] for item in native['assets'])
assert all(url.startswith('https://') for item in native['assets'] for url in item['sourceReferences']), 'Native source links must open outside the application route'
assert {item['sha256'] for item in native['assets']} == {item['sha256'] for item in screen_items}
for item in screen_items:
    assert item['fidelityValidated'] is False and item['isOfficialReference'] is False
    assert item['status'] == 'generated-review-pending'
    assert item['screenReferenceIds'] and all(ref.startswith('badlands-screen-') for ref in item['screenReferenceIds'])
    check(ROOT / 'public' / item['path'].lstrip('/'), item, item in screen_sprites)
    check(RUNTIME / item['runtime']['path'], item['runtime'], item in screen_sprites)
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
screen_refs = {item['id']: item for item in codex['screenReferences']}
assert len(ids) == len(codex['entries']) == 26
assert len(sources) == len(codex['sources'])
assert len(screen_refs) == len(codex['screenReferences']) == 20
for item in screen_items:
    assert set(item['screenReferenceIds']) <= screen_refs.keys(), item['id']
    for reference in item['references']:
        canonical = screen_refs[reference['id']]
        assert reference['sha256'] == canonical['sha256'], reference['id']
for entry in codex['entries']:
    assert set(entry['sourceIds']) <= sources, entry['id']
    assert set(entry.get('screenReferenceIds', [])) <= screen_refs.keys(), entry['id']
    assert entry['artStatus'] in codex['statusLabels'], entry['id']
    assert entry['gameplayStatus'] in codex['statusLabels'], entry['id']
print(f'PASS: historical {len(sprites)} sprites/{len(backdrops)} backdrops; new {len(screen_sprites)} sprites/{len(screen_backdrops)} backdrop; 8 provisional native records; 26 codex entries; hashes/dimensions/alpha/statuses.')
