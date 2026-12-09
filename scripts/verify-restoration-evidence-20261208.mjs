#!/usr/bin/env node
/** Check that the reviewed bundles still describe the submitted working tree. */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const definitions = [
  ["face", "production/facial-performance-20261208/review/verification.json"],
  ["leap", "production/restoration-20261208/leap-review/verification.json"],
  ["vision", "production/restoration-20261208/vision/verification.json"],
  ["hunt", "production/restoration-20261208/hunt/verification.json"],
  ["isles", "production/restoration-20261208/isles/verification.json"],
];
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const failures = [], reviews = [];
for (const [name, file] of definitions) {
  try {
    const bytes = await readFile(path.join(root, file)), report = JSON.parse(bytes);
    const sources = report.sourceHashes ?? report.sourceSha256 ?? {};
    const mismatches = [];
    for (const [source, expected] of Object.entries(sources)) {
      const location = path.resolve(root, source);
      if (!location.startsWith(root)) { mismatches.push({ source, reason: "outside project" }); continue; }
      try {
        if (digest(await readFile(location)) !== expected) mismatches.push({ source, reason: "changed since review" });
      } catch { mismatches.push({ source, reason: "missing" }); }
    }
    const passed = String(report.status).toLowerCase() === "pass";
    const hasBundle = /^[a-f0-9]{64}$/.test(report.bundleSha256 ?? "");
    const checks = (report.checks ?? report.results ?? []).length;
    const current = passed && hasBundle && Object.keys(sources).length > 0 && mismatches.length === 0;
    reviews.push({ name, file, reportSha256: digest(bytes), status: report.status,
      bundleSha256: report.bundleSha256 ?? null, checks, sourceCount: Object.keys(sources).length, current, mismatches });
    if (!current) failures.push(`${name}: ${!passed ? "failed review" : !hasBundle ? "missing executed bundle hash" : mismatches.length ? "source mismatch" : "missing sources"}`);
  } catch (error) { failures.push(`${name}: ${error.message}`); }
}
let regression = null;
try {
  const directory = path.join(root, "production/restoration-20261208/checks");
  const suite = JSON.parse(await readFile(path.join(directory, "verification.json"), "utf8"));
  const types = JSON.parse(await readFile(path.join(directory, "typescript-details.json"), "utf8"));
  const mismatches = [];
  for (const [source, expected] of Object.entries(types.sourceSha256 ?? {})) {
    if (digest(await readFile(path.join(root, source))) !== expected) mismatches.push(source);
  }
  for (const [source, expected] of Object.entries(suite.sourceSha256 ?? {})) {
    if (digest(await readFile(path.join(root, source))) !== expected && !mismatches.includes(source)) mismatches.push(source);
  }
  for (const step of suite.steps ?? []) {
    if (step.status !== "PASS" || digest(await readFile(path.join(directory, step.log))) !== step.logSha256) failures.push(`regression: ${step.name} failed or log changed`);
  }
  const current = suite.status === "PASS" && types.status === "PASS" && types.strict === true && mismatches.length === 0;
  regression = { status: suite.status, current, tests: suite.steps?.find(step => step.name === "node-tests")?.counts ?? null,
    strict: types.strict, checkedTypeScriptFiles: types.targets?.length ?? 0, mismatches };
  if (!current) failures.push("regression: incomplete checks or changed TypeScript sources");
} catch (error) { failures.push(`regression: ${error.message}`); }
const report = {
  schema: 1, checkedAt: new Date().toISOString(), status: failures.length ? "FAIL" : "PASS", reviews, regression, failures,
  scope: "Verifies five recorded browser reviews, strict changed-file diagnostics and regression logs against current source bytes; does not execute scenarios, certify art, or benchmark hardware.",
};
await writeFile(path.join(root, "production/restoration-20261208/evidence-consistency.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, reviews: reviews.map(({ name, checks, sourceCount, current }) => ({ name, checks, sourceCount, current })), regression, failures }, null, 2));
if (failures.length) process.exitCode = 1;
