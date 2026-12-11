/** Actual EnforcerPursuitHuntV5 + HuntCanvas, actual save writer, and a small
 * acknowledged host fixture. GameClient navigation is tested separately. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, statSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
import { nativeApprenticeQaV3 } from '../tests/helpers/apprentice-native-v3.mjs';
import { enforcerEligibleCampaignV5, enforcerFixtureCanvasExportsV5 } from '../tests/helpers/enforcer-pursuit-v5-fixture.mjs';

const root = process.cwd(), out = resolve(process.env.ENFORCER_QA_OUTPUT || 'docs/qa/life-paths-v5-20261210/enforcer-browser');
const layoutReview = process.env.ENFORCER_QA_FOCUS === 'layout';
await mkdir(out, { recursive: true });
globalThis.document = { hidden: false, hasFocus: () => true };
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
const qa = await nativeApprenticeQaV3({ canvas: true, canvasExports: enforcerFixtureCanvasExportsV5,
  modules: ['app/game/systems/enforcerPursuitV5.ts', 'app/game/hunterVisuals.ts', 'app/game/hunterNativeOutfits.ts', 'app/game/hunterNativeAccessories.ts'] });
const api = qa.load('app/game/systems/enforcerPursuitV5.ts'), visual = qa.load('app/game/hunterVisuals.ts');
const outfits = qa.load('app/game/hunterNativeOutfits.ts'), accessories = qa.load('app/game/hunterNativeAccessories.ts');
const eligible = enforcerEligibleCampaignV5(qa);
const admitted = api.actEnforcerPursuitV5(eligible, { type: 'start', destination: api.enforcerHuntDepartureV5(eligible, 'jungle-vey'), expectedRevision: 0 });
assert.equal(admitted.ok, true, admitted.message);
const seed = admitted.save;

// Select only the two actual modular rigs. Never fetch the complete art tree,
// an Enforcer catalogue, or a substitute image on a failed asset request.
const selected = new Set();
for (const look of [seed.appearance, api.enforcerAppearanceV5()]) {
  selected.add(visual.hunterBodyFullPath(look.bodyMorphId));
  for (const part of visual.HUNTER_BODY_PART_IDS) {
    selected.add(visual.hunterBodyPartPath(look.bodyMorphId, part, look.headStyleId));
    if (visual.hunterBodyPartHasNet(look.bodyMorphId, part)) selected.add(visual.hunterNetPartPath(look.bodyMorphId, part));
  }
  selected.add(visual.hunterDreadPath(look.dreadStyleId));
  if (look.biomaskId) { selected.add(visual.hunterMaskRigPath(look.biomaskId)); selected.add(visual.hunterBodyPartPath(look.bodyMorphId, 'head', look.headStyleId, look.biomaskId)); }
  for (const piece of ['chest', 'shoulder', 'belt', 'bracer', 'thigh', 'knee', 'thigh-lower', 'shin'])
    selected.add(outfits.hunterNativeArmorAsset(look.bodyMorphId, ['chest', 'shoulder'].includes(piece) ? visual.hunterArmorPlate(look, piece) : piece).src);
  for (const piece of ['thigh-lower', 'shin']) selected.add(outfits.hunterNativeArmorAsset(look.bodyMorphId, piece, 'back').src);
  for (const paths of [visual.HUNTER_EQUIPMENT_V3.gauntlet, visual.HUNTER_EQUIPMENT_V3.plasma, visual.HUNTER_EQUIPMENT_V3.wristblades])
    for (const path of Object.values(paths)) { selected.add(path); const native = accessories.hunterNativeAccessoryForSource(look.bodyMorphId, path); if (native) selected.add(native.src); }
}
for (const id of ['combistick', 'combistick-folded']) selected.add(`/game/assets/v3/actors/yautja/hunter/weapons/registered/${id}.webp`);
for (const id of new Set([...seed.loadout.gearIds, 'motion-sensor', 'audio-decoy'])) selected.add(`/game/assets/v3/actors/yautja/hunter/gear/registered/${id}.webp`);
// The one displayed DOM biomask icon, separate from the two actor rigs.
selected.add('/game/interface/v213/biomasks/jungle.webp');
const paths = [...selected].filter(path => path.startsWith('/game/')).map(path => 'public' + path);
// Asking git ls-tree for blob sizes would fetch missing partial-clone blobs one
// by one before any useful browser check. Names and OIDs are tree-local.
const tracked = execFileSync('git', ['ls-tree', '-r', 'HEAD', '--', ...paths], { encoding: 'utf8', timeout: 10000 }).trim().split('\n').filter(Boolean).map(line => {
  const [metadata, path] = line.split('\t'), tokens = metadata.trim().split(/\s+/); return { path, gitBlob: tokens[2] };
});
const missing = tracked.filter(item => !existsSync(resolve(item.path)) || statSync(item.path).size === 0);
assert.ok(tracked.length <= 128, 'bounded two-actor asset selection only');
let assetPreparationFailure = null;
console.log(`Selected ${tracked.length} existing two-actor rig files; ${missing.length} are absent locally.`);
if (missing.length && process.env.ENFORCER_QA_FETCH_ASSETS === '1') {
  const run = promisify(execFile), deadline = Date.now() + 45000, queue = [...missing], failures = [];
  let fetchedBytes = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (queue.length && Date.now() < deadline) {
      const item = queue.shift();
      try {
        const { stdout } = await run('git', ['show', `HEAD:${item.path}`], { encoding: 'buffer', timeout: Math.min(12000, deadline - Date.now()), killSignal: 'SIGKILL', maxBuffer: 8 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
        fetchedBytes += stdout.length; assert.ok(fetchedBytes <= 64 * 1024 * 1024, 'bounded two-actor bytes');
        await mkdir(dirname(item.path), { recursive: true }); await writeFile(item.path, stdout);
      } catch (error) { failures.push({ path: item.path, code: error.code ?? error.status ?? 'read', message: String(error.stderr ?? error.message).slice(0, 300) }); }
    }
  }));
  if (failures.length || queue.length) assetPreparationFailure = { failures, unattempted: queue.map(item => item.path), boundedSeconds: 45 };
}
const assetReport = [];
for (const item of tracked) {
  if (!existsSync(item.path)) { assetReport.push({ ...item, available: false }); continue; }
  const bytes = await readFile(item.path), actualGitBlob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  assetReport.push({ ...item, available: true, bytes: bytes.length, matchesGitBlob: actualGitBlob === item.gitBlob, sha256: createHash('sha256').update(bytes).digest('hex') });
}
await writeFile(resolve(out, 'selected-assets.json'), JSON.stringify(assetReport, null, 2) + '\n');
assert.ok(assetReport.every(item => !item.available || item.matchesGitBlob), 'selected local images must match their repository blobs');

const sourcePaths = ['app/game/HuntCanvas.tsx', 'app/game/EnforcerPursuitHuntV5.tsx', 'app/game/EnforcerPursuitHuntV5.module.css', 'app/game/systems/enforcerPursuitV5.ts', 'app/game/save.ts', 'app/game/types.ts', 'app/game/systems/lifeActivitiesV2.ts', 'app/globals.css', 'scripts/qa-enforcer-pursuit-v5.mjs'];
const sourceHashes = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, createHash('sha256').update(await readFile(path)).digest('hex')])));
const bundle = await build({ stdin: { contents: `
  import React,{useState,useRef} from 'react'; import {createRoot} from 'react-dom/client';
  import Panel from './app/game/EnforcerPursuitHuntV5';
  import {actEnforcerPursuitV5} from './app/game/systems/enforcerPursuitV5';
  import {writeSaveWithStatus,loadSaveWithStatus} from './app/game/save';
  const seed=${JSON.stringify(seed)};
  const store={getItem:k=>localStorage.getItem('enforcer-qa:'+k),setItem:(k,v)=>localStorage.setItem('enforcer-qa:'+k,v),removeItem:k=>localStorage.removeItem('enforcer-qa:'+k)};
  if(!localStorage.getItem('enforcer-qa-seeded')){ const initial=writeSaveWithStatus(seed,store);if(!initial.persisted)throw Error('Initial save: '+initial.failure);localStorage.setItem('enforcer-qa-seeded','true'); }
  function App(){ const [save,setSave]=useState(()=>loadSaveWithStatus(store).save), current=useRef(save); window.__qaSave=save;
    const onCommand=command=>{ const result=actEnforcerPursuitV5(current.current,command);if(!result.ok){(window.__qaCommandErrors??=[]).push(result.message);return false;}
      if(window.__qaFailWrites)return false;
      const written=writeSaveWithStatus(result.save,store);if(!written.persisted){(window.__qaCommandErrors??=[]).push(written.failure);return false;}
      current.current=written.save;setSave(written.save);return true;};
    return <Panel save={save} onCommand={onCommand}/>;
  } createRoot(document.getElementById('root')).render(<App/>);
`, resolveDir: root, loader: 'tsx' }, bundle: true, minify: true, jsx: 'automatic', write: false, format: 'esm', platform: 'browser',
  define: { 'process.env.NODE_ENV': '"production"' }, loader: { '.css': 'local-css' }, external: ['/game/*'], outdir: '/tmp/enforcer-v5-browser-bundle', logLevel: 'silent' });
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const globals = (await postcss([tailwindcss()]).process(await readFile('app/globals.css', 'utf8'), { from: resolve('app/globals.css') })).css;
const missingRequests = new Set(), servedAssets = new Set();
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (path === '/app.js') { response.writeHead(200, { 'content-type': 'application/javascript' }); response.end(js); }
  else if (path === '/app.css') { response.writeHead(200, { 'content-type': 'text/css' }); response.end(css); }
  else if (path === '/global.css') { response.writeHead(200, { 'content-type': 'text/css' }); response.end(globals); }
  else if (path === '/') { response.writeHead(200, { 'content-type': 'text/html' }); response.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/global.css"><style>body{padding:16px}#root{max-width:1260px;margin:auto}</style><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script>'); }
  else if (path.startsWith('/game/') || path.startsWith('/audio/')) {
    try { const bytes = await readFile(resolve('public', '.' + path)); servedAssets.add(path); response.writeHead(200, { 'content-type': ({ '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' })[extname(path)] ?? 'application/octet-stream' }); response.end(bytes); }
    catch { missingRequests.add(path); response.writeHead(404); response.end(); }
  } else { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: process.env.ENFORCER_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : chromium.executablePath()), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const report = { scope: 'Actual EnforcerPursuitHuntV5 and HuntCanvas, actual campaign writer in an acknowledged standalone host; no full GameClient navigation or new art-production certification.', mode: layoutReview ? 'focused-layout-review' : 'full-native-host', sourceHashes, bundleSha256: createHash('sha256').update(js).digest('hex'), desktop: '1280x900', mobile: '390x844', assetPreparationFailure, selectedAssetsMissing: assetReport.filter(item => !item.available).length, checks: {}, pageErrors: [], commandErrors: [] };
const url = `http://127.0.0.1:${server.address().port}/`;
const nativeState = page => page.locator('[data-hunt-native-x]');
const readNative = page => nativeState(page).evaluate(node => ({ x: Number(node.dataset.huntNativeX), elapsed: Number(node.dataset.huntNativeElapsed), health: Number(node.dataset.huntNativeHealth) }));
const listen = async page => {
  page.on('pageerror', error => report.pageErrors.push(error.message));
  await page.addInitScript(() => {
    window.__qaImageFailures = [];
    const descriptor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', { ...descriptor, set(value) {
      this.addEventListener('error', () => window.__qaImageFailures.push(value), { once: true }); descriptor.set.call(this, value);
    } });
  });
};
const awaitNative = async page => {
  await page.waitForFunction(() => Number(document.querySelector('[data-hunt-native-elapsed]')?.getAttribute('data-hunt-native-elapsed')) > .1 || document.querySelector('[data-hunt-authored-asset-errors]'), undefined, { timeout: 30000 });
  assert.equal(await page.locator('[data-hunt-authored-asset-errors]').count(), 0, 'required native actor images load');
};
const assertFieldDom = async page => {
  assert.equal(await page.getByText('Wristcomp · Journal de terrain', { exact: true }).count(), 0, 'no host-mission journal in this interception');
  await page.waitForFunction(() => [...document.images].filter(img => img.getClientRects().length).every(img => img.complete), undefined, { timeout: 10000 });
  assert.deepEqual(await page.locator('img').evaluateAll(images => images.filter(img => img.getClientRects().length && img.naturalWidth === 0).map(img => img.getAttribute('src'))), [], 'all displayed DOM images load');
};
try {
  // This real pre-field consequence remains independently reviewable if the
  // checkout lacks native actor images. It must not be reported as field QA.
  const hostMobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await listen(hostMobile);
  await hostMobile.goto(url); await hostMobile.getByRole('heading', { name: /présente la sommation/ }).waitFor();
  assert.equal(await hostMobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await hostMobile.screenshot({ path: resolve(out, 'summons-mobile.png'), fullPage: true });
  await hostMobile.getByRole('button', { name: 'Accepter la capture vivante', exact: true }).tap();
  await hostMobile.getByRole('heading', { name: 'Reddition acceptée', exact: true }).waitFor();
  const hostSurrender = await hostMobile.evaluate(() => window.__qaSave);
  assert.ok(hostSurrender.justice.detention); assert.equal(hostSurrender.enforcerPursuitV5.active.result.outcome, 'surrendered');
  report.checks.mobileSummonsNoOverflow = true; report.checks.preFieldSurrenderPersisted = true;
  await hostMobile.screenshot({ path: resolve(out, 'surrender-mobile.png'), fullPage: true });
  await hostMobile.reload(); await hostMobile.getByRole('heading', { name: 'Reddition acceptée', exact: true }).waitFor(); report.checks.preFieldSurrenderReload = true;
  report.commandErrors.push(...await hostMobile.evaluate(() => window.__qaCommandErrors ?? [])); await hostMobile.close();

  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }); await listen(page);
  await page.goto(url); await page.getByRole('heading', { name: /présente la sommation/ }).waitFor();
  await page.screenshot({ path: resolve(out, 'summons-desktop.png'), fullPage: true }); report.checks.announcedFacts = true;
  await page.getByRole('button', { name: 'Entrer dans le relais et chercher une sortie' }).click();
  await awaitNative(page);
  await assertFieldDom(page); report.checks.desktopFieldDom = true;
  const canvas = page.locator('canvas').first(); await canvas.focus(); const before = await readNative(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(start => Number(document.querySelector('[data-hunt-native-x]')?.getAttribute('data-hunt-native-x')) > start + 40, before.x, { timeout: 5000 });
  await page.keyboard.up('ArrowRight');
  const moved = await readNative(page); assert.ok(moved.x > before.x + 30, 'real keyboard locomotion'); report.checks.locomotion = { before, after: moved };
  await page.screenshot({ path: resolve(out, 'field-desktop.png'), fullPage: true });
  await page.keyboard.press('Escape'); await page.getByRole('button', { name: 'Reprendre', exact: true }).waitFor();
  assert.equal(await page.locator('[data-enforcer-pause-route-v5]').count(), 1, 'pause names this interception route');
  assert.equal(await page.getByText('Forge secondaire du Brasier', { exact: true }).count(), 0, 'no unrelated Cinder forge map');
  assert.equal(await page.getByText('Vue régionale · secteurs du trajet', { exact: true }).count(), 0, 'no unrelated campaign regional map');
  report.checks.pauseNamesOnlyInterception = true;
  const paused = await readNative(page); await page.waitForTimeout(800); assert.deepEqual(await readNative(page), paused); report.checks.pauseFreezes = true;
  await page.screenshot({ path: resolve(out, 'paused-desktop.png'), fullPage: true });
  if (!layoutReview) {
  const saved = await page.evaluate(() => window.__qaSave.enforcerPursuitV5.active.persistence);
  await page.reload(); await nativeState(page).waitFor();
  await page.waitForFunction(() => window.__qaSave?.enforcerPursuitV5?.active?.persistence?.elapsed >= 0);
  const afterReload = await page.evaluate(() => window.__qaSave.enforcerPursuitV5.active.persistence);
  assert.ok(afterReload.elapsed >= saved.elapsed); assert.equal(afterReload.snapshot.checkpoint.enforcerPursuitV5.runId, saved.snapshot.checkpoint.enforcerPursuitV5.runId);
  report.checks.sameRunReload = true;
  await page.waitForFunction(() => Number(document.querySelector('[data-hunt-native-elapsed]')?.getAttribute('data-hunt-native-elapsed')) >= 0);
  await page.locator('canvas').first().focus();
  if (!await page.getByRole('button', { name: 'Reprendre', exact: true }).isVisible()) await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Reprendre', exact: true }).waitFor();
  await page.evaluate(() => { window.__qaFailWrites = true; });
  await page.getByRole('button', { name: 'Se rendre · capture vivante et dossier', exact: true }).click();
  await page.getByRole('heading', { name: 'Interception figée', exact: true }).waitFor();
  await page.screenshot({ path: resolve(out, 'refused-write-desktop.png'), fullPage: true });
  const frozen = await readNative(page); await page.waitForTimeout(700); assert.deepEqual(await readNative(page), frozen);
  await page.evaluate(() => { window.__qaFailWrites = false; }); await page.getByRole('button', { name: 'Réessayer cet enregistrement', exact: true }).click();
  await page.getByRole('heading', { name: 'Reddition acceptée', exact: true }).waitFor();
  const captured = await page.evaluate(() => window.__qaSave);
  assert.ok(captured.justice.detention); assert.equal(captured.enforcerPursuitV5.active.result.outcome, 'surrendered');
  report.checks.refusedWriteFrozenThenSameRetry = true; report.checks.liveSurrender = true;
  await page.screenshot({ path: resolve(out, 'surrender-desktop.png'), fullPage: true });
  } else {
    await page.getByRole('button', { name: 'Se rendre · capture vivante et dossier', exact: true }).click();
    await page.getByRole('heading', { name: 'Reddition acceptée', exact: true }).waitFor();
    assert.equal(await page.getByText(/La poursuite commence au relais/).count(), 0, 'a native result clears the earlier field entry acknowledgement');
    report.checks.fieldDebriefNoStaleStartMessage = true;
    await page.screenshot({ path: resolve(out, 'debrief-phase-desktop.png'), fullPage: true });
  }
  report.commandErrors.push(...await page.evaluate(() => window.__qaCommandErrors ?? [])); await page.close();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await listen(mobile);
  await mobile.goto(url); await mobile.getByRole('heading', { name: /présente la sommation/ }).waitFor();
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await mobile.screenshot({ path: resolve(out, 'summons-mobile.png'), fullPage: true });
  await mobile.getByRole('button', { name: 'Entrer dans le relais et chercher une sortie' }).tap();
  await awaitNative(mobile);
  await assertFieldDom(mobile); report.checks.mobileFieldDom = true;
  await mobile.screenshot({ path: resolve(out, 'field-mobile.png'), fullPage: true });
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); report.checks.mobileNoOverflow = true; report.checks.mobileEntryTap = true;
  if (!layoutReview) {
  // The actual AI, not a fixture damage command, captures this idle hunter.
  await mobile.getByRole('heading', { name: 'Capture vivante confirmée', exact: true }).waitFor({ timeout: 120000 });
  const result = await mobile.evaluate(() => window.__qaSave.enforcerPursuitV5.active.result);
  assert.equal(result.outcome, 'captured'); assert.equal(result.playerHealth, 1); report.checks.nativeCaptorCapture = result;
  await mobile.screenshot({ path: resolve(out, 'capture-mobile.png'), fullPage: true });
  }
  report.commandErrors.push(...await mobile.evaluate(() => window.__qaCommandErrors ?? [])); await mobile.close();
  assert.deepEqual(report.pageErrors, []); assert.deepEqual(report.commandErrors, []); report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = error.stack ?? String(error);
  for (const [index, page] of browser.contexts().flatMap(context => context.pages()).entries()) {
    try { await page.screenshot({ path: resolve(out, `failure-${index}.png`), fullPage: true }); report.lastUi = (await page.locator('body').innerText()).slice(0, 10000); report.imageDecodeFailures = await page.evaluate(() => window.__qaImageFailures ?? []); report.commandErrors.push(...await page.evaluate(() => window.__qaCommandErrors ?? [])); } catch {}
  }
} finally {
  report.missingOptionalAssetRequests = [...missingRequests].sort(); report.servedAssetCount = servedAssets.size;
  await writeFile(resolve(out, layoutReview ? 'presentation-report.json' : 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, checks: report.checks, pageErrors: report.pageErrors, commandErrors: report.commandErrors, missingRequests: missingRequests.size, failure: report.failure }, null, 2));
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
if (report.status !== 'passed') process.exitCode = 1;
