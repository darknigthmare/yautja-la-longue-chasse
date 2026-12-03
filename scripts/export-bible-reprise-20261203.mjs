#!/usr/bin/env node
/** Qualified addendum only. Historical trackers and the existing OOXML builders remain unchanged. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildBibleInventoryWorkbook } from "./build-bible-inventory-workbook-20261122.mjs";
import { buildPriorityLotsWorkbook } from "./build-priority-lots-workbook-20261121.mjs";

const REPOSITORY = "darknigthmare/yautja-la-longue-chasse";
const DATE = "2026-12-03";
const SHA = /^[a-f0-9]{40}$/;
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const HISTORICAL = "production/INVENTAIRE_BIBLE_20261127.json";
const INVENTORY = "production/INVENTAIRE_BIBLE_20261203.json";
const LOTS = "production/YAUTJA_LOTS_P0_P3_LOT20_20261121.json";
const OUTPUT = "outputs/qa-bible-final-20261203";
const QUALIFICATION = OUTPUT + "/qualification.json";
const BUILDER_BLOBS = Object.freeze({
  "scripts/build-bible-inventory-workbook-20261122.mjs": "c23179d01970eabd553a9d768dc654d8cdda8ef6",
  "scripts/build-priority-lots-workbook-20261121.mjs": "75f84579c11bc113e15fbdb667c647f1c009c942",
  "scripts/lib/workbook-ooxml.mjs": "521e430a80a8f5f8eea63bcb0b00c4b12611fc34",
});
export const BIBLE_QUALIFICATION_CHECK_IDS_20261203 = Object.freeze([
  "install", "assets", "source", "node", "lint", "typecheck", "build", "freeze",
  "dev", "warp", "orbital", "dlc", "desktop", "final_freeze",
]);
const FLAGS = ["nativeFullVictoryQualified", "remoteMultiplayerQualified", "physicalControllerQualified", "humanArtValidated", "canonCertified"];
const text = value => typeof value === "string" && value.trim().length > 0 && value.length <= 10000 &&
  !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value);
const plain = value => !!value && typeof value === "object" && !Array.isArray(value);
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + "\n");
const git = (root, args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

/** A PASS requires the complete executed core; a skipped command cannot certify this addendum. */
export function inspectBibleQualification20261203(raw, { sourceCommit, sourceAppTree }) {
  assert(SHA.test(sourceCommit ?? "") && SHA.test(sourceAppTree ?? ""), "Complete source and app tree SHAs required");
  assert(plain(raw) && raw.schema === "yautja.bible-integration-qualification.v1", "Bible qualification schema required");
  assert.equal(raw.sourceCommit, sourceCommit, "Qualification source commit differs");
  assert.equal(raw.sourceAppTree, sourceAppTree, "Qualification app tree differs");
  assert.equal(raw.status, "PASS", "Qualification must pass before export");
  assert(Array.isArray(raw.checks) && raw.checks.length === BIBLE_QUALIFICATION_CHECK_IDS_20261203.length, "Complete qualification core required");
  assert.deepEqual(new Set(raw.checks.map(check => check.id)), new Set(BIBLE_QUALIFICATION_CHECK_IDS_20261203), "Missing, duplicate or unexpected qualification check");
  for (const check of raw.checks) {
    assert.equal(check.status, "PASS", "Qualification check did not pass: " + check.id);
    assert.equal(check.outcome, "success", "Qualification check skipped or failed: " + check.id);
    assert(text(check.scope) && check.scope.length <= 2000, "A bounded scope is required for each executed check: " + check.id);
  }
  if (Object.hasOwn(raw, "errors")) assert.deepEqual(raw.errors, [], "Qualification contains errors");
  assert(Number.isSafeInteger(raw.runId) && raw.runId > 0, "Qualification run ID required");
  assert(Number.isSafeInteger(raw.attempt) && raw.attempt > 0, "Qualification attempt required");
  const expectedURL = "https://github.com/" + REPOSITORY + "/actions/runs/" + raw.runId;
  assert.equal(raw.runURL, expectedURL, "Qualification URL must identify its actual repository run");
  assert(text(raw.scope), "Explicit technical qualification scope required");
  for (const flag of FLAGS) assert.equal(raw[flag], false, "Unsupported global approval: " + flag);
  return structuredClone(raw);
}

function preserveRows(previous, current, key, label) {
  assert(Array.isArray(previous) && Array.isArray(current), label + " rows required");
  const byId = new Map(current.map(row => [row[key], row]));
  assert.equal(byId.size, current.length, "Duplicate " + label + " row");
  for (const row of previous) assert.deepEqual(byId.get(row[key]), row, "Historical " + label + " changed: " + row[key]);
}

