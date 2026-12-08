#!/usr/bin/env node
/** Same scoped strict-check approach as the project's V245 checker. */
import ts from "typescript";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const base = process.env.YAUTJA_RESTORATION_TYPES_BASE ?? "724eb64e0c5a7c599b137a4f3057201c80e282df";
if (!/^[0-9a-f]{40}$/.test(base)) throw Error("The strict comparison base must be an exact 40-character commit SHA.");
const changed = execFileSync("git", ["diff", "--name-only", base], { cwd: root, encoding: "utf8" });
const added = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" });
const targets = [...new Set((changed + "\n" + added).split("\n").filter(file => /^(?:app\/|tests\/browser\/).*\.tsx?$/.test(file)))].sort();
if (!targets.length) throw Error("No restoration TypeScript files found against the documented base.");
const configPath = path.join(root, "tsconfig.json"), config = ts.readConfigFile(configPath, ts.sys.readFile);
if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent({ ...config.config,
  files: [...targets, "node_modules/next/types/global.d.ts"], include: [], exclude: [],
  compilerOptions: { ...config.config.compilerOptions, incremental: false, plugins: [], allowJs: false,
    types: ["node", "react", "react-dom"], typeRoots: [path.join(root, "node_modules/@types")] },
}, ts.sys, root, undefined, configPath);
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceSha256 = Object.fromEntries(targets.map(file => [file, hash(readFileSync(path.join(root, file)))]));
console.log(JSON.stringify({ phase: "create-program", base, targets: targets.length, strict: parsed.options.strict }));
const program = ts.createProgram(parsed.fileNames, parsed.options);
console.log(JSON.stringify({ phase: "program-created", sourceFiles: program.getSourceFiles().length }));
const diagnostics = [...parsed.errors, ...program.getOptionsDiagnostics()];
console.log(JSON.stringify({ phase: "options-checked", diagnostics: diagnostics.length }));
for (const target of targets) {
  const file = program.getSourceFile(path.join(root, target));
  if (!file) throw Error("Missing target " + target);
  console.log("Checking " + target);
  diagnostics.push(...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file));
  console.log("Checked " + target);
}
const changedDuringCheck = targets.filter(file => hash(readFileSync(path.join(root, file))) !== sourceSha256[file]);
const result = { status: diagnostics.length || changedDuringCheck.length ? "FAIL" : "PASS",
  strict: parsed.options.strict, typescript: ts.version, base, targets, sourceSha256, changedDuringCheck,
  sourceFiles: program.getSourceFiles().length,
  diagnostics: diagnostics.map(d => ({ code: d.code, file: d.file ? path.relative(root, d.file.fileName) : null,
    line: d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : null,
    message: ts.flattenDiagnosticMessageText(d.messageText, "\n") })),
  scope: "Strict syntactic and semantic diagnostics of every app/browser-fixture TypeScript file changed since the recorded base, including untracked files and resolving real dependencies. Not a full repository tsc or production build.",
};
const out = path.resolve(root, process.env.YAUTJA_RESTORATION_CHECKS_OUTPUT ?? "production/restoration-20261208/checks");
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, "typescript-details.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ status: result.status, checkedFiles: targets.length, sourceFiles: result.sourceFiles, diagnostics: result.diagnostics, changedDuringCheck }, null, 2));
if (result.status !== "PASS") process.exitCode = 1;
