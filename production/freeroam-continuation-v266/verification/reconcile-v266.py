"""Consolidate preserved V266 receipts without running tests or changing sources.

All writes are confined to this verification directory. Run from any directory
with the final V266 source tree present. Original execution receipts stay intact.
"""
from collections import Counter
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re


PROOF = Path(__file__).resolve().parent
ROOT = PROOF.parents[2]
TARGET = "tests/canopy-navigation-v266.test.mjs"
HAND = "tests/hunter-native-hand-clip-v259.test.mjs"
HEAD = "tests/hunter-head-v62.test.mjs"
PATHS = {
    "initialUnits": "unit-tests/2026-12-11T08-32-12.151971+00-00/report.json",
    "headHandRetry": "unit-tests/2026-12-11T08-38-07.250268+00-00/report.json",
    "finalCanopy": "unit-tests/2026-12-11T08-42-53.742005+00-00/report.json",
    "initialLint": "eslint/2026-12-11T08-38-07.222503+00-00/report.json",
    "finalCanopyLint": "eslint/2026-12-11T08-43-27.038849+00-00-canopy-final/report.json",
    "initialTypescript": "typescript/2026-12-11T08-38-07.223505+00-00/report.json",
}
CONFIGS = ["tsconfig.json", "tsconfig.freeroam-v266.json", "package-lock.json", "eslint.config.mjs"]
RECORDED_AT = datetime.now(timezone.utc).isoformat()


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def ref(path):
    return {"path": str(path.relative_to(ROOT)), "sha256": digest(path), "bytes": path.stat().st_size}


def load(path):
    return json.loads(path.read_text())


def dump(path, value):
    assert path.is_relative_to(PROOF), path
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def hash_comparison(hashes):
    current = {path: digest(ROOT / path) for path in hashes}
    return {"checked": len(hashes), "currentHashes": current,
            "mismatches": [path for path in hashes if hashes[path] != current[path]]}


def tap_records(report, report_path):
    path = ROOT / report["output"]
    text = path.read_text()
    blocks = list(re.finditer(r"^# Subtest: ([^\n]*)\n(.*?)(?=^# Subtest: |\Z)", text, re.M | re.S))
    records = []
    for block in blocks:
        result = re.search(r"^(ok|not ok) (\d+) - (.*)$", block.group(2), re.M)
        assert result, block.group(1)
        assert result.group(3) == block.group(1), (result.group(3), block.group(1))
        records.append({"name": block.group(1), "status": "PASS" if result.group(1) == "ok" else "FAIL",
                        "reportedTapNumber": int(result.group(2)),
                        "tapHeaderLine": text.count("\n", 0, block.start()) + 1,
                        "tap": report["output"], "receipt": str(report_path.relative_to(ROOT))})
    counts = {key: int(value) for key, value in re.findall(
        r"^# (tests|suites|pass|fail|cancelled|skipped|todo) (\d+)$", text, re.M)}
    assert counts == report["counts"]
    assert len(records) == counts["tests"]
    assert sum(row["status"] == "PASS" for row in records) == counts["pass"]
    assert sum(row["status"] == "FAIL" for row in records) == counts["fail"]
    assert all(counts[key] == 0 for key in ["suites", "cancelled", "skipped", "todo"])
    assert not [name for name, count in Counter(row["name"] for row in records).items() if count > 1]
    return records


reports = {key: load(PROOF / path) for key, path in PATHS.items()}
original_receipt_hashes = {str((PROOF / path).relative_to(ROOT)): digest(PROOF / path) for path in PATHS.values()}
initial = reports["initialUnits"]
retry = reports["headHandRetry"]
canopy = reports["finalCanopy"]
initial_lint = reports["initialLint"]
final_lint = reports["finalCanopyLint"]
typescript = reports["initialTypescript"]

