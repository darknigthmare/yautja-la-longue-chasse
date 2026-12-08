"""Pixel-level contracts for extra pigments, independent of production artwork."""
import importlib.util
import io
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

path = Path(__file__).resolve().parents[1] / "scripts/build-yautja-extended-pigments.py"
spec = importlib.util.spec_from_file_location("extended_yautja_pigments", path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def png(pixels):
    buffer = io.BytesIO()
    Image.fromarray(pixels.astype(np.uint8)).save(buffer, format="PNG")
    return buffer.getvalue()


class ExtendedPigmentPixels(unittest.TestCase):
    def test_small_red_detail_survives_a_large_neutral_surface(self):
        image = np.full((100, 100, 4), [120, 120, 120, 255], dtype=np.uint8)
        image[:10, :2] = [190, 24, 30, 255]
        extra, proof = module.extended(png(image), {"primary": "#787878", "secondary": "#282828", "accent": "#eeeeee"})
        self.assertIn("#be181e", [entry["hex"] for entry in extra])
        self.assertEqual(proof["eligibleOpaquePixels"], 10000)
        self.assertEqual(proof["sampledOpaquePixels"], 10000)

    def test_transparent_and_soft_edges_never_supply_a_pigment(self):
        image = np.full((100, 100, 4), [120, 120, 120, 255], dtype=np.uint8)
        image[:30] = [0, 255, 0, 0]
        image[30:60] = [0, 0, 255, 223]
        extra, proof = module.extended(png(image), {"primary": "#787878", "secondary": None, "accent": None})
        self.assertEqual(extra, [])
        self.assertEqual(proof["eligibleOpaquePixels"], 4000)

    def test_atlas_cell_does_not_borrow_its_neighbours_colour(self):
        image = np.full((100, 200, 4), [120, 120, 120, 255], dtype=np.uint8)
        image[:, 100:] = [255, 0, 0, 255]
        extra, proof = module.extended(png(image), {"primary": "#787878", "secondary": None, "accent": None},
                                       {"columns": 2, "rows": 1, "column": 0, "row": 0})
        self.assertEqual(extra, [])
        self.assertEqual((proof["width"], proof["height"]), (100, 100))

    def test_every_extra_hex_is_a_real_opaque_pixel_and_is_repeatable(self):
        image = np.zeros((128, 128, 4), dtype=np.uint8)
        y, x = np.indices((128, 128))
        image[:, :, 0] = x * 2
        image[:, :, 1] = y * 2
        image[:, :, 2] = (x + y) % 256
        image[:, :, 3] = 255
        source = png(image)
        colors = {"primary": "#777777", "secondary": "#222222", "accent": "#dddddd"}
        extra, proof = module.extended(source, colors)
        self.assertEqual((extra, proof), module.extended(source, colors))
        self.assertGreater(len(extra), 0)
        self.assertLessEqual(len(extra), 9)
        actual = {tuple(pixel[:3]) for pixel in image.reshape(-1, 4)}
        for entry in extra:
            rgb = tuple(int(entry["hex"][i:i + 2], 16) for i in (1, 3, 5))
            self.assertIn(rgb, actual)
            self.assertNotIn(entry["hex"], colors.values())
            self.assertGreaterEqual(entry["sampledShare"], .001)

    def test_sampling_budget_is_bounded_for_large_images(self):
        image = np.full((1000, 1000, 4), [50, 50, 50, 255], dtype=np.uint8)
        _, proof = module.extended(png(image), {"primary": "#323232", "secondary": None, "accent": None})
        self.assertLessEqual(proof["sampledOpaquePixels"], 32768)
        self.assertEqual(proof["eligibleOpaquePixels"], 1000000)

    def test_empty_alpha_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "opaque"):
            module.extended(png(np.zeros((10, 10, 4))), {"primary": "#121212", "secondary": None, "accent": None})


if __name__ == "__main__":
    unittest.main()
