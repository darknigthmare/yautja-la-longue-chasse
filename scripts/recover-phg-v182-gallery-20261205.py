#!/usr/bin/env python3
"""Expose the pinned V182 draft archive for historical source review.

--write restores missing tracked inputs from the published baseline and writes
only the enumerated source copies, gallery manifest and integrity receipts.
--check reads installed files only: no restoration, Git calls or filesystem writes.
Neither mode edits pixels, grants equipment, changes saves or certifies artwork.
Requires the project's available Python/Pillow environment.
"""

import sys

sys.dont_write_bytecode = True

import argparse
import hashlib
import io
import json
from pathlib import Path
import subprocess
import zipfile

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE_COMMIT = "c452d231de2a7b9f6fc230d3723c43e55bad164e"
REPOSITORY = "darknigthmare/yautja-la-longue-chasse"
GIT_URL = f"https://github.com/{REPOSITORY}/blob/{SOURCE_COMMIT}/"
ARCHIVE = "YAUTJA_PHG_V182_JOTUN_SHOCK_GAUNTLET_DRAFT.zip"
ARCHIVE_SHA256 = "f345ca9cabe4a91841c221ad77d3efe2f2d29d7814fe0c4567f7f07da668fff3"
ARCHIVE_BYTES = 3454724
PACK_ID = "phg-v182-archive-sources-20261205"
PACK_LABEL = "PHG V182 · Shock Gauntlet · archive provisoire"
PUBLIC_ROOT = "public/game/dlc-recovery/phg-v182-20261205"
RECEIPT_ROOT = "production/dlc-v182-recovery-20261205"
GALLERY_PATH = "app/game/data/phgV182ArchiveRecovery20261205.json"
FORGE_PREVIEW = "public/game/assets/v182/draft/jotun-shock-gauntlet-3q.png"
ORIGINAL = "sprites/jotun-shock-gauntlet-original-3q-alpha-DRAFT.png"
PREVIEW = "sprites/shock-gauntlet-3q-draft-preview-384x256.png"
RED_MASK = "vfx/shock-gauntlet-emissive-red-mask-study.png"
PHASE_04 = "vfx/shock-gauntlet-light-pulse-phase-04.png"
OFFICIAL_INFO = "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412"

PART_BLOBS = [
    "e397cea66fa3258b129d7a93d8fc419a969c97b3",
    "bf93cbf57348a078bdfbfbaf69ece14f32d94a98",
    "7285d7babe958c4f5725f5d74c3a63c2a045d7ff",
    "e204b3ac83c2541c731c2b16e780db2895b644df",
    "f74e2c5c3975a2840f28c89d205ff25978299551",
    "3bf24f839434501451d60f5c235fc241d619d62c",
]
INPUT_BLOBS = {
    f"art-source/phg-v182/archive/{ARCHIVE}.part{i:02}": blob
    for i, blob in enumerate(PART_BLOBS, 1)
}
INPUT_BLOBS.update({
    "docs/customization/phg-v182/README.md": "d29d4749a76a238e7fb9d4be5326139675327361",
    "docs/customization/phg-v182/CONTINUATION_STATE.json": "f19d198410ebda8e114a8cac6ecc5859e9e94db8",
    "scripts/restore-phg-v182-candidates.mjs": "446f0f7e7830abd8e420784bd9c4c6e61a567f88",
    FORGE_PREVIEW: "056c687914e8f0c3ff3c006e41a5aec4770783f6",
})

