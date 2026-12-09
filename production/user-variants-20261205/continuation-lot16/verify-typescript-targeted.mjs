/** Verify edited entry points against real imports while distinguishing dependency syntax from semantic scope. */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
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
const sha256 = content => createHash("sha256").update(content).digest("hex");
const reportPath = resolve(directory, "targeted-typescript.json");
const sourceSnapshotPath = resolve(directory, "targeted-typescript-sources.json");
const inputPaths = [...sourceRoots, ...declarationRoots, "tsconfig.json", "package-lock.json",
  relative(root, fileURLToPath(import.meta.url))];
const report = {
  schemaVersion: 1,
  startedAt: new Date().toISOString(),
  status: "running",
  passed: false,
  nodeVersion: process.version,
  typescriptVersion: ts.version,
  sourceRoots,
  declarationRoots,
  inputSha256: Object.fromEntries(inputPaths.map(path => [path, sha256(readFileSync(resolve(root, path)))])),
  scope: {
    graph: "Real TypeScript compiler program rooted at the same eleven production/editor/browser-fixture files and three Next declaration entry points as verify-code.mjs. Default compiler host, real imported sources and JSON; no synthetic stubs or replacement modules.",
    configuration: "Project compiler options, with incremental disabled and noEmit enabled.",
    syntax: "Every source loaded into the real program, including dependencies and declarations.",
    semantics: "Only the eleven explicitly listed source roots, checked with program.getSemanticDiagnostics(sourceFile), using their real imported declarations and inferred types.",
    globalsAndOptions: "Program-wide options and global diagnostics are checked.",
  },
  limitations: [
    "This is targeted semantic verification, not semantic checking of every dependency function body in the loaded graph.",
    "Project skipLibCheck remains enabled; imported declaration libraries are not separately semantically certified.",
    "The previous full dependency-body check was killed by the environment memory limit. This separate result does not convert that incomplete full check into a successful one.",
    "No emitted build, production deployment, complete campaign playthrough or artistic 1:1 validation is implied.",
  ],
};
const saveReport = () => writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
saveReport();
const configuration = ts.readConfigFile(resolve(root, "tsconfig.json"), ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(configuration.config ?? {}, ts.sys, root);
const program = ts.createProgram([...sourceRoots, ...declarationRoots].map(path => resolve(root, path)), {
  ...parsed.options, incremental: false, noEmit: true,
});
const sources = program.getSourceFiles();
const sourceHashes = Object.fromEntries(sources.map(source => [relative(root, source.fileName), sha256(source.text)]));
writeFileSync(sourceSnapshotPath, JSON.stringify(sourceHashes, null, 2) + "\n");
report.loadedSourceCount = sources.length;
report.loadedProjectSourceCount = sources.filter(source => !source.fileName.includes("/node_modules/")).length;
report.sourceSnapshot = relative(directory, sourceSnapshotPath);
report.compilerOptions = { ...parsed.options, incremental: false, noEmit: true };
const describe = diagnostic => ({
  code: diagnostic.code,
  category: ts.DiagnosticCategory[diagnostic.category],
  message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
  ...(diagnostic.file ? {
    file: relative(root, diagnostic.file.fileName),
    ...(diagnostic.start === undefined ? {} : (() => {
      const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
      return { line: position.line + 1, column: position.character + 1 };
    })()),
  } : {}),
});
report.diagnostics = {
  configuration: [...(configuration.error ? [configuration.error] : []), ...parsed.errors].map(describe),
  options: program.getOptionsDiagnostics().map(describe),
  globals: program.getGlobalDiagnostics().map(describe),
  syntaxAllLoadedSources: program.getSyntacticDiagnostics().map(describe),
  semanticsBySourceRoot: [],
};
saveReport();
for (const path of sourceRoots) {
  const source = program.getSourceFile(resolve(root, path));
  const diagnostics = source ? program.getSemanticDiagnostics(source).map(describe)
    : [{ code: "missing-semantic-root", category: "Error", message: "The requested semantic root is absent from the real program.", file: path }];
  report.diagnostics.semanticsBySourceRoot.push({ file: path, diagnostics });
  report.lastCompletedSemanticRoot = path;
  saveReport();
  console.log(JSON.stringify({ root: path, diagnosticCount: diagnostics.length }));
}
report.checkedInputsChangedDuringCheck = Object.entries(sourceHashes)
  .filter(([path, hash]) => {
    const current = ts.sys.readFile(resolve(root, path));
    return current === undefined || sha256(current) !== hash;
  }).map(([path]) => path);
report.configurationInputsChangedDuringCheck = Object.entries(report.inputSha256)
  .filter(([path, hash]) => {
    const current = ts.sys.readFile(resolve(root, path));
    return current === undefined || sha256(current) !== hash;
  }).map(([path]) => path);
report.diagnosticCounts = {
  configuration: report.diagnostics.configuration.length,
  options: report.diagnostics.options.length,
  globals: report.diagnostics.globals.length,
  syntaxAllLoadedSources: report.diagnostics.syntaxAllLoadedSources.length,
  semanticsOfElevenRoots: report.diagnostics.semanticsBySourceRoot.reduce((sum, item) => sum + item.diagnostics.length, 0),
};
report.totalDiagnosticCount = Object.values(report.diagnosticCounts).reduce((sum, value) => sum + value, 0);
report.finishedAt = new Date().toISOString();
report.passed = report.totalDiagnosticCount === 0 && report.checkedInputsChangedDuringCheck.length === 0
  && report.configurationInputsChangedDuringCheck.length === 0;
report.status = report.passed ? "PASS" : "FAIL";
saveReport();
console.log(JSON.stringify({ status: report.status, sourceRoots: sourceRoots.length, declarationRoots: declarationRoots.length,
  loadedSourceCount: report.loadedSourceCount, diagnosticCounts: report.diagnosticCounts,
  inputsChanged: report.checkedInputsChangedDuringCheck, report: relative(root, reportPath) }));
process.exitCode = report.passed ? 0 : 1;
