/** Real mounted HuntCanvas input/rAF. Admission/damage only are seeded in the
 * fixture; no exported stepGame/updateRites or direct simulation commands. */
import assert from 'node:assert/strict';
import {fixtureGlobalCssV94} from './lib/fixture-global-css-v94.mjs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baseOutput = resolve(root, process.env.HUNT_MOUNTED_QA_OUTPUT ?? 'production/hunt-feedback-v275/mounted');
await mkdir(baseOutput, { recursive: true });
const used = (await readdir(baseOutput)).filter(name => /^attempt\d+$/.test(name)).map(name => Number(name.slice(7)));
const attempt = `attempt${String(Math.max(0, ...used) + 1).padStart(2, '0')}`;
const out = resolve(baseOutput, attempt); await mkdir(out);
const hash = data => createHash('sha256').update(data).digest('hex');
const sources = {}, assets = new Map(), missing = new Set(), errors = [], httpErrors = [], checks = [], captures = [];
const report = { createdAt: new Date().toISOString(), attempt, scope: 'Mounted production HuntCanvas, real keyboard/pointer handlers and requestAnimationFrame. Controlled clear-ground encounter admission and native damage defeat; no complete campaign or film-exact voice claim.',
  instrumentation: 'A unique pre-rAF hook exposes read-only runtime handles. Only makeEnemy and damageEnemy are exported for the explicitly logged prey setup. Production vocal synthesis runs in a real AudioContext on a fixture effects bus; cue receipts and waveform RMS are observed.',
  styles: 'Production app/globals.css and imported component CSS are bundled. The build-only Tailwind import is omitted because Tailwind is not installed in the QA dependency cache; no HuntCanvas utility classes are rewritten.',
  baseCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), checks, captures, errors, httpErrors, passed: false };
