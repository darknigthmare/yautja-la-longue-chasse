#!/usr/bin/env python3
"""Validate the shipped atlas frames. Add --sources for full-checkout source verification."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

RUNTIME = Path(__file__).resolve().parents[1]
ROOT = RUNTIME.parents[2]


def inspect(verify_sources):
    keys = set()
    for sheet in ("sprites", "supplement"):
        frames = json.loads((RUNTIME / f"{sheet}.json").read_text())
        with Image.open(RUNTIME / f"{sheet}.webp") as atlas:
            assert "A" in atlas.getbands(), sheet
            alpha = atlas.getchannel("A")
            rectangles = []
            for key, entry in frames.items():
                assert key not in keys and entry["label"], key
                keys.add(key)
                x, y, w, h = entry["rect"]
                assert x >= 0 and y >= 0 and w > 0 and h > 0, key
                assert x + w <= atlas.width and y + h <= atlas.height, key
                assert all(x + w <= a or a + c <= x or y + h <= b or b + d <= y
                           for a, b, c, d in rectangles), key
                rectangles.append((x, y, w, h))
                low, high = alpha.crop((x, y, x + w, y + h)).getextrema()
                assert low < 8 and high > 180, key
                if verify_sources:
                    source = ROOT / entry["source"]
                    if "sha256" in entry:
                        assert hashlib.sha256(source.read_bytes()).hexdigest() == entry["sha256"], key
                    else:
                        xx, yy, ww, hh = entry["sourceRect"]
                        with Image.open(source) as original:
                            assert xx >= 0 and yy >= 0 and ww > 0 and hh > 0, key
                            assert xx + ww <= original.width and yy + hh <= original.height, key
    for key, info in json.loads((RUNTIME / "backdrops/sources.json").read_text()).items():
        with Image.open(RUNTIME / f"backdrops/{key}.webp") as scene:
            assert list(scene.size) == info["dimensionsJeu"], key
        if verify_sources:
            source = ROOT / info["source"]
            assert hashlib.sha256(source.read_bytes()).hexdigest() == info["sha256"], key
    print(f"{len(keys)} atlas entries and all backdrop dimensions verified")


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--sources", action="store_true")
    inspect(args.parse_args().sources)
