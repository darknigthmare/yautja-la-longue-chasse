import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  BIBLE_QUALIFICATION_CHECK_IDS_20261203, inspectBibleQualification20261203,
  qualifyBibleAddendum20261203, exportBibleReprise20261203,
} from "../scripts/export-bible-reprise-20261203.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const HISTORICAL = "production/INVENTAIRE_BIBLE_20261127.json";
const INVENTORY = "production/INVENTAIRE_BIBLE_20261203.json";
const LOTS = "production/YAUTJA_LOTS_P0_P3_LOT20_20261121.json";
const OUTPUT = "outputs/qa-bible-final-20261203";
const QUALIFICATION = OUTPUT + "/qualification.json";
const historical = JSON.parse(fs.readFileSync(path.resolve(ROOT, HISTORICAL), "utf8"));
const IDS = [
  "L20_WARP_REJOUABLES", "L20_ORBITE_DOUZE_SYSTEMES", "L20_SPRITES_CHARGEMENT",
  "L20_PERSONNALISATION_180_214", "L20_CAMPAGNES_MAUSOLEE", "L20_BANC_DEV", "L20_ART_FIDELITE",
];
function input() {
  const inventory = { ...structuredClone(historical), date: "2026-12-03", actualiseLe: "2026-12-03",
    reprise20261203: { candidateStatus: "SOURCE_PREPARED_PENDING_EXECUTION", scope: "Synthetic source-composition snapshot." } };
  inventory.transverses.push(...IDS.map(id => ({
    id, titre: id, etat: "PARTIEL_MISSION", observation: "LotXX · Candidat préparé, qualification à exécuter. Exemple synthétique de test.",
    etatDeLivraison: "SOURCE PRÉPARÉE · À QUALIFIER", reste: "Les critères globaux restent ouverts.", preuves: [], preuvesLivraison: [],
  })));
  const entry = id => ({ id, source: "docs/campagne/BIBLE_DE_CAMPAGNE.md", sourceDetail: "Fixture de test",
    criterion: "Critère limité non clos par la qualification de code.", status: "SOURCE PRÉPARÉE · À QUALIFIER", result: "Résultat source conservé.", evidence: [] });
  const lots = { version: 1, date: "2026-12-03", baseCommit: historical.refMain, excelFilterDatabase: true,
    lots: ["P0", "P1", "P2", "P3"].map((priority, index) => ({ priority, limit: 10,
      entries: [entry(["L20-P0-NATIVE-ART", "L20-P1-WARP-W05", "L20-P2-ORBIT-01", "L20-P3-ART-LOT10"][index])] })),
    deliveries: IDS.map((_id, index) => entry("L20-DELIVERY-0" + (index + 1))) };
  return { inventory, lots };
}
function qualification(sourceCommit = "a".repeat(40), sourceAppTree = "b".repeat(40)) {
  return { schema: "yautja.bible-integration-qualification.v1", sourceCommit, sourceAppTree, status: "PASS",
    checks: BIBLE_QUALIFICATION_CHECK_IDS_20261203.map(id => ({ id, status: "PASS", outcome: "success",
      scope: "Synthetic " + id + " receipt for exporter unit tests; not gameplay evidence." })),
    runId: 12345, attempt: 1, runURL: "https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/12345",
    scope: "Synthetic qualification used only for exporter rejection and workbook readback tests.",
    nativeFullVictoryQualified: false, remoteMultiplayerQualified: false, physicalControllerQualified: false,
    humanArtValidated: false, canonCertified: false };
}
const git = (root, args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
function workspace(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "yautja-bible-export-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const file of [HISTORICAL, "scripts/build-bible-inventory-workbook-20261122.mjs",
    "scripts/build-priority-lots-workbook-20261121.mjs", "scripts/lib/workbook-ooxml.mjs"]) {
    fs.mkdirSync(path.dirname(path.resolve(root, file)), { recursive: true });
    fs.copyFileSync(path.resolve(ROOT, file), path.resolve(root, file));
  }
  fs.mkdirSync(path.resolve(root, "app"), { recursive: true });
  fs.writeFileSync(path.resolve(root, "app/unit-test-fixture.txt"), "Synthetic source tree for exporter unit tests.\n");
  const source = input();
  fs.writeFileSync(path.resolve(root, INVENTORY), JSON.stringify(source.inventory, null, 2) + "\n");
  fs.writeFileSync(path.resolve(root, LOTS), JSON.stringify(source.lots, null, 2) + "\n");
  git(root, ["init", "--quiet"]);
  git(root, ["add", "."]);
  git(root, ["-c", "user.name=Exporter Test", "-c", "user.email=exporter-test@example.invalid", "commit", "--quiet", "-m", "Synthetic exporter test fixture"]);
  const sourceCommit = git(root, ["rev-parse", "HEAD"]), sourceAppTree = git(root, ["rev-parse", "HEAD:app"]);
  fs.mkdirSync(path.resolve(root, OUTPUT), { recursive: true });
  fs.writeFileSync(path.resolve(root, QUALIFICATION), JSON.stringify(qualification(sourceCommit, sourceAppTree), null, 2) + "\n");
  return { root, sourceCommit, sourceAppTree };
}

