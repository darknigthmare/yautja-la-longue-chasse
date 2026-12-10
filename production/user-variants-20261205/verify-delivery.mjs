/** Consolidate the completed local delivery; never publishes or changes runtime data. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const prefix = "production/user-variants-20261205/";
const read = path => JSON.parse(readFileSync(resolve(root, path), "utf8"));
const sha = path => createHash("sha256").update(readFileSync(resolve(root, path))).digest("hex");
const objectSha = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const cataloguePath = "app/game/data/userHunterVariants.json";
const arsenalPath = "app/game/data/producedArsenal.json";
const catalogue = read(cataloguePath);
const arsenalData = read(arsenalPath);
const inventory = read(prefix + "reference-inventory.json");
const build = read(prefix + "verification.json");
const browser = read(prefix + "browser-delivery-final/verification.json");
const runtime = read(prefix + "final-runtime-delivery/unit-tests.json");
const code = read(prefix + "final-runtime-delivery/code-verification.json");
const arsenal = read(prefix + "final-arsenal-mounted/report.json");
const preservation = read(prefix + "base-lot15-preservation.json");
const cannons = read(prefix + "final-weapon-browser-delivery/verification.json");
const visual = read(prefix + "final-weapon-browser-delivery/visual-review.json");

assert.equal(browser.status, "PASS");
assert.equal(browser.results.length, 9);
assert.ok(browser.results.every(result => result.status === "PASS"));
assert.equal(browser.comparisons.length, 108);
assert.deepEqual(browser.errors, []);
assert.deepEqual(browser.missingAssets, []);
assert.equal(browser.catalogueSha256, objectSha(catalogue));
assert.ok(runtime.passed);
assert.equal(runtime.totals.pass, 131);
assert.equal(runtime.totals.fail, 0);
assert.deepEqual(runtime.changedInputs, []);
assert.ok(code.passed && code.typescript.diagnosticCount === 0 && code.eslint.passed);
assert.ok(arsenal.passed && arsenal.testResult.pass === 19);
assert.equal(arsenal.generatorResult.verifiedPngFiles, 111);
assert.ok(preservation.allHistoricalDefinitionsPreserved);
assert.equal(preservation.preservation.entries.historical, 43);
assert.equal(preservation.preservation.assets.historical, 62);
assert.equal(cannons.status, "PASS");
assert.equal(cannons.renderCases, 10);
assert.equal(cannons.captureCount, 20);
assert.equal(cannons.catalogueSha256, objectSha(catalogue));
assert.equal(cannons.arsenalSha256, objectSha(arsenalData));
assert.equal(build.variants.length, 29);
assert.ok(build.variants.every(variant => variant.bodyReconstructionMaxRGBAError === 0));
assert.equal(catalogue.parts.length, 837);
assert.equal(build.weapons, 49);

for (const [path, hash] of Object.entries(runtime.inputSha256)) {
  assert.equal(sha(path), hash, `Runtime input changed: ${path}`);
}
for (const [path, hash] of Object.entries(code.inputCodeSha256)) {
  assert.equal(sha(path), hash, `Static verification input changed: ${path}`);
}
for (const [path, value] of Object.entries(arsenal.verifiedWorkingTreeFiles)) {
  assert.equal(sha(path), value.sha256, `Arsenal input changed: ${path}`);
}

const report = {
  schemaVersion: 2,
  createdAt: new Date().toISOString(),
  integrationStatus: "verified-locally",
  artStatus: "generated-unvalidated",
  canonicalFidelity: "not-certified-1-to-1",
  baseCommit: preservation.base,
  branch: "feat/user-reference-variants-20261205-final",
  counts: {
    references: inventory.references.length,
    variants: catalogue.variants.length,
    anatomicalParts: build.bodyParts,
    equipmentParts: build.gearParts,
    modularCharacterParts: catalogue.parts.length,
    associatedWeapons: build.weapons,
    totalArsenalEntries: arsenalData.entries.length,
    totalArsenalAssets: arsenalData.assets.length,
  },
  manifestSha256: { [cataloguePath]: sha(cataloguePath), [arsenalPath]: sha(arsenalPath) },
  checks: {
    bodyReconstruction: { variants: 29, maxRGBAError: 0, report: prefix + "verification.json" },
    runtimeTests: { ...runtime.totals, files: runtime.files.length,
      report: prefix + "final-runtime-delivery/unit-tests.json" },
    staticCode: { typescriptDiagnostics: code.typescript.diagnosticCount,
      typescriptSources: code.typescript.sourceCount, eslintExitCode: code.eslint.exitCode,
      includesGameClient: code.sourceRoots.includes("app/game/GameClient.tsx"),
      report: prefix + "final-runtime-delivery/code-verification.json" },
    arsenal: { ...arsenal.testResult, officialGeneratorCheck: true, verifiedNativePngFiles: 111,
      report: prefix + "final-arsenal-mounted/report.json" },
    preservation: { historicalEntries: 43, historicalAssets: 62, unchanged: true,
      report: prefix + "base-lot15-preservation.json" },
    browser: { status: browser.status, version: browser.browser, variants: browser.variants.length,
      completeImages: browser.completeImages.length, parts: browser.parts,
      poseVariantCount: new Set(browser.comparisons.map(item => item.variant)).size,
      poseAndDirectionCombinations: browser.comparisons.length, scenarios: browser.results.length,
      errors: 0, missingAssets: 0, report: prefix + "browser-delivery-final/verification.json" },
    equippedCannons: { status: cannons.status, cases: cannons.renderCases, captures: cannons.captureCount,
      report: prefix + "final-weapon-browser-delivery/verification.json",
      visualReview: prefix + "final-weapon-browser-delivery/visual-review.json",
      visualReviewRecorded: !!visual },
  },
  verifiedReportInputsStillMatch: true,
  publication: {
    status: "authorized-for-publication",
    repository: "darknigthmare/yautja-la-longue-chasse",
    visibility: "public",
    proposedBaseBranch: "feat/customisation-arsenal-lot08",
    proposedPullRequest: "draft",
    proposedDescription: prefix + "proposed-pull-request.md",
    authorizationDate: "2026-12-05",
    reason: "The user explicitly approved publication of this verified lot, including original references, generated images, native parts, code and reports, to the public repository with a separate draft pull request. The earlier automatic approval rejection is resolved by this authorization.",
  },
  limitations: [
    "Generated artwork has not received per-variant human artistic validation; technical checks do not certify 1:1 fidelity.",
    "Shared frontal 2D rig; unseen details reconstructed and some sub-details grouped with their support.",
    "Browser fixtures use production components and actual save serialization; they are not a complete campaign playthrough.",
    "Targeted TypeScript/ESLint verification, including GameClient and its dependency graph; no full Next production build or deployment is claimed.",
  ],
};
const destination = prefix + "final-delivery-verification.json";
writeFileSync(resolve(root, destination), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ destination, status: report.integrationStatus,
  counts: report.counts, publication: report.publication.status }));
