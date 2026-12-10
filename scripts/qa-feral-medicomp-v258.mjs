/** Real HuntCanvas medical presentation, original PNG, controlled HTTP failure. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, process.env.FERAL_MEDICOMP_QA_OUTPUT ?? 'production/freeroam-continuation-v258/feral-medicomp');
const startedAt = new Date().toISOString(), attempt = resolve(output, 'attempts', startedAt.replace(/[:.]/g, '-'));
await mkdir(attempt, { recursive: true });
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const spec = JSON.parse(await readFile(resolve(root, 'app/game/data/feralMedicompV258.json'), 'utf8'));
const sourceHashes = {}, assets = new Map(), requests = [], unexpectedMissing = [], errors = [], results = [], captures = [];
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/feral-medicomp-v258.fixture.tsx'],
  bundle: true, write: false, format: 'esm', jsx: 'automatic', platform: 'browser', target: 'es2022',
  external: ['/game/*', '/assets/*'], outfile: '/tmp/feral-medicomp-v258/fixture.js', logLevel: 'silent',
  plugins: [{ name: 'observe-existing-hunt-runtime', setup(builder) {
    builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
      if (!args.path.startsWith(root) || args.path.includes('/node_modules/')) return;
      const bytes = readFileSync(args.path); sourceHashes[relative(root, args.path)] = sha(bytes);
      const extension = extname(args.path).slice(1);
      let contents = bytes.toString();
      if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
        const anchor = '    canvas,\n    maskOpticsCanvas,';
        assert.equal(contents.split(anchor).length, 2, 'unique exact native renderer return identified');
        contents = contents.replace(anchor, '    qaBank: bank,\n' + anchor);
        contents += '\nexport const qaFeralMedicompV258 = { makeGameState, stepGame, solvePlayerRigFrame, drawHunterLayered, createModularHunterCanvasRenderer };\n';
      }
      return { contents, loader: extension === 'css' ? (args.path.endsWith('.module.css') ? 'local-css' : 'css') : extension };
    });
  } }, { name: 'case-sensitive-biomask-modules', setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
      args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const exec = promisify(execFile), cache = new Map(), waiters = [];
let reads = 0, outage = false, scenario = '';
async function sourceBytes(path) {
  let pending = cache.get(path);
  if (!pending) {
    pending = readFile(resolve(root, 'public', '.' + path)).catch(async () => {
      if (reads >= 2) await new Promise(done => waiters.push(done)); else reads++;
      try { return (await exec('git', ['show', `HEAD:public${path}`], { cwd: root, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024 })).stdout; }
      finally { const next = waiters.shift(); if (next) next(); else reads--; }
    });
    cache.set(path, pending);
  }
  return pending;
}
const types = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.json': 'application/json' };
let browser, server, failure;
async function capture(name, result) {
  const { png, closeupPng, ...evidence } = result;
  for (const [suffix, data] of [['phases', png], ['contact', closeupPng]]) {
    if (!data) continue;
    const bytes = Buffer.from(data.split(',')[1], 'base64'), path = resolve(attempt, `${name}-${suffix}.png`);
    await writeFile(path, bytes); captures.push({ scenario: name, kind: suffix, path: relative(root, path), sha256: sha(bytes) });
  }
  return evidence;
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function verify(evidence, missing) {
  assert.equal(evidence.selection, spec.referenceId);
  assert.equal(evidence.loadedParts, evidence.expectedParts);
  assert.deepEqual(evidence.missing, missing ? [spec.source.src] : []);
  assert.equal(evidence.selectionInventoryLoadoutUnchanged, true);
  assert.deepEqual(evidence.gameplay, evidence.baselineGameplay, 'cosmetic must leave real gameplay identical');
  assert.equal(evidence.gameplay.charges, 0);
  assert.ok(Math.abs(evidence.gameplay.health / evidence.gameplay.maxHealth - .81) < 1e-8);
  assert.equal(evidence.gameplay.treatment, null);
  assert.equal(evidence.gameplay.sounds.filter(sound => sound === 'medicomp').length, 1);
  assert.equal(evidence.gameplay.sounds.filter(sound => sound === 'yautja-pain').length, 1);
  assert.equal(new Set(evidence.samples.map(sample => sample.digest)).size, 6);
  assert.deepEqual(evidence.samples.map(sample => sample.treatment?.stage ?? 'idle'),
    ['open-kit', 'position-tool', 'close-wound', 'recover', 'stow-kit', 'idle']);
  for (const sample of evidence.samples) {
    assert.deepEqual(sample.gameplay, sample.baselineGameplay, 'phase gameplay must match unselected baseline');
    assert.equal(sample.pausePixelStable, true); assert.equal(sample.pauseGameplayStable, true);
    if (sample.treatment) assert.ok(sample.footDrift < 1e-6, 'native feet stay planted throughout treatment');
    if (sample.treatment?.settle === 1) assert.ok(sample.palmGap < 1e-6, 'back palm holds the existing kit');
    if (sample.treatment) assert.ok(sample.gripGap < 1e-8, 'Feral source grip follows actual solved front palm');
    if (sample.treatment?.contact === 1) assert.ok(sample.contactGap < .02, 'Feral instrument touches the actual thigh wound');
    const visible = !!sample.treatment && sample.treatment.settle * sample.treatment.toolVisibility > 1e-8;
    if (visible && !missing) {
      assert.ok(sample.imageIndex >= 0, 'real source PNG is drawn during tool use');
      assert.equal(sample.fallbackIndex, -1, 'loaded source replaces only the native clamp');
      assert.ok(sample.frontHandIndex > sample.imageIndex, 'front fingers remain in front of the instrument');
      // Canvas stores/combines its transform with float precision. This is a
      // thousandth of a rendered pixel; world-space grip remains at 1e-8.
      assert.ok(gap(sample.actualContact, sample.expectedCanvasContact) < .001, 'actual canvas transform matches solved contact');
      assert.ok(Math.abs(sample.imageAlpha - sample.treatment.settle * sample.treatment.toolVisibility) < 1e-8);
    } else if (visible) {
      assert.equal(sample.imageIndex, -1); assert.ok(sample.fallbackIndex >= 0, 'HTTP failure keeps the visible native clamp');
      assert.ok(sample.frontHandIndex > sample.fallbackIndex);
    } else { assert.equal(sample.imageIndex, -1); assert.equal(sample.fallbackIndex, -1); }
    if (sample.treatment?.settle === 1) assert.ok(sample.backHandIndex > sample.kitIndex && sample.kitIndex >= 0);
  }
  assert.equal(evidence.samples[2].treatment.contact, 1);
  assert.ok(evidence.samples[2].treatment.pain > .9);
  if (missing) assert.equal(evidence.source, null);
  else assert.deepEqual(evidence.source, { src: spec.source.src, width: spec.source.width, height: spec.source.height });
}
try {
  server = createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost'), path = decodeURIComponent(url.pathname);
    const entry = { scenario, path, status: null, intentionalOutage: outage && path === spec.source.src }; requests.push(entry);
    const send = (status, type, bytes) => { entry.status = status;
      if (!response.destroyed) { response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); response.end(bytes); } };
    if (path === '/') return send(200, 'text/html; charset=utf-8', '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Medicomp Feral V258</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}#root{max-width:1200px;margin:auto}canvas{display:block;width:100%;height:auto}</style><div id="root"></div><script type="module" src="/qa.js"></script></html>');
    if (path === '/qa.js') return send(200, 'text/javascript; charset=utf-8', js);
    if (path === '/qa.css') return send(200, 'text/css; charset=utf-8', css);
    if (path === '/favicon.ico') return send(204, 'text/plain', '');
    const file = resolve(root, 'public', '.' + path);
    if (!/^\/(game|assets)\//.test(path) || path.includes('\\') || !file.startsWith(resolve(root, 'public') + sep)) return send(400, 'text/plain', 'Invalid fixture source');
    if (entry.intentionalOutage) return send(503, 'text/plain', 'Controlled medical source outage');
    try { const bytes = await sourceBytes(path); assets.set(path, { bytes: bytes.length, sha256: sha(bytes) });
      send(200, types[extname(path)] ?? 'application/octet-stream', bytes); }
    catch { unexpectedMissing.push(path); send(404, 'text/plain', 'Missing native source'); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error))); page.setDefaultTimeout(60000);
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  for (const test of [
    { name: 'feral-native', body: null, facing: 1 },
    { name: 'spiked-tail', body: 'observations-spiked-tail', facing: 1 },
    { name: 'hornhead-mirrored', body: 'observations-hornhead', facing: -1 },
    { name: 'feral-native-http-fallback', body: null, facing: 1, missing: true },
  ]) {
    scenario = test.name; outage = !!test.missing;
    console.log(JSON.stringify({ stage: 'native-medical-treatment', ...test }));
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.feralMedicompQA);
    const evidence = await capture(test.name, await page.evaluate(({ body, facing }) =>
      window.feralMedicompQA.sheet(body, facing), test));
    const result = { name: test.name, status: 'pending', evidence }; results.push(result);
    try { verify(evidence, test.missing); result.status = 'PASS'; }
    catch (error) { result.status = 'FAIL'; result.failure = String(error); throw error; }
    if (!test.body) assert.equal(evidence.bodyMorph, 'feral');
    console.log(JSON.stringify({ stage: 'completed', name: test.name, status: result.status, loadedParts: evidence.loadedParts }));
  }
  assert.deepEqual(errors, []); assert.deepEqual(unexpectedMissing, []);
  assert.equal(assets.get(spec.source.src)?.sha256, spec.source.sha256);
  assert.equal(requests.filter(request => request.intentionalOutage && request.status === 503).length, 1);
} catch (error) { failure = String(error); process.exitCode = 1; }
finally {
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  const report = { scope: 'Real HuntCanvas state, step and layered renderer on native Feral, Spiked Tail and Hornhead; six treatment phases and actual HTTP source failure. No full-campaign or canonical 1:1 certification.',
    instrumentation: 'QA bundle only exposes existing functions and its native renderer asset bank; no production code is replaced.',
    startedAt, finishedAt: new Date().toISOString(), status: failure ? 'FAIL' : 'PASS', failure,
    results, captures, errors, unexpectedMissing, requests, sourceHashes, changedSources, bundleSha256: sha(js), assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, scenarios: results.map(({ name, status }) => ({ name, status })),
    images: captures.length, assets: assets.size, errors, unexpectedMissing, changedSources, failure }));
}
