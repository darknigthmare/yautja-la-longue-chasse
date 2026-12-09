#!/usr/bin/env python3
"""Connect five already published LOT08 source images from a pinned Git commit.

Reads committed objects, never the producer's mutable working tree. This does
not import PR257 gameplay, run source scripts, or describe Git files as a ZIP.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess

REPOSITORY = "darknigthmare/yautja-la-longue-chasse"
COMMIT = "e814f6f5bd9855f59f5b08282e9a32e3fd6bdd9f"
PACK_ID = "customisation-lot08-pr257-sources"
PACK_LABEL = "Customisation · suite LOT08 (PR257)"
COMMIT_URL = f"https://github.com/{REPOSITORY}/tree/{COMMIT}"
FILES = [
    ("warrior-flail-neca-r2", "public/assets/produced-arsenal/warrior-flail-neca-r2.png", "846b8ddf9666095857c50bf7904d7ad64be01ee76745afb3546cb35aac6c840c"),
    ("feral-combistick-blade-half-neca", "public/assets/produced-arsenal/feral-combistick-blade-half-neca.png", "b581881cbe5c036462e6276096f67f8a54796a5242157ad562422bc43d26029b"),
    ("city-hand-open-r2", "public/assets/produced-customisation/city-hand-open-lot08-r2.png", "dfe6c51bcbd0efed315b6d037735783cb80153e27367e1ed0b6fe7f46e353cd9"),
    ("elder-balanced-greyback-reference-body-lot08", "public/assets/produced-bodies/elder-balanced-greyback-reference-body-lot08.png", "f0a5497143581b11d954fe500848b942de2996fe86330bcdb6949a1ff0852870"),
    ("super-balanced-neutral-working-template-front-lot08", "public/assets/produced-bodies/super-balanced-neutral-working-template-front-lot08.png", "6908ef93116214d2356eb26440b5f694aab88a248cf5acd7b76f278de94638c4"),
]


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def clean(value):
    if isinstance(value, dict):
        return {key: clean(item) for key, item in value.items()
                if key not in {"producedSourcePath", "sourceNativePath", "referenceLocalPath", "referencePath", "outputHint"}
                and not (isinstance(item, str) and item.startswith(("/workspace/", "/mnt/")))}
    if isinstance(value, list):
        return [clean(item) for item in value]
    if isinstance(value, str) and value.startswith(("/workspace/", "/mnt/")):
        return Path(value).name
    return value


def run(source_repo, target_repo):
    documents = []

    def git_bytes(path):
        return subprocess.check_output(["git", "show", f"{COMMIT}:{path}"], cwd=source_repo)

    def document(path):
        data = git_bytes(path)
        documents.append({"path": path, "sha256": sha256(data), "bytes": len(data)})
        return json.loads(data)

    arsenal = document("app/game/data/producedArsenal.json")
    bodies = document("app/game/data/producedBodyStudies.json")
    weapons_review = document("production/produced-arsenal/lot08-generated-review.json")
    body_review = document("production/customisation-lot08/body-art-review.json")
    city_review = document("production/customisation-lot08/city-hand-open-r2-review.json")
    baseline = json.loads((target_repo / "app/game/data/archiveRecoveredSprites20261204.json").read_text())
    baseline_hashes = {asset["sha256"] for asset in baseline["assets"]}
    baseline_ids = {asset["id"] for asset in baseline["assets"]}
    groups = {asset["groupId"]: asset["groupLabel"] for asset in baseline["assets"]}
    arsenal_overlap = sum(asset["sha256"] in baseline_hashes for asset in arsenal["assets"])
    body_overlap = sum(asset["sha256"] in baseline_hashes for asset in bodies["assets"])
    if (len(arsenal["assets"]), arsenal_overlap, len(bodies["assets"]), body_overlap) != (51, 49, 4, 2):
        raise ValueError("Pinned PR257 overlap no longer matches the 49 arsenal and two LOT07 body sources")
    if baseline["summary"]["customisationSelected"] != 88:
        raise ValueError("Expected the frozen 88-source LOT07 selection")
    delivery = {"kind": "git-commit", "repository": REPOSITORY, "commit": COMMIT,
                "pullRequest": 257, "url": COMMIT_URL}
    assets, selected = [], []
    for asset_id, published_path, expected_sha in FILES:
        data = git_bytes(published_path)
        if sha256(data) != expected_sha or expected_sha in baseline_hashes:
            raise ValueError(f"Unexpected or duplicate current source: {asset_id}")
        if data[:8] != b"\x89PNG\r\n\x1a\n" or data[25] not in {4, 6}:
            raise ValueError(f"Expected a native alpha-capable PNG: {asset_id}")
        width, height = struct.unpack(">II", data[16:24])
        git_blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
        published_blob = subprocess.check_output(["git", "rev-parse", f"{COMMIT}:{published_path}"], cwd=source_repo, text=True).strip()
        if git_blob != published_blob:
            raise ValueError(f"Published Git blob mismatch: {asset_id}")
        target = target_repo / published_path
        if target.exists() and target.read_bytes() != data:
            raise ValueError(f"Refusing to overwrite a different source: {published_path}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        is_body = "/produced-bodies/" in published_path
        if is_body:
            source = next(item for item in bodies["assets"] if item["id"] == asset_id)
            review = next(item for item in body_review["records"] if item["id"] == asset_id)
            family = source["bodyMorphId"]
            label, note = source["label"], source["note"]
            limits = review["limitationsFr"]
            role = "Gabarit de travail habillé" if source["bodyRole"] == "neutral-working-template" else "Étude de corps équipée"
            nature = "clothed-working-template-study" if source["bodyRole"] == "neutral-working-template" else "costumed-reference-study"
        elif asset_id == "city-hand-open-r2":
            source = review = city_review
            family, label = "city", city_review["labelFr"]
            note = "Correction à cinq doigts retenue dans PR257 ; la première image à six doigts est exclue. Une seule pose sur les cinq mains alternatives est illustrée."
            limits, role, nature = city_review["reviewFr"], "Main alternative de customisation", "anatomical-hand-component-study"
        else:
            source = next(item for item in arsenal["assets"] if item["id"] == asset_id)
            review = next(item for item in weapons_review["images"] if item["id"] == asset_id)
            family, label = ("warrior" if asset_id.startswith("warrior-") else "feral"), review["labelFr"]
            limits = review["review"]["referenceLimitsFr"]
            note = " ".join(review["review"]["observationsFr"])
            role = "Composant détaché du combistick" if family == "feral" else "Étude d’arme"
            nature = "detached-weapon-component-study" if family == "feral" else "independent-equipment-study"
        entry = {
            "id": "archive-20261204:" + asset_id,
            "identityId": "archive-20261204:" + ("city-hand-open" if asset_id == "city-hand-open-r2" else asset_id),
            "label": label, "packId": PACK_ID, "packLabel": PACK_LABEL, "version": "2026-12-04", "priority": 217,
            "preferredVersion": True, "kind": "reference" if is_body else "equipment",
            "groupId": "customisation-" + family, "groupLabel": groups.get("customisation-" + family, "Elder"),
            "role": "", "roleLabel": role, "lifeStage": "", "regionId": "", "morphotypeId": "", "masked": "",
            "src": "/" + published_path.removeprefix("public/"), "bytes": len(data), "width": width, "height": height,
            "sha256": expected_sha, "sourceArchive": "Livraison Git · LOT08 · PR #257", "insideArchive": None,
            "sourcePath": published_path, "sourceDelivery": delivery, "sourceGitBlob": git_blob,
            "sourceStatus": "selected-original-study", "producerStatus": "generated-unvalidated",
            "pose": "Source native statique", "motionStatus": "single-pose-static", "canonicalFidelity": "not-certified-1-to-1",
            "sourceNote": note, "sourceLimits": limits,
            "supersedesIdentityId": "", "supersededByIdentityId": "", "bodyComposition": "reference-image",
            "nativeNature": nature, "rigReady": False, "animationReady": False, "humanArtValidated": False,
            "runtimeUse": "source-library-review", "selectionPolicy": "latest-selected-only",
        }
        if entry["id"] in baseline_ids:
            raise ValueError("An existing LOT07 identity would be duplicated")
        assets.append(entry)
        selected.append({"id": asset_id, "publishedPath": published_path, "sourceGitBlob": git_blob,
                         "sha256": expected_sha, "bytes": len(data), "source": clean(source), "review": clean(review)})
    manifest = {"schemaVersion": 1, "date": "2026-12-04", "sourceDelivery": delivery,
                "summary": {"selectedPngs": 5, "nativeBytes": sum(asset["bytes"] for asset in assets), "equipmentSources": 3,
                            "equippedBodyStudies": 1, "clothedWorkingTemplates": 1, "alreadyPublishedInGitHub": True,
                            "archiveImported": False, "gameplayMergedFromPr257": False, "lot07SelectionsUnchanged": 88},
                "packs": [{"id": PACK_ID, "label": PACK_LABEL, "version": "2026-12-04", "priority": 217,
                           "archive": "Livraison Git PR #257", "insideArchive": None, "sha256": "", "sourceDelivery": delivery,
                           "pngEntriesImported": 5, "recordEntries": 5, "status": "source-library-review"}], "assets": assets}
    receipt = {"schemaVersion": 1, "date": "2026-12-04", "sourceDelivery": delivery, "sourceDocuments": documents,
               "summary": manifest["summary"], "selected": selected,
               "overlapWithLot07": {"arsenalPngsIdentical": arsenal_overlap, "equippedBodiesIdentical": body_overlap, "duplicatePngsCopied": 0},
               "excluded": [{"id": "city-hand-open", "sha256": "123ff8ae6715ad99de818a11b2421331d1aebdaa38d27235a8aadaaba0f84691",
                             "reason": "Producer rejected the six-digit first image; only the published five-digit R2 is retained.",
                             "presentInLot07": False, "retainedReplacement": "city-hand-open-r2"}],
               "deferred": ["LOT09 is an uncommitted concurrent working delivery and is outside this pinned source snapshot.",
                            "The Hornhead revision request produced no replacement PNG; the LOT07 selected sword remains unchanged."],
               "imageEdits": False, "originalPublishedPathsPreserved": True, "originalGitBlobsReused": True}
    write_json(target_repo / "app/game/data/archiveRecoveredCustomisationPr257.json", manifest)
    write_json(target_repo / "production/archive-recovery-20261204/customisation-pr257.json", receipt)
    write_json(target_repo / "art-source/archive-recovery-20261204/customisation-pr257/provenance.json", {
        "sourceDelivery": delivery, "receipt": "production/archive-recovery-20261204/customisation-pr257.json",
        "selected": [{"id": asset["id"], "src": asset["src"], "sha256": asset["sha256"], "gitBlob": asset["sourceGitBlob"]} for asset in assets],
        "archiveImported": False, "pixelEditsApplied": False, "rigReady": False, "humanArtValidated": False})
    print(json.dumps({"selectedPngs": len(assets), "nativeBytes": manifest["summary"]["nativeBytes"], "commit": COMMIT}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-repo", required=True, type=Path)
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    run(args.source_repo.resolve(), args.repo_root.resolve())
