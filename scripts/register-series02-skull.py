#!/usr/bin/env python3
"""Register the native Skull output without resampling or rewriting its pixels.

The visible alpha bounds determine a uniform fit to the existing standalone
biomask convention. Character anatomy and all earlier masks remain unchanged.
Run the series02 aggregate separately after this registration.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import shutil

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PROD = ROOT / "production/user-variants-series02"
SOURCE = PROD / "masks/predator-skull-native.png"
TARGET = ROOT / "public/assets/user-variants/series02-masks/predator-skull.png"
MANIFEST = PROD / "masks/manifest.json"
IDENT = "series02-mask-predator-skull"


def registered():
    raw = SOURCE.read_bytes()
    image = Image.open(SOURCE)
    if image.mode != "RGBA":
        raise ValueError("The generated Skull source must already have native alpha")
    alpha = np.asarray(image)[:, :, 3]
    threshold = 64
    occupied = alpha > threshold
    ys, xs = np.nonzero(occupied)
    if not len(xs) or not np.any(alpha == 0):
        raise ValueError("Skull must have visible content and a transparent background")
    left, top, right, bottom = int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1)
    edge = int(occupied[0, :].sum() + occupied[-1, :].sum() + occupied[1:-1, 0].sum() + occupied[1:-1, -1].sum())
    if edge:
        raise ValueError("The Skull silhouette touches the native canvas edge")
    # Existing mask collection: visible center x=133, visible bottom y=101,
    # visible height 82 rig units. Keep the complete native canvas and its margin.
    scale = 82 / (bottom - top)
    part = {
        "id": IDENT, "variantId": "series02-masks", "slot": "mask", "bone": "head", "z": 70,
        "name": "Predator Skull", "src": "/assets/user-variants/series02-masks/predator-skull.png",
        "placement": {"x": round(133 - (left + right) * scale / 2, 6),
                      "y": round(101 - bottom * scale, 6),
                      "width": round(image.width * scale, 6), "height": round(image.height * scale, 6)},
        "removable": True,
    }
    record = {
        "id": IDENT, "path": str(TARGET.relative_to(ROOT)), "src": part["src"],
        "width": image.width, "height": image.height, "sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw),
        "bounds": [left, top, right, bottom], "boundsThreshold": threshold,
        "alphaMin": int(alpha.min()), "alphaMax": int(alpha.max()),
        "fullyTransparentPixels": int((alpha == 0).sum()), "visiblePixels": int((alpha > 0).sum()),
        "edgeVisiblePixels": edge, "nativeUnmodified": True, "artStatus": "generated-unvalidated",
        "referenceMatchNotes": "Couronne à plaques pointues, orbites sombres, joues et longues pointes mandibulaires conservées. Vue frontale et patine métallique reconstruites depuis le dessin en trois quarts ; fidélité 1:1 non certifiée.",
        "sourcePath": str(SOURCE.relative_to(ROOT)),
    }
    manifest = json.loads(MANIFEST.read_text())
    manifest["parts"] = [item for item in manifest["parts"] if item["id"] != IDENT] + [part]
    manifest["assets"] = [item for item in manifest["assets"] if item["id"] != IDENT] + [record]
    manifest["missing"] = [item for item in manifest.get("missing", []) if (item if isinstance(item, str) else item["id"]) != IDENT]
    manifest["generatedAppearances"] = len(manifest["parts"])
    manifest["generatedEquipmentConcepts"] = len(manifest["parts"]) - 1  # Falmer has two static states.
    manifest["collection"]["fidelityNote"] = "12 apparences générées pour 11 équipements, dont Falmer ouvert et fermé. Adaptations de la planche utilisateur ; les noms sont ses légendes, sans certification canonique. Les volumes, matières monochromes et vues frontales sont des reconstructions. Predator Skull est disponible comme pièce indépendante. Aucun masque généré n’est certifié 1:1."
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    expected = registered()
    if args.check:
        if json.loads(MANIFEST.read_text()) != expected or TARGET.read_bytes() != SOURCE.read_bytes():
            raise ValueError("Skull manifest or native runtime bytes differ from registration")
    else:
        TARGET.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(SOURCE, TARGET)
        MANIFEST.write_text(json.dumps(expected, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"id": IDENT, "checked": args.check, "nativeBytesUnmodified": True,
                      "appearances": expected["generatedAppearances"], "placement": expected["parts"][-1]["placement"]}))


if __name__ == "__main__":
    main()
