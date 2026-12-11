"""Exercise the explicit V264 authority chain; no production image is edited."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("arsenal_builder", ROOT / "scripts/build-produced-arsenal-manifest.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)
COMPOSITION = builder.BODY_COMPOSITION_V264
RUNTIME = "app/game/data/userHunterVariants.json"


class RegisteredBodiesV264(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="registered-bodies-v264-")
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        manifest = json.loads((ROOT / COMPOSITION).read_text())
        registered = json.loads((ROOT / manifest["upgraded"]["registration"]["path"]).read_text())
        generation = json.loads((ROOT / manifest["spikedTail"]["headGeneration"]["path"]).read_text())
        runtime = json.loads((ROOT / RUNTIME).read_text())
        owners = {"observations-spiked-tail", "observations-upgraded"}
        self.runtime = {"schemaVersion": 1,
                        "variants": [v for v in runtime["variants"] if v["id"] in owners],
                        "parts": [p for p in runtime["parts"] if p.get("variantId") in owners],
                        "accessoryCollections": []}
        sources = {COMPOSITION, manifest["spikedTail"]["baseCompiled"]["path"],
                   manifest["spikedTail"]["headGeneration"]["path"],
                   manifest["upgraded"]["registration"]["path"], manifest["upgraded"]["artExport"]["path"],
                   "public" + generation["runtimeSrc"], "public" + registered["variant"]["fullBodySrc"],
                   "public/assets/produced-bodies/upgraded-balanced-workshop-front-v264.png"}
        sources.update("public" + p["src"] for p in manifest["upgraded"]["runtimeParts"])
        for relative in sources:
            target = self.root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / relative, target)
        self.write(RUNTIME, self.runtime)

    def write(self, relative, value):
        target = self.root / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")

    def mutate(self, relative, action):
        data = json.loads((self.root / relative).read_text())
        action(data)
        self.write(relative, data)

    def compose(self):
        runtime = json.loads((self.root / RUNTIME).read_text())
        return builder.compose_registered_bodies_v264({v["id"]: v for v in runtime["variants"]}, runtime["parts"], self.root)

    def test_exact_pinned_sources_compose_without_rewriting_history_or_granting_weapons(self):
        before = {p.relative_to(self.root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                  for p in self.root.rglob("*") if p.is_file()}
        replacements, additions = self.compose()
        self.assertEqual(list(additions), ["observations-upgraded"])
        self.assertEqual(len(replacements), 1)
        spiked = next(iter(replacements.values()))
        upgraded = additions["observations-upgraded"]
        self.assertEqual(len(upgraded["parts"]), 16)
        self.assertEqual(sum(p["removable"] for p in upgraded["parts"]), 1)
        for compiled in [spiked, upgraded]:
            self.assertEqual(builder.validate_compiled_weapon_records(compiled["variant"], compiled), ([], []))
            expected = next(v for v in self.runtime["variants"] if v["id"] == compiled["variant"]["id"])
            self.assertEqual(compiled["variant"], expected)
            self.assertEqual(compiled["variant"]["artStatus"], "generated-unvalidated")
        empty = {"entries": [], "assets": []}
        self.assertEqual(builder.include_user_variant_arsenal(copy.deepcopy(empty), self.root), empty)
        after = {p.relative_to(self.root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                 for p in self.root.rglob("*") if p.is_file()}
        self.assertEqual(after, before)

    def test_missing_composition_cannot_hide_a_registered_body(self):
        (self.root / COMPOSITION).unlink()
        with self.assertRaisesRegex(ValueError, "V264 composition"):
            self.compose()

    def test_missing_generation_source_is_rejected(self):
        (self.root / "production/workshop-v264/spiked-head-generation.json").unlink()
        with self.assertRaisesRegex(ValueError, "V264 pinned source"):
            self.compose()

    def test_semantically_identical_but_unpinned_historical_bytes_are_rejected(self):
        path = self.root / "production/user-body-observations-20261208/spiked-tail/compiled/observations-spiked-tail.json"
        path.write_bytes(path.read_bytes() + b"\n")
        with self.assertRaisesRegex(ValueError, "V264 source pin mismatch"):
            self.compose()

    def test_changed_authority_pin_is_rejected(self):
        self.mutate(COMPOSITION, lambda value: value["upgraded"]["registration"].update(sha256="0" * 64))
        with self.assertRaisesRegex(ValueError, "V264 source pin mismatch"):
            self.compose()

    def test_future_schema_is_not_implicitly_admitted(self):
        self.mutate(COMPOSITION, lambda value: value.update(schemaVersion=2))
        with self.assertRaisesRegex(ValueError, "Unsupported V264 body composition schema"):
            self.compose()

    def test_foreign_registration_identity_is_rejected(self):
        self.mutate(COMPOSITION, lambda value: value["upgraded"].update(variantId="future-body"))
        with self.assertRaisesRegex(ValueError, "Unsupported V264 body composition identity"):
            self.compose()

    def test_reverting_to_the_old_installed_head_is_rejected(self):
        def action(value):
            part = next(p for p in value["parts"] if p["id"] == "observations-spiked-tail-head")
            part["src"] = "/assets/user-variants/observations-spiked-tail/head.png"
        self.mutate(RUNTIME, action)
        with self.assertRaisesRegex(ValueError, "Registered V264 parts differ"):
            self.compose()

    def test_fidelity_note_is_part_of_exact_runtime_equality(self):
        self.mutate(RUNTIME, lambda value: value["variants"][0].update(fidelityNote="certified"))
        with self.assertRaisesRegex(ValueError, "Registered V264 variant differs"):
            self.compose()

    def test_modified_pivot_is_not_tolerated(self):
        self.mutate(RUNTIME, lambda value: value["variants"][1]["bindPoints"]["head"].update(x=0))
        with self.assertRaisesRegex(ValueError, "Registered V264 variant differs"):
            self.compose()

    def test_duplicate_installed_part_is_rejected(self):
        self.mutate(RUNTIME, lambda value: value["parts"].append(copy.deepcopy(value["parts"][-1])))
        with self.assertRaisesRegex(ValueError, "Duplicate installed V264 part"):
            self.compose()

    def test_changed_registered_proportions_are_rejected(self):
        self.mutate(COMPOSITION, lambda value: value["upgraded"]["runtimeParts"][0]["placement"].update(width=1))
        with self.assertRaisesRegex(ValueError, "native source proportions"):
            self.compose()

    def test_wrong_png_bytes_are_rejected_before_any_admission(self):
        path = self.root / "public/assets/user-variants/observations-spiked-tail/head-front-v264.png"
        path.write_bytes(path.read_bytes() + b"corrupt-test-fixture")
        with self.assertRaisesRegex(ValueError, "V264 native PNG pin mismatch"):
            self.compose()

    def test_missing_registered_png_is_rejected(self):
        (self.root / "public/assets/user-variants/observations-upgraded/head.png").unlink()
        with self.assertRaisesRegex(ValueError, "V264 native PNG"):
            self.compose()

    def test_future_installed_identity_still_requires_a_compiled_source(self):
        self.mutate(RUNTIME, lambda value: value["variants"].append({"id": "future-unregistered-body", "weaponEntryIds": []}))
        with self.assertRaisesRegex(ValueError, "Missing compiled user variants"):
            builder.include_user_variant_arsenal({"entries": [], "assets": []}, self.root)


if __name__ == "__main__":
    unittest.main(verbosity=2)
