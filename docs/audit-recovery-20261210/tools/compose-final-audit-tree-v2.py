#!/usr/bin/env python3
"""Compose an audit-only Git tree in memory. No fetch, index, ref or publication."""
import argparse, datetime, hashlib, json, os, pathlib, re, subprocess

MAIN = "c8345f74a01ef491f1145fd20d71f72c0cf04766"
BASELINE_MANIFEST_SHA256 = "ad0bb14ef8dd381788b47451ec32bbc6e4c2af8f4b8798924e78d7ccd1db66a3"
PREFIXES = ("docs/audit-recovery-20261210/", "docs/audit-final-20261210/")
REPORT_NAMES = {
    "AUDIT_PRIORITES_YAUTJA_RESULTAT_20261209.xlsx",
    "AUDIT_RESULTAT_REPRISE_20261209.md",
    "AUDIT_RESULTAT_REPRISE_20261209.json",
    "VERIFICATION_AUDIT_RESULTAT_20261209.json",
}

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def git_object(kind, raw):
    return hashlib.sha1(kind.encode() + b" " + str(len(raw)).encode() + b"\0" + raw).hexdigest()

def require(value, message):
    if not value:
        raise ValueError(message)

def git(repo, *args):
    env = dict(os.environ, GIT_NO_LAZY_FETCH="1", GIT_TERMINAL_PROMPT="0", GIT_OPTIONAL_LOCKS="0")
    return subprocess.check_output(
        ["git", "--no-lazy-fetch", "-c", "protocol.allow=never", "-C", str(repo), *args],
        env=env, timeout=30,
    )

def target_path(path):
    require(isinstance(path, str) and path.startswith(PREFIXES), "Destination outside the two audit directories")
    parts = pathlib.PurePosixPath(path).parts
    require(not path.startswith("/") and all(x not in ("", ".", "..") for x in parts), "Unsafe destination")
    require("\0" not in path and "\n" not in path and "\r" not in path, "Invalid destination")
    return path

def local_file(root, row):
    if row.get("localRelativePath"):
        p = (root / row["localRelativePath"]).resolve()
    else:
        p = pathlib.Path(row["localPath"]).resolve()
    require(p.is_relative_to(root), "Local publication input outside the recovered audit directory")
    require(p.is_file() and not p.is_symlink(), "Publication input must be a regular file")
    return p

def parse_tree(raw):
    files = {}
    for item in raw.split(b"\0"):
        if not item:
            continue
        metadata, name = item.split(b"\t", 1)
        mode, kind, oid = metadata.decode("ascii").split(" ")
        require(kind in ("blob", "commit"), "Unexpected recursive Git entry")
        files[name.decode("utf-8")] = (mode, kind, oid)
    return files

