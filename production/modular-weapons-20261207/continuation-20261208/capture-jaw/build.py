#!/usr/bin/env python3
"""Native-pixel partition and verification; never edits master.png or central data."""
import argparse
import hashlib
import io
import json
from pathlib import Path

import PIL
from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
CHECK = argparse.ArgumentParser(description=__doc__)
CHECK.add_argument("--check", action="store_true", help="Rebuild in memory and compare without writing")
CHECK = CHECK.parse_args().check


def sha(data):
    return hashlib.sha256(data).hexdigest()


def output(name, data):
    path = ROOT / name
    if CHECK:
        if not path.is_file() or path.read_bytes() != data:
            raise AssertionError("Stale or missing output: " + name)
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def json_output(name, value):
    output(name, (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode())


def png(im):
    stream = io.BytesIO()
    im.save(stream, format="PNG", compress_level=9)
    return stream.getvalue()


def contains(points, x, y):
    inside = False
    j = len(points) - 1
    for i, (xi, yi) in enumerate(points):
        xj, yj = points[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def selected(region, x, y):
    if region["type"] == "remainder":
        return True
    if region["type"] == "rect":
        return region["x"] <= x < region["x"] + region["width"] and region["y"] <= y < region["y"] + region["height"]
    if region["type"] == "polygon":
        return contains(region["points"], x, y)
    raise ValueError("Unknown region")


def rect(box):
    x0, y0, x1, y1 = box
    return {"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0}


source_bytes = (ROOT / "master.png").read_bytes()
source = Image.open(io.BytesIO(source_bytes))
assert source.mode == "RGBA", "The source must remain the original RGBA image"
width, height = source.size
assert source.size == (724, 2172)
definitions = json.loads((ROOT / "cut-regions.json").read_text())
parts_by_id = {p["id"]: p for p in definitions["parts"]}
assert len(parts_by_id) == 4
order = definitions["selectionOrder"]
assert set(order) == set(parts_by_id)
assert parts_by_id[order[-1]]["region"]["type"] == "remainder"
data = source.tobytes()
raw_parts = {part_id: bytearray(len(data)) for part_id in order}
counts = {part_id: 0 for part_id in order}
owners = bytearray(width * height)
visible = 0
for y in range(height):
    for x in range(width):
        offset = (y * width + x) * 4
        if data[offset + 3] == 0:
            continue
        owner = next(part_id for part_id in order if selected(parts_by_id[part_id]["region"], x + .5, y + .5))
        raw_parts[owner][offset:offset + 4] = data[offset:offset + 4]
        counts[owner] += 1
        owners[y * width + x] = order.index(owner) + 1
        visible += 1

recomposed = Image.new("RGBA", source.size)
part_records = []
full_parts = {}
for definition in definitions["parts"]:
    part_id = definition["id"]
    full = Image.frombytes("RGBA", source.size, bytes(raw_parts[part_id]))
    full_parts[part_id] = full
    box = full.getchannel("A").getbbox()
    assert box is not None, "Empty part: " + part_id
    cropped = full.crop(box)
    part_bytes = png(cropped)
    output("parts/" + part_id + ".png", part_bytes)
    # Decode the exported bytes again; verification does not rely on the in-memory split.
    decoded = Image.open(io.BytesIO(part_bytes)).convert("RGBA")
    recomposed.alpha_composite(decoded, (box[0], box[1]))
    source_rect = rect(box)
    pivot = definition["pivot"]
    part_records.append({
        "id": part_id, "label": definition["label"], "parentId": definition["parentId"],
        "src": "parts/" + part_id + ".png", "sourceRect": source_rect,
        "sourceBounds": source_rect, "pivot": pivot,
        "localPivot": {"x": pivot["x"] - box[0], "y": pivot["y"] - box[1]},
        "placement": {"x": box[0], "y": box[1], "scale": 1, "rotationDegrees": 0},
        "joint": {"type": "fixed"}, "pivotStatus": definitions["pivotStatus"],
        "z": definition["z"], "role": definition["role"], "width": cropped.width,
        "height": cropped.height, "sha256": sha(part_bytes), "bytes": len(part_bytes),
        "visiblePixels": counts[part_id], "sourceScale": 1,
        "nativeRgbaSha256": sha(cropped.tobytes())
    })

rebuilt = recomposed.tobytes()
max_alpha_error = 0
max_visible_error = 0
max_any_error = 0
different_visible = 0
different_any = 0
transparent_rgb_differences = 0
for i in range(0, len(data), 4):
    errors = [abs(data[i + c] - rebuilt[i + c]) for c in range(4)]
    max_alpha_error = max(max_alpha_error, errors[3])
    max_any_error = max(max_any_error, *errors)
    different_any += any(errors)
    if data[i + 3]:
        max_visible_error = max(max_visible_error, *errors[:3])
        different_visible += any(errors)
    elif any(errors[:3]):
        transparent_rgb_differences += 1
assert max_alpha_error == max_visible_error == different_visible == 0
assert sum(counts.values()) == visible
recomposed_bytes = png(recomposed)
output("recomposed.png", recomposed_bytes)

alpha = source.getchannel("A")
solid_box = alpha.point(lambda value: 255 if value >= 128 else 0).getbbox()
verification = {
    "schemaVersion": 1, "id": definitions["id"], "status": "native-rgba-reassembly-verified",
    "masterSha256": sha(source_bytes), "masterMode": source.mode, "width": width, "height": height,
    "partCount": len(part_records), "sourceScale": 1, "visiblePixels": visible,
    "transparentPixels": width * height - visible, "sumPartVisiblePixels": sum(counts.values()),
    "assignment": "exactly-one-owner-for-every-alpha-positive-pixel",
    "maxAlphaError": max_alpha_error, "maxVisibleChannelError": max_visible_error,
    "differentVisibleRgbaPixels": different_visible, "maxAllRgbaChannelError": max_any_error,
    "differentAllRgbaPixels": different_any, "transparentRgbDifferencePixels": transparent_rgb_differences,
    "allRgbaPixelsEqual": different_any == 0,
    "sourceNativeRgbaSha256": sha(data), "recomposedNativeRgbaSha256": sha(rebuilt),
    "recomposedPngSha256": sha(recomposed_bytes),
    "verificationMethod": "Decode saved part PNGs, alpha-composite at integer sourceRect origins, compare every channel.",
    "masterFileUnchanged": (ROOT / "master.png").read_bytes() == source_bytes,
    "resampling": "none", "paintedPixels": 0, "synthesizedHiddenPixels": 0,
    "tool": {"name": "Pillow", "version": PIL.__version__},
    "doesNotEstablish": ["canonical-1-to-1", "hidden-surfaces", "mechanical-hinges", "vehicle-runtime-integration", "playtested-gameplay"]
}
json_output("qa/rgba-verification.json", verification)

# Separate review sheet only. Every panel uses the same 1:3 display scale.
panel_width, panel_height = 260, 785
sheet = Image.new("RGB", (panel_width * 6, panel_height), (21, 25, 30))
draw = ImageDraw.Draw(sheet)
font = ImageFont.load_default()
panels = [("MASTER ORIGINAL", source), ("RECOMPOSE VERIFIE", recomposed)]
panels += [(part_id.upper(), full_parts[part_id]) for part_id in ["left-jaw", "right-jaw", "root", "rear-rod"]]
for column, (label, im) in enumerate(panels):
    x0 = column * panel_width + 9
    draw.text((x0, 10), label, font=font, fill=(240, 240, 240))
    draw.text((x0, 27), "Apercu 1:3 - pas un actif", font=font, fill=(171, 183, 197))
    bg = Image.new("RGBA", (242, 724), (58, 64, 71, 255))
    bdraw = ImageDraw.Draw(bg)
    for yy in range(0, bg.height, 12):
        for xx in range(0, bg.width, 12):
            if (xx // 12 + yy // 12) % 2:
                bdraw.rectangle((xx, yy, xx + 11, yy + 11), fill=(71, 78, 86, 255))
    preview = im.resize((241, 724), Image.Resampling.NEAREST)
    bg.alpha_composite(preview)
    sheet.paste(bg.convert("RGB"), (x0, 50))
output("qa/cut-sheet.png", png(sheet))

manifest = {
    "schemaVersion": 1, "id": definitions["id"], "modelId": definitions["id"],
    "visualId": definitions["id"], "label": "Blade Fighter — Capture Jaw, module de véhicule",
    "kind": "standalone-native-vehicle-module-kit", "status": "vehicle-integration-pending",
    "runtimeEnabled": False, "playable": False, "equipmentScope": "vehicle-only",
    "handheldRegistration": None, "vehicleSocket": None,
    "masterSrc": "master.png", "masterSha256": sha(source_bytes), "masterBytes": len(source_bytes),
    "width": width, "height": height, "sourceScale": 1, "sourcePixelUnit": "native-pixel",
    "sourceBounds": rect(alpha.getbbox()), "bounds": rect(solid_box),
    "placementPivot": {"x": 362, "y": 2088}, "pivotStatus": definitions["pivotStatus"],
    "sourceView": "reference-derived-closed-top-plane-candidate",
    "includesMount": True, "mountScope": "visible-red-root-and-rod-only-no-vehicle-chassis",
    "includesHousing": True, "hiddenSurfaceStatus": "not-visible-in-master-not-invented",
    "artStatus": "generated-unvalidated", "canonicalFidelity": "not-certified-1-to-1",
    "maxAlphaError": max_alpha_error, "maxVisibleChannelError": max_visible_error,
    "parts": part_records,
    "recomposedSrc": "recomposed.png", "recomposedSha256": sha(recomposed_bytes),
    "previewSrc": "qa/cut-sheet.png", "previewUsage": "inspection-only-never-runtime-master",
    "verificationSrc": "qa/rgba-verification.json", "cutDefinitionSrc": "cut-regions.json",
    "gameplaySrc": "gameplay.json", "gameplayDocumentSrc": "GAMEPLAY.md",
    "integrationAuditSrc": "integration-audit.json", "instructionsSrc": "README.md", "viewerSrc": "index.html",
    "sourceUrls": [
        "https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-blade-fighter-vehicle-and-packaging",
        "http://necaonline.com/wp-content/uploads/2014/11/blade-fighter-final-design-copy2-1300x.jpg",
        "http://necaonline.com/wp-content/uploads/2014/11/Blade-Fighter1-1300x.jpg",
        "http://necaonline.com/wp-content/uploads/2014/11/Blade-Fighter3-1300x.jpg",
        "http://necaonline.com/wp-content/uploads/2014/11/Blade-Fighter_pkg8-1300x.jpg"
    ],
    "sourceOriginalProjectPath": "production/modular-weapons-20261207/continuation-20261208/generated/blade-fighter-capture-jaw-neca.png",
    "notesFr": [
        "Une unité de chaque pièce est un pixel du maître ; ni redessin ni changement de perspective.",
        "Gauche et droite décrivent la vue du maître, pas une attribution canonique au véhicule.",
        "Les pivots servent au placement. Aucun angle ni articulation physique n’est certifié.",
        "Les quatre joints restent fixes dans ce kit ; le gameplay décrit un futur montage véhicule.",
        "Une recomposition exacte ne certifie pas la fidélité aux photographies ou au plan NECA."
    ]
}
json_output("manifest.json", manifest)
template = (ROOT / "viewer.template.html").read_text()
assert template.count("__CAPTURE_JAW_KIT__") == 1
viewer_data = json.dumps(manifest, ensure_ascii=False).replace("<", "\\u003c")
output("index.html", template.replace("__CAPTURE_JAW_KIT__", viewer_data).encode())
assert (ROOT / "master.png").read_bytes() == source_bytes
print(json.dumps({"mode": "check" if CHECK else "build", "parts": len(part_records), "visiblePixels": visible,
                  "maxAlphaError": max_alpha_error, "maxVisibleChannelError": max_visible_error,
                  "allRgbaPixelsEqual": different_any == 0, "masterUnchanged": True}))
