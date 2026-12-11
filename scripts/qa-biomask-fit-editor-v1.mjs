/** Real editor interactions, without any scene or sprite assets.
 * BIOMASK_EDITOR_QA_LAUNCH_CONFIG: JSON with executablePath and args for Chromium.
 * BIOMASK_EDITOR_QA_OUTPUT: a new directory under production/biomask-fit-v1.
 * The default is a timestamped audit directory. Existing evidence is never overwritten.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const generatedAt = new Date().toISOString();
const evidenceRoot = resolve(root, 'production/biomask-fit-v1');
const output = resolve(root, process.env.BIOMASK_EDITOR_QA_OUTPUT
  ?? `production/biomask-fit-v1/audit-${generatedAt.replace(/[:.]/g, '-')}/editor-browser`);
assert.ok(output.startsWith(evidenceRoot + sep), 'Evidence must remain under production/biomask-fit-v1.');
await mkdir(dirname(output), { recursive: true });
await mkdir(output); // EEXIST deliberately rejects every previously used evidence directory.

const run = promisify(execFile);
const digest = value => createHash('sha256').update(value).digest('hex');
const report = {
  generatedAt, output: relative(root, output),
  scope: 'Real BiomaskFitEditorV1 with controlled appearance; no rendering, equipment assets or production calibration.',
  limitations: ['This editor-only fixture does not test campaign persistence or artistic mask registration.'],
  viewport: { width: 390, height: 844 }, workingSources: [], tests: [], captures: [],
  runtimeErrors: [], failedRequests: [], unexpectedRequests: [], passed: false,
};
const fixture = `
import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import Editor from './app/game/BiomaskFitEditorV1';
import {hunterMaskFitV1} from './app/game/hunterVisuals';
const base={presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',biomaskId:'jungle',
skinId:'ochre-mottle',dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',
armorTintId:'bronze',trophyAdornmentId:'none',laserColorId:'crimson'};
function App(){const[appearance,setAppearance]=useState(base);
useEffect(()=>{window.fitQA={appearance,fit:hunterMaskFitV1(appearance)}},[appearance]);
return <Editor appearance={appearance} onChange={setAppearance}/>}
createRoot(document.getElementById('root')).render(<App/>);`;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
let browser, server;

try {
  report.source = (await run('git', ['rev-parse', 'HEAD'], { cwd: root,
    env: { ...process.env, GIT_NO_LAZY_FETCH: '1' }, timeout: 10000 })).stdout.trim();
  let launch = { executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] };
  if (process.env.BIOMASK_EDITOR_QA_LAUNCH_CONFIG) {
    const raw = await readFile(resolve(root, process.env.BIOMASK_EDITOR_QA_LAUNCH_CONFIG));
    const config = JSON.parse(raw);
    assert.equal(typeof config.executablePath, 'string', 'Chromium executablePath must be a string.');
    assert.ok(Array.isArray(config.args) && config.args.every(arg => typeof arg === 'string'),
      'Chromium args must be strings.');
    launch = { executablePath: config.executablePath, args: config.args };
    report.launchConfigSha256 = digest(raw);
  }
  report.browserLaunch = launch;
  const bundle = await build({ stdin: { contents: fixture, resolveDir: root, loader: 'tsx' },
    absWorkingDir: root, bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic',
    write: false, metafile: true, outfile: resolve(output, 'fixture.js'), logLevel: 'silent' });
  const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
  const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
  report.fixtureSha256 = digest(fixture);
  report.bundleSha256 = { javascript: digest(js), css: digest(css) };
  const sourcePaths = [...new Set([
    relative(root, fileURLToPath(import.meta.url)), 'package-lock.json',
    ...Object.keys(bundle.metafile.inputs).filter(path => path.startsWith('app/')),
  ])].sort();
  report.workingSources = await Promise.all(sourcePaths.map(async path => ({ path,
    sha256: digest(await readFile(resolve(root, path))) })));
  const html = '<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>Biomask fitting controls</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/fixture.css">'
    + '<style>body{margin:0;background:#10251e}main{box-sizing:border-box;max-width:760px;padding:12px}</style>'
    + '<main id="root"></main><script src="/fixture.js"></script></html>';
  const requests = new Set();
  server = createServer((req, res) => {
    requests.add(req.url);
    if (!['/', '/fixture.js', '/fixture.css'].includes(req.url)) {
      res.writeHead(404); res.end(); return;
    }
    res.setHeader('content-type', req.url === '/fixture.js' ? 'text/javascript'
      : req.url === '/fixture.css' ? 'text/css' : 'text/html');
    res.end(req.url === '/fixture.js' ? js : req.url === '/fixture.css' ? css : html);
  });
  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ ...launch, headless: true });
  report.browser = browser.version();
  const page = await browser.newPage({ viewport: report.viewport });
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => report.runtimeErrors.push(String(error)));
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), failure: request.failure() }));
  await page.route('**/*', async route => {
    if (new URL(route.request().url()).origin === origin) await route.continue();
    else {
      report.unexpectedRequests.push(route.request().url());
      await route.abort();
    }
  });
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.fitQA?.fit);
  assert.equal(await page.locator('img,canvas,svg').count(), 0, 'The fixture contains only editor controls.');
  const control = field => page.locator('[data-biomask-fit-control="' + field + '"]');
  const value = field => page.locator('[data-biomask-fit-value="' + field + '"]');
  const state = () => page.evaluate(() => window.fitQA.fit.settings);
  const fill = async (field, next) => { await value(field).fill(String(next)); await value(field).blur(); };
  const capture = async name => {
    const path = resolve(output, name + '.png');
    await page.screenshot({ path, fullPage: true });
    report.captures.push({ file: name + '.png', capturedAt: new Date().toISOString(),
      sha256: digest(await readFile(path)), settings: await state() });
  };
  const check = async (name, action) => {
    const startedAt = new Date().toISOString();
    try {
      await action();
      report.tests.push({ name, startedAt, finishedAt: new Date().toISOString(), passed: true });
      console.log('PASS ' + name);
    } catch (error) {
      report.tests.push({ name, startedAt, finishedAt: new Date().toISOString(), passed: false, failure: String(error) });
      throw error;
    }
  };
  await check('Default equal ratio exposes the complete 50–150 range', async () => {
    near(Number(await control('size').getAttribute('min')), 50);
    near(Number(await control('size').getAttribute('max')), 150);
    assert.equal(await control('size').isEnabled(), true);
  });
  await check('User creates a fixed 150/50 ratio; only general size disables with useful advice', async () => {
    await page.locator('[data-biomask-fit-link]').uncheck();
    await fill('scaleX', 150); await fill('scaleY', 50);
    const fit = await state(); near(fit.scaleX, 1.5); near(fit.scaleY, .5);
    assert.equal(await control('size').isDisabled(), true);
    assert.equal(await value('size').isDisabled(), true);
    assert.equal(await value('scaleX').isEnabled(), true);
    assert.equal(await value('scaleY').isEnabled(), true);
    assert.match(await page.locator('[data-biomask-fit-range-note="size"]').innerText(),
      /Taille fixe à 86,6 %.*Ajuste la largeur ou la hauteur/);
    await capture('locked');
  });
  await check('Changing height deliberately restores the reachable general size interval', async () => {
    await fill('scaleY', 75);
    assert.equal(await control('size').isEnabled(), true);
    near(Number(await control('size').getAttribute('min')), Math.sqrt(.5) * 100);
    near(Number(await control('size').getAttribute('max')), Math.sqrt(1.125) * 100);
    await capture('available');
  });
  await check('Keyboard Home/ArrowRight/End reaches both fractional bounds without changing the ratio', async () => {
    await control('size').focus(); await control('size').press('Home');
    let fit = await state(); near(fit.scaleX, 1); near(fit.scaleY, .5);
    await control('size').press('ArrowRight'); fit = await state();
    assert.ok(fit.scaleY > .5); near(fit.scaleX / fit.scaleY, 2);
    await control('size').press('End'); fit = await state(); near(fit.scaleX, 1.5); near(fit.scaleY, .75);
    report.numericAtMax = await value('size').evaluate(input => ({ value: input.value, min: input.min,
      max: input.max, step: input.step, valid: input.validity.valid,
      rangeOverflow: input.validity.rangeOverflow, stepMismatch: input.validity.stepMismatch }));
    assert.equal(report.numericAtMax.valid, true, 'The displayed size must satisfy the numeric bounds and step.');
  });
  await check('Typed size and out-of-range values preserve the same ratio and bounds', async () => {
    await fill('size', 100); let fit = await state();
    near(fit.scaleX, Math.sqrt(2)); near(fit.scaleY, 1 / Math.sqrt(2));
    await value('size').focus(); await value('size').press('ArrowUp'); fit = await state();
    near(Math.sqrt(fit.scaleX * fit.scaleY) * 100, 101); near(fit.scaleX / fit.scaleY, 2);
    await value('size').blur();
    await fill('size', 999); fit = await state(); near(fit.scaleX, 1.5); near(fit.scaleY, .75);
    await fill('size', -10); fit = await state(); near(fit.scaleX, 1); near(fit.scaleY, .5);
  });
  await check('Reset restores equal dimensions and the full interval; mobile content fits', async () => {
    await page.locator('[data-biomask-fit-reset]').click(); const fit = await state();
    near(fit.scaleX, 1); near(fit.scaleY, 1);
    near(Number(await control('size').getAttribute('min')), 50);
    near(Number(await control('size').getAttribute('max')), 150);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });
  report.requests = [...requests].sort();
  assert.deepEqual(report.requests, ['/', '/fixture.css', '/fixture.js']);
  assert.deepEqual(report.runtimeErrors, []);
  assert.deepEqual(report.failedRequests, []);
  assert.deepEqual(report.unexpectedRequests, []);
  report.passed = true;
} catch (error) {
  report.failure = String(error);
  throw error;
} finally {
  if (browser) await browser.close();
  if (server?.listening) await new Promise(resolveClose => server.close(resolveClose));
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
