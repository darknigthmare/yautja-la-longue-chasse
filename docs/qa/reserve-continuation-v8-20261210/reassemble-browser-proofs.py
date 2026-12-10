#!/usr/bin/env python3
"""Reassemble the exact original Reserve V8 browser archive and verify its members."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

root = Path(__file__).resolve().parent
manifest = json.loads((root / "browser-proofs" / "manifest.json").read_text(encoding="utf-8"))
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=root / manifest["archive"])
args = parser.parse_args()
if args.output.exists():
    raise SystemExit("Output already exists; choose a new --output path.")
total = hashlib.sha256()
written = 0
with args.output.open("xb") as out:
    for part in manifest["parts"]:
        raw = (root / "browser-proofs" / part["path"]).read_bytes()
        if len(raw) != part["bytes"] or hashlib.sha256(raw).hexdigest() != part["sha256"]:
            raise SystemExit("Invalid segment: " + part["path"])
        total.update(raw)
        written += len(raw)
        out.write(raw)
if written != manifest["bytes"] or total.hexdigest() != manifest["sha256"]:
    raise SystemExit("Archive identity mismatch.")
with zipfile.ZipFile(args.output) as archive:
    if archive.testzip() is not None:
        raise SystemExit("ZIP CRC mismatch.")
    members = json.loads(archive.read("members-manifest.json"))["members"]
    for member in members:
        raw = archive.read(member["path"])
        if len(raw) != member["bytes"] or hashlib.sha256(raw).hexdigest() != member["sha256"]:
            raise SystemExit("Member identity mismatch: " + member["path"])
    pngs = sum(row["path"].endswith(".png") for row in members)
    if pngs != manifest["pngCount"]:
        raise SystemExit("Unexpected PNG count.")
print(json.dumps({"status": "PASS", "archive": str(args.output), "bytes": written,
                  "sha256": total.hexdigest(), "pngCount": pngs}))
