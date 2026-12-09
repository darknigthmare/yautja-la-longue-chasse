import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, "../../..");
const sourceRoots = [
  "app/game/GameClient.tsx",
  "app/game/producedArsenal.ts",
  "app/game/HunterRigPreview.tsx",
  "app/game/userHunterVariants.ts",
  "app/game/HomeworldModularHunter.tsx",
  "app/game/HomeworldHub.tsx",
  "app/game/HomeworldPassageV67.tsx",
  "app/game/HomeworldRegionV68.tsx",
  "app/game/HuntCanvas.tsx",
  "app/game/UserHunterVariantEditor.tsx",
  "tests/browser/user-hunter-variants.fixture.tsx",
];
const declarationRoots = [
  "node_modules/next/index.d.ts",
  "node_modules/next/types/global.d.ts",
  "node_modules/next/image-types/global.d.ts",
];
const lintTargets = [...sourceRoots,
  "scripts/qa-user-hunter-variants.mjs",
  "tests/user-hunter-variants.test.mjs",
  "tests/user-hunter-mask-runtime.test.mjs",
  "tests/produced-bow-nocking-lot16.test.mjs",
  "tests/homeworld-player-equipment-raccords-20261120.test.mjs",
  "tests/produced-arsenal-aim.test.mjs",
  "tests/produced-arsenal-hunt-runtime.test.mjs",
  "tests/produced-arsenal-render.test.mjs",
  "tests/hunter-caster-colors-lot14.test.mjs",
  "tests/hunter-preview-framing-lot15.test.mjs",
  "production/user-variants-20261205/continuation-lot16/verify-code.mjs",
];
const sha256 = content => createHash("sha256").update(content).digest("hex");
const snapshot = paths => Object.fromEntries(paths.map(path => [path, sha256(readFileSync(resolve(root, path)))]));
const codeFiles = [...new Set([...lintTargets, "tsconfig.json", "package-lock.json"])];
mkdirSync(directory, { recursive: true });
// Let the TypeScript process release its complete dependency graph before
// ESLint starts, so verification does not retain both parsers in memory.
if (process.argv[2] === "--typescript") {
  const configPath = resolve(root, "tsconfig.json");
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
  const program = ts.createProgram([...sourceRoots, ...declarationRoots].map(path => resolve(root, path)), {
    ...parsed.options, incremental: false, noEmit: true,
  });
  const diagnostics = [...(config.error ? [config.error] : []), ...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
  const sourceFiles = program.getSourceFiles();
  const checkedSourceSha256 = Object.fromEntries(sourceFiles.map(file => [relative(root, file.fileName), sha256(file.text)]));
  const tsLog = [
    `TypeScript ${ts.version}; Node ${process.version}`,
    `Entry points: ${sourceRoots.length}; declaration roots: ${declarationRoots.length}; checked source files: ${sourceFiles.length}`,
    `Diagnostics: ${diagnostics.length}`,
    ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCanonicalFileName: path => path,
      getCurrentDirectory: () => root,
      getNewLine: () => "\n",
    }),
  ].join("\n");
  writeFileSync(resolve(directory, "typescript.log"), tsLog + "\n");
  writeFileSync(resolve(directory, "typescript-sources.json"), JSON.stringify(checkedSourceSha256, null, 2) + "\n");
  const changedSources = sourceFiles.filter(file => sha256(ts.sys.readFile(file.fileName)) !== sha256(file.text))
    .map(file => relative(root, file.fileName));
  console.log(JSON.stringify({ rootCount: sourceRoots.length + declarationRoots.length, sourceCount: sourceFiles.length,
    diagnosticCount: diagnostics.length, passed: diagnostics.length === 0 && changedSources.length === 0,
    log: "typescript.log", sourceSnapshot: "typescript-sources.json", changedSources }));
  process.exit(diagnostics.length === 0 && changedSources.length === 0 ? 0 : 1);
}
const report = {
  startedAt: new Date().toISOString(),
  gitHead: process.env.USER_VARIANTS_GIT_HEAD ?? null,
  worktreeEdits: true,
  commitScope: "Input hashes identify the continuation after LOT16 integration, native mask controls, recoverable image loading and ref11 instep armor additions.",
  nodeVersion: process.version,
  typescriptVersion: ts.version,
  scope: "Selected runtime/editor/browser-fixture entry points and their complete TypeScript dependency graph; selected ESLint targets. This is not a full-project build or an artistic review.",
  sourceRoots, declarationRoots, lintTargets,
  inputCodeSha256: snapshot(codeFiles),
};
const typecheck = spawnSync(process.execPath, ["--max-old-space-size=6144", fileURLToPath(import.meta.url), "--typescript"], {
  cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
});
report.typescript = typecheck.stdout?.trim() ? JSON.parse(typecheck.stdout) : { passed: false };
report.typescript.exitCode = typecheck.status;
report.typescript.signal = typecheck.signal;
if (typecheck.stderr || typecheck.error || typecheck.status !== 0) writeFileSync(resolve(directory, "typescript-process.log"), `Exit: ${typecheck.status}; signal: ${typecheck.signal}\n` + (typecheck.stderr ?? "") + String(typecheck.error ?? ""));
// Release ESLint's ASTs between pairs of the large historical game modules.
// Every selected file is still checked; only peak memory is reduced.
const lintBatches = [], lintLogs = [];
for (let index = 0; index < lintTargets.length; index += 2) {
  const targets = lintTargets.slice(index, index + 2);
  const lint = spawnSync(process.execPath, ["node_modules/eslint/bin/eslint.js", ...targets], {
    cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
  });
  lintBatches.push({ targets, exitCode: lint.status, signal: lint.signal });
  lintLogs.push([
    `Command: node node_modules/eslint/bin/eslint.js ${targets.join(" ")}`,
    `Exit code: ${lint.status}; signal: ${lint.signal}`,
    lint.stdout ?? "", lint.stderr ?? "", lint.error ? String(lint.error) : "",
  ].join("\n"));
}
writeFileSync(resolve(directory, "eslint.log"), lintLogs.join("\n\n") + "\n");
report.eslint = { passed: lintBatches.every(batch => batch.exitCode === 0), batches: lintBatches, log: "eslint.log" };
const codeAfter = snapshot(codeFiles);
report.codeFilesChangedDuringCheck = codeFiles.filter(path => report.inputCodeSha256[path] !== codeAfter[path]);
const sourceSnapshotPath = resolve(directory, "typescript-sources.json");
const checkedSourceSha256 = existsSync(sourceSnapshotPath) ? JSON.parse(readFileSync(sourceSnapshotPath, "utf8")) : {};
report.checkedSourcesChangedDuringCheck = Object.entries(checkedSourceSha256)
  .filter(([path, hash]) => sha256(ts.sys.readFile(resolve(root, path))) !== hash).map(([path]) => path);
report.finishedAt = new Date().toISOString();
report.passed = report.typescript.passed && report.eslint.passed && report.codeFilesChangedDuringCheck.length === 0
  && report.checkedSourcesChangedDuringCheck.length === 0;
writeFileSync(resolve(directory, "code-verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ passed: report.passed, typescript: report.typescript, eslint: report.eslint,
  codeFilesChangedDuringCheck: report.codeFilesChangedDuringCheck,
  checkedSourcesChangedDuringCheck: report.checkedSourcesChangedDuringCheck,
  report: relative(root, resolve(directory, "code-verification.json")) }, null, 2));
process.exitCode = report.passed ? 0 : 1;
