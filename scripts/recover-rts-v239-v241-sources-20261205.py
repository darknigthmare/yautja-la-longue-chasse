#!/usr/bin/env python3
"""Recover the producer's selected PNGs at one immutable Git commit.

Run from the target repository. The optional source checkout is read-only: every
input is read with `git show <commit>:<path>`, never from its working tree. This
script does not import the producer's gameplay code or execute its build scripts.
"""

import argparse
import hashlib
import io
import json
import subprocess
from pathlib import Path

from PIL import Image


SOURCE_COMMIT = "b82968a2bee16dd816a36ef13bf99f0d8d8fe4ab"
REPOSITORY = "darknigthmare/yautja-la-longue-chasse"
PRODUCTION = Path("production/rts-v239-v241-recovery-20261205")
CATALOGUE = Path("app/game/data/rtsV239V241SourceRecovery20261205.json")
VERSIONS = {
    239: (10, 31, "RTS V239 · attaques, canopée et proie"),
    240: (6, 20, "RTS V240 · pisteur et chargement"),
    241: (11, 29, "RTS V241 · artisans, portage et phare"),
}
EXCLUDED = {
    "art-source/clan-war-v240/u01-walk-left-original.png": "Prise anatomique incorrecte ; remplacée par la marche low-ready.",
    "art-source/clan-war-v240/u01-attack-left-original.png": "Prise anatomique incorrecte ; remplacée par l’attaque corrigée.",
    "art-source/clan-war-v240/cargo-winch-original.png": "Halo semi-transparent en damier ; remplacé par le treuil clean.",
}
DELIVERY = {
    "kind": "git-commit", "repository": REPOSITORY, "commit": SOURCE_COMMIT,
    "pullRequest": 254,
    "url": f"https://github.com/{REPOSITORY}/tree/{SOURCE_COMMIT}",
}
SEMANTICS = {
    "shield-bash": "frappe au bouclier", "wrist-blade-strike": "frappe aux lames de poignet",
    "ground-crossing": "traversée au sol", "ranged-attack": "attaque à distance",
    "scout-ranged-launcher": "tir au lanceur compact", "ranged-shot": "tir au lanceur compact",
    "carry-cargo": "portage", "cargo-haul": "traction", "artisan-work": "travail mécanique",
    "walk": "marche", "attack": "attaque", "work": "travail", "carry": "portage",
}


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def git_blob(data):
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


