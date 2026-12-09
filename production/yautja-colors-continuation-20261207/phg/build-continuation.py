#!/usr/bin/env python3
"""Build reviewed PHG colour additions without changing existing source catalogues.

Archive combinations retain their original reconstruction status. Public image
selections are explicit measured regions; neither names nor swatch positions
are used to manufacture colours or to establish an unobserved shader identity.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import io
import json
import re
import zipfile
from collections import Counter
from pathlib import Path

from PIL import Image, __version__ as pillow_version

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUTPUT = ROOT / "app/game/data/yautjaPhgColorContinuation.json"
COMMON_SAMPLER = ROOT / "scripts/build-yautja-color-library.py"
EXTENDED_SAMPLER = ROOT / "scripts/build-yautja-extended-pigments.py"
PREFIX = "YAUTJA_PHG_RECONSTRUIT_156/"


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def json_file(path: Path):
    return json.loads(path.read_text())


def build(archives: Path | None, check: bool = False):
    spec = importlib.util.spec_from_file_location("phg_continuation_sampler", COMMON_SAMPLER)
    sampler = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(sampler)
    extended_spec = importlib.util.spec_from_file_location("phg_extended_sampler", EXTENDED_SAMPLER)
    extended_sampler = importlib.util.module_from_spec(extended_spec)
    extended_spec.loader.exec_module(extended_sampler)
    baseline = json_file(HERE / "initial-unresolved.json")
    references = {r["id"]: r for r in baseline["references"]}
    catalogue = {a["id"]: a for a in json_file(ROOT / "app/game/data/phgDriveV120Catalog.json")["assets"]}
    combination_bytes = (HERE / "archive-combinations.json").read_bytes()
    if archives:
        archive_path = archives / "YAUTJA_PHG_PEAUX_DREADS_PARURES_01_SUR_04.zip"
        with zipfile.ZipFile(archive_path) as bundle:
            if bundle.read(PREFIX + "DREADS_COMBINAISONS.json") != combination_bytes:
                raise ValueError("Historical combination ledger no longer matches the original archive")
    combinations = json.loads(combination_bytes)
    previous_payload = json_file(OUTPUT) if OUTPUT.is_file() else {}
    previous_receipt = json_file(HERE / "sampling-receipt.json") if (HERE / "sampling-receipt.json").is_file() else {}
    previous_samples = {s["sourceAssetId"]: s for p in previous_payload.get("palettes", [])
                        for s in p["samples"] if s.get("sourceAssetId")}
    previous_proofs = {s["assetId"]: s for s in previous_receipt.get("samples", []) if s.get("assetId")}
    receipts, palettes, links, sources = [], [], [], []
    archive_cache = {}
    measurements = {}
    resolutions = {r["id"]: {"referenceId": r["id"], "status": "unresolved-visual-mapping",
        "reason": "Nom documenté ; aucune sélection visuelle nommée et exploitable n’est encore reliée à cette référence.",
        "sourceUrls": [r["sourceUrl"]], "officialColorCertification": False} for r in baseline["references"]}

    def measured_archive(asset_id):
        if asset_id in measurements:
            return measurements[asset_id]
        asset = catalogue[asset_id]
        name = asset["sourceArchive"]
        entry = PREFIX + asset["sourcePath"]
        if not archives:
            proof = previous_proofs.get(asset_id)
            sample = previous_samples.get(asset_id)
            if not proof or not sample or not proof.get("sourceHashMatchesCatalogue"):
                raise ValueError("No previously verified source pixels for: " + asset_id)
            expected = {"assetId": asset_id, "sourceArchive": name, "sourceEntry": entry,
                        "sourceSha256": asset["sourceSha256"], "expectedSha256": asset["sourceSha256"]}
            if any(proof.get(k) != v for k, v in expected.items()):
                raise ValueError("Archive provenance changed: " + asset_id)
            if previous_receipt.get("samplerSha256") != sha(COMMON_SAMPLER.read_bytes()) or previous_receipt.get("extendedSamplerSha256") != sha(EXTENDED_SAMPLER.read_bytes()):
                raise ValueError("Sampler changed; original archives are required: " + asset_id)
            if proof.get("colors") != sample["colors"] or proof.get("pigments") != sample.get("pigments"):
                raise ValueError("Retained measurement does not match its verified receipt: " + asset_id)
            clean_proof = {k: v for k, v in proof.items() if k not in ["paletteId", "sampleId"]}
            measurements[asset_id] = (sample["colors"], sample["pigments"], clean_proof)
            return measurements[asset_id]
        if name not in archive_cache:
            archive_cache[name] = zipfile.ZipFile(archives / name)
        data = archive_cache[name].read(entry)
        digest = sha(data)
        if digest != asset["sourceSha256"]:
            raise ValueError("Archive SHA mismatch: " + asset_id)
        colors = sampler.sample(data)
        pigments, pixel_counts = extended_sampler.extended(data, colors)
        proof = {"assetId": asset_id, "sourceArchive": name, "sourceEntry": entry,
            "sourceSha256": digest, "expectedSha256": asset["sourceSha256"], "sourceHashMatchesCatalogue": True,
            "colors": colors, "pigments": pigments, "extraPigmentCount": len(pigments), **pixel_counts}
        measurements[asset_id] = (colors, pigments, proof)
        return measurements[asset_id]

    try:
        for combination in combinations["combinations"]:
            name = combination["reference_name"]
            matches = [r for r in baseline["references"] if r["channel"] == "dreads" and r["name"] == name]
            if len(matches) != 1:
                raise ValueError("Missing or ambiguous documented Predlocks name: " + name)
            reference = matches[0]
            palette_id = "phg-continuation-" + reference["id"].removeprefix("phg-")
            dread_id, ring_id = combination["dread_texture_id"], combination["ring_texture_id"]
            dread, dread_pigments, dread_proof = measured_archive(dread_id)
            ring, ring_pigments, ring_proof = measured_archive(ring_id)
            palettes.append({"id": palette_id, "label": "Predlocks · " + name, "origin": "phg",
                "family": "Combinaisons de dreadlocks", "evidence": "sampled-reconstruction",
                "note": "Combinaison nominative déjà produite dans les archives : tissu des dreadlocks et anneaux prélevés séparément. Reconstruction fondée sur une source communautaire, sans certification de la colorimétrie PHG. Les anneaux restent des pigments à appliquer à la pièce choisie.",
                "channels": {"dreads": dread}, "referenceIds": [reference["id"]],
                "sourceUrls": [combinations["source_url"]],
                "samples": [{"id": "dreads", "label": "Tissu des dreadlocks", "channel": "dreads", "colors": dread,
                    "pigments": dread_pigments, "sourceAssetId": dread_id, "sourceSha256": dread_proof["sourceSha256"]},
                    {"id": "rings", "label": "Anneaux", "channel": "reference", "colors": ring,
                    "pigments": ring_pigments, "sourceAssetId": ring_id, "sourceSha256": ring_proof["sourceSha256"]}],
                "officialColorCertification": False})
            receipts.extend([{ "paletteId": palette_id, "sampleId": "dreads", **dread_proof },
                { "paletteId": palette_id, "sampleId": "rings", **ring_proof }])
            resolutions[reference["id"]] = {"referenceId": reference["id"], "status": "mapped-existing-reconstruction",
                "paletteIds": [palette_id], "sourceAssetIds": [dread_id, ring_id],
                "reason": "La combinaison nom/tissu/anneaux figure explicitement dans DREADS_COMBINAISONS.json du pack historique ; les pixels des deux matières ont été vérifiés puis prélevés. Cela identifie une reconstruction antérieure, pas des couleurs officielles mesurées.",
                "sourceUrls": [combinations["source_url"]], "officialColorCertification": False}
    finally:
        for archive in archive_cache.values():
            archive.close()

    selections_path = HERE / "image-selections.json"
    selections = json_file(selections_path) if selections_path.is_file() else {"sources": [], "palettes": []}
    sources.extend(selections.get("sources", []))
    for selection in selections.get("palettes", []):
        samples, channels = [], {}
        for sample in selection["samples"]:
            path = HERE / sample["selectedPixelsFile"]
            data = path.read_bytes()
            if sha(data) != sample["selectedPixelsSha256"]:
                raise ValueError("Public reference SHA mismatch: " + str(path))
            fingerprint = sha(json.dumps({"sourceSha256": sample["sourceSha256"], "polygons": sample["polygons"]},
                                         sort_keys=True, separators=(",", ":")).encode())
            if fingerprint != sample["selectionFingerprint"]:
                raise ValueError("Selection coordinates changed; regenerate from original reference: " + sample["id"])
            with Image.open(io.BytesIO(data)) as crop:
                if list(crop.size) != sample["selectedPixelsSize"]:
                    raise ValueError("Selection dimensions changed: " + sample["id"])
            colors = sampler.sample(data)
            pigments, pixel_counts = extended_sampler.extended(data, colors)
            entry = {"id": sample["id"], "label": sample["label"], "channel": sample.get("channel", "reference"),
                "colors": colors, "pigments": pigments, "sourceSha256": sha(data),
                "originalReferenceSha256": sample["sourceSha256"], "officialColorCertification": False}
            samples.append(entry)
            if sample.get("applyToChannel"):
                channels[sample["applyToChannel"]] = colors
            receipts.append({"paletteId": selection["id"], "sampleId": sample["id"], "sourceFile": str(path.relative_to(ROOT)),
                "sourceSha256": sha(data), "sourceUrl": sample["sourceUrl"], "polygons": sample["polygons"],
                "originalReferenceSha256": sample["sourceSha256"], "originalReferenceFile": sample["file"],
                "originalReferenceDimensions": sample["originalSize"], "selectionFingerprint": fingerprint,
                "selectedRegionSha256": sha(data), "selectedRegionDimensions": sample["selectedPixelsSize"],
                "sourceKind": selection["sourceKind"], "sourceEdition": selection.get("sourceEdition"),
                "extraPigmentCount": len(pigments), **pixel_counts, "officialColorCertification": False})
        palette = {k: v for k, v in selection.items() if k not in ["samples", "sourceKind", "sourceEdition", "resolutionReason", "coverageScope"]}
        palette.update({"origin": "phg", "evidence": "sampled-reference-art", "samples": samples, "channels": channels,
            "officialColorCertification": False})
        palettes.append(palette)
        for reference_id in selection["referenceIds"]:
            if reference_id not in references:
                raise ValueError("Reference outside this continuation scope: " + reference_id)
            is_concept = selection.get("coverageScope") == "character-concept-only"
            resolutions[reference_id] = {"referenceId": reference_id,
                "status": "sampled-character-concept" if is_concept else "sampled-reference-art",
                "scope": "Concept de personnage uniquement ; shader final par défaut non mesuré." if is_concept else "Surfaces nommées visibles dans la capture, éclairage inclus.",
                "coveredChannels": list(channels),
                "paletteIds": [p["id"] for p in palettes if reference_id in p["referenceIds"]],
                "reason": selection["resolutionReason"], "sourceUrls": selection["sourceUrls"],
                "sourceKind": selection["sourceKind"], "sourceEdition": selection.get("sourceEdition"),
                "officialColorCertification": False}

    reviews_path = HERE / "review-decisions.json"
    reviews = json_file(reviews_path) if reviews_path.is_file() else {"resolutions": [], "links": []}
    for resolution in reviews.get("resolutions", []):
        if resolution["referenceId"] not in references:
            raise ValueError("Unknown review reference: " + resolution["referenceId"])
        if resolutions[resolution["referenceId"]]["status"].startswith("unresolved"):
            resolutions[resolution["referenceId"]].update(resolution)
    links.extend(reviews.get("links", []))
    if len({p["id"] for p in palettes}) != len(palettes):
        raise ValueError("Duplicate palette identity")
    for palette in palettes:
        if palette.get("officialColorCertification") is not False or not palette["referenceIds"]:
            raise ValueError("Palette certification or identity is invalid: " + palette["id"])
        if any(reference_id not in references for reference_id in palette["referenceIds"]):
            raise ValueError("Palette reference is outside this review")
        if len({s["id"] for s in palette["samples"]}) != len(palette["samples"]):
            raise ValueError("Duplicate sample identity: " + palette["id"])
        for sample in palette["samples"]:
            if sample["channel"] not in ["skin", "dreads", "armor", "biomask", "outfit", "reference"]:
                raise ValueError("Unknown sample channel: " + sample["channel"])
            values = list(sample["colors"].values()) + [p["hex"] for p in sample["pigments"]]
            if any(not isinstance(value, str) or not re.fullmatch(r"#[0-9a-f]{6}", value) for value in values):
                raise ValueError("Invalid measured colour: " + sample["id"])
            if len(sample["pigments"]) > 9 or any(not 0 < pigment["sampledShare"] <= 1 for pigment in sample["pigments"]):
                raise ValueError("Invalid measured pigment share: " + sample["id"])
    payload = {"schemaVersion": 1, "reviewedOn": "2026-12-07", "officialColorCertification": False,
        "baselineReferenceCount": len(references), "palettes": palettes, "links": links, "records": [], "sources": sources,
        "resolutions": list(resolutions.values())}
    receipt = {"schemaVersion": 1, "method": "opaque-pixel-weighted-clusters-v2", "samplerSha256": sha(COMMON_SAMPLER.read_bytes()),
        "pythonLibraries": {"Pillow": pillow_version, "numpy": sampler.np.__version__},
        "extendedSamplerSha256": sha(EXTENDED_SAMPLER.read_bytes()), "extendedMethod": extended_sampler.METHOD,
        "selectionPreparationScriptSha256": sha((HERE / "prepare-selections.py").read_bytes()),
        "selectionManifestSha256": sha(selections_path.read_bytes()),
        "baselineReferenceSha256": sha((HERE / "initial-unresolved.json").read_bytes()),
        "reviewDecisionsSha256": sha(reviews_path.read_bytes()) if reviews_path.is_file() else None,
        "continuationScriptSha256": sha(Path(__file__).read_bytes()), "archiveCombinationLedgerSha256": sha(combination_bytes),
        "archiveCombinationLedgerEntry": PREFIX + "DREADS_COMBINAISONS.json", "paletteCount": len(palettes),
        "sampleCount": len(receipts), "extraPigmentCount": sum(r["extraPigmentCount"] for r in receipts),
        "byResolution": dict(Counter(r["status"] for r in resolutions.values())), "samples": receipts}
    for path, content in ((OUTPUT, payload), (HERE / "sampling-receipt.json", receipt)):
        encoded = json.dumps(content, ensure_ascii=False, indent=2) + "\n"
        if check:
            if not path.is_file() or path.read_text() != encoded:
                raise SystemExit("PHG continuation is stale: " + str(path.relative_to(ROOT)))
        else:
            path.write_text(encoded)
    print(json.dumps({"status": "PASS", "palettes": len(palettes), "samples": len(receipts), "resolutions": receipt["byResolution"]}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, help="Original ZIPs; omit only to retain unchanged, previously SHA-verified measurements")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    build(args.archives, args.check)
