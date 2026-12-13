/** Actual transport/actor Canvas rendering with explicitly illustrated utility stations. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const registration = JSON.parse(await readFile(resolve(root, 'app/game/data/homeworldUtilityStationsV261.json'), 'utf8'));
const only = process.argv.find(arg => arg.startsWith('--model='))?.slice(8);
const models = registration.profiles.map(profile => profile.id).filter(id => !only || id === only);
assert.ok(models.length > 0);
const outputRoot = resolve(root, 'production/freeroam-continuation-v261/utilities/browser');
const out = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(out, { recursive: true });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
import {traversalUtilityStationV261} from './app/game/homeworldUtilityStationsV261';
import {traversalMountedPoseV246,traversalTransportGeometryV246} from './app/game/homeworldTraversalRiderV246';
import {traversalInspectionAppearanceV260,traversalAvatarLayersV246} from './app/game/homeworldTraversalAvatarV246';
import {hunterWorldMorphologyV1} from './app/game/hunterWorldMorphologyV1';
import {selectUserHunterVariant,USER_HUNTER_VARIANTS} from './app/game/userHunterVariants';
import {defaultSave} from './app/game/save';
const base=defaultSave('2026-12-10T00:00:00.000Z').appearance,canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const bodySets={native:['classic','elder','super','feral','huntress','young'],modular:['series03-bone-crown-lineart','observations-spiked-tail'],detail:['classic']};
const appearance=id=>USER_HUNTER_VARIANTS.some(v=>v.id===id)?selectUserHunterVariant(base,id):{...base,bodyMorphId:id};
window.qa={model:${JSON.stringify(models[0])},speed:0,distance:137,reduced:false,occupied:true,markers:false,bodySet:'native',results:[]};
window.qa.render=()=>{
 const q=window.qa,bodies=bodySets[q.bodySet],station=traversalUtilityStationV261(q.model,'vehicle'),art=station.art;
 canvas.width=1440;canvas.height=100+bodies.length*410;
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#e2e5d7';g.font='600 25px sans-serif';
 g.fillText(q.model+' — poste illustré et anatomies sans équipement',24,34);
 g.font='15px sans-serif';g.fillStyle='#b8c5bd';g.fillText('Poste original V261 · revue artistique ouverte · cinq appuis observés sur la nouvelle source',24,62);
 const results=[];
 for(const[row,id]of bodies.entries())for(const[column,heading]of[Math.PI,0].entries()){
  const x=360+column*720,y=475+row*410,zoom=Math.min(2,640/art.width),a=appearance(id),bare=traversalInspectionAppearanceV260(a);
  const visual={appearance:a,armorId:'berserker',weaponIds:['wristblades','plasma-caster'],inspectionHideEquipmentV260:true};
  g.fillStyle='#24342e';g.fillRect(column*720+8,80+row*410,704,399);
  let counts={selected:0,ready:0,error:0,calibration:''};
  const kind=drawTraversalTransportV246(g,{x,y},'vehicle',q.model,heading,zoom,q.occupied
   ?{visual,speed:q.speed,distance:q.distance,reducedMotion:q.reduced,report:(selected,ready,error,calibration)=>{counts={selected,ready,error,calibration};}}:undefined);
  const size=hunterWorldMorphologyV1(bare),geo=traversalTransportGeometryV246(art,...station.sourceDimensions,heading,zoom,{x,y});
  const pose=traversalMountedPoseV246(bare,art,geo,q.speed,q.distance,q.reduced,size.heightScale,size.widthScale);
  if(q.markers)for(const[color,points]of[['#efaa5c',[geo.point(art.saddle),...pose.gripFitV260.sourceHandgrips,...pose.supportFitV258.sourceFootrests]],['#79e5b3',[pose.contacts.saddle,...pose.gripFitV260.fittedHandgrips,...pose.supportFitV258.fittedFootrests]]]){
   g.strokeStyle=color;g.lineWidth=1.5;for(const p of points){g.beginPath();g.arc(p.x,p.y,3.8,0,Math.PI*2);g.stroke();}
  }
  results.push({id,model:q.model,heading,speed:q.speed,distance:q.distance,reducedMotion:q.reduced,kind,...counts,source:canvas.dataset.utilityStationV261,occupied:q.occupied,
   contacts:pose.contactError,gripFit:pose.gripFitV260,supportFit:pose.supportFitV258,
   anatomyLayers:traversalAvatarLayersV246(visual,pose.frame,true).map(l=>({id:l.id,slot:l.userPartSlot??null})),bones:pose.frame.bones});
  g.textAlign='center';g.fillStyle='#e0e5d7';g.font='14px sans-serif';g.fillText(id+' / '+(column?'droite':'gauche'),x,y+3);g.textAlign='left';
 }
 q.results=results;
};
window.qa.render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', metafile: true, logLevel: 'silent' });
const sourcePaths = Object.keys(compiled.metafile.inputs).filter(file => file !== '<stdin>');
const sourceHashes = async () => Object.fromEntries(await Promise.all(sourcePaths.map(async file => [file, hash(await readFile(resolve(root, file)))])));
const dependencySnapshotSha256 = await sourceHashes();
const proofPaths = [
  'app/game/homeworldUtilityStationsV261.ts', 'app/game/data/homeworldUtilityStationsV261.json',
  'app/game/homeworldTraversalRendererV231.ts', 'app/game/homeworldTraversalRiderV246.ts',
  'app/game/homeworldTraversalAvatarV246.ts', 'app/game/homeworldTraversalGripFitV260.ts',
  'app/game/homeworldTraversalSupportFitV258.ts', 'app/game/hunterMountedPose.ts',
  'app/game/hunterRig.ts', 'app/game/hunterWorldMorphologyV1.ts', 'app/game/userHunterVariants.ts',
];
const assets = new Map(), assetErrors = [], pageErrors = [], cases = [], captures = [], fallbacks = [];
const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f;color:#ddd}canvas{display:block}</style><canvas></canvas><script src="/qa.js"></script>'); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(compiled.outputFiles[0].text); }
  if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const source = decodeURIComponent((req.url ?? '/').split('?')[0]), path = resolve(root, 'public', '.' + source);
  if (!path.startsWith(resolve(root, 'public') + sep)) { res.writeHead(400); return res.end(); }
  try { let bytes = assets.get(source);
    if (!bytes) { bytes = readPublicAssetV252(root, source); if (!bytes) throw new Error('Public asset unavailable'); assets.set(source, bytes); }
    res.setHeader('content-type', mime[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  } catch { assetErrors.push(source); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser, stage = 'launch';
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  // One explicit context survives closing a fallback tab in single-process Chromium.
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', error => pageErrors.push(String(error)));
  const url = 'http://127.0.0.1:' + server.address().port;
  const ready = async (target, expected = 'illustrated-station') => target.waitForFunction(source => {
    window.qa.render(); return window.qa.results.length > 0 && window.qa.results.every(item => item.kind === 'catalogue' && item.source === source
      && (source === 'legacy-unresolved-station' || !item.occupied || item.selected > 0 && item.selected === item.ready));
  }, expected, { polling: 300, timeout: 60000 });
  const capture = async (target, name) => { const path = resolve(out, name); await target.locator('canvas').screenshot({ path }); captures.push(path); };
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  for (const model of models) {
    stage = model + '-bare-bodies';
    for (const bodySet of ['native', 'modular']) for (const speed of [0, 100, 200]) {
      await page.evaluate(values => { Object.assign(window.qa, values); window.qa.render(); }, { model, bodySet, speed, distance: 137, reduced: false, occupied: true });
      await ready(page);
      const results = await page.evaluate(() => window.qa.results);
      assert.ok(results.every(item => item.error < .00002 && item.calibration === 'profile-sockets'));
      cases.push(...results);
      if (speed === 0) await capture(page, model + '-' + bodySet + '-bare.png');
    }
    stage = model + '-reduced-motion';
    await page.evaluate(() => { Object.assign(window.qa, { reduced: true, speed: 0, distance: 0, bodySet: 'detail' }); window.qa.render(); });
    await ready(page); const paused = await page.evaluate(() => window.qa.results.map(item => item.bones));
    await page.evaluate(() => { Object.assign(window.qa, { speed: 240, distance: 1900 }); window.qa.render(); });
    assert.deepEqual(await page.evaluate(() => window.qa.results.map(item => item.bones)), paused);
    await capture(page, model + '-classic-detail.png');
    await page.evaluate(() => { window.qa.markers = true; window.qa.render(); });
    await capture(page, model + '-contact-markers.png');
    await page.evaluate(() => { Object.assign(window.qa, { markers: false, occupied: false }); window.qa.render(); });
    await ready(page); await capture(page, model + '-parked.png');
    const fallback = await context.newPage();
    fallback.on('pageerror', error => pageErrors.push(String(error)));
    await fallback.route('**/game/mobility/utility-v261/**', route => route.fulfill({ status: 404, body: '' }));
    await fallback.goto(url, { waitUntil: 'domcontentloaded' });
    await fallback.evaluate(model => { Object.assign(window.qa, { model, bodySet: 'detail' }); window.qa.render(); }, model);
    await ready(fallback, 'legacy-unresolved-station');
    const rejected = await fallback.evaluate(() => window.qa.results);
    assert.ok(rejected.every(item => item.selected === 0 && item.ready === 0 && item.calibration === 'catalogue-preview:unresolved-station'));
    const pixels = target => target.evaluate(async () => {
      const c = document.querySelector('canvas');
      const digest = await crypto.subtle.digest('SHA-256', c.getContext('2d').getImageData(0, 0, c.width, c.height).data);
      return [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
    });
    const requestedOccupant = await pixels(fallback);
    await fallback.evaluate(() => { window.qa.occupied = false; window.qa.render(); });
    const noOccupant = await pixels(fallback);
    assert.equal(requestedOccupant, noOccupant, 'Missing new art leaves the complete old sprite, without a fictitious driver');
    fallbacks.push({ model, requestedOccupant, noOccupant, reports: rejected });
    await capture(fallback, model + '-legacy-fallback.png'); await fallback.close();
  }
  assert.deepEqual(assetErrors, []); assert.deepEqual(pageErrors, []);
  const after = await sourceHashes(), changedDependencies = Object.keys(dependencySnapshotSha256).filter(path => dependencySnapshotSha256[path] !== after[path]);
  assert.deepEqual(changedDependencies.filter(path => proofPaths.includes(path)), [], 'No code used for this utility composition changed during capture');
  const report = { status: 'passed', stage, models, cases, fallbacks, captures, assetErrors, pageErrors,
    assetCount: assets.size, assets: [...assets].map(([src, bytes]) => ({ src, bytes: bytes.length, sha256: hash(bytes) })),
    codeSha256: Object.fromEntries(proofPaths.map(path => [path, dependencySnapshotSha256[path]])),
    dependencySnapshotSha256, changedDependencies, limits: ['Isolated real renderer; not a full campaign traversal', 'Generated art awaits human review', 'Reverse heading reflects a single authored source'] };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ status: report.status, models, cases: cases.length, assets: assets.size, captures, changedDependencies }, null, 2));
} catch (error) {
  await writeFile(resolve(out, 'failure.json'), JSON.stringify({ status: 'failed', stage, error: String(error), assetErrors, pageErrors, captures }, null, 2));
  throw error;
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
