#!/usr/bin/env python3
"""Expose the remaining opaque artwork colours and every modular source piece.

Existing palette IDs, representative triplets and source receipts are preserved.
Extra pigments come from actual opaque source pixels, including smaller chromatic
accents. They are reusable colours, not a semantic segmentation or official RGBs.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import io
import json
import math
import subprocess
import zipfile
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image, __version__ as pillow_version

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "app/game/data/yautjaExtendedPigments.json"
RECEIPT = ROOT / "production/yautja-colors-continuation-20261207/extended-pigments-receipt.json"
METHOD = "opaque-perceptual-pigments-v1"
SOURCES = (
    ("app/game/data/yautjaColorLibrary.json", "production/yautja-colors-20261207/sampling-receipt.json"),
    ("app/game/data/yautjaArchiveColorPalettes.json", "production/yautja-colors-20261207/archive-sampling-receipt.json"),
    ("app/game/data/yautjaArsenalColorPalettes.json", "production/yautja-colors-20261207/arsenal-sampling-receipt.json"),
)
SAMPLER_PATH = ROOT / "scripts/build-yautja-color-library.py"
spec = importlib.util.spec_from_file_location("yautja_triplet_sampler", SAMPLER_PATH)
sampler = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sampler)


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def lab(rgb: np.ndarray) -> np.ndarray:
    """sRGB/D65 to CIE L*a*b*, used only to avoid near-duplicate swatches."""
    rgb = np.asarray(rgb, dtype=np.float64) / 255
    linear = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
    xyz = linear @ np.array([[.4124564, .3575761, .1804375],
                             [.2126729, .7151522, .0721750],
                             [.0193339, .1191920, .9503041]]).T
    xyz /= np.array([.95047, 1, 1.08883])
    f = np.where(xyz > (6 / 29) ** 3, np.cbrt(xyz), xyz / (3 * (6 / 29) ** 2) + 4 / 29)
    return np.column_stack((116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])))


def extended(data: bytes, triplet: dict, atlas: dict | None = None) -> tuple[list, dict]:
    with Image.open(io.BytesIO(data)) as image:
        rgba = image.convert("RGBA")
        if atlas:
            tw, th = rgba.width / atlas["columns"], rgba.height / atlas["rows"]
            rgba = rgba.crop((round(atlas["column"] * tw), round(atlas["row"] * th),
                              round((atlas["column"] + 1) * tw), round((atlas["row"] + 1) * th)))
        pixels = np.asarray(rgba).reshape(-1, 4)
        opaque = pixels[pixels[:, 3] >= 224, :3]
        if not len(opaque):
            raise ValueError("Source contains no substantially opaque pixels")
        visible = opaque[::max(1, math.ceil(len(opaque) / 32768))]
        perceptual = lab(visible)
        # Perceptual bins keep small red/gold/blue details separate from large
        # neutral shadows. The selected representative is an actual RGB pixel.
        bins = np.floor(perceptual / np.array([9., 12., 12.])).astype(np.int16)
        _, inverse, counts = np.unique(bins, axis=0, return_inverse=True, return_counts=True)
        means = np.column_stack([np.bincount(inverse, weights=perceptual[:, c]) / counts for c in range(3)])
        candidates = []
        for i in np.flatnonzero(counts >= max(12, math.ceil(len(visible) * .001))):
            indices = np.flatnonzero(inverse == i)
            representative = indices[np.argmin(((perceptual[indices] - means[i]) ** 2).sum(axis=1))]
            candidates.append((visible[representative], perceptual[representative], int(counts[i])))
        selected = [str(x).lower() for x in triplet.values() if x]
        reference = lab(np.array([[int(h[j:j + 2], 16) for j in (1, 3, 5)] for h in selected]))
        extras = []
        while candidates and len(extras) < 9:
            ranked = []
            for index, (rgb, color_lab, count) in enumerate(candidates):
                distance = float(np.sqrt(((reference - color_lab) ** 2).sum(axis=1)).min())
                chroma = float(np.hypot(color_lab[1], color_lab[2]))
                # Favour a visible, distinct pigment rather than every shade of
                # one grey. Frequency is sublinear so small accents survive.
                utility = count ** .45 * min(distance, 70) * (1 + min(chroma, 80) / 80)
                if distance >= 10:
                    ranked.append((utility, -index, index))
            if not ranked:
                break
            _, _, index = max(ranked)
            rgb, color_lab, count = candidates.pop(index)
            hex_value = "#" + "".join(f"{int(value):02x}" for value in rgb)
            if hex_value in selected:
                continue
            extras.append({"hex": hex_value, "sampledShare": round(count / len(visible), 6)})
            selected.append(hex_value)
            reference = np.vstack((reference, color_lab))
        return extras, {"width": rgba.width, "height": rgba.height, "alphaThreshold": 224,
                        "eligibleOpaquePixels": len(opaque), "sampledOpaquePixels": len(visible)}


def build(archives: Path | None, check: bool, verify_local: bool) -> None:
    input_bytes = {path: (ROOT / path).read_bytes() for pair in SOURCES for path in pair}
    users_path = "app/game/data/userHunterVariants.json"
    input_bytes[users_path] = (ROOT / users_path).read_bytes()
    users = json.loads(input_bytes[users_path])
    palettes = {p["id"]: p for path, _ in SOURCES for p in json.loads(input_bytes[path])["palettes"]}
    jobs = []
    represented = set()
    for catalogue_path, receipt_path in SOURCES:
        for proof in json.loads(input_bytes[receipt_path])["samples"]:
            palette = palettes[proof["paletteId"]]
            sample_id = proof.get("sampleId", palette["samples"][0]["id"])
            sample = next(s for s in palette["samples"] if s["id"] == sample_id)
            jobs.append((palette["id"], sample, proof))
            if proof.get("path"):
                represented.add((palette["id"], proof["path"]))

    js = """
      import { build } from 'esbuild'; import { createRequire } from 'node:module';
      const source = `import {userHunterColorBinding} from './app/game/userHunterColors.ts';
        import d from './app/game/data/userHunterVariants.json';
        export const channels=Object.fromEntries(d.parts.map(p=>[p.id,userHunterColorBinding(p).channel]));`;
      const compiled = await build({stdin:{contents:source,resolveDir:process.cwd(),loader:'ts'},
        bundle:true,platform:'node',format:'cjs',packages:'external',write:false,logLevel:'silent'});
      const module={exports:{}};
      new Function('require','module','exports',compiled.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
      console.log(JSON.stringify(module.exports.channels));
    """
    channels = json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--input-type=module", "-e", js], cwd=ROOT, text=True))
    additions = []
    for part in users["parts"]:
        palette_id = "user-" + part["variantId"]
        if (palette_id, part["src"]) in represented:
            continue
        if palette_id not in palettes:
            raise ValueError("Modular source has no owning palette: " + part["id"])
        sample = {"id": "part-" + part["id"], "label": part["name"], "channel": channels[part["id"]], "partId": part["id"]}
        proof = {"paletteId": palette_id, "sampleId": sample["id"], "path": part["src"], "partId": part["id"]}
        jobs.append((palette_id, sample, proof))
        additions.append({"paletteId": palette_id, "sample": sample})

    previous_payload = json.loads(OUTPUT.read_text()) if OUTPUT.is_file() else {}
    previous_receipt = json.loads(RECEIPT.read_text()) if RECEIPT.is_file() else {}
    prior_entries = {(entry["paletteId"], entry["sampleId"]): entry for entry in previous_payload.get("entries", [])}
    prior_proofs = {(entry["paletteId"], entry["sampleId"]): entry for entry in previous_receipt.get("samples", [])}
    prior_additions = {(entry["paletteId"], entry["sample"]["id"]): entry["sample"] for entry in previous_payload.get("additionalSamples", [])}
    zips = {}
    entries, receipts = [], []
    try:
        for position, (palette_id, sample, proof) in enumerate(jobs):
            key = (palette_id, sample["id"])
            source = {k: proof[k] for k in ("path", "archive", "member", "atlas", "partId") if k in proof}
            local = ROOT / ("public" + proof["path"]) if proof.get("path") else None
            unavailable = (proof.get("archive") and not proof.get("path") and not archives) or (verify_local and local and not local.is_file())
            if unavailable:
                prior = prior_proofs.get(key)
                if key not in prior_entries or not prior or any(prior.get(k) != v for k, v in source.items()) or (proof.get("sha256") and prior["sha256"] != proof["sha256"]):
                    raise ValueError("A source cannot be omitted without an unchanged verified receipt: " + str(key))
                if prior.get("samplerSha256") != sha(Path(__file__).read_bytes()):
                    raise ValueError("Retained source was sampled with a different method: " + str(key))
                entries.append(prior_entries[key])
                receipts.append(prior)
                if "colors" not in sample:
                    sample["colors"] = prior_additions[key]["colors"]
                continue
            if proof.get("path"):
                data = sampler.source_bytes(proof["path"])
            else:
                name = proof["archive"]
                if name not in zips:
                    zips[name] = zipfile.ZipFile(archives / name)
                data = zips[name].read(proof["member"])
            source_sha = sha(data)
            if proof.get("sha256") and proof["sha256"] != source_sha:
                raise ValueError("Source fingerprint changed: " + str(key))
            if "colors" not in sample:
                sample["colors"] = sampler.sample(data, proof.get("atlas"))
            pigments, pixel_counts = extended(data, sample["colors"], proof.get("atlas"))
            entries.append({"paletteId": palette_id, "sampleId": sample["id"], "pigments": pigments})
            receipts.append({"paletteId": palette_id, "sampleId": sample["id"], **source, "sha256": source_sha,
                             "samplerSha256": sha(Path(__file__).read_bytes()), **pixel_counts,
                             "extraPigmentCount": len(pigments)})
            if (position + 1) % 250 == 0:
                print(json.dumps({"sampled": position + 1, "total": len(jobs)}), flush=True)
    finally:
        for archive in zips.values():
            archive.close()
    if len({(e["paletteId"], e["sampleId"]) for e in entries}) != len(entries):
        raise ValueError("Duplicate sample identity")
    payload = {"schemaVersion": 1, "method": METHOD, "officialColorCertification": False,
               "additionalSamples": additions, "entries": entries}
    receipt = {"schemaVersion": 1, "method": METHOD, "pythonLibraries": {"Pillow": pillow_version, "numpy": np.__version__},
               "inputSha256": {path: sha(data) for path, data in input_bytes.items()},
               "originalTripletSamplerSha256": sha(SAMPLER_PATH.read_bytes()), "sampleCount": len(entries),
               "additionalModularSamples": len(additions), "modularParts": len(users["parts"]),
               "extraPigments": sum(len(e["pigments"]) for e in entries),
               "bySource": dict(Counter("archive" if "archive" in p and "path" not in p else "public" for p in receipts)),
               "samples": receipts}
    for path, original in input_bytes.items():
        if (ROOT / path).read_bytes() != original:
            raise ValueError("Input changed during sampling: " + path)
    for target, content in ((OUTPUT, payload), (RECEIPT, receipt)):
        encoded = json.dumps(content, ensure_ascii=False, indent=2) + "\n"
        if check:
            if not target.is_file() or target.read_text() != encoded:
                raise SystemExit("Extended pigments are stale; rebuild explicitly: " + str(target.relative_to(ROOT)))
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(encoded)
    print(json.dumps({"status": "PASS", "samples": len(entries), "additionalModularSamples": len(additions),
                      "extraPigments": receipt["extraPigments"]}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, help="Original verified PHG ZIP directory")
    parser.add_argument("--check", action="store_true", help="Compare deterministic outputs without writing")
    parser.add_argument("--verify-local", action="store_true", help="Recompute checked-out sources, retain verified receipts for other sources")
    args = parser.parse_args()
    build(args.archives, args.check, args.verify_local)
