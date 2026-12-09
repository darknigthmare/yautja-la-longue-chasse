/** Production Canvas compositions and clipping checks for the three observed V253 stations. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import ts from 'typescript';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'production/freeroam-continuation-v253/driver-stations');
const browserPath = process.env.CHROMIUM_PATH;
assert.ok(browserPath, 'Set CHROMIUM_PATH to an installed browser; no browser is downloaded.');
await mkdir(out, { recursive: true });
const proofSources = ['app/game/homeworldTraversalProfilesV252.ts', 'app/game/data/homeworldTraversalProfilesV253.json',
  'app/game/homeworldTraversalOccupantV253.ts', 'app/game/homeworldTraversalRiderV246.ts',
  'app/game/homeworldTraversalRendererV231.ts', 'app/game/homeworldTraversalAvatarV246.ts',
  'app/game/hunterMountedPose.ts', 'app/game/hunterRig.ts', 'app/game/userHunterVariants.ts',
  'app/game/hunterWorldMorphologyV1.ts', 'app/game/hunterFeralBackpackV253.ts',
  'app/game/data/feralBackpackV253.json', 'scripts/qa-traversal-profiles-v253.mjs'];
async function sourceHashes() {
  const hashes = {};
  for (const file of proofSources) hashes[file] = createHash('sha256').update(await readFile(resolve(root, file))).digest('hex');
  return hashes;
}
const codeSha256 = await sourceHashes();
const currentRenderer = await readFile(resolve(root, 'app/game/homeworldTraversalRendererV231.ts'), 'utf8');
const baselineCommit = 'a87c9d81f3b6db1194100e0f73f279c155086e2e';
const baselineRenderer = execFileSync('git', ['show', baselineCommit + ':app/game/homeworldTraversalRendererV231.ts'], { cwd: root, encoding: 'utf8' });
const ast = ts.createSourceFile('renderer.ts', currentRenderer, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const renderDeclaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'drawTransportPoseV238');
assert.ok(renderDeclaration, 'Marker coverage executes the exact production function');
const markerModule = `
import {traversalMountedPoseV246,traversalTransportArtV246,traversalTransportGeometryV246} from './homeworldTraversalRiderV246';
import {traversalTransportPilotVisibilityV252} from './homeworldTraversalProfilesV252';
import {traversalOccupantLayersV253 as readOccupantLayers} from './homeworldTraversalOccupantV253';
import {hunterWorldMorphologyV1} from './hunterWorldMorphologyV1';
const traversalOccupantLayersV253=(id,mode)=>{
 const layers=readOccupantLayers(id,mode);
 return window.qa.markerClipDisabled&&layers?{...layers,interiorClip:[]}:layers;
};
const sprite=src=>window.qa.markerImages.get(src);
const drawGroundShadow=()=>{};
const drawTraversalAvatarV246=(g,_visual,_frame,_mounted,pass)=>{
 if(window.qa.markerVisible){g.fillStyle=pass==='grip'?'#ff173b':'#f22d53';g.fillRect(0,0,700,600);}
 return {selected:1,ready:1};
};
` + renderDeclaration.getFullText(ast) + '\nexport {drawTransportPoseV238 as drawMarkerTransport};';
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
import {drawTraversalTransportV246 as drawPrevious} from 'v252-renderer-snapshot';
import {drawMarkerTransport} from 'v253-marker-renderer';
import {traversalMountedPoseV246,traversalTransportArtV246,traversalTransportGeometryV246} from './app/game/homeworldTraversalRiderV246';
import {traversalOccupantLayersV253} from './app/game/homeworldTraversalOccupantV253';
import {hunterWorldMorphologyV1} from './app/game/hunterWorldMorphologyV1';
import {selectUserHunterVariant} from './app/game/userHunterVariants';
import {selectFeralBackpackV253,FERAL_BACKPACK_V253} from './app/game/hunterFeralBackpackV253';
import {defaultSave} from './app/game/save';
import data from './app/game/data/homeworldTraversalProfilesV253.json';
const base=defaultSave('2026-12-09T00:00:00.000Z');
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const bodies=['classic','super','young','observations-spiked-tail','feral-backpack'];
const appearance=body=>body==='feral-backpack'
 ?selectFeralBackpackV253({...base.appearance,bodyMorphId:'feral'},FERAL_BACKPACK_V253.referenceId)
 :body.startsWith('observations-')?selectUserHunterVariant(base.appearance,body):{...base.appearance,bodyMorphId:body};
const cases=data.profiles.flatMap((source,index)=>bodies.flatMap((body,column)=>[Math.PI,0].map((heading,page)=>({
 id:source.id+'-'+body+'-'+page,modelId:source.id,body,page,role:source.role,
 x:190+column*380,y:310+index*320,heading,zoom:1.55,
 visual:{appearance:appearance(body),armorId:'berserker',weaponIds:['wristblades','plasma-caster','combistick'],gauntletVariantId:'city-hunter'},
}))));
window.qa={page:0,pageCount:2,cases,results:[],markerImages:new Map(),markerVisible:false,markerClipDisabled:false};
window.qa.loadMarkers=()=>Promise.all(data.profiles.map(source=>new Promise((resolve,reject)=>{
 const image=new Image();image.onload=()=>{window.qa.markerImages.set(source.src,image);resolve();};image.onerror=()=>reject(new Error(source.src));image.src=source.src;
})));
window.qa.render=()=>{
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);
 g.fillStyle='#d5d9c4';g.font='600 20px sans-serif';g.fillText('V253 — sièges observés et occupant intérieur — sens '+(window.qa.page===0?'gauche':'droit'),24,30);
 g.fillStyle='#99afa3';g.font='13px sans-serif';g.fillText('Nacelle Canopy • siège intérieur Orb • trône d’autorité • PNG inchangés • aucune nouvelle vue anatomique',24,53);
 const results=[];
 for(const item of cases.filter(item=>item.page===window.qa.page)){
  g.fillStyle='#24342e';g.fillRect(item.x-186,item.y-230,372,310);
  let paint={selected:0,ready:0,error:0,calibration:''};
  const imageKind=drawTraversalTransportV246(g,{x:item.x,y:item.y},'vehicle',item.modelId,item.heading,item.zoom,
   {visual:item.visual,speed:90,distance:137,report:(selected,ready,error,calibration)=>{paint={selected,ready,error,calibration};}});
  const art=traversalTransportArtV246(item.modelId,'vehicle'),size=hunterWorldMorphologyV1(item.visual.appearance);
  const geometry=traversalTransportGeometryV246(art,1536,1024,item.heading,item.zoom,{x:item.x,y:item.y});
  const pose=traversalMountedPoseV246(item.visual.appearance,art,geometry,90,137,false,size.heightScale,size.widthScale);
  g.textAlign='center';g.fillStyle='#d5d9c4';g.font='12px sans-serif';g.fillText(item.modelId+' / '+item.body,item.x,item.y+48);
  g.fillStyle=paint.selected===paint.ready?'#9cc8a6':'#dfa979';g.font='11px monospace';g.fillText(item.role+' · '+paint.ready+'/'+paint.selected+' calques',item.x,item.y+66);g.textAlign='left';
  results.push({id:item.id,role:item.role,imageKind,heading:item.heading,zoom:item.zoom,...paint,
   feetError:Math.max(pose.contactError.footBack,pose.contactError.footFront),saddleError:pose.contactError.saddle});
 }
 window.qa.results=results;
};
const imageDifference=(a,b)=>{let count=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])count++;return count;};
window.qa.legacy=()=>{
 const output=[];
 for(const id of ['sand_skimmer','clan_hoverbike','scout_grav_sled','trophy_carrier','burrower_tunnel_rig','war_skiff','tracker_drone_sled'])for(const heading of [Math.PI,0]){
  const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=b.width=700;a.height=b.height=600;
  const ctx=a.getContext('2d'),old=b.getContext('2d');ctx.globalAlpha=old.globalAlpha=.73;
  const visual={appearance:appearance('super'),armorId:'berserker',weaponIds:['wristblades','plasma-caster','combistick'],gauntletVariantId:'city-hunter'};
  let current={selected:0,ready:0},previous={selected:0,ready:0};
  const kind=drawTraversalTransportV246(ctx,{x:350,y:500},'vehicle',id,heading,2,{visual,speed:90,distance:137,report:(selected,ready)=>{current={selected,ready};}});
  const oldKind=drawPrevious(old,{x:350,y:500},'vehicle',id,heading,2,{visual,speed:90,distance:137,report:(selected,ready)=>{previous={selected,ready};}});
  output.push({id,heading,kind,oldKind,expectsVisibleBody:!['war_skiff','tracker_drone_sled'].includes(id),...current,previous,changedPixels:imageDifference(ctx.getImageData(0,0,700,600).data,old.getImageData(0,0,700,600).data),alpha:ctx.globalAlpha,previousAlpha:old.globalAlpha});
 }
 window.qa.legacyResults=output;
};
window.qa.clipping=()=>{
 const output=[];
 for(const heading of [Math.PI,0]){
  const a=document.createElement('canvas'),b=document.createElement('canvas'),negative=document.createElement('canvas'),mask=document.createElement('canvas');a.width=b.width=negative.width=mask.width=700;a.height=b.height=negative.height=mask.height=600;
  const current=a.getContext('2d'),control=b.getContext('2d'),ng=negative.getContext('2d'),mg=mask.getContext('2d'),origin={x:350,y:500},zoom=3;
  const visual={appearance:appearance('super'),armorId:'berserker',weaponIds:['wristblades']};
  const art=traversalTransportArtV246('escape_orb','vehicle'),geometry=traversalTransportGeometryV246(art,1536,1024,heading,zoom,origin);
  const layers=traversalOccupantLayersV253('escape_orb','vehicle');
  window.qa.markerVisible=true;window.qa.markerClipDisabled=false;drawMarkerTransport(current,origin,'vehicle','escape_orb',heading,zoom,{visual,speed:90,distance:137});
  window.qa.markerVisible=false;drawMarkerTransport(control,origin,'vehicle','escape_orb',heading,zoom,{visual,speed:90,distance:137});
  window.qa.markerVisible=true;window.qa.markerClipDisabled=true;drawMarkerTransport(ng,origin,'vehicle','escape_orb',heading,zoom,{visual,speed:90,distance:137});
  window.qa.markerVisible=false;window.qa.markerClipDisabled=false;
  const polygon=layers.interiorClip.map(p=>geometry.point(p));
  mg.beginPath();polygon.forEach((q,i)=>{if(i===0)mg.moveTo(q.x,q.y);else mg.lineTo(q.x,q.y);});mg.closePath();mg.fillStyle='#fff';mg.fill();
  const signedDistance=(x,y)=>{
   let inside=false,minimum=Infinity;
   for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const p=polygon[i],q=polygon[j],dx=q.x-p.x,dy=q.y-p.y;
    if((p.y>y)!==(q.y>y)&&x<(q.x-p.x)*(y-p.y)/(q.y-p.y)+p.x)inside=!inside;
    const t=Math.max(0,Math.min(1,((x-p.x)*dx+(y-p.y)*dy)/(dx*dx+dy*dy)));
    minimum=Math.min(minimum,Math.hypot(x-p.x-t*dx,y-p.y-t*dy));
   }
   return inside?minimum:-minimum;
  };
  // Canvas fill and clip can round the same subpixel edge differently. Verify
  // support against the actual unit pixel square, not only an 8-bit mask.
  const pixelIntersectionArea=(x,y)=>{
   let clipped=polygon;
   for(const [axis,boundary,lower] of [['x',x,true],['x',x+1,false],['y',y,true],['y',y+1,false]]){
    const next=[];
    for(let i=0;i<clipped.length;i++){
     const a=clipped[(i+clipped.length-1)%clipped.length],b=clipped[i];
     const ain=lower?a[axis]>=boundary:a[axis]<=boundary,bin=lower?b[axis]>=boundary:b[axis]<=boundary;
     if(ain!==bin){const t=(boundary-a[axis])/(b[axis]-a[axis]);next.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});}
     if(bin)next.push(b);
    }
    clipped=next;
   }
   return Math.abs(clipped.reduce((area,p,i)=>{const a=clipped[(i+clipped.length-1)%clipped.length];return area+a.x*p.y-p.x*a.y;},0))/2;
  };
  const aa=current.getImageData(0,0,700,600).data,bb=control.getImageData(0,0,700,600).data,nn=ng.getImageData(0,0,700,600).data,mm=mg.getImageData(0,0,700,600).data;
  let insideChanged=0,outsideChanged=0,boundaryChanged=0,unsupportedOutsideChanged=0,outsideDistanceMax=0,outsideDeltaMax=0,negativeOutsideChanged=0,negativeOutsideDistanceMax=0;
  const outsideSamples=[];
  for(let i=0;i<aa.length;i+=4){const difference=Math.max(Math.abs(aa[i]-bb[i]),Math.abs(aa[i+1]-bb[i+1]),Math.abs(aa[i+2]-bb[i+2]),Math.abs(aa[i+3]-bb[i+3]));
   const negativeDifference=Math.max(Math.abs(nn[i]-bb[i]),Math.abs(nn[i+1]-bb[i+1]),Math.abs(nn[i+2]-bb[i+2]),Math.abs(nn[i+3]-bb[i+3]));
   if(mm[i+3]>0){if(difference>3)insideChanged++;continue;}
   if(difference>3||negativeDifference>3){
    const x=(i/4)%700,y=Math.floor(i/4/700),distance=signedDistance(x+.5,y+.5);
    if(difference>3){const intersectionArea=pixelIntersectionArea(x,y);
     outsideChanged++;outsideDistanceMax=Math.max(outsideDistanceMax,-distance);outsideDeltaMax=Math.max(outsideDeltaMax,difference);
     if(intersectionArea>1e-10)boundaryChanged++;else unsupportedOutsideChanged++;
     if(outsideSamples.length<24)outsideSamples.push({x,y,delta:difference,alpha:aa[i+3],controlAlpha:bb[i+3],signedDistance:distance,intersectionArea});}
    if(negativeDifference>3){negativeOutsideChanged++;negativeOutsideDistanceMax=Math.max(negativeOutsideDistanceMax,-distance);}
   }
  }
  output.push({heading,insideChanged,outsideChanged,boundaryChanged,unsupportedOutsideChanged,outsideDistanceMax,outsideDeltaMax,outsideSamples,negativeOutsideChanged,negativeOutsideDistanceMax,source:art.src,clipPoints:layers.interiorClip.length});
 }
 window.qa.clippingResults=output;
};
window.qa.detail=mode=>{
 const modelId='escape_orb';
 const body=mode==='contact'?'ref10-heavy-cannon-statue':'observations-spiked-tail';
 const selected=selectUserHunterVariant(base.appearance,body),results=[];
 const visual={appearance:selected,armorId:'berserker',weaponIds:['wristblades','plasma-caster','combistick'],gauntletVariantId:'city-hunter'};
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#d5d9c4';g.font='600 25px sans-serif';
 g.fillText(mode==='contact'?'Orb — cas de portée maximale à zoom 1 : 5,534 px':'Orb — détail du visage, des mains et des reprises de reflets',24,40);
 g.fillStyle='#b8bca7';g.font='17px sans-serif';g.fillText(mode==='contact'?'ref10-heavy-cannon-statue • vitesse 200 • distance de phase 137 • croix rouge : prise source ; cercle clair : main atteinte':'Spiked Tail • source conservée • trois régions de reflet seulement, à opacité 0,22 / 0,16 / 0,16',24,70);
 [Math.PI,0].forEach((heading,index)=>{
  const origin={x:475+index*950,y:850},zoom=4;
  g.fillStyle='#24342e';g.fillRect(index*950+10,100,930,900);
  let paint={selected:0,ready:0,error:0,calibration:''};
  drawTraversalTransportV246(g,origin,'vehicle',modelId,heading,zoom,{visual,speed:200,distance:137,
   report:(selected,ready,error,calibration)=>{paint={selected,ready,error,calibration};}});
  const art=traversalTransportArtV246(modelId,'vehicle'),size=hunterWorldMorphologyV1(selected);
  const geometry=traversalTransportGeometryV246(art,1536,1024,heading,zoom,origin);
  const pose=traversalMountedPoseV246(selected,art,geometry,200,137,false,size.heightScale,size.widthScale);
  if(mode==='contact')for(const name of ['handFront','handBack']){
   const target=pose.targets[name],contact=pose.contacts[name];g.lineWidth=1.5;g.strokeStyle='#ff7777';
   g.beginPath();g.moveTo(target.x-5,target.y);g.lineTo(target.x+5,target.y);g.moveTo(target.x,target.y-5);g.lineTo(target.x,target.y+5);g.stroke();
   g.strokeStyle='#e7e8d0';g.beginPath();g.arc(contact.x,contact.y,4,0,Math.PI*2);g.stroke();
  }
  g.textAlign='center';g.fillStyle='#d5d9c4';g.font='16px sans-serif';g.fillText(body+' / '+(index===0?'gauche':'droite'),origin.x,945);
  g.fillStyle='#b8bca7';g.font='15px monospace';g.fillText(paint.ready+'/'+paint.selected+' calques · écart maximal au zoom ×4 : '+paint.error.toFixed(3)+' px',origin.x,975);g.textAlign='left';
  results.push({modelId,body,heading,speed:200,distance:137,zoom,...paint,handErrors:{front:pose.contactError.handFront,back:pose.contactError.handBack},contacts:pose.contacts,targets:pose.targets});
 });
 window.qa.detailResults=results;
};
window.qa.render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', logLevel: 'silent',
  plugins: [{ name: 'exact-renderer-snapshots', setup(builder) {
    builder.onResolve({ filter: /^(v252-renderer-snapshot|v253-marker-renderer)$/ }, args => ({ path: args.path, namespace: 'driver-proof' }));
    builder.onLoad({ filter: /.*/, namespace: 'driver-proof' }, args => ({ contents: args.path === 'v252-renderer-snapshot' ? baselineRenderer : markerModule,
      resolveDir: resolve(root, 'app/game'), loader: 'ts' }));
  } }] });
