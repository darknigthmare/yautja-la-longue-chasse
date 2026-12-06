/** Reproduce only the remaining bounded check, never the full 25-target run:
 * node --max-old-space-size=3072 docs/qa/homeworld-v243/typecheck-scoped-union.mjs
 * The preserved initial result is required; unchanged source hashes reuse that
 * successful check. A fifth changed/new target refuses this script's scope.
 */
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const initialUrl = new URL('./typecheck-initial.json', import.meta.url);
const initialBytes = readFileSync(initialUrl), initial = JSON.parse(initialBytes.toString('utf8'));
if (initial.strict !== true || initial.diagnostics.length !== 0 || initial.checkedTargets.length !== 24)
  throw new Error('The original successful strict 24-target result is required.');
const oldRoot = initial.checkedTargets.find(file => file.endsWith('/app/game/GameClient.tsx'))
  ?.slice(0, -'/app/game/GameClient.tsx'.length);
if (!oldRoot) throw new Error('The initial result must include the real GameClient.tsx.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const relative = file => path.posix.relative(oldRoot, file);
const previous = Object.fromEntries(initial.checkedTargets.map(file => [relative(file), initial.sourceSha256[file]]));
const targets = [...new Set([...Object.keys(previous), 'app/game/systems/homeworldInstanceAwareNavigationV242.ts'])].sort();
const currentHashes = Object.fromEntries(targets.map(file => [file, sha(readFileSync(path.join(root, file)))]));
const reusedTargets = targets.filter(file => previous[file] === currentHashes[file]);
const freshTargets = targets.filter(file => previous[file] !== currentHashes[file]);
if (freshTargets.length > 4) throw new Error(`Scope changed: ${freshTargets.length} targets need rechecking, maximum 4.`);
console.log(JSON.stringify({ phase: 'start', reusedTargets: reusedTargets.length, freshTargets }));

const configPath = path.join(root, 'tsconfig.json'), config = ts.readConfigFile(configPath, ts.sys.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
const files = [...freshTargets, 'types/clan-war-v120-css.d.ts'];
const scoped = { ...config.config, files, include: [], exclude: [], compilerOptions: { ...config.config.compilerOptions,
  strict: true, noEmit: true, incremental: false, plugins: [], allowJs: false, types: ['node', 'react', 'react-dom'],
  typeRoots: [path.join(root, 'node_modules/@types')] } };
const parsed = ts.parseJsonConfigFileContent(scoped, ts.sys, root, undefined, configPath);
const startedAt = new Date().toISOString(), started = performance.now();
const program = ts.createProgram(parsed.fileNames, parsed.options);
const diagnostics = [...parsed.errors, ...program.getOptionsDiagnostics()];
for (const file of freshTargets) {
  const source = program.getSourceFile(path.join(root, file));
  if (!source) throw new Error('Missing target ' + file);
  diagnostics.push(...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source));
  console.log(JSON.stringify({ phase: 'checked', file }));
}
const changedDuringCheck = targets.filter(file => currentHashes[file] !== sha(readFileSync(path.join(root, file))));
if (changedDuringCheck.length) throw new Error('Sources changed during validation: ' + changedDuringCheck.join(', '));
const normalizedDiagnostics = diagnostics.map(item => ({ code: item.code, category: ts.DiagnosticCategory[item.category],
  file: item.file ? path.relative(root, item.file.fileName) : null,
  line: item.file && item.start !== undefined ? item.file.getLineAndCharacterOfPosition(item.start).line + 1 : null,
  message: ts.flattenDiagnosticMessageText(item.messageText, '\n') }));
const result = {
  status: diagnostics.some(item => item.category === ts.DiagnosticCategory.Error) ? 'failed' : 'passed-scoped-union',
  strict: parsed.options.strict, typescriptVersion: ts.version, startedAt, finishedAt: new Date().toISOString(),
  freshCheckDurationMs: Math.round(performance.now() - started),
  command: 'node --max-old-space-size=3072 docs/qa/homeworld-v243/typecheck-scoped-union.mjs',
  targetCount: targets.length, reusedTargetCount: reusedTargets.length, freshTargetCount: freshTargets.length,
  initialEvidence: { file: 'docs/qa/homeworld-v243/typecheck-initial.json', sha256: sha(initialBytes),
    originalLocation: '/mnt/data/typecheck-v243-targets-result.json', targetCount: initial.checkedTargets.length,
    dependencySourceFiles: initial.dependencySourceFiles, strict: initial.strict, diagnostics: initial.diagnostics },
  checkedTargets: targets,
  reusedTargets, freshlyCheckedTargets: freshTargets, sourceSha256: currentHashes,
  targetEvidence: targets.map(file => ({ file, sourceSha256: currentHashes[file],
    method: reusedTargets.includes(file) ? 'initial-success-with-identical-source-hash' : 'fresh-scoped-syntactic-and-semantic-diagnostics',
    initialSourceSha256: previous[file] ?? null })),
  freshProgram: { sourceFileCount: program.getSourceFiles().length,
    declarationFileCount: program.getSourceFiles().filter(source => source.isDeclarationFile).length,
    rootFiles: files, configSha256: sha(readFileSync(configPath)), packageLockSha256: sha(readFileSync(path.join(root, 'package-lock.json'))),
    dependencyResolution: 'Normal TypeScript module resolution against the real project sources, installed packages and existing project CSS declaration. No replacement stubs or synthetic declarations.',
    options: { strict: true, noEmit: true, skipLibCheck: parsed.options.skipLibCheck, incremental: false, allowJs: false,
      module: ts.ModuleKind[parsed.options.module], moduleResolution: ts.ModuleResolutionKind[parsed.options.moduleResolution], jsx: ts.JsxEmit[parsed.options.jsx] } },
  diagnostics: normalizedDiagnostics,
  interruptedAttempts: [
    { scope: '25 scoped source targets', sessionId: 50276, status: 'terminated', exitCode: 137,
      exitCodeProvenance: 'Parent agent reported the collected tool exit status.',
      log: '/mnt/data/v243-types-final.log', usableTypecheckResult: false },
    { scope: '25 scoped source targets', sessionId: 64180, status: 'terminated-reported', exitCode: null,
      reportedProbableExitCode: 137, exitCodeProvenance: 'Parent reported probable 137; no collected exit status was supplied to this checker.',
      log: '/mnt/data/v243-types-retry.log', usableTypecheckResult: false },
  ],
  limitation: 'This is a union of two scoped checks, not a simultaneous recheck of all 25 final targets. The 21 reused source bodies match the initial successful strict check byte-for-byte, including the real GameClient.tsx; the four changed/new source bodies are checked now with real dependencies. Only listed target syntactic/semantic diagnostics are requested; dependency implementation bodies and skipped declaration libraries are not checked globally. No full tsc, application build, browser pass, or success of the terminated attempts is claimed. Exit 137 is recorded as a process termination, without asserting an established memory cause.',
};
writeFileSync(new URL('./typecheck-result.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, strict: result.strict, targetCount: result.targetCount,
  reusedTargetCount: result.reusedTargetCount, freshTargetCount: result.freshTargetCount,
  sourceFileCount: result.freshProgram.sourceFileCount, durationMs: result.freshCheckDurationMs, diagnostics: result.diagnostics }, null, 2));
if (result.status !== 'passed-scoped-union') process.exitCode = 1;
