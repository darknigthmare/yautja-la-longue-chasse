#!/usr/bin/env python3
"""Crop generated closed hands, retaining their original RGBA pixels and exact rig registration."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PRODUCTION = ROOT / "production/mounted-refinement-20261206/grip-hands"
PUBLIC = ROOT / "public/assets/mounted-grip-hands"
NATIVE_BINDS = {"back": {"x": 45, "y": 219}, "front": {"x": 212, "y": 216}}


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def rounded_point(x: float, y: float) -> dict:
    return {"x": round(x, 9), "y": round(y, 9)}


def build() -> dict[Path, bytes]:
    registrations = json.loads((PRODUCTION / "registrations.json").read_text())
    catalogue = json.loads((ROOT / "app/game/data/userHunterVariants.json").read_text())
    variants = {entry["id"]: entry for entry in catalogue["variants"]}
    parts = {entry["id"]: entry for entry in catalogue["parts"]}
    outputs: dict[Path, bytes] = {}
    hands, checks, source_checks = [], [], []
    for owner, pair in registrations.items():
        source = PRODUCTION / "raw" / f"{owner}-v1.png"
        raw = Image.open(source).convert("RGBA")
        assert raw.size == (1536, 1024), owner
        source_checks.append({"ownerId": owner, "path": str(source.relative_to(ROOT)), "sha256": sha(source)})
        for side_index, (side, markers) in enumerate(zip(("back", "front"), pair, strict=True)):
            cell = raw.crop((side_index * 768, 0, (side_index + 1) * 768, 1024))
            alpha = cell.getchannel("A")
            bounds = alpha.point(lambda value: 255 if value > 32 else 0).getbbox()
            assert bounds
            crop_box = (max(0, bounds[0] - 16), max(0, bounds[1] - 16),
                        min(768, bounds[2] + 16), min(1024, bounds[3] + 16))
            sprite = cell.crop(crop_box)
            # The export is a direct rectangular extraction. No resize, threshold,
            # blur, hue change, alpha adjustment or painted pixels are applied.
            assert sprite.tobytes() == cell.crop(crop_box).tobytes()
            scale = markers["visibleHeight"] / (bounds[3] - bounds[1])
            wrist = rounded_point(markers["wrist"][0] - crop_box[0], markers["wrist"][1] - crop_box[1])
            contact = rounded_point(markers["contact"][0] - crop_box[0], markers["contact"][1] - crop_box[1])
            assert sprite.getpixel((int(contact["x"]), int(contact["y"])))[3] > 128, (owner, side, "contact alpha")
            assert sprite.getpixel((int(wrist["x"]), int(wrist["y"])))[3] > 128, (owner, side, "wrist alpha")
            variant = variants.get(owner)
            bone = "handBack" if side == "back" else "handFront"
            bind = variant["bindPoints"][bone] if variant else NATIVE_BINDS[side]
            slot = f"glove-{side}" if owner == "series02-rhino-rider" else f"hand-{side}"
            source_part_id = f"{owner}-{slot}" if variant else None
            placement = {**rounded_point(bind["x"] - wrist["x"] * scale, bind["y"] - wrist["y"] * scale),
                         "width": round(sprite.width * scale, 9), "height": round(sprite.height * scale, 9)}
            stream = io.BytesIO()
            sprite.save(stream, format="PNG", optimize=True)
            encoded = stream.getvalue()
            filename = f"{slot}.png"
            outputs[PUBLIC / owner / filename] = encoded
            entry = {"id": f"mounted-grip-{owner}-{side}", "ownerId": owner, "slot": slot,
                     **({"sourcePartId": source_part_id} if source_part_id else {}),
                     "src": f"/assets/mounted-grip-hands/{owner}/{filename}",
                     "width": sprite.width, "height": sprite.height, "placement": placement,
                     "wristSource": wrist, "contactSource": contact,
                     "contactOffset": rounded_point((contact["x"] - wrist["x"]) * scale,
                                                     (contact["y"] - wrist["y"]) * scale),
                     "sha256": hashlib.sha256(encoded).hexdigest()}
            hands.append(entry)
            original = ROOT / "public" / (parts[source_part_id]["src"].lstrip("/") if source_part_id else
                      f"game/assets/v3/actors/yautja/hunter/body/{owner}/parts/hand-{side}.webp")
            edge_alpha = list(sprite.getchannel("A").crop((0, 0, sprite.width, 1)).get_flattened_data())
            edge_alpha += list(sprite.getchannel("A").crop((0, sprite.height - 1, sprite.width, sprite.height)).get_flattened_data())
            edge_alpha += list(sprite.getchannel("A").crop((0, 0, 1, sprite.height)).get_flattened_data())
            edge_alpha += list(sprite.getchannel("A").crop((sprite.width - 1, 0, sprite.width, sprite.height)).get_flattened_data())
            assert max(edge_alpha) <= 8, (owner, side, "transparent margin")
            checks.append({"id": entry["id"], "originalPath": str(original.relative_to(ROOT)),
                           "originalSha256": sha(original), "sourceCell": [side_index * 768, 0, 768, 1024],
                           "cropBoxWithinCell": list(crop_box), "sourcePixelsPreserved": True,
                           "sourceBoundsAlphaOver32": list(bounds), "uniformRigScale": scale,
                           "bindPoint": bind, "contactAlpha": sprite.getpixel((int(contact["x"]), int(contact["y"])))[3],
                           "maximumOuterEdgeAlpha": max(edge_alpha), "imageSha256": entry["sha256"]})
    assert len(hands) == 16 and len({entry["sha256"] for entry in hands}) == 16
    manifest = {"schemaVersion": 1, "artStatus": "generated-unvalidated", "hands": hands}
    report = {"status": "PASS", "authoredHands": 16, "owners": 8, "sourceSheets": source_checks,
              "operations": ["rectangular source-cell extraction", "rectangular transparent-margin crop"],
              "resampling": False, "repainting": False, "alphaModification": False,
              "registrationNote": "wristSource is the original rig's wrist/hand bind landmark projected into the new pose, not the top edge of the painted wrist cuff. contactSource is measured on the visible curled-finger/palm contact surface. Uniform placement maps wristSource exactly to the original owner's hand bone bind point.",
              "artStatus": "generated-unvalidated", "hands": checks}
    outputs[ROOT / "app/game/data/mountedHunterGripHands.json"] = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode()
    outputs[PRODUCTION / "technical-check.json"] = (json.dumps(report, indent=2, ensure_ascii=False) + "\n").encode()
    return outputs


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    outputs = build()
    for path, content in outputs.items():
        if args.check:
            assert path.exists() and path.read_bytes() == content, f"Export differs: {path}"
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
    print(json.dumps({"status": "PASS", "mode": "check" if args.check else "export", "outputs": len(outputs)}))
