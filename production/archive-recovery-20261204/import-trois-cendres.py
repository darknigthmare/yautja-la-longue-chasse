#!/usr/bin/env python3
"""Install the verified latest Trois Cendres releases without duplicating Jeu/."""

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import struct
import zipfile


ARCHIVES = {
    "dlc": {
        "filename": "Le-Serment-des-Trois-Cendres-DLC.zip",
        "sha256": "42c2fc9b757e81c440f5c7811aeaa3af23a7aa8324a16c59b3fac96124c59a95",
        "libraryFileId": "libfile_332c7c8a524081919fa1463c11bd9795",
        "libraryVersion": 3,
        "modifiedAt": "2026-12-02T12:47:38Z",
    },
    "sprites": {
        "filename": "Le-Serment-des-Trois-Cendres-Sprites.zip",
        "sha256": "0d5b06a9a11e7eee4c58f631668c63e6c112a710fa99a8104823fe252d2d9857",
        "libraryFileId": "libfile_cd1c8c3ea7cc8191b4643d60928f2d8f",
        "libraryVersion": 1,
        "modifiedAt": "2026-12-02T12:47:40Z",
    },
}
RUNTIME = PurePosixPath("public/dlc/serment-des-trois-cendres")
SOURCES = PurePosixPath("art-source/archive-recovery-20261204/serment-des-trois-cendres")


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def git_blob(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def safe_path(name):
    path = PurePosixPath(name)
    if path.is_absolute() or ".." in path.parts or "\\" in name:
        raise ValueError(f"Unsafe member: {name}")
    return path


def read_archive(folder, descriptor):
    data = (folder / descriptor["filename"]).read_bytes()
    if sha256(data) != descriptor["sha256"]:
        raise ValueError(f"Unexpected archive bytes: {descriptor['filename']}")
    with zipfile.ZipFile(folder / descriptor["filename"]) as archive:
        result = {}
        for info in archive.infolist():
            if info.is_dir():
                continue
            safe_path(info.filename)
            if info.filename in result:
                raise ValueError(f"Duplicate member: {info.filename}")
            result[info.filename] = archive.read(info)
        return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives-dir", required=True, type=Path)
    parser.add_argument("--baseline-tree", type=Path, default=Path(__file__).with_name("serment-baseline-tree.json"),
                        help="git ls-tree JSON with path and sha, captured before this recovery")
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    baseline = {entry["path"]: entry["sha"] for entry in json.loads(args.baseline_tree.read_text())}
    dlc = read_archive(args.archives_dir, ARCHIVES["dlc"])
    sprites = read_archive(args.archives_dir, ARCHIVES["sprites"])
    catalogue = json.loads(sprites["catalogue.json"])
    atlas = json.loads(dlc["art/actors/index.json"])
    runtime_records, source_records, duplicate_records = [], [], []
    planned = []

    for member, data in dlc.items():
        target = str(RUNTIME / safe_path(member))
        state = "unchanged" if baseline.get(target) == git_blob(data) else "updated" if target in baseline else "added"
        runtime_records.append({"archivePath": member, "path": target, "bytes": len(data),
                                "sha256": sha256(data), "baselineGitBlob": baseline.get(target), "change": state})
        planned.append((target, data))

    for member, data in sprites.items():
        if member.startswith("Jeu/"):
            target = "art/" + member.removeprefix("Jeu/")
            if dlc.get(target) != data:
                raise ValueError(f"Jeu/ differs from the runtime release: {member}")
            duplicate_records.append({"archivePath": member, "existingRuntimePath": str(RUNTIME / target),
                                      "sha256": sha256(data)})
        else:
            target = str(SOURCES / safe_path(member))
            source_records.append({"archivePath": member, "path": target, "bytes": len(data), "sha256": sha256(data)})
            planned.append((target, data))

    source_by_member = {entry["archivePath"]: entry for entry in source_records}
    for entry in catalogue["sprites"]:
        member = entry["fichier"]
        data = sprites[member]
        if data[:8] != b"\x89PNG\r\n\x1a\n":
            raise ValueError(f"Not a PNG: {member}")
        dimensions = list(struct.unpack(">II", data[16:24]))
        if dimensions != entry["px"]:
            raise ValueError(f"Catalogue dimensions differ: {member}")
        path = PurePosixPath(member)
        record = source_by_member[member]
        record.update({"subject": entry["sujet"], "usage": entry["usage"], "dimensions": dimensions})
        if path.parts[1] == "acteurs":
            role = path.parts[2]
            frame = int(path.name.split("-", 1)[0]) - 1
            sheet = atlas["sheets"][role]
            if not 0 <= frame < len(sheet["frames"]):
                raise ValueError(f"Invalid atlas frame: {member}")
            runtime = f"art/actors/{role}-atlas.webp"
            record.update({"atlasFrame": frame, "atlasFrameName": sheet["frames"][frame],
                           "atlasCell": atlas["cell"], "atlasGround": atlas["ground"],
                           "atlasColumn": frame % sheet["columns"], "atlasRow": frame // sheet["columns"],
                           "sourceStatus": sheet["source"]})
        else:
            runtime = "art/" + str(PurePosixPath(*path.parts[1:]).with_suffix(".webp"))
        if runtime not in dlc:
            raise ValueError(f"Missing runtime counterpart: {member} -> {runtime}")
        record.update({"runtimePath": str(RUNTIME / runtime), "runtimeSha256": sha256(dlc[runtime])})

    if len(catalogue["sprites"]) != 318 or len(runtime_records) != 263 or len(duplicate_records) != 242:
        raise ValueError("Release counts do not match the reviewed selection")
    # Validate every destination before making the first write. Existing local
    # edits are preserved; only original HEAD bytes or these same release bytes
    # may be replaced. Sparse-checkout files need not be materialized beforehand.
    for target, data in planned:
        destination = args.repo_root / target
        if destination.exists():
            current = destination.read_bytes()
            if current != data and git_blob(current) != baseline.get(target):
                raise ValueError(f"Local changes must be reviewed before import: {target}")
    for target, data in planned:
        destination = args.repo_root / target
        destination.parent.mkdir(parents=True, exist_ok=True)
        if not destination.exists() or destination.read_bytes() != data:
            destination.write_bytes(data)

    counts = {change: sum(entry["change"] == change for entry in runtime_records)
              for change in ("unchanged", "updated", "added")}
    manifest = {
        "schemaVersion": 1, "date": "2026-12-04", "title": "Le Serment des Trois Cendres",
        "archives": ARCHIVES,
        "summary": {"runtimeFiles": len(runtime_records), "baselineComparison": counts,
                    "sourcePngs": len(catalogue["sprites"]), "sourcePngBytes": sum(len(sprites[e["fichier"]]) for e in catalogue["sprites"]),
                    "sourceMetadataAndPreviewFiles": len(source_records) - len(catalogue["sprites"]),
                    "duplicateJeuFilesReused": len(duplicate_records)},
        "integration": {
            "entryPoint": "/dlc/serment-des-trois-cendres/index.html",
            "hostComponent": "app/game/TroisCendresExpedition.tsx",
            "saveKeyPrefix": "yautja.trois-cendres.v1.",
            "bridgeMessages": ["trois-cendres:chapitre", "trois-cendres:verdict"],
            "review": "Reviewed changes are additive to the existing release; unchanged host component and save key. Previous checkpoints and contract judgments remain supported.",
            "sourceLimits": "Original DLC art and its documented atlas poses. No new claim of canonical accuracy, native game rig compatibility or human art validation.",
        },
        "runtimeFiles": runtime_records, "sourceFiles": source_records, "deduplicatedJeuFiles": duplicate_records,
    }
    target = args.repo_root / "production/archive-recovery-20261204/serment-des-trois-cendres.json"
    target.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(manifest["summary"], ensure_ascii=False))


if __name__ == "__main__":
    main()
