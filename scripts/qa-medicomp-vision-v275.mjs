import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, process.env.MEDICOMP_VISION_QA_OUTPUT ?? 'production/hunt-feedback-v275/medicomp-vision');
await mkdir(output, { recursive: true });
const hash = data => createHash('sha256').update(data).digest('hex'), sources = {}, errors = [], checks = [];
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/medicomp-vision-v275.fixture.ts'], bundle: true, write: false,
  format: 'esm', platform: 'browser', target: 'es2022', logLevel: 'silent', plugins: [{ name: 'hash-executed-sources', setup(builder) {
    builder.onLoad({ filter: /\.(ts|js|json)$/ }, args => {
      if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
      const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
      return { contents: bytes.toString(), loader: extname(args.path).slice(1) };
    });
  } }] });
const js = bundle.outputFiles[0].contents;
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><style>body{margin:28px;background:#0b1414;color:#e5efde;font:14px system-ui}h1{font-size:25px;margin-bottom:8px}p{color:#a7b8b2;font-size:12px}#samples{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}h2{font-size:16px;margin-top:18px}h3{font-size:13px;font-weight:400;color:#a7b8b2}canvas{width:100%;height:auto;display:block;background:#050909;border:1px solid #263d38}</style><h1>Médicomp · lecture des matières</h1><p>Rendu natif isolé, agrandi ×2 · même instant de soin · signatures de jeu</p><div id="samples"></div><script type="module" src="/fixture.js"></script></html>';
const server = createServer((req, res) => {
  if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); }
  else if (req.url === '/fixture.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(js); }
  else { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`, report = { status: 'RUNNING', createdAt: new Date().toISOString(), checks,
  sources, bundleSha256: hash(js), missingResources: [], errors };
let browser, failure;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 650 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error)));
  page.on('response', response => { if (response.status() >= 400) report.missingResources.push({ url: response.url(), status: response.status() }); });
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin); await page.waitForFunction(() => window.medicompVisionV275);
  const result = await page.evaluate(() => window.medicompVisionV275.run()); report.scope = result.scope; report.evidence = result.evidence;
  for (const entry of result.evidence) {
    assert.equal(entry.inheritedHunterHash, entry.inheritedTerrainHash, `${entry.mode}: enclosing actor cannot alter medical materials`);
    assert.deepEqual(entry.before, entry.after, `${entry.mode}: transforms, alpha and caller styles restored`);
    for (const [name, sample] of Object.entries(entry.samples)) {
      for (let i = 0; i < 3; i++) assert.ok(Math.abs(sample.actual[i] - sample.expected[i]) <= 3,
        `${entry.mode}/${name}: pixel ${sample.actual} must follow material response ${sample.expected}`);
      assert.ok(Math.abs(sample.actual[3] - Math.round(sample.expectedAlpha * 255)) <= 1, `${entry.mode}/${name}: original opacity`);
    }
    assert.ok(entry.changedPixelsWithoutBlood > 0);
    const bounds = entry.changedBoundsWithoutBlood, [x, y] = entry.woundScreen;
    assert.ok(bounds.left >= x - 40 && bounds.right <= x + 40 && bounds.top >= y - 40 && bounds.bottom <= y + 40,
      `${entry.mode}: blood opt-out changes only the wound residue`);
    checks.push({ name: entry.mode, status: 'PASS' });
  }
  assert.equal(new Set(result.evidence.map(entry => entry.inheritedHunterHash)).size, 4, 'four actual raster outputs');
  assert.deepEqual(errors, []); assert.deepEqual(report.missingResources, []);
  const file = 'medicomp-materials-four-visions.png';
  const png = await page.screenshot({ fullPage: true }); await writeFile(resolve(output, file), png);
  report.image = { file, sha256: hash(png) }; report.status = 'PASS';
} catch (error) { failure = error; report.status = 'FAIL'; report.failure = String(error); }
finally {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
  report.sourceChangesDuringRun = Object.keys(sources).filter(file => hash(readFileSync(resolve(root, file))) !== sources[file]);
  if (report.sourceChangesDuringRun.length) { report.status = 'FAIL'; failure ??= new Error('Source changed during run'); }
  await writeFile(resolve(output, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify({ status: report.status, checks: checks.length, sources: Object.keys(sources).length, errors,
  missingResources: report.missingResources, sourceChangesDuringRun: report.sourceChangesDuringRun, failure: report.failure }, null, 2));
if (failure) { console.error(failure); process.exitCode = 1; }
