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
const outputRoot = resolve(root, 'production/freeroam-continuation-v263/canopy-compact/gallery');
const attempt = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-')); await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'canopy-compact-gallery-')), script = resolve(temporary, 'gallery.js');
const sources = {}, assets = new Map(), errors = [], rows = [], captures = [], recovery = [];
const resumeIndex = process.argv.indexOf('--resume');
const resumePath = resumeIndex < 0 ? null : resolve(root, process.argv[resumeIndex + 1]);
const prior = resumePath ? JSON.parse(await readFile(resumePath, 'utf8')) : null;
if (prior) {
  assert.equal(prior.rows.length, 48); assert.equal(prior.captures.length, 8); assert.deepEqual(prior.errors, []);
  assert.ok(prior.rows.every(row => row.sourceReady && row.auxiliaryReady && row.compact && row.ready === row.selected));
  rows.push(...prior.rows); captures.push(...prior.captures);
  for (const [path, asset] of Object.entries(prior.assets)) { assert.equal(asset.status, 200); assets.set(path, asset); }
}
let browser, server;
try {
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-compact-v263.gallery.ts'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, write: true, outfile: script, logLevel: 'silent',
    plugins: [{ name: 'exact-source-fingerprints', setup(builder) { builder.onLoad({ filter: /\.(?:ts|tsx|js|jsx|json)$/ }, args => {
      const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
      return { contents: bytes.toString(), loader: extname(args.path).slice(1) };
    }); } }] }); stop(); global.gc?.();
  if (prior) assert.deepEqual(sources, prior.sources, 'The preserved compositions require exactly the same browser sources');
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/') { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#17231f}canvas{display:block;width:1536px}</style><canvas></canvas><script src="/gallery.js"></script>'); return; }
    if (path === '/gallery.js') { res.setHeader('content-type', 'text/javascript'); createReadStream(script).pipe(res); return; }
    const bytes = readPublicAssetV252(root, path);
    if (!bytes) { if (path.startsWith('/game/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  }); await new Promise(done => server.listen(0, '127.0.0.1', done));
  async function freshPage() {
    await browser?.close();
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=192'] });
    const page = await browser.newPage({ viewport: { width: 1536, height: 940 }, deviceScaleFactor: 1 }); page.on('pageerror', error => errors.push(String(error)));
    await page.goto('http://127.0.0.1:' + server.address().port); await page.waitForFunction(() => !!window.canopyCompactGalleryV263); return page;
  }
  let page;
  const bodies = ['classic', 'elder', 'super', 'feral', 'huntress', 'young', 'series03-bone-crown-lineart', 'observations-spiked-tail'];
  for (const id of prior ? [] : bodies) {
    page = await freshPage();
    await page.evaluate(id => window.canopyCompactGalleryV263.render(id, null), id);
    await page.waitForFunction(() => window.canopyCompactGalleryV263.render().every(row => row.sourceReady && row.auxiliaryReady && row.selected > 0 && row.ready === row.selected), null, { timeout: 60000 });
    const result = await page.evaluate(() => window.canopyCompactGalleryV263.render()); rows.push(...result);
    for (const row of result) { assert.ok(row.contactError < .12); assert.ok(row.compact);
      if (row.phase === 0) assert.equal(row.compactProgress, 0); if (row.phase === 1) assert.equal(row.compactProgress, 1);
      assert.equal(row.sourceScale, 220 / 1536 * 1.9); }
    const path = resolve(attempt, id + '.jpg'); await page.locator('canvas').screenshot({ path, type: 'jpeg', quality: 92 });
    captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) }); console.log(JSON.stringify({ body: id, compositions: result.length, ready: true }));
  }
  if (!page) page = await freshPage();
  for (const failure of ['auxiliary', 'master']) {
    await page.evaluate(failure => window.canopyCompactGalleryV263.render('young', failure), failure);
    await page.waitForFunction(() => window.canopyCompactGalleryV263.render().every(row => !row.compact && row.ready === row.selected && row.selected > 0), null, { timeout: 60000 });
    const failed = await page.evaluate(() => window.canopyCompactGalleryV263.render());
    assert.ok(failed.every(row => !row.compact && row.ready === row.selected));
    const fallbackHash = await page.evaluate(() => window.canopyCompactGalleryV263.pixelHash());
    await page.evaluate(failure => window.canopyCompactGalleryV263.render('young', failure, true), failure);
    const oldHash = await page.evaluate(() => window.canopyCompactGalleryV263.pixelHash()); assert.equal(fallbackHash, oldHash);
    await page.evaluate(() => window.canopyCompactGalleryV263.render('young', null, false));
    await page.waitForFunction(() => window.canopyCompactGalleryV263.render().every(row => row.compact && row.sourceReady && row.auxiliaryReady));
    const restored = await page.evaluate(() => window.canopyCompactGalleryV263.render());
    assert.ok(restored.every(row => row.compact && row.sourceReady && row.auxiliaryReady));
    recovery.push({ failure, fallbackPixelSha256: fallbackHash, exactV262Fallback: true, recovered: true });
  }
  const raster = await page.evaluate(() => window.canopyCompactGalleryV263.raster());
  assert.deepEqual(raster.edgeStates, []); assert.deepEqual(raster.oldEqual, { lost: 0, added: 0, changed: 0 });
  assert.equal(raster.start.lost + raster.start.added + raster.end.lost + raster.end.added, 0);
  assert.equal(raster.repeatSameCanvas, true); assert.equal(raster.ownersIndependent, true);
  assert.ok(raster.visibleBounds.width < 58 && raster.visibleBounds.projectedHeight < 74);
  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(await readFile(resolve(root, path))), expected, 'Source changed during capture: ' + path);
  for (const capture of captures) assert.equal(hash(await readFile(resolve(root, capture.path))), capture.sha256);
  for (const [path, asset] of assets) { const bytes = readPublicAssetV252(root, path); assert.ok(bytes); assert.equal(hash(bytes), asset.sha256); }
  assert.deepEqual(errors, []); assert.ok([...assets.values()].every(item => item.status === 200));
  const report = { status: 'PASS', browserVersion: browser.version(), browserLifecycle: 'one fresh process per anatomy, sequential',
    resume: prior ? { originalAttempt: relative(root, resumePath), originalExitCode: 1,
      originalFailure: 'The fixture checked the newly selected Young layers immediately, before waiting for their images after the last fresh anatomy process.',
      preservedCompositions: 48, preservedCaptures: 8, repeatedCompositions: 0, completionScope: 'two exact fallbacks, two recoveries and 101-state raster',
      browserSourceHashesIdentical: true, captureAndAssetHashesRechecked: true } : null,
    bodies, compositions: rows.length, rows, recovery, raster, captures, sources,
    assets: Object.fromEntries(assets), errors, limitations: ['This gallery uses the actual carrying renderer and controlled bare anatomies. Root owns the V263 interaction/save recipe.',
      'The reported rectangle is a 2D visible projection, not an independent 3D depth or collision certification.', 'Generated auxiliary art remains unvalidated by a human artist.'] };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', attempt, compositions: rows.length, sources: Object.keys(sources).length, assets: assets.size }));
} catch (error) { await writeFile(resolve(attempt, 'failure.json'), JSON.stringify({ status: 'FAILED', error: String(error), rows, captures, sources, assets: Object.fromEntries(assets), errors }, null, 2) + '\n'); throw error;
} finally { await browser?.close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
