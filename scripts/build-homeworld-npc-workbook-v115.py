#!/usr/bin/env python3
"""Build/check the V115 NPC ledger from the authoritative runtime JSON export.

Requires openpyxl==3.1.5. With no --input, non-empty stdin is accepted;
otherwise the runtime exporter is invoked from the repository root.
--check verifies existing outputs without rewriting either file.
The CSV contains only the three actor cohorts (50 + 190 + 444 rows).
Excel strings retain their exact text; formula-like CSV strings receive a
leading apostrophe, since CSV has no cell type with which to disable formulas.
This exporter does not grant artistic, browser, gameplay or lore validation.
"""
from __future__ import annotations

import argparse
import csv
from datetime import datetime
import hashlib
import io
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import tempfile

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
BASENAME = "INTEGRATION_PNJ_20261202"
GENERATED_FOR = "2026-12-02"
COHORTS = (
    ("newActors", "Nouveaux_50", 50),
    ("clanOptions", "Options_clans_190", 190),
    ("historical", "Historique_444", 444),
)
SHEET_GROUPS = COHORTS + (("rules", "Regles", None), ("qa", "QA", None))
SHEET_NAMES = ["Synthese"] + [sheet for _, sheet, _ in SHEET_GROUPS]
ILLEGAL_XML = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
FORMULA_PREFIX = re.compile(r"^\s*[=+\-@]")
MAX_SAFE_EXCEL_INTEGER = 999_999_999_999_999


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "Duplicate JSON object key: " + key)
        result[key] = value
    return result


def reject_constant(value):
    raise ValueError("Non-finite JSON number: " + value)


def validate_scalar(value, where):
    require(value is None or type(value) in (str, bool, int, float),
            where + " must be a flat JSON scalar")
    if isinstance(value, str):
        require(len(value) <= 32767, where + " exceeds the Excel cell text limit")
        require(not ILLEGAL_XML.search(value), where + " contains an invalid XML control character")
    if type(value) is float:
        require(math.isfinite(value), where + " must be finite")


def validate_payload(data):
    require(isinstance(data, dict), "Input must be a JSON object")
    require(type(data.get("schemaVersion")) is int and data["schemaVersion"] == 1,
            "Expected schemaVersion 1")
    require(isinstance(data.get("sourceCommit"), str) and data["sourceCommit"].strip(),
            "A non-empty sourceCommit is required")
    require(data.get("generatedFor") == GENERATED_FOR,
            "This dated V115 ledger requires generatedFor " + GENERATED_FOR)
    require(isinstance(data.get("summary"), dict), "summary must be an object")
    validate_scalar(data["sourceCommit"], "sourceCommit")
    for group, _, count in SHEET_GROUPS:
        rows = data.get(group)
        require(isinstance(rows, list), group + " must be an array")
        if count is not None:
            require(len(rows) == count, group + " must contain exactly " + str(count) + " rows")
        for index, row in enumerate(rows):
            where = group + "[" + str(index) + "]"
            require(isinstance(row, dict) and row, where + " must be a non-empty flat object")
            require("recordType" not in row, where + ".recordType is reserved for the CSV cohort")
            for key, value in row.items():
                require(isinstance(key, str) and key, where + " has an empty/non-text key")
                validate_scalar(key, where + " column name")
                validate_scalar(value, where + "." + key)
    # Validate summary renderings before any output is written; never truncate citations.
    for key, value in data["summary"].items():
        validate_scalar("summary." + key, "summary key")
        validate_scalar(summary_value(value), "summary." + key)
    return data


def load_payload(input_path):
    if input_path == "-":
        raw = sys.stdin.read()
        require(bool(raw.strip()), "--input - requires JSON on stdin")
    elif input_path is not None:
        raw = Path(input_path).read_text(encoding="utf-8-sig")
    else:
        raw = "" if sys.stdin.isatty() else sys.stdin.read()
        if not raw.strip():
            result = subprocess.run(
                ["node", "scripts/export-homeworld-npc-casting-v115.mjs", "--json-stdout"],
                cwd=ROOT, check=True, capture_output=True, text=True, encoding="utf-8",
            )
            raw = result.stdout
    data = json.loads(raw.lstrip("\ufeff"), object_pairs_hook=unique_object,
                      parse_constant=reject_constant)
    return validate_payload(data)


def summary_value(value):
    if isinstance(value, (dict, list)):
        return json.dumps(value, ensure_ascii=False, sort_keys=True, allow_nan=False)
    return value


