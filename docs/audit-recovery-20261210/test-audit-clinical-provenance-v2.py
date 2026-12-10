#!/usr/bin/env python3
"""Focused regression checks for the published mixed-execution audit defect.

These checks do not run the game, change historical receipts or certify artwork.
"""
import copy
import io
import json
import pathlib
import runpy
import subprocess
import sys
import tempfile
import unittest
import zipfile
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent
REPO = ROOT.parent.parent
GENERATOR = ROOT / "build-audit-relay-v2.py"
HELPER = ROOT / "prepare-final-editorial-overlay-v3.py"
FINAL = ROOT / "final-closure"
PUBLISHED_COMMIT = "f5e70c2884ebc88cf7a4badb3cd155f3171ead3d"
NATIVE = runpy.run_path(str(GENERATOR), run_name="audit_generator_test")
OLD = runpy.run_path(str(ROOT / "build-audit-relay-v1.py"), run_name="old_audit_generator_test")


def read(name):
    return json.loads(name.read_bytes())


class ClinicalProvenanceRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base = read(ROOT / "prepared-data-20261210.json")
        cls.facts = read(FINAL / "FINAL_FACTS_OBSERVED.json")
        cls.proposal = cls.facts["finalClinicalExecution"]
        cls.original = read(FINAL / "CLINICAL_113_FINAL_RECEIPT.json")
        cls.mapping = read(FINAL / "CLINICAL_113_AUDIT_SCHEMA_MAPPING.json")
        cls.original_ref = cls.proposal["originalClinicalReceipt"]
        cls.mapping_ref = {"path": cls.proposal["receiptPath"], "sha256": cls.proposal["receiptSha256"]}
        cls.current = NATIVE["clinical_record"](cls.proposal, cls.mapping, cls.original, cls.original_ref, cls.mapping_ref)

    def data(self):
        return NATIVE["merge"](self.facts, {"clinical": {"currentVerifiedExecution": self.current}})

    def test_published_failure_is_reproduced_and_atomic_replacement_removes_it(self):
        patch = {"clinical": {"currentVerifiedExecution": self.proposal}}
        stale = OLD["merge"](self.base, patch)["clinical"]["currentVerifiedExecution"]
        self.assertEqual(stale["qualifiedHead"], self.original["sourceCommit"])
        self.assertEqual(stale["actualCheckoutCommit"], "19c9127b7605ca4ecb853d49be5691644b03191e")
        self.assertEqual(stale["jobId"], 148809360746)
        clean = NATIVE["merge"](self.base, patch)["clinical"]["currentVerifiedExecution"]
        self.assertEqual(clean, self.proposal)
        self.assertNotIn("actualCheckoutCommit", clean)
        self.assertNotIn("jobId", clean)

    def test_bound_receipt_restores_actual_source_run_job_and_counts(self):
        result = NATIVE["validate_clinical_provenance"](self.data(), ROOT)
        self.assertEqual((result["sourceCommit"], result["actualCheckoutCommit"]), (self.original["sourceCommit"],) * 2)
        self.assertEqual((result["runId"], result["jobId"]), (48479631360, 148923709024))
        self.assertEqual([self.current[k] for k in ("nativeTestsPassed", "shipAndClanChecksPassed", "injuryReturnCareReloadChecksPassed")], [47, 19, 12])
        self.assertEqual(self.current["observedClinicalResult"], self.original["observedClinicalResult"])
        self.assertEqual(self.current["evidenceScope"], self.original["limits"])

    def test_stale_fields_and_extra_legacy_assertions_are_rejected(self):
        mutations = {
            "label": "Exécution sur 19c, fusion encore en attente",
            "actualCheckoutCommit": "19c9127b7605ca4ecb853d49be5691644b03191e",
            "jobId": 148809360746,
            "receipt": {"path": "CLINICAL_19C_FINAL_RECEIPT.json", "sha256": "0" * 64},
            "source": "19c9127b7605ca4ecb853d49be5691644b03191e",
            "honorAndRankPreserved": True,
        }
        for field, value in mutations.items():
            with self.subTest(field=field):
                data = self.data()
                data["clinical"]["currentVerifiedExecution"][field] = value
                with self.assertRaises(AssertionError):
                    NATIVE["validate_clinical_provenance"](data, ROOT)

    def test_receipt_identity_disagreement_is_rejected(self):
        for field, value in (("actualCheckedOutHead", "0" * 40), ("jobId", 148809360746), ("runId", 1)):
            with self.subTest(field=field):
                original = copy.deepcopy(self.original)
                original[field] = value
                with self.assertRaises(AssertionError):
                    NATIVE["clinical_record"](self.proposal, self.mapping, original, self.original_ref, self.mapping_ref)

    def test_changed_counts_or_limit_cannot_be_substituted(self):
        for field, value in (("nativeTestsPassed", 48), ("verifiedCaptures", 4), ("evidenceScope", ["Entire campaign qualified"])):
            with self.subTest(field=field):
                proposal = copy.deepcopy(self.proposal)
                proposal[field] = value
                with self.assertRaises(AssertionError):
                    NATIVE["clinical_record"](proposal, self.mapping, self.original, self.original_ref, self.mapping_ref)

    def test_mapping_cannot_modify_original_observations(self):
        mapping = copy.deepcopy(self.mapping)
        mapping["observedClinicalResult"]["freeTreatment"] = False
        with self.assertRaises(AssertionError):
            NATIVE["clinical_record"](self.proposal, mapping, self.original, self.original_ref, self.mapping_ref)

    def test_archive_resolution_uses_digest_and_preserves_original_path(self):
        receipt, resolution = NATIVE["verified_evidence"](self.original_ref, ROOT)
        self.assertEqual(receipt, self.original)
        self.assertEqual(resolution["historicalPath"], self.original_ref["path"])
        self.assertEqual(resolution["archivePath"], "final-closure/CLINICAL_113_FINAL_RECEIPT.json")
        wrong = {**self.original_ref, "sha256": "0" * 64}
        with self.assertRaises(AssertionError):
            NATIVE["verified_evidence"](wrong, ROOT)

    def test_latest_observation_must_agree_with_current_record(self):
        data = self.data()
        data["latestMedicalObservation"]["jobId"] = 148809360746
        with self.assertRaises(AssertionError):
            NATIVE["validate_clinical_provenance"](data, ROOT)

    def test_revision_requires_a_review_of_the_actual_generator(self):
        with tempfile.TemporaryDirectory() as temp:
            review = pathlib.Path(temp) / "review.json"
            review.write_text(json.dumps({"status": "PASS_GENERATOR_OVERLAY_PROVENANCE_REVIEW", "reviewedBy": "independent", "generatorSha256": "0" * 64, "overlayHelperSha256": "0" * 64, "newGameExecutionClaimed": False}))
            with self.assertRaises(AssertionError):
                NATIVE["verified_generator_review"](review, GENERATOR.read_bytes(), {"finalization": {"editorialHelperSha256": "0" * 64}})

    def test_full_overlay_preserves_historical_qualification_and_priorities(self):
        with tempfile.TemporaryDirectory() as temp:
            previous_dir = pathlib.Path(temp) / "previous-publication"
            previous_dir.mkdir()
            for name in NATIVE["NAMES"]:
                # Read the immutable Git object after the checked-in final reports
                # have been corrected too; never turn the corrected file into a fixture.
                raw = subprocess.check_output(["git", "show", PUBLISHED_COMMIT + ":docs/audit-final-20261210/" + name], cwd=REPO)
                (previous_dir / name).write_bytes(raw)
            published = previous_dir / "AUDIT_RESULTAT_REPRISE_20261209.json"
            proposal = pathlib.Path(temp) / "proposal.json"
            receipt = pathlib.Path(temp) / "receipt.json"
            completed = subprocess.run([sys.executable, str(HELPER), "--base", str(ROOT / "prepared-data-20261210.json"), "--facts", str(FINAL / "FINAL_FACTS_OBSERVED.json"), "--generator", str(GENERATOR), "--proposal", str(proposal), "--receipt", str(receipt), "--evidence-root", str(ROOT), "--previous-audit", str(published)], capture_output=True, text=True)
            self.assertEqual(completed.returncode, 0, completed.stderr)
            overlay = read(proposal)
            data = NATIVE["merge"](self.base, overlay)
            previous = read(published)
            self.assertEqual(data["qualification19c"], previous["qualification19c"])
            self.assertEqual(data["history"]["previousClinicalExecutionBeforeFinal"], previous["history"]["previousClinicalExecutionBeforeFinal"])
            self.assertEqual(data["priorities"], previous["priorities"])
            self.assertFalse(overlay["finalization"]["independentGeneratorReviewPassed"])
            self.assertEqual(data["clinical"]["currentVerifiedExecution"], self.current)
            self.assertEqual(overlay["history"]["supersededMixedClinicalRecord"]["status"], "ERRONEOUS_MIXED_RECORD_NOT_AN_EXECUTION")
            data["generatedAtParis"] = "2026-12-10T10:00:00+01:00"
            base = (REPO / "docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx").read_bytes()
            output, checks = NATIVE["workbook"](base, data)
            self.assertEqual(checks["historicalSheetsPreservedByteExact"], 5)
            with zipfile.ZipFile(io.BytesIO(output)) as after, zipfile.ZipFile(io.BytesIO(base)) as before:
                content_types = after.read("[Content_Types].xml")
                self.assertIn(b'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"', content_types)
                self.assertNotIn(b"ns0:Types", content_types)
                for index in range(1, 6):
                    part = f"xl/worksheets/sheet{index}.xml"
                    self.assertEqual(after.read(part), before.read(part))
                self.assertIsNone(after.testzip())
                for part in after.namelist():
                    if part.endswith((".xml", ".rels")):
                        ET.fromstring(after.read(part))


if __name__ == "__main__":
    unittest.main(verbosity=2)