let browser, server, page, failure, budgetTimer;
try {
  const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/hunt-feedback-mounted-v275.fixture.jsx'],
    bundle: true, write: false, format: 'esm', jsx: 'automatic', platform: 'browser', target: 'es2022',
    external: ['/game/*', '/assets/*'], outfile: '/tmp/hunt-mounted-v275/fixture.js', logLevel: 'silent',
    plugins: [{ name: 'mounted-hunt-source-evidence', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
        const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
        let contents = bytes.toString(); const extension = extname(args.path).slice(1);
        if (args.path === resolve(root, 'app/globals.css')) contents = fixtureGlobalCssV94(contents);
        if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
          const marker = '    const fixedStep = 1 / 60;';
          assert.equal(contents.split(marker).length, 2, 'one native lifecycle observation point');
          contents = contents.replace(marker, '    window.__onMountedFeedbackV275?.({get game(){return game;},input,get alive(){return alive;},get assetsReady(){return assetsLoaded;}});\n' + marker);
          contents += '\nexport const qaMountedFeedbackV275 = { makeEnemy, damageEnemy };\n';
        }
        return { contents, loader: extension === 'css' ? args.path.endsWith('.module.css') ? 'local-css' : 'css' : extension };
      });
    } }, { name: 'case-sensitive-biomask-modules', setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir, args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
    } }],
  });
  const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
  const css = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
  report.bundleSha256 = hash(js); report.cssSha256 = hash(css);
  const publicRoot = await realpath(resolve(root, 'public'));
  const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
  const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}main>header{padding:10px 24px}h1{font-size:20px}canvas{max-width:100%;height:auto}button{cursor:pointer}</style><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
  server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
      if (pathname === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); return; }
      if (pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      if (pathname === '/fixture.js' || pathname === '/fixture.css') {
        res.writeHead(200, { 'content-type': pathname.endsWith('.js') ? 'text/javascript' : 'text/css' }); res.end(pathname.endsWith('.js') ? js : css); return;
      }
      if (!/^\/(game|assets|audio|sprites)\//.test(pathname) || pathname.includes('\\')) throw Error('Not a native public path');
      const target = await realpath(resolve(publicRoot, '.' + pathname));
      if (!target.startsWith(publicRoot + sep)) throw Error('Outside native public root');
      const bytes = await readFile(target); assets.set(pathname, { path: relative(root, target), bytes: bytes.length, sha256: hash(bytes) });
      res.writeHead(200, { 'content-type': mime[extname(target)] ?? 'application/octet-stream' }); res.end(bytes);
    } catch { missing.add((req.url ?? '').split('?')[0]); res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  report.browserArgs = ['--no-sandbox', '--disable-dev-shm-usage'];
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', args: report.browserArgs });
  report.browserVersion = browser.version();
  report.stateWaitTimeoutMs = 45000; report.wallBudgetMs = 360000;
  budgetTimer = setTimeout(() => { report.wallBudgetExceeded = true; void browser.close(); }, report.wallBudgetMs);
  page = await browser.newPage({ viewport: { width: 1240, height: 1000 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(String(error)));
  page.on('crash', () => errors.push('Chromium renderer crashed'));
  page.on('response', response => { if (response.status() >= 400) httpErrors.push({ url: response.url(), status: response.status() }); });
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const state = () => page.evaluate(() => window.huntMountedFeedbackV275.state());
  const waitState = (condition, arg, options = {}) => page.waitForFunction(condition, arg, { timeout: report.stateWaitTimeoutMs, ...options });
  const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const focus = () => page.locator('canvas').first().focus();
  const capture = async name => {
    // Capture actual native pixels and their state in a single browser task;
    // the accompanying full page may display a later animation frame.
    const snapshot = await page.evaluate(() => ({ state: window.huntMountedFeedbackV275.state(), png: document.querySelector('canvas').toDataURL('image/png') }));
    const canvasBytes = Buffer.from(snapshot.png.split(',')[1], 'base64');
    await writeFile(resolve(out, name + '-canvas.png'), canvasBytes);
    captures.push({ file: name + '-canvas.png', sha256: hash(canvasBytes), bytes: canvasBytes.length, stateAtCapture: snapshot.state });
    const before = await state(); const bytes = await page.screenshot({ fullPage: true });
    await writeFile(resolve(out, name + '.png'), bytes);
    const evidence = { file: name + '.png', sha256: hash(bytes), bytes: bytes.length, stateBeforeCapture: before };
    captures.push(evidence); return evidence;
  };
  const check = async (name, action) => {
    try { const evidence = await action(); checks.push({ name, status: 'pass', evidence });
      report.setup = await page.evaluate(() => window.huntMountedFeedbackV275.setup); console.log('PASS', name); }
    catch (error) { checks.push({ name, status: 'fail', error: String(error) }); throw error; }
  };
  await page.goto(origin, { waitUntil: 'domcontentloaded' }); await page.bringToFront();
  await check('native component finishes loading its requested artwork and admits through its real briefing button', async () => {
    await waitState(() => window.huntMountedFeedbackV275?.runtime?.assetsReady, null, { timeout: 45000 });
    assert.deepEqual([...missing], [], 'all actual requested artwork must exist');
    const before = await state(); await page.keyboard.down('ArrowRight'); await frame(); await page.keyboard.up('ArrowRight');
    const held = await state(); assert.equal(held.elapsed, before.elapsed); assert.equal(held.player.x, before.player.x);
    await page.getByRole('button', { name: 'Commencer la chasse', exact: true }).click();
    await waitState(() => window.huntMountedFeedbackV275.state().elapsed > .1);
    return { before, after: await state() };
  });
  await check('keyboard Medicomp enters preparation; actual pause freezes treatment and Canvas without consuming its charge', async () => {
    await focus(); await page.keyboard.press('KeyH');
    await waitState(() => window.huntMountedFeedbackV275.state().player.treatment?.phase === 'preparation');
    await page.keyboard.press('Escape'); await waitState(() => window.huntMountedFeedbackV275.state().paused);
    await frame(); const before = await state(), digest = await page.evaluate(() => window.huntMountedFeedbackV275.canvasDigest());
    await page.waitForTimeout(300); const after = await state();
    assert.equal(before.elapsed, after.elapsed); assert.deepEqual(before.player, after.player);
    assert.equal(after.player.medicomps, 2); assert.equal(after.player.treatment.phase, 'preparation');
    assert.equal(await page.evaluate(() => window.huntMountedFeedbackV275.canvasDigest()), digest);
    await capture('01-medicomp-paused'); return { before, after, canvasDigest: digest };
  });
  await check('resumed native treatment emits one real synthesized pain voice, consumes one dose and completes healing', async () => {
    await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
    await waitState(() => window.huntMountedFeedbackV275.vocals.some(cue => cue.cue === 'pain' && cue.accepted));
    const sample = await waitState(() => {
      const audio = window.huntMountedFeedbackV275.audio();
      return audio.rms > .00001 ? { audio, state: window.huntMountedFeedbackV275.state() } : false;
    });
    const audible = await sample.jsonValue(); await sample.dispose();
    assert.ok(audible.audio.rms > .00001, 'retain the nonzero native waveform sample, not a later silent frame');
    await capture('02-medicomp-application');
    await waitState(() => !window.huntMountedFeedbackV275.state().player.treatment);
    const after = await state(); assert.equal(after.player.medicomps, 1); assert.ok(Math.abs(after.player.health / after.player.maxHealth - .81) < 1e-8);
    assert.equal(after.vocals.filter(cue => cue.cue === 'pain').length, 1); assert.equal(audible.audio.state, 'running');
    return { audible, after };
  });
  await check('real directional input interrupts preparation; explicit resume finishes with one remaining dose and no replayed first cry', async () => {
    await waitState(() => window.huntMountedFeedbackV275.state().player.healCooldown === 0);
    await focus(); await page.keyboard.press('KeyH');
    await waitState(() => window.huntMountedFeedbackV275.state().player.treatment?.phase === 'preparation');
    await page.keyboard.down('ArrowRight');
    await waitState(() => window.huntMountedFeedbackV275.state().player.treatment?.interrupted);
    await page.keyboard.up('ArrowRight'); await frame();
    const interrupted = await state(); assert.equal(interrupted.player.medicomps, 1); assert.equal(interrupted.vocals.length, 1);
    assert.deepEqual(interrupted.inputs.keyboard, []); await capture('03-medicomp-interrupted');
    await focus(); await page.keyboard.press('KeyH');
    await waitState(() => !window.huntMountedFeedbackV275.state().player.treatment);
    const after = await state(); assert.equal(after.player.medicomps, 0); assert.equal(after.player.health, after.player.maxHealth);
    assert.equal(after.vocals.filter(cue => cue.cue === 'pain' && cue.accepted).length, 2);
    return { interrupted, after };
  });
  await check('native rite buttons analyse, flay and extract one human skull through real rAF without duplicate receipts', async () => {
    await page.evaluate(() => window.huntMountedFeedbackV275.placePrey());
    report.setup = await page.evaluate(() => window.huntMountedFeedbackV275.setup);
    report.riteProgress = [{ action: 'admission', state: await state() }];
    await page.getByRole('button', { name: 'Examiner la proie vaincue', exact: true }).click();
    for (const action of ['analyze', 'flay', 'harvest-skull']) {
      await page.locator(`[data-rite-action-v112="${action}"]`).click();
      report.riteProgress.push({ action, stateAtStart: await state() });
      await waitState(action => window.huntMountedFeedbackV275.state().events.includes(`${action}:qa-mounted-prey`), action);
      report.riteProgress.push({ action, stateAfterCompletion: await state() });
    }
    const after = await state(); assert.equal(after.corpses.length, 1); assert.equal(after.harvested.length, 1);
    for (const action of ['analyze', 'flay', 'harvest-skull']) assert.equal(after.events.filter(id => id === `${action}:qa-mounted-prey`).length, 1);
    await capture('04-rites-completed'); return after;
  });
  await check('native carry and hang attach the same corpse; a restored support can receive it again without a second ritual receipt', async () => {
    await page.locator('[data-rite-action-v112="carry"]').click();
    await page.locator('[data-rite-action-v112="hang"]').click();
    await waitState(() => !!window.huntMountedFeedbackV275.state().corpses[0]?.supportId);
    const first = await state(); await capture('05-corpse-suspended');
    await page.evaluate(() => window.huntMountedFeedbackV275.removeSupport());
    await waitState(() => !window.huntMountedFeedbackV275.state().corpses[0]?.supportId);
    await waitState(() => {
      const s = window.huntMountedFeedbackV275.state(); return Math.abs(s.corpses[0].y - s.floorY) < 1;
    });
    await page.evaluate(() => window.huntMountedFeedbackV275.restoreSupport());
    const menu = page.locator('[data-rite-action-v112="carry"]');
    if (!await menu.isVisible()) await page.getByRole('button', { name: 'Examiner la proie vaincue', exact: true }).click();
    await menu.click(); await page.locator('[data-rite-action-v112="hang"]').click();
    await waitState(() => !!window.huntMountedFeedbackV275.state().corpses[0]?.supportId);
    const after = await state(); assert.equal(after.corpses.length, 1); assert.equal(after.harvested.length, 1);
    assert.equal(after.events.filter(id => id === 'hang:qa-mounted-prey').length, 1);
    assert.deepEqual(after.events, first.events); await capture('06-corpse-reattached'); return { first, after };
  });
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []); assert.deepEqual(httpErrors, []);
  report.passed = true;
} catch (error) {
  failure = error; report.failure = String(error.stack ?? error);
  if (page && !page.isClosed()) {
    report.lastState = await page.evaluate(() => ({ state: window.huntMountedFeedbackV275?.state?.(), body: document.body.innerText,
      buttons: [...document.querySelectorAll('button')].map(button => ({ text: button.textContent, disabled: button.disabled })) })).catch(() => null);
    const bytes = await page.screenshot().catch(() => null);
    if (bytes) { await writeFile(resolve(out, 'failure.png'), bytes); captures.push({ file: 'failure.png', sha256: hash(bytes), bytes: bytes.length }); }
  }
} finally {
  clearTimeout(budgetTimer);
  if (page && !page.isClosed()) report.setup = await page.evaluate(() => window.huntMountedFeedbackV275?.setup).catch(() => report.setup ?? null);
  report.sourceSha256 = sources; report.assets = Object.fromEntries(assets); report.missingAssets = [...missing];
  report.sourceSha256[relative(root, fileURLToPath(import.meta.url))] = hash(readFileSync(fileURLToPath(import.meta.url)));
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ passed: report.passed, checks: checks.map(check => ({ name: check.name, status: check.status })),
  assets: assets.size, missing: [...missing], errors, out }, null, 2));
if (failure) throw failure;