def input_sha256(data):
    raw = json.dumps(data, ensure_ascii=False, sort_keys=True,
                     separators=(",", ":"), allow_nan=False).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def summary_rows(data):
    rows = [
        {"Champ": "schemaVersion", "Valeur": data["schemaVersion"]},
        {"Champ": "sourceCommit", "Valeur": data["sourceCommit"]},
        {"Champ": "generatedFor", "Valeur": data["generatedFor"]},
        {"Champ": "inputSha256", "Valeur": input_sha256(data)},
    ]
    rows.extend({"Champ": "stats.rows." + group, "Valeur": len(data[group])}
                for group, _, _ in SHEET_GROUPS)
    rows.append({"Champ": "stats.csvRows",
                 "Valeur": sum(len(data[group]) for group, _, _ in COHORTS)})
    rows.append({"Champ": "csvFormulaEscaping",
                 "Valeur": "Leading apostrophe for formula-like strings; exact strings retained in XLSX."})
    rows.extend({"Champ": "summary." + key, "Valeur": summary_value(value)}
                for key, value in data["summary"].items())
    return rows


def headers_for(rows):
    headers = list(dict.fromkeys(key for row in rows for key in row))
    require(len(headers) <= 16384, "Too many Excel columns")
    return headers or ["id"]


def sheet_specs(data):
    return [("Synthese", summary_rows(data))] + [
        (sheet, data[group]) for group, sheet, _ in SHEET_GROUPS
    ]


def excel_value(value):
    # Excel numbers have 15 significant decimal digits; retain larger integer identities as text.
    if type(value) is int and abs(value) > MAX_SAFE_EXCEL_INTEGER:
        return str(value)
    return value


def set_cell(cell, value):
    value = excel_value(value)
    cell.value = value
    if isinstance(value, str):
        cell.data_type = "s"  # "=" and error-looking strings remain literal text.
        cell.number_format = "@"
    cell.alignment = Alignment(vertical="top", wrap_text=True)


def build_workbook(data, target):
    book = Workbook()
    book.remove(book.active)
    book.properties.title = "V115 — intégration PNJ"
    book.properties.subject = "Suivi de casting et preuves techniques du 2 décembre 2026"
    book.properties.creator = "Yautja — La Longue Chasse"
    book.properties.description = "Source commit: " + data["sourceCommit"]
    book.properties.created = datetime(2026, 12, 2)
    for name, rows in sheet_specs(data):
        sheet = book.create_sheet(name)
        headers = headers_for(rows)
        sheet.freeze_panes = "A2"
        sheet.sheet_view.showGridLines = False
        sheet.sheet_properties.pageSetUpPr.fitToPage = True
        sheet.page_setup.orientation = "landscape"
        sheet.page_setup.fitToWidth = 1
        sheet.page_setup.fitToHeight = 0
        sheet.print_title_rows = "1:1"
        for col, header in enumerate(headers, 1):
            cell = sheet.cell(1, col)
            set_cell(cell, header)
            cell.fill = PatternFill("solid", fgColor="183E38")
            cell.font = Font(name="Aptos", size=11, bold=True, color="FFFFFF")
        sheet.row_dimensions[1].height = 30
        for row_number, row in enumerate(rows, 2):
            for col, header in enumerate(headers, 1):
                cell = sheet.cell(row_number, col)
                set_cell(cell, row.get(header))
                cell.font = Font(name="Aptos", size=10, color="152D28")
                if row_number % 2 == 0:
                    cell.fill = PatternFill("solid", fgColor="EAF2ED")
        for col, header in enumerate(headers, 1):
            values = [str(row.get(header) or "") for row in rows]
            longest = max([len(header)] + [max(map(len, value.splitlines() or [""])) for value in values])
            sheet.column_dimensions[get_column_letter(col)].width = min(68, max(14, longest + 2))
        for row_number, row in enumerate(rows, 2):
            lines = 1
            for col, header in enumerate(headers, 1):
                width = sheet.column_dimensions[get_column_letter(col)].width
                text = "" if row.get(header) is None else str(row[header])
                lines = max(lines, sum(max(1, math.ceil(len(part) / max(1, width - 2)))
                                       for part in (text.splitlines() or [""])))
            sheet.row_dimensions[row_number].height = min(108, max(30, 14 * lines))
        sheet.auto_filter.ref = sheet.dimensions
        sheet.sheet_properties.tabColor = "28705B" if name != "QA" else "BA8736"
    book.active = 0
    book.save(target)
    book.close()


def csv_text(value):
    if value is None:
        return ""
    if type(value) is bool:
        return "true" if value else "false"
    if isinstance(value, str):
        return "'" + value if FORMULA_PREFIX.match(value) else value
    if type(value) is int and abs(value) > MAX_SAFE_EXCEL_INTEGER:
        return "'" + str(value)
    return str(value)