# The fixed allowlist prevents a changed ZIP from adding unreviewed output paths.
# Values: stable suffix, French label, kind, role, role label, production relation.
ENTRIES = {
    ORIGINAL: (
        "original-3q", "Shock Gauntlet · concept V182 en trois quarts",
        "equipment", "draft-equipment-concept", "Concept source · trois quarts",
        "historical-generated-concept-with-software-matte",
    ),
    PREVIEW: (
        "preview-384x256", "Shock Gauntlet · aperçu V182 de la forge",
        "reference", "reduced-preview", "Aperçu réduit · 384 × 256",
        "reduced-preview-of-historical-matted-concept",
    ),
    RED_MASK: (
        "red-emissive-mask", "Shock Gauntlet · étude du masque rouge",
        "reference", "emissive-mask-study", "Masque lumineux dérivé",
        "color-mask-derived-from-historical-matted-concept",
    ),
    **{
        f"vfx/shock-gauntlet-light-pulse-phase-{i:02}.png": (
            f"light-pulse-{i:02}", f"Shock Gauntlet · étude de lumière {i}/4",
            "reference", "alpha-pulse-study", f"Variante d’alpha · phase {i}/4",
            "alpha-scaled-mask-derived-from-historical-matted-concept",
        ) for i in range(1, 5)
    },
    "studies/emitter-front-CROP-ONLY.png": (
        "emitter-crop-only", "Shock Gauntlet · découpe partielle de l’émetteur",
        "equipment", "crop-only-study", "Découpe de travail · émetteur",
        "partial-crop-of-historical-matted-concept",
    ),
    "studies/visible-lower-crank-CROP-ONLY.png": (
        "lower-crank-crop-only", "Shock Gauntlet · découpe de la manivelle basse",
        "equipment", "crop-only-study", "Découpe de travail · manivelle basse",
        "partial-crop-of-historical-matted-concept",
    ),
    "studies/visible-upper-crank-CROP-ONLY.png": (
        "upper-crank-crop-only", "Shock Gauntlet · découpe de la manivelle haute",
        "equipment", "crop-only-study", "Découpe de travail · manivelle haute",
        "partial-crop-of-historical-matted-concept",
    ),
}
AUXILIARY = ["README.md", "manifest-v182.json", "PREVIEW_V182.jpg"]
NATIVE_NATURE = (
    "Historical generated RGB concept with a baked checkerboard removed by "
    "software matte segmentation before V182 publication; exact archived bytes "
    "recovered here, not a native transparent imagegen output."
)
LIMITS = [
    "Archive provisoire V182 du 30 novembre 2026 ; récupération des octets existants, sans nouvelle génération ni retouche.",
    "Une illustration source et neuf dérivés techniques : dix chemins PNG, neuf contenus distincts, pas dix armes indépendantes.",
    "La source générée avait un damier RGB incrusté ; le détourage logiciel historique est conservé et n’est pas présenté comme un alpha natif de génération.",
    "Les deux manivelles et l’émetteur sont des découpes partielles du même concept ; les surfaces masquées, pivots et vues opposées restent à produire.",
    "Le masque rouge et ses variantes d’alpha sont des études de lumière, pas une animation ultrasonique Hunting Grounds.",
    "Proportions, matériaux, implantation et mécanique non certifiés conformes à PHG ; aucune validation artistique humaine, aucun rig ni animation prête.",
    "Consultation historique uniquement : aucun équipement, statistique, déblocage, corps PNJ, comportement ou changement de sauvegarde.",
    "L’étude représente un équipement isolé ; elle ne remplace ni Grendel du film, ni le corps Jotun PHG, ni la tentative refusée du 5 décembre.",
]


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def git_blob(data):
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def write_exact(path, data):
    destination = ROOT / path
    if destination.exists() and destination.read_bytes() == data:
        return
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(data)


def read_inputs(write):
    inputs = {}
    for path, expected_blob in INPUT_BLOBS.items():
        location = ROOT / path
        if location.is_file():
            data = location.read_bytes()
        else:
            require(write, f"Missing installed input: {path}; run --write first")
            # Only --write may fetch/materialize a missing sparse-checkout input.
            data = subprocess.check_output(
                ["git", "show", f"{SOURCE_COMMIT}:{path}"], cwd=ROOT,
            )
        require(git_blob(data) == expected_blob, f"Pinned input changed: {path}")
        inputs[path] = data
    return inputs


