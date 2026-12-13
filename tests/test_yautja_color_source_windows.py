"""Counterexamples for composed authorities, source windows and retained receipts."""
import ast
import copy
import hashlib
import importlib.util
import io
import json
import math
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


sampler = load("source_window_triplets", "build-yautja-color-library.py")
extra = load("source_window_extended", "build-yautja-extended-pigments.py")


def png():
    image = Image.new("RGBA", (32, 32), (220, 0, 0, 255))
    image.paste((0, 0, 220, 255), (16, 0, 32, 32))
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def rect(x=0):
    return {"x": x, "y": 0, "width": 16, "height": 32, "imageWidth": 32, "imageHeight": 32}


class ComposedAuthorities(unittest.TestCase):
    def compose(self, documents):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for index, document in enumerate(documents):
                (root / f"{index}.json").write_text(json.dumps(document))
            return sampler.compose_catalogues(root, [f"{i}.json" for i in range(len(documents))], ("assets", "entries"))[0]

    def test_order_and_original_records_survive_composition(self):
        documents = [{"schemaVersion": 1, "assets": [{"id": "old"}], "entries": [{"id": "old-model"}]},
                     {"schemaVersion": 1, "assets": [{"id": "new", "sourceRect": rect()}], "entries": [{"id": "new-model"}]}]
        before = copy.deepcopy(documents)
        result = self.compose(documents)
        self.assertEqual(result["assets"], documents[0]["assets"] + documents[1]["assets"])
        self.assertEqual(documents, before)

    def test_duplicate_assets_or_models_cannot_shadow_older_authority(self):
        for field in ("assets", "entries"):
            documents = [{"schemaVersion": 1, "assets": [{"id": "old"}], "entries": [{"id": "old-model"}]},
                         {"schemaVersion": 1, "assets": [{"id": "new"}], "entries": [{"id": "new-model"}]}]
            documents[1][field][0]["id"] = documents[0][field][0]["id"]
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, "Duplicate"):
                self.compose(documents)

    def test_missing_authority_is_not_an_empty_optional_catalogue(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(FileNotFoundError):
                sampler.compose_catalogues(Path(directory), ["missing.json"], ("assets", "entries"))

    def test_invalid_schema_or_missing_arrays_fail_closed(self):
        for value in ({"schemaVersion": 2, "assets": [], "entries": []},
                      {"schemaVersion": 1, "assets": []}, {"schemaVersion": 1, "assets": {}, "entries": []}):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.compose([value])

    def test_undeclared_modular_source_cannot_receive_a_palette(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            documents = [
                {"schemaVersion": 1, "variants": [], "parts": [], "accessoryCollections": []},
                {"schemaVersion": 1, "variants": [{"id": "new", "defaultPartIds": ["piece"]}],
                 "parts": [{"id": "piece", "variantId": "new", "src": "/missing.png", "sourceRect": rect()}],
                 "accessoryCollections": []},
            ]
            for path, document in zip(sampler.USER_CATALOGUE_SOURCES, documents):
                target = root / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(json.dumps(document))
            target = root / sampler.SKINNER_SOURCE_MANIFEST
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(json.dumps({"assets": []}))
            with self.assertRaisesRegex(ValueError, "missing from its declared manifest"):
                sampler.read_user_catalogue(root)

    def test_collection_cannot_shadow_a_variant(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for index, path in enumerate(sampler.USER_CATALOGUE_SOURCES):
                target = root / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(json.dumps({"schemaVersion": 1, "variants": [{"id": "same"}] if index == 0 else [],
                    "parts": [], "accessoryCollections": [] if index == 0 else [{"id": "same"}]}))
            with self.assertRaisesRegex(ValueError, "shadow"):
                sampler.read_user_catalogue(root)


class ExactSourceWindows(unittest.TestCase):
    def test_two_windows_of_one_png_produce_separate_actual_pigments(self):
        data, before = png(), hashlib.sha256(png()).hexdigest()
        red = sampler.sample(data, source_rect=rect())
        blue = sampler.sample(data, source_rect=rect(16))
        self.assertEqual(set(red.values()), {"#dc0000"})
        self.assertEqual(set(blue.values()), {"#0000dc"})
        self.assertNotEqual(sampler.window_key("/same.png", source_rect=rect()),
                            sampler.window_key("/same.png", source_rect=rect(16)))
        self.assertEqual(hashlib.sha256(data).hexdigest(), before, "source bytes remain unchanged")

    def test_extended_pigments_cannot_leak_an_adjacent_atlas_cell(self):
        data = png()
        triplet = sampler.sample(data, source_rect=rect())
        cropped, counts = extra.extended(data, triplet, source_rect=rect())
        full, _ = extra.extended(data, triplet)
        self.assertEqual(cropped, [])
        self.assertTrue(any(value["hex"] == "#0000dc" for value in full))
        self.assertEqual((counts["width"], counts["height"], counts["eligibleOpaquePixels"]), (16, 32, 512))

    def test_invalid_coordinates_and_replaced_image_dimensions_are_rejected(self):
        invalid = [None, [], {}, {**rect(), "x": -1}, {**rect(), "width": 0}, {**rect(), "x": 17},
                   {**rect(), "width": True}, {**rect(), "height": 1.5},
                   {**rect(), "imageWidth": 64}, {**rect(), "imageHeight": 31}]
        for value in invalid[1:]:
            with self.subTest(value=value), self.assertRaises(ValueError):
                sampler.sample(png(), source_rect=value)
        with self.assertRaisesRegex(ValueError, "Ambiguous"):
            sampler.sample(png(), {"columns": 2, "rows": 1, "column": 0, "row": 0}, rect())

    def test_changed_source_bytes_or_dimensions_do_not_attest_a_window(self):
        data = png()
        record = {"sha256": sampler.sha(data), "bytes": len(data), "width": 32, "height": 32,
                  "artStatus": "generated-unvalidated", "canonicalFidelity": "unvalidated"}
        self.assertEqual(sampler.verify_source_record("/source.png", data, {"/source.png": record}),
                         {"artStatus": "generated-unvalidated", "canonicalFidelity": "unvalidated"})
        for change in ({"sha256": "0" * 64}, {"bytes": len(data) + 1}, {"width": 33}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                sampler.verify_source_record("/source.png", data, {"/source.png": {**record, **change}})


class HistoricalReceipts(unittest.TestCase):
    def jobs(self, changed=None):
        sample = {"id": "old", "colors": {"primary": "#dc0000", "secondary": "#dc0000", "accent": "#dc0000"}}
        proof = {"paletteId": "arsenal-model", "sampleId": "old", "path": "/old.png", "sha256": "a" * 64,
                 "historicalMarker": "keep-this-exact-record"}
        new_proof = {**proof, **(changed or {})}
        palettes = {"palettes": [{"id": "arsenal-model", "samples": [sample]}]}
        inputs = {path: json.dumps(value).encode() for path, value in {
            "old.json": palettes, "old-receipt.json": {"samples": [proof]},
            "new.json": palettes, "new-receipt.json": {"samples": [new_proof]}}.items()}
        with patch.object(extra, "SOURCES", (("old.json", "old-receipt.json"), ("new.json", "new-receipt.json"))):
            return extra.sampling_jobs(inputs)

    def test_matching_current_authority_keeps_one_exact_older_receipt(self):
        _, jobs, _ = self.jobs()
        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0][2]["historicalMarker"], "keep-this-exact-record")

    def test_current_source_cannot_replace_the_pixels_or_window_of_an_old_sample(self):
        for changed in ({"sha256": "b" * 64}, {"sourceRect": rect()}, {"path": "/other.png"}):
            with self.subTest(changed=changed), self.assertRaisesRegex(ValueError, "Conflicting"):
                self.jobs(changed)

    def test_verified_historical_sampler_is_preserved_without_relabelling_the_receipt(self):
        prior = {"samplerSha256": extra.LEGACY_SAMPLER_SHA256, "sha256": "a" * 64}
        before = copy.deepcopy(prior)
        result = extra.retained_sampler_source(prior, {"archive": "old.zip", "member": "old.png"})
        self.assertEqual(result, {"path": extra.LEGACY_SAMPLER_PATH, "sha256": extra.LEGACY_SAMPLER_SHA256})
        self.assertEqual(prior, before)

    def test_unknown_sampler_window_reuse_and_tampered_historical_code_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "unverified"):
            extra.retained_sampler_source({"samplerSha256": "0" * 64}, {})
        with self.assertRaisesRegex(ValueError, "unverified"):
            extra.retained_sampler_source({"samplerSha256": extra.LEGACY_SAMPLER_SHA256}, {"sourceRect": rect()})
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target = root / extra.LEGACY_SAMPLER_PATH
            target.parent.mkdir(parents=True)
            target.write_text("# altered source")
            with patch.object(extra, "ROOT", root), self.assertRaisesRegex(ValueError, "fingerprint changed"):
                extra.retained_sampler_source({"samplerSha256": extra.LEGACY_SAMPLER_SHA256},
                    {"archive": "old.zip", "member": "old.png"})

    def test_unchanged_unwindowed_algorithm_matches_the_exact_pinned_historical_code(self):
        historical = (ROOT / extra.LEGACY_SAMPLER_PATH).read_bytes()
        self.assertEqual(hashlib.sha256(historical).hexdigest(), extra.LEGACY_SAMPLER_SHA256)
        tree = ast.parse(historical)
        functions = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in ("lab", "extended")]
        self.assertEqual(len(functions), 2)
        scope = {"np": np, "math": math, "io": io, "Image": Image}
        exec(compile(ast.Module(body=functions, type_ignores=[]), "<exact-historical-sampler>", "exec"), scope)
        images = [png()]
        pixels = np.random.default_rng(329).integers(0, 256, (32, 32, 4), dtype=np.uint8)
        pixels[:, :, 3] = 255
        buffer = io.BytesIO()
        Image.fromarray(pixels, "RGBA").save(buffer, format="PNG")
        images.append(buffer.getvalue())
        for data in images:
            for atlas in (None, {"columns": 2, "rows": 1, "column": 1, "row": 0}):
                triplet = sampler.sample(data, atlas)
                self.assertEqual(extra.extended(data, triplet, atlas), scope["extended"](data, triplet, atlas))


if __name__ == "__main__":
    unittest.main()
