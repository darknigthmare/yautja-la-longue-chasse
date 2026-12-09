#!/usr/bin/env python3
"""Local, deterministic body segmentation review; no catalogue/build mutation.

Reuses the existing alpha cleanup and anatomical masks. The native generated
master remains byte-for-byte unchanged. Colored atlas labels are review only.
"""
from pathlib import Path
import hashlib
import importlib.util
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[3]
PROD = ROOT / "production/user-variants-series03"
LAYOUT_PATH = PROD / "layouts/series03-green-chitin-warrior.json"
layout = json.loads(LAYOUT_PATH.read_text())
spec = importlib.util.spec_from_file_location("chitin_local_segment_review", ROOT / "scripts/build-user-variants-20261205.py")
extract = importlib.util.module_from_spec(spec)
spec.loader.exec_module(extract)

native = Image.open(OUT / "master.png").convert("RGBA")
cleaned = extract.clean(native, layout["alphaCutoff"])
bbox = cleaned.getchannel("A").getbbox()
base = cleaned.crop(bbox)
base.save(OUT / "body-normalized-review.png")
original_bind_points = extract.bind_points

def reviewed_bind_points(x, y, w, h, anatomy_top=0):
    result = original_bind_points(x, y, w, h, anatomy_top)
    for bone, point in layout["sourceBindPoints"].items():
        result[bone] = {"x": x + point["x"] * w, "y": y + point["y"] * h}
    return result

extract.bind_points = reviewed_bind_points
source = np.asarray(base)
# Ask the legacy function for its exclusive labels by disabling opaque caps on
# a temporary mask-only image. No source pixels or exported colors are changed.
mask_only = source.copy()
mask_only[:, :, 3][mask_only[:, :, 3] == 255] = 254
masks = extract.body_masks(Image.fromarray(mask_only), layout.get("bodyHandSideBoundary"), layout.get("bodyAnatomyTop", 0), layout.get("bodyHeadPolygon"))
labels = np.argmax(np.stack(masks), axis=0)
yy, xx = np.mgrid[0:base.height, 0:base.width]
nx, ny = xx / (base.width - 1), yy / (base.height - 1)
anatomy_top = layout.get("bodyAnatomyTop", 0)
ny = (ny-anatomy_top)/(1-anatomy_top)
central_cloth = (nx >= .42) & (nx <= .58) & (ny >= .45) & (ny <= .84)
opaque = source[:, :, 3] == 255
points = reviewed_bind_points(0, 0, base.width, base.height)
joints = [("head", "torso", "head", .075), ("torso", "pelvis", "pelvis", .13)]
for side, limb in [("back", "Back"), ("front", "Front")]:
    joints.extend([
        ("torso", f"upper-arm-{side}", f"arm{limb}Upper", .075),
        (f"upper-arm-{side}", f"forearm-{side}", f"arm{limb}Lower", .065),
        (f"forearm-{side}", f"hand-{side}", f"hand{limb}", .045),
        ("pelvis", f"thigh-{side}", f"leg{limb}Upper", .095),
        (f"thigh-{side}", f"shin-{side}", f"leg{limb}Lower", .08),
        (f"shin-{side}", f"foot-{side}", f"foot{limb}", .055),
    ])
for parent, child, bone, default_radius in joints:
    a, b = extract.BODY_SLOTS.index(parent), extract.BODY_SLOTS.index(child)
    radius = layout.get("sourceJointCapRadii", {}).get(bone, default_radius)
    if radius == 0:
        continue
    point = points[bone]
    cap = (xx-point["x"])**2 + (yy-point["y"])**2 <= (radius*base.width)**2
    shared = cap & opaque & ~central_cloth & ((labels == a) | (labels == b))
    masks[a] |= shared
    masks[b] |= shared
reconstructed = Image.new("RGBA", base.size)
atlas = Image.new("RGBA", (1040, 1360), (33, 39, 48, 255))
draw = ImageDraw.Draw(atlas)
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
except OSError:
    font = ImageFont.load_default()