# Parse every observed top-level case; do not sum execution totals containing reruns.
initial_rows = tap_records(initial, PROOF / PATHS["initialUnits"])
retry_rows = tap_records(retry, PROOF / PATHS["headHandRetry"])
canopy_rows = tap_records(canopy, PROOF / PATHS["finalCanopy"])
assert initial["status"] == "FAIL" and initial["exitCode"] == 1
assert (initial["counts"]["tests"], initial["counts"]["pass"], initial["counts"]["fail"]) == (181, 179, 2)
assert retry["status"] == canopy["status"] == "PASS"
assert retry["testFiles"] == [HEAD, HAND]
assert canopy["testFiles"] == [TARGET]
assert len(retry_rows) == 6 and len(canopy_rows) == 13
assert retry["exitCode"] == canopy["exitCode"] == 0
assert not initial["sourcesChangedDuringRun"] and not retry["sourcesChangedDuringRun"] and not canopy["sourcesChangedDuringRun"]
retry_names = {row["name"] for row in retry_rows}
canopy_names = {row["name"] for row in canopy_rows}
initial_names = {row["name"] for row in initial_rows}
assert len(initial_names & retry_names) == 3
assert canopy_names <= initial_names
assert not retry_names & canopy_names
placeholder = [row for row in initial_rows if row["name"] == HAND]
assert len(placeholder) == 1 and placeholder[0]["status"] == "FAIL"
replaced_names = retry_names | canopy_names | {HAND}
excluded = []
for row in initial_rows:
    if row["name"] == HAND:
        reason = "File-level startup failure before hand tests were registered: missing historical V259 measurements fixture. This placeholder is not a distinct behavioral test."
    elif row["name"] in retry_names:
        reason = "Superseded by the passing head/hand retry after materializing the original fixtures; counted once from the retry."
    elif row["name"] in canopy_names:
        reason = "Superseded by the final Canopy file after strengthening an assertion; counted once from its final 13-case run."
    else:
        continue
    excluded.append({**row, "exclusionReason": reason})
retained = [row for row in initial_rows if row["name"] not in replaced_names]
assert len(retained) == 164 and len(excluded) == 17
assert all(row["status"] == "PASS" for row in retained + retry_rows + canopy_rows)
selected = [{**row, "selectedFrom": group} for group, rows in [
    ("initial-unchanged", retained), ("head-hand-retry", retry_rows), ("final-canopy", canopy_rows)] for row in rows]
duplicates = [name for name, count in Counter(row["name"] for row in selected).items() if count > 1]
assert len(selected) == 183 and not duplicates

# The old hand and Canopy files are the only superseded input hashes.
initial_hash_check = hash_comparison(initial["sourceHashes"])
assert set(initial_hash_check["mismatches"]) == {TARGET, HAND}
retained_hashes = {path: value for path, value in initial["sourceHashes"].items()
                   if path not in {TARGET, HEAD, HAND}}
retained_hash_check = hash_comparison(retained_hashes)
retry_hash_check = hash_comparison(retry["sourceHashes"])
canopy_hash_check = hash_comparison(canopy["sourceHashes"])
assert not retained_hash_check["mismatches"] and not retry_hash_check["mismatches"] and not canopy_hash_check["mismatches"]
final_unit_hashes = {**retained_hash_check["currentHashes"], **retry_hash_check["currentHashes"], **canopy_hash_check["currentHashes"]}
assert len(final_unit_hashes) == 22
assert len([path for path in final_unit_hashes if path.startswith("app/")]) == 8
assert len([path for path in final_unit_hashes if path.startswith("tests/")]) == 14

# Validate the actual compiler output and every recorded project source hash.
assert typescript["status"] == "FAIL" and typescript["exitCode"] == 0
assert typescript["sourcesChangedDuringRun"] == [TARGET]
assert typescript["diagnostics"] == [] and typescript["uncoveredProductionFiles"] == []
graph_lines = (ROOT / typescript["output"]).read_text().splitlines()
assert all(line.startswith(str(ROOT) + "/") for line in graph_lines)
assert all(Path(line).is_file() for line in graph_lines)
assert len(graph_lines) == typescript["graphFiles"] == 1687
assert len(set(graph_lines)) == 1687
graph_paths = {str(Path(line).relative_to(ROOT)) for line in graph_lines}
project_paths = {path for path in graph_paths if "node_modules" not in Path(path).parts}
assert project_paths == set(typescript["projectSourceHashes"])
assert TARGET not in graph_paths and TARGET not in typescript["projectSourceHashes"]
project_hash_check = hash_comparison(typescript["projectSourceHashes"])
ts_input_check = hash_comparison(typescript["inputHashes"])
assert project_hash_check["checked"] == 1069 and not project_hash_check["mismatches"]
assert ts_input_check["mismatches"] == [TARGET]
assert all(path in project_paths for path in typescript["changedProductionFiles"])
config_checks = {}
for path in CONFIGS:
    expected = typescript["inputHashes"][path]
    current = digest(ROOT / path)
    assert expected == initial_lint["inputHashes"][path] == current
    config_checks[path] = {"recordedSha256": expected, "currentSha256": current, "unchanged": True}
