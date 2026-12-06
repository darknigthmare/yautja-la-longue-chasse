import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const repository = 'darknigthmare/yautja-la-longue-chasse';
const commitPattern = /^[a-f0-9]{40}$/;
const shaPattern = /^[a-f0-9]{64}$/;
const localPath = value => typeof value === 'string' && value.length > 0 && !path.isAbsolute(value)
  && value.split(/[\\/]/).every(part => part && part !== '.' && part !== '..');
const sourceKeys = source => ['src', 'x', 'y', 'level', 'moving', 'role', 'width', 'frame', 'motion']
  .map(key => [key, source?.[key]]);
const captureValid = capture => capture && typeof capture.file === 'string' && /^[A-Za-z0-9._-]+\.png$/.test(capture.file)
  && shaPattern.test(capture.sha256) && Number.isInteger(capture.bytes) && capture.bytes > 0;
const unexpected = error => !error.expectedFailure && !error.closing;
const unique = values => [...new Set(values)];

function stableSources(report) {
  const sources = entries => {
    assert(Array.isArray(entries) && entries.length > 0, 'Evidence must record sourceBefore/sourceAfter');
    const seen = new Set();
    return entries.map(entry => {
      assert(localPath(entry.file) && shaPattern.test(entry.sha256) && !seen.has(entry.file), 'Invalid or duplicate evidence source hash');
      seen.add(entry.file);
      return [entry.file, entry.sha256];
    }).sort(([a], [b]) => a.localeCompare(b));
  };
  assert.deepEqual(sources(report.sourceBefore), sources(report.sourceAfter), 'Evidence changed product sources during the run');
}

function villageScenarios(report) {
  assert(Array.isArray(report.scenarioResults), 'Villages evidence requires scenarioResults');
  return report.scenarioResults.map(result => {
    const {npcId, scenario} = result;
    const checks = (report.checks ?? []).filter(check => check.scenario === scenario);
    const captures = (report.captures ?? []).filter(capture => capture.scenario === scenario);
    const fixture = (report.fixtures ?? []).filter(item => item.scenario === scenario && item.npcId === npcId);
    const fault = result.status === 'PASS_DECLARED_FAULT';
    const native = captures.find(capture => capture.label === (fault ? 'native-static-fallback' : 'native-body'));
    const secondary = captures.find(capture => capture.label === (npcId.includes(':specialist:') ? 'trade-completed' : 'service-dialogue'));
    const imageBefore = native?.before?.image, imageAfter = native?.after?.image;
    const capturedIdentity = imageBefore?.identity === npcId && imageAfter?.identity === npcId
      && imageBefore?.complete === true && imageAfter?.complete === true
      && imageBefore?.src === imageAfter?.src
      && imageBefore?.naturalWidth > 0 && imageBefore?.naturalHeight > 0
      && imageBefore?.frame === '0' && imageAfter?.frame === '0'
      && imageBefore?.motion === 'single-pose-static' && imageAfter?.motion === 'single-pose-static'
      && imageBefore?.moving === 'false' && imageAfter?.moving === 'false';
    const source = (report.nativeSources ?? []).find(item => item.npcId === npcId && item.src === imageBefore?.src);
    const stableCapture = native?.technicalStatus === 'PASS_DOM_STABILITY'
      && native?.status === 'CAPTURED_UNREVIEWED_ART' && captureValid(native) && capturedIdentity
      && JSON.stringify(sourceKeys(imageBefore)) === JSON.stringify(sourceKeys(imageAfter))
      && native.sourceCommit === report.sourceCommit;
    const completeCaptureSet = fault ? stableCapture : stableCapture && secondary
      && captureValid(secondary) && secondary.technicalStatus === 'PASS_DOM_STABILITY'
      && secondary.status === 'CAPTURED_UNREVIEWED_ART'
      && secondary.before?.image?.src === imageBefore?.src && secondary.after?.image?.src === imageBefore?.src
      && secondary.sourceCommit === report.sourceCommit && secondary.before?.image?.identity === npcId
      && secondary.after?.image?.identity === npcId;
    const failed = (report.scenarioFailures ?? []).some(item => item.scenario === scenario)
      || ['pageErrors', 'consoleErrors', 'workerErrors', 'networkErrors'].some(key =>
        (report[key] ?? []).some(error => unexpected(error) && (!error.scenario || error.scenario === scenario)));
    const passed = ['PASS_BEHAVIORAL_NATIVE_DEVELOPMENT', 'PASS_DECLARED_FAULT'].includes(result.status)
      && result.sourceCommit === report.sourceCommit && fixture.length === 1
      && fixture[0].sourceCommit === report.sourceCommit && checks.length > 0
      && checks.every(check => check.status === 'PASS' && check.sourceCommit === report.sourceCommit)
      && !failed && completeCaptureSet && (fault || source?.sha256 && shaPattern.test(source.sha256));
    return {
      npcId, scenario, passed: Boolean(passed), fault, sourcePath: imageBefore?.src ?? '',
      sourceResultStatus: result.status, nativeSourceSha256: source?.sha256 ?? '', captures: captures.filter(captureValid),
      reason: passed ? 'individual-scenario-checks-and-stable-identity-capture'
        : 'scenario-incomplete-failed-or-missing-stable-identity-capture',
    };
  });
}

