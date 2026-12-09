/** Actual Canvas compositions of revised driver stations, preserving all other transport pixels. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'production/freeroam-continuation-v254/driver-stations');
const browserPath = process.env.CHROMIUM_PATH;
const reviewOnly = process.env.V254_REVIEW_ONLY === '1';
assert.ok(browserPath, 'Set CHROMIUM_PATH to an installed browser; no browser is downloaded.');
await mkdir(out, { recursive: true });
const data = JSON.parse(await readFile(resolve(root, 'app/game/data/homeworldTraversalProfilesV254.json'), 'utf8'));
assert.equal(data.profiles.length, 5, 'The intended five revised sources must exist before this recipe can pass.');
const proofSources = ['app/game/homeworldTraversalProfilesV252.ts', 'app/game/data/homeworldTraversalProfilesV254.json',
  'app/game/homeworldTraversalStationsV254.ts', 'app/game/homeworldTraversalOccupantV253.ts',
  'app/game/homeworldTraversalRiderV246.ts', 'app/game/homeworldTraversalRendererV231.ts',
  'app/game/homeworldTraversalAvatarV246.ts', 'app/game/hunterMountedPose.ts', 'app/game/hunterRig.ts',
  'app/game/userHunterVariants.ts', 'app/game/hunterWorldMorphologyV1.ts',
  'app/game/hunterEquipmentV254.ts', 'app/game/hunterWristComputerV254.ts', 'app/game/data/wristComputersV254.json',
  'app/game/hunterFeralShieldV254.ts', 'app/game/data/feralShieldV254.json',
  'app/game/hunterLasershotClawV254.ts', 'app/game/hunterLasershotClawContactV254.ts', 'app/game/data/lasershotClawV254.json',
  'app/game/hunterFeralBackpackV253.ts', 'app/game/data/feralBackpackV253.json', 'scripts/qa-traversal-profiles-v254.mjs'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function sourceHashes() {
  const hashes = {};
  for (const file of proofSources) hashes[file] = sha(await readFile(resolve(root, file)));
  for (const profile of data.profiles) {
    hashes[profile.src] = sha(readPublicAssetV252(root, profile.src));
    hashes[profile.previousSrc] = sha(readPublicAssetV252(root, profile.previousSrc));
    assert.equal(hashes[profile.src], profile.sourceSha256);
    assert.equal(hashes[profile.previousSrc], profile.previousSha256);
  }
  return hashes;
}
const codeSha256 = await sourceHashes();
const baselineCommit = 'f42716b0187e5d555828020953809e407c070e6e';
const baselineRenderer = execFileSync('git', ['show', baselineCommit + ':app/game/homeworldTraversalRendererV231.ts'], { cwd: root, encoding: 'utf8' });
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
import {drawTraversalTransportV246 as drawPrevious} from 'v253-renderer-snapshot';
import {traversalMountedPoseV246,traversalTransportArtV246,traversalTransportGeometryV246} from './app/game/homeworldTraversalRiderV246';
import {hunterWorldMorphologyV1} from './app/game/hunterWorldMorphologyV1';
import {selectUserHunterVariant} from './app/game/userHunterVariants';
import {selectFeralBackpackV253,FERAL_BACKPACK_V253} from './app/game/hunterFeralBackpackV253';
import {defaultSave} from './app/game/save';
import data from './app/game/data/homeworldTraversalProfilesV254.json';
const base=defaultSave('2026-12-09T00:00:00.000Z');
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const bodies=['classic','super','young','observations-spiked-tail','feral-backpack'];
const appearance=body=>body==='feral-backpack'
 ?selectFeralBackpackV253({...base.appearance,bodyMorphId:'feral'},FERAL_BACKPACK_V253.referenceId)
 :body.startsWith('observations-')?selectUserHunterVariant(base.appearance,body):{...base.appearance,bodyMorphId:body};
const cases=data.profiles.flatMap((source,index)=>bodies.flatMap((body,column)=>[Math.PI,0].map((heading,page)=>({
 id:source.id+'-'+body+'-'+page,modelId:source.id,body,page,dimensions:source.sourceDimensions,
 x:215+column*430,y:345+index*330,heading,zoom:1.35,
 visual:{appearance:appearance(body),armorId:'berserker',weaponIds:['wristblades','plasma-caster','combistick'],gauntletVariantId:'city-hunter'},
}))));
window.qa={page:0,pageCount:2,cases,results:[],legacyResults:[],detailResults:[]};
window.qa.render=()=>{
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);
 g.fillStyle='#d5d9c4';g.font='600 20px sans-serif';g.fillText('V254 — postes de conduite et harnais — sens '+(window.qa.page===0?'gauche':'droit'),24,30);
 g.fillStyle='#99afa3';g.font='13px sans-serif';g.fillText('Révisions séparées des sources • corps modulaire réel • six sièges passagers et espaces de travail préservés • art généré non validé',24,53);
 const results=[];
 for(const item of cases.filter(item=>item.page===window.qa.page)){
  g.fillStyle='#24342e';g.fillRect(item.x-210,item.y-285,420,322);
  let paint={selected:0,ready:0,error:0,calibration:''};
  const imageKind=drawTraversalTransportV246(g,{x:item.x,y:item.y},'vehicle',item.modelId,item.heading,item.zoom,
   {visual:item.visual,speed:90,distance:137,report:(selected,ready,error,calibration)=>{paint={selected,ready,error,calibration};}});
  const art=traversalTransportArtV246(item.modelId,'vehicle'),size=hunterWorldMorphologyV1(item.visual.appearance);
  const geometry=traversalTransportGeometryV246(art,...item.dimensions,item.heading,item.zoom,{x:item.x,y:item.y});
  const pose=traversalMountedPoseV246(item.visual.appearance,art,geometry,90,137,false,size.heightScale,size.widthScale);
  g.textAlign='center';g.fillStyle='#d5d9c4';g.font='12px sans-serif';g.fillText(item.modelId+' / '+item.body,item.x,item.y+14);
  g.fillStyle=paint.selected===paint.ready?'#9cc8a6':'#dfa979';g.font='11px monospace';g.fillText(paint.ready+'/'+paint.selected+' calques · écart contacts '+paint.error.toFixed(2)+' px',item.x,item.y+30);g.textAlign='left';
  results.push({id:item.id,imageKind,heading:item.heading,zoom:item.zoom,...paint,
   feetError:Math.max(pose.contactError.footBack,pose.contactError.footFront),saddleError:pose.contactError.saddle});
 }
 window.qa.results=results;
};
const imageDifference=(a,b)=>{let count=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])count++;return count;};
window.qa.legacy=()=>{
 const output=[];
 for(const id of ['sand_skimmer','clan_hoverbike','scout_grav_sled','trophy_carrier','burrower_tunnel_rig','escape_orb','arbiter_command_chariot','war_skiff','tracker_drone_sled'])for(const heading of [Math.PI,0]){
  const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=b.width=700;a.height=b.height=600;
  const ctx=a.getContext('2d'),old=b.getContext('2d');ctx.globalAlpha=old.globalAlpha=.73;
  const visual={appearance:appearance('super'),armorId:'berserker',weaponIds:['wristblades','plasma-caster','combistick'],gauntletVariantId:'city-hunter'};
  let current={selected:0,ready:0},previous={selected:0,ready:0};
  const kind=drawTraversalTransportV246(ctx,{x:350,y:500},'vehicle',id,heading,2,{visual,speed:90,distance:137,report:(selected,ready)=>{current={selected,ready};}});
  const oldKind=drawPrevious(old,{x:350,y:500},'vehicle',id,heading,2,{visual,speed:90,distance:137,report:(selected,ready)=>{previous={selected,ready};}});
  output.push({id,heading,kind,oldKind,expectsVisibleBody:!['war_skiff','tracker_drone_sled'].includes(id),...current,previous,
   changedPixels:imageDifference(ctx.getImageData(0,0,700,600).data,old.getImageData(0,0,700,600).data),alpha:ctx.globalAlpha,previousAlpha:old.globalAlpha});
 }
 window.qa.legacyResults=output;
};
window.qa.detail=(index,body='super')=>{
 const source=data.profiles[index],results=[],selected=body==='ref10-heavy-cannon-statue'?selectUserHunterVariant(base.appearance,body):appearance(body);
 const visual={appearance:selected,armorId:'berserker',weaponIds:['wristblades'],gauntletVariantId:'city-hunter'};
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#d5d9c4';g.font='600 25px sans-serif';
 g.fillText(source.id+' — détail des contacts et des espaces distincts',24,40);
 g.fillStyle='#b8bca7';g.font='17px sans-serif';g.fillText(body+' • croix rouge : prise source ; cercle clair : main atteinte • marqueurs de recette uniquement',24,70);
 [Math.PI,0].forEach((heading,column)=>{
  const origin={x:537+column*1075,y:1100},zoom=3.3;
  let paint={selected:0,ready:0,error:0,calibration:''};
  drawTraversalTransportV246(g,origin,'vehicle',source.id,heading,zoom,{visual,speed:200,distance:137,
   report:(selected,ready,error,calibration)=>{paint={selected,ready,error,calibration};}});
  const art=traversalTransportArtV246(source.id,'vehicle'),size=hunterWorldMorphologyV1(selected);
  const geometry=traversalTransportGeometryV246(art,...source.sourceDimensions,heading,zoom,origin);
  const pose=traversalMountedPoseV246(selected,art,geometry,200,137,false,size.heightScale,size.widthScale);
  for(const name of ['handFront','handBack','footFront','footBack']){
   const target=pose.targets[name],contact=pose.contacts[name];g.lineWidth=1.5;g.strokeStyle='#ff7777';
   g.beginPath();g.moveTo(target.x-5,target.y);g.lineTo(target.x+5,target.y);g.moveTo(target.x,target.y-5);g.lineTo(target.x,target.y+5);g.stroke();
   g.strokeStyle='#e7e8d0';g.beginPath();g.arc(contact.x,contact.y,4,0,Math.PI*2);g.stroke();
  }
  g.textAlign='center';g.fillStyle='#d5d9c4';g.font='17px sans-serif';g.fillText(column===0?'Gauche':'Droite',origin.x,1190);
  g.font='15px monospace';g.fillText(paint.ready+'/'+paint.selected+' calques · écart au zoom ×3,3 : '+paint.error.toFixed(3)+' px',origin.x,1220);g.textAlign='left';
  results.push({modelId:source.id,body,heading,zoom,...paint,contacts:pose.contacts,targets:pose.targets,sourceErrors:pose.contactError});
 });
 window.qa.detailResults=results;
};
window.qa.render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', logLevel: 'silent',
  plugins: [{ name: 'exact-renderer-snapshot', setup(builder) {
    builder.onResolve({ filter: /^v253-renderer-snapshot$/ }, args => ({ path: args.path, namespace: 'driver-proof' }));
    builder.onLoad({ filter: /.*/, namespace: 'driver-proof' }, () => ({ contents: baselineRenderer,
      resolveDir: resolve(root, 'app/game'), loader: 'ts' }));
  } }] });
