#!/usr/bin/env python3
"""Verify the exact payload bytes listed by MANIFEST.json (Python standard library)."""
import hashlib
import json
import pathlib
import sys

root = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent
manifest = json.loads((root / "MANIFEST.json").read_text(encoding="utf-8"))
checked = []
for entry in manifest["files"]:
    path = (root / entry["path"]).resolve()
    if not path.is_relative_to(root):
        raise SystemExit("Path outside archive: " + entry["path"])
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    git_digest = hashlib.sha1(b"blob " + str(len(data)).encode("ascii") + b"\0" + data).hexdigest()
    if len(data) != entry["bytes"] or digest != entry["sha256"] or git_digest != entry["git_blob_sha1"]:
        raise SystemExit("Integrity mismatch: " + entry["path"])
    checked.append({"path": entry["path"], "bytes": len(data), "sha256": digest, "git_blob_sha1": git_digest})
if len(checked) != manifest["source_file_count"] or sum(x["bytes"] for x in checked) != manifest["source_bytes"]:
    raise SystemExit("Manifest total mismatch")
print(json.dumps({"status": "ALL_PAYLOAD_BYTES_VERIFIED", "files": len(checked), "bytes": sum(x["bytes"] for x in checked)}, indent=2))
