#!/usr/bin/env python3
"""Pack the source images named in sprites.json. Requires Pillow with WebP support."""
import hashlib
import json
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
CELL = 224
PADDING = 5
COLUMNS = 8


def pack():
    manifest = json.loads((HERE / "sprites.json").read_text())
    rows = (len(manifest) + COLUMNS - 1) // COLUMNS
    atlas = Image.new("RGBA", (COLUMNS * CELL, rows * CELL))
    for index, key in enumerate(sorted(manifest)):
        frame = manifest[key]
        source = ROOT / frame["source"]
        if hashlib.sha256(source.read_bytes()).hexdigest() != frame["sha256"]:
            raise ValueError(f"Source hash changed: {source}")
        with Image.open(source) as original:
            picture = original.convert("RGBA")
        bounds = picture.getchannel("A").point(lambda a: 255 if a > 35 else 0).getbbox()
        if bounds is None:
            raise ValueError(f"Empty alpha: {key}")
        picture = picture.crop(bounds)
        picture.thumbnail((CELL - PADDING * 2, CELL - PADDING * 2), Image.Resampling.LANCZOS)
        x = index % COLUMNS * CELL + PADDING
        y = index // COLUMNS * CELL + PADDING
        atlas.paste(picture, (x, y))
        frame["rect"] = [x, y, *picture.size]
    atlas.save(HERE / "sprites.webp", quality=84, method=6)
    (HERE / "sprites.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    pack()
