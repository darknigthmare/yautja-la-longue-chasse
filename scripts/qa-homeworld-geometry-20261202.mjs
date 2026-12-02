/** Bounded real Homeworld renderer comparison. Initial campaign checkpoints
 * are declared fixtures. Subsequent lift and walking actions use the native UI.
 * Development Vite evidence is never relabeled as production or canon approval. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';
import {homeworldQaModelV64} from './homeworld-qa-model-v64.mjs';

const driver='scripts/qa-homeworld-geometry-20261202.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),baseUrl=process.env.YAUTJA_QA_BASE_URL??'http://127.0.0.1:3105';
assert(['127.0.0.1','localhost'].includes(new URL(baseUrl).hostname));
const requestedMode=process.env.YAUTJA_QA_MODE??'development';
assert(['compiled-app','development','exploratory'].includes(requestedMode),'Unknown QA mode');
const mode=requestedMode==='compiled-app'?'compiled-app':'development';
const buildId=process.env.YAUTJA_QA_BUILD_ID??null,runtimeCommit=process.env.YAUTJA_QA_RUNTIME_COMMIT??null;
if(mode==='compiled-app'){
 assert(typeof buildId==='string'&&buildId.trim()===buildId&&buildId.length>0&&buildId!=='development','Compiled QA requires the real non-development Build ID');
 assert.match(runtimeCommit??'',/^[a-f0-9]{40}$/,'Compiled QA requires the exact runtime commit');
}
const phase=process.env.YAUTJA_GEOMETRY_PHASE??'after';assert(['before','after'].includes(phase));
const output=path.resolve(process.env.YAUTJA_GEOMETRY_OUTPUT??path.join(root,'outputs/qa-homeworld-geometry-20261202/'+phase));
// Legacy played-route fixture modules resolve their local TS inputs from cwd.
// Import them only after the portable root and compiled-mode guards are known.
process.chdir(root);
const {firstTracksCompleted}=await import('../tests/helpers/solo-v67-campaign-route.mjs');
// The identical source-played campaign is cloned into each isolated context.
// This saves repeated reducer preparation without claiming browser play.
const initialCampaign=firstTracksCompleted();
await fs.mkdir(output,{recursive:true});assert.equal((await fs.readdir(output)).length,0,'Preserve every previous attempt');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const sourceFiles=['app/game/HomeworldWorldSceneV77.tsx','app/game/systems/homeworldWorldV77.ts','app/game/systems/homeworldVisualLayersV78.ts','app/game/systems/homeworldLiftCabinV82.ts','app/game/systems/homeworldNaturalRockFacesV112.ts','app/game/systems/homeworldRetainingAssembliesV82.ts','tests/helpers/solo-v67-campaign-route.mjs',driver];
const optionalSources=['app/game/HomeworldBackdropV81.tsx','app/game/HomeworldBackdropV81.module.css','app/game/systems/homeworldBackdropV81.ts','app/game/systems/homeworldFoundationFaces.ts','app/game/systems/homeworldLiftPaintV82.ts'];
const snapshot=()=>Promise.all([...sourceFiles,...optionalSources].map(async file=>{try{const bytes=await fs.readFile(path.join(root,file));return{file,bytes:bytes.length,sha256:sha(bytes),status:'present'};}catch(error){if(optionalSources.includes(file)&&error.code==='ENOENT')return{file,status:'absent'};throw error;}}));
const sourceBefore=await snapshot();
const driverPin=sourceBefore.find(row=>row.file===driver);
// Next embeds the build token in escaped Flight strings as well as ordinary
// JSON. Match its complete value, rather than a substring or a build label.
function htmlBuildIdentity(html){
 const observedBuildIds=[...new Set([...html.matchAll(/(?:\\)*"(?:buildId|b)(?:\\)*"\s*:\s*(?:\\)*"([^"\\]+)(?:\\)*"/g)].map(row=>row[1]))];
 return{expectedBuildId:buildId,observedBuildIds,observedBuildId:observedBuildIds.length===1?observedBuildIds[0]:null,
  foundInHtml:!!buildId&&html.includes(buildId),buildIdVerified:!!buildId&&observedBuildIds.length===1&&observedBuildIds[0]===buildId&&html.includes(buildId)};
}
const api=homeworldQaModelV64(root,['homeworldCivicWorldV80.ts','homeworldGeometryV64.ts','homeworldWorldV77.ts','homeworldNavigationV109.ts','homeworldInteriorsV64.ts','homeworldPublicLifeV112.ts']);
const bootstrap=await build({stdin:{contents:"import * as save from './app/game/save';import * as slots from './app/game/systems/campaignSlots';import * as location from './app/game/systems/homeworldLocationV77';window.__geometryFixture20261202={...save,...slots,...location};",resolveDir:root,loader:'ts'},bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',logLevel:'silent'});
const checks=[],captures=[],paintPreparations=[],completedJourneys=[],fixtures=[],responses=[],scenarioFailures=[],errors=[],consoleErrors=[],workerErrors=[],requestsFailed=[],httpErrors=[];
const check=(name,ok,detail)=>{checks.push({name,status:ok?'PASS':'FAIL',detail});assert(ok,name);console.log('PASS '+name);};
let server=null;
if(process.env.YAUTJA_GEOMETRY_EXTERNAL_SERVER!=='1'){
 assert.equal(mode,'development','The native Vite driver is a development renderer');
 server=await createServer({configFile:path.join(root,'desktop/vite.config.ts'),plugins:[{name:'homeworld-qa-native-icon',transformIndexHtml(html){return html.replace('</head>','<link rel="icon" type="image/png" href="/game/homeworld/v81/prime-sky.png"/></head>');}}],server:{host:'127.0.0.1',port:Number(new URL(baseUrl).port),strictPort:true}});await server.listen();
}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
let failure=null,scenariosCompleted=false;
async function scenario(name,point,width=1440,height=1050,run,levelId='0'){
 assert(api.homeworldCivicWalkableV80(levelId,point),'Supported declared camera fixture: '+JSON.stringify({name,levelId,point}));
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(45000);
 page.on('pageerror',e=>errors.push({scenario:name,message:e.message}));
 page.on('console',m=>{if(m.type()==='error')consoleErrors.push({scenario:name,message:m.text(),location:m.location()});});
 page.on('requestfailed',r=>requestsFailed.push({scenario:name,url:r.url(),failure:r.failure()}));
 page.on('response',r=>{if(r.status()>=400)httpErrors.push({scenario:name,url:r.url(),status:r.status()});});
 await page.exposeFunction('__geometryWorkerError20261202',e=>workerErrors.push({scenario:name,...e}));
 await context.addInitScript(()=>{const WorkerClass=window.Worker;window.Worker=class extends WorkerClass{
  constructor(url,options){try{super(url,options);}catch(e){void window.__geometryWorkerError20261202({kind:'constructor',url:String(url),message:String(e)});throw e;}
   this.addEventListener('error',e=>void window.__geometryWorkerError20261202({kind:'event',message:e.message}));}
 };});
 await page.clock.install();
 const tick=async(ms=60)=>{await page.clock.runFor(ms);await new Promise(resolve=>setTimeout(resolve,30));};
 const actor=()=>page.locator('[data-homeworld-actor]').evaluate(e=>({x:Number(e.dataset.x),y:Number(e.dataset.y),level:e.dataset.homeworldLevelV77}));
 const focus=async()=>{await page.locator('[data-homeworld-viewport]').focus();await tick(35);};
 async function resumeCampaign(){const menu=page.locator('[data-menu-section="campaign"]');if(await menu.isVisible())await menu.click();await page.locator('[data-menu-action="continue"]').click();}
 async function title(){
  const response=await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:120000});assert(response?.ok());
  const html=await response.text(),identity=htmlBuildIdentity(html);
  responses.push({scenario:name,url:response.url(),status:response.status(),htmlSha256:sha(html),...identity});
  if(mode==='compiled-app')assert(identity.buildIdVerified,'Served HTML must identify the exact requested compiled build');
  await page.locator('[data-campaign-menu="main"]').waitFor({timeout:120000});
 }
 async function capture(label){
  await tick(17);await new Promise(resolve=>setTimeout(resolve,100));
  await tick(17);await new Promise(resolve=>setTimeout(resolve,100));
  check(name+' actual scene remains visible',await page.locator('[data-homeworld-hub]').isVisible()&&await page.getByText('Build Error',{exact:true}).count()===0);
  const observe=async()=>{
  const camera=await page.locator('[data-homeworld-camera-mode]').evaluate(e=>({zoom:e.dataset.homeworldCameraZoom,style:e.getAttribute('style')}));
  const rendered=await page.locator('[data-homeworld-viewport]').evaluate(e=>({viewport:e.getBoundingClientRect().toJSON(),ground:[...e.querySelectorAll('[data-world-ground-id-v77]')].map(e=>e.getAttribute('data-world-ground-id-v77')),faces:e.querySelectorAll('[data-homeworld-natural-rock-face-v112]').length,hero:e.querySelector('[data-homeworld-actor]')?.getBoundingClientRect().toJSON(),depths:[...e.querySelectorAll('[data-building-id],[data-homeworld-actor],[data-homeworld-lift-cabin-v82]')].map(e=>({building:e.getAttribute('data-building-id'),actor:e.hasAttribute('data-homeworld-actor'),cabin:e.getAttribute('data-homeworld-lift-cabin-v82'),z:e.style.zIndex,occluded:e.getAttribute('data-occluded'),inlineStyle:e.getAttribute('style'),computed:{transform:getComputedStyle(e).transform,transitionProperty:getComputedStyle(e).transitionProperty,transitionDuration:getComputedStyle(e).transitionDuration,transitionDelay:getComputedStyle(e).transitionDelay,animationName:getComputedStyle(e).animationName,animationDuration:getComputedStyle(e).animationDuration,animationPlayState:getComputedStyle(e).animationPlayState},clipPath:getComputedStyle(e).clipPath,liftPaintEdge:e.getAttribute('data-homeworld-lift-paint-edge-v82'),box:e.getBoundingClientRect().toJSON()})),backdrop:[...e.querySelectorAll('[data-homeworld-background-block-v81]')].map(e=>({id:e.getAttribute('data-homeworld-background-block-v81'),box:e.getBoundingClientRect().toJSON(),mask:getComputedStyle(e).maskImage,inlineStyle:e.getAttribute('style'),computed:{transform:getComputedStyle(e).transform,transitionProperty:getComputedStyle(e).transitionProperty,transitionDuration:getComputedStyle(e).transitionDuration,transitionDelay:getComputedStyle(e).transitionDelay,animationName:getComputedStyle(e).animationName,animationDuration:getComputedStyle(e).animationDuration,animationPlayState:getComputedStyle(e).animationPlayState}}))}));

   const physical=await page.locator('[data-homeworld-hub]').evaluate(e=>({level:e.dataset.homeworldLevelV77,elevation:Number(e.dataset.homeworldElevationV77),transit:e.dataset.homeworldTransitV77??null,liftPosition:Number(e.dataset.homeworldLiftPositionV83)}));
   return{camera,rendered,physical,actor:await actor()};
  };
  const equalObservation=(a,b)=>{if(Object.is(a,b))return true;if(typeof a==='number'&&typeof b==='number')return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=.01;if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equalObservation(a[k],b[k]));};
  const summarize=o=>({physical:o.physical,camera:o.camera,actor:o.actor,cabin:o.rendered.depths.filter(d=>d.cabin),backdrop:o.rendered.backdrop});
  let prior=await observe(),stableSamples=0;const settlingSamples=[summarize(prior)];
  for(let n=0;n<60&&stableSamples<3;n++){await new Promise(resolve=>setTimeout(resolve,50));const current=await observe();stableSamples=equalObservation(prior,current)?stableSamples+1:0;prior=current;settlingSamples.push(summarize(current));}
  check(name+' '+label+' DOM settles within the bounded real-time window',stableSamples>=3,{stableSamples,readings:settlingSamples.length,last:prior.physical});
  const preparationBefore=prior,preparationFile=name+'-'+label+'-paint-preparation.png';
  await page.screenshot({path:path.join(output,preparationFile)});await new Promise(resolve=>setTimeout(resolve,100));
  const preparationAfter=await observe(),preparationBytes=await fs.readFile(path.join(output,preparationFile));
  paintPreparations.push({file:preparationFile,bytes:preparationBytes.length,sha256:sha(preparationBytes),qualified:false,purpose:'Diagnostic first paint retained separately; it never certifies this point',domBeforeScreenshot:preparationBefore,domAfterScreenshot:preparationAfter});
  check(name+' '+label+' preparatory paint preserves exact physical and actor state',JSON.stringify(preparationBefore.physical)===JSON.stringify(preparationAfter.physical)&&JSON.stringify(preparationBefore.actor)===JSON.stringify(preparationAfter.actor),{before:preparationBefore.physical,after:preparationAfter.physical});
  prior=preparationAfter;stableSamples=0;
  for(let n=0;n<60&&stableSamples<3;n++){await new Promise(resolve=>setTimeout(resolve,50));const current=await observe();stableSamples=equalObservation(prior,current)?stableSamples+1:0;prior=current;settlingSamples.push(summarize(current));}
  check(name+' '+label+' DOM settles after the diagnostic paint',stableSamples>=3,{stableSamples,readings:settlingSamples.length,last:prior.physical});
  const domBeforeScreenshot=prior;
  const file=name+'-'+label+'.png';await page.screenshot({path:path.join(output,file)});
  await new Promise(resolve=>setTimeout(resolve,100));
  const domAfterScreenshot=await observe(),bytes=await fs.readFile(path.join(output,file));
  const candidate={file,bytes:bytes.length,sha256:sha(bytes),...domAfterScreenshot,domBeforeScreenshot,domAfterScreenshot,settlingSamples};
  const stable=equalObservation(domBeforeScreenshot,domAfterScreenshot)&&JSON.stringify(domBeforeScreenshot.physical)===JSON.stringify(domAfterScreenshot.physical)&&JSON.stringify(domBeforeScreenshot.actor)===JSON.stringify(domAfterScreenshot.actor);
  if(!stable)paintPreparations.push({...candidate,qualified:false,purpose:'Rejected second paint: DOM or physical state changed during capture'});
  check(name+' '+label+' capture freezes the same DOM before and after screenshot',stable,{before:domBeforeScreenshot.physical,after:domAfterScreenshot.physical});
  if(label.startsWith('transit-to-'))check(name+' '+label+' is a real physical mid-ride',domBeforeScreenshot.physical.elevation>100&&domBeforeScreenshot.physical.elevation<400&&domBeforeScreenshot.physical.transit==='clan-lift',domBeforeScreenshot.physical);
  captures.push({...candidate,qualified:true});
 }
 async function steer(target,allowBlocked=false){let held=[],prior=null,stalled=0;await focus();try{for(let i=0;i<1800;i++){
  const p=await actor(),dx=target.x-p.x,dy=target.y-p.y;if(Math.hypot(dx,dy)<=5)return{...p,arrived:true,steps:i};
  stalled=prior&&Math.hypot(p.x-prior.x,p.y-prior.y)<.05?stalled+1:0;prior=p;
  if(stalled>90){if(allowBlocked)return{...p,arrived:false,blocked:true,steps:i};throw Error('Real native crossing is blocked: '+JSON.stringify({target,p}));}
  const keys=[...(Math.abs(dx)>1?[dx>0?'ArrowRight':'ArrowLeft']:[]),...(Math.abs(dy)>1?[dy>0?'ArrowDown':'ArrowUp']:[])];
  for(const key of held)if(!keys.includes(key))await page.keyboard.up(key);for(const key of keys)if(!held.includes(key))await page.keyboard.down(key);held=keys;
  await tick(Math.hypot(dx,dy)<30?17:10);if(Math.hypot(dx,dy)<30){for(const key of held)await page.keyboard.up(key);held=[];await tick(45);}
 }throw Error('Bounded native lane walk timed out');}finally{for(const key of held)await page.keyboard.up(key);await tick(45);}}

 try{
  await title();await page.addScriptTag({content:bootstrap.outputFiles[0].text});
  await page.evaluate(async({source,point,name,levelId})=>{
   const q=window.__geometryFixture20261202,defaults=q.defaultSave(source.createdAt),save=q.normalizeSave({...defaults,...source,inventory:{...defaults.inventory,...source.inventory,fieldToolIds:['flaying-tool']}});
   save.profile.hunterName=('Geometry '+name).slice(0,32);save.settings.masterVolume=0;save.homeworld.visitedDistrictIds=['port','market','forges','memory','terraces','temple','enforcers','citadel','undercity'];
   save.homeworld.locationV77=q.createHomeworldCheckpointV77(save.createdAt,levelId,point,null,point);
   if(!q.parseSaveImport(JSON.stringify(save)).save)throw Error('Invalid declared camera fixture');
   localStorage.setItem(q.SAVE_STORAGE_KEY,JSON.stringify(save));const migration=await q.migrateLegacyCampaignSlot();if(!migration.ok)throw Error(migration.message);
   const saved=await q.saveCampaignCheckpoint(1,{kind:'manual',index:1,location:'homeworld',expectedRevision:q.loadCampaignSlots().slots[0].revision});if(!saved.ok)throw Error(saved.message);
  },{source:structuredClone(initialCampaign),point,name,levelId});
  fixtures.push({name,point,levelId,width,height,scope:'Declared normalized checkpoint only; not travel between cameras or played First Tracks'});
  await title();await resumeCampaign();await page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]').waitFor({timeout:120000});
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await focus();
  const p=await actor();check(name+' restores exact declared physical checkpoint',Math.hypot(p.x-point.x,p.y-point.y)<=2,{expected:point,actual:p});
  check(name+' restores requested floor',p.level===levelId,{levelId,actual:p});
  const interact=async()=>{if(width<500)await page.getByRole('button',{name:'Interagir avec le point proche',exact:true}).tap();else{await focus();await page.keyboard.press('KeyE');}await tick(60);};
  const touchWalk=async(label,ms)=>{const button=page.getByRole('button',{name:label,exact:true}),box=await button.boundingBox();assert(box&&box.width>=44&&box.height>=44,'Touch walking target must remain >=44px');const cdp=await context.newCDPSession(page);try{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await tick(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await tick(60);}finally{await cdp.detach();}};
  await capture('camera');if(run)await run({page,tick,actor,focus,capture,steer,context,interact,touchWalk,resumeCampaign});
 }catch(error){
  try{const file=name+'-failed-state.png';await page.screenshot({path:path.join(output,file)});const bytes=await fs.readFile(path.join(output,file));paintPreparations.push({file,bytes:bytes.length,sha256:sha(bytes),qualified:false,purpose:'Failure-state screenshot',failureState:true});}catch{}
  throw error;
 }finally{await context.close();}
}
const scenarioNames=['clan-lift-lower','clan-lift-upper','market','mausoleum','council','council-lower','slum','rites','rampart-rest','galleries','workshop','lift-return'];
const selectedScenarios=process.env.YAUTJA_GEOMETRY_SCENARIOS?.split(',')??scenarioNames;
assert(selectedScenarios.length&&new Set(selectedScenarios).size===selectedScenarios.length&&selectedScenarios.every(name=>scenarioNames.includes(name)),'Explicit known geometry scenario names are required');
const viewportSelection=process.env.YAUTJA_GEOMETRY_VIEWPORTS??'both';assert(['both','desktop','touch'].includes(viewportSelection));
const mobileCases=viewportSelection==='both'?[false,true]:[viewportSelection==='touch'];
const fullSelection=scenarioNames.every(name=>selectedScenarios.includes(name))&&viewportSelection==='both';
const expectedFixtures=selectedScenarios.filter(name=>name!=='lift-return').length*mobileCases.length+(selectedScenarios.includes('lift-return')?mobileCases.length:0);
const expectedCaptures=selectedScenarios.filter(name=>name!=='lift-return').length*mobileCases.length+(selectedScenarios.includes('lift-return')?7*mobileCases.length:0);
const lift=api.HOMEWORLD_CONNECTORS_V77.find(c=>c.id==='clan-lift');
const nearest=(level,point)=>{for(let r=0;r<=300;r+=10)for(let i=0;i<32;i++){const p={x:point.x+Math.cos(i*Math.PI/16)*r,y:point.y+Math.sin(i*Math.PI/16)*r};if(api.homeworldCivicWalkableV80(level,p))return p;}throw Error('No supported camera around '+JSON.stringify({level,point}));};
async function ride(f,to){
 await f.interact();await f.tick(100);
 const hub=f.page.locator('[data-homeworld-hub]');let middle=false;
 for(let n=0;n<500;n++){
  const state=await hub.evaluate(e=>({level:e.dataset.homeworldLevelV77,transit:e.dataset.homeworldTransitV77,motion:e.dataset.homeworldLiftMotionV83,position:Number(e.dataset.homeworldLiftPositionV83),elevation:Number(e.dataset.homeworldElevationV77)}));
  if(!middle&&state.transit&&state.position>=.4&&state.position<=.6&&state.elevation>100&&state.elevation<400){await f.capture('transit-to-'+to);middle=true;}
  if(state.level===to&&!state.transit){for(let frame=0;frame<4;frame++)await f.tick(17);return;}
  if(state.motion==='docked'&&!state.transit)await f.interact();
  await f.tick(45);
 }throw Error('Lift did not arrive at '+to);
}
try{
 const cameras=[
  ['clan-lift-lower','0',lift.from.point],['clan-lift-upper','+1',lift.to.point],
  ['market','0',{x:1750,y:3350}],['mausoleum','0',{x:415,y:2120}],['council','+1',{x:4500,y:2500}],
  ['council-lower','0',{x:4500,y:2900}],['slum','-1A',{x:3000,y:4100}],
  ['rites','+1',{x:3150,y:680}],['rampart-rest','0',{x:5810,y:2060}],
  ['galleries','-1B',{x:3890,y:2820}],['workshop','-1C',{x:2032,y:4301}],
 ];
 for(const [name,level,point]of cameras.filter(([name])=>selectedScenarios.includes(name)))for(const mobile of mobileCases){
  try{await scenario(name+(mobile?'-touch':''),nearest(level,point),mobile?390:1440,mobile?844:1050,undefined,level);}catch(error){scenarioFailures.push({scenario:name+(mobile?'-touch':''),message:error.message});}
 }
 if(selectedScenarios.includes('lift-return'))for(const mobile of mobileCases){try{await scenario('lift-return'+(mobile?'-touch':''),nearest('0',lift.from.point),mobile?390:1440,mobile?844:1050,async f=>{
  const origin=await f.actor();await ride(f,'+1');
  check('native lift outward floor is +1',(await f.actor()).level==='+1');
  await f.capture('upper-arrival');
  // Walk off the upper landing and back using the real movement controller.
  const exit=nearest('+1',{x:lift.to.point.x,y:lift.to.point.y-80});
  await f.steer(exit);await f.steer(lift.to.point);await f.capture('upper-return-to-landing');
  await ride(f,'0');
  check('native lift return floor is 0',(await f.actor()).level==='0');
  await f.capture('lower-return');
  if(mobile){const start=await f.actor();await f.touchWalk('Marcher vers l’avant',180);const down=await f.actor();check('real browser touch moves on lower landing',down.y>start.y+8,{start,down});await f.touchWalk('Marcher vers le fond',180);check('real browser touch returns on lower landing',Math.abs((await f.actor()).y-start.y)<=8,{start,after:await f.actor()});}
  await f.steer({x:origin.x,y:origin.y+45});const before=await f.actor();
  await f.page.getByRole('button',{name:'Enregistrer la position',exact:true}).click();await f.tick(200);
  const written=await f.page.evaluate(()=>JSON.parse(localStorage.getItem('yautja-long-hunt.save')).homeworld.locationV77);
  check('native position button writes the actual walked checkpoint',written.levelId===before.level&&Math.hypot(written.exterior.x-before.x,written.exterior.y-before.y)<=2,{before,written});
  await f.tick(500);await f.page.clock.resume();
  await f.page.reload({waitUntil:'domcontentloaded'});
  await f.page.locator('[data-campaign-menu="main"]').waitFor({timeout:120000});
  await f.resumeCampaign();
  await f.page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]').waitFor({timeout:120000});
  await f.page.clock.pauseAt(await f.page.evaluate(()=>Date.now()+1000));await f.focus();
  const after=await f.actor();check('ordinary Continue preserves explicitly recorded walked return',after.level===before.level&&Math.hypot(after.x-before.x,after.y-before.y)<=2,{before,after});
  await f.capture('continued');
 },'0');completedJourneys.push('lift-return'+(mobile?'-touch':''));}catch(error){scenarioFailures.push({scenario:'lift-return'+(mobile?'-touch':''),message:error.message,stack:error.stack});}}
 if(selectedScenarios.includes('lift-return'))check('all selected lift-return formats complete',completedJourneys.length===mobileCases.length,{expected:mobileCases.length,completedJourneys});
 check('all declared camera checkpoints complete',scenarioFailures.length===0,scenarioFailures);
 scenariosCompleted=true;
}catch(error){failure={message:error.message,stack:error.stack};}
finally{
 try{await browser.close();await server?.close();}catch(error){failure??={message:error.message,stack:error.stack};}
 let sourceAfter=[];
 try{
  sourceAfter=await snapshot();assert.deepEqual(sourceBefore,sourceAfter,'Observed local QA inputs changed during the recipe');
  if(scenariosCompleted){
   check('no page error',errors.length===0,errors);check('no console.error',consoleErrors.length===0,consoleErrors);check('no Worker error',workerErrors.length===0,workerErrors);check('no failed request',requestsFailed.length===0,requestsFailed);check('no HTTP error',httpErrors.length===0,httpErrors);
  }
  if(!failure){assert.equal(fixtures.length,expectedFixtures,'Every selected desktop and touch fixture must complete');assert.equal(captures.length,expectedCaptures,'Every selected camera and traveled capture must complete');if(fullSelection){assert.equal(fixtures.length,24);assert.equal(captures.length,36);}}
 }catch(error){failure??={message:error.message,stack:error.stack};}
 const result={schemaVersion:1,release:'20261202',domain:'Homeworld terrace, depth and landing geometry',completeRecipe:false,
  status:failure?'FAIL':mode==='compiled-app'?(fullSelection?'PASS_TARGETED_COMPILED_APP':'PASS_TARGETED_COMPILED_APP_PARTIAL'):(fullSelection?'PASS_TARGETED_NATIVE_DESKTOP':'PASS_TARGETED_NATIVE_DESKTOP_PARTIAL'),phase,baseUrl,selectedScenarios,viewportSelection,fullSelection,expectedFixtures,expectedCaptures,sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),appSourceCommit:runtimeCommit,
  production:{mode,runtimeCommit,buildId,servedBuilds:responses},driver:driverPin,
  invocation:{command:'node '+driver,environment:{YAUTJA_QA_MODE:mode,YAUTJA_QA_BASE_URL:baseUrl,YAUTJA_QA_BUILD_ID:buildId,YAUTJA_QA_RUNTIME_COMMIT:runtimeCommit,YAUTJA_GEOMETRY_PHASE:phase,YAUTJA_GEOMETRY_OUTPUT:output,YAUTJA_GEOMETRY_SCENARIOS:selectedScenarios.join(','),YAUTJA_GEOMETRY_VIEWPORTS:viewportSelection}},
  scope:'Targeted renderer evidence at the explicitly selected named cameras on desktop and touch viewports; the default runs all eleven cameras. When selected, the lift journey plays native boarding, arrival, walking off and back, return, and ordinary Continue on both viewports. The initial completed First Tracks campaign and each camera are explicit fixtures, not a played campaign or travel between cameras. Lift interaction uses actual touchscreen taps on the mobile viewport, and its lower landing also checks a held trusted touch and return. Route steering uses real keyboard controls. Only subsequent real UI movement is measured. Every diagnostic first-paint PNG is retained separately and never qualifies as validation; only the second PNG with stable geometry and identical physical state qualifies. PNGs need independent visual inspection; this report cannot certify 1:1 canon fidelity.',
  sourceObservationScope:'Targeted local scene/depth/wall/lift sources, model fixture and this driver are fingerprinted before and after. The exact source commit is recorded separately. Native Vite runs remain development evidence; no full production certificate is claimed.',
  sourceBefore,sourceAfter,fixtures,responses,checks,captures,paintPreparations,completedJourneys,rawPNGFiles:(await fs.readdir(output)).filter(file=>file.endsWith('.png')).sort(),rawPNGCount:(await fs.readdir(output)).filter(file=>file.endsWith('.png')).length,scenarioFailures,errors,consoleErrors,workerErrors,requestsFailed,httpErrors,failure};
 await fs.writeFile(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({status:result.status,checks:checks.length,captures:captures.length,output,failure}));if(failure)process.exitCode=1;
}
