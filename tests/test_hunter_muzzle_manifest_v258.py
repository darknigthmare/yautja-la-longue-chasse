"""The native Jungle mouth calibration survives the arsenal regeneration path."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
MODULE = importlib.util.spec_from_file_location("arsenal_builder_v258", ROOT / "scripts/build-produced-arsenal-manifest.py")
builder = importlib.util.module_from_spec(MODULE)
MODULE.loader.exec_module(builder)


class JungleMuzzleManifestV258(unittest.TestCase):
    def setUp(self):
        catalogue = json.loads((ROOT / "app/game/data/producedArsenal.json").read_text())
        self.spec = json.loads((ROOT / "app/game/data/hunterMuzzleFlashV258.json").read_text())
        self.barrel = next(asset for asset in catalogue["assets"] if asset["id"] == self.spec["barrel"]["assetId"])
        self.barrel.pop("muzzle")
        self.sibling = next(asset for asset in catalogue["assets"] if asset["id"] != self.barrel["id"])
        self.original = {"assets": [self.barrel, self.sibling], "entries": catalogue["entries"]}

    def test_only_the_calibrated_source_changes_and_regeneration_is_idempotent(self):
        before = copy.deepcopy(self.original)
        output = builder.include_muzzle_calibration_v258(self.original, ROOT)
        self.assertEqual(self.original, before, "the generation input is not mutated")
        self.assertEqual(output["assets"][0], {**self.barrel, "muzzle": self.spec["barrel"]["muzzle"]})
        self.assertEqual(output["assets"][1], self.sibling)
        self.assertEqual(output["entries"], self.original["entries"])
        self.assertEqual(builder.include_muzzle_calibration_v258(output, ROOT), output)

    def test_substituted_missing_or_duplicated_barrel_is_rejected(self):
        for records in [[], [self.barrel, self.barrel], [{**self.barrel, "sha256": "0" * 64}]]:
            with self.subTest(records=len(records)), self.assertRaises(ValueError):
                builder.include_muzzle_calibration_v258({"assets": records}, ROOT)

    def test_conflicting_or_outside_source_calibration_is_rejected(self):
        for barrel in [{**self.barrel, "muzzle": {"x": 1, "y": 1}}, {**self.barrel, "width": 10}]:
            with self.subTest(barrel=barrel["id"]), self.assertRaises(ValueError):
                builder.include_muzzle_calibration_v258({"assets": [barrel]}, ROOT)


if __name__ == "__main__":
    unittest.main()
