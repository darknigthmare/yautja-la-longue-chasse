import datetime, hashlib, json, os, shutil, subprocess, zipfile
from pathlib import Path
ROOT = Path("/tmp/reserve-recovery")
spec = json.loads((ROOT / "spec.json").read_text())
SOURCE = spec["sourceCommit"]
TARGET = spec["targetBranch"]
PREFIX = "docs/qa/current-integration-20261208/"
DEST = Path(PREFIX)
def git(*args):
    return subprocess.check_output(["git", *args])
def digest(raw):
    return hashlib.sha256(raw).hexdigest()
def write_json(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")
assert git("rev-parse", "HEAD").decode().strip() == SOURCE
assert not git("status", "--porcelain", "-uno").strip()
remote_before = git("ls-remote", "--exit-code", "origin", "refs/heads/" + TARGET).decode().split()[0]
assert remote_before == SOURCE, "The target branch moved; do not replace another contribution."
root = json.loads((ROOT / "root-review.json").read_text())
secondary = json.loads((ROOT / "secondary-review.json").read_text())
meta = json.loads((ROOT / "remote-evidence.json").read_text())
assert root["status"] == "ROOT_INDEPENDENT_BYTE_REVIEW_PASS"
assert secondary["status"] == "INDEPENDENT_V113_BYTE_REVIEW_PASS"
assert root["sourceCommit"] == secondary["sourceCommit"] == SOURCE
assert root["candidate"] == secondary["candidate"]
assert root["zip"]["sha256"] == secondary["zipSha256"] == digest((ROOT / "candidate.zip").read_bytes())
assert secondary["sourceFingerprint"]["matchesOfficialLog"] is True
assert meta["run"]["head_sha"] == SOURCE and meta["run"]["conclusion"] == "success"
old = json.loads(git("show", SOURCE + ":" + PREFIX + "admission.json"))
assert old["sourceCommit"] == spec["previousGenerationSource"]
archive_name = old["sourceCommit"][:8]
archive = DEST / "history" / archive_name
archive.mkdir(parents=True, exist_ok=True)
records = []
for line in git("ls-tree", SOURCE + ":" + PREFIX.rstrip("/")).decode().splitlines():
    meta_row, name = line.split("\t", 1)
    mode, kind, oid = meta_row.split()
    if kind != "blob":
        continue
    data = git("cat-file", "blob", oid)
    output = archive / name
    assert not output.exists() or output.read_bytes() == data
    output.write_bytes(data)
    records.append({"path": PREFIX + name, "archive": "history/" + archive_name + "/" + name, "bytes": len(data), "sha256": digest(data), "gitBlob": oid})
with zipfile.ZipFile(ROOT / "candidate.zip") as z:
    def one(name):
        hits = [p for p in z.namelist() if p.endswith("/" + name)]
        assert len(hits) == 1
        return z.read(hits[0])
    raw = one("runtime-inputs.candidate.json")
    assert digest(raw) == root["candidate"]["sha256"]
    (DEST / "runtime-inputs.json").write_bytes(raw)
    for name in ["runtime-generator-receipt.json", "runtime-generator.log", "runtime-reproduction.log", "current-source-check.log", "consolidation-regressions.log"]:
        (DEST / name).write_bytes(one(name))
receipt = json.loads((DEST / "runtime-generator-receipt.json").read_text())
assert receipt["status"] == "CANDIDATE_GENERATED_NOT_ADMITTED" and receipt["admission"] == "pending-independent-review"
assert receipt["sourceCommit"] == SOURCE
zip_name = "official-artifact-" + SOURCE[:8] + ".zip"
shutil.copyfile(ROOT / "candidate.zip", DEST / zip_name)
for src, dst in [("root-review.json", "root-review.json"), ("secondary-review.json", "candidate-review.json"), ("root-delta-git-byte-checks.json", "candidate-git-byte-review.json"), ("official-jobs.json", "official-jobs.json"), ("official-job.log.gz", "official-job.log.gz"), ("official-job.receipt.json", "official-job.receipt.json"), ("source-check-recovery.log", "source-check-recovery.log")]:
    shutil.copyfile(ROOT / src, DEST / dst)
write_json(DEST / "remote-evidence.json", meta)
write_json(DEST / "previous-admission-archive.json", {
    "sourceCommit": SOURCE, "previousGenerationSource": old["sourceCommit"], "status": "PRESERVED_BYTE_FOR_BYTE",
    "files": records, "earlierHistoryDirectoriesUnchanged": True, "postAdmissionV274Unchanged": True
})
provenance = {
    "sourceCommit": SOURCE, "sourceTree": root["sourceTree"],
    "recoveryWorkflowCommit": os.environ["GITHUB_SHA"], "recoveryRunId": os.environ["GITHUB_RUN_ID"],
    "recoveryRunUrl": "https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/" + os.environ["GITHUB_RUN_ID"],
    "targetBranch": TARGET, "expectedPreviousHead": SOURCE,
    "reason": "Local executor became unavailable. The official candidate and two independent reviews run against the identical frozen source on a GitHub runner.",
    "applicationSourcesChanged": False, "testsDisabled": False, "artApprovalGranted": False,
    "rawCandidateReceiptPreserved": True, "fullPullRequestQualification": "PENDING"
}
write_json(DEST / "recovery-provenance.json", provenance)
write_json(DEST / "recovery-spec.json", spec)
entries = {e["path"] for e in json.loads(raw)["entries"]}
boundary = old.get("v17Boundary", {})
remaining = [p for p in old.get("v17RemainingDeclaredExclusions", boundary.get("declaredInventoryExclusions", [])) if p not in entries]
history = ["history/" + line.split("\t", 1)[1] for line in git("ls-tree", SOURCE + ":" + PREFIX + "history").decode().splitlines() if line.split("\t", 1)[0].split()[1] == "tree"]
evidence_names = [
    "root-review.json", "candidate-review.json", "candidate-git-byte-review.json", "runtime-inputs.json",
    "runtime-generator-receipt.json", "runtime-generator.log", "runtime-reproduction.log", "current-source-check.log",
    "consolidation-regressions.log", "remote-evidence.json", "previous-admission-archive.json", zip_name,
    "official-jobs.json", "official-job.log.gz", "official-job.receipt.json", "source-check-recovery.log", "recovery-provenance.json", "recovery-spec.json"
]
admission = {
    "schemaVersion": 1, "status": "ADMITTED_FOR_CURRENT_INTEGRATION",
    "reviewedAtUtc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "officialGenerator": "scripts/snapshot-runtime-v113.mjs", "sourceCommit": SOURCE, "sourceTree": root["sourceTree"],
    "retainedSourcePrHeads": len(root["sourceHeads"]), "sourceHeads": root["sourceHeads"],
    "remoteEvidence": meta, "rootReview": "root-review.json", "secondaryReview": "candidate-review.json",
    "candidate": root["candidate"], "comparisonToPreviousAdmission": secondary["comparisonToPreviousAdmission"],
    "currentSourceFingerprint": secondary["sourceFingerprint"], "sourceDeclaration": secondary["sourceDeclaration"],
    "generatorReceiptPreservedRaw": True,
    "previousAdmissionArchivedByteForByte": {"sourceCommit": SOURCE, "previousGenerationSource": old["sourceCommit"], "files": records},
    "earlierAdmissionHistoryPreservedByteForByte": sorted(p for p in history if p != "history/" + archive_name),
    "historical20261103InventoryUntouched": True, "postAdmissionV274Untouched": True,
    "admissionFolderExcludedFromInventory": True, "onlyAdmissionFolderChangedAfterGeneration": True,
    "v17RemainingDeclaredExclusions": remaining, "fullPrQualification": "PENDING_ON_ADMISSION_COMMIT",
    "humanArtReview": "NOT_GRANTED_BY_THIS_ADMISSION", "runtimeGameplayExecutedByThisAdmission": False,
    "scope": "Exact official V113 declared current runtime inputs, preserved Git objects, source ancestry and independently rehashed source fingerprint. Application CI, native journeys, deployment and human art approval remain separate.",
    "evidenceFiles": [{"path": name, "bytes": (DEST / name).stat().st_size, "sha256": digest((DEST / name).read_bytes())} for name in evidence_names],
    "limits": [
        "The official generator receipt remains raw CANDIDATE_GENERATED_NOT_ADMITTED. This admission is a separate later decision after two independent byte reviews.",
        "The official current inventory covers declared inputs, not every asset, all gameplay or artistic fidelity.",
        "Older clinical, browser, production and full-CI results retain their own source commit.",
        "The 32 frozen PR contributions through source PR303 are retained. Later source updates require a separate reviewed integration.",
        "Recovery used a runner because the local executor was offline. No local PASS from the interrupted attempt is claimed."
    ]
}
write_json(DEST / "admission.json", admission)
(DEST / "README.md").write_text(
    "# Inventaire courant admis — 32 contributions, 9 décembre 2026\n\n"
    + "Source officielle : " + SOURCE + ". Artefact " + str(spec["artifactId"]) + ", run " + str(spec["officialRunId"]) + ".\n\n"
    + "Deux revues indépendantes vérifient les octets, l'empreinte des sources et les 32 ascendances. "
    + str(root["candidate"]["files"]) + " entrées : " + str(root["unchangedRowsAndGitObjects"]) + " entrées et objets Git inchangés, " + str(root["changed"]) + " modifications déclarées ; aucun ajout ou retrait. "
    + "Le reçu brut du générateur conserve son statut de génération. admission.json porte la décision ultérieure.\n\n"
    + "Les anciens fichiers courants sont archivés octet pour octet dans history/2bb340e4 ; les autres historiques et post-admission-v274 restent inchangés.\n\n"
    + "La qualification applicative complète doit passer sur le commit publié avant fusion. Les anciennes preuves ne sont pas renommées ; aucune fidélité artistique 1:1 globale n'est accordée.\n\n"
    + "La reprise sur runner est documentée dans recovery-provenance.json. Elle ne modifie que ce dossier de preuves.\n"
)
subprocess.run(["git", "add", "--sparse", "--", PREFIX], check=True)
changes = git("diff", "--cached", "--name-only", "-z").split(b"\0")
assert changes and all(not p or p.decode().startswith(PREFIX) for p in changes)
assert git("rev-parse", ":" + PREFIX + "runtime-inputs.json").decode().strip() == root["candidate"]["gitBlob"]
assert not git("diff", "--name-only").strip(), "Unstaged tracked changes"
for record in records:
    archived = DEST / record["archive"]
    assert len(archived.read_bytes()) == record["bytes"] and digest(archived.read_bytes()) == record["sha256"]
subprocess.run(["git", "config", "user.name", "github-actions[bot]"], check=True)
subprocess.run(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"], check=True)
subprocess.run(["git", "commit", "-m", "qa: admit frozen Reserve source after independent remote byte reviews"], check=True)
head = git("rev-parse", "HEAD").decode().strip()
assert git("rev-parse", "HEAD^").decode().strip() == SOURCE
assert all(p.startswith(PREFIX) for p in git("diff", "--name-only", SOURCE, head).decode().splitlines())
expected = git("ls-remote", "--exit-code", "origin", "refs/heads/" + TARGET).decode().split()[0]
assert expected == SOURCE, "Target moved before publication; no force push."
subprocess.run(["git", "push", "origin", "HEAD:refs/heads/" + TARGET], check=True)
remote_after = git("ls-remote", "--exit-code", "origin", "refs/heads/" + TARGET).decode().split()[0]
assert remote_after == head
published = {"status": "ADMISSION_PUBLISHED", "source": SOURCE, "head": head, "tree": git("rev-parse", "HEAD^{tree}").decode().strip(), "targetBranch": TARGET, "archivedFiles": len(records), "changedPaths": len([p for p in changes if p]), "retainedSourcePrHeads": len(root["sourceHeads"]), "candidate": root["candidate"], "recoveryRunId": os.environ["GITHUB_RUN_ID"]}
write_json(ROOT / "published-admission.json", published)
print(json.dumps(published))
