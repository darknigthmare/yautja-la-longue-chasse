// Real NurseryPrologueScreen and repository art, with a persisted legacy V2 entry and checkpoint callback fixture.
// This complements the actual campaign-writer tests; it is not a full GameClient run.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const cwd = process.cwd(), run = promisify(execFile), out = resolve(process.env.BIRTH_QA_OUTPUT || 'work/life-paths-v2/birth');
await mkdir(out, { recursive: true });
const browserTemp = resolve(out, 'browser-tmp'); await mkdir(browserTemp, { recursive: true });
process.env.TMPDIR = browserTemp;
const profiles = [
 ['canopy', 'classic-balanced', 'classic', 'classic-jungle-screen'],
 ['arid', 'feral-balanced', 'feral', 'feral-prey-screen'],
 ['basalt', 'super-balanced', 'super', 'super-berserker-screen'],
 ['crags', 'classic-balanced', 'classic', 'hornhead-life-and-death'],
 ['cavern', 'classic-balanced', 'classic', 'alpha-neca-founder'],
 ['marsh', 'classic-balanced', 'classic', 'viper-serpent-clan'],
];
const artBundle = await build({ stdin: { contents: `import {nurseryArtSources,nurseryContinuityArtSourcesV72} from './app/game/nurseryRendering'; import {trainingNurseryArtV214,trainingYouthArtV214} from './app/game/trainingActorArtV214'; export default [...new Set(${JSON.stringify(profiles)}.flatMap(([,key])=>[...nurseryArtSources(trainingNurseryArtV214(key)), ...nurseryContinuityArtSourcesV72(trainingYouthArtV214(key).actors.player)]))];`, resolveDir: cwd, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
const sources = (await import('data:text/javascript;base64,' + Buffer.from(artBundle.outputFiles[0].text).toString('base64'))).default;
const files = new Map(), plates = {};
for (const src of sources) { const { stdout } = await run('git', ['-c', 'remote.origin.promisor=true', '-c', 'remote.origin.partialclonefilter=blob:none', 'show', `HEAD:public${src}`], { cwd, encoding: 'buffer', maxBuffer: 24 * 1024 * 1024 }); files.set(src, stdout); }
for (const [clan] of profiles) { const src = `/game/childhood/v2/clan-${clan}.webp`; plates[clan] = existsSync(resolve(cwd, `public${src}`)); if (plates[clan]) files.set(src, await readFile(resolve(cwd, `public${src}`))); }
const built = await build({ stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import Nursery from './app/game/NurseryPrologueScreen'; import {DEFAULT_CONTROL_BINDINGS} from './app/game/systems/controlBindings'; import {NURSERY_CONTROL_ACTIONS} from './app/game/systems/nurseryControls'; import {createNurseryPrologue,enableNurseryOpening,enableNurseryCohort} from './app/game/systems/nurseryPrologue'; import {enableNurseryContinuityV72} from './app/game/systems/nurseryContinuityV72'; import {enableBirthPreludeV1} from './app/game/systems/birthOriginsV1'; window.__birthKeys={prepare:DEFAULT_CONTROL_BINDINGS[NURSERY_CONTROL_ACTIONS.blade][0],wait:DEFAULT_CONTROL_BINDINGS[NURSERY_CONTROL_ACTIONS.dodge][0]}; const records=${JSON.stringify(profiles)}; const clan=new URLSearchParams(location.search).get('clan')||'canopy'; const [,key,body,morphology]=records.find(row=>row[0]===clan)||records[0]; const saveKey='birth-v2-'+clan; const checkpoint=JSON.parse(localStorage.getItem(saveKey)||'null')||enableBirthPreludeV1(enableNurseryOpening(enableNurseryCohort(enableNurseryContinuityV72(createNurseryPrologue()))),'O1',{bodyMorphId:body,morphologyProfileIdV185:morphology}); createRoot(document.getElementById('root')).render(<Nursery originId='O1' trainingKey={key} appearance={{bodyMorphId:body,morphologyProfileIdV185:morphology}} checkpoint={checkpoint} bindings={DEFAULT_CONTROL_BINDINGS} nextChapterReady soundEnabled={false} onCheckpoint={state=>{if(window.__qaFailSave)return false;localStorage.setItem(saveKey,JSON.stringify(state));return true;}} onComplete={async()=>true} onExit={()=>{}}/>);`, resolveDir: cwd, loader: 'tsx' }, bundle: true, jsx: 'automatic', minify: true, define: { 'process.env.NODE_ENV': '"production"' }, write: false, format: 'esm', platform: 'browser', loader: { '.css': 'local-css' }, outdir: '/tmp/birth-clans-ui-memory', logLevel: 'silent' });
const js = built.outputFiles.find(file => file.path.endsWith('.js')).contents, css = built.outputFiles.find(file => file.path.endsWith('.css')).contents;
const server = createServer((req, res) => {
 const path = new URL(req.url, 'http://localhost').pathname;
 if (path === '/app.js') { res.writeHead(200, { 'content-type': 'application/javascript' }); res.end(js); return; }
 if (path === '/app.css') { res.writeHead(200, { 'content-type': 'text/css' }); res.end(css); return; }
 if (files.has(path)) { res.writeHead(200, { 'content-type': path.endsWith('.webp') ? 'image/webp' : 'image/png' }); res.end(files.get(path)); return; }
 if (path === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#100b09;color:#efdfc4;font-family:sans-serif}</style><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script>'); return; }
 res.writeHead(404); res.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`, errors = [], reports = [];
let browser = null;
const launchBrowser = () => chromium.launch({ executablePath: process.env.BIRTH_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
try {
 for (const [clan] of profiles.filter(row => !process.env.BIRTH_QA_CLANS || process.env.BIRTH_QA_CLANS.split(',').includes(row[0]))) {
  console.log('Checking childhood scene', clan); browser = await launchBrowser();
  const mobile = clan === 'marsh';
  const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }, hasTouch: mobile, isMobile: mobile });
  page.on('pageerror', error => errors.push(error.message)); await page.goto(url + '/?clan=' + clan);
  const canvas = page.locator('canvas'); await page.locator(`canvas[data-birth-clan="${clan}"][data-nursery-phase="prompt"]`).waitFor();
  if (plates[clan]) await page.locator('canvas[data-birth-art="plate"]').waitFor();
  await canvas.focus(); await page.keyboard.press('ArrowRight', { delay: 100 });
  assert.equal(await page.locator('[data-birth-choice]').count(), 2);
  await page.locator('[data-birth-choice="0"]').click();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.birthPosition === '0');
  const move = async target => { for (let limit = 0; limit < 80; limit++) { const position = Number(await canvas.getAttribute('data-birth-position')); if (position === target) return; const command = page.locator(`[data-birth-move="${position < target ? 'right' : 'left'}"]`); if (await command.isDisabled()) { if (mobile) await page.locator('[data-birth-wait]').tap(); else await page.locator('[data-birth-wait]').click(); } else if (mobile) await command.tap(); else await command.click(); await page.waitForTimeout(35); } throw new Error('Movement did not reach ' + target); };
  if (clan === 'canopy') {
   await page.evaluate(() => { window.__qaFailSave = true; }); await page.locator('[data-birth-move="right"]').click();
   assert.equal(await canvas.getAttribute('data-birth-position'), '0');
   await page.evaluate(() => { window.__qaFailSave = false; });
  }
  await move(1); await page.locator('[data-birth-act]').click(); await page.waitForFunction(() => document.querySelector('canvas').dataset.birthStep === '1');
  const feature = clan === 'basalt' ? 1 : ['canopy', 'cavern'].includes(clan) ? 2 : 3;
  await move(feature);
  if (clan === 'canopy') { await move(3); assert(await page.locator('[data-birth-move="right"]').isDisabled()); await move(feature); }
  if (clan === 'canopy') { await canvas.focus(); await page.waitForTimeout(100); await page.keyboard.press(await page.evaluate(() => window.__birthKeys.prepare), { delay: 100 }); }
  else if (mobile) await page.locator('[data-birth-prepare]').tap();
  else await page.locator('[data-birth-prepare]').click();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.birthPrepared === 'true');
  await page.reload(); await page.locator(`canvas[data-birth-clan="${clan}"][data-birth-prepared="true"]`).waitFor();
  assert.equal(await canvas.getAttribute('data-birth-step'), '1');
  await move(5); await page.locator('[data-birth-act]').click(); await page.waitForFunction(() => document.querySelector('canvas').dataset.birthStep === '2');
  if (plates[clan]) await page.locator('canvas[data-birth-art="plate"]').waitFor();
  await page.screenshot({ path: resolve(out, `clan-${clan}.png`), fullPage: true });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (mobile) assert((await page.locator('[data-birth-move]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height))).every(height => height >= 44));
  await move(7); await page.locator('[data-birth-act]').click(); await page.locator('[data-birth-continue]').click();
  await page.waitForFunction(() => !document.querySelector('[data-birth-prelude-v1]'));
  assert(await page.locator('[data-nursery-story-card]').count());
  reports.push({ clan, preparation: true, reloadIdentityAndPreparation: true, threeGestures: true, nativeNurseryHandoff: true, imageLoaded: plates[clan], verifiedCanvasArt: plates[clan] ? 'plate' : 'geometry', viewport: mobile ? '390x844' : '1280x900' });
  await page.close(); await browser.close(); browser = null;
 }
 assert.deepEqual(errors, []);
 const report = { softwareCanvas: true, scope: 'Real NurseryPrologueScreen and real nursery sprites, fixture checkpoint callback; real save writer tested separately. Six original locations, no full new-game flow.', reports, pageErrors: errors, refusedSaveKeepsPosition: reports.some(row => row.clan === 'canopy') ? true : null, arrowsDoNotChoose: true, mobileNoOverflow: reports.some(row => row.clan === 'marsh') ? true : null, keyboardPreparation: reports.some(row => row.clan === 'canopy') ? true : null, touchPreparationAndWaiting: reports.some(row => row.clan === 'marsh') ? true : null };
 await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2)); console.log('QA SUCCESS', JSON.stringify(report));
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
