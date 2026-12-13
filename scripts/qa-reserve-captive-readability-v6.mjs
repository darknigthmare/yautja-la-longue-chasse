/** Real DOM/Canvas pixels, before/after cue, identical native backdrop.
 * These are prepared rendering cases; no campaign outcome is synthesized. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { build, stop } from 'esbuild';
import sharp from 'sharp';
import { createServer } from 'node:http';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), execFile = promisify(execFileCallback);
const out = path.resolve(process.env.RESERVE_CAPTIVE_QA_OUTPUT ?? path.join(root, 'outputs/reserve-captive-readability-v6'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString(), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-captive-readability-v6.fixture.tsx'],
  bundle: true, write: false, outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true,
  metafile: true, external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"' } });
await stop();
const sourceHashes = {}, assetHashes = {}, assetOrigins = {}, assetCache = new Map(), changedSources = [], changedAssets = [];
for (const name of ['scripts/qa-reserve-captive-readability-v6.mjs', 'package.json', 'package-lock.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests)\//.test(name))]) sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
const files = new Map(bundle.outputFiles.map(file => ['/' + path.basename(file.path), file.contents]));
const checks = [], errors = [], missing = [], failedRequests = [], screenshots = [], metrics = [], snapshots = [];
let scenario, browser, page, failure, browserVersion;
const check = (name, value) => { assert.ok(value, name); checks.push({ scenario, name }); console.log('PASS ' + scenario + ': ' + name); };
async function asset(url, fresh = false) {
  assert(/^\/game\/[\w./-]+$/.test(url) && !url.includes('..'));
  if (!fresh && assetCache.has(url)) return assetCache.get(url);
  const task = (async () => {
    try { return { bytes: await fs.readFile(path.join(root, 'public', url)), origin: 'worktree' }; }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return { bytes: (await execFile('git', ['show', `${gitHead}:public${url}`], { cwd: root, encoding: 'buffer', maxBuffer: 32e6 })).stdout,
        origin: 'git:' + gitHead };
    }
  })();
  if (!fresh) assetCache.set(url, task);
  const result = await task;
  if (!fresh) { assetHashes[url] = hash(result.bytes); assetOrigins[url] = result.origin; }
  return result;
}
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  if (pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
    response.end('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Réserve V6 · Capture lisible</title></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>'); return;
  }
  if (files.has(pathname)) { response.writeHead(200, { 'Content-Type': 'application/javascript' }); response.end(files.get(pathname)); return; }
  try { const result = await asset(pathname); response.writeHead(200, { 'Content-Type': pathname.endsWith('.webp') ? 'image/webp' : 'image/png' }); response.end(result.bytes); }
  catch (error) { missing.push({ pathname, error: error.message }); response.writeHead(404); response.end('Missing source'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;
const observe = () => page.evaluate(() => window.__reserveCaptiveReadabilityV6());
function stripped(snapshot) {
  return { ...snapshot, reports: Object.fromEntries(Object.entries(snapshot.reports).map(([id, report]) => {
    const { mask, ...rest } = report; return [id, { ...rest, maskSha256: hash(Buffer.from(mask.split(',')[1], 'base64')) }];
  })) };
}
async function screenshot(locator, filename) {
  // Repeat at the same document and viewport coordinates. Sampling two separate
  // atlas instances can differ at Chromium raster-tile boundaries without any
  // style or source change, which would spoil an exact negative control.
  await locator.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'center' }));
  const bytes = await locator.screenshot({ path: path.join(out, filename) }); screenshots.push(filename); return bytes;
}
async function setCueEnabled(enabled) {
  await page.locator('[data-qa-cue]').setChecked(enabled);
  await page.waitForFunction(value => {
    const state = window.__reserveCaptiveReadabilityV6();
    return state.cueEnabled === value && Object.values(state.reports).every(report => report.cueEnabled === value);
  }, enabled);
}
async function compareDom(beforePng, afterPng, maskUrl, clipped) {
  const decode = bytes => sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [before, after, mask] = await Promise.all([decode(beforePng), decode(afterPng), decode(Buffer.from(maskUrl.split(',')[1], 'base64'))]);
  assert.equal(before.info.width, after.info.width); assert.equal(before.info.height, after.info.height);
  assert.equal(before.info.width, mask.info.width); assert.equal(before.info.height, mask.info.height);
  const { width, height } = before.info, a = before.data, b = after.data, alpha = mask.data;
  let changed = 0, opaquePixels = 0, changedOpaque = 0, outsideChanged = 0;
  let ring = 0, ringChanged = 0, gain = 0, clippedRightChanged = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const different = a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2];
    if (different) { changed++; if (x >= width / 2) clippedRightChanged++; }
    if (alpha[i + 3] === 255) { opaquePixels++; if (different) changedOpaque++; }
    if (alpha[i + 3] !== 0) continue;
    let near = false;
    for (let dy = -3; dy <= 3 && !near; dy++) for (let dx = -3; dx <= 3 && !near; dx++) {
      const px = x + dx, py = y + dy;
      if (px >= 0 && py >= 0 && px < width && py < height && alpha[(py * width + px) * 4 + 3] >= 128) near = true;
    }
    if (near && (!clipped || x < width / 2)) {
      ring++; if (different) ringChanged++;
      gain += .2126 * (b[i] - a[i]) + .7152 * (b[i + 1] - a[i + 1]) + .0722 * (b[i + 2] - a[i + 2]);
    }
    if (different && !near) {
      let local = false;
      for (let dy = -8; dy <= 8 && !local; dy++) for (let dx = -8; dx <= 8 && !local; dx++) {
        const px = x + dx, py = y + dy;
        if (px >= 0 && py >= 0 && px < width && py < height && alpha[(py * width + px) * 4 + 3] >= 128) local = true;
      }
      if (!local) outsideChanged++;
    }
  }
  return { width, height, changed, opaquePixels, changedOpaque, outsideChanged, ring, ringChanged,
    meanEdgeLuminanceGain: ring ? gain / ring : 0, clippedRightChanged,
    beforeSha256: hash(beforePng), afterSha256: hash(afterPng) };
}
async function ready() {
  await page.waitForFunction(() => {
    const state = window.__reserveCaptiveReadabilityV6?.();
    return state && state.loaded.length >= 4 && Object.keys(state.reports).length === 9 && Object.values(state.reports).every(report => report.ready)
      && [...document.querySelectorAll('[data-readability-case="amber-stasis"] [data-readability-variant="after"] [data-reserve-art-v5]')]
        .every(actor => actor.getAttribute('data-reserve-captive-cue') === 'stasis');
  });
  await page.waitForFunction(() => {
    const state = window.__reserveCaptiveReadabilityV6();
    return state.reports['xeno-stasis'].after?.origin === 'generated-native-reference'
      && document.querySelector('[data-readability-case="xeno-stasis"] [data-readability-variant="after"] [data-reserve-captive-cue="stasis"]');
  });
}
try {
  browser = await chromium.launch({ executablePath: process.env.RESERVE_QA_CHROMIUM || undefined, headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion = browser.version();
  for (const viewport of [{ name: 'desktop', width: 1440, height: 1000 }, { name: 'mobile', width: 390, height: 844 }]) {
    scenario = viewport.name;
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1, hasTouch: viewport.name === 'mobile', reducedMotion: viewport.name === 'mobile' ? 'reduce' : 'no-preference' });
    page = await context.newPage(); page.setDefaultTimeout(40_000);
    page.on('pageerror', error => errors.push({ scenario, message: error.message }));
    page.on('requestfailed', request => failedRequests.push({ scenario, url: request.url(), error: request.failure()?.errorText }));
    await page.goto(url, { waitUntil: 'domcontentloaded' }); await ready();
    const state = await observe(); snapshots.push({ scenario, phase: 'initial', ...stripped(state) });
    check('All native source images decode', state.errors.length === 0);
    for (const [id, report] of Object.entries(state.reports)) {
      const card = page.locator(`[data-readability-case="${id}"]`);
      if (report.before) {
        check(id + ': cue preserves source, crop, pivot and selected frame', JSON.stringify({ ...report.before, captivityCue: null })
          === JSON.stringify({ ...report.after, captivityCue: null }));
        check(id + ': fully opaque source pixels stay identical in Canvas', report.pixels.changedOpaque === 0);
        check(id + ': no pixels change beyond the local edge', report.pixels.outsideChanged === 0);
      }
      const observedBody = card.locator('[data-readability-variant="after"] [data-readability-dom]');
      await setCueEnabled(false);
      const before = await screenshot(observedBody, `${scenario}-${id}-before.png`);
      await setCueEnabled(true);
      const after = await screenshot(observedBody, `${scenario}-${id}-after.png`);
      const dom = await compareDom(before, after, report.mask, id === 'amber-clipped'); metrics.push({ scenario, id, canvas: report.pixels, dom });
      check(id + ': fully opaque source pixels stay identical in DOM', dom.changedOpaque === 0);
      check(id + ': DOM changes stay within the local edge', dom.outsideChanged === 0);
      const enabled = ['amber-restrained', 'amber-stasis', 'xeno-stasis', 'amber-clipped'].includes(id);
      if (enabled) {
        check(id + ': Canvas edge gains visible contrast over the same vegetation', report.pixels.edgeChanged > 20 && report.pixels.meanEdgeLuminanceGain > 3);
        check(id + ': DOM edge gains visible contrast over the same vegetation', dom.ringChanged > 20 && dom.meanEdgeLuminanceGain > 3);
        check(id + ': real decoded DOM body carries the cue', await card.locator('[data-readability-variant="after"] [data-reserve-captive-cue]').count() === 1);
      } else {
        check(id + ': cue changes no Canvas pixels', report.beforeDigest === report.afterDigest && report.pixels.changed === 0);
        check(id + ': cue changes no DOM pixels', dom.changed === 0);
      }
      if (id === 'amber-outline' || id === 'amber-active' || id === 'amber-dead' || id === 'amber-hidden') {
        check(id + ': no captive edge is attached', await card.locator('[data-reserve-captive-cue]').count() === 0);
      }
      if (id === 'amber-clipped') check('Both renderers preserve the occluding clip', report.pixels.clippedChanged === 0 && dom.clippedRightChanged === 0);
    }
    await screenshot(page.locator('[data-readability-case="amber-stasis"]'), `${scenario}-amber-comparison.png`);
    await page.locator('[data-qa-pause]').check();
    await page.waitForTimeout(150);
    const held = await observe();
    check('Paused preview keeps identical body and edge pixels', held.paused && held.tick === state.tick
      && held.reports['amber-stasis'].afterDigest === state.reports['amber-stasis'].afterDigest
      && await page.locator('[data-qa-advance]').isDisabled());
    await page.locator('[data-qa-pause]').uncheck(); await page.locator('[data-qa-reduce]').check(); await page.locator('[data-qa-advance]').click();
    await page.waitForFunction(() => window.__reserveCaptiveReadabilityV6().reports['amber-stasis'].tick === 10);
    const advanced = await observe();
    check('Reduced motion and advancing ticks do not pulse a captive edge', advanced.reducedMotion && advanced.tick === 10
      && advanced.reports['amber-stasis'].afterDigest === state.reports['amber-stasis'].afterDigest);
    snapshots.push({ scenario, phase: 'reduced-motion', ...stripped(advanced) });
    await context.close();
  }
  scenario = 'resources';
  for (const [name, expected] of Object.entries(sourceHashes)) if (hash(await fs.readFile(path.join(root, name))) !== expected) changedSources.push(name);
  for (const [name, expected] of Object.entries(assetHashes)) if (hash((await asset(name, true)).bytes) !== expected) changedAssets.push(name);
  check('Sources and original asset bytes stayed stable throughout the recipe', !changedSources.length && !changedAssets.length);
  check('No browser exceptions or missing/failed image requests', !errors.length && !missing.length && !failedRequests.length);
} catch (error) {
  failure = { message: error.message, stack: error.stack, scenario };
  console.error(error);
  if (page && !page.isClosed()) await page.screenshot({ path: path.join(out, 'failure.png'), fullPage: false }).catch(() => {});
} finally {
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  const report = { version: 6, status: failure ? 'failed' : 'passed', startedAt, finishedAt: new Date().toISOString(), gitHead, browserVersion,
    scope: 'Prepared production DOM/Canvas body comparison over an unchanged native vegetation backdrop; cue disabled versus enabled. No GameClient or campaign traversal.',
    limitations: ['Emulated mobile viewport', 'No human artistic approval', 'Sensor/hidden/clip states are prepared presentation cases', 'Not an accessibility contrast-ratio certification'],
    checks, metrics, snapshots, screenshots, sourceHashes, assetHashes, assetOrigins, changedSources, changedAssets, errors, missing, failedRequests, failure };
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}
if (failure) process.exitCode = 1;
else console.log(`PASSED: ${checks.length} checks; ${out}`);
