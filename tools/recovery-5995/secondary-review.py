#!/usr/bin/env python3
"""Independent bounded review of a frozen V113 artifact, specified by spec.json."""
import argparse
import datetime
import gzip
import hashlib
import json
import os
import pathlib
import re
import stat
import subprocess
import sys
import zipfile

CURRENT_INVENTORY = "docs/qa/current-integration-20261208/runtime-inputs.json"
HISTORICAL_INVENTORY = "docs/qa/current-integration-20261103/runtime-inputs.json"
ADMISSION_PATH = "docs/qa/current-integration-20261208/admission.json"
DECLARATION = "scripts/runtime-v113-inputs.json"
SOURCE_SPEC = "scripts/check-hunt-integration-source-v112.mjs"
SOURCE_SPEC_BLOB = "4b512e28324a652732af8fa5c47de0eb4dd008ca"
GENERATOR = "scripts/snapshot-runtime-v113.mjs"
GENERATOR_BLOB = "4650faf9454874622ee96af1dbd7f60165a5fbf7"
ORIGINAL_303 = "a3f9c1a2054df576b8a467bb629535aec6d6b1aa"
INTERMEDIATE_303 = "ce52ceb70b89c2f97ca4cde29efc7a7146452a22"
ACTIVE_SOURCE = None
SOURCE_SCOPE = (
    "Tracked application, runtime/build configuration, scripts, tests and their fixtures, and the two affected CI workflows. "
    "This source fingerprint does not execute archived browser journeys, certify all artwork, qualify physical hardware "
    "or replace the separate workbook checks. Historical Homeworld publications keep their own documents and identities."
)
SOURCE_RE = re.compile(
    r"^(app|scripts|tests|build|worker)/|"
    r"^(package(?:-lock)?\.json|(?:next|vite|eslint|postcss)\.config\.[a-z]+|tsconfig\.json|"
    r"\.openai/hosting\.json|\.github/workflows/(audit-v94|hunt-closure-v112)\.yml)$"
)

def require(condition, message):
    if not condition:
        raise AssertionError(message)

def sha256(raw):
    return hashlib.sha256(raw).hexdigest()

def git_blob(raw):
    return hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()

