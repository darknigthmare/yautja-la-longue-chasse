#!/usr/bin/env python3
"""Build and check the arsenal from repository-owned sources; never edit image pixels."""
import argparse
import hashlib
import json
import math
import re
import struct
import sys
import zlib
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIRECTORY = ROOT / "production/arsenal-lot07"
ID_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]*$")
EQUIPMENT_BONES = {
    "mask": "head", "dreads": "head", "head-crown": "head", "facial-tendrils": "head", "chest": "torso", "cape": "torso", "backpack": "torso",
    "neck-wrap": "torso", "chest-accent": "torso", "cables": "torso", "belt": "pelvis",
    "loincloth": "pelvis", "hip-clothing": "pelvis", "trophies": "pelvis", "tail": "pelvis",
    "shield": "handBack", "held-trophy": "handFront",
    **{f"{slot}-{side}": bone.format(side=title) for side, title in (("back", "Back"), ("front", "Front"))
       for slot, bone in (("shoulder", "arm{side}Upper"), ("upper-arm-armor", "arm{side}Upper"),
                          ("gauntlet", "arm{side}Lower"), ("glove", "hand{side}"),
                          ("thigh-clothing", "leg{side}Upper"), ("thigh-armor", "leg{side}Upper"),
                          ("shin-clothing", "leg{side}Lower"), ("knee", "leg{side}Lower"),
                          ("greave", "leg{side}Lower"), ("foot-armor", "foot{side}"))},
}
FAMILY_BINDINGS = {
    "axe": "heavy-melee", "hammer": "heavy-melee", "maul": "heavy-melee", "scythe": "heavy-melee", "flail": "heavy-melee",
    "combistick": "combistick", "firearm": "rifle", "grappling-hook": "grappling-hook",
    "hook-tool": "hook", "net-launcher": "netgun", "polearm": "polearm",
    "shoulder-cannon": "plasma-caster", "shuriken": "shuriken", "spear-gun": "spear-gun",
    "sword": "sword", "throwing-disc": "smart-disc", "wrist-blades": "wristblades", "whip": "whip",
    "wrist-cannon": "wrist-cannon", "bow": "yautja-bow",
}
LONG_SIDE = {
    "polearm": 210, "sword": 150, "heavy-melee": 155, "rifle": 130, "energy-rifle": 145,
    "spear-gun": 125, "shuriken": 70, "hook": 90, "grappling-hook": 125, "whip": 205,
    "wristblades": 95, "combistick": 205, "plasma-caster": 100, "smart-disc": 68, "netgun": 85,
    "wrist-cannon": 95, "yautja-bow": 205,
}
LABELS = {
    "alpha-wrist-blades": "Alpha — paire de lames osseuses",
    "city-combistick": "City Hunter — combistick",
    "emissary-neca-rifle": "Emissary #1 / #2 — fusil NECA",
    "feral-combistick": "Feral Ultimate — combistick",
    "stone-heart-wrist-blades": "Stone Heart — lame de poignet NECA",
    "kwei-combi-sword-neca": "Kwei — épée-combi NECA",
    "dek-whip-neca": "Dek — fouet NECA",
}
# These inspected source profiles point left. Reflect them only at render time
# so the barrel points right without turning the grip/arm upside down.
LEFT_FACING_PROFILES = {
    "fugitive-lab-rifle-neca", "jungle-plasmacaster-barrel", "boar-removable-shoulder-cannon-neca",
    "assassin-wrist-cannon-neca", "handheld-plasma-caster-phg",
}


def binding_for(group_id, functional_family):
    equipment_id = "energy-rifle" if group_id in {"ahab-engineer-gun", "handheld-plasma-caster-phg"} else FAMILY_BINDINGS[functional_family]
    return {"kind": "gear" if equipment_id == "netgun" else "weapon", "id": equipment_id}


def state_for(asset):
    # Explicit state supports new filenames without relying on a naming guess.
    if asset.get("state"):
        return asset["state"]
    name = asset["assetId"]
    if any(token in name for token in ("collapsed", "folded", "retracted")):
        return "folded"
    if any(token in name for token in ("extended", "uncoiled")):
        return "extended"
    if "coiled" in name:
        return "coiled"
    if "deployed" in name:
        return "deployed"
    return "default"


def unique_by(items, key, label):
    counts = Counter(item[key] for item in items)
    duplicate = sorted(value for value, count in counts.items() if count > 1)
    if duplicate:
        raise ValueError(f"Duplicate {label}: {', '.join(duplicate)}")
    return {item[key]: item for item in items}


def validate_sources(inventory, files):
    """Every preferred PNG has an explicit group; every weapon has a gameplay family."""
    items = unique_by(inventory["items"], "id", "production root")
    assets = unique_by(files["assets"], "assetId", "asset id")
    groups = unique_by(inventory["catalogue_groups"], "id", "catalogue group")
    grouped = Counter()
    for group_id, group in groups.items():
        if not ID_PATTERN.fullmatch(group_id):
            raise ValueError(f"Invalid catalogue group id: {group_id}")
        if not group["preferred_asset_ids"]:
            raise ValueError(f"No preferred PNG for {group_id}")
        for asset_id in group["preferred_asset_ids"]:
            if asset_id not in assets:
                raise ValueError(f"Missing preferred asset {asset_id} in {group_id}")
            asset = assets[asset_id]
            if asset["catalogue_group_id"] != group_id:
                raise ValueError(f"Asset {asset_id} is assigned to the wrong group {group_id}")
            grouped[asset_id] += 1
            root = asset["root_id"]
            if root not in group["main_component_or_view_ids"] + group["companion_ids"]:
                raise ValueError(f"Asset {asset_id} has no declared component role in {group_id}")
            if asset["category"] == "weapon":
                if group["classification"] != "weapon" or root in group["companion_ids"]:
                    raise ValueError(f"Weapon {asset_id} cannot be hidden as an auxiliary component")
                if asset["functional_family"] not in FAMILY_BINDINGS:
                    raise ValueError(f"No gameplay family for {asset_id}: {asset['functional_family']}")
        if group["classification"] == "weapon":
            main = [assets[key] for key in group["preferred_asset_ids"]
                    if assets[key]["root_id"] in group["main_component_or_view_ids"]]
            if not main or any(asset["category"] != "weapon" for asset in main):
                raise ValueError(f"No complete weapon main image for {group_id}")
            if len({asset["functional_family"] for asset in main}) != 1:
                raise ValueError(f"Mixed functional families in {group_id}")
    for asset_id, asset in assets.items():
        if not ID_PATTERN.fullmatch(asset_id) or asset["src"] != f"/assets/produced-arsenal/{asset_id}.png":
            raise ValueError(f"Invalid asset path for {asset_id}")
        if grouped[asset_id] != 1:
            raise ValueError(f"Asset {asset_id} must belong to exactly one production group")
        if asset["root_id"] not in items:
            raise ValueError(f"Missing production root for {asset_id}")
        if not re.fullmatch(r"[a-f0-9]{64}", asset["sha256"]):
            raise ValueError(f"Invalid SHA-256 for {asset_id}")
        if any(not isinstance(asset[key], int) or asset[key] <= 0 for key in ("width", "height", "bytes")):
            raise ValueError(f"Invalid native dimensions/size for {asset_id}")
        bounds = asset["bounds"]
        if (any(not isinstance(bounds[key], int) for key in ("x", "y", "width", "height"))
                or bounds["x"] < 0 or bounds["y"] < 0 or bounds["width"] <= 0 or bounds["height"] <= 0
                or bounds["x"] + bounds["width"] > asset["width"]
                or bounds["y"] + bounds["height"] > asset["height"]):
            raise ValueError(f"Invalid alpha bounds for {asset_id}")
        pivot = asset.get("sourcePivot")
        if pivot and (any(not isinstance(pivot.get(key), (int, float)) or not math.isfinite(pivot[key])
                          for key in ("x", "y"))
                      or not 0 <= pivot["x"] <= asset["width"] or not 0 <= pivot["y"] <= asset["height"]):
            raise ValueError(f"Invalid source pivot for {asset_id}")
        muzzle = asset.get("sourceMuzzle")
        if asset["functional_family"] == "wrist-cannon" and not muzzle:
            raise ValueError(f"Missing source muzzle for {asset_id}")
        if muzzle is not None and (not isinstance(muzzle, dict)
                or any(not isinstance(muzzle.get(key), (int, float)) or not math.isfinite(muzzle[key])
                       for key in ("x", "y"))
                or not 0 <= muzzle["x"] <= asset["width"] or not 0 <= muzzle["y"] <= asset["height"]):
            raise ValueError(f"Invalid source muzzle for {asset_id}")
        if state_for(asset) not in ("default", "extended", "folded", "deployed", "coiled", "alternate"):
            raise ValueError(f"Unknown visual state for {asset_id}")
        if asset.get("visualRole") not in (None, "main", "paired", "alternate", "support", "effect", "sheath", "component"):
            raise ValueError(f"Unknown visual role for {asset_id}")
        if asset.get("visualRole") == "component" and asset["category"] != "weapon-component":
            raise ValueError(f"Detached component must be identified as such: {asset_id}")