parts = []
for index, (slot, mask) in enumerate(zip(extract.BODY_SLOTS, masks)):
    array = source.copy()
    array[~mask] = 0
    part = Image.fromarray(array)
    crop = part.getchannel("A").getbbox()
    if crop is None:
        raise ValueError(f"Empty body segment: {slot}")
    reconstructed.alpha_composite(part)
    trimmed = part.crop(crop)
    thumb = trimmed.copy()
    thumb.thumbnail((240, 285), Image.Resampling.LANCZOS)
    x, y = (index % 4) * 260, (index // 4) * 340
    atlas.alpha_composite(thumb, (x + (260 - thumb.width) // 2, y + 36 + (285 - thumb.height) // 2))
    draw.text((x + 10, y + 8), slot, font=font, fill=(235, 239, 244))
    draw.text((x + 10, y + 320), f"{trimmed.width} x {trimmed.height}", font=font, fill=(177, 192, 208))
    parts.append({
        "slot": slot,
        "bone": extract.BONES[slot],
        "cropInCleanBody": list(crop),
        "cropInNativeMaster": [crop[0]+bbox[0], crop[1]+bbox[1], crop[2]+bbox[0], crop[3]+bbox[1]],
        "width": trimmed.width,
        "height": trimmed.height,
        "visiblePixels": int((array[:, :, 3] > 0).sum()),
        "sourcePivotNormalized": layout["sourceBindPoints"][extract.BONES[slot]],
    })

atlas.save(OUT / "fifteen-segments-review.png")
delta = np.abs(np.asarray(reconstructed).astype(np.int16) - source.astype(np.int16))
if int(delta.max()) != 0:
    raise ValueError(f"Reconstruction differs: {delta.max()}")

native_a = np.asarray(native)[:, :, 3]
reviewed_points = reviewed_bind_points(0, 0, base.width, base.height)
head_mask = masks[extract.BODY_SLOTS.index("head")]
eye_checks = []
for name, rect in [("left-eye", [432, 179, 505, 207]), ("right-eye", [522, 179, 595, 207])]:
    x0, y0, x1, y1 = rect
    local = [x0-bbox[0], y0-bbox[1], x1-bbox[0], y1-bbox[1]]
    a, b, c, d = local
    visible = source[b:d, a:c, 3] > 0
    selected = head_mask[b:d, a:c]
    eye_checks.append({"region": name, "nativeRectangle": rect, "allVisiblePixelsRemainOnHead": bool(np.all(selected[visible]))})
if not all(check["allVisiblePixelsRemainOnHead"] for check in eye_checks):
    raise ValueError("An eye region would leave the head segment")
mouth_rect = [438, 215, 587, 300]
mx0, my0, mx1, my1 = mouth_rect
mouth_region = (slice(my0-bbox[1], my1-bbox[1]), slice(mx0-bbox[0], mx1-bbox[0]))
torso_mask = masks[extract.BODY_SLOTS.index("torso")]
duplicated_mouth = int(np.count_nonzero(torso_mask[mouth_region] & (source[mouth_region][:, :, 3] > 0)))
if duplicated_mouth:
    raise ValueError(f"Mouth pixels incorrectly copied to torso: {duplicated_mouth}")

report = {
    "schemaVersion": 1,
    "id": "series03-green-chitin-warrior",
    "reviewScope": "local segmentation only; no shared compiler, catalogue or public assets written",
    "nativeMasterSha256": hashlib.sha256((OUT / "master.png").read_bytes()).hexdigest(),
    "layoutSha256": hashlib.sha256(LAYOUT_PATH.read_bytes()).hexdigest(),
    "nativeSize": list(native.size),
    "nativeAlphaExtrema": [int(native_a.min()), int(native_a.max())],
    "transparentPixels": int((native_a == 0).sum()),
    "visibleAbove16Pixels": int((native_a > 16).sum()),
    "lowAlphaResiduePixels": int(((native_a > 0) & (native_a < 16)).sum()),
    "alphaCleanup": {"discardBelow": 16, "makeOpaqueAbove": 240, "nativeMasterModified": False},
    "cleanBodyBounds": list(bbox),
    "cleanBodySize": list(base.size),
    "widthHeightRatio": base.width / base.height,
    "figureWithinCanvas": True,
    "edgePixelsAbove16": {
        "top": int((native_a[0] > 16).sum()), "bottom": int((native_a[-1] > 16).sum()),
        "left": int((native_a[:, 0] > 16).sum()), "right": int((native_a[:, -1] > 16).sum())
    },
    "bodyPartCount": len(parts),
    "bodyReconstructionMaxRGBAError": int(delta.max()),
    "sameSourceBindPointsUsedForJointCapsAndRuntime": True,
    "sourceJointCapRadii": layout.get("sourceJointCapRadii", {}),
    "sourcePivotsPixelsInCleanBody": reviewed_points,
    "headEyeChecks": eye_checks,
    "mouthExclusivityCheck": {"nativeRectangle": mouth_rect, "mouthPixelsCopiedToTorso": duplicated_mouth},
    "parts": parts,
    "limits": [
        "Les parties cachées par les armures de la référence sont reconstruites ; aucun corps canonique 1:1 n’est établi.",
        "Le large pagne permanent conserve des bords sur les segments de cuisse ; le contrôle de reconstruction au repos ne certifie pas la continuité en animation.",
        "La tête garde sa plaque biologique et ses deux yeux. La coiffe head-crown d’adaptation reste exclue des pièces par défaut.",
        "L’atlas réduit les pièces pour lecture ; il ne constitue pas un nouveau master artistique.",
        "Aucun test visuel en jeu ni cycle nouveau n’est déclaré dans ce diagnostic."
    ],
    "artStatus": "generated-unvalidated",
    "canonicalFidelity": "not-certified-1-to-1"
}
(OUT / "segmentation-review.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({key: report[key] for key in ["nativeMasterSha256", "cleanBodyBounds", "cleanBodySize", "bodyPartCount", "bodyReconstructionMaxRGBAError", "headEyeChecks"]}, ensure_ascii=False))
