#!/usr/bin/env python3
"""Preserve reviewed source pixels as small, lossless masked selections.

No colour transformation or resampling is performed. Original public reference
files are SHA-256 checked, then manually reviewed polygons define the samples.
The original URL, digest, dimensions and polygon coordinates remain in the
manifest; the committed PNGs are sufficient to replay colour sampling in CI.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
MANIFEST = HERE / "image-selections.json"


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def fingerprint(sample: dict) -> str:
    return sha(json.dumps({"sourceSha256": sample["sourceSha256"], "polygons": sample["polygons"]},
                          sort_keys=True, separators=(",", ":")).encode())


def prepare(originals: Path, check: bool) -> None:
    selections = json.loads(MANIFEST.read_text())
    count = 0
    for palette in selections["palettes"]:
        for sample in palette["samples"]:
            path = originals / Path(sample["file"]).name
            data = path.read_bytes()
            if sha(data) != sample["sourceSha256"]:
                raise ValueError("Original reference hash mismatch: " + str(path))
            with Image.open(io.BytesIO(data)) as original:
                image = original.convert("RGBA")
                mask = Image.new("L", image.size)
                draw = ImageDraw.Draw(mask)
                for polygon in sample["polygons"]:
                    if len(polygon) < 3 or any(x < 0 or y < 0 or x >= image.width or y >= image.height for x, y in polygon):
                        raise ValueError("Invalid selection coordinates: " + sample["id"])
                    draw.polygon([tuple(p) for p in polygon], fill=255)
                if mask.getbbox() is None:
                    raise ValueError("Empty selection: " + sample["id"])
                # Only reviewed pixels are retained. Empty pixels have RGBA=0,
                # so the PNG does not carry an invisible copy of the background.
                # Every selected opaque pixel keeps the original decoded RGB.
                selected = Image.new("RGBA", image.size)
                selected.paste(image, (0, 0), mask)
                crop = selected.crop(mask.getbbox())
                output = io.BytesIO()
                crop.save(output, format="PNG")
                encoded = output.getvalue()
                metadata = {"selectedPixelsFile": "selections/" + palette["id"] + "__" + sample["id"] + ".png",
                            "selectedPixelsSha256": sha(encoded), "selectedPixelsSize": list(crop.size),
                            "originalSize": list(original.size), "selectionFingerprint": fingerprint(sample)}
            target = HERE / metadata["selectedPixelsFile"]
            if check:
                if any(sample.get(k) != v for k, v in metadata.items()) or not target.is_file() or target.read_bytes() != encoded:
                    raise SystemExit("Reviewed source selection changed: " + str(target))
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(encoded)
                sample.update(metadata)
            count += 1
    if not check:
        MANIFEST.write_text(json.dumps(selections, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"status": "PASS", "verifiedOriginalSelections": count, "resampling": False}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    prepare(args.originals, args.check)