def build(inventory, files):
    validate_sources(inventory, files)
    source_items = {item["id"]: item for item in inventory["items"]}
    source_assets = {asset["assetId"]: asset for asset in files["assets"]}
    groups = [dict(group) for group in inventory["catalogue_groups"] if group["classification"] == "weapon"]

    asset_bindings = {}
    entries = []
    for group in sorted(groups, key=lambda group: group["id"]):
        group_assets = [source_assets[asset_id] for asset_id in group["preferred_asset_ids"]]
        main_assets = [asset for asset in group_assets if asset["root_id"] in group["main_component_or_view_ids"]]
        if not main_assets:
            raise ValueError(f"No main image for {group['id']}")
        family = main_assets[0]["functional_family"]
        binding = binding_for(group["id"], family)
        default = next((asset for asset in main_assets if state_for(asset) in ("extended", "deployed")), main_assets[0])
        visuals = []
        for asset in group_assets:
            role = "main"
            if asset.get("visualRole"):
                role = asset["visualRole"]
            elif asset["root_id"] in group["companion_ids"]:
                role = "effect" if "blast" in asset["assetId"] else "sheath" if any(token in asset["assetId"] for token in ("sheath", "scabbard")) else "support"
            elif group["id"] == "alpha-wrist-blades" and "short" in asset["assetId"]:
                role = "paired"
            elif group["id"] == "emissary-neca-rifle" and asset is not default:
                role = "alternate"
            visuals.append({"assetId": asset["assetId"], "role": role, "state": "alternate" if role == "alternate" else state_for(asset)})
            asset_bindings[asset["assetId"]] = (binding["id"], role)
        # A pair uses the long blade as its primary display; short blade is an extra registered layer.
        if group["id"] == "alpha-wrist-blades":
            default = next(asset for asset in main_assets if "long" in asset["assetId"])
        if not any(visual["assetId"] == default["assetId"] and visual["role"] == "main" for visual in visuals):
            raise ValueError(f"Default view is not a complete main image for {group['id']}")
        if binding["id"] in ("rifle", "energy-rifle", "spear-gun", "wrist-cannon"):
            for visual in visuals:
                if visual["role"] == "main" and not source_assets[visual["assetId"]].get("sourceMuzzle"):
                    raise ValueError(f"Missing source muzzle for {visual['assetId']}")
        entry = {
            "id": group["id"], "label": group.get("label_fr") or LABELS.get(group["id"], main_assets[0]["label_fr"]),
            "family": family, "character": source_items.get(main_assets[0]["root_id"], {}).get("family_label_fr", main_assets[0]["family"]),
            "binding": binding, "referenceIds": group["declared_variant_ids"],
            "sourceUrls": sorted({asset["reference_source"] for asset in group_assets if asset.get("reference_source")}),
            "defaultAssetId": default["assetId"], "visuals": visuals, "grouping": group["relation"],
            "note": group["basis_fr"], "artStatus": "generated-unvalidated",
            "canonicalFidelity": "not-certified-1-to-1", "balanceSource": "la-longue-chasse-game-design",
        }
        entries.append(entry)

    assets = []
    for asset_id, asset in sorted(source_assets.items()):
        equipment_id, role = asset_bindings.get(asset_id, (None, "support"))
        bounds = asset["bounds"]
        pivot = asset.get("sourcePivot") or {"x": bounds["x"] + bounds["width"] / 2, "y": bounds["y"] + bounds["height"] / 2}
        anchor, rig_pivot = "hand-grip", {"x": 218, "y": 229}
        if equipment_id == "wristblades":
            anchor, rig_pivot = "wrist-blades", {"x": 212, "y": 216}
        elif equipment_id == "wrist-cannon":
            anchor, rig_pivot = "wrist-cannon", {"x": 197.2, "y": 185.8}
        elif equipment_id == "plasma-caster":
            anchor, rig_pivot = "shoulder-cannon", {"x": 151, "y": 32}
        elif equipment_id == "netgun":
            anchor, rig_pivot = "gear-mount", {"x": 130, "y": 217}
        elif role in ("support", "effect", "sheath", "component"):
            anchor = "companion"
        long_side = 80 if state_for(asset) in ("folded", "coiled") else LONG_SIDE.get(equipment_id, 90)
        source_item = source_items.get(asset["root_id"], {})
        preferred = source_item.get("preferred_png", {})
        rotation = asset.get("suggestedRotationDegrees") or 0
        flip_x = asset_id in LEFT_FACING_PROFILES
        if flip_x:
            rotation = round(-rotation - 180, 6)
        registration = {"anchor": anchor, "rigPivot": rig_pivot,
                        "longSideRigPx": asset.get("suggestedRigLongSidePx") or long_side,
                        "rotationDegrees": rotation, "status": "working-placement"}
        if flip_x:
            registration["flipX"] = True
        assets.append({
            "id": asset_id, "src": asset["src"], "width": asset["width"], "height": asset["height"],
            "bounds": bounds, "pivot": pivot, "pivotStatus": asset.get("pivotStatus", "bbox-centre-estimate"),
            **({"muzzle": asset["sourceMuzzle"]} if asset.get("sourceMuzzle") else {}),
            "registration": registration,
            "sha256": asset["sha256"], "bytes": asset["bytes"], "referenceIds": [asset["variant_id"]],
            "sourceUrls": sorted({url for url in (asset.get("reference_source"), asset.get("declared_reference_source")) if url}),
            "revisionOf": preferred.get("revision_of"), "artStatus": "generated-unvalidated",
            "canonicalFidelity": "not-certified-1-to-1",
        })
    return {"schemaVersion": 1, "project": "Yautja — La Longue Chasse", "productionDate": inventory.get("productionDate", "2026-12-04"),
            "balanceSource": "La Longue Chasse game design; no canonical numerical specifications claimed.",
            "assets": assets, "entries": entries}


def retain_installed_arsenal_order(result, root=ROOT):
    """Keep existing IDs in place while every record value comes from production.

    Independent series and merged production lots can arrive after user weapons.
    The installed catalogue supplies only ordering, never records or membership:
    unknown IDs cannot create an entry, and newly built IDs are appended. A stale
    field, orphan or missing record still fails the exact --check comparison.
    """
    path = root / "app/game/data/producedArsenal.json"
    if not path.is_file():
        return result
    previous = json.loads(path.read_text())
    if not isinstance(previous, dict):
        raise ValueError("Invalid installed arsenal ordering source")
    ordered = {**result}
    for field in ("assets", "entries"):
        if not isinstance(previous.get(field), list):
            raise ValueError(f"Invalid installed arsenal ordering source: {field}")
        built = unique_by(result[field], "id", "rebuilt arsenal " + field)
        prior = unique_by(previous[field], "id", "installed arsenal " + field)
        ordered[field] = [built[ident] for ident in prior if ident in built]
        ordered[field].extend(row for ident, row in built.items() if ident not in prior)
    return ordered


def include_modular_weapon_arsenal(result, root=ROOT):
    """Add new identities or exact existing views; never rewrite a historical record."""
    directory = root / "production/modular-weapons-20261207"
    compiled = directory / "compiled-arsenal.json"
    if not compiled.is_file():
        # A partial checkout must never silently discard the new production lot.
        kits_path = root / "app/game/data/modularWeaponKits.json"
        if kits_path.is_file() and json.loads(kits_path.read_text()).get("kits"):
            raise ValueError("Missing modular-weapon production source")
        return result
    payload = json.loads(compiled.read_text())
    if payload.get("schemaVersion") != 1 or not isinstance(payload.get("assets"), list) or not isinstance(payload.get("entries"), list):
        raise ValueError("Invalid modular-weapon compiled source")
    specification = (directory / "spec.json").read_bytes()
    verification = json.loads((directory / "verification.json").read_text())
    if verification.get("sourceSha256") != hashlib.sha256(specification).hexdigest():
        raise ValueError("Stale modular-weapon source verification")
    catalogue_sources = list(dict.fromkeys(weapon["catalogueSource"] for weapon in json.loads(specification)["weapons"]
                                         if "catalogueSource" in weapon))
    if catalogue_sources:
        expected = []
        for source in catalogue_sources:
            if not isinstance(source, str) or source.startswith("/") or "\\" in source or any(part in ("", "..") for part in source.split("/")):
                raise ValueError("Unsafe modular-weapon catalogue source")
            expected.append({"source": source, "sha256": hashlib.sha256((root / source).read_bytes()).hexdigest()})
        if verification.get("catalogueSources") != expected:
            raise ValueError("Stale modular-weapon catalogue verification")
    for entry in payload["entries"]:
        if entry.get("artStatus") != "generated-unvalidated" or entry.get("canonicalFidelity") != "not-certified-1-to-1":
            raise ValueError("Unsubstantiated modular-weapon fidelity")
        if entry.get("binding", {}).get("id") not in set(FAMILY_BINDINGS.values()) | {"energy-rifle", "wrist-gauntlet", "wrist-shield", "articulated-arm", "recon-drone"}:
            raise ValueError("Unbound modular weapon")
    combined = {**result}
    for field in ("assets", "entries"):
        historical = unique_by(result[field], "id", "historical modular " + field)
        incoming = unique_by(payload[field], "id", "compiled modular " + field)
        combined[field] = list(result[field])
        for ident, record in incoming.items():
            if ident in historical:
                if historical[ident] != record:
                    raise ValueError(f"Divergent historical modular {field}: {ident}")
            else:
                combined[field].append(record)
    return retain_installed_arsenal_order(combined, root)


def include_explicit_view_models_v251(result, root=ROOT):
    """Opt-in cosmetic choices on complete historical alternate views.

    A source group still owns each image once. Only an explicit, inspected
    supplemental record may expose an alternate as a separate appearance;
    support/effect/sheath/component art is never eligible. The old model stays
    identical, including its default view, roles and durable save identity.
    """
    path = root / "production/arsenal-v251/explicit-view-models.json"
    if not path.is_file():
        return result
    source = json.loads(path.read_text())
    if not isinstance(source, dict) or source.get("schemaVersion") != 1 or not isinstance(source.get("models"), list):
        raise ValueError("Invalid explicit cosmetic view manifest")
    models = unique_by(source["models"], "id", "explicit cosmetic view model")
    assets = unique_by(result["assets"], "id", "source image")
    entries = unique_by(result["entries"], "id", "source model")
    replacements, additions = {}, []
    for ident, record in models.items():
        if not ID_PATTERN.fullmatch(ident) or ident in entries:
            raise ValueError(f"Invalid or colliding cosmetic view identity: {ident}")
        original = entries.get(record.get("sourceEntryId"))
        asset = assets.get(record.get("sourceAssetId"))
        ref = record.get("sourceReferenceId")
        if (not original or not asset or not isinstance(ref, str)
                or ref not in original["referenceIds"] or ref not in asset["referenceIds"]
                or record.get("sourceAssetSha256") != asset["sha256"]):
            raise ValueError(f"Cosmetic view source identity or bytes differ: {ident}")
        view = next((view for view in original["visuals"] if view["assetId"] == asset["id"]), None)
        if (not view or view["role"] != "alternate"
                or original["binding"] != {"kind": "weapon", "id": "rifle"}):
            raise ValueError(f"Cosmetic view requires an existing complete rifle alternate, not a component: {ident}")
        if (any(not isinstance(record.get(key), str) or not record[key].strip() for key in ("label", "character", "note"))
                or record.get("sourcePivot") != asset["pivot"]):
            raise ValueError(f"Missing cosmetic view identity or changed historical grip: {ident}")
        muzzle = record.get("sourceMuzzle")
        if (not isinstance(muzzle, dict) or any(not finite_number(muzzle.get(k)) or not 0 <= muzzle[k] < asset[dimension]
                for k, dimension in (("x", "width"), ("y", "height")))
                or asset.get("muzzle") not in (None, muzzle)):
            raise ValueError(f"Invalid or conflicting cosmetic view source muzzle: {ident}")
        axis = record.get("sourceForwardAxis")
        if not isinstance(axis, dict) or any(not finite_number(axis.get(k)) for k in ("x", "y")):
            raise ValueError(f"Invalid cosmetic view forward axis: {ident}")
        radians = math.radians(asset["registration"]["rotationDegrees"])
        x = axis["x"] * (-1 if asset["registration"].get("flipX") else 1)
        projected = (math.cos(radians) * x - math.sin(radians) * axis["y"],
                     math.sin(radians) * x + math.cos(radians) * axis["y"])
        if abs(projected[0] - 1) > 1e-8 or abs(projected[1]) > 1e-8:
            raise ValueError(f"Cosmetic view registration does not face the firing axis: {ident}")
        if asset["id"] in replacements:
            raise ValueError(f"Duplicate explicit cosmetic image: {asset['id']}")
        replacements[asset["id"]] = {**asset, "muzzle": muzzle}
        additions.append({
            "id": ident, "label": record["label"], "family": original["family"], "character": record["character"],
            "binding": dict(original["binding"]), "referenceIds": [ref], "sourceUrls": list(asset["sourceUrls"]),
            "defaultAssetId": asset["id"], "visuals": [{"assetId": asset["id"], "role": "main", "state": "default"}],
            "grouping": "explicit-cosmetic-view", "note": record["note"],
            "artStatus": original["artStatus"], "canonicalFidelity": original["canonicalFidelity"],
            "balanceSource": original["balanceSource"],
        })
    return {**result, "assets": [replacements.get(asset["id"], asset) for asset in result["assets"]],
            "entries": [*result["entries"], *additions]}


