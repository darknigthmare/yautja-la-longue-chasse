#!/usr/bin/env python3
"""Materialize the pinned 83 MMK selections without transforming their bytes.

Original production paths may stay sparse locally. Git at the pinned baseline
is the source; only the public copies are materialized. Existing destination
files are verified and never silently replaced. --verify-only is read-only.
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path, PurePosixPath
import subprocess
import threading


SOURCE_COMMIT = "8b944fe2279e57c050df19138501dbbfb99a8b87"
SOURCE_PREFIX = "production/homeworld-sectors-20261103/sprites/"
PUBLIC_PREFIX = "public/game/homeworld/mmk-pass7-source-recovery-20261204/"
EXPECTED_COUNT = 83
EXPECTED_BYTES = 135_056_743


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def git_blob(data: bytes) -> str:
    return hashlib.sha1(b"blob " + str(len(data)).encode("ascii") + b"\0" + data).hexdigest()


def verify(data: bytes, entry: dict) -> None:
    if len(data) != entry["size"] or sha256(data) != entry["sha256"]:
        raise ValueError(f"Native size/SHA256 mismatch: {entry['sourceAssetId']}")
    if git_blob(data) != entry["sha"]:
        raise ValueError(f"Git blob mismatch: {entry['sourceAssetId']}")
    if data[:8] != b"\x89PNG\r\n\x1a\n" or len(data) < 33:
        raise ValueError(f"Not a native PNG: {entry['sourceAssetId']}")
    if int.from_bytes(data[16:20], "big") != entry["width"]:
        raise ValueError(f"Width mismatch: {entry['sourceAssetId']}")
    if int.from_bytes(data[20:24], "big") != entry["height"] or data[25] != 6:
        raise ValueError(f"Height/RGBA mismatch: {entry['sourceAssetId']}")


def safe_path(root: Path, text: str, prefix: str) -> Path:
    path = PurePosixPath(text)
    if path.is_absolute() or ".." in path.parts or not text.startswith(prefix):
        raise ValueError(f"Unexpected destination/source path: {text}")
    result = root.joinpath(*path.parts)
    result.resolve().relative_to(root)
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--workers", type=int, default=3, choices=(1, 2, 3))
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    root = args.repo_root.resolve()
    folder = root / "production/homeworld-mmk-source-access-20261204"
    selection_path = folder / "selection.json"
    selection_bytes = selection_path.read_bytes()
    selection = json.loads(selection_bytes)
    records = selection["selected"]
    if selection["sourceCommit"] != SOURCE_COMMIT:
        raise ValueError("The source commit is not the pinned baseline")
    if len(records) != EXPECTED_COUNT or sum(x["size"] for x in records) != EXPECTED_BYTES:
        raise ValueError("The source selection/count changed")
    if len({x["sha"] for x in records}) != EXPECTED_COUNT:
        raise ValueError("The native sources are not unique")
    lock = threading.Lock()
    journal_path = folder / "copy-receipts.jsonl"
    existing_journal = {}
    if journal_path.exists():
        existing_journal = {r["installedSourcePath"]: r for r in
                            (json.loads(line) for line in journal_path.read_text().splitlines())}

    def materialize(entry: dict) -> dict:
        safe_path(root, entry["sourcePath"], SOURCE_PREFIX)
        destination = safe_path(root, entry["installedSourcePath"], PUBLIC_PREFIX)
        if destination.is_symlink():
            raise ValueError(f"Destination must contain native bytes: {destination}")
        if destination.exists():
            verify(destination.read_bytes(), entry)
        else:
            if args.verify_only:
                raise FileNotFoundError(destination)
            result = subprocess.run(
                ["git", "show", f"{SOURCE_COMMIT}:{entry['sourcePath']}"],
                cwd=root, capture_output=True, timeout=60, check=True,
            )
            data = result.stdout
            verify(data, entry)
            destination.parent.mkdir(parents=True, exist_ok=True)
            temporary = destination.with_name(destination.name + ".part")
            if temporary.exists():
                raise FileExistsError(f"Unfinished copy must be inspected first: {temporary}")
            with temporary.open("xb") as handle:
                handle.write(data)
            if destination.exists():
                verify(destination.read_bytes(), entry)
                temporary.unlink()
            else:
                temporary.rename(destination)
            verify(destination.read_bytes(), entry)
        receipt = {"sourceCommit": SOURCE_COMMIT, **entry,
                   "copyStatus": "byte-identical-native-source", "pixelTransforms": False}
        if not args.verify_only:
            with lock:
                prior = existing_journal.get(entry["installedSourcePath"])
                if prior is not None and prior != receipt:
                    raise ValueError("An existing copy receipt differs from the verified selection")
                if prior is None:
                    with journal_path.open("a", encoding="utf-8") as handle:
                        handle.write(json.dumps(receipt, ensure_ascii=False, separators=(",", ":")) + "\n")
                    existing_journal[entry["installedSourcePath"]] = receipt
        return receipt

    completed = []
    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        tasks = [executor.submit(materialize, entry) for entry in records]
        for task in as_completed(tasks):
            completed.append(task.result())
            if len(completed) % 10 == 0 or len(completed) == EXPECTED_COUNT:
                print(json.dumps({"verified": len(completed), "total": EXPECTED_COUNT}), flush=True)
    completed.sort(key=lambda entry: entry["sourceAssetId"])
    report = {
        "schema": "yautja.homeworld-mmk-native-materialization.v1",
        "status": "PASS", "sourceCommit": SOURCE_COMMIT,
        "observedAt": datetime.now(timezone.utc).isoformat(),
        "verifiedCount": len(completed), "nativeBytes": sum(x["size"] for x in completed),
        "selectionSha256": sha256(selection_bytes),
        "importerSha256": sha256(Path(__file__).read_bytes()),
        "pixelTransforms": False, "newGenerations": 0,
        "sourceProductionPathsNeedNotBeMaterialized": True,
        "verificationScope": "Public byte copies, Git SHA, SHA256, size and PNG RGBA dimensions only.",
        "artisticApproval": False, "runtimeGameplayValidation": False,
        "files": completed,
    }
    if not args.verify_only:
        (folder / "materialization.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({k: v for k, v in report.items() if k != "files"}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
