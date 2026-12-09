/** Actual React sprite components in a small scene-clock fixture. This is not
 * a complete Homeworld playthrough or an artistic fidelity certification. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'production/freeroam-continuation-v251/homeworld-motion');
await mkdir(output, { recursive: true });
const bundle = await build({ stdin: { resolveDir: root, loader: 'tsx', contents: `
import React from 'react'; import {createRoot} from 'react-dom/client';
import Youth from './app/game/HomeworldYouthMotionV74';
import Chief from './app/game/HomeworldClanNpcSpriteV115';
import Watch from './app/game/HomeworldRegionalWatchV86';
import {HOMEWORLD_CLAN_NPC_SOURCES_V115} from './app/game/systems/homeworldClanCastingV115';
import {HOMEWORLD_REGIONS_V68} from './app/game/systems/homeworldRegionsV68';
const chief=HOMEWORLD_CLAN_NPC_SOURCES_V115[0], definition=HOMEWORLD_REGIONS_V68['storm-chain'];
const query={regionId:'storm-chain',clanName:definition.clan,resident:definition.residents.find(n=>n.id==='watcher-b')};
const host=createRoot(document.getElementById('root'));
const state={seconds:0,distance:0,reduced:false,playing:false};let previous=performance.now();
function render(){host.render(<><h1>Animations Homeworld — composants du jeu</h1>
<p>Horloge de scène, poses natives et points d’appui. Contrôle isolé ; aucune validation artistique 1:1.</p>
<nav><button onClick={()=>{state.seconds+=1.2;render();}}>Respiration suivante</button>
<button onClick={()=>{state.distance+=21;render();}}>Pas suivant</button>
<button onClick={()=>{state.reduced=!state.reduced;render();}}>Réduire les animations</button>
<button onClick={()=>{state.playing=!state.playing;previous=performance.now();render();}}>{state.playing?'Pause':'Lecture'}</button></nav>
<section className="row"><article data-case="youth-idle"><h2>Jeune · repos</h2><div className="ground"><Youth trainingKey="classic-balanced" height={170} seconds={state.seconds} moving={false} lastDirection="e" distanceWorld={state.distance} reducedMotion={state.reduced}/></div></article>
<article data-case="youth-walk"><h2>Jeune · marche native</h2><div className="ground"><Youth trainingKey="classic-balanced" height={170} seconds={state.seconds} moving lastDirection="e" velocity={{x:80,y:0}} distanceWorld={state.distance} reducedMotion={state.reduced}/></div></article>
<article data-case="chief"><h2>Chef de clan · repos</h2><div className="ground"><Chief npcId={chief.npcId} regionId={chief.regionId} height={180} seconds={state.seconds} reducedMotion={state.reduced}/></div></article>
<article data-case="guard"><h2>Sentinelle · repos</h2><div className="ground"><Watch query={query} seconds={state.seconds} reducedMotion={state.reduced}>{null}</Watch></div></article></section>
<output data-clock>{JSON.stringify(state)}</output></>);}
function loop(now){if(state.playing){const dt=Math.min(.05,(now-previous)/1000);state.seconds+=dt;state.distance+=80*dt;render();}previous=now;requestAnimationFrame(loop);}
render();requestAnimationFrame(loop);window.motionFixture={state,render};
` }, bundle: true, write: false, platform: 'browser', format: 'iife', target: 'es2022', jsx: 'automatic', logLevel: 'silent' });
const errors = [], missing = new Set(), results = [];
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;color:#e5e9d8;background:#18231e;font:16px Arial}h1{font-size:24px}p{color:#b9c9b8}nav{display:flex;gap:12px;margin:20px 0}button{padding:10px;background:#2c4635;color:#eff4df;border:1px solid #6c8d70;font:inherit}.row{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}article{height:310px;background:#26362b;border:1px solid #45614c;position:relative;overflow:hidden}h2{font-size:17px;text-align:center}.ground{position:absolute;left:50%;top:260px;width:0;height:0}.ground:after{content:'';position:absolute;left:-65px;width:130px;border-top:1px solid #6d9477;top:0}output{display:block;margin-top:22px;font:13px monospace}</style><div id="root"></div><script src="/qa.js"></script>`;
const publicRoot = resolve(root, 'public');
const server = createServer(async (req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end(html); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(bundle.outputFiles[0].text); }
  if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const file = resolve(publicRoot, '.' + decodeURIComponent((req.url ?? '').split('?')[0]));
  if (!file.startsWith(publicRoot + sep)) { res.writeHead(400); return res.end(); }
  try { const bytes = await readFile(file); res.setHeader('content-type', ({ '.png': 'image/png', '.webp': 'image/webp' })[extname(file)] ?? 'application/octet-stream'); res.end(bytes); }
  catch { missing.add(req.url); res.writeHead(404); res.end(); }
});
let browser;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
try {
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1300, height: 560 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error)));
  const settle = async () => { await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); await page.waitForLoadState('networkidle'); };
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await settle();
  const shot = id => page.locator('[data-case="' + id + '"]').screenshot();
  const youth0 = hash(await shot('youth-walk'));
  await page.getByRole('button', { name: 'Pas suivant', exact: true }).click(); await settle();
  assert.equal(await page.locator('[data-case="youth-walk"] [data-native-frame]').getAttribute('data-native-frame'), '1');
  assert.notEqual(hash(await shot('youth-walk')), youth0);
  results.push('A real native youth step changes both the selected authored frame and the browser pixels.');
  const chief0 = hash(await shot('chief')), guard0 = hash(await shot('guard'));
  const support = () => page.locator('[data-case="chief"] img').evaluate(image => {
    const style = getComputedStyle(image), origin = style.transformOrigin.split(' ').map(parseFloat), matrix = new DOMMatrix(style.transform);
    return { x: image.getBoundingClientRect().left + origin[0], y: image.getBoundingClientRect().top + origin[1] * matrix.d };
  });
  const pivot0 = await support();
  await page.getByRole('button', { name: 'Respiration suivante', exact: true }).click(); await settle();
  assert.notEqual(hash(await shot('chief')), chief0); assert.notEqual(hash(await shot('guard')), guard0);
  const pivot1 = await support(); assert.ok(Math.hypot(pivot1.x - pivot0.x, pivot1.y - pivot0.y) < .05);
  results.push('Chief and guard idle pixels change on the supplied clock; the chief ground pivot remains fixed within 0.05 CSS pixel.');
  await page.getByRole('button', { name: 'Lecture', exact: true }).click(); await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Pause', exact: true }).click(); await settle();
  const paused = hash(await page.locator('.row').screenshot()); await page.waitForTimeout(300);
  assert.equal(hash(await page.locator('.row').screenshot()), paused);
  results.push('Pausing the scene clock freezes all four component renders.');
  await page.getByRole('button', { name: 'Réduire les animations', exact: true }).click(); await settle();
  const reduced = hash(await page.locator('.row').screenshot());
  await page.getByRole('button', { name: 'Pas suivant', exact: true }).click();
  await page.getByRole('button', { name: 'Respiration suivante', exact: true }).click(); await settle();
  assert.equal(hash(await page.locator('.row').screenshot()), reduced);
  results.push('Reduced motion freezes both native walking and portrait breathing while scene inputs advance.');
  await page.getByRole('button', { name: 'Réduire les animations', exact: true }).click(); await settle();
  await page.screenshot({ path: resolve(output, 'components.png') });
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
  await writeFile(resolve(output, 'browser-report.json'), JSON.stringify({ status: 'PASS', viewport: { width: 1300, height: 560 },
    scope: 'Real isolated sprite components; no complete scene playthrough or canonical art certification.', results, errors, missing: [...missing], groundPivotDelta: Math.hypot(pivot1.x - pivot0.x, pivot1.y - pivot0.y) }, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', checks: results.length, errors, missing: [...missing] }));
} finally { await browser?.close(); await new Promise(done => server.close(done)); }