const TECHNICAL = "QUALIFIÉ TECHNIQUEMENT · PÉRIMÈTRE LIMITÉ";
const ART_PENDING = "EN COURS · GÉNÉRATION/REVUE EN ATTENTE";
const TRANSVERSE_CHECKS = Object.freeze({
  L20_WARP_REJOUABLES: ["source", "node", "warp", "freeze", "final_freeze"],
  L20_ORBITE_DOUZE_SYSTEMES: ["source", "node", "orbital", "freeze", "final_freeze"],
  L20_SPRITES_CHARGEMENT: ["source", "assets", "node", "build"],
  L20_PERSONNALISATION_180_214: ["source", "node", "lint", "typecheck", "build", "dev"],
  L20_CAMPAGNES_MAUSOLEE: ["source", "node", "dlc", "desktop", "build"],
  L20_BANC_DEV: ["source", "node", "dev", "build"],
  L20_ART_FIDELITE: [],
});
const DELIVERY_TRANSVERSE = Object.freeze([
  "L20_WARP_REJOUABLES", "L20_ORBITE_DOUZE_SYSTEMES", "L20_SPRITES_CHARGEMENT",
  "L20_PERSONNALISATION_180_214", "L20_CAMPAGNES_MAUSOLEE", "L20_BANC_DEV", "L20_ART_FIDELITE",
]);
function lotChecks(id) {
  if (id === "L20-P0-NATIVE-ART") return ["source", "assets", "node"];
  if (id === "L20-P0-DEV-OWNER") return ["node", "dev"];
  if (/^L20-P1-WARP-W(?:05|GB)$/.test(id)) return ["node", "warp"];
  if (/^L20-P1-(?:CUSTOM-(?:231|234)|TRAINING-241)$/.test(id)) return ["source", "node", "lint", "typecheck", "build"];
  if (/^L20-P2-ORBIT-(?:0[1-9]|10)$/.test(id)) return ["node", "orbital"];
  if (id === "L20-P3-BADLANDS") return ["node", "dlc", "build"];
  if (id === "L20-P3-PREY") return ["node", "desktop"];
  if (id === "L20-P3-DEV-STRATEGY") return ["dev", "build"];
  if (id === "L20-P3-ART-LOT10") return [];
  const delivery = /^L20-DELIVERY-0([1-7])$/.exec(id);
  if (delivery) return TRANSVERSE_CHECKS[DELIVERY_TRANSVERSE[Number(delivery[1]) - 1]];
  throw new Error("Unmapped L20 requirement; its proof scope must be reviewed: " + id);
}

