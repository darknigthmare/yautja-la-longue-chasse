/** Bounded real Canvas compositions, serving unchanged tracked PNGs in sparse checkouts. */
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
const out = resolve(root, 'production/freeroam-modular-presence-20261208/profiles-v252');
const browserPath = process.env.CHROMIUM_PATH;
assert.ok(browserPath, 'Set CHROMIUM_PATH to an installed browser; this script does not download one.');
await mkdir(out, { recursive: true });
const proofSources = ['app/game/homeworldTraversalProfilesV252.ts', 'app/game/data/homeworldTraversalProfilesV252.json',
  'app/game/homeworldTraversalRiderV246.ts', 'app/game/homeworldTraversalRendererV231.ts',
  'app/game/homeworldTraversalAvatarV246.ts', 'app/game/hunterMountedPose.ts', 'app/game/hunterRig.ts',
  'app/game/userHunterVariants.ts', 'app/game/hunterWorldMorphologyV1.ts', 'app/game/hunterGoldenAngelScabbardV252.ts'];
async function sourceHashes() {
  const hashes = {};
  for (const file of proofSources) hashes[file] = createHash('sha256').update(await readFile(resolve(root, file))).digest('hex');
  return hashes;
}
const codeSha256 = await sourceHashes();
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
import {traversalMountedPoseV246,traversalTransportArtV246,traversalTransportGeometryV246} from './app/game/homeworldTraversalRiderV246';
import {traversalTransportPilotVisibilityV252} from './app/game/homeworldTraversalProfilesV252';
import {hunterWorldMorphologyV1} from './app/game/hunterWorldMorphologyV1';
import {selectUserHunterVariant} from './app/game/userHunterVariants';
import {defaultSave} from './app/game/save';
import data from './app/game/data/homeworldTraversalProfilesV252.json';
const base=defaultSave('2026-12-08T00:00:00.000Z');
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const bodies=['classic','super','young','observations-spiked-tail'];
const cases=data.profiles.flatMap((source,index)=>bodies.map((body,column)=>({
 id:source.id+'-'+body,modelId:source.id,body,page:Math.floor(index/4),
 x:188+column*375,y:310+(index%4)*320,heading:column%2===0?Math.PI:0,zoom:1.55,
 visual:{appearance:body.startsWith('observations-')?selectUserHunterVariant(base.appearance,body):{...base.appearance,bodyMorphId:body},
  armorId:'berserker',weaponIds:['wristblades','plasma-caster','combistick'],gauntletVariantId:'city-hunter'},
})));
window.qa={page:0,pageCount:Math.ceil(data.profiles.length/4),cases,results:[]};
window.qa.render=()=>{
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);
 g.fillStyle='#d5d9c4';g.font='600 20px sans-serif';g.fillText('Postes de conduite V252 — planche '+(window.qa.page+1)+' / '+window.qa.pageCount,24,30);
 g.fillStyle='#99afa3';g.font='13px sans-serif';g.fillText('PNG sources conservés • sièges mesurés • contacts et occultations • anatomie directionnelle non produite',24,53);
 const results=[];
 for(const item of cases.filter(item=>item.page===window.qa.page)){
  g.fillStyle='#24342e';g.fillRect(item.x-181,item.y-225,362,310);
  g.strokeStyle='#496150';g.lineWidth=1;g.beginPath();g.ellipse(item.x,item.y,50,12,0,0,Math.PI*2);g.stroke();
  let paint={selected:0,ready:0,error:0,calibration:''};
  const imageKind=drawTraversalTransportV246(g,{x:item.x,y:item.y},'vehicle',item.modelId,item.heading,item.zoom,
   {visual:item.visual,speed:90,distance:137,report:(selected,ready,error,calibration)=>{paint={selected,ready,error,calibration};}});
  const art=traversalTransportArtV246(item.modelId,'vehicle'),size=hunterWorldMorphologyV1(item.visual.appearance);
  const geometry=traversalTransportGeometryV246(art,1536,1024,item.heading,item.zoom,{x:item.x,y:item.y});
  const pose=traversalMountedPoseV246(item.visual.appearance,art,geometry,90,137,false,size.heightScale,size.widthScale);
  g.textAlign='center';g.fillStyle='#d5d9c4';g.font='12px sans-serif';g.fillText(item.modelId+' / '+item.body,item.x,item.y+55);
  g.fillStyle=paint.selected===paint.ready?'#9cc8a6':'#dfa979';g.font='11px monospace';g.fillText(paint.ready+'/'+paint.selected+' calques',item.x,item.y+73);g.textAlign='left';
  results.push({id:item.id,imageKind,heading:item.heading,zoom:item.zoom,...paint,
   feetError:Math.max(pose.contactError.footBack,pose.contactError.footFront),saddleError:pose.contactError.saddle});
 }
 window.qa.results=results;
};
window.qa.renderOpaque=()=>{
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);
 g.fillStyle='#d5d9c4';g.font='600 20px sans-serif';g.fillText('V252 — cabines fermées et véhicule sans pilote',24,30);
 g.fillStyle='#99afa3';g.font='13px sans-serif';g.fillText('Aucune silhouette sur la coque • aucun intérieur ajouté • aucune commande à distance ajoutée',24,53);
 const results=[];
 const visual={appearance:{...base.appearance,bodyMorphId:'super'},armorId:'berserker',weaponIds:['wristblades','plasma-caster','combistick'],gauntletVariantId:'city-hunter'};
 const before=JSON.stringify(visual);
 data.vehicleSourceReview.filter(source=>source.pilotVisibility!=='visible').forEach((source,index)=>{
  const withRider=document.createElement('canvas'),parked=document.createElement('canvas');
  withRider.width=parked.width=460;withRider.height=parked.height=310;
  const actual=withRider.getContext('2d'),control=parked.getContext('2d');
  let paint={selected:-1,ready:-1,error:-1,calibration:''};
  const imageKind=drawTraversalTransportV246(actual,{x:230,y:290},'vehicle',source.id,Math.PI,2.4,
   {visual,speed:90,distance:137,report:(selected,ready,error,calibration)=>{paint={selected,ready,error,calibration};}});
  const parkedKind=drawTraversalTransportV246(control,{x:230,y:290},'vehicle',source.id,Math.PI,2.4);
  const a=actual.getImageData(0,0,460,310).data,b=control.getImageData(0,0,460,310).data;
  let changedPixels=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])changedPixels++;
  const x=20+(index%3)*500,y=85+Math.floor(index/3)*375;
  g.fillStyle='#24342e';g.fillRect(x,y,460,355);g.drawImage(withRider,x,y);
  g.textAlign='center';g.fillStyle='#d5d9c4';g.font='13px sans-serif';g.fillText(source.id,x+230,y+324);
  g.fillStyle='#9cc8a6';g.font='12px sans-serif';g.fillText(source.pilotVisibility==='uncrewed'?'Sans pilote au catalogue':'Occupant intérieur sans calque extérieur',x+230,y+344);g.textAlign='left';
  results.push({id:source.id,policy:traversalTransportPilotVisibilityV252(source.id,'vehicle'),imageKind,parkedKind,...paint,changedPixels,appearanceUnchanged:JSON.stringify(visual)===before});
 });
 window.qa.opaqueResults=results;
};
window.qa.render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', logLevel: 'silent' });
const bundleSha256 = createHash('sha256').update(compiled.outputFiles[0].text).digest('hex');

