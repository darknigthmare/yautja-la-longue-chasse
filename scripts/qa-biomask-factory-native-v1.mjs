/** Three bounded regressions of the real hunt/Isles factory in Chromium.
 * Exact repository PNG/WebP bytes, native Canvas 2D; no renderer or texture stub.
 * CHROMIUM_PATH and BIOMASK_FACTORY_QA_OUTPUT may select host and evidence folder.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.env.BIOMASK_FACTORY_QA_OUTPUT ?? resolve(root, 'production/biomask-fit-v1/factory-native'));
const digest = value => createHash('sha256').update(value).digest('hex');
const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } }).trim();
const sourceHashes = {}, served = new Map(), missing = new Set(), errors = [];
const report = { sourceCommit: git(['rev-parse', 'HEAD']), generatedAt: new Date().toISOString(), passed: false,
  scope: 'Three classic/reference/Jungle cases: Lasershot intact, Crossbolt right arm absent, Exalted offhand model right arm reconstructed. Actual factory and Chromium Canvas.',
  instrumentation: 'QA-only read-only snapshot of factory closure Loadout; real drawImage observer calls the unchanged browser method and traces native intermediate canvases. No production renderer or image is replaced.',
  limitations: ['Medical injury and repair are declared reducer fixtures, not a played hunt. The separate GameClient recipe qualifies that flow.',
    'One anatomy, right arm and fixed native pose; not all morphs, moving poses, campaign navigation, production deployment or artistic validation.'],
  sourceHashes, assets: [], errors, missing: [], changedSources: [] };
await mkdir(output, { recursive: true });
const fixture = resolve(root, 'tests/browser/biomask-factory-native-v1.fixture.mjs');
let browser, server;
try {
  const result = await build({ absWorkingDir: root, entryPoints: [fixture], bundle: true, write: false, platform: 'browser', format: 'esm',
    target: 'es2022', jsx: 'automatic', minify: true, outfile: '/tmp/biomask-factory-native-v1/fixture.js', logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' }, loader: { '.css': 'empty', '.module.css': 'empty' },
    plugins: [{ name: 'observe-exact-factory-loadout', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|m?jsx?|json)$/ }, args => {
        if (!args.path.startsWith(root) || args.path.includes('/node_modules/')) return;
        const bytes = readFileSync(args.path); sourceHashes[relative(root, args.path)] = digest(bytes);
        if (args.path !== resolve(root, 'app/game/HuntCanvas.tsx')) return;
        const anchor = '    canvas,\n    maskOpticsCanvas,';
        let contents = bytes.toString(); assert.equal(contents.split(anchor).length, 2, 'The factory return is unique');
        contents = contents.replace(anchor, '    qaLoadoutSnapshot: () => structuredClone(loadout),\n' + anchor);
        return { contents, loader: 'tsx' };
      });
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
    } }] });
  stop();
  sourceHashes['scripts/qa-biomask-factory-native-v1.mjs'] = digest(readFileSync(fileURLToPath(import.meta.url)));
  sourceHashes['scripts/lib/read-public-asset-v252.mjs'] = digest(readFileSync(resolve(root, 'scripts/lib/read-public-asset-v252.mjs')));
  const js = result.outputFiles.find(file => file.path.endsWith('.js')).contents;
  report.bundleSha256 = digest(js);
  const html = '<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#172820;color:#eee;font:16px sans-serif}h1{font-size:20px;margin:12px}main{display:flex;gap:8px}img{width:384px;height:512px;background:#243c2f}</style><h1>Factory : Lasershot intact · Crossbolt absent · Exalted reconstruit</h1><main></main><script type="module" src="/fixture.js"></script>';
  server = createServer((req, res) => {
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname;
    if (pathname === '/') { res.writeHead(200, { 'content-type': 'text/html' }).end(html); return; }
    if (pathname === '/fixture.js') { res.writeHead(200, { 'content-type': 'text/javascript' }).end(js); return; }
    if (pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
    try {
      assert.match(pathname, /^\/(?:game|assets)\//);
      assert.ok(resolve(root, 'public', '.' + pathname).startsWith(resolve(root, 'public') + sep));
      const bytes = readPublicAssetV252(root, pathname); assert.ok(bytes, 'Native image bytes are required');
      const blob = git(['rev-parse', 'HEAD:public' + pathname]);
      assert.equal(createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex'), blob);
      served.set(pathname, { path: pathname, gitBlob: blob, sha256: digest(bytes), bytes: bytes.length });
      res.writeHead(200, { 'content-type': ({ '.png': 'image/png', '.webp': 'image/webp' })[extname(pathname)] ?? 'application/octet-stream' }).end(bytes);
    } catch { missing.add(pathname); res.writeHead(404).end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  report.browserVersion = browser.version();
  const page = await browser.newPage({ viewport: { width: 1180, height: 580 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin);
  await page.waitForFunction(() => typeof window.runFactoryInspectionV1 === 'function');
  Object.assign(report, await page.evaluate(() => window.runFactoryInspectionV1()));
  assert.equal(report.cases.length, 3);
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
  for (const [path, original] of Object.entries(sourceHashes)) if (digest(readFileSync(resolve(root, path))) !== original) report.changedSources.push(path);
  assert.deepEqual(report.changedSources, [], 'Executed production sources stayed unchanged');
  await page.locator('img[data-factory-case]').evaluateAll(async images => { await Promise.all(images.map(image => image.decode())); });
  const capture = resolve(output, 'factory-three-native-cases.png');
  await page.screenshot({ path: capture, fullPage: true });
  report.capture = { file: 'factory-three-native-cases.png', sha256: digest(readFileSync(capture)) };
  report.passed = true;
} catch (error) {
  report.passed = false; report.failure = String(error); process.exitCode = 1;
} finally {
  stop(); await browser?.close();
  if (server) await new Promise(done => server.close(done));
  report.assets = [...served.values()]; report.missing = [...missing];
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: report.passed, cases: report.cases?.length ?? 0, assets: report.assets.length, missing: report.missing.length, failure: report.failure ?? null, output }));
}
