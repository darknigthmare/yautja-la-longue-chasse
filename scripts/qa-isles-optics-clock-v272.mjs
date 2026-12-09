#!/usr/bin/env node
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, process.env.ISLES_OPTICS_CLOCK_OUTPUT ?? 'production/continuity-20261208-v272/optics-clock');
await mkdir(out, {recursive: true});
const sha = bytes => createHash('sha256').update(bytes).digest('hex'), sources = {};
const bundle = await build({absWorkingDir: root, entryPoints: ['tests/browser/isles-optics-clock-v272.fixture.tsx'], bundle: true, write: false,
  external: ['/game/*'], jsx: 'automatic', platform: 'browser', target: 'es2022', outfile: '/tmp/isles-optics-clock-v272/fixture.js', logLevel: 'silent',
  plugins: [{name: 'capture-executed-source', setup(builder) {
    builder.onLoad({filter: /\.(tsx?|jsx?|json|css)$/}, args => {
      if (!args.path.startsWith(root + '/') || args.path.includes('/node_modules/')) return;
      const bytes = readFileSync(args.path); sources[relative(root, args.path)] = sha(bytes);
      const extension = args.path.split('.').pop(); return {contents: bytes, loader: extension === 'css' ? (args.path.endsWith('.module.css') ? 'local-css' : 'css') : extension};
    });
  }}, {name: 'case-sensitive-biomask-modules', setup(builder) {
    builder.onResolve({filter: /\/[bB]iomaskEditions$/}, args => ({path: resolve(args.resolveDir, args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts'))}));
  }}]});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')), css = bundle.outputFiles.find(file => file.path.endsWith('.css'));
for (const path of ['scripts/qa-isles-optics-clock-v272.mjs', 'scripts/qa-native-public-server-v94-20261203.mjs']) sources[path] = sha(readFileSync(resolve(root, path)));
const native = createPinnedNativePublicServerV94({root});
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#101b19;color:#dfeadc;font:16px system-ui;margin:20px}</style><link rel="stylesheet" href="/fixture.css"><h1>V272 · horloge des optiques distantes</h1><p>Store, adaptateur distant et compositeur Canvas natifs. Scénarios temporels déterministes ; aucune scène complète.</p><script src="/fixture.js"></script></html>';
const server = createServer(async (req, res) => {
  if (await native.serve(req, res)) return;
  const path = (req.url ?? '/').split('?')[0];
  if (!['/', '/fixture.js', '/fixture.css'].includes(path)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {'content-type': path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html'});
  res.end(path === '/fixture.js' ? js.contents : path === '/fixture.css' ? css?.contents ?? '' : html);
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = {schema: 1, createdAt: new Date().toISOString(), scope: 'V272 production presentation store and remote adapter feed the actual native modular Canvas factory with explicit source/receipt and capped simulation clock inputs.',
  limitations: ['This is a deterministic native compositor test, not two complete Isles scenes or a live multiplayer transport test.',
    'It observes actual optical texture pixels and intensity; it does not exercise the Three cloak shader or audible vocals.',
    'Existing native artwork and explicit fixture colours are preserved; no performance or 1:1 franchise certification.'],
  sourceSha256: sources, bundleSha256: sha(js.contents), checks: [], captures: [], errors: [], warnings: []};
const lit = value => { assert.ok(value.intensity > 0); assert.ok(value.visiblePixels > 4); assert.ok(value.redPixels > 2); };
const dark = value => { assert.equal(value.intensity, 0); assert.equal(value.visiblePixels, 0); assert.equal(value.alphaSum, 0); };
const clean = result => { assert.deepEqual(result.cleanup.missing, []); assert.equal(result.cleanup.profileUnchanged, true);
  assert.deepEqual(result.cleanup.disposed, {body: [1, 1], optics: [1, 1]}); };
const check = async (name, run) => { try { const evidence = await run(); report.checks.push({name, status: 'PASS', evidence}); console.log('PASS ' + name); }
  catch (error) { report.checks.push({name, status: 'FAIL', error: String(error)}); throw error; } };
let browser, page, failure;
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--in-process-gpu', '--no-zygote', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  report.browser = browser.version(); page = await browser.newPage({viewport: {width: 1000, height: 800}, deviceScaleFactor: 1});
  native.observe(page, origin);
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); if (message.type() === 'warning') report.warnings.push(message.text()); });
  await page.goto(origin); await page.waitForFunction(() => window.islesOpticsClockV272);
  await check('a fresh flash after a cue-free pose in one batch reaches actual native optical pixels once', async () => {
    const result = await page.evaluate(() => window.islesOpticsClockV272.burst());
    assert.deepEqual(result.noCue, {accepted: true, publishable: true}); assert.deepEqual(result.cue, {accepted: true, publishable: false});
    lit(result.active); lit(result.repeated); assert.equal(result.active.frame.maskFlashAt, 10.49);
    assert.equal(result.repeated.frame.maskFlashAt, result.active.frame.maskFlashAt); clean(result); return result;
  });
  await check('a newer source flash survives slow simulation and removal/re-equip in the actual native factory', async () => {
    const result = await page.evaluate(() => window.islesOpticsClockV272.slowStep());
    lit(result.first); dark(result.removed); lit(result.second);
    assert.equal(result.second.frame.seconds, 5.27); assert.equal(result.second.frame.maskFlashAt, 10.28);
    assert.equal(result.second.frame.maskFlashNow, 10.6); clean(result); return result;
  });
  await check('source expiry, stale pose and pause clear real optical pixels and recovery cannot replay their events', async () => {
    const result = await page.evaluate(() => window.islesOpticsClockV272.expiryAndCancellation());
    for (const key of ['active', 'next', 'newEvent', 'resumedNewEvent']) lit(result[key]);
    for (const key of ['expired', 'stale', 'freshWithoutReplay', 'paused', 'receivedPaused', 'resumed']) dark(result[key]);
    assert.equal(result.expired.frame.seconds, 5.25); assert.equal(result.expired.frame.maskFlashNow, 10.8);
    assert.equal(result.expired.fresh, true); assert.equal(result.stale.fresh, false); assert.equal(result.freshWithoutReplay.fresh, true);
    clean(result); return result;
  });
  native.assertSuccessful(); assert.deepEqual(report.errors, []); assert.deepEqual(report.warnings, []);
} catch (error) {
  failure = error; report.failure = String(error.stack ?? error); console.error(report.failure);
} finally {
  try {
    const names = await page.evaluate(() => window.islesOpticsClockV272.captures());
    for (const name of names) { const data = await page.evaluate(name => window.islesOpticsClockV272.capture(name), name);
      const bytes = Buffer.from(data.split(',')[1], 'base64'); await writeFile(resolve(out, name + '.png'), bytes); report.captures.push({file: name + '.png', sha256: sha(bytes)}); }
  } catch (error) { report.captureFailure = String(error); if (!failure) failure = error; }
  report.changedDuringRun = [];
  for (const [file, hash] of Object.entries(sources)) if (sha(await readFile(resolve(root, file))) !== hash) report.changedDuringRun.push(file);
  if (report.changedDuringRun.length && !failure) { failure = new Error('Executed sources changed during this proof'); report.failure = String(failure); }
  report.assets = native.evidence(); report.status = failure ? 'FAIL' : 'PASS'; report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
  await browser?.close(); await new Promise(ok => server.close(ok));
}
if (failure) process.exitCode = 1; else console.log(JSON.stringify({status: 'PASS', checks: report.checks.length, output: out}));
