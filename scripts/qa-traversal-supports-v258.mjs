/** Actual Canvas renderer: passenger placement, adjusted rests and unresolved stations. */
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
const out = resolve(root, 'production/freeroam-recovery-v258/transports');
const browserPath = process.env.CHROMIUM_PATH;
const detailOnly = process.argv.includes('--detail-only');
assert.ok(browserPath, 'Set CHROMIUM_PATH to an installed browser.');
await mkdir(out, { recursive: true });
const proofSources = ['app/game/homeworldTraversalProfilesV252.ts', 'app/game/data/homeworldTraversalProfilesV258.json',
  'app/game/homeworldTraversalOccupantV253.ts', 'app/game/homeworldTraversalSupportFitV258.ts',
  'app/game/homeworldTraversalRiderV246.ts', 'app/game/homeworldTraversalRendererV231.ts',
  'app/game/homeworldTraversalAvatarV246.ts', 'app/game/hunterMountedPose.ts'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
async function sourceHashes() {
  return Object.fromEntries(await Promise.all(proofSources.map(async file => [file, hash(await readFile(resolve(root, file)))])));
}
const codeSha256 = await sourceHashes();
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
import {traversalMountedPoseV246,traversalTransportArtV246,traversalTransportGeometryV246} from './app/game/homeworldTraversalRiderV246';
import {traversalTransportPilotVisibilityV252} from './app/game/homeworldTraversalProfilesV252';
import {hunterWorldMorphologyV1} from './app/game/hunterWorldMorphologyV1';
import {selectUserHunterVariant} from './app/game/userHunterVariants';
import {defaultSave} from './app/game/save';
const base=defaultSave('2026-12-10T00:00:00.000Z').appearance;
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const bodies=['classic','super-colossal','young','series03-bone-crown-lineart','observations-spiked-tail'];
const appearance=id=>id.startsWith('series')||id.startsWith('observations')?selectUserHunterVariant(base,id)
 :{...base,bodyMorphId:id==='super-colossal'?'super':id,...(id==='super-colossal'?{bodyBuildIdV180:'colossal'}:{})};
window.qa={mode:${JSON.stringify(detailOnly ? 'detail' : 'gallery')},speed:100,reduced:false,results:[]};
const visual=id=>({appearance:appearance(id),armorId:'berserker',weaponIds:['wristblades']});
const paint=(id,heading,zoom,x,y)=>{
 const v=visual(id),art=traversalTransportArtV246('hunt_deployment_skiff','vehicle'),size=hunterWorldMorphologyV1(v.appearance);
 const geometry=traversalTransportGeometryV246(art,1536,1024,heading,zoom,{x,y});
 const pose=traversalMountedPoseV246(v.appearance,art,geometry,window.qa.speed,137,window.qa.reduced,size.heightScale,size.widthScale);
 let result={selected:0,ready:0,error:0,calibration:''};
 const kind=drawTraversalTransportV246(g,{x,y},'vehicle','hunt_deployment_skiff',heading,zoom,{visual:v,speed:window.qa.speed,distance:137,reducedMotion:window.qa.reduced,
  report:(selected,ready,error,calibration)=>{result={selected,ready,error,calibration};}});
 return {id,heading,zoom,kind,...result,contacts:pose.contacts,targets:pose.targets,sourceFootrests:pose.supportFitV258.sourceFootrests,
  fittedFootrests:pose.supportFitV258.fittedFootrests,maximumSupportDisplacement:pose.supportFitV258.maximumDisplacement,frame:pose.frame.bones};
};
window.qa.render=()=>{
 canvas.width=window.qa.mode==='detail'?1820:1540;canvas.height=window.qa.mode==='detail'?1140:2140;
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#e2e5d7';g.font='600 25px sans-serif';
 g.fillText('Skiff de déploiement — siège passager et appuis réglables',24,36);
 g.fillStyle='#a5b6ab';g.font='15px sans-serif';g.fillText('Source conservée • place du chasseur • longueurs des membres conservées • raccord original non certifié 1:1',24,65);
 const results=[];
 if(window.qa.mode==='detail'){
  const result=paint('super-colossal',Math.PI,3.8,910,1080);results.push(result);
  g.font='16px sans-serif';g.fillStyle='#e0e5d7';g.fillText('Super / Colossal — les liaisons rejoignent les deux repères de pont de la source',24,1110);
 }else for(const [row,id] of bodies.entries())for(const [column,heading]of[Math.PI,0].entries()){
  const x=385+column*770,y=440+row*410;
  g.fillStyle='#24342e';g.fillRect(column*770+8,row*410+90,754,399);
  const result=paint(id,heading,1.45,x,y);results.push(result);
  g.textAlign='center';g.fillStyle='#e0e5d7';g.font='15px sans-serif';g.fillText(id+' / '+(column?'droite':'gauche'),x,y+23);
  g.fillStyle=result.ready===result.selected?'#abd0b2':'#dfad78';g.font='12px monospace';
  g.fillText(result.ready+'/'+result.selected+' calques · appuis ajustés '+(result.maximumSupportDisplacement/result.zoom).toFixed(2)+' px à zoom 1',x,y+43);g.textAlign='left';
 }
 window.qa.results=results;
};
window.qa.missing=()=>{
 const result=[];
 for(const id of ['grand_trophy_hauler','mobile_forge','trophy_thief_sled']){
  const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=b.width=600;a.height=b.height=480;
  const ca=a.getContext('2d'),cb=b.getContext('2d');let count=null;
  const ridden=drawTraversalTransportV246(ca,{x:300,y:430},'vehicle',id,Math.PI,2,{visual:visual('super-colossal'),speed:100,distance:137,
   report:(...args)=>{count=args;}});
  const parked=drawTraversalTransportV246(cb,{x:300,y:430},'vehicle',id,Math.PI,2);
  const aa=ca.getImageData(0,0,600,480).data,bb=cb.getImageData(0,0,600,480).data;
  let changedPixels=0;for(let i=0;i<aa.length;i+=4)if(aa[i]!==bb[i]||aa[i+1]!==bb[i+1]||aa[i+2]!==bb[i+2]||aa[i+3]!==bb[i+3])changedPixels++;
  result.push({id,ridden,parked,count,changedPixels,policy:traversalTransportPilotVisibilityV252(id,'vehicle')});
 }
 window.qa.missingResults=result;
};
document.querySelector('#speed').addEventListener('change',event=>{window.qa.speed=Number(event.target.value);window.qa.render();});
document.querySelector('#reduced').addEventListener('change',event=>{window.qa.reduced=event.target.checked;window.qa.render();});
window.qa.render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', logLevel: 'silent' });
const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const assetErrors = [], pageErrors = [], cases = [], captures = [], assets = new Map();
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f;color:#ddd}canvas{display:block}label{padding:10px;display:inline-block}</style><label>Vitesse <select id="speed"><option value="0">Repos</option><option value="100" selected>Marche</option><option value="200">Course</option></select></label><label><input id="reduced" type="checkbox">Mouvement réduit</label><canvas></canvas><script src="/qa.js"></script>'); }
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
let browser, stage = 'browser-launch', report;
try {
  browser = await chromium.launch({ executablePath: browserPath, headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1540, height: 1140 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(String(error)));
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded', timeout: 60000 });
  let missing = [];
  if (detailOnly) {
    stage = 'seat-surface-recheck-only';
    await page.waitForFunction(() => { window.qa.render(); return window.qa.results.length === 1
      && window.qa.results.every(item => item.kind === 'catalogue' && item.selected > 0 && item.selected === item.ready); }, null,
    { polling: 500, timeout: 60000 });
    cases.push(...await page.evaluate(() => window.qa.results));
    assert.ok(cases.every(item => item.error < 1e-8));
  } else {
  stage = 'ten-passenger-compositions';
  await page.waitForFunction(() => { window.qa.render(); return window.qa.results.length === 10
    && window.qa.results.every(item => item.kind === 'catalogue' && item.selected > 0 && item.selected === item.ready); }, null, { polling: 500, timeout: 60000 });
  cases.push(...await page.evaluate(() => window.qa.results));
  assert.ok(cases.every(item => item.error < 1e-8));
  const gallery = 'skiff-five-bodies-both-headings.png';
  await page.locator('canvas').screenshot({ path: resolve(out, gallery) }); captures.push(gallery);
  stage = 'public-presentation-controls';
  for (const speed of ['0', '200']) {
    await page.locator('#speed').selectOption(speed);
    const result = await page.evaluate(() => window.qa.results);
    assert.ok(result.every(item => item.error < 1e-8 && item.selected === item.ready));
    cases.push(...result.map(item => ({ ...item, controlSpeed: Number(speed) })));
  }
  await page.locator('#reduced').check();
  const reducedRun = await page.evaluate(() => window.qa.results);
  await page.locator('#speed').selectOption('0');
  const reducedIdle = await page.evaluate(() => window.qa.results);
  assert.deepEqual(reducedRun.map(item => item.frame), reducedIdle.map(item => item.frame), 'Reduced motion stays at the same mounted pose at rest and speed');
  stage = 'unresolved-stations';
  await page.waitForFunction(() => { window.qa.missing(); return window.qa.missingResults.every(item => item.ridden === 'catalogue' && item.parked === 'catalogue'); }, null, { polling: 500, timeout: 60000 });
  missing = await page.evaluate(() => window.qa.missingResults);
  assert.ok(missing.every(item => item.changedPixels === 0 && item.count[0] === 0 && item.count[1] === 0 && item.policy === 'unresolved-station'));
  }
  stage = 'super-colossal-detail';
  await page.evaluate(() => { window.qa.mode = 'detail'; window.qa.render(); });
  const detail = 'skiff-super-colossal-detail.png';
  await page.locator('canvas').screenshot({ path: resolve(out, detail) }); captures.push(detail);
  assert.deepEqual(pageErrors, []); assert.deepEqual(assetErrors, []);
  const hashesAfter = await sourceHashes();
  assert.deepEqual(hashesAfter, codeSha256, 'The production sources must remain unchanged during this proof');
  report = { status: 'passed', scope: detailOnly ? 'seat-surface-recheck-only' : 'complete-transport-recipe',
    cases: cases.map(item => Object.fromEntries(Object.entries(item).filter(([key]) => key !== 'frame'))), missing,
    presentationControls: detailOnly ? null : { speeds: [0, 100, 200], reducedMotion: true }, codeSha256,
    bundleSha256: hash(compiled.outputFiles[0].text), assetCount: assets.size,
    assets: Object.fromEntries([...assets].map(([src, bytes]) => [src, hash(bytes)])), captures,
    assetErrors, pageErrors, limitations: ['Isolated production renderer, not a complete campaign run.', 'Passenger seat; separate pilot station remains unproduced.', 'Adjustable supports are an original presentation adaptation, not certified 1:1 art.'] };
  const reportName = detailOnly ? 'seat-review-report.json' : 'browser-report.json';
  await writeFile(resolve(out, reportName), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, compositions: cases.length, missingStations: missing.length,
    assetCount: assets.size, captures, report: resolve(out, reportName) }));
} catch (error) {
  await writeFile(resolve(out, detailOnly ? 'seat-review-failure.json' : 'browser-failure.json'),
    JSON.stringify({ status: 'failed', stage, message: String(error), codeSha256, assetErrors, pageErrors }, null, 2) + '\n');
  throw error;
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
