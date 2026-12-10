#!/usr/bin/env python3
"""Build only the reviewed bone-crown record; never rewrite aggregate manifests."""
import importlib.util
import json
from pathlib import Path
from PIL import Image

PRODUCTION = Path(__file__).resolve().parent
ROOT = PRODUCTION.parents[2]
spec = importlib.util.spec_from_file_location("user_variant_extractor", ROOT / "scripts/build-user-variants-20261205.py")
extractor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(extractor)
extractor.PROD = PRODUCTION

if __name__ == "__main__":
    with Image.open(PRODUCTION / "source/user-additional-body-reference.jpg") as image:
        image.convert("RGB").save(PRODUCTION / "source/reference.webp", lossless=True)
    reference = json.loads((PRODUCTION / "reference.json").read_text())
    layout = json.loads((PRODUCTION / "layouts/observations-bone-crown.json").read_text())
    result = extractor.build_one(reference["subject"], reference, layout)
    print(json.dumps({"variant": result["variant"]["id"], "bodyParts": result["verification"]["bodyPartCount"],
        "gearParts": result["verification"]["gearCount"], "weapons": result["verification"]["weaponCount"],
        "reconstructionError": result["verification"]["bodyReconstructionMaxRGBAError"]}))
