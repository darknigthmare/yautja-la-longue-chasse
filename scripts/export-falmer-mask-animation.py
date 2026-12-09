#!/usr/bin/env python3
"""Extract the six authored Falmer in-betweens without resampling or repainting."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PRODUCTION = ROOT / "production/mounted-refinement-20261206/falmer"
PUBLIC = ROOT / "public/assets/user-variants/series02-masks/animation"
SOURCE = PRODUCTION / "raw/opening-intermediates-v2.png"


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def png_bytes(image: Image.Image) -> bytes:
    stream = io.BytesIO()
    image.save(stream, format="PNG", optimize=True)
    return stream.getvalue()


def build() -> dict[Path, bytes]:
    raw = Image.open(SOURCE).convert("RGBA")
    assert raw.size == (1536, 1024)
    catalogue = json.loads((ROOT / "app/game/data/userHunterVariants.json").read_text())
    parts = {p["id"]: p for p in catalogue["parts"]}
    closed = parts["series02-mask-falmer-covered"]
    opened = parts["series02-mask-falmer-open"]
    outputs: dict[Path, bytes] = {}
    frames = []
    checks = []
    for key, part in (("closed", closed), ("open", opened)):
        frames.append({"id": key, "src": part["src"], "placement": part["placement"],
                       "kind": "original-endpoint", "partId": part["id"],
                       "sha256": sha(ROOT / "public" / part["src"].lstrip("/"))})
    endpoints = frames
    frames = [endpoints[0]]
    scale = 85 / 421
    placement = {"x": round(133 - 288 * scale, 9), "y": round(16 - 54 * scale, 9),
                 "width": round(576 * scale, 9), "height": round(576 * scale, 9)}
    for index in range(6):
        left, top = index % 3 * 512, index // 3 * 512
        cell = raw.crop((left, top, left + 512, top + 512))
        dx = (0, 32, 63)[index % 3]
        dy = 32 if index < 3 else 31
        canvas = Image.new("RGBA", (576, 576))
        canvas.paste(cell, (dx, dy))
        # Entire source cells (including alpha) are retained; only integer translation.
        assert canvas.crop((dx, dy, dx + 512, dy + 512)).tobytes() == cell.tobytes()
        alpha = canvas.getchannel("A")
        visible = alpha.point(lambda value: 255 if value > 64 else 0)
        bounds = visible.getbbox()
        assert bounds and all((bounds[0] > 0, bounds[1] > 0, bounds[2] < 576, bounds[3] < 576))
        filename = f"opening-{index + 1:02d}.png"
        encoded = png_bytes(canvas)
        outputs[PUBLIC / filename] = encoded
        image_sha = hashlib.sha256(encoded).hexdigest()
        frame = {"id": f"opening-{index + 1:02d}",
                 "src": f"/assets/user-variants/series02-masks/animation/{filename}",
                 "placement": placement, "kind": "generated-inbetween", "sha256": image_sha,
                 "sourceCell": {"x": left, "y": top, "width": 512, "height": 512},
                 "translation": {"x": dx, "y": dy}, "width": 576, "height": 576}
        frames.append(frame)
        checks.append({"frame": frame["id"], "sourcePixelsPreserved": True,
                       "significantAlphaBounds": list(bounds), "sha256": image_sha})
    frames.append(endpoints[1])
    assert len({frame["sha256"] for frame in frames}) == 8
    manifest = {"schemaVersion": 1, "id": "series02-falmer-opening",
                "artStatus": "generated-unvalidated", "name": "Falmer — ouverture et fermeture",
                "partIds": [closed["id"], opened["id"]], "frameDurationMs": 125,
                "endpointHoldMs": 625, "frames": frames,
                "fidelityNote": "Les deux PNG fermé et ouvert d’origine restent les extrémités exactes. Les six états intermédiaires sont dessinés depuis ces références ; leur mouvement et leurs surfaces révélées sont reconstruits. La validation artistique 1:1 reste ouverte."}
    outputs[ROOT / "app/game/data/userFalmerMaskAnimation.json"] = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode()
    report = {"status": "PASS", "source": str(SOURCE.relative_to(ROOT)), "sourceSha256": sha(SOURCE),
              "generatedInbetweens": 6, "originalEndpoints": 2, "distinctImages": 8,
              "operations": ["512×512 source cell extraction", "integer translation into 576×576 transparent canvas"],
              "resampling": False, "repainting": False, "frames": checks, "endpoints": endpoints,
              "rejectedSource": {"path": "raw/opening-intermediates.png",
                                 "reason": "Les deux dernières poses ouvraient plus que le PNG ouvert d’origine."}}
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
