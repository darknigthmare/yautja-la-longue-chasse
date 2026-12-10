/** Run the native V272 full receiver and two-client browser gates in isolation.
 * V277 observes each vision input and latches real overlapping voices after
 * completed native renders, before reading those bounded witnesses back.
 * No source transform, retries, packet-clock rewrite or admission relaxation.
 * All native public bytes are served by the original pinned Git servers. */
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {createWriteStream} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve, join} from 'node:path';
import {createHash} from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, process.env.ISLES_CONTINUATION_REPORT_DIR ?? 'production/phg-mimicry-arsenal-20261209/v277/isles/isolated');
const selected = process.argv.find(argument => argument.startsWith('--case='))?.slice(7) ?? 'all';
assert.ok(['all', 'receiver', 'multiclient'].includes(selected), 'Use --case=receiver|multiclient|all');
const specifications = [
  {id: 'receiver', script: 'scripts/qa-isles-vocal-v272.mjs', variable: 'ISLES_VOCAL_REPORT_DIR', expected: 13},
  {id: 'multiclient', script: 'scripts/qa-isles-multiclient-v272.mjs', variable: 'ISLES_MULTICLIENT_REPORT_DIR', expected: 21},
].filter(item => selected === 'all' || selected === item.id);
await mkdir(out, {recursive: true});
const sha256 = value => createHash('sha256').update(value).digest('hex');
const report = {
  schema: 1, status: 'INCOMPLETE', createdAt: new Date().toISOString(), selected,
  sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim(),
  runnerSha256: sha256(await readFile(fileURLToPath(import.meta.url))),
  thresholdsUnchanged: {voiceStartAgeMs: 250, poseFreshMs: 750, maskFlashDurationMs: 560},
  scope: 'Native V272 receiver13 and multiclient21 recipes with V277 observed vision-input sequencing and bounded completed-render voice witnesses, complete native scenes, real transport and audio; one attempt per selected suite.',
  limits: ['Software Chromium does not establish target-device FPS.', 'Gameplay and timing proofs do not certify artistic or franchise sound fidelity.'],
  cases: [],
};

for (const specification of specifications) {
  const directory = join(out, specification.id);
  await mkdir(directory, {recursive: true});
  const stdout = createWriteStream(join(directory, 'stdout.log'));
  const stderr = createWriteStream(join(directory, 'stderr.log'));
  const startedAt = new Date().toISOString();
  console.log(`The Isles V277: starting ${specification.id}, expected ${specification.expected} native checks.`);
  const result = await new Promise(resolveResult => {
    const child = spawn(process.execPath, [specification.script], {
      cwd: root, env: {...process.env, [specification.variable]: directory}, stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.pipe(stdout); child.stderr.pipe(stderr);
    let launchError = null;
    child.once('error', error => { launchError = String(error); });
    child.once('close', (exitCode, signal) => resolveResult({exitCode, signal, launchError}));
  });
  await Promise.all([stdout, stderr].map(stream => stream.closed ? undefined : new Promise(resolveClose => stream.once('close', resolveClose))));
  let native = null, readError = null;
  try { native = JSON.parse(await readFile(join(directory, 'verification.json'), 'utf8')); }
  catch (error) { readError = String(error); }
  const passed = native?.checks?.filter(check => check.status === 'PASS').length ?? 0;
  const complete = result.exitCode === 0 && !result.launchError && native?.status === 'PASS' && passed === specification.expected &&
    native.checks.length === specification.expected && !(native.errors?.length) && !(native.changedDuringRun?.length);
  const item = {...specification, startedAt, finishedAt: new Date().toISOString(), ...result,
    status: complete ? 'PASS' : 'FAIL', passed, observedChecks: native?.checks?.length ?? 0,
    expectedChecks: specification.expected, notReached: Math.max(0, specification.expected - (native?.checks?.length ?? 0)),
    nativeStatus: native?.status ?? null, errors: native?.errors?.length ?? null,
    nativeAssets: native?.nativeAssets?.assets?.length ?? null, readError,
    failure: native?.failure ?? null, report: specification.id + '/verification.json'};
  report.cases.push(item);
  console.log(`The Isles V277: ${specification.id} ${item.status}, ${passed}/${specification.expected}, exit=${result.exitCode}, signal=${result.signal ?? 'none'}.`);
  if (!complete) {
    const tail = (await readFile(join(directory, 'stderr.log'), 'utf8')).split('\n').slice(-14);
    for (const line of tail) console.error(line.slice(0, 1200));
  }
  report.finishedAt = new Date().toISOString();
  report.status = report.cases.length === specifications.length && report.cases.every(item => item.status === 'PASS') ? 'PASS' : 'INCOMPLETE';
  await writeFile(join(out, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
}
if (report.status !== 'PASS') process.exitCode = 1;
console.log(JSON.stringify({status: report.status, selected, cases: report.cases.map(item => ({id: item.id, status: item.status, passed: item.passed, expected: item.expected})), output: out}));
