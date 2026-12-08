/** Real Canvas painter; no mocked draw calls or replacement avatar assets. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const observations = process.env.BODY_OBSERVATIONS_V250 === '1';
const profiles = process.env.TRANSPORT_PROFILES_V251 === '1';
const out = resolve(root, profiles ? 'production/freeroam-modular-presence-20261208/profiles-v251'
  : observations ? 'production/user-body-observations-20261208/integration' : 'docs/qa/freeroam-modular-20261208');
await mkdir(out, { recursive: true });
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {drawTraversalFootHunterV246} from './app/game/homeworldTraversalAvatarV246';
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
import {defaultSave} from './app/game/save';
import {selectUserHunterVariant,selectUserHunterPart,USER_HUNTER_EQUIPMENT_SLOTS} from './app/game/userHunterVariants';
import {applyHunterMorphologyProfileV185} from './app/game/hunterMorphologyProfilesV185';
const observations=${observations};
const profiles=${profiles};
const base=defaultSave('2026-12-08T00:00:00.000Z');
const canvas=document.querySelector('canvas'), g=canvas.getContext('2d');
const morphs=['classic','elder','super','feral','huntress','young'];
const visual=(morph)=>({appearance:{...base.appearance,bodyMorphId:morph},armorId:'berserker',weaponIds:['wristblades','plasma-caster','combistick'],gauntletVariantId:'city-hunter'});
const cases=[];
morphs.forEach((morph,index)=>cases.push({id:'foot-'+morph,label:morph,visual:visual(morph),x:index*250+125,y:230,mode:'foot',zoom:2,heading:0}));
for(const [row,id] of ['sand_skimmer','kha_rha'].entries())for(const [index,morph] of ['classic','super','feral','young'].entries())
 cases.push({id:id+'-'+morph,label:id+' / '+morph+' / '+index*90+'°',visual:visual(morph),x:index*375+188,y:row*310+485,mode:id==='kha_rha'?'mount':'vehicle',modelId:id,zoom:1.55,heading:index*Math.PI/2});
for(const [index,id] of ['series02-rhino-rider','series02-biomech-rider'].entries())cases.push({id,label:id,visual:{...visual('classic'),appearance:selectUserHunterVariant(base.appearance,id)},x:188+index*375,y:1100,mode:'mount',modelId:'kha_rha',zoom:1.55,heading:0});
let red=visual('classic');red.appearance={...red.appearance,piecesV146:{...red.appearance.piecesV146,skin:{primary:'#be4c38',secondary:'#571817',accent:'#f3b34d',light:null},chest:{primary:'#b5a033',secondary:'#393519',accent:'#ebd983',light:null}},skinPatternIdV146:'marbled'};
cases.push({id:'pigment-red',label:'Pigments peau + plastron',visual:red,x:938,y:1110,mode:'foot',zoom:2,heading:0});
cases.push({id:'parked',label:'Monture stationnée / sans cavalier',x:1313,y:1100,mode:'mount',modelId:'kha_rha',zoom:1.55,heading:0});
if(observations){
 cases.length=0;
 for(const [row,profile] of ['spiked-tail-kenner','hornhead-life-and-death','bone-crown-user-reference'].entries()){
  const appearance=applyHunterMorphologyProfileV185(base.appearance,profile);
  const equipped={appearance,armorId:'scout',weaponIds:[]};
  let bare=appearance;
  for(const slot of USER_HUNTER_EQUIPMENT_SLOTS)bare=selectUserHunterPart(bare,slot,null);
  const y=300+row*350;
  cases.push({id:profile+'-equipped',label:profile+' / équipé',visual:equipped,x:188,y,mode:'foot',zoom:2.4,heading:0});
  cases.push({id:profile+'-anatomy',label:'Corps sans armure / visage découvert',visual:{...equipped,appearance:bare},x:563,y,mode:'foot',zoom:2.4,heading:Math.PI});
  cases.push({id:profile+'-mount',label:'Kha-rha / '+row*90+'°',visual:equipped,x:938,y,mode:'mount',modelId:'kha_rha',zoom:1.75,heading:row*Math.PI/2});
  cases.push({id:profile+'-vehicle',label:'Skimmer / '+(row+1)*90+'°',visual:equipped,x:1313,y,mode:'vehicle',modelId:'sand_skimmer',zoom:1.65,heading:(row+1)*Math.PI/2});
 }
 red={...cases[0].visual,appearance:{...cases[0].visual.appearance,piecesV146:red.appearance.piecesV146}};
}
if(profiles){
 cases.length=0;
 for(const [row,modelId] of ['clan_hoverbike','scout_grav_sled','trophy_carrier','ice_fang'].entries())
  for(const [column,body] of ['classic','super','young','observations-spiked-tail'].entries()){
   const selected=body.startsWith('observations-')?{...visual('classic'),appearance:selectUserHunterVariant(base.appearance,body)}:visual(body);
   cases.push({id:modelId+'-'+body,label:modelId+' / '+body,visual:selected,x:188+column*375,y:270+row*270,
    mode:modelId==='ice_fang'?'mount':'vehicle',modelId,zoom:1.55,heading:column%2===0?Math.PI:0});
  }
}
window.qa={cases,results:[],tick:80,reduced:false};
function render(){g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);
g.fillStyle='#d5d9c4';g.font='600 20px sans-serif';g.fillText(profiles?'Postes de conduite — sièges, plateformes et contacts mesurés':observations?'Corps des trois références — atelier et free roam':'Free roam — personnalisation et contacts du rig natif',24,30);
g.font='13px sans-serif';g.fillStyle='#99afa3';g.fillText(profiles?'PNG existants • stature conservée • debout sur Sled et Carrier • commandes adaptées, vues opposées non produites':observations?'Corps issus des références fournies • pièces articulées • vue frontale sur transports vus de dessus, fidélité des autres angles à valider':'Art existant • taille/proportions communes au corps et à son équipement • corps en vue 3/4, pas validation cinéma multi-vue',24,53);
const results=[];
for(const item of cases){g.save();const compact=item.mode==='foot'&&item.y<300,top=compact?76:item.y-165;
g.fillStyle='#24342e';g.fillRect(item.x-(compact?119:181),top,compact?238:362,compact?190:profiles?260:286);
g.strokeStyle='#496150';g.lineWidth=1;g.beginPath();g.ellipse(item.x,item.y,50,12,0,0,Math.PI*2);g.stroke();
let result={selected:0,ready:0,error:0};
if(item.mode==='foot')result=drawTraversalFootHunterV246(g,item.visual,{x:item.x,y:item.y,heading:item.heading,speed:0,distance:0,tick:window.qa.tick,zoom:item.zoom,reducedMotion:window.qa.reduced});
else drawTraversalTransportV246(g,{x:item.x,y:item.y},item.mode,item.modelId,item.heading,item.zoom,item.visual?{visual:item.visual,speed:90,distance:window.qa.tick,reducedMotion:window.qa.reduced,report:(selected,ready,error,calibration)=>{result={selected,ready,error,calibration};}}:undefined);
g.textAlign='center';g.fillStyle='#d5d9c4';g.font=profiles?'12px sans-serif':'13px sans-serif';g.fillText(item.label,item.x,compact?252:item.y+(profiles?65:105));
g.fillStyle=result.selected===result.ready?'#9cc8a6':'#dfa979';g.font='11px monospace';if(item.visual)g.fillText(result.ready+'/'+result.selected+' calques',item.x,compact?268:item.y+(profiles?83:123));
g.restore();results.push({id:item.id,...result});}window.qa.results=results;}
window.qa.render=render;
window.qa.sampleFoot=(reduced,tick,pigment=false)=>{const c=document.createElement('canvas');c.width=250;c.height=240;const g=c.getContext('2d');
g.fillStyle='#18221f';g.fillRect(0,0,250,240);drawTraversalFootHunterV246(g,pigment?red:cases[0].visual,{x:125,y:210,heading:0,speed:0,distance:0,tick,zoom:2,reducedMotion:reduced});return Array.from(g.getImageData(0,0,250,240).data);};
render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', logLevel: 'silent' });
const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const assetErrors = [];
const server = createServer(async (req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f}canvas{display:block}</style><canvas width="1500" height="1240"></canvas><script src="/qa.js"></script>'); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(compiled.outputFiles[0].text); }
  const path = resolve(root, 'public', '.' + decodeURIComponent((req.url ?? '/').split('?')[0]));
  if (!path.startsWith(resolve(root, 'public') + sep)) { res.writeHead(400); return res.end(); }
  try { const bytes = await readFile(path); res.setHeader('content-type', mime[extname(path)] ?? 'application/octet-stream'); res.end(bytes); }
  catch { assetErrors.push(req.url); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(Number(process.env.QA_PORT ?? 38951), '127.0.0.1', resolve));
console.log('Canvas QA server ready');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
try {
  console.log('Canvas QA browser ready');
  const page = await browser.newPage({ viewport: { width: 1500, height: 1240 }, deviceScaleFactor: 1 });
  console.log('Canvas QA page ready');
  page.setDefaultTimeout(20000);
  const pageErrors=[];page.on('pageerror',error=>{pageErrors.push(String(error));console.error('Canvas QA page error',String(error));});
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded' });
  console.log('Canvas QA fixture loaded');
  console.log('Canvas QA cases',await page.evaluate(()=>window.qa?.results?.length));
  assert.equal(await page.evaluate(()=>window.qa?.results?.length),profiles?16:observations?12:18,'All fixture cases initialized');
  // Paint static contact sheets at a bounded cadence; eighteen simultaneous
  // avatars must not become an artificial perpetual high-FPS load in software Chromium.
  for(let attempt=0;attempt<6;attempt++){
    await page.waitForTimeout(500);
    const ready=await page.evaluate(()=>{window.qa.render();return window.qa.results.filter(item=>item.id!=='parked').every(item=>item.selected>0&&item.selected===item.ready);});
    console.log('Canvas QA paint',attempt+1,ready);
    if(ready)break;
  }
  console.log('Canvas QA assets inspected');
  const report=await page.evaluate(()=>{
    const stillA=window.qa.sampleFoot(true,0),stillB=window.qa.sampleFoot(true,180);
    const idleA=window.qa.sampleFoot(false,0),idleB=window.qa.sampleFoot(false,60),pigment=window.qa.sampleFoot(false,0,true);
    return{cases:window.qa.results,reducedMotionStable:stillA.every((n,i)=>n===stillB[i]),idleActuallyChanges:idleA.some((n,i)=>n!==idleB[i]),
      pigmentsChangePixels:idleA.some((n,i)=>n!==pigment[i]),
      limitation:'Selected bodies are front/three-quarter drawings on overhead transports; loaded layers and physical anchors are verified, but directional artwork and cinema fidelity are not certified.'};
  });
  report.assetErrors=[...new Set(assetErrors)];report.pageErrors=pageErrors;
  if(profiles)report.limitation='Source PNGs and pilot stations verified in sixteen Canvas compositions. Original full-body frontal/three-quarter art remains; no new directional body or canonical scale claim. Bounded control extensions connect the original console to the actual grip; unreachable authored grip distance remains reported.';
  await page.locator('canvas').screenshot({path:resolve(out,'canvas-contact-sheet.png')});
  await writeFile(resolve(out,'canvas-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  assert.equal(pageErrors.length,0,'Browser errors');assert.equal(report.assetErrors.length,0,'Missing selected assets');
  assert.ok(report.cases.filter(item=>item.id!=='parked').every(item=>item.selected>0&&item.selected===item.ready),'Every selected layer is really drawn');
  assert.ok(report.reducedMotionStable,'Reduced motion stays still');assert.ok(report.idleActuallyChanges,'Idle is animated');
  assert.ok(report.pigmentsChangePixels,'Chosen skin and armour pigments change actual Canvas pixels');
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
