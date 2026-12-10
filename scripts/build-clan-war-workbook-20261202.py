#!/usr/bin/env python3
"""Build/check the seven-sheet addendum without changing historical workbooks."""
from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path
import re
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from datetime import datetime

import openpyxl
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.workbook.properties import CalcProperties

SCHEMA = "yautja.clan-war-integration.export.20261202"
SHEETS = ["Résumé", "Sprites", "Mobilité", "Gameplay", "QA", "Suivi bible", "Réserve PIT"]
FORMULAS = {
    "spriteQualified": '=COUNTIF(\'Sprites\'!K2:K91,"QUALIFIED")',
    "mobilityQualified": '=COUNTIF(\'Mobilité\'!I2:I41,"QUALIFIED")',
    "biblePartial": '=COUNTIF(\'Suivi bible\'!C2:C8,"PARTIEL")',
}
CSV_COLUMNS = ["section", "id", "label", "category", "status", "technicalStatus", "sourceCommit",
               "sourcePath", "sourceSha256", "consumer", "proofIds", "notes"]
STAMP = datetime(2026, 12, 2, 0, 0, 0)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def string(value):
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def csv_safe(value):
    value = string(value)
    return "'" + value if re.match(r"^[=+@-]", value) else value


def expected_csv_rows(report):
    result = []
    for sheet in report["sheets"]:
        for row in sheet["rows"]:
            notes = row.get("notes")
            if notes is None:
                notes = string(row["value"]) + " · " + row.get("scope", "") if "value" in row else ""
            result.append([csv_safe(value) for value in [
                sheet["name"], row["id"], row.get("label", row["id"]), row.get("category", ""),
                row.get("status", row.get("implementationStatus", "")), row.get("technicalStatus", ""),
                row.get("sourceCommit", row.get("originalSourceCommit", report["sourceCommit"])),
                row.get("source", ""), row.get("sourceSha256", row.get("sourceBlob", "")),
                row.get("consumer", row.get("scope", "")), row.get("proofIds", ""), notes,
            ]])
    return result


def validate_report(report):
    require(report.get("schema") == SCHEMA, "Unsupported integration JSON schema")
    require(re.fullmatch(r"[a-f0-9]{40}", report.get("sourceCommit", "")), "Full source commit required")
    require(re.fullmatch(r"[a-f0-9]{40}", report.get("sourceAppTree", "")), "Tested application tree required")
    require([sheet["name"] for sheet in report["sheets"]] == SHEETS, "Exactly seven ordered sheets required")
    by_name = {sheet["name"]: sheet for sheet in report["sheets"]}
    require(len(by_name["Sprites"]["rows"]) == 90, "Expected 60 unit poses + 12 props + 18 structure cards")
    require(len(by_name["Mobilité"]["rows"]) == 40, "Expected 40 model records, including two exclusions")
    require(len(by_name["Suivi bible"]["rows"]) == 7, "Seven historical requirements must be retained")
    require(all(row["status"] == "PARTIEL" for row in by_name["Suivi bible"]["rows"]),
            "Technical addendum cannot close historical requirements")
    require(report["counts"]["spriteEntries"] == 90, "Sprite count differs")
    require(report["counts"]["unitPoses"] == 60 and report["counts"]["unitIdentities"] == 30, "Unit counts differ")
    require(report["counts"]["structureCards"] == 18, "Structure card count differs")
    require(report["counts"]["newPlayableStructuresCreated"] == 0, "No new construction claim")
    require(report["counts"]["existingPlayableStructuresIllustrated"] == 12, "Existing structure scope differs")
    require(report["counts"]["mobilityCopiedPreviews"] == 28 and report["counts"]["mobilityAlreadyPublic"] == 10,
            "Mobility copies and existing sources are distinct")
    require(report["counts"]["mobilityExcluded"] == 2, "Two source corrections must remain excluded")
    require(report["counts"]["pitCombatIntegrations"] == 0, "PIT reserve cannot count as runtime integration")
    if report["counts"]["pitReservePoses"] is not None:
        require(report["counts"]["pitReservePoses"] == 99 and report["counts"]["pitReserveIdentities"] == 16,
                "PIT audit counts differ")
        require(len(by_name["Réserve PIT"]["rows"]) == 99, "All 99 audited paths must be listed")
    require(all(value is False for value in report["policy"].values()), "An unproved certification was added")
    for sheet in report["sheets"]:
        require(len({column["key"] for column in sheet["columns"]}) == len(sheet["columns"]), "Duplicate column")
        require(len({row["id"] for row in sheet["rows"]}) == len(sheet["rows"]), "Duplicate row id: " + sheet["name"])
        for row in sheet["rows"]:
            if row.get("formula"):
                require(sheet["name"] == "Résumé" and row["id"] in FORMULAS, "Unexpected formula row")
                require(row["value"] == FORMULAS[row["id"]], "Formula differs from allowed source")
    require({row["id"] for row in by_name["Résumé"]["rows"] if row.get("formula")} == set(FORMULAS),
            "The three live summary formulas are required")