/** Scope each new record to actual receipts, without turning a partial criterion into a completion. */
export function qualifyBibleAddendum20261203({ inventory, lots, historical, qualification, sourceCommit, sourceAppTree }) {
  const proof = inspectBibleQualification20261203(qualification, { sourceCommit, sourceAppTree });
  assert.equal(inventory.date, DATE, "Current inventory date required");
  assert.equal(lots.date, DATE, "Current lot date required");
  assert.equal(historical.missions.length, 68, "Historical 68-mission inventory required");
  assert.deepEqual(inventory.missions, historical.missions, "Historical missions or their proofs changed");
  assert.deepEqual(inventory.stats, historical.stats, "Historical mission counts changed");
  preserveRows(historical.transverses, inventory.transverses, "id", "transverse");
  preserveRows(historical.aventants, inventory.aventants, "pr", "addendum");
  const counts = inventory.missions.reduce((result, mission) => {
    result[mission.etatSurMain] = (result[mission.etatSurMain] ?? 0) + 1;
    return result;
  }, {});
  assert.equal(counts.RACCORDE, 67, "The historical 67/68 classification must be preserved");
  assert.equal(counts.PARTIEL_MISSION, 1, "The historical partial mission must remain partial");
  const oldIds = new Set(historical.transverses.map(row => row.id));
  const added = inventory.transverses.filter(row => !oldIds.has(row.id));
  assert(added.length > 0 && added.every(row => /^L20_/.test(row.id)), "Only new L20_ transverse rows may be qualified");
  for (const row of added) assert(Object.hasOwn(TRANSVERSE_CHECKS, row.id), "Unmapped new transverse proof scope: " + row.id);
  const scopeFor = ids => ids.map(id => id + " : " + proof.checks.find(check => check.id === id).scope).join(" | ");
  const metadataFor = ids => ({
    sourceCommit, sourceAppTree, runURL: proof.runURL, runId: proof.runId, attempt: proof.attempt,
    status: ids.length ? "PASS_TECHNICAL_ONLY" : "NOT_QUALIFIED_ART",
    scope: ids.length ? scopeFor(ids) : "Les quatorze contrôles de code ne qualifient pas dix nouvelles images, leurs références, leur alpha ou leur admission artistique.",
    checks: ids.map(id => {
      const check = proof.checks.find(item => item.id === id);
      return { id, status: check.status, outcome: check.outcome, scope: check.scope };
    }),
    criterionStatusPreserved: true,
  });
  const limitations = " Aucun critère global de victoire native, appareil physique, multijoueur ou fidélité canonique 1:1 n’est déclaré terminé.";
  const technicalText = ids => "Qualification technique limitée : " + scopeFor(ids) + "." + limitations;
  const artText = "Les études et audits artistiques gardent leur statut propre. Les quatorze contrôles de code n’accordent aucune admission au rig ; production et revue des pièces restent ouvertes.";
  const result = structuredClone(inventory);
  result.transverses = result.transverses.map(row => {
    if (oldIds.has(row.id)) return row;
    const ids = TRANSVERSE_CHECKS[row.id];
    const original = { observation: row.observation, etatDeLivraison: row.etatDeLivraison };
    return {
      ...row,
      observation: [row.observation.replace(/^LotXX · Candidat préparé, qualification à exécuter\.\s*/u,
        ids.length ? "LotXX · Tranche technique exécutée. " : "LotXX · Production artistique en cours. "),
        ids.length ? technicalText(ids) : artText].join("\n"),
      etatDeLivraison: ids.length ? TECHNICAL : ART_PENDING,
      preuvesLivraison: ids.length ? [...new Set([...(row.preuvesLivraison ?? []), proof.runURL])] : [...(row.preuvesLivraison ?? [])],
      sourcePreparation20261203: original, qualification20261203: metadataFor(ids),
    };
  });
  const priority = structuredClone(lots);
  function qualifyLotRow(row) {
    const ids = lotChecks(row.id);
    return {
      ...row, status: ids.length ? TECHNICAL : ART_PENDING,
      result: [row.result, ids.length ? technicalText(ids) : artText].filter(Boolean).join("\n"),
      evidence: ids.length ? [...new Set([...(Array.isArray(row.evidence) ? row.evidence : row.evidence ? [row.evidence] : []), proof.runURL])] : row.evidence,
      sourcePreparation20261203: { status: row.status, result: row.result },
      qualification20261203: metadataFor(ids),
    };
  }
  assert(Array.isArray(priority.lots), "Priority lots required");
  priority.lots = priority.lots.map(lot => ({ ...lot, entries: lot.entries.map(qualifyLotRow) }));
  if (priority.deliveries !== undefined) {
    assert(Array.isArray(priority.deliveries), "Delivery rows required");
    priority.deliveries = priority.deliveries.map(qualifyLotRow);
  }
  const metadata = { sourceCommit, sourceAppTree, runURL: proof.runURL, runId: proof.runId, attempt: proof.attempt,
    status: "PASS_TECHNICAL_ONLY", scope: proof.scope,
    historicalMissionCounts: { RACCORDE: 67, PARTIEL_MISSION: 1 },
    artQualificationStatus: "NOT_QUALIFIED_SEPARATE_ART_REVIEW",
    limits: Object.fromEntries(FLAGS.map(flag => [flag, false])) };
  if (result.reprise20261203 !== undefined) {
    // Preserve the composition snapshot explicitly; only the checked core above
    // can replace the current candidate state with a bounded technical result.
    result.preparationHistorique20261203 = structuredClone(result.preparationHistorique20261203 ?? result.reprise20261203);
    result.reprise20261203 = {
      ...result.reprise20261203,
      candidateStatus: "QUALIFIED_TECHNICAL_ONLY",
      sourceCommit, sourceAppTree, runURL: proof.runURL,
      artQualificationStatus: "NOT_QUALIFIED_SEPARATE_ART_REVIEW",
    };
  }
  result.qualification20261203 = metadata;
  priority.qualification20261203 = structuredClone(metadata);
  return { inventory: result, lots: priority, metadata };
}

