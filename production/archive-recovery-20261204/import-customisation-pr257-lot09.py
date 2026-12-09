#!/usr/bin/env python3
"""Import the eight published LOT09 source PNGs from their immutable Git objects.

This additional receipt leaves the historical LOT07/LOT08 records untouched.
It connects review sources only; PR257 gameplay is not merged. Pillow is used
for read-only pixel checks, never to save or transform an image.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path
import subprocess

from PIL import Image

REPOSITORY = "darknigthmare/yautja-la-longue-chasse"
COMMIT = "c741751e83c3b1f02a070aea1dd7ec6308de453c"
PREVIOUS_COMMIT = "e814f6f5bd9855f59f5b08282e9a32e3fd6bdd9f"
PACK_ID = "customisation-lot09-pr257-sources"
PACK_LABEL = "Customisation · suite LOT09 (PR257)"
COMMIT_URL = f"https://github.com/{REPOSITORY}/tree/{COMMIT}"
FILES = [
    ("sinestro-corps-sword-neca", "public/assets/produced-arsenal/sinestro-corps-sword-neca.png", "52ae561489354aaf63626b0451a286f2abc9e8137ce2dcf918f7e376a95c14e7"),
    ("sinestro-corps-spear-neca", "public/assets/produced-arsenal/sinestro-corps-spear-neca.png", "d26ebe32dfb4a8c04b212160cccfb234febc6ae0765610c577820e4ab0a368a0"),
    ("assassin-wristblade-neca", "public/assets/produced-arsenal/assassin-wristblade-neca.png", "fa2e2fc7fcded65b190e93ae330074ef47660fc54e7c6a37213a40f7965fb116"),
    ("huntress-lean-training-front-lot09", "public/assets/produced-bodies/huntress-lean-training-front-lot09.png", "872f20732bdf99d0d15332db22d624bc0e9c88d2f0ed2427ab754f84b545b081"),
    ("huntress-balanced-training-front-lot09", "public/assets/produced-bodies/huntress-balanced-training-front-lot09.png", "3d12283a8f4ae928187c2cd16c0951588df04e6842ba2bb3330741de78f0760e"),
    ("elder-balanced-training-front-lot09", "public/assets/produced-bodies/elder-balanced-training-front-lot09.png", "1ef7fdb2f18d9fac881628dfbc3ded7fedb10604dab296cc106de71d18e48da0"),
    ("elder-powerful-training-front-lot09", "public/assets/produced-bodies/elder-powerful-training-front-lot09.png", "0a6d5ac56b3e306e27e7f2ecf0b027e700403bf051c4946d3c0677d43e481cb2"),
    ("young-lean-training-front-lot09", "public/assets/produced-bodies/young-lean-training-front-lot09.png", "a3905d09542304c698bf200d1da5b1ae542ee7a0a70ef6d729ea4a965eec04b1"),
]
BASELINE_MANIFESTS = [
    "app/game/data/archiveRecoveredSprites20261204.json",
    "app/game/data/archiveRecoveredTrophySources20261204.json",
    "app/game/data/archiveRecoveredPitReferences20261204.json",
    "app/game/data/archiveRecoveredCustomisationPr257.json",
]


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def git_blob(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def clean(value):
    """Keep the native review data without workstation paths or tool boilerplate."""
    if isinstance(value, dict):
        return {key: clean(item) for key, item in value.items()
                if key not in {"outputHint", "output_hint"}
                and not (isinstance(item, str) and item.startswith(("/workspace/", "/mnt/")))}
    if isinstance(value, list):
        return [clean(item) for item in value]
    if isinstance(value, str) and value.startswith(("/workspace/", "/mnt/")):
        return Path(value).name
    return value


def inspect_png(data):
    with Image.open(io.BytesIO(data)) as image:
        image.load()
        if image.format != "PNG" or image.mode not in {"RGBA", "LA"}:
            raise ValueError("Expected a native PNG with an alpha channel")
        alpha = image.getchannel("A")
        histogram = alpha.histogram()
        bounds = alpha.point(lambda value: 255 if value >= 128 else 0).getbbox()
        if histogram[0] == 0 or bounds is None:
            raise ValueError("Expected transparent pixels and a visible source silhouette")
        width, height = image.size
        return {
            "width": width, "height": height, "mode": image.mode,
            "alphaRange": list(alpha.getextrema()),
            "transparentPixels": histogram[0], "partialAlphaPixels": sum(histogram[1:255]),
            "opaquePixels": histogram[255], "visibleBoundsAlpha128": list(bounds),
            "boundsAlpha8": list(alpha.point(lambda value: 255 if value >= 8 else 0).getbbox()),
            "visibleMarginsPx": {"left": bounds[0], "top": bounds[1],
                                 "right": width - bounds[2], "bottom": height - bounds[3]},
            "maxAlphaAtCanvasEdge": max(alpha.crop(box).getextrema()[1] for box in [
                (0, 0, width, 1), (0, height - 1, width, height),
                (0, 0, 1, height), (width - 1, 0, width, height)]),
            "pixelEditsApplied": False,
        }


def run(source_repo, target_repo):
    source_documents = []

    def git_bytes(path):
        return subprocess.check_output(["git", "show", f"{COMMIT}:{path}"], cwd=source_repo)

    def document(path):
        data = git_bytes(path)
        source_documents.append({"path": path, "sha256": sha256(data), "bytes": len(data),
                                 "gitBlob": git_blob(data),
                                 "url": f"https://github.com/{REPOSITORY}/blob/{COMMIT}/{path}"})
        return json.loads(data)

    arsenal = document("app/game/data/producedArsenal.json")
    bodies = document("app/game/data/producedBodyStudies.json")
    weapon_reviews = document("production/produced-arsenal/lot09-generated-review.json")
    weapon_cross_review = document("production/customisation-lot09/arsenal-art-cross-review.json")
    body_reviews = document("production/customisation-lot09/body-art-cross-review.json")
    generation_summary = document("production/customisation-lot09/body-generation-summary.json")
    generation = {}
    for suffix in "abc":
        path = f"production/customisation-lot09/body-generation-{suffix}.json"
        for item in document(path)["assets"]:
            generation[item["id"]] = {"document": path, "record": clean(item)}
    verification = document("production/customisation-lot09/verification.json")

    baseline_assets, preserved = [], []
    baseline_documents = []
    for path in BASELINE_MANIFESTS:
        data = (target_repo / path).read_bytes()
        baseline = json.loads(data)
        baseline_documents.append(baseline)
        baseline_assets.extend(baseline["assets"])
        preserved.append({"path": path, "sha256": sha256(data), "bytes": len(data)})
    lot07, lot08 = baseline_documents[0], baseline_documents[-1]
    if (lot07["summary"]["customisationSelected"] != 88
            or lot08["summary"]["selectedPngs"] != 5
            or lot08["sourceDelivery"]["commit"] != PREVIOUS_COMMIT):
        raise ValueError("Expected the frozen 88 LOT07 selections and five published LOT08 sources")
    baseline_hashes = {asset["sha256"] for asset in baseline_assets}
    baseline_ids = {asset["id"] for asset in baseline_assets}
    baseline_paths = {asset["src"] for asset in baseline_assets}
    groups = {asset["groupId"]: asset["groupLabel"] for asset in baseline_assets}
    arsenal_overlap = sum(asset["sha256"] in baseline_hashes for asset in arsenal["assets"])
    body_overlap = sum(asset["sha256"] in baseline_hashes for asset in bodies["assets"])
    if (len(arsenal["assets"]), arsenal_overlap, len(bodies["assets"]), body_overlap) != (54, 51, 9, 4):
        raise ValueError("Pinned LOT09 does not match the 51 arsenal and four body sources already imported")
    new_source_ids = {asset["id"] for asset in arsenal["assets"] + bodies["assets"]
                      if asset["sha256"] not in baseline_hashes}
    if new_source_ids != {item[0] for item in FILES}:
        raise ValueError("The published LOT09 delta no longer matches the eight selected source IDs")
    delivery = {"kind": "git-commit", "repository": REPOSITORY, "commit": COMMIT,
                "pullRequest": 257, "url": COMMIT_URL}
    assets, selected, pending_files = [], [], []
    selected_hashes = set()
    for asset_id, published_path, expected_sha in FILES:
        data = git_bytes(published_path)
        source = next(item for item in arsenal["assets"] + bodies["assets"] if item["id"] == asset_id)
        src = "/" + published_path.removeprefix("public/")
        if (sha256(data) != expected_sha or source["sha256"] != expected_sha
                or expected_sha in baseline_hashes or expected_sha in selected_hashes
                or src != source["src"] or src in baseline_paths):
            raise ValueError(f"Unexpected or duplicate current source: {asset_id}")
        selected_hashes.add(expected_sha)
        pixels = inspect_png(data)
        if (pixels["width"], pixels["height"]) != (source["width"], source["height"]):
            raise ValueError(f"Published dimensions mismatch: {asset_id}")
        blob = git_blob(data)
        published_blob = subprocess.check_output(["git", "rev-parse", f"{COMMIT}:{published_path}"],
                                                 cwd=source_repo, text=True).strip()
        if blob != published_blob:
            raise ValueError(f"Published Git blob mismatch: {asset_id}")
        published = next(item for item in verification["publishedNativeAssets"] if item["path"] == published_path)
        if (published["sha256"], published["bytes"]) != (expected_sha, len(data)):
            raise ValueError(f"Producer delivery receipt mismatch: {asset_id}")
        target = target_repo / published_path
        if target.exists() and target.read_bytes() != data:
            raise ValueError(f"Refusing to overwrite a different source: {published_path}")

        is_body = "/produced-bodies/" in published_path
        if is_body:
            review = next(item for item in body_reviews["records"] if item["id"] == asset_id)
            cross_review = None
            family = source["bodyMorphId"]
            label, note = source["label"], source["note"]
            limits = list(dict.fromkeys(body_reviews["commonLimitationsFr"] + review["limitationsFr"]))
            role, nature = "Gabarit de travail habillé", "clothed-working-template-study"
            if source["bodyRole"] != "neutral-working-template" or review["verdict"] != "retained-study":
                raise ValueError(f"Unretained or differently scoped body: {asset_id}")
        else:
            review = next(item for item in weapon_reviews["images"] if item["id"] == asset_id)
            cross_review = next(item for item in weapon_cross_review["assets"] if item["id"] == asset_id)
            family = "assassin" if asset_id.startswith("assassin-") else "sinestro"
            label, note = review["labelFr"], cross_review["retainedFeaturesFr"]
            limits = list(dict.fromkeys(review["reviewFr"] + [cross_review["limitationsFr"]]))
            role = "Étude de lame de poignet détachable" if family == "assassin" else "Étude d’arme"
            nature = "detached-weapon-component-study" if family == "assassin" else "independent-equipment-study"
            if review["reviewVerdict"] != "retained-study" or cross_review["decision"] != "retain-generated-study":
                raise ValueError(f"Unretained weapon study: {asset_id}")
        if (source["artStatus"] != "generated-unvalidated"
                or source["canonicalFidelity"] != "not-certified-1-to-1"
                or review["sha256"] != expected_sha):
            raise ValueError(f"Native review identity or status mismatch: {asset_id}")
        entry = {
            "id": "archive-20261204:" + asset_id, "identityId": "archive-20261204:" + asset_id,
            "sourceNativeId": asset_id, "label": label, "packId": PACK_ID, "packLabel": PACK_LABEL,
            "version": "2026-12-04", "priority": 218, "preferredVersion": True,
            "kind": "reference" if is_body else "equipment", "groupId": "customisation-" + family,
            "groupLabel": groups.get("customisation-" + family, {"huntress": "Chasseresse", "young": "Jeune sang", "assassin": "Assassin"}.get(family, family)),
            "role": "", "roleLabel": role, "lifeStage": "", "regionId": "", "morphotypeId": "", "masked": "",
            "src": src, "bytes": len(data), "width": pixels["width"], "height": pixels["height"],
            "sha256": expected_sha, "sourceArchive": "Livraison Git · LOT09 · PR #257", "insideArchive": None,
            "sourcePath": published_path, "sourceDelivery": delivery, "sourceGitBlob": blob,
            "sourceStatus": "selected-original-study", "producerStatus": source["artStatus"],
            "pose": "Source native statique", "motionStatus": "single-pose-static",
            "canonicalFidelity": source["canonicalFidelity"], "sourceNote": note, "sourceLimits": limits,
            "supersedesIdentityId": "", "supersededByIdentityId": "", "bodyComposition": "reference-image",
            "nativeNature": nature, "rigReady": False, "animationReady": False, "humanArtValidated": False,
            "runtimeUse": "source-library-review", "selectionPolicy": "latest-selected-only",
        }
        if entry["id"] in baseline_ids:
            raise ValueError("An existing LOT07/LOT08 identity would be duplicated")
        assets.append(entry)
        selected.append({"id": asset_id, "publishedPath": published_path, "sourceGitBlob": blob,
                         "sha256": expected_sha, "bytes": len(data), "source": clean(source),
                         "review": clean(review), "crossReview": clean(cross_review),
                         "generation": generation.get(asset_id), "importPixelCheck": pixels})
        pending_files.append((target, data))

    if sum(asset["bytes"] for asset in assets) != 7_794_647:
        raise ValueError("Unexpected native LOT09 byte count")
    blocked_ids = set(generation_summary["blockedBodyIds"])
    if len(blocked_ids) != 5 or blocked_ids & new_source_ids:
        raise ValueError("A blocked body request would enter the image selection")
    summary = {"selectedPngs": 8, "nativeBytes": 7_794_647, "equipmentSources": 3,
               "clothedWorkingTemplates": 5, "alreadyPublishedInGitHub": True,
               "archiveImported": False, "gameplayMergedFromPr257": False,
               "lot07SelectionsUnchanged": 88, "lot08SelectionsUnchanged": 5,
               "nativeRequestsWithoutImage": 5, "newGenerationsRequested": 0}
    manifest = {"schemaVersion": 1, "date": "2026-12-04", "sourceDelivery": delivery, "summary": summary,
                "packs": [{"id": PACK_ID, "label": PACK_LABEL, "version": "2026-12-04", "priority": 218,
                           "archive": "Livraison Git PR #257 · LOT09", "insideArchive": None, "sha256": "",
                           "sourceDelivery": delivery, "pngEntriesImported": 8, "recordEntries": 8,
                           "status": "source-library-review"}], "assets": assets}
    receipt = {"schemaVersion": 1, "date": "2026-12-04", "sourceDelivery": delivery,
               "previousDelivery": {"commit": PREVIOUS_COMMIT, "receipt": "production/archive-recovery-20261204/customisation-pr257.json"},
               "sourceDocuments": source_documents, "summary": summary, "selected": selected,
               "preservedManifests": preserved,
               "overlapWithPriorSelections": {"arsenalPngsIdentical": arsenal_overlap, "bodyStudiesIdentical": body_overlap, "duplicatePngsCopied": 0},
               "excluded": [{**clean(item), "generation": generation[item["id"]]} for item in body_reviews["exclusions"]],
               "producerReviewContext": {"body": clean({key: value for key, value in body_reviews.items() if key not in {"records", "exclusions"}}),
                                         "weapons": clean({key: value for key, value in weapon_reviews.items() if key != "images"}),
                                         "weaponCrossReview": clean({key: value for key, value in weapon_cross_review.items() if key != "assets"})},
               "imageEdits": False, "originalPublishedPathsPreserved": True, "originalGitBlobsReused": True,
               "humanArtValidated": False, "canonicalFidelity": "not-certified-1-to-1",
               "deferred": ["PR257 gameplay and body-preview changes remain on the producer branch; this import is the source gallery only.",
                            "Blocked requests remain without an image and were not retried.",
                            "The historical LOT08 receipt remains unchanged and describes its own e814f6f snapshot."]}
    for target, data in pending_files:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    write_json(target_repo / "app/game/data/archiveRecoveredCustomisationPr257Lot09.json", manifest)
    write_json(target_repo / "production/archive-recovery-20261204/customisation-pr257-lot09.json", receipt)
    write_json(target_repo / "art-source/archive-recovery-20261204/customisation-pr257-lot09/provenance.json", {
        "sourceDelivery": delivery, "receipt": "production/archive-recovery-20261204/customisation-pr257-lot09.json",
        "selected": [{"id": asset["id"], "sourceNativeId": asset["sourceNativeId"], "src": asset["src"],
                      "sha256": asset["sha256"], "gitBlob": asset["sourceGitBlob"]} for asset in assets],
        "archiveImported": False, "pixelEditsApplied": False, "rigReady": False,
        "humanArtValidated": False, "canonicalFidelity": "not-certified-1-to-1"})
    print(json.dumps({"selectedPngs": len(assets), "nativeBytes": summary["nativeBytes"], "commit": COMMIT}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-repo", required=True, type=Path)
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    run(args.source_repo.resolve(), args.repo_root.resolve())
