import ts from "typescript";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const roots = [
  "app/game/HuntCanvas.tsx",
  "app/game/HuntRitesMenuV77.tsx",
  "app/game/systems/huntingHoundsV147.ts",
  "app/game/systems/huntRitesRuntimeV77.ts",
  "app/game/systems/ritesOfHuntV77.ts",
];
const configFile = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
if (configFile.error) {
  console.error(ts.flattenDiagnosticMessageText(configFile.error.messageText, "\n"));
  process.exit(1);
}
const config = ts.parseJsonConfigFileContent(configFile.config, ts.sys, process.cwd());
const declarations = config.fileNames.filter(path => path.endsWith(".d.ts"));
const program = ts.createProgram({ rootNames: [...roots, ...declarations],
  options: { ...config.options, noEmit: true, incremental: false } });
const diagnostics = [...config.errors, ...ts.getPreEmitDiagnostics(program)];
console.log(JSON.stringify({ kind: "targeted-semantic-typecheck", roots: roots.length,
  declarations: declarations.length, programSources: program.getSourceFiles().length,
  diagnostics: diagnostics.length, files: roots.map(path => ({ path,
    sha256: createHash("sha256").update(readFileSync(path)).digest("hex") })) }, null, 2));
if (diagnostics.length) console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
  getCanonicalFileName: path => path, getCurrentDirectory: () => process.cwd(), getNewLine: () => "\n",
}));
process.exitCode = diagnostics.length ? 1 : 0;
