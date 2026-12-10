import ts from "typescript";
import path from "node:path";
import fs from "node:fs";

const root = process.cwd();
fs.mkdirSync("outputs/qa-dev-recent-20261210", { recursive: true });
const targets = [
  "app/dev/client.tsx",
  "app/dev/exercise-fixtures.ts",
  "app/dev/exercise.tsx",
  "app/dev/updates.ts",
  "app/dev/recent-additions-panel.tsx",
  "app/dev/recent-additions.ts",
  "app/dev/reserve-exercise.tsx",
  "app/dev/reserve-fixture.ts",
  "app/game/ReserveHuntCommandV1.tsx",
  "app/game/ReserveHuntFieldV2.tsx",
];
const config = ts.readConfigFile(path.join(root, "tsconfig.json"), ts.sys.readFile);
if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const options = { ...parsed.options, incremental: false, noEmit: true };
const program = ts.createProgram({
  rootNames: [
    ...targets.map(name => path.join(root, name)),
    path.join(root, "node_modules/next/types/global.d.ts"),
    path.join(root, "node_modules/next/image-types/global.d.ts"),
  ],
  options,
});
const diagnostics = [...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics()];
console.log(`Resolved real import graph: ${program.getSourceFiles().length} files.`);
for (const name of targets) {
  const source = program.getSourceFile(path.join(root, name));
  if (!source) throw Error(`Missing target ${name}`);
  const found = [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)];
  diagnostics.push(...found);
  console.log(`${name}: ${found.length} diagnostics`);
}
const format = diagnostic => {
  const location = diagnostic.file && diagnostic.start != null ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start) : null;
  return {
    file: diagnostic.file ? path.relative(root, diagnostic.file.fileName) : null,
    line: location ? location.line + 1 : null,
    column: location ? location.character + 1 : null,
    code: diagnostic.code,
    category: ts.DiagnosticCategory[diagnostic.category],
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
  };
};
const report = {
  scope: "Syntactic and semantic diagnostics of all ten changed TS/TSX modules, with their actual import graph and repository strict compiler options. Native Next ambient types supplied directly because next-env.d.ts is generated and absent from the sparse checkout. This does not typecheck every dependency body.",
  typescript: ts.version,
  sourcesResolved: program.getSourceFiles().length,
  targets,
  diagnostics: diagnostics.map(format),
};
fs.writeFileSync("outputs/qa-dev-recent-20261210/typecheck-targeted.json", JSON.stringify(report, null, 2));
for (const diagnostic of report.diagnostics) console.log(JSON.stringify(diagnostic));
process.exitCode = diagnostics.some(d => d.category === ts.DiagnosticCategory.Error) ? 1 : 0;
