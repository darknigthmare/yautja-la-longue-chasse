"""Rebuild the field HUD from the same front shell that is fitted to the hunter."""
from pathlib import Path
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
DATA = ROOT / 'app/game/data'
OUT = ROOT / 'public/game/interface/v214/biomasks'
CELL, COLS, ROWS = 80, 8, 4


def catalog():
    editions = []
    for name in ('biomaskEditions', 'biomaskEditionsArchives'):
        for item in json.loads((DATA / f'{name}.json').read_text()):
            face = item.get('rig') or next((v['file'] for v in item['views'] if v['view'] == 'F'), None)
            if face and item.get('placement'):
                editions.append((f"mask-edition-{item['id']}-{item['edition']}", face))
    return sorted(editions)


def thumbnail(path):
    image = Image.open(ROOT / 'public' / path.lstrip('/')).convert('RGBA')
    alpha = image.getchannel('A')
    bounds = alpha.point(lambda p: 255 if p >= 12 else 0).getbbox()
    if not bounds:
        raise ValueError(f'Empty wearable mask: {path}')
    x0, y0, x1, y1 = bounds
    image = image.crop((max(0,x0-1), max(0,y0-1), min(image.width,x1+1), min(image.height,y1+1)))
    image.thumbnail((CELL-6, CELL-6), Image.Resampling.LANCZOS)
    return image


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    positions = {}
    items = catalog()
    capacity = COLS*ROWS
    for page, start in enumerate(range(0, len(items), capacity)):
        atlas = Image.new('RGBA', (COLS*CELL, ROWS*CELL))
        for slot, (key, path) in enumerate(items[start:start+capacity]):
            if key in positions:
                raise ValueError(f'Duplicate edition: {key}')
            positions[key] = start+slot
            im = thumbnail(path)
            atlas.alpha_composite(im, ((slot%COLS)*CELL+(CELL-im.width)//2,
                                       (slot//COLS)*CELL+(CELL-im.height)//2))
        atlas.save(OUT / f'page-{page:02d}.webp', lossless=True, method=6)
    (DATA / 'fieldBiomaskCellsV214.json').write_text(json.dumps(positions,indent=2,ensure_ascii=False)+'\n')


if __name__ == '__main__':
    main()