def validate_compiled_weapon_records(variant, compiled, existing_weapon_ids=frozenset()):
    """Use the same weapon contract for complete bodies and equipment collections."""
    variant_id = variant["id"]
    equipment_ids = set(FAMILY_BINDINGS.values()) | {"energy-rifle"}
    weapons, images = compiled.get("weapons"), compiled.get("weaponAssets")
    if not isinstance(weapons, list) or not isinstance(images, list):
        raise ValueError(f"Invalid compiled arsenal sources: {variant_id}")
    by_weapon = unique_by(weapons, "id", "compiled user weapon")
    by_image = unique_by(images, "id", "compiled user weapon image")
    declared = variant.get("weaponEntryIds")
    # A body can reuse an already sourced arsenal model (Hornhead's sword),
    # without duplicating its pixels or inventing a second weapon identity.
    if (not isinstance(declared, list) or any(not isinstance(ident, str) for ident in declared)
            or len(declared) != len(set(declared))
            or [ident for ident in declared if ident in by_weapon] != list(by_weapon)
            or set(declared) - set(by_weapon) - set(existing_weapon_ids)):
        raise ValueError(f"Compiled user-variant weapon links differ: {variant_id}")
    bound_images = set()
    for weapon_id, weapon in by_weapon.items():
        binding = weapon.get("binding", {})
        equipment = binding.get("id") if isinstance(binding, dict) else None
        if (not re.fullmatch(re.escape(f"user-{variant_id}-weapon-") + r"[1-9][0-9]*", weapon_id)
                or equipment not in equipment_ids
                or binding.get("kind") != ("gear" if equipment == "netgun" else "weapon")):
            raise ValueError(f"Invalid user-variant weapon binding: {weapon_id}")
        if (weapon.get("artStatus") != "generated-unvalidated"
                or weapon.get("canonicalFidelity") != "not-certified-1-to-1"
                or weapon.get("balanceSource") != "la-longue-chasse-game-design"):
            raise ValueError(f"Invalid user-variant weapon provenance: {weapon_id}")
        visuals = weapon.get("visuals")
        if not isinstance(visuals, list) or not visuals:
            raise ValueError(f"Missing user-variant weapon visuals: {weapon_id}")
        seen = set()
        for visual in visuals:
            asset_id = visual.get("assetId") if isinstance(visual, dict) else None
            asset = by_image.get(asset_id)
            if not asset or asset_id in seen:
                raise ValueError(f"Missing or duplicate user-variant weapon image: {weapon_id}")
            seen.add(asset_id)
            bound_images.add(asset_id)
            if visual.get("role") not in ("main", "paired", "alternate", "support", "effect", "sheath", "component"):
                raise ValueError(f"Invalid user-variant visual role: {asset_id}")
            if visual.get("state") not in ("default", "extended", "folded", "deployed", "coiled", "alternate"):
                raise ValueError(f"Invalid user-variant visual state: {asset_id}")
            registration = asset.get("registration", {})
            expected_anchor = {"plasma-caster": "shoulder-cannon", "wristblades": "wrist-blades",
                               "wrist-cannon": "wrist-cannon", "netgun": "gear-mount"}.get(equipment, "hand-grip")
            if not isinstance(registration, dict) or registration.get("anchor") != expected_anchor:
                raise ValueError(f"Invalid user-variant weapon anchor: {asset_id}")
            if ('shoulderBone' in registration and (equipment != 'plasma-caster'
                    or registration['shoulderBone'] not in ('armBackUpper', 'armFrontUpper'))):
                raise ValueError(f"Invalid user-variant cannon shoulder: {asset_id}")
            if equipment in ("rifle", "energy-rifle", "spear-gun", "wrist-cannon", "plasma-caster") and visual["role"] == "main":
                muzzle = asset.get("muzzle")
                if (not isinstance(muzzle, dict) or any(not isinstance(muzzle.get(k), (int, float))
                        or not math.isfinite(muzzle[k]) or not 0 <= muzzle[k] <= asset[dimension]
                        for k, dimension in (("x", "width"), ("y", "height")))):
                    raise ValueError(f"Missing or invalid source muzzle for {asset_id}")
        if not any(v.get("assetId") == weapon.get("defaultAssetId") and v.get("role") == "main" for v in visuals):
            raise ValueError(f"Missing complete user-variant default weapon: {weapon_id}")
    if bound_images != set(by_image):
        raise ValueError(f"Unassigned compiled user-variant weapon image: {variant_id}")
    for asset_id, asset in by_image.items():
        if (not re.fullmatch(re.escape(f"user-{variant_id}-weapon-") + r"[1-9][0-9]*", asset_id)
                or asset.get("src") != f"/assets/produced-arsenal/{asset_id}.png"
                or asset.get("artStatus") != "generated-unvalidated"
                or asset.get("canonicalFidelity") != "not-certified-1-to-1"):
            raise ValueError(f"Invalid user-variant weapon image identity: {asset_id}")
    return weapons, images


def finite_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def accessory_source_file(root, relative, prefix, label):
    """Resolve repository-owned evidence; paths and symlinks never escape its owner."""
    if (not isinstance(relative, str) or not relative.startswith(prefix + "/")
            or "\\" in relative or any(part in ("", ".", "..") for part in relative.split("/"))):
        raise ValueError(f"Invalid standalone equipment {label} path: {relative!r}")
    path = root / relative
    if path.resolve() != root.resolve() / relative or not path.is_file():
        raise ValueError(f"Missing or non-regular standalone equipment {label}: {relative}")
    return path


def validate_accessory_compiled(compiled, path, root=ROOT):
    """Validate an equipment-only handoff without manufacturing a body preset.

    This stdlib-only reader is shared by the series exporter and the arsenal CI.
    It verifies native bytes and geometry but never generates or rewrites pixels.
    The collection's weapon records obey exactly the complete-variant contract.
    """
    if (not isinstance(compiled, dict) or "variant" in compiled
            or not isinstance(compiled.get("collection"), dict)):
        raise ValueError(f"Invalid standalone equipment collection: {path.name}")
    collection = compiled["collection"]
    ident = collection.get("id")
    if (not isinstance(ident, str) or not ID_PATTERN.fullmatch(ident) or path.stem != ident
            or path.parent.name != "accessory-compiled" or not path.parent.parent.name.startswith("user-variants-")):
        raise ValueError(f"Invalid standalone equipment identity: {path.name}")
    source_directory = path.parent.parent.relative_to(root).as_posix()
    accessory_source_file(root, path.relative_to(root).as_posix(), source_directory + "/accessory-compiled", "compiled source")
    if (collection.get("artStatus") != "generated-unvalidated"
            or any(not isinstance(collection.get(key), str) or not collection[key].strip()
                   for key in ("name", "referenceId", "fidelityNote"))
            or not ID_PATTERN.fullmatch(collection["referenceId"])
            or any(key in collection for key in ("bindPoints", "defaultPartIds", "fullBodySrc"))):
        raise ValueError(f"Invalid standalone equipment provenance or body fields: {ident}")
    reference_src = "/assets/user-variants/" + collection["referenceId"] + ".webp"
    if collection.get("referenceSrc") != reference_src:
        raise ValueError(f"Invalid standalone equipment reference identity: {ident}")
    verification = compiled.get("verification")
    if not isinstance(verification, dict) or verification.get("id") != ident:
        raise ValueError(f"Missing standalone equipment verification: {ident}")
    source_bytes = {}
    for key, subfolder in (("sourceKit", "generated"), ("layout", "layouts"), ("sourceReference", "source")):
        relative, expected = verification.get(key + "Path"), verification.get(key + "Sha256")
        source = accessory_source_file(root, relative, source_directory + "/" + subfolder, key)
        data = source.read_bytes()
        if not isinstance(expected, str) or not re.fullmatch(r"[a-f0-9]{64}", expected) or hashlib.sha256(data).hexdigest() != expected:
            raise ValueError(f"Standalone equipment {key} integrity mismatch: {ident}")
        source_bytes[key] = data
    if json.loads(source_bytes["layout"]).get("id") != ident:
        raise ValueError(f"Standalone equipment layout identity differs: {ident}")
    png_alpha_summary(source_bytes["sourceKit"])
    source_reference_path = verification["sourceReferencePath"]
    inventory_path = accessory_source_file(root, source_directory + "/reference-inventory.json", source_directory, "reference inventory")
    inventory = json.loads(inventory_path.read_text())
    references = [row for row in inventory.get("references", []) if row.get("reference_id") == collection["referenceId"]]
    if (len(references) != 1 or source_reference_path != source_directory + "/source/" + references[0].get("filename", "")
            or references[0].get("sha256") != verification["sourceReferenceSha256"]):
        raise ValueError(f"Standalone equipment reference differs from source inventory: {ident}")
    reference_file = accessory_source_file(root, "public" + reference_src, "public/assets/user-variants", "public reference")
    if reference_file.read_bytes() != source_bytes["sourceReference"]:
        raise ValueError(f"Standalone equipment public reference bytes differ: {ident}")
    equipment_sources = verification.get("equipmentSources", {})
    if not isinstance(equipment_sources, dict):
        raise ValueError(f"Invalid standalone equipment source overrides: {ident}")
    for relative, expected in equipment_sources.items():
        source = accessory_source_file(root, source_directory + "/" + relative, source_directory + "/generated", "equipment override")
        data = source.read_bytes()
        if not isinstance(expected, str) or hashlib.sha256(data).hexdigest() != expected:
            raise ValueError(f"Standalone equipment override integrity mismatch: {ident}")
        png_alpha_summary(data)

    parts = compiled.get("parts")
    if not isinstance(parts, list) or not parts or any(not isinstance(part, dict) for part in parts):
        raise ValueError(f"Missing standalone equipment parts: {ident}")
    unique_by(parts, "id", "standalone equipment part")
    expected_paths = set()
    for part in parts:
        slot = part.get("slot")
        if (slot not in EQUIPMENT_BONES or part.get("bone") != EQUIPMENT_BONES[slot]
                or part.get("variantId") != ident or part.get("removable") is not True
                or not isinstance(part.get("id"), str) or not part["id"].startswith(ident + "-")
                or not ID_PATTERN.fullmatch(part["id"])
                or not isinstance(part.get("name"), str) or not part["name"].strip()
                or not finite_number(part.get("z")) or not 0 <= part["z"] <= 100):
            raise ValueError(f"Invalid standalone equipment part, anatomy or bone: {part.get('id')}")
        src = part.get("src")
        if not isinstance(src, str) or not re.fullmatch(re.escape("/assets/user-variants/" + ident + "/") + r"[a-z0-9-]+\.png", src):
            raise ValueError(f"Invalid standalone equipment part image path: {part['id']}")
        geometry = part.get("placement")
        if (not isinstance(geometry, dict) or any(not finite_number(geometry.get(key)) for key in ("x", "y", "width", "height"))
                or geometry["width"] <= 0 or geometry["height"] <= 0 or geometry["x"] < -256 or geometry["y"] < -384
                or geometry["x"] + geometry["width"] > 512 or geometry["y"] + geometry["height"] > 768):
            raise ValueError(f"Invalid standalone equipment geometry: {part['id']}")
        expected_paths.add("public" + src)
    weapons, images = validate_compiled_weapon_records(collection, compiled)
    for row in weapons + images:
        if row.get("referenceIds") != [collection["referenceId"]]:
            raise ValueError(f"Standalone equipment weapon reference mismatch: {row.get('id')}")
    expected_paths.update("public" + image["src"] for image in images)
    study = collection.get("equippedStudySrc")
    if study is not None:
        if not isinstance(study, str) or not re.fullmatch(re.escape("/assets/user-variants/" + ident + "/") + r"[a-z0-9-]+\.png", study):
            raise ValueError(f"Invalid standalone equipment study path: {ident}")
        if study in {part["src"] for part in parts}:
            raise ValueError(f"Standalone equipment study cannot double as an equippable part: {ident}")
        expected_paths.add("public" + study)
    records = verification.get("assets")
    if not isinstance(records, list) or any(not isinstance(row, dict) or not isinstance(row.get("path"), str) for row in records):
        raise ValueError(f"Missing standalone equipment asset evidence: {ident}")
    by_path = unique_by(records, "path", "standalone equipment asset evidence")
    if set(by_path) not in (expected_paths, expected_paths | {"public" + reference_src}):
        raise ValueError(f"Standalone equipment asset evidence coverage differs: {ident}")
    summaries = {}
    for relative, record in by_path.items():
        native = accessory_source_file(root, relative, "public/assets", "native asset")
        data = native.read_bytes()
        sha = hashlib.sha256(data).hexdigest()
        if record.get("sha256") != sha or record.get("bytes") != len(data):
            raise ValueError(f"Standalone equipment native byte integrity mismatch: {relative}")
        if relative == "public" + reference_src:
            continue
        summary = png_alpha_summary(data, include_legacy_stats=True)
        for key in ("width", "height", "visiblePixels", "transparentPixels"):
            if record.get(key) != summary[key]:
                raise ValueError(f"Standalone equipment native {key} mismatch: {relative}")
        if record.get("bounds") != summary["alphaPositiveBounds"]:
            raise ValueError(f"Standalone equipment native bounds mismatch: {relative}")
        summaries[relative] = summary
    for image in images:
        record = by_path["public" + image["src"]]
        summary = summaries["public" + image["src"]]
        if (any(image.get(key) != record[key] for key in ("width", "height", "bytes", "sha256"))
                or image.get("bounds") != summary["bounds"]):
            raise ValueError(f"Standalone equipment arsenal image differs from native evidence: {image['id']}")
        pivot, registration = image.get("pivot"), image.get("registration")
        rig_pivot = registration.get("rigPivot") if isinstance(registration, dict) else None
        if (not isinstance(pivot, dict) or any(not finite_number(pivot.get(key)) or not 0 <= pivot[key] <= image[dimension]
                                              for key, dimension in (("x", "width"), ("y", "height")))
                or not isinstance(registration, dict) or not finite_number(registration.get("longSideRigPx"))
                or registration["longSideRigPx"] <= 0 or not finite_number(registration.get("rotationDegrees"))
                or not isinstance(rig_pivot, dict) or any(not finite_number(rig_pivot.get(key)) for key in ("x", "y"))
                or not -256 <= rig_pivot["x"] <= 512 or not -384 <= rig_pivot["y"] <= 768
                or ("flipX" in registration and not isinstance(registration["flipX"], bool))):
            raise ValueError(f"Invalid standalone equipment weapon geometry: {image['id']}")
    return compiled


