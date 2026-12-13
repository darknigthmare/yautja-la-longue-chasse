"""The City study survives reconstruction without trusting installed records."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("city_arsenal", ROOT / "scripts/build-produced-arsenal-manifest.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)
IDENT = "city-neca-short-mount-study-v261"


class CityStudySource(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="city-study-source-")
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.paths = list(builder.CITY_SHORT_MOUNT_V261_SOURCES)
        self.records = json.loads((ROOT / self.paths[0]).read_text())
        self.native = "public" + self.records["asset"]["src"]
        for relative in [*self.paths, self.native]:
            target = self.root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / relative, target)
        self.empty = {"assets": [], "entries": []}

    def compose(self, source=None):
        return builder.include_city_short_mount_v261(self.empty if source is None else source, self.root)

    def test_exact_sources_keep_native_geometry_and_historical_records(self):
        historical = {"assets": [{"id": "historical-city", "geometry": [1, 2, 3]}],
                      "entries": [{"id": "historical-city", "binding": {"kind": "weapon", "id": "plasma-caster"}}]}
        before = copy.deepcopy(historical)
        source_hashes = {p: hashlib.sha256((self.root / p).read_bytes()).hexdigest()
                         for p in [*self.paths, self.native]}
        result = self.compose(historical)
        self.assertEqual(historical, before)
        self.assertEqual(result["entries"][-1], self.records["entry"])
        self.assertEqual(result["assets"][-1], {**self.records["asset"], "boundsAlphaMinimum": 24})
        for field in ("assets", "entries"):
            self.assertEqual(result[field][0], before[field][0])
        self.assertEqual(source_hashes, {p: hashlib.sha256((self.root / p).read_bytes()).hexdigest()
                                         for p in source_hashes})

    def test_corrupted_installed_values_cannot_become_authority(self):
        path = self.root / "app/game/data/producedArsenal.json"
        path.parent.mkdir(parents=True)
        corrupt = {"assets": [{"id": IDENT, "pivot": {"x": 0, "y": 0}}],
                   "entries": [{"id": IDENT, "canonicalFidelity": "certified"}]}
        path.write_text(json.dumps(corrupt))
        result = self.compose()
        self.assertEqual(result["entries"], [self.records["entry"]])
        self.assertEqual(result["assets"][0]["pivot"], self.records["asset"]["pivot"])
        self.assertEqual(json.loads(path.read_text()), corrupt)

    def test_missing_source_cannot_silently_remove_city(self):
        (self.root / self.paths[0]).unlink()
        with self.assertRaisesRegex(ValueError, "City V261 pinned source"):
            self.compose()

    def test_modified_historical_record_is_rejected(self):
        path = self.root / self.paths[0]
        path.write_bytes(path.read_bytes() + b"\n")
        with self.assertRaisesRegex(ValueError, "City V261 source pin mismatch"):
            self.compose()

    def test_modified_native_image_is_rejected(self):
        path = self.root / self.native
        data = bytearray(path.read_bytes())
        data[-1] ^= 1
        path.write_bytes(data)
        with self.assertRaisesRegex(ValueError, "Native byte integrity mismatch"):
            self.compose()

    def test_duplicate_identity_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "Duplicate City V261"):
            self.compose({"assets": [], "entries": [self.records["entry"]]})

    def test_alpha_threshold_is_required_for_existing_bounds(self):
        asset = self.records["asset"]
        with self.assertRaisesRegex(ValueError, "Native bounds mismatch"):
            builder.verify_native_png_records([asset], self.root)
        self.assertEqual(builder.verify_native_png_records([{**asset, "boundsAlphaMinimum": 24}], self.root),
                         {"verifiedPngFiles": 1, "nativeBytes": asset["bytes"]})


if __name__ == "__main__":
    unittest.main()
