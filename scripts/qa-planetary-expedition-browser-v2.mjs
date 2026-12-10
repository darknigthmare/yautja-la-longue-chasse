/** Real dossier, regional host, native checkpoints and writer in an isolated QA campaign. */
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
const executablePath = [process.env.PLANETARY_UI_QA_CHROMIUM, process.env.PLANETARY_QA_CHROMIUM_PATH,
  '/tmp/chromium', chromium.executablePath()].find(candidate => candidate && existsSync(candidate));
if (!executablePath) throw new Error('Chromium absent; set PLANETARY_UI_QA_CHROMIUM.');
const buildOut = await fs.mkdtemp(path.join(tmpdir(), 'planetary-regions-browser-'));
const out = path.resolve(root, process.env.PLANETARY_REGIONS_UI_QA_OUT ??
  'docs/campagne/planetes-vivantes-20261210/art-verification/v2/expedition-ui');
await fs.mkdir(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/planetary-expedition-v2.fixture.tsx'],
  bundle: true, write: true, platform: 'browser', format: 'esm', splitting: true, jsx: 'automatic', outdir: buildOut,
  entryNames: 'app', target: 'es2022', metafile: true, minify: true, logLevel: 'warning', conditions: ['style', 'browser'],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
  external: ['/game/*', '/audio/*', '/sprites/*', '/fonts/*'] });
await stop();
const css = Object.keys(bundle.metafile.outputs).filter(file => file.endsWith('.css'));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Régions et camps · contrôle navigateur</title>' + css.map(file => '<link rel="stylesheet" href="/' + path.basename(file) + '">').join('') +
  '<style>:root{--font-display:Arial,sans-serif;--font-body:system-ui,sans-serif}body{margin:0;background:#061517;color:#dce7dc;font-family:system-ui}button{cursor:pointer}</style>' +
  '<div id="root"></div><script type="module" src="/app.js"></script></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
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
const origin = 'http://127.0.0.1:' + server.address().port;
const report = { date: '2026-12-10', scope: 'real-dossier-regional-host-native-checkpoint-and-writer-in-isolated-campaign',
  reactBuild: 'production-minified',
  fixturePreparation: 'Blooded fixture; ship acquisition and orbital scan use their real reducers. Earlier regional returns are explicit reducer fixtures, not browser-played extractions.',
  checks: [], errors: [], requests: [], missingAssets: [], screenshots: [], sourceHashes: {}, steps: [], heapSamples: [] };
for (const source of ['app/game/PlanetaryExpeditionV1.tsx', 'app/game/HuntCanvas.tsx', 'app/game/systems/planetaryRegionsV2.ts',
  'app/game/systems/planetaryExpeditionV2.ts', 'app/game/systems/planetarySceneCheckpointV1.ts', 'app/game/systems/planetaryJournalV2.ts',
  'app/game/systems/planetaryPersistenceV1.ts', 'app/game/systems/huntCustomLevelV1.ts',
  'app/game/systems/huntAuthoredObjectivesV1.ts', 'app/game/huntCustomBackdropV1.ts', 'app/game/save.ts',
  'tests/browser/planetary-expedition-v2.fixture.tsx']) {
  report.sourceHashes[source] = createHash('sha256').update(await fs.readFile(path.join(root, source))).digest('hex');
}
const browser = await chromium.launch({ executablePath, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--renderer-process-limit=1',
    '--disable-gpu', '--disable-accelerated-2d-canvas'] });
