/** Four raw canvas exports: two anatomies, global view and renderer zoom 2. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, readFileSync } from 'node:fs';
import { readFile, mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { dirname, extname, resolve, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const outputRoot = resolve(root, 'production/freeroam-continuation-v262/canopy-carry/flight-canvas');
const attempt = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-flight-canvas-')), script = resolve(temporary, 'flight.js');
const seedPath = resolve(root, 'production/freeroam-continuation-v262/canopy-carry/ui/attempts/2026-12-10T15-18-09.550Z/seed.json');
const seed = JSON.parse(await readFile(seedPath, 'utf8'));
const sources = {}, assets = new Map(), errors = [], rows = [], captures = [];
let browser, server;
try {
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-flight-v262.fixture.ts'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, write: true, outfile: script, logLevel: 'silent',
    plugins: [{ name: 'exact-source-fingerprints', setup(builder) {
      builder.onLoad({ filter: /\.(?:ts|tsx|js|jsx|json)$/ }, args => {
        const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
        return { contents: bytes.toString(), loader: extname(args.path).slice(1) };
      });
    } }] });
  stop(); global.gc?.();
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0}canvas{display:block}</style><canvas width="1440" height="1100"></canvas><script src="/flight.js"></script>'); return; }
    if (path === '/flight.js') { res.setHeader('content-type', 'text/javascript'); createReadStream(script).pipe(res); return; }
    if (path === '/appearance.json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(seed.appearance)); return; }
    const bytes = readPublicAssetV252(root, path);
    if (!bytes) { if (path.startsWith('/game/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=256'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.waitForFunction(() => !!window.canopyFlightCanvasV262);
  for (const body of ['classic', 'super']) for (const zoom of [1, 2]) {
    await page.evaluate(({ body, zoom }) => window.canopyFlightCanvasV262.render(body, zoom), { body, zoom });
    await page.waitForFunction(() => { const row = window.canopyFlightCanvasV262.render();
      return Number(row.canvas.playerLayersV246) > 0 && row.canvas.playerLayersV246 === row.canvas.playerLayersReadyV246;
    }, null, { timeout: 60000 });
    // Each settled pass allows newly requested landscape images to decode before
    // the next production draw. The exported PNG is the untouched canvas itself.
    for (let pass = 0; pass < 3; pass++) { await page.waitForLoadState('networkidle'); await page.evaluate(() => window.canopyFlightCanvasV262.render()); }
    const row = await page.evaluate(() => window.canopyFlightCanvasV262.render()); rows.push(row);
    assert.equal(row.canvas.canopyFlightV262, 'gliding'); assert.ok(Number(row.canvas.canopyFlightHeightV262) > 0);
    assert.equal(row.energy, 0); assert.deepEqual(row.state, seed.flight.canopyFlightV262);
    assert.ok(Number(row.canvas.riderContactErrorV246) < .12); assert.equal(row.canvas.canopyGliderStateV260, 'deployed');
    const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    const bytes = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'), path = resolve(attempt, body + '-zoom-' + zoom + '.png');
    await writeFile(path, bytes); captures.push({ path: relative(root, path), sha256: hash(bytes), method: 'canvas.toDataURL(image/png)', body, zoom });
  }
  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(await readFile(resolve(root, path))), expected, 'Source changed during capture: ' + path);
  assert.deepEqual(errors, []); assert.ok([...assets.values()].every(item => item.status === 200));
  const report = { status: 'PASS', browserVersion: browser.version(), rows, captures, sources, assets: Object.fromEntries(assets), errors,
    limitations: ['This is a controlled flight scene at a real terrain edge, simulated afresh for launch plus 120 fixed steps. It is not a full campaign journey.',
      'Zoom 2 is passed to the production renderer. The four images are raw canvas pixels without a DOM suspension veil or subsequent retouching.',
      'The original bulky suspended harness is retained. The source art has not received human artistic certification.'] };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', attempt, captures: captures.length, sources: Object.keys(sources).length, assets: assets.size }));
} catch (error) {
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify({ status: 'FAILED', error: String(error), rows, captures, sources,
    assets: Object.fromEntries(assets), errors }, null, 2) + '\n'); throw error;
} finally { await browser?.close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