BODY_COMPOSITION_V264 = "production/workshop-v264/installed-body-composition-v1.json"


def compose_registered_bodies_v264(variants, installed_parts, root=ROOT):
    """Apply two explicitly sourced body records without weakening compiled equality.

    The historical Spiked Tail compiled file is immutable. Its new face has its
    own pinned generation receipt. Upgraded derives from the pinned 15-window
    registration plus an explicitly recorded detachable predlock part. Neither
    record adds weapons or admits generated art as franchise-certified.
    """
    spiked_id, upgraded_id = "observations-spiked-tail", "observations-upgraded"
    head_src = "/assets/user-variants/observations-spiked-tail/head-front-v264.png"
    active = upgraded_id in variants or any(p.get("variantId") == spiked_id and p.get("src") == head_src
                                           for p in installed_parts)
    if not active and not (root / BODY_COMPOSITION_V264).exists():
        return {}, {}
    manifest_path = accessory_source_file(root, BODY_COMPOSITION_V264, "production", "V264 composition")
    manifest = json.loads(manifest_path.read_text())
    if (set(manifest) != {"schemaVersion", "scope", "artStatus", "canonicalFidelity", "spikedTail", "upgraded"}
            or manifest.get("schemaVersion") != 1 or manifest.get("artStatus") != "generated-unvalidated"
            or manifest.get("canonicalFidelity") != "not-certified-1-to-1"):
        raise ValueError("Unsupported V264 body composition schema or fidelity")
    spiked, upgraded = manifest["spikedTail"], manifest["upgraded"]
    if (set(spiked) != {"variantId", "baseCompiled", "headGeneration", "partId", "fidelityNoteSuffix", "previousHead"}
            or spiked.get("variantId") != spiked_id or spiked.get("partId") != spiked_id + "-head"
            or set(upgraded) != {"variantId", "registration", "artExport", "sourceAssetId", "runtimeParts", "detachableDreadsAsset"}
            or upgraded.get("variantId") != upgraded_id
            or upgraded.get("sourceAssetId") != "upgraded-balanced-workshop-front-v264"):
        raise ValueError("Unsupported V264 body composition identity")

    def pinned_json(record, expected_path):
        if (not isinstance(record, dict) or set(record) != {"path", "sha256"}
                or record.get("path") != expected_path
                or not re.fullmatch(r"[a-f0-9]{64}", str(record.get("sha256", "")))):
            raise ValueError("Invalid V264 source path or pin: " + expected_path)
        data = accessory_source_file(root, expected_path, "production", "V264 pinned source").read_bytes()
        if hashlib.sha256(data).hexdigest() != record["sha256"]:
            raise ValueError("V264 source pin mismatch: " + expected_path)
        return json.loads(data)

    base_path = "production/user-body-observations-20261208/spiked-tail/compiled/observations-spiked-tail.json"
    base = pinned_json(spiked["baseCompiled"], base_path)
    generation = pinned_json(spiked["headGeneration"], "production/workshop-v264/spiked-head-generation.json")
    registration = pinned_json(upgraded["registration"], "production/workshop-v264/upgraded-registration.json")
    art = pinned_json(upgraded["artExport"], "production/workshop-v264/art-export.json")
    if (base.get("variant", {}).get("id") != spiked_id or generation.get("runtimeSrc") != head_src
            or generation.get("previousSourcePreserved") != "/assets/user-variants/observations-spiked-tail/head.png"
            or generation.get("artStatus") != "generated-unvalidated"
            or generation.get("canonicalFidelity") != "not-certified-1-to-1"):
        raise ValueError("Invalid V264 Spiked Tail source identity or fidelity")
    previous = spiked["previousHead"]
    if not isinstance(previous, dict) or set(previous) != {"path", "sha256", "bytes", "width", "height"}:
        raise ValueError("Invalid V264 historical head evidence")
    original_heads = [a for a in base.get("verification", {}).get("assets", [])
                      if a.get("path") == "public" + generation["previousSourcePreserved"]]
    if len(original_heads) != 1 or any(previous[k] != original_heads[0].get(k) for k in previous):
        raise ValueError("V264 historical head evidence differs from the pinned compiled source")
    suffix = spiked["fidelityNoteSuffix"]
    if not isinstance(suffix, str) or not suffix.startswith(" V264 :") or not suffix.endswith("aucune homologation 1:1."):
        raise ValueError("Invalid V264 head fidelity note")
    revised = json.loads(json.dumps(base))
    revised["variant"]["fidelityNote"] += suffix
    heads = [p for p in revised["parts"] if p.get("id") == spiked["partId"]]
    if len(heads) != 1 or heads[0].get("src") != generation["previousSourcePreserved"]:
        raise ValueError("Invalid V264 historical head part identity")
    heads[0]["src"] = generation["runtimeSrc"]

    variant = registration.get("variant", {})
    if (registration.get("schemaVersion") != 1 or variant.get("id") != upgraded_id
            or registration.get("artStatus") != "generated-unvalidated"
            or variant.get("artStatus") != "generated-unvalidated" or variant.get("weaponEntryIds") != []
            or variant.get("fullBodySrc") != "/assets/user-variants/observations-upgraded/full.png"
            or art.get("artStatus") != "generated-unvalidated"
            or art.get("canonicalFidelity") != "not-certified-1-to-1"):
        raise ValueError("Invalid V264 Upgraded registration identity or fidelity")
    source_assets = [a for a in art.get("receipts", []) if a.get("id") == upgraded["sourceAssetId"]]
    if len(source_assets) != 1:
        raise ValueError("Missing or duplicate V264 Upgraded source asset")
    master = source_assets[0]
    if (master.get("src") != "/assets/produced-bodies/upgraded-balanced-workshop-front-v264.png"
            or master.get("sha256") != registration.get("sourceHash")
            or {k: master.get(k) for k in ("width", "height")} != registration.get("sourceDimensions")):
        raise ValueError("V264 Upgraded master differs from its registration")
    bones = {"head": "head", "torso": "torso", "pelvis": "pelvis",
             **{part + "-" + side: bone.format(side=title)
                for side, title in (("back", "Back"), ("front", "Front"))
                for part, bone in (("upper-arm", "arm{side}Upper"), ("forearm", "arm{side}Lower"),
                                   ("hand", "hand{side}"), ("thigh", "leg{side}Upper"),
                                   ("shin", "leg{side}Lower"), ("foot", "foot{side}"))}}
    windows = unique_by(registration.get("parts", []), "slot", "V264 registered body slot")
    if set(windows) != set(bones):
        raise ValueError("V264 Upgraded must preserve all fifteen registered body windows")
    parts = upgraded["runtimeParts"]
    if not isinstance(parts, list) or len(parts) != 16:
        raise ValueError("V264 Upgraded needs fifteen body parts and one detachable predlock part")
    by_slot = unique_by(parts, "slot", "V264 installed body slot")
    if set(by_slot) != set(bones) | {"dreads"} or [p.get("id") for p in parts] != variant.get("defaultPartIds"):
        raise ValueError("V264 Upgraded part identities differ from the registration")
    scale = registration.get("coordinateScale")
    if not finite_number(scale) or scale <= 0:
        raise ValueError("Invalid V264 source coordinate scale")
    translation = None
    image_records = [("public" + head_src, generation), ("public" + master["src"], master),
                     ("public" + variant["fullBodySrc"], master)]
    for slot, part in by_slot.items():
        if (set(part) != {"id", "variantId", "slot", "name", "src", "bone", "z", "placement", "removable"}
                or part.get("id") != upgraded_id + "-" + slot or part.get("variantId") != upgraded_id
                or part.get("src") != f"/assets/user-variants/{upgraded_id}/{slot}.png"
                or part.get("bone") != ("head" if slot == "dreads" else bones[slot])
                or part.get("removable") is not (slot == "dreads") or not finite_number(part.get("z"))):
            raise ValueError("Invalid V264 registered body part: " + slot)
        placement = part.get("placement")
        if (not isinstance(placement, dict) or set(placement) != {"x", "y", "width", "height"}
                or any(not finite_number(placement[k]) for k in placement)
                or placement["width"] <= 0 or placement["height"] <= 0):
            raise ValueError("Invalid V264 registered body placement: " + slot)
        if slot == "dreads":
            evidence = upgraded["detachableDreadsAsset"]
            if not isinstance(evidence, dict) or set(evidence) != {"path", "sha256", "bytes", "width", "height"} or evidence["path"] != "public" + part["src"]:
                raise ValueError("Invalid V264 detachable predlock evidence")
        else:
            window = windows[slot]["sourceWindow"]
            expected_size = (round(window["width"] * scale, 5), round(window["height"] * scale, 5))
            if (placement["width"], placement["height"]) != expected_size:
                raise ValueError("V264 body placement changes native source proportions: " + slot)
            offset = (placement["x"] - window["left"] * scale, placement["y"] - window["top"] * scale)
            if translation is None:
                translation = offset
            if any(abs(a - b) > .00002 for a, b in zip(offset, translation)):
                raise ValueError("V264 body windows no longer share their registered origin: " + slot)
            evidence = {"sha256": windows[slot]["sha256"], "width": window["width"], "height": window["height"]}
        image_records.append(("public" + part["src"], evidence))
    added = {"variant": variant, "parts": parts, "weapons": [], "weaponAssets": []}
    for ident, compiled in ((spiked_id, revised), (upgraded_id, added)):
        if variants.get(ident) != compiled["variant"]:
            raise ValueError("Registered V264 variant differs from installed catalogue: " + ident)
        actual_parts = unique_by([p for p in installed_parts if p.get("variantId") == ident], "id", "installed V264 part")
        if actual_parts != unique_by(compiled["parts"], "id", "composed V264 part"):
            raise ValueError("Registered V264 parts differ from installed catalogue: " + ident)
    summaries = {}
    for relative, expected in image_records:
        data = accessory_source_file(root, relative, "public/assets", "V264 native PNG").read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if digest != expected.get("sha256") or ("bytes" in expected and len(data) != expected["bytes"]):
            raise ValueError("V264 native PNG pin mismatch: " + relative)
        if digest not in summaries:
            summaries[digest] = png_alpha_summary(data, include_legacy_stats=True)
        summary = summaries[digest]
        if (summary["width"] != expected.get("width") or summary["height"] != expected.get("height")
                or summary["visiblePixels"] <= 0 or summary["transparentPixels"] <= 0):
            raise ValueError("V264 native PNG geometry or transparency mismatch: " + relative)
    return {base_path: revised}, {upgraded_id: added}