assert load(ROOT / "tsconfig.json")["compilerOptions"]["strict"] is True
assert load(ROOT / "tsconfig.freeroam-v266.json")["compilerOptions"]["incremental"] is False

# Retain sixteen unchanged lint results and select only the final Canopy rerun.
assert initial_lint["status"] == final_lint["status"] == "PASS"
assert initial_lint["exitCode"] == final_lint["exitCode"] == 0
assert initial_lint["files"] == 17 and len(set(initial_lint["paths"])) == 17
assert final_lint["files"] == final_lint["reportedFiles"] == 1 and final_lint["paths"] == [TARGET]
assert initial_lint["errors"] == initial_lint["warnings"] == final_lint["errors"] == final_lint["warnings"] == 0
assert not initial_lint["sourcesChangedDuringRun"] and not final_lint["sourcesChangedDuringRun"]
initial_lint_rows = load(ROOT / initial_lint["output"])
final_lint_rows = load(ROOT / final_lint["output"])
assert sorted(str(Path(row["filePath"]).relative_to(ROOT)) for row in initial_lint_rows) == initial_lint["paths"]
assert [str(Path(row["filePath"]).relative_to(ROOT)) for row in final_lint_rows] == [TARGET]
assert all(row["errorCount"] == row["warningCount"] == 0 for row in initial_lint_rows + final_lint_rows)
initial_lint_hash_check = hash_comparison(initial_lint["inputHashes"])
assert initial_lint_hash_check["mismatches"] == [TARGET]
final_lint_hash_check = hash_comparison(final_lint["inputHashesAfter"])
assert not final_lint_hash_check["mismatches"]
assert final_lint["inputHashesBefore"] == final_lint["inputHashesAfter"]
assert final_lint["inputHashesAfter"][TARGET] == canopy["sourceHashes"][TARGET]
retained_lint_paths = [path for path in initial_lint["paths"] if path != TARGET]
assert len(retained_lint_paths) == 16
assert all(initial_lint["inputHashes"][path] == digest(ROOT / path) for path in retained_lint_paths)

# Preserve the obsolete inventory before replacing its fifteen paths with seventeen.
inventory_path = PROOF / "lint-files.json"
inventory_history = PROOF / "lint-files-before-consolidation.json"
original_inventory_bytes = (inventory_history if inventory_history.exists() else inventory_path).read_bytes()
original_inventory = json.loads(original_inventory_bytes)
final_inventory = initial_lint["paths"]
assert len(original_inventory) == 15 and len(set(original_inventory)) == 15
assert set(final_inventory) - set(original_inventory) == {
    "scripts/qa-canopy-navigation-v266.mjs", "tests/hunter-native-hand-clip-v259.test.mjs"}
assert set(original_inventory) <= set(final_inventory)
assert load(inventory_path) in [original_inventory, final_inventory]