def alpha_report(path, data):
    with Image.open(io.BytesIO(data)) as image:
        image.load()
        require(image.format == "PNG" and image.mode == "RGBA", f"Not RGBA PNG: {path}")
        alpha = image.getchannel("A")
        histogram = alpha.histogram()
        total = image.width * image.height
        require(histogram[0] > 0 and sum(histogram[1:]) > 0, f"Empty or opaque alpha: {path}")
        bounds = {}
        margins = {}
        for threshold in (1, 8):
            bbox = alpha.point(lambda value: 255 if value >= threshold else 0).getbbox()
            require(bbox is not None, f"No visible pixels at alpha {threshold}: {path}")
            bounds[f"alphaAtLeast{threshold}"] = list(bbox)
            margins[f"alphaAtLeast{threshold}"] = {
                "left": bbox[0], "top": bbox[1],
                "right": image.width - bbox[2], "bottom": image.height - bbox[3],
            }
        border = {
            "top": alpha.crop((0, 0, image.width, 1)).tobytes(),
            "right": alpha.crop((image.width - 1, 0, image.width, image.height)).tobytes(),
            "bottom": alpha.crop((0, image.height - 1, image.width, image.height)).tobytes(),
            "left": alpha.crop((0, 0, 1, image.height)).tobytes(),
        }
        return {
            "archivePath": path, "bytes": len(data), "sha256": sha256(data),
            "width": image.width, "height": image.height, "format": image.format,
            "mode": image.mode, "decoded": True,
            "fullyTransparentPixels": histogram[0], "visiblePixels": total - histogram[0],
            "fullyOpaquePixels": histogram[255], "partialAlphaPixels": sum(histogram[1:255]),
            "fullyTransparentFraction": round(histogram[0] / total, 8),
            "alphaExtrema": list(alpha.getextrema()),
            "alphaBoundsExclusive": bounds, "marginsPixels": margins,
            "edgeMaxAlpha": {side: max(values) for side, values in border.items()},
            "edgePixelsAtAlpha8": {side: sum(v >= 8 for v in values) for side, values in border.items()},
            "frameScope": "partial-source-crop" if path.startswith("studies/") else "archived-canvas",
            "frameAssessment": "Measured bounds and occupied edges retained without recropping; not proof of complete hidden geometry or artistic approval.",
        }


def record_id(path):
    return "phg-v182-archive-20261205:" + ENTRIES[path][0]


def public_path(path):
    return f"{PUBLIC_ROOT}/{path}"


def public_src(path):
    return public_path(path).removeprefix("public")