def include_user_variant_arsenal(result, root=ROOT):
    """Compose installed variant weapons from their compiled production sources.

    The historical inventory remains authoritative for its own identities. The
    variant builder owns a separate namespace and exports complete records in
    user-variants-*/compiled/*.json. All record values come from those sources;
    installed IDs retain their relative order when production lots are merged.
    A partial checkout or stale variant aggregate must fail before any write.
    """
    runtime_path = root / "app/game/data/userHunterVariants.json"
    paths = sorted([*(root / "production").glob("user-variants-*/compiled/*.json"),
                    *(root / "production").glob("user-body-observations-*/*/compiled/*.json")])
    accessory_paths = sorted((root / "production").glob("user-variants-*/accessory-compiled/*.json"))
    if not runtime_path.exists() and not paths and not accessory_paths:
        previous_path = root / "app/game/data/producedArsenal.json"
        if previous_path.is_file():
            previous = json.loads(previous_path.read_text())
            if any(str(item.get("id", "")).startswith("user-")
                   for field in ("entries", "assets") for item in previous.get(field, [])):
                raise ValueError("Missing installed user-variant sources; refusing to discard existing weapons")
        return result
    if not runtime_path.is_file() or not (paths or accessory_paths):
        raise ValueError("Missing installed user-variant catalogue or compiled arsenal sources")
    runtime = json.loads(runtime_path.read_text())
    if not isinstance(runtime, dict) or runtime.get("schemaVersion") != 1 or not isinstance(runtime.get("variants"), list):
        raise ValueError("Invalid installed user-variant catalogue")
    variants = unique_by(runtime["variants"], "id", "installed user variant")
    registered_replacements, registered_additions = compose_registered_bodies_v264(variants, runtime.get("parts", []), root)
    collections = unique_by(runtime.get("accessoryCollections", []), "id", "installed accessory collection")
    if set(variants) & set(collections):
        raise ValueError("An accessory collection cannot duplicate a playable variant identity")
    additions, assets, compiled_ids = [], [], set()
    for path in paths:
        if path.is_symlink():
            raise ValueError(f"Compiled user variant must not be a symlink: {path.name}")
        compiled = registered_replacements.get(path.relative_to(root).as_posix()) or json.loads(path.read_text())
        if not isinstance(compiled, dict) or not isinstance(compiled.get("variant"), dict):
            raise ValueError(f"Invalid compiled user variant: {path.name}")
        variant = compiled["variant"]
        variant_id = variant.get("id")
        if (not isinstance(variant_id, str) or not ID_PATTERN.fullmatch(variant_id)
                or path.stem != variant_id or variant_id in compiled_ids):
            raise ValueError(f"Invalid compiled user-variant identity: {path.name}")
        compiled_ids.add(variant_id)
        if variants.get(variant_id) != variant:
            raise ValueError(f"Compiled user variant differs from installed catalogue: {variant_id}")
        weapons, images = validate_compiled_weapon_records(variant, compiled,
            existing_weapon_ids={entry["id"] for entry in result["entries"]})
        additions.extend(weapons)
        assets.extend(images)
    for variant_id, compiled in registered_additions.items():
        if variant_id in compiled_ids or variants.get(variant_id) != compiled["variant"]:
            raise ValueError(f"Registered body duplicates or differs from a compiled identity: {variant_id}")
        compiled_ids.add(variant_id)
        weapons, images = validate_compiled_weapon_records(compiled["variant"], compiled,
            existing_weapon_ids={entry["id"] for entry in result["entries"]})
        additions.extend(weapons)
        assets.extend(images)
    if compiled_ids != set(variants):
        raise ValueError("Missing compiled user variants in the installed catalogue")
    accessory_ids = set()
    for path in accessory_paths:
        compiled = validate_accessory_compiled(json.loads(path.read_text()), path, root)
        collection = compiled["collection"]
        ident = collection["id"]
        if ident in accessory_ids or ident in compiled_ids:
            raise ValueError(f"Duplicate compiled accessory collection identity: {ident}")
        accessory_ids.add(ident)
        if collections.get(ident) != collection:
            raise ValueError(f"Compiled accessory collection differs from installed catalogue: {ident}")
        installed_parts = [part for part in runtime.get("parts", []) if part.get("variantId") == ident]
        if unique_by(installed_parts, "id", "installed accessory part") != unique_by(compiled["parts"], "id", "compiled accessory part"):
            raise ValueError(f"Compiled accessory parts differ from installed catalogue: {ident}")
        additions.extend(compiled["weapons"])
        assets.extend(compiled["weaponAssets"])
    # Mask-only manifests predate the optional weaponEntryIds contract. Equipment
    # handoffs declare it even when empty, so losing their source is never silent.
    if accessory_ids != {ident for ident, collection in collections.items() if "weaponEntryIds" in collection}:
        raise ValueError("Missing compiled accessory collections in the installed catalogue")
    combined = {**result, "assets": [*result["assets"], *assets], "entries": [*result["entries"], *additions]}
    unique_by(combined["assets"], "id", "arsenal image across production sources")
    unique_by(combined["entries"], "id", "arsenal entry across production sources")
    return retain_installed_arsenal_order(combined, root)


def include_hunt_support_arsenal(result, root=ROOT):
    """Compile support identities from their image receipt and shared bindings.

    The installed runtime can supply ordering only. Missing/future production
    inputs fail before a rebuild can silently erase the scout or Wolf gadgets.
    """
    bindings_path = root / "production/hunt-support-v1/arsenal-bindings.json"
    source_path = root / "app/game/data/huntSupportArtV1.json"
    if not bindings_path.is_file() or not source_path.is_file():
        raise ValueError("Missing hunt-support production source")
    bindings, source = json.loads(bindings_path.read_text()), json.loads(source_path.read_text())
    if (not isinstance(bindings, dict) or type(bindings.get("schemaVersion")) is not int or bindings["schemaVersion"] != 1
            or bindings.get("sourceManifest") != "app/game/data/huntSupportArtV1.json"
            or type(bindings.get("sourceBoundsAlphaThreshold")) is not int
            or bindings["sourceBoundsAlphaThreshold"] != 8
            or type(bindings.get("boundsAlphaMinimum")) is not int or bindings["boundsAlphaMinimum"] != 9
            or not isinstance(bindings.get("entries"), list) or not bindings["entries"]
            or not isinstance(bindings.get("grouping"), str)
            or not isinstance(source, dict) or type(source.get("schemaVersion")) is not int or source["schemaVersion"] != 1
            or not isinstance(source.get("assets"), list)
            or any(not isinstance(row, dict) or not isinstance(row.get("id"), str)
                   or not ID_PATTERN.fullmatch(row["id"]) for row in bindings["entries"] + source["assets"])):
        raise ValueError("Invalid hunt-support production source or bounds contract")
    specs = unique_by(bindings["entries"], "id", "hunt-support binding")
    images = unique_by(source["assets"], "id", "hunt-support source image")
    if set(specs) != {"clan-wing-scout-original", "wolf-cleaner", "wolf-trace-syringe"}:
        raise ValueError("Invalid hunt-support identity set")
    additions, assets = [], []
    for ident, spec in specs.items():
        source_id = spec.get("sourceAssetId")
        image = images.get(source_id) if isinstance(source_id, str) else None
        binding, registration = spec.get("binding"), spec.get("registration")
        expected_binding = {"kind": "weapon", "id": "recon-drone"} if ident == "clan-wing-scout-original" else {"kind": "gear", "id": ident}
        if (not ID_PATTERN.fullmatch(ident) or not isinstance(source_id, str)
                or source_id != ("clan-wing-scout-flight-right" if ident == "clan-wing-scout-original" else ident) or not image
                or any(not isinstance(spec.get(key), str) or not spec[key].strip()
                       for key in ("label", "family", "character", "note"))
                or not isinstance(binding, dict) or set(binding) != {"kind", "id"}
                or binding != expected_binding
                or binding.get("kind") not in ("weapon", "gear")
                or not isinstance(binding.get("id"), str) or not ID_PATTERN.fullmatch(binding["id"])
                or not isinstance(spec.get("referenceIds"), list)
                or any(not isinstance(ref, str) or not ID_PATTERN.fullmatch(ref) for ref in spec["referenceIds"])
                or not isinstance(registration, dict)
                or not finite_number(registration.get("rotationDegrees"))
                or registration != {"anchor": "companion" if binding["kind"] == "weapon" else "gear-mount",
                                    "rigPivot": {"x": 218, "y": 229},
                                    "longSideRigPx": 68 if binding["kind"] == "weapon" else 24,
                                    "rotationDegrees": 0, "status": "working-placement"}):
            raise ValueError(f"Invalid hunt-support identity or binding: {ident}")
        expected_src = f"/assets/hunt-support-v1/{source_id}.png"
        native = root / "public" / expected_src.lstrip("/")
        if (image.get("src") != expected_src or native.resolve() != root.resolve() / "public" / expected_src.lstrip("/")
                or not native.is_file() or native.is_symlink()
                or type(image.get("boundsAlphaThreshold")) is not int or image["boundsAlphaThreshold"] != 8
                or image.get("artStatus") not in ("generated-unvalidated", "existing-unvalidated")
                or image.get("canonicalFidelity") != "not-certified-1-to-1"
                or any(type(image.get(key)) is not int or image[key] <= 0 for key in ("width", "height", "bytes"))
                or not isinstance(image.get("sha256"), str) or not re.fullmatch(r"[a-f0-9]{64}", image["sha256"])
                or not isinstance(image.get("sourceUrls"), list)
                or any(not isinstance(url, str) or not url.startswith(("https://", "http://")) for url in image["sourceUrls"])
                or not isinstance(image.get("bounds"), dict)
                or set(image["bounds"]) != {"x", "y", "width", "height"}
                or any(type(value) is not int for value in image["bounds"].values())
                or not isinstance(image.get("pivot"), dict) or set(image["pivot"]) != {"x", "y"}
                or any(not finite_number(image["pivot"].get(key)) or not 0 <= image["pivot"][key] <= image[dimension]
                       for key, dimension in (("x", "width"), ("y", "height")))):
            raise ValueError(f"Invalid hunt-support source image or bounds contract: {ident}")
        data = native.read_bytes()
        if len(data) != image["bytes"] or hashlib.sha256(data).hexdigest() != image["sha256"]:
            raise ValueError(f"Hunt-support source byte integrity mismatch: {ident}")
        measured = png_alpha_summary(data, bounds_alpha_min=bindings["boundsAlphaMinimum"])
        if any(measured[key] != image[key] for key in ("width", "height", "bounds")):
            raise ValueError(f"Hunt-support source geometry mismatch: {ident}")
        asset = {"id": ident, "src": f"/assets/produced-arsenal/{ident}.png",
                 "width": image["width"], "height": image["height"], "bounds": image["bounds"],
                 "boundsAlphaMinimum": bindings["boundsAlphaMinimum"], "pivot": image["pivot"],
                 "pivotStatus": "measured-alpha-bounds-working-grip", "registration": registration,
                 "sha256": image["sha256"], "bytes": image["bytes"], "referenceIds": spec["referenceIds"],
                 "sourceUrls": image["sourceUrls"], "revisionOf": None,
                 "artStatus": "generated-unvalidated", "canonicalFidelity": "not-certified-1-to-1"}
        entry = {"id": ident, "label": spec["label"], "family": spec["family"], "character": spec["character"],
                 "binding": binding, "referenceIds": asset["referenceIds"], "sourceUrls": asset["sourceUrls"],
                 "defaultAssetId": ident, "visuals": [{"assetId": ident, "role": "main", "state": "default"}],
                 "grouping": bindings["grouping"], "note": spec["note"], "artStatus": "generated-unvalidated",
                 "canonicalFidelity": "not-certified-1-to-1", "balanceSource": "la-longue-chasse-game-design"}
        assets.append(asset)
        additions.append(entry)
    combined = {**result, "assets": [*result["assets"], *assets], "entries": [*result["entries"], *additions]}
    for field in ("assets", "entries"):
        unique_by(combined[field], "id", "hunt-support " + field + " across production sources")
    return retain_installed_arsenal_order(combined, root)


