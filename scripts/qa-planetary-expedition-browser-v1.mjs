/** Actual scene UI in an isolated host, with real reducers and campaign writer.
 * This is not a full GameClient, travel, physical-controller or performance test. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const browserPath = [process.env.PLANETARY_UI_QA_CHROMIUM, process.env.PLANETARY_QA_CHROMIUM_PATH,
  '/tmp/chromium', chromium.executablePath()].find(candidate => candidate && existsSync(candidate));
if (!browserPath) throw new Error('Chromium absent; set PLANETARY_UI_QA_CHROMIUM to an installed executable.');
const buildOut = process.env.PLANETARY_UI_QA_BUILD
  ? path.resolve(process.env.PLANETARY_UI_QA_BUILD)
  : await fs.mkdtemp(path.join(tmpdir(), 'planetary-expedition-browser-'));
const out = path.resolve(root, process.env.PLANETARY_UI_QA_OUT ?? 'docs/campagne/planetes-vivantes-20261210/art-verification/expedition-ui');
await fs.mkdir(out, { recursive: true });
const bundle = await build({ absWorkingDir: root,
  entryPoints: ['tests/browser/planetary-expedition-v1.fixture.tsx'], bundle: true, write: true,
  platform: 'browser', format: 'esm', splitting: true, jsx: 'automatic', outdir: buildOut,
  entryNames: 'app', target: 'es2022', minify: false, metafile: true, logLevel: 'warning',
  conditions: ['style', 'browser'], define: { 'process.env.NODE_ENV': '"development"', 'process.env': '{}' },
  loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
  external: ['/game/*', '/audio/*', '/sprites/*', '/fonts/*'],
});
await stop();
const css = Object.keys(bundle.metafile.outputs).filter(file => file.endsWith('.css'));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contrôle reconnaissance planétaire</title>' +
  css.map(file => '<link rel="stylesheet" href="/' + path.basename(file) + '">').join('') +
  '<style>:root{--font-display:Arial,sans-serif;--font-body:system-ui,sans-serif}body{margin:0;background:#061517;color:#dce7dc;font-family:system-ui}</style>' +
  '<div id="root"></div><script type="module" src="/app.js"></script></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (url.pathname === '/') { response.setHeader('content-type', 'text/html;charset=utf-8'); response.end(html); return; }
  const built = path.resolve(buildOut, '.' + url.pathname), source = path.resolve(root, 'public', '.' + url.pathname);
  const file = built.startsWith(buildOut + path.sep) && existsSync(built) ? built : source;
  if (!file.startsWith(buildOut + path.sep) && !file.startsWith(path.resolve(root, 'public') + path.sep)) {
    response.statusCode = 403; response.end(); return;
  }
  if (!existsSync(file)) { response.statusCode = 404; response.end('Missing asset'); return; }
  response.setHeader('content-type', mime[path.extname(file)] ?? 'application/octet-stream');
  createReadStream(file).on('error', () => response.destroy()).pipe(response);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const report = { date: '2026-12-10', scope: 'Real PlanetaryExpeditionV1 and HuntCanvas in an isolated host; not GameClient or a full expedition route',
  fixture: 'tests/browser/planetary-expedition-v1.fixture.tsx', checks: [], errors: [], missingAssets: [], requests: [], screenshots: [], sourceHashes: {} };
for (const file of ['app/game/PlanetaryExpeditionV1.tsx', 'app/game/HuntCanvas.tsx', 'app/game/systems/planetaryExpeditionV1.ts',
  'app/game/systems/planetarySceneCheckpointV1.ts', 'app/game/systems/planetaryPersistenceV1.ts', 'app/game/save.ts', report.fixture]) {
  report.sourceHashes[file] = createHash('sha256').update(await fs.readFile(path.join(root, file))).digest('hex');
}
const browser = await chromium.launch({ executablePath: browserPath,
  headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--renderer-process-limit=1'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR' });
let page = await context.newPage();
page.setDefaultTimeout(20000);
page.on('pageerror', error => report.errors.push(error.message));
page.on('response', response => {
  const pathname = new URL(response.url()).pathname;
  if (response.status() >= 400) report.missingAssets.push({ path: pathname, status: response.status() });
  if (pathname.includes('/planetary-v1/')) report.requests.push({ path: pathname, status: response.status() });
});
await page.addInitScript(() => { window.__HUNT_QA_EXPOSE__ = true; });
const check = (name, value) => { assert.ok(value, name); report.checks.push(name); console.log('PASS ' + name); };
const native = () => page.evaluate(() => {
  const s = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  return s ? { elapsed: s.elapsed, paused: s.paused, x: s.player.x, y: s.player.y, health: s.player.health,
    completed: [...s.completedObjectives], sites: s.authoredRuntimeV1?.completedSiteIds,
    runId: s.planetarySceneV1?.runId, checkpointBlocked: s.planetaryCheckpointBlockedV1 } : null;
});
const screenshot = async name => { await page.screenshot({ path: path.join(out, name), fullPage: true }); report.screenshots.push(name); };
const unobscured = locator => locator.evaluate(node => {
  const box = node.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  return x >= 0 && y >= 0 && x < innerWidth && y < innerHeight && node.contains(document.elementFromPoint(x, y));
});
const blockedFrameProbe = () => page.evaluate(async () => {
  const sample = () => ({ attempts: window.__planetaryUiQa.trace.filter(row => row.kind === 'checkpoint').length,
    elapsed: document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed,
    bytes: window.__planetaryUiQa.durable(), pending: !!window.__planetaryUiQa.pending });
  const before = sample();
  for (let frame = 0; frame < 5; frame++) await new Promise(resolve => requestAnimationFrame(resolve));
  const after = sample();
  return { frames: 5, attemptsBefore: before.attempts, attemptsAfter: after.attempts,
    elapsedBefore: before.elapsed, elapsedAfter: after.elapsed,
    durableBytesUnchanged: before.bytes === after.bytes, pendingBefore: before.pending, pendingAfter: after.pending };
});
try {
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle' });
  await page.locator('[data-planetary-expedition-v1="briefing"]').waitFor();
  check('The actual reconnaissance briefing opens with a saved active run', !!await page.evaluate(() => window.__planetaryUiQa.save.planetaryExpeditionsV1.active));
  await screenshot('01-briefing.png');
  await page.getByRole('button', { name: 'Commencer la descente', exact: true }).click();
  await page.locator('canvas.hunt-canvas').waitFor();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  const start = page.getByRole('button', { name: 'Commencer la chasse', exact: true });
  if (await start.isVisible()) {
    check('The native briefing portal is visibly above the expedition shell', await unobscured(start));
    await start.click();
  }
  await page.locator('canvas.hunt-canvas').focus();
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed > .3);
  check('The native field runs after the two real briefing controls', (await native()).elapsed > .3);
  check('The actual props atlas loads successfully', report.requests.some(row => row.path.endsWith('/expedition-props-atlas.png') && row.status === 200));
  check('Authored assets report no error', !(await page.locator('[data-hunt-authored-assets-ready]').getAttribute('data-hunt-authored-asset-errors')));
  await screenshot('02-terrain.png');
  const bytesBefore = await page.evaluate(() => window.__planetaryUiQa.durable());
  await page.evaluate(() => window.__planetaryUiQa.refuseNextCheckpoint());
  await page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
  await page.locator('[data-planetary-checkpoint-retry]').waitFor();
  check('The pause heading is visibly above the expedition shell',
    await unobscured(page.getByRole('heading', { name: 'Chasse en pause · Carte et sac', exact: true })));
  await screenshot('03-pause-refus-haut.png');
  check('Retry is immediately visible at the top of the pause dialog without scrolling',
    await unobscured(page.locator('[data-planetary-checkpoint-retry]')));
  const blockedControls = await page.locator('[data-planetary-checkpoint-controls]').evaluate(node => {
    const controls = [...node.querySelectorAll('button,input,select,textarea')];
    return { fieldsetDisabled: node instanceof HTMLFieldSetElement && node.disabled,
      controls: controls.length, allControlsDisabled: controls.length > 0 && controls.every(control => control.matches(':disabled')),
      retryOutside: !node.contains(document.querySelector('[data-planetary-checkpoint-retry]')) };
  });
  check('The fieldset really disables every native pack, mimicry and map form control',
    blockedControls.fieldsetDisabled && blockedControls.allControlsDisabled && blockedControls.retryOutside);
  check('Resume, suspension and abandonment all remain disabled until confirmation',
    await page.getByRole('button', { name: 'Reprendre', exact: true }).isDisabled() &&
    await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).isDisabled() &&
    await page.getByRole('button', { name: 'Interrompre la reconnaissance', exact: true }).isDisabled());
  report.blockedControls = blockedControls;
  check('A refused write pauses the same scene and blocks Resume', (await native()).paused && await page.getByRole('button', { name: 'Reprendre', exact: true }).isDisabled());
  check('The refused primary write preserves the previous durable bytes', bytesBefore === await page.evaluate(() => window.__planetaryUiQa.durable()));
  const failed = await native();
  await page.keyboard.press('Escape');
  check('The normal pause shortcut cannot resume a blocked checkpoint',
    (await native()).paused && (await native()).elapsed === failed.elapsed);
  report.blockedFrameProbe = await blockedFrameProbe();
  check('Five blocked animation frames never retry a refused pause checkpoint or change durable time',
    report.blockedFrameProbe.attemptsBefore === report.blockedFrameProbe.attemptsAfter &&
    report.blockedFrameProbe.elapsedBefore === report.blockedFrameProbe.elapsedAfter &&
    report.blockedFrameProbe.durableBytesUnchanged && report.blockedFrameProbe.pendingAfter);
  await screenshot('03-ecriture-refusee.png');
  await page.getByRole('button', { name: 'Réessayer la sauvegarde', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('[data-planetary-checkpoint-retry]'));
  check('Retry confirms the retained candidate without unpausing it', (await native()).paused && !(await native()).checkpointBlocked);
  check('A confirmed retry unlocks the fieldset and the normal resume control',
    !await page.locator('[data-planetary-checkpoint-controls]').evaluate(node => node.disabled) &&
    await page.getByRole('button', { name: 'Reprendre', exact: true }).isEnabled());
  const confirmed = await page.evaluate(() => window.__planetaryUiQa.save.planetaryExpeditionsV1.active.checkpoint);
  check('The confirmed snapshot retains position, health and observations', confirmed.snapshot.checkpoint.player.x === failed.x &&
    confirmed.snapshot.checkpoint.player.health === failed.health && confirmed.elapsed === failed.elapsed &&
    JSON.stringify(confirmed.snapshot.checkpoint.completedObjectives) === JSON.stringify(failed.completed));
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.locator('canvas.hunt-canvas').focus();
  const beforeWalk = await native();
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(650); await page.keyboard.up('ArrowRight');
  await page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
  await page.getByRole('heading', { name: 'Chasse en pause · Carte et sac', exact: true }).waitFor();
  check('Real keyboard input moves the hunter after confirmed retry', (await native()).x > beforeWalk.x + 5);
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  const saved = await page.evaluate(() => window.__planetaryUiQa.save.planetaryExpeditionsV1.active);
  check('Suspend unmounts only after the real checkpoint has been written', !!saved.checkpoint && await page.locator('canvas.hunt-canvas').count() === 0);
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).click();
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  check('Reopening shows the retained run and checkpoint', saved.runId === await page.locator('[data-run-id]').getAttribute('data-run-id'));
  report.traceBeforeReload = await page.evaluate(() => window.__planetaryUiQa.trace);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  const reloaded = await page.evaluate(() => window.__planetaryUiQa.save.planetaryExpeditionsV1.active);
  check('A complete page reload preserves the identical durable checkpoint', JSON.stringify(saved) === JSON.stringify(reloaded));
  await screenshot('04-reprise-briefing.png');
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  await page.waitForFunction(() => !!document.querySelector('canvas.hunt-canvas')?.__huntQaState);
  const restored = await native();
  check('HuntCanvas restores the same run, position, health and observations', restored.runId === saved.runId &&
    Math.abs(restored.x - saved.checkpoint.snapshot.checkpoint.player.x) < 3 &&
    restored.health === saved.checkpoint.snapshot.checkpoint.player.health &&
    JSON.stringify(restored.completed) === JSON.stringify(saved.checkpoint.snapshot.checkpoint.completedObjectives));
  check('No resume recovery alert replaces the native scene', !await page.getByText('Ce point de reprise ne peut pas être rétabli.', { exact: false }).count());
  await screenshot('05-terrain-repris.png');
  report.restored = restored;
  report.checkpoint = { runId: saved.runId, checksum: saved.checkpoint.snapshot.checksum, elapsed: saved.checkpoint.elapsed,
    x: saved.checkpoint.snapshot.checkpoint.player.x, y: saved.checkpoint.snapshot.checkpoint.player.y,
    health: saved.checkpoint.snapshot.checkpoint.player.health, completed: saved.checkpoint.snapshot.checkpoint.completedObjectives };
  report.trace = await page.evaluate(() => window.__planetaryUiQa.trace);
  // A fresh browser storage context injects the failure before HuntCanvas
  // takes its very first native checkpoint, not during a later pause.
  await context.close();
  const initialContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR' });
  page = await initialContext.newPage(); page.setDefaultTimeout(20000);
  page.on('pageerror', error => report.errors.push(error.message));
  await page.addInitScript(() => { window.__HUNT_QA_EXPOSE__ = true; });
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Commencer la descente', exact: true }).waitFor();
  const initialBytes = await page.evaluate(() => window.__planetaryUiQa.durable());
  await page.evaluate(() => window.__planetaryUiQa.refuseNextCheckpoint());
  await page.getByRole('button', { name: 'Commencer la descente', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  await page.waitForFunction(() => window.__planetaryUiQa.trace.some(row => row.kind === 'checkpoint' && row.confirmed === false));
  const initialNative = await native();
  const initialRetry = page.locator('[data-planetary-checkpoint-retry]');
  await page.keyboard.press('Escape');
  check('Escape cannot dismiss the initial briefing or advance a refused initial checkpoint',
    await page.locator('[data-mission-opening-v78]').count() === 1 &&
    (await native()).paused && (await native()).elapsed === 0 && (await native()).x === initialNative.x);
  report.initialCheckpoint = { native: initialNative, trace: await page.evaluate(() => window.__planetaryUiQa.trace),
    startDisabled: await page.getByRole('button', { name: 'Commencer la chasse', exact: true }).isDisabled(),
    skipDisabled: await page.getByRole('button', { name: 'Passer le briefing', exact: true }).isDisabled(),
    retryCount: await initialRetry.count(), durableBytesUnchanged: initialBytes === await page.evaluate(() => window.__planetaryUiQa.durable()) };
  report.initialCheckpoint.blockedFrameProbe = await blockedFrameProbe();
  const initialProbe = report.initialCheckpoint.blockedFrameProbe;
  check('Five blocked animation frames never resubmit the refused first checkpoint before Retry',
    initialProbe.attemptsBefore === initialProbe.attemptsAfter && initialProbe.elapsedBefore === 0 &&
    initialProbe.elapsedAfter === 0 && initialProbe.durableBytesUnchanged && initialProbe.pendingAfter);
  await screenshot('06-premier-checkpoint-refuse.png');
  check('Refusal of the first native checkpoint keeps time at zero and the durable departure intact',
    initialNative.paused && initialNative.elapsed === 0 && report.initialCheckpoint.durableBytesUnchanged);
  check('The first checkpoint refusal disables both start and skip before simulation begins',
    report.initialCheckpoint.startDisabled && report.initialCheckpoint.skipDisabled);
  check('The initial checkpoint retry is immediately visible without leaving its briefing',
    report.initialCheckpoint.retryCount === 1 && await unobscured(initialRetry));
  await initialRetry.click();
  await page.waitForFunction(() => !document.querySelector('[data-planetary-checkpoint-retry]'));
  const initialConfirmed = await page.evaluate(() => window.__planetaryUiQa.save.planetaryExpeditionsV1.active.checkpoint);
  check('Retry confirms the initial native checkpoint and enables the briefing controls',
    initialConfirmed?.elapsed === 0 && initialConfirmed.snapshot.checkpoint.player.x === initialNative.x &&
    initialConfirmed.snapshot.checksum === report.initialCheckpoint.trace.find(row => row.confirmed === false).checksum &&
    await page.getByRole('button', { name: 'Commencer la chasse', exact: true }).isEnabled() &&
    await page.getByRole('button', { name: 'Passer le briefing', exact: true }).isEnabled());
  await page.getByRole('button', { name: 'Commencer la chasse', exact: true }).click();
  const resumeAfterInitial = page.getByRole('button', { name: 'Reprendre', exact: true });
  if (await resumeAfterInitial.isVisible()) await resumeAfterInitial.click();
  await page.locator('canvas.hunt-canvas').focus();
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed > .15);
  check('The field can run only after the initial checkpoint is confirmed', (await native()).elapsed > .15);
  report.initialCheckpoint.traceAfterRetry = await page.evaluate(() => window.__planetaryUiQa.trace);
  check('No JavaScript error occurred during briefing, refusal, retry, suspension or resume', report.errors.length === 0);
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error);
  report.nativeAtFailure = await native().catch(() => null);
  report.trace = await page.evaluate(() => window.__planetaryUiQa?.trace).catch(() => null);
  report.visibleText = await page.locator('body').innerText().catch(() => 'unavailable');
  await screenshot('failure.png').catch(() => undefined);
  console.error(report.failure); process.exitCode = 1;
} finally {
  report.browser = await browser.version();
  report.missingAssets = Array.from(new Map(report.missingAssets.map(row => [row.path, row])).values());
  report.assetReviewScope = 'The four new reconnaissance props load; absent historical overlay assets remain listed and their visual fidelity is not certified.';
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); await new Promise(resolve => server.close(resolve));
  if (!process.env.PLANETARY_UI_QA_BUILD) await fs.rm(buildOut, { recursive: true, force: true });
  console.log('Report: ' + path.join(out, 'report.json'));
}
