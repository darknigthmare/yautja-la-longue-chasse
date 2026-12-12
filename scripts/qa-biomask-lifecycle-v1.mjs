import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, process.env.BIOMASK_LIFECYCLE_QA_OUTPUT ?? 'production/biomask-lifecycle-v1/browser');
await mkdir(output, { recursive: true });
const exec = promisify(execFile), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const git = args => exec('git', args, { cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
  timeout: 15000, maxBuffer: 32 * 1024 * 1024, encoding: 'buffer' }).then(r => r.stdout);
const tree = (await git(['ls-tree', '-r', 'HEAD', 'public'])).toString();
const objects = new Map(tree.split('\n').flatMap(line => { const m = /^\d+ blob ([0-9a-f]{40})\tpublic(\/.*)$/.exec(line); return m ? [[m[2], m[1]]] : []; }));
const report = { status: 'RUNNING', generatedAt: new Date().toISOString(), head: (await git(['rev-parse', 'HEAD'])).toString().trim(),
  scope: 'Real development lab, production HuntCanvas modular compositor and lifecycle reducer in an isolated React browser fixture. No full mission or campaign award.',
  limitations: ['Artistic 1:1 fidelity is not certified.', 'Audio checks observe native Web Audio starts; they do not establish perceptual film-sound accuracy.',
    'Diagnostic impacts call the real lifecycle reducer; combat hit detection is covered separately.', 'Mask persistence here uses the actual normalizer in a separate lab storage key.'],
  sources: {}, checks: [], captures: [], assets: [], missingResources: [], runtimeErrors: [], observations: {} };