def write_exact(path, data):
    path = Path(path)
    if path.exists() and path.read_bytes() != data:
        raise ValueError(f"Refusing to overwrite differing content: {path}")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def write_json(path, value):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-repository", default=".")
    args = parser.parse_args()
    source_root = str(Path(args.source_repository).resolve())
    target_root = Path.cwd()
    if not (target_root / "app/game/data").is_dir():
        raise ValueError("Run from the target game repository")

    def source_bytes(path):
        return subprocess.check_output(["git", "-C", source_root, "show", f"{SOURCE_COMMIT}:{path}"])

    tree = {}
    for entry in subprocess.check_output(["git", "-C", source_root, "ls-tree", "-r", "-z", SOURCE_COMMIT]).split(b"\0"):
        if not entry:
            continue
        meta, name = entry.split(b"\t", 1)
        mode, kind, oid = meta.decode().split()
        tree[name.decode()] = {"mode": mode, "type": kind, "sha": oid}

    published, selected, assets, packs, excluded, png_checks, crop_checks = [], [], [], [], [], [], []
    reference_tree = {}
    version_summary = []

    def recover(path, destination=None):
        destination = path if destination is None else str(destination)
        data = source_bytes(path)
        expected = tree[path]
        if expected["type"] != "blob" or expected["sha"] != git_blob(data):
            raise ValueError(f"Source Git identity mismatch: {path}")
        write_exact(destination, data)
        published.append({"path": destination, "sourcePath": path, **expected,
                          "bytes": len(data), "sha256": sha256(data)})
        return data

    def reference_path(value):
        candidate = value
        if candidate not in tree and "/yautja/" in candidate:
            candidate = candidate.split("/yautja/", 1)[1]
        if candidate not in tree or tree[candidate]["type"] != "blob":
            raise ValueError(f"Reference does not resolve in the published source tree: {value}")
        reference_tree[candidate] = {"path": candidate, **tree[candidate]}
        return candidate

    for version, (source_count, frame_count, pack_label) in VERSIONS.items():
        prefix = f"art-source/clan-war-v{version}/"
        snapshot_root = PRODUCTION / "producer" / f"v{version}"
        metadata_paths = [prefix + name for name in ["README.md", "art-extraction-audit.json", "extraction-config.json"]]
        metadata_paths += sorted(path for path in tree if path.startswith(prefix) and path.endswith("generation-prompts.json"))
        metadata_paths += [f"app/game/data/clanWarUnitArtV{version}.json", f"app/game/data/clanWarMissionArtV{version}.json"]
        if version == 239:
            metadata_paths.append("app/game/data/clanWarFaunaArtV239.json")
        snapshots = {}
        for path in metadata_paths:
            destination = snapshot_root / Path(path).name
            data = recover(path, destination)
            if path.endswith(".json"):
                snapshots[Path(path).name] = json.loads(data)

        audit = snapshots["art-extraction-audit.json"]
        if len(audit["sources"]) != source_count or len(audit["frames"]) != frame_count:
            raise ValueError(f"Producer selection changed: V{version}")
        configs = {item["jobId"]: item for item in snapshots["extraction-config.json"]["sources"]}
        frame_metadata = {}
        families = snapshots[f"clanWarUnitArtV{version}.json"]["entries"]
        if version == 239:
            families += snapshots["clanWarFaunaArtV239.json"]["entries"]
        for family in families:
            for index, frame in enumerate(family["frames"]):
                frame_metadata["public" + frame["src"]] = {**family, "frameIndex": index}
        for prop in snapshots[f"clanWarMissionArtV{version}.json"]["terrain"]:
            frame_metadata["public" + prop["src"]] = prop
        sources = {item["file"]: item for item in audit["sources"]}
        pack_id = f"rts-v{version}-pr254-sources-20261205"
        packs.append({"id": pack_id, "label": pack_label, "version": f"V{version}", "priority": 280 + version - 239,
                      "archive": f"Livraison Git PR254 · {source_count} originaux et {frame_count} images extraites",
                      "insideArchive": None, "sha256": "", "pngEntriesImported": source_count + frame_count,
                      "recordEntries": source_count + frame_count, "status": "published-native-source-newly-connected"})
        before_bytes = sum(item["bytes"] for item in assets)

        for record in [*audit["sources"], *audit["frames"]]:
            path = record["file"]
            if path in EXCLUDED:
                raise ValueError(f"Rejected generation in selected inputs: {path}")
            original = path in sources
            image_role = "original" if original else "runtime-image"
            source_record = record if original else sources[record["source"]]
            related_frames = [item for item in audit["frames"] if item["source"] == path]
            meta = frame_metadata[related_frames[0]["file"] if original else path]
            semantic = meta.get("actionSemantic", meta.get("semantic", meta.get("motion", "état")))
            semantic_label = SEMANTICS.get(semantic, semantic)
            facing = {"left": "gauche", "right": "droite"}.get(meta.get("facing"), "")
            unit_id = meta.get("unitId", "")
            subject = meta["label"]
            if original and not meta.get("frames"):
                object_labels = [frame_metadata[item["file"]]["label"] for item in related_frames]
                subject = " / ".join(object_labels)
            state = "Planche statique originale" if original else f"Image {record.get('frameIndex', 0) + 1}/{len(meta.get('frames', [None]))} · {semantic}"
            label = f"{subject} · {semantic_label} {facing}".strip() if meta.get("frames") else subject
            label += " · original" if original else (f" · pose {record['frameIndex'] + 1}/4" if meta.get("frames") else "")
            local_path = f"public/game/clan-war/v{version}/sources/{Path(path).name}" if original else path
            data = recover(path)
            if local_path != path:
                recover(path, local_path)
            for key, actual in [("bytes", len(data)), ("sha256", sha256(data)), ("gitBlobSha1", git_blob(data))]:
                if record[key] != actual:
                    raise ValueError(f"Producer {key} mismatch: {path}")
            image = Image.open(io.BytesIO(data)).convert("RGBA")
            if list(image.size) != [record["width"], record["height"]]:
                raise ValueError(f"Dimensions mismatch: {path}")
            alpha = image.getchannel("A")
            histogram = alpha.histogram()
            if histogram[0] == 0 or sum(histogram[17:]) == 0:
                raise ValueError(f"No usable alpha or visible silhouette: {path}")
            png_checks.append({"path": local_path, "sha256": sha256(data), "gitBlob": git_blob(data),
                               "width": image.width, "height": image.height, "transparentPixels": histogram[0],
                               "meaningfulPixels": sum(histogram[17:]), "alphaExtrema": list(alpha.getextrema()),
                               "meaningfulBounds": alpha.point(lambda pixel: 255 if pixel > 16 else 0).getbbox()})
            if not original:
                parent = Image.open(target_root / record["source"]).convert("RGBA")
                x, y, width, height = record["sourceRect"]
                samples_match = parent.crop((x, y, x + width, y + height)).tobytes() == image.tobytes()
                if not samples_match:
                    raise ValueError(f"Published crop differs from original pixels: {path}")
                crop_checks.append({"path": path, "source": record["source"], "sourceRect": record["sourceRect"],
                                    "decodedRgbaSamplesMatch": True, "rawPixelSha256": sha256(image.tobytes())})

            id_suffix = Path(path).stem if original else path.split(f"/v{version}/", 1)[1].removesuffix(".png").replace("/", ":")
            identity = f"rts-v{version}-pr254:{image_role}:{id_suffix}"
            limits = ["Création du projet ; aucune certification canonique 1:1 ni validation artistique humaine.",
                      "Consultation d’une image fixe. Les règles, cadences et animations de la branche RTS ne sont pas importées ici."]
            review = source_record.get("visualReview", configs[source_record["jobId"]].get("review", configs[source_record["jobId"]].get("visualReview", {})))
            for key in ["continuityLimit", "anatomy", "objects", "shape"]:
                if review.get(key):
                    limits.append(review[key])
            if unit_id == "W3-U01":
                limits.append("U01 est une interprétation originale avec lanceur compact ; la marche gauche en prise basse à deux mains et la marche droite à une main n’ont pas de transition de prise dédiée.")
            if "/fauna/" in path or "understory-prey" in path:
                limits.append("Proie de sous-bois originale sans espèce canonique identifiée ; profils élevés 2,5D, pas un modèle biologique ni huit directions RTS.")
            original_path = source_record["file"]
            original_public = f"/game/clan-war/v{version}/sources/{Path(original_path).name}"
            reference_paths = [reference_path(item["path"]) for item in source_record.get("references", [])] if original else []
            if any(item in EXCLUDED for item in reference_paths):
                limits.append("Une référence de provenance pointe vers l’essai gauche écarté qui a servi de base à sa correction. Cet essai reste exclu de la sélection ; le lien ne le réactive pas.")
            references = [f"https://github.com/{REPOSITORY}/blob/{SOURCE_COMMIT}/{item}" for item in reference_paths] if original else [{
                "id": f"rts-v{version}-source:{Path(original_path).stem}", "label": f"Original · {Path(original_path).name}",
                "src": original_public, "sourcePath": original_path, "sha256": source_record["sha256"],
                "width": source_record["width"], "height": source_record["height"],
                "publicationUrl": f"https://github.com/{REPOSITORY}/blob/{SOURCE_COMMIT}/{original_path}",
                "publicationLabel": "Source publiée · PR254",
            }]
            asset = {"id": identity, "identityId": identity, "label": label, "packId": pack_id, "packLabel": pack_label,
                     "version": f"V{version} · PR254 · {SOURCE_COMMIT[:7]}", "priority": 280 + version - 239,
                     "preferredVersion": True, "kind": "decor" if "/terrain/" in path else "reference",
                     "groupId": f"rts-v{version}-" + ("originals" if original else ("mission-objects" if "/terrain/" in path else "poses")),
                     "groupLabel": f"RTS V{version} · " + ("sources originales" if original else "images indépendantes"),
                     "role": unit_id, "roleLabel": state, "lifeStage": "", "regionId": "", "morphotypeId": "", "masked": "",
                     "src": local_path.removeprefix("public"), "width": image.width, "height": image.height,
                     "bytes": len(data), "sha256": sha256(data), "sourceArchive": f"Livraison Git PR254 · V{version}",
                     "insideArchive": None, "sourcePath": path, "installedSourcePath": local_path,
                     "sourceStatus": "published-native-source-newly-connected", "producerStatus": "generated-unvalidated",
                     "pose": state, "motionStatus": "single-pose-static", "canonicalFidelity": "not-certified-1-to-1",
                     "sourceNote": f"PNG V{version} publié, conservé octet pour octet. " + ("Original complet consultable." if original else "Découpe publiée reliée à son original, sans nouvelle retouche ni nouvelle animation."),
                     "sourceLimits": limits, "supersedesIdentityId": "", "supersededByIdentityId": "",
                     "bodyComposition": "reference-image", "canonicalSubject": "Création du projet · " + subject,
                     "canonicalState": state, "fullBody": None,
                     "nativeNature": "original-source-png" if original else "published-geometric-crop",
                     "runtimeUse": "source-library-review", "selectionPolicy": "exact-current-selection-from-producer-manifest",
                     "sourceDelivery": DELIVERY, "sourceReferences": references,
                     "sourceReferenceBasis": "Références antérieures conservées par la livraison productrice." if original else "Original publié, rectangle et pivot conservés dans le reçu producteur.",
                     "sourceGitBlob": git_blob(data), "humanArtValidated": False, "canonCertified": False,
                     "animationReady": False, "rigReady": False, "sourceImageRole": image_role}
            assets.append(asset)
            selected.append({"id": identity, "path": local_path, "sourcePath": path,
                             "sourceImageRole": image_role, "producerAudit": str(snapshot_root / "art-extraction-audit.json"),
                             "producerRecord": record})
        version_summary.append({"version": version, "selectedPngs": source_count + frame_count,
                                "originalSources": source_count, "runtimeImages": frame_count,
                                "uniqueNativeBytes": sum(item["bytes"] for item in assets) - before_bytes})

    for path, reason in EXCLUDED.items():
        excluded.append({"sourcePath": path, "sourceGitBlob": tree[path]["sha"], "reason": reason,
                         "selected": False, "copied": False,
                         "sourceUrl": f"https://github.com/{REPOSITORY}/blob/{SOURCE_COMMIT}/{path}"})
    summary = {"selectedPngs": len(assets), "originalSources": 27, "runtimeImages": 80,
               "unitPoses": 56, "faunaPoses": 8, "missionObjects": 16,
               "originalBytes": sum(item["bytes"] for item in assets if item["sourceImageRole"] == "original"),
               "runtimeBytes": sum(item["bytes"] for item in assets if item["sourceImageRole"] == "runtime-image"),
               "uniqueNativeBytes": sum(item["bytes"] for item in assets), "publicOriginalCopies": 27,
               "storedPngPaths": 134, "excludedProducerAttempts": 3, "newGenerations": 0,
               "externalGameplayImported": False, "humanArtValidated": False, "canonCertified": False,
               "versions": version_summary}
    if len(assets) != 107 or len({item["sha256"] for item in assets}) != 107:
        raise ValueError("Unexpected PNG count or duplicate content")
    write_json(CATALOGUE, {"schema": "yautja.rts-v239-v241-source-recovery.20261205.v1", "date": "2026-12-05",
                           "sourceDelivery": DELIVERY, "summary": summary, "packs": packs, "assets": assets})
    write_json(PRODUCTION / "manifest.json", {"schema": "yautja.rts-v239-v241-recovery-receipt.20261205.v1",
        "date": "2026-12-05", "sourceDelivery": DELIVERY, "summary": summary, "catalogue": str(CATALOGUE),
        "selected": selected, "excluded": excluded, "publishedFiles": published,
        "referenceGitTree": sorted(reference_tree.values(), key=lambda entry: entry["path"]),
        "limits": ["Les preuves historiques copiées restent celles de PR254 ; elles ne certifient pas le fonctionnement de PR256.",
                   "Seuls les PNG sélectionnés et leurs documents de provenance sont repris ; aucun moteur, sauvegarde ou animation du producteur n’est activé.",
                   "Les trois essais V240 écartés restent consultables à leur commit source et ne sont ni copiés ni proposés dans la galerie."]})
    write_json(PRODUCTION / "verification.json", {"schema": "yautja.rts-v239-v241-recovery-verification.20261205.v1",
        "status": "PASS", "sourceCommit": SOURCE_COMMIT, "selectedPngs": len(assets),
        "sourceFilesVerified": len(published), "decodedPngChecks": png_checks, "decodedCropChecks": crop_checks,
        "allPublishedBytesMatchSourceGit": True, "all80DecodedCropsMatchPublishedOriginals": len(crop_checks) == 80,
        "browserVerified": False, "humanArtValidated": False, "canonCertified": False})
    print(json.dumps({"status": "PASS", "summary": summary, "sourceFiles": len(published)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