def csv_matrix(data):
    cohorts = [(group, row) for group, _, _ in COHORTS for row in data[group]]
    headers = ["recordType"] + list(dict.fromkeys(key for _, row in cohorts for key in row))
    matrix = [[csv_text(header) for header in headers]]
    matrix.extend([group] + [csv_text(row.get(header)) for header in headers[1:]]
                  for group, row in cohorts)
    return matrix


def build_csv(data, target):
    with target.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.writer(stream, delimiter=";", lineterminator="\n", quoting=csv.QUOTE_ALL)
        writer.writerows(csv_matrix(data))


def same_excel_value(actual, expected):
    if isinstance(expected, str):
        # openpyxl reopens an explicitly empty inline string as None.
        return actual == expected or (expected == "" and actual is None)
    if type(expected) is bool:
        return type(actual) is bool and actual == expected
    if type(expected) is int:
        return type(actual) in (int, float) and actual == expected
    if type(expected) is float:
        # XLSX numeric serialization retains about 15 significant decimal digits.
        return (type(actual) in (int, float) and
                (actual == expected or math.isclose(actual, expected, rel_tol=1e-14, abs_tol=0.0)))
    return actual is None


def verify_outputs(data, workbook_path, csv_path):
    book = load_workbook(workbook_path, data_only=False)
    try:
        require(book.sheetnames == SHEET_NAMES, "Unexpected workbook sheet names/order")
        for name, rows in sheet_specs(data):
            sheet, headers = book[name], headers_for(rows)
            require(sheet.max_row == len(rows) + 1, name + " row count mismatch")
            require(sheet.max_column == len(headers), name + " column count mismatch")
            require(sheet.freeze_panes == "A2", name + " must freeze its header")
            require(sheet.auto_filter.ref == sheet.dimensions, name + " filter range mismatch")
            expected_rows = [dict(zip(headers, headers))] + rows
            for number, row in enumerate(expected_rows, 1):
                for col, header in enumerate(headers, 1):
                    cell = sheet.cell(number, col)
                    expected = excel_value(row.get(header))
                    where = name + "!" + cell.coordinate
                    require(cell.data_type != "f", where + " contains an unexpected formula")
                    require(same_excel_value(cell.value, expected), where + " value mismatch")
                    if isinstance(expected, str):
                        require(cell.data_type in ("s", "inlineStr"), where + " must retain text type")
                    require(bool(cell.alignment.wrap_text), where + " must wrap long text")
    finally:
        book.close()
    raw = csv_path.read_bytes()
    require(raw.startswith(b"\xef\xbb\xbf"), "CSV must retain its UTF-8 BOM")
    actual_csv = list(csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""), delimiter=";"))
    expected_csv = csv_matrix(data)
    require(actual_csv == expected_csv, "CSV headers, cohort tags, rows or exact escaped values differ")
    return {
        "status": "PASS_WORKBOOK_CSV_STRUCTURE_AND_VALUES",
        "sourceCommit": data["sourceCommit"],
        "inputSha256": input_sha256(data),
        "sheetNames": SHEET_NAMES,
        "rows": {group: len(data[group]) for group, _, _ in SHEET_GROUPS},
        "csvRows": len(actual_csv) - 1,
        "formulaCells": 0,
        "workbook": str(workbook_path),
        "csv": str(csv_path),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", metavar="PATH", help="Authoritative JSON file, or - for stdin")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "production")
    parser.add_argument("--check", action="store_true", help="Verify existing outputs without rewriting them")
    args = parser.parse_args()
    data = load_payload(args.input)
    workbook_path = args.output_dir / (BASENAME + ".xlsx")
    csv_path = args.output_dir / (BASENAME + ".csv")
    if not args.check:
        args.output_dir.mkdir(parents=True, exist_ok=True)
        # Reopen both temporary outputs before replacing their public names.
        with tempfile.TemporaryDirectory(prefix=".npc-v115-", dir=args.output_dir) as temporary:
            temporary_dir = Path(temporary)
            temp_book, temp_csv = temporary_dir / workbook_path.name, temporary_dir / csv_path.name
            build_workbook(data, temp_book)
            build_csv(data, temp_csv)
            verify_outputs(data, temp_book, temp_csv)
            temp_book.replace(workbook_path)
            temp_csv.replace(csv_path)
    result = verify_outputs(data, workbook_path, csv_path)
    result["mode"] = "check" if args.check else "build-and-check"
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        print("V115 NPC ledger: " + str(error), file=sys.stderr)
        if isinstance(error, subprocess.CalledProcessError) and error.stderr:
            print(error.stderr.rstrip(), file=sys.stderr)
        sys.exit(1)
