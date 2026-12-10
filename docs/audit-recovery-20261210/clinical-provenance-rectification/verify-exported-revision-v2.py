#!/usr/bin/env python3
"""Read exported bytes independently of the generator; no game execution."""
import datetime
import hashlib
import json
import pathlib
import re
import xml.etree.ElementTree as ET
import zipfile

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parents[2]
REPORTS = REPO / "docs/audit-final-20261210"
REVISION = REPORTS / "revision-2"
RECOVERY = HERE.parent
NAMES = ("AUDIT_PRIORITES_YAUTJA_RESULTAT_20261209.xlsx", "AUDIT_RESULTAT_REPRISE_20261209.md", "AUDIT_RESULTAT_REPRISE_20261209.json", "VERIFICATION_AUDIT_RESULTAT_20261209.json")
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def document(path):
    return json.loads(path.read_bytes())


original_receipt_path = RECOVERY / "final-closure/CLINICAL_113_FINAL_RECEIPT.json"
original_raw = original_receipt_path.read_bytes()
assert sha(original_raw) == "011b2a69fadf082e7b885ba52faac105f45a50535632908c6e4bad86c31bb877"
original = json.loads(original_raw)
old = document(REPORTS / NAMES[2])
new = document(REVISION / NAMES[2])
verification = document(REVISION / NAMES[3])
current = new["clinical"]["currentVerifiedExecution"]
for field in ("source", "qualifiedHead", "executedSourceCommit", "actualCheckoutCommit"):
    assert current[field] == original["sourceCommit"], field
for field in ("runId", "jobId", "artifactId"):
    assert current[field] == original[field], field
assert current["url"] == original["workflowUrl"]
assert current["jobUrl"] == original["jobUrl"]
assert current["receipt"] == current["originalClinicalReceipt"] == new["latestMedicalObservation"]["evidence"]
assert current["receipt"]["sha256"] == sha(original_raw)
assert current["receiptPath"] == current["receipt"]["path"]
assert current["receiptSha256"] == sha(original_raw)
assert current["observedClinicalResult"] == original["observedClinicalResult"]
assert current["evidenceScope"] == original["limits"]
assert [current[k] for k in ("nativeTestsPassed", "shipAndClanChecksPassed", "injuryReturnCareReloadChecksPassed")] == [original["nodeTests"]["pass"], original["stationJourney"]["passed"], original["nativeHuntReturnJourney"]["passed"]]
assert current["verifiedSourceEntries"] == original["sourceVerification"]["verifiedFiles"]
assert current["verifiedSourceBytes"] == original["sourceVerification"]["verifiedBytes"]
assert current["verifiedCaptures"] == len(original["sourceVerification"]["captures"])
assert "19c9127" not in json.dumps(current) and "148809360746" not in json.dumps(current)
assert "CLINICAL_19C" not in json.dumps(current)
assert new["qualification19c"] == old["qualification19c"]
assert new["history"]["previousClinicalExecutionBeforeFinal"] == old["history"]["previousClinicalExecutionBeforeFinal"]
assert new["history"]["supersededMixedClinicalRecord"]["record"] == old["clinical"]["currentVerifiedExecution"]
assert new["history"]["supersededMixedClinicalRecord"]["status"] == "ERRONEOUS_MIXED_RECORD_NOT_AN_EXECUTION"
assert new["priorities"] == old["priorities"]
assert new["latestMedicalObservation"] == old["latestMedicalObservation"]
assert verification["clinicalProvenanceErratum"] == new["clinicalProvenanceErratum"]
assert verification["clinicalProvenanceVerification"]["jobId"] == original["jobId"]
assert verification["newGameExecutionPerformed"] is False

markdown = (REVISION / NAMES[1]).read_text()
base_markdown = (REPO / "docs/audit-global-20261209/REPRISE_ENVOIS_GITHUB_2_20261209.md").read_bytes()
assert (REVISION / NAMES[1]).read_bytes().endswith(base_markdown)
clinical_markdown = markdown.split("### currentVerifiedExecution\n", 1)[1]
clinical_markdown = re.split(r"\n#{1,3} ", clinical_markdown, maxsplit=1)[0]
for value in (current["source"], str(current["runId"]), str(current["jobId"]), current["label"], current["receipt"]["sha256"]):
    assert value in clinical_markdown, value
assert "148809360746" not in clinical_markdown and "CLINICAL_19C" not in clinical_markdown