const built = await build({ absWorkingDir: root, entryPoints: ['tests/browser/biomask-lifecycle-v1.fixture.tsx'],
  bundle: true, write: false, outfile: resolve(output, 'fixture.js'), format: 'iife', platform: 'browser', target: 'es2022',
  minify: true, jsx: 'automatic', logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.css': 'local-css' }, external: ['/game/*', '/assets/*'],
  plugins: [{ name: 'hash-executed-sources', setup(builder) {
    builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
      if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
      const bytes = readFileSync(args.path); report.sources[relative(root, args.path)] = hash(bytes);
      return { contents: bytes.toString(), loader: extname(args.path) === '.css' ? 'local-css' : extname(args.path).slice(1) };
    });
  } }] });
const files = new Map(built.outputFiles.map(file => ['/' + basename(file.path), file.contents]));
report.bundleSha256 = hash(files.get('/fixture.js'));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Biomask lifecycle QA</title><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#0a1512}</style><div id="root"></div><script src="/fixture.js"></script></html>';

// Fetch only exact public blobs referenced by the checked-out HEAD. Grouping
// sparse-clone misses avoids a separate network round trip for every limb.
const pending = [], cache = new Map(); let timer, processing = false;
const runInput = (args, input, env = process.env) => new Promise((resolveJob, reject) => {
  const child = spawn('git', args, { cwd: root, env, stdio: ['pipe', 'pipe', 'pipe'] });
  const stdout = [], stderr = []; const timeout = setTimeout(() => child.kill('SIGTERM'), 45000);
  child.stdout.on('data', data => stdout.push(data)); child.stderr.on('data', data => stderr.push(data)); child.on('error', reject);
  child.on('exit', code => { clearTimeout(timeout); if (code === 0) resolveJob(Buffer.concat(stdout)); else reject(new Error(Buffer.concat(stderr).toString().slice(-1800) || `git exited ${code}`)); });
  child.stdin.end(input);
});
async function flush() {
  if (processing || !pending.length) return;
  processing = true; const batch = pending.splice(0);
  try {
    const ids = [...new Set(batch.map(job => job.sha))];
    const check = (await runInput(['cat-file', '--batch-check=%(objectname) %(objecttype)'], ids.join('\n') + '\n', { ...process.env, GIT_NO_LAZY_FETCH: '1' })).toString();
    const missing = check.split('\n').filter(line => line.endsWith(' missing')).map(line => line.split(' ')[0]);
    if (missing.length) await runInput(['-c', 'fetch.negotiationAlgorithm=noop', 'fetch', 'origin', '--no-tags', '--no-write-fetch-head', '--recurse-submodules=no', '--filter=blob:none', '--stdin'], missing.join('\n') + '\n');
    for (const job of batch) {
      try {
        const bytes = await git(['cat-file', 'blob', job.sha]);
        const actual = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
        assert.equal(actual, job.sha);
        assert.ok(!bytes.subarray(0, 100).toString().startsWith('version https://git-lfs.github.com/spec/v1'), 'LFS object unavailable');
        report.assets.push({ path: job.path, blob: job.sha, sha256: hash(bytes), bytes: bytes.length }); job.resolve(bytes);
      } catch (error) { report.missingResources.push({ path: job.path, reason: String(error) }); job.resolve(null); }
    }
  } catch (error) { for (const job of batch) { report.missingResources.push({ path: job.path, reason: String(error) }); job.resolve(null); } }
  finally { processing = false; if (pending.length) timer = setTimeout(flush, 20); }
}
function asset(path) {
  if (!cache.has(path)) {
    const sha = objects.get(path);
    cache.set(path, sha ? new Promise(resolveJob => { pending.push({ path, sha, resolve: resolveJob }); clearTimeout(timer); timer = setTimeout(flush, 30); }) : Promise.resolve(null));
  }
  return cache.get(path);
}
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
  if (path === '/') { res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }).end(html); return; }
  if (path === '/favicon.ico') { res.writeHead(204).end(); return; }
  if (path === '/fixture.css' && !files.has(path)) { res.writeHead(200, { 'content-type': 'text/css' }).end(''); return; }
  if (files.has(path)) { res.writeHead(200, { 'content-type': mime[extname(path)] }).end(files.get(path)); return; }
  const bytes = objects.has(path) ? await asset(path) : null;
  if (!bytes) report.missingResources.push({ path, status: 404 });
  res.writeHead(bytes ? 200 : 404, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(bytes ?? `Asset unavailable: ${path}`);
});
await new Promise(resolveJob => server.listen(0, '127.0.0.1', resolveJob));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser, failure;
const launchBrowser = () => chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? '/tmp/chromium', headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
try {
  browser = await launchBrowser(); report.browser = browser.version();
  let page = await browser.newPage({ viewport: { width: 1280, height: 1060 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => report.runtimeErrors.push(String(error)));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.__biomaskAudioStarts = 0;
    for (const name of ['createOscillator', 'createBufferSource']) {
      const original = AudioContext.prototype[name];
      AudioContext.prototype[name] = function (...args) {
        const node = original.apply(this, args), start = node.start;
        node.start = function (...values) { window.__biomaskAudioStarts++; return start.apply(this, values); }; return node;
      };
    }
  });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  const snapshot = () => page.locator('[data-qa-snapshot]').textContent().then(JSON.parse);
  const ready = async (morph = 'classic', mask = 'jungle') => { await page.locator(`[data-biomask-actor][data-morph="${morph}"][data-mask="${mask}"]`).waitFor({ timeout: 60000 }); const s = await snapshot(); assert.ok(s.ready, s.message); assert.deepEqual(s.missingAssets, []); return s; };
  const click = action => page.locator(`[data-qa-${action}]`).click();
  const advance = async delta => { await page.locator('[data-qa-step]').fill(String(delta)); await click('advance'); return snapshot(); };
  const capture = async (name, selector = '[data-biomask-lab]') => { const bytes = await page.locator(selector).screenshot({ type: 'png' }); const file = name + '.png'; await writeFile(resolve(output, file), bytes); report.captures.push({ file, sha256: hash(bytes), bytes: bytes.length }); };
  const pixels = () => page.locator('[data-biomask-actor]').evaluate(async canvas => {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(x => x.toString(16).padStart(2, '0')).join('');
    let opaque = 0; for (let i = 3; i < data.length; i += 4) if (data[i] > 128) opaque++;
    return { digest, opaque };
  });
  const check = (name, value = true) => { assert.ok(value, name); report.checks.push({ name, passed: true }); console.log('ok: ' + name); };
  await ready(); report.observations.initialPixels = await pixels(); await capture('01-equipped-bare');
  check('Native body, bare fitting inspection and original mask assets load', report.observations.initialPixels.opaque > 10000);
  await click('sound');
  await click('remove'); let s = await advance(.54); check('Disconnect removes electronic vision before the shell leaves the face', s.worn && !s.online && s.vision === 'native-red' && s.events.includes('air-release'));
  await capture('02-disconnect-vapor'); const pausedBefore = await pixels(), clockBefore = s.elapsed;
  await page.waitForTimeout(300); check('Paused clock and rendered pixels stay fixed', (await snapshot()).elapsed === clockBefore && (await pixels()).digest === pausedBefore.digest);
  s = await advance(.56); check('Detached mask enters the hand once', !s.worn && s.mask.operation.kind === 'remove' && s.events.filter(x => x === 'detach').length === 1);
  await capture('03-mask-in-hand'); await advance(1); await click('drop'); s = await snapshot();
  check('Dropping the stored mask retains its belt origin', s.mask.operation.fromStowed === true && !s.worn);
  await capture('03b-drop-from-belt'); await advance(1); await click('recover'); await advance(1);
  await click('equip'); s = await advance(.72);
  check('Seated shell remains offline until calibration', s.worn && !s.online); await capture('04-seat-before-boot');
  s = await advance(.7); check('Boot restores the selected thermal mode', s.online && s.vision === 'thermal'); await advance(.4);
  await click('drop'); await advance(1.1); await capture('05-lowering-mask'); s = await advance(.7);
  check('Drop keeps one physical mask at a fixed ground coordinate', s.mask.location === 'ground' && s.mask.maskId === 'jungle' && s.mask.condition === 100);
  const ground = s.mask.ground; await capture('06-ground-mask'); await click('facing'); assert.deepEqual((await snapshot()).mask.ground, ground); await click('facing');
  const previousPickups = s.events.filter(x => x === 'pickup').length;
  await click('recover'); s = await advance(.48); check('Pickup transfers ownership once and keeps the original condition', s.mask.location === 'stowed' && s.events.filter(x => x === 'pickup').length === previousPickups + 1 && s.mask.condition === 100);
  await capture('07-pickup'); await advance(.5); await click('equip'); await advance(1.8); await click('hit'); s = await snapshot();
  check('A noncritical head impact keeps the damaged mask usable', s.mask.condition === 55 && s.online); await capture('08-damaged-optics');
  await click('break'); s = await advance(2); check('Critical damage forces removal to a recoverable broken object', s.mask.condition === 0 && s.mask.location === 'ground' && !s.online);
  await capture('09-broken-mask'); await click('save'); await click('reset'); await click('restore'); s = await snapshot();
  check('Lab save/restore does not repair or duplicate the broken mask', s.mask.condition === 0 && s.mask.location === 'ground');
  await click('recover'); await advance(1); await click('equip'); s = await snapshot(); check('Recovered broken mask cannot be equipped', s.mask.location === 'stowed' && !s.online && s.message.includes('broken'));
  report.observations.audioStarts = await page.evaluate(() => window.__biomaskAudioStarts); check('Native Web Audio sources were scheduled by the actual game mixer', report.observations.audioStarts > 0);
  const sheets = [];
  report.observations.morphologiesUseIsolatedBrowsers = true;
  for (const [i, morph] of ['classic', 'elder', 'super', 'feral', 'huntress', 'young'].entries()) {
    const chosen = morph === 'feral' ? 'feral' : 'jungle';
    if (i > 0) {
      await browser.close(); browser = await launchBrowser();
      page = await browser.newPage({ viewport: { width: 1280, height: 1060 }, deviceScaleFactor: 1 });
      page.on('pageerror', error => report.runtimeErrors.push(String(error)));
      await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      await page.goto(`${origin}/?morph=${morph}&mask=${chosen}`, { waitUntil: 'domcontentloaded' });
    }
    await ready(morph, chosen);
    if (morph === 'classic') await click('reset');
    if (i % 2) await click('facing'); await click('remove'); s = await advance(chosen === 'feral' ? .8 : 1.1);
    if (chosen === 'feral') check('Feral removes its partial mask without an invented air leak', !s.events.includes('air-release') && !s.worn);
    check(`Real compositor renders ${morph} manipulation`, (await pixels()).opaque > 8000);
    sheets.push({ morph, facing: s.facing, image: await page.locator('[data-biomask-actor]').evaluate(canvas => canvas.toDataURL('image/png')) });
  }
  await page.evaluate(images => {
    const sheet = document.createElement('section'); sheet.dataset.qaContactSheet = 'true'; sheet.style.cssText = 'background:#0b1711;color:#dfe9e2;padding:24px;display:grid;grid-template-columns:repeat(3,256px);gap:16px;width:848px;font:14px system-ui';
    for (const item of images) { const figure = document.createElement('figure'); figure.style.margin = '0'; const image = new Image(); image.src = item.image; image.style.cssText = 'width:256px;height:auto;background:#182a1e'; const caption = document.createElement('figcaption'); caption.textContent = item.morph + ' · ' + (item.facing === 1 ? 'droite' : 'gauche'); figure.append(image, caption); sheet.append(figure); }
    document.body.append(sheet);
  }, sheets);
  await capture('10-six-morphologies', '[data-qa-contact-sheet]'); await page.locator('[data-qa-contact-sheet]').evaluate(node => node.remove());
  await page.setViewportSize({ width: 390, height: 1000 }); await capture('11-mobile-inspection');
  report.observations.mobileViewport = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  check('Mobile inspection has no horizontal page overflow', report.observations.mobileViewport.document <= report.observations.mobileViewport.viewport);
  report.observations.finalSnapshot = await snapshot(); assert.deepEqual(report.runtimeErrors, []); assert.deepEqual(report.missingResources, []);
  report.status = 'PASS';
} catch (error) { report.status = 'FAIL'; report.failure = String(error); failure = error; }
finally {
  await browser?.close(); server.closeAllConnections(); await new Promise(resolveJob => server.close(resolveJob));
  report.sourceChangesDuringRun = Object.keys(report.sources).filter(path => hash(readFileSync(resolve(root, path))) !== report.sources[path]);
  if (report.sourceChangesDuringRun.length) { report.status = 'FAIL'; failure ??= new Error('Production sources changed during this run'); }
  await writeFile(resolve(output, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify({ status: report.status, checks: report.checks.length, captures: report.captures.length,
  assets: report.assets.length, sources: Object.keys(report.sources).length, sourceChangesDuringRun: report.sourceChangesDuringRun,
  errors: report.runtimeErrors, missingResources: report.missingResources, failure: report.failure }, null, 2));
if (failure) { console.error(failure); process.exitCode = 1; }
