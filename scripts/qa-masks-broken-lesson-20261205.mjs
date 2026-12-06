/** Production PitExperience -> Prologue -> PitCanvas, native files and public controls.
 * No campaign receipts, combat state, victories or simulation ticks are injected.
 * CHROMIUM_EXECUTABLE and DLC_BROWSER_RUNTIME may select the pinned local runtime.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { selectPitMatch, openPitPause } from './pit-selection-browser-helpers.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'production/dlc-masks-broken-continuation-20261205/browser'));
const require = createRequire(root + '/package.json');
const { build } = require('esbuild'), { chromium } = require('playwright-core');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const ownerA = '2026-12-05T07:00:00.000Z', ownerB = '2026-12-05T07:01:00.000Z';
const storageKey = owner => 'yautja-long-hunt.pit-masks-broken.v1.' + encodeURIComponent(owner);
const poses = JSON.parse(await fs.readFile(path.join(root, 'content/the-pit/les-masques-brises/poses.v209.json'), 'utf8'));
const nativeFrames = [];
for (const action of [...poses.actions, ...poses.subjectActions.filter(action => action.subject === 'lmb-silex')]) {
  for (const filename of action.frames) {
    const src = `${poses.directory}/lmb-silex/${filename}`, bytes = await fs.readFile(path.join(root, 'public' + src));
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    const width = action.width ?? poses.width, height = action.height ?? poses.height;
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [width, height]);
    nativeFrames.push({ index: nativeFrames.length, action: action.id, filename, src, width, height,
      bytes: bytes.length, sha256: hash(bytes), gitBlob: createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex') });
  }
}
assert.equal(nativeFrames.length, 9);
assert.equal(new Set(nativeFrames.map(frame => frame.sha256)).size, 9);
await fs.mkdir(out, { recursive: true });
const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-masks-lesson-'));
const report = {
  schema: 'yautja.masks-broken-lesson.browser.20261205.v1', status: 'FAIL', startedAtUtc: new Date().toISOString(),
  scope: 'Real PitExperienceV79, PitMasksBrokenPrologue, PitMasksBrokenLesson and PitCanvas. Native images, public selection and keyboard inputs. Owner changes use the real owner prop through a fresh harness mount.',
  sourceParentCommit: '2a93898daf2e49abcd4a7c38d040a684fa0d3979',
  noCombatStateInjection: true, noReceiptInjection: true, noProductionTestPath: true,
  nativeFrames, checks: [], poseGeometry: [], screenshots: [], pageErrors: [], httpFailures: [], requestFailures: [], runtimeEvents: [], nativeTrialTransitions: [],
  visibilityScope: 'Chromium headless shell reports all pages visible and focused. Blur is dispatched as an event; hidden visibility is emulated only at the browser document property while dispatching visibilitychange, then its original descriptor is restored. No simulation or progression state is changed. This does not claim an operating-system tab-switch test.',
};
const fixture = `import React from 'react';
import {createRoot} from 'react-dom/client';
import PitExperience from './app/game/PitExperienceV79';
import {DEFAULT_CONTROL_BINDINGS} from './app/game/systems/controlBindings';
const owner=new URLSearchParams(location.search).get('owner')==='b'?${JSON.stringify(ownerB)}:${JSON.stringify(ownerA)};
window.__masksBrokenQa={owner,matchResults:[],runTransitions:[],exits:0};
createRoot(document.getElementById('root')).render(<PitExperience ownerSaveCreatedAt={owner}
  controlBindings={DEFAULT_CONTROL_BINDINGS} highContrast={false} reducedGore={true} screenShake={false}
  bonusRecordOwnerCreatedAt={owner} initialLeftId="jungle-hunter"
  onExit={()=>{window.__masksBrokenQa.exits++}}
  onMatchComplete={async result=>{window.__masksBrokenQa.matchResults.push(result);return {persisted:false,message:'QA observes callbacks only'}}}
  onRunTransition={async result=>{window.__masksBrokenQa.runTransitions.push(result);return {persisted:false,message:'QA observes callbacks only'}}}
/>);`;
const bundle = await build({ stdin: { contents: fixture, resolveDir: root, loader: 'tsx' }, bundle: true,
  outfile: path.join(temporary, 'preview.js'), platform: 'browser', format: 'esm', jsx: 'automatic',
  external: ['/game/*'], loader: { '.module.css': 'local-css' }, metafile: true,
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent' });
const inputPaths = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('<') && !file.includes('node_modules/')),
  'scripts/qa-masks-broken-lesson-20261205.mjs', 'scripts/pit-selection-browser-helpers.mjs', 'app/globals.css'])].sort();
const inputs = await Promise.all(inputPaths.map(async file => { const bytes = await fs.readFile(path.resolve(root, file)); return { path: file, bytes: bytes.length, sha256: hash(bytes) }; }));
const serializedInputs = JSON.stringify(inputs, null, 2) + '\n';
await fs.writeFile(path.join(out, 'bundle-inputs.json'), serializedInputs);
report.bundleInputs = { path: 'bundle-inputs.json', count: inputs.length, sha256: hash(serializedInputs) };
const globals = (await fs.readFile(path.join(root, 'app/globals.css'), 'utf8')).split('\nbutton,\n')[0].replace(/^@import.*;\s*/m, '');
const servedAssets = new Map(), missingAssets = new Set();
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = http.createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname === '/') {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Les Masques Brisés — leçon de Silex</title><style>${globals}</style><link rel="stylesheet" href="/preview.css"></head><body><div id="root"></div><script type="module" src="/preview.js"></script></body></html>`);
      return;
    }
    const base = /^\/preview\.(js|css)$/.test(pathname) ? temporary : path.join(root, 'public');
    const filename = path.resolve(base, '.' + pathname);
    if (!filename.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
    const bytes = await fs.readFile(filename);
    res.setHeader('content-type', mime[path.extname(filename)] || 'application/octet-stream');
    res.setHeader('content-length', bytes.length); res.setHeader('cache-control', 'no-store');
    if (base !== temporary) servedAssets.set(pathname, { path: 'public' + pathname, bytes: bytes.length, sha256: hash(bytes) });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) { if (pathname?.startsWith('/game/')) missingAssets.add('public' + pathname); res.writeHead(error.code === 'ENOENT' ? 404 : 500).end('Native source unavailable'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser, page, expectedFault = null, deliberateBrowserClose = false;
const saveReport = async () => fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
const check = async (name, run) => {
  try { const details = await run(); report.checks.push({ name, status: 'PASS', details: details ?? null }); console.log('PASS ' + name); }
  catch (error) { report.checks.push({ name, status: 'FAIL', error: error.message }); throw error; }
  finally { await saveReport(); }
};
const monitor = target => {
  target.setDefaultTimeout(20_000);
  target.on('pageerror', error => report.pageErrors.push(error.message));
  target.on('crash', () => report.runtimeEvents.push({ type: 'page-crash', atUtc: new Date().toISOString() }));
  target.on('response', response => { if (response.status() >= 400) report.httpFailures.push({ path: new URL(response.url()).pathname, status: response.status(), expected: new URL(response.url()).pathname === expectedFault }); });
  target.on('requestfailed', request => { const error = request.failure()?.errorText; if (error !== 'net::ERR_ABORTED') report.requestFailures.push({ path: new URL(request.url()).pathname, error, expected: new URL(request.url()).pathname === expectedFault }); });
};
const lesson = () => page.locator('[data-pit-masks-lesson]');
const state = () => lesson().evaluate(node => ({ status: node.dataset.lessonStatus, frame: Number(node.dataset.lessonFrame), reduced: node.dataset.lessonReducedMotion }));
const progress = () => page.locator('[data-pit-masks-prologue]').getAttribute('data-pit-masks-prologue');
const snapshot = () => page.evaluate(() => Object.entries(localStorage).sort(([a], [b]) => a.localeCompare(b)));
const openPrologue = async (owner = 'a') => {
  await page.goto(origin + '/?owner=' + owner, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.locator('[data-pit-masks-prologue-open]').click();
  await page.locator('[data-pit-masks-prologue]').waitFor();
};
const ready = () => lesson().locator('[data-lesson-load="ready"]').waitFor();
const stablePause = async label => {
  await page.waitForFunction(() => document.querySelector('[data-pit-masks-lesson]')?.getAttribute('data-lesson-status') === 'paused');
  const before = await state(); await page.waitForTimeout(1000); assert.deepEqual(await state(), before, label); return before;
};
const noOverflow = async label => {
  const box = await lesson().evaluate(node => ({ client: node.clientWidth, scroll: node.scrollWidth, documentClient: document.documentElement.clientWidth, documentScroll: document.documentElement.scrollWidth }));
  assert(box.scroll <= box.client + 1 && box.documentScroll <= box.documentClient + 1, label + ': ' + JSON.stringify(box)); return box;
};
const capture = async (filename, target, purpose, mode = 'actual-viewport') => {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox(), viewport = page.viewportSize();
  assert(box && (mode === 'whole-component' || (box.x >= -.5 && box.y >= -.5 && box.x + box.width <= viewport.width + .5 && box.y + box.height <= viewport.height + .5)), purpose + ': ' + JSON.stringify({ box, viewport }));
  const file = path.join(out, filename);
  if (mode === 'whole-component') await target.screenshot({ path: file }); else await page.screenshot({ path: file, fullPage: false });
  const bytes = await fs.readFile(file);
  report.screenshots.push({ file: filename, bytes: bytes.length, sha256: hash(bytes), viewport, observedBox: box, purpose, captureMode: mode });
};
const inspectPose = async (index, label, screenshot = false) => {
  await ready(); const expected = nativeFrames[index], image = lesson().locator('[data-lesson-image]'), surface = lesson().locator('[data-lesson-surface]');
  assert.equal((await state()).frame, index);
  await image.evaluate(async image => image.decode());
  const native = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight, src: new URL(image.currentSrc).pathname, transform: getComputedStyle(image).transform, rendering: getComputedStyle(image).imageRendering }));
  assert.deepEqual([native.width, native.height, native.src], [expected.width, expected.height, expected.src]);
  assert.equal(servedAssets.get(expected.src)?.sha256, expected.sha256);
  await surface.scrollIntoViewIfNeeded();
  const surfaceBox = await surface.boundingBox(), imageBox = await image.boundingBox();
  assert(surfaceBox && imageBox);
  assert(Math.abs(imageBox.x - surfaceBox.x) < .6 && Math.abs(imageBox.y - surfaceBox.y) < .6, 'The native image must keep the common top-left origin.');
  assert(Math.abs(imageBox.height - surfaceBox.height) < .6);
  assert(Math.abs(imageBox.width / surfaceBox.width - expected.width / 384) < .005);
  assert.equal(native.transform, 'none');
  const geometry = { label, index, filename: expected.filename, viewport: page.viewportSize(), surfaceBox, imageBox, offset: { left: imageBox.x - surfaceBox.x, top: imageBox.y - surfaceBox.y }, ...native, sha256: expected.sha256 };
  report.poseGeometry.push(geometry);
  if (screenshot) await capture(`${label}-frame-${index}-${expected.filename}`, label === 'desktop' ? surface.locator('..') : surface, `Native Silex pose ${index + 1}/9 with common 384px reference surface`, label === 'desktop' ? 'whole-component' : 'actual-viewport');
  return geometry;
};

try {
  const runtimeRequire = createRequire(path.join(process.env.DLC_BROWSER_RUNTIME || path.resolve(root, '..', 'dlc-browser-runtime'), 'package.json'));
  const runtimeModule = runtimeRequire('@sparticuz/chromium'), runtime = runtimeModule.default ?? runtimeModule;
  const launchOptions = { executablePath: process.env.CHROMIUM_EXECUTABLE || await runtime.executablePath(), args: [...runtime.args, ...JSON.parse(process.env.CHROMIUM_ARGS_JSON || '[]')], headless: true };
  const openBrowser = async () => {
    deliberateBrowserClose = false; browser = await chromium.launch(launchOptions);
    browser.on('disconnected', () => report.runtimeEvents.push({ type: 'browser-disconnected', expected: deliberateBrowserClose, atUtc: new Date().toISOString() }));
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'no-preference', acceptDownloads: false });
    page = await context.newPage(); monitor(page);
  };
  await openBrowser(); report.browserVersion = browser.version();
  await openPrologue();
  const initialStorage = await snapshot();
  await check('native Pit navigation opens the prologue without practising or bypassing the rack', async () => {
    await ready(); assert.equal(await progress(), 'arrival');
    assert(await page.locator('[data-pit-masks-start-practice]').isDisabled());
    assert.match(await page.locator('[data-pit-masks-practice-fighter="jungle-hunter"]').innerText(), /Jungle Hunter/);
    const first = await state(); assert.equal(first.status, 'idle'); assert.equal(first.frame, 0);
    await page.waitForTimeout(1000); assert.deepEqual(await state(), first);
    await page.locator('[data-pit-masks-observe="dust"]').click(); assert.equal(await progress(), 'arrival');
    await page.locator('[data-pit-masks-prologue] > div > img').first().evaluate(async image => image.decode());
    await capture('desktop-prologue-overview.png', page.locator('[data-pit-masks-prologue]'), 'Whole production prologue with courtyard, rack, lesson and native practice entry', 'whole-component');
    return { initialState: first, storage: initialStorage };
  });
  await check('all nine native poses decode intact and retain one top-left origin and scale', async () => {
    for (let index = 0; index < nativeFrames.length; index++) {
      if (index) { await lesson().locator('[data-lesson-next]').focus(); await page.keyboard.press('Enter'); }
      await inspectPose(index, 'desktop', true);
    }
    assert(await lesson().locator('[data-lesson-next]').isDisabled()); assert.equal((await state()).status, 'complete');
    for (const [action, frame] of [['walk', 2], ['guard', 4], ['lmb-silex-special-1', 6], ['idle', 0]]) {
      await lesson().locator(`[data-lesson-action="${action}"]`).click(); await ready(); assert.equal((await state()).frame, frame);
    }
    assert(await lesson().locator('[data-lesson-previous]').isDisabled());
    await lesson().locator('details > summary').click();
    assert.match(await lesson().locator('details').innerText(), /illustrations candidates/);
    const link = lesson().getByRole('link', { name: 'Ouvrir cette pose originale' });
    assert.equal(await link.getAttribute('href'), nativeFrames[0].src);
    await capture('desktop-source-status.png', lesson().locator('details'), 'Candidate status and native source link');
    await lesson().locator('details > summary').click();
    assert.deepEqual(await snapshot(), initialStorage); assert.equal(await progress(), 'arrival');
    return { decodedNativeFrames: 9, noProgressWritten: true, geometry: 'Same top-left; height constant; 256/384 width ratio preserved.' };
  });
  await check('play pause resume and finite completion do not validate the native trial', async () => {
    await lesson().locator('[data-lesson-play]').click();
    await page.waitForFunction(() => Number(document.querySelector('[data-pit-masks-lesson]')?.getAttribute('data-lesson-frame')) > 0);
    await lesson().locator('[data-lesson-pause]').click(); const paused = await stablePause('Explicit pause must stop the lesson.');
    await lesson().locator('[data-lesson-play]').click();
    await page.waitForFunction(() => document.querySelector('[data-pit-masks-lesson]')?.getAttribute('data-lesson-status') === 'complete', null, { timeout: 15_000 });
    const completed = await state(); assert.equal(completed.frame, 8); await page.waitForTimeout(1000); assert.deepEqual(await state(), completed);
    assert.equal(await progress(), 'arrival'); assert.deepEqual(await snapshot(), initialStorage);
    await capture('desktop-complete-lesson.png', lesson().locator('[data-lesson-surface]'), 'Lesson ends on its ninth pose without awarding guard practice');
    return { paused, completed, loopObserved: false, noProgressWritten: true };
  });
  await check('blur and controlled hidden visibility pause without automatic resume', async () => {
    await lesson().locator('[data-lesson-action="idle"]').click(); await ready(); await lesson().locator('[data-lesson-play]').click();
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    const blurred = await stablePause('Blur must suspend the lesson.');
    await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(1000); assert.deepEqual(await state(), blurred);
    await lesson().locator('[data-lesson-play]').click();
    await page.evaluate(() => {
      window.__masksHiddenDescriptor = Object.getOwnPropertyDescriptor(document, 'hidden');
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const hidden = await stablePause('The visibility handler must suspend the lesson.');
    await page.evaluate(() => {
      const previous = window.__masksHiddenDescriptor;
      if (previous) Object.defineProperty(document, 'hidden', previous); else delete document.hidden;
      delete window.__masksHiddenDescriptor; document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(1000); assert.deepEqual(await state(), hidden);
    return { blurred, hidden, method: report.visibilityScope };
  });
  await check('reduced motion is respected on entry and when the preference changes', async () => {
    await lesson().locator('[data-lesson-play]').click(); await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await stablePause('Reduced motion must pause an active lesson.');
    assert(await lesson().locator('[data-lesson-play]').isDisabled());
    await lesson().locator('[data-lesson-next]').click(); await ready(); assert.equal((await state()).frame, reduced.frame + 1);
    await openPrologue(); await ready(); assert.equal((await state()).frame, 0); assert.equal((await state()).reduced, 'true');
    assert(await lesson().locator('[data-lesson-play]').isDisabled());
    const initial = await state(); await page.waitForTimeout(1000); assert.deepEqual(await state(), initial);
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.waitForTimeout(1000); assert.equal((await state()).frame, 0);
    assert.equal(await progress(), 'arrival'); return { respectedOnMount: true, respectedDuringPlayback: true, manualNextAvailable: true };
  });
  await check('an unavailable native image offers retry and never advances progress', async () => {
    expectedFault = nativeFrames[0].src;
    const pattern = '**' + expectedFault;
    await page.route(pattern, route => route.fulfill({ status: 503, contentType: 'text/plain', body: 'Deliberate image fault for the retry scenario' }));
    await openPrologue(); await lesson().locator('[data-lesson-load="error"]').waitFor();
    assert(await lesson().locator('[data-lesson-play]').isDisabled()); assert.equal(await progress(), 'arrival');
    assert.equal(await lesson().locator('[data-lesson-image]').evaluate(image => getComputedStyle(image).visibility), 'hidden');
    await capture('desktop-image-error.png', lesson().locator('[data-lesson-surface]'), 'Image error state with intact native layout');
    await capture('desktop-image-retry-control.png', lesson().locator('[data-lesson-retry]'), 'Reachable native-image retry control');
    await page.unroute(pattern); expectedFault = null;
    await lesson().locator('[data-lesson-retry]').click(); await inspectPose(0, 'retry');
    assert(await lesson().locator('[data-lesson-play]').isEnabled()); assert.equal(await progress(), 'arrival');
    assert.deepEqual(await snapshot(), initialStorage); return { fault: 'HTTP 503 injected only for one PNG', recovery: 'Original PNG served and decoded after retry', noProgressWritten: true };
  });
  await check('desktop and mobile preserve the image origin and reachable lesson controls', async () => {
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const [action, frame] of [['idle', 0], ['lmb-silex-special-1', 6]]) {
        await lesson().locator(`[data-lesson-action="${action}"]`).click(); await inspectPose(frame, `mobile-${width}`, true);
      }
      await lesson().locator('[data-lesson-next]').click(); await inspectPose(7, `mobile-${width}`, true);
      await noOverflow('mobile ' + width);
      await capture(`mobile-${width}-controls.png`, lesson().getByRole('group', { name: 'Lecture de la démonstration' }), 'All public lesson controls in the actual mobile viewport');
      await lesson().locator('details > summary').click();
      await capture(`mobile-${width}-source-status.png`, lesson().locator('details'), 'Candidate status and original native pose link on mobile');
      await lesson().locator('details > summary').click();
      for (const selector of ['[data-lesson-play]', '[data-lesson-pause]', '[data-lesson-previous]', '[data-lesson-next]']) {
        const box = await lesson().locator(selector).boundingBox(); assert(box?.height >= 44, selector + ' touch height');
      }
      assert.equal(await progress(), 'arrival');
    }
    await page.setViewportSize({ width: 1440, height: 1100 }); return { widths: [1440, 390, 320], noHorizontalOverflow: true };
  });
  await check('the rack is durable and isolated by the actual owner without requiring the demonstration', async () => {
    await page.locator('[data-pit-masks-observe="rack"]').click(); assert.equal(await progress(), 'inspected-rack');
    assert(await page.locator('[data-pit-masks-start-practice]').isEnabled());
    const a = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey(ownerA));
    assert.equal(a.owner, ownerA); assert.equal(a.step, 'inspected-rack');
    await openPrologue('b'); await ready(); assert.equal(await progress(), 'arrival'); assert(await page.locator('[data-pit-masks-start-practice]').isDisabled());
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey(ownerB)), null);
    await openPrologue('a'); await ready(); assert.equal(await progress(), 'inspected-rack');
    await capture('desktop-rack-persisted.png', page.locator('[data-pit-masks-rack-evidence]'), 'Rack observation survives remount and remains owned by the first campaign');
    return { ownerA: a, ownerB: 'arrival; no storage key', practiceEnabledBeforeWatching: true };
  });
  await check('the real Pit practice can be entered and left without awarding guard practice', async () => {
    await page.locator('[data-pit-masks-start-practice]').click();
    assert.equal(await page.getByRole('radio', { name: /Entraînement/ }).getAttribute('aria-checked'), 'true');
    assert.equal(await lesson().count(), 0);
    await capture('desktop-native-practice-selection.png', page.getByRole('button', { name: 'Revenir à la Cour des masques', exact: true }), 'Existing native training selection and return control');
    await page.getByRole('button', { name: 'Revenir à la Cour des masques', exact: true }).click();
    await ready(); assert.equal(await progress(), 'inspected-rack');
    return { realComponent: 'PitCanvas', guardPracticeAwarded: false };
  });
  // The next native run owns a fresh browser to release bitmap caches after the
  // repeated reader mounts. Its rack receipt is earned again through the UI;
  // no storage state is copied or initialized by the harness.
  deliberateBrowserClose = true; await browser.close(); await openBrowser();
  await openPrologue('a'); await ready();
  assert.equal(await progress(), 'arrival');
  await page.locator('[data-pit-masks-observe="rack"]').click(); assert.equal(await progress(), 'inspected-rack');
  await check('four real keyboard guards and ripostes earn only the prologue receipt', async () => {
    await page.locator('[data-pit-masks-start-practice]').click();
    await selectPitMatch(page, { player: 'jungle-hunter', opponent: 'city-hunter', arena: 'the-pit' });
    await page.locator('[data-bonus-launch]').waitFor({ timeout: 60_000 });
    await page.waitForFunction(() => document.querySelector('[data-pit-immersive]')?.getAttribute('data-pit-simulation-blocked') === 'false', null, { timeout: 60_000 });
    await page.locator('[data-bonus-launch]').click(); await page.locator('[data-bonus-begin]:enabled').waitFor({ timeout: 60_000 });
    const panel = page.locator('[data-pit-bonus]');
    const bonus = () => panel.evaluate(node => ({ status: node.dataset.pitBonus, stage: node.dataset.bonusStage, ticks: Number(node.dataset.bonusTicks), completed: Number(node.dataset.bonusCompleted), mistakes: Number(node.dataset.bonusErrors) }));
    const before = await snapshot(), briefing = await bonus(); await page.waitForTimeout(1000); assert.deepEqual(await bonus(), briefing);
    await capture('desktop-native-trial-briefing.png', panel, 'Actual native four-riposte trial before explicit start');
    await page.locator('[data-bonus-begin]').click(); await page.keyboard.down('KeyO');
    try {
      for (let completed = 1; completed <= 4; completed++) {
        await page.waitForFunction(() => document.querySelector('[data-pit-bonus]')?.getAttribute('data-bonus-stage') === 'counter');
        const opening = await bonus(); report.nativeTrialTransitions.push({ phase: 'counter-open', ...opening });
        const tick = opening.ticks;
        await page.keyboard.up('KeyO'); await page.keyboard.down('KeyD');
        await page.waitForFunction(start => Number(document.querySelector('[data-pit-bonus]')?.getAttribute('data-bonus-ticks')) >= start + 24, tick);
        await page.keyboard.press('KeyJ', { delay: 80 }); await page.keyboard.up('KeyD');
        await page.waitForFunction(value => Number(document.querySelector('[data-pit-bonus]')?.getAttribute('data-bonus-completed')) === value, completed);
        report.nativeTrialTransitions.push({ phase: 'counter-completed', ...await bonus() });
        console.log('Native riposte confirmed: ' + completed + '/4');
        if (completed < 4) await page.keyboard.down('KeyO');
      }
    } finally {
      // Cleanup must never replace a renderer/interaction failure from the try.
      await Promise.allSettled(['KeyO', 'KeyD', 'KeyJ'].map(key => page.keyboard.up(key)));
    }
    const success = await bonus(); assert.equal(success.status, 'success'); assert.equal(success.completed, 4); assert.equal(success.mistakes, 0);
    const callbacks = await page.evaluate(() => ({ matches: window.__masksBrokenQa.matchResults.length, transitions: window.__masksBrokenQa.runTransitions.length }));
    assert.deepEqual(callbacks, { matches: 0, transitions: 0 });
    const after = await snapshot(), owned = JSON.parse(after.find(([key]) => key === storageKey(ownerA))[1]);
    assert.equal(owned.step, 'guard-practised');
    assert.deepEqual(after.filter(([key]) => key !== storageKey(ownerA)), before.filter(([key]) => key !== storageKey(ownerA)));
    await capture('desktop-native-trial-success.png', panel, 'Four guards and ripostes earned through the native 60 Hz simulation');
    await openPitPause(page); await page.getByRole('button', { name: 'Revenir à la Cour des masques', exact: true }).click();
    await ready(); assert.equal(await progress(), 'guard-practised');
    await capture('desktop-authentic-guard-receipt.png', page.locator('[data-pit-masks-training-evidence]'), 'Authentic native-trial receipt after returning to the prologue');
    await openPrologue('b'); assert.equal(await progress(), 'arrival');
    await openPrologue('a'); assert.equal(await progress(), 'guard-practised');
    return { ...success, callbacks, ownerReceipt: owned, noOtherStorageChanges: true, freshBrowser: true, rackEarnedAgainViaPublicButton: true, method: 'Native keyboard KeyO guard, KeyD approach and KeyJ light; no combat-state setter or synthetic success.' };
  });
  assert.deepEqual(report.pageErrors, []);
  assert.deepEqual(report.httpFailures.filter(failure => !failure.expected), []);
  assert.deepEqual(report.requestFailures.filter(failure => !failure.expected), []);
  for (const input of inputs) assert.equal(hash(await fs.readFile(path.resolve(root, input.path))), input.sha256, 'Source changed during QA: ' + input.path);
  report.status = 'PASS';
} catch (error) {
  report.failure = error.stack || String(error);
  if (page) {
    report.diagnostics = await page.evaluate(() => ({ text: document.body.innerText.slice(-7000), active: document.activeElement?.outerHTML.slice(0, 400), lesson: document.querySelector('[data-pit-masks-lesson]')?.outerHTML.slice(0, 5000) })).catch(() => null);
    await page.screenshot({ path: path.join(out, 'failure.png'), fullPage: false }).catch(() => {});
  }
  process.exitCode = 1;
} finally {
  report.finishedAtUtc = new Date().toISOString();
  report.summary = { passed: report.checks.filter(check => check.status === 'PASS').length, failed: report.checks.filter(check => check.status === 'FAIL').length, pageErrors: report.pageErrors.length, unexpectedHttpFailures: report.httpFailures.filter(failure => !failure.expected).length, unexpectedRequestFailures: report.requestFailures.filter(failure => !failure.expected).length };
  report.servedNativeAssets = [...servedAssets.values()].sort((a, b) => a.path.localeCompare(b.path));
  report.missingNativeAssets = [...missingAssets].sort();
  deliberateBrowserClose = true; await browser?.close(); await saveReport(); await new Promise(resolve => server.close(resolve)); await fs.rm(temporary, { recursive: true, force: true });
  console.log(JSON.stringify({ output: out, status: report.status, ...report.summary }));
}
