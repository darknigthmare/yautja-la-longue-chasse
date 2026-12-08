#!/usr/bin/env node
/** Targeted regression and strict type checks for the four restoration tracks. */
import { createHash } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.resolve(root, process.env.YAUTJA_RESTORATION_CHECKS_OUTPUT ?? "production/restoration-20261208/checks");
await mkdir(out, { recursive: true });
const named = [
  "yautja-face-stealth-audio-v267", "yautja-face-restoration", "yautja-vocal-restoration", "scene-audio", "sound-lifecycle", "audio-manifest", "audio-files",
  "predator-leap", "hunt-predator-leap-runtime", "jump-assist", "hunt-jump-assist-runtime", "hunt-held-controls", "control-bindings", "control-bindings-runtime-wiring",
  "vision-materials", "hunt-rites-v77", "field-tools-rites-v111", "carcass-anatomy-v112", "harvest-inventory-v112", "field-stash-v112", "hunt-field-stash-runtime-v112",
  "yautja-face-mixer-v269", "hunter-vision-v269",
  "yautja-effects-lifecycle-v270", "yautja-mask-runtime-v270", "yautja-spatial-vocal-v270",
].map(name => name + ".test.mjs");
const testFiles = [...new Set([...(await readdir(path.join(root, "tests"))).filter(name => /^isles-.*\.test\.(?:mjs|ts)$/.test(name)), ...named])].sort().map(name => "tests/" + name);
const changed = execFileSync("git", ["diff", "--name-only", "724eb64e0c5a7c599b137a4f3057201c80e282df"], { cwd: root, encoding: "utf8" });
const added = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" });
const observedFiles = [...new Set([...testFiles, ...(changed + "\n" + added).split("\n").filter(file => /^(?:app\/|tests\/browser\/).*\.tsx?$/.test(file))])].sort();
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceSha256 = Object.fromEntries(await Promise.all(observedFiles.map(async file => [file, digest(await readFile(path.join(root, file)))])));
const report = { schema: 1, startedAt: new Date().toISOString(), status: "RUNNING", scope: "Targeted restoration regression suites and strict diagnostics of all changed TypeScript files using real dependencies; not the entire repository test suite or a full repository tsc.", steps: [], testFiles, sourceSha256, typeDetails: "typescript-details.json" };
async function run(name, args) {
  const command = [process.execPath, ...args];
  const started = Date.now();
  let output = "";
  const child = spawn(command[0], command.slice(1), { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", bytes => output += bytes);
  child.stderr.on("data", bytes => output += bytes);
  const exitCode = await new Promise((resolve, reject) => { child.once("error", reject); child.once("close", resolve); });
  const log = name + ".txt";
  await writeFile(path.join(out, log), output);
  const counts = Object.fromEntries([...output.matchAll(/^# (tests|suites|pass|fail|cancelled|skipped|todo) (\d+)$/gm)].map(([, key, value]) => [key, Number(value)]));
  const step = { name, command, status: exitCode === 0 ? "PASS" : "FAIL", exitCode, durationMs: Date.now() - started, log,
    logSha256: createHash("sha256").update(output).digest("hex"), ...(Object.keys(counts).length ? { counts } : {}) };
  report.steps.push(step); console.log(JSON.stringify(step));
  return exitCode === 0;
}
try {
  let tests;
  if (process.argv.includes("--reuse-node-pass")) {
    // A type-only browser-fixture repair does not require rerunning unrelated Node rules.
    // Reuse is allowed only with identical production files, Node tests and test selection.
    const previous = JSON.parse(await readFile(path.join(out, "verification.json"), "utf8"));
    const nodeStep = previous.steps?.find(step => step.name === "node-tests");
    const scope = Object.keys(sourceSha256).filter(file => !file.startsWith("tests/browser/"));
    const previousScope = Object.keys(previous.sourceSha256 ?? {}).filter(file => !file.startsWith("tests/browser/"));
    if (nodeStep?.status !== "PASS" || JSON.stringify(previous.testFiles) !== JSON.stringify(testFiles) ||
        JSON.stringify(previousScope) !== JSON.stringify(scope) || scope.some(file => previous.sourceSha256[file] !== sourceSha256[file]) ||
        digest(await readFile(path.join(out, nodeStep.log))) !== nodeStep.logSha256) throw Error("Node regression proof cannot be reused: run the full check again.");
    report.steps.push({ ...nodeStep, reused: true, originallyStartedAt: previous.startedAt,
      reuseReason: "Only the browser fixture type shape changed; all production and Node-test source hashes and the test selection are identical." });
    tests = true; console.log("Reused verified Node PASS with unchanged production and test sources.");
  } else tests = await run("node-tests", ["--experimental-strip-types", "--test", "--test-concurrency=1", "--test-reporter=tap", ...testFiles]);
  const types = await run("typescript", ["--max-old-space-size=4096", "scripts/check-restoration-types-20261208.mjs"]);
  report.status = tests && types ? "PASS" : "FAIL";
} catch (error) { report.status = "FAIL"; report.failure = String(error.stack ?? error); }
report.changedDuringCheck = [];
for (const [file, expected] of Object.entries(sourceSha256)) if (digest(await readFile(path.join(root, file))) !== expected) report.changedDuringCheck.push(file);
if (report.changedDuringCheck.length) report.status = "FAIL";
report.finishedAt = new Date().toISOString();
await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.status);
if (report.status !== "PASS") process.exitCode = 1;