def build_outputs(inputs):
    part_paths = list(INPUT_BLOBS)[:6]
    parts = [inputs[path] for path in part_paths]
    for index, data in enumerate(parts):
        require(len(data) == (589824 if index < 5 else 505604), f"Wrong segment size: {index + 1}")
    archive = b"".join(parts)
    require(len(archive) == ARCHIVE_BYTES and sha256(archive) == ARCHIVE_SHA256, "Archive byte identity mismatch")
    outputs = {}
    with zipfile.ZipFile(io.BytesIO(archive)) as bundle:
        require(len(bundle.namelist()) == 13, "Unexpected ZIP entry count")
        require(set(bundle.namelist()) == set(ENTRIES) | set(AUXILIARY), "Unexpected ZIP paths")
        require(bundle.testzip() is None, "ZIP CRC mismatch")
        member_bytes = {path: bundle.read(path) for path in bundle.namelist()}
    producer = json.loads(member_bytes["manifest-v182.json"])
    require(producer["visualCertification1to1"] is False, "Unexpected producer certification")
    require(producer["gameplayIntegrated"] is False and producer["gameplayEquipmentUnlock"] is False, "Unexpected gameplay admission")
    require(len(producer["files"]) == 10, "Unexpected producer PNG count")
    require({item["path"] for item in producer["files"]} == set(ENTRIES), "Producer PNG paths differ")
    producer_by_path = {item["path"]: item for item in producer["files"]}
    image_reports = []
    for path in ENTRIES:
        data = member_bytes[path]
        item = producer_by_path[path]
        require(len(data) == item["sizeBytes"] and sha256(data) == item["sha256"], f"Producer hash mismatch: {path}")
        report = alpha_report(path, data)
        require([report["width"], report["height"]] == [item["width"], item["height"]], f"Producer size mismatch: {path}")
        image_reports.append(report)
        outputs[public_path(path)] = data
    require(member_bytes[PREVIEW] == inputs[FORGE_PREVIEW], "Forge preview differs from archive")
    require(member_bytes[PHASE_04] == member_bytes[RED_MASK], "Known phase-04 duplicate changed")
    require(len({sha256(member_bytes[path]) for path in ENTRIES}) == 9, "Unexpected distinct PNG count")
    for path in AUXILIARY:
        outputs[f"{RECEIPT_ROOT}/source/{path}"] = member_bytes[path]
    with Image.open(io.BytesIO(member_bytes["PREVIEW_V182.jpg"])) as preview_jpg:
        preview_jpg.load()
        auxiliary_preview = {"width": preview_jpg.width, "height": preview_jpg.height, "mode": preview_jpg.mode, "format": preview_jpg.format, "decoded": True}

    delivery = {
        "kind": "published-git-baseline", "repository": REPOSITORY,
        "commit": SOURCE_COMMIT, "pullRequest": 256,
        "url": f"https://github.com/{REPOSITORY}/tree/{SOURCE_COMMIT}",
    }
    summary = {
        "originalConcepts": 1, "derivativePngs": 9, "archivePngEntries": 10,
        "distinctPngContents": 9, "historicalRecords": 10, "preferredRecords": 0,
        "archiveBytes": ARCHIVE_BYTES, "pngEntryBytes": sum(len(member_bytes[p]) for p in ENTRIES),
        "distinctPngBytes": sum(len(data) for data in {sha256(member_bytes[p]): member_bytes[p] for p in ENTRIES}.values()),
        "sourceAuxiliaryFiles": 3, "newGenerations": 0, "pixelTransformationsDuringRecovery": 0,
        "humanArtValidated": False, "canonCertified": False, "animationReady": False,
        "rigReady": False, "gameplayIntegrated": False, "gameplayEquipmentUnlock": False,
    }
    original_reference = {
        "id": record_id(ORIGINAL), "label": "Concept V182 complet · source historique détourée",
        "src": public_src(ORIGINAL), "sourcePath": ORIGINAL,
        "sha256": producer_by_path[ORIGINAL]["sha256"],
        "width": 1510, "height": 1010,
        "publicationUrl": GIT_URL + "docs/customization/phg-v182/README.md",
        "publicationLabel": "Cahier de réception V182",
    }
    records = []
    for path, (_, label, kind, role, role_label, relation) in ENTRIES.items():
        item = producer_by_path[path]
        note = "Étude historique V182, conservée pour consultation. "
        if path == ORIGINAL:
            note += "Un seul concept d’équipement généré, détouré logiciellement avant archivage. Géométrie PHG non certifiée ; source complète à comparer aux références officielles."
        elif path == PREVIEW:
            note += "Réduction du même concept, identique à l’aperçu déjà affiché dans la forge PHG. Aucune nouvelle arme ni nouvelle pose."
        elif path.startswith("studies/"):
            note += "Découpe partielle CROP-ONLY du même concept ; les surfaces cachées ne sont pas reconstruites et la pièce n’est pas prête pour un rig."
        else:
            note += "Étude d’émission dérivée du même concept. Les phases modifient l’alpha du masque lumineux et ne constituent pas une animation ultrasonique PHG."
        if path in (RED_MASK, PHASE_04):
            note += " Le masque rouge et la phase 04 partagent exactement les mêmes octets."
        record = {
            "id": record_id(path), "identityId": record_id(path), "label": label,
            "packId": PACK_ID, "packLabel": PACK_LABEL, "version": "V182 · 2026-11-30",
            "priority": 182, "preferredVersion": False, "kind": kind,
            "groupId": "phg-v182-historical-shock-gauntlet", "groupLabel": PACK_LABEL,
            "role": role, "roleLabel": role_label, "lifeStage": "", "regionId": "",
            "morphotypeId": "", "masked": "", "src": public_src(path),
            "width": item["width"], "height": item["height"], "bytes": item["sizeBytes"],
            "sha256": item["sha256"], "sourceArchive": ARCHIVE, "insideArchive": None,
            "sourcePath": path, "archiveEntry": path, "installedSourcePath": public_path(path),
            "sourceArchiveSha256": ARCHIVE_SHA256, "sourceManifestPath": "manifest-v182.json",
            "sourceStatus": "historical-draft", "producerStatus": item["status"],
            "pose": role_label, "motionStatus": "single-pose-static",
            "canonicalFidelity": "not-certified-1-to-1", "sourceNote": note,
            "supersedesIdentityId": "", "supersededByIdentityId": "",
            "canonicalSubject": "Jotun PHG · étude de Shock Gauntlet V182",
            "canonicalState": "historical-draft", "fullBody": False,
            "bodyComposition": "reference-image", "nativeNature": NATIVE_NATURE,
            "derivationType": relation, "derivedFromIdentityId": "" if path == ORIGINAL else record_id(ORIGINAL),
            "duplicateContentOfIdentityId": record_id(RED_MASK) if path == PHASE_04 else "",
            "runtimeUse": "source-library-review", "selectionPolicy": "historical-draft-review-only",
            "sourceDelivery": delivery,
            "humanArtValidated": False, "canonCertified": False, "animationReady": False,
            "rigReady": False, "gameplayIntegrated": False, "gameplayEquipmentUnlock": False,
            "archiveSelectionReason": "Archive provisoire : étude V182 non validée, consultable avec les versions historiques ; aucune admission à l’équipement ou au combat.",
            "archiveSelectionCommit": SOURCE_COMMIT, "sourceLimits": LIMITS,
            "sourceReferences": [GIT_URL + "docs/customization/phg-v182/README.md", GIT_URL + "docs/customization/phg-v182/CONTINUATION_STATE.json", OFFICIAL_INFO] if path == ORIGINAL else [original_reference],
            "sourceReferenceBasis": "Le cahier V182 décrit la création et ses transformations historiques ; l’annonce IllFonic documente l’équipement, sans certifier les pixels du concept." if path == ORIGINAL else "Comparaison au même concept V182 archivé, pas à une nouvelle vue officielle ni à un autre personnage.",
        }
        records.append(record)

    gallery = {
        "schema": "yautja.phg-v182-archive-recovery.20261205.v1", "date": "2026-12-05",
        "artProductionDate": "2026-11-30", "sourceDelivery": delivery, "summary": summary,
        "packs": [{
            "id": PACK_ID, "label": PACK_LABEL, "version": "V182", "priority": 182,
            "archive": ARCHIVE, "insideArchive": None, "sha256": ARCHIVE_SHA256,
            "pngEntriesImported": 10, "recordEntries": 10, "status": "historical-draft",
        }],
        "assets": records,
    }
    input_receipts = [{
        "path": path, "gitBlobSha1": INPUT_BLOBS[path], "sha256": sha256(data),
        "bytes": len(data), "sourceCommit": SOURCE_COMMIT,
    } for path, data in inputs.items()]
    import_receipt = {
        "schema": "yautja.phg-v182-recovery-import.20261205.v1", "date": "2026-12-05",
        "sourceDelivery": delivery, "historicalProducerPullRequest": 232,
        "summary": summary, "archive": {"name": ARCHIVE, "sha256": ARCHIVE_SHA256, "bytes": ARCHIVE_BYTES, "segments": 6, "zipEntries": 13, "crc": "passed"},
        "pinnedInputs": input_receipts,
        "sourceDocuments": ["docs/customization/phg-v182/README.md", "docs/customization/phg-v182/CONTINUATION_STATE.json", "scripts/restore-phg-v182-candidates.mjs", "production/dlc-delta-recovery-20261205/art-reference-audit/JOTUN_REFERENCE_AUDIT.md"],
        "archiveMembers": [{
            "archiveEntry": path, "bytes": len(member_bytes[path]), "sha256": sha256(member_bytes[path]),
            "installedPath": public_path(path) if path in ENTRIES else f"{RECEIPT_ROOT}/source/{path}",
            "galleryRecordId": record_id(path) if path in ENTRIES else None,
            "producerRecord": producer_by_path.get(path),
        } for path in [*ENTRIES, *AUXILIARY]],
        "existingForgePreview": {"path": FORGE_PREVIEW, "sha256": sha256(inputs[FORGE_PREVIEW]), "gitBlobSha1": INPUT_BLOBS[FORGE_PREVIEW], "matchesArchiveEntry": PREVIEW, "byteIdentical": True, "changed": False},
        "duplicateContentGroups": [{"archiveEntries": [RED_MASK, PHASE_04], "sha256": producer_by_path[RED_MASK]["sha256"], "reason": "Historical phase 04 uses the same full-alpha emission mask."}],
        "decision": "Expose all ten draft file identities only in historical source review; keep the two equal byte contents explicit and preserve all previous selection decisions.",
        "nativeNature": NATIVE_NATURE, "limitations": LIMITS,
    }
    integrity = {
        "schema": "yautja.phg-v182-recovery-image-integrity.20261205.v1", "date": "2026-12-05",
        "sourceCommit": SOURCE_COMMIT, "status": "PASS", "archiveSha256": ARCHIVE_SHA256,
        "checks": {"archiveByteIdentity": True, "zipCrc": True, "allProducerFileHashes": True, "allProducerDimensions": True, "allPngsDecodedRgba": True, "allHaveTransparentAndVisiblePixels": True, "forgePreviewByteIdentity": True, "knownDuplicateByteIdentity": True, "pixelTransformations": 0},
        "counts": {"pngPaths": 10, "distinctPngContents": 9, "sourceConcepts": 1, "derivatives": 9, "auxiliaryFiles": 3},
        "images": image_reports, "auxiliaryJpeg": {"archivePath": "PREVIEW_V182.jpg", **auxiliary_preview},
        "scope": "Archive recovery and decoded pixel integrity only; no human artistic validation, canonical certification, animation or gameplay admission.",
    }
    outputs[GALLERY_PATH] = json_bytes(gallery)
    outputs[f"{RECEIPT_ROOT}/manifest.json"] = json_bytes(import_receipt)
    outputs[f"{RECEIPT_ROOT}/image-integrity.json"] = json_bytes(integrity)
    return outputs, summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true", help="Restore pinned inputs and generate the enumerated outputs")
    mode.add_argument("--check", action="store_true", help="Verify installed inputs and outputs without writing or invoking Git")
    args = parser.parse_args()
    inputs = read_inputs(args.write)
    outputs, summary = build_outputs(inputs)
    if args.write:
        # All archive, manifest, dimension and alpha checks completed before writes.
        for path, data in inputs.items():
            if not (ROOT / path).exists():
                write_exact(path, data)
        for path, data in outputs.items():
            write_exact(path, data)
    mismatches = [path for path, data in outputs.items() if not (ROOT / path).is_file() or (ROOT / path).read_bytes() != data]
    require(not mismatches, "Recovery outputs differ: " + ", ".join(mismatches))
    print(json.dumps({"status": "PASS", "mode": "write" if args.write else "check", "outputFiles": len(outputs), **summary}, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, zipfile.BadZipFile, subprocess.CalledProcessError) as error:
        print(f"PHG V182 recovery failed: {error}", file=sys.stderr)
        sys.exit(1)
