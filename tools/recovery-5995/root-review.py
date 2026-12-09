import hashlib, json, re, subprocess, zipfile
from pathlib import Path, PurePosixPath

FOLDER = Path("/tmp/reserve-recovery")
spec = json.loads((FOLDER / "spec.json").read_text())
SOURCE = spec["sourceCommit"]
PREVIOUS = spec["previousAdmission"]
RUN = spec["officialRunId"]
ARTIFACT = spec["artifactId"]
ZIP_SHA = spec["zipSha256"]
ALLOWED = set(spec["allowedChangedPaths"])
assert len(ALLOWED) <= 3 and len(ALLOWED) == len(spec["allowedChangedPaths"])
PREFIX = "docs/qa/current-integration-20261208/"
def git(*args):
    return subprocess.check_output(["git", *args])
def sha(raw):
    return hashlib.sha256(raw).hexdigest()
def blob(raw):
    return hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()
def tree(ref):
    result = {}
    for row in git("ls-tree", "-r", "-z", ref).split(b"\0"):
        if row:
            meta, path = row.split(b"\t", 1)
            mode, kind, oid = meta.decode().split()
            result[path.decode()] = (mode, kind, oid)
    return result
assert git("rev-parse", "HEAD").decode().strip() == SOURCE
assert not git("status", "--porcelain", "-uno").strip()
meta = json.loads((FOLDER / "remote-evidence.json").read_text())
jobs = json.loads((FOLDER / "official-jobs.json").read_text())
assert meta["run"]["id"] == RUN and meta["run"]["head_sha"] == SOURCE
assert meta["run"]["status"] == "completed" and meta["run"]["conclusion"] == "success"
assert meta["artifact"]["id"] == ARTIFACT and meta["artifact"]["digest"] == "sha256:" + ZIP_SHA
assert meta["artifact"]["workflow_run"]["head_sha"] == SOURCE
official = next(j for j in jobs["jobs"] if j["id"] == spec["officialJobId"])
assert official["status"] == "completed" and official["conclusion"] == "success"
assert all(s["conclusion"] == "success" for s in official["steps"] if s["status"] == "completed" and s["name"].startswith(("Generate", "Verify", "Check")))
zip_raw = (FOLDER / "candidate.zip").read_bytes()
assert len(zip_raw) == meta["artifact"]["size_in_bytes"] == spec["zipBytes"]
assert sha(zip_raw) == ZIP_SHA
with zipfile.ZipFile(FOLDER / "candidate.zip") as z:
    assert z.testzip() is None
    assert len(z.namelist()) == len(set(z.namelist()))
    for name in z.namelist():
        path = PurePosixPath(name)
        assert not path.is_absolute() and ".." not in path.parts
    def one(name):
        hits = [p for p in z.namelist() if p.endswith("/" + name)]
        assert len(hits) == 1, (name, hits)
        return z.read(hits[0])
    raw = one("runtime-inputs.candidate.json")
    receipt_raw = one("runtime-generator-receipt.json")
    source_log = one("current-source-check.log").decode()
    regression_log = one("consolidation-regressions.log").decode()
    for name in ["runtime-generator.log", "runtime-reproduction.log", "current-source-check.log", "consolidation-regressions.log"]:
        (FOLDER / name).write_bytes(one(name))
candidate = json.loads(raw)
receipt = json.loads(receipt_raw)
assert receipt["sourceCommit"] == SOURCE and receipt["workflowRunId"] == str(RUN) and receipt["workflowRunAttempt"] == "1"
assert receipt["status"] == "CANDIDATE_GENERATED_NOT_ADMITTED" and receipt["admission"] == "pending-independent-review"
assert receipt["exitCode"] == 0 and receipt["officialGenerator"] == "scripts/snapshot-runtime-v113.mjs"
assert receipt["committedInventoryUnchanged"] and not receipt["admittedInventorySelfReference"]
assert receipt["bytes"] == len(raw) and receipt["sha256"] == sha(raw) and receipt["gitBlob"] == blob(raw)
rows = {e["path"]: e for e in candidate["entries"]}
assert len(rows) == len(candidate["entries"]) == candidate["files"] == receipt["runtimeFiles"] == spec["expectedEntries"]
assert sum(e["bytes"] for e in rows.values()) == candidate["bytes"] == receipt["runtimeBytes"]
for name, entry in rows.items():
    path = PurePosixPath(name)
    assert not path.is_absolute() and ".." not in path.parts and not name.startswith(PREFIX)
    assert set(entry) == {"path", "bytes", "sha256"} and type(entry["bytes"]) is int and entry["bytes"] >= 0
    assert re.fullmatch("[0-9a-f]{64}", entry["sha256"])