test("un core incomplet, sauté, d’une autre source ou doté d’une approbation globale ne qualifie jamais un classeur", () => {
  const valid = qualification(), expected = { sourceCommit: valid.sourceCommit, sourceAppTree: valid.sourceAppTree };
  assert.deepEqual(inspectBibleQualification20261203(valid, expected), valid);
  for (const mutate of [
    q => { q.status = "FAIL"; },
    q => { q.sourceCommit = "c".repeat(40); },
    q => { q.sourceAppTree = "c".repeat(40); },
    q => { q.checks.pop(); },
    q => { q.checks[1] = structuredClone(q.checks[0]); },
    q => { q.checks[0].status = "FAIL"; },
    q => { q.checks[0].outcome = "skipped"; },
    q => { delete q.checks[0].scope; },
    q => { q.errors = ["real failure"]; },
    q => { q.runURL = "https://github.com/other/repository/actions/runs/12345"; },
    q => { q.runId = 99999; },
    q => { q.attempt = 0; },
    q => { q.canonCertified = true; },
    q => { q.humanArtValidated = true; },
    q => { q.physicalControllerQualified = true; },
    q => { q.nativeFullVictoryQualified = true; },
    q => { q.remoteMultiplayerQualified = true; },
  ]) {
    const invalid = structuredClone(valid); mutate(invalid);
    assert.throws(() => inspectBibleQualification20261203(invalid, expected));
  }
});

test("l’avenant lie les preuves pertinentes sans modifier les68missions, les anciens reçus ou qualifier le nouveau lot artistique", () => {
  const source = input(), proof = qualification();
  const bytes = JSON.stringify(source), historyBytes = JSON.stringify(historical);
  const out = qualifyBibleAddendum20261203({ ...source, historical, qualification: proof,
    sourceCommit: proof.sourceCommit, sourceAppTree: proof.sourceAppTree });
  assert.equal(JSON.stringify(source), bytes);
  assert.equal(JSON.stringify(historical), historyBytes);
  assert.deepEqual(out.inventory.missions, historical.missions);
  assert.deepEqual(out.inventory.preparationHistorique20261203, source.inventory.reprise20261203);
  assert.equal(out.inventory.reprise20261203.candidateStatus, "QUALIFIED_TECHNICAL_ONLY");
  assert.equal(out.inventory.reprise20261203.sourceCommit, proof.sourceCommit);
  assert.equal(out.inventory.reprise20261203.sourceAppTree, proof.sourceAppTree);
  assert.equal(out.inventory.reprise20261203.runURL, proof.runURL);
  assert.equal(out.inventory.reprise20261203.artQualificationStatus, "NOT_QUALIFIED_SEPARATE_ART_REVIEW");
  assert.deepEqual(out.inventory.transverses.slice(0, historical.transverses.length), historical.transverses);
  assert.deepEqual(out.inventory.aventants, historical.aventants);
  assert.equal(out.inventory.missions.filter(row => row.etatSurMain === "PARTIEL_MISSION").length, 1);
  assert(out.inventory.transverses.slice(historical.transverses.length).every(row => row.etat === "PARTIEL_MISSION"));
  const orbital = out.inventory.transverses.find(row => row.id === "L20_ORBITE_DOUZE_SYSTEMES");
  assert(orbital.qualification20261203.checks.some(check => check.id === "orbital"));
  assert(!orbital.qualification20261203.checks.some(check => check.id === "dlc"));
  assert(orbital.preuvesLivraison.includes(proof.runURL));
  const customization = out.inventory.transverses.find(row => row.id === "L20_PERSONNALISATION_180_214");
  assert(customization.qualification20261203.checks.some(check => check.id === "dev"));
  assert.match(customization.qualification20261203.scope, /Synthetic dev receipt/);
  assert(!customization.qualification20261203.checks.some(check => check.id === "orbital" || check.id === "dlc"));
  assert.equal(customization.etat, "PARTIEL_MISSION");
  assert.equal(out.inventory.qualification20261203.limits.canonCertified, false);
  const art = out.inventory.transverses.find(row => row.id === "L20_ART_FIDELITE");
  const artEntry = out.lots.lots.find(lot => lot.priority === "P3").entries[0];
  const artDelivery = out.lots.deliveries[6];
  assert.match(art.etatDeLivraison, /EN COURS/);
  assert.equal(art.qualification20261203.status, "NOT_QUALIFIED_ART");
  assert.deepEqual(art.preuvesLivraison, []);
  for (const row of [artEntry, artDelivery]) {
    assert.match(row.status, /EN COURS/);
    assert.equal(row.qualification20261203.status, "NOT_QUALIFIED_ART");
    assert(!row.evidence.includes(proof.runURL));
  }
  assert.equal(out.lots.lots[0].entries[0].criterion, source.lots.lots[0].entries[0].criterion);
});

