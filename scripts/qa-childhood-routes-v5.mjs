// Real NurseryPrologueScreen, reducers and native sprites in Chromium. The
// checkpoint callback is a local-storage fixture, not a complete GameClient run.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile, readFile, mkdtemp, rm, appendFile, statfs } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { createHash } from 'node:crypto';
import { freemem } from 'node:os';
import sharp from 'sharp';
import { childhoodRouteDriverV5 } from '../tests/helpers/childhood-routes-v5.mjs';

const cwd = process.cwd(), run = promisify(execFile), out = resolve(process.env.CHILDHOOD_QA_OUTPUT || 'work/life-paths-v5/childhood');
await mkdir(out, { recursive: true });
const browserTemp = resolve(cwd, 'work/life-paths-v5/childhood-browser-tmp'); await mkdir(browserTemp, { recursive: true }); process.env.TMPDIR = browserTemp;
const profiles = [
  ['canopy', 'classic-balanced', 'classic', 'classic-jungle-screen'],
  ['arid', 'feral-balanced', 'feral', 'feral-prey-screen'],
  ['basalt', 'super-balanced', 'super', 'super-berserker-screen'],
  ['crags', 'classic-balanced', 'classic', 'hornhead-life-and-death'],
  ['cavern', 'classic-balanced', 'classic', 'alpha-neca-founder'],
  ['marsh', 'classic-balanced', 'classic', 'viper-serpent-clan'],
];
const selected = profiles.filter(row => !process.env.CHILDHOOD_QA_CLANS || process.env.CHILDHOOD_QA_CLANS.split(',').includes(row[0]));
assert(selected.length > 0, 'At least one known clan must be selected for the browser recipe.');
const dataBundle = await build({ stdin: { contents: `
import {nurseryArtSources,nurseryContinuityArtSourcesV72} from './app/game/nurseryRendering';
import {trainingNurseryArtV214,trainingYouthArtV214} from './app/game/trainingActorArtV214';
import {nurserySceneArtSourcesV4} from './app/game/nurserySceneArtV4';
export * from './app/game/systems/childhoodChaptersV3';
export * from './app/game/systems/childhoodRoutesV5';
export {birthClanIdentityV2} from './app/game/systems/birthClansV2';
export const budgets=['classic-balanced','feral-balanced','super-balanced'].map(key=>({key,foyer:nurserySceneArtSourcesV4(trainingNurseryArtV214(key),trainingYouthArtV214(key).actors.player,'foyer'),complete:nurserySceneArtSourcesV4(trainingNurseryArtV214(key),trainingYouthArtV214(key).actors.player,'complete')}));
export const sources=[...new Set(${JSON.stringify(selected)}.flatMap(([,key])=>[...nurseryArtSources(trainingNurseryArtV214(key)),...nurseryContinuityArtSourcesV72(trainingYouthArtV214(key).actors.player)]))];
`, resolveDir: cwd, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
const data = await import('data:text/javascript;base64,' + Buffer.from(dataBundle.outputFiles[0].text).toString('base64'));
const files = new Map(), assetRoots = [cwd, ...(process.env.CHILDHOOD_QA_ASSET_ROOTS || '').split(':').filter(Boolean)];
const { stdout: tree } = await run('git', ['ls-tree', '-r', 'HEAD', '--', ...data.sources.map(src => `public${src}`), ...selected.flatMap(([clan]) => [`public/game/childhood/v2/clan-${clan}.webp`, `public/game/childhood/v3/clan-${clan}-grounds.webp`])], { cwd });
const expected = new Map(tree.trim().split('\n').filter(Boolean).map(line => { const [meta, path] = line.split('\t'); return [path.slice(6), meta.split(' ')[2]]; }));
const exactLocal = async src => {
  for (const root of assetRoots) {
    const path = resolve(root, `public${src}`); if (!existsSync(path)) continue;
    if (!expected.has(src)) return path;
    const bytes = await readFile(path), sha = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    if (sha === expected.get(src)) return path;
  }
  return null;
};
for (const src of data.sources) {
  const local = await exactLocal(src);
  if (local) files.set(src, { local });
  else { const { stdout } = await run('git', ['show', `HEAD:public${src}`], { cwd, encoding: 'buffer', maxBuffer: 24 * 1024 * 1024 }); files.set(src, { bytes: stdout }); }
}
for (const [clan] of selected) for (const src of [`/game/childhood/v2/clan-${clan}.webp`, `/game/childhood/v3/clan-${clan}-grounds.webp`]) {
  const local = await exactLocal(src);
  assert(local, `The actual childhood plate must exist for this browser recipe: ${src}`); files.set(src, { local });
}
const dimensions = new Map();
for (const [src, file] of files) { const metadata = await sharp(file.local || file.bytes).metadata(); dimensions.set(src, { width: metadata.width, height: metadata.height, rgbaBytes: metadata.width * metadata.height * 4 }); }
const sourceBudgets = data.budgets.filter(budget => selected.some(row => row[1] === budget.key)).map(budget => ({ key: budget.key, foyerImages: budget.foyer.length, completeImages: budget.complete.length, foyerRgbaBytes: budget.foyer.reduce((sum, src) => sum + dimensions.get(src).rgbaBytes, 0), completeRgbaBytes: budget.complete.reduce((sum, src) => sum + dimensions.get(src).rgbaBytes, 0) }));
const built = await build({ stdin: { contents: `
import React from 'react'; import {createRoot} from 'react-dom/client';
import Nursery from './app/game/NurseryPrologueScreen';
import {DEFAULT_CONTROL_BINDINGS} from './app/game/systems/controlBindings';
import {NURSERY_CONTROL_ACTIONS} from './app/game/systems/nurseryControls';
import {replayChildhoodChaptersV3} from './app/game/systems/childhoodChaptersV3';
const records=${JSON.stringify(profiles)}, clan=new URLSearchParams(location.search).get('clan')||'canopy';
const [,key,body,morphology]=records.find(row=>row[0]===clan)||records[0]; const saveKey='childhood-v5-'+clan;
const checkpoint=JSON.parse(localStorage.getItem(saveKey)||'null');
window.__childhoodRead=()=>{const birth=JSON.parse(localStorage.getItem(saveKey)||'null')?.opening?.birthPreludeV1;return birth?.version===2&&birth.chaptersV3?replayChildhoodChaptersV3(birth.identity,birth.chaptersV3):null;};
window.__childhoodRaw=()=>JSON.parse(localStorage.getItem(saveKey)||'null');
window.__childhoodKeys={observe:DEFAULT_CONTROL_BINDINGS[NURSERY_CONTROL_ACTIONS.blade][0],signal:DEFAULT_CONTROL_BINDINGS[NURSERY_CONTROL_ACTIONS.pickup][0],wait:DEFAULT_CONTROL_BINDINGS[NURSERY_CONTROL_ACTIONS.dodge][0],prepare:DEFAULT_CONTROL_BINDINGS[NURSERY_CONTROL_ACTIONS.light][0],route:DEFAULT_CONTROL_BINDINGS[NURSERY_CONTROL_ACTIONS.throw][0]};
createRoot(document.getElementById('root')).render(<Nursery originId='O1' trainingKey={key} appearance={{bodyMorphId:body,morphologyProfileIdV185:morphology}} checkpoint={checkpoint} bindings={DEFAULT_CONTROL_BINDINGS} nextChapterReady soundEnabled={false}
  onCheckpoint={state=>{if(window.__qaFailSave)return false;localStorage.setItem(saveKey,JSON.stringify(state));return true;}} onComplete={async()=>true} onExit={()=>{}}/>);
`, resolveDir: cwd, loader: 'tsx' }, bundle: true, jsx: 'automatic', minify: !process.env.CHILDHOOD_QA_DIAGNOSTICS, define: { 'process.env.NODE_ENV': '"production"' }, write: false,
  format: 'esm', platform: 'browser', loader: { '.css': 'local-css' }, outdir: '/tmp/childhood-ui-memory', logLevel: 'silent' });
const js = built.outputFiles.find(file => file.path.endsWith('.js')).contents, css = built.outputFiles.find(file => file.path.endsWith('.css')).contents;
const assetFailures = [];
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/app.js') { res.writeHead(200, { 'content-type': 'application/javascript' }); res.end(js); return; }
  if (path === '/app.css') { res.writeHead(200, { 'content-type': 'text/css' }); res.end(css); return; }
  if (files.has(path)) {
    try { const file = files.get(path), bytes = file.bytes || await readFile(file.local); res.writeHead(200, { 'content-type': path.endsWith('.webp') ? 'image/webp' : 'image/png' }); res.end(bytes); }
    catch (error) { assetFailures.push({ path, error: String(error) }); res.writeHead(500); res.end(); } return;
  }
  if (path === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#100b09;color:#efdfc4;font-family:sans-serif}</style><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`, errors = [], reports = [];
let context, profileDir;
let sampling = false;
const memoryTimer = process.env.CHILDHOOD_QA_DIAGNOSTICS ? setInterval(async () => {
  if (sampling) return; sampling = true;
  try { const tmp = await statfs('/tmp'); await appendFile(resolve(out, 'resources.jsonl'), JSON.stringify({ at: new Date().toISOString(), nodeRss: process.memoryUsage().rss,
    systemFree: freemem(), tmpFree: tmp.bavail * tmp.bsize }) + '\n'); } finally { sampling = false; }
}, 500) : null;
try {
  for (const [clan] of selected) {
    console.log('Playing childhood chapters', clan);
    const mobile = clan === 'marsh', reduce = clan === 'basalt', requestedImages = new Set();
    profileDir = await mkdtemp(resolve(browserTemp, `${clan}-`));
    let page, canvas;
    const openPage = async () => {
      context = await chromium.launchPersistentContext(profileDir, { executablePath: process.env.CHILDHOOD_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : existsSync('/usr/lib/chromium/chromium') ? '/usr/bin/chromium' : undefined), headless: true,
        viewport: mobile ? { width: 390, height: 844 } : { width: 1024, height: 768 }, hasTouch: mobile, isMobile: mobile,
        args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-background-networking', '--disk-cache-size=1', '--media-cache-size=1'] });
      page = context.pages()[0] || await context.newPage(); canvas = page.locator('canvas');
      page.on('pageerror', error => { errors.push(error.stack || error.message); console.error('PAGE ERROR', error.stack || error.message); });
      page.on('request', request => { if (/\.(png|webp)$/.test(new URL(request.url()).pathname)) requestedImages.add(new URL(request.url()).pathname); });
      await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
      await page.addInitScript(() => { window.__qaPad = null; Object.defineProperty(navigator, 'getGamepads', { value: () => window.__qaPad ? [window.__qaPad] : [] }); });
      await page.goto(url + '/?clan=' + clan);
    };
    // Close the actual browser before reopening its on-disk local storage. This
    // exercises persisted resume without overlapping two decoded atlas banks.
    const reopenCheckpoint = async scene => {
      const before = await page.evaluate(() => window.__childhoodRead());
      const rawBefore = await page.evaluate(() => window.__childhoodRaw());
      await context.close(); context = null; await openPage();
      await page.locator(`[data-childhood-chapters-v3="${scene.id}"]`).waitFor();
      assert.deepEqual(await page.evaluate(() => window.__childhoodRead()), before);
      await page.locator('canvas[data-childhood-art="plate"]').waitFor();
      assert.equal(await canvas.getAttribute('data-childhood-gesture'), 'none', 'Resume must not replay an old completed gesture');
      assert.deepEqual(await page.evaluate(() => window.__childhoodRaw()), rawBefore, 'Reopening must preserve the persisted checkpoint before the actor bank is ready');
      // The chapter plate loads independently of the five decoded foyer images.
      // Keep the immediate gesture check above, then require the real bank to finish.
      await page.locator('canvas[data-childhood-art="plate"][data-nursery-art-scope="foyer"][data-nursery-loaded-images="5"]')
        .waitFor({ state: 'visible', timeout: 25000 });
      assert.equal(await canvas.getAttribute('data-childhood-gesture'), 'none', 'Loading the actor bank must not replay a completed gesture');
      assert.deepEqual(await page.evaluate(() => window.__childhoodRead()), before, 'Actor image loading must not advance the resumed chapter');
      assert.deepEqual(await page.evaluate(() => window.__childhoodRaw()), rawBefore, 'Actor image loading must not rewrite the persisted checkpoint');
      assert.equal(await canvas.getAttribute('data-nursery-art-scope'), 'foyer');
      assert.equal(await canvas.getAttribute('data-nursery-loaded-images'), '5');
    };
    await openPage(); await page.locator(`canvas[data-birth-clan="${clan}"][data-nursery-phase="prompt"]`).waitFor();
    assert.equal(await canvas.getAttribute('data-nursery-art-scope'), 'foyer'); assert.equal(await canvas.getAttribute('data-nursery-loaded-images'), '5');
    await page.locator('[data-birth-choice="0"]').click();
    const oldMove = async target => { for (let limit = 0; limit < 80; limit++) {
      const position = Number(await canvas.getAttribute('data-birth-position')); if (position === target) return;
      const button = page.locator(`[data-birth-move="${position < target ? 'right' : 'left'}"]`);
      await (await button.isDisabled() ? page.locator('[data-birth-wait]') : button).click(); await page.waitForTimeout(35);
    } throw new Error('Birth movement never reached ' + target); };
    await oldMove(1); await page.locator('[data-birth-act]').click();
    await oldMove(clan === 'basalt' ? 1 : ['canopy', 'cavern'].includes(clan) ? 2 : 3); await page.locator('[data-birth-prepare]').click();
    await oldMove(5); await page.locator('[data-birth-act]').click(); await oldMove(7); await page.locator('[data-birth-act]').click();
    await page.locator('[data-birth-continue]').click(); await page.locator('[data-childhood-chapters-v3]').waitFor();
    const identity = data.birthClanIdentityV2('O1', { bodyMorphId: profiles.find(row => row[0] === clan)[2], morphologyProfileIdV185: profiles.find(row => row[0] === clan)[3] });
    const view = () => page.evaluate(() => window.__childhoodRead());
    const restored = new Set(), captures = new Set(), played = [], routeReports = [];
    let refusedPreparation = false, keyboardPreparation = false, keyboardObservation = false, gamepadJunction = false, pauseRouteInterpolation = false, junctionReceptions = 0;
    const snapshot = async (scene, label) => {
      const key = `${scene.id}-${label}`; if (captures.has(key)) return;
      await page.screenshot({ path: resolve(out, `${key}.png`), fullPage: true }); captures.add(key);
    };
    const resumeOnce = async (scene, label) => {
      const key = `${scene.id}-${label}`; if (restored.has(key)) return;
      await reopenCheckpoint(scene); restored.add(key);
      assert.equal(await canvas.getAttribute('data-childhood-rules'), 'v5');
      assert.equal((await page.evaluate(() => window.__childhoodRaw())).opening.birthPreludeV1.chaptersV3.version, 2);
    };
    const command = async name => {
      const before = await view(), scene = data.childhoodSceneV3(identity, before);
      const raw = await page.evaluate(() => window.__childhoodRaw());
      const expectedEntry = data.actChildhoodChaptersV3(identity, raw.opening.birthPreludeV1.chaptersV3, name);
      assert(expectedEntry, `${clan}: invalid requested command ${name}`);
      const expected = data.replayChildhoodChaptersV3(identity, expectedEntry);
      const button = page.locator(`[data-childhood-command="${name}"]`);
      assert(await button.isEnabled(), `${clan}: disabled ${name} at ${JSON.stringify(before)}`);
      if (clan === 'canopy' && name === 'prepare-route' && !refusedPreparation) {
        await page.evaluate(() => { window.__qaFailSave = true; }); await button.click(); await page.waitForTimeout(70);
        assert.deepEqual(await view(), before); assert.deepEqual(await page.evaluate(() => window.__childhoodRaw()), raw);
        await page.getByRole('alert').waitFor(); await page.evaluate(() => { window.__qaFailSave = false; }); refusedPreparation = true;
      }
      if (clan === 'canopy' && name === 'prepare-route' && !keyboardPreparation) {
        await canvas.focus(); await page.keyboard.press(await page.evaluate(() => window.__childhoodKeys.prepare), { delay: 90 }); keyboardPreparation = true;
      } else if (clan === 'canopy' && name === 'observe' && !keyboardObservation) {
        await canvas.focus(); await page.keyboard.press(await page.evaluate(() => window.__childhoodKeys.observe), { delay: 90 }); keyboardObservation = true;
      } else if (clan === 'canopy' && name === 'change-route' && !gamepadJunction) {
        await page.evaluate(() => { window.__qaPad = { connected: true, mapping: 'standard', axes: [0,0,0,0], buttons: Array.from({length: 17}, () => ({pressed:false,value:0,touched:false})) }; });
        await page.waitForTimeout(80); await page.evaluate(() => { window.__qaPad.buttons[5].pressed = true; }); await page.waitForTimeout(70);
        await page.evaluate(() => { window.__qaPad.buttons[5].pressed = false; }); gamepadJunction = true;
      } else if (mobile) await button.tap(); else await button.click();
      if (clan === 'canopy' && name === 'change-route' && !pauseRouteInterpolation) {
        await page.getByRole('button', { name: 'Pause et commandes', exact: true }).click();
        await page.getByRole('dialog', { name: 'Prologue en pause' }).waitFor(); await page.waitForTimeout(45);
        const frozen = await canvas.evaluate(node => ({ x: node.dataset.childhoodVisualX, lane: node.dataset.childhoodVisualLane, tick: node.dataset.childhoodVisualTick, gesture: node.dataset.childhoodGestureTick }));
        await page.keyboard.press('ArrowRight'); await page.waitForTimeout(160);
        assert.deepEqual(await view(), expected);
        assert.deepEqual(await canvas.evaluate(node => ({ x: node.dataset.childhoodVisualX, lane: node.dataset.childhoodVisualLane, tick: node.dataset.childhoodVisualTick, gesture: node.dataset.childhoodGestureTick })), frozen);
        assert.equal(await page.locator('[data-childhood-command="change-route"]').isVisible(), false);
        await page.getByRole('button', { name: 'Reprendre le prologue', exact: true }).click(); pauseRouteInterpolation = true;
      }
      await page.waitForTimeout(name === 'signal' ? 630 : name === 'change-route' ? 230 : 180);
      assert.deepEqual(await view(), expected, `${scene.id}: actual UI checkpoint for ${name}`);
      if (expected.phase !== 'complete') {
        assert.equal(await canvas.getAttribute('data-childhood-lane'), String(expected.fieldV5.lane));
        assert.equal(await canvas.getAttribute('data-childhood-prepared'), String(expected.fieldV5.prepared));
        assert(Math.abs(Number(await canvas.getAttribute('data-childhood-visual-lane')) - expected.fieldV5.lane) < .02);
      }
      if (name === 'prepare-route') { await snapshot(scene, 'preparation'); await resumeOnce(scene, 'preparation'); }
      if (name === 'change-route' && expected.fieldV5.lane === 1) {
        if (before.allyJoined) assert.equal(expected.fieldV5.allyLane, before.fieldV5.allyLane, 'No companion teleport at the player route choice');
        await snapshot(scene, expected.carrying ? 'cargo-route' : 'upper-route'); await resumeOnce(scene, expected.carrying ? 'cargo-route' : 'junction');
      }
      if (name === 'signal' && before.allyJoined) {
        assert.equal(Math.abs(expected.allyX - before.allyX) + Math.abs(expected.fieldV5.allyLane - before.fieldV5.allyLane), 1);
        if (before.fieldV5.allyLane !== expected.fieldV5.allyLane) { junctionReceptions++; await snapshot(scene, 'partner-junction'); await resumeOnce(scene, 'partner-junction'); }
      }
      if (name === 'act' && expected.task === 1 && before.task === 0) await resumeOnce(scene, 'first-task');
      if (name === 'act' && !before.carrying && expected.carrying) await resumeOnce(scene, 'cargo');
      if (name === 'observe') await snapshot(scene, 'observation');
      if (expected.phase === 'return' && data.childhoodCanReportV3(expected)) {
        await snapshot(scene, 'return'); await resumeOnce(scene, 'return');
      }
      if (name === 'report') {
        assert.match(expected.message, /Trajet parcouru/); assert.equal(expected.fieldV5.usedRoutes, 3, 'Both actual ways were traversed');
        await snapshot(scene, 'report'); await resumeOnce(scene, 'report'); routeReports.push({ scene: scene.id, usedRoutes: expected.fieldV5.usedRoutes, prepared: expected.fieldV5.prepared, summary: expected.message });
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (mobile) assert((await page.locator('[data-childhood-command]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height))).every(height => height >= 44));
    };
    const driver = childhoodRouteDriverV5(data, identity, view, command);
    for (let chapter = 0; chapter < 2; chapter++) {
      const scene = data.childhoodSceneV3(identity, await view());
      await driver.finishChapter(scene.mode === 'cargo' ? 'main' : 'alternate', scene.mode === 'cargo' ? 'alternate' : 'main', true);
      played.push(scene.id);
    }
    await page.waitForFunction(() => !document.querySelector('[data-childhood-chapters-v3]'));
    assert.equal((await view()).phase, 'complete'); await page.locator('[data-nursery-story-card]').waitFor(); await page.locator('canvas[data-nursery-art-scope="complete"]').waitFor();
    assert.equal((await page.evaluate(() => window.__childhoodRaw())).opening.birthPreludeV1.chaptersV3.version, 2);
    reports.push({ clan, played, rulesVersion: 2, realComponentAndCommands: true, routeReports, restored: [...restored], junctionReceptions,
      viewport: mobile ? '390x844' : '1024x768', noOverflow: true, touch: mobile, keyboardPreparation, keyboardObservation, refusedPreparation, pauseRouteInterpolation, gamepadJunction, reducedMotion: reduce, foyerBankImages: 5 });
    await context.close(); context = null; await rm(profileDir, { recursive: true }); profileDir = null;
  }
  assert.deepEqual(errors, []); assert.deepEqual(assetFailures, []);
  const report = { status: 'PASS', scope: 'Real NurseryPrologueScreen, V5 version-two routes and real native atlases with a local-storage checkpoint fixture. Both physical ways traversed in every sortie. Not a complete GameClient/new-game playthrough.', resumeMethod: 'Complete Chromium close and reopen using the same on-disk browser profile, without replacing the saved checkpoint.', softwareCanvas: true, sourceBudgets, decodedBudgetNote: 'Width × height × four bytes for one RGBA buffer, excluding the current backdrop. This is not a measured browser RSS and does not establish the V3 crash cause.', reports, pageErrors: errors, assetFailures };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2)); console.log('QA SUCCESS', JSON.stringify(report));
} finally { if (memoryTimer) clearInterval(memoryTimer); await context?.close(); if (profileDir) await rm(profileDir, { recursive: true }); await new Promise(resolve => server.close(resolve)); }
