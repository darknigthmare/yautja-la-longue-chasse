/** Native backdrop and prop renderers in Chromium. This does not certify traversal or GameClient. */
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
const executablePath = [process.env.PLANETARY_QA_CHROMIUM_PATH, process.env.PLANETARY_UI_QA_CHROMIUM,
  '/tmp/chromium', chromium.executablePath()].find(candidate => candidate && existsSync(candidate));
if (!executablePath) throw new Error('Chromium absent; set PLANETARY_QA_CHROMIUM_PATH.');
const buildOut = await fs.mkdtemp(path.join(tmpdir(), 'planetary-cavern-art-'));
const out = path.resolve(root, process.env.PLANETARY_CAVERN_QA_OUT ??
  'docs/campagne/planetes-vivantes-20261210/art-verification/v2/cavern');
await fs.mkdir(out, { recursive: true });
await build({ absWorkingDir: root, entryPoints: ['tests/browser/planetary-cavern-art-v2.fixture.ts'],
  bundle: true, format: 'esm', platform: 'browser', outfile: path.join(buildOut, 'app.js'), logLevel: 'warning' });
await stop();
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Régions V2 · contrôle des ressources</title>
<style>body{margin:0;background:#091311;color:#dbe8dd;font:16px system-ui;padding:28px}h1{font-size:24px}h2{font-size:19px}
p{max-width:1000px;color:#a6bdb3}#gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}figure{margin:0;background:#111e1a;border:1px solid #345045;border-radius:9px;overflow:hidden}
figure canvas{display:block;width:100%;height:auto}figcaption{padding:9px 12px;font-size:14px}#stage{max-width:100%;height:auto;display:block}#props{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}</style>
<h1>Douze silhouettes de cavernes · rendu natif</h1><p>Le même moteur Canvas dessine ces fonds fermés. Ces familles de formes ne constituent ni douze nouveaux sprites, ni douze mondes.</p>
<section id="gallery"></section><h2>Accessoires existants et appui au sol</h2><section id="props"></section>
<h2>Seuil extérieur / intérieur</h2><canvas id="stage" width="1280" height="720"></canvas><script type="module" src="/app.js"></script></html>`;
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (url.pathname === '/') { response.setHeader('content-type', 'text/html;charset=utf-8'); response.end(html); return; }
  const file = url.pathname === '/app.js' ? path.join(buildOut, 'app.js') :
    url.pathname === '/game/planetary-v1/expedition-props-atlas.png' ? path.join(root, 'public', url.pathname) : null;
  if (!file || !existsSync(file)) { response.statusCode = 404; response.end('Missing asset'); return; }
  response.setHeader('content-type', file.endsWith('.js') ? 'application/javascript' : 'image/png');
  createReadStream(file).on('error', () => response.destroy()).pipe(response);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const report = { date: '2026-12-10', scope: 'production-canvas-backdrop-and-props-isolated-host',
  checks: [], errors: [], requests: [], missingAssets: [], screenshots: [], sourceHashes: {} };
for (const source of ['app/game/huntCustomBackdropV1.ts', 'app/game/systems/huntCustomLevelV1.ts',
  'app/game/huntAuthoredSceneV1.ts', 'tests/browser/planetary-cavern-art-v2.fixture.ts',
  'public/game/planetary-v1/expedition-props-atlas.png']) {
  report.sourceHashes[source] = createHash('sha256').update(await fs.readFile(path.join(root, source))).digest('hex');
}
const browser = await chromium.launch({ executablePath, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--renderer-process-limit=1'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, locale: 'fr-FR' });
page.on('pageerror', error => report.errors.push(error.message));
page.on('response', response => {
  const pathname = new URL(response.url()).pathname;
  if (pathname.includes('/game/')) report.requests.push({ path: pathname, status: response.status() });
  if (response.status() >= 400) report.missingAssets.push({ path: pathname, status: response.status() });
});
const check = (label, passed) => { assert.ok(passed, label); report.checks.push(label); console.log('PASS ' + label); };
try {
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.cavernArtQaV2.ready);
  report.render = await page.evaluate(() => window.cavernArtQaV2.probes());
  report.contacts = await page.evaluate(() => window.cavernArtQaV2.propContacts());
  check('The twelve wall families are opaque at every rendered pixel', Object.values(report.render.opacity).every(Boolean));
  check('All twelve families have distinct silhouettes with an identical monochrome palette', new Set(Object.values(report.render.greyHashes)).size === 12);
  check('Arrival and extraction stay outside the native cavern at three camera positions', report.render.outside.every(Boolean));
  check('The world span contains a real closed wall rendering', report.render.inside.every(changed => changed > 400 * 720 * .8));
  check('Reloading the same seed preserves its pixels', report.render.deterministic);
  check('The world seed changes the wall composition', report.render.seedChangesShape);
  check('Reduced motion freezes the remote waterline', report.render.reducedMotionStable);
  check('The renderer restores transform, colours and opacity', report.render.contextRestored);
  check('All four original props are drawn with their actual atlas and pivots', report.contacts.length === 4 && report.contacts.every(item => item.drawn));
  check('Every prop foot contacts the recorded support within six pixels', report.contacts.every(item => item.gap >= -6 && item.gap <= 6));
  check('The required props atlas loads with no failed own asset', report.requests.some(item => item.path.endsWith('/expedition-props-atlas.png') && item.status === 200) && report.missingAssets.length === 0);
  check('The native visual host has no JavaScript error', report.errors.length === 0);
  await page.locator('#gallery').screenshot({ path: path.join(out, 'douze-familles.png') }); report.screenshots.push('douze-familles.png');
  await page.locator('#props').screenshot({ path: path.join(out, 'contacts-sol.png') }); report.screenshots.push('contacts-sol.png');
  await page.evaluate(() => window.cavernArtQaV2.show('karst', true, 650));
  await page.locator('#stage').screenshot({ path: path.join(out, 'seuil-karst.png') }); report.screenshots.push('seuil-karst.png');
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error); console.error(report.failure); process.exitCode = 1;
} finally {
  report.browser = browser.version();
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); await new Promise(resolve => server.close(resolve));
  await fs.rm(buildOut, { recursive: true, force: true });
  console.log('Report: ' + path.join(out, 'report.json'));
}
