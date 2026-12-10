#!/usr/bin/env node
/** Interaction and clipping checks against the production inspector, without a campaign fixture. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(root,process.env.YAUTJA_INSPECTOR_QA_OUT??'production/modular-weapons-20261207/qa/inspector-20261208');
mkdirSync(out,{recursive:true});
const kits=JSON.parse(readFileSync(resolve(root,'app/game/data/modularWeaponKits.json'),'utf8')).kits;
const bundle=await build({stdin:{contents:`import {useState} from 'react';import {createRoot} from 'react-dom/client';
  import Inspector from './app/game/ModularWeaponInspector';import {MODULAR_WEAPON_KITS} from './app/game/modularWeapons';
  function Workbench(){const [id,setId]=useState(MODULAR_WEAPON_KITS[0].id);return <main><h1>Arsenal — contrôle de l’inspecteur</h1>
  <label>Modèle de contrôle<select data-model-select value={id} onChange={event=>setId(event.target.value)}>
  {MODULAR_WEAPON_KITS.map(kit=><option key={kit.id} value={kit.id}>{kit.id}</option>)}</select></label><Inspector visualId={id}/></main>;}
  createRoot(document.getElementById('root')).render(<Workbench/>);`,loader:'tsx',resolveDir:root},
  bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',target:'es2022',outfile:'/tmp/yautja-inspector-qa/fixture.js',logLevel:'silent'});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')),css=bundle.outputFiles.find(f=>f.path.endsWith('.css'));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja inspector QA</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#0b1412;color:#edf6ee;font:16px Arial,sans-serif}main{max-width:920px;margin:auto}h1{font-size:24px}a{color:#d2ddb4}select{font:inherit;max-width:100%;display:block;padding:8px;background:#24372c;color:#edf6ee}button{font:inherit}button:disabled{opacity:.5}input{min-height:32px}@media(max-width:600px){body{padding:10px}h1{font-size:20px}}</style><div id="root"></div><script src="/fixture.js"></script></html>';
const errors=[],missing=[],results=[];
const server=createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(html);return;}
    if(url.pathname==='/fixture.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(js.contents);return;}
    if(url.pathname==='/fixture.css'){res.writeHead(200,{'Content-Type':'text/css'});res.end(css?.contents??'');return;}
    if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
    const file=resolve(root,'public'+decodeURIComponent(url.pathname));
    if(!file.startsWith(resolve(root,'public')+sep))throw Error('Invalid public path');
    res.writeHead(200,{'Content-Type':extname(file)==='.png'?'image/png':'application/octet-stream'});res.end(readFileSync(file));
  }catch(error){missing.push(req.url);res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser,failure;
const inFrame=page=>page.locator('[data-modular-weapon]').evaluate(svg=>{
  const box=svg.viewBox.baseVal,misses=[];
  for(const group of svg.querySelectorAll('[data-weapon-part]')){
    const matrix=group.transform.baseVal.consolidate().matrix;
    const image=group.querySelector('image'),w=image.width.baseVal.value,h=image.height.baseVal.value;
    const points=[[0,0],[w,0],[0,h],[w,h]];
    const circle=group.querySelector('circle');
    if(circle){const x=circle.cx.baseVal.value,y=circle.cy.baseVal.value,r=circle.r.baseVal.value+2;points.push([x-r,y-r],[x+r,y+r]);}
    for(const [x,y]of points){const p=new DOMPoint(x,y).matrixTransform(matrix);
      if(p.x<box.x-1e-6||p.y<box.y-1e-6||p.x>box.x+box.width+1e-6||p.y>box.y+box.height+1e-6)misses.push(group.dataset.weaponPart);}
    // SVGMatrix exposes float precision in Chromium; source matrices are tested at 1e-10 separately.
    if(Math.abs(Math.hypot(matrix.a,matrix.b)-1)>1e-6)misses.push('source-scale');
  }
  return misses;
});
const matrices=page=>page.locator('[data-weapon-part]').evaluateAll(groups=>groups.map(g=>g.getAttribute('transform')));
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const phaseNear=async(page)=>{
  await page.getByLabel('Phase de la chaîne').focus();await page.keyboard.press('End');
  for(let n=0;n<12;n++)await page.keyboard.press('ArrowLeft');
};
try{
  browser=await chromium.launch({executablePath:process.env.YAUTJA_WEAPON_CHROMIUM??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1200,height:1100}});page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin);
  for(const kit of kits){
    await page.locator('[data-model-select]').selectOption(kit.id);
    const view=page.locator(`[data-modular-weapon="${kit.id}"]`);await view.waitFor();
    assert.equal(await view.locator('[data-weapon-part]').count(),kit.parts.length);
    await view.locator('image').evaluateAll(async elements=>Promise.all(elements.map(element=>new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve(true);image.onerror=()=>reject(Error(element.href.baseVal));image.src=element.href.baseVal;
    }))));
    const hasDeployment=kit.parts.some(p=>['hinge','slide'].includes(p.joint.type)),hasChain=kit.parts.some(p=>p.joint.type==='chain');
    assert.equal(await page.getByLabel('Déploiement',{exact:true}).count(),hasDeployment?1:0,kit.id+' applicable deployment');
    assert.equal(await page.getByLabel('Phase de la chaîne').count(),hasChain?1:0,kit.id+' applicable phase');
    assert.deepEqual(await inFrame(page),[],kit.id+' native rest frame');
    await page.getByRole('button',{name:'Afficher les pivots',exact:true}).click();
    await page.getByRole('button',{name:'Pièces écartées',exact:true}).click();
    if(hasDeployment){await page.getByLabel('Déploiement',{exact:true}).focus();await page.keyboard.press('Home');}
    if(hasChain)await phaseNear(page);
    assert.deepEqual(await inFrame(page),[],kit.id+' posed exploded frame including pivots');
    await page.getByLabel('Examiner une pièce').selectOption(kit.parts.at(-1).id);
    assert.equal(await page.getByRole('link',{name:'Télécharger cette pièce',exact:true}).getAttribute('href'),kit.parts.at(-1).src);
    await page.getByRole('button',{name:'Vue d’origine',exact:true}).click();
    assert.equal(await page.getByLabel('Examiner une pièce').inputValue(),'');assert.equal(await view.locator('circle').count(),0);
    if(hasDeployment)assert.equal(await page.getByLabel('Déploiement',{exact:true}).inputValue(),'1');
    assert.ok((await view.locator('[data-weapon-part]').evaluateAll(parts=>parts.map(p=>p.getAttribute('opacity')))).every(o=>o==='1'));
    results.push({id:kit.id,parts:kit.parts.length,status:'PASS',completeFrame:true,nativePartDownload:true,controlsByJoint:true,reset:true});
  }
  await page.locator('[data-model-select]').selectOption('clan-leader-tentacle-neca');
  await page.getByRole('button',{name:'Pièces écartées',exact:true}).click();
  await page.getByRole('button',{name:'Afficher les pivots',exact:true}).click();
  await phaseNear(page);assert.deepEqual(await inFrame(page),[]);
  await page.locator('main').screenshot({path:resolve(out,'clan-leader-complete-frame.png')});
  await page.getByRole('button',{name:'Animer la chaîne',exact:true}).click();
  const firstMatrices=await matrices(page),stableBox=await page.locator('[data-modular-weapon]').getAttribute('viewBox');
  await page.waitForFunction(before=>JSON.stringify([...document.querySelectorAll('[data-weapon-part]')].map(g=>g.getAttribute('transform')))!==JSON.stringify(before),firstMatrices);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('[data-modular-weapon]').getAttribute('viewBox'),stableBox,'cycle camera does not zoom');
  assert.deepEqual(await inFrame(page),[],'animated frame');
  await page.getByRole('button',{name:'Arrêter',exact:true}).click();await settle(page);
  const paused=await matrices(page);await page.waitForTimeout(220);assert.deepEqual(await matrices(page),paused,'pause holds the displayed pose');
  await page.getByLabel('Examiner une pièce').selectOption('tip');
  await page.locator('[data-model-select]').selectOption('scout-long-range-blaster-neca');
  assert.equal(await page.getByLabel('Examiner une pièce').inputValue(),'','model change clears previous selection');
  assert.equal(await page.getByRole('button',{name:'Assemblage',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-modular-weapon] circle').count(),0);
  assert.equal(await page.getByLabel('Déploiement',{exact:true}).count(),0);
  assert.ok((await page.locator('main').textContent()).includes('Pièces fixes'));
  await page.locator('[data-model-select]').selectOption('wolf-chain-whip-avpr');
  assert.equal(await page.getByLabel('Phase de la chaîne').inputValue(),'0');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.querySelector('button[disabled]')?.textContent==='Animer la chaîne');
  const beforeManual=await matrices(page);await phaseNear(page);
  assert.notDeepEqual(await matrices(page),beforeManual,'manual phase remains usable with reduced motion');
  await settle(page);const reduced=await matrices(page);await page.waitForTimeout(220);assert.deepEqual(await matrices(page),reduced);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>![...document.querySelectorAll('button')].find(b=>b.textContent==='Animer la chaîne')?.disabled);
  await page.getByRole('button',{name:'Animer la chaîne',exact:true}).click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.querySelector('[data-modular-weapon]')?.dataset.chainCycle==='false');
  await settle(page);const preferenceStopped=await matrices(page);await page.waitForTimeout(220);assert.deepEqual(await matrices(page),preferenceStopped);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'mobile overflow');
  assert.deepEqual(await inFrame(page),[],'mobile full-frame');
  await page.locator('main').screenshot({path:resolve(out,'wolf-whip-reduced-motion-mobile.png')});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
}catch(error){failure=String(error);console.error(failure);}
finally{
  const report={status:failure?'FAIL':'PASS',browser:browser?.version(),failure,models:results.length,results,errors,missing,
    scope:'Production inspector, native-coordinate framing, actual keyboard/click controls, cycle pause, model switching, reduced-motion changes and 390px mobile. Not a campaign or artistic certification.'};
  writeFileSync(resolve(out,'browser.json'),JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();await new Promise(r=>server.close(r));
  console.log(JSON.stringify({status:report.status,models:report.models,browser:report.browser,failure}));
}
if(failure)process.exitCode=1;
