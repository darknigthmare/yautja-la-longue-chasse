#!/usr/bin/env node
/** Match the four executed browser bundles and regression logs to submitted bytes. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.join(root, "production/continuity-20261208-v269");
const definitions = [
  ["face", "production/facial-performance-20261208-v269/review/verification.json"],
  ["hunter-vision", "production/continuity-20261208-v269/hunter-vision/verification.json"],
  ["hunt", "production/continuity-20261208-v269/hunt/verification.json"],
  ["isles-multiclient", "production/restoration-v269-20261208/isles-multiclient/report.json"],
];
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const failures = [], reviews = [];
async function checkSources(sources) {
  const mismatches = [];
  for (const [source, expected] of Object.entries(sources)) {
    const file = path.resolve(root, source);
    if (!file.startsWith(root)) { mismatches.push({ source, reason: "outside project" }); continue; }
    try { if (digest(await readFile(file)) !== expected) mismatches.push({ source, reason: "changed since execution" }); }
    catch { mismatches.push({ source, reason: "missing" }); }
  }
  return mismatches;
}
for (const [name, file] of definitions) {
  try {
    const bytes = await readFile(path.join(root, file)), report = JSON.parse(bytes);
    const sources = report.sourceHashes ?? report.sourceSha256 ?? {};
    const mismatches = await checkSources(sources);
    const captures = [];
    for (const capture of report.captures ?? []) {
      if (typeof capture !== "object" || !capture.sha256) continue;
      const actual = digest(await readFile(path.join(root, path.dirname(file), capture.file)));
      captures.push({ file: capture.file, current: actual === capture.sha256 });
      if (actual !== capture.sha256) mismatches.push({ source: capture.file, reason: "capture changed" });
    }
    const errors = [...(report.errors ?? []), ...(report.browserErrors ?? []), ...(report.warnings ?? [])];
    const passed = String(report.status).toLowerCase() === "pass";
    const current = passed && /^[a-f0-9]{64}$/.test(report.bundleSha256 ?? "") &&
      Object.keys(sources).length > 0 && mismatches.length === 0 && errors.length === 0;
    reviews.push({ name, file, reportSha256: digest(bytes), status: report.status, failure: report.failure ?? null, current,
      bundleSha256: report.bundleSha256, checks: (report.checks ?? []).length,
      sourceCount: Object.keys(sources).length, captures, mismatches, errors });
    if (!current) failures.push(`${name}: failed, incomplete or stale browser proof`);
  } catch (error) { failures.push(`${name}: ${error.message}`); }
}
let regression = null;
try {
  const directory = path.join(out, "checks");
  const suite = JSON.parse(await readFile(path.join(directory, "verification.json"), "utf8"));
  const types = JSON.parse(await readFile(path.join(directory, "typescript-details.json"), "utf8"));
  const mismatches = await checkSources({ ...suite.sourceSha256, ...types.sourceSha256 });
  for (const step of suite.steps ?? []) {
    assert.equal(step.status, "PASS", step.name);
    assert.equal(digest(await readFile(path.join(directory, step.log))), step.logSha256, step.name + " log hash");
  }
  const tests = suite.steps?.find(step => step.name === "node-tests")?.counts;
  const current = suite.status === "PASS" && types.status === "PASS" && types.strict === true &&
    mismatches.length === 0 && tests?.tests > 0 && tests.fail === 0 && tests.skipped === 0;
  regression = { status: suite.status, current, tests, strict: types.strict,
    checkedTypeScriptFiles: types.targets?.length ?? 0, mismatches };
  if (!current) failures.push("regression: failed, incomplete or stale proof");
} catch (error) { failures.push(`regression: ${error.message}`); }
let buildConfiguration = null;
try {
  const directory = path.join(out, "build-checks");
  const check = JSON.parse(await readFile(path.join(directory, "verification.json"), "utf8"));
  const mismatches = await checkSources(check.sourceSha256);
  const logCurrent = digest(await readFile(path.join(directory, "pipeline-tests.txt"))) === check.pipelineLogSha256;
  const current = check.status === "PASS" && mismatches.length === 0 && logCurrent &&
    check.tests?.tests > 0 && check.tests.fail === 0 && check.tests.skipped === 0 &&
    check.config?.webpackMemoryOptimizations === true && check.config.ignoreBuildErrors === false;
  buildConfiguration = { status: check.status, current, tests: check.tests, node: check.node,
    next: check.next, mismatches, logCurrent, fullProductionBuild: false };
  if (!current) failures.push("build configuration: failed, incomplete or stale proof");
} catch (error) { failures.push(`build configuration: ${error.message}`); }
const report = { schema: 1, checkedAt: new Date().toISOString(), status: failures.length ? "FAIL" : "PASS",
  reviews, regression, buildConfiguration, failures,
  baseline: { localCommit: "f68b3ece5b08391ee5848ba736ff91d36f655179", publishedCommit: "a93b618717f3039a0cb73bacf88de54aff0236dd",
    sharedTree: "f5fe4633997087736ca887bdbc7a944ab6cbccab", scope: "Historical V267/V268 proofs remain separate; not counted as current V269 browser passes." },
  scope: "Verifies executed bundles, consumed source bytes, available capture hashes and strict regression logs. Does not certify film fidelity or target-device performance.",
};
await writeFile(path.join(out, "evidence-consistency.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, reviews: reviews.map(({ name, checks, sourceCount, current }) => ({ name, checks, sourceCount, current })), regression, buildConfiguration, failures }, null, 2));
if (failures.length) process.exitCode = 1;
