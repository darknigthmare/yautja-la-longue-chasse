#!/usr/bin/env python3
"""Read-only review contact sheets from the current compiled series03 assets.

Only the files in this review folder are written. Character and source pixels
are read unchanged; previews use a uniform rig scale and native aspect ratios.
"""
from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
PROD = HERE.parent
ROOT = PROD.parent.parent
FONT = Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
BOLD = Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
BG = (225, 228, 229)
CARD = (245, 246, 246)
INK = (26, 34, 39)
MUTED = (80, 91, 97)
ACCENT = (58, 83, 88)


def font(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), size)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def wrap(draw, text, f, width):
    lines = []
    line = ''
    for word in text.split():
        candidate = (line + ' ' + word).strip()
        if line and draw.textlength(candidate, font=f) > width:
            lines.append(line)
            line = word
        else:
            line = candidate
    if line:
        lines.append(line)
    return lines


def rgba(path):
    return Image.open(path).convert('RGBA')


def contained(canvas, path, box):
    x, y, w, h = box
    im = rgba(path)
    im.thumbnail((w, h), Image.Resampling.LANCZOS)
    canvas.paste(im, (x + (w - im.width) // 2, y + (h - im.height) // 2), im)


def assembled(canvas, row, center_x, baseline, scale):
    im = rgba(row['full'])
    bbox = im.getchannel('A').getbbox()
    im = im.crop(bbox)
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.Resampling.LANCZOS)
    # The exporter uses the same 1024x1536 preview canvas and foot y=1464.
    x = round(center_x - 512 * scale + bbox[0] * scale)
    y = round(baseline - 1464 * scale + bbox[1] * scale)
    canvas.paste(im, (x, y), im)


def body(canvas, row, center_x, baseline, scale):
    im = rgba(row['body'])
    rig_height = row['rig_height']
    body_scale = (rig_height * 4 * scale) / im.height
    im = im.resize((max(1, round(im.width * body_scale)), max(1, round(im.height * body_scale))), Image.Resampling.LANCZOS)
    canvas.paste(im, (round(center_x - im.width / 2), round(baseline - im.height)), im)


def read_rows():
    inv = json.loads((PROD / 'reference-inventory.json').read_text())
    mapping = {s['id']: (ref, s) for ref in inv['references'] for s in ref['subjects']}
    rows = []
    for cp in (PROD / 'compiled').glob('*.json'):
        c = json.loads(cp.read_text())
        vid = c['variant']['id']
        ref, subject = mapping[vid]
        layout = json.loads((PROD / 'layouts' / f'{vid}.json').read_text())
        row = {
            'id': vid,
            'label': subject['label'],
            'numbers': ref.get('referenceNumbers', []),
            'reference': PROD / 'source' / ref['filename'],
            'additional_references': [PROD / 'source' / n for n in ref.get('additional_filenames', [])],
            'full': ROOT / 'public' / c['variant']['fullBodySrc'].lstrip('/'),
            'body': ROOT / 'public/assets/user-variants' / vid / 'body-source.png',
            'compiled': cp,
            'body_parts': c['verification']['bodyPartCount'],
            'gear': c['verification']['gearCount'],
            'weapons': c['verification']['weaponCount'],
            'rig_height': float(layout.get('rigHeight', 342)),
        }
        rows.append(row)
    return sorted(rows, key=lambda r: (min(r['numbers'], default=999), r['id']))


def comparisons(rows):
    page_w, page_h = 2400, 2740
    margin, gap = 28, 24
    card_w, card_h = (page_w - margin * 2 - gap) // 2, 840
    title_font, label_font = font(36, True), font(27, True)
    text_font, sub_font = font(22), font(20)
    image_w = (card_w - 72) // 3
    widest = max(rgba(r['full']).getchannel('A').getbbox()[2] - rgba(r['full']).getchannel('A').getbbox()[0] for r in rows)
    scale = min(556 / 1368, (image_w - 12) / widest)
    files = []
    pages = math.ceil(len(rows) / 6)
    for page in range(pages):
        out = Image.new('RGB', (page_w, page_h), BG)
        draw = ImageDraw.Draw(out)
        draw.text((margin, 20), 'Yautja · Série 03 — références et modularité', font=title_font, fill=INK)
        draw.text((margin, 68), f'Planche {page + 1}/{pages} · Assemblages candidats · Fidélité 1:1 à valider', font=text_font, fill=MUTED)
        for index, row in enumerate(rows[page * 6:page * 6 + 6]):
            x = margin + (index % 2) * (card_w + gap)
            y = 116 + (index // 2) * (card_h + 24)
            draw.rounded_rectangle((x, y, x + card_w, y + card_h), radius=12, fill=CARD)
            numbers = ', '.join(str(n) for n in row['numbers'])
            label = f"{numbers} · {row['label']}"
            for k, line in enumerate(wrap(draw, label, label_font, card_w - 36)[:2]):
                draw.text((x + 18, y + 15 + k * 32), line, font=label_font, fill=INK)
            weapon_label = 'arme' if row['weapons'] == 1 else 'armes'
            counts = f"{row['body_parts']} parties du corps · {row['gear']} équipements · {row['weapons']} {weapon_label}"
            draw.text((x + 18, y + 85), counts, font=text_font, fill=ACCENT)
            cols = [x + 18 + j * (image_w + 18) for j in range(3)]
            headings = ['Référence originale', 'Assemblage modularisé', 'Base sans équipement']
            for col, heading in zip(cols, headings):
                draw.text((col, y + 128), heading, font=sub_font, fill=MUTED)
            baseline = y + 762
            originals = [row['reference']] + row['additional_references']
            if len(originals) == 1:
                contained(out, originals[0], (cols[0], y + 174, image_w, 588))
            else:
                thumb_h = (588 - 12 * (len(originals) - 1)) // len(originals)
                for j, original in enumerate(originals):
                    contained(out, original, (cols[0], y + 174 + j * (thumb_h + 12), image_w, thumb_h))
            assembled(out, row, cols[1] + image_w // 2, baseline, scale)
            body(out, row, cols[2] + image_w // 2, baseline, scale)
            draw.text((x + 18, y + 796), row['id'], font=font(17), fill=MUTED)
        draw.text((margin, page_h - 36), 'Corps et assemblages à échelle de rig uniforme. Les surfaces cachées et vues absentes restent des reconstructions candidates.', font=font(19), fill=MUTED)
        path = HERE / f'comparison-{page + 1:02d}.png'
        out.save(path, optimize=True)
        files.append(path)
    return files


def overview(rows):
    cols, cell_w, cell_h = 6, 390, 550
    width, height = cols * cell_w + 48, math.ceil(len(rows) / cols) * cell_h + 126
    out = Image.new('RGB', (width, height), BG)
    draw = ImageDraw.Draw(out)
    draw.text((24, 18), f'Yautja · Série 03 — {len(rows)} assemblages modulaires candidats', font=font(34, True), fill=INK)
    draw.text((24, 66), 'Personnages complets réassemblés depuis les parties séparées · validation artistique restant ouverte', font=font(23), fill=MUTED)
    widest = max(rgba(r['full']).getchannel('A').getbbox()[2] - rgba(r['full']).getchannel('A').getbbox()[0] for r in rows)
    scale = min(427 / 1368, (cell_w - 30) / widest)
    for i, row in enumerate(rows):
        x = 24 + (i % cols) * cell_w
        y = 116 + (i // cols) * cell_h
        draw.rounded_rectangle((x, y, x + cell_w - 12, y + cell_h - 12), radius=10, fill=CARD)
        assembled(out, row, x + (cell_w - 12) // 2, y + 445, scale)
        numbers = ', '.join(str(n) for n in row['numbers'])
        for k, line in enumerate(wrap(draw, f"{numbers} · {row['label']}", font(18, True), cell_w - 32)[:2]):
            draw.text((x + 10, y + 460 + k * 23), line, font=font(18, True), fill=INK)
        weapon_label = 'arme' if row['weapons'] == 1 else 'armes'
        draw.text((x + 10, y + 512), f"15 corps + {row['gear']} équip. + {row['weapons']} {weapon_label}", font=font(17), fill=MUTED)
    path = HERE / 'series03-assemblies-overview.png'
    out.save(path, optimize=True)
    return path


def main():
    rows = read_rows()
    if not rows:
        raise SystemExit('No compiled characters found')
    files = comparisons(rows) + [overview(rows)]
    manifest = {
        'scope': 'read-only visual comparison of currently compiled series03 candidates',
        'reviewDate': '2026-12-07',
        'characterCount': len(rows),
        'artStatus': 'generated-unvalidated',
        'canonicalFidelity': 'not-certified-1-to-1',
        'uniformRigScale': True,
        'sourcePixelsModified': False,
        'files': [{'path': str(p.relative_to(ROOT)), 'sha256': sha(p)} for p in files],
        'characters': [{
            'id': r['id'], 'referenceNumbers': r['numbers'], 'name': r['label'],
            'bodyParts': r['body_parts'], 'equipment': r['gear'], 'weapons': r['weapons'],
            'inputs': [{'path': str(p.relative_to(ROOT)), 'sha256': sha(p)} for p in [r['reference'], *r['additional_references'], r['full'], r['body'], r['compiled']]],
        } for r in rows],
    }
    (HERE / 'comparison-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'characters': len(rows), 'pages': len(files) - 1, 'files': [str(p.relative_to(ROOT)) for p in files]}, ensure_ascii=False))


if __name__ == '__main__':
    main()