function capitalScenarios(report) {
  assert(Array.isArray(report.observations), 'Capital evidence requires observations');
  const globals = ['All ten source scenarios completed', 'No page or console error',
    'No failed native asset request', 'QA preserves product sources'];
  const globalClean = report.passed === true && globals.every(name =>
    report.checks?.some(check => check.name === name && check.passed === true))
    && ['errors', 'consoleErrors', 'httpErrors', 'failedRequests'].every(key => Array.isArray(report[key]) && report[key].length === 0);
  return report.observations.map(observation => {
    const npcId = observation.id, prefix = npcId + ' ';
    const checks = (report.checks ?? []).filter(check => check.name.startsWith(prefix));
    const fixture = (report.fixtures ?? []).filter(item => item.id === npcId);
    const captures = (report.captures ?? []).filter(capture => capture.id === npcId);
    const required = ['paints its real static source on the right floor', 'source proportions follow the actual scene camera',
      'native body can reach its non-solid post', 'native E opens the correct worker conversation'];
    const sourceCheck = checks.find(check => check.name === prefix + 'source proportions follow the actual scene camera');
    const expected = sourceCheck?.detail?.expectedSource;
    const source = observation.source, after = observation.after;
    const passed = globalClean && fixture.length === 1 && checks.length >= 8
      && required.every(name => checks.some(check => check.name === prefix + name && check.passed === true))
      && checks.every(check => check.passed === true)
      && captures.length === 2 && captures.every(captureValid)
      && captures.some(capture => capture.file.endsWith('-native-source.png'))
      && captures.some(capture => capture.file.endsWith('-conversation.png'))
      && JSON.stringify(sourceKeys(source)) === JSON.stringify(sourceKeys(after))
      && source?.moving === 'false' && source?.motion === 'single-pose-static' && source?.frame === '0'
      && expected?.src === source?.src && shaPattern.test(expected?.sha256 ?? '');
    return {
      npcId, scenario: 'capital-post:' + npcId, passed: Boolean(passed), fault: false,
      sourcePath: source?.src ?? '', sourceResultStatus: passed ? 'PASS_INDIVIDUAL_CAPITAL_CHECKS' : 'INCOMPLETE_INDIVIDUAL_CAPITAL_CHECKS',
      nativeSourceSha256: expected?.sha256 ?? '', captures: captures.filter(captureValid),
      reason: passed ? 'eight-or-more-individual-checks-stable-source-and-two-captures'
        : 'capital-checkpoint-missing-complete-individual-proof',
    };
  });
}

/** Read materialized Git reports only. This module never fetches a URL or
 * rewrites evidence. A SHA-pinned report and exact tested commit are required;
 * screenshot hashes are cited from the report, not rehashed without PNG files.
 * A report's global status never creates per-actor passes. */