const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const assetErrors = [];
const server = createServer(async (req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f}canvas{display:block}</style><canvas width="1500" height="1420"></canvas><script src="/qa.js"></script>'); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(compiled.outputFiles[0].text); }
  if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const source = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const path = resolve(root, 'public', '.' + source);
  if (!path.startsWith(resolve(root, 'public') + sep)) { res.writeHead(400); return res.end(); }
  try {
    const bytes = readPublicAssetV252(root, source);
    if (!bytes) throw new Error('Public asset unavailable');
    res.setHeader('content-type', mime[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  } catch { assetErrors.push(req.url); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: browserPath, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1500, height: 1420 }, deviceScaleFactor: 1 });
  const pageErrors = [], cases = [], captures = [];
  page.on('pageerror', error => pageErrors.push(String(error)));
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded' });
  const pageCount = await page.evaluate(() => window.qa.pageCount);
  for (let index = 0; index < pageCount; index++) {
    await page.evaluate(value => { window.qa.page = value; window.qa.render(); }, index);
    for (let attempt = 0; attempt < 20; attempt++) {
      await page.waitForTimeout(500);
      const ready = await page.evaluate(() => { window.qa.render(); return window.qa.results.every(item => item.selected > 0 && item.selected === item.ready); });
      if (ready) break;
    }
    const current = await page.evaluate(() => window.qa.results);
    assert.equal(current.length, index < pageCount - 1 ? 16 : 4, 'Four selected bodies for every measured model');
    assert.ok(current.every(item => item.selected > 0 && item.selected === item.ready), 'Each selected body/equipment layer really paints');
    assert.ok(current.every(item => item.feetError < .02 && item.saddleError < .00001), 'Feet and pelvis remain attached at the rendered zoom');
    assert.ok(current.every(item => item.imageKind === 'catalogue' && item.calibration === 'profile-sockets'), 'All thirteen models use their measured profile');
    cases.push(...current);
    const name = 'canvas-contact-sheet-' + (index + 1) + '.png';
    await page.locator('canvas').screenshot({ path: resolve(out, name) }); captures.push(name);
    console.log('V252 Canvas page', index + 1, 'passed:', current.length, 'compositions');
  }
  await page.evaluate(() => window.qa.renderOpaque());
  for (let attempt = 0; attempt < 20; attempt++) {
    await page.waitForTimeout(500);
    const ready = await page.evaluate(() => { window.qa.renderOpaque(); return window.qa.opaqueResults.every(item => item.imageKind === 'catalogue' && item.parkedKind === 'catalogue'); });
    if (ready) break;
  }
  const pilotVisibility = await page.evaluate(() => window.qa.opaqueResults);
  assert.equal(pilotVisibility.length, 8);
  assert.ok(pilotVisibility.every(item => item.imageKind === 'catalogue' && item.parkedKind === 'catalogue'), 'Every closed or uncrewed source has painted');
  assert.ok(pilotVisibility.every(item => item.selected === 0 && item.ready === 0 && item.changedPixels === 0), 'No roof rider is painted into a closed or uncrewed model');
  assert.ok(pilotVisibility.every(item => item.appearanceUnchanged && item.calibration.endsWith(':' + item.policy)), 'Identity and explicit rendering policy are retained');
  const policyCapture = 'canvas-pilot-visibility.png';
  await page.locator('canvas').screenshot({ path: resolve(out, policyCapture) }); captures.push(policyCapture);
  assert.deepEqual(await sourceHashes(), codeSha256, 'Proof sources stayed unchanged after bundle compilation');
  const report = { cases, pilotVisibility, captures, codeSha256, bundleSha256, assetSource: 'Working tree or exact HEAD Git blob, without image extraction', assetErrors: [...new Set(assetErrors)], pageErrors,
    limitation: 'Thirteen existing profile PNGs, four selected bodies each, two mirrored headings. Source seat positions and foot targets are checked; original grip-distance errors remain reported and control extensions connect the actual hands. No new directional anatomy, unseen cockpit, canonical stature or transport motion cycle is certified.' };
  await writeFile(resolve(out, 'canvas-report.json'), JSON.stringify(report, null, 2) + '\n');
  assert.equal(cases.length, 52); assert.equal(report.assetErrors.length, 0, 'Missing assets'); assert.equal(pageErrors.length, 0, 'Browser errors');
  console.log(JSON.stringify({ cases: cases.length, pilotVisibilityCases: pilotVisibility.length, captures, missing: report.assetErrors.length, pageErrors: pageErrors.length }));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