const bundleSha256 = createHash('sha256').update(compiled.outputFiles[0].text).digest('hex');
const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const assetErrors = [], pageErrors = [], cases = [], captures = [];
const partial = { legacy: [], clipping: [], details: [] };
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f}canvas{display:block}</style><canvas width="1900" height="1060"></canvas><script src="/qa.js"></script>'); }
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
let browser, stage = 'browser-launch', report;
try {
  browser = await chromium.launch({ executablePath: browserPath, headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1900, height: 1060 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => pageErrors.push(String(error)));
  page.setDefaultTimeout(60000);
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let index = 0; index < 2; index++) {
    stage = 'real-body-page-' + index;
    await page.evaluate(value => { window.qa.page = value; window.qa.render(); }, index);
    await page.waitForFunction(() => { window.qa.render(); return window.qa.results.length === 15 && window.qa.results.every(item => item.selected > 0 && item.selected === item.ready); }, null, { polling: 500, timeout: 120000 });
    const current = await page.evaluate(() => window.qa.results);
    assert.equal(current.length, 15);
    assert.ok(current.every(item => item.feetError < .02 && item.saddleError < .00001));
    assert.ok(current.every(item => item.imageKind === 'catalogue' && item.calibration === 'profile-sockets'));
    cases.push(...current);
    const name = 'canvas-occupied-stations-' + (index === 0 ? 'left' : 'right') + '.png';
    await page.locator('canvas').screenshot({ path: resolve(out, name) }); captures.push(name);
    console.log('V253 Canvas', index === 0 ? 'left' : 'right', 'passed:', current.length, 'compositions');
  }
  stage = 'previous-stations-pixel-regression';
  await page.evaluate(() => window.qa.legacy());
  await page.waitForFunction(() => { window.qa.legacy(); return window.qa.legacyResults.every(item => item.kind !== 'indicator' && item.oldKind !== 'indicator'
    && item.selected === item.ready && item.previous.selected === item.previous.ready
    && (item.expectsVisibleBody ? item.selected > 0 && item.previous.selected > 0 : item.selected === 0 && item.previous.selected === 0)); }, null, { polling: 500, timeout: 120000 });
  const legacy = await page.evaluate(() => window.qa.legacyResults);
  partial.legacy = legacy;
  assert.equal(legacy.length, 14);
  assert.equal(legacy.filter(item => item.expectsVisibleBody).length, 10);
  assert.ok(legacy.every(item => item.expectsVisibleBody ? item.selected > 0 && item.previous.selected > 0 : item.selected === 0 && item.previous.selected === 0), 'Five inhabited stations retain a body; the closed cabin and uncrewed drone retain none');
  assert.ok(legacy.every(item => item.changedPixels === 0), 'Previous stations retain exactly the same Canvas pixels with the same current avatar code');
  assert.ok(legacy.every(item => Math.abs(item.alpha - .73) < 1e-6 && item.alpha === item.previousAlpha), 'Caller alpha is preserved');
  stage = 'sphere-production-clip';
  await page.evaluate(() => window.qa.loadMarkers());
  await page.evaluate(() => window.qa.clipping());
  const clipping = await page.evaluate(() => window.qa.clippingResults);
  partial.clipping = clipping;
  assert.equal(clipping.length, 2);
  assert.ok(clipping.every(item => item.negativeOutsideChanged > 100 && item.negativeOutsideDistanceMax > 32), 'Negative controls with clipping disabled expose marker pixels far outside the sphere');
  assert.ok(clipping.every(item => item.insideChanged > 100 && item.unsupportedOutsideChanged === 0), 'Every changed marker pixel has geometric support inside the sphere; subpixel boundary coverage is recorded explicitly');
  const details = [];
  for (const mode of ['contact', 'glass']) {
    stage = 'detail-' + mode;
    await page.evaluate(value => window.qa.detail(value), mode);
    await page.waitForFunction(value => { window.qa.detail(value); return window.qa.detailResults.every(item => item.selected > 0 && item.selected === item.ready); }, mode, { polling: 500, timeout: 120000 });
    details.push(...await page.evaluate(() => window.qa.detailResults));
    partial.details = details;
    const name = 'canvas-' + mode + '-detail.png';
    await page.locator('canvas').screenshot({ path: resolve(out, name) }); captures.push(name);
  }
  assert.deepEqual(await sourceHashes(), codeSha256, 'Proof sources remained unchanged after compilation');
  report = { status: 'PASS', cases, legacy, clipping, details, captures, codeSha256, bundleSha256, baselineCommit,
    assetErrors: [...new Set(assetErrors)], pageErrors, assetSource: 'Working tree or exact HEAD Git blob, without image extraction',
    scope: 'Thirty production Canvas compositions with five bodies including the actual Feral backpack, plus four enlarged contact/glass details. Fourteen pixel comparisons isolate the renderer change against V252 with the same current avatar and catalogues. Two pixel-marker checks execute the exact production renderer function to prove sphere clipping, with negative controls and analytical unit-pixel/polygon intersection at antialiased boundaries; markers are not used in the real-body compositions.',
    limits: 'No driver added to the four unresolved machines. No guards, suspended harness, new directional art, optical glass reconstruction, source-image revalidation or full-game performance claim. Original contact errors and source art status are retained.' };
  assert.equal(report.assetErrors.length, 0); assert.equal(pageErrors.length, 0);
  await writeFile(resolve(out, 'canvas-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ cases: cases.length, legacy: legacy.length, clipping: clipping.length, captures, missing: report.assetErrors.length, pageErrors: pageErrors.length }));
} catch (error) {
  report = { status: 'FAIL', stage, failure: String(error), cases, captures, ...partial, codeSha256, bundleSha256, assetErrors: [...new Set(assetErrors)], pageErrors };
  await writeFile(resolve(out, 'canvas-attempt-' + new Date().toISOString().replaceAll(':', '-') + '.json'), JSON.stringify(report, null, 2) + '\n');
  throw error;
} finally {
  try { await browser?.close(); }
  finally { await new Promise(resolve => server.close(resolve)); }
}
