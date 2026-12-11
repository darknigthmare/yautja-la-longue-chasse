#!/usr/bin/env python3
"""Restore the original ZIP without extracting or executing any archive member."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--output", type=Path, help="New output ZIP; an existing path is never overwritten")
    group.add_argument("--check-only", action="store_true", help="Verify all bytes without creating an output ZIP")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    manifest = json.loads((root / "MANIFEST.json").read_text(encoding="utf-8"))
    if len(manifest["archives"]) != 1:
        raise ValueError("Exactly one archive is required")
    archive = manifest["archives"][0]
    chunks = archive["chunks"]
    if len({c["path"] for c in chunks}) != len(chunks) or not chunks:
        raise ValueError("Empty or duplicate chunk list")
    output = args.output.absolute() if args.output else None
    if output and (output.exists() or output.is_symlink()):
        raise FileExistsError("Output already exists; refusing to overwrite it")
    if output and not output.parent.is_dir():
        raise NotADirectoryError("Output directory must already exist")
    total = 0
    complete_sha256 = hashlib.sha256()
    complete_git = hashlib.sha1(b"blob " + str(archive["bytes"]).encode("ascii") + b"\x00")
    temporary = None
    stream = None
    try:
        if output:
            stream = tempfile.NamedTemporaryFile(mode="wb", prefix=".archive-restore-", suffix=".partial", dir=output.parent, delete=False)
            temporary = Path(stream.name)
        for chunk in chunks:
            relative = Path(chunk["path"])
            if relative.is_absolute() or ".." in relative.parts:
                raise ValueError("Unsafe chunk path")
            source = (root / relative).resolve(strict=True)
            if not source.is_relative_to(root) or not source.is_file():
                raise ValueError("Chunk is outside the archive directory")
            count = 0
            sha = hashlib.sha256()
            git = hashlib.sha1(b"blob " + str(chunk["bytes"]).encode("ascii") + b"\x00")
            with source.open("rb") as handle:
                for block in iter(lambda: handle.read(1024 * 1024), b""):
                    count += len(block)
                    sha.update(block)
                    git.update(block)
                    complete_sha256.update(block)
                    complete_git.update(block)
                    if stream:
                        stream.write(block)
            if count != chunk["bytes"] or sha.hexdigest() != chunk["sha256"] or git.hexdigest() != chunk["git_blob_sha"]:
                raise ValueError("Chunk identity mismatch: " + relative.as_posix())
            total += count
        if total != archive["bytes"] or complete_sha256.hexdigest() != archive["sha256"] or complete_git.hexdigest() != archive["original_git_blob_sha"]:
            raise ValueError("Reconstructed archive identity mismatch")
        if stream:
            stream.flush()
            os.fsync(stream.fileno())
            stream.close()
            stream = None
            os.link(temporary, output)  # Atomic no-overwrite publication in the same directory.
        print(json.dumps({"status": "VERIFIED" if args.check_only else "RESTORED", "archive": archive["name"], "bytes": total, "sha256": complete_sha256.hexdigest(), "chunks": len(chunks)}, ensure_ascii=False))
    finally:
        if stream:
            stream.close()
        if temporary and temporary.exists():
            temporary.unlink()

if __name__ == "__main__":
    main()