const browserMetrics = await browser.newBrowserCDPSession();
report.canvasBackend = 'software-2d (--disable-gpu --disable-accelerated-2d-canvas)';
let page;
const monitors = [];
const check = (label, passed) => { assert.ok(passed, label); report.checks.push(label); console.log('PASS ' + label); };
const newPage = async scenario => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, locale: 'fr-FR' });
  const next = await context.newPage(); next.setDefaultTimeout(25000);
  next.on('crash', () => { report.browserCrash = scenario; });
  const metrics = await context.newCDPSession(next); await metrics.send('Performance.enable');
  const monitor = setInterval(async () => {
    try {
      const sample = await metrics.send('Performance.getMetrics');
      const value = name => sample.metrics.find(item => item.name === name)?.value;
      const processInfo = await browserMetrics.send('SystemInfo.getProcessInfo');
      const processes = await Promise.all(processInfo.processInfo.map(async item => {
        const status = await fs.readFile('/proc/' + item.id + '/status', 'utf8').catch(() => '');
        return { type: item.type, pid: item.id, rssKiB: Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0) };
      }));
      report.heapSamples.push({ scenario, at: Date.now(), used: value('JSHeapUsedSize'), total: value('JSHeapTotalSize'),
        nodeRss: process.memoryUsage().rss, processes });
    } catch { clearInterval(monitor); }
  }, 1500);
  monitors.push(monitor);
  next.on('pageerror', error => report.errors.push({ scenario, message: error.message }));
  next.on('response', response => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.includes('/planetary-v1/')) report.requests.push({ scenario, path: pathname, status: response.status() });
    if (response.status() >= 400) report.missingAssets.push({ scenario, path: pathname, status: response.status() });
  });
  await next.addInitScript(() => { window.__HUNT_QA_EXPOSE__ = true; });
  await next.goto(origin, { waitUntil: 'networkidle' });
  await next.locator('[data-planetary-dossier-v1]').waitFor();
  return next;
};
const native = () => page.evaluate(() => {
  const state = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  return state ? { x: state.player.x, y: state.player.y, width: state.player.width, height: state.player.height,
    health: state.player.health, elapsed: state.elapsed, paused: state.paused, blocked: state.planetaryCheckpointBlockedV1,
    runId: state.planetarySceneV1?.runId, regionId: state.planetarySceneV1?.regionId,
    completed: [...state.completedObjectives] } : null;
});
const screenshot = async (name, locator = null) => {
  if (locator) await locator.screenshot({ path: path.join(out, name) });
  else await page.screenshot({ path: path.join(out, name), fullPage: true });
  report.screenshots.push(name);
};
const region = index => page.locator(`[data-planetary-region-v2="planet-oseris-vi-region-${index}"]`);
const route = id => page.locator(`[data-planetary-route-v1="${id}"]`);
const seedReturn = async index => {
  const details = page.locator('[data-qa-controls]');
  if (!await details.evaluate(node => node.open)) await details.locator('summary').click();
  await page.locator(`[data-qa-seed-return="${index}"]`).click();
  await page.waitForFunction(index => window.__planetaryUiQaV2.save.planetaryExpeditionsV1.bodies['planet-oseris-vi']
    ?.claimedCacheRegionIds.includes('planet-oseris-vi-region-' + index), index);
};
const openField = async () => {
  report.lastBriefing = await page.evaluate(() => ({
    phase: document.querySelector('[data-planetary-expedition-v1]')?.getAttribute('data-planetary-expedition-v1'),
    text: document.querySelector('[role="dialog"]')?.textContent,
    errors: window.__planetaryUiQaV2.levelErrors,
    checkpoint: !!window.__planetaryUiQaV2.save.planetaryExpeditionsV1.active?.checkpoint,
  }));
  assert.deepEqual(report.lastBriefing.errors, [], 'The real regional level must validate before its field opens');
  assert.equal(report.lastBriefing.phase, 'briefing', 'The actual scene host must display the selected regional briefing');
  await page.getByRole('button', { name: 'Commencer la descente', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  const start = page.getByRole('button', { name: 'Commencer la chasse', exact: true });
  if (await start.isVisible()) await start.click();
  await page.locator('canvas.hunt-canvas').focus();
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed > .15);
};
const walkTo = async centerX => {
  await page.locator('canvas.hunt-canvas').focus();
  const before = await native(), right = before.x + before.width / 2 < centerX;
  const key = right ? 'ArrowRight' : 'ArrowLeft';
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ centerX, right }) => {
      const player = document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player;
      return player && (right ? player.x + player.width / 2 >= centerX : player.x + player.width / 2 <= centerX);
    }, { centerX, right }, { timeout: 20000 });
  } finally { await page.keyboard.up(key); }
};
const waitCamp = () => page.waitForFunction(() => [...document.querySelector('canvas.hunt-canvas').__huntQaState.completedObjectives]
  .some(id => id.endsWith('-camp')), null, { timeout: 16000 });