def include_phg_arsenal_v275(result, root=ROOT):
    """Merge the five inspected V275 PNGs without altering prior model identities.

    The additive production source owns its rows. The installed catalogue is used
    only for stable ordering and to fail closed when a sparse checkout loses it.
    """
    directory = root / "production/phg-mimicry-arsenal-20261209/art"
    path = directory / "compiled-arsenal.json"
    expected = {
        "alpha-sickle-phg": ("sword", "hand-grip"),
        "elder-sword-phg": ("sword", "hand-grip"),
        "city-wrist-launcher-phg": ("wrist-cannon", "wrist-cannon"),
        "oni-chain-whip-phg": ("whip", "wrist-gauntlet"),
        "feral-crossbolt-gun-phg": ("spear-gun", "hand-grip"),
    }
    if not path.is_file():
        installed_path = root / "app/game/data/producedArsenal.json"
        installed = json.loads(installed_path.read_text()) if installed_path.is_file() else {}
        if any(row.get("id") in expected for field in ("assets", "entries") for row in installed.get(field, [])):
            raise ValueError("Missing PHG V275 art production source")
        return result
    if path.is_symlink():
        raise ValueError("PHG V275 art source must be a regular file")
    payload = json.loads(path.read_text())
    if (not isinstance(payload, dict) or payload.get("schemaVersion") != 1
            or payload.get("lot") != "phg-arsenal-v275"
            or not isinstance(payload.get("assets"), list) or not isinstance(payload.get("entries"), list)):
        raise ValueError("Invalid PHG V275 art source")
    images = unique_by(payload["assets"], "id", "PHG V275 image")
    entries = unique_by(payload["entries"], "id", "PHG V275 model")
    if set(images) != set(expected) or set(entries) != set(expected):
        raise ValueError("PHG V275 source must retain its five exact identities")
    review = json.loads((directory / "generation-review.json").read_text())
    if (review.get("schemaVersion") != 1 or review.get("pixelEditsApplied") is not False
            or not isinstance(review.get("images"), list)):
        raise ValueError("Invalid PHG V275 generation receipt")
    receipts = unique_by(review["images"], "id", "PHG V275 generation receipt")
    if set(receipts) != set(expected):
        raise ValueError("Missing PHG V275 generation receipt")
    for ident, (family, anchor) in expected.items():
        asset, entry, receipt = images[ident], entries[ident], receipts[ident]
        if (asset.get("src") != f"/assets/produced-arsenal/{ident}.png"
                or asset.get("artStatus") != "generated-unvalidated"
                or asset.get("canonicalFidelity") != "not-certified-1-to-1"
                or entry.get("artStatus") != "generated-unvalidated"
                or entry.get("canonicalFidelity") != "not-certified-1-to-1"
                or entry.get("balanceSource") != "la-longue-chasse-game-design"
                or entry.get("binding") != {"kind": "weapon", "id": family}
                or entry.get("defaultAssetId") != ident
                or entry.get("visuals") != [{"assetId": ident, "role": "main", "state": "coiled" if family == "whip" else "default"}]):
            raise ValueError(f"Invalid PHG V275 identity or fidelity contract: {ident}")
        pivot, registration = asset.get("pivot"), asset.get("registration")
        rig_pivot = registration.get("rigPivot") if isinstance(registration, dict) else None
        if (not isinstance(pivot, dict) or not isinstance(registration, dict)
                or not isinstance(rig_pivot, dict) or any(not finite_number(rig_pivot.get(axis)) for axis in ("x", "y"))
                or registration.get("anchor") != anchor or registration.get("status") != "working-placement"
                or not finite_number(registration.get("longSideRigPx")) or registration["longSideRigPx"] <= 0
                or not finite_number(registration.get("rotationDegrees"))):
            raise ValueError(f"Invalid PHG V275 native attachment: {ident}")
        for point_name in ("pivot", "muzzle") if family in ("whip", "wrist-cannon", "spear-gun") else ("pivot",):
            point = asset.get(point_name)
            if (not isinstance(point, dict) or any(not finite_number(point.get(axis)) for axis in ("x", "y"))
                    or not 0 <= point["x"] < asset["width"] or not 0 <= point["y"] < asset["height"]):
                raise ValueError(f"Invalid PHG V275 {point_name}: {ident}")
        if (receipt.get("assetPath") != "public" + asset["src"]
                or receipt.get("dimensions") != [asset["width"], asset["height"]]
                or receipt.get("bytes") != asset.get("bytes") or receipt.get("sha256") != asset.get("sha256")
                or receipt.get("boundsAlphaMinimum") != 128 or receipt.get("alphaBounds") != asset.get("bounds")
                or receipt.get("byteIdenticalToGeneratedSource") is not True):
            raise ValueError(f"Stale PHG V275 generation receipt: {ident}")
    # This lot shares its directory with historical models. Verify its exact
    # bytes and alpha now; the final catalogue check owns complete coverage.
    verify_native_png_records(payload["assets"], root)
    combined = {**result}
    for field in ("assets", "entries"):
        previous = unique_by(result[field], "id", "historical PHG " + field)
        combined[field] = list(result[field])
        for record in payload[field]:
            if record["id"] in previous:
                if previous[record["id"]] != record:
                    raise ValueError(f"Divergent historical PHG {field}: {record['id']}")
            else:
                combined[field].append(record)
    return retain_installed_arsenal_order(combined, root)


def include_phg_visual_revisions_v280(result, root=ROOT):
    """Apply source revisions to V275 and earlier models, without new equipment IDs.

    Original files/rows remain historical assets. A revision only replaces
    its model's default visual; gameplay bindings and existing saved IDs stay
    owned by the original source. Receipts do not grant artistic certification.
    Missing sparse inputs fail closed.
    """
    directory = root / "production/phg-mimicry-arsenal-20261210/v280/art"
    path = directory / "compiled-revisions.json"
    if not path.is_file():
        installed_path = root / "app/game/data/producedArsenal.json"
        installed = json.loads(installed_path.read_text()) if installed_path.is_file() else {}
        if any(isinstance(row.get("id"), str) and row["id"].endswith("-v280") and row.get("revisionOf")
               for catalogue in (result, installed) for row in catalogue.get("assets", [])):
            raise ValueError("Missing PHG V280 visual revision source")
        return result
    review_path = directory / "generation-review.json"
    if path.is_symlink() or review_path.is_symlink():
        raise ValueError("PHG V280 revision sources must be regular files")
    payload, review = json.loads(path.read_text()), json.loads(review_path.read_text())
    if (not isinstance(payload, dict) or not isinstance(review, dict)
            or payload.get("schemaVersion") != 1 or payload.get("lot") != "phg-arsenal-v280-revisions"
            or not isinstance(payload.get("revisions"), list) or not payload["revisions"]
            or review.get("schemaVersion") != 1 or review.get("lot") != payload["lot"]
            or review.get("nativePixelEditsApplied") is not False
            or review.get("pixelEditsApplied") is not False or not isinstance(review.get("images"), list)):
        raise ValueError("Invalid PHG V280 visual revision source or receipt")
    revisions = unique_by(payload["revisions"], "modelId", "PHG V280 model revision")
    receipts = unique_by(review["images"], "id", "PHG V280 generation receipt")
    if set(receipts) != {row["asset"]["id"] for row in revisions.values()}:
        raise ValueError("PHG V280 revisions and generation receipts differ")
    assets_by_id = unique_by(result["assets"], "id", "pre-revision native image")
    entries_by_id = unique_by(result["entries"], "id", "pre-revision equipment")
    combined = {**result, "assets": list(result["assets"]), "entries": list(result["entries"])}
    for model_id, revision in revisions.items():
        base, asset = revision.get("baseEntry"), revision.get("asset")
        previous_id = revision.get("previousAssetId")
        if (not isinstance(base, dict) or not isinstance(asset, dict) or base.get("id") != model_id
                or not ID_PATTERN.fullmatch(model_id) or model_id not in entries_by_id
                or previous_id != base.get("defaultAssetId") or previous_id not in assets_by_id
                or asset.get("id") != model_id + "-v280" or asset.get("revisionOf") != previous_id
                or asset.get("id") == previous_id
                or asset.get("src") != f"/assets/produced-arsenal/{asset['id']}.png"
                or base.get("binding") != entries_by_id[model_id].get("binding")
                or asset.get("artStatus") != "generated-unvalidated"
                or asset.get("canonicalFidelity") != "not-certified-1-to-1"
                or not isinstance(revision.get("note"), str) or not revision["note"].strip()
                or not isinstance(revision.get("referenceIds"), list) or not revision["referenceIds"]
                or any(not isinstance(value, str) or not value for value in revision["referenceIds"])
                or not isinstance(revision.get("sourceUrls"), list) or not revision["sourceUrls"]
                or any(not isinstance(value, str) or not value.startswith("https://")
                       for value in revision["sourceUrls"])
                or asset.get("referenceIds") != revision["referenceIds"]
                or asset.get("sourceUrls") != revision["sourceUrls"]):
            raise ValueError(f"Invalid PHG V280 identity or provenance: {model_id}")
        binding = base.get("binding")
        pivot, registration = asset.get("pivot"), asset.get("registration")
        rig_pivot = registration.get("rigPivot") if isinstance(registration, dict) else None
        equipment = binding.get("id") if isinstance(binding, dict) else None
        anchors = ({"gear-mount"} if isinstance(binding, dict) and binding.get("kind") == "gear" else
                   {"plasma-caster": {"shoulder-cannon"}, "wristblades": {"wrist-blades"},
                    "wrist-cannon": {"wrist-cannon"}, "whip": {"hand-grip", "wrist-gauntlet"}}.get(equipment, {"hand-grip"}))
        if (not isinstance(binding, dict) or binding.get("kind") not in ("weapon", "gear")
                or not isinstance(pivot, dict) or set(pivot) != {"x", "y"}
                or any(not finite_number(pivot.get(axis)) or not finite_number(asset.get(dimension))
                       or not 0 <= pivot[axis] < asset[dimension] for axis, dimension in (("x", "width"), ("y", "height")))
                or not isinstance(registration, dict) or registration.get("anchor") not in anchors
                or registration.get("status") != "working-placement"
                or not isinstance(rig_pivot, dict) or set(rig_pivot) != {"x", "y"}
                or any(not finite_number(rig_pivot.get(axis)) for axis in ("x", "y"))
                or not -256 <= rig_pivot["x"] <= 512 or not -384 <= rig_pivot["y"] <= 768
                or not finite_number(registration.get("longSideRigPx")) or registration["longSideRigPx"] <= 0
                or not finite_number(registration.get("rotationDegrees"))
                or ("flipX" in registration and not isinstance(registration["flipX"], bool))
                or asset.get("boundsAlphaMinimum", 128) != 128):
            raise ValueError(f"Invalid PHG V280 native attachment: {model_id}")
        if equipment in ("rifle", "energy-rifle", "spear-gun", "wrist-cannon", "plasma-caster"):
            muzzle = asset.get("muzzle")
            if (not isinstance(muzzle, dict) or set(muzzle) != {"x", "y"}
                    or any(not finite_number(muzzle.get(axis)) or not 0 <= muzzle[axis] < asset[dimension]
                           for axis, dimension in (("x", "width"), ("y", "height")))):
                raise ValueError(f"Invalid PHG V280 native muzzle: {model_id}")
        if not any(view.get("assetId") == previous_id and view.get("role") == "main"
                   for view in base.get("visuals", [])):
            raise ValueError(f"PHG V280 revision lacks its original complete visual: {model_id}")
        updated = {**base, "defaultAssetId": asset["id"],
                   "visuals": [{**view, "assetId": asset["id"]} if view["assetId"] == previous_id else dict(view)
                               for view in base["visuals"]],
                   "referenceIds": revision["referenceIds"], "sourceUrls": revision["sourceUrls"],
                   "note": revision["note"], "artStatus": asset["artStatus"],
                   "canonicalFidelity": asset["canonicalFidelity"]}
        if entries_by_id[model_id] not in (base, updated):
            raise ValueError(f"Divergent PHG V280 base equipment: {model_id}")
        receipt = receipts[asset["id"]]
        if (receipt.get("assetPath") != "public" + asset["src"]
                or receipt.get("targetEntryId") != model_id
                or receipt.get("dimensions") != [asset.get("width"), asset.get("height")]
                or receipt.get("bytes") != asset.get("bytes") or receipt.get("sha256") != asset.get("sha256")
                or receipt.get("boundsAlphaMinimum") != 128 or receipt.get("alphaBounds") != asset.get("bounds")
                or receipt.get("pivot") != asset.get("pivot") or type(receipt.get("pivotAlpha")) is not int
                or (asset.get("muzzle") is not None and receipt.get("muzzle") != asset["muzzle"])
                or not 128 <= receipt["pivotAlpha"] <= 255 or receipt.get("byteIdenticalToGeneratedSource") is not True
                or receipt.get("humanArtReviewGranted") is not False
                or receipt.get("artStatus") != asset["artStatus"]
                or receipt.get("canonicalFidelity") != asset["canonicalFidelity"]
                or receipt.get("runtimeRecommendation") != {"useAsDefaultCompleteWeapon": True,
                    "preserveEquipmentId": model_id, "preserveHistoricalAsset": previous_id}):
            raise ValueError(f"Stale PHG V280 generation receipt: {model_id}")
        verify_native_png_records([asset], root, pivot_alphas={asset["id"]: receipt["pivotAlpha"]})
        if asset["id"] in assets_by_id:
            if assets_by_id[asset["id"]] != asset:
                raise ValueError(f"Divergent PHG V280 revised image: {asset['id']}")
        else:
            combined["assets"].append(asset)
        index = next(index for index, row in enumerate(combined["entries"]) if row["id"] == model_id)
        combined["entries"][index] = updated
    return retain_installed_arsenal_order(combined, root)


