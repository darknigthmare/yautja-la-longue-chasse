import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = process.cwd();
const ts = (await import(pathToFileURL(path.join(root, "node_modules/typescript/lib/typescript.js")).href)).default;
const baseCommit = "45845eb08af6ce519908d1ceaf51d68af15e278c";
const roots = [
  "app/game/phgCustomizationReferencesV177.ts",
  "app/game/producedBodyStudies.ts",
  "app/game/producedArsenal.ts",
  "app/game/HunterRigPreview.tsx",
  "app/game/HuntCanvas.tsx",
  "tests/browser/customisation-arsenal-lot16.fixture.tsx"
];
const declarations = ["node_modules/next/index.d.ts", "node_modules/next/types/global.d.ts", "node_modules/next/image-types/global.d.ts"];
const hash = value => crypto.createHash("sha256").update(value).digest("hex");
const hashFile = file => hash(fs.readFileSync(file));
const relative = file => path.relative(root, path.resolve(file)).split(path.sep).join("/");
const isProjectFile = file => {
  const local = relative(file);
  return local !== ".." && !local.startsWith("../") && !local.startsWith("node_modules/");
};
const configuration = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
if (configuration.error) throw new Error(ts.flattenDiagnosticMessageText(configuration.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(configuration.config, ts.sys, root);
const options = { ...parsed.options, noEmit: true, incremental: false };
const rootBefore = Object.fromEntries([...roots, ...declarations, "tsconfig.json", "package.json", "package-lock.json"].map(file => [file, hashFile(file)]));
const host = ts.createCompilerHost(options);
const originalRead = host.readFile.bind(host);
const readSnapshots = new Map(), repeatedReadChanges = [];
host.readFile = file => {
  const text = originalRead(file);
  if (text !== undefined && isProjectFile(file)) {
    const name = relative(file), previous = readSnapshots.get(name);
    const snapshot = { file: name, sha256: hashFile(file), loadedTextSha256: hash(text) };
    if (previous && (previous.sha256 !== snapshot.sha256 || previous.loadedTextSha256 !== snapshot.loadedTextSha256)) repeatedReadChanges.push(name);
    readSnapshots.set(name, snapshot);
  }
  return text;
};
const startedAtUtc = new Date().toISOString(), started = performance.now();
const program = ts.createProgram([...roots, ...declarations], options, host);
const semanticRootSources = roots.map(file => {
  const source = program.getSourceFile(file) ?? program.getSourceFile(path.resolve(file));
  if (!source) throw new Error(`Missing semantic root: ${file}`);
  return source;
});
const diagnosticInputs = [...parsed.errors, ...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics(),
  ...program.getSyntacticDiagnostics(), ...semanticRootSources.flatMap(source => program.getSemanticDiagnostics(source))];
const diagnostics = diagnosticInputs.map(diagnostic => {
  const location = diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start) : null;
  return { code: diagnostic.code, category: ts.DiagnosticCategory[diagnostic.category],
    file: diagnostic.file ? relative(diagnostic.file.fileName) : null,
    line: location ? location.line + 1 : null, column: location ? location.character + 1 : null,
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n") };
});
const projectFiles = program.getSourceFiles().filter(source => isProjectFile(source.fileName));
const resolvedProjectFiles = projectFiles.map(source => {
  const file = relative(source.fileName), read = readSnapshots.get(file);
  const loadedTextSha256 = hash(source.text), diskText = ts.sys.readFile(source.fileName);
  return { file, sha256: hashFile(source.fileName), loadedTextSha256,
    readSha256: read?.sha256 ?? null,
    stable: !!read && read.sha256 === hashFile(source.fileName) && read.loadedTextSha256 === loadedTextSha256 && hash(diskText ?? "") === loadedTextSha256 };
}).sort((a, b) => a.file.localeCompare(b.file));
const rootChanges = Object.entries(rootBefore).filter(([file, sha256]) => hashFile(file) !== sha256).map(([file]) => file);
const changedInputs = [...new Set([...rootChanges, ...repeatedReadChanges, ...resolvedProjectFiles.filter(item => !item.stable).map(item => item.file)])];

// Review only static/dynamic literal runtime import edges; type-only imports are excluded.
function runtimeImports(source) {
  const imports = new Set();
  const visit = node => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      const typesOnly = clause?.isTypeOnly || clause && !clause.name && clause.namedBindings && ts.isNamedImports(clause.namedBindings)
        && clause.namedBindings.elements.length > 0 && clause.namedBindings.elements.every(item => item.isTypeOnly);
      if (!typesOnly) imports.add(node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier) && !node.isTypeOnly) {
      const typesOnly = node.exportClause && ts.isNamedExports(node.exportClause) && node.exportClause.elements.length > 0 && node.exportClause.elements.every(item => item.isTypeOnly);
      if (!typesOnly) imports.add(node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])) {
      imports.add(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return [...imports].map(specifier => {
    const resolved = ts.resolveModuleName(specifier, source.fileName, options, host).resolvedModule?.resolvedFileName;
    return resolved && isProjectFile(resolved) ? relative(resolved) : null;
  }).filter(Boolean);
}
const graph = new Map(projectFiles.filter(source => !source.isDeclarationFile).map(source => [relative(source.fileName), runtimeImports(source)]));
const route = (from, to) => {
  const queue = [[from]], seen = new Set();
  while (queue.length) {
    const current = queue.shift(), last = current.at(-1);
    if (last === to) return current;
    if (seen.has(last)) continue;
    seen.add(last);
    for (const target of graph.get(last) ?? []) queue.push([...current, target]);
  }
  return null;
};
const productionRoots = roots.filter(file => file.startsWith("app/"));
const addedRuntimeEdges = [];
for (const file of productionRoots) {
  const baseSource = execFileSync("git", ["show", `${baseCommit}:${file}`], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  const parsedBase = ts.createSourceFile(path.join(root, file), baseSource, ts.ScriptTarget.Latest, true, file.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const before = new Set(runtimeImports(parsedBase));
  for (const target of graph.get(file) ?? []) if (!before.has(target)) addedRuntimeEdges.push({ from: file, to: target, returnPath: route(target, file) });
}
const guardedImports = ["app/game/hunterCustomizationV180.ts"].map(file => ({
  file, runtimePathToSave: route(file, "app/game/save.ts"),
  runtimePathToPreview: route(file, "app/game/HunterRigPreview.tsx"), runtimePathToHuntCanvas: route(file, "app/game/HuntCanvas.tsx"),
}));
const cyclesIntroduced = addedRuntimeEdges.filter(edge => edge.returnPath);
const report = {
  schemaVersion: 1, date: "2026-12-05", baseCommit, status: diagnostics.length || changedInputs.length || cyclesIntroduced.length ? "FAIL" : "PASS",
  startedAtUtc, completedAtUtc: new Date().toISOString(), elapsedMilliseconds: Math.round(performance.now() - started),
  scope: "Six final LOT16 roots receive semantic diagnostics using normal real imported types. Options/global and syntax diagnostics cover the loaded program. Semantic bodies of other imported subsystems are not evaluated; this is not a full-project build.",
  command: "node --max-old-space-size=3072 production/customisation-lot16/runtime-typecheck-roots.mjs",
  reproduction: "Run the included script from the repository root with its locked dependencies installed; the script may be saved at any local .mjs path.",
  script: fs.readFileSync(fileURLToPath(import.meta.url), "utf8"),
  toolchain: { node: process.version, typescript: ts.version, next: JSON.parse(fs.readFileSync("node_modules/next/package.json", "utf8")).version },
  rootFiles: roots.map(file => ({ file, sha256: hashFile(file) })),
  declarationRoots: declarations.map(file => ({ file, sha256: hashFile(file) })),
  configuration: { file: "tsconfig.json", sha256: hashFile("tsconfig.json"), unchangedCompilerOptions: configuration.config.compilerOptions,
    inMemoryOverrides: { noEmit: true, incremental: false }, packageJsonSha256: hashFile("package.json"), packageLockSha256: hashFile("package-lock.json"),
    configurationFilesWritten: false, packageFilesWritten: false, generatedNextEnvWritten: false,
    nextEnvNote: "Actual installed Next framework, CSS and image declarations are supplied as explicit roots. No fake module or substitute declaration is introduced." },
  counts: { roots: roots.length, declarationRoots: declarations.length, resolvedProjectFiles: resolvedProjectFiles.length,
    sourcesAndDeclarations: program.getSourceFiles().length, diagnostics: diagnostics.length },
  inputStability: { stable: changedInputs.length === 0, changedInputs, rootSha256Before: rootBefore,
    method: "Each compiler-read project file is hashed as bytes and compiler text; final source text and on-disk files must still match. Root/config/dependency declarations are also compared before/after." },
  semanticScope: { rootFiles: roots, transitiveSemanticBodiesEvaluated: false, optionsAndGlobalDiagnostics: true, syntaxScope: "all resolved sources" },
  resolvedProjectFiles, diagnostics,
  runtimeImportReview: { method: "Read-only literal runtime-import graph of resolved project sources; explicit type-only imports are excluded. Compare production-root edges to the immutable LOT15 base, then search return paths for each added edge.",
    addedRuntimeEdges, cyclesIntroduced, guardedImports,
    limitations: "This targeted review checks new module edges and helper-to-save/renderer paths; it is not a certification of all pre-existing project cycles or runtime behaviours." },
  testsRun: false, publicationPerformed: false,
};
fs.writeFileSync("production/customisation-lot16/runtime-typescript.json", JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, counts: report.counts, inputStability: report.inputStability.stable, changedInputs,
  diagnostics, addedRuntimeEdges, guardedImports, elapsedMilliseconds: report.elapsedMilliseconds }));
process.exitCode = report.status === "PASS" ? 0 : 1;
