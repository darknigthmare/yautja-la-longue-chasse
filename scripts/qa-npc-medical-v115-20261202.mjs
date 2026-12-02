/** Development Vite/Playwright component evidence. No mission is claimed browser-played. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {npcMedicalFixturesV115} from './helpers/npc-medical-fixture-v115.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));process.chdir(root);
const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const checkoutCommit=git(['rev-parse','HEAD']);
assert.match(process.env.YAUTJA_QA_RUNTIME_COMMIT??'',/^[a-f0-9]{40}$/,'Pin the reviewed integrated commit before running');
assert.equal(checkoutCommit,process.env.YAUTJA_QA_RUNTIME_COMMIT);
assert.equal(git(['diff','--name-only','HEAD']),'','Evidence requires unchanged tracked sources');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const sources=git(['ls-files','app','desktop','scripts/qa-npc-medical-v115-20261202.mjs',
 'scripts/helpers/npc-medical-fixture-v115.mjs','scripts/helpers/npc-medical-view-v115.tsx',
 'tests/companion-residence.test.mjs','tests/helpers/homeworld-scene-ssr-v78.mjs']).split('\n').filter(Boolean).sort();
const snapshot=async()=>Promise.all(sources.map(async file=>{const bytes=await fs.readFile(path.join(root,file));return{file,bytes:bytes.length,sha256:sha(bytes)};}));
const before=await snapshot(),fingerprint=rows=>sha(JSON.stringify(rows));
const output=path.resolve(process.env.YAUTJA_NPC_MEDICAL_OUTPUT??path.join(root,'outputs/qa-npc-medical-v115-20261202'));
await fs.mkdir(output,{recursive:true});assert.equal((await fs.readdir(output)).length,0,'Preserve earlier evidence attempts');
const fixtures=await npcMedicalFixturesV115(root);
await fs.writeFile(path.join(output,'source-played-fixtures.json'),JSON.stringify(fixtures,null,2));
const report={scope:'Actual native ClanShipInterior and ShipInterior25D mounted in a development-only fixture host. Recruitment, refits and wounded extraction source-played in Node; native room navigation browser-operated. Services, real GameClient campaign routing, production deployment and artistic canon fidelity are not certified.',
 checkoutCommit,sourceFingerprint:fingerprint(before),sources:before,fixtures:{scope:fixtures.scope,receipt:fixtures.receipt,runId:fixtures.runId,plan:fixtures.plan},
 browser:null,checks:[],captures:[],observations:[],diagnostics:[],errors:[],consoleErrors:[],missingAssets:[],failedRequests:[],imageResponses:[],complete:false};
let server,browser,page,observe,failure;const responseTasks=[],pendingImages=new Set();
const check=(name,ok,details)=>{report.checks.push({name,status:ok?'PASS':'FAIL',details});assert(ok,name);console.log('PASS '+name);};
try{
 server=await createServer({configFile:path.join(root,'desktop/vite.config.ts'),plugins:[{
  name:'npc-medical-component-host',
  configureServer(vite){vite.middlewares.use((req,res,next)=>{
   if(req.url==='/__npc-medical-data'){res.setHeader('content-type','application/json');res.end(JSON.stringify(fixtures));return;}
   if(req.url==='/__npc-medical'){res.setHeader('content-type','text/html');void vite.transformIndexHtml('/__npc-medical','<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Native medical component QA</title><link rel="icon" href="/game/homeworld/v81/prime-sky.png"/></head><body style="margin:0;background:#071012"><div id="root"></div><script type="module" src="/@fs/'+root+'scripts/helpers/npc-medical-view-v115.tsx"></script></body></html>').then(html=>res.end(html),next);return;}next();
  });}
 }],server:{host:'127.0.0.1',port:3197,strictPort:true}});
 await server.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 report.browser=browser.version();
 const context=await browser.newContext({viewport:{width:1540,height:1100},reducedMotion:'reduce'});page=await context.newPage();
 page.setDefaultTimeout(45000);
 await page.addInitScript(()=>{
  window.__npcMedicalImageStateV115=image=>{
   const rect=image.getBoundingClientRect(),style=getComputedStyle(image);
   let left=Math.max(0,rect.left),top=Math.max(0,rect.top),right=Math.min(innerWidth,rect.right),bottom=Math.min(innerHeight,rect.bottom);
   const hidden=[];
   if(!image.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))hidden.push('style-hidden');
   for(let parent=image.parentElement;parent;parent=parent.parentElement){
    const computed=getComputedStyle(parent),clip=parent.getBoundingClientRect();
    if(/hidden|clip|auto|scroll/.test(computed.overflowX)){left=Math.max(left,clip.left);right=Math.min(right,clip.right);}
    if(/hidden|clip|auto|scroll/.test(computed.overflowY)){top=Math.max(top,clip.top);bottom=Math.min(bottom,clip.bottom);}
   }
   if(right<=left||bottom<=top)hidden.push('outside-visible-clip');
   return{src:image.getAttribute('src'),currentSrc:image.currentSrc,loading:image.loading,
    nativeSource:image.getAttribute('data-native-source'),identity:image.getAttribute('data-homeworld-npc-identity-v84'),
    naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,complete:image.complete,
    loaded:image.complete&&image.naturalWidth>0&&image.naturalHeight>0,
    required:hidden.length===0,excludedReasons:hidden,visibleClip:{left,top,right,bottom},
    box:rect.toJSON(),style:image.getAttribute('style'),computed:{display:style.display,visibility:style.visibility,opacity:style.opacity}};
  };
 });
 page.on('request',request=>{if(request.resourceType()==='image')pendingImages.add(request.url());});
 page.on('requestfinished',request=>pendingImages.delete(request.url()));
 page.on('requestfailed',request=>{pendingImages.delete(request.url());report.failedRequests.push({url:request.url(),failure:request.failure()});});

 page.on('pageerror',error=>report.errors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')report.consoleErrors.push(message.text());});
 page.on('response',response=>{
  if(response.url().includes('/game/')){
   const contentType=response.headers()['content-type']??'';
   if(response.status()>=400||(response.request().resourceType()==='image'&&!contentType.startsWith('image/')))
    report.missingAssets.push({url:response.url(),status:response.status(),contentType,reason:response.status()>=400?'http-error':'image-returned-non-image-body'});
   if(response.headers()['content-type']?.startsWith('image/'))responseTasks.push((async()=>{
    const bytes=await response.body();report.imageResponses.push({url:response.url(),status:response.status(),bytes:bytes.length,sha256:sha(bytes)});
   })().catch(error=>report.errors.push('Image response: '+error.message)));
  }
 });
 await page.goto('http://127.0.0.1:3197/__npc-medical',{waitUntil:'networkidle',timeout:120000});
 const settle=async name=>{
  await page.locator('[data-interior-world],[data-ship-world]').first().evaluate(world=>world.parentElement.scrollIntoView({block:'center',inline:'nearest'}));
  report.observations.push({name,phase:'before-image-gate',state:await observe()});
  try{
   await page.waitForFunction(()=>{
    const images=[...document.querySelectorAll('[data-qa-native-scene] img')].map(window.__npcMedicalImageStateV115);
    return images.length>0&&images.filter(image=>image.required).every(image=>image.loaded);
   });
  }catch(error){
   report.observations.push({name,phase:'image-gate-failed',pendingImages:[...pendingImages],state:await observe()});throw error;
  }
  await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 };
 const observation=observe=()=>page.locator('[data-qa-native-scene]').evaluate(scene=>{
  const box=e=>e?.getBoundingClientRect().toJSON()??null;
  return{scenario:scene.getAttribute('data-qa-native-scene'),
   viewport:box(scene.querySelector('[data-interior-viewport]')??scene.querySelector('[data-ship-interior]')),
   room:scene.querySelector('[data-clan-interior]')?.getAttribute('data-interior-room')??scene.querySelector('[data-ship-interior]')?.getAttribute('data-ship-room'),
   world:[...scene.querySelectorAll('[data-interior-world],[data-ship-world]')].map(e=>({box:box(e),transform:getComputedStyle(e).transform})),
   actor:[...scene.querySelectorAll('[data-clan-interior],[data-ship-actor]')].map(e=>({data:{...e.dataset},box:box(e)})),
   patients:[...scene.querySelectorAll('[data-companion-medical]')].map(e=>({id:e.getAttribute('data-companion-medical'),
    x:Number(e.getAttribute('data-companion-medical-x')),y:Number(e.getAttribute('data-companion-medical-y')),
    platform:box(e.querySelector('span')),label:box(e.lastElementChild),
    body:box(e.querySelector('[data-companion-avatar] img')),bodyImages:[...e.querySelectorAll('[data-companion-avatar] img')].map(window.__npcMedicalImageStateV115),avatars:e.querySelectorAll('[data-companion-avatar]').length})),
   crew:[...scene.querySelectorAll('[data-clan-crew]')].map(e=>({id:e.getAttribute('data-clan-crew'),box:box(e.querySelector('img')),image:e.querySelector('img')?window.__npcMedicalImageStateV115(e.querySelector('img')):null,style:e.getAttribute('style')})),
   images:[...scene.querySelectorAll('img')].map(window.__npcMedicalImageStateV115),
   canvases:[...scene.querySelectorAll('canvas')].map(e=>({width:e.width,height:e.height,box:box(e)}))};
 });
 async function capture(name){
  await settle(name);const prior=await observation(),file=name+'.png';
  await page.locator('[data-qa-native-scene]').screenshot({path:path.join(output,file),animations:'disabled'});
  const after=await observation(),bytes=await fs.readFile(path.join(output,file));
  check(name+' stable rendered patient and crew positions',JSON.stringify(prior.patients)===JSON.stringify(after.patients)&&JSON.stringify(prior.crew)===JSON.stringify(after.crew));
  report.captures.push({file,sha256:sha(bytes),bytes:bytes.length,before:prior,after});return after;
 }
 function patients(name,state){
  check(name+' two visible patients',state.patients.length===2);
  check(name+' unique physical identities',JSON.stringify(state.patients.map(p=>p.id).sort())===JSON.stringify(['karhek','saketh']));
  check(name+' exactly one loaded body per patient',state.patients.every(p=>p.avatars===1&&p.body?.width>0&&p.body?.height>0&&p.bodyImages.some(image=>image.required)&&p.bodyImages.filter(image=>image.required).every(image=>image.loaded)));
  const [a,b]=state.patients.toSorted((a,b)=>a.platform.x-b.platform.x);
  check(name+' separate platforms and labels',a.platform.right<=b.platform.left&&a.label.right<=b.label.left,{a,b});
 }
 patients('clan',await capture('clan-two-real-extraction-patients'));
 check('medical room still has its native care attendant',await page.locator('[data-clan-crew="black-suture"]').count()===1);
 await page.locator('[data-qa-medical-case]').selectOption('personal');
 await page.locator('[data-ship-interior]').waitFor();
 async function personalDoor(next){
  const button=page.locator('[data-ship-door-target="'+next+'"]');await button.click({force:true});await page.waitForTimeout(100);
  await page.waitForFunction(next=>{const e=document.querySelector('[data-ship-interior]');return e?.getAttribute('data-ship-room')===next||e?.getAttribute('data-ship-navigation')==='false';},next);
  if(await page.locator('[data-ship-interior]').getAttribute('data-ship-room')!==next)await button.click({force:true});
  await page.locator('[data-ship-interior][data-ship-room="'+next+'"]').waitFor();
 }
 for(const next of fixtures.personalRoute.slice(1))await personalDoor(next);
 patients('personal',await capture('personal-two-real-extraction-patients'));
 await page.locator('[data-qa-medical-case]').selectOption('officers');
 await page.locator('[data-clan-interior][data-interior-room="hangar"]').waitFor();
 let room='hangar';
 for(const npc of fixtures.crew){
  for(const next of fixtures.clanRoutes[room][npc.roomId].slice(1)){
   const button=page.locator('[data-interior-door-target="'+next+'"]');await button.click({force:true});await page.waitForTimeout(100);
   await page.waitForFunction(next=>{const e=document.querySelector('[data-clan-interior]');return e?.getAttribute('data-interior-room')===next||e?.getAttribute('data-interior-moving')==='false';},next);
   if(await page.locator('[data-clan-interior]').getAttribute('data-interior-room')!==next)await button.click({force:true});
   await page.locator('[data-clan-interior][data-interior-room="'+next+'"]').waitFor();room=next;
  }
  const state=await capture('officer-'+npc.id);
  check('native officer '+npc.id+' exists once at '+npc.roomId,state.crew.filter(actor=>actor.id===npc.id).length===1&&state.crew.some(actor=>actor.id===npc.id&&actor.image?.required&&actor.image.loaded)&&state.room===npc.roomId);
 }
 await Promise.all(responseTasks);check('no browser exceptions',report.errors.length===0,report.errors);
 check('no renderer console errors',report.consoleErrors.length===0,report.consoleErrors);
 check('native images served successfully',report.missingAssets.length===0,report.missingAssets);
 check('all required captured images decoded',report.captures.every(capture=>capture.after.images.some(image=>image.required)&&capture.after.images.filter(image=>image.required).every(image=>image.loaded)));
 const after=await snapshot();check('recorded app and driver sources unchanged',fingerprint(before)===fingerprint(after));
 report.complete=true;
}catch(error){
 failure=error;report.failure=error.stack??String(error);report.pendingImagesAtFailure=[...pendingImages];
 if(page){
  try{report.failureDom=observe?await observe():null;}catch(diagnosticError){report.diagnostics.push({kind:'observation-error',message:String(diagnosticError)});}
  for(const [file,write]of [
   ['failed-native-dom.html',async destination=>fs.writeFile(destination,await page.content())],
   ['failed-native-scene.png',async destination=>page.screenshot({path:destination,fullPage:true,animations:'disabled'})],
  ]){
   try{await write(path.join(output,file));const bytes=await fs.readFile(path.join(output,file));
    report.diagnostics.push({file,bytes:bytes.length,sha256:sha(bytes),qualified:false,purpose:'Failure diagnostic retained without certifying a scene'});
   }catch(diagnosticError){report.diagnostics.push({file,qualified:false,error:String(diagnosticError)});}
  }
 }
}
finally{
 await Promise.allSettled(responseTasks);await browser?.close();await server?.close();
 report.completedAt=new Date().toISOString();
 await fs.writeFile(path.join(output,'medical-component-report.json'),JSON.stringify(report,null,2));
}
if(failure)throw failure;
console.log(JSON.stringify({complete:report.complete,captures:report.captures.length,checks:report.checks.length,output}));
