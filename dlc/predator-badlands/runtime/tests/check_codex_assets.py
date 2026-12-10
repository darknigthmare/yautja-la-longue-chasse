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

expansion_sprites = json.loads((RUNTIME / 'expansion-sprites-20261209.json').read_text())['sprites']
expansion_backdrops = json.loads((RUNTIME / 'expansion-backdrops-20261209.json').read_text())['backdrops']
expansion_items = expansion_sprites + expansion_backdrops
assert len(expansion_sprites) == 11 and len(expansion_backdrops) == 2
assert len({item['id'] for item in sprites + backdrops + screen_items + expansion_items}) == 31
expansion_receipt = json.loads((ROOT / 'art-source/predator-badlands/expansion-20261209/generation.json').read_text())
assert {item['id'] for item in expansion_receipt['assets']} == {item['id'] for item in expansion_items}
production_refs = {item['id']: item for item in expansion_receipt['productionReferences']}
assert len(production_refs) == 7
expansion_native = json.loads((ROOT / 'app/game/data/badlandsExpansionAssets20261209.json').read_text())
assert len(expansion_native['assets']) == 13
assert all(not item['preferredVersion'] and not item['humanArtValidated'] and not item['rigReady'] for item in expansion_native['assets'])
assert {item['sha256'] for item in expansion_native['assets']} == {item['sha256'] for item in expansion_items}
for item in expansion_items:
    assert item['status'] == 'generated-review-pending'
    assert not item['fidelityValidated'] and not item['humanArtValidated'] and not item['isOfficialReference']
    assert not item['screenReferenceIds'], 'Production concepts and new poses must not be presented as supplied screencaps'
    assert set(item['productionReferenceIds']) <= production_refs.keys()
    assert item['referenceInputs'] and item['prompt']
    for reference in item['referenceInputs']:
        if reference.get('referenceId'):
            canonical = production_refs[reference['referenceId']]
            assert reference['sha256'] == canonical['sha256'] and reference['imageUrl'] == canonical['imageUrl']
        else:
            source_path = reference['sourcePath']
            assert source_path.startswith('public/game/badlands-') and '..' not in source_path
            check(ROOT / source_path, reference)
    check(ROOT / 'public' / item['path'].lstrip('/'), item, item in expansion_sprites)
    check(RUNTIME / item['runtime']['path'], item['runtime'], item in expansion_sprites)
for item in expansion_native['assets']:
    assert bool(item['nativeConsumers']) == item['nativeGameplayConnected']
    assert all(url.startswith('https://') for url in item['sourceReferences'])
    for consumer in item['nativeConsumers']:
        assert consumer.startswith('app/game/') and (ROOT / consumer).is_file(), consumer

source = (RUNTIME / 'codex-data.js').read_text()
continuation = json.loads((RUNTIME / 'continuation-sprites-20261209.json').read_text())['sprites']
assert len(continuation) == 1 and continuation[0]['id'] == 'wristblade_dart'
for item in continuation:
    assert not item['humanArtValidated'] and not item['fidelityValidated'] and not item['isOfficialReference']
    check(ROOT / item['master'], item, True)
    check(RUNTIME / item['runtime']['path'], item['runtime'], True)
    assert all(ref.get('sha256') and not ref['distributed'] for ref in item['references'])
codex, _ = json.JSONDecoder().raw_decode(source.split('Object.freeze(', 1)[1])
ids = {item['id'] for item in codex['entries']}
sources = {item['id'] for item in codex['sources']}
screen_refs = {item['id']: item for item in codex['screenReferences']}
assert len(ids) == len(codex['entries']) == 26
assert len(sources) == len(codex['sources'])
assert len(screen_refs) == len(codex['screenReferences']) == 20
codex_production_refs = {item['id']: item for item in codex['productionReferences']}
assert set(codex_production_refs) == set(production_refs)
for key, reference in production_refs.items():
    assert codex_production_refs[key]['sha256'] == reference['sha256']
for item in screen_items:
    assert set(item['screenReferenceIds']) <= screen_refs.keys(), item['id']
    for reference in item['references']:
        canonical = screen_refs[reference['id']]
        assert reference['sha256'] == canonical['sha256'], reference['id']
for entry in codex['entries']:
    assert set(entry['sourceIds']) <= sources, entry['id']
    assert set(entry.get('screenReferenceIds', [])) <= screen_refs.keys(), entry['id']
    assert set(entry.get('productionReferenceIds', [])) <= production_refs.keys(), entry['id']
    assert entry['artStatus'] in codex['statusLabels'], entry['id']
    assert entry['gameplayStatus'] in codex['statusLabels'], entry['id']
print(f'PASS: historical 10 + screen 8 + expansion {len(expansion_items)} + continuation 1 images; 7 production references; 26 codex entries; hashes/dimensions/alpha/provenance/native consumer declarations.')
