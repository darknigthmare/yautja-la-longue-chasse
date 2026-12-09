#!/usr/bin/env python3
"""Measure the 27 reviewed comic/AvP references without changing game artwork.

Existing biomasks keep their exact catalogue identity and edition. Published art
is represented only by small reviewed pixel patches: full panels are never added
to the repository. Their original bytes, dimensions and crop rectangles are
pinned independently of the derived patches. No value is certified as canonical
albedo or inferred from a character's name.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import urllib.request

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / "production/yautja-colors-continuation-20261207/expanded-universe"
MANIFEST = DIRECTORY / "source-manifest.json"
OUTPUT = ROOT / "app/game/data/yautjaExpandedUniverseColorContinuation.json"
RECEIPT = DIRECTORY / "sampling-receipt.json"
CATALOGUE = ROOT / "app/game/data/biomaskEditions.json"
REGISTRY = ROOT / "app/game/data/yautjaColorSources.json"
SAMPLER_PATH = ROOT / "scripts/build-yautja-color-library.py"
EXTENDED_PATH = ROOT / "scripts/build-yautja-extended-pigments.py"
VIEW_LABELS = {"F": "Face", "SL": "Profil gauche", "SR": "Profil droit", "interieur": "Intérieur reconstitué"}


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def load_module(path: Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def source_bytes(path: str) -> bytes:
    local = ROOT / "public" / path.lstrip("/")
    if local.is_file():
        return local.read_bytes()
    # Sparse checkouts must not mutate shared sparse rules to read an asset.
    return subprocess.check_output(["git", "show", "HEAD:public" + path], cwd=ROOT)


def unique(values) -> list:
    return list(dict.fromkeys(value for value in values if value))


def patch_image(original: bytes, rectangles: list[list[int]]) -> Image.Image:
    """Pack native pixels horizontally; transparent padding is never sampled."""
    with Image.open(io.BytesIO(original)) as decoded:
        source = decoded.convert("RGBA")
        width = sum(rect[2] for rect in rectangles)
        height = max(rect[3] for rect in rectangles)
        result = Image.new("RGBA", (width, height))
        offset = 0
        for x, y, w, h in rectangles:
            if min(x, y) < 0 or min(w, h) <= 0 or x + w > source.width or y + h > source.height:
                raise ValueError("Reviewed crop lies outside its original image")
            result.paste(source.crop((x, y, x + w, y + h)), (offset, 0))
            offset += w
        return result


def original_bytes(source: dict, cache: Path | None, remote: bool) -> bytes | None:
    if remote:
        request = urllib.request.Request(source["imageUrl"], headers={"User-Agent": "Yautja-color-source-verification/1.0"})
        with urllib.request.urlopen(request, timeout=30) as response:
            data = response.read()
    elif cache:
        data = (cache / (source["id"] + ".source")).read_bytes()
    else:
        return None
    if sha(data) != source["sha256"] or len(data) != source["bytes"]:
        raise ValueError("Published reference changed: " + source["id"])
    with Image.open(io.BytesIO(data)) as image:
        if list(image.size) != source["dimensions"]:
            raise ValueError("Published reference dimensions changed: " + source["id"])
    return data


def build(check: bool, cache: Path | None, remote: bool) -> None:
    manifest_bytes, catalogue_bytes, registry_bytes = MANIFEST.read_bytes(), CATALOGUE.read_bytes(), REGISTRY.read_bytes()
    manifest = json.loads(manifest_bytes)
    if sha(catalogue_bytes) != manifest["catalogueSha256"]:
        raise ValueError("Biomask catalogue changed; review its identities before rebuilding")
    catalogue = json.loads(catalogue_bytes)
    references = {record["id"]: record for record in json.loads(registry_bytes)["records"]}
    target_ids = manifest["targetReferenceIds"]
    if len(target_ids) != 27 or len(set(target_ids)) != 27 or any(key not in references for key in target_ids):
        raise ValueError("The continuation must retain its 27 exact existing reference IDs")
    sample = load_module(SAMPLER_PATH, "expanded_universe_triplet_sampler").sample
    extended = load_module(EXTENDED_PATH, "expanded_universe_extra_sampler").extended
    palettes, proofs, resolutions = [], [], []
    before_assets, verified_originals = {}, []
    pins = {(p["modelId"], p["edition"], p["view"]): p for p in manifest["localSources"]}
    if len(pins) != len(manifest["localSources"]):
        raise ValueError("Duplicate pinned mask view")

    def measured(data: bytes, proof: dict, sample_id: str, channel: str, label: str) -> dict:
        colors = sample(data)
        pigments, stats = extended(data, colors)
        proofs.append({**proof, "sampleId": sample_id, "sha256": sha(data), "bytes": len(data),
                       "pixelStats": stats, "extraPigmentCount": len(pigments)})
        return {"id": sample_id, "channel": channel, "label": label, "colors": colors, "pigments": pigments}

    for model_id, reference_id in manifest["modelReferences"].items():
        reference = references[reference_id]
        editions = [model for model in catalogue if model["id"] == model_id]
        if sorted(model["edition"] for model in editions) != ["jeu", "oldschool"]:
            raise ValueError("Expected both authored editions: " + model_id)
        for model in editions:
            palette_id = "eu-mask-" + model_id + "-" + model["edition"]
            samples = []
            for view in sorted(model["views"], key=lambda v: v["view"] != "F"):
                pin = pins[(model_id, model["edition"], view["view"])]
                if pin["path"] != view["file"] or pin["dimensions"] != [view["width"], view["height"]]:
                    raise ValueError("Mask identity/dimensions mismatch: " + palette_id)
                data = source_bytes(pin["path"])
                if sha(data) != pin["sha256"] or len(data) != pin["bytes"]:
                    raise ValueError("Mask bytes changed: " + pin["path"])
                with Image.open(io.BytesIO(data)) as image:
                    if list(image.size) != pin["dimensions"]:
                        raise ValueError("Mask image dimensions mismatch: " + pin["path"])
                before_assets[pin["path"]] = sha(data)
                samples.append(measured(data, {"paletteId": palette_id, "referenceIds": [reference_id],
                    "sourceKind": "project-biomask-adaptation", "modelId": model_id, "edition": model["edition"],
                    "view": view["view"], "path": pin["path"], "sourceNotes": view.get("notes", "")},
                    view["view"], "biomask", VIEW_LABELS.get(view["view"], view["view"])))
            if samples[0]["id"] != "F":
                raise ValueError("No front view for " + palette_id)
            palettes.append({"id": palette_id, "label": model["label"] + " — biomask · " + model["editionLabel"],
                "origin": reference["origin"], "family": model["work"], "evidence": "sampled-game-art",
                "referenceIds": [reference_id], "modelId": model_id, "edition": model["edition"],
                "note": "Pigments mesurés sur le biomask adapté dans notre jeu, édition « " + model["editionLabel"]
                    + " ». Ils ne certifient ni les RGB de l’œuvre ni la peau ou l’armure du personnage. Les vues latérales et intérieures restent des reconstitutions lorsqu’indiqué dans leur fiche source.",
                "sourceUrls": unique([reference["sourceUrl"], model.get("source"), *model.get("references", [])]),
                "channels": {"biomask": samples[0]["colors"]}, "samples": samples})

    source_records = []
    for source in manifest["illustrations"]:
        original = original_bytes(source, cache, remote)
        if original is not None:
            verified_originals.append(source["id"])
        palette_id = "eu-reference-" + source["id"]
        samples, channels = [], {}
        for region in source["regions"]:
            patch_path = ROOT / region["patchPath"]
            if not patch_path.resolve().is_relative_to((DIRECTORY / "reference-patches").resolve()):
                raise ValueError("Patch is outside its evidence directory")
            if original is not None:
                reconstructed = patch_image(original, region["rectangles"])
                if not patch_path.exists() and not check:
                    patch_path.parent.mkdir(parents=True, exist_ok=True)
                    reconstructed.save(patch_path, optimize=False)
                with Image.open(patch_path) as stored:
                    if stored.size != reconstructed.size or stored.convert("RGBA").tobytes() != reconstructed.tobytes():
                        raise ValueError("Patch pixels no longer match their published source: " + region["patchPath"])
            data = patch_path.read_bytes()
            if sha(data) != region["patchSha256"]:
                raise ValueError("Reviewed patch fingerprint mismatch: " + region["patchPath"])
            measured_sample = measured(data, {"paletteId": palette_id, "referenceIds": [source["referenceId"]],
                "sourceKind": source["sourceKind"], "illustrationId": source["id"], "patchPath": region["patchPath"],
                "originalSha256": source["sha256"], "imageUrl": source["imageUrl"],
                "rectangles": region["rectangles"], "regionNotes": region["notes"]},
                region["id"], region["channel"], region["label"])
            samples.append(measured_sample)
            if region.get("applyToChannel"):
                if region["channel"] == "reference":
                    raise ValueError("Editorial pixels cannot become an anatomical default")
                channels[region["channel"]] = measured_sample["colors"]
        palettes.append({"id": palette_id, "label": source["label"], "origin": references[source["referenceId"]]["origin"], "family": source["work"],
            "evidence": "sampled-reference-art", "referenceIds": [source["referenceId"]],
            "note": source["notes"], "sourceUrls": unique([references[source["referenceId"]]["sourceUrl"], source["pageUrl"], source["imageUrl"], *source.get("additionalSourceUrls", [])]),
            "channels": channels, "samples": samples})
        source_records.append({key: value for key, value in source.items() if key != "regions"})

    for reference_id in target_ids:
        own = [palette for palette in palettes if reference_id in palette["referenceIds"]]
        if not own:
            raise ValueError("Target reference has no reviewed pigments: " + reference_id)
        local = all(palette["evidence"] == "sampled-game-art" for palette in own)
        mixed = not local and any(palette["evidence"] == "sampled-game-art" for palette in own)
        editorial = reference_id in ("comic-lucky-boy", "comic-black-white-blood-editorial")
        covered = unique(channel for palette in own for channel in palette["channels"])
        resolutions.append({"referenceId": reference_id, "status": "palette-added", "paletteIds": [p["id"] for p in own],
            "scope": "biomask-adaptations-only" if local else "editorial-illustration-only" if editorial
                else "biomask-adaptations-and-reviewed-illustration-regions" if mixed else "reviewed-illustration-regions",
            "coveredChannels": covered,
            "notSampledChannels": [channel for channel in ("skin", "dreads", "outfit", "armor", "biomask") if channel not in covered],
            "reason": "Les éditions existantes du biomask ont été prélevées ; la peau, l’armure corporelle et les RGB officiels restent non attestés."
                if local else "Les pigments de l’illustration sont disponibles comme références graphiques ; aucune couleur naturelle n’est déduite du noir/blanc/rouge éditorial."
                if editorial else "Les biomasks adaptés et les zones corporelles explicitement revues dans les illustrations ou captures nommées fournissent des pigments réutilisables. Les surfaces cachées ne sont pas inventées ; éclairage, encrage et reproduction influencent ces valeurs."
                if mixed else "Les zones explicitement revues de l’illustration fournissent des pigments réutilisables ; l’éclairage, l’encrage et la reproduction influencent ces valeurs.",
            "sourceUrls": unique(url for palette in own for url in palette["sourceUrls"]), "officialColorCertification": False})

    if len(palettes) != len({palette["id"] for palette in palettes}):
        raise ValueError("Duplicate palette identity")
    payload = {"schemaVersion": 1, "reviewedOn": "2026-12-07", "officialColorCertification": False,
        "baselineReferenceCount": len(target_ids), "palettes": palettes, "sources": source_records, "resolutions": resolutions}
    receipt = {"schemaVersion": 1, "reviewedOn": "2026-12-07", "officialColorCertification": False,
        "methods": ["opaque-pixel-weighted-clusters-v2", "opaque-perceptual-pigments-v1"],
        "sourceManifestSha256": sha(manifest_bytes), "sourceCatalogueSha256": sha(catalogue_bytes),
        "sourceRegistrySha256": sha(registry_bytes),
        "samplers": [{"path": str(path.relative_to(ROOT)), "sha256": sha(path.read_bytes())} for path in (SAMPLER_PATH, EXTENDED_PATH)],
        "referenceCount": len(target_ids), "paletteCount": len(palettes), "sampleCount": len(proofs),
        "localSourceCount": len(before_assets), "publishedSourceCount": len(manifest["illustrations"]),
        "patchCount": sum(len(s["regions"]) for s in manifest["illustrations"]),
        "extraPigmentCount": sum(proof["extraPigmentCount"] for proof in proofs),
        "originalsVerification": "Original bytes and patch pixels reviewed on 2026-12-07. Default --check verifies committed patches; --source-cache or --verify-remote additionally verifies the pinned original bytes and crop coordinates.",
        "samples": proofs}
    for target, content in ((OUTPUT, payload), (RECEIPT, receipt)):
        encoded = json.dumps(content, ensure_ascii=False, indent=2) + "\n"
        if check:
            if not target.is_file() or target.read_text() != encoded:
                raise SystemExit("Expanded-universe pigments/receipt are stale: " + str(target.relative_to(ROOT)))
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(encoded)
    changed = [path for path, digest in before_assets.items() if sha(source_bytes(path)) != digest]
    if changed or MANIFEST.read_bytes() != manifest_bytes or CATALOGUE.read_bytes() != catalogue_bytes or REGISTRY.read_bytes() != registry_bytes:
        raise RuntimeError("Sources changed during sampling: " + repr(changed))
    print(json.dumps({"status": "PASS", "references": len(target_ids), "palettes": len(palettes), "samples": len(proofs),
        "extraPigments": receipt["extraPigmentCount"], "verifiedOriginals": verified_originals, "changedDuringRun": changed}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Read-only determinism and pinned-input check")
    parser.add_argument("--source-cache", type=Path, help="Verify original source files named <source-id>.source and every crop")
    parser.add_argument("--verify-remote", action="store_true", help="Fetch and verify pinned original illustrations/captures without storing full artwork")
    arguments = parser.parse_args()
    build(arguments.check, arguments.source_cache, arguments.verify_remote)
