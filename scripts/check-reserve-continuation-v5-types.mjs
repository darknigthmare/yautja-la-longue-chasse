/** Strict diagnostics for the 21 TypeScript entrypoints changed by Reserve V5.
 * Uses repository compiler options and real imports. This is neither a full
 * repository tsc nor a production build; imported files are resolution inputs,
 * not additional checked targets. Example with a bounded Node heap:
 * node --max-old-space-size=3072 scripts/check-reserve-continuation-v5-types.mjs
 */
import ts from 'typescript';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getHeapStatistics } from 'node:v8';

const root = fileURLToPath(new URL('../', import.meta.url));
const targets = [
  'app/game/EarthDuelSceneV208.tsx',
  'app/game/EndgamePanelV213.tsx',
  'app/game/HuntCanvas.tsx',
  'app/game/ReserveCaptureExpeditionPanelV2.tsx',
  'app/game/ReserveHuntActorArtV5.tsx',
  'app/game/ReserveHuntCommandV1.tsx',
  'app/game/ReserveHuntDeploymentSceneV1.tsx',
  'app/game/ReserveHuntFieldV2.tsx',
  'app/game/ReserveHuntIntakePanelV1.tsx',
  'app/game/systems/endgameCaptureArtV2.ts',
  'app/game/systems/huntCaptureV2.ts',
  'app/game/systems/reserveCaptureCatalogueV2.ts',
  'app/game/systems/reserveCaptureExpeditionV2.ts',
  'app/game/systems/reserveHuntArtCanvasV5.ts',
  'app/game/systems/reserveHuntArtPresentationV5.ts',
  'app/game/systems/reserveHuntCatalogueV1.ts',
  'app/game/systems/reserveHuntLiveCapturePosesV5.ts',
  'app/game/systems/reserveHuntNativeMobilityV1.ts',
  'app/game/systems/reserveHuntSimulationV2.ts',
  'app/game/systems/reserveHuntV1.ts',
  'tests/browser/reserve-art-v5.fixture.tsx',
];
const output = path.resolve(process.argv[2] ?? path.join(root, 'outputs/reserve-continuation-v5-reprise/types.json'));
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const relative = file => path.relative(root, file).split(path.sep).join('/');
const describeDiagnostic = diagnostic => ({
  code: diagnostic.code,
  category: ts.DiagnosticCategory[diagnostic.category],
  file: diagnostic.file ? relative(diagnostic.file.fileName) : null,
  line: diagnostic.file && diagnostic.start !== undefined
    ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : null,
  character: diagnostic.file && diagnostic.start !== undefined
    ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).character + 1 : null,
  message: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
});
const git = args => {
  try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
};
const report = {
  version: 5,
  status: 'IN_PROGRESS',
  scope: 'Syntactic and semantic diagnostics of the 21 listed Reserve V5 TypeScript targets with actual dependency resolution and repository compiler options. Imported files are resolution inputs; their own diagnostics are not exhaustively checked. Not a full repository tsc, Next build, browser test or artistic review.',
  startedAt: new Date().toISOString(),
  gitHead: git(['rev-parse', 'HEAD']),
  gitBranch: git(['branch', '--show-current']),
  node: process.version,
  typescript: ts.version,
  command: [process.execPath, ...process.execArgv, ...process.argv.slice(1)],
  heapLimitBytes: getHeapStatistics().heap_size_limit,
  targets,
  checkedTargets: [],
  diagnostics: [],
};
function saveReport() {
  mkdirSync(path.dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
}
saveReport();
try {
  const configPath = path.join(root, 'tsconfig.json');
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root, undefined, configPath);
  const options = { ...parsed.options, noEmit: true, incremental: false };
  report.strict = options.strict;
  report.compilerOptions = options;
  report.sourceSha256 = Object.fromEntries(targets.map(file => [file, hash(path.join(root, file))]));
  report.configSha256 = Object.fromEntries([
    'tsconfig.json', 'package.json', 'package-lock.json',
    'node_modules/typescript/package.json', 'node_modules/typescript/lib/typescript.js',
    'scripts/check-reserve-continuation-v5-types.mjs',
  ].map(file => [file, hash(path.join(root, file))]));
  // This is the installed Next ambient declaration, not a local replacement
  // for CSS modules or any runtime dependency. No generated .next files needed.
  report.ambientRoots = ['node_modules/next/types/global.d.ts'];
  const program = ts.createProgram([...targets, ...report.ambientRoots].map(file => path.join(root, file)), options);
  const sourceFiles = program.getSourceFiles();
  report.resolvedSourceFiles = sourceFiles.length;
  report.resolvedSourceSha256 = Object.fromEntries(sourceFiles.map(file => [relative(file.fileName), hash(file.fileName)]));
  report.diagnostics.push(...[
    ...parsed.errors, ...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics(),
  ].map(describeDiagnostic));
  saveReport();
  for (const target of targets) {
    const file = program.getSourceFile(path.join(root, target));
    if (!file) throw new Error(`Missing typecheck target: ${target}`);
    const started = performance.now();
    const syntactic = program.getSyntacticDiagnostics(file);
    const semantic = program.getSemanticDiagnostics(file);
    report.diagnostics.push(...syntactic.map(describeDiagnostic), ...semantic.map(describeDiagnostic));
    report.checkedTargets.push({ file: target, syntacticDiagnostics: syntactic.length,
      semanticDiagnostics: semantic.length, elapsedMs: Math.round(performance.now() - started) });
    saveReport();
    console.log(`Checked ${target}: ${syntactic.length} syntactic, ${semantic.length} semantic diagnostics`);
  }
  const changed = hashes => Object.entries(hashes).filter(([file, before]) => {
    try { return hash(path.resolve(root, file)) !== before; } catch { return true; }
  }).map(([file]) => file);
  report.changedDuringCheck = changed(report.sourceSha256);
  report.changedResolvedSourcesDuringCheck = changed(report.resolvedSourceSha256);
  report.changedConfigDuringCheck = changed(report.configSha256);
  report.status = report.strict !== true || report.diagnostics.length || report.changedDuringCheck.length
    || report.changedResolvedSourcesDuringCheck.length || report.changedConfigDuringCheck.length ? 'FAIL' : 'PASS_SCOPED';
} catch (error) {
  report.status = 'ERROR';
  report.error = error instanceof Error ? error.stack ?? error.message : String(error);
}
report.finishedAt = new Date().toISOString();
report.memoryUsageBytes = process.memoryUsage();
saveReport();
console.log(JSON.stringify({ status: report.status, checkedTargets: report.checkedTargets.length,
  sourceFiles: report.resolvedSourceFiles, diagnostics: report.diagnostics, error: report.error }, null, 2));
if (report.status !== 'PASS_SCOPED') process.exitCode = 1;
