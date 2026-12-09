"""Independent temporary geometry check. Writes QA proof only; no runtime catalogue or sprites."""
import copy
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent
SPECS = ROOT / 'production/modular-weapons-20261207/continuation-20261208/legacy-kit-specs.json'
SNAPSHOT = ROOT / 'production/modular-weapons-20261207/continuation-20261208/existing-catalogue.json'
palette = [(231, 173, 86), (113, 183, 230), (196, 126, 201), (149, 211, 126), (230, 129, 116)]
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
except OSError:
    font = ImageFont.load_default()


def region_mask(region, x, y):
    if region['type'] == 'rect':
        return (x >= region['x']) & (x < region['x'] + region['width']) & (y >= region['y']) & (y < region['y'] + region['height'])
    if region['type'] == 'polygon':
        inside = np.zeros(x.shape, dtype=bool)
        points = region['points']
        for i, (xi, yi) in enumerate(points):
            xj, yj = points[i - 1]
            if yi == yj:
                continue
            inside ^= ((yi > y) != (yj > y)) & (x < (xj - xi) * (y - yi) / (yj - yi) + xi)
        return inside
    raise ValueError(region)


snapshot = json.loads(SNAPSHOT.read_text())
assets = {a['id']: a for a in snapshot['assets']}
specs = json.loads(SPECS.read_text())
rows = []
for spec in specs:
    source = ROOT / spec['source']
    before_bytes = source.read_bytes()
    image = Image.open(source).convert('RGBA')
    rgba = np.array(image)
    h, w = rgba.shape[:2]
    visible = rgba[:, :, 3] > 0
    yy, xx = np.indices((h, w), dtype=float)
    xx += .5
    yy += .5
    owners = np.full((h, w), -1, dtype=np.int16)
    definitions = spec['parts']
    remainder = next(i for i, part in enumerate(definitions) if part['region']['type'] == 'remainder')
    assert sum(p['region']['type'] == 'remainder' for p in definitions) == 1
    for i, part in enumerate(definitions):
        if i == remainder:
            continue
        chosen = visible & (owners == -1) & region_mask(part['region'], xx, yy)
        owners[chosen] = i
    owners[visible & (owners == -1)] = remainder
    rebuilt = np.zeros_like(rgba)
    parts = []
    a = assets[spec['id']]
    assert hashlib.sha256(before_bytes).hexdigest() == a['sha256']
    for key in ['pivot', 'registration', 'muzzle', 'projectileRotationDegrees', 'referenceIds', 'sourceUrls']:
        assert spec.get(key) == a.get(key), (spec['id'], key)
    scale = min(820 / w, 640 / h)
    sw, sh = round(w * scale), round(h * scale)
    sheet = Image.new('RGB', (sw * 2 + 48, (sh + 52) * ((len(definitions) + 2) // 2)), '#14241d')
    draw = ImageDraw.Draw(sheet)

    def paste(index, art, label):
        col, row = index % 2, index // 2
        x, y = 16 + col * (sw + 16), row * (sh + 52)
        draw.text((x, y + 6), label, font=font, fill='white')
        backdrop = Image.new('RGBA', (sw, sh), '#2d4336')
        backdrop.alpha_composite(art.resize((sw, sh), Image.Resampling.LANCZOS))
        sheet.paste(backdrop.convert('RGB'), (x, y + 28))

    paste(0, image, spec['id'] + ' — master')
    overlay = rgba.copy()
    for i, part in enumerate(definitions):
        selected = owners == i
        assert selected.any(), (spec['id'], part['id'])
        rebuilt[selected] = rgba[selected]
        piece = np.zeros_like(rgba)
        piece[selected] = rgba[selected]
        y_values, x_values = np.where(selected)
        bounds = {'x': int(x_values.min()), 'y': int(y_values.min()), 'width': int(x_values.max() - x_values.min() + 1), 'height': int(y_values.max() - y_values.min() + 1)}
        parts.append({'id': part['id'], 'sourceRect': bounds, 'positiveAlphaPixels': int(selected.sum()), 'joint': copy.deepcopy(part['joint'])})
        color = np.array(palette[i % len(palette)])
        overlay[selected, :3] = np.round(rgba[selected, :3] * .55 + color * .45).astype(np.uint8)
        paste(i + 1, Image.fromarray(piece), part['id'] + ' — fixed')
    alpha_error = int(np.abs(rebuilt[:, :, 3].astype(int) - rgba[:, :, 3].astype(int)).max())
    rgb_error = int(np.abs(rebuilt[visible, :3].astype(int) - rgba[visible, :3].astype(int)).max())
    assert alpha_error == rgb_error == 0
    assert np.all(owners[visible] >= 0)
    assert source.read_bytes() == before_bytes
    sheet.save(OUT / (spec['id'] + '-parts-review.png'))
    bg = Image.new('RGBA', image.size, '#2d4336')
    bg.alpha_composite(Image.fromarray(overlay))
    bg.resize((sw, sh), Image.Resampling.LANCZOS).convert('RGB').save(OUT / (spec['id'] + '-ownership.png'))
    rows.append({'id': spec['id'], 'modelId': spec['modelId'], 'sourceSha256': a['sha256'], 'dimensions': [w, h], 'sourceUnchanged': True,
                 'metadataExact': True, 'positiveAlphaPixels': int(visible.sum()), 'fringeAlpha1to127Pixels': int(((rgba[:, :, 3] > 0) & (rgba[:, :, 3] < 128)).sum()),
                 'parts': parts, 'maxAlphaError': alpha_error, 'maxVisibleChannelError': rgb_error, 'commonSourceScale': 1,
                 'reviewImageScale': scale, 'status': 'PASS'})
report = {'status': 'PASS', 'specCount': len(specs), 'modelCount': len(set(s['modelId'] for s in specs)), 'partCount': sum(len(s['parts']) for s in specs),
          'specSha256': hashlib.sha256(SPECS.read_bytes()).hexdigest(), 'catalogueSnapshotSha256': hashlib.sha256(SNAPSHOT.read_bytes()).hexdigest(),
          'scope': 'Temporary independent extraction/recomposition proof; no production compiler or registry write, no canonical fidelity certification.', 'results': rows}
(OUT / 'native-geometry-review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: report[key] for key in ['status', 'specCount', 'modelCount', 'partCount']}, ensure_ascii=False))
