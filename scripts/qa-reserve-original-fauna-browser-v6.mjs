/** Six exact original identities through the actual DOM and Canvas renderer.
 * Tick controls are QA inputs, not a new game clock. No campaign preparation,
 * save writer, capture outcome, or human artistic approval is synthesized. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { build, stop } from 'esbuild';
import sharp from 'sharp';
import { createServer } from 'node:http';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url)), execFile = promisify(execFileCallback);
const out = path.resolve(process.env.RESERVE_ORIGINAL_FAUNA_QA_OUTPUT ?? path.join(root, 'outputs/reserve-original-fauna-v6'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString(), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const worktreeStatus = (await execFile('git', ['status', '--short'], { cwd: root })).stdout.trim();
const manifest = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/reserveOriginalFaunaMotionV6.json'), 'utf8'));
const originals = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/reserveEndgameArtV5.json'), 'utf8'));
assert.equal(manifest.entries.length, 6);
assert.deepEqual(manifest.entries.map(row => row.id), originals.entries.map(row => row.id));
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-original-fauna-v6.fixture.tsx'],
  bundle: true, write: false, outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022',
  minify: true, metafile: true, external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"' } });
await stop();
const sourceHashes = {}, bundleHashes = {}, assetHashes = {}, assetOrigins = {}, changedSources = [], changedAssets = [];
for (const name of new Set(['scripts/qa-reserve-original-fauna-browser-v6.mjs', 'package.json', 'package-lock.json', 'tsconfig.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) {
  sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
}
const files = new Map(bundle.outputFiles.map(file => {
  const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents];
}));
const checks = [], errors = [], missing = [], failedRequests = [], expectedUnavailable = [], consoleErrors = [];
const screenshots = [], traces = [], geometry = [], alpha = [], pixelComparisons = [], viewports = [];
const assetCache = new Map(), assetFailures = [], generatedPaths = new Set(manifest.entries.map(entry => entry.src));
let gitReaders = 0, peakGitReaders = 0;
const gitQueue = [];
async function nativeAsset(url, fresh = false) {
  assert(/^\/game\/[a-zA-Z0-9._/-]+$/.test(url) && !url.includes('..'), 'native resource path');
  if (!fresh && assetCache.has(url)) return assetCache.get(url);
  const task = (async () => {
    try { return { bytes: await fs.readFile(path.join(root, 'public', url)), origin: 'worktree' }; }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (gitReaders >= 3) await new Promise(resolve => gitQueue.push(resolve));
      else { gitReaders++; peakGitReaders = Math.max(peakGitReaders, gitReaders); }
      try { return { bytes: (await execFile('git', ['show', `${gitHead}:public${url}`], {
        cwd: root, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024,
      })).stdout, origin: 'git:' + gitHead }; }
      finally { const next = gitQueue.shift(); if (next) next(); else gitReaders--; }
    }
  })();
  if (!fresh) assetCache.set(url, task);
  const value = await task;
  if (!fresh) { assetHashes[url] = hash(value.bytes); assetOrigins[url] = value.origin; }
  return value;
}
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Réserve V6 · Faune originale</title><style>html,body{margin:0;background:#08110c;color:#e5eee4}button,input,select{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (files.has(pathname)) { response.writeHead(200, { 'Content-Type': pathname.endsWith('.css') ? 'text/css' : 'application/javascript' }); response.end(files.get(pathname)); return; }
  try { const asset = await nativeAsset(pathname); response.writeHead(200, { 'Content-Type': pathname.endsWith('.webp') ? 'image/webp' : 'image/png' }); response.end(asset.bytes); }
  catch (error) { assetFailures.push({ pathname, message: error.message }); response.writeHead(404); response.end('Missing native source'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
let scenario, browser, context, page, failure, browserVersion, releaseBarrier;
const check = (name, value) => { assert.ok(value, name); checks.push({ scenario, name }); console.log('PASS ' + scenario + ': ' + name); };
const closeTo = (a, b, tolerance = .1) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tolerance;
const observe = () => page.evaluate(() => window.__reserveOriginalFaunaQaV6());
const retained = state => ({ tick: state.tick, pose: state.pose, facing: state.facing, paused: state.paused,
  reducedMotion: state.reducedMotion, mediaReducedMotion: state.mediaReducedMotion, canvas: state.canvas,
  loaded: state.loaded, sourcePreloadSettled: state.sourcePreloadSettled, imageErrors: state.imageErrors });
const decode = bytes => sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
async function shot(name, locator = page.locator('[data-original-gallery]')) {
  assert.ok(screenshots.length < 6, 'The recipe retains at most six useful screenshots');
  const filename = `${scenario}-${name}.png`; await locator.screenshot({ path: path.join(out, filename), animations: 'disabled' }); screenshots.push(filename);
}
async function open(name, viewport, { reduce = false, delayed = false, unavailable = false } = {}) {
  scenario = name; viewports.push({ scenario, ...viewport, reducedMotion: reduce });
  context = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 600,
    reducedMotion: reduce ? 'reduce' : 'no-preference' });
  page = await context.newPage(); page.setDefaultTimeout(45_000);
  page.on('pageerror', error => errors.push({ scenario: name, message: error.message }));
  page.on('response', response => {
    if (response.status() < 400) return;
    const row = { scenario: name, url: response.url(), status: response.status() };
    (unavailable && generatedPaths.has(new URL(response.url()).pathname) && response.status() === 404 ? expectedUnavailable : missing).push(row);
  });
  page.on('requestfailed', request => failedRequests.push({ scenario: name, url: request.url(), error: request.failure()?.errorText }));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push({ scenario: name, text: message.text(), location: message.location(),
    expected: unavailable && generatedPaths.has(new URL(message.location().url || url).pathname) && message.text().includes('404') }); });
  let delayedRequests = 0;
  if (delayed || unavailable) {
    const barrier = delayed ? new Promise(resolve => { releaseBarrier = resolve; }) : Promise.resolve();
    await page.route('**/game/reserve-v6/endgame/*-motion-capture.png', async route => {
      delayedRequests++; await barrier;
      if (unavailable) await route.fulfill({ status: 404, contentType: 'image/png', body: '' });
      else await route.continue();
    });
  }
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__reserveOriginalFaunaQaV6);
  return () => delayedRequests;
}
async function close() {
  releaseBarrier?.(); releaseBarrier = null;
  if (context) await context.close(); context = null; page = null;
}
async function settled() {
  await page.waitForFunction(() => {
    const state = window.__reserveOriginalFaunaQaV6();
    return state.cases.length === 6 && Object.keys(state.canvas).length === 6 && state.cases.every(item => {
      const report = state.canvas[item.id];
      return report?.draw && report.pixels.visible > 0 && report.tick === state.tick && report.pose === state.pose
        && report.facing === state.facing && report.reducedMotion === state.reducedMotion;
    });
  });
}
async function ready() {
  await settled();
  await page.waitForFunction(() => {
    const state = window.__reserveOriginalFaunaQaV6();
    return state.motion.entries.every(entry => state.loaded[entry.src]?.width === entry.sourceWidth
      && state.loaded[entry.sourceSprite]?.width === state.originals.entries.find(row => row.id === entry.id)?.sourceWidth
      && state.sourcePreloadSettled[entry.id] && state.canvas[entry.id]?.draw?.fallback === null
      && document.querySelector(`[data-original-case="${entry.id}"] [data-reserve-art-v5]`)?.getAttribute('data-reserve-art-src') === entry.src);
  });
}
async function select({ pose, tick, facing, reduce } = {}) {
  if (pose !== undefined) await page.locator('[data-qa-pose]').selectOption(pose);
  if (tick !== undefined) await page.locator('[data-qa-tick]').selectOption(String(tick));
  if (facing !== undefined) await page.locator('[data-qa-facing]').selectOption(String(facing));
  if (reduce !== undefined) await page.locator('[data-qa-reduce]').setChecked(reduce);
  await page.waitForFunction(expected => {
    const state = window.__reserveOriginalFaunaQaV6();
    return (expected.pose === undefined || state.pose === expected.pose) && (expected.tick === undefined || state.tick === expected.tick)
      && (expected.facing === undefined || state.facing === expected.facing) && (expected.reduce === undefined || state.reducedMotion === expected.reduce);
  }, { pose, tick, facing, reduce });
  await settled();
}
async function domGeometry() {
  return page.evaluate(() => {
    const box = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, bottom: r.bottom, right: r.right }; };
    return [...document.querySelectorAll('[data-original-case]')].map(card => {
      const actor = card.querySelector('[data-reserve-art-v5]'), crop = actor.querySelector('[data-reserve-art-window-v5]');
      return { id: card.dataset.originalCase, attributes: { ...actor.dataset }, outer: box(actor),
        stage: box(card.querySelector('[data-original-dom]')), window: crop && box(crop), crop: crop?.getAttribute('data-reserve-art-window-v5'),
        transform: getComputedStyle(actor).transform, backgroundRepeat: crop && getComputedStyle(crop).backgroundRepeat };
    });
  });
}
async function verifyFrame({ pose, index = 0, facing = 1, reduced = false }) {
  const state = await observe(), dom = await domGeometry();
  geometry.push({ scenario, pose, tick: state.tick, facing, rows: dom });
  for (const entry of manifest.entries) {
    const frame = pose === 'walk' ? entry.frames.walk[index] : entry.frames[pose], report = state.canvas[entry.id], row = dom.find(value => value.id === entry.id);
    const [sx, sy, sw, sh] = frame.rect, [px, py] = frame.pivot;
    check(`${entry.id}/${pose}/${state.tick}/${facing}: both production renderers select the exact original atlas crop`,
      report.draw.src === entry.src && report.draw.fallback === null && row.attributes.reserveArtSrc === entry.src
      && JSON.stringify(report.draw.source) === JSON.stringify(frame.rect) && row.crop === frame.rect.join(':'));
    check(`${entry.id}: selected frame, provenance and pending review are explicit`, report.draw.frameIndex === (pose === 'walk' ? index : 0)
      && row.attributes.reserveArtFrame === String(pose === 'walk' ? index : 0) && report.draw.origin === 'generated-original'
      && row.attributes.reserveArtSource === 'generated-original' && report.draw.artisticStatus === 'human-review-pending'
      && row.attributes.reserveArtReview === 'human-review-pending' && report.draw.animated === (pose === 'walk' && !reduced));
    check(`${entry.id}: source pixels fit one declared cell without stretching`, sx >= 0 && sy >= 0 && sx + sw <= entry.sourceWidth && sy + sh <= entry.sourceHeight
      && closeTo(report.draw.destination[2] / sw, report.draw.destination[3] / sh, 1e-8)
      && closeTo(row.window.width / sw, row.window.height / sh, .0002) && closeTo(row.window.width / sw, report.draw.scale, .0002)
      && row.backgroundRepeat === 'no-repeat');
    check(`${entry.id}: the original V5 footprint stays fixed while stride and captive contours change`,
      closeTo(row.outer.width, report.originalGeometry.width) && closeTo(row.outer.height, report.originalGeometry.height)
      && closeTo(report.body.width, report.originalGeometry.width) && closeTo(report.body.height, report.originalGeometry.height));
    check(`${entry.id}: both renderers preserve the measured foot pivot and logical facing`,
      closeTo(report.draw.destination[0] + px * report.draw.scale, 0, 1e-8)
      && closeTo(report.draw.destination[1] + py * report.draw.scale, 0, 1e-8)
      && closeTo(row.window.x + (facing === 1 ? px : sw - px) * report.draw.scale, row.outer.x + row.outer.width / 2)
      && closeTo(row.window.y + py * report.draw.scale, row.outer.bottom)
      && closeTo(row.outer.bottom - row.stage.y, state.stage.foot) && report.draw.flipX === facing
      && row.attributes.reserveArtFlip === String(facing) && row.transform.startsWith(`matrix(${facing},`));
    check(`${entry.id}: actual visible Canvas pixels fit the stage and rendering keeps input unchanged`, report.pixels.visible > 100
      && report.pixels.borderMaxAlpha < 8 && report.pixels.corners.every(value => value === 0) && report.inputUnchanged);
  }
  traces.push({ scenario, phase: `${pose}-${state.tick}-${facing}`, ...retained(state) });
  return state;
}
async function comparePixels(tag) {
  for (const entry of manifest.entries) {
    const card = page.locator(`[data-original-case="${entry.id}"]`);
    const domStage = card.locator('[data-original-dom]'), canvasStage = card.locator('[data-original-canvas]');
    await domStage.scrollIntoViewIfNeeded(); const domBox = await domStage.boundingBox();
    const dom = await domStage.screenshot({ animations: 'disabled' });
    await canvasStage.scrollIntoViewIfNeeded(); const canvasBox = await canvasStage.boundingBox();
    const canvas = await canvasStage.screenshot({ animations: 'disabled' });
    const raw = await card.locator('[data-original-canvas]').evaluate(node => node.toDataURL());
    const [a, b, mask] = await Promise.all([decode(dom), decode(canvas), decode(Buffer.from(raw.split(',')[1], 'base64'))]);
    assert.equal(a.info.width, b.info.width); assert.equal(a.info.height, b.info.height);
    // A fractional CSS position makes Chromium's enclosing screenshot one
    // pixel taller/wider than the unchanged intrinsic canvas. Do not resample
    // either body to force equality; inspect its original mask coordinates.
    assert.ok(a.info.width >= mask.info.width && a.info.width <= mask.info.width + 1);
    assert.ok(a.info.height >= mask.info.height && a.info.height <= mask.info.height + 1);
    let foreground = 0, total = 0, within48 = 0;
    for (let i = 0; i < mask.data.length; i += 4) if (mask.data[i + 3] >= 8) {
      const pixel = i / 4, x = pixel % mask.info.width, y = Math.floor(pixel / mask.info.width);
      const screen = (y * a.info.width + x) * 4;
      foreground++; let maximum = 0;
      for (let c = 0; c < 3; c++) { const difference = Math.abs(a.data[screen + c] - b.data[screen + c]); total += difference; maximum = Math.max(maximum, difference); }
      if (maximum <= 48) within48++;
    }
    const measured = { scenario, tag, id: entry.id, foreground, meanChannelDifference: foreground ? total / (foreground * 3) : Infinity,
      agreementWithin48: foreground ? within48 / foreground : 0,
      screenshotRounding: { width: a.info.width - mask.info.width, height: a.info.height - mask.info.height },
      screenshotBoxes: { dom: domBox, canvas: canvasBox },
      domSha256: hash(dom), canvasSha256: hash(canvas) };
    pixelComparisons.push(measured);
    check(`${entry.id}/${tag}: decoded DOM and Canvas show matching body pixels`, foreground > 100
      && measured.meanChannelDifference <= 12 && measured.agreementWithin48 >= .94);
  }
}
async function inspectAlpha() {
  const measured = await page.evaluate(async entries => {
    const canvas = document.createElement('canvas'), context = canvas.getContext('2d', { willReadFrequently: true }), rows = [];
    if (!context) throw Error('A real 2D context is required for decoded source inspection');
    for (const entry of entries) {
      const image = new Image(); image.src = entry.src; await image.decode();
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight; context.drawImage(image, 0, 0);
      const bytes = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const frames = [...entry.frames.walk.map((frame, i) => ({ pose: `walk-${i}`, ...frame })),
        { pose: 'restrained', ...entry.frames.restrained }, { pose: 'stasis', ...entry.frames.stasis }];
      const cells = frames.map(frame => {
        const [rx, ry, rw, rh] = frame.rect, cx = Math.floor(rx / 512) * 512, cy = Math.floor(ry / 512) * 512;
        let visible = 0, faint = 0, transparent = 0, outsideCrop = 0, edgePixels = 0, digest = 2166136261;
        const bounds = [canvas.width, canvas.height, -1, -1];
        for (let y = cy; y < cy + 512; y++) for (let x = cx; x < cx + 512; x++) {
          const offset = (y * canvas.width + x) * 4, a = bytes[offset + 3];
          for (let c = 0; c < 4; c++) digest = Math.imul(digest ^ bytes[offset + c], 16777619) >>> 0;
          if (a >= 8) { visible++; bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y);
            bounds[2] = Math.max(bounds[2], x); bounds[3] = Math.max(bounds[3], y);
            if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) outsideCrop++;
            if (x === cx || x === cx + 511 || y === cy || y === cy + 511) edgePixels++;
          } else if (a) faint++; else transparent++;
        }
        return { pose: frame.pose, rect: frame.rect, pivot: frame.pivot, cell: [cx, cy], visible, faint, transparent, outsideCrop,
          edgePixels, bounds, digest: digest.toString(16).padStart(8, '0') };
      });
      rows.push({ id: entry.id, width: canvas.width, height: canvas.height, cells });
    }
    canvas.width = canvas.height = 1; return rows;
  }, manifest.entries);
  alpha.push(...measured);
  for (const row of measured) {
    check(`${row.id}: Chromium decodes the authored 1536 by 1024 transparent atlas`, row.width === 1536 && row.height === 1024
      && row.cells.every(cell => cell.visible > 1000 && cell.transparent > 1000));
    check(`${row.id}: all six source cells retain their visible alpha inside their exact crops`, new Set(row.cells.map(cell => cell.cell.join(':'))).size === 6
      && row.cells.every(cell => cell.outsideCrop === 0 && cell.pivot[0] >= 0 && cell.pivot[0] <= cell.rect[2]
        && cell.pivot[1] >= 0 && cell.pivot[1] <= cell.rect[3]));
    check(`${row.id}: four walk drawings and two captive drawings contain distinct decoded pixels`, new Set(row.cells.map(cell => cell.digest)).size === 6);
  }
}
async function verifyFallback(label, unavailable = false) {
  await page.waitForFunction(() => {
    const state = window.__reserveOriginalFaunaQaV6();
    return state.originals.entries.every(entry => state.sourcePreloadSettled[entry.id] && state.loaded[entry.src]
      && state.canvas[entry.id]?.draw?.src === entry.src && state.canvas[entry.id].draw.clipId === 'native-source-fallback'
      && state.canvas[entry.id].pixels.visible > 0
      && document.querySelector(`[data-original-case="${entry.id}"] [data-reserve-art-v5]`)?.getAttribute('data-reserve-art-src') === entry.src);
  });
  const state = await observe();
  check(`${label}: the required original finishes loading without waiting for any optional atlas`, Object.keys(state.sourcePreloadSettled).length === 6
    && manifest.entries.every(entry => !state.loaded[entry.src]));
  for (const entry of manifest.entries) {
    const report = state.canvas[entry.id];
    check(`${entry.id}/${label}: real original pixels remain visible without borrowing another identity`, report.draw.src === entry.sourceSprite
      && report.draw.origin === 'generated-original' && report.draw.frameIndex === 0 && !report.draw.animated && report.inputUnchanged);
  }
  if (unavailable) check('Only the deliberately unavailable optional atlases produce image errors',
    state.imageErrors.length === 6 && state.imageErrors.every(src => generatedPaths.has(src)));
  traces.push({ scenario, phase: label, ...retained(state) });
  return state;
}
try {
  browser = await chromium.launch({ executablePath: process.env.RESERVE_QA_CHROMIUM || undefined, headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion = browser.version();
  const delayedRequests = await open('desktop', { width: 1440, height: 1000 }, { delayed: true });
  const groundedOriginals = await verifyFallback('delayed-walk');
  check('Actual optional atlas requests are held behind the route barrier', delayedRequests() >= 6);
  await select({ pose: 'restrained' }); await verifyFallback('delayed-living');
  await shot('delayed-original-fallback');
  releaseBarrier(); releaseBarrier = null; await ready();
  await verifyFrame({ pose: 'restrained' }); await comparePixels('restrained'); await shot('restrained');
  await select({ pose: 'stasis' }); await verifyFrame({ pose: 'stasis' }); await comparePixels('stasis'); await shot('stasis');
  await inspectAlpha();
  const walkFrames = [];
  for (const [index, tick] of [0, 5, 10, 15].entries()) {
    await select({ pose: 'walk', tick, facing: 1 });
    const state = await verifyFrame({ pose: 'walk', index }); walkFrames.push(state);
    await comparePixels('walk-' + index);
    if (index === 0) await shot('walk-frame0-right');
  }
  for (const entry of manifest.entries) {
    check(`${entry.id}: all four walk frames visibly differ at the existing 30 Hz clock`,
      new Set(walkFrames.map(state => state.canvas[entry.id].pixels.digest)).size === 4);
    const sourceBounds = groundedOriginals.canvas[entry.id].pixels.solidBounds;
    const frameBounds = walkFrames.map(state => state.canvas[entry.id].pixels.solidBounds);
    const bottom = bounds => bounds ? bounds[1] + bounds[3] - 1 : NaN;
    const sourceBottom = bottom(sourceBounds), walkBottoms = frameBounds.map(bottom);
    pixelComparisons.push({ scenario, tag: 'solid-ground-contact', id: entry.id, alphaThreshold: 32,
      sourceBottom, walkBottoms, maximumDelta: Math.max(...walkBottoms.map(value => Math.abs(value - sourceBottom))) });
    check(`${entry.id}: original and all four walk drawings keep their visible solid ground contact within one raster pixel`,
      sourceBounds && frameBounds.every(Boolean) && walkBottoms.every(value => closeTo(value, sourceBottom, 1)));
  }
  for (const [tick, index] of [[4, 0], [9, 1], [14, 2], [19, 3], [20, 0]]) {
    await select({ tick }); const state = await observe();
    for (const entry of manifest.entries) check(`${entry.id}: tick ${tick} respects the six-FPS cadence and wrap`,
      state.canvas[entry.id].draw.frameIndex === index && state.canvas[entry.id].pixels.digest === walkFrames[index].canvas[entry.id].pixels.digest);
  }
  await select({ tick: 15 });
  const right = {};
  for (const entry of manifest.entries) right[entry.id] = await page.locator(`[data-original-canvas="${entry.id}"]`).evaluate(node => node.toDataURL());
  await select({ facing: -1 }); await verifyFrame({ pose: 'walk', index: 3, facing: -1 }); await comparePixels('walk-left'); await shot('walk-frame3-left');
  for (const entry of manifest.entries) {
    const left = await page.locator(`[data-original-canvas="${entry.id}"]`).evaluate(node => node.toDataURL());
    const [a, b] = await Promise.all([decode(Buffer.from(right[entry.id].split(',')[1], 'base64')), decode(Buffer.from(left.split(',')[1], 'base64'))]);
    let difference = 0;
    for (let y = 0; y < a.info.height; y++) for (let x = 0; x < a.info.width; x++) for (let c = 0; c < 4; c++)
      difference += Math.abs(a.data[(y * a.info.width + x) * 4 + c] - b.data[(y * a.info.width + a.info.width - 1 - x) * 4 + c]);
    const mirrorMeanDifference = difference / a.data.length;
    pixelComparisons.push({ scenario, tag: 'horizontal-mirror', id: entry.id, mirrorMeanDifference });
    check(`${entry.id}: left-facing pixels reflect the whole registered body without vertical mirroring`, mirrorMeanDifference < 1);
  }
  await page.locator('[data-qa-pause]').check(); const paused = await observe(); await page.waitForTimeout(180); const held = await observe();
  check('Pause holds the existing tick and every rendered frame without a wall-clock animation', held.paused && held.tick === paused.tick
    && manifest.entries.every(entry => held.canvas[entry.id].pixels.digest === paused.canvas[entry.id].pixels.digest)
    && await page.locator('[data-qa-step]').isDisabled() && await page.locator('[data-qa-tick]').isDisabled());
  await page.locator('[data-qa-pause]').uncheck(); await select({ reduce: true, facing: 1, tick: 15 });
  await verifyFrame({ pose: 'walk', index: 0, reduced: true }); const reduced = await observe();
  await page.locator('[data-qa-step]').click(); await page.waitForFunction(() => window.__reserveOriginalFaunaQaV6().tick === 20);
  await settled(); const later = await observe();
  check('Reduced motion holds the first real walk drawing across later ticks', reduced.tick === 15 && later.tick === 20
    && manifest.entries.every(entry => !later.canvas[entry.id].draw.animated && later.canvas[entry.id].draw.frameIndex === 0
      && reduced.canvas[entry.id].pixels.digest === later.canvas[entry.id].pixels.digest));
  await select({ pose: 'idle', reduce: false }); const idle = await observe();
  for (const pose of ['idle', 'attack', 'hurt', 'dead']) {
    await select({ pose }); const state = await observe();
    for (const entry of manifest.entries) check(`${entry.id}/${pose}: no missing action is relabelled as a new walk or captive pose`,
      state.canvas[entry.id].draw.src === entry.sourceSprite && !state.canvas[entry.id].draw.animated
      && state.canvas[entry.id].pixels.digest === idle.canvas[entry.id].pixels.digest && state.canvas[entry.id].inputUnchanged);
  }
  check('The desktop gallery fits the actual viewport', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await close();

  await open('mobile', { width: 390, height: 844 }, { reduce: true }); await ready();
  await select({ tick: 15 }); await verifyFrame({ pose: 'walk', index: 0, reduced: true });
  const mobile = await observe(); check('The real mobile motion preference reaches the production resolver', mobile.mediaReducedMotion && mobile.reducedMotion);
  check('The mobile gallery has no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await select({ pose: 'stasis' }); await verifyFrame({ pose: 'stasis', reduced: true }); await comparePixels('mobile-stasis'); await shot('stasis');
  await close();

  await open('unavailable', { width: 1280, height: 900 }, { unavailable: true });
  await verifyFallback('optional-atlas-unavailable', true);
  await select({ pose: 'stasis' }); await verifyFallback('stasis-without-optional-atlas', true);
  await close(); scenario = 'resources';
  for (const entry of manifest.entries) check(`${entry.id}: delivered optional atlas bytes match their manifest SHA256`, assetHashes[entry.src] === entry.sha256);
  for (const entry of originals.entries) check(`${entry.id}: original fallback source bytes are unchanged`, assetHashes[entry.src] === entry.sha256);
  check('Optional missing-file simulation did not delete or alter an asset', expectedUnavailable.length >= 6 && expectedUnavailable.every(row => generatedPaths.has(new URL(row.url).pathname)));
  check('No unexpected browser errors or resource failures', !errors.length && !missing.length && !failedRequests.length && !assetFailures.length
    && consoleErrors.every(row => row.expected));
  check('At most three Git readers resolve absent original worktree assets', peakGitReaders <= 3);
} catch (error) {
  failure = { scenario, message: error.message, stack: error.stack }; console.error(error);
  if (page && !page.isClosed()) {
    if (screenshots.length < 6) await shot('failure', page.locator('body')).catch(() => {});
    traces.push({ scenario, phase: 'failure', state: await observe().then(retained).catch(() => null) });
  }
} finally {
  await close().catch(error => { failure ??= { scenario, message: error.message }; });
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  for (const [name, expected] of Object.entries(sourceHashes)) {
    const actual = await fs.readFile(path.join(root, name)).then(hash).catch(() => null);
    if (actual !== expected) changedSources.push({ name, expected, actual });
  }
  for (const [name, expected] of Object.entries(assetHashes)) {
    const actual = await nativeAsset(name, true).then(value => hash(value.bytes)).catch(() => null);
    if (actual !== expected) changedAssets.push({ name, expected, actual });
  }
  if (changedSources.length || changedAssets.length) failure ??= { scenario: 'freeze', message: 'Sources or image bytes changed during the browser recipe' };
  const report = { version: 6, status: failure ? 'failed' : 'passed', startedAt, finishedAt: new Date().toISOString(), gitHead, worktreeStatus,
    browserVersion, scope: 'Prepared six original fauna identities through real production DOM/Canvas and decoded PNGs; existing tick sampling only. No campaign playthrough or save mutation.',
    limitations: ['Human artistic review remains pending', 'Emulated mobile viewport', 'No native attack, hurt or death clip is claimed',
      'Captivity edge cue is disabled in both renderers to isolate body pixels; its separate V6 recipe covers it',
      'Cell-edge alpha is reported for artistic review; retained crops cannot establish that the generated drawing itself is anatomically complete'],
    manifest, viewports, checks, traces, geometry, alpha, pixelComparisons, screenshots, sourceHashes, bundleHashes,
    assetHashes, assetOrigins, changedSources, changedAssets, peakGitReaders, errors, missing, failedRequests, assetFailures,
    expectedUnavailable, consoleErrors, failure };
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}
if (failure) process.exitCode = 1;
else console.log(`PASSED: ${checks.length} checks, ${screenshots.length} screenshots; ${out}`);
