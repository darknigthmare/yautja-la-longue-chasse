import ts from "typescript";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const roots = [
  "app/game/GameClient.tsx", "app/game/save.ts", "app/game/EndgamePanelV213.tsx",
  "app/game/systems/endgameCampaignV213.ts", "app/game/CompanionResidencePanel.tsx",
  "app/game/systems/clanShipDialogue.ts", "app/game/systems/clanShipIncidents.ts",
  "app/game/systems/companionResidence.ts", "app/game/systems/endgameV213.ts",
];
const loaded = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
if (loaded.error) throw Error(ts.flattenDiagnosticMessageText(loaded.error.messageText, "\n"));
const config = ts.parseJsonConfigFileContent(loaded.config, ts.sys, process.cwd());
const declarations = config.fileNames.filter(file => file.endsWith(".d.ts"));
const program = ts.createProgram({ rootNames: [...roots, ...declarations],
  options: { ...config.options, noEmit: true, incremental: false } });
const includeDependencyDiagnostics = process.argv.includes("--dependencies");
const diagnostics = [...config.errors, ...(includeDependencyDiagnostics ? ts.getPreEmitDiagnostics(program) : [
  ...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics(),
  ...roots.flatMap(file => {
    const source = program.getSourceFile(file);
    if (!source) throw Error("Missing checked source: " + file);
    return [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)];
  }),
])];
console.log(JSON.stringify({ kind: "targeted-semantic-typecheck", scope: includeDependencyDiagnostics ? "roots-and-dependencies" : "named-roots-with-real-imports", roots: roots.length,
  declarations: declarations.length, programSources: program.getSourceFiles().length, diagnostics: diagnostics.length,
  files: roots.map(file => ({ path: file, sha256: createHash("sha256").update(readFileSync(file)).digest("hex") })) }, null, 2));
if (diagnostics.length) console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
  getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => "\n",
}));
process.exitCode = diagnostics.length ? 1 : 0;
