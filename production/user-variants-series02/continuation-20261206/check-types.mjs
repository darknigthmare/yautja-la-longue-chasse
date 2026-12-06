/** Repeatable semantic check of the changed runtime/fixture roots and their real imports. */
import ts from "typescript";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const names = [
  "app/game/hunterNativeEquipmentFit.ts", "app/game/HunterRigPreview.tsx",
  "app/game/HomeworldModularHunter.tsx", "app/game/HuntCanvas.tsx",
  "app/game/userHunterVariants.ts", "app/game/UserHunterVariantEditor.tsx",
  "app/game/userHunterMountParts.ts", "tests/browser/user-hunter-variants.fixture.tsx",
  "tests/browser/hunter-native-equipment.fixture.tsx",
];
const config = ts.readConfigFile(resolve(root, "tsconfig.json"), ts.sys.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const roots = names.map(name => resolve(root, name));
const program = ts.createProgram([...roots, resolve(root, "node_modules/next/index.d.ts"),
  resolve(root, "node_modules/next/image-types/global.d.ts")], {
  ...parsed.options, noEmit: true, incremental: false,
});
const diagnostics = [...parsed.errors, ...program.getOptionsDiagnostics(), ...program.getSyntacticDiagnostics(),
  ...roots.flatMap(name => program.getSemanticDiagnostics(program.getSourceFile(name)))].map(item => ({
  code: item.code, file: item.file ? relative(root, item.file.fileName) : null,
  message: ts.flattenDiagnosticMessageText(item.messageText, "\n"),
  line: item.file && item.start !== undefined ? item.file.getLineAndCharacterOfPosition(item.start).line + 1 : null,
}));
const report = {
  date: new Date().toISOString(), status: diagnostics.length ? "FAIL" : "PASS",
  scope: "Semantic diagnostics for nine changed runtime/fixture roots; syntax for the complete imported graph. Not a global semantic production build.",
  roots: names, sourceFiles: program.getSourceFiles().length, diagnostics,
  sha256: Object.fromEntries(names.map(name => [name, createHash("sha256").update(readFileSync(resolve(root, name))).digest("hex")])),
};
writeFileSync(new URL("typescript.json", import.meta.url), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, roots: names.length, sourceFiles: report.sourceFiles, diagnostics }));
if (diagnostics.length) process.exitCode = 1;
