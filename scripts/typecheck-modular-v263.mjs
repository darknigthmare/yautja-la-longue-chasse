/**
 * One fresh process per changed module (1,024 MiB by default; --heap-mib can lower it).
 * The scoped project's
 * actual compiler options, ambient roots and transitive dependencies are retained.
 * Only the target receives syntactic/semantic diagnostics: this is not a full build.
 * A signal, OOM, missing receipt or changed input stops the remaining children.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = process.cwd();
const script = fileURLToPath(import.meta.url);
const output = resolve(root, 'production/freeroam-continuation-v263/verification');
const configFile = resolve(output, 'tsconfig.scoped.json');
const latestFile = resolve(output, 'typescript-changed-files.json');
const scope = 'Strict syntactic and semantic diagnostics for every changed production TS/TSX file, one module per fresh process. Actual scoped project compiler options, real ambient declarations and all transitive source types; no stubs. Unchanged transitive source files are resolved but not all diagnosed. Not a full project build.';
const hash = value => createHash('sha256').update(value).digest('hex');
const local = file => relative(root, resolve(file));
const errorText = error => error instanceof Error ? error.stack ?? error.message : String(error);
function atomicJson(file, value) {
  const temporary = file + '.tmp-' + process.pid;
  writeFileSync(temporary, JSON.stringify(value, null, 2) + '\n');
  renameSync(temporary, file);
}
function fingerprint(file) {
  const bytes = readFileSync(file);
  return { path: local(file), bytes: bytes.length, sha256: hash(bytes) };
}
function changedTargets() {
  const tracked = execFileSync('git', ['diff', 'HEAD', '--name-only', '-z', '--', 'app/game'], { encoding: 'utf8' });
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '-z', '--', 'app/game'], { encoding: 'utf8' });
  const first = 'app/game/HomeworldOpenWorldV225.tsx';
  return [...new Set((tracked + untracked).split('\0').filter(path => path.startsWith('app/game/') && /\.tsx?$/.test(path)))]
    .sort((a, b) => a === b ? 0 : a === first ? -1 : b === first ? 1 : a.localeCompare(b));
}
function verifyDisk(records) {
  const mismatches = [];
  for (const record of records) {
    try {
      const current = fingerprint(resolve(root, record.path));
      if (current.sha256 !== record.sha256) mismatches.push({ path: record.path, expected: record.sha256, actual: current.sha256 });
    } catch (error) { mismatches.push({ path: record.path, error: errorText(error) }); }
  }
  return mismatches;
}
function parseOptions(args) {
  const options = { heapLimitMiB: 1024, firstOnly: false };
  for (let index = 0; index < args.length; index++) {
    if (args[index] === '--first-only') options.firstOnly = true;
    else if (args[index] === '--heap-mib') {
      const value = Number(args[++index]);
      if (!Number.isInteger(value) || value < 64 || value > 8192) throw new Error('--heap-mib must be an integer from 64 to 8192');
      options.heapLimitMiB = value;
    } else throw new Error('Usage: node scripts/typecheck-modular-v263.mjs [--heap-mib 1024] [--first-only]');
  }
  return options;
}

async function checkFile(requestFile) {
  const request = JSON.parse(readFileSync(requestFile, 'utf8'));
  const started = performance.now();
  const receipt = { runner: 'per-file-v263', runId: request.runId, path: request.path,
    status: 'RUNNING', startedAt: new Date().toISOString(), heapLimitMiB: request.heapLimitMiB, scope };
  const finish = (status, details = {}) => {
    Object.assign(receipt, details, { status, finishedAt: new Date().toISOString(),
      milliseconds: Math.round(performance.now() - started), maximumRssKiB: process.resourceUsage().maxRSS });
    atomicJson(request.receiptFile, receipt);
    process.exitCode = status === 'PASS' ? 0 : status === 'FAIL' ? 1 : 2;
  };
  atomicJson(request.receiptFile, receipt);
  console.log(JSON.stringify({ status: 'RUNNING', path: request.path, runId: request.runId }));
  try {
    const baselineMismatch = verifyDisk(request.baseline);
    if (baselineMismatch.length) return finish('INCOMPLETE', { reason: 'INPUT_CHANGED_BEFORE_CHECK', mismatches: baselineMismatch });
    // TypeScript is loaded only in this child, never in the lightweight coordinator.
    const { default: ts } = await import('typescript');
    receipt.typescriptVersion = ts.version;
    const configReads = new Map();
    const configHost = { ...ts.sys, readFile(file) {
      const text = ts.sys.readFile(file);
      if (text !== undefined) {
        const bytes = readFileSync(file);
        if (text !== bytes.toString('utf8').replace(/^\uFEFF/, '')) throw new Error('Configuration changed while reading: ' + file);
        configReads.set(resolve(file), { path: local(file), bytes: bytes.length, sha256: hash(bytes), compilerTextSha256: hash(text) });
      }
      return text;
    } };
    const config = ts.readConfigFile(configFile, configHost.readFile);
    const parsed = ts.parseJsonConfigFileContent(config.config ?? {}, configHost, dirname(configFile), undefined, configFile);
    const configurationDiagnostics = [...(config.error ? [config.error] : []), ...parsed.errors];
    const ambientRoots = parsed.fileNames.filter(file => /\.d\.(?:[cm]?ts)$/.test(file));
    const target = resolve(root, request.path);
    receipt.configuration = { path: local(configFile), files: [...configReads.values()],
      options: parsed.options, optionsSha256: hash(JSON.stringify(parsed.options)),
      ambientRoots: ambientRoots.map(local),
      excludedUnrelatedProductionRoots: parsed.fileNames.filter(file => !ambientRoots.includes(file) && file !== target).map(local) };
    const host = { getCanonicalFileName: local, getCurrentDirectory: () => root, getNewLine: () => '\n' };
    if (configurationDiagnostics.length) {
      const diagnostics = ts.formatDiagnostics(configurationDiagnostics, host);
      console.error(diagnostics);
      return finish('FAIL', { reason: 'INVALID_PROJECT_CONFIGURATION', diagnostics, diagnosticCount: configurationDiagnostics.length, stopRemaining: true });
    }
    if (parsed.options.strict !== true || !ambientRoots.length) {
      return finish('INCOMPLETE', { reason: 'EXPECTED_STRICT_OPTIONS_OR_REAL_AMBIENT_ROOTS_MISSING' });
    }
    // Do not pass the other production roots from the old grouped configuration.
    // Dependencies imported by this target still resolve normally, including JSON.
    const program = ts.createProgram({ rootNames: [...new Set([...ambientRoots, target])],
      options: parsed.options, projectReferences: parsed.projectReferences });
    const source = program.getSourceFile(target);
    if (!source) throw new Error('Missing compiler source: ' + request.path);
    receipt.rootNames = program.getRootFileNames().map(local);
    receipt.graphFiles = program.getSourceFiles().length;
    receipt.phase = 'CHECKING_DIAGNOSTICS';
    receipt.maximumRssBeforeDiagnosticsKiB = process.resourceUsage().maxRSS;
    atomicJson(request.receiptFile, receipt);
    console.log(JSON.stringify({ path: request.path, phase: receipt.phase, graphFiles: receipt.graphFiles }));
    const targetDiagnostics = [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)];
    const globalDiagnostics = [...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics()];
    const diagnostics = ts.sortAndDeduplicateDiagnostics([...globalDiagnostics, ...targetDiagnostics]);
    const graph = [];
    const mismatches = [];
    for (const dependency of program.getSourceFiles()) {
      const bytes = readFileSync(dependency.fileName);
      const record = { path: local(dependency.fileName), bytes: bytes.length, sha256: hash(bytes),
        compilerTextSha256: hash(dependency.text) };
      if (dependency.text !== bytes.toString('utf8').replace(/^\uFEFF/, '')) {
        mismatches.push({ path: record.path, reason: 'COMPILER_TEXT_DIFFERS_FROM_DISK' });
      }
      graph.push(record);
    }
    graph.sort((a, b) => a.path.localeCompare(b.path));
    receipt.graphFiles = graph.length;
    receipt.sourceHashes = graph;
    const checked = graph.find(record => record.path === request.path);
    if (!checked) throw new Error('Target missing from checked source hashes: ' + request.path);
    receipt.sha256 = checked.sha256;
    receipt.compilerTextSha256 = checked.compilerTextSha256;
    receipt.bytes = checked.bytes;
    mismatches.push(...verifyDisk([...request.baseline, ...receipt.configuration.files, ...graph]));
    const formatted = ts.formatDiagnostics(diagnostics, host);
    if (formatted) console.error(formatted);
    finish(mismatches.length ? 'INCOMPLETE' : diagnostics.length ? 'FAIL' : 'PASS', {
      phase: 'FINISHED', diagnosticCount: diagnostics.length, targetDiagnosticCount: targetDiagnostics.length,
      globalDiagnosticCount: globalDiagnostics.length, diagnostics: formatted,
      diskRevalidation: { status: mismatches.length ? 'FAIL' : 'PASS', checkedFiles: graph.length, mismatches },
      ...(mismatches.length ? { reason: 'CHECKED_INPUT_CHANGED' } : {}) });
  } catch (error) {
    console.error(errorText(error));
    finish('INCOMPLETE', { reason: 'CHECK_EXCEPTION', error: errorText(error) });
  }
}

function coordinate(options) {
  mkdirSync(output, { recursive: true });
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + process.pid;
  const attempt = resolve(output, 'typescript-per-file/attempts', runId);
  mkdirSync(attempt, { recursive: true });
  const summaryFile = resolve(attempt, 'summary.json');
  let previous = null;
  if (existsSync(latestFile)) {
    const bytes = readFileSync(latestFile);
    const archive = resolve(attempt, 'previous-latest.json');
    writeFileSync(archive, bytes);
    previous = { ...fingerprint(archive), note: 'Exact previous JSON, not a result of this run.' };
  }
  const summary = { runner: 'per-file-v263', runId, status: 'RUNNING', startedAt: new Date().toISOString(),
    scope, heapLimitMiBPerChild: options.heapLimitMiB, firstOnly: options.firstOnly, concurrency: 1, previousResult: previous,
    priorGroupedRerun: { status: 'INCOMPLETE', exitCode: 137, heapLimitMiB: 1792,
      graphFiles: 1669, producedNewResultJson: false,
      evidence: 'Coordinator observed exit 137 before output. The old nullable diagnostic JSON predates that rerun; it is retained separately, not relabelled as a current result.' },
    historicalDiagnostics: [], records: [], remaining: [], stopped: null };
  const publish = () => { atomicJson(summaryFile, summary); atomicJson(latestFile, summary); };
  // Publish before discovering targets, importing TypeScript or starting any child.
  publish();
  const allInputs = new Map();
  const conflictingInputs = [];
  const mergeInputs = records => {
    for (const record of records) {
      const earlier = allInputs.get(record.path);
      if (earlier && earlier.sha256 !== record.sha256) {
        conflictingInputs.push({ path: record.path, earlier: earlier.sha256, later: record.sha256 });
      } else allInputs.set(record.path, record);
    }
  };
  try {
    summary.historicalDiagnostics = ['typescript-changed-files-initial.json',
      'typescript-changed-files-initial.log.gz', 'diagnostic-preservation.json']
      .map(name => resolve(output, name)).filter(existsSync).map(fingerprint);
    const targets = changedTargets();
    if (!targets.length) throw new Error('No changed production files to check');
    summary.targets = targets;
    summary.targetCount = targets.length;
    summary.remaining = [...targets];
    const baseline = [...new Set([script, configFile, resolve(root, 'tsconfig.json'), ...targets.map(path => resolve(root, path))])].map(fingerprint);
    summary.baseline = baseline;
    mergeInputs(baseline);
    publish();
    for (const [index, path] of targets.entries()) {
      const stem = String(index + 1).padStart(2, '0') + '-' + path.replace(/[^a-zA-Z0-9_.-]/g, '_');
      const receiptFile = resolve(attempt, stem + '.json');
      const requestFile = resolve(attempt, stem + '.request.json');
      const stdoutFile = resolve(attempt, stem + '.stdout.log');
      const stderrFile = resolve(attempt, stem + '.stderr.log');
      atomicJson(requestFile, { runId, path, receiptFile, baseline, heapLimitMiB: options.heapLimitMiB });
      summary.current = { path, index: index + 1, receipt: local(receiptFile) };
      publish();
      console.log(JSON.stringify({ status: 'RUNNING', index: index + 1, total: targets.length, path, heapLimitMiB: options.heapLimitMiB }));
      const stdout = openSync(stdoutFile, 'w'), stderr = openSync(stderrFile, 'w');
      let child;
      try {
        child = spawnSync(process.execPath, ['--max-old-space-size=' + options.heapLimitMiB, script, '--child', requestFile],
          { cwd: root, stdio: ['ignore', stdout, stderr] });
      } finally { closeSync(stdout); closeSync(stderr); }
      let receipt;
      try { receipt = JSON.parse(readFileSync(receiptFile, 'utf8')); }
      catch { receipt = { runner: 'per-file-v263', runId, path, status: 'INCOMPLETE', reason: 'MISSING_OR_INVALID_CHILD_RECEIPT' }; }
      const exitMatches = receipt.status === 'PASS' && child.status === 0 || receipt.status === 'FAIL' && child.status === 1;
      if (child.error || child.signal || !exitMatches) {
        receipt = { ...receipt, status: 'INCOMPLETE', reason: child.signal ? 'CHILD_SIGNAL' : child.error ? 'CHILD_SPAWN_ERROR' : receipt.reason ?? 'CHILD_EXIT_WITHOUT_COMPLETE_RESULT',
          exitCode: child.status, signal: child.signal, ...(child.error ? { error: errorText(child.error) } : {}),
          finishedAt: new Date().toISOString() };
        atomicJson(receiptFile, receipt);
      }
      mergeInputs([...(receipt.configuration?.files ?? []), ...(receipt.sourceHashes ?? [])]);
      const record = { path, status: receipt.status, receipt: fingerprint(receiptFile),
        stdout: fingerprint(stdoutFile), stderr: fingerprint(stderrFile), exitCode: child.status, signal: child.signal,
        ...(receipt.sha256 ? { sha256: receipt.sha256, compilerTextSha256: receipt.compilerTextSha256 } : {}),
        diagnosticCount: receipt.diagnosticCount ?? null, graphFiles: receipt.graphFiles ?? null,
        milliseconds: receipt.milliseconds ?? null, maximumRssKiB: receipt.maximumRssKiB ?? null,
        ...(receipt.reason ? { reason: receipt.reason } : {}) };
      summary.records.push(record);
      summary.remaining = targets.slice(index + 1);
      delete summary.current;
      console.log(JSON.stringify(record));
      if (receipt.status === 'INCOMPLETE' || receipt.stopRemaining || conflictingInputs.length) {
        summary.stopped = { path, reason: receipt.reason ?? (conflictingInputs.length ? 'INPUT_HASH_CONFLICT' : 'CHILD_INCOMPLETE'),
          exitCode: child.status, signal: child.signal, remainingNotRun: [...summary.remaining] };
        publish();
        break;
      }
      if (options.firstOnly && summary.remaining.length) {
        summary.stopped = { path, reason: 'FIRST_FILE_ONLY_REQUESTED', remainingNotRun: [...summary.remaining] };
        publish();
        break;
      }
      publish();
    }
    const mismatches = verifyDisk([...allInputs.values()]);
    const finalTargets = changedTargets();
    const targetsUnchanged = JSON.stringify(finalTargets) === JSON.stringify(targets);
    summary.diskRevalidation = { status: mismatches.length || conflictingInputs.length || !targetsUnchanged ? 'FAIL' : 'PASS',
      checkedFiles: allInputs.size, mismatches, conflictingInputs, targetsUnchanged,
      ...(targetsUnchanged ? {} : { finalTargets }) };
    summary.checkedInputManifest = local(resolve(attempt, 'checked-inputs.json'));
    atomicJson(resolve(attempt, 'checked-inputs.json'), [...allInputs.values()].sort((a, b) => a.path.localeCompare(b.path)));
    summary.completedFileCount = summary.records.filter(record => record.status === 'PASS' || record.status === 'FAIL').length;
    summary.diagnosticCount = summary.records.reduce((sum, record) => sum + (record.diagnosticCount ?? 0), 0);
    summary.hasFailures = summary.records.some(record => record.status === 'FAIL');
    summary.status = summary.remaining.length || summary.records.some(record => record.status === 'INCOMPLETE') || summary.diskRevalidation.status !== 'PASS'
      ? 'INCOMPLETE' : summary.hasFailures ? 'FAIL' : 'PASS';
  } catch (error) {
    summary.status = 'INCOMPLETE';
    summary.error = errorText(error);
    console.error(summary.error);
  }
  summary.finishedAt = new Date().toISOString();
  publish();
  console.log(JSON.stringify({ status: summary.status, runId, completedFileCount: summary.completedFileCount ?? 0,
    targetCount: summary.targetCount ?? 0, remaining: summary.remaining, receipt: local(summaryFile) }));
  process.exitCode = summary.status === 'PASS' ? 0 : summary.status === 'FAIL' ? 1 : 2;
}

if (process.argv[2] === '--child') await checkFile(process.argv[3]);
else coordinate(parseOptions(process.argv.slice(2)));
