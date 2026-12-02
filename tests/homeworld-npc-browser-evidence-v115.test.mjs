import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {loadBrowserEvidenceV115, browserEvidenceColumnsV115, browserEvidenceQaRowsV115} from '../scripts/homeworld-npc-browser-evidence-v115.mjs';

const sourceCommit = '2'.repeat(40), evidenceCommit = 'a'.repeat(40), imageSha = '3'.repeat(64);
const npcId = 'ash-marches:service:hall', scenario = 'ash-marches-service-hall-desktop';
const src = '/game/imports/v85/library/' + imageSha + '.png';
const actor = {npcId, sourcePath: src, sourceSha256: imageSha,
  fallbackSourcePath: '/game/homeworld/v84/npcs/herald/12.png', fallbackSourceSha256: '4'.repeat(64)};
const image = () => ({identity: npcId, src, complete: true, naturalWidth: 1024, naturalHeight: 1536,
  frame: '0', moving: 'false', motion: 'single-pose-static', width: 100});
const capture = label => ({scenario, label, file: scenario + '-' + label + '.png', sha256: '5'.repeat(64),
  bytes: 123, sourceCommit, status: 'CAPTURED_UNREVIEWED_ART', technicalStatus: 'PASS_DOM_STABILITY',
  before: {image: image()}, after: {image: image()}});
const sourceHashes = [{file: 'app/game/example.ts', sha256: '6'.repeat(64)}];
const village = () => ({
  sourceCommit, status: 'FAIL', executionMode: 'development', sourceBefore: sourceHashes, sourceAfter: sourceHashes,
  scenarioResults: [{scenario, npcId, sourceCommit, status: 'PASS_BEHAVIORAL_NATIVE_DEVELOPMENT'}],
  fixtures: [{scenario, npcId, sourceCommit}], checks: [{scenario, name: 'identity', status: 'PASS', sourceCommit}],
  nativeSources: [{npcId, src, sha256: imageSha}, {npcId, src: actor.fallbackSourcePath, sha256: actor.fallbackSourceSha256}],
  captures: [capture('native-body'), capture('service-dialogue')],
  scenarioFailures: [], pageErrors: [], consoleErrors: [], workerErrors: [], networkErrors: [],
});
function materialize(t, entries) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'npc-browser-proof-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  fs.mkdirSync(path.join(root, 'reports'));
  const reports = entries.map(({id, report, format = 'villages-v115', ...overrides}) => {
    const bytes = Buffer.from(JSON.stringify(report));
    fs.writeFileSync(path.join(root, 'reports', id + '.json'), bytes);
    const gitPath = 'outputs/proof/' + id + '.json';
    return {id, format, localPath: 'reports/' + id + '.json', sourceCommit, evidenceCommit, gitPath,
      sourceUrl: 'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/' + evidenceCommit + '/' + gitPath,
      sha256: createHash('sha256').update(bytes).digest('hex'), ...overrides};
  });
  fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify({schemaVersion: 1, reports}));
  return {root, manifestFile: 'manifest.json', actors: [actor]};
}

test('an individual village scenario may pass while its report remains FAIL; duplicated native-source identities join by source too', t => {
  const records = loadBrowserEvidenceV115(materialize(t, [{id: 'first', report: village()}]));
  assert.equal(records[0].passed, true);
  assert.equal(records[0].nativeSourceSha256, imageSha);
  assert.equal(browserEvidenceColumnsV115(records, npcId).browserQa, 'passed-scenarios-at-recorded-source');
  assert.equal(browserEvidenceQaRowsV115(records)[0].overallReportStatus, 'FAIL');
  assert.equal(browserEvidenceQaRowsV115(records)[0].scope, sourceCommit);
  assert.equal(browserEvidenceColumnsV115(records, npcId).humanArtReview, undefined);
});

test('missing capture, false identity, wrong pixel hash and failed scenario checks remain pending', t => {
  for (const change of [
    report => {report.captures = [];},
    report => {report.captures[0].after.image.identity = 'another-person';},
    report => {report.captures[1].status = 'NOT_A_VALID_CAPTURE';},
    report => {report.captures[1].before.image.src = actor.fallbackSourcePath;},
    report => {report.captures[1].after.image.src = actor.fallbackSourcePath;},
    report => {report.nativeSources[0].sha256 = 'f'.repeat(64);},
    report => {report.checks[0].status = 'FAIL';},
    report => {report.scenarioResults[0].status = 'FAIL';},
  ]) {
    const report = village(); change(report);
    const records = loadBrowserEvidenceV115(materialize(t, [{id: 'case', report}]));
    assert.equal(records[0].passed, false);
    assert.equal(browserEvidenceColumnsV115(records, npcId).browserQa, 'pending-scenarios-at-recorded-source');
  }
});

