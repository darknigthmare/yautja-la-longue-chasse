/** Recompute source-reference coverage; effects and appearances never become new model counts. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const directory = root + "production/freeroam-continuation-v263/arsenal-references/";
const before = JSON.parse(await readFile(directory + "audit-before.json", "utf8"));
const interpretation = JSON.parse(await readFile(directory + "non-model-references.json", "utf8"));
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterCustomizationCoverageV249";',
  'export * from "./app/game/hunterOfficialArsenalReferencesV263";',
  'export { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { PRODUCED_ARSENAL } from "./app/game/producedArsenal";',
].join("\n") }, bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent" });
stop();
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const rows = api.hunterCustomizationCoverageV249(), totals = api.hunterCustomizationCoverageTotalsV258();
const references = [...new Map(api.references.map(row => [row.id, row])).values()];
const remaining = references.filter(row => api.hunterCustomizationCoverageTotalsV258([row]).missingArtCount === 1);
assert.equal(remaining.length, totals.missingArtCount);
const remainingIds = new Set(remaining.map(row => row.id));
const recovered = before.remainingReferences.filter(row => !remainingIds.has(row.id));
assert.deepEqual(recovered.map(row => row.id).sort(), api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263.map(row => row.referenceId).sort());
assert.equal(api.PRODUCED_ARSENAL.length, before.modelCount, "no new technical model record");
for (const row of interpretation.records) assert.ok(remainingIds.has(row.referenceId), row.referenceId);
const nonModelIds = new Set(interpretation.records.map(row => row.referenceId));
const columns = ["slot", "referenceCount", "runtimeModuleCount", "modularReferenceCount", "arsenalReferenceCount",
  "accessoryReferenceCount", "tintStudyCount", "materialStudyCount", "referenceOnlyCount", "producedStudyCount", "missingArtCount"];
const csv = [columns.join(","), ...rows.map(row => columns.map(key => row[key]).join(","))].join("\n") + "\n";
await writeFile(root + "docs/customisation-yautja-v249-coverage.csv", csv);
const report = {
  version: 263, checkedAt: new Date().toISOString(),
  baseCommit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  beforeTotals: before.totals, totals, recoveredReferences: recovered,
  modelRecordCountBefore: before.modelCount, modelRecordCountAfter: api.PRODUCED_ARSENAL.length,
  newPhysicalModels: 0, newAssets: 0,
  counterInterpretation: {
    rawMissingReferenceCount: remaining.length, identifiedNonModelReferenceCount: nonModelIds.size,
    remainingUnclassifiedOrPhysicalReferenceCount: remaining.length - nonModelIds.size,
    uniquePhysicalModelCount: null,
    note: "Remaining catalogue references include anatomy, accessories, equipment and effects. Neither the raw count nor the unclassified remainder is a count of unique models or sprites to produce.",
    nonModelReferences: interpretation.records,
    linkedAppearance: interpretation.linkedNonModelAppearance,
  },
  remainingReferences: remaining.map(row => ({ ...row,
    physicalModelRequired: nonModelIds.has(row.id) ? false : null,
    auditClassification: interpretation.records.find(item => item.referenceId === row.id)?.classification ?? "unclassified-or-physical-reference",
  })),
  links: api.hunterOfficialArsenalReferenceLinksV263().map(link => ({
    referenceId: link.referenceId, modelId: link.entry.id, assetId: link.visuals[0].id,
    source: link.sourceLinkV260,
  })),
};
await writeFile(directory + "audit-after.json", JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ totals, recoveredReferences: recovered.length, existingModelRecords: api.PRODUCED_ARSENAL.length,
  newPhysicalModels: 0, newAssets: 0, identifiedNonModelReferences: nonModelIds.size,
  unclassifiedOrPhysicalReferences: remaining.length - nonModelIds.size }, null, 2));
