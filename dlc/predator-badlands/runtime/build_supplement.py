"""Rebuild the Badlands codex atlas from its master PNGs and sprite rectangles."""
import json
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[2]
ATLAS_SIZE = (2640, 1320)


def main():
    entries = json.loads((HERE / "supplement.json").read_text(encoding="utf-8"))
    atlas = Image.new("RGBA", ATLAS_SIZE)
    sources = {}
    for entry in entries.values():
        path = PROJECT / entry["source"]
        if path not in sources:
            with Image.open(path) as master:
                sources[path] = master.convert("RGBA")
        original = sources[path]
        sx, sy, sw, sh = entry["sourceRect"]
        x, y, width, height = entry["rect"]
        if not (0 <= sx < sx + sw <= original.width and 0 <= sy < sy + sh <= original.height):
            raise ValueError(f"Découpe PNG invalide pour {entry['label']}")
        if not (0 <= x < x + width <= atlas.width and 0 <= y < y + height <= atlas.height):
            raise ValueError(f"Cadre d’atlas invalide pour {entry['label']}")
        cutout = original.crop((sx, sy, sx + sw, sy + sh))
        cutout = cutout.resize((width, height), Image.Resampling.LANCZOS)
        atlas.alpha_composite(cutout, (x, y))
    atlas.save(HERE / "supplement.webp", format="WEBP", quality=92, method=6, exact=True)


if __name__ == "__main__":
    main()