CITY_SHORT_MOUNT_V261_SOURCES = {
    "production/freeroam-continuation-v261/city-support/integration-records.json":
        "b5ada53e4f6c3e913601353d3274e1bd1fb3f2ef25889a03ab655ef4a907e614",
    "production/freeroam-continuation-v261/city-support/native-extraction.json":
        "dbf0220c1f31b137ea429e0c4c21bb879b2fcb25ff6ba20978b8718632ae5baa",
}


def include_city_short_mount_v261(result, root=ROOT):
    """Retain the inspected City study from its original extraction records.

    The installed catalogue only controls ordering. The immutable extraction
    measures alpha >= 24, unlike the default alpha >= 128 used by older lots;
    this explicit metadata preserves its existing native bounds and pixels.
    """
    sources = []
    for relative, expected in CITY_SHORT_MOUNT_V261_SOURCES.items():
        data = accessory_source_file(root, relative, "production", "City V261 pinned source").read_bytes()
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError("City V261 source pin mismatch: " + relative)
        sources.append(json.loads(data))
    records, extraction = sources
    ident = "city-neca-short-mount-study-v261"
    if (set(records) != {"asset", "entry", "kit"} or extraction.get("version") != 261
            or extraction.get("operation") != "native-rectangle-extraction-no-resampling-no-alpha-change"
            or extraction.get("master") != records["asset"] or extraction.get("kit") != records["kit"]
            or any(records[key].get("id") != ident for key in ("asset", "entry", "kit"))):
        raise ValueError("Invalid City V261 extraction identity")
    asset = {**records["asset"], "boundsAlphaMinimum": 24}
    verify_native_png_records([asset], root)
    combined = {**result, "assets": [*result["assets"], asset],
                "entries": [*result["entries"], records["entry"]]}
    for field in ("assets", "entries"):
        unique_by(combined[field], "id", "City V261 " + field)
    return retain_installed_arsenal_order(combined, root)


def include_caster_muzzle_registration_v2(result, root=ROOT):
    """Apply inspected source-pixel mouth positions after immutable catalogues.

    The historical catalogue retained by the modular extractor stays byte
    identical. This additive source owns only mouth positions still missing on main;
    it cannot change an image, pivot, weapon identity or artistic status.
    """
    path = root / "production/plasmacaster-v2/muzzle-registration.json"
    if not path.is_file():
        return result
    source = json.loads(path.read_text())
    if (not isinstance(source, dict) or source.get("schemaVersion") != 1
            or not isinstance(source.get("muzzles"), list)):
        raise ValueError("Invalid caster muzzle registration")
    records = unique_by(source["muzzles"], "assetId", "caster muzzle registration")
    assets = unique_by(result["assets"], "id", "caster source image")
    eligible = {visual["assetId"] for entry in result["entries"]
                if entry["binding"] == {"kind": "weapon", "id": "plasma-caster"}
                for visual in entry["visuals"] if visual["role"] in ("main", "alternate")}
    replacements = {}
    for ident, record in records.items():
        asset, muzzle = assets.get(ident), record.get("muzzle")
        if (not asset or ident not in eligible or record.get("sourceSha256") != asset["sha256"]
                or record.get("sourceDimensions") != [asset["width"], asset["height"]]):
            raise ValueError("Caster muzzle source identity differs: " + ident)
        if (not isinstance(muzzle, dict) or any(not finite_number(muzzle.get(key))
                or not 0 <= muzzle[key] < asset[dimension] for key, dimension in (("x", "width"), ("y", "height")))
                or asset.get("muzzle") not in (None, muzzle)):
            raise ValueError("Invalid or conflicting caster muzzle: " + ident)
        replacements[ident] = {**asset, "muzzle": muzzle}
    return {**result, "assets": [replacements.get(asset["id"], asset) for asset in result["assets"]]}


def build_runtime_catalogue(inventory, assets, root=ROOT):
    variants = include_user_variant_arsenal(build(inventory, assets), root)
    models = include_explicit_view_models_v251(variants, root)
    return include_caster_muzzle_registration_v2(include_city_short_mount_v261(include_muzzle_calibration_v258(
        include_phg_visual_revisions_v280(include_phg_arsenal_v275(
            include_hunt_support_arsenal(include_modular_weapon_arsenal(models, root), root), root), root), root), root), root)


def include_muzzle_calibration_v258(result, root=ROOT):
    """One measured mouth, without replacing an image or its historical mount."""
    spec = json.loads((root / "app/game/data/hunterMuzzleFlashV258.json").read_text())
    records = [item for item in result["assets"] if item["id"] == spec["barrel"]["assetId"]]
    if len(records) != 1 or records[0]["sha256"] != spec["barrel"]["sha256"]:
        raise ValueError("Missing or substituted Jungle muzzle source V258")
    image = records[0]
    muzzle = spec["barrel"]["muzzle"]
    if any(not isinstance(muzzle.get(k), (int, float)) or not math.isfinite(muzzle[k]) or
           not 0 <= muzzle[k] < image[dimension] for k, dimension in (("x", "width"), ("y", "height"))):
        raise ValueError("Invalid Jungle muzzle point V258")
    if image.get("muzzle") not in (None, muzzle):
        raise ValueError("Conflicting Jungle muzzle point V258")
    return {**result, "assets": [{**item, "muzzle": muzzle} if item["id"] == image["id"] else item
                                for item in result["assets"]]}


def hunt_support_receipt(result):
    """Retain the V4 handoff as a generated receipt, never a second injection."""
    identities = ("clan-wing-scout-original", "wolf-trace-syringe", "wolf-cleaner")
    receipt = {"schemaVersion": 1, "lot": "hunt-support-v1",
               "sourceManifest": "app/game/data/huntSupportArtV1.json",
               "sourceBindings": "production/hunt-support-v1/arsenal-bindings.json",
               "sourceNote": "Generated from the native image receipt and shared bindings. Support bounds retain alpha > 8 (minimum 9); historical arsenal bounds retain minimum 128. Native PNG bytes, pivots and registration remain unchanged."}
    for field in ("assets", "entries"):
        records = unique_by([row for row in result[field] if row["id"] in identities], "id", "generated support " + field)
        if set(records) != set(identities):
            raise ValueError("Generated support receipt must contain all three identities")
        receipt[field] = [records[ident] for ident in identities]
    return receipt


def verify_hunt_support_receipt(result, path):
    expected = json.dumps(hunt_support_receipt(result), ensure_ascii=False, indent=2) + "\n"
    if not path.is_file() or path.read_text() != expected:
        raise ValueError("Hunt-support receipt is stale; run scripts/build-produced-arsenal-manifest.py")
    return {"verifiedHuntSupportRecords": 3}


def png_alpha_summary(data, include_legacy_stats=False, bounds_alpha_min=128, sample_point=None):
    """Read native non-interlaced RGBA8 alpha with stdlib only. No PNG is rewritten."""
    if type(bounds_alpha_min) is not int or not 1 <= bounds_alpha_min <= 255:
        raise ValueError("Invalid native bounds alpha minimum")
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("Invalid PNG signature")
    position, compressed, header = 8, bytearray(), None
    while position + 12 <= len(data):
        length = struct.unpack_from(">I", data, position)[0]
        kind = data[position + 4:position + 8]
        payload = data[position + 8:position + 8 + length]
        if position + length + 12 > len(data):
            raise ValueError("Truncated PNG chunk")
        crc = struct.unpack_from(">I", data, position + length + 8)[0]
        if zlib.crc32(kind + payload) & 0xFFFFFFFF != crc:
            raise ValueError("Invalid PNG chunk checksum")
        if kind == b"IHDR":
            header = struct.unpack(">IIBBBBB", payload)
        elif kind == b"IDAT":
            compressed.extend(payload)
        elif kind == b"IEND":
            break
        position += length + 12
    if not header:
        raise ValueError("Missing PNG header")
    width, height, depth, colour, compression, filtering, interlace = header
    if not (0 < width <= 8192 and 0 < height <= 8192) or (depth, colour, compression, filtering, interlace) != (8, 6, 0, 0, 0):
        raise ValueError("Expected a non-interlaced RGBA8 PNG")
    sampled_alpha = None
    if sample_point is not None:
        if (not isinstance(sample_point, dict) or any(not finite_number(sample_point.get(axis))
                or not 0 <= sample_point[axis] < bound for axis, bound in (("x", width), ("y", height)))):
            raise ValueError("Invalid native alpha sample point")
        sample_x, sample_y = math.floor(sample_point["x"]), math.floor(sample_point["y"])
    raw = zlib.decompress(compressed)
    stride = width * 4 + 1
    if len(raw) != stride * height:
        raise ValueError("Unexpected PNG scanline length")
    previous = bytearray(width)
    minimum, maximum, visible = 255, 0, 0
    positive_pixels, transparent_pixels = 0, 0
    positive_left, positive_top, positive_right, positive_bottom = width, height, 0, 0
    left, top, right, bottom = width, height, 0, 0
    for y in range(height):
        row = raw[y * stride:(y + 1) * stride]
        filter_kind = row[0]
        alpha = bytearray(row[4::4])
        if filter_kind == 1:
            for x in range(1, width):
                alpha[x] = (alpha[x] + alpha[x - 1]) & 255
        elif filter_kind == 2:
            alpha = bytearray((value + above) & 255 for value, above in zip(alpha, previous))
        elif filter_kind in (3, 4):
            for x in range(width):
                a, b, c = (alpha[x - 1] if x else 0), previous[x], (previous[x - 1] if x else 0)
                if filter_kind == 3:
                    predictor = (a + b) // 2
                else:
                    p = a + b - c
                    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                    predictor = a if pa <= pb and pa <= pc else b if pb <= pc else c
                alpha[x] = (alpha[x] + predictor) & 255
        elif filter_kind != 0:
            raise ValueError("Invalid PNG scanline filter")
        if sample_point is not None and y == sample_y:
            sampled_alpha = alpha[sample_x]
        minimum, maximum = min(minimum, min(alpha)), max(maximum, max(alpha))
        occupied = [x for x, value in enumerate(alpha) if value >= bounds_alpha_min]
        if occupied:
            left, right, top, bottom = min(left, occupied[0]), max(right, occupied[-1] + 1), min(top, y), y + 1
        visible += len(occupied) if bounds_alpha_min == 128 else sum(value >= 128 for value in alpha)
        if include_legacy_stats:
            positive = [x for x, value in enumerate(alpha) if value > 0]
            positive_pixels += len(positive)
            transparent_pixels += width - len(positive)
            if positive:
                positive_left, positive_right = min(positive_left, positive[0]), max(positive_right, positive[-1] + 1)
                positive_top, positive_bottom = min(positive_top, y), y + 1
        previous = alpha
    if minimum != 0 or maximum < 128:
        raise ValueError("PNG must contain both a transparent background and visible pixels")
    if right <= left or bottom <= top:
        raise ValueError("PNG has no pixels at the declared bounds alpha minimum")
    result = {"width": width, "height": height, "alpha128Pixels": visible,
              "bounds": {"x": left, "y": top, "width": right - left, "height": bottom - top}}
    if include_legacy_stats:
        result.update(visiblePixels=positive_pixels, transparentPixels=transparent_pixels,
                      alphaPositiveBounds=[positive_left, positive_top, positive_right, positive_bottom])
    if sample_point is not None:
        result["sampledAlpha"] = sampled_alpha
    return result


