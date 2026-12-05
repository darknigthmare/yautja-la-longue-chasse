#!/usr/bin/env python3
"""Recover the pinned producer selections without modifying native image bytes.

Run from any directory after fetching the two source commits. No refs or index
are changed. Existing native files with different bytes cause a hard failure.
Pillow is used only to inspect samples and compare producer rectangles.
"""
import hashlib
import io
import json
from pathlib import Path
import subprocess

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
OUT = Path("production/dlc-delta-recovery-20261205")
RTS = "009c81d9b7de0b621eb12cb4933600f6e1c44703"
LOT = "f00bf1bae2ece08ede1d08aafee3474b5228ea6b"
REPO = "darknigthmare/yautja-la-longue-chasse"
BASE = "d26f5cfdf66f7c7846e42fbeb671b3dfc3990d37"
PUBLISHED = []


def sha256(raw):
    return hashlib.sha256(raw).hexdigest()


def git_blob(raw):
    return hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()


def git_bytes(commit, path):
    return subprocess.check_output(["git", "cat-file", "blob", f"{commit}:{path}"], cwd=ROOT)


def write_json(path, value):
    path = ROOT / path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def publish(raw, commit, source_path, destination):
    path = ROOT / destination
    if path.exists() and path.read_bytes() != raw:
        raise ValueError(f"Refusing to overwrite differing source bytes: {destination}")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(raw)
    PUBLISHED.append({"path": str(destination), "sourcePath": source_path,
                      "sourceCommit": commit, "bytes": len(raw),
                      "sha256": sha256(raw), "gitBlobSha": git_blob(raw)})
    return raw


def snapshot(commit, path, group):
    raw = publish(git_bytes(commit, path), commit, path, OUT / "producer" / group / path)
    return json.loads(raw) if path.endswith(".json") else raw.decode()


def native(commit, record, source_path=None):
    path = source_path or record["file"]
    local = ROOT / path
    raw = local.read_bytes() if local.exists() else git_bytes(commit, path)
    assert sha256(raw) == record["sha256"], path
    assert len(raw) == record["bytes"], path
    expected_blob = record.get("gitBlobSha1") or record.get("gitBlobSha")
    if expected_blob:
        assert git_blob(raw) == expected_blob, path
    image = Image.open(io.BytesIO(raw))
    image.load()
    assert image.format == "PNG" and image.mode == "RGBA", path
    assert image.size == (record["width"], record["height"]), path
    return publish(raw, commit, path, path)


def delivery(commit, number):
    return {"kind": "git-commit", "repository": REPO, "commit": commit,
            "pullRequest": number, "url": f"https://github.com/{REPO}/tree/{commit}"}


def git_url(commit, path):
    return f"https://github.com/{REPO}/blob/{commit}/{path}"


def common_asset(identity, label, pack, commit, pr, path, raw, kind, group, role, pose):
    image = Image.open(io.BytesIO(raw))
    return {"id": identity, "identityId": identity, "label": label,
            "packId": pack["id"], "packLabel": pack["label"],
            "version": f"{pack['version']} · PR{pr} · {commit[:7]}",
            "priority": pack["priority"], "preferredVersion": True, "kind": kind,
            "groupId": group, "groupLabel": pack["label"], "role": role,
            "roleLabel": pose, "lifeStage": "", "regionId": "", "morphotypeId": "",
            "masked": "", "src": "/" + path.removeprefix("public/"),
            "width": image.width, "height": image.height, "bytes": len(raw),
            "sha256": sha256(raw), "sourceArchive": pack["archive"],
            "insideArchive": None, "sourcePath": path, "installedSourcePath": path,
            "sourceStatus": "published-native-source-newly-connected",
            "producerStatus": "generated-unvalidated", "pose": pose,
            "motionStatus": "single-pose-static", "canonicalFidelity": "not-certified-1-to-1",
            "supersedesIdentityId": "", "supersededByIdentityId": "",
            "bodyComposition": "reference-image", "fullBody": None,
            "runtimeUse": "source-library-review",
            "selectionPolicy": "exact-current-selection-from-producer-manifest",
            "sourceDelivery": delivery(commit, pr), "sourceGitBlob": git_blob(raw),
            "humanArtValidated": False, "canonCertified": False,
            "animationReady": False, "rigReady": False}