old_admission = json.loads(git("show", PREVIOUS + ":" + PREFIX + "admission.json"))
baseline = old_admission["sourceCommit"]
assert baseline == spec["previousGenerationSource"]
old_raw = git("show", PREVIOUS + ":" + PREFIX + "runtime-inputs.json")
old_rows = {e["path"]: e for e in json.loads(old_raw)["entries"]}
assert sha(old_raw) == spec["previousCandidateSha256"]
assert receipt["protectedInventories"][1]["sha256"] == sha(old_raw)
assert set(old_rows) == set(rows)
current, original, previous = tree(SOURCE), tree(baseline), tree(PREVIOUS)
assert set(git("diff", "--name-only", PREVIOUS, SOURCE).decode().splitlines()) == ALLOWED
unchanged, checks = [], []
for name, entry in sorted(rows.items()):
    assert current[name][0] in ("100644", "100755") and current[name][1] == "blob"
    if old_rows[name] == entry:
        assert current[name] == original[name], name
        unchanged.append(name)
    else:
        data = git("cat-file", "blob", current[name][2])
        assert len(data) == entry["bytes"] and sha(data) == entry["sha256"] and blob(data) == current[name][2]
        checks.append({"path": name, "bytes": len(data), "sha256": sha(data), "gitBlob": current[name][2], "status": "MATCH"})
assert len(unchanged) == spec["expectedEntries"] - len(ALLOWED) and {e["path"] for e in checks} == ALLOWED
app = {p for p in current if p.startswith("app/")}
declared = json.loads(git("show", SOURCE + ":scripts/runtime-v113-inputs.json"))["sourceInputs"]
assert app <= set(rows) and set(declared) <= set(rows)
assert len(app) == spec["expectedAppFiles"] and len(declared) == len(set(declared)) == spec["expectedDeclaredInputs"]
history = [p for p in previous if p.startswith(("docs/qa/current-integration-20261103/", PREFIX))]
assert all(current.get(p) == previous[p] for p in history)
native = [p for p in rows if p.startswith("public/")]
assert all(rows[p] == old_rows[p] and current[p] == original[p] for p in native)
heads = old_admission["sourceHeads"]
assert len(heads) == 32 and len({e["number"] for e in heads}) == 32
for entry in heads:
    if int(entry["number"]) == 303:
        entry["head"] = spec["sourcePr303Head"]
    subprocess.run(["git", "merge-base", "--is-ancestor", entry["head"], SOURCE], check=True)
    entry["retainedInAncestry"] = True
    entry.pop("generationSourceHead", None)
    entry.pop("ancestryOnlyAdditionAfterGeneration", None)
subprocess.run(["git", "merge-base", "--is-ancestor", PREVIOUS, SOURCE], check=True)
report = {
    "schemaVersion": 1, "status": "ROOT_INDEPENDENT_BYTE_REVIEW_PASS",
    "sourceCommit": SOURCE, "sourceTree": git("rev-parse", SOURCE + "^{tree}").decode().strip(),
    "workflowRunId": str(RUN), "zip": {"bytes": len(zip_raw), "sha256": sha(zip_raw), "crc": "PASS"},
    "candidate": {"bytes": len(raw), "sha256": sha(raw), "gitBlob": blob(raw), "files": candidate["files"], "entryBytes": candidate["bytes"]},
    "baselineSourceCommit": baseline, "unchangedRowsAndGitObjects": len(unchanged),
    "added": 0, "changed": len(checks), "removed": 0, "directlyHashed": len(checks),
    "hashedBytes": sum(e["bytes"] for e in checks), "historicalFilesUnchanged": len(history),
    "nativeChanged": [], "nativeAdded": [], "nativeUnchanged": len(native),
    "allAppFilesCovered": len(app), "declaredInputsCovered": len(declared), "sourceHeads": heads,
    "receiptPreservedRaw": True, "sourceCheckLog": source_log, "consolidationSummary": regression_log[-1500:],
    "execution": {"kind": "GitHubActionsRecovery", "recoveryRunId": __import__("os").environ["GITHUB_RUN_ID"]},
    "scope": "Official declared-input artifact, exact Git object preservation and source ancestry. Application CI, native journeys, production and human art review are separate."
}
(FOLDER / "root-review.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
(FOLDER / "root-delta-git-byte-checks.json").write_text(json.dumps(checks, indent=2) + "\n")
(FOLDER / "runtime-inputs.candidate.json").write_bytes(raw)
(FOLDER / "runtime-generator-receipt.json").write_bytes(receipt_raw)
print(json.dumps({k:v for k,v in report.items() if k not in ("sourceHeads", "sourceCheckLog", "consolidationSummary")}))