test("la clôture d’une ancienne mission ou la réécriture d’un ancien transverse est refusée", () => {
  const proof = qualification();
  for (const mutate of [
    source => { source.inventory.missions.find(row => row.etatSurMain === "PARTIEL_MISSION").etatSurMain = "RACCORDE"; },
    source => { source.inventory.transverses[0].observation = "Rewritten history"; },
    source => { source.inventory.aventants[0].observation = "Rewritten PR receipt"; },
    source => { source.inventory.transverses.push({ id: "L20_UNKNOWN", etat: "RACCORDE" }); },
  ]) {
    const source = input(); mutate(source);
    assert.throws(() => qualifyBibleAddendum20261203({ ...source, historical, qualification: proof,
      sourceCommit: proof.sourceCommit, sourceAppTree: proof.sourceAppTree }));
  }
});

test("les vrais builders produisent deuxclasseurs lisibles ; --check compare tous lesoctets et garde lesJSONsourcesintacts", t => {
  const options = workspace(t);
  const sourcesBefore = [INVENTORY, LOTS, HISTORICAL, QUALIFICATION].map(file => fs.readFileSync(path.resolve(options.root, file)));
  const result = exportBibleReprise20261203(options);
  assert.equal(result.status, "PASS");
  assert.deepEqual(result.historicalMissionCounts, { RACCORDE: 67, PARTIEL_MISSION: 1 });
  assert.equal(result.newlyQualifiedTransverseIds.length, 6);
  assert.deepEqual(result.workbookReadback.inventory.sheets.map(sheet => sheet.name), ["Synthèse", "Campagne", "Transverses", "Avenants", "Preuves"]);
  assert.deepEqual(result.workbookReadback.lots.sheets.map(sheet => sheet.name), ["Synthèse", "P0", "P1", "P2", "P3", "Livraisons"]);
  assert(result.workbookReadback.inventory.sheets.every(sheet => sheet.cells > 0 && sheet.formulaCells === 0));
  assert.doesNotThrow(() => exportBibleReprise20261203({ ...options, check: true }));
  [INVENTORY, LOTS, HISTORICAL, QUALIFICATION].forEach((file, index) =>
    assert(fs.readFileSync(path.resolve(options.root, file)).equals(sourcesBefore[index])));
  assert.equal(fs.existsSync(path.resolve(options.root, "production/INVENTAIRE_BIBLE_20261203.xlsx")), false);
  const target = path.resolve(options.root, OUTPUT, "INVENTAIRE_BIBLE_20261203.xlsx");
  fs.appendFileSync(target, "tampered");
  assert.throws(() => exportBibleReprise20261203({ ...options, check: true }), /Artifact differs/);
});

test("un rapport absent, un mauvaischeckout ou unJSONsource modifié bloque l’export avant toute réussite", t => {
  const options = workspace(t);
  assert.throws(() => exportBibleReprise20261203({ ...options, sourceCommit: "c".repeat(40) }), /exact qualified checkout/);
  assert.throws(() => exportBibleReprise20261203({ ...options, sourceAppTree: "c".repeat(40) }), /app tree differs/);
  const report = path.resolve(options.root, QUALIFICATION), bytes = fs.readFileSync(report);
  fs.rmSync(report);
  assert.throws(() => exportBibleReprise20261203(options), /ENOENT/);
  fs.writeFileSync(report, bytes);
  fs.appendFileSync(path.resolve(options.root, INVENTORY), "\n");
  assert.throws(() => exportBibleReprise20261203(options), /Tracked source differs/);
});

test("les sorties ne peuvent écraser production et les builders historiques restent imposés", t => {
  const options = workspace(t);
  assert.throws(() => exportBibleReprise20261203({ ...options, outputDir: "outputs/../production" }), /under outputs/);
  fs.appendFileSync(path.resolve(options.root, "scripts/lib/workbook-ooxml.mjs"), "\n// changed\n");
  assert.throws(() => exportBibleReprise20261203(options), /builder must remain unchanged/);
});
