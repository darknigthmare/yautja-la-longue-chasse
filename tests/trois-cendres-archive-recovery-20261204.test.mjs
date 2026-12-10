import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';
import { chromium } from 'playwright-core';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('production/archive-recovery-20261204/serment-des-trois-cendres.json', root), 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('la version 3 complète et ses 318 PNG sources correspondent aux atlas utilisés, sans recopier Jeu/', () => {
  assert.equal(manifest.archives.dlc.libraryVersion, 3);
  assert.deepEqual(manifest.summary.baselineComparison, { unchanged: 116, updated: 32, added: 115 });
  assert.equal(manifest.runtimeFiles.length, 263);
  const pngs = manifest.sourceFiles.filter(entry => entry.path.endsWith('.png'));
  assert.equal(pngs.length, 318);
  const runtime = new Map(manifest.runtimeFiles.map(entry => [entry.path, entry]));
  for (const entry of [...manifest.runtimeFiles, ...manifest.sourceFiles]) {
    const bytes = readFileSync(new URL(entry.path, root));
    assert.equal(bytes.length, entry.bytes, entry.path);
    assert.equal(digest(bytes), entry.sha256, entry.path);
  }
  for (const entry of pngs) {
    const bytes = readFileSync(new URL(entry.path, root));
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], entry.dimensions, entry.path);
    assert.equal(runtime.get(entry.runtimePath)?.sha256, entry.runtimeSha256, entry.path);
  }
  assert.equal(manifest.deduplicatedJeuFiles.length, 242);
  for (const entry of manifest.deduplicatedJeuFiles) {
    assert.equal(runtime.get(entry.existingRuntimePath)?.sha256, entry.sha256, entry.archivePath);
  }
  assert.equal(existsSync(new URL('art-source/archive-recovery-20261204/serment-des-trois-cendres/Jeu/', root)), false);
});

const executablePath = process.env.CHROMIUM_EXECUTABLE;
test('un ancien point de reprise sans gestes permet l’examen du masque et conserve le relevé après rechargement', {
  skip: executablePath ? false : 'Renseigner CHROMIUM_EXECUTABLE pour le scénario navigateur.',
  timeout: 60_000,
}, async t => {
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = new URL('public/dlc/serment-des-trois-cendres/index.html?chronique=test-recovery-20261204', root);
  const key = 'yautja.trois-cendres.v1.test-recovery-20261204';
  await page.goto(url.href);
  await page.evaluate(key => {
    const map = window.HuntTerrain.build(0, 0, window.CAMPAIGN[0].sectors[0], 0);
    const arrival = map.nodes[0];
    localStorage.setItem(key, JSON.stringify({
      v: 1, q: 0, s: 0, phase: 'field', ending: null, elapsed: 3,
      field: { player: { x: arrival.x, y: arrival.y, hp: 100, energy: 100, face: 0 }, clock: 1 },
      log: [], rewards: [], echoes: [], codex: [], contracts: { records: {} },
    }));
  }, key);
  await page.reload();
  await page.getByRole('button', { name: 'Reprendre la chronique', exact: true }).click();
  await page.locator('#action-interact').click();
  await page.getByRole('button', { name: 'Retourner le biomask', exact: true }).click();
  await page.getByRole('button', { name: 'Examiner la jugulaire', exact: true }).click();
  await page.getByRole('button', { name: 'Inscrire le témoignage', exact: true }).click();
  await page.reload();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  assert.equal(saved.v, 1);
  assert.equal(saved.q, 0);
  assert.equal(saved.s, 0);
  assert.equal(saved.field.nodes[0].done, true);
  assert.equal(saved.field.nodes[0].maskView, 2);
  assert.deepEqual(saved.gestures, {});
  assert.equal(saved.ending, null);
  assert.ok(saved.log.some(entry => entry.includes('La voix vient du biomask')));
  assert.deepEqual(errors, []);
});
