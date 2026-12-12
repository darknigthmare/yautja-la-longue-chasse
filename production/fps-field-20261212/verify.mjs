/** Run from this revision's root. The full browser passes remain independent. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = 'production/fps-field-20261212';
const bytes = file => readFileSync(root + file);
const json = file => JSON.parse(bytes(file).toString());
const hash = file => createHash('sha256').update(bytes(file)).digest('hex');
const check = (file, digest) => assert.equal(hash(file), digest, file);
const registry = 'app/game/data/fpsReferenceViewmodelsV1.json';
const assets = dir + '/generated-assets.json';
const { sourceCommit, entries } = json(assets);
const active = json(registry).entries;
const qa = json(dir + '/qa/report.json'), hosts = json(dir + '/hosts/report.json');
for (const run of [qa, hosts]) {
  assert.equal(run.baseline, sourceCommit);
  assert.equal(run.passed, true);
  assert.deepEqual(run.errors, []);
}
check('scripts/qa-fps-field-20261212.mjs', qa.scriptSha256);
check(registry, qa.registrySha256);
check(assets, qa.manifestSha256);
for (const [file, digest] of Object.entries(qa.runs.after.changed)) check(file, digest);
for (const [file, digest] of Object.entries(hosts.sourceSha256)) check(file, digest);
assert.equal(active.length, 72);
assert.equal(entries.length, 33);
assert.deepEqual(qa.paintedIds.toSorted(), active.map(v => v.id).sort());
assert.deepEqual(qa.paintedNewSources.toSorted(), entries.map(v => v.src).sort());
for (const entry of entries) {
  check('public' + entry.src, entry.sha256);
  const pose = active.find(p => p.src === entry.src);
  assert.equal(pose.sourceSha256, entry.sha256);
  assert.equal(pose.visualIds[0], entry.visualId);
}
for (const run of [qa.runs.before, qa.runs.after]) {
  assert.equal(run.checks.length, 333);
  for (const sample of run.checks) assert.equal(sample.repeatDifference, 0);
}
assert.equal(qa.sheets.length, 15);
assert.equal(hosts.captures.length, 16);
assert.equal(new Set(hosts.captures.map(c => c.file)).size, hosts.captures.length);
for (const sheet of qa.sheets) check(dir + '/qa/' + sheet.file, sheet.sha256);
for (const capture of hosts.captures) check(dir + '/hosts/' + capture.file, capture.sha256);
for (const host of ['native', 'isles']) for (const mode of ['fixed', 'mobile']) {
  const hostMode = host === 'isles' ? 'fps-' + mode : mode;
  assert.ok(hosts.captures.some(c => c.file.startsWith(host + '-') && c.sample.mode === hostMode));
}
const results = json(dir + '/checks.json');
for (const [file, digest] of Object.entries(results.sha256)) check(dir + '/' + file, digest);
assert.equal(results.browser.gameChecks, hosts.checks.length);
assert.equal(results.browser.gameCaptures, hosts.captures.length);
const portrait = json(dir + '/portrait.json');
assert.equal(portrait.sourceCommit, sourceCommit);
assert.equal(portrait.all.unresolved, 0);
assert.equal(portrait.all.poses, active.filter(e => e.sourceBore).length);
assert.ok(portrait.after.maxHandStepPixels < portrait.before.maxHandStepPixels);
console.log('Verified', active.length, 'poses,', qa.sheets.length, 'comparisons,', hosts.captures.length, 'captures and', hosts.checks.length, 'host checks.');
