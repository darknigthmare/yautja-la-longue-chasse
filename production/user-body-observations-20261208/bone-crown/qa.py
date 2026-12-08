#!/usr/bin/env python3
"""Inspect exported pixels and build a review sheet; never generate new artwork."""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

PRODUCTION = Path(__file__).resolve().parent
ROOT = PRODUCTION.parents[2]
QA = PRODUCTION / "qa"
QA.mkdir(exist_ok=True)
record = json.loads((PRODUCTION / "compiled/observations-bone-crown.json").read_text())
evidence = record["verification"]
checks = []
for asset in evidence["assets"]:
    path = ROOT / asset["path"]
    content = path.read_bytes()
    with Image.open(path) as image:
        rgba = np.asarray(image.convert("RGBA"))
        alpha = rgba[:, :, 3]
        check = {
            "path": asset["path"],
            "sha256MatchesExport": hashlib.sha256(content).hexdigest() == asset["sha256"],
            "size": list(image.size),
            "hasAlphaChannel": image.mode == "RGBA",
            "transparentPixels": int(np.count_nonzero(alpha == 0)),
            "opaquePixels": int(np.count_nonzero(alpha == 255)),
        }
        assert check["sha256MatchesExport"] and check["hasAlphaChannel"]
        assert check["transparentPixels"] > 0 and check["opaquePixels"] > 0
        checks.append(check)

font_path = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
font = ImageFont.truetype(font_path, 20)
small = ImageFont.truetype(font_path, 15)
sheet = Image.new("RGB", (1536, 1050), "#ececec")
draw = ImageDraw.Draw(sheet)
draw.text((24, 18), "Couronne osseuse — référence fournie", fill="#161a20", font=font)
draw.text((24, 51), "Contrôle d’export frontal ; identité non confirmée ; fidélité artistique non certifiée.", fill="#454b52", font=small)
panels = [
    ("Image fournie (474 × 484)", PRODUCTION / "source/user-additional-body-reference.jpg", (24, 108, 500, 800)),
    ("Sous-corps : 15 segments", ROOT / "public/assets/user-variants/observations-bone-crown/body-source.png", (536, 108, 460, 800)),
    ("Montage réel : 17 équipements", ROOT / "public/assets/user-variants/observations-bone-crown/full.png", (1024, 108, 488, 800)),
]
for label, path, (x, y, width, height) in panels:
    draw.text((x, y - 25), label, fill="#20242b", font=small)
    with Image.open(path) as source:
        source = source.convert("RGBA")
        if source.getchannel("A").getextrema()[0] == 0:
            source = source.crop(source.getchannel("A").getbbox())
        source.thumbnail((width, height), Image.Resampling.LANCZOS)
        sheet.paste(source, (x + (width - source.width) // 2, y + (height - source.height) // 2), source)
draw.text((24, 935), "Reconstruction des 15 segments : erreur RGBA maximale 0. Trois crânes dans le montage ; six armes/dispositifs séparés.", fill="#20242b", font=small)
draw.text((24, 964), "Limites : résille non isolée, visage découvert et anatomie cachée reconstruits, aucune vue de dos/profil de la source.", fill="#20242b", font=small)
draw.text((24, 993), "Ce contrôle ne certifie ni la fidélité 1:1, ni toutes les combinaisons intercorps, ni les raccords dans chaque animation.", fill="#20242b", font=small)
sheet.save(QA / "reference-body-assembly.jpg", quality=94)

report = {
    "variantId": record["variant"]["id"],
    "bodyPartCount": evidence["bodyPartCount"],
    "equipmentPartCount": evidence["gearCount"],
    "weaponDeviceCount": evidence["weaponCount"],
    "bodyReconstructionMaxRGBAError": evidence["bodyReconstructionMaxRGBAError"],
    "assetChecks": checks,
    "exportPassed": True,
    "visualReview": "frontal-assembly-inspected",
    "artStatus": "generated-unvalidated",
    "canonicalFidelity": "not-certified-1-to-1",
    "animationReview": "runtime-review-owned-by-integration-task",
    "knownLimits": [
        "Original artist and title are unconfirmed; this is a supplied visual design, not an asserted canonical race.",
        "The unmasked face and hidden anatomy are reconstructed.",
        "No independently removable mesh/net layer was produced; the modular body exposes plain skin.",
        "The equipped source drawing has five belt skulls; the compiled modular assembly uses exactly three detached skulls.",
        "Rear and oblique views are absent from the source; no new views are claimed.",
        "The small projectiles are visible on the generated source sheet only, not separately playable.",
        "Weapon/device families are game mappings; their fictional functions were not authenticated from the source.",
        "Weapon registration remains a working placement; no art certification or automatic combat inventory grant.",
    ],
}
(QA / "export-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({key: report[key] for key in ["variantId", "bodyPartCount", "equipmentPartCount", "weaponDeviceCount", "bodyReconstructionMaxRGBAError", "exportPassed"]}))
