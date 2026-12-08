#!/usr/bin/env node
/** Strict changed-file check for the V270 hunting feedback integration. */
import ts from "typescript";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const base = "0c41709e384a198e4083f3bf564b17630d9d6bcc";
const changed = execFileSync("git", ["diff", "--name-only", base], { cwd: root, encoding: "utf8" });
const added = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" });
const targets = [...new Set((changed + "\n" + added).split("\n").filter(file => /^(?:app\/|tests\/browser\/).*\.tsx?$/.test(file)))].sort();
if (!targets.length) throw Error("No hunt feedback TypeScript files found against the documented base.");
const configPath = path.join(root, "tsconfig.json"), config = ts.readConfigFile(configPath, ts.sys.readFile);
if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent({ ...config.config,
  files: [...targets, "node_modules/next/types/global.d.ts"], include: [], exclude: [],
  compilerOptions: { ...config.config.compilerOptions, incremental: false, plugins: [], allowJs: false,
    types: ["node", "react", "react-dom"], typeRoots: [path.join(root, "node_modules/@types")] },
}, ts.sys, root, undefined, configPath);
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceSha256 = Object.fromEntries(targets.map(file => [file, hash(readFileSync(path.join(root, file)))]));
const program = ts.createProgram(parsed.fileNames, parsed.options);
const diagnostics = [...parsed.errors, ...program.getOptionsDiagnostics()];
for (const target of targets) {
  const file = program.getSourceFile(path.join(root, target));
  if (!file) throw Error("Missing target " + target);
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
  scope: "Strict syntactic and semantic diagnostics of every changed app/browser-fixture TypeScript file, resolving real dependencies. Not a full repository tsc or production build.",
};
const out = path.resolve(root, process.env.YAUTJA_FEEDBACK_CHECKS_OUTPUT ?? "production/hunt-feedback-v270/checks");
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, "typescript-details.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ status: result.status, checkedFiles: targets.length, sourceFiles: result.sourceFiles, diagnostics: result.diagnostics, changedDuringCheck }, null, 2));
if (result.status !== "PASS") process.exitCode = 1;
