/** Targeted candidate 6 receipts: real inputs, prepared reader, public pause only. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildArchiveDlcFiles } from '../../../../scripts/prepare-archive-dlc-runtime.mjs';

const require = createRequire(import.meta.url), { chromium } = require('playwright-core');
const scriptPath = fileURLToPath(import.meta.url), here = dirname(scriptPath);
const repo = resolve(here, '../../../..'), packRoot = resolve(here, '../../v0.4.0');
const output = resolve(process.argv[2] || resolve(here, 'browser-visible-effects-01'));
const expectedHtmlSha256 = process.env.PREDATOR_EXPECTED_HTML_SHA256
  || 'e4bd7c3f54228977a957ce0c2fe7c8817f4325661300ab2fc01b0514ad086908';
const digest = value => createHash('sha256').update(value).digest('hex');
const packSources = ['JOUER_PREDATOR_1987.html', 'ASSET_BUILD.json', 'src/art-manifest.json',
  'src/art-runtime.mjs', 'src/art-sequences.json', 'src/browser-engine.js', 'src/game-data.json',
  'src/progress.mjs', 'src/styles.css', 'src/template.html', 'scripts/build.mjs'];
const sourceFiles = [...packSources.map(path => ['pack/' + path, resolve(packRoot, path)]),
  ['archive-preparer', resolve(repo, 'scripts/prepare-archive-dlc-runtime.mjs')],
  ['archive-catalogue', resolve(repo, 'app/game/data/archiveDlcCatalogue.json')],
  ['verification-script', scriptPath]];
const sourceHashes = async () => Object.fromEntries(await Promise.all(sourceFiles.map(async ([name, path]) =>
  [name, digest(await readFile(path))])));
const sourcesBefore = await sourceHashes();
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
assert.equal(build.delivery, 'relative-images');
assert.equal(build.htmlSha256, expectedHtmlSha256, 'Use the final candidate build authorized for this targeted review.');
assert.equal(digest(await readFile(resolve(packRoot, build.entry))), expectedHtmlSha256);
assert.ok(!existsSync(output), 'Preserve every earlier receipt; choose a fresh output directory.');
await mkdir(output, { recursive: true });
const catalogue = JSON.parse(await readFile(resolve(repo, 'app/game/data/archiveDlcCatalogue.json'), 'utf8'));
const pack = catalogue.find(value => value.id === 'predator-1987');
assert.ok(pack);

const checks = [], captures = [], states = [], geometry = [], pauseReceipts = [], errors = [], httpFailures = [];
let server, browser, page, frame, installedRoot, failure;
const snapshot = () => frame.evaluate(() => window.Predator1987ReadOnly.snapshot());
const hostState = () => frame.evaluate(() => ({ ready: window.YautjaArchiveHost.ready,
  paused: window.YautjaArchiveHost.paused, time: window.YautjaArchiveHost.now(),
  errorReason: window.YautjaArchiveHost.errorReason }));
async function check(label, run) { await run(); checks.push(label); console.log('PASS ' + label); }
async function resume() {
  await frame.evaluate(() => window.YautjaArchiveHost.setPaused(false));
  assert.equal((await hostState()).paused, false);
}
async function openChapter(id) {
  await resume();
  await page.keyboard.press('Escape');
  await frame.locator('[data-campaign="' + (id.startsWith('H') ? 'human' : 'predator') + '"]').click();
  await frame.locator('.chapterPick').filter({ hasText: id + ' ·' }).click();
  await frame.waitForFunction(id => window.Predator1987ReadOnly.snapshot().chapterId === id, id);
}
async function moveTo(x) {
  const before = await snapshot(), forward = before.x < x;
  if (Math.abs(before.x - x) < 6) return;
  const key = forward ? 'd' : 'q';
  await page.keyboard.down(key);
  try {
    await frame.waitForFunction(({ x, forward }) => {
      const state = window.Predator1987ReadOnly.snapshot();
      return forward ? state.x >= x : state.x <= x;
    }, { x, forward }, { timeout: 20000 });
  } finally { await page.keyboard.up(key); }
  await page.waitForTimeout(100);
}
async function freezeWhenDrawn({ id, chapterId, stepIndex, count = 1, thermalOff = false }) {
  // The only write in the predicate is the documented host pause operation.
  // Polling is armed before the real key action, so a .4s impact is frozen in
  // its first observed rendered frame rather than after a screenshot roundtrip.
  const handle = await frame.waitForFunction(({ id, chapterId, stepIndex, count, thermalOff }) => {
    const state = window.Predator1987ReadOnly.snapshot();
    if (state.chapterId !== chapterId || (stepIndex !== undefined && state.stepIndex !== stepIndex)
      || (thermalOff && state.thermal)
      || state.drawnSprites.filter(sprite => sprite.id === id).length < count) return false;
    window.YautjaArchiveHost.setPaused(true);
    return true;
  }, { id, chapterId, stepIndex, count, thermalOff }, { polling: 'raf', timeout: 12000 });
  await handle.dispose();
  assert.equal((await hostState()).paused, true);
}
function spriteBox(sprite) {
  return { left: sprite.x - sprite.width / 2, top: sprite.y - sprite.height,
    right: sprite.x + sprite.width / 2, bottom: sprite.y };
}
function overlap(a, b) {
  return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
    * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
}
async function visibleSprite(sprite, label) {
  assert.ok(sprite, label + ': sprite is present in the rendered frame');
  const size = await frame.locator('canvas').evaluate(canvas => ({ width: canvas.width, height: canvas.height }));
  const box = spriteBox(sprite);
  assert.ok(sprite.width > 0 && sprite.height > 0, label + ': nonempty rendered bounds');
  assert.ok(box.left >= 0 && box.top >= 0 && box.right <= size.width && box.bottom <= size.height,
    label + ': the entire inspected sprite must lie inside the canvas');
  geometry.push({ label, id: sprite.id, box, canvas: size });
  return box;
}
async function captureFull(name) {
  const filename = name + '.png';
  await page.screenshot({ path: resolve(output, filename), scale: 'css' });
  captures.push({ file: filename, type: 'full-page', screenshotScale: 'css' });
  states.push({ capture: filename, host: await hostState(), ...await snapshot() });
}
async function captureDetails(name, sprites, { native = true, enlarged = true } = {}) {
  assert.equal((await hostState()).paused, true, 'Keep the genuine rendered effect frozen for both detail receipts.');
  const boxes = sprites.map(spriteBox), margin = 26;
  const rect = { left: Math.min(...boxes.map(b => b.left)) - margin,
    top: Math.min(...boxes.map(b => b.top)) - margin,
    right: Math.max(...boxes.map(b => b.right)) + margin,
    bottom: Math.max(...boxes.map(b => b.bottom)) + margin };
  const canvas = frame.locator('canvas'), screen = await canvas.boundingBox();
  assert.ok(screen);
  const size = await canvas.evaluate(element => ({ width: element.width, height: element.height }));
  rect.left = Math.max(0, rect.left); rect.top = Math.max(0, rect.top);
  rect.right = Math.min(size.width, rect.right); rect.bottom = Math.min(size.height, rect.bottom);
  const clip = { x: screen.x + rect.left * screen.width / size.width,
    y: screen.y + rect.top * screen.height / size.height,
    width: (rect.right - rect.left) * screen.width / size.width,
    height: (rect.bottom - rect.top) * screen.height / size.height };
  for (const [enabled, suffix, scale] of [[native, '-canvas-detail', 'css'], [enlarged, '-detail-2x', 'device']]) {
    if (!enabled) continue;
    const filename = name + suffix + '.png';
    await page.screenshot({ path: resolve(output, filename), clip, scale });
    captures.push({ file: filename, type: 'canvas-screenshot-clip', screenshotScale: scale,
      deviceScaleFactor: 2, canvasPixelRect: rect, pageCssClip: clip,
      note: scale === 'device' ? 'Browser DPR2 inspection enlargement; no new native art detail or raster post-processing.' : 'Crop of the unmodified displayed canvas at CSS pixel scale.' });
    states.push({ capture: filename, host: await hostState(), ...await snapshot() });
  }
}
async function verifyFrozen(label) {
  const before = { host: await hostState(), state: await snapshot() };
  await page.waitForTimeout(160);
  const after = { host: await hostState(), state: await snapshot() };
  assert.equal(before.host.paused, true); assert.equal(after.host.paused, true);
  assert.equal(after.host.time, before.host.time, 'The public pause freezes the runtime clock.');
  for (const key of ['x', 'camera', 'stepIndex', 'energy', 'ammo']) assert.equal(after.state[key], before.state[key]);
  assert.deepEqual(after.state.drawnSprites, before.state.drawnSprites);
  pauseReceipts.push({ label, before, after });
}

try {
  const installed = await buildArchiveDlcFiles(pack, repo);
  installedRoot = await mkdtemp(resolve(tmpdir(), 'predator-visible-effects-20261206B-'));
  const installedPaths = new Map();
  for (const [path, bytes] of installed) {
    const destination = resolve(installedRoot, path);
    await mkdir(dirname(destination), { recursive: true }); await writeFile(destination, bytes);
    installedPaths.set(path, destination);
  }
  installed.clear();
  server = createServer((request, response) => {
    const path = new URL(request.url, 'http://127.0.0.1').pathname;
    if (path === '/favicon.ico') { response.writeHead(204); response.end(); return; }
    if (path === '/harness') {
      response.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
      response.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id="reader" style="border:0;width:100vw;height:100dvh" src="/installed/index.html?owner=predator-visible-effects-qa"></iframe><script>window.received=[];window.addEventListener("message",e=>window.received.push(e.data));</script></body></html>');
      return;
    }
    const relative = path.startsWith('/installed/') ? path.slice('/installed/'.length) : null;
    const servedPath = relative && installedPaths.get(relative);
    if (!servedPath) { response.writeHead(404); response.end('Not found'); return; }
    const type = relative.endsWith('.webp') ? 'image/webp' : relative.endsWith('.png') ? 'image/png'
      : relative.endsWith('.js') ? 'text/javascript' : relative.endsWith('.json') ? 'application/json'
        : relative.endsWith('.css') ? 'text/css' : 'text/html';
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    createReadStream(servedPath).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const executablePath = process.env.PREDATOR_CHROMIUM_PATH
    || [chromium.executablePath(), '/tmp/chromium', '/usr/bin/chromium'].find(path => existsSync(path));
  browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 }, deviceScaleFactor: 2 });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(String(error)));
  page.on('response', response => { if (response.status() >= 400) httpFailures.push({ url: new URL(response.url()).pathname, status: response.status() }); });
  await page.goto('http://127.0.0.1:' + server.address().port + '/harness');
  frame = page.frames().find(value => value.url().includes('/installed/'));
  assert.ok(frame);
  await frame.waitForFunction(() => document.body.dataset.artReady === 'true' && window.YautjaArchiveHost.ready);
  const readyState = await snapshot();
  assert.equal(readyState.art.length, build.totalAssetCount);
  assert.ok(readyState.art.every(asset => asset.status === 'ready'));

  await check('A01 mechanic and duffel bag have separate, fully visible rendered bounds', async () => {
    await frame.getByRole('button', { name: 'Arrivée côtière · prologue', exact: true }).click();
    await frame.waitForFunction(() => window.Predator1987ReadOnly.snapshot().cinematic === null);
    await moveTo(600);
    await freezeWhenDrawn({ id: 'military-ground-crew', chapterId: 'A01' });
    const state = await snapshot(), crew = state.drawnSprites.find(s => s.id === 'military-ground-crew');
    const bag = state.drawnSprites.find(s => s.id === 'duffel-bag');
    const crewBox = await visibleSprite(crew, 'A01 mechanic'), bagBox = await visibleSprite(bag, 'A01 duffel bag');
    assert.equal(overlap(crewBox, bagBox), 0, 'The moved mechanic no longer overlaps the duffel silhouette.');
    assert.equal(state.kills, 0); assert.equal(state.ammo, 0);
    await verifyFrozen('A01 public pause');
    await captureFull('01-a01-mechanic-duffel');
    await captureDetails('01b-a01-mechanic-duffel', [crew, bag], { native: false });
    await resume();
  });

  await check('P10 actual river-failure stage renders three attached arcs and they vanish after resume', async () => {
    await openChapter('P10'); await moveTo(920); await page.keyboard.press('v');
    await frame.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1);
    if ((await snapshot()).thermal) await page.keyboard.press('v');
    await Promise.all([
      freezeWhenDrawn({ id: 'cloak-malfunction-arcs', chapterId: 'P10', stepIndex: 2, count: 3, thermalOff: true }),
      moveTo(1500),
    ]);
    const state = await snapshot(), hunter = state.drawnSprites.find(s => s.id === 'jungle-hunter');
    const arcs = state.drawnSprites.filter(s => s.id === 'cloak-malfunction-arcs');
    assert.equal(state.thermal, false); assert.equal(arcs.length, 3);
    const hunterBox = await visibleSprite(hunter, 'P10 existing Hunter body');
    for (const [index, arc] of arcs.entries()) {
      const box = await visibleSprite(arc, 'P10 arc ' + index);
      assert.ok(overlap(box, hunterBox) > 0, 'The fault patch intersects the existing body rather than floating separately.');
    }
    await verifyFrozen('P10 arcs');
    await captureFull('02-p10-cloak-arcs');
    await captureDetails('02b-p10-cloak-arcs', [hunter, ...arcs]);
    await resume();
    await frame.waitForFunction(() => {
      const state = window.Predator1987ReadOnly.snapshot();
      return state.stepIndex === 3 && !state.drawnAssets.includes('cloak-malfunction-arcs');
    }, null, { timeout: 10000 });
    states.push({ checkpoint: 'P10 after resume: arcs expired', host: await hostState(), ...await snapshot() });
  });

  await check('P12 real K shot is frozen visibly with Dutch separate and alive, then expires on resume', async () => {
    await openChapter('P12');
    await frame.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1);
    await moveTo(720);
    const before = await snapshot();
    assert.ok(!before.drawnAssets.includes('impact-sparks')); assert.ok(before.targets.find(t => t.id === 'dutch')?.alive);
    await Promise.all([
      freezeWhenDrawn({ id: 'impact-sparks', chapterId: 'P12', stepIndex: 2 }),
      page.keyboard.press('k'),
    ]);
    const state = await snapshot(), hunter = state.drawnSprites.find(s => s.id === 'jungle-hunter');
    const dutch = state.drawnSprites.find(s => s.id === 'dutch-extraction');
    const sparks = state.drawnSprites.filter(s => s.id === 'impact-sparks');
    assert.equal(sparks.length, 1); assert.ok(state.targets.find(t => t.id === 'dutch')?.alive);
    assert.ok(!state.drawnAssets.includes('night-impact-fire'));
    const hunterBox = await visibleSprite(hunter, 'P12 Hunter'), dutchBox = await visibleSprite(dutch, 'P12 living Dutch');
    const sparkBox = await visibleSprite(sparks[0], 'P12 actual plasma impact');
    assert.equal(overlap(hunterBox, dutchBox), 0, 'Dutch is visibly separate from the firing Hunter.');
    assert.ok(overlap(sparkBox, dutchBox) > 0, 'The sparks intersect Dutch at the actual impact.');
    await verifyFrozen('P12 short plasma impact');
    await captureFull('03-p12-plasma-impact');
    await captureDetails('03b-p12-plasma-impact', [hunter, dutch, ...sparks]);
    await resume();
    await frame.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().drawnAssets.includes('impact-sparks'), null, { timeout: 2000 });
    const after = await snapshot();
    assert.equal(after.stepIndex, 2); assert.ok(after.targets.find(t => t.id === 'dutch')?.alive);
    assert.ok(!after.trophies.includes('dutch'));
    states.push({ checkpoint: 'P12 after resume: impact expired and Dutch alive', host: await hostState(), ...after });
    await captureFull('04-p12-after-resume');
  });
  assert.deepEqual(errors, []); assert.deepEqual(httpFailures, []);
} catch (error) {
  failure = String(error.stack || error);
  if (page) await page.screenshot({ path: resolve(output, 'failure.png'), scale: 'css' }).catch(() => {});
} finally {
  const sourcesAfter = await sourceHashes(), stable = JSON.stringify(sourcesBefore) === JSON.stringify(sourcesAfter);
  if (!stable) failure ||= 'Source files changed during the targeted browser review.';
  const report = { review: 'predator-1987-visible-effects-20261206B', generatedAt: new Date().toISOString(),
    version: build.version, htmlSha256: build.htmlSha256, totalAssetCount: build.totalAssetCount,
    browserVersion: browser?.version(), viewport: { width: 1280, height: 850 }, deviceScaleFactor: 2,
    surface: 'prepared archive reader /harness; no standalone substitute',
    stateAccess: 'Production read-only snapshot; real click/key inputs; only public YautjaArchiveHost.setPaused mutates pause state.',
    sourceHashesBefore: sourcesBefore, sourceHashesAfter: sourcesAfter, sourceStable: stable,
    checks, captures, geometry, pauseReceipts, states, errors, httpFailures, failure, passed: !failure,
    visualReview: 'Pending inspection of the saved full frames and canvas clips; drawn IDs alone do not certify legibility.',
    humanValidated: false, canonical_1_to_1_validated: false,
    limitations: ['Only A01, P10 river-failure effects and the P12 plasma impact are exercised.',
      'DPR2 detail screenshots enlarge the displayed canvas for inspection; they do not add native art detail.',
      'No game-state injection, source modification, raster editing, animation-cycle certification or human artistic sign-off.'] };
  await writeFile(resolve(output, 'visible-effects-report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'asset-build.source.json'), JSON.stringify(build, null, 2) + '\n');
  await writeFile(resolve(output, 'verification-script.source.txt'), await readFile(scriptPath));
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  if (installedRoot) await rm(installedRoot, { recursive: true, force: true });
  console.log(JSON.stringify({ passed: !failure, checks: checks.length, captures: captures.length,
    htmlSha256: build.htmlSha256, sourceStable: stable, failure }));
}
if (failure) process.exitCode = 1;
