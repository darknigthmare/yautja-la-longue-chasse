#!/usr/bin/env node
/** Strict changed-file check, isolating the large GameClient import graph. */
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const fileHash = file => existsSync(path.join(root, file)) ? hash(readFileSync(path.join(root, file))) : null;
const changedTargets = (targets, hashes) => targets.filter(file => fileHash(file) !== hashes[file]);
const writeJson = (file, value) => {
  const temporary = `${file}.tmp`;
  writeFileSync(temporary, JSON.stringify(value, null, 2) + "\n");
  renameSync(temporary, file);
};
const scope = "Strict syntactic and semantic diagnostics of every changed app/browser-fixture TypeScript file, resolving real dependencies in sequential workers. Not a full repository tsc or production build.";

async function worker(manifestPath, id) {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const batch = manifest.workers.find(entry => entry.id === id);
  if (!batch) throw Error("Unknown TypeScript worker " + id);
  const reportPath = path.join(path.dirname(manifestPath), `typescript-worker-${id}.json`);
  const report = { status: "RUNNING", id, base: manifest.base, targets: batch.targets,
    sourceSha256: Object.fromEntries(batch.targets.map(file => [file, manifest.sourceSha256[file]])),
    checkedTargets: [], changedDuringCheck: [], diagnostics: [], sourceFiles: 0, sourceFileNames: [], memory: [] };
  const checkpoint = () => {
    report.changedDuringCheck = [...new Set([...report.changedDuringCheck,
      ...changedTargets(batch.targets, manifest.sourceSha256)])];
    writeJson(reportPath, report);
  };
  const memory = stage => {
    const sample = { stage, seconds: process.uptime(), ...process.memoryUsage() };
    report.memory.push(sample);
    console.log(JSON.stringify({ kind: "typescript-memory", worker: id, ...sample }));
  };
  checkpoint();
  try {
    // Load the compiler only in each worker. The parent never retains a Program.
    const { default: ts } = await import("typescript");
    report.typescript = ts.version;
    const diagnostic = d => ({ code: d.code, file: d.file ? path.relative(root, d.file.fileName) : null,
      line: d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : null,
      message: ts.flattenDiagnosticMessageText(d.messageText, "\n") });
    const configPath = path.join(root, "tsconfig.json"), config = ts.readConfigFile(configPath, ts.sys.readFile);
    if (config.error) {
      report.diagnostics.push(diagnostic(config.error));
      throw Error("Cannot read the TypeScript configuration.");
    }
    const parsed = ts.parseJsonConfigFileContent({ ...config.config,
      files: [...batch.targets, "node_modules/next/types/global.d.ts"], include: [], exclude: [],
      compilerOptions: { ...config.config.compilerOptions, incremental: false, plugins: [], allowJs: false,
        types: ["node", "react", "react-dom"], typeRoots: [path.join(root, "node_modules/@types")] },
    }, ts.sys, root, undefined, configPath);
    report.strict = parsed.options.strict;
    report.diagnostics.push(...parsed.errors.map(diagnostic));
    if (parsed.options.strict !== true) throw Error("The hunt feedback check requires strict TypeScript options.");
    memory("beforeCreateProgram"); checkpoint();
    const program = ts.createProgram(parsed.fileNames, parsed.options);
    memory("afterCreateProgram");
    report.sourceFileNames = program.getSourceFiles().map(file => path.relative(root, file.fileName)).sort();
    report.sourceFiles = report.sourceFileNames.length;
    report.diagnostics.push(...program.getOptionsDiagnostics().map(diagnostic));
    checkpoint();
    for (const target of batch.targets) {
      const file = program.getSourceFile(path.join(root, target));
      if (!file) throw Error("Missing target " + target);
      report.diagnostics.push(...program.getSyntacticDiagnostics(file).map(diagnostic),
        ...program.getSemanticDiagnostics(file).map(diagnostic));
      report.checkedTargets.push(target);
      console.log("Checked " + target);
      // Retain every completed target's diagnostics if a later target exhausts memory.
      checkpoint();
    }
    memory("afterDiagnostics");
    report.status = report.diagnostics.length || report.changedDuringCheck.length ? "FAIL" : "PASS";
  } catch (error) {
    report.status = "FAIL";
    report.error = error instanceof Error ? error.message : String(error);
    console.error(`TypeScript worker ${id}: ${report.error}`);
  }
  checkpoint();
  if (report.changedDuringCheck.length && report.status === "PASS") {
    report.status = "FAIL"; checkpoint();
  }
  if (report.status !== "PASS") process.exitCode = 1;
}