def inspect_image(asset):
    image = Image.open(ROOT / asset["installedSourcePath"])
    image.load()
    alpha = image.getchannel("A")
    histogram = alpha.histogram()
    meaningful = alpha.point(lambda value: 255 if value >= 8 else 0)
    border = [alpha.crop(box).getextrema()[1] for box in
              [(0, 0, image.width, 1), (0, image.height - 1, image.width, image.height),
               (0, 0, 1, image.height), (image.width - 1, 0, image.width, image.height)]]
    assert histogram[0] > 0 and sum(histogram[8:]) > 0, asset["id"]
    return {"path": asset["installedSourcePath"], "sha256": asset["sha256"],
            "dimensions": list(image.size), "mode": image.mode,
            "alphaExtrema": list(alpha.getextrema()), "alphaZeroPixels": histogram[0],
            "meaningfulPixels": sum(histogram[8:]), "meaningfulBounds": meaningful.getbbox(),
            "borderMaxAlpha": max(border)}


def main():
    audit = snapshot(RTS, "art-source/clan-war-v242/art-extraction-audit.json", "rts-v242")
    generation = snapshot(RTS, "art-source/clan-war-v242/generation-prompts.json", "rts-v242")
    for path in ["art-source/clan-war-v242/extraction-config.json", "art-source/clan-war-v242/README.md",
                 "app/game/data/clanWarUnitArtV242.json", "app/game/data/clanWarTravelerArtV242.json",
                 "app/game/data/clanWarMissionArtV242.json"]:
        snapshot(RTS, path, "rts-v242")
    bodies = snapshot(LOT, "app/game/data/producedBodyStudies.json", "lot13")
    arsenal = snapshot(LOT, "app/game/data/producedArsenal.json", "lot13")
    body_review = snapshot(LOT, "production/customisation-lot13/body-source-review.json", "lot13")
    weapon_review = snapshot(LOT, "production/produced-arsenal/lot13-generated-review.json", "lot13")
    for path in ["production/customisation-lot13/body-generation.json",
                 "production/customisation-lot13/body-source-cross-review.json",
                 "production/customisation-lot13/alpha-native-blob-receipt.json",
                 "production/customisation-lot13/arsenal-independent-art-review.json",
                 "production/produced-arsenal/lot13-native-blob-receipts.json",
                 "production/produced-arsenal/lot13-source-review.json",
                 "docs/customisation-lot13-delivery.md"]:
        snapshot(LOT, path, "lot13")

    jobs = {row["id"]: row for row in generation["jobs"]}
    sources = {row["file"]: row for row in audit["sources"]}
    assert len(sources) == 16 and len(audit["frames"]) == 52
    pack = {"id": "rts-v242-pr254-sources-20261205",
            "label": "RTS V242 · pistes, pièges et voyageurs", "version": "V242",
            "priority": 283, "archive": "Livraison Git PR254 · 16 originaux et 52 images extraites",
            "insideArchive": None, "sha256": "", "pngEntriesImported": 68,
            "recordEntries": 68, "status": "published-native-source-newly-connected"}
    assets, selected, reference_tree = [], [], {}
    actions = {"track-read": "lecture des pistes", "trap-work": "intervention sur le piège",
               "carry-trap": "prise de portage", "unladen-movement": "marche à mains vides",
               "independent-travel": "marche du voyageur"}
    limits = ["Création du projet ; aucune certification canonique 1:1 ni validation artistique humaine.",
              "Consultation d’une image fixe. Les règles, cadences et animations de la branche RTS ne sont pas importées ici."]
    for record in [*audit["sources"], *audit["frames"]]:
        original = record["file"] in sources
        job = jobs[record["jobId"]]
        assert job["retainedForRuntime"] is True
        raw = native(RTS, record)
        target = "public/game/clan-war/v242/sources/" + Path(record["file"]).name if original else record["file"]
        if original:
            publish(raw, RTS, record["file"], target)
        role = job.get("unitId") or job.get("travelerId") or job.get("propId", "")
        action = actions.get(job.get("actionSemantic"), "état du dispositif")
        facing = {"left": "gauche", "right": "droite"}.get(job.get("facing"), "")
        pose = ("Source originale de l’objet" if "propId" in job else "Planche statique originale") if original else f"Image {record['frameIndex'] + 1} · {action} {facing}".strip()
        label = f"{job['label']} · {action} {facing} · original".replace("  ", " ") if original else f"{job['label']} · {pose}"
        key = Path(record["file"]).stem if original else record["file"].removeprefix("public/game/clan-war/v242/").removesuffix(".png").replace("/", ":")
        identity = f"rts-v242-pr254:{'original' if original else 'runtime-image'}:{key}"
        asset = common_asset(identity, label, pack, RTS, 254, target, raw,
                             "decor" if not original and "propId" in job else "reference",
                             "rts-v242-originals" if original else "rts-v242-extracted-images", role, pose)
        asset.update({"sourcePath": record["file"], "sourceImageRole": "original" if original else "runtime-image",
                      "nativeNature": "original-source-png" if original else "published-geometric-crop",
                      "canonicalSubject": "Création du projet · " + job["label"], "canonicalState": pose,
                      "sourceNote": "PNG V242 publié, conservé octet pour octet. " +
                                    ("Original complet consultable." if original else "Découpe publiée reliée à son original ; rectangle, pivot et ancrages conservés dans le reçu producteur."),
                      "sourceLimits": limits.copy()})
        if job.get("travelerId"):
            asset["sourceLimits"].append("Voyageur humain adulte et non armé ; aucune association à un corps yautja, un recrutement ou un trophée.")
        if job.get("actionSemantic") == "carry-trap":
            asset["sourceLimits"].append("Les mains portent un espace vide ; le piège est un objet distinct. La galerie n’assemble pas automatiquement cette charge.")
        if original:
            refs = []
            for ref in record["references"]:
                path = ref["path"]
                line = subprocess.check_output(["git", "ls-tree", RTS, "--", path], cwd=ROOT, text=True).strip()
                assert line and line.split()[1] == "blob", path
                reference_tree[path] = {"path": path, "type": "blob", "sha": line.split()[2]}
                refs.append(git_url(RTS, path))
            asset["sourceReferences"] = refs
            asset["sourceReferenceBasis"] = "Références antérieures conservées dans la livraison productrice."
            if job.get("replaces"):
                asset["sourceLimits"].append("La correction conserve un lien de provenance vers l’essai gauche écarté pour ajout d’un anneau à la hanche ; cet essai n’est pas sélectionné.")
        else:
            source = sources[record["source"]]
            asset["sourceReferences"] = [{"id": "rts-v242-source:" + source["jobId"],
                "label": "Original · " + Path(source["file"]).name,
                "src": "/game/clan-war/v242/sources/" + Path(source["file"]).name,
                "sourcePath": source["file"], "sha256": source["sha256"],
                "width": source["width"], "height": source["height"],
                "publicationUrl": git_url(RTS, source["file"]), "publicationLabel": "Source publiée · PR254"}]
            asset["sourceReferenceBasis"] = "Original publié, rectangle, pivot et ancrages conservés dans le reçu producteur."
        assets.append(asset)
        selected.append({"id": identity, "sourceCommit": RTS, "sourcePath": record["file"],
                         "installedSourcePath": target, "producerRecord": record})
    rts_summary = {"selectedPngs": 68, "originalSources": 16, "originalSheets": 12, "originalObjects": 4, "runtimeImages": 52,
                   "unitPoses": 32, "travelerPoses": 16, "missionObjects": 4,
                   "originalBytes": sum(row["bytes"] for row in audit["sources"]),
                   "runtimeBytes": sum(row["bytes"] for row in audit["frames"]),
                   "uniqueNativeBytes": sum(row["bytes"] for row in assets), "publicOriginalCopies": 16,
                   "storedPngPaths": 84, "excludedProducerAttempts": 1, "newGenerations": 0,
                   "externalGameplayImported": False, "humanArtValidated": False, "canonCertified": False}
    rts_manifest = {"schema": "yautja.rts-v242-source-recovery.20261205.v1", "date": "2026-12-05",
                    "sourceDelivery": delivery(RTS, 254), "summary": rts_summary, "packs": [pack], "assets": assets}

    lot_pack = {"id": "customisation-lot13-pr257-sources-20261205",
                "label": "Customisation · LOT13 · Alpha et armes PHG", "version": "LOT13", "priority": 224,
                "archive": "Livraison Git PR257 · sélection LOT13", "insideArchive": None,
                "sha256": "", "pngEntriesImported": 3, "recordEntries": 3, "status": "source-library-review"}
    lot_assets = []
    body = next(row for row in bodies["assets"] if row["id"] == "classic-balanced-alpha-equipped-front-lot13")
    reviews = {row["id"]: row for row in weapon_review["images"]}
    for row in [body, *[next(row for row in arsenal["assets"] if row["id"] == key)
                       for key in ["viking-battle-axe-phg", "valkyrie-norse-hammer-phg"]]]:
        is_body = row["id"] == body["id"]
        review = next(item for item in body_review["assets"] if item["id"] == row["id"]) if is_body else reviews[row["id"]]
        path = "public" + row["src"]
        image_record = {**row, "bytes": review["nativeChecks"]["bytes"] if is_body else review["bytes"]}
        raw = native(LOT, image_record, path)
        label = row["label"] if is_body else review["labelFr"]
        pose = "Étude équipée de face" if is_body else "Arme entière · source statique"
        asset = common_asset("archive-20261205-lot13:" + row["id"], label, lot_pack, LOT, 257,
                             path, raw, "reference" if is_body else "equipment",
                             "customisation-lot13-body-studies" if is_body else "customisation-lot13-equipment",
                             "equipped-study" if is_body else "complete-weapon", pose)
        findings = list(review["findings"].values()) + review["limits"] if is_body else review["reviewFr"]
        asset.update({"sourceNote": row["note"] if is_body else next(item["note"] for item in arsenal["entries"] if item["id"] == row["id"]),
                      "sourceLimits": findings + ["Raccord à la galerie des sources. Les fonctions d’équipement, le combat et les sauvegardes de PR257 ne sont pas importés par cette fiche."],
                      "sourceAssetId": row["id"], "sourceStudyId": row.get("studyId", ""),
                      "sourceView": row.get("view", "central-production-render-upright"),
                      "canonicalSubject": "Alpha · tenue équipée NECA" if is_body else label,
                      "canonicalState": row.get("view", "default"), "fullBody": True,
                      "nativeNature": "generated-native-rgba", "sourceReferences": row["sourceUrls"],
                      "sourceReferenceBasis": "Références primaires documentées par le producteur ; photographies, rendus et limites conservés dans les reçus de production."})
        lot_assets.append(asset)
        selected.append({"id": asset["id"], "sourceCommit": LOT, "sourcePath": path,
                         "installedSourcePath": path, "producerRecord": row})
    lot_manifest = {"schema": "yautja.customisation-lot13-source-recovery.20261205.v1", "date": "2026-12-05",
                    "sourceDelivery": delivery(LOT, 257), "summary": {"selectedPngs": 3, "nativeBytes": 4552625,
                    "equipmentSources": 2, "bodyViewSources": 1, "newGenerationsRequested": 0,
                    "gameplayMergedFromPr257": False, "sourceImagesReplaced": 0,
                    "humanArtValidated": False, "oneToOneCertified": False}, "packs": [lot_pack], "assets": lot_assets}
    assert sum(row["bytes"] for row in assets + lot_assets) == 52256613
    assert len({row["sha256"] for row in assets + lot_assets}) == 71

    crop_checks = []
    for frame in audit["frames"]:
        source = Image.open(ROOT / frame["source"]).convert("RGBA")
        x, y, width, height = frame["sourceRect"]
        extracted = source.crop((x, y, x + width, y + height)).tobytes()
        current = Image.open(ROOT / frame["file"]).convert("RGBA").tobytes()
        assert current == extracted and sha256(current) == frame["rawPixelSha256"]
        crop_checks.append({"path": frame["file"], "source": frame["source"],
                            "sourceRect": frame["sourceRect"], "rawPixelSha256": sha256(current),
                            "decodedRgbaSamplesMatch": True})
    rejected = [{"sourceCommit": RTS, "sourcePath": row["source"], "reason": row["rejection"],
                 "selected": False, "copied": False} for row in audit["rejectedGenerations"]]
    rejected += [{"sourceCommit": LOT, "sourceAssetId": row["id"], "sourcePath": None,
                  "reason": row["reason"], "selected": False, "copied": False}
                 for row in body_review["assets"] if row.get("assetPath") is None]
    write_json("app/game/data/rtsV242SourceRecovery20261205.json", rts_manifest)
    write_json("app/game/data/archiveRecoveredCustomisationPr257Lot13.json", lot_manifest)
    write_json(OUT / "manifest.json", {"schema": "yautja.dlc-delta-recovery.20261205.v1", "date": "2026-12-05",
               "baselineCommit": BASE, "sourceDeliveries": [delivery(RTS, 254), delivery(LOT, 257)],
               "summary": {"selectedDistinctPngs": 71, "uniqueNativeBytes": 52256613,
                           "newPacks": 2, "publicOriginalCopies": 16, "newGenerations": 0},
               "selected": selected, "excluded": rejected, "publishedFiles": PUBLISHED,
               "referenceGitTree": list(reference_tree.values()),
               "limits": ["Exact file recovery does not confer artistic or canonical validation.",
                          "Only source viewing is connected; producer gameplay and saves stay on their branches."]})
    write_json(OUT / "image-integrity.json", {"schema": "yautja.dlc-delta-image-integrity.20261205.v1",
               "status": "PASS", "decoder": "Pillow; native files opened without saving pixels",
               "images": [inspect_image(asset) for asset in assets + lot_assets],
               "decodedCropChecks": crop_checks, "all52DecodedCropsMatchPublishedOriginals": True,
               "softwarePixelEdits": 0})
    print(json.dumps({"status": "PASS", "selectedPngs": 71, "uniqueNativeBytes": 52256613,
                      "publishedPaths": len(PUBLISHED), "decodedCrops": len(crop_checks)}))


if __name__ == "__main__":
    main()