function within(root, relative) {
  assert(typeof relative === "string" && relative.length > 0 && !relative.includes("\0"), "Repository-relative path required");
  const full = path.resolve(root, relative), local = path.relative(root, full);
  assert(local && local !== ".." && !local.startsWith(".." + path.sep) && !path.isAbsolute(local), "Path outside checkout");
  let cursor = root;
  for (const part of local.split(path.sep)) {
    cursor = path.join(cursor, part);
    if (fs.existsSync(cursor)) assert(!fs.lstatSync(cursor).isSymbolicLink(), "Symbolic links are not evidence");
  }
  return full;
}
function read(root, relative) {
  const full = within(root, relative);
  assert(fs.statSync(full).isFile() && fs.statSync(full).size <= 8 * 1024 * 1024, "Bounded regular JSON input required");
  const bytes = fs.readFileSync(full);
  return { path: relative, bytes, data: JSON.parse(bytes.toString("utf8")), sha256: sha256(bytes), gitBlob: gitBlob(bytes) };
}
function tracked(root, relative, sourceCommit) {
  const file = read(root, relative);
  assert.equal(git(root, ["rev-parse", sourceCommit + ":" + relative]), file.gitBlob, "Tracked source differs from checkout: " + relative);
  return file;
}

const READBACK = `
import io, json, math, sys, zipfile, xml.etree.ElementTree as ET
ns = {"m":"http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as archive:
    assert archive.testzip() is None, "Workbook CRC mismatch"
    names = archive.namelist()
    assert len(names) == len(set(names)), "Duplicate ZIP entries"
    for name in names:
        if name.endswith(".xml") or name.endswith(".rels"):
            ET.fromstring(archive.read(name))
    workbook = ET.fromstring(archive.read("xl/workbook.xml"))
    sheets = []
    for index, sheet in enumerate(workbook.findall("m:sheets/m:sheet", ns), 1):
        tree = ET.fromstring(archive.read("xl/worksheets/sheet%d.xml" % index))
        cells = tree.findall("m:sheetData/m:row/m:c", ns)
        assert not tree.findall(".//m:f", ns), "Unexpected formula"
        texts = 0
        numbers = 0
        for cell in cells:
            if cell.get("t") == "inlineStr":
                assert cell.find("m:is", ns) is not None, "Invalid inline string"
                texts += 1
            else:
                value = cell.find("m:v", ns)
                assert value is not None and math.isfinite(float(value.text)), "Invalid numeric cell"
                numbers += 1
        sheets.append({"name":sheet.get("name"), "rows":len(tree.findall("m:sheetData/m:row", ns)),
            "cells":len(cells), "textCells":texts, "numericCells":numbers, "formulaCells":0})
    print(json.dumps({"zipEntries":len(names), "sheets":sheets}, ensure_ascii=False))
`;
export function inspectBibleWorkbook20261203(bytes, expectedSheets) {
  const result = JSON.parse(execFileSync("python3", ["-c", READBACK], { input: bytes, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 }));
  assert.deepEqual(result.sheets.map(sheet => sheet.name), expectedSheets, "Unexpected workbook sheets");
  assert(result.sheets.every(sheet => sheet.rows >= 4 && sheet.cells > 0), "Workbook sheets must contain readable cells");
  return result;
}

