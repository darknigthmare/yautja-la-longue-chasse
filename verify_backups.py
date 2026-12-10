#!/usr/bin/env python3
"""Verify the delivered backup files without extracting or changing anything."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import zipfile


def main():
    root = Path(__file__).resolve().parent
    manifest = json.loads((root / "MANIFEST.json").read_text(encoding="utf-8"))
    for entry in manifest["archives"]:
        path = root / entry["name"]
        payload = path.read_bytes()
        if len(payload) != entry["bytes"]:
            raise SystemExit(f"Incorrect size: {path.name}")
        if hashlib.sha256(payload).hexdigest() != entry["sha256"]:
            raise SystemExit(f"Incorrect SHA-256: {path.name}")
        git_header = f"blob {len(payload)}\0".encode()
        if hashlib.sha1(git_header + payload).hexdigest() != entry["git_blob_sha1"]:
            raise SystemExit(f"Incorrect Git blob: {path.name}")
        with zipfile.ZipFile(path) as archive:
            for name in archive.namelist():
                member = PurePosixPath(name)
                if member.is_absolute() or ".." in member.parts or "\\" in name:
                    raise SystemExit(f"Unsafe archive member: {name}")
            damaged = archive.testzip()
            if damaged:
                raise SystemExit(f"Incorrect ZIP CRC: {path.name}: {damaged}")
        print(f"Verified: {path.name} ({len(payload)} bytes)")


if __name__ == "__main__":
    main()
