import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = resolve(root, 'tests/browser/hunt-trophy-gestures-v281.fixture.jsx');
const output = resolve(process.env.HUNT_GESTURE_QA_OUTPUT ?? `/tmp/hunt-trophy-gestures-v281/${new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-')}`);
await mkdir(output, { recursive: true });
const hash = data => createHash('sha256').update(data).digest('hex');
const sources = {}, servedAssets = {}, errors = [];
const report = { createdAt: new Date().toISOString(), status: 'building', output,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  scope: 'Six controlled native hunt poses: quick/careful flay, careful skull and spine, quick head, careful forearm, admitted suspension. Real HuntCanvas state admission, simulation, asset bank, actor dimensions, rig and layered rendering. Not a complete played hunt or human artistic approval.',
  instrumentation: 'One current minified bundle. QA adds exports of unchanged native functions and exposes the native renderer bank; no algorithm is replaced. No background assets, baseline bundle, movie, server framework or full game mount. Textures come from verified HEAD blobs; esbuild stops before Chromium starts.',
  driverSha256: hash(readFileSync(fileURLToPath(import.meta.url))), fixtureSha256: hash(readFileSync(fixture)), sources, servedAssets, errors };
const reportPath = resolve(output, 'report.json');
await writeFile(reportPath, JSON.stringify(report, null, 2));
let server, browser, failure;
try {
  const result = await build({ absWorkingDir: root, entryPoints: [fixture], bundle: true, write: false,
    format: 'esm', jsx: 'automatic', platform: 'browser', target: 'es2022', minify: true,
    define: { 'process.env.NODE_ENV': '"production"' }, external: ['/game/*', '/assets/*'],
    outfile: '/tmp/hunt-trophy-gestures-v281-memory/fixture.js', logLevel: 'silent',
    plugins: [{ name: 'exact-native-exports-and-source-fingerprints', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
        const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
        const extension = extname(args.path).slice(1); let contents = bytes.toString();
        if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
          const anchor = '    canvas,\n    maskOpticsCanvas,';
          assert.equal(contents.split(anchor).length, 2, 'The exact native renderer return must be unique');
          contents = contents.replace(anchor, '    qaBank: bank,\n' + anchor);
          contents += '\nexport const qaHuntGesturesV281 = { makeGameState, makeEnemy, damageEnemy, updateHuntRitesV77, riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, createModularHunterCanvasRenderer, currentHuntFieldWorkV112, currentHuntSuspensionV271, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77 };\n';
        }
        return { contents, loader: extension === 'css' ? args.path.endsWith('.module.css') ? 'local-css' : 'css' : extension };
      });
    } }, { name: 'case-sensitive-biomask-import', setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
    } }] });
  stop();
  const js = result.outputFiles.find(file => file.path.endsWith('.js')).contents;
  const css = result.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
  report.bundle = { bytes: js.length, sha256: hash(js), cssBytes: css.length };
  report.status = 'loading-native-bank'; await writeFile(reportPath, JSON.stringify(report, null, 2));
  const types = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.json': 'application/json' };
  const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>V281 · Gestes natifs</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#09110f}canvas{display:block}</style><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
  server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
      if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      if (path === '/' || path === '/fixture.js' || path === '/fixture.css') {
        res.writeHead(200, { 'content-type': path === '/' ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'text/css' });
        res.end(path === '/' ? html : path.endsWith('.js') ? js : css); return;
      }
      if (!/^\/(game|assets)\//.test(path) || path.includes('..') || path.includes('\\')) throw new Error('Not a native asset');
      const local = resolve(root, 'public', '.' + path), gitPath = `HEAD:public${path}`;
      const bytes = existsSync(local) ? await readFile(local) : execFileSync('git', ['show', gitPath],
        { cwd: root, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
      const blobId = execFileSync('git', ['rev-parse', gitPath], { cwd: root, encoding: 'utf8' }).trim();
      assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), blobId);
      servedAssets[path] = { bytes: bytes.length, sha256: hash(bytes), gitBlob: blobId,
        source: existsSync(local) ? 'workspace-verified-against-HEAD' : 'HEAD-blob-memory' };
      res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }); res.end(bytes);
    } catch (error) { errors.push(`asset ${req.url}: ${String(error)}`); res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  report.chromiumArgs = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--renderer-process-limit=1'];
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true, args: report.chromiumArgs });
  report.chromiumVersion = browser.version();
  const page = await browser.newPage({ viewport: { width: 1200, height: 756 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error))); page.on('crash', () => errors.push('Chromium page crashed'));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin);
  await page.waitForFunction(() => window.huntTrophyGesturesV281?.ready, null, { timeout: 60000 });
  report.status = 'rendering-single-sheet'; await writeFile(reportPath, JSON.stringify(report, null, 2));
  const sample = await page.evaluate(() => window.huntTrophyGesturesV281.sheet());
  const { png, ...evidence } = sample;
  const bytes = Buffer.from(png.split(',')[1], 'base64');
  await writeFile(resolve(output, 'native-gestures-v281.png'), bytes);
  report.sheet = { file: 'native-gestures-v281.png', bytes: bytes.length, sha256: hash(bytes), ...evidence };
  assert.deepEqual(errors, [], 'No missing texture, browser error or crash');
  assert.deepEqual(sample.missing, []); assert.equal(sample.bodyParts, 15); assert.equal(sample.samples.length, 6);
  assert.equal(new Set(sample.samples.map(entry => entry.digest)).size, 6);
  for (const entry of sample.samples) {
    assert.equal(entry.enemySize.width, 66); assert.equal(entry.enemySize.height, 96);
    assert.equal(entry.bodyCount, 1); assert.equal(entry.enemyCount, 1); assert.ok(entry.nativeBodyPaints >= 15);
    assert.ok(entry.footDrift < 1e-6, 'The native soles stay planted');
    assert.equal(entry.activeOperation.action, entry.action);
    if (entry.action !== 'hang') assert.equal(entry.activeOperation.methodV281, entry.method);
    if (entry.action.startsWith('harvest-')) assert.ok(entry.progress > entry.releaseProgress);
  }
  const hang = sample.samples.at(-1); assert.ok(hang.cable); assert.deepEqual(hang.cable.frontGrip, hang.hand);
  report.status = 'pass'; console.log('PASS six native gesture samples, single controlled sheet');
} catch (error) { failure = error; report.status = 'fail'; report.failure = String(error); }
finally {
  stop();
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await writeFile(reportPath, JSON.stringify(report, null, 2)); console.log('REPORT', reportPath);
}
if (failure) throw failure;
