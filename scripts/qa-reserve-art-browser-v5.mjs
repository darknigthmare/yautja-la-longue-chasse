/** Focused production DOM/Canvas art and source-backed intake recipe.
 * Run serially after the V5 working tree is stable. This does not certify
 * artistic fidelity, GameClient navigation or a full browser capture journey. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { build, stop as stopBundler } from 'esbuild';
import { createServer } from 'node:http';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url)), execFile = promisify(execFileCallback);
const out = path.resolve(process.env.RESERVE_ART_QA_OUTPUT ?? path.join(root, 'outputs/reserve-art-v5'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString();
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const worktreeStatus = (await execFile('git', ['status', '--short'], { cwd: root })).stdout.trim();
// The capture loader exits before esbuild or Chromium is allocated.
const preparation = JSON.parse((await execFile(process.execPath, ['scripts/qa-reserve-art-worker-v5.mjs'], {
  cwd: root, maxBuffer: 32 * 1024 * 1024, timeout: 240_000,
})).stdout);
assert.equal(preparation.kind, 'canonical-node-preparation');
assert.equal(preparation.manifest.entries.length, 5);
const endgameManifest = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/reserveEndgameArtV5.json'), 'utf8'));
const endgameMotionManifest = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/reserveOriginalFaunaMotionV6.json'), 'utf8'));
assert.equal(endgameManifest.entries.length, 6);
console.log('READY: one canonically played and persisted Marine receipt; browser covers art and admission.');
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-art-v5.fixture.tsx'],
  bundle: true, write: false, outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-next-image', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
  } }] });
await stopBundler();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceHashes = {}, bundleHashes = {}, assetHashes = {}, assetOrigins = {};
const sourceNames = new Set(['scripts/qa-reserve-art-browser-v5.mjs', 'scripts/qa-reserve-art-worker-v5.mjs',
  'tests/helpers/reserve-capture-runtime-v2.mjs', 'tests/helpers/reserve-intake-campaign-v1.mjs',
  'tests/helpers/reserve-hunt-driver-v2.mjs', 'tests/helpers/homeworld-scene-ssr-v78.mjs',
  'app/game/HuntCanvas.tsx', 'package.json', 'package-lock.json', 'tsconfig.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))]);
// Include static local dependencies of the native Node capture entry point as
// well as the actual browser bundle inputs. This only reads source bytes.
const pendingSources = [...sourceNames];
for (let index = 0; index < pendingSources.length; index++) {
  const name = pendingSources[index], bytes = await fs.readFile(path.join(root, name));
  sourceHashes[name] = hash(bytes);
  if (!/\.(?:[cm]?js|tsx?)$/.test(name)) continue;
  const pattern = /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"](\.[^'"]+)['"]/g;
  for (const match of bytes.toString('utf8').matchAll(pattern)) {
    const base = path.resolve(root, path.dirname(name), match[1]);
    if (!base.startsWith(root)) continue;
    for (const candidate of [base, base + '.ts', base + '.tsx', base + '.mjs', base + '.js', base + '.json']) {
      if (!(await fs.stat(candidate).catch(() => null))?.isFile()) continue;
      const relative = path.relative(root, candidate);
      if (!sourceNames.has(relative)) { sourceNames.add(relative); pendingSources.push(relative); }
      break;
    }
  }
}
const bundled = new Map(bundle.outputFiles.map(file => {
  const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents];
}));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve V5 · Art et admission</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8;font-family:var(--font-body)}button,input,select{font:inherit}button{cursor:pointer}button:disabled{cursor:default}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const publicRoot = path.join(root, 'public'), assetCache = new Map(), assetFailures = [], changedSources = [], changedAssets = [];
let gitReaders = 0, peakGitReaders = 0; const gitQueue = [];
async function nativeAsset(pathname, fresh = false) {
  assert(/^\/game\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes('..'), 'native resource path');
  const file = path.resolve(publicRoot, '.' + pathname);
  assert(file.startsWith(publicRoot + path.sep), 'asset remains within public');
  if (!fresh && assetCache.has(pathname)) return assetCache.get(pathname);
  const task = (async () => {
    try { return { bytes: await fs.readFile(file), origin: 'worktree' }; }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (gitReaders >= 3) await new Promise(resolve => gitQueue.push(resolve));
      else { gitReaders++; peakGitReaders = Math.max(peakGitReaders, gitReaders); }
      try { return { bytes: (await execFile('git', ['show', `${gitHead}:public${pathname}`], {
        cwd: root, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024,
      })).stdout, origin: 'git:' + gitHead }; }
      finally { const next = gitQueue.shift(); if (next) next(); else gitReaders--; }
    }
  })();
  if (!fresh) assetCache.set(pathname, task);
  const result = await task;
  if (!fresh) { assetHashes[pathname] = hash(result.bytes); assetOrigins[pathname] = result.origin; }
  return result;
}
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (bundled.has(pathname)) { response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] }); response.end(bundled.get(pathname)); return; }
  try { const asset = await nativeAsset(pathname); response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] ?? 'application/octet-stream' }); response.end(asset.bytes); }
  catch (error) { assetFailures.push({ pathname, message: error.message }); response.writeHead(404); response.end('Missing native resource'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const checks = [], errors = [], missing = [], requestFailures = [], screenshots = [], traces = [], geometry = [], alpha = [], viewports = [];
let browser, page, scenario, failure, browserVersion, releaseBarrier;
const generatedIds = preparation.manifest.entries.flatMap(entry => ['restrained', 'stasis'].map(pose => `${entry.id}-${pose}`));
const check = (name, value) => { assert.ok(value, name); checks.push({ scenario, name }); console.log('PASS ' + scenario + ': ' + name); };
const closeTo = (actual, expected, tolerance = .1) => Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
const observe = () => page.evaluate(() => window.__reserveArtQaV5());
async function shot(name, locator) {
  const file = scenario + '-' + name + '.png';
  if (locator) { await locator.scrollIntoViewIfNeeded(); await locator.screenshot({ path: path.join(out, file) }); }
  else await page.screenshot({ path: path.join(out, file), fullPage: false });
  screenshots.push(file);
}
async function open(name, viewport, reduce = false, delayed = false) {
  scenario = name; viewports.push({ scenario, ...viewport, reducedMotion: reduce });
  browser = await chromium.launch({ ...(process.env.RESERVE_QA_CHROMIUM ? { executablePath: process.env.RESERVE_QA_CHROMIUM } : {}), headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion ??= browser.version();
  const context = await browser.newContext({ viewport, hasTouch: viewport.width < 600, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  page = await context.newPage(); page.setDefaultTimeout(40_000);
  page.on('pageerror', error => errors.push({ scenario: name, message: error.message }));
  page.on('response', response => { if (response.status() >= 400) missing.push({ scenario: name, url: response.url(), status: response.status() }); });
  page.on('requestfailed', request => requestFailures.push({ scenario: name, url: request.url(), failure: request.failure()?.errorText }));
  await page.addInitScript(saved => {
    if (!localStorage.getItem('reserve-art-qa-v5')) localStorage.setItem('reserve-art-qa-v5', JSON.stringify(saved));
  }, preparation.save);
  let delayedRequests = 0;
  if (delayed) {
    const barrier = new Promise(resolve => { releaseBarrier = resolve; });
    await page.route('**/game/reserve-v5/poses/colonial-marine-live-capture.png', async route => {
      delayedRequests++; await barrier; await route.continue();
    });
  }
  await page.goto(url + (reduce ? '?reduce' : ''), { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => !!window.__reserveArtQaV5);
  return () => delayedRequests;
}
async function ready() {
  await page.waitForFunction(ids => {
    const state = window.__reserveArtQaV5();
    return ids.every(id => {
      const report = state.canvas[id], dom = document.querySelector(`[data-qa-case="${id}"] [data-reserve-art-v5]`);
      return report?.draw?.origin === 'generated-native-reference' && report.draw.fallback === null && report.pixels.visible > 0
        && dom?.getAttribute('data-reserve-art-src') === report.draw.src && !dom?.hasAttribute('data-reserve-art-fallback');
    }) && Object.keys(state.canvas).length === state.cases.length && Object.values(state.canvas).every(report => report.draw && report.pixels.visible > 0);
  }, generatedIds, { timeout: 90_000 });
  await page.waitForLoadState('networkidle', { timeout: 90_000 });
}
async function close() {
  releaseBarrier?.(); releaseBarrier = null;
  try { if (page && !page.isClosed()) traces.push({ scenario, stage: 'closing', ...(await observe()) }); }
  finally { await browser?.close(); browser = null; page = null; }
}
async function domGeometry() {
  return page.evaluate(() => {
    const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, bottom: r.bottom, right: r.right }; };
    return [...document.querySelectorAll('[data-qa-case]')].map(card => {
      const actor = card.querySelector('[data-reserve-art-v5]'), window = actor.querySelector('[data-reserve-art-window-v5]');
      const style = window && getComputedStyle(window), actorStyle = getComputedStyle(actor);
      return { id: card.dataset.qaCase, attributes: { ...actor.dataset }, outer: rect(actor),
        stage: rect(card.querySelector('[data-qa-dom-stage]')), canvas: rect(card.querySelector('canvas')),
        window: window && rect(window), crop: window?.getAttribute('data-reserve-art-window-v5'),
        backgroundSize: style?.backgroundSize, backgroundPosition: style?.backgroundPosition,
        backgroundRepeat: style?.backgroundRepeat, transform: actorStyle.transform };
    });
  });
}
async function verifyGenerated() {
  const state = await observe(), dom = await domGeometry(); geometry.push({ scenario, tick: state.tick, rows: dom, canvas: state.canvas });
  for (const entry of preparation.manifest.entries) {
    const idle = dom.find(row => row.id === entry.id + '-idle');
    check(`${entry.id}: native idle is present beside both poses`, idle?.attributes.reserveArtSrc === entry.sourceSprites[0]
      && state.canvas[entry.id + '-idle'].pixels.visible > 0);
    for (const pose of ['restrained', 'stasis']) {
      const id = `${entry.id}-${pose}`, expected = entry.poses[pose], row = dom.find(value => value.id === id), report = state.canvas[id];
      const { source, destination, scale } = report.draw, [sx, sy, sw, sh] = expected.rect;
      check(`${id}: production DOM and Canvas select the generated living pose`, row.attributes.reserveArtSrc === expected.src
        && row.attributes.reserveArtSource === 'generated-native-reference' && report.draw.src === expected.src
        && report.draw.origin === 'generated-native-reference' && report.draw.pose === pose && report.draw.fallback === null);
      check(`${id}: review status remains pending`, row.attributes.reserveArtReview === 'human-review-pending'
        && report.draw.artisticStatus === 'human-review-pending');
      check(`${id}: one source cell and its exact crop are selected`, JSON.stringify(source) === JSON.stringify(expected.rect)
        && row.crop === expected.rect.join(':') && sx >= (pose === 'stasis' ? 768 : 0)
        && sx + sw <= (pose === 'stasis' ? 1536 : 768) && sy >= 0 && sy + sh <= 1024);
      check(`${id}: Canvas preserves the source aspect ratio`, closeTo(destination[2] / sw, destination[3] / sh, 1e-8)
        && closeTo(scale, report.body.height / expected.referenceBodyHeight, 1e-8));
      check(`${id}: DOM preserves the same uniform scale`, row.window && closeTo(row.window.width / sw, row.window.height / sh, .0001)
        && closeTo(row.window.width / sw, scale, .0001) && row.backgroundRepeat === 'no-repeat');
      check(`${id}: source margins do not resize the actor footprint`, closeTo(row.outer.width, idle.outer.width)
        && closeTo(row.outer.height, idle.outer.height) && closeTo(report.body.height, 108.75));
      check(`${id}: Canvas anchors the measured foot pivot`, closeTo(destination[0] + expected.pivot[0] * scale, 0, 1e-8)
        && closeTo(destination[1] + expected.pivot[1] * scale, 0, 1e-8));
      check(`${id}: DOM anchors the same measured foot pivot`, closeTo(row.window.x + expected.pivot[0] * scale, row.outer.x + row.outer.width / 2)
        && closeTo(row.window.y + expected.pivot[1] * scale, row.outer.bottom)
        && closeTo(row.outer.bottom - row.stage.y, report.body.y + report.body.height));
      check(`${id}: real Canvas pixels are visible and safely framed`, report.pixels.visible > 30 && report.pixels.bounds
        && report.pixels.borderMaxAlpha < 8 && report.pixels.corners.every(value => value === 0));
      check(`${id}: PNG dimensions match the manifest`, state.loaded[expected.src]?.width === expected.sourceWidth
        && state.loaded[expected.src]?.height === expected.sourceHeight);
    }
  }
  check('All requested sprites load without image errors', state.imageErrors.length === 0);
}
async function inspectSourceAlpha() {
  // Inspect bytes decoded by Chromium, without editing/re-encoding the art.
  const measured = await page.evaluate(async entries => {
    const canvas = document.createElement('canvas'), context = canvas.getContext('2d', { willReadFrequently: true }), rows = [];
    for (const entry of entries) {
      const image = new Image(); image.src = entry.poses.restrained.src; await image.decode();
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight; context.drawImage(image, 0, 0);
      const bytes = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const cells = [0, 1].map(cell => ({ cell, visible: 0, faint: 0, transparent: 0, edgeMaxAlpha: 0,
        bounds: [canvas.width, canvas.height, -1, -1] }));
      for (let i = 0; i < bytes.length; i += 4) {
        const index = i / 4, x = index % canvas.width, y = Math.floor(index / canvas.width), a = bytes[i + 3];
        const cell = cells[x < canvas.width / 2 ? 0 : 1], localX = x % (canvas.width / 2);
        if (a >= 8) { cell.visible++; cell.bounds[0] = Math.min(cell.bounds[0], x); cell.bounds[1] = Math.min(cell.bounds[1], y);
          cell.bounds[2] = Math.max(cell.bounds[2], x); cell.bounds[3] = Math.max(cell.bounds[3], y); }
        else if (a) cell.faint++; else cell.transparent++;
        if (localX === 0 || localX === canvas.width / 2 - 1 || y === 0 || y === canvas.height - 1) cell.edgeMaxAlpha = Math.max(cell.edgeMaxAlpha, a);
      }
      rows.push({ id: entry.id, src: image.src, width: canvas.width, height: canvas.height, cells });
    }
    canvas.width = canvas.height = 1; return rows;
  }, preparation.manifest.entries);
  alpha.push(...measured.map(row => ({ scenario, ...row })));
  for (const row of measured) {
    check(`${row.id}: both original PNG cells contain visible pixels and real transparency`, row.width === 1536 && row.height === 1024
      && row.cells.every(cell => cell.visible > 1000 && cell.transparent > 1000 && cell.edgeMaxAlpha < 8));
    const entry = preparation.manifest.entries.find(value => value.id === row.id);
    for (const [index, pose] of ['restrained', 'stasis'].entries()) {
      const [x0, y0, x1, y1] = row.cells[index].bounds, [x, y, w, h] = entry.poses[pose].rect;
      check(`${row.id}-${pose}: the crop includes all visible cell pixels`, x0 >= x && y0 >= y && x1 < x + w && y1 < y + h);
    }
  }
}
async function verifyMotion() {
  const before = await observe();
  check('Preview begins at tick 0 with native motion enabled', before.tick === 0 && !before.reducedMotion);
  await page.locator('[data-qa-advance]').click();
  await page.waitForFunction(() => window.__reserveArtQaV5().canvas['rts-walk-right']?.tick === 10);
  const after = await observe();
  for (const side of ['left', 'right']) {
    const id = `rts-walk-${side}`, a = before.canvas[id], b = after.canvas[id];
    check(`RTS W3-U01 ${side}: tick 0 to 10 advances actual native pixels`, a.draw.src !== b.draw.src
      && a.pixels.digest !== b.pixels.digest && b.pixels.visible > 0 && b.draw.animated);
    check(`RTS W3-U01 ${side}: actual directional frames need no mirroring`, b.draw.clipId === `war:W3-U01:${side}:walk` && b.draw.flipX === 1);
  }
  check('RTS left and right use different authored images', after.canvas['rts-walk-left'].draw.src !== after.canvas['rts-walk-right'].draw.src);
  await shot('native-motion-tick10', page.locator('[data-qa-family="native-motion"]'));
  await page.locator('[data-qa-pause]').check();
  await page.waitForTimeout(180);
  const held = await observe();
  check('Preview pause keeps its clock and rendered motion unchanged', held.paused && held.tick === 10
    && held.canvas['rts-walk-right'].pixels.digest === after.canvas['rts-walk-right'].pixels.digest
    && await page.locator('[data-qa-advance]').isDisabled());
  await page.locator('[data-qa-pause]').uncheck();
  await page.locator('[data-qa-reduce]').check();
  await page.locator('[data-qa-advance]').click();
  await page.waitForFunction(() => window.__reserveArtQaV5().canvas['rts-walk-right']?.tick === 20);
  const reduced = await observe();
  await page.locator('[data-qa-advance]').click();
  await page.waitForFunction(() => window.__reserveArtQaV5().canvas['rts-walk-right']?.tick === 30);
  const reducedLater = await observe();
  for (const id of ['rts-walk-left', 'rts-walk-right', 'youth-walk']) check(`${id}: reduced motion holds real pixels across ticks`,
    !reduced.canvas[id].draw.animated && !reducedLater.canvas[id].draw.animated
    && reduced.canvas[id].pixels.digest === reducedLater.canvas[id].pixels.digest);
  await page.locator('[data-qa-direction]').selectOption('nw');
  await page.waitForFunction(() => window.__reserveArtQaV5().canvas['youth-walk']?.draw?.clipId.startsWith('homeworld-v74:nw:'));
  const directed = await observe();
  check('V74 uses the requested native northwest direction', directed.canvas['youth-walk'].draw.flipX === 1
    && directed.canvas['youth-walk'].pixels.digest !== reducedLater.canvas['youth-walk'].pixels.digest);
  await page.locator('[data-qa-direction]').selectOption('s');
  await page.waitForFunction(() => window.__reserveArtQaV5().canvas['youth-walk']?.draw?.clipId.startsWith('homeworld-v74:s:'));
  const south = await observe();
  check('V74 direction changes retain the same grounded footprint', closeTo(directed.canvas['youth-walk'].body.height, south.canvas['youth-walk'].body.height)
    && directed.canvas['youth-walk'].pixels.digest !== south.canvas['youth-walk'].pixels.digest);
  const dom = await domGeometry();
  for (const [side, flip] of [['left', 1], ['right', -1]]) {
    const id = `badlands-${side}`, row = dom.find(item => item.id === id), report = south.canvas[id];
    check(`Badlands ${side}: native left-facing art respects logical facing in both renderers`,
      row.attributes.reserveArtNativeFacing === '-1' && row.attributes.reserveArtFlip === String(flip)
      && report.draw.flipX === flip && report.pixels.visible > 0 && row.transform.startsWith(`matrix(${flip},`));
  }
  traces.push({ scenario, stage: 'native-motion', before, after, reduced, reducedLater, directed, south });
}
async function portraitGeometry() {
  return page.locator('[data-reserve-intake-capture] [data-reserve-art-v5]').evaluate(node => {
    const box = node.getBoundingClientRect(), parent = node.closest('[data-reserve-intake-capture]').getBoundingClientRect(), style = getComputedStyle(node);
    return { tag: node.tagName.toLowerCase(), src: node.dataset.reserveArtSrc, origin: node.dataset.reserveArtSource,
      viewBox: node.getAttribute('viewBox'), preserveAspectRatio: node.getAttribute('preserveAspectRatio'), overflow: style.overflow,
      width: box.width, height: box.height, left: box.left, right: box.right, parentLeft: parent.left, parentRight: parent.right,
      imageCount: node.querySelectorAll('image').length, images: [...node.querySelectorAll('image')].map(image => image.getAttribute('href')) };
  });
}
async function verifyIntake(admit) {
  await page.locator('[data-qa-intake]').click();
  const button = page.locator('[data-reserve-intake-admit]'); await button.waitFor({ state: 'visible' });
  const expected = preparation.manifest.entries.find(entry => entry.id === 'colonial-marine').poses.stasis;
  await page.waitForFunction(src => document.querySelector('[data-reserve-intake-capture] [data-reserve-art-v5]')?.getAttribute('data-reserve-art-src') === src, expected.src);
  const portrait = await portraitGeometry(), before = await observe(); geometry.push({ scenario, intakePortrait: portrait });
  check('Real IntakePanel shows the actual pending capture', before.view.intake.pending.captureId === preparation.expected.captureId
    && await button.getAttribute('data-reserve-intake-admit') === preparation.expected.captureId && await button.isEnabled());
  check('Intake portrait clips exactly one generated stasis cell', portrait.tag === 'svg' && portrait.viewBox === expected.rect.join(' ')
    && portrait.preserveAspectRatio === 'xMidYMid meet' && portrait.overflow === 'hidden'
    && portrait.imageCount === 1 && portrait.images[0] === expected.src && portrait.origin === 'generated-native-reference');
  check('Intake portrait preserves its aspect ratio inside the card', closeTo(portrait.width / portrait.height, expected.rect[2] / expected.rect[3], .005)
    && portrait.left >= portrait.parentLeft - 1 && portrait.right <= portrait.parentRight + 1);
  await shot('intake-pending', page.locator('[data-qa-intake-section]'));
  if (!admit) { traces.push({ scenario, stage: 'intake-pending', ...before }); return; }
  await button.click();
  await page.waitForFunction(() => !window.__reserveArtQaV5().view.intake.pending);
  const accepted = await observe(), id = preparation.expected.captureId;
  check('Actual admission dispatches and durably writes one canonical command', accepted.commands.length === 1
    && accepted.commands[0].command.type === 'admit-capture' && accepted.commands[0].command.captureId === id && accepted.commands[0].persisted);
  check('Source receipt is consumed and the same individual enters stasis exactly once', accepted.view.state.captives.length === preparation.expected.captiveCount + 1
    && accepted.view.state.captives.filter(captive => captive.id === id && captive.status === 'stasis' && captive.provenance.kind === 'field-capture').length === 1
    && accepted.save.reserveCaptureIntakeV2.pending.length === 0);
  check('The real parser accepts the admitted save', accepted.parser.loaded && accepted.parser.source === 'primary');
  await shot('intake-admitted', page.locator('[data-qa-intake-section]'));
  traces.push({ scenario, stage: 'intake-admitted', before, accepted });
  await page.reload({ waitUntil: 'networkidle', timeout: 90_000 }); await ready();
  const restored = await observe();
  check('Reload preserves one admission without a duplicate or a new command', restored.parser.loaded && restored.parser.source === 'primary'
    && !restored.view.intake.pending && restored.view.state.captives.filter(captive => captive.id === id).length === 1
    && restored.view.state.captives.length === accepted.view.state.captives.length && restored.commands.length === 0);
  await page.locator('[data-qa-intake]').click();
  await shot('intake-reloaded', page.locator('[data-qa-intake-section]'));
  traces.push({ scenario, stage: 'intake-reloaded', ...restored });
}
async function verifyEndgame(inspectAlpha = false) {
  await page.locator('[data-qa-endgame]').click();
  await page.locator('[data-qa-endgame-section]').waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const state = window.__reserveArtQaV5();
    return state.endgame.length === 6 && state.endgame.every(item => {
      const actor = document.querySelector(`[data-qa-endgame-case="${item.id}"] [data-reserve-art-v5]`);
      return state.loaded[item.art.src]?.width > 0 && actor?.dataset.reserveArtSrc === item.art.src
        && !!actor.querySelector('[data-reserve-art-window-v5]');
    }) && state.loaded[state.legacyEndgame.art.src]?.width > 0;
  });
  const measured = await page.evaluate(() => [...document.querySelectorAll('[data-qa-endgame-case]')].map(card => {
    const stage = card.querySelector('[data-earth-duel-v208] > svg'), target = card.querySelector('[data-earth-duel-native-target]');
    const actor = target?.querySelector('[data-reserve-art-v5]'), sprite = actor?.querySelector('[data-reserve-art-window-v5]');
    const style = sprite && getComputedStyle(sprite), actorStyle = actor && getComputedStyle(actor);
    const actorMatrix = actorStyle && new DOMMatrixReadOnly(actorStyle.transform), targetMatrix = target?.getScreenCTM();
    const stageMatrix = stage.getScreenCTM(), box = stage.getBoundingClientRect(), spriteBox = sprite?.getBoundingClientRect();
    const foreign = target?.querySelector('foreignObject');
    const backgroundUrl = style?.backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
    return { id: card.dataset.qaEndgameCase, tag: target?.tagName.toLowerCase(), src: target?.getAttribute('data-earth-duel-native-target'),
      origin: target?.getAttribute('data-earth-duel-art-origin'), review: target?.getAttribute('data-earth-duel-art-review'),
      renderer: target?.getAttribute('data-earth-duel-fauna-renderer'), identity: target?.getAttribute('data-earth-duel-fauna-v7'),
      fit: Number(target?.getAttribute('data-earth-duel-fauna-fit')), pose: target?.getAttribute('data-earth-duel-fauna-pose'),
      foot: target?.getAttribute('data-earth-duel-fauna-foot'), actor: actor && { ...actor.dataset },
      crop: sprite?.getAttribute('data-reserve-art-window-v5'), windowCount: actor?.querySelectorAll('[data-reserve-art-window-v5]').length,
      backgroundSrc: backgroundUrl && new URL(backgroundUrl, location.href).pathname,
      backgroundSize: style?.backgroundSize.split(' ').map(parseFloat), backgroundPosition: style?.backgroundPosition.split(' ').map(parseFloat),
      backgroundRepeat: style?.backgroundRepeat, foreignOverflow: foreign && getComputedStyle(foreign).overflow,
      sprite: spriteBox && { x: spriteBox.x, y: spriteBox.y, right: spriteBox.right, bottom: spriteBox.bottom, width: spriteBox.width, height: spriteBox.height },
      matrix: actorMatrix && { a: actorMatrix.a, b: actorMatrix.b, c: actorMatrix.c, d: actorMatrix.d },
      anchor: targetMatrix && { x: targetMatrix.e, y: targetMatrix.f },
      stage: { x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height,
        a: stageMatrix.a, d: stageMatrix.d, e: stageMatrix.e, f: stageMatrix.f },
    };
  }));
  geometry.push({ scenario, endgame: measured });
  const state = await observe();
  for (const entry of endgameManifest.entries) {
    const row = measured.find(item => item.id === entry.id), motion = endgameMotionManifest.entries.find(item => item.id === entry.id);
    check(`${entry.id}: prepared EarthDuelScene loads its exact original through the shared renderer`,
      row?.tag === 'g' && row.src === entry.src && row.renderer === 'ReserveHuntActorArtV5' && row.identity === entry.id
      && row.actor?.reserveArtSrc === entry.src && row.backgroundSrc === entry.src
      && state.loaded[entry.src]?.width === entry.sourceWidth && state.loaded[entry.src]?.height === entry.sourceHeight);
    check(`${entry.id}: shared Endgame renderer selects the exact native rectangle`, row.crop === entry.rect.join(':')
      && row.windowCount === 1 && row.pose === 'idle' && row.actor.reserveArtV5 === 'idle' && row.backgroundRepeat === 'no-repeat');
    const localScale = row.fit * Math.min(232 / entry.rect[2], 128 / entry.rect[3]), expectedScale = row.stage.a * localScale;
    check(`${entry.id}: shared Endgame renderer preserves its uniform fit and crop`, row.fit > 0 && row.fit <= 1
      && row.sprite?.width > 0 && row.sprite.height > 0 && closeTo(row.stage.a, row.stage.d, 1e-8)
      && closeTo(row.sprite.width / entry.rect[2], expectedScale, .0001) && closeTo(row.sprite.height / entry.rect[3], expectedScale, .0001)
      && closeTo(row.backgroundSize[0] / entry.sourceWidth, localScale, .0001) && closeTo(row.backgroundSize[1] / entry.sourceHeight, localScale, .0001)
      && closeTo(row.backgroundPosition[0], -entry.rect[0] * localScale, .01) && closeTo(row.backgroundPosition[1], -entry.rect[1] * localScale, .01));
    check(`${entry.id}: the native target faces the hunter without vertical mirroring`,
      Number(row.actor.reserveArtFlip) === -entry.nativeFacing && row.matrix?.a === -entry.nativeFacing && row.matrix.d === 1
      && row.matrix.b === 0 && row.matrix.c === 0);
    const screenPivotX = row.matrix.a < 0 ? row.sprite.right - motion.sourcePivot[0] * expectedScale
      : row.sprite.x + motion.sourcePivot[0] * expectedScale;
    check(`${entry.id}: the measured native foot remains anchored at the duel ground`, row.foot === '420:150'
      && closeTo(row.anchor.x, row.stage.e + 420 * row.stage.a, .01) && closeTo(row.anchor.y, row.stage.f + 150 * row.stage.d, .01)
      && closeTo(screenPivotX, row.anchor.x) && closeTo(row.sprite.y + motion.sourcePivot[1] * expectedScale, row.anchor.y));
    check(`${entry.id}: the complete native crop remains inside the duel frame`, row.foreignOverflow === 'visible'
      && row.sprite.x >= row.stage.x - 1 && row.sprite.right <= row.stage.right + 1
      && row.sprite.y >= row.stage.y - 1 && row.sprite.bottom <= row.stage.bottom + 1);
    check(`${entry.id}: original-generation provenance and pending review stay explicit`, row.origin === 'generated-original' && row.review === 'human-review-pending');
  }
  // A real source still using the historic sheet renderer retains every old
  // SVG clipping/scale assertion. The six migrated originals are measured
  // above in the DOM that the production component actually displays.
  const legacy = await page.locator('[data-qa-endgame-legacy]').evaluate(card => {
    const target = card.querySelector('[data-earth-duel-native-target]'), image = target?.querySelector('image');
    const matrix = image?.getScreenCTM(), stage = card.querySelector('[data-earth-duel-v208] > svg').getScreenCTM();
    const box = target?.getBoundingClientRect();
    return { id: card.dataset.qaEndgameLegacy, tag: target?.tagName.toLowerCase(), src: target?.getAttribute('data-earth-duel-native-target'),
      viewBox: target?.getAttribute('viewBox'), overflow: target && getComputedStyle(target).overflow,
      width: Number(target?.getAttribute('width')), height: Number(target?.getAttribute('height')),
      preserveAspectRatio: target?.getAttribute('preserveAspectRatio'), imageCount: target?.querySelectorAll('image').length,
      imageSrc: image?.getAttribute('href'), imageWidth: Number(image?.getAttribute('width')), imageHeight: Number(image?.getAttribute('height')),
      imagePreserveAspectRatio: image?.getAttribute('preserveAspectRatio'),
      matrix: matrix && { a: matrix.a, b: matrix.b, c: matrix.c, d: matrix.d, e: matrix.e, f: matrix.f }, stageScale: stage.a,
      viewport: box && { x: box.x, y: box.y, width: box.width, height: box.height } };
  });
  geometry.push({ scenario, legacyEndgame: legacy });
  const legacyArt = state.legacyEndgame.art, legacyScale = legacy.stageScale * Math.min(232 / 256, 128 / 192);
  check('reef-stalker: historical Endgame still decodes its exact native sheet', legacy.id === 'reef-stalker' && legacy.tag === 'svg'
    && legacy.src === legacyArt.src && legacy.imageSrc === legacyArt.src && state.loaded[legacyArt.src]?.width === 1536
    && state.loaded[legacyArt.src]?.height === 192);
  check('reef-stalker: historical SVG clips one native cell without exposing adjacent frames', legacy.viewBox === '0 0 256 192'
    && legacy.overflow === 'hidden' && legacy.imageCount === 1 && legacy.imageWidth === 1536 && legacy.imageHeight === 192);
  check('reef-stalker: historical SVG retains its viewport, uniform scale and upright orientation', legacy.width === 232 && legacy.height === 128
    && legacy.preserveAspectRatio === 'xMidYMax meet' && legacy.imagePreserveAspectRatio === 'xMidYMid meet'
    && closeTo(legacy.matrix?.a, legacyScale, 1e-8) && closeTo(legacy.matrix?.d, legacyScale, 1e-8)
    && closeTo(legacy.matrix?.b, 0, 1e-8) && closeTo(legacy.matrix?.c, 0, 1e-8));
  // Compare actual rendered pixels with the background of this prepared scene.
  // Merely seeing viewBox + overflow:hidden did not detect the historical
  // bleed: preserveAspectRatio='meet' also admits viewport side margins.
  const legacyTarget = page.locator('[data-qa-endgame-legacy] [data-earth-duel-native-target]');
  await legacyTarget.scrollIntoViewIfNeeded();
  const pixelGeometry = await legacyTarget.evaluate(target => {
    const matrix = target.querySelector('image').getScreenCTM(), box = target.getBoundingClientRect();
    return { x: box.x, y: box.y, left: matrix.e, top: matrix.f, right: matrix.e + 256 * matrix.a, bottom: matrix.f + 192 * matrix.d };
  });
  async function legacyPixels(name) {
    const filename = scenario + '-' + name + '.png';
    const bytes = await legacyTarget.screenshot({ path: path.join(out, filename) }); screenshots.push(filename);
    return sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  }
  const rendered = await legacyPixels('legacy-sheet-clipped');
  const legacyImage = legacyTarget.locator('image');
  const savedVisibility = await legacyImage.evaluate(image => { const value = image.style.visibility; image.style.visibility = 'hidden'; return value; });
  let background;
  try { background = await legacyPixels('legacy-sheet-background'); }
  finally { await legacyImage.evaluate((image, visibility) => { image.style.visibility = visibility; }, savedVisibility); }
  const compareLegacy = actual => {
    assert.equal(actual.info.width, background.info.width); assert.equal(actual.info.height, background.info.height);
    let outsideChanged = 0, insideChanged = 0, outsideSamples = 0;
    for (let y = 0; y < actual.info.height; y++) for (let x = 0; x < actual.info.width; x++) {
      // Playwright encloses fractional CSS bounds in whole screenshot pixels.
      // A one-pixel border excludes antialiasing at the exact source-cell edge.
      const screenX = Math.floor(pixelGeometry.x) + x + .5, screenY = Math.floor(pixelGeometry.y) + y + .5;
      const outside = screenX < pixelGeometry.left - 1 || screenX > pixelGeometry.right + 1
        || screenY < pixelGeometry.top - 1 || screenY > pixelGeometry.bottom + 1;
      const offset = (y * actual.info.width + x) * 4;
      const changed = [0, 1, 2, 3].some(channel => Math.abs(actual.data[offset + channel] - background.data[offset + channel]) > 8);
      if (outside) { outsideSamples++; if (changed) outsideChanged++; }
      else if (changed) insideChanged++;
    }
    return { outsideChanged, insideChanged, outsideSamples };
  };
  const clipped = compareLegacy(rendered);
  alpha.push({ scenario, family: 'legacy-endgame-cell-clip', geometry: pixelGeometry, ...clipped });
  check('reef-stalker: rendered pixels remain within the source cell and preserve the visible animal',
    clipped.outsideSamples > 100 && clipped.outsideChanged === 0 && clipped.insideChanged > 100);
  // Remove only the presentation clip in this prepared, noninteractive scene
  // to prove that the pixel check sees the original neighbouring-cell defect.
  const clipGroup = legacyTarget.locator('g[clip-path]').first(), savedClip = await clipGroup.getAttribute('clip-path');
  let unmasked;
  try {
    await clipGroup.evaluate(group => group.setAttribute('clip-path', 'none'));
    unmasked = compareLegacy(await legacyPixels('legacy-sheet-unclipped-control'));
  } finally { await clipGroup.evaluate((group, clip) => group.setAttribute('clip-path', clip), savedClip); }
  alpha.push({ scenario, family: 'legacy-endgame-unclipped-control', ...unmasked });
  check('reef-stalker: the pixel check detects neighbouring art when the source clip is removed', unmasked.outsideChanged > 0);
  check('Prepared Endgame scenes fit the viewport', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  if (inspectAlpha) {
    const pixels = await page.evaluate(async entries => {
      const canvas = document.createElement('canvas'), context = canvas.getContext('2d', { willReadFrequently: true }), rows = [];
      for (const entry of entries) {
        const image = new Image(); image.src = entry.src; await image.decode();
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight; context.drawImage(image, 0, 0);
        const bytes = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let visible = 0, transparent = 0, faint = 0, edgeMaxAlpha = 0;
        const bounds = [canvas.width, canvas.height, -1, -1];
        for (let i = 0; i < bytes.length; i += 4) {
          const index = i / 4, x = index % canvas.width, y = Math.floor(index / canvas.width), a = bytes[i + 3];
          if (a >= 8) { visible++; bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y); bounds[2] = Math.max(bounds[2], x); bounds[3] = Math.max(bounds[3], y); }
          else if (a) faint++; else transparent++;
          if (x === 0 || y === 0 || x === canvas.width - 1 || y === canvas.height - 1) edgeMaxAlpha = Math.max(edgeMaxAlpha, a);
        }
        rows.push({ id: entry.id, src: entry.src, width: canvas.width, height: canvas.height, visible, transparent, faint, edgeMaxAlpha, bounds,
          corners: [3, (canvas.width - 1) * 4 + 3, (canvas.height - 1) * canvas.width * 4 + 3, bytes.length - 1].map(index => bytes[index]) });
      }
      canvas.width = canvas.height = 1; return rows;
    }, endgameManifest.entries);
    alpha.push(...pixels.map(row => ({ scenario, family: 'endgame-original', ...row })));
    for (const row of pixels) {
      const entry = endgameManifest.entries.find(item => item.id === row.id), [x, y, w, h] = entry.rect, [x0, y0, x1, y1] = row.bounds;
      check(`${row.id}: decoded Endgame pixels have true transparency`, row.visible > 1000 && row.transparent > 1000 && row.corners.every(a => a < 8));
      check(`${row.id}: native crop retains all visible PNG pixels`, x0 >= x && y0 >= y && x1 < x + w && y1 < y + h);
    }
  }
  await shot('endgame-prepared-grid', page.locator('[data-qa-endgame-section]'));
  if (scenario === 'mobile') for (const id of ['dune-burrower', 'spore-bearer']) await shot('endgame-' + id, page.locator(`[data-qa-endgame-case="${id}"]`));
  traces.push({ scenario, stage: 'prepared-endgame-art-only', endgame: state.endgame, geometry: measured });
}
try {
  const delayedRequests = await open('desktop', { width: 1440, height: 900 }, false, true);
  await page.waitForFunction(() => {
    const report = window.__reserveArtQaV5().canvas['colonial-marine-restrained'];
    const dom = document.querySelector('[data-qa-case="colonial-marine-restrained"] [data-reserve-art-v5]');
    return report?.draw?.frameIndex === 4 && report.draw.clipId === 'native-source-fallback' && report.pixels.visible > 0
      && dom?.getAttribute('data-reserve-art-frame') === '4' && dom?.getAttribute('data-reserve-art-fallback') === 'living-native-hurt';
  }, null, { timeout: 90_000 });
  const fallback = await observe();
  check('A real generated PNG request is held behind the route barrier', delayedRequests() > 0
    && !fallback.loaded['/game/reserve-v5/poses/colonial-marine-live-capture.png']);
  for (const pose of ['restrained', 'stasis']) {
    const report = fallback.canvas['colonial-marine-' + pose];
    check(`Delayed Marine ${pose}: living source frame 4 is actually drawn`, report.draw?.frameIndex === 4
      && report.draw?.src === preparation.manifest.entries[0].sourceSprites[0] && report.draw?.origin === 'native'
      && report.pixels.visible > 0 && report.draw.source[0] === 1024);
  }
  await shot('marine-loading-fallback', page.locator('[data-qa-family="colonial-marine"]'));
  traces.push({ scenario, stage: 'real-image-route-barrier', delayedRequests: delayedRequests(), ...fallback });
  releaseBarrier(); releaseBarrier = null;
  await ready(); await verifyGenerated(); await inspectSourceAlpha();
  for (const entry of preparation.manifest.entries) await shot(entry.id, page.locator(`[data-qa-family="${entry.id}"]`));
  await verifyMotion(); await verifyIntake(true); await verifyEndgame(true); await close();

  await open('mobile', { width: 390, height: 844 }, true); await ready(); await verifyGenerated();
  check('Mobile gallery fits its viewport without horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const mobile = await observe();
  check('Mobile reduced-motion preference is forwarded to native renderers', mobile.reducedMotion
    && ['rts-walk-left', 'rts-walk-right', 'youth-walk'].every(id => !mobile.canvas[id].draw.animated));
  for (const id of ['colonial-marine-stasis', 'hell-hound-stalker-restrained', 'xeno-drone-stasis']) await shot(id, page.locator(`[data-qa-case="${id}"]`));
  await verifyIntake(false);
  check('Mobile intake fits its viewport without horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await verifyEndgame(false);
  await close();
  scenario = 'resources';
  for (const entry of preparation.manifest.entries) {
    check(`${entry.id}: delivered PNG SHA256 matches the generation manifest`, assetHashes[entry.poses.restrained.src] === entry.spriteSha256);
    check(`${entry.id}: native reference SHA256 matches the manifest`, assetHashes[entry.sourceSprites[0]] === entry.sourceSha256);
  }
  for (const entry of endgameManifest.entries) check(`${entry.id}: delivered Endgame PNG SHA256 matches its manifest`, assetHashes[entry.src] === entry.sha256);
  check('No browser exceptions, missing resources or failed image requests', errors.length === 0 && missing.length === 0
    && requestFailures.length === 0 && assetFailures.length === 0);
  check('Git fallback uses at most three concurrent readers', peakGitReaders <= 3);
} catch (error) {
  failure = { scenario, message: String(error), stack: error.stack };
  if (page && !page.isClosed()) {
    await shot('failure').catch(() => {});
    traces.push({ scenario, stage: 'failure', state: await observe().catch(() => null) });
  }
} finally {
  await close().catch(error => { failure ??= { scenario, message: String(error) }; });
  await new Promise(resolve => server.close(resolve));
  for (const [name, expected] of Object.entries(sourceHashes)) {
    const actual = await fs.readFile(path.join(root, name)).then(hash).catch(() => null);
    if (actual !== expected) changedSources.push({ name, expected, actual });
  }
  for (const [name, expected] of Object.entries(assetHashes)) {
    const actual = await nativeAsset(name, true).then(asset => hash(asset.bytes)).catch(() => null);
    if (actual !== expected) changedAssets.push({ name, expected, actual });
  }
  if (changedSources.length || changedAssets.length) failure ??= { scenario: 'resource-stability', message: 'Sources or delivered image bytes changed during the recipe.' };
  const report = { version: 5, status: failure ? 'failed' : 'passed', startedAt, finishedAt: new Date().toISOString(), gitHead, worktreeStatus,
    scope: 'Production ReserveHuntActorArtV5, drawReserveHuntArtV5, native resolver, real IntakePanel and canonical admission writer/parser. Deterministic preview clock; source capture is replayed by the native engine in a separate Node process. Six direct EarthDuelSceneV208 mounts check prepared Endgame art only.',
    exclusions: ['No full GameClient navigation', 'No browser capture-to-extraction journey', 'No artistic or franchise 1:1 certification', 'Preview pause is not a game-wide pause test', 'Prepared Endgame scenes have no played encounter or capture outcome'],
    artisticStatus: 'generated-needs-human-review', riverGhostCanonReview: 'open',
    alphaThreshold: 8, alphaThresholdNote: 'Visible bounds use alpha >= 8; faint alpha 1–7 is recorded separately, never silently described as zero.',
    viewports, browserVersion, checks, screenshots, geometry, alpha, errors, missing, requestFailures,
    sourceHashes, bundleHashes, assetHashes, assetOrigins, peakGitReaders, assetFailures, changedSources, changedAssets, failure };
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await fs.writeFile(path.join(out, 'played-traces.json'), JSON.stringify({ preparation, browser: traces }, null, 2) + '\n');
  console.log(`${report.status.toUpperCase()}: ${checks.length} checks; ${out}`);
  if (failure) { console.error(failure.message); process.exitCode = 1; }
}