function main() {
  const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8" });
  const baseRef = process.env.YAUTJA_FEEDBACK_BASE_REF ?? "0c41709e384a198e4083f3bf564b17630d9d6bcc";
  const base = git(["rev-parse", "--verify", "--end-of-options", `${baseRef}^{commit}`]).trim();
  const changed = git(["diff", "--name-only", "--diff-filter=ACMRT", "-z", base, "--", "app", "tests/browser"]);
  const added = git(["ls-files", "--others", "--exclude-standard", "-z", "--", "app", "tests/browser"]);
  const targets = [...new Set((changed + added).split("\0")
    .filter(file => /^(?:app\/|tests\/browser\/).*\.tsx?$/.test(file)))].sort();
  if (!targets.length) throw Error("No hunt feedback TypeScript files found against " + baseRef);
  const sourceSha256 = Object.fromEntries(targets.map(file => [file, fileHash(file)]));
  const client = "app/game/GameClient.tsx", otherTargets = targets.filter(file => file !== client);
  const workers = [...(targets.includes(client) ? [{ id: "gameclient", targets: [client] }] : []),
    ...(otherTargets.length ? [{ id: "remaining", targets: otherTargets }] : [])];
  const out = path.resolve(root, process.env.YAUTJA_FEEDBACK_CHECKS_OUTPUT ?? "production/hunt-feedback-v270/checks");
  mkdirSync(out, { recursive: true });
  const manifestPath = path.join(out, "typescript-targets.json");
  const manifest = { baseRef, base, head: git(["rev-parse", "HEAD"]).trim(), targets, sourceSha256, workers };
  writeJson(manifestPath, manifest);
  const result = { status: "RUNNING", strict: true, baseRef, base, targets, sourceSha256,
    changedDuringCheck: [], checkedTargets: [], uncheckedTargets: [...targets], sourceFiles: 0,
    diagnostics: [], workers: [], scope };
  const resultPath = path.join(out, "typescript-details.json"), sourceFiles = new Set();
  writeJson(resultPath, result);
  for (const batch of workers) {
    console.log(`Starting TypeScript worker ${batch.id}: ${batch.targets.length} target(s), base ${base}`);
    const reportPath = path.join(out, `typescript-worker-${batch.id}.json`);
    // Invalidate a prior run before spawning, including when a worker cannot start.
    writeJson(reportPath, { status: "NOT_STARTED", id: batch.id, targets: batch.targets });
    const child = spawnSync(process.execPath,
      [...process.execArgv, fileURLToPath(import.meta.url), "--worker", manifestPath, batch.id],
      { cwd: root, env: process.env, stdio: "inherit" });
    const report = JSON.parse(readFileSync(reportPath, "utf8"));
    for (const file of report.sourceFileNames ?? []) sourceFiles.add(file);
    const summary = { ...report };
    delete summary.sourceFileNames;
    summary.exitCode = child.status; summary.signal = child.signal;
    if (child.error) summary.error = child.error.message;
    if (child.status !== 0 || child.signal || child.error || report.status !== "PASS") summary.status = "FAIL";
    result.workers.push(summary);
    result.diagnostics.push(...(report.diagnostics ?? []));
    result.checkedTargets.push(...(report.checkedTargets ?? []));
    result.changedDuringCheck = [...new Set([...result.changedDuringCheck,
      ...(report.changedDuringCheck ?? []), ...changedTargets(targets, sourceSha256)])];
    result.uncheckedTargets = targets.filter(file => !result.checkedTargets.includes(file));
    result.sourceFiles = sourceFiles.size;
    if (report.typescript) result.typescript = report.typescript;
    writeJson(resultPath, result);
  }
  result.changedDuringCheck = [...new Set([...result.changedDuringCheck, ...changedTargets(targets, sourceSha256)])];
  result.status = result.diagnostics.length || result.changedDuringCheck.length || result.uncheckedTargets.length ||
    result.workers.some(report => report.status !== "PASS") ? "FAIL" : "PASS";
  result.sourceFilesComplete = result.workers.every(report => report.memory?.some(sample => sample.stage === "afterCreateProgram"));
  writeJson(resultPath, result);
  console.log(JSON.stringify({ status: result.status, checkedFiles: result.checkedTargets.length,
    sourceFiles: result.sourceFiles, diagnostics: result.diagnostics, changedDuringCheck: result.changedDuringCheck,
    uncheckedTargets: result.uncheckedTargets,
    workers: result.workers.map(report => ({ id: report.id, status: report.status, exitCode: report.exitCode, signal: report.signal })) }, null, 2));
  if (result.status !== "PASS") process.exitCode = 1;
}

if (process.argv[2] === "--worker") await worker(process.argv[3], process.argv[4]);
else main();