base_xlsx = REPO / "docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx"
with zipfile.ZipFile(base_xlsx) as base, zipfile.ZipFile(REVISION / NAMES[0]) as revised:
    assert revised.testzip() is None
    unchanged = []
    for path in base.namelist():
        if path not in {"xl/workbook.xml", "xl/styles.xml", "xl/_rels/workbook.xml.rels", "[Content_Types].xml"}:
            assert revised.read(path) == base.read(path), path
            unchanged.append(path)
    original_styles = ET.fromstring(base.read("xl/styles.xml"))
    revised_styles = ET.fromstring(revised.read("xl/styles.xml"))
    for group in original_styles:
        other = revised_styles.find(group.tag)
        assert [ET.tostring(x) for x in group] == [ET.tostring(x) for x in other[:len(group)]]
    assert b'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"' in revised.read("[Content_Types].xml")
    historical_formula_count = 0
    historical_hyperlink_count = 0
    for index in range(1, 6):
        historic = ET.fromstring(revised.read(f"xl/worksheets/sheet{index}.xml"))
        historical_formula_count += len(historic.findall(".//s:f", NS))
        historical_hyperlink_count += len(historic.findall(".//s:hyperlink", NS))
    assert historical_formula_count == 5 and historical_hyperlink_count == 90
    sheet = ET.fromstring(revised.read("xl/worksheets/sheet-audit-result-20261209.xml"))
    cells = {c.attrib["r"]: "".join(c.itertext()) for c in sheet.findall(".//s:c", NS)}
    for index, priority in enumerate(new["priorities"], start=3):
        for column, field in (("B", "title"), ("C", "observed"), ("D", "next"), ("E", "acceptance"), ("F", "lore")):
            assert cells[column + str(index)] == priority[field], (index, field)
    clinical_cells = {}
    for address, value in cells.items():
        if address.startswith("B") and value.startswith("currentVerifiedExecution / "):
            clinical_cells[value.removeprefix("currentVerifiedExecution / ")] = cells["C" + address[1:]]
    for key in ("status", "label", "source", "qualifiedHead", "executedSourceCommit", "actualCheckoutCommit", "runId", "jobId", "artifactId", "url", "jobUrl", "receiptPath", "receiptSha256", "nativeTestsPassed", "shipAndClanChecksPassed", "injuryReturnCareReloadChecksPassed", "verifiedSourceEntries", "verifiedSourceBytes", "verifiedCaptures"):
        assert clinical_cells[key] == str(current[key]), key
    assert any("Rectificatif de provenance clinique" in value for value in cells.values())
    assert sheet.find("s:autoFilter", NS).attrib["ref"] == "A2:G12"
    assert sheet.find(".//s:pane", NS).attrib["topLeftCell"] == "C3"

for artifact in verification["artifacts"]:
    raw = (REVISION / artifact["name"]).read_bytes()
    assert len(raw) == artifact["bytes"] and sha(raw) == artifact["sha256"]
for artifact in new["clinicalProvenanceErratum"]["previousArtifacts"]:
    raw = (REPORTS / artifact["name"]).read_bytes()
    assert len(raw) == artifact["bytes"] and sha(raw) == artifact["sha256"]
receipt = {
    "status": "PASS_EXPORTED_CLINICAL_PROVENANCE_AND_HISTORICAL_PRESERVATION",
    "verifiedAtUtc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "method": "Independent reads of exported JSON, Markdown and ZIP/XML; generator not imported.",
    "sourceCommit": current["source"], "runId": current["runId"], "jobId": current["jobId"],
    "historicalSheetsPreserved": 5, "historicalFormulasPreserved": historical_formula_count, "historicalNativeHyperlinksPreserved": historical_hyperlink_count,
    "tenPrioritiesUnchanged": True, "fourPreviouslyPublishedArtifactsUnchanged": True,
    "currentClinicalFieldsAgreeAcrossJsonMarkdownWorkbook": True,
    "unchangedHistoricalZipParts": unchanged,
    "artifacts": [{"path": str((REVISION / name).relative_to(REPO)), "bytes": (REVISION / name).stat().st_size, "sha256": sha((REVISION / name).read_bytes())} for name in NAMES],
    "newGameExecutionPerformed": False, "newArtisticCertification": False, "nativeExcelApplicationExecuted": False,
}
target = HERE / "EXPORTED_REVISION_V2_READBACK.json"
target.write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(receipt, ensure_ascii=False))
