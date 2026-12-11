import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, process.env.BIOMASK_WORKSHOP_QA_OUTPUT ?? 'production/biomask-lifecycle-v2/workshop-browser');
const saveKey = 'yautja-biomask-workshop-v2-qa';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).trim();
await mkdir(output, { recursive: true });
const report = { status: 'RUNNING', generatedAt: new Date().toISOString(), head: git(['rev-parse', 'HEAD']),
  scope: 'Original workshop React panel, exact catalog sources, native presence resolvers, lifecycle and campaign reducers, and original campaign writer in an isolated browser fixture.',
  limitations: ['Starting funds, prior hunt events and station observations are declared fixtures. No played GameClient itinerary or combat hit detection is claimed.',
    'Preview is one static crop of the original mask source, with existing condition marks; no new art or cinematic fidelity certification.',
    'esbuild delivery does not certify Next production routing, server rendering or hydration.'],
  sources: {}, checks: [], captures: [], assets: [], missingResources: [], runtimeErrors: [], observations: {} };
let server, browser, page, failure;
try {
  const built = await build({ absWorkingDir: root, entryPoints: ['tests/browser/biomask-workshop-v2.fixture.tsx'],
    bundle: true, write: false, outfile: resolve(output, 'fixture.js'), format: 'iife', platform: 'browser', target: 'es2022',
    minify: true, jsx: 'automatic', logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.css': 'local-css' }, external: ['/game/*', '/assets/*'],
    plugins: [{ name: 'hash-executed-sources', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
        const bytes = readFileSync(args.path); report.sources[relative(root, args.path)] = hash(bytes);
        return { contents: bytes.toString(), loader: extname(args.path) === '.css' ? 'local-css' : extname(args.path).slice(1) };
      });
    } }] });
  stop();
  const files = new Map(built.outputFiles.map(file => ['/' + basename(file.path), file.contents]));
  report.bundleSha256 = hash(files.get('/fixture.js'));
  const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Biomask workshop QA</title><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#080e0c;color:#ddd;font-family:system-ui}body{padding:24px}.fixture-scope,.fixture-state{box-sizing:border-box;max-width:1080px;margin:0 auto 20px;padding:14px;border:1px solid #78694d;font-size:12px}.fixture-scope p{margin:8px 0}.fixture-scope label{display:inline-flex;gap:8px;align-items:center;margin:6px 12px 6px 0}.fixture-scope select,.fixture-scope button{padding:8px;background:#1a2c25;color:#ddd;border:1px solid #6b7965;border-radius:4px;max-width:100%}.fixture-scope output{display:block;margin-top:8px}.fixture-state{margin-top:20px}.fixture-state pre{overflow:auto;max-height:300px}@media(max-width:600px){body{padding:12px}.fixture-scope label{display:flex;flex-wrap:wrap}}</style><div id="root"></div><script src="/fixture.js"></script></html>';
  const cache = new Map(), mime = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  server = createServer((request, response) => {
    try {
      const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
      if (path === '/') { response.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }).end(html); return; }
      if (path === '/favicon.ico') { response.writeHead(204).end(); return; }
      if (files.has(path)) { response.writeHead(200, { 'content-type': mime[extname(path)] }).end(files.get(path)); return; }
      if (!cache.has(path)) {
        const bytes = readPublicAssetV252(root, path);
        if (!bytes) throw new Error('Tracked source unavailable');
        const blob = git(['rev-parse', `HEAD:public${decodeURIComponent(path)}`]);
        assert.equal(createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex'), blob);
        assert.ok(!bytes.subarray(0, 100).toString().startsWith('version https://git-lfs.github.com/spec/v1'));
        report.assets.push({ path, blob, sha256: hash(bytes), bytes: bytes.length }); cache.set(path, bytes);
      }
      response.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(cache.get(path));
    } catch (error) { report.missingResources.push({ path: request.url, reason: String(error) }); response.writeHead(404).end('Original source unavailable'); }
  });
  await new Promise(resolveJob => server.listen(0, '127.0.0.1', resolveJob));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] }); report.browser = browser.version();
  page = await browser.newPage({ viewport: { width: 1280, height: 1180 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  page.on('pageerror', error => report.runtimeErrors.push(String(error)));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  const panel = page.locator('[data-biomask-workshop="v2"]'); await panel.waitFor();
  const disk = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  const snapshot = () => page.locator('[data-qa-snapshot]').textContent().then(JSON.parse);
  const action = type => panel.locator(`[data-biomask-workshop-command="${type}"]`);
  const selectPiece = async id => { await panel.locator(`[data-biomask-workshop-piece="${id}"]`).click(); await readyPreview(); };
  const station = value => page.locator('[data-qa-station]').selectOption(value);
  const check = (name, value) => { assert.ok(value, name); report.checks.push({ name, passed: true }); console.log('ok: ' + name); };
  const readyPreview = async () => {
    await page.waitForFunction(() => document.querySelector('[data-biomask-workshop-preview]')?.getAttribute('data-biomask-workshop-preview') !== 'loading');
    assert.equal(await panel.locator('[data-biomask-workshop-preview]').getAttribute('data-biomask-workshop-preview'), 'ready');
    const opaque = await panel.locator('canvas').evaluate(canvas => { const rgba = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let n = 0; for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 128) n++; return n; });
    assert.ok(opaque > 1500, 'Original mask preview contains visible pixels');
  };
  const capture = async name => { await readyPreview(); const bytes = await panel.screenshot({ type: 'png' });
    const file = name + '.png'; await writeFile(resolve(output, file), bytes); report.captures.push({ file, sha256: hash(bytes), bytes: bytes.length }); };
  const waitBalance = balance => page.waitForFunction(({ key, balance }) => JSON.parse(localStorage.getItem(key)).profile.clanMarks === balance, { key: saveKey, balance });
  await readyPreview(); const initial = await disk();
  report.observations.initial = { marks: initial.profile.clanMarks, ledger: initial.biomaskCampaignV2, honor: initial.profile.honor, rank: initial.profile.rankId };
  check('Initial state contains the four declared returns, without workshop spending', initial.profile.clanMarks === 30 &&
    initial.biomaskCampaignV2.pieces.length === 4 && initial.biomaskCampaignV2.pieces.find(x => x.maskId === 'jungle').condition === 55);
  check('Remote opening offers diagnosis but disables the repair', await action('repair').isDisabled()); await capture('01-remote-diagnosis');
  await station('ship-far'); check('Ship room name alone grants no service outside real reach', await action('repair').isDisabled() && (await snapshot()).context.kind === 'remote');
  await station('ship-near'); check('The native ship service approach enables the exact five-mark quote', await action('repair').isEnabled() &&
    (await snapshot()).context.kind === 'ship-armory' && (await panel.locator('[data-biomask-workshop-price="repair"]').textContent()).startsWith('5'));
  await capture('02-confirmable-repair');
  const before = await disk();
  await page.locator('[data-qa-change-selection]').click();
  check('A newly selected unregistered mask is identified without creating or replacing a piece', await panel.locator('[data-biomask-workshop-unregistered]').isVisible() &&
    JSON.stringify((await disk()).biomaskCampaignV2) === JSON.stringify(before.biomaskCampaignV2));
  await page.locator('[data-qa-change-selection]').click();
  await page.locator('[data-qa-foreign-context]').check(); check('A foreign owner context cannot commission the repair', await action('repair').isDisabled()); await page.locator('[data-qa-foreign-context]').uncheck();
  await page.locator('[data-qa-foreign-ledger]').check(); check('A foreign ledger is refused without displaying a fresh replacement', await action('repair').count() === 0 && await panel.getByRole('alert').isVisible()); await page.locator('[data-qa-foreign-ledger]').uncheck();
  for (const [selector, value, label] of [['paused', true, 'Paused interface'], ['hunt-active', true, 'Suspended hunt'], ['accessible', false, 'Revoked workshop access']]) {
    await page.locator(`[data-qa-${selector}]`).setChecked(value); check(label + ' blocks the actual quote', await action('repair').isDisabled());
    await page.locator(`[data-qa-${selector}]`).setChecked(!value);
  }
  await page.locator('[data-qa-quota]').check(); await action('repair').click();
  await panel.locator('[data-biomask-workshop-feedback][data-outcome="error"]').waitFor();
  check('A real quota rejection changes neither durable balance nor wear nor displayed state', JSON.stringify(await disk()) === JSON.stringify(before) &&
    (await panel.locator('[data-biomask-workshop-condition]').textContent()).startsWith('55'));
  await capture('03-write-refused'); await page.locator('[data-qa-quota]').uncheck();
  const attempts = (await snapshot()).attempts;
  await action('repair').evaluate(button => { button.click(); button.click(); }); await waitBalance(25);
  const repaired = await disk();
  check('Two immediate clicks produce one paid repair and one confirmed receipt', (await snapshot()).attempts === attempts + 1 &&
    repaired.biomaskCampaignV2.pieces.find(x => x.maskId === 'jungle').condition === 100 && repaired.biomaskCampaignV2.lastWorkshop.cost === 5 &&
    repaired.biomaskCampaignV2.revision === before.biomaskCampaignV2.revision + 1 && repaired.biomaskCampaignV2.lastWorkshop.location === 'ship-armory');
  await capture('04-repaired'); await page.reload({ waitUntil: 'domcontentloaded' }); await panel.waitFor(); await readyPreview();
  check('Reload preserves the exact repaired piece, balance and receipt', (await disk()).profile.clanMarks === 25 &&
    JSON.stringify((await disk()).biomaskCampaignV2) === JSON.stringify(repaired.biomaskCampaignV2));
  await selectPiece('wolf'); await station('forge-foreign'); check('A foreign Homeworld position does not attest physical workshop presence', (await snapshot()).context.kind === 'remote' && await action('repair').isDisabled());
  await station('forge-far'); check('The forge interior alone does not grant service outside the real point reach', (await snapshot()).context.kind === 'remote' && await action('repair').isDisabled());
  await station('forge-obstructed'); check('A close but obstructed forge observation is rejected by the original walkability resolver', (await snapshot()).context.kind === 'remote' && await action('repair').isDisabled());
  await station('forge-near'); check('The true forge service point enables the broken-shell quote', (await snapshot()).context.kind === 'homeworld-forge' &&
    await action('repair').isEnabled() && (await panel.locator('[data-biomask-workshop-price="repair"]').textContent()).startsWith('10'));
  await capture('05-broken-shell'); await action('repair').click(); await waitBalance(15);
  check('A broken recovered shell is repaired by the original transaction and campaign writer', (await disk()).biomaskCampaignV2.pieces.find(x => x.maskId === 'wolf').condition === 100 &&
    (await disk()).biomaskCampaignV2.lastWorkshop.location === 'homeworld-forge');
  await selectPiece('feral'); check('The lost mask cannot be repaired before availability is restored', await action('repair').isDisabled() && await action('restore').isEnabled());
  await capture('06-unavailable-model'); await action('restore').click(); await waitBalance(9);
  let saved = await disk();
  check('Reconstitution charges six marks once and preserves the exact damaged identity and piece count', saved.biomaskCampaignV2.pieces.length === 4 &&
    saved.biomaskCampaignV2.pieces.find(x => x.maskId === 'feral').condition === 32 && saved.biomaskCampaignV2.pieces.find(x => x.maskId === 'feral').disposition === 'carried' &&
    saved.biomaskCampaignV2.lastWorkshop.cost === 6 && saved.biomaskCampaignV2.lastWorkshop.command.type === 'restore');
  await capture('07-available-still-damaged'); await action('repair').click(); await waitBalance(2);
  await selectPiece('city'); check('Insufficient funds show the real six-mark quote and disable spending', await action('repair').isDisabled() &&
    (await panel.locator('[data-biomask-workshop-price="repair"]').textContent()).startsWith('6') && (await panel.innerText()).includes('Il manque 4 marques'));
  await capture('08-insufficient-balance'); saved = await disk();
  check('Workshop transactions leave rank, honor and the other damaged piece unchanged', saved.profile.honor === initial.profile.honor && saved.profile.rankId === initial.profile.rankId &&
    saved.biomaskCampaignV2.pieces.find(x => x.maskId === 'city').condition === 40);
  await page.reload({ waitUntil: 'domcontentloaded' }); await panel.waitFor(); await selectPiece('city');
  check('A second full reload retains the two repairs, paid reconstitution and unhealed fourth piece', JSON.stringify((await disk()).biomaskCampaignV2) === JSON.stringify(saved.biomaskCampaignV2) && (await disk()).profile.clanMarks === 2);
  await panel.locator('[data-biomask-workshop-piece="wolf"]').focus(); await page.keyboard.press('Enter');
  check('Keyboard activation examines another owned mask without an equipment or payment mutation', await panel.locator('[data-biomask-workshop-piece="wolf"]').getAttribute('aria-pressed') === 'true' &&
    JSON.stringify((await disk()).biomaskCampaignV2) === JSON.stringify(saved.biomaskCampaignV2));
  await selectPiece('city'); await page.setViewportSize({ width: 390, height: 1000 }); await capture('09-mobile-workshop');
  report.observations.mobileViewport = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  check('The production panel and fixture fit the mobile viewport without horizontal overflow', report.observations.mobileViewport.document <= report.observations.mobileViewport.viewport);
  report.observations.final = await snapshot(); assert.deepEqual(report.runtimeErrors, []); assert.deepEqual(report.missingResources, []);
  report.status = 'PASS';
} catch (error) {
  failure = error; report.status = 'FAIL'; report.failure = String(error);
  if (page) { report.failureText = (await page.locator('body').innerText().catch(() => '')).slice(0, 9000);
    await page.screenshot({ path: resolve(output, 'failure.png'), fullPage: true }).catch(() => {}); }
} finally {
  stop(); await browser?.close();
  if (server) { server.closeAllConnections(); await new Promise(resolveJob => server.close(resolveJob)); }
  report.sourceChangesDuringRun = Object.keys(report.sources).filter(path => hash(readFileSync(resolve(root, path))) !== report.sources[path]);
  if (report.sourceChangesDuringRun.length) { report.status = 'FAIL'; failure ??= new Error('Executed sources changed during this run'); }
  await writeFile(resolve(output, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify({ status: report.status, checks: report.checks.length, captures: report.captures.length, assets: report.assets.length,
  sources: Object.keys(report.sources).length, sourceChangesDuringRun: report.sourceChangesDuringRun, errors: report.runtimeErrors,
  missingResources: report.missingResources, failure: report.failure }, null, 2));
if (failure) { console.error(failure); process.exitCode = 1; }
