/** Native React/Chromium fixture. Exercises the production ClanShipHub, spatial
 * controller, art and pure service engine with an isolated persistence adapter.
 * It does not certify the GameClient campaign integration or canonical fidelity. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const root = fileURLToPath(new URL('../', import.meta.url));
const directory = process.env.HUNT_SUPPORT_QA_OUTPUT_DIR ?? path.join(root, 'docs/gameplay');
const work = path.join(root, 'work-local/hunt-support-facilities-v2-browser');
const report = { schemaVersion: 3, scope: 'Real ClanShipHub/Interior/components and service engine, including Wolf field supplies; isolated localStorage fixture, not production campaign persistence or canon certification.',
  status: 'RUNNING', assertions: [], browserErrors: [], failedRequests: [], loadedArt: [], screenshots: [] };
let server, browser, page;
await fs.mkdir(work, { recursive: true });
await fs.mkdir(directory, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ['scripts/qa-hunt-support-facilities-v2.client.tsx'],
  bundle: true, format: 'iife', platform: 'browser', target: 'es2022', write: false, outfile: path.join(work, 'review.js'),
  external: ['/game/*', '/assets/*'], minify: true, define: { 'process.env.NODE_ENV': '"production"' } });
const routes = new Map(bundle.outputFiles.map(file => [`/${path.basename(file.path)}`, file.contents]));
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/review.css"><title>Volière et baie — QA native</title><style>
*{box-sizing:border-box}body{margin:0;background:#061012;color:#e3e7df;font:14px/1.5 Arial,sans-serif}main{max-width:1456px;padding:24px;margin:auto}[data-clan-ship-status]{position:relative;inset:auto;min-height:850px}.qa-heading{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;padding:0 6px 16px}.qa-heading h1{font-size:24px;margin:6px 0}.qa-heading p{margin:4px 0}.qa-heading small{font-size:10px;letter-spacing:.13em;color:#aac0a5}.qa-heading button{padding:10px;margin:4px;border:1px solid #6c8379;border-radius:6px;background:#1a302c;color:#e4eedf;min-height:44px}.qa-heading>p{width:100%;font-size:11px}@media(max-width:600px){main{padding:8px}.qa-heading{padding:8px}.qa-heading h1{font-size:20px}}
</style></head><body><div id="review"></div><script src="/review.js"></script></body></html>`;
async function snapshot() { return page.evaluate(() => window.HuntSupportFacilitiesReviewV2.snapshot()); }
async function assertRoom(room) { await page.waitForFunction(room => document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-room') === room, room, { timeout: 25000 }); }
async function approach(room) {
  await page.locator(`[data-clan-ship-room-target="${room}"]`).click();
  await assertRoom(room);
  await page.waitForFunction(room => document.querySelector(`[data-interior-service="${room}"]`)?.getAttribute('data-interior-ready') === 'true' &&
    document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-moving') === 'false', room, { timeout: 15000 });
}
async function openPanel() { await page.locator('[data-interior-world]').focus(); await page.keyboard.press('KeyE');
  await page.locator('[data-hunt-support-facility-panel][open] [data-support-facility-unit]').first().waitFor(); }
async function screenshot(name, selector = '[data-interior-viewport]') {
  await page.locator(selector).evaluate(node => Promise.all(Array.from(node.querySelectorAll('img'), img => img.decode())));
  const file = path.join(directory, name); await page.locator(selector).screenshot({ path: file }); report.screenshots.push(path.relative(root, file));
}
function pass(name) { report.assertions.push(name); console.log(`PASS ${name}`); }
try {
  server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
      if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); response.end(html); return; }
      if (routes.has(pathname)) { response.writeHead(200, { 'Content-Type': pathname.endsWith('.css') ? 'text/css' : 'text/javascript' }); response.end(routes.get(pathname)); return; }
      const file = path.resolve(root, 'public', `.${pathname}`);
      if (!file.startsWith(path.join(root, 'public') + path.sep)) throw new Error('Invalid public path');
      const bytes = await fs.readFile(file);
      response.writeHead(200, { 'Content-Type': ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' })[path.extname(file)] ?? 'application/octet-stream' }); response.end(bytes);
    } catch { response.writeHead(404); response.end('Missing fixture asset'); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browserArgs = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--js-flags=--max-old-space-size=768',
    ...(process.env.HUNT_SUPPORT_QA_SINGLE_PROCESS === '1' ? ['--no-zygote', '--single-process'] : [])];
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? '/usr/bin/chromium', headless: true,
    args: browserArgs });
  report.browser = browser.version();
  report.browserArgs = browserArgs;
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => report.browserErrors.push(error.message));
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => { if (response.status() >= 400) report.failedRequests.push({ url: response.url(), status: response.status() });
    if (response.ok() && response.url().includes('/assets/hunt-support-facilities-v2/')) report.loadedArt.push(new URL(response.url()).pathname); });
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort('blockedbyclient'));
  await page.goto(origin, { waitUntil: 'load' }); await page.waitForSelector('[data-clan-interior]');
  assert.equal(await page.locator('[data-clan-ship-room-target]').count(), 9);
  await screenshot('hunt-support-facilities-v3-hangar.png');
  pass('nine-room navigation and native historical hangar');
  await approach('voliere'); const initial = await snapshot();
  assert.equal(initial.docking.roomId, 'voliere');
  await screenshot('hunt-support-facilities-v3-aviary.png');
  pass('physical route from hangar to aviary and real service approach');
  await openPanel();
  assert.match(await page.locator('[data-hunt-support-facility-panel]').innerText(), /Préparer et équiper/);
  await page.locator('[data-support-facility-action="heal"]').click();
  const paid = await snapshot(); assert.equal(paid.clanMarks, initial.clanMarks - 4); assert.equal(paid.state.operation.type, 'heal');
  await page.waitForFunction(() => window.HuntSupportFacilitiesReviewV2.snapshot().state.operation?.remainingSeconds < 11, null, { timeout: 4000 });
  await screenshot('hunt-support-facilities-v3-care-panel.png', '[data-hunt-support-facility-panel]');
  pass('real heal quote, single charge and progression with service panel focus');
  await page.locator('[data-qa-pause]').click(); const paused = await snapshot();
  await page.waitForTimeout(1200); assert.deepEqual((await snapshot()).state, paused.state);
  await page.locator('[data-qa-pause]').click();
  pass('pause freezes saved service state');
  await page.waitForFunction(() => window.HuntSupportFacilitiesReviewV2.snapshot().state.operation === null, null, { timeout: 15000 });
  const healed = await snapshot(); assert.equal(healed.state.animals['clan-wing-scout-original'].health, 55);
  assert.equal(healed.state.animals['clan-wing-scout-original'].id, initial.state.animals['clan-wing-scout-original'].id);
  assert.equal(healed.state.animals['clan-wing-scout-original'].endurance, 0.6); assert.equal(healed.clanMarks, paid.clanMarks);
  pass('heal completion preserves animal identity and endurance without a second charge');
  await page.locator('[data-support-facility-exit]').click();
  const actorBefore = Number(await page.locator('[data-clan-interior]').getAttribute('data-interior-actor-x'));
  await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(650); await page.keyboard.up('ArrowLeft');
  const actorAfter = Number(await page.locator('[data-clan-interior]').getAttribute('data-interior-actor-x'));
  assert.ok(actorBefore - actorAfter > 60, `keyboard distance ${actorBefore - actorAfter}`);
  pass('closing the panel restores physical keyboard movement');
  await approach('reconnaissance'); await screenshot('hunt-support-facilities-v3-drone-bay.png'); await openPanel();
  await page.locator('[data-support-facility-action="recharge"]').click();
  const recharge = await snapshot(); assert.equal(recharge.state.operation.type, 'recharge'); assert.equal(recharge.clanMarks, healed.clanMarks - 2);
  await page.waitForFunction(() => window.HuntSupportFacilitiesReviewV2.snapshot().state.operation?.remainingSeconds < 5, null, { timeout: 4000 });
  await page.locator('[data-support-facility-exit]').click();
  await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(700); await page.keyboard.up('ArrowLeft');
  const away = await snapshot(); assert.ok(Math.abs(Number(await page.locator('[data-clan-interior]').getAttribute('data-interior-actor-x')) - 760) > 64);
  await page.waitForTimeout(1200); assert.deepEqual((await snapshot()).draft, away.draft);
  pass('physical departure from the workbench stops the service clock');
  // Rejected writes are observable on a real room transition, with no teleport.
  await page.locator('[data-qa-write-failure]').click();
  await page.locator('[data-clan-ship-room-target="hangar"]').click();
  await page.waitForTimeout(3500); assert.equal((await snapshot()).docking.roomId, 'reconnaissance');
  await page.locator('[data-hunt-support-facility-panel] > summary').click();
  await page.locator('[data-support-checkpoint-retry]').waitFor();
  const failedCheckpoint = await snapshot();
  await page.locator('[data-support-checkpoint-retry]').click();
  assert.deepEqual((await snapshot()).state, failedCheckpoint.state);
  await page.locator('[data-qa-write-failure]').click();
  await page.locator('[data-support-checkpoint-retry]').click();
  assert.equal((await snapshot()).blocked, false);
  assert.equal((await snapshot()).clanMarks, failedCheckpoint.clanMarks);
  await page.locator('[data-support-facility-exit]').click();
  await page.locator('[data-interior-world]').focus(); await page.keyboard.press('KeyE'); await assertRoom('hangar');
  pass('a refused checkpoint blocks the doorway; explicit retry confirms it without paying twice');
  await approach('reconnaissance');
  await page.waitForFunction(() => window.HuntSupportFacilitiesReviewV2.snapshot().state.operation === null, null, { timeout: 10000 });
  const charged = await snapshot(); assert.equal(charged.state.machines['falconer-drone'].resource, 1);
  assert.equal(charged.state.machines['falconer-drone'].health, 20); assert.equal(charged.clanMarks, recharge.clanMarks);
  await page.locator('[data-field-supply-case="closed"] img').first().waitFor();
  await openPanel(); await page.locator('[data-field-supply-case="open"] img').first().waitFor();
  assert.equal(await page.locator('[data-field-supply-case-item="wolf-cleaner"]').count(), 0);
  await page.locator('[data-field-supply-restock="wolf-cleaner"][data-field-supply-quantity="1"]').click();
  const oneDose = await snapshot();
  assert.equal(oneDose.fieldSupplies.supplies['wolf-cleaner'], 1);
  assert.equal(oneDose.clanMarks, charged.clanMarks - 3);
  await page.locator('[data-field-supply-case-item="wolf-cleaner"]').waitFor();
  await page.locator('[data-field-supply-restock="wolf-trace-syringe"][data-field-supply-quantity="2"]').click();
  const provisioned = await snapshot();
  assert.equal(provisioned.fieldSupplies.supplies['wolf-trace-syringe'], 3);
  assert.equal(provisioned.clanMarks, oneDose.clanMarks - 4);
  assert.ok(await page.locator('[data-field-supply-restock="wolf-trace-syringe"][data-field-supply-quantity="1"]').isDisabled());
  await screenshot('field-supply-v3-case-open.png');
  await screenshot('field-supply-v3-panel.png', '[data-field-supply-panel]');
  pass('Wolf case opens at the post; real stock, single purchases, capacity and separate visible contents');
  // Leave the actual open details mounted until the physical room transition.
  // Re-entering the same post must not inherit its old open-case state.
  await approach('hangar');
  assert.equal(await page.locator('[data-hunt-support-facility-panel]').count(), 0);
  assert.equal(await page.locator('[data-field-supply-case]').count(), 0);
  await approach('reconnaissance');
  assert.equal(await page.locator('[data-hunt-support-facility-panel]').evaluate(panel => panel.open), false);
  await page.locator('[data-field-supply-case="closed"] img').first().waitFor();
  await openPanel(); await page.locator('[data-field-supply-case="open"] img').first().waitFor();
  await page.locator('[data-qa-pause]').click();
  await page.locator('[data-field-supply-case="closed"] img').first().waitFor();
  assert.equal(await page.locator('[data-hunt-support-facility-panel]').evaluate(panel => panel.open), true);
  for (const button of await page.locator('[data-field-supply-restock]').all()) assert.ok(await button.isDisabled());
  await page.locator('[data-qa-pause]').click();
  await page.locator('[data-field-supply-case="open"] img').first().waitFor();
  const afterCaseReturn = await snapshot();
  assert.deepEqual(afterCaseReturn.fieldSupplies, provisioned.fieldSupplies);
  assert.equal(afterCaseReturn.clanMarks, provisioned.clanMarks);
  pass('leaving an open post clears the case on return; pause closes it and resume preserves every supply and mark');
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('[data-clan-interior]'); const resumed = await snapshot();
  assert.deepEqual(resumed.state, provisioned.state); assert.deepEqual(resumed.fieldSupplies, provisioned.fieldSupplies);
  assert.equal(resumed.clanMarks, provisioned.clanMarks); assert.equal(resumed.docking.roomId, 'reconnaissance');
  pass('recharge completion and fixture reload keep battery, health, marks and room');
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const left = page.locator('[data-interior-move="left"]'); await left.scrollIntoViewIfNeeded(); const rect = await left.boundingBox();
  const mobileBefore = Number(await page.locator('[data-clan-interior]').getAttribute('data-interior-actor-x'));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }] });
  await page.waitForTimeout(650); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const mobileAfter = Number(await page.locator('[data-clan-interior]').getAttribute('data-interior-actor-x'));
  assert.ok(mobileBefore - mobileAfter > 60, `touch distance ${mobileBefore - mobileAfter}`);
  await approach('voliere'); await page.locator('[data-interior-interact]').click(); await page.locator('[data-hunt-support-facility-panel][open]').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'mobile viewport overflow');
  await screenshot('hunt-support-facilities-v3-mobile.png', '[data-clan-ship-status]');
  pass('real touch movement, room return, service buttons and 390px mobile layout');
  report.loadedArt = [...new Set(report.loadedArt)].sort(); assert.equal(report.loadedArt.length, 6);
  assert.deepEqual(report.browserErrors, []); assert.deepEqual(report.failedRequests, []);
  report.finalState = await snapshot(); report.status = 'PASS';
} catch (error) {
  report.status = 'FAIL'; report.error = error instanceof Error ? error.stack : String(error); process.exitCode = 1;
  if (page) { try { await page.screenshot({ path: path.join(work, 'failure.png'), fullPage: true }); report.failureSnapshot = await snapshot(); } catch {} }
} finally {
  await browser?.close(); if (server) await new Promise(resolve => server.close(resolve));
  await fs.mkdir(directory, { recursive: true }); await fs.writeFile(path.join(directory, 'hunt-support-facilities-v3-browser-qa.json'), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify({ status: report.status, assertions: report.assertions.length, browserErrors: report.browserErrors,
  failedRequests: report.failedRequests, error: report.error, screenshots: report.screenshots }, null, 2));
