#!/usr/bin/env node
/** Actual alpha compositor and native bare-anatomy renderer. No generated art. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { createPinnedNativePublicServerV94 } from './qa-native-public-server-v94-20261203.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, process.env.BIOMASK_DAMAGE_V5_OUTPUT ?? 'production/biomask-lifecycle-v5/damage-surface');
await mkdir(out, { recursive: true });
const sha = value => createHash('sha256').update(value).digest('hex'), sources = {};
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/biomask-damage-surface-v5.fixture.ts'],
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2022', minify: true,
  outfile: '/tmp/biomask-damage-surface-v5.js', logLevel: 'silent', external: ['/game/*'],
  define: { 'process.env.NODE_ENV': '"development"' }, plugins: [
    { name: 'pin-project-sources', setup(builder) { builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
      if (!args.path.startsWith(root + '/') || args.path.includes('/node_modules/')) return;
      const bytes = readFileSync(args.path); sources[relative(root, args.path)] = sha(bytes);
      const ext = args.path.split('.').pop(); return { contents: bytes, loader: ext === 'css' ? (args.path.endsWith('.module.css') ? 'local-css' : 'css') : ext };
    }); } },
    { name: 'case-sensitive-biomask-modules', setup(builder) { builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args =>
      ({ path: resolve(args.resolveDir, args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) })); } },
  ] });
stop();
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const native = createPinnedNativePublicServerV94({ root });
const server = createServer(async (req, res) => {
  if (await native.serve(req, res)) return;
  if (req.url === '/fixture.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(js); return; }
  if (req.url !== '/') { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Coques V5 — contrôle natif</title><style>body{margin:24px;background:#142126;color:#d9e8e4;font:14px system-ui}h1{font-size:22px}p{max-width:1000px}#native-cases{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}figure{margin:0;padding:8px;background:#24353a;border:1px solid #536a6f}img{width:100%;height:auto}figcaption{text-align:center;font-size:12px}</style><h1>Biomasks · dégâts de coque V5</h1><p>Copies du compositeur du jeu, sans armure ni arme. Jungle, Feral et Wolf × six gabarits. Ce contrôle vérifie le dessin et la silhouette ; il ne constitue pas une validation artistique 1:1.</p><section id="native-cases"></section><script src="/fixture.js"></script></html>');
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = { schema: 5, scope: 'Native 2D compositor, cached alpha-clipped shell overlay, bare morphology fit and read-only ground copies.',
  limitations: ['The cutout diagnostic is explicitly synthetic test input; all hunter/mask images come from verified Git blobs.',
    'No human artistic approval, cinema sound certification, gameplay collision or full campaign proof is inferred from this image test.'],
  startedAt: new Date().toISOString(), sources, bundleSHA256: sha(js), checks: [], captures: [], errors: [], warnings: [] };
let browser, failure;
const savePng = async (name, data) => { const bytes = Buffer.from(data.split(',')[1], 'base64'); await writeFile(resolve(out, name), bytes); report.captures.push({ file: name, sha256: sha(bytes) }); };
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--js-flags=--max-old-space-size=512'] });
  report.browserVersion = browser.version();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  native.observe(page, origin); page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); else if (message.type() === 'warning') report.warnings.push(message.text()); });
  await page.goto(origin); await page.waitForFunction(() => window.biomaskDamageQaV5);
  const diag = await page.evaluate(() => window.biomaskDamageQaV5.diagnostic());
  await savePng('diagnostic-cutout.png', diag.diagnosticPng); await savePng('diagnostic-crop.png', diag.cropPng);
  delete diag.diagnosticPng; delete diag.cropPng;
  assert.ok(diag.difference.changed > 0); assert.equal(diag.difference.addedOutsideAlpha, 0);
  assert.ok(diag.cropDifference.changed > 0); assert.equal(diag.cropDifference.addedOutsideAlpha, 0);
  assert.deepEqual(diag.beforeState, diag.afterState); assert.equal(diag.cachedIdentity, true);
  assert.equal(diag.invalidated, true); assert.equal(diag.missingSourceInk, 0);
  report.checks.push({ name: 'actual Canvas2D holes, crop, context state and cache invalidation', status: 'PASS', evidence: diag });
  console.log('PASS actual Canvas2D alpha/crop/cache');
  for (const maskId of ['jungle', 'feral', 'wolf']) for (const morph of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    const result = await page.evaluate(({ morph, maskId }) => window.biomaskDamageQaV5.nativeCase(morph, maskId), { morph, maskId });
    for (const kind of ['intact', 'damaged', 'native', 'body']) { await savePng(`${maskId}-${morph}-${kind}.png`, result[kind + 'Png']); delete result[kind + 'Png']; }
    assert.deepEqual(result.missing, []); assert.equal(result.copied, true); assert.equal(result.damagedCopied, true); assert.equal(result.nativeCopied, true);
    assert.ok(result.groundDifference.opaque > 10, `${maskId}/${morph} must draw a real object`);
    assert.ok(result.groundDifference.changed > 0, `${maskId}/${morph} damage must be visible`);
    assert.equal(result.groundDifference.addedOutsideAlpha, 0, `${maskId}/${morph} damage cannot create detached pixels`);
    assert.equal(result.bodyBefore, result.bodyAfter); assert.equal(result.opticsBefore, result.opticsAfter); assert.equal(result.intensityBefore, result.intensityAfter);
    assert.notEqual(result.normalHash, result.nativeHash);
    report.checks.push({ name: `${maskId}/${morph}: exact native silhouette, bare fit and read-only copy`, status: 'PASS', evidence: result });
    console.log(`PASS ${maskId}/${morph}`);
  }
  const material = await page.evaluate(() => window.biomaskDamageQaV5.visionMaterialProbe());
  for (const mode of ['normal', 'thermal', 'native-red']) assert.ok(material[mode].alpha > 0);
  assert.notEqual(material.normal.hash, material.thermal.hash); assert.notEqual(material.normal.hash, material['native-red'].hash);
  report.checks.push({ name: 'shell overlay is processed by the real metal vision context', status: 'PASS', evidence: material });
  const sheet = await page.screenshot({ fullPage: true }); await writeFile(resolve(out, 'native-bare-mask-sheet.png'), sheet);
  report.captures.push({ file: 'native-bare-mask-sheet.png', sha256: sha(sheet) });
  native.assertSuccessful(); assert.deepEqual(report.errors, []);
} catch (error) { failure = error; report.failure = error.stack ?? String(error); }
finally {
  report.finishedAt = new Date().toISOString(); report.nativeResources = native.evidence();
  report.sourceChangedDuringRun = Object.entries(sources).filter(([file, hash]) => sha(readFileSync(resolve(root, file))) !== hash).map(([file]) => file);
  report.pass = !failure && report.sourceChangedDuringRun.length === 0;
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser?.close(); await new Promise(done => server.close(done));
}
if (failure) throw failure;
assert.equal(report.pass, true, 'Production sources changed during native proof');
console.log(`PASS ${report.checks.length}/${report.checks.length}; ${relative(root, out)}`);
