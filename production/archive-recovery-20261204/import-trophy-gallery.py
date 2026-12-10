#!/usr/bin/env python3
"""Recover the 128 native trophy-gallery studies into the source-review library."""

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import struct
import zipfile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    digest = lambda data: hashlib.sha256(data).hexdigest()
    source_name = "Yautja_Galerie_Trophees_128_Sprites_Independants_V1.zip"
    if args.archive.name != source_name:
        raise ValueError("Unexpected trophy archive")
    archive_sha = digest(args.archive.read_bytes())
    if archive_sha != "b1cf6f15c39475a2e0692831e74337eb35e45f1e6d32910b3d74e2b2795f3aee":
        raise ValueError("Archive bytes differ from the reviewed V1 release")
    with zipfile.ZipFile(args.archive) as archive:
        manifest_name = next(name for name in archive.namelist() if name.endswith("/manifest.json"))
        prefix = manifest_name.removesuffix("manifest.json")
        manifest = json.loads(archive.read(manifest_name))
        if manifest["assetCount"] != 128 or len(manifest["sprites"]) != 128 or manifest["version"] != "1.0.0":
            raise ValueError("Unexpected source selection")
        pack_id = "archive-trophy-gallery-v1-20261204"
        pack_label = "Galerie des trophées · décors V1"
        records, selected, planned = [], [], []
        for item in manifest["sprites"]:
            member = PurePosixPath(item["file"])
            if member.is_absolute() or ".." in member.parts or "\\" in item["file"]:
                raise ValueError("Unsafe archive path")
            data = archive.read(prefix + item["file"])
            if digest(data) != item["sha256"] or data[:8] != b"\x89PNG\r\n\x1a\n":
                raise ValueError(f"Invalid source bytes: {member}")
            if list(struct.unpack(">II", data[16:24])) != [item["width"], item["height"]]:
                raise ValueError(f"Invalid source dimensions: {member}")
            target = "public/game/imports/archive-recovery-20261204/trophy-gallery/" + item["file"]
            installed = {"path": target, "src": target.removeprefix("public"), "sha256": item["sha256"], "bytes": len(data)}
            selected.append({"source": item, "installed": installed})
            planned.append((target, data))
            category = item["category"].split("_", 1)[-1].replace("_", " ")
            records.append({
                "id": "archive-trophy-20261204:" + item["id"], "identityId": "archive-trophy-20261204:" + item["id"],
                "label": item["name_fr"], "packId": pack_id, "packLabel": pack_label, "version": "V1 · 2026-10-05",
                "priority": 214, "preferredVersion": True, "kind": "decor", "groupId": "trophy-gallery-" + item["category"],
                "groupLabel": "Galerie des trophées · " + category, "role": "", "roleLabel": item["role"],
                "lifeStage": "", "regionId": "", "morphotypeId": "", "masked": "", "src": installed["src"],
                "width": item["width"], "height": item["height"], "bytes": len(data), "sha256": item["sha256"],
                "sourceArchive": source_name, "insideArchive": None, "sourcePath": prefix + item["file"],
                "sourceStatus": "native-small-source-study", "producerStatus": "not-game-integrated-not-1-to-1-certified",
                "pose": "Décor statique à sa définition native", "motionStatus": "single-pose-static", "canonicalFidelity": "not-certified-1-to-1",
                "sourceNote": "Petit décor source sans trophée exposé. Collisions, ancrages et usage en scène à préparer ; aucune animation de porte n’est déduite des modèles distincts.",
                "supersedesIdentityId": "", "supersededByIdentityId": "", "bodyComposition": "reference-image",
                "rigReady": False, "animationReady": False, "humanArtValidated": False,
                "runtimeUse": "source-library-review", "selectionPolicy": "latest-selected-only",
                "sourceLimits": ["Image extraite à sa petite définition native, sans agrandissement du fichier.",
                                 "Supports livrés vides ; aucune acquisition de trophée ou collection du joueur n’est créée.",
                                 "Pivot conventionnel fourni ; collisions et attaches de trophées nécessitent une préparation dans la scène."],
                "nativeNature": "small-static-trophy-gallery-study",
            })
        # Preserve review, QA and source metadata without executing an archived
        # gallery or presenting its original 'not integrated' label as current QA.
        source_documents = []
        for name in archive.namelist():
            if name.endswith("/") or name.lower().endswith(".png"):
                continue
            relative = name.removeprefix(prefix)
            safe = PurePosixPath(relative)
            if safe.is_absolute() or ".." in safe.parts or "\\" in relative:
                raise ValueError("Unsafe metadata path")
            data = archive.read(name)
            target = "production/archive-recovery-20261204/trophy-gallery-source/" + relative
            source_documents.append({"archivePath": name, "path": target, "sha256": digest(data), "bytes": len(data)})
            planned.append((target, data))
        for target, data in planned:
            destination = args.repo_root / target
            if destination.exists() and destination.read_bytes() != data:
                raise ValueError(f"Local source differs: {target}")
        for target, data in planned:
            destination = args.repo_root / target
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(data)

    pack = {"id": pack_id, "label": pack_label, "version": "V1", "priority": 214, "archive": source_name,
            "insideArchive": None, "sha256": archive_sha, "pngEntriesImported": 128, "recordEntries": 128, "status": "source-library-review"}
    receipt = {"schemaVersion": 1, "date": "2026-12-04", "sourceArchive": source_name,
               "archiveSha256": archive_sha, "libraryFileId": "libfile_ee76527fe2748191985397f395583efe",
               "sourceModifiedAt": "2026-10-05T07:39:37.523965Z", "importedPngFiles": 128,
               "importedPngBytes": sum(row["installed"]["bytes"] for row in selected),
               "runtimeUse": "source-library-review", "productionReady": False,
               "selected": selected, "sourceDocuments": source_documents}
    (args.repo_root / "production/archive-recovery-20261204/trophy-gallery.json").write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + "\n")
    runtime = {"schemaVersion": 1, "date": "2026-12-04", "summary": {"selectedPngs": 128}, "packs": [pack], "assets": records}
    (args.repo_root / "app/game/data/archiveRecoveredTrophySources20261204.json").write_text(json.dumps(runtime, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"selectedPngs": 128, "selectedBytes": receipt["importedPngBytes"], "archiveSha256": archive_sha}))


if __name__ == "__main__":
    main()