unit_report = {
    "schemaVersion": 1, "version": 266, "recordedAtUtc": RECORDED_AT, "status": "PASS",
    "method": "Select unchanged passing cases from the first run, replace all head/hand and Canopy occurrences with their final targeted receipts, and exclude the file-startup placeholder.",
    "distinctIdentity": "TAP top-level subtest name, verified unique across the selected receipts",
    "counts": {"distinctTests": 183, "pass": 183, "fail": 0, "cancelled": 0, "skipped": 0, "todo": 0},
    "selection": {"initialUnchangedPassing": 164, "headHandRetry": 6, "finalCanopy": 13,
                  "excludedInitialCanopyOccurrences": 13, "excludedInitialHeadOccurrences": 3,
                  "excludedInitialFileFailurePlaceholders": 1},
    "duplicateSelectedNames": duplicates,
    "originalRun": {**ref(PROOF / PATHS["initialUnits"]), "wrapperStatus": "FAIL", "reportedCounts": initial["counts"],
                    "explanation": "181 reported items included a hand-file startup placeholder. The two failures were preserved; no raw result was relabeled."},
    "targetedRuns": [ref(PROOF / PATHS[key]) for key in ["headHandRetry", "finalCanopy"]],
    "sourceVerification": {"retainedInitial": retained_hash_check, "headHandRetry": retry_hash_check,
                           "finalCanopy": canopy_hash_check, "finalDistinctSourceHashes": final_unit_hashes,
                           "supersededInitialHashes": {path: {"initial": initial["sourceHashes"][path],
                                                              "final": final_unit_hashes[path]} for path in [TARGET, HAND]}},
    "excludedInitialItems": excluded,
    "selectedTests": selected,
    "limitations": ["These are selected native regression tests, not the complete repository test suite or a complete campaign run.",
                    "Unit receipts hash their test files and eight changed production sources; TypeScript transitive project sources are checked separately."],
}
ts_report = {
    "schemaVersion": 1, "version": 266, "recordedAtUtc": RECORDED_AT, "status": "PASS_RECONCILED",
    "originalReceipt": ref(PROOF / PATHS["initialTypescript"]),
    "originalCompilerOutput": ref(ROOT / typescript["output"]),
    "originalWrapperStatus": "FAIL", "originalWrapperPreserved": True,
    "compilerExitCode": 0, "compilerDiagnostics": [], "graphFiles": 1687,
    "projectSourceFiles": 1069, "dependencyGraphFilesNotIndividuallyHashed": 618,
    "compilerRerun": False,
    "reason": "The wrapper watches a wider inventory than the compiler graph. Its sole changed input was the final Canopy .mjs test, absent from all 1687 compiled paths. Compiler exit zero and zero diagnostics are preserved; all 1069 recorded project sources and all configurations still match.",
    "changedInput": {"path": TARGET, "recordedSha256": typescript["inputHashes"][TARGET],
                     "finalSha256": digest(ROOT / TARGET), "inCompiledGraph": False,
                     "finalUnitReceipt": ref(PROOF / PATHS["finalCanopy"]),
                     "finalLintReceipt": ref(PROOF / PATHS["finalCanopyLint"])},
    "projectSourceVerification": project_hash_check,
    "inputVerification": ts_input_check,
    "configurationVerification": config_checks,
    "strictBaseConfiguration": True, "incrementalDisabled": True,
    "changedProductionFiles": typescript["changedProductionFiles"], "uncoveredProductionFiles": [],
    "scope": typescript["scope"],
    "limitations": ["This reconciliation is not a new successful wrapper execution. The initial raw wrapper remains FAIL.",
                    "Dependency files were not individually hashed by the original wrapper; the dependency lockfile is unchanged.",
                    "This was a strict scoped TypeScript project, not a complete Next production build."],
}
lint_report = {
    "schemaVersion": 1, "version": 266, "recordedAtUtc": RECORDED_AT, "status": "PASS",
    "method": "Sixteen unchanged files retain the initial successful lint result; the final Canopy test uses its targeted successful rerun.",
    "distinctFiles": 17, "reusedUnchangedFiles": 16, "targetedFinalFiles": 1,
    "errors": 0, "warnings": 0,
    "originalReceipt": ref(PROOF / PATHS["initialLint"]),
    "finalTargetReceipt": ref(PROOF / PATHS["finalCanopyLint"]),
    "paths": final_inventory,
    "finalHashes": {path: digest(ROOT / path) for path in final_inventory},
    "retainedPaths": retained_lint_paths,
    "targetedPath": TARGET,
    "initialInputVerification": initial_lint_hash_check,
    "targetedInputVerification": final_lint_hash_check,
    "configurationVerification": config_checks,
    "rawInitialStatus": "PASS", "rawInitialFileCount": 17,
    "scope": "Changed JavaScript/TypeScript production files, scripts, browser fixtures and test files in the V266 working tree.",
}

