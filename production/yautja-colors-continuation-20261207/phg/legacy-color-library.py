#!/usr/bin/env python3
"""Build portable pigments from existing Yautja artwork; never alter the source images.

Registered material tiles and modular pieces are sampled independently. The three
colors are representative clusters, not an official albedo or a semantic zone map.
Optional original PHG ZIPs are admitted only against all 156 existing SHA-256s.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import subprocess
import zipfile
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "app/game/data/yautjaColorLibrary.json"
RECEIPT = ROOT / "production/yautja-colors-20261207/sampling-receipt.json"
CHANNEL_LABELS = {"skin": "Peau", "dreads": "Dreads", "outfit": "Étoffes et filets", "armor": "Armure", "biomask": "Biomask"}
SLOT_CANDIDATES = {
    "skin": ("upper-arm-front", "forearm-front", "torso", "head"),
    "dreads": ("dreads",), "biomask": ("mask",),
    "armor": ("chest", "shoulder-front", "gauntlet-front", "greave-front", "head-crown", "shield"),
    "outfit": ("loincloth", "cape", "hip-clothing", "neck-wrap", "thigh-clothing-front"),
}
EXTRA_SAMPLES = {"head-crown", "facial-tendrils", "chest-accent", "cables", "backpack", "tail", "shield", "trophies", "held-trophy", "belt", "cape"}
EXTRA_CHANNELS = {"facial-tendrils": "skin", "tail": "skin", "cape": "outfit"}


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def registered_inputs() -> dict:
    js = """
      import {PHG_CHROMATIC_MATERIALS_V113,CHROMATIC_PALETTE_PRESETS_V115} from './app/game/hunterChromaticsV113.ts';
      import {HUNTER_PRESETS} from './app/game/hunterLore.ts';
      console.log(JSON.stringify({materials:PHG_CHROMATIC_MATERIALS_V113.filter(m=>m.status==='integrated'&&m.src),
        legacy:CHROMATIC_PALETTE_PRESETS_V115,presets:HUNTER_PRESETS}));
    """
    return json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--input-type=module", "-e", js], cwd=ROOT, text=True))


def sample(data: bytes, atlas: dict | None = None) -> dict:
    with Image.open(io.BytesIO(data)) as original:
        rgba = original.convert("RGBA")
        if atlas:
            tw, th = rgba.width / atlas["columns"], rgba.height / atlas["rows"]
            rgba = rgba.crop((round(atlas["column"] * tw), round(atlas["row"] * th),
                              round((atlas["column"] + 1) * tw), round((atlas["row"] + 1) * th)))
        pixels = np.asarray(rgba).reshape(-1, 4)
        visible = pixels[pixels[:, 3] >= 224, :3]
        if not len(visible):
            raise ValueError("Source contains no substantially opaque pixels")
        visible = visible[::max(1, len(visible) // 32768)]
        # Collapse nearby colors before deterministic weighted clustering. Alpha
        # borders are excluded, so transparent black never becomes a pigment.
        buckets, inverse, counts = np.unique(visible // 24, axis=0, return_inverse=True, return_counts=True)
        means = np.column_stack([np.bincount(inverse, weights=visible[:, c]) / counts for c in range(3)])
        centers = [means[int(np.argmax(counts))]]
        for _ in range(min(5, len(buckets) - 1)):
            distance = np.min(((means[:, None] - np.array(centers)[None]) ** 2).sum(axis=2), axis=1)
            centers.append(means[int(np.argmax(distance * np.sqrt(counts)))])
        centers = np.array(centers)
        weights = np.zeros(len(centers))
        for _ in range(10):
            assigned = ((means[:, None] - centers[None]) ** 2).sum(axis=2).argmin(axis=1)
            for idx in range(len(centers)):
                take = assigned == idx
                weights[idx] = counts[take].sum()
                if weights[idx]: centers[idx] = np.average(means[take], weights=counts[take], axis=0)
        luminance = centers @ np.array([.2126, .7152, .0722])
        # Inked comic pieces contain large near-black outlines. Those belong in
        # the shadow swatch, not in place of their visibly blue/ochre midtone.
        midtones = [i for i in range(len(centers)) if 27 <= luminance[i] <= 230 and weights[i] / weights.sum() >= .055]
        primary = max(midtones, key=lambda i: weights[i]) if midtones else int(weights.argmax())
        others = [i for i in np.argsort(-weights) if i != primary and weights[i] / weights.sum() >= .025]
        if not others: others = [primary]
        # Dark and light clusters preserve useful contrast without inventing
        # independent anatomical boundaries in the original illustration.
        secondary = min(others, key=lambda i: luminance[i])
        accent = max(others, key=lambda i: luminance[i])
        hexc = lambda i: "#" + "".join(f"{min(255,max(0,int(round(x)))):02x}" for x in centers[i])
        return {"primary": hexc(primary), "secondary": hexc(secondary), "accent": hexc(accent)}


def source_bytes(path: str) -> bytes:
    local = ROOT / "public" / path.lstrip("/")
    if local.is_file(): return local.read_bytes()
    return subprocess.check_output(["git", "show", "HEAD:public" + path], cwd=ROOT)


def build(archives: Path | None, check: bool) -> None:
    inputs = registered_inputs()
    catalogue = json.loads((ROOT / "app/game/data/userHunterVariants.json").read_text())
    parts = {p["id"]: p for p in catalogue["parts"]}
    palettes, proofs = [], []
    byte_cache: dict[str, bytes] = {}

    def measured(path: str, atlas: dict | None = None) -> tuple[dict, dict]:
        data = byte_cache.setdefault(path, source_bytes(path)) if path not in byte_cache else byte_cache[path]
        evidence = {"path": path, "sha256": sha(data), **({"atlas": atlas} if atlas else {})}
        return sample(data, atlas), evidence

    for owner in catalogue["variants"] + catalogue.get("accessoryCollections", []):
        own = {p["slot"]: p for p in (parts[x] for x in owner.get("defaultPartIds", []))}
        if not own: own = {p["slot"]: p for p in parts.values() if p["variantId"] == owner["id"]}
        channels, samples = {}, []
        used = set()
        for channel, slots in SLOT_CANDIDATES.items():
            selected = next((own[s] for s in slots if s in own), None)
            if not selected: continue
            colors, evidence = measured(selected["src"])
            channels[channel] = colors
            samples.append({"id": selected["slot"], "label": CHANNEL_LABELS[channel], "channel": channel, "colors": colors})
            used.add(selected["slot"])
            proofs.append({"paletteId": "user-" + owner["id"], "sampleId": selected["slot"], **evidence})
        for slot in sorted(set(own) & EXTRA_SAMPLES - used):
            colors, evidence = measured(own[slot]["src"])
            samples.append({"id": slot, "label": own[slot]["name"], "channel": EXTRA_CHANNELS.get(slot, "armor"), "colors": colors})
            proofs.append({"paletteId": "user-" + owner["id"], "sampleId": slot, **evidence})
        if not samples: continue
        palettes.append({"id": "user-" + owner["id"], "label": owner["name"], "origin": "user-reference",
            "family": "Personnages et pièces créés", "evidence": "sampled-game-art", "referenceId": owner["referenceId"],
            "variantId": owner["id"], "note": "Couleurs prélevées sur les sprites du jeu. Les parties reconstruites gardent leurs réserves de fidélité.",
            "channels": channels, "samples": samples})

    for material in inputs["materials"]:
        colors, evidence = measured(material["src"], material.get("atlas"))
        palettes.append({"id": "material-" + material["id"], "label": material["label"], "origin": "phg",
            "family": "Matières PHG intégrées", "evidence": "sampled-reconstruction", "materialId": material["id"],
            "note": "Pigments prélevés sur la matière reconstituée du jeu ; valeurs PHG officielles non certifiées.",
            "channels": {material["channel"]: colors}, "samples": [{"id": material["channel"], "label": CHANNEL_LABELS[material["channel"]],
                "channel": material["channel"], "colors": colors}]})
        proofs.append({"paletteId": "material-" + material["id"], **evidence})

    archive_proofs = []
    if archives:
        original = json.loads((ROOT / "app/game/data/phgDriveV120Catalog.json").read_text())
        opened: dict[str, zipfile.ZipFile] = {}
        try:
            for name in sorted({a["sourceArchive"] for a in original["assets"]}):
                file = archives / name
                archive_proofs.append({"name": name, "sha256": sha(file.read_bytes()), "bytes": file.stat().st_size})
                opened[name] = zipfile.ZipFile(file)
            for asset in original["assets"]:
                z = opened[asset["sourceArchive"]]
                members = [n for n in z.namelist() if n == asset["sourcePath"] or n.endswith("/" + asset["sourcePath"])]
                if len(members) != 1: raise ValueError("Missing or ambiguous source " + asset["id"])
                data = z.read(members[0])
                if sha(data) != asset["sourceSha256"]: raise ValueError("Source SHA mismatch " + asset["id"])
                channel = asset["candidateChannel"]
                if channel not in CHANNEL_LABELS:
                    channel = "biomask" if "masque" in asset["id"] else "armor"
                colors = sample(data)
                palettes.append({"id": "archive-" + asset["id"], "label": asset["label"], "origin": "phg",
                    "family": "Pigments PHG retrouvés", "evidence": "sampled-reconstruction", "archiveAssetId": asset["id"],
                    "note": "Couleurs prélevées sur le PNG original vérifié. Le choix du pigment n’installe pas sa texture.",
                    "channels": {channel: colors}, "samples": [{"id": channel, "label": CHANNEL_LABELS[channel], "channel": channel, "colors": colors}]})
                proofs.append({"paletteId": "archive-" + asset["id"], "archive": asset["sourceArchive"], "member": members[0], "sha256": sha(data)})
        finally:
            for z in opened.values(): z.close()
    elif OUTPUT.is_file():
        # Rechecking local artwork never requires another download of private
        # archives. Recovered pigments are retained with their prior evidence.
        prior = json.loads(OUTPUT.read_text())
        palettes.extend(p for p in prior["palettes"] if p["id"].startswith("archive-"))
        if RECEIPT.is_file():
            receipt = json.loads(RECEIPT.read_text())
            proofs.extend(p for p in receipt["samples"] if p["paletteId"].startswith("archive-"))
            archive_proofs = receipt["archives"]

    payload = {"schemaVersion": 1, "method": "opaque-pixel-weighted-clusters-v2", "officialColorCertification": False, "palettes": palettes}
    receipt = {"schemaVersion": 1, "method": payload["method"], "sourceCatalogueSha256": sha((ROOT / "app/game/data/userHunterVariants.json").read_bytes()),
        "palettes": len(palettes), "byOrigin": dict(Counter(p["origin"] for p in palettes)), "sampleCount": len(proofs), "archives": archive_proofs, "samples": proofs}
    encoded = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    receipt_encoded = json.dumps(receipt, ensure_ascii=False, indent=2) + "\n"
    if check:
        if not OUTPUT.is_file() or OUTPUT.read_text() != encoded: raise SystemExit("Palette library is stale; rebuild explicitly")
        if not RECEIPT.is_file() or RECEIPT.read_text() != receipt_encoded: raise SystemExit("Sampling receipt is stale")
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_text(encoded)
        RECEIPT.write_text(receipt_encoded)
    print(json.dumps({"status": "PASS", "palettes": len(palettes), "sampleCount": len(proofs), "archives": len(archive_proofs), "byOrigin": receipt["byOrigin"]}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, help="Directory with the seven original PHG ZIP archives")
    parser.add_argument("--check", action="store_true", help="Read-only determinism and source fingerprint check")
    args = parser.parse_args()
    build(args.archives, args.check)