export function loadBrowserEvidenceV115({root, manifestFile, actors}) {
  if (!manifestFile) return [];
  const readLocal = file => {
    assert(localPath(file), 'Evidence paths must be relative to the project');
    const absolute = fs.realpathSync(path.resolve(root, file)), base = fs.realpathSync(root);
    assert(absolute.startsWith(base + path.sep), 'Evidence path escapes project');
    assert(fs.statSync(absolute).size <= 10 * 1024 * 1024, 'Evidence JSON exceeds 10 MiB');
    return fs.readFileSync(absolute);
  };
  const manifest = JSON.parse(readLocal(manifestFile).toString('utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert(Array.isArray(manifest.reports) && manifest.reports.length > 0, 'Browser evidence manifest requires reports');
  const actorById = new Map(actors.map(actor => [actor.npcId, actor]));
  const knownReports = new Set(), records = [];
  for (const entry of manifest.reports) {
    assert(typeof entry.id === 'string' && /^[a-z0-9-]+$/.test(entry.id) && !knownReports.has(entry.id), 'Invalid or duplicate report ID');
    assert(commitPattern.test(entry.sourceCommit) && commitPattern.test(entry.evidenceCommit), 'Evidence must pin tested and containing Git commits separately');
    assert(localPath(entry.gitPath) && /^[A-Za-z0-9._/-]+\.json$/.test(entry.gitPath), 'Invalid Git report path');
    assert.equal(entry.sourceUrl, 'https://github.com/' + repository + '/blob/' + entry.evidenceCommit + '/' + entry.gitPath, 'Evidence URL must pin the exact repository blob');
    assert(shaPattern.test(entry.sha256), 'Report SHA256 is required');
    const bytes = readLocal(entry.localPath);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, 'Materialized report SHA256 mismatch');
    const report = JSON.parse(bytes.toString('utf8'));
    assert.equal(report.sourceCommit, entry.sourceCommit, 'Report tested sourceCommit differs from manifest');
    stableSources(report);
    const supersedes = entry.supersedes ?? [];
    assert(Array.isArray(supersedes) && supersedes.every(id => knownReports.has(id)), 'Supersession may reference earlier supplied reports only');
    const scenarios = entry.format === 'villages-v115' ? villageScenarios(report)
      : entry.format === 'capital-v115' ? capitalScenarios(report) : null;
    assert(scenarios && scenarios.length > 0, 'Unsupported or empty browser evidence report format');
    const keys = new Set();
    for (const scenario of scenarios) {
      assert(typeof scenario.npcId === 'string' && scenario.npcId.length > 0
        && typeof scenario.scenario === 'string' && scenario.scenario.length > 0, 'Scenario must carry its explicit identity');
      const key = scenario.npcId + '\u0000' + scenario.scenario;
      assert(!keys.has(key), 'Duplicate scenario identity within one report'); keys.add(key);
      const actor = actorById.get(scenario.npcId);
      const expectedPath = scenario.fault ? actor?.fallbackSourcePath : actor?.sourcePath;
      const expectedHash = scenario.fault ? actor?.fallbackSourceSha256 : actor?.sourceSha256;
      const passed = scenario.passed && Boolean(actor) && expectedPath === scenario.sourcePath
        && shaPattern.test(expectedHash ?? '') && scenario.nativeSourceSha256 === expectedHash;
      const captures = scenario.captures.map(capture => ({
        file: capture.file, sha256: capture.sha256,
        url: entry.sourceUrl.slice(0, entry.sourceUrl.lastIndexOf('/') + 1) + capture.file,
      }));
      for (const previous of records) if (previous.npcId === scenario.npcId
        && previous.scenario === scenario.scenario && supersedes.includes(previous.reportId) && !previous.supersededBy) {
        previous.supersededBy = entry.id;
      }
      records.push({
        ...scenario, passed, reportId: entry.id, sourceCommit: entry.sourceCommit,
        evidenceCommit: entry.evidenceCommit, sourceUrl: entry.sourceUrl, reportSha256: entry.sha256,
        overallReportStatus: report.status ?? (report.passed === true ? 'PASS' : 'FAIL'),
        executionMode: report.executionMode ?? report.mode ?? 'unspecified',
        reason: !actor ? 'identity-not-in-exported-cast'
          : expectedPath !== scenario.sourcePath || expectedHash !== scenario.nativeSourceSha256
            ? 'captured-source-differs-from-current-registered-source' : scenario.reason,
        captures, supersededBy: '',
      });
    }
    knownReports.add(entry.id);
  }
  return records;
}

export function browserEvidenceColumnsV115(records, npcId) {
  const relevant = records.filter(record => record.npcId === npcId && !record.supersededBy);
  if (!relevant.length) return {browserQa: 'not-recorded-by-this-export'};
  const pending = relevant.some(record => !record.passed);
  const behavioralPass = relevant.some(record => record.passed && !record.fault);
  return {
    browserQa: pending ? 'pending-scenarios-at-recorded-source'
      : behavioralPass ? 'passed-scenarios-at-recorded-source' : 'declared-fault-scope-only',
    browserQaPassedScenarios: relevant.filter(record => record.passed).length,
    browserQaPendingScenarios: relevant.filter(record => !record.passed).length,
    browserQaSourceCommits: unique(relevant.map(record => record.sourceCommit)).join('; '),
    browserQaReportUrls: unique(relevant.map(record => record.sourceUrl)).join('; '),
    browserQaScenarios: relevant.map(record => record.scenario + '=' + (record.passed ? 'PASS' : 'PENDING')).join('; '),
    browserQaCaptureUrls: unique(relevant.flatMap(record => record.captures.map(capture => capture.url))).join('; '),
    browserQaCaptureSha256: unique(relevant.flatMap(record => record.captures.map(capture => capture.sha256))).join('; '),
    browserQaLimits: 'Recorded development checkpoints and capture metadata only; tested commits retained; no current-revision, production, human-art or canonical certification inferred.',
  };
}

export function browserEvidenceQaRowsV115(records) {
  return records.map(record => ({
    id: 'browser:' + record.reportId + ':' + record.scenario,
    level: 'browser-scenario', status: record.supersededBy ? 'superseded'
      : record.passed ? 'passed-at-recorded-source' : 'pending',
    npcId: record.npcId, scenario: record.scenario, scope: record.sourceCommit,
    evidence: record.sourceUrl, evidenceCommit: record.evidenceCommit, reportSha256: record.reportSha256,
    sourceResultStatus: record.sourceResultStatus, overallReportStatus: record.overallReportStatus,
    executionMode: record.executionMode, nativeSourceSha256: record.nativeSourceSha256, captureUrls: record.captures.map(capture => capture.url).join('; '),
    captureSha256: record.captures.map(capture => capture.sha256).join('; '),
    supersededBy: record.supersededBy, reason: record.reason,
    limits: 'Individual scenario only. Screenshot hashes are report references; no human art review or canonical approval. Historical reports remain unchanged.',
  }));
}
