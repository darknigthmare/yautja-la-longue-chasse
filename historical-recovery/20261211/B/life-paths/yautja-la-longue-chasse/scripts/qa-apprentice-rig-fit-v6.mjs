/** Native apprentice rigs, with the application's actual CSS and no equipment.
 * Baseline mode records the CSS sizing defect; normal mode enforces registered
 * geometry. Neither mode edits appearances, source artwork or fit profiles. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
import { chromium } from 'playwright-core';

const root = process.cwd(), baseline = process.env.APPRENTICE_RIG_QA_BASELINE === '1';
const out = resolve(process.env.APPRENTICE_RIG_QA_OUTPUT || 'docs/qa/life-paths-v6-20261210/apprentice-fit');
await mkdir(out, { recursive: true });
const sha256 = value => createHash('sha256').update(value).digest('hex');
const gitOid = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
const sources = ['app/game/HunterRigPreview.tsx', 'app/game/hunterVisuals.ts', 'app/game/biomaskFitProfilesV1.ts',
  'app/game/data/biomaskFitCatalogueV1.json', 'app/game/data/biomaskSocket.json', 'app/game/hunterRig.ts',
  'app/game/hunterHeadArtV62.ts', 'app/game/systems/apprenticeRosterV2.ts', 'app/game/systems/acolyteProfilesV1.ts',
  'app/game/homeworldTraversalAvatarV246.ts', 'app/globals.css', 'scripts/qa-apprentice-rig-fit-v6.mjs'];
const hashes = async () => Object.fromEntries(await Promise.all(sources.map(async path => [path, sha256(await readFile(path))])));
const sourceHashes = await hashes();
const packed = await build({ stdin: { contents: `
export {default as Rig} from './app/game/HunterRigPreview';
export {APPRENTICE_ROSTER_V2,apprenticeAppearanceV2} from './app/game/systems/apprenticeRosterV2';
export {hunterMaskFitV1} from './app/game/hunterVisuals';
`, resolveDir: root, loader: 'tsx' }, bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'], loader: { '.css': 'empty' }, logLevel: 'silent' });
const require = createRequire(import.meta.url), loaded = { exports: {} };
new Function('require', 'module', 'exports', packed.outputFiles[0].text)(require, loaded, loaded.exports);
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
const { Rig, APPRENTICE_ROSTER_V2, apprenticeAppearanceV2, hunterMaskFitV1 } = loaded.exports;
const rows = APPRENTICE_ROSTER_V2.map(person => ({ id: person.id, name: person.name,
  appearance: apprenticeAppearanceV2(person.id), fit: hunterMaskFitV1(apprenticeAppearanceV2(person.id)) }));
assert.equal(rows.length, 20);
const selected = new Set();
for (const row of rows) for (const maskWorn of [false, true]) {
  const html = renderToStaticMarkup(React.createElement(Rig, { appearance: row.appearance,
    armorId: 'scout', weaponIds: [], gearIds: [], showArmor: false, showNativeArmor: false,
    showGauntlet: false, maskWorn, pose: 'idle', phase: 0, speed: 0, facing: 1, size: 512 }))
    .replaceAll('&quot;', '"').replaceAll('&#x27;', "'");
  for (const match of html.matchAll(/\/game\/[^\s"'<>);]+/g)) selected.add('public' + match[0]);
}
const tracked = execFileSync('git', ['ls-tree', '-r', 'HEAD', '--', ...selected], { encoding: 'utf8' }).trim()
  .split('\n').filter(Boolean).map(line => { const [meta, path] = line.split('\t'); return { path, gitBlob: meta.split(/\s+/)[2] }; });
assert.equal(tracked.length, selected.size, 'all native sources are tracked');
assert.ok(tracked.length < 280, 'bounded apprentice resources');
const missing = [], assetFailures = [], exec = promisify(execFile);
for (const row of tracked) {
  if (!existsSync(row.path)) missing.push(row);
  else assert.equal(gitOid(await readFile(row.path)), row.gitBlob, 'unaltered source ' + row.path);
}
console.log(`Twenty native profiles: ${tracked.length} exact images, ${missing.length} missing locally.`);
if (missing.length && process.env.APPRENTICE_RIG_QA_FETCH_ASSETS === '1') {
  const queue = [...missing]; let bytes = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const row = queue.shift();
      try {
        const { stdout } = await exec('git', ['show', `HEAD:${row.path}`], { encoding: 'buffer', timeout: 15000,
          maxBuffer: 8 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
        bytes += stdout.length; assert.ok(bytes < 64 * 1024 * 1024, 'bounded native art materialization');
        assert.equal(gitOid(stdout), row.gitBlob); await mkdir(dirname(row.path), { recursive: true }); await writeFile(row.path, stdout);
      } catch (error) { assetFailures.push({ path: row.path, error: String(error.message).slice(0, 180) }); }
    }
  }));
}
const assets = await Promise.all(tracked.map(async row => {
  if (!existsSync(row.path)) return { ...row, available: false };
  const bytes = await readFile(row.path); return { ...row, available: true, bytes: bytes.length,
    matchesGitBlob: gitOid(bytes) === row.gitBlob, sha256: sha256(bytes) };
}));
await writeFile(resolve(out, 'selected-assets.json'), JSON.stringify(assets, null, 2) + '\n');
assert.equal(assets.filter(row => !row.available).length, 0, 'selected images must be available; enable explicit asset fetch if needed');
const files = await build({ stdin: { contents: `
import React from 'react'; import {createRoot} from 'react-dom/client';
import Rig from './app/game/HunterRigPreview';
import {hunterMaskFitV1} from './app/game/hunterVisuals';
import {solveHunterRig} from './app/game/hunterRig';
import {traversalAvatarLayersV246} from './app/game/homeworldTraversalAvatarV246';
const people=${JSON.stringify(rows)};
function View({row,maskWorn=true,pose='idle',facing=1,full=false}){
 return <div data-case={row.id} data-worn={maskWorn?'yes':'no'} data-pose={pose} data-facing={facing} className={full?'full':'head'}>
  <Rig appearance={row.appearance} armorId='scout' weaponIds={[]} gearIds={[]} showArmor={false} showNativeArmor={false}
    showGauntlet={false} maskWorn={maskWorn} pose={pose} phase={pose==='idle'?0:.37} speed={pose==='run'?170:0} facing={facing}
    size={full?256:512} style={full?{}:{position:'absolute',left:-190,top:-4}} />
 </div>;
}
function App(){
 const [mode,setMode]=React.useState({kind:'gallery',page:0}); window.__qaMode=setMode;window.__qaPeople=people;
 window.__qaCanvasMask=(row,pose,facing)=>{
  const frame=solveHunterRig({pose,facing,phase:pose==='idle'?0:.37,speed:pose==='run'?170:0});
  const mask=traversalAvatarLayersV246({appearance:row.appearance,armorId:'scout',weaponIds:[],gearIds:[]},frame).find(l=>l.id==='biomask');
  return {src:mask.src,placement:mask.placement,matrix:mask.matrix,fit:hunterMaskFitV1(row.appearance)};
 };
 return <main><h1>Apprentis · contrôle du raccord sans équipement</h1><p>Corps, tête et masque natifs · sans armure, brassard ni armes. Orientations du rig 2D existant ; aucune nouvelle vue de face n’est inventée.</p>
 {mode.kind==='gallery'?<section className='gallery'>{people.slice(mode.page*4,mode.page*4+4).map(row=><article key={row.id}><h2>{row.name}</h2><p>{row.appearance.bodyMorphId} · {row.appearance.biomaskId}</p><div className='pair'><figure><figcaption>Visage découvert</figcaption><View row={row} maskWorn={false}/></figure><figure><figcaption>Masque porté</figcaption><View row={row}/></figure></div></article>)}</section>
 :mode.kind==='poses'?<section className='poses'>{['idle','run','jump'].flatMap(pose=>[-1,1].map(facing=><article key={pose+facing}><h2>{pose} · {facing<0?'gauche':'droite'}</h2><View row={people.find(row=>row.id===mode.id)} full pose={pose} facing={facing}/></article>))}</section>
 :<View row={people.find(row=>row.id===mode.id)} maskWorn={mode.maskWorn} pose={mode.pose} facing={mode.facing} full/>}
 </main>;
}createRoot(document.getElementById('root')).render(<App/>);
`, resolveDir: root, loader: 'tsx' }, bundle: true, minify: true, jsx: 'automatic', write: false,
  format: 'esm', platform: 'browser', define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.css': 'local-css' }, external: ['/game/*'], outdir: '/tmp/apprentice-rig-v6', logLevel: 'silent' });
assert.deepEqual(await hashes(), sourceHashes, 'sources stable during bundling');
const js = files.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = files.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const globals = (await postcss([tailwindcss()]).process(await readFile('app/globals.css', 'utf8'), { from: resolve('app/globals.css') })).css;
const missingRequests = new Set(), servedAssets = new Set();
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const send = (type, value) => { response.writeHead(200, { 'content-type': type }); response.end(value); };
  if (path === '/app.js') send('application/javascript', js);
  else if (path === '/app.css') send('text/css', css);
  else if (path === '/global.css') send('text/css', globals);
  else if (path === '/favicon.ico') { response.writeHead(204); response.end(); }
  else if (path.startsWith('/game/') && !path.includes('..')) {
    try { const bytes = await readFile(resolve('public', '.' + path)); servedAssets.add(path);
      send(({ '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' })[extname(path)] ?? 'application/octet-stream', bytes); }
    catch { missingRequests.add(path); response.writeHead(404); response.end(); }
  } else if (path === '/') send('text/html', `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/global.css"><link rel="stylesheet" href="/app.css"><style>
 body{padding:18px;background:#102019;color:#dde6d3;font:14px/1.45 system-ui}main{max-width:1060px;margin:auto}h1{font-size:23px;margin:0 0 8px}main>p{margin:0 0 16px}article{padding:10px;border:1px solid #536a56;background:#1a2c20;border-radius:8px}h2{font-size:16px;margin:0}article>p{margin:4px 0 8px;font-size:12px;color:#b8c6ae}.gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.pair{display:flex;justify-content:center;gap:8px}figure{margin:0}figcaption{text-align:center;font-size:12px;margin:5px 0}.head{position:relative;width:240px;height:230px;overflow:hidden;background:#2c3d2c}.full{position:relative;width:256px;height:384px;background:#2c3d2c}.poses{display:grid;grid-template-columns:repeat(3,256px);gap:14px;justify-content:center}.poses article{padding:0}.poses h2{padding:8px}.poses .full{margin:auto}@media(max-width:700px){body{padding:10px}.gallery{grid-template-columns:1fr}.pair{gap:4px}.head{width:160px;height:230px}.poses{grid-template-columns:256px}.head>[data-hunter-rig]{left:-232px!important}}
 </style><div id="root"></div><script type="module" src="/app.js"></script></html>`);
  else { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: process.env.APPRENTICE_RIG_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : chromium.executablePath()), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const report = { mode: baseline ? 'baseline-reproduction' : 'registered-native-geometry', sourceHashes,
  bundleSha256: sha256(js), globalCssSha256: sha256(globals), selectedAssets: assets.length, assetFailures,
  pageErrors: [], geometry: [], mismatches: [], checks: {}, captures: [],
  limitations: ['Real native rig and application CSS in an isolated browser host; not a full campaign.',
    'No armor, native armor, gauntlet, weapon or gear is enabled for fitting checks.',
    'The existing two-dimensional rig has left/right poses; no new front/back source artwork is claimed.',
    'Canvas geometry is read from the production layer planner; screenshots are actual DOM rendering.',
    'Technical registration and visual inspection do not certify new 1:1 art or every possible mask/head combination.'] };
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 900 } });
  page.on('pageerror', error => report.pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:' + server.address().port);
  const ready = async () => { await page.locator('[data-case]').first().waitFor(); await page.waitForFunction(() => [...document.querySelectorAll('img')].every(i => i.complete && i.naturalWidth > 0)); };
  for (let group = 0; group < 5; group++) {
    await page.evaluate(page => window.__qaMode({ kind: 'gallery', page }), group);
    await page.locator(`[data-case="${rows[group * 4].id}"]`).first().waitFor(); await ready();
    const path = `apprentices-${group * 4 + 1}-${group * 4 + 4}.png`;
    await page.screenshot({ path: resolve(out, path), fullPage: true }); report.captures.push(path);
  }
  for (const row of rows) for (const pose of ['idle', 'run', 'jump']) for (const facing of [-1, 1]) for (const maskWorn of [false, true]) {
    await page.evaluate(mode => window.__qaMode({ kind: 'single', ...mode }), { id: row.id, pose, facing, maskWorn });
    await page.locator(`[data-case="${row.id}"][data-pose="${pose}"][data-facing="${facing}"][data-worn="${maskWorn ? 'yes' : 'no'}"]`).waitFor(); await ready();
    const value = await page.locator('[data-case]').evaluate((node, info) => {
      const rig = node.querySelector('[data-hunter-rig]'), mask = rig.querySelector('[data-rig-slot="mask-' + info.appearance.biomaskId + '"]');
      const forbidden = [...rig.querySelectorAll('[data-rig-slot]')].map(e => e.dataset.rigSlot).filter(s => /^(armor-|gauntlet|weapon-|gear-)/.test(s));
      const layers = [...rig.querySelectorAll('[data-rig-placement]>img[data-rig-slot]')].map(image => {
        const style = getComputedStyle(image), parent = getComputedStyle(image.parentElement);
        return { slot: image.dataset.rigSlot, width: parseFloat(style.width), height: parseFloat(style.height), maxWidth: style.maxWidth,
          expectedWidth: parseFloat(image.style.width) / 100 * parseFloat(parent.width),
          expectedHeight: parseFloat(image.style.height) / 100 * parseFloat(parent.height), src: image.getAttribute('src') };
      });
      const canvas = window.__qaCanvasMask(info, node.dataset.pose, Number(node.dataset.facing));
      return { id: info.id, pose: node.dataset.pose, facing: Number(node.dataset.facing), maskWorn: node.dataset.worn === 'yes', forbidden,
        maskPresent: Boolean(mask), headSrc: rig.querySelector('[data-rig-slot="body-head"]').getAttribute('src'), layers,
        canvas, maskStyle: mask ? { left: mask.style.left, top: mask.style.top, width: mask.style.width, height: mask.style.height,
          transform: mask.parentElement.style.transform } : null };
    }, row);
    assert.deepEqual(value.forbidden, [], 'no equipment obscures the fitting view');
    assert.equal(value.maskPresent, maskWorn, 'wear/remove changes only the intended visible state');
    if (maskWorn) {
      const mask = value.layers.find(l => l.slot === 'mask-' + row.appearance.biomaskId);
      assert.equal(mask.src, value.canvas.src, 'DOM and native Canvas retain the selected source');
      // CSSOM serializes percentage lengths to limited precision.
      assert.ok(Math.abs(parseFloat(value.maskStyle.width) / 100 * 256 - value.canvas.placement.width) < .01, 'same intended Canvas width');
      assert.ok(Math.abs(parseFloat(value.maskStyle.height) / 100 * 384 - value.canvas.placement.height) < .01, 'same intended Canvas height');
    }
    for (const layer of value.layers) if (Math.abs(layer.width - layer.expectedWidth) > .05 || Math.abs(layer.height - layer.expectedHeight) > .05)
      report.mismatches.push({ id: row.id, pose, facing, maskWorn, ...layer });
    report.geometry.push(value);
  }
  for (const id of ['apprentice-narek', 'apprentice-kaira', 'cadet-sable']) {
    await page.evaluate(id => window.__qaMode({ kind: 'poses', id }), id);
    await page.locator(`.poses [data-case="${id}"]`).first().waitFor(); await ready();
    const path = id + '-poses.png'; await page.screenshot({ path: resolve(out, path), fullPage: true }); report.captures.push(path);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.__qaMode({ kind: 'gallery', page: 2 }));
  await page.locator('.gallery [data-case="apprentice-narek"]').first().waitFor(); await ready();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'mobile has no horizontal overflow');
  await page.screenshot({ path: resolve(out, 'mobile-narek-group.png'), fullPage: true }); report.captures.push('mobile-narek-group.png');
  report.checks.twentyProfiles = new Set(report.geometry.map(row => row.id)).size === 20;
  report.checks.maskWornAndRemoved = report.geometry.length === 240;
  report.checks.threePosesBothFacings = true;
  report.checks.sameNativeCanvasSourceAndPlacement = true;
  report.checks.noEquipment = true;
  report.checks.registeredCssGeometry = report.mismatches.length === 0;
  assert.deepEqual(report.pageErrors, []); assert.deepEqual([...missingRequests], []);
  if (baseline) assert.ok(report.mismatches.some(row => row.id === 'apprentice-narek'), 'baseline reproduces Narek deformation');
  else assert.equal(report.mismatches.length, 0, 'CSS must preserve the registered layer dimensions');
  report.status = baseline ? 'defect-reproduced' : 'passed';
} catch (error) { report.status = 'failed'; report.error = error.stack; throw error; }
finally {
  report.missingRequests = [...missingRequests]; report.servedAssets = [...servedAssets].sort();
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({ status: report.status, cases: report.geometry.length, mismatches: report.mismatches.length,
    sources: assets.length, pageErrors: report.pageErrors.length, missing: missingRequests.size, out }));
}