def js_json(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")

def js_sorted(values):
    return sorted(values, key=lambda value: value.encode("utf-16-be", "surrogatepass"))

def safe_path(name):
    return (
        isinstance(name, str) and bool(name) and not name.startswith("/")
        and "\\" not in name and "\0" not in name
        and all(part not in ("", ".", "..") for part in name.split("/"))
    )

def main():
    global ACTIVE_SOURCE
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", default=".")
    parser.add_argument("--evidence-dir", default="/tmp/reserve-recovery")
    parser.add_argument("--output")
    parser.add_argument("--spec", help="Default: EVIDENCE_DIR/spec.json")
    parser.add_argument("--list-required-blobs", action="store_true",
                        help="Print unique required Git blob OIDs only; no qualification or network.")
    args = parser.parse_args()
    repo = pathlib.Path(args.repo).resolve()
    evidence = pathlib.Path(args.evidence_dir).resolve()
    output = pathlib.Path(args.output).resolve() if args.output else evidence / "secondary-review.json"
    spec_path = pathlib.Path(args.spec).resolve() if args.spec else evidence / "spec.json"
    spec_raw = spec_path.read_bytes()
    spec = json.loads(spec_raw)
    require(spec.get("schemaVersion") == 1, "Unsupported review specification")
    SOURCE = spec["sourceCommit"]
    SOURCE_TREE = spec["sourceTree"]
    BASE_ADMISSION = spec["previousAdmission"]
    BASE_SOURCE = spec["previousGenerationSource"]
    BASE_SOURCE_TREE = spec["previousGenerationTree"]
    BASE_INVENTORY_SHA256 = spec["previousCandidateSha256"]
    BASE_INVENTORY_BYTES = spec["previousInventoryBytes"]
    ARTIFACT_ID = spec["artifactId"]
    RUN_ID = spec["officialRunId"]
    JOB_ID = spec["officialJobId"]
    ZIP_BYTES = spec["zipBytes"]
    ZIP_SHA256 = spec["zipSha256"]
    PREVIOUS_303 = spec["previousPr303Head"]
    SOURCE_PR303 = spec["sourcePr303Head"]
    RUN_ATTEMPT = spec.get("workflowRunAttempt", 1)
    CHANGED_PATHS = spec["allowedChangedPaths"]
    EXPECTED_ENTRIES = spec["expectedEntries"]
    EXPECTED_NATIVE_ENTRIES = spec["expectedNativeEntries"]
    EXPECTED_APP_FILES = spec["expectedAppFiles"]
    EXPECTED_DECLARED_INPUTS = spec["expectedDeclaredInputs"]
    EXPECTED_SOURCE_FILES = spec["expectedSourceFiles"]
    for value in (SOURCE, SOURCE_TREE, BASE_ADMISSION, BASE_SOURCE, BASE_SOURCE_TREE, PREVIOUS_303, SOURCE_PR303):
        require(isinstance(value, str) and re.fullmatch(r"[a-f0-9]{40}", value) is not None,
                "Invalid commit/tree/object identity in specification")
    for value in (BASE_INVENTORY_SHA256, ZIP_SHA256):
        require(isinstance(value, str) and re.fullmatch(r"[a-f0-9]{64}", value) is not None,
                "Invalid SHA-256 in specification")
    for value in (BASE_INVENTORY_BYTES, ARTIFACT_ID, RUN_ID, JOB_ID, ZIP_BYTES, RUN_ATTEMPT,
                  EXPECTED_ENTRIES, EXPECTED_NATIVE_ENTRIES, EXPECTED_APP_FILES,
                  EXPECTED_DECLARED_INPUTS, EXPECTED_SOURCE_FILES):
        require(type(value) is int and value > 0, "Invalid numeric identity/size in specification")
    require(isinstance(CHANGED_PATHS, list) and 1 <= len(CHANGED_PATHS) <= 3
            and len(CHANGED_PATHS) == len(set(CHANGED_PATHS)),
            "Expected one to three unique changed paths")
    require(all(safe_path(name) and not name.startswith(("public/", "art-source/",
                "docs/qa/current-integration-20261208/")) for name in CHANGED_PATHS),
            "Unsafe/native/admission changed-path exception rejected")
    CHANGED_PATHS = js_sorted(CHANGED_PATHS)
    ACTIVE_SOURCE = SOURCE
    env = {**os.environ, "GIT_NO_LAZY_FETCH": "1", "GIT_TERMINAL_PROMPT": "0"}

    def git(*command):
        return subprocess.check_output(["git", "--no-lazy-fetch", *command],
                                       cwd=repo, env=env, timeout=120)

    def tree(ref):
        result = {}
        for item in git("ls-tree", "-r", "-z", "--full-tree", ref).split(b"\0"):
            if not item:
                continue
            header, raw_name = item.split(b"\t", 1)
            mode, kind, oid = header.decode("ascii").split()
            name = raw_name.decode("utf-8")
            require(name not in result, "Duplicate Git tree path")
            result[name] = (mode, kind, oid)
        return result

    def regular(item, name):
        require(item is not None and item[0] in ("100644", "100755") and item[1] == "blob",
                "Expected regular Git blob: " + name)

    def raw_at(ref, name):
        require(safe_path(name), "Unsafe Git path")
        raw = git("show", ref + ":" + name)
        require(len(raw) <= 8 * 1024 * 1024, "Unexpected metadata size: " + name)
        return raw

    def hashes_for(paths, current):
        """Hash exact objects through one Git process, using one MiB buffers."""
        results = {}
        process = subprocess.Popen(["git", "--no-lazy-fetch", "cat-file", "--batch"],
                                   cwd=repo, env=env, stdin=subprocess.PIPE,
                                   stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        completed = False
        total = 0
        try:
            for name in paths:
                item = current[name]
                regular(item, name)
                process.stdin.write((item[2] + "\n").encode("ascii"))
                process.stdin.flush()
                header = process.stdout.readline().decode("ascii").strip().split()
                require(len(header) == 3 and header[:2] == [item[2], "blob"],
                        "Missing/unexpected blob; preload it: " + name + " " + repr(header))
                size = int(header[2])
                total += size
                require(0 <= size and total <= 256 * 1024 * 1024, "Hashing budget exceeded")
                digest = hashlib.sha256()
                oid = hashlib.sha1(b"blob " + str(size).encode("ascii") + b"\0")
                remaining = size
                while remaining:
                    chunk = process.stdout.read(min(remaining, 1024 * 1024))
                    require(bool(chunk), "Unexpected EOF: " + name)
                    remaining -= len(chunk)
                    digest.update(chunk)
                    oid.update(chunk)
                require(process.stdout.read(1) == b"\n", "Bad Git framing: " + name)
                require(oid.hexdigest() == item[2], "Git blob mismatch: " + name)
                results[name] = {"path": name, "bytes": size, "sha256": digest.hexdigest()}
            completed = True
        finally:
            process.stdin.close()
            process.stdout.close()
            if not completed and process.poll() is None:
                process.terminate()
            code = process.wait(timeout=10)
        require(code == 0, "Git batch failed")
        return results

    require(git("rev-parse", "HEAD").decode().strip() == SOURCE, "Checkout is not the exact specified source")
    require(git("rev-parse", SOURCE + "^{tree}").decode().strip() == SOURCE_TREE, "Source tree mismatch")
    current = tree(SOURCE)
    source_files = js_sorted(name for name in current if SOURCE_RE.search(name))
    require(len(source_files) == EXPECTED_SOURCE_FILES, "Source fingerprint scope changed")
    require(current[SOURCE_SPEC][2] == SOURCE_SPEC_BLOB, "Official source specification changed")
    require(current[GENERATOR][2] == GENERATOR_BLOB, "Official generator changed")

    if args.list_required_blobs:
        needed = set(source_files) | set(CHANGED_PATHS) | {
            CURRENT_INVENTORY, HISTORICAL_INVENTORY, ADMISSION_PATH, DECLARATION
        }
        identifiers = set()
        for name in needed:
            regular(current.get(name), name)
            identifiers.add(current[name][2])
        # The admitted inventory and admission files must remain unchanged; still
        # enumerate their baseline objects explicitly for independent reads.
        for name in (CURRENT_INVENTORY, ADMISSION_PATH):
            rows = git("ls-tree", "-z", BASE_ADMISSION, "--", name).split(b"\0")
            rows = [row for row in rows if row]
            require(len(rows) == 1, "Missing baseline metadata path")
            header, raw_name = rows[0].split(b"\t", 1)
            mode, kind, oid = header.decode().split()
            regular((mode, kind, oid), name)
            require(raw_name.decode() == name, "Baseline path mismatch")
            identifiers.add(oid)
        print("\n".join(sorted(identifiers)))
        return

    require(not output.exists(), "Use a fresh secondary-review.json path")
    metadata_envelope = json.loads((evidence / "remote-evidence.json").read_text())
    artifact = metadata_envelope.get("artifact", metadata_envelope)
    official_run = metadata_envelope.get("run")
    jobs = json.loads((evidence / "official-jobs.json").read_text())
    jobs = jobs["jobs"] if isinstance(jobs, dict) else jobs
    require(artifact["id"] == ARTIFACT_ID and artifact["expired"] is False, "Wrong/expired artifact")
    require(artifact["workflow_run"]["head_sha"] == SOURCE, "Artifact source mismatch")
    require(artifact["workflow_run"]["id"] == RUN_ID, "Artifact run mismatch")
    require(artifact["name"] == "asset-raccords-runtime-" + SOURCE, "Artifact name mismatch")
    require(artifact["size_in_bytes"] == ZIP_BYTES, "API ZIP size mismatch")
    require(artifact["digest"] == "sha256:" + ZIP_SHA256, "API digest mismatch")
    selected = [job for job in jobs if job["id"] == JOB_ID]
    require(len(selected) == 1, "Missing official generator job")
    job = selected[0]
    require(job["name"] == "Official current runtime candidate and required inventory check",
            "Wrong generator job")
    require(job["status"] == "completed" and job["conclusion"] == "success", "Generator did not pass")
    require(job["run_id"] == RUN_ID, "Generator job run mismatch")
    if "head_sha" in job:
        require(job["head_sha"] == SOURCE, "Job source mismatch")
    if official_run is not None:
        require(official_run["id"] == RUN_ID and official_run["head_sha"] == SOURCE,
                "Official run identity mismatch")
        require(official_run["status"] == "completed" and official_run["conclusion"] == "success",
                "Official run did not pass")

    zip_path = evidence / "candidate.zip"
    require(zip_path.stat().st_size == ZIP_BYTES, "Downloaded ZIP size mismatch")
    zip_digest = hashlib.sha256()
    with zip_path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            zip_digest.update(chunk)
    require(zip_digest.hexdigest() == ZIP_SHA256, "Downloaded ZIP digest mismatch")
    with zipfile.ZipFile(zip_path) as archive:
        names = archive.namelist()
        require(len(names) == len(set(names)), "Duplicate ZIP entries")
        for member in archive.infolist():
            require(safe_path(member.filename.rstrip("/")), "Unsafe ZIP path")
            require(not stat.S_ISLNK(member.external_attr >> 16), "ZIP symlink rejected")
            require(not member.flag_bits & 1, "Encrypted ZIP entry rejected")
        require(archive.testzip() is None, "ZIP CRC mismatch")

        def one(suffix):
            matches = [name for name in names if name == suffix or name.endswith("/" + suffix)]
            require(len(matches) == 1, "Ambiguous/missing artifact member: " + suffix)
            info = archive.getinfo(matches[0])
            require(info.file_size <= 16 * 1024 * 1024, "Unexpected metadata member size")
            return archive.read(matches[0])

        candidate_raw = one("runtime-inputs.candidate.json")
        receipt_raw = one("runtime-generator-receipt.json")
        source_log_raw = one("current-source-check.log")
        reproduction_raw = one("runtime-reproduction.log")
        materialization_raw = one("qa-bible-final-20261203/runtime-materialization.json")

    candidate = json.loads(candidate_raw)
    receipt = json.loads(receipt_raw)
    materialization = json.loads(materialization_raw)
    require(receipt["sourceCommit"] == SOURCE, "Raw receipt source mismatch")
    require(int(receipt["workflowRunId"]) == RUN_ID, "Raw receipt run mismatch")
    require(int(receipt["workflowRunAttempt"]) == RUN_ATTEMPT, "Unexpected official run attempt")
    if official_run is not None and "run_attempt" in official_run:
        require(official_run["run_attempt"] == RUN_ATTEMPT, "Official run attempt mismatch")
    require(receipt["schemaVersion"] == 1 and receipt["exitCode"] == 0, "Invalid generator receipt")
    require(receipt["status"] == "CANDIDATE_GENERATED_NOT_ADMITTED", "Receipt was relabelled")
    require(receipt["admission"] == "pending-independent-review", "Receipt admission was relabelled")
    require(receipt["officialGenerator"] == GENERATOR, "Wrong generator receipt")
    require(receipt["path"] == "outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json",
            "Wrong candidate output path")
    require(receipt["command"][1:] == [GENERATOR, "--write", receipt["path"]], "Wrong generation command")
    require(receipt["committedInventoryUnchanged"] is True, "Generation modified committed inventory")
    require(receipt["completeInventoryInArtifact"] is True, "Incomplete inventory artifact")
    require(receipt["admittedInventorySelfReference"] is False, "Self-referential candidate")
    require(receipt["bytes"] == len(candidate_raw) and receipt["sha256"] == sha256(candidate_raw)
            and receipt["gitBlob"] == git_blob(candidate_raw), "Candidate raw receipt hash mismatch")
    require(receipt["runtimeFiles"] == candidate["files"] == EXPECTED_ENTRIES == len(candidate["entries"]),
            "Unexpected candidate file count")
    require(receipt["runtimeBytes"] == candidate["bytes"]
            == sum(row["bytes"] for row in candidate["entries"]), "Candidate byte sum mismatch")

    protected = receipt["protectedInventories"]
    require({row["path"] for row in protected} == {HISTORICAL_INVENTORY, CURRENT_INVENTORY}
            and len(protected) == 2, "Protected inventory set changed")
    for row in protected:
        raw = raw_at(SOURCE, row["path"])
        require(len(raw) == row["bytes"] and sha256(raw) == row["sha256"], "Protected inventory mismatch")
    old_raw = raw_at(BASE_ADMISSION, CURRENT_INVENTORY)
    require(len(old_raw) == BASE_INVENTORY_BYTES and sha256(old_raw) == BASE_INVENTORY_SHA256,
            "Admitted baseline inventory changed")
    old = json.loads(old_raw)
    old_admission = json.loads(raw_at(BASE_ADMISSION, ADMISSION_PATH))
    require(old_admission["sourceCommit"] == BASE_SOURCE, "Baseline generation source mismatch")
    require(old_admission["candidate"] == {
        "bytes": len(old_raw), "sha256": sha256(old_raw), "gitBlob": git_blob(old_raw),
        "files": old["files"], "entryBytes": old["bytes"]
    }, "Baseline admission does not bind its exact inventory")
    require(git("rev-parse", BASE_SOURCE + "^{tree}").decode().strip() == BASE_SOURCE_TREE,
            "Baseline generation tree mismatch")
    require(candidate["scope"] == old["scope"] and candidate["baseline"] == old["baseline"],
            "Inherited scope/baseline changed")

    entries = {row["path"]: row for row in candidate["entries"]}
    old_entries = {row["path"]: row for row in old["entries"]}
    require(len(entries) == len(candidate["entries"]) and len(old_entries) == old["files"] == EXPECTED_ENTRIES,
            "Duplicate inventory entries")
    require(list(entries) == js_sorted(entries), "Candidate order is not canonical")
    for name, row in entries.items():
        require(safe_path(name) and set(row) == {"path", "bytes", "sha256"}, "Unsafe/malformed inventory row")
        require(type(row["bytes"]) is int and row["bytes"] >= 0, "Invalid byte length")
        require(re.fullmatch(r"[a-f0-9]{64}", row["sha256"]) is not None, "Invalid SHA-256")
        require(not name.startswith("docs/qa/current-integration-20261208/"),
                "Admission folder included in inventory")
        regular(current.get(name), name)
    added = js_sorted(set(entries) - set(old_entries))
    removed = js_sorted(set(old_entries) - set(entries))
    changed = js_sorted(name for name in entries if name in old_entries and entries[name] != old_entries[name])
    unchanged = js_sorted(name for name in entries if name in old_entries and entries[name] == old_entries[name])
    require(added == [] and removed == [] and changed == CHANGED_PATHS
            and len(unchanged) == EXPECTED_ENTRIES - len(CHANGED_PATHS),
            "Candidate delta differs from the exact frozen changed-path list")
    repo_changes = js_sorted(
        name.decode("utf-8") for name in git("diff", "--no-renames", "--name-only", "-z",
                                           BASE_ADMISSION, SOURCE).split(b"\0") if name
    )
    require(repo_changes == CHANGED_PATHS,
            "Git contains changes outside the exact reviewed specification")
    prior_tree = tree(BASE_SOURCE)
    for name in unchanged:
        require(current[name] == prior_tree.get(name), "Unchanged row has different Git object: " + name)
    delta = hashes_for(changed, current)
    for name in changed:
        require(name in prior_tree, "Added qualification file was not authorized")
        require(delta[name] == entries[name], "Changed source byte/hash mismatch: " + name)

    declaration = json.loads(raw_at(SOURCE, DECLARATION))
    declared = declaration["sourceInputs"]
    require(len(declared) == len(set(declared)) == EXPECTED_DECLARED_INPUTS, "Declared input count/uniqueness changed")
    require(set(declared) <= set(entries), "Declared input omitted from candidate")
    app_paths = {name for name in current if name.startswith("app/")}
    require(len(app_paths) == EXPECTED_APP_FILES, "Current application file count changed")
    require(app_paths <= set(entries), "Current application file omitted from candidate")
    native = lambda name: name.startswith(("public/", "art-source/"))
    require(sum(native(name) for name in unchanged) == EXPECTED_NATIVE_ENTRIES, "Native unchanged count mismatch")
    require(not any(native(name) for name in changed + added + removed), "Native asset delta detected")

    admitted_tree = tree(BASE_ADMISSION)
    prefixes = ("docs/qa/current-integration-20261103/", "docs/qa/current-integration-20261208/",
                "docs/qa/v112-hunt-integration/")
    protected_names = (
        "docs/v111-runtime-freeze.json", "docs/v112-runtime-freeze.json", "docs/v113-runtime-public-inputs.json",
        "production/RUNTIME_REPLACEMENTS_20261203.json",
        "production/CUSTOMISATION_INTEGRATION_20261203.inputs.json",
        "scripts/lib/runtime-audio-admission-20261208.mjs", "scripts/lib/runtime-audio-generation-20261208.mjs"
    )
    historical_files = js_sorted(name for name in admitted_tree
                                 if name.startswith(prefixes) or name in protected_names)
    for name in historical_files:
        require(current.get(name) == admitted_tree[name], "Historical source changed: " + name)

    previous_heads = [{"number": row["number"], "head": row["head"]} for row in old_admission["sourceHeads"]]
    require(len(previous_heads) == len({row["number"] for row in previous_heads}) == 32,
            "Baseline must contain 32 distinct PR sources")
    head_map = {row["number"]: row["head"] for row in previous_heads}
    require(head_map.get(303) == PREVIOUS_303, "Unexpected previous PR303 head")
    head_map[303] = SOURCE_PR303
    current_heads = [{"number": number, "head": head_map[number]} for number in sorted(head_map)]
    require(len(current_heads) == 32, "Source PR count changed")
    ancestry = []
    groups = (
        ("baseline-source", [{"number": None, "head": BASE_SOURCE}]),
        ("baseline-admission", [{"number": None, "head": BASE_ADMISSION}]),
        ("previous-pr-heads", previous_heads),
        ("current-pr-heads", current_heads),
        ("original-pr303-head", [{"number": 303, "head": ORIGINAL_303}]),
        ("intermediate-pr303-head", [{"number": 303, "head": INTERMEDIATE_303}]),
    )
    for category, rows in groups:
        for row in rows:
            require(re.fullmatch(r"[a-f0-9]{40}", row["head"]) is not None, "Invalid source head")
            git("merge-base", "--is-ancestor", row["head"], SOURCE)
            ancestry.append({"category": category, **row, "retainedInAncestry": True})

    require(materialization["sourceCommit"] == SOURCE and materialization["status"] == "PASS",
            "Materialization receipt source/status mismatch")
    audio = materialization["currentAudioReceipts"]
    require(len(audio) == 1 and audio[0]["generation"]["slots"] == 81
            and audio[0]["generation"]["recordings"] == 41
            and audio[0]["generation"]["reproducedExactBytes"] is True
            and audio[0]["previousGeneration"]["generation"]["slots"] == 78,
            "Audio transition receipt mismatch")
    require(materialization["unchangedPublicPinsVerified"] == 832
            and materialization["historicalReplacementPinsVerified"] == 4
            and materialization["supplementalCurrentAudioFiles"] == 15,
            "Historical materialization pins mismatch")

    source_rows = list(hashes_for(source_files, current).values())
    source_inventory = {
        "schemaVersion": 1, "sourceRef": SOURCE, "scope": SOURCE_SCOPE,
        "files": len(source_rows), "bytes": sum(row["bytes"] for row in source_rows), "entries": source_rows
    }
    require(source_inventory["files"] == EXPECTED_SOURCE_FILES,
            "Independent source fingerprint scope changed")
    source_json = js_json(source_inventory)
    observations = [json.loads(line) for line in source_log_raw.decode().splitlines() if line.startswith("{")]
    require(len(observations) == 1, "Ambiguous source-check log")
    observed = observations[0]
    require(observed["result"] == "PASS_CURRENT_SOURCE_INPUTS" and observed["sourceRef"] == SOURCE,
            "Official source-check identity mismatch")
    require(observed["files"] == source_inventory["files"] and observed["bytes"] == source_inventory["bytes"]
            and observed["inventorySha256"] == sha256(source_json), "Independent source fingerprint mismatch")
    require(observed["currentSourceCovered"] is True and observed["runtimeExecuted"] is False
            and observed["historicalInventoryRewritten"] is False, "Source-check scope changed")
    reproductions = [json.loads(line) for line in reproduction_raw.decode().splitlines() if line.startswith("{")]
    require(reproductions == [{"status": "PASS", "path": receipt["path"],
                              "bytes": len(candidate_raw), "sha256": sha256(candidate_raw)}],
            "Official candidate reproduction mismatch")

    evidence.mkdir(parents=True, exist_ok=True)
    source_gzip = gzip.compress(source_json, mtime=0)
    (evidence / "secondary-source-inputs.json.gz").write_bytes(source_gzip)
    (evidence / "delta-git-byte-checks.json").write_bytes(js_json(list(delta.values())))
    (evidence / "secondary-generator-receipt.json").write_bytes(receipt_raw)
    (evidence / "secondary-current-source-check.log").write_bytes(source_log_raw)
    (evidence / "secondary-runtime-reproduction.log").write_bytes(reproduction_raw)
    report = {
        "schemaVersion": 1, "status": "INDEPENDENT_V113_BYTE_REVIEW_PASS",
        "reviewedAtUtc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "sourceCommit": SOURCE, "sourceTree": SOURCE_TREE,
        "runId": RUN_ID, "generatorJobId": JOB_ID, "artifactId": ARTIFACT_ID,
        "officialRunSummaryVerified": official_run is not None,
        "zipBytes": ZIP_BYTES, "zipSha256": ZIP_SHA256, "zipDigestMatchesApi": True, "zipCRC": "PASS",
        "candidate": {"bytes": len(candidate_raw), "sha256": sha256(candidate_raw),
                      "gitBlob": git_blob(candidate_raw), "files": candidate["files"], "entryBytes": candidate["bytes"]},
        "comparisonToPreviousAdmission": {
            "sourceCommit": BASE_SOURCE, "admissionSourceCommit": BASE_ADMISSION,
            "candidateSha256": BASE_INVENTORY_SHA256, "unchangedRowsAndExactGitObjects": len(unchanged),
            "added": added, "removed": removed, "changed": changed,
            "deltaGitBlobsHashed": len(delta), "deltaBytesHashed": sum(row["bytes"] for row in delta.values()),
            "nativeUnchanged": EXPECTED_NATIVE_ENTRIES, "nativeAdded": [], "nativeChanged": []
        },
        "historicalSourcesPreserved": {"comparisonSource": BASE_ADMISSION, "files": historical_files,
                                       "allExactGitObjects": True, "receiptsRewritten": False},
        "sourceHeadAncestry": {"previousPrHeads": 32, "currentPrHeads": 32, "checks": ancestry,
                              "originalPr303Head": ORIGINAL_303, "intermediatePr303Head": INTERMEDIATE_303,
                              "previousPr303Head": PREVIOUS_303, "currentPr303Head": SOURCE_PR303},
        "sourceDeclaration": {"declaredFiles": EXPECTED_DECLARED_INPUTS, "allCovered": True,
                              "appFiles": len(app_paths), "allCurrentAppFilesCovered": True},
        "sourceFingerprint": {"files": source_inventory["files"], "bytes": source_inventory["bytes"],
                              "sha256": sha256(source_json), "matchesOfficialLog": True,
                              "specificationGitBlob": SOURCE_SPEC_BLOB,
                              "independentInventoryFile": "secondary-source-inputs.json.gz",
                              "independentInventoryGzipSha256": sha256(source_gzip)},
        "generatorReceiptPreserved": {"bytes": len(receipt_raw), "sha256": sha256(receipt_raw),
                                      "status": receipt["status"], "admission": receipt["admission"]},
        "reviewSpecification": {"bytes": len(spec_raw), "sha256": sha256(spec_raw),
                                "allowedChangedPaths": CHANGED_PATHS, "allGitChangesCovered": True},
        "reviewExecution": {"githubRunId": os.environ.get("GITHUB_RUN_ID"),
                            "githubRunAttempt": os.environ.get("GITHUB_RUN_ATTEMPT"),
                            "workflowCommit": os.environ.get("GITHUB_SHA"),
                            "method": "Independent Python Git-byte review; no generator or source application code executed"},
        "scope": "Exact official artifact and Git-byte review. Unchanged admitted resources retain exact prior regular Git objects; every explicitly authorized changed input and the complete current-source fingerprint are independently rehashed. Historical receipts remain unchanged. Admission, full application CI, integrated browser journeys, deployment, physical hardware and human visual 1:1 review remain separate.",
        "runtimeExecutedByThisReview": False, "artworkCertified": False, "historicalNativeRematerialized": False
    }
    output.write_bytes(js_json(report))
    print(json.dumps({"status": report["status"], "sourceCommit": SOURCE,
                      "output": str(output), "reportSha256": sha256(output.read_bytes()),
                      "candidate": report["candidate"]}))

if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(json.dumps({"status": "INDEPENDENT_V113_BYTE_REVIEW_FAILED",
                          "sourceCommit": ACTIVE_SOURCE, "error": str(error)}), file=sys.stderr)
        raise