const bundleSha256 = sha(compiled.outputFiles[0].text);
const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const assetErrors = [], pageErrors = [], cases = [], captures = [], details = [];
let legacy = [];
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f}canvas{display:block}</style><canvas width="2150" height="1740"></canvas><script src="/qa.js"></script>'); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(compiled.outputFiles[0].text); }
  if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const source = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const path = resolve(root, 'public', '.' + source);
  if (!path.startsWith(resolve(root, 'public') + sep)) { res.writeHead(400); return res.end(); }
  try { const bytes = readPublicAssetV252(root, source); if (!bytes) throw new Error('Public asset unavailable');
    res.setHeader('content-type', mime[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  } catch { assetErrors.push(req.url); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser, stage = 'browser-launch';
try {
  browser = await chromium.launch({ executablePath: browserPath, headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 2150, height: 1740 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(String(error)));
  page.setDefaultTimeout(60000);
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let index = 0; index < 2; index++) {
    stage = 'real-body-page-' + index;
    await page.evaluate(value => { window.qa.page = value; window.qa.render(); }, index);
    await page.waitForFunction(() => { window.qa.render(); return window.qa.results.length === 25 && window.qa.results.every(item => item.selected > 0 && item.selected === item.ready); }, null, { polling: 500, timeout: 120000 });
    const current = await page.evaluate(() => window.qa.results);
    assert.equal(current.length, 25);
    if (!reviewOnly) assert.ok(current.every(item => item.feetError < .02 && item.saddleError < .00001 && item.error < 6 * item.zoom));
    assert.ok(current.every(item => item.imageKind === 'catalogue' && item.calibration === 'profile-sockets'));
    cases.push(...current);
    const name = (reviewOnly ? 'review-' : '') + 'canvas-revised-stations-' + (index === 0 ? 'left' : 'right') + '.png';
    await page.locator('canvas').screenshot({ path: resolve(out, name) }); captures.push(name);
    console.log('V254 Canvas', index === 0 ? 'left' : 'right', reviewOnly ? 'loaded for review:' : 'passed:', current.length, 'compositions');
  }
  stage = 'previous-stations-pixel-regression';
  await page.evaluate(() => window.qa.legacy());
  await page.waitForFunction(() => { window.qa.legacy(); return window.qa.legacyResults.every(item => item.kind !== 'indicator' && item.oldKind !== 'indicator'
    && item.selected === item.ready && item.previous.selected === item.previous.ready
    && (item.expectsVisibleBody ? item.selected > 0 && item.previous.selected > 0 : item.selected === 0 && item.previous.selected === 0)); }, null, { polling: 500, timeout: 120000 });
  legacy = await page.evaluate(() => window.qa.legacyResults);
  assert.equal(legacy.length, 18);
  assert.equal(legacy.filter(item => item.expectsVisibleBody).length, 14);
  assert.ok(legacy.every(item => item.changedPixels === 0), 'Previous stations retain exactly the same Canvas pixels with the same current avatar code');
  assert.ok(legacy.every(item => Math.abs(item.alpha - .73) < 1e-6 && item.alpha === item.previousAlpha));
  const detailCases = [...data.profiles.map((source, index) => ({ index, body: 'super', name: 'canvas-detail-' + source.id + '.png' })),
    { index: data.profiles.findIndex(source => source.id === 'trophy_thief_sled'), body: 'ref10-heavy-cannon-statue', name: 'canvas-detail-worst-hand.png' }];
  for (const detail of detailCases) {
    stage = 'detail-' + data.profiles[detail.index].id + '-' + detail.body;
    await page.evaluate(value => window.qa.detail(value.index, value.body), detail);
    await page.waitForFunction(value => { window.qa.detail(value.index, value.body); return window.qa.detailResults.every(item => item.selected > 0 && item.selected === item.ready); }, detail, { polling: 500, timeout: 120000 });
    details.push(...await page.evaluate(() => window.qa.detailResults));
    const name = (reviewOnly ? 'review-' : '') + detail.name;
    await page.locator('canvas').screenshot({ path: resolve(out, name) }); captures.push(name);
  }
  assert.deepEqual(await sourceHashes(), codeSha256, 'Proof sources remained unchanged after compilation');
  assert.equal(assetErrors.length, 0); assert.equal(pageErrors.length, 0);
  const captureSha256 = Object.fromEntries(await Promise.all(captures.map(async file => [file, sha(await readFile(resolve(out, file)))])));
  await writeFile(resolve(out, reviewOnly ? 'canvas-review-only.json' : 'canvas-report.json'), JSON.stringify({ status: reviewOnly ? 'REVIEW_ONLY' : 'PASS', reviewOnly, cases, legacy, details, captures, captureSha256,
    codeSha256, bundleSha256, baselineCommit, assetErrors: [...new Set(assetErrors)], pageErrors,
    scope: 'Fifty actual Canvas compositions with five appearances, twelve enlarged contact details including the maximum-hand-gap ref10/Sled case, and eighteen pixel comparisons isolating this renderer change against V253 while sharing current avatar/catalogue code.',
    limits: 'Generated transport revisions remain unvalidated. Capacity and station layout require separate visual inspection. No passenger/operator simulation, flight/folding cycle, dimensional canon, whole-game performance or full campaign certification.' }, null, 2) + '\n');
  console.log(JSON.stringify({ cases: cases.length, legacy: legacy.length, details: details.length, captures, missing: assetErrors.length, pageErrors: pageErrors.length }));
} catch (error) {
  await writeFile(resolve(out, 'canvas-attempt-' + new Date().toISOString().replaceAll(':', '-') + '.json'), JSON.stringify({ status: 'FAIL', stage,
    failure: String(error), cases, legacy, details, captures, codeSha256, bundleSha256, assetErrors: [...new Set(assetErrors)], pageErrors }, null, 2) + '\n');
  throw error;
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
