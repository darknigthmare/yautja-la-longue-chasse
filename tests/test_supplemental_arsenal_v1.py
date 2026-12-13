"""The independent atlas catalogue participates in exact native-file coverage."""
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("supplemental_arsenal", ROOT / "scripts/build-produced-arsenal-manifest.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class SupplementalArsenal(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="supplemental-arsenal-")
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.source = json.loads((ROOT / builder.SUPPLEMENTAL_ARSENAL_V1).read_text())
        for relative in [builder.SUPPLEMENTAL_ARSENAL_V1, *["public" + a["src"] for a in self.source["assets"]]]:
            target = self.root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / relative, target)

    def test_exact_native_atlases_are_verified_without_becoming_primary_models(self):
        source, report = builder.verify_supplemental_arsenal_v1(self.root)
        self.assertEqual(source, self.source)
        self.assertEqual(report, {"verifiedSupplementalPngFiles": 9, "supplementalModels": 6,
                                  "supplementalNativeBytes": sum(a["bytes"] for a in self.source["assets"])})

    def test_extra_unregistered_png_is_still_rejected(self):
        (self.root / "public/assets/produced-arsenal/unregistered.png").write_bytes(b"not-admitted")
        with self.assertRaisesRegex(ValueError, "unregistered=.*unregistered.png"):
            builder.verify_native_files({"assets": [], "entries": []}, self.root)

    def test_missing_or_changed_catalogue_cannot_hide_assets(self):
        path = self.root / builder.SUPPLEMENTAL_ARSENAL_V1
        path.write_bytes(path.read_bytes() + b"\n")
        with self.assertRaisesRegex(ValueError, "Supplemental arsenal source pin mismatch"):
            builder.verify_supplemental_arsenal_v1(self.root)
        path.unlink()
        with self.assertRaisesRegex(ValueError, "supplemental arsenal"):
            builder.verify_supplemental_arsenal_v1(self.root)

    def test_native_image_tampering_is_rejected(self):
        path = self.root / ("public" + self.source["assets"][0]["src"])
        data = bytearray(path.read_bytes())
        data[-1] ^= 1
        path.write_bytes(data)
        with self.assertRaisesRegex(ValueError, "Supplemental native byte integrity mismatch"):
            builder.verify_supplemental_arsenal_v1(self.root)


if __name__ == "__main__":
    unittest.main()
