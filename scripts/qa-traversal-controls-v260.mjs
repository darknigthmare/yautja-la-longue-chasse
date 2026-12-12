/** Real Canvas transport/actor rendering; anatomy inspection and fitted controls. */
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
const outputRoot = resolve(root, 'production/freeroam-continuation-v260/transports/browser');
const out = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(out, { recursive: true });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const models = ['clan_hoverbike', 'scout_grav_sled', 'trophy_carrier', 'swamp_skimmer', 'jungle_strider'];
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
import {traversalMountedPoseV246,traversalTransportArtV246,traversalTransportGeometryV246} from './app/game/homeworldTraversalRiderV246';
import {traversalInspectionAppearanceV260,traversalAvatarLayersV246} from './app/game/homeworldTraversalAvatarV246';
import {hunterWorldMorphologyV1} from './app/game/hunterWorldMorphologyV1';
import {selectUserHunterVariant} from './app/game/userHunterVariants';
import {defaultSave} from './app/game/save';
const base=defaultSave('2026-12-10T00:00:00.000Z').appearance;
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const bodies=['classic','super-colossal','young','series03-bone-crown-lineart'];
const appearance=id=>id.startsWith('series')?selectUserHunterVariant(base,id)
 :{...base,bodyMorphId:id==='super-colossal'?'super':id,...(id==='super-colossal'?{bodyBuildIdV180:'colossal'}:{})};
