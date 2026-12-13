/** Six original identities, witnessed Field actions, actual DOM/Canvas pixels.
 * Geometry is prepared once; outcomes come from the real controller. No save
 * writer or human artistic approval is synthesized. */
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

sharp.cache(false); sharp.concurrency(1);
const root = fileURLToPath(new URL('../', import.meta.url)), execFile = promisify(execFileCallback);
const out = path.resolve(process.env.RESERVE_ORIGINAL_FAUNA_QA_OUTPUT ?? path.join(root, 'outputs/reserve-original-fauna-v7'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString(), hash = bytes => createHash('sha256').update(bytes).digest('hex');
// A killed run must not leave a previous completed report under the same name.
await fs.writeFile(path.join(out, 'report.json'), JSON.stringify({ version: 7, status: 'running', startedAt,
  note: 'No completed result yet; final status is written only after cleanup and fingerprint checks.' }, null, 2) + '\n');
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const worktreeStatus = (await execFile('git', ['status', '--short'], { cwd: root })).stdout.trim();
const manifest = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/reserveOriginalFaunaActionsV7.json'), 'utf8'));
const originals = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/reserveEndgameArtV5.json'), 'utf8'));
assert.equal(manifest.entries.length, 6);
assert.deepEqual(manifest.entries.map(row => row.id), originals.entries.map(row => row.id));
const legacyMotion = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/reserveOriginalFaunaMotionV6.json'), 'utf8'));
const motionFor = entry => entry.motion ?? legacyMotion.entries.find(row => row.id === entry.id);
// Execute the same controller recipe in a short-lived Node child, then close
// that process before opening Chromium. The page receives every witnessed state
// and command verbatim, but does not retain the entire game simulation bundle.
const enginePath = path.join(out, 'engine.cjs');
const engineBundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-original-fauna-v7.scenarios.ts'],
  bundle: true, outfile: enginePath, platform: 'node', format: 'cjs', target: 'node22', minify: true, metafile: true,
  external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"' } });
await stop();
const engineProgram = `const fs=require('node:fs');const {reserveOriginalFaunaEngineRecipeV7:recipe}=require(process.argv[1]);
const manifest=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
process.stdout.write(JSON.stringify(Object.fromEntries(manifest.entries.map(entry=>[entry.id,recipe(entry)]))));`;
const engineRun = await execFile(process.execPath, ['--max-old-space-size=512', '-e', engineProgram, enginePath,
  path.join(root, 'app/game/data/reserveOriginalFaunaActionsV7.json')], { cwd: root, maxBuffer: 16 * 1024 * 1024 });
const engineRecords = JSON.parse(engineRun.stdout), engineBytes = Buffer.from(engineRun.stdout);
await fs.writeFile(path.join(out, 'engine-samples.json'), engineBytes);
const engineExecution = { nodeVersion: process.version, isolatedProcess: true,
  source: 'tests/browser/reserve-original-fauna-v7.scenarios.ts', scenarios: Object.keys(engineRecords).length,
  commands: Object.values(engineRecords).reduce((sum, row) => sum + row.commands.length, 0),
  stateSha256: hash(engineBytes), compiledSha256: hash(await fs.readFile(enginePath)) };
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-original-fauna-v7.fixture.tsx'],
  bundle: true, write: false, outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022',
  minify: true, metafile: true, external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"' } });
await stop();
const sourceHashes = {}, bundleHashes = {}, assetHashes = {}, assetOrigins = {}, changedSources = [], changedAssets = [];
for (const name of new Set(['scripts/qa-reserve-original-fauna-browser-v7.mjs', 'package.json', 'package-lock.json', 'tsconfig.json',
  ...[...new Set([...Object.keys(bundle.metafile.inputs), ...Object.keys(engineBundle.metafile.inputs)])].filter(name => /^(?:app|tests|public)\//.test(name))])) {
  sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
}
const files = new Map(bundle.outputFiles.map(file => {
  const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents];
}));
files.set('/engine-samples.json', engineBytes); bundleHashes['/engine-samples.json'] = hash(engineBytes);
const checks = [], errors = [], missing = [], failedRequests = [], expectedUnavailable = [], consoleErrors = [];
const screenshots = [], traces = [], geometry = [], alpha = [], pixelComparisons = [], viewports = [];
const assetCache = new Map(), assetFailures = [], generatedPaths = new Set(manifest.entries.flatMap(entry => [entry.src, motionFor(entry).src]));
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
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Réserve V7 · Faune originale</title><style>html,body{margin:0;background:#08110c;color:#e5eee4}button,input,select{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (files.has(pathname)) { response.writeHead(200, { 'Content-Type': pathname.endsWith('.css') ? 'text/css' : pathname.endsWith('.json') ? 'application/json' : 'application/javascript' }); response.end(files.get(pathname)); return; }
  try { const asset = await nativeAsset(pathname); response.writeHead(200, { 'Content-Type': pathname.endsWith('.webp') ? 'image/webp' : 'image/png' }); response.end(asset.bytes); }
  catch (error) { assetFailures.push({ pathname, message: error.message }); response.writeHead(404); response.end('Missing native source'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
let scenario, browser, context, page, failure, browserVersion, releaseBarrier, alphaExecution;
const check = (name, value) => { assert.ok(value, name); checks.push({ scenario, name }); console.log('PASS ' + scenario + ': ' + name); };
const closeTo = (a, b, tolerance = .1) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tolerance;
const observe = () => page.evaluate(() => window.__reserveOriginalFaunaQaV7());
const retained = state => ({ nativeScale: state.nativeScale, sample: state.sample, tick: state.tick, pose: state.pose, facing: state.facing, paused: state.paused,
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
    await page.route(url => generatedPaths.has(url.pathname), async route => {
      delayedRequests++; await barrier;
      if (unavailable) await route.fulfill({ status: 404, contentType: 'image/png', body: '' });
      else await route.continue();
    });
  }
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__reserveOriginalFaunaQaV7);
  return () => delayedRequests;
}
async function close() {
  releaseBarrier?.(); releaseBarrier = null;
  if (context) await context.close(); context = null; page = null;
}
async function settled() {
  await page.waitForFunction(() => {
    const state = window.__reserveOriginalFaunaQaV7();
    return state.cases.length === 6 && Object.keys(state.canvas).length === 6 && state.cases.every(item => {
      const report = state.canvas[item.id];
      return report?.draw && report.pixels.visible > 0 && report.tick === item.input.tick && report.pose === item.input.pose
        && report.facing === state.facing && report.reducedMotion === state.reducedMotion && report.nativeScale === state.nativeScale;
    });
  });
}
async function ready() {
  await settled();
  await page.waitForFunction(() => {
    const state = window.__reserveOriginalFaunaQaV7();
    return state.actions.entries.every(entry => state.loaded[entry.src]?.width === entry.sourceWidth
      && state.motion.entries.every(motion => state.loaded[motion.src]?.width === motion.sourceWidth)
      && state.loaded[entry.sourceSprite] && state.sourcePreloadSettled[entry.id]
      && state.canvas[entry.id]?.draw?.fallback === null);
  });
}
async function select({ sample, tick, facing, reduce } = {}) {
  if (sample !== undefined) await page.locator('[data-qa-sample]').selectOption(sample);
  if (tick !== undefined) await page.locator('[data-qa-tick]').selectOption(String(tick));
  if (facing !== undefined) await page.locator('[data-qa-facing]').selectOption(String(facing));
  if (reduce !== undefined) await page.locator('[data-qa-reduce]').setChecked(reduce);
  await page.waitForFunction(expected => {
    const state = window.__reserveOriginalFaunaQaV7();
    return (expected.sample === undefined || state.sample === expected.sample) && (expected.tick === undefined || state.tick === expected.tick)
      && (expected.facing === undefined || state.facing === expected.facing) && (expected.reduce === undefined || state.reducedMotion === expected.reduce);
  }, { sample, tick, facing, reduce });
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
async function verifyFrame({ sample, index, facing = 1 }) {
  const state = await observe(), dom = await domGeometry();
  geometry.push({ scenario, sample, facing, nativeScale: state.nativeScale, stage: state.stage, rows: dom });
  for (const entry of manifest.entries) {
    const actionFrames = [...entry.frames.attack, ...entry.frames.hurt, ...entry.frames.fall, ...entry.frames.dead];
    const action = sample.startsWith('frame-') || sample === 'loaded-dead';
    const actualIndex = index ?? (sample === 'loaded-dead' ? 11 : sample.startsWith('frame-') ? Number(sample.slice(6)) : 0);
    const atlas = action ? entry : motionFor(entry), frame = action ? actionFrames[actualIndex]
      : sample === 'walk' ? atlas.frames.walk[actualIndex] : atlas.frames[sample];
    const report = state.canvas[entry.id], row = dom.find(value => value.id === entry.id);
    const [sx, sy, sw, sh] = frame.rect, [px, py] = frame.pivot;
    check(`${entry.id}/${sample}/${facing}: both production renderers select the witnessed crop`,
      report.draw.src === atlas.src && report.draw.fallback === null && row.attributes.reserveArtSrc === atlas.src
      && JSON.stringify(report.draw.source) === JSON.stringify(frame.rect) && row.crop === frame.rect.join(':'));
    check(`${entry.id}/${sample}: native frame index and pending original-art review are explicit`, report.draw.frameIndex === actualIndex
      && row.attributes.reserveArtFrame === String(actualIndex) && report.draw.origin === 'generated-original'
      && report.draw.artisticStatus === 'human-review-pending' && row.attributes.reserveArtReview === 'human-review-pending');
    check(`${entry.id}/${sample}: native source pixels are uniformly scaled`, sx >= 0 && sy >= 0 && sx + sw <= atlas.sourceWidth && sy + sh <= atlas.sourceHeight
      && closeTo(report.draw.destination[2] / sw, report.draw.destination[3] / sh, 1e-8)
      && closeTo(row.window.width / sw, row.window.height / sh, .0002) && closeTo(row.window.width / sw, report.draw.scale, .0002)
      && row.backgroundRepeat === 'no-repeat');
    check(`${entry.id}/${sample}: original actor footprint and measured foot pivot stay registered`,
      closeTo(row.outer.width, report.originalGeometry.width) && closeTo(row.outer.height, report.originalGeometry.height)
      && closeTo(report.draw.destination[0] + px * report.draw.scale, 0, 1e-8)
      && closeTo(report.draw.destination[1] + py * report.draw.scale, 0, 1e-8)
      && closeTo(row.window.x + (facing === 1 ? px : sw - px) * report.draw.scale, row.outer.x + row.outer.width / 2)
      && closeTo(row.window.y + py * report.draw.scale, row.outer.bottom)
      && closeTo(row.outer.bottom - row.stage.y, state.stage.foot) && report.draw.flipX === facing
      && row.attributes.reserveArtFlip === String(facing) && row.transform.startsWith(`matrix(${facing},`));
    check(`${entry.id}/${sample}: actual visible Canvas body fits and rendering keeps input unchanged`, report.pixels.visible > 100
      && report.pixels.borderMaxAlpha < 8 && report.pixels.corners.every(value => value === 0) && report.inputUnchanged);
  }
  traces.push({ scenario, phase: sample + '-' + facing, ...retained(state) });
  return state;
}
async function comparePixels(tag, { native = false } = {}) {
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
    const points = [];
    for (let i = 0; i < mask.data.length; i += 4) if (mask.data[i + 3] >= 8) points.push(i / 4);
    const foreground = points.length;
    const measurePhase = (dx, dy) => {
      let total = 0, within48 = 0;
      for (const pixel of points) {
        const x = pixel % mask.info.width, y = Math.floor(pixel / mask.info.width);
        const screen = (y * a.info.width + x) * 4;
        let maximum = 0;
        if (dx === 0 && dy === 0) {
          for (let c = 0; c < 3; c++) { const difference = Math.abs(a.data[screen + c] - b.data[screen + c]); total += difference; maximum = Math.max(maximum, difference); }
        } else {
          const sx = x + dx, sy = y + dy, x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
          assert.ok(x0 >= 0 && y0 >= 0 && x0 + 1 < a.info.width && y0 + 1 < a.info.height,
            'A phase comparison cannot discard original foreground pixels or sample outside its unchanged screenshot');
          for (let c = 0; c < 3; c++) {
            const sample = (1 - fy) * ((1 - fx) * a.data[(y0 * a.info.width + x0) * 4 + c] + fx * a.data[(y0 * a.info.width + x0 + 1) * 4 + c])
              + fy * ((1 - fx) * a.data[((y0 + 1) * a.info.width + x0) * 4 + c] + fx * a.data[((y0 + 1) * a.info.width + x0 + 1) * 4 + c]);
            const difference = Math.abs(sample - b.data[screen + c]); total += difference; maximum = Math.max(maximum, difference);
          }
        }
        if (maximum <= 48) within48++;
      }
      return { dx, dy, foreground, meanChannelDifference: foreground ? total / (foreground * 3) : Infinity,
        agreementWithin48: foreground ? within48 / foreground : 0 };
    };
    const rawMetrics = measurePhase(0, 0);
    let residual = rawMetrics, phaseSamples = 1;
    // At native size no registration or resampling is allowed. At game size,
    // Blink's background paint may round a fractional destination differently
    // from Canvas. Compare only a bounded sampling phase on the original mask:
    // no scale, rotation, crop change, deleted pixel, or species exception.
    if (!native && (rawMetrics.meanChannelDifference > 12 || rawMetrics.agreementWithin48 < .94)) {
      phaseSamples = 441;
      for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
        const candidate = measurePhase(x / 20, y / 20);
        if (candidate.meanChannelDifference < residual.meanChannelDifference) residual = candidate;
      }
    }
    const phaseCorrection = native ? null : { maximumPixels: .5, gridStepPixels: .05, samples: phaseSamples,
      applied: residual.dx !== 0 || residual.dy !== 0, ...residual, meanGate: 12, agreementGate: .94 };
    const measured = { scenario, tag, comparisonScale: native ? 'native-1:1' : 'game', meanGate: native ? 12 : null, agreementGate: .94, id: entry.id, foreground,
      meanChannelDifference: rawMetrics.meanChannelDifference, agreementWithin48: rawMetrics.agreementWithin48, phaseCorrection,
      screenshotRounding: { width: a.info.width - mask.info.width, height: a.info.height - mask.info.height },
      screenshotBoxes: { dom: domBox, canvas: canvasBox },
      domSha256: hash(dom), canvasSha256: hash(canvas) };
    pixelComparisons.push(measured);
    if (residual.meanChannelDifference > 12 || residual.agreementWithin48 < .94) {
      await fs.writeFile(path.join(out, `diagnostic-${entry.id}-${tag}-dom.png`), dom);
      await fs.writeFile(path.join(out, `diagnostic-${entry.id}-${tag}-canvas.png`), canvas);
      const variants = await page.evaluate(async id => {
        const state = window.__reserveOriginalFaunaQaV7(), report = state.canvas[id], target = document.createElement('canvas');
        target.width = state.stage.width; target.height = state.stage.height;
        const context = target.getContext('2d'), source = new Image(); source.src = report.draw.src; await source.decode();
        const results = [], [sx, sy, sw, sh] = report.draw.source, [dx, dy, dw, dh] = report.draw.destination;
        for (const quality of ['low', 'medium', 'high']) for (const whole of [false, true]) {
          context.clearRect(0, 0, target.width, target.height); context.fillStyle = '#101b15'; context.fillRect(0, 0, target.width, target.height);
          context.save(); context.translate(report.body.x + report.body.width / 2, report.body.y + report.body.height);
          context.scale(report.draw.flipX, 1); context.imageSmoothingQuality = quality;
          if (whole) { context.beginPath(); context.rect(dx, dy, dw, dh); context.clip();
            context.drawImage(source, dx - sx * report.draw.scale, dy - sy * report.draw.scale,
              source.naturalWidth * report.draw.scale, source.naturalHeight * report.draw.scale); }
          else context.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
          context.restore(); results.push({ quality, whole, png: target.toDataURL() });
        }
        return results;
      }, entry.id);
      for (const variant of variants) {
        const candidate = await decode(Buffer.from(variant.png.split(',')[1], 'base64'));
        let totalDifference = 0, within = 0;
        for (let i = 0; i < mask.data.length; i += 4) if (mask.data[i + 3] >= 8) {
          let maximum = 0;
          for (let c = 0; c < 3; c++) { const difference = Math.abs(a.data[i + c] - candidate.data[i + c]); totalDifference += difference; maximum = Math.max(maximum, difference); }
          if (maximum <= 48) within++;
        }
        pixelComparisons.push({ scenario, tag: 'interpolation-diagnostic', id: entry.id, quality: variant.quality, whole: variant.whole,
          meanChannelDifference: totalDifference / (foreground * 3), agreementWithin48: within / foreground });
      }
    }
    check(`${entry.id}/${tag}: decoded DOM and Canvas preserve ${native ? 'native pixels without alignment' : 'game-scale colour agreement within a half-pixel sampling phase'}`, foreground > 100
      && residual.meanChannelDifference <= 12 && residual.agreementWithin48 >= .94);
  }
}
async function collectNativeAlpha(root, entries) {
  const { readFile } = await import('node:fs/promises'), { default: path } = await import('node:path');
  const { createHash } = await import('node:crypto'), { default: sharp } = await import('sharp');
  sharp.cache(false); sharp.concurrency(1);
  const measured = [];
  for (const entry of entries) for (const kind of ['actions', 'motion']) {
    const atlas = kind === 'actions' ? entry : entry.motion;
    if (!/^\/game\/[a-zA-Z0-9._/-]+$/.test(atlas.src) || atlas.src.includes('..')) throw Error('Invalid native resource path');
    const bytes = await readFile(path.join(root, 'public', atlas.src));
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const frames = kind === 'actions' ? [...atlas.frames.attack, ...atlas.frames.hurt, ...atlas.frames.fall, ...atlas.frames.dead]
      : [...atlas.frames.walk, atlas.frames.restrained, atlas.frames.stasis];
    const cellWidth = kind === 'actions' ? 384 : 512, cellHeight = kind === 'actions' ? 341 : 512;
    const cells = frames.map((frame, index) => {
      const [rx, ry, rw, rh] = frame.rect, cx = Math.floor(rx / cellWidth) * cellWidth, cy = Math.floor(ry / cellHeight) * cellHeight;
      let visible = 0, solid = 0, transparent = 0, outsideCrop = 0, outsideCropSolid = 0, edgePixels = 0, solidEdgePixels = 0, digest = 2166136261;
      const bounds = [info.width, info.height, -1, -1];
      for (let y = cy; y < cy + cellHeight; y++) for (let x = cx; x < cx + cellWidth; x++) {
        const offset = (y * info.width + x) * 4, a = data[offset + 3], outside = x < rx || x >= rx + rw || y < ry || y >= ry + rh;
        const edge = x === cx || x === cx + cellWidth - 1 || y === cy || y === cy + cellHeight - 1;
        for (let c = 0; c < 4; c++) digest = Math.imul(digest ^ data[offset + c], 16777619) >>> 0;
        if (a >= 8) { visible++; bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y);
          bounds[2] = Math.max(bounds[2], x); bounds[3] = Math.max(bounds[3], y);
          if (outside) outsideCrop++; if (edge) edgePixels++;
        } else if (!a) transparent++;
        if (a >= 32) { solid++; if (outside) outsideCropSolid++; if (edge) solidEdgePixels++; }
      }
      return { index, rect: frame.rect, pivot: frame.pivot, cell: [cx, cy], visible, solid, transparent,
        outsideCrop, outsideCropSolid, edgePixels, solidEdgePixels, bounds, digest: digest.toString(16).padStart(8, '0') };
    });
    const firstUnusedRow = kind === 'actions' ? 3 * cellHeight : 2 * cellHeight;
    const unusedRows = { firstRow: firstUnusedRow, height: Math.max(0, info.height - firstUnusedRow),
      visiblePixelsAlpha8: 0, solidPixelsAlpha32: 0, maxAlpha: 0 };
    for (let y = firstUnusedRow; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const value = data[(y * info.width + x) * 4 + 3];
      unusedRows.maxAlpha = Math.max(unusedRows.maxAlpha, value);
      if (value >= 8) unusedRows.visiblePixelsAlpha8++;
      if (value >= 32) unusedRows.solidPixelsAlpha32++;
    }
    measured.push({ id: entry.id, kind, src: atlas.src, decoder: 'sharp-native-png', sha256: createHash('sha256').update(bytes).digest('hex'),
      width: info.width, height: info.height, cells, unusedRows });
  }
  return { rows: measured, nodeVersion: process.version, maxRSS: process.resourceUsage().maxRSS };
}
async function inspectAlpha() {
  // The decoder child ends before Chromium starts, releasing all full-size
  // native pixel buffers. Its image hashes are checked against the exact bytes
  // subsequently delivered to the production renderers.
  const program = `(${collectNativeAlpha.toString()})(process.argv[1], JSON.parse(process.argv[2]))
    .then(result => process.stdout.write(JSON.stringify(result))).catch(error => { console.error(error); process.exitCode = 1; });`;
  const result = await execFile(process.execPath, ['--max-old-space-size=256', '-e', program, root,
    JSON.stringify(manifest.entries.map(entry => ({ ...entry, motion: motionFor(entry) })))], { cwd: root, maxBuffer: 8 * 1024 * 1024 });
  const decoded = JSON.parse(result.stdout), measured = decoded.rows;
  alphaExecution = { isolatedProcess: true, completedBeforeBrowserLaunch: !browser, nodeVersion: decoded.nodeVersion,
    maxRSS: decoded.maxRSS, sheets: measured.length };
  alpha.push(...measured);
  for (const row of measured) {
    check(`${row.id}/${row.kind}: independent native PNG decoding confirms transparent drawings`, row.width === 1536 && row.height === 1024
      && row.cells.every(cell => cell.visible > 1000 && cell.transparent > 1000));
    check(`${row.id}/${row.kind}: declared crops preserve all visible and solid native pixels`,
      row.cells.every(cell => cell.outsideCrop === 0 && cell.outsideCropSolid === 0));
    if (row.kind === 'actions') check(`${row.id}: unused atlas row1023 contains no visible pixels at alpha8`,
      row.unusedRows.firstRow === 1023 && row.unusedRows.height === 1 && row.unusedRows.visiblePixelsAlpha8 === 0);
    check(`${row.id}/${row.kind}: each native pose has distinct decoded pixels`, new Set(row.cells.map(cell => cell.digest)).size === row.cells.length);
  }
}
async function verifyFallback(label, unavailable = false) {
  await page.waitForFunction(() => {
    const state = window.__reserveOriginalFaunaQaV7();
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
    state.imageErrors.length === generatedPaths.size && state.imageErrors.every(src => generatedPaths.has(src)));
  traces.push({ scenario, phase: label, ...retained(state) });
  return state;
}
try {
  scenario = 'native-source-preflight'; await inspectAlpha();
  browser = await chromium.launch({ executablePath: process.env.RESERVE_QA_CHROMIUM || undefined, headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion = browser.version();
  const delayedRequests = await open('desktop', { width: 1440, height: 1000 }, { delayed: true });
  await verifyFallback('delayed-attack');
  check('Actual optional atlas requests are held behind the route barrier', delayedRequests() >= 6);
  await select({ sample: 'frame-6' }); await verifyFallback('delayed-fall');
  await select({ sample: 'stasis' }); await verifyFallback('delayed-living');
  releaseBarrier(); releaseBarrier = null; await ready();
  const engine = await page.evaluate(() => window.__reserveOriginalFaunaQaV7().engineRecipes);
  check('Browser received every real controller state and command without alteration', JSON.stringify(engine) === JSON.stringify(engineRecords));
  traces.push({ scenario, phase: 'actual-engine-transitions', engine });
  for (const entry of manifest.entries) {
    const recipe = engine[entry.id], samples = recipe.samples;
    check(`${entry.id}: actual commands reach every action drawing and both living captive states`,
      Array.from({ length: 12 }, (_, i) => samples['frame-' + i]).every(Boolean)
      && samples.restrained.evidence.prey.status === 'stunned' && samples.stasis.evidence.prey.status === 'captured'
      && samples.restrained.evidence.prey.hp > 0 && samples.stasis.evidence.prey.hp > 0
      && Object.values(samples).every(sample => sample.evidence.fieldValid));
    check(`${entry.id}: first collapse is a witnessed lethal transition and a loaded corpse stays settled`,
      samples['frame-6'].input.deathAgeTicks === 0 && samples['frame-6'].evidence.prey.hp === 0
      && samples['frame-6'].evidence.observedDeathTick === samples['frame-6'].evidence.tick
      && samples['loaded-dead'].input.deathAgeTicks === undefined
      && recipe.commands.some(row => row.input.attack === 'lethal') && recipe.commands.some(row => row.input.capture));
  }
  await select({ sample: 'frame-0', facing: 1, reduce: false });
  await page.locator('[data-qa-native]').check(); await settled();
  for (let index = 0; index < 12; index++) {
    const sample = 'frame-' + index; await select({ sample });
    const state = await verifyFrame({ sample });
    for (const entry of manifest.entries) check(`${entry.id}/${sample}: native calibration uses exact one-to-one pixels`,
      closeTo(state.canvas[entry.id].draw.scale, 1, 1e-8));
    await comparePixels('native-' + sample, { native: true });
  }
  await page.locator('[data-qa-native]').uncheck(); await settled();
  const actionStates = [];
  for (let index = 0; index < 12; index++) {
    const sample = 'frame-' + index; await select({ sample, facing: 1 });
    actionStates.push(await verifyFrame({ sample })); await comparePixels(sample);
    if ([2, 8, 11].includes(index)) await shot(sample);
  }
  for (const entry of manifest.entries) check(`${entry.id}: all twelve action frames produce distinct visible pixels`,
    new Set(actionStates.map(state => state.canvas[entry.id].pixels.digest)).size === 12);
  await select({ sample: 'loaded-dead' }); await verifyFrame({ sample: 'loaded-dead' });
  const loaded = await observe();
  for (const entry of manifest.entries) check(`${entry.id}: loaded corpse pixels equal the already settled corpse`,
    loaded.canvas[entry.id].pixels.digest === actionStates[11].canvas[entry.id].pixels.digest && !loaded.canvas[entry.id].draw.animated);
  const walkStates = [];
  for (const [index, tick] of [0, 5, 10, 15].entries()) {
    await select({ sample: 'walk', tick }); walkStates.push(await verifyFrame({ sample: 'walk', index }));
    await comparePixels('walk-' + index);
    if (index === 0) await shot('walk');
  }
  await select({ sample: 'idle' }); const idle = await observe();
  for (const entry of manifest.entries) {
    const base = idle.canvas[entry.id].pixels.solidBounds, frames = walkStates.map(state => state.canvas[entry.id].pixels.solidBounds);
    const bottom = bounds => bounds[1] + bounds[3] - 1;
    pixelComparisons.push({ scenario, tag: 'source-to-walk-continuity', id: entry.id, alphaThreshold: 32, source: base, frames,
      heightRatios: frames.map(bounds => bounds[3] / base[3]), bottomDeltas: frames.map(bounds => bottom(bounds) - bottom(base)) });
    check(`${entry.id}: all four walk drawings preserve source ground contact within one raster pixel`, frames.every(bounds => closeTo(bottom(bounds), bottom(base), 1)));
  }
  for (const sample of ['restrained', 'stasis']) {
    await select({ sample }); await verifyFrame({ sample }); await comparePixels(sample);
    if (sample === 'restrained') await shot(sample);
  }
  await select({ sample: 'frame-2', facing: -1 }); await verifyFrame({ sample: 'frame-2', facing: -1 }); await comparePixels('attack-left');
  await page.locator('[data-qa-pause]').check(); const paused = await observe(); await page.waitForTimeout(180); const held = await observe();
  check('Pause holds witnessed states without a second wall-clock animation', held.paused
    && manifest.entries.every(entry => held.canvas[entry.id].pixels.digest === paused.canvas[entry.id].pixels.digest)
    && await page.locator('[data-qa-step]').isDisabled() && await page.locator('[data-qa-sample]').isDisabled());
  await page.locator('[data-qa-pause]').uncheck();
  for (const [sample, index] of [['frame-1', 0], ['frame-2', 2], ['frame-4', 5], ['frame-6', 11], ['walk', 0]]) {
    await select({ sample, reduce: true, facing: 1 }); await verifyFrame({ sample, index });
  }
  check('Desktop gallery fits the actual viewport', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

  await close();
  await open('mobile', { width: 390, height: 844 }, { reduce: true }); await ready();
  const mobile = await observe(); check('Mobile motion preference reaches the production resolver', mobile.mediaReducedMotion && mobile.reducedMotion);
  await select({ sample: 'frame-6' }); await verifyFrame({ sample: 'frame-6', index: 11 }); await comparePixels('mobile-dead');
  await select({ sample: 'stasis' }); await verifyFrame({ sample: 'stasis' }); await comparePixels('mobile-stasis'); await shot('stasis');
  check('Mobile gallery has no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await close();
  await open('unavailable', { width: 1280, height: 900 }, { unavailable: true });
  await page.waitForFunction(size => window.__reserveOriginalFaunaQaV7().imageErrors.length === size, generatedPaths.size);
  for (const sample of ['frame-2', 'frame-4', 'frame-6', 'stasis']) {
    await select({ sample }); await verifyFallback('missing-' + sample, true);
  }
  await close(); scenario = 'resources';
  for (const entry of manifest.entries) {
    check(`${entry.id}: action bytes match the measured manifest`, assetHashes[entry.src] === entry.sha256);
    check(`${entry.id}: motion bytes match the measured manifest`, assetHashes[motionFor(entry).src] === motionFor(entry).sha256);
  }
  for (const row of alpha) check(`${row.id}/${row.kind}: independent alpha inspection used the exact delivered image bytes`, row.sha256 === assetHashes[row.src]);
  for (const entry of originals.entries) check(`${entry.id}: original fallback source bytes are unchanged`, assetHashes[entry.src] === entry.sha256);
  check('Unavailable optional-atlas simulation only intercepts deliberate URLs', expectedUnavailable.length >= generatedPaths.size
    && expectedUnavailable.every(row => generatedPaths.has(new URL(row.url).pathname)));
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
  const report = { version: 7, status: failure ? 'failed' : 'passed', startedAt, finishedAt: new Date().toISOString(), gitHead, worktreeStatus,
    browserVersion, scope: 'Six prepared encounters stepped through the actual Field controller; observed action inputs rendered through production DOM/Canvas, with decoded PNG measurements. No campaign playthrough or inventory mutation.',
    limitations: ['Human artistic review remains pending', 'Emulated mobile viewport', 'Dune retains its V6 walk and captive sheet; the other five use revised V7 motion', 'Encounter geometry and equipment are prepared before real commands; campaign launch UI is outside this recipe',
      'Controller commands execute in an isolated Node process; Chromium receives their complete measured states and verifies equality before rendering',
      'Captivity edge cue is disabled in both renderers to isolate body pixels; its separate V6 recipe covers it',
      'Cell-edge alpha is reported for artistic review; retained crops cannot establish that the generated drawing itself is anatomically complete'],
    pixelComparisonPolicy: { game: { agreementWithin48Minimum: .94, rawMean: 'always reported unchanged', rawAgreement: 'always reported unchanged',
        residualMeanChannelDifferenceMaximum: 12, residualAgreementWithin48Minimum: .94,
        maximumPhasePixels: .5, phaseGridStepPixels: .05,
        method: 'Keep phase zero when raw metrics meet both gates; otherwise minimize RGB mean on a fixed 21-by-21 translation grid by bilinear DOM sampling. Use the same original Canvas alpha8 foreground for every candidate. No scaling, rotation, crop changes, discarded foreground, or species/frame exceptions. All source, crop, pivot, geometry, and prior native checks remain mandatory.' },
      native: { scale: 1, integralStageAnchor: true, meanChannelDifferenceMaximum: 12, agreementWithin48Minimum: .94, actionDrawings: 72 },
      reason: 'CSS background and Canvas sample fractional resizes differently. Original Spore attack1 measured raw mean14.175585677348586 and agreement0.9420199012771292 at scale0.6040268456. Dune hurt5 measured raw mean12.60985850887407 and agreement0.9381814332592358, while its native PNGs were identical; a bounded phase(-0.4,-0.15) yielded mean8.953741222963197 and agreement0.9824282841113581 on the unchanged mask. Preserve these raw diagnostics; apply the same bounded method generically and require both original thresholds on the residual. Native comparisons remain unaligned. No runtime or asset pixels were altered.' },
    phaseCorrectionCases: pixelComparisons.filter(row => row.phaseCorrection?.applied).map(row => ({ scenario: row.scenario, tag: row.tag, id: row.id,
      rawMeanChannelDifference: row.meanChannelDifference, rawAgreementWithin48: row.agreementWithin48, ...row.phaseCorrection })),
    manifest, engineExecution, alphaExecution, viewports, checks, traces, geometry, alpha, pixelComparisons, screenshots, sourceHashes, bundleHashes,
    assetHashes, assetOrigins, changedSources, changedAssets, peakGitReaders, errors, missing, failedRequests, assetFailures,
    expectedUnavailable, consoleErrors, failure };
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}
if (failure) process.exitCode = 1;
else console.log(`PASSED: ${checks.length} checks, ${screenshots.length} screenshots; ${out}`);
