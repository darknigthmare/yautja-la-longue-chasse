#!/usr/bin/env python3
"""Replay the 2026-12-07 PHG receipt without replacing the active samplers.

The common sampler is scripts/build-yautja-color-library.py from commit
297ce83574798a775a5f377c96e561e5b09837d6, Git blob
810ba0250fd07ae61c21898bdaa16f7577ca97bb. The extended sampler is the
preserved source-rect-v1 copy. Both are checked against the original receipt.
"""

import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PHG = HERE.relative_to(ROOT)
LEGACY_EXTENDED = ROOT / "production/yautja-colors-20261211/source-rect-v1/legacy-extended-sampler.py"


def stage(root: Path) -> None:
    # build-continuation.py resolves its dependencies relative to __file__.
    # A disposable checkout keeps those paths and the script's own SHA intact.
    shutil.copytree(HERE, root / PHG, ignore=shutil.ignore_patterns("__pycache__"))
    data = root / "app/game/data"
    data.mkdir(parents=True)
    for name in ("phgDriveV120Catalog.json", "yautjaPhgColorContinuation.json"):
        shutil.copyfile(ROOT / "app/game/data" / name, data / name)
    scripts = root / "scripts"
    scripts.mkdir()
    shutil.copyfile(HERE / "legacy-color-library.py", scripts / "build-yautja-color-library.py")
    shutil.copyfile(LEGACY_EXTENDED, scripts / "build-yautja-extended-pigments.py")


def verify(root: Path, archives: Path | None = None) -> None:
    receipt = json.loads((root / PHG / "sampling-receipt.json").read_bytes())
    recipe = root / PHG / "build-continuation.py"
    for path, key in (
        (recipe, "continuationScriptSha256"),
        (root / "scripts/build-yautja-color-library.py", "samplerSha256"),
        (root / "scripts/build-yautja-extended-pigments.py", "extendedSamplerSha256"),
    ):
        if hashlib.sha256(path.read_bytes()).hexdigest() != receipt[key]:
            raise ValueError(f"Historical script does not match the PHG receipt: {path.name}")
    args = [sys.executable, "-I", "-B", str(recipe), "--check"]
    if archives is not None:
        args.extend(["--archives", str(archives.resolve())])
    subprocess.run(args, cwd=root, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, help="Re-measure the four original ZIPs when supplied")
    options = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="phg-receipt-") as directory:
        workspace = Path(directory)
        stage(workspace)
        verify(workspace, options.archives)
