import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, readFileSync } from 'node:fs';
import { readFile, mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { extname, resolve, relative, join } from 'node:path';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';
const root = resolve(import.meta.dirname, '..'), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const attempt = resolve(root, 'production/freeroam-continuation-v264/carry/browser/attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'canopy-carry-fit-v264-')), script = resolve(temporary, 'gallery.js');
const sources = { 'scripts/qa-canopy-carry-fit-v264.mjs': hash(readFileSync(resolve(root, 'scripts/qa-canopy-carry-fit-v264.mjs'))) }, assets = new Map(), errors = [], metrics = [], captures = [], rows = [], fallback = [], rasterScales = [];
const bodyIndex = process.argv.indexOf('--body'), requested = bodyIndex < 0 ? null : process.argv[bodyIndex + 1];
const refreshIndex = process.argv.indexOf('--refresh-hands');
const priorPath = refreshIndex < 0 ? null : resolve(root, process.argv[refreshIndex + 1]);
const priorBytes = priorPath ? await readFile(priorPath) : null, prior = priorBytes ? JSON.parse(priorBytes.toString()) : null;
if (prior) { assert.equal(prior.status, 'PASS'); assert.equal(prior.metrics.length, 8); assert.equal(requested, null); }
let server, browser;
try {
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-carry-fit-v264.gallery.ts'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, outfile: script, logLevel: 'silent',
    plugins: [{ name: 'exact-inputs', setup(builder) { builder.onLoad({ filter: /\.(?:ts|tsx|js|jsx|json)$/ }, args => {
      const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
      return { contents: bytes.toString(), loader: extname(args.path).slice(1) };
    }); } }] }); stop(); global.gc?.();
  if (prior) {
    const allowed = ['tests/browser/canopy-carry-fit-v264.gallery.ts', 'scripts/qa-canopy-carry-fit-v264.mjs'];
    assert.deepEqual(Object.keys(sources).sort(), Object.keys(prior.sources).sort(), 'unchanged dependency graph for retained measurements');
    for (const [path, value] of Object.entries(sources)) if (!allowed.includes(path)) assert.equal(value, prior.sources[path], 'retained production source: ' + path);
    captures.push(...prior.captures.filter(capture => !capture.gesture)); rasterScales.push(...prior.rasterScales);
  }
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/') { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#15251f}canvas{display:block}</style><canvas></canvas><script src="/gallery.js"></script>'); return; }
    if (path === '/gallery.js') { res.setHeader('content-type', 'text/javascript'); createReadStream(script).pipe(res); return; }
    const bytes = readPublicAssetV252(root, path);
    if (!bytes) { if (path.startsWith('/game/') || path.startsWith('/assets/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  }); await new Promise(done => server.listen(0, '127.0.0.1', done));
  const bodies = requested ? [requested] : ['classic', 'elder', 'super', 'feral', 'huntress', 'young', 'series03-bone-crown-lineart', 'observations-spiked-tail'];
  for (const id of bodies) {
    if (!browser) browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--disable-gpu', '--js-flags=--max-old-space-size=192'] });
    const context = await browser.newContext({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 }), page = await context.newPage();
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto('http://127.0.0.1:' + server.address().port); await page.waitForFunction(() => !!window.canopyCarryFitGalleryV264);
    await page.evaluate(id => window.canopyCarryFitGalleryV264.render(id), id);
    await page.waitForFunction(() => window.canopyCarryFitGalleryV264.render().every(row => row.sourceReady && row.auxiliaryReady && row.selected > 0 && row.ready === row.selected), null, { timeout: 60000 });
    rows.push(...await page.evaluate(() => window.canopyCarryFitGalleryV264.render()));
    const measurement = prior ? prior.metrics.find(row => row.id === id) : await page.evaluate(() => window.canopyCarryFitGalleryV264.measure()); metrics.push(measurement);
    assert.equal(measurement.count, 260); assert.ok(measurement.newMin >= 4, JSON.stringify(measurement));
    assert.ok(measurement.fringeMin > 0); assert.equal(measurement.maxFrameAnatomyChange, 0);
    assert.ok(measurement.maxAttachmentDrift < 1e-6); assert.ok(measurement.sourceScaleError < 1e-8);
    if (!prior && (id === 'young' || id === 'series03-bone-crown-lineart')) {
      const samples = await page.evaluate(() => window.canopyCarryFitGalleryV264.rasterScales());
      for (const sample of samples) { assert.equal(sample.count, 20); assert.ok(sample.newMin >= 4, JSON.stringify(sample)); assert.ok(sample.fringeMin > 0); }
      rasterScales.push(...samples);
    }
    for (const gesture of prior ? [true] : [false, true]) {
      await page.evaluate(gesture => window.canopyCarryFitGalleryV264.render(undefined, gesture), gesture);
      await page.waitForFunction(() => window.canopyCarryFitGalleryV264.render().every(row => row.sourceReady && row.auxiliaryReady && row.selected > 0 && row.ready === row.selected), null, { timeout: 60000 });
      const rendered = await page.evaluate(() => window.canopyCarryFitGalleryV264.render());
      assert.ok(rendered.every(row => row.sourceReady && row.auxiliaryReady && row.ready === row.selected));
      const path = join(attempt, `${id}${gesture ? '-hands' : ''}.jpg`); await page.screenshot({ path, type: 'jpeg', quality: 78 });
      captures.push({ path: relative(root, path), sha256: hash(await readFile(path)), compositions: rendered.length, gesture });
    }
    if (id === 'young') for (const failure of ['master', 'auxiliary']) {
      const check = await page.evaluate(failure => window.canopyCarryFitGalleryV264.fallback(failure), failure);
      assert.equal(check.changedChannels, 0); assert.equal(check.result.carryPresentationVersion, 262); assert.equal(check.recovery.carryPresentationVersion, 264); fallback.push(check);
    }
    console.log(JSON.stringify(prior ? { id, handsRecaptured: true, measurementsReplayed: false } : measurement));
    await context.close(); if (!prior) { await browser.close(); browser = null; } global.gc?.();
  }
  assert.deepEqual(errors, []); assert.ok([...assets.values()].every(asset => asset.status === 200));
  for (const [path, sha256] of Object.entries(sources)) assert.equal(hash(await readFile(resolve(root, path))), sha256, 'source changed during recipe: ' + path);
  const report = { status: 'PASS', date: new Date().toISOString(), sourceArtStatus: 'generated-unvalidated', humanArtisticValidation: false,
    selectedBodies: bodies, metrics, rows, captures, fallback, rasterScales, errors, sources, assets: Object.fromEntries(assets),
    ...(prior ? { captureRefresh: { sourceReport: relative(root, priorPath), sourceReportSha256: hash(priorBytes),
      reason: 'Move each gesture composition toward the free side of its cell so the unfolding wing stays in frame.',
      preservedMeasurements: 2080, preservedRasterScaleComparisons: 160, preservedGaitCaptures: 8, refreshedHandCaptures: 8,
      measurementsReplayed: 0, productionSourcesIdentical: true,
      permittedRecipeChanges: ['tests/browser/canopy-carry-fit-v264.gallery.ts', 'scripts/qa-canopy-carry-fit-v264.mjs'],
      preservedRecipes: ['production/freeroam-continuation-v264/carry/verification/fixture-before-framing.ts.txt',
        'production/freeroam-continuation-v264/carry/verification/runner-before-framing.mjs.txt'] } } : {}),
    limits: ['Flat source raster and anatomy gait test; no depth or terrain collision changes.', 'This component recipe does not validate the full campaign or claim human artistic 1:1 certification.'] };
  await writeFile(join(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('Report: ' + relative(root, join(attempt, 'report.json')));
} catch (error) {
  await writeFile(join(attempt, 'failure.json'), JSON.stringify({ error: String(error), metrics, captures, rows, fallback, rasterScales, errors, sources, assets: Object.fromEntries(assets) }, null, 2) + '\n');
  throw error;
} finally { await browser?.close(); await new Promise(done => server ? server.close(done) : done()); await rm(temporary, { recursive: true, force: true }); }
