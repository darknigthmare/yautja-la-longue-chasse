#!/usr/bin/env node
/** Real TypeScript semantic checks for explicit targets with their production
 * imports. This bounds diagnostic work in the large game graph; it is not a
 * substitute for the complete production build or a whole-program typecheck.
 * Usage: node --max-old-space-size=1200 scripts/typecheck-biomask-targets-v4.mjs
 *   --report production/.../check.json app/game/path.ts [app/game/other.tsx]
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argumentsV4 = process.argv.slice(2), targets = [];
let reportPath;
for (let index = 0; index < argumentsV4.length; index++) {
  const argument = argumentsV4[index];
  if (argument === '--report') reportPath = argumentsV4[++index];
  else if (argument.startsWith('-')) throw new Error('Unknown option: ' + argument);
  else targets.push(path.resolve(root, argument));
}
if (!reportPath || !targets.length) throw new Error('Provide --report and at least one source file.');
for (const target of targets) {
  if (!target.startsWith(root + path.sep) || !/\.(?:ts|tsx)$/.test(target)) throw new Error('Expected a project TypeScript file: ' + target);
  readFileSync(target);
}
const relative = filename => path.relative(root, filename).split(path.sep).join('/');
const digestText = contents => createHash('sha256').update(contents, 'utf8').digest('hex');
const configurationSources = new Map();
const configurationHost = { ...ts.sys, readFile(filename) {
  const contents = ts.sys.readFile(filename);
  if (contents !== undefined) configurationSources.set(filename, digestText(contents));
  return contents;
} };
const configPath = path.join(root, 'tsconfig.biomask-models-v3.json');
const config = ts.readConfigFile(configPath, configurationHost.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(config.config, configurationHost, root, { noEmit: true, incremental: false }, configPath);
const declarations = parsed.fileNames.filter(filename => filename.endsWith('.d.ts'));
const startedAt = new Date().toISOString();
const program = ts.createProgram([...new Set([...declarations, ...targets])], parsed.options);
const sources = program.getSourceFiles().filter(source => source.fileName.startsWith(root + path.sep) &&
  !relative(source.fileName).startsWith('node_modules/'));
// Hash the text actually parsed, not a later filesystem read that might already
// contain a concurrent edit. TypeScript's own UTF-8 reader is used for comparison.
const before = new Map(sources.map(source => [source.fileName, digestText(source.text)]));
const diagnostics = [...parsed.errors, ...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics()];
for (const target of targets) {
  const source = program.getSourceFile(target);
  if (!source) throw new Error('TypeScript did not resolve target: ' + relative(target));
  diagnostics.push(...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source));
}
if (diagnostics.length) process.stdout.write(ts.formatDiagnostics(diagnostics, {
  getCurrentDirectory: () => root, getCanonicalFileName: filename => filename, getNewLine: () => '\n',
}));
const changedDuringRun = [...before, ...configurationSources].filter(([filename, hash]) => {
  const current = ts.sys.readFile(filename); return current === undefined || digestText(current) !== hash;
}).map(([filename]) => relative(filename));
const report = {
  scope: 'Strict syntactic/semantic diagnostics of the explicitly named files, with real resolved production dependencies. Other dependency implementations are not checked; this is not a whole-program or production-build result.',
  startedAt, finishedAt: new Date().toISOString(), typescriptVersion: ts.version,
  config: relative(configPath), targets: targets.map(relative), resolvedSourceFiles: program.getSourceFiles().length,
  configurationSHA256: Object.fromEntries([...configurationSources].map(([filename, hash]) => [relative(filename), hash])),
  effectiveOptions: { strict: parsed.options.strict, noEmit: parsed.options.noEmit, incremental: parsed.options.incremental,
    skipLibCheck: parsed.options.skipLibCheck, allowJs: parsed.options.allowJs, checkJs: parsed.options.checkJs ?? false,
    allowImportingTsExtensions: parsed.options.allowImportingTsExtensions, resolveJsonModule: parsed.options.resolveJsonModule,
    target: ts.ScriptTarget[parsed.options.target], module: ts.ModuleKind[parsed.options.module],
    moduleResolution: ts.ModuleResolutionKind[parsed.options.moduleResolution], jsx: ts.JsxEmit[parsed.options.jsx],
    plugins: parsed.options.plugins, types: parsed.options.types },
  diagnosticCount: diagnostics.length,
  diagnostics: diagnostics.map(diagnostic => ({ code: diagnostic.code, category: ts.DiagnosticCategory[diagnostic.category],
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'), file: diagnostic.file ? relative(diagnostic.file.fileName) : null,
    ...(diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start) : {}),
  })),
  sourceSHA256: Object.fromEntries([...before].map(([filename, hash]) => [relative(filename), hash])),
  hashEncoding: 'SHA-256 of the exact UTF-8 source/configuration text read by TypeScript; compared to its own filesystem reader after diagnostics.',
  changedDuringRun, memory: process.memoryUsage(),
};
const output = path.resolve(root, reportPath);
mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
process.stdout.write(JSON.stringify({ targets: report.targets, diagnosticCount: report.diagnosticCount,
  resolvedSourceFiles: report.resolvedSourceFiles, changedDuringRun, report: relative(output) }) + '\n');
process.exitCode = diagnostics.length || changedDuringRun.length ? 1 : 0;
