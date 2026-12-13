"""Fail-closed production sampler checks on small native PNG fixtures."""
import copy
import hashlib
import importlib.util
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

path = Path(__file__).resolve().parents[1] / "scripts/build-yautja-arsenal-colors.py"
spec = importlib.util.spec_from_file_location("arsenal_yautja_pigments", path)
assert spec is not None and spec.loader is not None
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ArsenalSourceIntegrity(unittest.TestCase):
    def rejected_catalogue(self, revisions, message):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            assets = []
            for index, (ident, revision_of) in enumerate(revisions.items()):
                image = Image.new("RGBA", (16, 16), (90 + index * 30, 60, 120, 255))
                buffer = io.BytesIO()
                image.save(buffer, format="PNG")
                data = buffer.getvalue()
                src = "/assets/produced-arsenal/" + ident + ".png"
                target = root / ("public" + src)
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
                assets.append({"id": ident, "src": src, "width": 16, "height": 16,
                               "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
                               "revisionOf": revision_of, "sourceUrls": [], "referenceIds": []})
            catalogue = root / "catalogue.json"
            catalogue.write_text(json.dumps({"schemaVersion": 1, "assets": assets, "entries": [{
                "id": "model", "label": "Model", "family": "sword", "defaultAssetId": "active",
                "visuals": [{"assetId": "active", "role": "main", "state": "default"}],
                "sourceUrls": [], "referenceIds": [],
            }]}))
            labels = root / "labels.json"
            labels.write_text(json.dumps({"assets": []}))
            output, receipt = root / "palettes.json", root / "receipt.json"
            with patch.multiple(module, ROOT=root, CATALOGUE=catalogue, LABEL_CATALOGUE=labels,
                                OUTPUT=output, RECEIPT=receipt, ADDITIONAL_CATALOGUES=()):
                with self.assertRaisesRegex(ValueError, message):
                    module.build(False)
            self.assertFalse(output.exists(), "invalid provenance must not publish a palette")
            self.assertFalse(receipt.exists(), "invalid provenance must not attest a receipt")

    def test_unrelated_orphan_still_fails_after_a_valid_revision(self):
        self.rejected_catalogue({"active": "previous", "previous": None, "unrelated": None},
                                "Assign source assets.*unrelated")

    def test_cycle_is_rejected_even_with_an_existing_model(self):
        self.rejected_catalogue({"active": "previous", "previous": "active"},
                                "Cyclic arsenal source revision")


class PreservedRevisionSourcesTest(unittest.TestCase):
    def test_multiple_generations_keep_exact_sources_without_changing_visuals(self):
        assets = {"old": {"revisionOf": None}, "middle": {"revisionOf": "old"},
                  "current": {"revisionOf": "middle"}, "unrelated": {"revisionOf": None}}
        visuals = [{"assetId": "current", "role": "main", "state": "default"}]
        before = copy.deepcopy((visuals, assets))
        self.assertEqual(module.retained_revision_sources(visuals, assets), [
            {"assetId": "middle", "supersededByAssetIds": ["current"]},
            {"assetId": "old", "supersededByAssetIds": ["middle"]},
        ])
        self.assertEqual((visuals, assets), before)

    def test_retained_visual_states_are_not_reclassified_as_historical(self):
        assets = {"old": {"revisionOf": None}, "new": {"revisionOf": "old"}}
        visuals = [{"assetId": "new"}, {"assetId": "old"}]
        self.assertEqual(module.retained_revision_sources(visuals, assets), [])

    def test_shared_predecessor_is_sampled_once_with_both_explicit_successors(self):
        assets = {"old": {"revisionOf": None}, "left": {"revisionOf": "old"},
                  "right": {"revisionOf": "old"}}
        self.assertEqual(module.retained_revision_sources([{"assetId": "left"}, {"assetId": "right"}], assets), [
            {"assetId": "old", "supersededByAssetIds": ["left", "right"]},
        ])

    def test_missing_ancestor_does_not_invent_a_source_or_claim_a_similar_name(self):
        assets = {"weapon-r2": {"revisionOf": "weapon"}, "weapon-other": {"revisionOf": None}}
        self.assertEqual(module.retained_revision_sources([{"assetId": "weapon-r2"}], assets), [])

    def test_cycles_cannot_create_historical_ownership(self):
        for assets in ({"current": {"revisionOf": "current"}},
                       {"current": {"revisionOf": "old"}, "old": {"revisionOf": "current"}}):
            with self.subTest(assets=assets), self.assertRaisesRegex(ValueError, "Cyclic arsenal source revision"):
                module.retained_revision_sources([{"assetId": "current"}], assets)

    def test_invalid_revision_identity_cannot_silently_terminate_provenance(self):
        for invalid in ("", 0, False, [], {}):
            with self.subTest(revision=invalid), self.assertRaisesRegex(ValueError, "Invalid arsenal source revision"):
                module.retained_revision_sources([{"assetId": "current"}], {"current": {"revisionOf": invalid}})


if __name__ == "__main__":
    unittest.main()
