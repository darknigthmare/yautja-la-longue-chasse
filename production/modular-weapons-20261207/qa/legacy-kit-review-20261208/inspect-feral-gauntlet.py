"""One-off native surface proof; writes QA only, without invoking the production compiler."""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent
SPEC = ROOT / 'production/modular-weapons-20261207/continuation-20261208/feral-gauntlet-spec.json'
spec = json.loads(SPEC.read_text())
source = ROOT / spec['source']
source_bytes = source.read_bytes()
image = Image.open(source).convert('RGBA')
rgba = np.array(image)
h, w = rgba.shape[:2]
visible = rgba[:, :, 3] > 0
yy, xx = np.indices((h, w), dtype=float)
xx += .5
yy += .5
owners = np.full((h, w), -1, dtype=np.int16)
remainder = [i for i, p in enumerate(spec['parts']) if p['region']['type'] == 'remainder']
assert len(remainder) == 1
for i, part in enumerate(spec['parts']):
    assert part['joint']['type'] == 'fixed'
    if i == remainder[0]:
        continue
    assert part['region']['type'] == 'polygon'
    mask = np.zeros((h, w), dtype=bool)
    points = part['region']['points']
    for j, (xi, yi) in enumerate(points):
        xj, yj = points[j - 1]
        if yi != yj:
            mask ^= ((yi > yy) != (yj > yy)) & (xx < (xj - xi) * (yy - yi) / (yj - yi) + xi)
    owners[visible & (owners == -1) & mask] = i
owners[visible & (owners == -1)] = remainder[0]
rebuilt = np.zeros_like(rgba)
scale = min(700 / w, 760 / h)
sw, sh = round(w * scale), round(h * scale)
sheet = Image.new('RGB', (sw * 2 + 48, (sh + 52) * 2), '#14241d')
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)


def paste(index, art, label):
    x, y = 16 + (index % 2) * (sw + 16), (index // 2) * (sh + 52)
    draw.text((x, y + 6), label, font=font, fill='white')
    bg = Image.new('RGBA', (sw, sh), '#2d4336')
    bg.alpha_composite(art.resize((sw, sh), Image.Resampling.LANCZOS))
    sheet.paste(bg.convert('RGB'), (x, y + 28))


def bounds(selected):
    ys, xs = np.where(selected)
    return [int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1)]


paste(0, image, spec['id'] + ' — master')
parts = []
overlay = rgba.copy()
palette = [(231, 173, 86), (113, 183, 230), (196, 126, 201)]
for i, part in enumerate(spec['parts']):
    selected = owners == i
    assert selected.any()
    rebuilt[selected] = rgba[selected]
    piece = np.zeros_like(rgba)
    piece[selected] = rgba[selected]
    parts.append({'id': part['id'], 'boundsExclusive': bounds(selected), 'positiveAlphaPixels': int(selected.sum()), 'joint': part['joint']})
    overlay[selected, :3] = np.round(rgba[selected, :3] * .55 + np.array(palette[i]) * .45).astype(np.uint8)
    paste(i + 1, Image.fromarray(piece), part['id'] + ' — fixed')
alpha_error = int(np.abs(rebuilt[:, :, 3].astype(int) - rgba[:, :, 3].astype(int)).max())
rgb_error = int(np.abs(rebuilt[visible, :3].astype(int) - rgba[visible, :3].astype(int)).max())
assert alpha_error == rgb_error == 0
assert np.all(owners[visible] >= 0)
assert sum(p['positiveAlphaPixels'] for p in parts) == int(visible.sum())
assert source.read_bytes() == source_bytes
sheet.save(OUT / 'feral-gauntlet-neca-parts-review.png')
bg = Image.new('RGBA', image.size, '#2d4336')
bg.alpha_composite(Image.fromarray(overlay))
bg.convert('RGB').save(OUT / 'feral-gauntlet-neca-ownership.png')
report = {
    'id': spec['id'], 'status': 'PASS', 'partCount': len(parts),
    'source': spec['source'], 'sourceSha256': hashlib.sha256(source_bytes).hexdigest(),
    'specSha256': hashlib.sha256(SPEC.read_bytes()).hexdigest(),
    'dimensions': [w, h], 'sourceUnchanged': True, 'commonSourceScale': 1,
    'positiveAlphaPixels': int(visible.sum()), 'alpha1Pixels': int((rgba[:, :, 3] == 1).sum()),
    'boundsAlphaPositiveExclusive': bounds(visible), 'boundsAlphaAbove1Exclusive': bounds(rgba[:, :, 3] > 1),
    'maxAlphaError': alpha_error, 'maxVisibleChannelError': rgb_error, 'parts': parts,
    'scope': 'Temporary extraction proof only. No canonical mechanics or anatomical side inferred; all native alpha-positive pixels kept.'
}
(OUT / 'feral-gauntlet-native-geometry.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: report[key] for key in ['status', 'partCount', 'positiveAlphaPixels', 'alpha1Pixels']}, ensure_ascii=False))