const pause = () => page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
const pauseAndReload = async prefix => {
  if (!(await native()).paused) await pause();
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  const saved = await page.evaluate(() => window.__planetaryUiQaV2.save.planetaryExpeditionsV1.active);
  check(prefix + ': suspension keeps the confirmed regional checkpoint before unmount', !!saved.checkpoint && await page.locator('canvas.hunt-canvas').count() === 0);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  const reloaded = await page.evaluate(() => window.__planetaryUiQaV2.save.planetaryExpeditionsV1.active);
  check(prefix + ': a complete reload preserves the exact active scene and checkpoint', JSON.stringify(saved) === JSON.stringify(reloaded));
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  await page.waitForFunction(() => !!document.querySelector('canvas.hunt-canvas')?.__huntQaState);
  const restored = await native(), point = saved.checkpoint.snapshot.checkpoint;
  check(prefix + ': the native actor restores its region, position, health and observations', restored.regionId === saved.regionId &&
    restored.runId === saved.runId && Math.abs(restored.x - point.player.x) < 3 && Math.abs(restored.y - point.player.y) < 3 &&
    restored.health === point.player.health && JSON.stringify(restored.completed) === JSON.stringify(point.completedObjectives));
  check(prefix + ': no recovery error replaces the native scene', !await page.getByText('Ce point de reprise ne peut pas être rétabli.', { exact: false }).count());
  return { active: saved, restored };
};
try {
  page = await newPage('camp');
  check('The real dossier accepts the acquired ship and scanned current approach', await page.evaluate(() => window.__planetaryUiQaV2.access.allowed));
  check('The dossier displays three distinct regional choices', await page.locator('[data-planetary-region-v2]').count() === 3);
  await region(2).click();
  check('Selecting region two reveals its lock and disables both departures', await route('low').isDisabled() && await route('high').isDisabled() &&
    await page.getByText('Rapporte le relevé de la région 1 à la navette pour ouvrir cet accès.', { exact: true }).isVisible());
  check('No camp insertion or kit is offered before the resource exists', await page.getByRole('radio', { name: 'Camp établi', exact: true }).isDisabled() &&
    await page.locator('[data-planetary-camp-kit-v2]').isDisabled());
  await screenshot('01-region-verrouillee.png', page.locator('[data-planetary-dossier-v1]'));
  await seedReturn(1);
  check('A confirmed reducer fixture return unlocks region two and one actual kit balance', await route('low').isEnabled() &&
    await page.locator('[data-planetary-kits-v2]').innerText() === '1');
  await region(3).click();
  check('Region three stays locked until the second region is reported', await route('low').isDisabled());
  await region(2).click(); await page.locator('[data-planetary-camp-kit-v2]').check();
  await route('low').click();
  const reserved = await page.evaluate(() => window.__planetaryUiQaV2.save.planetaryExpeditionsV1.active);
  check('The real departure preserves selected region, route and reserved kit', reserved.regionId === 'planet-oseris-vi-region-2' &&
    reserved.routeId === 'low' && reserved.allocatedCampKit && reserved.insertionSiteId === 'landing');
  await openField(); await walkTo(790); await waitCamp();
  await screenshot('02-installation-native.png', page.locator('canvas.hunt-canvas'));
  await pause();
  await page.waitForFunction(() => window.__planetaryUiQaV2.save.planetaryExpeditionsV1.bodies['planet-oseris-vi']
    .regions['planet-oseris-vi-region-2'].campEstablished);
  check('The real eight-second native hold and checkpoint establish the reserved camp', (await native()).elapsed >= 8 &&
    await page.evaluate(() => window.__planetaryUiQaV2.save.planetaryExpeditionsV1.bodies['planet-oseris-vi'].regions['planet-oseris-vi-region-2'].campEstablished));
  report.campTraceBeforeRetreat = await page.evaluate(() => window.__planetaryUiQaV2.trace);
  report.steps.push('native camp checkpoint confirmed'); console.log('STEP native camp checkpoint confirmed');
  await page.getByRole('button', { name: 'Interrompre la reconnaissance', exact: true }).click();
  await page.locator('[data-planetary-expedition-v1="report"]').waitFor();
  report.steps.push('retreat report visible'); console.log('STEP retreat report visible');
  await page.locator('[data-planetary-report-v1]').click();
  report.steps.push('report confirmation clicked'); console.log('STEP report confirmation clicked');
  report.campAfterReportClick = await page.evaluate(() => ({ trace: window.__planetaryUiQaV2.trace,
    activeRunId: window.__planetaryUiQaV2.save.planetaryExpeditionsV1.active?.runId ?? null,
    text: document.querySelector('[data-planetary-expedition-v1="report"]')?.textContent }));
  check('The native retreat report is accepted without a false rewind rejection',
    report.campAfterReportClick.trace.some(item => item.kind === 'report' && item.confirmed));
  await page.waitForFunction(() => window.__planetaryUiQaV2.save.planetaryExpeditionsV1.active === null);
  check('A confirmed retreat preserves the installed camp and consumes its kit once', await page.evaluate(() => {
    const body = window.__planetaryUiQaV2.save.planetaryExpeditionsV1.bodies['planet-oseris-vi'];
    return body.regions['planet-oseris-vi-region-2'].campEstablished && body.claimedCacheRegionIds.length === 1;
  }) && await page.locator('[data-planetary-kits-v2]').innerText() === '0');
  await region(2).click();
  check('The dossier now offers the established camp and prevents a second kit allocation',
    await page.getByRole('radio', { name: 'Camp établi', exact: true }).isEnabled() && await page.locator('[data-planetary-camp-kit-v2]').isDisabled());
  await page.getByRole('radio', { name: 'Camp établi', exact: true }).check();
  await screenshot('03-camp-retrouve-dossier.png', page.locator('[data-planetary-dossier-v1]'));
  await route('low').click();
  check('The next departure explicitly selects the same persistent camp', await page.evaluate(() => {
    const active = window.__planetaryUiQaV2.save.planetaryExpeditionsV1.active;
    return active.insertionSiteId === 'camp' && active.campEstablishedAtDeparture && !active.allocatedCampKit;
  }));
  await openField();
  check('Camp insertion places the native actor at the established outdoor arrival', Math.abs((await native()).x - 720) < 3);
  check('The established camp reuses the original crate as installed equipment', await page.evaluate(() => {
    const props = window.__planetaryUiQaV2.level.authoredScene.props;
    return props.some(prop => prop.id.endsWith('-installed-kit') && prop.sprite.src === '/game/planetary-v1/expedition-props-atlas.png');
  }));
  await screenshot('04-camp-retrouve-terrain.png', page.locator('canvas.hunt-canvas'));
  report.camp = await pauseAndReload('Camp');
  await screenshot('05-camp-repris.png');
  report.campTrace = await page.evaluate(() => window.__planetaryUiQaV2.trace);
  await page.context().close();

  page = await newPage('interior');
  await seedReturn(1); await seedReturn(2); await region(3).click();
  check('Two confirmed prerequisite returns open the named interior in the same dossier', await route('low').isEnabled());
  await route('low').click(); await openField(); await walkTo(790); await waitCamp();
  await walkTo(1100); await page.keyboard.press('KeyE');
  await page.waitForFunction(() => [...document.querySelector('canvas.hunt-canvas').__huntQaState.completedObjectives].some(id => id.endsWith('-entry')));
  check('The interior threshold is crossed by the real interaction at the outdoor support', (await native()).completed.some(id => id.endsWith('-entry')));
  await walkTo(2560);
  check('The native actor reaches the closed region with a physical solid roof', await page.evaluate(() => {
    const level = window.__planetaryUiQaV2.level, state = document.querySelector('canvas.hunt-canvas').__huntQaState;
    const roof = level.world.platforms.find(platform => platform.id.endsWith('-roof'));
    return level.backdrop.variant === 'natural-cavern' && roof?.collision === 'solid' &&
      state.player.x > roof.x && state.player.x < roof.x + roof.width && state.player.y >= roof.y + roof.height;
  }));
  check('Both insertion and extraction are outside the closed cave span', await page.evaluate(() => {
    const level = window.__planetaryUiQaV2.level;
    return level.world.spawn.x < level.backdrop.cavernSpan.x && level.world.extraction.x < level.backdrop.cavernSpan.x;
  }));
  await screenshot('06-interieur-natif.png', page.locator('canvas.hunt-canvas'));
  const bytesBefore = await page.evaluate(() => window.__planetaryUiQaV2.durable());
  await page.evaluate(() => window.__planetaryUiQaV2.refuseNextCheckpoint()); await pause();
  await page.locator('[data-planetary-checkpoint-retry]').waitFor();
  check('A refused V2 checkpoint blocks native controls and preserves the previous durable bytes',
    await page.locator('[data-planetary-checkpoint-controls]').evaluate(node => node.disabled) &&
    await page.evaluate(before => window.__planetaryUiQaV2.durable() === before, bytesBefore));
  const stopped = await native(); await page.keyboard.press('Escape');
  check('Escape cannot resume the interior while its exact checkpoint is pending', (await native()).paused && (await native()).elapsed === stopped.elapsed);
  const retry = page.getByRole('button', { name: 'Réessayer la sauvegarde', exact: true });
  check('The regional retry is visible above the blocked controls', await retry.evaluate(node => {
    const b = node.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    return y >= 0 && y < innerHeight && node.contains(document.elementFromPoint(x, y));
  }));
  await retry.click();
  await page.waitForFunction(() => !document.querySelector('[data-planetary-checkpoint-retry]'));
  check('The confirmed retry retains the interior identity and actor position', await page.evaluate(stopped => {
    const active = window.__planetaryUiQaV2.save.planetaryExpeditionsV1.active;
    return active.regionId === 'planet-oseris-vi-region-3' && active.checkpoint.snapshot.checkpoint.player.x === stopped.x;
  }, stopped));
  report.interior = await pauseAndReload('Interior');
  await screenshot('07-interieur-repris.png');
  report.interiorTrace = await page.evaluate(() => window.__planetaryUiQaV2.trace);
  check('The required planetary props load successfully throughout both native scenarios', report.requests.length > 0 && report.requests.every(item => item.status === 200));
  check('No own planetary asset is missing', !report.missingAssets.some(item => item.path.startsWith('/game/planetary-v1/')));
  check('Dossier, real camp, cave, refused write and both resumes raise no JavaScript error', report.errors.length === 0);
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error); process.exitCode = 1;
  report.nativeAtFailure = await native().catch(() => null);
  report.traceAtFailure = await page?.evaluate(() => window.__planetaryUiQaV2?.trace).catch(() => null);
  report.visibleText = await page?.locator('body').innerText().catch(() => 'unavailable');
  if (page) await screenshot('failure.png').catch(() => undefined);
  console.error(report.failure);
} finally {
  for (const monitor of monitors) clearInterval(monitor);
  report.browser = browser.version();
  report.missingAssets = Array.from(new Map(report.missingAssets.map(item => [item.path, item])).values());
  report.assetScope = 'Planetary props and cave renderer are checked. Historical resources missing from this local overlay are listed, not certified.';
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); await new Promise(resolve => server.close(resolve));
  await fs.rm(buildOut, { recursive: true, force: true }); console.log('Report: ' + path.join(out, 'report.json'));
}
