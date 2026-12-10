#!/usr/bin/env python3
"""Sample portable pigments from every produced arsenal sprite, without changing assets.

Each installed model keeps its catalogue identity and all its authored visual states.
Retained source revisions stay in that model's palette through their explicit
revisionOf relationship; they never become additional gameplay visual states.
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
LABEL_CATALOGUE = ROOT / "app/game/data/archiveRecoveredSprites20261204.json"
SAMPLER_PATH = ROOT / "scripts/build-yautja-color-library.py"
OUTPUT = ROOT / "app/game/data/yautjaArsenalColorPalettes.json"
RECEIPT = ROOT / "production/yautja-colors-20261207/arsenal-sampling-receipt.json"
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
    return module.sample


def ordered_unique(values):
    return list(dict.fromkeys(values))


def visual_label(visual: dict, default_asset_id: str) -> str:
    if visual.get("role") == "retained-revision":
        return "Pigments de la source antérieure conservée"
    role, state = visual.get("role", "main"), visual.get("state", "default")
    if visual["assetId"] == default_asset_id and state == "default" and role == "main":
        return "Pigments de l’arme"
    label = ROLE_LABELS.get(role, role)
    return label + (" · " + STATE_LABELS.get(state, state) if state != "default" else "")


def model_sources(entry: dict, assets: dict) -> list[dict]:
    """Keep active visuals first, then their explicitly linked retained sources.

    Some older revisions are no longer installed. A missing ancestor terminates
    that chain; it does not authorize any unrelated asset. Cycles are invalid
    even when every member is already an active visual of the model.
    """
    ordered = sorted(entry["visuals"], key=lambda visual: visual["assetId"] != entry["defaultAssetId"])
    source_ids = {visual["assetId"] for visual in ordered}
    retained = []
    for visual in ordered:
        current = visual["assetId"]
        visited = set()
        while current in assets:
            if current in visited:
                raise ValueError("Cyclic arsenal source revision in model: " + entry["id"])
            visited.add(current)
            ancestor = assets[current].get("revisionOf")
            if ancestor is None:
                break
            if not isinstance(ancestor, str) or not ancestor:
                raise ValueError("Invalid arsenal source revision: " + current)
            if ancestor not in assets:
                break
            if ancestor not in source_ids:
                retained.append({"assetId": ancestor, "role": "retained-revision", "state": "superseded",
                                 "retainedForAssetId": current})
                source_ids.add(ancestor)
            current = ancestor
    return [*ordered, *retained]


def build(check: bool) -> None:
    catalogue_bytes, labels_bytes = CATALOGUE.read_bytes(), LABEL_CATALOGUE.read_bytes()
    catalogue, label_catalogue = json.loads(catalogue_bytes), json.loads(labels_bytes)
    entries, asset_list = catalogue["entries"], catalogue["assets"]
    assets = {asset["id"]: asset for asset in asset_list}
    if len(assets) != len(asset_list) or len({entry["id"] for entry in entries}) != len(entries):
        raise ValueError("Duplicate model or source-asset identity in the arsenal catalogue")
    labels = {asset["id"].removeprefix("archive-20261204:"): asset for asset in label_catalogue["assets"]}
    sample = read_sampler()
    palettes, proofs, sampled = [], [], {}

    def measured(asset_id: str, palette_id: str, label: str, model_id: str | None,
                 role: str, state: str, retained_for_asset_id: str | None = None) -> dict:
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
            sampled[asset_id] = sample(data)
        proofs.append({"paletteId": palette_id, "sampleId": asset_id, "modelId": model_id,
                       "assetId": asset_id, "path": asset["src"], "sha256": asset["sha256"],
                       "bytes": asset["bytes"], "width": asset["width"], "height": asset["height"],
                       "role": role, "state": state, "referenceIds": asset.get("referenceIds", []),
                       "sourceUrls": asset.get("sourceUrls", []), "artStatus": asset.get("artStatus"),
                       "canonicalFidelity": asset.get("canonicalFidelity")})
        if retained_for_asset_id is not None:
            proofs[-1]["retainedForAssetId"] = retained_for_asset_id
        return {"id": asset_id, "channel": "reference", "label": label, "colors": sampled[asset_id]}

    for entry in entries:
        default_asset_id = entry["defaultAssetId"]
        visuals = entry["visuals"]
        visual_ids = [visual["assetId"] for visual in visuals]
        if default_asset_id not in visual_ids or len(set(visual_ids)) != len(visual_ids):
            raise ValueError("Missing default or duplicate visual in model: " + entry["id"])
        ordered = model_sources(entry, assets)
        palette_id = "arsenal-" + entry["id"]
        samples = [measured(visual["assetId"], palette_id, visual_label(visual, default_asset_id),
                            entry["id"], visual.get("role", "main"), visual.get("state", "default"),
                            visual.get("retainedForAssetId"))
                   for visual in ordered]
        palettes.append({"id": palette_id, "label": entry["label"], "origin": "produced-arsenal",
                         "family": entry["family"], "evidence": "sampled-game-art",
                         "producedArsenalEntryId": entry["id"], "sourceAssetId": default_asset_id,
                         "note": "Pigments prélevés sur les sprites produits de ce modèle et de ses états. Les couleurs officielles et la fidélité de la source ne sont pas certifiées."
                                 + (" Les sources antérieures conservées sont identifiées séparément des visuels actifs."
                                    if len(ordered) > len(visuals) else ""),
                         "sourceUrls": ordered_unique(entry.get("sourceUrls", []) + [url for visual in ordered for url in assets[visual["assetId"]].get("sourceUrls", [])]),
                         "sourceReferenceIds": ordered_unique(entry.get("referenceIds", []) + [reference for visual in ordered for reference in assets[visual["assetId"]].get("referenceIds", [])]),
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
        raise ValueError("Name the unassigned accessories before sampling: " + ", ".join(uncovered))
    payload = {"schemaVersion": 1, "method": METHOD, "officialColorCertification": False, "palettes": palettes}
    receipt = {"schemaVersion": 1, "method": METHOD, "sourceCatalogueSha256": sha(catalogue_bytes),
               "sourceLabelCatalogueSha256": sha(labels_bytes), "sampler": {"path": str(SAMPLER_PATH.relative_to(ROOT)), "sha256": sha(SAMPLER_PATH.read_bytes())},
               "palettes": len(palettes), "modelPaletteCount": len(entries), "accessoryPaletteCount": len(palettes) - len(entries),
               "sampleCount": len(proofs), "sourceAssetCount": len(sampled), "samples": proofs}
    for target, content in ((OUTPUT, payload), (RECEIPT, receipt)):
        encoded = json.dumps(content, ensure_ascii=False, indent=2) + "\n"
        if check:
            if not target.is_file() or target.read_text() != encoded:
                raise SystemExit("Arsenal pigments or receipt are stale; rebuild explicitly: " + str(target.relative_to(ROOT)))
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(encoded)
    if CATALOGUE.read_bytes() != catalogue_bytes or LABEL_CATALOGUE.read_bytes() != labels_bytes:
        raise RuntimeError("Source catalogues changed during generation; retry against a stable source")
    print(json.dumps({"status": "PASS", "palettes": len(palettes), "modelPalettes": len(entries),
                      "accessoryPalettes": len(palettes) - len(entries), "samples": len(proofs), "sourceAssets": len(sampled)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Read-only determinism and source fingerprint check")
    build(parser.parse_args().check)
