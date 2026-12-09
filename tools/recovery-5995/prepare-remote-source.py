#!/usr/bin/env python3
"""Prepare a source-only recovery checkout; never admit, commit, push or deploy.

Run in the repository after checking out --source exactly. The caller supplies
temporary Git authentication if the partial clone still needs source blobs.
Recovery commit metadata must already be available locally. No token is read
or written by this helper.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument("--source", required=True)
parser.add_argument("--recovery-ref", default=os.environ.get("GITHUB_SHA"))
parser.add_argument("--backup-dir", type=Path, required=True)
parser.add_argument("--save", action="append", required=True,
                    help="Recovery repository file to preserve before sparse expansion; repeat as needed.")
args = parser.parse_args()
for value in (args.source, args.recovery_ref):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9a-f]{40}", value):
        raise SystemExit("Full immutable source and recovery commit hashes are required.")

def git(*arguments, data=None):
    return subprocess.check_output(["git", *arguments], input=data)

root = Path(git("rev-parse", "--show-toplevel").decode().strip()).resolve()
os.chdir(root)
if git("rev-parse", "HEAD").decode().strip() != args.source:
    raise SystemExit("HEAD is not the exact expected source commit.")
git("cat-file", "-e", args.recovery_ref + "^{commit}")

def require_clean_tracked():
    subprocess.run(["git", "diff", "--quiet"], check=True)
    subprocess.run(["git", "diff", "--cached", "--quiet"], check=True)

require_clean_tracked()
backup = args.backup_dir.resolve()
if backup == root or root in backup.parents:
    raise SystemExit("Recovery backup must be outside the checkout, normally under RUNNER_TEMP.")
backup.mkdir(parents=True, exist_ok=True)

saved = []
for name in args.save:
    relative = PurePosixPath(name)
    if (not name or relative.is_absolute() or "\\" in name or "\0" in name
            or any(part in ("", ".", "..") for part in name.split("/"))):
        raise SystemExit("Unsafe recovery file path.")
    rows = [row for row in git("ls-tree", "-z", args.recovery_ref, "--", name).split(b"\0") if row]
    if len(rows) != 1:
        raise SystemExit("Recovery file is absent or ambiguous: " + name)
    metadata, actual_name = rows[0].split(b"\t", 1)
    mode, kind, oid = metadata.decode().split()
    if actual_name.decode() != name or kind != "blob" or mode not in ("100644", "100755"):
        raise SystemExit("Recovery input must be an exact regular Git file: " + name)
    size = int(git("cat-file", "-s", oid).strip())
    if not 0 < size <= 1024 * 1024:
        raise SystemExit("Recovery helper exceeds the bounded source-file limit: " + name)
    raw = git("cat-file", "blob", oid)
    if len(raw) != size:
        raise SystemExit("Recovery file length changed: " + name)
    target = backup.joinpath(*relative.parts)
    if backup not in target.resolve().parents:
        raise SystemExit("Recovery backup traverses outside its directory.")
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and target.read_bytes() != raw:
        raise SystemExit("Refusing to overwrite a different recovery backup: " + name)
    target.write_bytes(raw)
    target.chmod(0o755 if mode == "100755" else 0o644)
    saved.append({"path": name, "gitBlob": oid, "bytes": size,
                  "sha256": hashlib.sha256(raw).hexdigest(), "backup": str(target)})

patterns = [
    "/*", "!/*/",
    "/app/", "/scripts/", "/tests/", "/build/", "/worker/",
    "/.openai/hosting.json",
    "/.github/workflows/audit-v94.yml",
    "/.github/workflows/hunt-closure-v112.yml",
    "/docs/qa/current-integration-20261208/",
    "/docs/qa/current-integration-20261103/runtime-inputs.json",
]
git("sparse-checkout", "set", "--no-cone", "--stdin",
    data=("\n".join(patterns) + "\n").encode())
require_clean_tracked()
if git("rev-parse", "HEAD").decode().strip() != args.source:
    raise SystemExit("Source HEAD changed while preparing the checkout.")

scope = re.compile(
    r"^(app|scripts|tests|build|worker)/|"
    r"^(package(?:-lock)?\.json|(?:next|vite|eslint|postcss)\.config\.[a-z]+|"
    r"tsconfig\.json|\.openai/hosting\.json|"
    r"\.github/workflows/(audit-v94|hunt-closure-v112)\.yml)$"
)
tracked = [name.decode() for name in git("ls-files", "-z").split(b"\0") if name]
inputs = sorted(name for name in tracked if scope.search(name))
missing = [name for name in inputs if not (root / name).is_file() or (root / name).is_symlink()]
if missing:
    raise SystemExit("Incomplete fingerprint source checkout: " + json.dumps(missing[:20]))
print(json.dumps({
    "status": "SOURCE_CHECKOUT_PREPARED",
    "sourceCommit": args.source, "recoveryCommit": args.recovery_ref,
    "fingerprintInputFilesPresent": len(inputs), "savedRecoveryFiles": saved,
    "publicAssetsRequested": False,
    "fingerprintExecuted": False, "v113Regenerated": False,
    "committed": False, "pushed": False, "deployed": False
}, sort_keys=True))
