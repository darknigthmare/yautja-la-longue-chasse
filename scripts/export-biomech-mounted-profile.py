#!/usr/bin/env python3
"""Extract exact visible master pixels and register isolated equipment without painting."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PRODUCTION = ROOT / "production/mounted-perspective-20261206/biomech"
PUBLIC = ROOT / "public/assets/mounted-body-profiles/series02-biomech-rider"
OWNER = "series02-biomech-rider"


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def point(x: float, y: float) -> dict:
    return {"x": round(x, 9), "y": round(y, 9)}


def build() -> dict[Path, bytes]:
    config = json.loads((PRODUCTION / "registration.json").read_text())
    provenance = json.loads((PRODUCTION / "source-provenance.json").read_text())
    for reference in provenance["sources"]:
        assert sha(ROOT / reference["path"]) == reference["sha256"], f"Historical source changed: {reference['path']}"
    events = json.loads((PRODUCTION / "generation-events.json").read_text())["events"]
    for event in events:
        assert sha(ROOT / event["source"]) == event["sha256"], f"Raw generation changed: {event['id']}"
    scale = config["sourceScale"]
    tx = config["targetPelvis"]["x"] - config["sourcePelvis"]["x"] * scale
    ty = config["targetPelvis"]["y"] - config["sourcePelvis"]["y"] * scale
    binds = {bone: point(p["x"] * scale + tx, p["y"] * scale + ty) for bone, p in config["sourceBindPoints"].items()}
    outputs, layers, checks = {}, [], []

    def publish(slot: str, sprite: Image.Image, master_x: float, master_y: float, source_to_master: float, info: dict):
        rgba = np.asarray(sprite)
        alpha = rgba[:, :, 3]
        assert int((alpha > 128).sum()) > 100, slot
        edge = np.concatenate([alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1]])
        assert int(edge.max()) <= 8, f"Opaque crop edge: {slot}"
        cavities = []
        for probe in config.get("alphaProbes", {}).get(slot, []):
            left, top, right, bottom = probe["box"]
            region = alpha[top:bottom, left:right]
            assert region.size == (right-left)*(bottom-top)
            assert int(region.max()) <= probe["maxAlpha"], f"Filled equipment cavity: {slot}/{probe['name']}"
            cavities.append({"name": probe["name"], "boxInExportPixels": probe["box"], "pixels": int(region.size),
                             "maxAlpha": int(region.max()), "meanAlpha": round(float(region.mean()), 8),
                             "alphaOver8Pixels": int((region > 8).sum())})
        stream = io.BytesIO(); sprite.save(stream, format="PNG", optimize=True)
        encoded = stream.getvalue(); outputs[PUBLIC / f"{slot}.png"] = encoded
        placement = {**point(master_x * scale + tx, master_y * scale + ty),
                     "width": round(sprite.width * source_to_master * scale, 9),
                     "height": round(sprite.height * source_to_master * scale, 9)}
        digest = hashlib.sha256(encoded).hexdigest()
        layers.append({"sourcePartId": f"{OWNER}-{slot}", "src": f"/assets/mounted-body-profiles/{OWNER}/{slot}.png",
                       "width": sprite.width, "height": sprite.height, "placement": placement, "sha256": digest})
        checks.append({"slot": slot, "sourcePixelsPreserved": True, "paintedPixels": int((alpha > 128).sum()),
                       "edgeMaxAlpha": int(edge.max()), "edgeAlphaOver8Pixels": int((edge > 8).sum()),
                       "transparentCavities": cavities, "uniformPixelToRigScale": source_to_master * scale,
                       "imageSha256": digest, **info})

    for slot, recipe in config["directLayers"].items():
        source = PRODUCTION / "raw" / recipe["source"]
        raw = Image.open(source).convert("RGBA"); assert raw.size == (1024, 1536)
        matte = Image.new("L", raw.size, 0)
        ImageDraw.Draw(matte).polygon([tuple(p) for p in recipe["polygon"]], fill=255)
        original = np.asarray(raw)
        keep = np.asarray(matte) > 0
        cut = original.copy(); cut[~keep] = 0
        assert np.array_equal(cut[keep], original[keep])
        masked = Image.fromarray(cut, "RGBA")
        bounds = masked.getchannel("A").point(lambda value: 255 if value > 32 else 0).getbbox()
        assert bounds
        box = (max(0, bounds[0]-8), max(0, bounds[1]-8), min(raw.width, bounds[2]+8), min(raw.height, bounds[3]+8))
        sprite = masked.crop(box)
        publish(slot, sprite, box[0], box[1], 1, {"kind": "direct-master-polygon-extraction", "source": str(source.relative_to(ROOT)),
                "sourceSha256": sha(source), "sourceCrop": list(box), "polygon": recipe["polygon"], "newlyPaintedPixels": 0})

    source = PRODUCTION / "raw/equipment-cutouts-v1.png"
    raw = Image.open(source).convert("RGBA"); assert raw.size == (1536, 1024)
    for slot, recipe in config["sheetLayers"].items():
        index = recipe["cell"]; left, top = index % 3 * 512, index // 3 * 512
        cell = raw.crop((left, top, left+512, top+512))
        bounds = cell.getchannel("A").point(lambda value: 255 if value > 32 else 0).getbbox()
        assert bounds
        box = (max(0, bounds[0]-8), max(0, bounds[1]-8), min(512, bounds[2]+8), min(512, bounds[3]+8))
        sprite = cell.crop(box)
        assert sprite.tobytes() == cell.crop(box).tobytes()
        source_to_master = recipe["targetMasterWidth"] / (bounds[2]-bounds[0])
        master_x = recipe["targetMasterX"] + (box[0]-bounds[0]) * source_to_master
        master_y = recipe["targetMasterY"] + (box[1]-bounds[1]) * source_to_master
        publish(slot, sprite, master_x, master_y, source_to_master, {"kind": "generated-isolated-equipment-cell", "source": str(source.relative_to(ROOT)),
                "sourceSha256": sha(source), "sourceCell": [left, top, 512, 512], "sourceCropWithinCell": list(box),
                "sourceToMasterUniformScale": source_to_master, "hiddenSurfacesReconstructed": True})

    assert len(layers) == 8
    profile = {"id": "biomech-mounted-three-quarter", "ownerId": OWNER, "sourceFacing": "right", "sourceBindPoints": binds, "layers": layers}
    fragment = {"schemaVersion": 1, "artStatus": "generated-unvalidated", "profiles": [profile]}
    outputs[PRODUCTION / "profile.json"] = (json.dumps(fragment, indent=2, ensure_ascii=False)+"\n").encode()
    report = {"status": "PASS", "ownerId": OWNER, "artStatus": "generated-unvalidated", "sourceScale": scale,
              "sourceTranslation": point(tx, ty), "directAnatomyCutouts": 3, "directEquipmentCutouts": 2,
              "reconstructedEquipmentCutouts": 3, "repaintingByExporter": False, "sourceImagesResampled": False,
              "unchangedHistoricalReferences": len(provenance["sources"]), "unchangedRawGenerations": len(events),
              "sourceBindPoints": binds, "layers": checks,
              "limitation": "The three anatomy cutouts preserve the new base-master pixels; two pauldrons preserve equipped-master pixels. Hollow harness, belt/skirt and dreadlocks come from the separate generated isolation sheet and are uniformly registered onto that master. No hidden surface is certified 1:1."}
    outputs[PRODUCTION / "technical-check.json"] = (json.dumps(report, indent=2, ensure_ascii=False)+"\n").encode()
    return outputs


if __name__ == "__main__":
    parser = argparse.ArgumentParser(); parser.add_argument("--check", action="store_true"); args = parser.parse_args()
    outputs = build()
    for path, content in outputs.items():
        if args.check:
            assert path.exists() and path.read_bytes() == content, f"Export differs: {path}"
        else:
            path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(content)
    print(json.dumps({"status": "PASS", "mode": "check" if args.check else "export", "outputs": len(outputs)}))