window.qa={model:'scout_grav_sled',speed:100,reduced:false,results:[]};
const paint=(id,heading,x,y)=>{
 const original=appearance(id),a=traversalInspectionAppearanceV260(original);
 const visual={appearance:original,armorId:'berserker',weaponIds:['wristblades','plasma-caster'],inspectionHideEquipmentV260:true};
 const art=traversalTransportArtV246(window.qa.model,'vehicle'),size=hunterWorldMorphologyV1(a),zoom=2.15;
 const geometry=traversalTransportGeometryV246(art,1536,1024,heading,zoom,{x,y});
 const pose=traversalMountedPoseV246(a,art,geometry,window.qa.speed,137,window.qa.reduced,size.heightScale,size.widthScale);
 let result={selected:0,ready:0,error:0,calibration:''};
 const kind=drawTraversalTransportV246(g,{x,y},'vehicle',window.qa.model,heading,zoom,{visual,speed:window.qa.speed,distance:137,reducedMotion:window.qa.reduced,
  report:(selected,ready,error,calibration)=>{result={selected,ready,error,calibration};}});
 const layers=traversalAvatarLayersV246(visual,pose.frame,true);
 for(const [color,points] of [['#f1a74f',pose.gripFitV260.sourceHandgrips],['#76e3a8',pose.gripFitV260.fittedHandgrips]]){
  g.strokeStyle=color;g.lineWidth=1.3;for(const p of points){g.beginPath();g.arc(p.x,p.y,3.8,0,Math.PI*2);g.stroke();}
 }
 return {id,model:window.qa.model,heading,zoom,kind,...result,speed:window.qa.speed,gripFit:pose.gripFitV260,
  anatomyLayers:layers.map(l=>({id:l.id,slot:l.userPartSlot??null,src:l.src})),frame:pose.frame.bones};
};
window.qa.render=()=>{
 canvas.width=1520;canvas.height=1760;
 g.fillStyle='#18221f';g.fillRect(0,0,1520,1760);g.fillStyle='#e2e5d7';g.font='600 25px sans-serif';
 g.fillText(window.qa.model+' — contrôle des prises sans équipement',24,36);
 g.fillStyle='#b8c5bd';g.font='15px sans-serif';g.fillText('Repère source orange • prise réglée verte • anatomie et longueurs des membres conservées',24,64);
 const results=[];
 for(const [row,id]of bodies.entries())for(const [column,heading]of[Math.PI,0].entries()){
  const x=380+column*760,y=450+row*410;
  g.fillStyle='#24342e';g.fillRect(column*760+8,row*410+90,744,399);
  const result=paint(id,heading,x,y);results.push(result);
  g.textAlign='center';g.fillStyle='#e0e5d7';g.font='15px sans-serif';g.fillText(id+' / '+(column?'droite':'gauche'),x,y+18);
  g.fillStyle=result.ready===result.selected?'#abd0b2':'#dfad78';g.font='12px monospace';
  g.fillText(result.ready+'/'+result.selected+' calques · réglage '+(result.gripFit.maximumAdjustment/result.zoom).toFixed(2)+' px à zoom 1',x,y+36);g.textAlign='left';
 }
 window.qa.results=results;
};
document.querySelector('#model').addEventListener('change',event=>{window.qa.model=event.target.value;window.qa.render();});
document.querySelector('#speed').addEventListener('change',event=>{window.qa.speed=Number(event.target.value);window.qa.render();});
document.querySelector('#reduced').addEventListener('change',event=>{window.qa.reduced=event.target.checked;window.qa.render();});
window.qa.render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', metafile: true, logLevel: 'silent' });
const sourcePaths = Object.keys(compiled.metafile.inputs).filter(file => file !== '<stdin>');
const sourceHashes = async () => Object.fromEntries(await Promise.all(sourcePaths.map(async file => [file, hash(await readFile(resolve(root, file)))])));
const dependencySnapshotSha256 = await sourceHashes();
const proofPaths = [
  'app/game/homeworldTraversalGripFitV260.ts', 'app/game/homeworldTraversalRiderV246.ts',
  'app/game/homeworldTraversalProfilesV252.ts', 'app/game/homeworldTraversalRendererV231.ts',
  'app/game/homeworldTraversalAvatarV246.ts', 'app/game/hunterMountedPose.ts', 'app/game/hunterRig.ts',
  'app/game/userHunterVariants.ts', 'app/game/data/userHunterVariants.json', 'app/game/mountedGripHands.ts',
  'app/game/data/mountedHunterGripHands.json', 'app/game/data/mountedHunterContactOffsets.json',
  'app/game/hunterWorldMorphologyV1.ts', 'app/game/hunterBodyIdentityV253.ts', 'app/game/hunterHeadArtV62.ts',
  'app/game/hunterVisuals.ts', 'app/game/hunterNativeOutfits.ts', 'app/game/hunterNativeAccessories.ts',
  'app/game/homeworldTraversalSupportFitV258.ts', 'app/game/homeworldTraversalOccupantV253.ts',
  ...[251, 252, 253, 258].map(version => `app/game/data/homeworldTraversalProfilesV${version}.json`),
];
const scopedHashes = async () => Object.fromEntries(await Promise.all(proofPaths.map(async file => [file, hash(await readFile(resolve(root, file)))])));
const codeSha256 = await scopedHashes();
const assets = new Map(), assetErrors = [], pageErrors = [], cases = [], captures = [];
const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f;color:#ddd}canvas{display:block}label{padding:10px;display:inline-block}</style><label>Véhicule <select id="model">'
    + models.map(model => '<option'+(model==='scout_grav_sled'?' selected':'')+'>'+model+'</option>').join('')
    + '</select></label><label>Vitesse <select id="speed"><option value="0">Repos</option><option value="100" selected>Marche</option><option value="200">Course</option></select></label><label><input id="reduced" type="checkbox">Mouvement réduit</label><canvas></canvas><script src="/qa.js"></script>'); }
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
let browser, stage = 'browser-launch';
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1520, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(String(error)));
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (const model of models) {
    stage = model;
    await page.locator('#model').selectOption(model);
    for (const speed of ['0', '100', '200']) {
      await page.locator('#speed').selectOption(speed);
      await page.waitForFunction(() => { window.qa.render(); return window.qa.results.length === 8
        && window.qa.results.every(item => item.kind === 'catalogue' && item.selected > 0 && item.selected === item.ready); }, null,
      { polling: 300, timeout: 60000 });
      const results = await page.evaluate(() => window.qa.results);
      assert.ok(results.every(item => item.error < .00002 && item.gripFit.converged));
      cases.push(...results.map(result => Object.fromEntries(Object.entries(result).filter(([key]) => key !== 'frame'))));
      if (speed === '100') {
        const path = resolve(out, model + '-bare.png');
        await page.locator('canvas').screenshot({ path }); captures.push(path);
      }
    }
    await page.locator('#reduced').check();
    const fast = await page.evaluate(() => window.qa.results.map(item => item.frame));
    await page.locator('#speed').selectOption('0');
    assert.deepEqual(await page.evaluate(() => window.qa.results.map(item => item.frame)), fast, 'Reduced motion keeps the same pose');
    await page.locator('#reduced').uncheck();
  }
  assert.deepEqual(pageErrors, []); assert.deepEqual(assetErrors, []);
  assert.deepEqual(await scopedHashes(), codeSha256, 'The five tested transport profiles, solver and anatomy sources remain stable');
  const dependenciesAfter = await sourceHashes();
  const dependencyChangesDuringRun = Object.keys(dependencySnapshotSha256).filter(path => dependencySnapshotSha256[path] !== dependenciesAfter[path]);
  const report = { status: 'passed', cases, caseCount: cases.length, captures, codeSha256,
    dependencySnapshotSha256, dependencyChangesDuringRun,
    bundleSha256: hash(compiled.outputFiles[0].text), assetCount: assets.size,
    assets: Object.fromEntries([...assets].map(([src, bytes]) => [src, hash(bytes)])), assetErrors, pageErrors,
    reducedMotion: true, inspectionWithoutEquipment: true,
    limitations: ['Isolated real renderer, not a complete campaign run.', 'Original adjustable extensions; no new canonical geometry or artistic certification.'] };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, cases: cases.length, assets: assets.size, out }));
} catch (error) {
  await writeFile(resolve(out, 'failure.json'), JSON.stringify({ status: 'failed', stage, message: String(error), codeSha256, assetErrors, pageErrors }, null, 2) + '\n');
  throw error;
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
