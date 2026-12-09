/** Source/equipped/underbody board and real Canvas rig poses, without editing aggregate catalogues. */
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const prod=dirname(fileURLToPath(import.meta.url)),root=resolve(prod,'../../..');
const compiled=JSON.parse(await readFile(resolve(prod,'compiled/observations-spiked-tail.json'),'utf8'));
const manifest=JSON.parse(await readFile(resolve(root,'app/game/data/userHunterVariants.json'),'utf8'));
const id=compiled.variant.id;
const qaManifest={...manifest,variants:[...manifest.variants.filter(v=>v.id!==id),compiled.variant],
  parts:[...manifest.parts.filter(p=>p.variantId!==id),...compiled.parts]};
const bundle=await build({stdin:{resolveDir:root,loader:'ts',contents:`
import {defaultSave} from './app/game/save';
import {selectUserHunterVariant,USER_HUNTER_VARIANTS,userHunterVariantParts} from './app/game/userHunterVariants';
import {drawTraversalFootHunterV246} from './app/game/homeworldTraversalAvatarV246';
import {drawTraversalTransportV246} from './app/game/homeworldTraversalRendererV231';
const appearance=selectUserHunterVariant(defaultSave('2026-12-08T00:00:00.000Z').appearance,'observations-spiked-tail');
const visual={appearance,armorId:'hunter',weaponIds:[]};
const cases=[{id:'idle',speed:0,distance:0,tick:60},{id:'walk',speed:90,distance:29,tick:60},{id:'run',speed:190,distance:52,tick:60},{id:'mounted',speed:90,distance:42,tick:60}];
window.qa={variant:USER_HUNTER_VARIANTS.find(v=>v.id==='observations-spiked-tail'),parts:userHunterVariantParts(appearance),results:[]};
window.qa.render=()=>{window.qa.results=cases.map(item=>{const c=document.getElementById(item.id),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
g.fillStyle='#263830';g.fillRect(0,0,c.width,c.height);let result={selected:0,ready:0,error:0};
if(item.id==='mounted')drawTraversalTransportV246(g,{x:180,y:272},'mount','kha_rha',0,2.4,{visual,speed:item.speed,distance:item.distance,report:(selected,ready,error)=>{result={selected,ready,error};}});
else result=drawTraversalFootHunterV246(g,visual,{x:180,y:355,heading:0,zoom:4,speed:item.speed,distance:item.distance,tick:item.tick});
return{id:item.id,...result};});};window.qa.render();
`},bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',plugins:[{name:'additive-fixture-manifest',setup(b){b.onLoad({filter:/app\/game\/data\/userHunterVariants\.json$/},()=>({contents:JSON.stringify(qaManifest),loader:'json'}));}}]});
const html=`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#17231e;color:#e0e5d5;font:15px Arial,sans-serif}h1{font-size:25px;margin:22px 24px 8px}p{margin:0 24px 18px;color:#b9cbb8}main{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:0 22px}.tile{background:#263830;border:1px solid #53634e;border-radius:8px;padding:12px;text-align:center}.tile img{display:block;height:500px;max-width:100%;object-fit:contain;margin:auto}.tile h2{font-size:17px;margin:10px 0 3px}.tile small{color:#bbcab2}section{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:18px 22px}canvas{display:block;width:100%;height:auto}.pose{text-align:center;background:#263830;border:1px solid #53634e;border-radius:8px;overflow:hidden}.pose b{display:block;padding:9px}footer{font-size:13px;color:#c4cdb9;padding:0 24px 18px;line-height:1.55}</style>
<h1>Spiked Tail — corps modulaire issu de la référence utilisateur</h1><p>15 segments anatomiques permanents · 17 équipements amovibles · couronne et rayures propres au sujet</p>
<main><div class="tile"><img src="/reference.jpg"><h2>Photographie fournie</h2><small>Source d’identité conservée</small></div><div class="tile"><img src="/assets/user-variants/observations-spiked-tail/full.png"><h2>Assemblage des modules exportés</h2><small>Respirateur, plaques, gant et appendice séparables</small></div><div class="tile"><img src="/assets/user-variants/observations-spiked-tail/body-source.png"><h2>Sous-corps continu</h2><small>Zones sous l’armure et sous le respirateur inférées</small></div></main>
<section>${['idle','walk','run','mounted'].map((pose,index)=>`<div class="pose"><canvas id="${pose}" width="360" height="390"></canvas><b>${['Repos animé','Marche','Course','Position montée'][index]}</b></div>`).join('')}</section>
<footer>Adaptation générée de travail : aucun label canonique 1:1. Le visage sous le respirateur, les surfaces cachées et la pose neutre sont reconstruits.<br>Caps d’articulation en pixels opaques partagés ; reconstruction du sous-corps à l’arrêt : erreur RGBA maximale 0. Le moteur utilise les mêmes pièces dans chaque pose.</footer><script src="/model.js"></script>`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--disable-gpu']});
const missing=[],errors=[];
try{
  const page=await browser.newPage({viewport:{width:1480,height:1200},deviceScaleFactor:1});
  page.on('pageerror',error=>errors.push(String(error)));
  await page.route('http://spiked-tail.local/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:html});
    if(path==='/model.js')return route.fulfill({contentType:'text/javascript',body:bundle.outputFiles[0].text});
    const file=path==='/reference.jpg'?resolve(prod,'source/user-spiked-reference.jpg'):resolve(root,'public','.'+decodeURIComponent(path));
    if(path!=='/reference.jpg'&&!file.startsWith(resolve(root,'public')+sep))return route.fulfill({status:400});
    try{return route.fulfill({body:await readFile(file),contentType:({'.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'})[extname(file)]??'application/octet-stream'});}
    catch{missing.push(path);return route.fulfill({status:404});}
  });
  await page.goto('http://spiked-tail.local/',{waitUntil:'domcontentloaded'});
  for(let i=0;i<8;i++){await page.waitForTimeout(300);if(await page.evaluate(()=>{window.qa.render();return window.qa.results.every(r=>r.selected>0&&r.selected===r.ready);} ))break;}
  await page.locator('img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
  const report=await page.evaluate(()=>({id:window.qa.variant?.id,partCount:window.qa.parts.length,
    allPartsOwned:window.qa.parts.every(p=>p.variantId==='observations-spiked-tail'),results:window.qa.results}));
  report.missing=missing;report.pageErrors=errors;report.bodyReconstructionMaxRGBAError=compiled.verification.bodyReconstructionMaxRGBAError;
  await mkdir(resolve(prod,'qa'),{recursive:true});
  await page.screenshot({path:resolve(prod,'qa/source-and-model.png'),fullPage:true});
  await writeFile(resolve(prod,'qa/browser-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  assert.equal(report.id,id);assert.equal(report.partCount,32);assert.ok(report.allPartsOwned);
  assert.ok(report.results.every(r=>r.selected===r.ready&&r.selected===32));assert.equal(missing.length,0);assert.equal(errors.length,0);
}finally{await browser.close();}
