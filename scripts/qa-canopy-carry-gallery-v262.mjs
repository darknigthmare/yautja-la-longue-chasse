/** Existing source / all six native bodies / selected modular visual evidence. */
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
const outputRoot = resolve(root, 'production/freeroam-continuation-v262/canopy-carry/gallery');
const attempt = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-carry-gallery-')), script = resolve(temporary, 'gallery.js');
const sources = {}, assets = new Map(), errors = [], rows = [], captures = [];
let browser, server;
try {
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-carry-v262.gallery.ts'], bundle: true,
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
    if (path === '/') { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#17231f}canvas{display:block;width:1560px}</style><canvas></canvas><script src="/gallery.js"></script>'); return; }
    if (path === '/gallery.js') { res.setHeader('content-type', 'text/javascript'); createReadStream(script).pipe(res); return; }
    const bytes = readPublicAssetV252(root, path);
    if (!bytes) { if (path.startsWith('/game/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream');
    res.end(bytes);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=256'] });
  const page = await browser.newPage({ viewport: { width: 1580, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto('http://127.0.0.1:' + server.address().port); await page.waitForFunction(() => !!window.canopyCarryGalleryV262);
  const bodies = process.env.CANOPY_CARRY_BODIES?.split(',') ?? ['classic', 'elder', 'super', 'feral', 'huntress', 'young', 'series03-bone-crown-lineart', 'observations-spiked-tail'];
  for (const id of bodies) for (const kind of ['lift', 'place']) {
    await page.evaluate(({ id, kind }) => window.canopyCarryGalleryV262.render(id, kind), { id, kind });
    await page.waitForFunction(() => window.canopyCarryGalleryV262.render().every(row => row.sourceReady && row.selected > 0 && row.ready === row.selected), null, { timeout: 60000 });
    const result = await page.evaluate(() => window.canopyCarryGalleryV262.render()); rows.push(...result);
    for (const row of result) assert.ok(row.contactError < .12, id + ' ' + kind + ': ' + row.contactError);
    const name = id + '-' + kind + '.png', path = resolve(attempt, name);
    await page.locator('canvas').screenshot({ path }); captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
    console.log(JSON.stringify({ body: id, gesture: kind, compositions: result.length, ready: true }));
  }
  const missing = await page.evaluate(() => window.canopyCarryGalleryV262.render('young', 'lift', true));
  assert.ok(missing.every(row => !row.sourceReady && row.selected === row.ready));
  const missingPath = resolve(attempt, 'missing-source-young.png'); await page.locator('canvas').screenshot({ path: missingPath });
  captures.push({ path: relative(root, missingPath), sha256: hash(await readFile(missingPath)) });
  const recovered = await page.evaluate(() => window.canopyCarryGalleryV262.render('young', 'lift', false));
  assert.ok(recovered.every(row => row.sourceReady));
  const reduced = await page.evaluate(() => window.canopyCarryGalleryV262.render('young', 'place', false, true));
  assert.ok(reduced.every(row => row.sourceReady && row.contactError === 0));
  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(await readFile(resolve(root, path))), expected, 'Source changed during capture: ' + path);
  assert.deepEqual(errors, []); assert.ok([...assets.values()].every(item => item.status === 200));
  const report = { status: 'PASS', browserVersion: browser.version(), bodies, compositions: rows.length, rows,
    missing, recovered, reduced, captures, sources, assets: Object.fromEntries(assets), errors,
    limitations: ['Visual inspection is independent of the numerical contact checks, and is not human artistic certification.',
      'This recipe measures the production carrying renderer. The separate UI recipe owns input/save/reload evidence.'] };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', attempt, compositions: rows.length, sources: Object.keys(sources).length, assets: assets.size }));
} catch (error) {
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify({ status: 'FAILED', error: String(error), rows, captures, sources,
    assets: Object.fromEntries(assets), errors }, null, 2) + '\n'); throw error;
} finally { await browser?.close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
