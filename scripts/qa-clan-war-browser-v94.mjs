/** Actual free-clan-war panel and stores, isolated localhost storage and native
 * locks. Public resources use their exact committed Git bytes; this is not a
 * campaign victory or artistic-fidelity audit. */
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {reportGithubActionsFailure} from './lib/github-actions-annotation.mjs';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const native=createPinnedNativePublicServerV94({root,sourceCommit:process.env.CLAN_WAR_BROWSER_SOURCE_COMMIT??process.env.SOURCE_COMMIT});
// Native lazy images in the mounted-but-hidden doctrine stay deferred in Chrome.
// Request those same source URLs eagerly in this harness, then keep the shared
// all-image decode and exact Git/HTTP checks. Image-loading performance is outside
// this fixture's qualification; no pixel or gameplay state is substituted.
async function ready(page){
 // The fixture API is published during render, before every hidden child mounts.
 // Observe late native image nodes for this bounded check, including rerenders.
 const observer=await page.evaluateHandle(()=>{
  const request=()=>{for(const image of document.images)if(image.loading==='lazy')image.loading='eager';};
  const pending=new MutationObserver(request);
  pending.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['loading']});
  request();
  return pending;
 });
 try{await native.ready(page);}
 finally{try{await observer.evaluate(pending=>pending.disconnect());}finally{await observer.dispose();}}
}
const outputDirectory=path.resolve(root,process.env.CLAN_WAR_BROWSER_OUTPUT||'outputs/qa-audit-v94');
const compiled=await build({entryPoints:[path.join(root,'tests/browser/clan-war-v94.fixture.tsx')],bundle:true,write:false,external:['/game/*','/audio/*'],outdir:path.join(root,'outputs/qa-clan-war-v94-build'),format:'esm',platform:'browser',jsx:'automatic',logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'test-static-next-image',setup(b){
 b.onResolve({filter:/^next\/image$/},()=>({path:'image',namespace:'static-test-image'}));
 b.onLoad({filter:/.*/,namespace:'static-test-image'},()=>({contents:`import React from 'react'; export default function Image({unoptimized,priority,fill, ...props}) { return React.createElement('img',props); }`,loader:'js',resolveDir:root}));
}}]});
const js=compiled.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=compiled.outputFiles.find(f=>f.path.endsWith('.css'))?.contents??'';
const server=http.createServer(async(req,res)=>{try{
 if(req.url==='/fixture.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(js);}
 else if(req.url==='/fixture.css'){res.setHeader('Content-Type','text/css; charset=utf-8');res.end(css);}
 else if(await native.serve(req,res)) return;
 else if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><title>Clan war QA</title><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script>');}
 else {res.writeHead(404);res.end();}
}catch{res.writeHead(500);res.end();}});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const origin=`http://127.0.0.1:${server.address().port}`,results=[],errors=[];
let browser;
try{
 browser=await chromium.launch({headless:process.env.AUDIT_CHROME_HEADED!=='1',...(process.env.AUDIT_CHROME_EXECUTABLE?{executablePath:process.env.AUDIT_CHROME_EXECUTABLE}:process.env.AUDIT_CHROME_CHANNEL?{channel:process.env.AUDIT_CHROME_CHANNEL}:{})});
 async function check(name,run){const ctx=await browser.newContext({viewport:{width:1200,height:900}});ctx.on('page',page=>native.observe(page,origin));await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await ctx.newPage();page.setDefaultTimeout(6000);page.on('pageerror',e=>errors.push(e.message));
  try{await page.goto(origin);await page.waitForFunction(()=>window.__warApiV94&&window.__warUiV94);await page.bringToFront();await ready(page);await run(page,ctx);for(const active of ctx.pages())if(!active.isClosed()){await ready(active);await active.waitForLoadState('networkidle');}native.assertSuccessful();results.push({name,status:'PASS'});console.log('PASS '+name);}
  catch(e){
   results.push({name,status:'FAIL',error:e.message,navigationAdmission:e.navigationAdmissionV94});console.error('FAIL '+name+': '+e.message);
   const pendingImages=await page.evaluate(()=>[...document.images].filter(image=>!image.complete||image.naturalWidth===0).map(image=>({src:image.currentSrc||image.src,loading:image.loading,complete:image.complete,width:image.naturalWidth,visible:image.getClientRects().length>0}))).catch(error=>({diagnosticFailure:String(error)}));
   console.error('CLAN_WAR_NATIVE_IMAGE_FAILURE '+JSON.stringify({name,pendingImages,nativeAssets:native.evidence()}));
   reportGithubActionsFailure(name,e);
  }
  finally{await ctx.close();}
 }
 async function openCanyon(page,phase='preparation'){
  let stage='mounted-panel';
  try{
   // Reload completes before createRoot commits the restored interactive panel.
   // Admit the actual loaded DOM and its original images before issuing a click.
   await page.locator('[data-clan-war-v85="free-profile"]').waitFor({state:'visible',timeout:15000});
   stage='native-images';await ready(page);
   const compact=await page.evaluate(()=>matchMedia('(max-width:760px)').matches);
   if(compact){
    // The current CSS hides railSecondary only at this exact viewport threshold.
    // Its supported route remains the visible command station and native dialogs.
    stage='command-station';
    await page.getByRole('button').and(page.locator('[data-command-open="stations"]')).click();
    const stations=page.getByRole('dialog',{name:'Poste de commandement',exact:true});
    await stations.getByRole('group',{name:'Postes du commandement',exact:true}).getByRole('button',{name:/Registres$/}).click();
    stage='station-archives';await stations.getByRole('button',{name:/^Archives du conseil/}).click();
   }else{
    stage='rail-archives';
    const archives=page.getByRole('button').and(page.locator('[data-command-open="archives"]'));
    await archives.waitFor({state:'visible',timeout:15000});
    await archives.click();
   }
   stage='canyon-entry';
   await page.getByRole('dialog',{name:'Archives du conseil',exact:true}).getByRole('button',{name:'Exercice V3 · canyon',exact:true}).click();
  }catch(error){
   // Diagnostics contain only public UI enums, focus, geometry and style values.
   const observed=await page.evaluate(()=>{
    const host=document.querySelector('[data-clan-war-v85]');
    const button=document.querySelector('[data-command-open="archives"]');
    const box=element=>{if(!element)return null;const r=element.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};};
    const styles=element=>{if(!element)return null;const s=getComputedStyle(element);return{display:s.display,visibility:s.visibility};};
    return{viewport:{width:innerWidth,height:innerHeight},compactMedia:matchMedia('(max-width:760px)').matches,
     hostPhase:host?.getAttribute('data-clan-war-v85')??'absent',hostBox:box(host),hostInert:Boolean(host?.closest('[inert]')),
     archivesBox:box(button),archivesStyles:styles(button),archivesParentStyles:styles(button?.parentElement),
     openDialogs:document.querySelectorAll('dialog[open]').length,modalDialogs:document.querySelectorAll('dialog:modal').length,
     focused:document.hasFocus(),visibility:document.visibilityState};
   }).catch(()=>({unavailable:true}));
   const admission={phase,stage,...observed};
   if(error&&typeof error==='object')error.navigationAdmissionV94=admission;
   console.error('CLAN_WAR_NAVIGATION_ADMISSION '+JSON.stringify(admission));
   throw error;
  }
 }
 async function prepare(page){
  await openCanyon(page);
  for(const name of ['Grimper à la corniche · observer les signaux','Rejoindre la maintenance par la rampe','Préserver le refuge · réserve propre et détour','Atteindre le poste et transmettre le renseignement','Sceller le manifeste et prendre le commandement'])await page.getByRole('button',{name,exact:true}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)||'null')?.phase==='battle');
 }
 const seconds=page=>page.evaluate(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).seconds);
 await check('played preparation writes the canyon and survives reload without touching campaign bytes',async page=>{
  await page.evaluate(()=>localStorage.setItem('yautja-long-hunt.save','campaign-sentinel'));await prepare(page);
  await page.getByRole('button',{name:'Avancer d’une seconde',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).seconds===1);
  await page.reload();await openCanyon(page,'after-checkpoint-reload');assert.equal(await seconds(page),1);assert.equal(await page.evaluate(()=>localStorage.getItem('yautja-long-hunt.save')),'campaign-sentinel');
 });
 await check('parent suspension and an inert settings overlay stop the actual tactical clock',async page=>{
  await prepare(page);await page.getByRole('button',{name:'Reprendre le temps',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).seconds>=1);
  await page.evaluate(()=>window.__warUiV94.suspend(true));const stopped=await seconds(page);await page.waitForTimeout(1200);assert.equal(await seconds(page),stopped);
  await page.evaluate(()=>{window.__warUiV94.suspend(false);window.__warUiV94.overlay(true);});await page.waitForTimeout(1200);assert.equal(await seconds(page),stopped);
  await page.evaluate(()=>window.__warUiV94.overlay(false));await page.waitForFunction(n=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).seconds>n,stopped);
 });
 await check('focus loss stops the clock before React cleanup; focus return resumes without catch-up',async(page,ctx)=>{
  // Playwright normally forces every target to look focused. Disable that
  // override; document.hasFocus and focus/blur now come from Chrome itself.
  const protocol=await ctx.newCDPSession(page);await protocol.send('Emulation.setFocusEmulationEnabled',{enabled:false});
  await prepare(page);await page.getByRole('button',{name:'Reprendre le temps',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).seconds>=1);
  assert.equal(process.env.AUDIT_CHROME_HEADED,'1','Native focus scenario requires headed Chrome; run under xvfb-run in CI.');const other=await ctx.newPage();await other.goto('about:blank');await other.bringToFront();await page.waitForFunction(()=>!document.hasFocus());
  const stopped=await seconds(page);await page.waitForTimeout(1800);assert.equal(await seconds(page),stopped);
  await page.bringToFront();await page.waitForFunction(()=>document.hasFocus());await page.waitForTimeout(250);assert.equal(await seconds(page),stopped);
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).seconds===n+1,stopped);
 });
 await check('a returned formation is replaced by an available selection instead of blocking orders',async page=>{
  await page.evaluate(()=>{const a=window.__warApiV94;let c=a.createCanyonV85();for(const act of ['corniche','maintenance','preserve','poste'])c=a.canyonPreparationV85(c,act);c=a.engageCanyonV85(c,a.CANYON_PRESET_V85);c=a.orderCanyonFormationV85(c,c.formations[0].id,'extract',96,0).state;for(let n=0;n<16;n++)c=a.stepCanyonV85(c);if(!c.formations[0].extraction)throw Error('fixture must have extracted first formation');localStorage.setItem(a.CANYON_STORAGE_KEY_V85,JSON.stringify(c));});
  await page.reload();await openCanyon(page,'after-formation-reload');assert.equal(await page.getByRole('button',{name:'Transmettre l’ordre',exact:true}).isEnabled(),true);const expected=await page.evaluate(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).formations.find(f=>!f.extraction).id);assert.equal(await page.getByRole('combobox',{name:/^Formation/}).inputValue(),expected);
 });
 await check('dropped archive writes show an unconfirmed result and retry saves it without duplicate rewards',async page=>{
  await prepare(page);await page.getByRole('button',{name:'Déclarer le repli',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).phase==='debrief');
  await page.evaluate(()=>{window.__originalSetV94=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k!==window.__warApiV94.CANYON_STORAGE_KEY_V85)window.__originalSetV94.call(this,k,v);};});
  await page.getByRole('button',{name:'Archiver le résultat une fois',exact:true}).click();await page.getByRole('button',{name:'Résultat en mémoire · sauvegarde non confirmée',exact:true}).waitFor();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).committed),false);
  const retry=page.getByRole('button',{name:'Réessayer la sauvegarde des exercices',exact:true});await retry.waitFor();assert.equal(await retry.isEnabled(),true);await page.evaluate(()=>{Storage.prototype.setItem=window.__originalSetV94;});await retry.click();await page.getByRole('button',{name:'Résultat déjà archivé',exact:true}).waitFor();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).committed),true);
 });
 await check('two live stores use native locks and cannot overwrite one another from a stale snapshot',async(page,ctx)=>{
  const second=await ctx.newPage();await second.goto(origin);await second.waitForFunction(()=>window.__warApiV94);
  for(const p of [page,second])await p.evaluate(async()=>{const a=window.__warApiV94;window.__writeTraceV94=[];const trace=(action,key,raw)=>{if(key===a.WAR_STORAGE_KEY_V85)window.__writeTraceV94.push({action,raw,time:Date.now()});};window.__sessionV94=a.createWarSessionV85(()=>({getItem(key){const raw=localStorage.getItem(key);trace('read',key,raw);return raw;},setItem(key,raw){trace('write',key,raw);localStorage.setItem(key,raw);}}));window.__sessionV94.subscribe(()=>{});await window.__sessionV94.whenSettled();if(!window.__sessionV94.getSnapshot().loaded)throw Error('Unhydrated test store');});
  const runs=await Promise.all([page.evaluate(async()=>{const s=window.__sessionV94;s.setSimulation(v=>({...v,turn:7}));await s.whenSettled();return s.getSnapshot().persistedWar;}),second.evaluate(async()=>{const s=window.__sessionV94;s.setSimulation(v=>({...v,turn:9}));await s.whenSettled();return s.getSnapshot().persistedWar;})]);
  const traces=await Promise.all([page,second].map(p=>p.evaluate(()=>({trace:window.__writeTraceV94,snapshot:window.__sessionV94.getSnapshot(),disk:localStorage.getItem(window.__warApiV94.WAR_STORAGE_KEY_V85)}))));console.log('CONCURRENCY_TRACE '+JSON.stringify({runs,traces:traces.map(t=>({writes:t.trace.filter(e=>e.action==='write').length,turn:t.snapshot.simulation.turn,persisted:t.snapshot.persistedWar,message:t.snapshot.storageMessage}))}));assert.equal(runs.filter(Boolean).length,1);assert.ok([7,9].includes(await page.evaluate(()=>JSON.parse(localStorage.getItem(window.__warApiV94.WAR_STORAGE_KEY_V85)).turn)));
 });
 await check('new bytes arriving while a native lock is held are refused before a delayed write',async(page,ctx)=>{
  const second=await ctx.newPage();await second.goto(origin);await second.waitForFunction(()=>window.__warApiV94);
  await second.evaluate(()=>{window.__lockHeldV94=false;window.__lockDoneV94=navigator.locks.request('yautja-full-archive-transfer',()=>new Promise(resolve=>{window.__releaseV94=resolve;window.__lockHeldV94=true;}));});await second.waitForFunction(()=>window.__lockHeldV94);
  await page.evaluate(async()=>{const a=window.__warApiV94;window.__sessionV94=a.createWarSessionV85(()=>localStorage);window.__sessionV94.subscribe(()=>{});await window.__sessionV94.whenSettled();window.__sessionV94.setSimulation(v=>({...v,turn:2}));});
  await second.evaluate(()=>localStorage.setItem(window.__warApiV94.WAR_STORAGE_KEY_V85,'foreign-protected-bytes'));
  await second.evaluate(async()=>{window.__releaseV94();await window.__lockDoneV94;});const result=await page.evaluate(async()=>{await window.__sessionV94.whenSettled();return{raw:localStorage.getItem(window.__warApiV94.WAR_STORAGE_KEY_V85),saved:window.__sessionV94.getSnapshot().persistedWar};});assert.equal(result.raw,'foreign-protected-bytes');assert.equal(result.saved,false);
 });
 await check('unmount cancels the tactical timer rather than advancing an invisible battle',async page=>{
  await prepare(page);await page.getByRole('button',{name:'Reprendre le temps',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem(window.__warApiV94.CANYON_STORAGE_KEY_V85)).seconds>=1);await page.evaluate(()=>window.__warUiV94.unmount());const stopped=await seconds(page);await page.waitForTimeout(1200);assert.equal(await seconds(page),stopped);
 });
 try{native.assertSuccessful();results.push({name:'Every requested public resource matches the pinned Git source',status:'PASS'});}catch(error){results.push({name:'Every requested public resource matches the pinned Git source',status:'FAIL',error:String(error)});}
 results.push({name:'No uncaught browser exceptions',status:errors.length?'FAIL':'PASS',errors});
 const report={sourceCommit:native.evidence().sourceCommit,scope:'Actual free exercise panel/stores, native Web Locks and localStorage; explicit profile fixture and unmodified committed artwork; not a played campaign or artistic-fidelity qualification',browser:browser.version(),nativeAssets:native.evidence(),lazyImagePolicy:'The harness eagerly requests declared native lazy images, including hidden doctrine art; no pixels or game state are replaced and image-loading performance is not qualified.',results};
 await fs.mkdir(outputDirectory,{recursive:true});await fs.writeFile(path.join(outputDirectory,'clan-war-browser.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(results.some(r=>r.status!=='PASS'))process.exitCode=1;
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
