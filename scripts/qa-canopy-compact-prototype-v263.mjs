import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, extname, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';
const root = resolve(import.meta.dirname, '..'), temporary = await mkdtemp(join(tmpdir(), 'canopy-compact-prototype-'));
const attempt = resolve(root, 'production/freeroam-continuation-v263/canopy-compact/prototype', new Date().toISOString().replaceAll(':', '-'));
await mkdir(attempt, { recursive: true }); let browser, server;
try {
  const output = join(temporary, 'prototype.js'); await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-compact-v263.prototype.ts'],
    bundle: true, platform: 'browser', format: 'iife', minify: true, outfile: output, logLevel: 'silent' }); stop();
  const script = await readFile(output), assets = new Map(), errors = [];
  server = createServer((req, res) => { const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/') { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0}canvas{display:block}</style><canvas></canvas><script src="/prototype.js"></script>'); return; }
    if (path === '/prototype.js') { res.setHeader('content-type', 'text/javascript'); res.end(script); return; }
    const bytes = readPublicAssetV252(root, path); if (!bytes) { res.writeHead(404); res.end(); return; }
    assets.set(path, { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }); res.setHeader('content-type', extname(path) === '.png' ? 'image/png' : 'application/octet-stream'); res.end(bytes);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  browser = await chromium.launch({ executablePath: '/tmp/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'], headless: true });
  const page = await browser.newPage({ viewport: { width: 1536, height: 1124 }, deviceScaleFactor: 1 }); page.on('pageerror', e => errors.push(String(e)));
  await page.goto('http://127.0.0.1:' + server.address().port); await page.waitForFunction(() => window.canopyCompactPrototypeV263?.render().length === 6);
  const rows = await page.evaluate(() => window.canopyCompactPrototypeV263.render()); await page.locator('canvas').screenshot({ path: resolve(attempt, 'poses.jpg'), type: 'jpeg', quality: 92 });
  const inspection = await page.evaluate(() => window.canopyCompactPrototypeV263.inspect());
  const report = { status: 'PROTOTYPE_NOT_FINAL', rows, inspection, errors, assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n'); console.log(JSON.stringify({ attempt: relative(root, attempt), rows, inspection, errors }));
} finally { await browser?.close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
