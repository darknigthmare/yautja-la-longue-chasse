"""Revision provenance checks for the arsenal pigment generator."""
from __future__ import annotations

import copy
import importlib.util
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("arsenal_pigments", ROOT / "scripts/build-yautja-arsenal-colors.py")
assert SPEC is not None and SPEC.loader is not None
GENERATOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(GENERATOR)


class PreservedRevisionSourcesTest(unittest.TestCase):
    def test_multiple_generations_keep_exact_sources_without_changing_visuals(self):
        assets = {"old": {"revisionOf": None}, "middle": {"revisionOf": "old"},
                  "current": {"revisionOf": "middle"}, "unrelated": {"revisionOf": None}}
        visuals = [{"assetId": "current", "role": "main", "state": "default"}]
        before = copy.deepcopy((visuals, assets))
        self.assertEqual(GENERATOR.retained_revision_sources(visuals, assets), [
            {"assetId": "middle", "supersededByAssetIds": ["current"]},
            {"assetId": "old", "supersededByAssetIds": ["middle"]},
        ])
        self.assertEqual((visuals, assets), before)

    def test_retained_visual_states_are_not_reclassified_as_historical(self):
        assets = {"old": {"revisionOf": None}, "new": {"revisionOf": "old"}}
        visuals = [{"assetId": "new"}, {"assetId": "old"}]
        self.assertEqual(GENERATOR.retained_revision_sources(visuals, assets), [])

    def test_shared_predecessor_is_sampled_once_with_both_explicit_successors(self):
        assets = {"old": {"revisionOf": None}, "left": {"revisionOf": "old"},
                  "right": {"revisionOf": "old"}}
        self.assertEqual(GENERATOR.retained_revision_sources([{"assetId": "left"}, {"assetId": "right"}], assets), [
            {"assetId": "old", "supersededByAssetIds": ["left", "right"]},
        ])

    def test_missing_ancestor_does_not_invent_a_source_or_claim_a_similar_name(self):
        assets = {"weapon-r2": {"revisionOf": "weapon"}, "weapon-other": {"revisionOf": None}}
        self.assertEqual(GENERATOR.retained_revision_sources([{"assetId": "weapon-r2"}], assets), [])

    def test_cycles_cannot_create_historical_ownership(self):
        for assets in ({"current": {"revisionOf": "current"}},
                       {"current": {"revisionOf": "old"}, "old": {"revisionOf": "current"}}):
            with self.subTest(assets=assets), self.assertRaisesRegex(ValueError, "Cyclic source revision"):
                GENERATOR.retained_revision_sources([{"assetId": "current"}], assets)


if __name__ == "__main__":
    unittest.main()
