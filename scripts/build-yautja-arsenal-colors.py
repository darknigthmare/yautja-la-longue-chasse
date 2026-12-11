#!/usr/bin/env python3
"""Sample portable pigments from every produced arsenal sprite, without changing assets.

Each installed model keeps its catalogue identity and all its authored visual states.
Earlier illustrations remain named historical samples of the model that superseded
them; only the catalogue's explicit revisionOf links can establish that ownership.
Equipment sprites with no weapon entry receive explicitly named accessory palettes;
they are never misrepresented as additional states of an unrelated weapon.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "app/game/data/producedArsenal.json"
ADDITIONAL_CATALOGUES = ("app/game/data/spidermanSkinnerArsenalV1.json",)
LABEL_CATALOGUE = ROOT / "app/game/data/archiveRecoveredSprites20261204.json"
SAMPLER_PATH = ROOT / "scripts/build-yautja-color-library.py"
# The unversioned catalogue remains the exact input of the archived extended-
# pigment receipt. Runtime uses this current catalogue, whose old sample IDs are
# preserved so those historical supplemental pigments stay attached correctly.
OUTPUT = ROOT / "app/game/data/yautjaArsenalColorPalettesV285.json"
RECEIPT = ROOT / "production/phg-mimicry-arsenal-20261211/v285/pigments/arsenal-sampling-receipt.json"
METHOD = "opaque-pixel-weighted-clusters-v2"

# These nine source assets are deliberately absent from the model-entry table.
# Group only two states of the same identified accessory; keep the other objects
# separate. This table never changes their equipment registration or identity.
ACCESSORY_GROUPS = (
    ("city-plasmacaster-effect", None, "Effets de canon à plasma", ("city-plasmacaster-blast-effect",)),
    ("city-wrist-computer", None, "Ordinateurs de poignet", ("city-wrist-computer-open",)),
    ("feral-camo-backpack", None, "Modules dorsaux", ("feral-backpack-camo-r2",)),
    ("feral-camo-medical-device", None, "Dispositifs médicaux", ("feral-camo-medical-device",)),
    ("feral-shield", "Feral — bouclier et brassard", "Boucliers", ("feral-shield-cuff-folded", "feral-shield-deployed")),
    ("jungle-wrist-computer", "Jungle Hunter — ordinateur de poignet", "Ordinateurs de poignet", ("jungle-wrist-computer-closed-r2", "jungle-wrist-computer-open-r2")),
    ("lasershot-detachable-claw", None, "Griffes amovibles", ("lasershot-detachable-claw-neca",)),
)
ROLE_LABELS = {"main": "Arme", "paired": "Élément apparié", "alternate": "Variante", "component": "Composant",
               "sheath": "Fourreau", "support": "Support", "effect": "Effet"}
STATE_LABELS = {"folded": "replié", "extended": "déployé", "coiled": "enroulé", "alternate": "alternatif"}


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def read_sampler():
    specification = importlib.util.spec_from_file_location("yautja_color_sampler", SAMPLER_PATH)
    if specification is None or specification.loader is None:
        raise RuntimeError("The common Yautja pigment sampler cannot be imported")
    module = importlib.util.module_from_spec(specification)
    specification.loader.exec_module(module)
    return module


def ordered_unique(values):
    return list(dict.fromkeys(values))


def visual_label(visual: dict, default_asset_id: str) -> str:
    role, state = visual.get("role", "main"), visual.get("state", "default")
    if visual["assetId"] == default_asset_id and state == "default" and role == "main":
        return "Pigments de l’arme"
    label = ROLE_LABELS.get(role, role)
    return label + (" · " + STATE_LABELS.get(state, state) if state != "default" else "")


def retained_revision_sources(visuals: list[dict], assets: dict[str, dict]) -> list[dict]:
    """Follow declared revision links without installing an old illustration again.

    Some older revisions precede this catalogue and are not listed in its assets.
    They cannot contribute pixels here. An unrelated unassigned source is never
    inferred to be an accessory or an ancestor merely because its name is similar.
    """
    current_ids = {visual["assetId"] for visual in visuals}
    retained = {}
    for visual in visuals:
        successor_id = visual["assetId"]
        visited = set()
        while successor_id in assets:
            if successor_id in visited:
                raise ValueError("Cyclic arsenal source revision: " + successor_id)
            visited.add(successor_id)
            ancestor_id = assets[successor_id].get("revisionOf")
            if ancestor_id is None:
                break
            if not isinstance(ancestor_id, str) or not ancestor_id:
                raise ValueError("Invalid arsenal source revision: " + successor_id)
            if ancestor_id not in assets:
                break
            if ancestor_id not in current_ids:
                source = retained.setdefault(ancestor_id, {"assetId": ancestor_id, "supersededByAssetIds": []})
                if successor_id not in source["supersededByAssetIds"]:
                    source["supersededByAssetIds"].append(successor_id)
            successor_id = ancestor_id
    return list(retained.values())


def build(check: bool) -> None:
    catalogue_bytes, labels_bytes = CATALOGUE.read_bytes(), LABEL_CATALOGUE.read_bytes()
    sampler = read_sampler()
    catalogue, catalogue_inputs = sampler.compose_catalogues(ROOT, (CATALOGUE, *ADDITIONAL_CATALOGUES), ("assets", "entries"))
    label_catalogue = json.loads(labels_bytes)
    entries, asset_list = catalogue["entries"], catalogue["assets"]
    assets = {asset["id"]: asset for asset in asset_list}
    if len(assets) != len(asset_list) or len({entry["id"] for entry in entries}) != len(entries):
        raise ValueError("Duplicate model or source-asset identity in the arsenal catalogue")
    labels = {asset["id"].removeprefix("archive-20261204:"): asset for asset in label_catalogue["assets"]}
    sample = sampler.sample
    palettes, proofs, sampled = [], [], {}

    def measured(asset_id: str, palette_id: str, label: str, model_id: str | None,
                 role: str, state: str, superseded_by: list[str] | None = None) -> dict:
        asset = assets[asset_id]
        if asset_id not in sampled:
            path = ROOT / "public" / asset["src"].lstrip("/")
            if not path.resolve().is_relative_to((ROOT / "public/assets/produced-arsenal").resolve()):
                raise ValueError("Source is outside the produced arsenal: " + asset_id)
            data = path.read_bytes()
            if sha(data) != asset["sha256"] or len(data) != asset["bytes"]:
                raise ValueError("Source fingerprint mismatch: " + asset_id)
            with Image.open(io.BytesIO(data)) as image:
                if image.size != (asset["width"], asset["height"]):
                    raise ValueError("Source dimensions mismatch: " + asset_id)
            sampled[asset_id] = sample(data, source_rect=asset.get("sourceRect"))
        history = {"sourceStatus": "historical", "supersededByAssetIds": superseded_by} if superseded_by else {}
        proofs.append({"paletteId": palette_id, "sampleId": asset_id, "modelId": model_id,
                       "assetId": asset_id, "path": asset["src"], "sha256": asset["sha256"],
                       "bytes": asset["bytes"], "width": asset["width"], "height": asset["height"],
                       "role": role, "state": state, "referenceIds": asset.get("referenceIds", []),
                       "sourceUrls": asset.get("sourceUrls", []), "artStatus": asset.get("artStatus"),
                       "canonicalFidelity": asset.get("canonicalFidelity"), **history})
        if asset.get("sourceRect") is not None:
            proofs[-1]["sourceRect"] = asset["sourceRect"]
        return {"id": asset_id, "channel": "reference", "label": label, "colors": sampled[asset_id], **history}

    for entry in entries:
        default_asset_id = entry["defaultAssetId"]
        visuals = entry["visuals"]
        visual_ids = [visual["assetId"] for visual in visuals]
        if default_asset_id not in visual_ids or len(set(visual_ids)) != len(visual_ids):
            raise ValueError("Missing default or duplicate visual in model: " + entry["id"])
        ordered = sorted(visuals, key=lambda visual: visual["assetId"] != default_asset_id)
        history = retained_revision_sources(ordered, assets)
        palette_id = "arsenal-" + entry["id"]
        samples = [measured(visual["assetId"], palette_id, visual_label(visual, default_asset_id),
                            entry["id"], visual.get("role", "main"), visual.get("state", "default"))
                   for visual in ordered]
        samples.extend(measured(source["assetId"], palette_id, "Pigments de l’illustration antérieure",
                                entry["id"], "historical-source", "superseded", source["supersededByAssetIds"])
                       for source in history)
        source_assets = [assets[source["assetId"]] for source in ordered + history]
        palettes.append({"id": palette_id, "label": entry["label"], "origin": "produced-arsenal",
                         "family": entry["family"], "evidence": "sampled-game-art",
                         "producedArsenalEntryId": entry["id"], "sourceAssetId": default_asset_id,
                         "note": "Pigments prélevés sur les sprites produits de ce modèle et de ses états. "
                                 + ("Les illustrations antérieures sont conservées comme sources historiques ; elles ne sont plus les visuels équipés. " if history else "")
                                 + "Les couleurs officielles et la fidélité de la source ne sont pas certifiées.",
                         "sourceUrls": ordered_unique(entry.get("sourceUrls", []) + [url for asset in source_assets for url in asset.get("sourceUrls", [])]),
                         "sourceReferenceIds": ordered_unique(entry.get("referenceIds", []) + [reference for asset in source_assets for reference in asset.get("referenceIds", [])]),
                         "channels": {}, "samples": samples})

    for group_id, group_label, family, group_assets in ACCESSORY_GROUPS:
        remaining = [asset_id for asset_id in group_assets if asset_id in assets and asset_id not in sampled]
        if not remaining:
            continue
        palette_id = "arsenal-accessory-" + group_id
        for asset_id in remaining:
            if asset_id not in labels or labels[asset_id]["sha256"] != assets[asset_id]["sha256"]:
                raise ValueError("Accessory source label does not identify this exact sprite: " + asset_id)
        samples = [measured(asset_id, palette_id, labels[asset_id]["label"], None, "accessory", "source") for asset_id in remaining]
        palettes.append({"id": palette_id, "label": group_label or labels[remaining[0]]["label"],
                         "origin": "produced-arsenal", "family": family, "evidence": "sampled-game-art",
                         "accessoryGroupId": group_id, "sourceAssetId": remaining[0],
                         "note": "Pigments prélevés sur un équipement produit et ses états identifiés. Cette palette ne crée pas de modèle d’arme ; couleurs officielles et fidélité non certifiées.",
                         "sourceUrls": ordered_unique(url for asset_id in remaining for url in assets[asset_id].get("sourceUrls", [])),
                         "sourceReferenceIds": ordered_unique(reference for asset_id in remaining for reference in assets[asset_id].get("referenceIds", [])),
                         "channels": {}, "samples": samples})

    uncovered = sorted(set(assets) - set(sampled))
    if uncovered:
        raise ValueError("Assign source assets to an explicit model, revision history or accessory group before sampling: " + ", ".join(uncovered))
    payload = {"schemaVersion": 1, "method": METHOD, "officialColorCertification": False, "palettes": palettes}
    receipt = {"schemaVersion": 1, "method": METHOD, "sourceCatalogueSha256": sha(catalogue_bytes),
               "inputSha256": {path: sha(data) for path, data in catalogue_inputs.items()},
               "sourceLabelCatalogueSha256": sha(labels_bytes), "sampler": {"path": str(SAMPLER_PATH.relative_to(ROOT)), "sha256": sha(SAMPLER_PATH.read_bytes())},
               "generator": {"path": str(Path(__file__).resolve().relative_to(ROOT)), "sha256": sha(Path(__file__).read_bytes())},
               "palettes": len(palettes), "modelPaletteCount": len(entries), "accessoryPaletteCount": len(palettes) - len(entries),
               "sampleCount": len(proofs), "historicalSampleCount": sum(proof.get("sourceStatus") == "historical" for proof in proofs),
               "sourceAssetCount": len(sampled), "samples": proofs}
    if any((ROOT / path).read_bytes() != data for path, data in catalogue_inputs.items()) or LABEL_CATALOGUE.read_bytes() != labels_bytes:
        raise RuntimeError("Source catalogues changed during generation; retry against a stable source")
    for target, content in ((OUTPUT, payload), (RECEIPT, receipt)):
        encoded = json.dumps(content, ensure_ascii=False, indent=2) + "\n"
        if check:
            if not target.is_file() or target.read_text() != encoded:
                raise SystemExit("Arsenal pigments or receipt are stale; rebuild explicitly: " + str(target.relative_to(ROOT)))
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(encoded)
    print(json.dumps({"status": "PASS", "palettes": len(palettes), "modelPalettes": len(entries),
                      "accessoryPalettes": len(palettes) - len(entries), "samples": len(proofs),
                      "historicalSamples": receipt["historicalSampleCount"], "sourceAssets": len(sampled)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Read-only determinism and source fingerprint check")
    build(parser.parse_args().check)
