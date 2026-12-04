"""Copy the pinned V238 source delivery, preserving all published PNG bytes.

Usage: python import-source-snapshot.py SOURCE_REPO --baseline-json BASELINE_JSON
No generator, extraction recipe, game engine or remote mutation is invoked.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil

here = Path(__file__).resolve().parent
root = here.parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("source_repo", type=Path)
parser.add_argument("--baseline-json", required=True, type=Path)
args = parser.parse_args()
published = json.loads((here / "source-files.json").read_text())
baseline = json.loads(args.baseline_json.read_text())
commit = published["sourceCommit"]
repository = published["sourceRepository"]
delivery = {"kind": "git-commit", "repository": repository, "commit": commit,
            "pullRequest": 254, "url": f"https://github.com/{repository}/tree/{commit}"}

def sha256(raw):
    return hashlib.sha256(raw).hexdigest()

def blob_sha(raw):
    return hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()

def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")

def copy_exact(source, destination):
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists():
        if destination.read_bytes() != source.read_bytes():
            raise RuntimeError(f"Refusing to overwrite an existing different file: {destination.relative_to(root)}")
    else:
        shutil.copyfile(source, destination)

# Validate every candidate before importing any part of the published delivery.
for entry in published["files"]:
    source = args.source_repo / entry["path"]
    if not source.is_file() or source.is_symlink():
        raise RuntimeError(f"Missing regular source file: {entry['path']}")
    raw = source.read_bytes()
    if len(raw) != entry["bytes"] or blob_sha(raw) != entry["sha"]:
        raise RuntimeError(f"Source differs from the published Git blob: {entry['path']}")
    target = root / entry["path"]
    if target.exists() and target.read_bytes() != raw:
        raise RuntimeError(f"Existing target differs: {entry['path']}")

known_tree = []
copied = []
for entry in published["files"]:
    source, target = args.source_repo / entry["path"], root / entry["path"]
    copy_exact(source, target)
    copied.append({**entry, "sha256": sha256(target.read_bytes())})
    known_tree.append({k: entry[k] for k in ("path", "mode", "type", "sha")})

audit_path = "art-source/clan-war-v238/art-extraction-audit.json"
audit = json.loads((root / audit_path).read_text())
source_by_path = {x["file"]: x for x in audit["sources"]}
source_labels = {
    "u17-carry-right-original": "Équipe d’extraction U17 · portage à droite · planche originale",
    "u17-carry-left-original": "Équipe d’extraction U17 · portage à gauche · planche originale",
    "u18-stabilize-original": "Soigneur U18 · stabilisation · planche originale",
    "relay-kit-original": "Relais et verrous · six états · planche originale",
    "root-bridge-original": "Pont de racines · source originale",
    "collapse-rubble-original": "Décombres d’effondrement · source originale",
    "coastal-transport-original": "Transport côtier · source originale",
}
for source in audit["sources"]:
    name = Path(source["file"]).name
    installed = "public/game/clan-war/v238/sources/" + name
    copy_exact(root / source["file"], root / installed)
    known_tree.append({"path": installed, "mode": "100644", "type": "blob", "sha": source["gitBlobSha1"]})
    source["servedPath"] = installed
    source["src"] = "/" + installed.removeprefix("public/")

pack_id = "rts-v238-pr254-sources-20261204"
pack_label = "RTS V238 · soutien et objets de mission"
assets = []
selected = []
for original, records in [(True, audit["sources"]), (False, audit["frames"])]:
    for record in records:
        path = record["file"]
        slug = path.removeprefix("art-source/clan-war-v238/" if original else "public/game/clan-war/v238/").removesuffix(".png").replace("/", ":")
        identifier = f"rts-v238-pr254:{'original' if original else 'image'}:{slug}"
        support = not original and "unitId" in record
        if original:
            label = source_labels[Path(path).stem]
            group, group_label = "rts-v238-originals", "RTS V238 · sept sources originales"
            pose = "Planche statique originale" if record.get("unitId") or "relay-kit" in path else "Objet statique original"
            source_refs = [f"https://github.com/{repository}/blob/{published['sourcePreviousCommit']}/{x['path']}" for x in record.get("references", [])]
            note = "Source originale V238 conservée octet pour octet. La galerie montre le PNG entier et ne lance pas ses gestes ni les règles RTS."
        elif support:
            direction = "gauche" if record["facing"] == "left" else "droite"
            role = "Équipe d’extraction U17 · portage" if record["unitId"] == "W3-U17" else "Soigneur U18 · stabilisation"
            label = f"{role} · {direction} · pose {record['frameIndex'] + 1}/4"
            group, group_label = "rts-v238-support", "RTS V238 · seize poses de soutien"
            pose = f"{record['actionSemantic']} · {direction} · image {record['frameIndex'] + 1}/4"
            note = "Image indépendante publiée en V238, issue d’une découpe géométrique de la planche liée. Elle est présentée comme une pose fixe dans cette galerie."
        else:
            label = record["label"]
            group, group_label = "rts-v238-mission-objects", "RTS V238 · neuf objets de mission"
            pose = record["id"]
            note = "Objet de mission V238, issu d’une découpe géométrique de la source liée. Le PNG est conservé sans redimensionnement, miroir ni reprise de son alpha."
        if not original:
            source = source_by_path[record["source"]]
            source_refs = [{"id": "rts-v238-source:" + Path(source["file"]).stem,
                            "label": source_labels[Path(source["file"]).stem], "src": source["src"],
                            "sourcePath": source["file"], "sha256": source["sha256"],
                            "width": source["width"], "height": source["height"],
                            "publicationUrl": f"https://github.com/{repository}/blob/{commit}/{source['file']}",
                            "publicationLabel": "PR254 · source V238 épinglée"}]
        installed = record["servedPath"] if original else path
        raw = (root / installed).read_bytes()
        assert sha256(raw) == record["sha256"] and blob_sha(raw) == record["gitBlobSha1"]
        limits = ["Création du projet ; aucune certification canonique 1:1 ni validation artistique humaine.",
                  "Consultation des sources uniquement. Les règles, cadences et animations de la branche RTS ne sont pas importées ici."]
        if record.get("unitId") == "W3-U17":
            limits.append("Deux porteurs et un patient couvert générique : ce groupe ne représente ni trois nouveaux personnages ni l’identité du patient réel.")
        if record.get("unitId") == "W3-U18":
            limits.append("Le patient soigné reste hors du sprite. Le geste correspond à un soin actif dans la livraison source.")
        if not original:
            limits.append("Le pivot et la hauteur de référence sont ceux de la livraison d’origine ; ils ne définissent pas de collision ou de placement dans cette galerie.")
        asset = {"id": identifier, "identityId": identifier, "label": label, "packId": pack_id, "packLabel": pack_label,
                 "version": "V238 · PR254 · a4c2465", "priority": 260, "preferredVersion": True,
                 "kind": "decor" if not original and not support else "reference", "groupId": group, "groupLabel": group_label,
                 "role": record.get("unitId", record.get("id", "")), "roleLabel": pose, "lifeStage": "",
                 "regionId": "", "morphotypeId": "", "masked": "", "src": "/" + installed.removeprefix("public/"),
                 "width": record["width"], "height": record["height"], "bytes": record["bytes"], "sha256": record["sha256"],
                 "sourceArchive": "Livraison Git PR254 · V238", "insideArchive": None, "sourcePath": path,
                 "installedSourcePath": installed, "sourceStatus": "published-native-source-newly-connected",
                 "producerStatus": "generated-unvalidated", "pose": pose, "motionStatus": "single-pose-static",
                 "canonicalFidelity": "not-certified-1-to-1", "sourceNote": note, "sourceLimits": limits,
                 "supersedesIdentityId": "", "supersededByIdentityId": "", "bodyComposition": "reference-image",
                 "canonicalSubject": "Création du projet · " + label, "canonicalState": pose, "fullBody": None,
                 "nativeNature": "original-source-png" if original else "published-geometric-crop",
                 "runtimeUse": "source-library-review", "selectionPolicy": "latest-selected-only", "sourceDelivery": delivery,
                 "sourceReferences": source_refs, "sourceReferenceBasis": "Références antérieures de la livraison RTS." if original else "Planche originale publiée, consultable sans modification.",
                 "sourceGitBlob": record["gitBlobSha1"], "humanArtValidated": False, "canonCertified": False,
                 "animationReady": False, "rigReady": False, "sourceImageRole": "original" if original else "runtime-image"}
        assets.append(asset)
        selected.append({"id": identifier, "sourcePath": path, "installedSourcePath": installed,
                         "imageRole": asset["sourceImageRole"], "bytes": record["bytes"], "sha256": record["sha256"],
                         "gitBlob": record["gitBlobSha1"], "width": record["width"], "height": record["height"],
                         "producerRecord": record})

summary = {"selectedPngs": 32, "originalSources": 7, "runtimeImages": 25, "supportPoses": 16, "missionObjects": 9,
           "originalBytes": 12068447, "runtimeBytes": 13297532, "uniqueNativeBytes": 25365979,
           "publicOriginalCopies": 7, "storedPngPaths": 39, "newGenerations": 0, "externalGameplayImported": False,
           "humanArtValidated": False, "canonCertified": False}
manifest = {"schema": "yautja.rts-v238-source-recovery.20261204.v1", "date": "2026-12-04", "sourceDelivery": delivery,
            "summary": summary, "packs": [{"id": pack_id, "label": pack_label, "version": "V238", "priority": 260,
              "archive": "Livraison Git PR254 · 7 originaux et 25 images runtime", "insideArchive": None, "sha256": "",
              "pngEntriesImported": 32, "recordEntries": 32, "status": "published-native-source-newly-connected"}], "assets": assets}
write_json(root / "app/game/data/rtsV238SourceRecovery20261204.json", manifest)
receipt = {"schema": "yautja.rts-v238-source-recovery.receipt.20261204.v1", "date": "2026-12-04", "baselineCommit": baseline["head"],
           "sourceDelivery": delivery, "summary": summary, "preservedLibraryRegistry": baseline,
           "publishedFiles": copied, "selected": selected, "sourceAudit": audit_path,
           "method": "Compare published Git tree metadata against each local source blob, then copy exact bytes. Copy seven originals into public sources for viewing; those copies reuse the same Git objects and are not seven extra images. No producer extraction or gameplay script is executed.",
           "limits": ["32 images comprise seven originals and 25 crops; they do not represent 32 characters.",
                      "The 515-file RTS branch inventory remains historical branch evidence; only this V238 delta is imported.",
                      "Producer README, scripts and QA are retained as source provenance, not as proof that its gameplay is merged or runnable here.",
                      "Generated project interpretations remain unvalidated by a human and uncertified as film-canon 1:1 art."]}
write_json(here / "manifest.json", receipt)
write_json(here / "known-tree.json", known_tree)
print(json.dumps({"images": len(assets), "publishedPaths": len(copied), "knownTreeEntries": len(known_tree), "summary": summary}))