SUPPLEMENTAL_ARSENAL_V1 = "app/game/data/spidermanSkinnerArsenalV1.json"
SUPPLEMENTAL_ARSENAL_V1_SHA256 = "6bc13034ba3596278080c0f17cc0038d28ec72ad35d635610407d3e61ca18032"


def verify_supplemental_arsenal_v1(root=ROOT):
    """Verify the separate published atlas catalogue without merging its identities.

    These drawings have declared source windows, so their bounds describe a
    selected cell rather than the alpha rectangle of the entire PNG. Verify
    pinned catalogue bytes, complete native PNG bytes, dimensions and window
    containment; do not reinterpret a neighbouring cell as part of the weapon.
    """
    data = accessory_source_file(root, SUPPLEMENTAL_ARSENAL_V1, "app/game/data", "supplemental arsenal").read_bytes()
    if hashlib.sha256(data).hexdigest() != SUPPLEMENTAL_ARSENAL_V1_SHA256:
        raise ValueError("Supplemental arsenal source pin mismatch")
    source = json.loads(data)
    if (source.get("schemaVersion") != 1 or source.get("sourcePixelsEdited") is not False
            or len(source.get("assets", [])) != 9 or len(source.get("entries", [])) != 6):
        raise ValueError("Invalid supplemental arsenal source")
    assets = unique_by(source["assets"], "id", "supplemental arsenal asset")
    entries = unique_by(source["entries"], "id", "supplemental arsenal model")
    if {v["assetId"] for e in entries.values() for v in e["visuals"]} != set(assets):
        raise ValueError("Supplemental arsenal has an unbound or missing native view")
    total_bytes = 0
    for asset in assets.values():
        ident, rect, bounds = asset["id"], asset["sourceRect"], asset["bounds"]
        if (not ID_PATTERN.fullmatch(ident) or asset["src"] != f"/assets/produced-arsenal/{ident}.png"
                or asset["artStatus"] != "generated-unvalidated"
                or asset["canonicalFidelity"] != "not-certified-1-to-1"
                or set(rect) != {"x", "y", "width", "height", "imageWidth", "imageHeight"}
                or any(type(value) is not int for value in rect.values())
                or rect["imageWidth"] != asset["width"] or rect["imageHeight"] != asset["height"]
                or min(rect["x"], rect["y"]) < 0 or min(rect["width"], rect["height"]) <= 0
                or rect["x"] + rect["width"] > asset["width"] or rect["y"] + rect["height"] > asset["height"]
                or bounds["x"] < rect["x"] or bounds["y"] < rect["y"]
                or bounds["x"] + bounds["width"] > rect["x"] + rect["width"]
                or bounds["y"] + bounds["height"] > rect["y"] + rect["height"]):
            raise ValueError("Invalid supplemental arsenal source window: " + ident)
        native = accessory_source_file(root, "public" + asset["src"], "public/assets/produced-arsenal",
                                       "supplemental native PNG").read_bytes()
        if len(native) != asset["bytes"] or hashlib.sha256(native).hexdigest() != asset["sha256"]:
            raise ValueError("Supplemental native byte integrity mismatch: " + ident)
        measured = png_alpha_summary(native)
        if measured["width"] != asset["width"] or measured["height"] != asset["height"]:
            raise ValueError("Supplemental native dimensions mismatch: " + ident)
        total_bytes += len(native)
    return source, {"verifiedSupplementalPngFiles": len(assets), "supplementalNativeBytes": total_bytes,
                    "supplementalModels": len(entries)}


def verify_native_files(result, root=ROOT):
    directory = root / "public/assets/produced-arsenal"
    supplemental, supplemental_report = verify_supplemental_arsenal_v1(root)
    for field in ("assets", "entries"):
        unique_by([*result[field], *supplemental[field]], "id", "composed arsenal " + field)
    declared = {asset["id"] + ".png" for asset in [*result["assets"], *supplemental["assets"]]}
    present = {path.relative_to(directory).as_posix() for path in directory.rglob("*")
               if path.is_file() and path.suffix.lower() == ".png"}
    if present != declared:
        missing, extra = sorted(declared - present), sorted(present - declared)
        raise ValueError(f"PNG coverage mismatch; missing={missing}; unregistered={extra}")
    return {**verify_native_png_records(result["assets"], root), **supplemental_report,
            "completeNativePngFiles": len(declared)}


def verify_native_png_records(assets, root=ROOT, pivot_alphas=None):
    """Verify native bytes and geometry of declared rows before or after merging."""
    total_bytes = 0
    for asset in assets:
        path = root / "public" / asset["src"].lstrip("/")
        if path.is_symlink():
            raise ValueError(f"Native PNG must be a regular file, not a symlink: {asset['id']}")
        data = path.read_bytes()
        if len(data) != asset["bytes"] or hashlib.sha256(data).hexdigest() != asset["sha256"]:
            raise ValueError(f"Native byte integrity mismatch for {asset['id']}")
        expected_alpha = pivot_alphas.get(asset["id"]) if pivot_alphas is not None else None
        summary = png_alpha_summary(data, bounds_alpha_min=asset.get("boundsAlphaMinimum", 128),
                                    sample_point=asset.get("pivot") if expected_alpha is not None else None)
        for key in ("width", "height", "bounds"):
            if summary[key] != asset[key]:
                raise ValueError(f"Native {key} mismatch for {asset['id']}")
        if expected_alpha is not None and summary.get("sampledAlpha") != expected_alpha:
            raise ValueError(f"Native pivot alpha mismatch for {asset['id']}")
        total_bytes += len(data)
    return {"verifiedPngFiles": len(assets), "nativeBytes": total_bytes}


def verify_generation_handoffs(result, root=ROOT):
    """Retained production handoffs must reach the actual equipment catalogue.

    Review files are repository-owned. Only their public asset paths are used;
    optional historical scratch paths in provenance never participate in a check.
    Failed or discarded attempts belong in each review's exclusions, not images.
    """
    reviews = sorted((root / "production/produced-arsenal").glob("lot*-generated-review.json"))
    if not reviews:
        raise ValueError("Missing retained generation handoffs in production/produced-arsenal")
    assets = {asset["id"]: asset for asset in result["assets"]}
    entries = {entry["id"]: entry for entry in result["entries"]}
    retained = set()
    for path in reviews:
        review = json.loads(path.read_text())
        if not isinstance(review, dict) or review.get("schemaVersion") != 1 or not isinstance(review.get("images"), list):
            raise ValueError(f"Invalid generation handoff: {path.name}")
        for image in review["images"]:
            if not isinstance(image, dict) or not isinstance(image.get("id"), str):
                raise ValueError(f"Invalid retained image in {path.name}")
            asset_id = image["id"]
            asset = assets.get(asset_id)
            entry = entries.get(image.get("targetEntryId"))
            if not asset or not entry:
                raise ValueError(f"Retained generation is absent from arsenal: {asset_id} ({path.name})")
            expected_path = f"public/assets/produced-arsenal/{asset_id}.png"
            if image.get("assetPath") != expected_path:
                raise ValueError(f"Invalid retained generation path: {asset_id}")
            if (image.get("sha256") != asset["sha256"] or image.get("bytes") != asset["bytes"]
                    or image.get("dimensions") != [asset["width"], asset["height"]]):
                raise ValueError(f"Retained generation metadata differs from native asset: {asset_id}")
            visual = next((view for view in entry["visuals"] if view["assetId"] == asset_id), None)
            if not visual:
                raise ValueError(f"Retained generation is not linked to its equipment: {asset_id}")
            recommendation = image.get("runtimeRecommendation", {})
            if not isinstance(recommendation, dict):
                raise ValueError(f"Invalid runtime recommendation for {asset_id}")
            if recommendation.get("useAsDefaultCompleteWeapon") is False:
                if entry["defaultAssetId"] == asset_id or visual["role"] in ("main", "paired"):
                    raise ValueError(f"Incomplete component cannot replace the complete weapon: {asset_id}")
            retained.add(asset_id)
    return {"generationReviewFiles": len(reviews), "retainedGenerationImagesVerified": len(retained)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inventory", type=Path, default=SOURCE_DIRECTORY / "inventory.json")
    parser.add_argument("--assets", type=Path, default=SOURCE_DIRECTORY / "native-assets.json")
    parser.add_argument("--out", type=Path, default=ROOT / "app/game/data/producedArsenal.json")
    parser.add_argument("--support-receipt", type=Path, default=ROOT / "production/hunt-support-v1/compiled-arsenal.json",
                        help="Generated support handoff to write or verify alongside the catalogue")
    parser.add_argument("--check", action="store_true", help="Verify catalogue freshness and every native PNG, without writing")
    args = parser.parse_args()
    try:
        result = build_runtime_catalogue(json.loads(args.inventory.read_text()), json.loads(args.assets.read_text()))
        encoded = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
        if args.check:
            if not args.out.exists() or args.out.read_text() != encoded:
                raise ValueError("Runtime catalogue is stale; run scripts/build-produced-arsenal-manifest.py")
            verification = {**verify_hunt_support_receipt(result, args.support_receipt),
                            **verify_native_files(result), **verify_generation_handoffs(result)}
        else:
            support_encoded = json.dumps(hunt_support_receipt(result), ensure_ascii=False, indent=2) + "\n"
            args.support_receipt.parent.mkdir(parents=True, exist_ok=True)
            args.support_receipt.write_text(support_encoded)
            args.out.parent.mkdir(parents=True, exist_ok=True)
            args.out.write_text(encoded)
            verification = {}
        bound_ids = {visual["assetId"] for entry in result["entries"] for visual in entry["visuals"]}
        print(json.dumps({"entries": len(result["entries"]), "assets": len(result["assets"]),
                          "boundVisuals": len(bound_ids), "auxiliaryAssets": len(result["assets"]) - len(bound_ids),
                          "checked": args.check, **verification, "output": str(args.out)}))
    except (ValueError, KeyError, TypeError, OSError, zlib.error, struct.error) as error:
        print(f"Produced arsenal: {error}", file=sys.stderr)
        sys.exit(1)