def tree_oid(files):
    root = {}
    for path, entry in files.items():
        node = root
        parts = path.split("/")
        for part in parts[:-1]:
            require(part not in node or isinstance(node[part], dict), "Tree/file path collision")
            node = node.setdefault(part, {})
        require(parts[-1] not in node, "Duplicate tree entry")
        node[parts[-1]] = entry
    count = 0
    def build(node):
        nonlocal count
        data = []
        for name, entry in sorted(node.items(), key=lambda kv: kv[0].encode("utf-8") + (b"/" if isinstance(kv[1], dict) else b"")):
            if isinstance(entry, dict):
                mode, oid = "40000", build(entry)
            else:
                mode, kind, oid = entry
                require(mode in ("100644", "100755", "120000", "160000"), "Unexpected source mode")
                require(re.fullmatch("[0-9a-f]{40}", oid), "Invalid source object")
            data.append(mode.encode("ascii") + b" " + name.encode("utf-8") + b"\0" + bytes.fromhex(oid))
        count += 1
        return git_object("tree", b"".join(data))
    return build(root), count

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--repo", required=True)
    p.add_argument("--audit-root", required=True)
    p.add_argument("--manifest", required=True)
    p.add_argument("--baseline-manifest", required=True)
    p.add_argument("--output-dir", required=True)
    a = p.parse_args()
    repo, root = pathlib.Path(a.repo).resolve(), pathlib.Path(a.audit_root).resolve()
    mp, bp = pathlib.Path(a.manifest).resolve(), pathlib.Path(a.baseline_manifest).resolve()
    manifest, baseline = json.loads(mp.read_bytes()), json.loads(bp.read_bytes())
    require(sha(bp.read_bytes()) == BASELINE_MANIFEST_SHA256, "The exact previously published v5 manifest is required")
    require(len(baseline["filesToPublish"]) == 85, "The baseline must contain the 85 published blobs")
    require(manifest.get("parentCommit") == MAIN, "Final parent must be the actually merged main")
    require(manifest.get("publicationReady") is True, "Final publication has not been explicitly authorized")
    require(manifest.get("branch") == "audit/reprise-envois-github-2-20261210", "Unexpected audit branch")
    require(manifest.get("newPullRequest") is False, "This publication must not create another PR")
    reports = manifest.get("finalReports", [])
    require(len(reports) == 4 and {r.get("name") for r in reports} == REPORT_NAMES, "Four exact final reports required")
    require(all(r.get("created") is True for r in reports), "A final report has not been exported")
    rows = list(manifest["filesToPublish"]) + reports
    require(len({r["plannedGitPath"] for r in rows}) == len(rows), "Duplicate publication path")
    by_path = {r["plannedGitPath"]: r for r in rows}
    for old in baseline["filesToPublish"]:
        new = by_path.get(old["plannedGitPath"])
        require(new is not None, "An earlier published blob was removed")
        for key in ("mode", "bytes", "sha256", "gitBlob"):
            require(new.get(key, "100644" if key == "mode" else None) == old.get(key, "100644" if key == "mode" else None), "An earlier published blob changed: " + old["plannedGitPath"])
    for pending in manifest.get("pendingFinalEvidence", []):
        require(pending["plannedGitPath"] in by_path, "Final evidence is still absent")
    main_tree = git(repo, "rev-parse", MAIN + "^{tree}").decode().strip()
    base = parse_tree(git(repo, "ls-tree", "-r", "-z", "--full-tree", MAIN))
    reproduced, baseline_trees = tree_oid(base)
    require(reproduced == main_tree, "Independent tree writer failed to reproduce main")
    final, payload, verified = dict(base), [], []
    for row in rows:
        path = target_path(row["plannedGitPath"])
        raw = local_file(root, row).read_bytes()
        oid = git_object("blob", raw)
        require(len(raw) == row["bytes"] and sha(raw) == row["sha256"] and oid == row["gitBlob"], "Publication bytes differ: " + path)
        require(row.get("mode", "100644") == "100644", "Audit inputs must be regular non-executable files")
        require(path not in base or base[path] == ("100644", "blob", oid), "An existing main file would be replaced: " + path)
        final[path] = ("100644", "blob", oid)
        payload.append({"path": path, "mode": "100644", "type": "blob", "sha": oid})
        verified.append({"path": path, "bytes": len(raw), "sha256": sha(raw), "gitBlob": oid})
    self_path = target_path(manifest["manifestSelfPath"])
    require(self_path not in by_path and self_path not in base, "Manifest self path must be a separate new file")
    self_bytes = mp.read_bytes()
    self_blob = git_object("blob", self_bytes)
    final[self_path] = ("100644", "blob", self_blob)
    payload.append({"path": self_path, "mode": "100644", "type": "blob", "sha": self_blob})
    expected, tree_count = tree_oid(final)
    changed = sorted(k for k in final if final[k] != base.get(k))
    require(all(k.startswith(PREFIXES) for k in changed), "Non-audit source change")
    require(all(final[k] == v for k, v in base.items()), "Main source/history changed")
    out = pathlib.Path(a.output_dir).resolve()
    require(not out.exists(), "Use a new plan output directory")
    out.mkdir(parents=True)
    api = {"base_tree": main_tree, "tree": payload}
    (out / "create-tree-request.json").write_text(json.dumps(api, indent=2) + "\n")
    receipt = {
        "schema": "yautja.final-audit-tree-plan.v2",
        "status": "EXPECTED_AUDIT_ONLY_TREE_COMPOSED_NOT_PUBLISHED",
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "parentCommit": MAIN, "sourceTree": main_tree, "expectedTree": expected,
        "baselineManifest": {"path": str(bp), "sha256": BASELINE_MANIFEST_SHA256, "files": 85},
        "baselineSourceReproducedExactly": True,
        "preservedEarlierPublishedBlobs": len(baseline["filesToPublish"]),
        "publicationFilesIncludingManifest": len(payload),
        "sourceFiles": len(base), "finalFiles": len(final), "changedPaths": changed,
        "baselineTreeCount": baseline_trees, "finalTreeCount": tree_count,
        "allExistingMainEntriesUnchanged": True, "codeAssetsDependenciesUnchanged": True,
        "manifest": {"path": self_path, "bytes": len(self_bytes), "sha256": sha(self_bytes), "gitBlob": self_blob},
        "verifiedInputs": verified,
        "fetchExecuted": False, "gitObjectsWritten": False, "indexTouched": False,
        "commitOrRefCreated": False, "providerPublicationExecuted": False,
        "requiredBeforeCommit": "Publish declared blobs, create_tree with this base and paths, require returned SHA == expectedTree.",
    }
    (out / "EXPECTED_AUDIT_TREE_RECEIPT.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps({"status": receipt["status"], "expectedTree": expected, "files": len(payload), "output": str(out)}))

if __name__ == "__main__":
    main()