def cell_value(row, key):
    value = row.get(key)
    if value is None or value == "":
        return None
    if isinstance(value, (str, int, float, bool)):
        return value
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def write_workbook(report, output):
    book = Workbook()
    book.remove(book.active)
    book.properties.creator = "Yautja production"
    book.properties.title = "Sprites et guerre de clans · 2 décembre 2026"
    book.properties.subject = report["sourceCommit"]
    book.properties.description = report["scope"]
    book.properties.created = STAMP
    book.properties.modified = STAMP
    book.calculation = CalcProperties(calcMode="auto", fullCalcOnLoad=True, forceFullCalc=True)
    colors = {"PASS": "DDEBD0", "QUALIFIED": "DDEBD0", "TECHNICAL_SLICE_QUALIFIED": "DDEBD0",
              "FAIL": "F5CECE", "PENDING": "FFF0C7", "PARTIEL": "FFF0C7",
              "SOURCE_CORRECTION_REQUIRED": "F5CECE", "EXCLUDED_SOURCE_CORRECTION": "F5CECE",
              "AUDITED_RESERVE_NOT_INTEGRATED": "E3E5ED"}
    for definition in report["sheets"]:
        sheet = book.create_sheet(definition["name"])
        sheet.freeze_panes = "B2"
        sheet.sheet_view.showGridLines = False
        for index, column in enumerate(definition["columns"], 1):
            cell = sheet.cell(1, index, column["label"])
            cell.font = Font(name="Calibri", bold=True, color="F3ECD8")
            cell.fill = PatternFill("solid", fgColor="243D35")
            cell.alignment = Alignment(vertical="center", wrap_text=True)
            sheet.column_dimensions[get_column_letter(index)].width = column.get("width", 24)
        sheet.row_dimensions[1].height = 34
        for row_index, row in enumerate(definition["rows"], 2):
            sheet.row_dimensions[row_index].height = 46
            for index, column in enumerate(definition["columns"], 1):
                key = column["key"]
                value = cell_value(row, key)
                cell = sheet.cell(row_index, index, value)
                is_formula = definition["name"] == "Résumé" and row.get("formula") and key == "value"
                if isinstance(value, str) and not is_formula:
                    cell.data_type = "s"
                cell.font = Font(name="Calibri", size=10, color="182A24")
                cell.alignment = Alignment(vertical="top", wrap_text=True)
                cell.fill = PatternFill("solid", fgColor="F2F5EF" if row_index % 2 == 0 else "FFFFFF")
                if key in {"status", "technicalStatus"} and value in colors:
                    cell.fill = PatternFill("solid", fgColor=colors[value])
                    cell.font = Font(name="Calibri", size=10, bold=True, color="182A24")
                if is_formula:
                    cell.font = Font(name="Calibri", bold=True, color="1E5631")
                    cell.fill = PatternFill("solid", fgColor="DDEBD0")
                if key == "source" and isinstance(value, str) and value.startswith(("docs/", "app/", "scripts/", "public/")):
                    from urllib.parse import quote
                    commit = row.get("sourceCommit", report["sourceCommit"])
                    cell.hyperlink = "https://github.com/" + report["repository"] + "/blob/" + commit + "/" + quote(value, safe="/")
                    cell.font = Font(name="Calibri", size=10, underline="single", color="215B8F")
                elif key == "value" and isinstance(value, str) and value.startswith("https://"):
                    cell.hyperlink = value
                    cell.font = Font(name="Calibri", size=10, underline="single", color="215B8F")
                elif key == "originalPath" and isinstance(value, str) and value.startswith("art-source/"):
                    from urllib.parse import quote
                    commit = row.get("originalSourceCommit", report["sourceCommit"])
                    cell.hyperlink = "https://github.com/" + report["repository"] + "/blob/" + commit + "/" + quote(value, safe="/")
                    cell.font = Font(name="Calibri", size=10, underline="single", color="215B8F")
                elif key == "source" and isinstance(value, str) and value.startswith("/game/"):
                    from urllib.parse import quote
                    cell.hyperlink = "https://github.com/" + report["repository"] + "/blob/" + report["sourceCommit"] + "/public" + quote(value, safe="/")
                    cell.font = Font(name="Calibri", size=10, underline="single", color="215B8F")
        sheet.auto_filter.ref = sheet.dimensions
        sheet.print_options.horizontalCentered = False
        sheet.sheet_properties.pageSetUpPr.fitToPage = True
        sheet.page_setup.orientation = "landscape"
        sheet.page_setup.paperSize = sheet.PAPERSIZE_A3
        sheet.page_setup.fitToWidth = 1
        sheet.page_setup.fitToHeight = 0
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="clan-war-workbook-") as directory:
        temporary = Path(directory) / "generated.xlsx"
        book.save(temporary)
        # Stable ZIP metadata and document date; no image/XML content is fabricated.
        with ZipFile(temporary) as source, ZipFile(output, "w", compression=ZIP_DEFLATED, compresslevel=6) as target:
            for name in sorted(source.namelist()):
                payload = source.read(name)
                if name == "docProps/core.xml":
                    payload = re.sub(rb"(<dcterms:modified[^>]*>).*?(</dcterms:modified>)",
                                     rb"\g<1>2026-12-02T00:00:00Z\g<2>", payload)
                info = ZipInfo(name, (2026, 12, 2, 0, 0, 0))
                info.compress_type = ZIP_DEFLATED
                info.external_attr = source.getinfo(name).external_attr
                target.writestr(info, payload)
    book.close()


