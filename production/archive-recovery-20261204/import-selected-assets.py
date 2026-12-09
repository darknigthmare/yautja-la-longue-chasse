#!/usr/bin/env python3
"""Import only selected original PNGs from the two latest delivered archives.

No script from an archive is executed. Existing different bytes are never replaced.
The runtime library exposes these files as studies, without granting/equipping them.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import struct
import zipfile

DATE = "2026-12-04"
PUBLIC = "game/imports/archive-recovery-20261204"
EXPECTED_ARCHIVES = {
    "YAUTJA_CUSTOMISATION_LOT07_20261204.zip": "customisation-lot07",
    "YAUTJA_HOMEWORLD_233_SPRITES_20261103.zip": "homeworld-batch50",
}
CUSTOMISATION_ARCHIVE_SHA256 = "fa12248bf8d36baf07c056ee1d64f3f77908a98bfbc67b88a833d65977d032eb"
# Keep the first published URL and filter identity; the label and provenance
# describe the selected cumulative delivery, not this stable storage namespace.
CUSTOMISATION_STORAGE = "customisation-lot05"
CUSTOMISATION_PACK_ID = "archive-customisation-lot05-20261204"
FAMILY_LABELS = {
    "stone-heart": "Stone Heart", "emissary1": "Emissary #1", "emissary2": "Emissary #2",
    "warrior": "Warrior", "boar": "Boar", "fugitive-lab-escape": "Fugitive Lab Escape",
    "lasershot": "Lasershot", "shaman": "Shaman", "snake": "Snake", "sinestro": "Sinestro",
    "kwei": "Kwei", "dek": "Dek",
}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def write_json(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def safe_relative(value: str) -> str:
    path = PurePosixPath(value)
    if path.is_absolute() or ".." in path.parts or "\\" in value:
        raise ValueError(f"Unsafe archive member: {value}")
    return str(path)


def preserve_png(repo: Path, archive: zipfile.ZipFile, member: str, relative: str, expected: str) -> dict:
    data = archive.read(safe_relative(member))
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise ValueError(f"Not a PNG: {member}")
    digest = sha256(data)
    if digest != expected:
        raise ValueError(f"Checksum mismatch: {member}")
    width, height = struct.unpack(">II", data[16:24])
    target = repo / "public" / PUBLIC / safe_relative(relative)
    if target.exists() and target.read_bytes() != data:
        raise ValueError(f"Refusing to overwrite different bytes: {target}")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return {"src": "/" + PUBLIC + "/" + relative, "bytes": len(data), "width": width,
            "height": height, "sha256": digest,
            "gitBlob": hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()}


def clean_metadata(value):
    if isinstance(value, dict):
        return {key: clean_metadata(item) for key, item in value.items()
                if key not in {"source_path", "generatedSourcePath", "reference_local_images"}
                and not (isinstance(item, str) and item.startswith(("/workspace/", "/mnt/")))}
    if isinstance(value, list):
        return [clean_metadata(item) for item in value]
    if isinstance(value, str) and value.startswith(("/workspace/", "/mnt/")):
        return Path(value).name
    return value


def base_entry(asset_id, label, pack_id, pack_label, group_id, group_label, kind, pixels, archive_name, member):
    return {
        "id": "archive-20261204:" + asset_id,
        "identityId": "archive-20261204:" + asset_id,
        "label": label, "packId": pack_id, "packLabel": pack_label,
        "version": DATE, "priority": 216, "preferredVersion": True,
        "kind": kind, "groupId": group_id, "groupLabel": group_label,
        "role": "", "roleLabel": "Étude visuelle", "lifeStage": "",
        "regionId": "", "morphotypeId": "", "masked": "",
        **{key: pixels[key] for key in ["src", "bytes", "width", "height", "sha256"]},
        "sourceArchive": archive_name, "insideArchive": None, "sourcePath": member,
        "sourceStatus": "selected-original-study", "producerStatus": "generated-unvalidated",
        "pose": "Source native statique", "motionStatus": "single-pose-static",
        "canonicalFidelity": "not-certified-1-to-1", "sourceNote": "",
        "supersedesIdentityId": "", "supersededByIdentityId": "",
        "bodyComposition": "reference-image", "rigReady": False,
        "animationReady": False, "humanArtValidated": False,
        "runtimeUse": "source-library-review", "selectionPolicy": "latest-selected-only",
    }


def check_customisation_selection(source, archive):
    """Use explicit working choices, including an older version if preferred."""
    assets = source["assets"]
    selected = [asset for asset in assets if asset["hidden_by_default"] is False]
    if len(assets) != 114 or len(selected) != 88:
        raise ValueError("The pinned lot 07 must contain 114 PNGs and select 88 components/states")
    if len({asset["id"] for asset in assets}) != len(assets):
        raise ValueError("Duplicate customisation asset ID")
    components = {asset["component_or_state_id"] for asset in assets}
    chosen = {asset["component_or_state_id"]: asset["id"] for asset in selected}
    if len(chosen) != len(selected) or set(chosen) != components:
        raise ValueError("Each component/state must have exactly one selected source")
    asset_ids = {asset["id"] for asset in assets}
    for asset in assets:
        if not isinstance(asset["hidden_by_default"], bool):
            raise ValueError("Missing explicit visibility decision")
        if asset.get("revision_of") and asset["revision_of"] not in asset_ids:
            raise ValueError("Revision parent missing from the cumulative archive")
        preferred = asset.get("effective_preferred_working_version_id")
        if preferred and chosen[asset["component_or_state_id"]] != preferred:
            raise ValueError("Explicit preferred working version disagrees with selection")
        if sha256(archive.read(safe_relative(asset["file"]))) != asset["sha256"]:
            raise ValueError("Customisation archive PNG does not match its manifest")
    for choice in source["working_version_selections"]:
        if chosen[choice["component_or_state_id"]] != choice["preferred_working_version_id"]:
            raise ValueError("Working selection table disagrees with selected PNGs")
    return selected


def run(archives_dir: Path, repo: Path, only_customisation: bool = False):
    packs, entries, receipts = [], [], []
    for archive_name, category in EXPECTED_ARCHIVES.items():
        is_customisation = category.startswith("customisation-")
        if only_customisation and not is_customisation:
            continue
        archive_path = archives_dir / archive_name
        with archive_path.open("rb") as archive_file:
            archive_hash = hashlib.file_digest(archive_file, "sha256").hexdigest()
        if is_customisation and archive_hash != CUSTOMISATION_ARCHIVE_SHA256:
            raise ValueError("Customisation archive is not the verified complete lot 07 delivery")
        storage_category = CUSTOMISATION_STORAGE if is_customisation else category
        pack_id = CUSTOMISATION_PACK_ID if is_customisation else "archive-" + category + "-20261204"
        pack_label = ("Customisation · sélection lot 07" if is_customisation
                      else "Homeworld · marché, montures et chenils")
        selected_records, excluded_records, pack_entries = [], [], []
        with zipfile.ZipFile(archive_path) as archive:
            if is_customisation:
                source = json.loads(archive.read("delivery_manifest.json"))
                selected = check_customisation_selection(source, archive)
                for asset in source["assets"]:
                    if asset["hidden_by_default"]:
                        excluded_records.append({"id": asset["id"], "file": asset["file"],
                            "sha256": asset["sha256"], "reason": "superseded-or-unselected-working-version",
                            "preferred": asset.get("effective_preferred_working_version_id"),
                            "selectionNote": asset.get("effective_version_selection_fr", "")})
                stale_files = [item["file"] for item in excluded_records
                    if (repo / "public" / PUBLIC / storage_category / Path(item["file"]).name).exists()]
                if stale_files:
                    raise ValueError("Obsolete public working copies need review before import: " + ", ".join(stale_files))
                for asset in selected:
                    member = asset["file"]
                    pixels = preserve_png(repo, archive, member, storage_category + "/" + Path(member).name, asset["sha256"])
                    review = asset.get("art_review")
                    review_text = review.get("summary_fr", "") if isinstance(review, dict) else review
                    entry = base_entry(asset["id"], asset["label_fr"], pack_id, pack_label,
                        "customisation-" + asset["family"], FAMILY_LABELS.get(asset["family"], asset["family_label_fr"]),
                        "equipment" if asset["asset_kind"] == "equipment" else "reference",
                        pixels, archive_name, member)
                    entry.update({"identityId": "archive-20261204:" + asset["component_or_state_id"],
                        "roleLabel": "Étude de corps équipée" if asset["asset_kind"] == "body" else "Pièce de customisation",
                        "producerStatus": asset["status"],
                        "sourceNote": (asset.get("effective_version_selection_fr") or review_text or "Version de travail retenue dans le dernier lot.") + " Ajustement au rig non validé.",
                        "sourceLimits": ["Étude générée sélectionnée ; fidélité 1:1 et ajustement au rig non certifiés.",
                            "Cette source reste consultable pour revue ; elle ne remplace ni un corps animé ni une pièce équipée."],
                        "nativeNature": "costumed-reference-study" if asset["asset_kind"] == "body" else "independent-equipment-study",
                    })
                    pack_entries.append(entry)
                    selected_records.append({"source": clean_metadata(asset), "installed": pixels})
                source_details = {"sourceSnapshotCommit": source["source_snapshot_commit"],
                    "workingVersionSelections": source["working_version_selections"],
                    "bodyArchetypes": source["body_archetypes"],
                    "sourceSummary": source["summary"],
                    "sourceSelectionRule": source["working_version_selection_policy"],
                    "sourcePreparedAt": source["prepared_at"],
                    "sourceArchiveMembers": len(archive.infolist()),
                    "archivePngHashesVerified": len(source["assets"]),
                    "compatibility": {"stablePackId": pack_id, "stablePublicDirectory": storage_category,
                        "note": "The lot 05 storage/filter identity is retained; current labels and selected sources describe cumulative lot 07.",
                        "previousReceiptPreserved": "production/archive-recovery-20261204/customisation-lot05.json",
                        "supersededPublicCopiesNotShipped": [{
                            "id": "feral-hand-pose-a-neca", "sha256": "259b0e3db103c359a779134251947228a056af72df23e0189315477d3cc01508",
                            "previousSrc": "/" + PUBLIC + "/" + CUSTOMISATION_STORAGE + "/feral-hand-pose-a-neca.png",
                            "replacedBy": "feral-hand-pose-a-neca-r3",
                            "reason": "Uncommitted lot 05 working copy has no live runtime reference and is omitted from the final import; original bytes remain in the cumulative source archive and historical receipt."}]}}
            else:
                prefix = "YAUTJA_HOMEWORLD_233_SPRITES_20261103/"
                source = json.loads(archive.read(prefix + "production/homeworld-batch50-20261103/manifest.json"))
                selected = source["assets"]
                if len(selected) != 150:
                    raise ValueError("The Homeworld continuation must contain 150 selected sources")
                selected_paths = {prefix + asset["path"] for asset in selected}
                previous = json.loads(archive.read(prefix + "production/homeworld-sectors-20261103/manifest.json"))
                previous_paths = {prefix + asset["path"] for asset in previous["assets"]}
                for member in archive.namelist():
                    if member.lower().endswith(".png") and member not in selected_paths:
                        excluded_records.append({"file": member,
                            "reason": "previous-pack-already-present" if member in previous_paths else "unselected-attempt-or-historical-reference"})
                labels = {"market": "Homeworld · Marché", "mounts": "Homeworld · Montures", "kennels": "Homeworld · Chenils"}
                for asset in selected:
                    member = prefix + asset["path"]
                    pixels = preserve_png(repo, archive, member, category + "/" + asset["area"] + "/" + Path(member).name, asset["sha256"])
                    entry = base_entry(asset["id"], asset["label"], pack_id, pack_label,
                        "homeworld-" + asset["area"], labels[asset["area"]], "decor", pixels, archive_name, member)
                    entry.update({"roleLabel": asset["kind"], "sourceNote": asset["purpose"],
                        "sourceLimits": ["Adaptation originale du jeu ; caméra et dimensions physiques proposées par le producteur.",
                            "Décor indépendant disponible pour revue ; placement, collision et circulation dans la scène restent à valider."],
                        "nativeNature": "independent-homeworld-decor-study", "producerStatus": asset["generationStatus"],
                    })
                    pack_entries.append(entry)
                    selected_records.append({"source": clean_metadata(asset), "installed": pixels})
                source_details = {"baselineCommit": source["baselineCommit"], "cameraTarget": source["cameraTarget"],
                    "units": source["units"], "sources": source["sources"], "limits": source["limits"],
                    "previousSourceCount": 83, "previousSourcesAlreadyPresent": True}
            receipt = {"schemaVersion": 1, "date": DATE, "archive": archive_name,
                "archiveSha256": archive_hash, "packId": pack_id, "selection": "latest-selected-only",
                "importedPngFiles": len(pack_entries), "importedBytes": sum(asset["bytes"] for asset in pack_entries),
                "pixelEditsApplied": False, "rigIntegrated": False, "humanArtValidated": False,
                "runtimeUse": "source-library-review", "selected": selected_records,
                "excluded": excluded_records, **source_details}
            write_json(repo / "production/archive-recovery-20261204" / (category + ".json"), receipt)
            write_json(repo / "art-source/archive-recovery-20261204" / category / "provenance.json", {
                "archive": archive_name, "archiveSha256": archive_hash,
                "manifest": "production/archive-recovery-20261204/" + category + ".json",
                "nativePngRoot": "public/" + PUBLIC + "/" + storage_category,
                "selected": [{"id": asset["id"], "src": asset["src"], "sha256": asset["sha256"]} for asset in pack_entries],
                "excluded": excluded_records, "originalBytesPreserved": True,
                "artStatus": "source-study-not-human-validated", "rigReady": False,
            })
            packs.append({"id": pack_id, "label": pack_label, "version": DATE, "priority": 216,
                "archive": archive_name, "insideArchive": None, "sha256": archive_hash,
                "pngEntriesImported": len(pack_entries), "recordEntries": len(selected_records),
                "status": "source-library-review"})
            entries.extend(pack_entries)
            receipts.append({key: receipt[key] for key in ["archive", "archiveSha256", "importedPngFiles", "importedBytes"]})
    runtime_path = repo / "app/game/data/archiveRecoveredSprites20261204.json"
    if only_customisation:
        previous = json.loads(runtime_path.read_text(encoding="utf-8"))
        packs.extend(pack for pack in previous["packs"] if pack["id"] != CUSTOMISATION_PACK_ID)
        entries.extend(asset for asset in previous["assets"] if asset["packId"] != CUSTOMISATION_PACK_ID)
    if len({asset["id"] for asset in entries}) != len(entries) or len({asset["sha256"] for asset in entries}) != len(entries):
        raise ValueError("Duplicate imported identity or bytes")
    runtime = {"schemaVersion": 1, "date": DATE,
        "summary": {"selectedPngFiles": len(entries), "customisationSelected": 88, "homeworldSelected": 150,
                    "excludedCustomisationRevisions": 26, "previousHomeworldSourcesPreserved": 83,
                    "humanArtValidated": False, "rigReady": False},
        "packs": packs, "assets": entries}
    write_json(runtime_path, runtime)
    print(json.dumps({"imported": len(entries), "packs": receipts}, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives-dir", required=True, type=Path)
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--only-customisation", action="store_true", help="Preserve the already imported Homeworld records without rereading its archive")
    args = parser.parse_args()
    run(args.archives_dir.resolve(), args.repo_root.resolve(), args.only_customisation)