export function buildBibleRepriseArtifacts20261203(options = {}) {
  const root = path.resolve(options.root ?? ROOT);
  const current = git(root, ["rev-parse", "HEAD"]);
  const sourceCommit = options.sourceCommit ?? current;
  const sourceAppTree = options.sourceAppTree ?? git(root, ["rev-parse", sourceCommit + ":app"]);
  assert.equal(current, sourceCommit, "Export must run from the exact qualified checkout");
  assert.equal(git(root, ["rev-parse", sourceCommit + ":app"]), sourceAppTree, "Actual app tree differs");
  const inventory = tracked(root, INVENTORY, sourceCommit);
  const lots = tracked(root, LOTS, sourceCommit);
  const historical = tracked(root, HISTORICAL, sourceCommit);
  const qualificationPath = options.qualificationPath ?? QUALIFICATION;
  const qualification = read(root, qualificationPath);
  const builders = Object.entries(BUILDER_BLOBS).map(([file, expected]) => {
    const bytes = fs.readFileSync(within(root, file));
    assert.equal(gitBlob(bytes), expected, "The established builder must remain unchanged: " + file);
    assert.equal(git(root, ["rev-parse", sourceCommit + ":" + file]), expected, "Builder differs from tested checkout");
    assert(fs.readFileSync(path.resolve(ROOT, file)).equals(bytes), "Loaded builder differs from evidence root");
    return { path: file, bytes: bytes.length, sha256: sha256(bytes), gitBlob: expected };
  });
  const qualified = qualifyBibleAddendum20261203({ inventory: inventory.data, lots: lots.data, historical: historical.data,
    qualification: qualification.data, sourceCommit, sourceAppTree });
  const inventoryBook = Buffer.from(buildBibleInventoryWorkbook(qualified.inventory));
  const lotsBook = Buffer.from(buildPriorityLotsWorkbook(qualified.lots));
  const inventoryReadback = inspectBibleWorkbook20261203(inventoryBook, ["Synthèse", "Campagne", "Transverses", "Avenants", "Preuves"]);
  const lotsReadback = inspectBibleWorkbook20261203(lotsBook, ["Synthèse", "P0", "P1", "P2", "P3", ...(qualified.lots.deliveries ? ["Livraisons"] : [])]);
  const files = new Map([
    ["INVENTAIRE_BIBLE_20261203.json", encode(qualified.inventory)],
    ["INVENTAIRE_BIBLE_20261203.xlsx", inventoryBook],
    ["YAUTJA_LOTS_P0_P3_LOT20_20261121.json", encode(qualified.lots)],
    ["YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx", lotsBook],
    ["inputs/INVENTAIRE_BIBLE_20261203.source.json", inventory.bytes],
    ["inputs/YAUTJA_LOTS_P0_P3_LOT20_20261121.source.json", lots.bytes],
    ["inputs/INVENTAIRE_BIBLE_20261127.historical.json", historical.bytes],
    ["inputs/qualification.source.json", qualification.bytes],
  ]);
  const result = {
    schema: "yautja.bible-workbook-result.v1", status: "PASS", date: DATE, sourceCommit, sourceAppTree,
    qualification: { path: qualification.path, sha256: qualification.sha256, runURL: qualification.data.runURL, runId: qualification.data.runId, attempt: qualification.data.attempt },
    checks: ["Exact tracked source inputs", "Historical mission and proof preservation", "Four priority lots with at most ten entries each",
      "Unchanged OOXML builders", "Bible and priority workbook generation", "Independent Python ZIP/XML cell readback"],
    historicalMissionCounts: { RACCORDE: 67, PARTIEL_MISSION: 1 },
    newlyQualifiedTransverseIds: qualified.inventory.transverses.filter(row => row.qualification20261203?.status === "PASS_TECHNICAL_ONLY").map(row => row.id),
    historicalCriteriaPreserved: true, newRowsLimitedToTechnicalScope: true,
    unqualifiedArtIds: ["L20_ART_FIDELITE", "L20-P3-ART-LOT10", "L20-DELIVERY-07"],
    globalCanonOrArtApprovalGranted: false, productionPublished: false,
    builders, workbookReadback: { inventory: inventoryReadback, lots: lotsReadback },
    entries: [...files].map(([file, bytes]) => ({ path: file, bytes: bytes.length, sha256: sha256(bytes), gitBlob: gitBlob(bytes) })),
    scope: "Technical qualification of the listed addendum only. Historical partial requirements and all five gameplay/physical/canon limits remain unchanged. ZIP/XML readback is not a desktop Excel or LibreOffice review.",
  };
  files.set("workbook-result.json", encode(result));
  return { files, result };
}

export function exportBibleReprise20261203(options = {}) {
  const root = path.resolve(options.root ?? ROOT), output = options.outputDir ?? OUTPUT;
  const outputRelative = path.relative(root, path.resolve(root, output));
  assert(outputRelative.split(path.sep)[0] === "outputs", "Artifacts must stay under outputs, never production sources");
  const built = buildBibleRepriseArtifacts20261203({ ...options, root });
  for (const [file, bytes] of built.files) {
    const destination = within(root, path.join(output, file));
    if (options.check) assert(fs.readFileSync(destination).equals(bytes), "Artifact differs: " + file);
    else { fs.mkdirSync(path.dirname(destination), { recursive: true }); fs.writeFileSync(destination, bytes); }
  }
  return built.result;
}

function cli() {
  const options = {};
  const mapping = { "--root": "root", "--source-commit": "sourceCommit", "--source-app-tree": "sourceAppTree", "--qualification": "qualificationPath", "--output-dir": "outputDir" };
  const seen = new Set();
  for (const argument of process.argv.slice(2)) {
    const [key, ...rest] = argument.split("=");
    assert(!seen.has(key), "Duplicate option: " + key); seen.add(key);
    if (key === "--check") { assert(rest.length === 0); options.check = true; continue; }
    assert(Object.hasOwn(mapping, key) && rest.length > 0 && rest.join("="), "Unknown or empty option: " + argument);
    options[mapping[key]] = rest.join("=");
  }
  const result = exportBibleReprise20261203(options);
  console.log(JSON.stringify({ result: options.check ? "PASS_REPRODUCIBLE_BYTES" : "GENERATED_AND_READ_BACK", sourceCommit: result.sourceCommit,
    sourceAppTree: result.sourceAppTree, files: result.entries.length, workbooks: result.workbookReadback }));
}
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) cli();