test('report digest, immutable URL, tested commit and unchanged source files are mandatory', t => {
  for (const overrides of [
    {sha256: '0'.repeat(64)}, {sourceUrl: 'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/main/report.json'},
    {sourceCommit: 'b'.repeat(40)},
  ]) assert.throws(() => loadBrowserEvidenceV115(materialize(t, [{id: 'bad', report: village(), ...overrides}])));
  const drift = village(); drift.sourceAfter = [{file: 'app/game/example.ts', sha256: '0'.repeat(64)}];
  assert.throws(() => loadBrowserEvidenceV115(materialize(t, [{id: 'drift', report: drift}])));
});

test('a later PASS clears a failed scenario only through explicit supersession of the same actor and scenario', t => {
  const failed = village(); failed.scenarioResults[0].status = 'FAIL'; failed.captures = [];
  const first = {id: 'first', report: failed}, later = {id: 'retry', report: village()};
  const unmarked = loadBrowserEvidenceV115(materialize(t, [first, later]));
  assert.equal(browserEvidenceColumnsV115(unmarked, npcId).browserQa, 'pending-scenarios-at-recorded-source');
  const replaced = loadBrowserEvidenceV115(materialize(t, [first, {...later, supersedes: ['first']}]));
  assert.equal(browserEvidenceColumnsV115(replaced, npcId).browserQa, 'passed-scenarios-at-recorded-source');
  assert.equal(browserEvidenceQaRowsV115(replaced)[0].status, 'superseded');
  assert.equal(replaced[0].sourceResultStatus, 'FAIL', 'the original evidence is retained');
});

test('a declared network-fault pass never becomes proof of the normal clan appearance', t => {
  const report = village(); report.scenarioResults[0].status = 'PASS_DECLARED_FAULT';
  report.captures = [capture('native-static-fallback')];
  for (const point of ['before', 'after']) report.captures[0][point].image.src = actor.fallbackSourcePath;
  const records = loadBrowserEvidenceV115(materialize(t, [{id: 'fault', report}]));
  assert.equal(records[0].passed, true);
  assert.equal(browserEvidenceColumnsV115(records, npcId).browserQa, 'declared-fault-scope-only');
});

test('capital checkpoints require their own fixture, eight checks, stable observation and two captures', t => {
  const names = ['paints its real static source on the right floor', 'source proportions follow the actual scene camera',
    'native body can reach its non-solid post', 'native E opens the correct worker conversation',
    'extra-1', 'extra-2', 'extra-3', 'extra-4'];
  const pose = {src, x: 1, y: 2, level: '0', moving: 'false', role: 'herald', width: 1024, frame: '0', motion: 'single-pose-static'};
  const report = {sourceCommit, mode: 'development', passed: true, sourceBefore: sourceHashes, sourceAfter: sourceHashes,
    fixtures: [{id: npcId}], observations: [{id: npcId, source: pose, after: {...pose}}],
    checks: names.map(name => ({name: npcId + ' ' + name, passed: true,
      ...(name === names[1] ? {detail: {expectedSource: {src, sha256: imageSha}}} : {})})),
    captures: ['native-source', 'conversation'].map(kind => ({id: npcId, file: 'person-' + kind + '.png', sha256: '5'.repeat(64), bytes: 123})),
    errors: [], consoleErrors: [], httpErrors: [], failedRequests: []};
  report.checks.push(...['All ten source scenarios completed', 'No page or console error', 'No failed native asset request', 'QA preserves product sources'].map(name => ({name, passed: true})));
  const options = materialize(t, [{id: 'capital', report, format: 'capital-v115'}]);
  assert.equal(loadBrowserEvidenceV115(options)[0].passed, true);
  report.checks[0].passed = false;
  assert.equal(loadBrowserEvidenceV115(materialize(t, [{id: 'capital-failed', report, format: 'capital-v115'}]))[0].passed, false);
});