def check_workbook(report, output, csv_path):
    require(output.read_bytes()[:4] == b"PK\x03\x04", "Real XLSX ZIP required")
    with ZipFile(output) as archive:
        require(archive.testzip() is None, "Corrupted XLSX ZIP")
    book = load_workbook(output, data_only=False)
    require(book.sheetnames == SHEETS, "Workbook sheets differ")
    formulas = {}
    for definition in report["sheets"]:
        sheet = book[definition["name"]]
        require(sheet.max_row == len(definition["rows"]) + 1, "Workbook row count differs: " + sheet.title)
        require(sheet.max_column == len(definition["columns"]), "Workbook column count differs: " + sheet.title)
        require(sheet.freeze_panes == "B2", "Frozen headings missing: " + sheet.title)
        require(sheet.auto_filter.ref == sheet.dimensions, "Filter range differs: " + sheet.title)
        for column_index, column in enumerate(definition["columns"], 1):
            require(sheet.cell(1, column_index).value == column["label"], "Header changed")
        for row_index, row in enumerate(definition["rows"], 2):
            for column_index, column in enumerate(definition["columns"], 1):
                cell = sheet.cell(row_index, column_index)
                require(cell.value == cell_value(row, column["key"]),
                        "Workbook source value differs: " + sheet.title + "!" + cell.coordinate)
                intended = definition["name"] == "Résumé" and row.get("formula") and column["key"] == "value"
                require((cell.data_type == "f") == bool(intended), "Unexpected executable formula: " + cell.coordinate)
                if intended:
                    formulas[row["id"]] = cell.value
    require(formulas == FORMULAS, "Summary formulas differ from source")
    require(book.calculation.fullCalcOnLoad is True and book.calculation.forceFullCalc is True,
            "Workbook must request formula recalculation")
    book.close()
    with csv_path.open("r", encoding="utf-8-sig", newline="") as stream:
        actual = list(csv.reader(stream, delimiter=";"))
    expected = [CSV_COLUMNS] + expected_csv_rows(report)
    require(actual == expected, "CSV readback differs from JSON source")
    return {"status": "CHECKED", "sourceCommit": report["sourceCommit"],
            "sheets": [{"name": sheet["name"], "rows": len(sheet["rows"])} for sheet in report["sheets"]],
            "csvRows": len(actual) - 1, "formulas": len(formulas), "xlsx": str(output), "csv": str(csv_path)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", default="production/CLAN_WAR_SPRITES_20261202.json")
    parser.add_argument("--output")
    parser.add_argument("--csv")
    parser.add_argument("--check", action="store_true")
    arguments = parser.parse_args()
    require(openpyxl.__version__ == "3.1.5", "Use the qualified CI dependency openpyxl==3.1.5")
    source = Path(arguments.input)
    output = Path(arguments.output) if arguments.output else source.with_suffix(".xlsx")
    csv_path = Path(arguments.csv) if arguments.csv else source.with_suffix(".csv")
    report = json.loads(source.read_text(encoding="utf-8"))
    validate_report(report)
    if not arguments.check:
        write_workbook(report, output)
    print(json.dumps(check_workbook(report, output, csv_path), ensure_ascii=False, sort_keys=True))


if __name__ == "__main__":
    main()
