#!/usr/bin/env python3
import argparse, hashlib, json, os, zipfile
from pathlib import Path, PurePosixPath
parser = argparse.ArgumentParser(description="Restore exact Yautja ZIP archives")
parser.add_argument("--destination", required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parent
destination = Path(args.destination)
manifest = json.loads((root / "MANIFEST.json").read_text())
destination.mkdir(parents=True, exist_ok=True)
for archive in manifest["archives"]:
    name = archive["name"]
    if Path(name).name != name or "\\" in name:
        raise RuntimeError("Unsafe archive name")
    output = destination / name
    if output.exists():
        raise RuntimeError("Refuse to replace existing file: " + name)
    digest, total = hashlib.sha256(), 0
    try:
        with output.open("xb") as target:
            for entry in archive["chunks"]:
                member = PurePosixPath(entry["path"])
                if member.is_absolute() or ".." in member.parts or "\\" in entry["path"]:
                    raise RuntimeError("Unsafe chunk path")
                part_hash, part_bytes = hashlib.sha256(), 0
                with root.joinpath(*member.parts).open("rb") as source:
                    while True:
                        payload = source.read(1024 * 1024)
                        if not payload: break
                        target.write(payload); digest.update(payload); part_hash.update(payload)
                        total += len(payload); part_bytes += len(payload)
                if part_bytes != entry["bytes"] or part_hash.hexdigest() != entry["sha256"]:
                    raise RuntimeError("Chunk mismatch: " + entry["path"])
        if total != archive["bytes"] or digest.hexdigest() != archive["sha256"]:
            raise RuntimeError("Archive hash mismatch: " + name)
        with zipfile.ZipFile(output) as source:
            if source.testzip() is not None:
                raise RuntimeError("ZIP CRC mismatch: " + name)
        print("Verified:", name, total, "bytes")
    except Exception:
        output.unlink(missing_ok=True)
        raise
