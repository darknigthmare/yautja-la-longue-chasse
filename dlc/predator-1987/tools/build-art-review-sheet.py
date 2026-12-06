"""Create labelled QA contact sheets; never modify a source or runtime image."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'v0.4.0'
OUT = ROOT / 'qa' / 'art-review-v04'
CHARACTERS = ('dutch-', 'mac-', 'blain-', 'billy-', 'hawkins-', 'poncho-',
              'dillon-', 'anna', 'civilian-', 'jungle-hunter', 'phillips', 'guerrilla-rifle')


def build():
    assets = json.loads((PACK / 'src/art-manifest.json').read_text())['assets']
    OUT.mkdir(parents=True, exist_ok=True)
    try:
        font = ImageFont.truetype('DejaVuSans.ttf', 13)
        title_font = ImageFont.truetype('DejaVuSans.ttf', 20)
    except OSError:
        font = title_font = ImageFont.load_default()
    outputs = []
    for characters in (True, False):
        selected = [a for a in assets if a['id'].startswith(CHARACTERS) == characters]
        columns, tile_w, tile_h = (6, 220, 320) if characters else (4, 330, 230)
        sheet = Image.new('RGB', (columns * tile_w, 75 + ((len(selected) + columns - 1) // columns) * tile_h), '#101d17')
        draw = ImageDraw.Draw(sheet)
        title = 'Personnages' if characters else 'Decors et accessoires'
        draw.text((16, 12), f'PREDATOR 1987 / V0.4 / {title} / {len(selected)} ressources', fill='#e8eee7', font=title_font)
        draw.text((16, 43), 'Miniatures de revue technique. Poses fixes candidates ; aucune validation artistique 1:1.', fill='#b9c9b9', font=font)
        for i, asset in enumerate(selected):
            x, y = (i % columns) * tile_w, 75 + (i // columns) * tile_h
            draw.rectangle((x + 5, y + 5, x + tile_w - 5, y + tile_h - 5), fill='#29392f', outline='#496052')
            with Image.open(PACK / asset['path']) as source:
                box = asset['bounds']
                preview = source.convert('RGBA').crop((box['x'], box['y'], box['x'] + box['width'], box['y'] + box['height']))
                preview.thumbnail((tile_w - 24, tile_h - 45), Image.Resampling.LANCZOS)
                sheet.paste(preview, (x + (tile_w - preview.width) // 2, y + 12 + (tile_h - 45 - preview.height) // 2), preview)
            draw.text((x + 12, y + tile_h - 26), asset['id'], fill='#edf2e8', font=font)
        filename = 'characters.jpg' if characters else 'environments-props.jpg'
        sheet.save(OUT / filename, quality=92, optimize=True)
        outputs.append({'file': filename, 'assetIds': [a['id'] for a in selected], 'size': list(sheet.size)})
    (OUT / 'index.json').write_text(json.dumps({'purpose': 'QA thumbnails only; source pixels are unchanged', 'sourceManifest': '../../v0.4.0/src/art-manifest.json', 'assetCount': len(assets), 'sheets': outputs}, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'assets': len(assets), 'sheets': outputs}, ensure_ascii=False))


if __name__ == '__main__':
    build()
