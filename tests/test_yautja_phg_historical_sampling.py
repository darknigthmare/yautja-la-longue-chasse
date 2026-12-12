"""Negative checks for the immutable PHG continuation reproducibility job."""
import importlib.util
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
PHG = Path("production/yautja-colors-continuation-20261207/phg")
spec = importlib.util.spec_from_file_location("phg_replay", ROOT / PHG / "check-historical-samples.py")
replay = importlib.util.module_from_spec(spec)
spec.loader.exec_module(replay)


class HistoricalPhgSampling(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.workspace = Path(directory.name)
        replay.stage(self.workspace)

    def test_substituted_scripts_fail_before_import(self):
        for relative in (
            "scripts/build-yautja-color-library.py",
            "scripts/build-yautja-extended-pigments.py",
            PHG / "build-continuation.py",
        ):
            with self.subTest(path=relative):
                path = self.workspace / relative
                original = path.read_bytes()
                try:
                    path.write_bytes(original + b"\n")
                    with self.assertRaisesRegex(ValueError, "Historical script does not match"):
                        replay.verify(self.workspace)
                finally:
                    path.write_bytes(original)

    def test_archive_request_never_falls_back_to_retained_samples(self):
        result = subprocess.run(
            [sys.executable, "-I", "-B", str(ROOT / PHG / "check-historical-samples.py"),
             "--archives", str(self.workspace / "missing-originals")],
            capture_output=True, text=True,
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("YAUTJA_PHG_PEAUX_DREADS_PARURES_01_SUR_04.zip", result.stderr)
        self.assertIn("FileNotFoundError", result.stderr)


if __name__ == "__main__":
    unittest.main()
