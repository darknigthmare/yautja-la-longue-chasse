"""The derived reference patches must preserve exact native source pixels."""
import hashlib
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("eu_color_builder", ROOT / "scripts/build-yautja-expanded-universe-colors.py")
BUILDER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(BUILDER)


def encoded(image):
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


class ExpandedUniverseSourceTests(unittest.TestCase):
    def test_patch_preserves_native_pixels_alpha_and_region_order(self):
        image = Image.new("RGBA", (9, 7))
        for y in range(image.height):
            for x in range(image.width):
                image.putpixel((x, y), (x * 27, y * 31, (x + y) * 13, 128 + x * 14))
        rectangles = [[5, 1, 3, 2], [1, 3, 2, 4]]
        patch = BUILDER.patch_image(encoded(image), rectangles)
        self.assertEqual(patch.size, (5, 4))
        for y in range(2):
            for x in range(3):
                self.assertEqual(patch.getpixel((x, y)), image.getpixel((x + 5, y + 1)))
        for y in range(4):
            for x in range(2):
                self.assertEqual(patch.getpixel((x + 3, y)), image.getpixel((x + 1, y + 3)))
        for y in (2, 3):
            for x in range(3):
                self.assertEqual(patch.getpixel((x, y)), (0, 0, 0, 0))

    def test_invalid_rectangles_cannot_silently_add_background_pixels(self):
        image = encoded(Image.new("RGB", (12, 8), (20, 70, 130)))
        for rectangle in [[-1, 0, 2, 2], [0, -1, 2, 2], [11, 0, 2, 2], [0, 7, 2, 2], [0, 0, 0, 2]]:
            with self.subTest(rectangle=rectangle), self.assertRaises((ValueError, SystemError)):
                BUILDER.patch_image(image, [rectangle])

    def test_original_cache_checks_bytes_length_and_dimensions_before_crop_replay(self):
        image = encoded(Image.new("RGB", (12, 8), (20, 70, 130)))
        source = {"id": "fixture", "sha256": hashlib.sha256(image).hexdigest(), "bytes": len(image), "dimensions": [12, 8]}
        with tempfile.TemporaryDirectory() as temporary:
            cache = Path(temporary)
            (cache / "fixture.source").write_bytes(image)
            self.assertEqual(BUILDER.original_bytes(source, cache, False), image)
            self.assertIsNone(BUILDER.original_bytes(source, None, False))
            for changed in [{**source, "sha256": "0" * 64}, {**source, "bytes": len(image) + 1}, {**source, "dimensions": [8, 12]}]:
                with self.subTest(changed=changed), self.assertRaises(ValueError):
                    BUILDER.original_bytes(changed, cache, False)


if __name__ == "__main__":
    unittest.main()