# All assertions have passed. Only now write the consolidated artifacts.
if not inventory_history.exists():
    inventory_history.write_bytes(original_inventory_bytes)
dump(inventory_path, final_inventory)
unit_path = PROOF / "unit-tests/consolidated-report.json"
ts_path = PROOF / "typescript/reconciliation.json"
lint_path = PROOF / "eslint/consolidated-report.json"
inventory_report_path = PROOF / "lint-files-reconciliation.json"
dump(unit_path, unit_report)
dump(ts_path, ts_report)
dump(lint_path, lint_report)
dump(inventory_report_path, {
    "version": 266, "recordedAtUtc": RECORDED_AT, "status": "PASS",
    "previous": {**ref(inventory_history), "files": 15}, "current": {**ref(inventory_path), "files": 17},
    "addedPaths": sorted(set(final_inventory) - set(original_inventory)), "removedPaths": [],
    "authoritativeCoverage": ref(lint_path),
})
assert {path: digest(ROOT / path) for path in original_receipt_hashes} == original_receipt_hashes
assert load(PROOF / PATHS["initialTypescript"])["status"] == "FAIL"
summary = {
    "schemaVersion": 1, "version": 266, "recordedAtUtc": RECORDED_AT,
    "status": "PASS_WITH_RECONCILIATION",
    "scope": "Consolidated V266 selected unit regressions, scoped TypeScript check and final lint coverage. Browser evidence is maintained separately.",
    "units": {"status": "PASS", "distinctTests": 183, "passed": 183, "failed": 0,
              "composition": {"initialUnchanged": 164, "headHandRetry": 6, "finalCanopy": 13},
              "duplicateNames": [], "receipt": ref(unit_path)},
    "typescript": {"status": "PASS_RECONCILED", "initialWrapperStatus": "FAIL", "compilerExitCode": 0,
                   "diagnostics": 0, "graphFiles": 1687, "projectSourceHashesVerified": 1069,
                   "configurationsVerified": len(CONFIGS), "compiledSourceMismatches": 0,
                   "compilerRerun": False, "changedInputOutsideGraph": TARGET, "receipt": ref(ts_path)},
    "eslint": {"status": "PASS", "distinctFiles": 17, "initialUnchanged": 16, "targetedFinal": 1,
               "errors": 0, "warnings": 0, "receipt": ref(lint_path)},
    "lintInventory": {"previousFiles": 15, "currentFiles": 17, "receipt": ref(inventory_report_path)},
    "preservedExecutionReceipts": {key: ref(PROOF / path) for key, path in PATHS.items()},
    "reconciliationScript": ref(Path(__file__).resolve()),
    "originalReceiptsUnmodified": True,
    "newExecutions": ["Canopy unit file only: 13 cases", "ESLint final Canopy test file only: one file"],
    "browserEvidenceIncluded": False,
    "limitations": [
        "The first unit run remains FAIL with 181 reported items, 179 passes and two failures. Its file-startup placeholder and superseded occurrences are excluded from the final distinct-test count.",
        "The initial TypeScript wrapper remains FAIL. The compiler itself exited zero with no diagnostics; the only drifting wrapper input was an out-of-graph Canopy test now independently verified.",
        "Unit runs cover selected native regressions, TypeScript covers the scoped strict project, and lint covers 17 changed code files. No whole-campaign run or full Next production build is asserted.",
        "No production source or browser evidence was modified by this consolidation.",
    ],
}
dump(PROOF / "summary.json", summary)
print(json.dumps({"status": summary["status"], "distinctUnitTests": 183, "retainedInitial": 164,
                  "headHandRetry": 6, "finalCanopy": 13, "duplicateNames": [],
                  "typescriptWrapperPreserved": "FAIL", "typescriptProjectHashesVerified": 1069,
                  "lintDistinctFiles": 17, "output": str((PROOF / "summary.json").relative_to(ROOT))}, ensure_ascii=False))
