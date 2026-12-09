#!/usr/bin/env node
/** Full mounted HuntCanvas controls, then bounded native combat ticks in pause.
 * Encounter admission and missing-art fallbacks are explicit fixture conditions.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.resolve(process.env.YAUTJA_COMPANION_BROWSER_OUTPUT ?? '/tmp/yautja-companion-browser-v27');
await fs.mkdir(out, { recursive: true });
const bundle = await build({
  absWorkingDir: root, entryPoints: ['tests/browser/companion-melee-v27.fixture.jsx'],
  bundle: true, write: false, jsx: 'automatic', platform: 'browser', outfile: 'fixture.js', logLevel: 'silent',
  plugins: [{ name: 'actual-companion-runtime-exports', setup(builder) {
    builder.onResolve({ filter: /^companion-melee-native-v27$/ }, () => ({ path: 'actual-hunt', namespace: 'companion-v27' }));
    builder.onLoad({ filter: /.*/, namespace: 'companion-v27' }, async () => ({
      loader: 'tsx', resolveDir: path.join(root, 'app/game'),
      contents: await fs.readFile(path.join(root, 'app/game/HuntCanvas.tsx'), 'utf8') +
        '\nexport const __companionMeleeQaV27 = { makeEnemy, createAiBrain, companionPlayerState, updateHuntInsertionCompanions };\n',
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js'));
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'));
assert.ok(js);
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Compagnons V27</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#101916;color:#e3e9df;font:15px system-ui}main>header{padding:12px}h1{font-size:20px}canvas{max-width:100%;height:auto}button{cursor:pointer}button:focus-visible{outline:3px solid #ffdd88}</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
let missingAssetRequests = 0;
const server = createServer((request, response) => {
  if (request.url === '/') { response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); response.end(html); }
  else if (request.url === '/fixture.js') { response.writeHead(200, { 'Content-Type': 'text/javascript' }); response.end(js.contents); }
  else if (request.url === '/fixture.css') { response.writeHead(200, { 'Content-Type': 'text/css' }); response.end(css?.contents ?? ''); }
  else { missingAssetRequests++; response.writeHead(404); response.end(); }
});
const results = [], errors = [], captures = [];
let browser;
const scenario = async (name, action) => {
  try { await action(); results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`); }
  catch (error) { results.push({ name, status: 'FAIL', error: String(error.stack ?? error) }); console.error(`FAIL ${name}: ${error.message}`); }
};

try {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const address = server.address(); assert.ok(address && typeof address === 'object');
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1120, height: 900 } });
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${address.port}/`);
  await page.bringToFront();
  await page.waitForFunction(() => document.querySelector('canvas')?.__huntQaState);
  await page.getByRole('button', { name: 'Commencer la chasse', exact: true }).click();
  await page.waitForFunction(() => window.__companionMeleeBrowserV27.state().elapsed > 0);
  await page.locator('summary').filter({ hasText: 'Triade · ordres et état' }).click();
  const card = page.locator('[data-hunt-companion-id="karhek"]');
  const readout = card.locator('[data-hunt-companion-close-kit-v27]');
  const expectMeleeStatus = async (reason, label) => {
    // The paused native loop still publishes UI snapshots. Wait for that real
    // React update instead of reading the fixture's state as a proxy for text.
    const status = card.locator(`[data-hunt-companion-melee-status-v27][data-melee-reason="${reason}"]`);
    await status.waitFor({ state: 'visible' });
    assert.match(await status.textContent(), label);
  };
  const read = () => page.evaluate(() => window.__companionMeleeBrowserV27.state());
  const capture = async name => {
    const file = `${name}.png`;
    await page.locator('[data-hunt-trio="true"]').screenshot({ path: path.join(out, file), animations: 'disabled' });
    captures.push({ file, bytes: (await fs.stat(path.join(out, file))).size });
  };

  await scenario('mounted pointer controls switch the real companion order and equipped weapon', async () => {
    for (const [label, order, weapon, slot] of [
      ['Tenir', 'hold', 'Lames de poignet', 1],
      ['Suivre', 'follow', 'Combistick', 0],
      ['Couvrir', 'guard', 'Combistick', 0],
    ]) {
      await card.getByRole('button', { name: new RegExp(label === 'Tenir' ? 'tenir la position' : label.toLowerCase(), 'i') }).click();
      await page.waitForFunction(expected => window.__companionMeleeBrowserV27.state().members[0].order === expected, order);
      assert.match(await readout.textContent(), new RegExp(weapon));
      const current = await read();
      assert.equal(current.members[0].weaponSlot, slot);
      assert.ok(current.persistenceCount > 0, 'the native command emits a persistence callback');
    }
    await capture('triad-orders-desktop');
  });

  await page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
  await page.waitForFunction(() => window.__companionMeleeBrowserV27.state().paused);
  await scenario('order clicks in the real pause menu preserve an existing attack cooldown', async () => {
    await page.evaluate(() => window.__companionMeleeBrowserV27.seed());
    await card.getByRole('button', { name: /couvrir/i }).click();
    const first = await page.evaluate(() => window.__companionMeleeBrowserV27.tick(0));
    assert.equal(first.enemies[0].health, 91);
    assert.ok(first.members[0].attackCooldown > 0);
    await expectMeleeStatus('recovering', /Reprend sa garde/);
    await card.getByRole('button', { name: /tenir la position/i }).click();
    assert.match(await readout.textContent(), /Lames de poignet/);
    await card.getByRole('button', { name: /suivre/i }).click();
    assert.match(await readout.textContent(), /Combistick/);
    const second = await page.evaluate(() => window.__companionMeleeBrowserV27.tick(0));
    assert.equal(second.enemies[0].health, first.enemies[0].health);
    assert.equal(second.members[0].attackCooldown, first.members[0].attackCooldown);
    assert.equal(second.paused, true);
    await expectMeleeStatus('recovering', /Reprend sa garde/);
  });

  for (const blocker of ['player', 'partner']) await scenario(`native browser combat waits for the ${blocker} to clear the strike corridor`, async () => {
    const seeded = await page.evaluate(value => window.__companionMeleeBrowserV27.seed({ blocker: value }), blocker);
    await card.getByRole('button', { name: /couvrir/i }).click();
    const blocked = await page.evaluate(() => window.__companionMeleeBrowserV27.tick(0));
    assert.equal(blocked.enemies[0].health, 100);
    assert.equal(blocked.members[0].attackCooldown, 0);
    assert.equal(blocked.player.health, seeded.player.health);
    assert.equal(blocked.members[1].health, seeded.members[1].health);
    assert.equal(blocked.members[0].x, seeded.members[0].x, 'safety does not teleport the attacker');
    await expectMeleeStatus(blocker === 'player' ? 'player-in-lane' : 'ally-in-lane',
      blocker === 'player' ? /Dégage sa trajectoire pour le laisser frapper/
        : /Attend que son équipier dégage la trajectoire/);
    await page.evaluate(() => window.__companionMeleeBrowserV27.clearBlocker());
    const clear = await page.evaluate(() => window.__companionMeleeBrowserV27.tick(0));
    assert.equal(clear.enemies[0].health, 91);
    await expectMeleeStatus('recovering', /Reprend sa garde/);
  });

  await scenario('a clear alternate target remains attackable behind a blocked nearest target', async () => {
    const seeded = await page.evaluate(() => window.__companionMeleeBrowserV27.seed({ blocker: 'partner', secondEnemy: true }));
    await card.getByRole('button', { name: /couvrir/i }).click();
    await expectMeleeStatus('ready', /Prêt à frapper/);
    const current = await page.evaluate(() => window.__companionMeleeBrowserV27.tick(0));
    assert.equal(current.enemies.find(enemy => enemy.id === 'qa-v27-front').health, 100);
    assert.equal(current.enemies.find(enemy => enemy.id === 'qa-v27-clear').health, 91);
    assert.equal(current.members[0].x, seeded.members[0].x);
    await expectMeleeStatus('recovering', /Reprend sa garde/);
  });

  await scenario('keyboard activation updates the native readout at a narrow viewport', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    const hold = card.getByRole('button', { name: /tenir la position/i });
    await hold.focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__companionMeleeBrowserV27.state().members[0].order === 'hold');
    assert.match(await readout.textContent(), /Lames de poignet/);
    const bounds = await readout.boundingBox(); assert.ok(bounds && bounds.width <= 390);
    await capture('triad-orders-phone');
  });

  const sourceSha256 = {};
  for (const file of ['app/game/HuntCanvas.tsx', 'app/game/systems/huntInsertion.ts',
    'app/game/systems/companionCloseCombatV27.ts', 'tests/browser/companion-melee-v27.fixture.jsx',
    'scripts/qa-companion-melee-browser-v27.mjs']) {
    sourceSha256[file] = createHash('sha256').update(await fs.readFile(path.join(root, file))).digest('hex');
  }
  const report = {
    schemaVersion: 1, testedAt: new Date().toISOString(), browser: browser.version(),
    head: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    scope: 'Mounted production HuntCanvas, real briefing/pointer/keyboard handlers and persistence callback. Deterministic native companion updates on a declared encounter fixture inside the real pause menu. Missing assets use the normal renderer fallback. No full campaign, pixel-art fidelity or whole-mission validation.',
    sourceSha256, missingAssetRequests, results, errors, captures,
  };
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  assert.deepEqual(errors, []);
  assert.equal(results.filter(result => result.status !== 'PASS').length, 0);
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
