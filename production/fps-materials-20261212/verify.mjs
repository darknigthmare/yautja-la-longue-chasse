/** Read-only verification from the repository root, offline after checkout.
 * This verifies bytes and the recorded renderer matrix. Rerun the separate
 * browser scripts or regression command to evaluate the current behaviour. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const path = 'production/fps-materials-20261212/';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const digest = async (file, hash) => {
  const bytes = await readFile(file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, file);
};
const checks = await read(path + 'checks.json');
for (const [file, hash] of Object.entries(checks.sha256)) await digest(file, hash);
const gallery = await read(path + 'qa/report.json');
const hosts = await read(path + 'hosts/report.json');
for (const report of [gallery, hosts]) {
  assert.equal(report.passed, true);
  assert.deepEqual(report.errors, []);
  assert.equal(report.baseline, checks.baseline);
}
assert.equal(gallery.sheets.length, 9);
assert.equal(hosts.captures.length, 16);
assert.equal(hosts.checks.length, 27);
for (const sheet of gallery.sheets) await digest(path + 'qa/' + sheet.file, sheet.sha256);
for (const shot of hosts.captures) await digest(path + 'hosts/' + shot.file, shot.sha256);
for (const [file, hash] of Object.entries(gallery.runs.after.changed)) await digest(file, hash);
for (const [file, hash] of Object.entries(hosts.sourceSha256)) {
  if (file.startsWith('app/') || file.startsWith('tests/') || file.startsWith('scripts/')) await digest(file, hash);
}
await digest('scripts/qa-fps-materials-20261212.mjs', gallery.scriptSha256);
await digest(path + 'generated-assets.json', gallery.manifestSha256);
const registry = 'app/game/data/fpsReferenceViewmodelsV1.json';
await digest(registry, gallery.registrySha256);
const { entries } = await read(registry);
assert.equal(entries.length, 39);
assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
assert.equal(gallery.runs.before.checks.length, 117);
assert.equal(gallery.runs.after.checks.length, 117);
for (const pose of entries) {
  await digest('public' + pose.src, pose.sourceSha256);
  const uses = gallery.runs.after.checks.filter(row => row.foreground === pose.id && row.sources.includes(pose.src));
  assert.deepEqual(uses.map(row => row.format).sort(), ['desktop', 'portrait-tall', 'reference-4x3'], pose.id);
  for (const use of uses) assert.equal(use.repeatDifference, 0);
}
const terrain = await read(path + 'terrain.json');
await digest('public' + terrain.src, terrain.sha256);
assert.ok(hosts.captures.some(shot => shot.sample.terrain?.painted && shot.sample.terrain.src === terrain.src));
console.log('39 vues en 3 formats, 9 planches, 16 captures de jeu et empreintes vérifiées.');
