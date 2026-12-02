/** NPC V115 browser recipe. Initial normalized checkpoints are declared
 * fixtures; every subsequent move, dialogue, choice, save and Continue uses
 * the actual game UI. Vite evidence is development evidence, never production
 * or artistic/canonical certification. No app implementation is replaced. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';
import {homeworldQaModelV64} from './homeworld-qa-model-v64.mjs';
import {homeworldRegionNavigatorV68} from './homeworld-region-navigation-v68.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
process.chdir(root);
const driver='scripts/qa-homeworld-npcs-v115-20261202.mjs';
const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const expectedCommit=process.env.YAUTJA_NPC_QA_SOURCE_COMMIT;
assert.match(expectedCommit??'',/^[a-f0-9]{40}$/,'Pass the reviewed integrated source SHA explicitly');
assert.equal(sourceCommit,expectedCommit,'Checkout must be the exact requested application commit');
const driverCommit=process.env.YAUTJA_NPC_QA_DRIVER_COMMIT??null;
if(driverCommit!==null)assert.match(driverCommit,/^[a-f0-9]{40}$/);
const baseUrl=process.env.YAUTJA_NPC_QA_URL??'http://127.0.0.1:3106';
assert(['127.0.0.1','localhost'].includes(new URL(baseUrl).hostname),'QA serves only the local checkout');
const output=path.resolve(process.env.YAUTJA_NPC_QA_OUTPUT??'outputs/qa-homeworld-npcs-v115-20261202');
const formats=(process.env.YAUTJA_NPC_QA_VIEWPORTS??'both');
assert(['both','desktop','touch'].includes(formats));
const api=homeworldQaModelV64(root,['homeworldRegionsV68.ts','homeworldVillageServiceNpcsV115.ts',
 'homeworldVillageActivitiesV70.ts','homeworldClanCastingV115.ts','homeworldNpcCastingV115.ts']);
const hosts=api.HOMEWORLD_VILLAGE_SERVICE_NPCS_V115,specialists=api.HOMEWORLD_VILLAGE_SPECIALISTS_V115;
assert.equal(hosts.length,40);assert.equal(specialists.length,4);
const requested=process.env.YAUTJA_NPC_QA_REGIONS?.split(',')??api.HOMEWORLD_REGION_IDS_V68;
assert(requested.length&&new Set(requested).size===requested.length&&requested.every(id=>api.HOMEWORLD_REGION_IDS_V68.includes(id)));
const caseIds=process.env.YAUTJA_NPC_QA_CASE_IDS===undefined?null:process.env.YAUTJA_NPC_QA_CASE_IDS.split(',');
if(caseIds){const knownIds=new Set([...hosts,...specialists].map(npc=>npc.id));assert(caseIds.length&&new Set(caseIds).size===caseIds.length&&caseIds.every(id=>knownIds.has(id)),'CASE_IDS must contain distinct authored supplemental NPC IDs');}
const cases=[];
if(formats!=='touch'){
 for(const npc of hosts.filter(n=>requested.includes(n.regionId)))cases.push({npc,touch:false});
 for(const npc of specialists.filter(n=>requested.includes(n.regionId)))cases.push({npc,touch:false});
}
if(formats!=='desktop'){
 // Portraits, all four room families and the four authored trades at 390px.
 for(const npc of hosts.filter(n=>n.regionId==='ash-marches'&&requested.includes(n.regionId)))cases.push({npc,touch:true});
 for(const npc of specialists.filter(n=>requested.includes(n.regionId)))cases.push({npc,touch:true});
}
if(formats!=='touch'&&requested.includes('ash-marches'))cases.push({npc:hosts.find(n=>n.regionId==='ash-marches'&&n.buildingId==='hall'),touch:false,fault:true});
if(caseIds){const selectedIds=new Set(caseIds);for(let n=cases.length-1;n>=0;n--)if(!selectedIds.has(cases[n].npc.id))cases.splice(n,1);assert(caseIds.every(id=>cases.some(selected=>selected.npc.id===id)),'Every CASE_ID must have a scenario in the selected regions and viewport format');}
assert(cases.length,'The explicit selection includes at least one supported mobile or desktop case');
const selectedSources=cases.map(({npc,fault=false})=>{
 const clan=!fault&&'buildingId' in npc&&npc.buildingId==='hall'?api.homeworldClanNpcSourceV115(npc.id,npc.regionId):null;
 const source=clan??api.homeworldNpcVariantV115(npc.id,npc.role);
 assert(source,'Expected ready native body for '+npc.id);
 return{npcId:npc.id,regionId:npc.regionId,fault,kind:clan?'clan':'variant',...source};
});
const runtimeFiles=['app/game/HomeworldRegionV68.module.css','app/game/systems/homeworldArtV64.ts','app/game/systems/homeworldGeometryV64.ts','app/game/systems/homeworldCharacterPlacementV64.ts','app/game/systems/nativeImagePreloadV94.ts','app/game/HomeworldRegionV68.tsx','app/game/HomeworldNpcSpriteV84.tsx','app/game/HomeworldClanNpcSpriteV115.tsx',
 'app/game/systems/homeworldRegionsV68.ts','app/game/systems/homeworldVillageServiceNpcsV115.ts',
 'app/game/systems/homeworldVillageActivitiesV70.ts','app/game/systems/homeworldNpcCastingV115.ts',
 'app/game/systems/homeworldClanCastingV115.ts','app/game/data/homeworldNpcCastV84.json',
 'app/game/data/homeworldNpcCastV115.json','app/game/data/homeworldNpcVariantsV84.json','app/game/data/homeworldClanCastingV115.json',
 'desktop/vite.config.ts','tests/helpers/solo-v67-campaign-route.mjs',
 ...new Set(selectedSources.map(s=>'public'+s.src))];
execFileSync('git',['diff','--exit-code','HEAD','--',...runtimeFiles],{stdio:'pipe'});
for(const file of runtimeFiles)execFileSync('git',['ls-files','--error-unmatch','--',file],{stdio:'pipe'});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
async function snapshot(){
 return Promise.all([...runtimeFiles,driver,'scripts/homeworld-region-navigation-v68.mjs','scripts/homeworld-qa-model-v64.mjs'].map(async file=>{
  const bytes=await fs.readFile(file);return{file,bytes:bytes.length,sha256:sha(bytes)};
 }));
}
const sourceBefore=await snapshot();
const nativeSources=[];
for(const source of selectedSources){
 const fingerprint=sourceBefore.find(row=>row.file==='public'+source.src);
 if(source.sha256)assert.equal(fingerprint.sha256,source.sha256,'Native file matches registry '+source.src);
 nativeSources.push({npcId:source.npcId,regionId:source.regionId,kind:source.kind,src:source.src,sourceId:source.id,
  bytes:fingerprint.bytes,sha256:fingerprint.sha256,sourceWidth:source.sourceWidth,sourceHeight:source.sourceHeight,
  pivot:source.pivot,bodyHeightPixels:source.bodyHeightPixels??source.alphaBounds.height,clanId:source.clanId??null,
  actorIdentityStatus:source.actorIdentityStatus??'original-project-supplemental-cast',
  canonicalFidelity:source.canonicalFidelity??'not-certified-1-to-1',motionStatus:source.motionStatus});
}
const {firstTracksCompleted}=await import('../tests/helpers/solo-v67-campaign-route.mjs');
const initialCampaign=firstTracksCompleted();
const bootstrap=await build({stdin:{contents:"import * as save from './app/game/save';import * as slots from './app/game/systems/campaignSlots';import * as regions from './app/game/systems/homeworldRegionsV68';window.__npcFixtureV115={...save,...slots,...regions};",resolveDir:root,loader:'ts'},bundle:true,write:false,platform:'browser',format:'iife',target:'es2022',logLevel:'silent'});
await fs.mkdir(output,{recursive:true});
assert.equal((await fs.readdir(output)).length,0,'Never overwrite evidence from an earlier attempt');
const checks=[],captures=[],diagnostics=[],fixtures=[],journeys=[],scenarioResults=[],findings=[],clockAcquisitions=[],scenarioFailures=[],networkErrors=[],pageErrors=[],consoleErrors=[],workerErrors=[];
const check=(scenario,name,ok,detail)=>{checks.push({scenario,name,status:ok?'PASS':'FAIL',sourceCommit,detail});assert(ok,scenario+': '+name);};
const rewards=save=>({profile:save.profile,inventory:save.inventory,appearance:save.appearance,contracts:save.homeworld.contractsV68,expeditions:save.homeworld.expeditions});
const evidence=state=>({greeted:state.greeted,traces:state.traces,eventReceipts:state.eventReceipts,recovered:state.recovered,reported:state.reported,protectedPosts:state.protectedPosts});
const safeName=id=>id.replace(/[^a-z0-9-]/g,'-');
let browser,server,failure=null;
async function scenario({npc,touch,fault=false}){
 const isService='buildingId' in npc;
 const name=safeName(npc.id)+(touch?'-touch':'-desktop')+(fault?'-declared-source-failure':''),width=touch?390:1440,height=touch?844:1050;
 const source=selectedSources.find(s=>s.npcId===npc.id&&s.fault===fault);
 const refusedSource=fault?api.homeworldClanNpcSourceV115(npc.id,npc.regionId).src:null;
 const expectedFailure=url=>!!refusedSource&&new URL(url,baseUrl).pathname===refusedSource;
 const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(90000);
 let closing=false,dialogueText=null;
 page.on('pageerror',error=>pageErrors.push({scenario:name,closing,message:error.message}));
 page.on('console',message=>{if(message.type()==='error')consoleErrors.push({scenario:name,closing,expectedFailure:expectedFailure(message.location().url),message:message.text(),location:message.location()});});
 page.on('requestfailed',request=>networkErrors.push({scenario:name,closing,expectedFailure:expectedFailure(request.url()),url:request.url(),kind:'requestfailed',failure:request.failure()}));
 page.on('response',response=>{if(response.status()>=400)networkErrors.push({scenario:name,closing,expectedFailure:expectedFailure(response.url()),url:response.url(),kind:'http',status:response.status()});});
 await page.exposeFunction('__npcWorkerFailureV115',error=>workerErrors.push({scenario:name,closing,...error}));
 await context.addInitScript(()=>{const NativeWorker=window.Worker;window.Worker=class extends NativeWorker{
  constructor(url,options){super(url,options);this.addEventListener('error',event=>void window.__npcWorkerFailureV115({url:String(url),message:event.message}));}
 };});
 if(fault)await page.route('**'+refusedSource,route=>route.abort('failed'));
 await page.clock.install();
 const scene=()=>page.locator('section[data-homeworld-region-v68]');
 const nav=homeworldRegionNavigatorV68(page,api),tick=nav.tick;
 const host=()=>page.locator('['+(isService?'data-region-service-host':'data-region-specialist')+'="'+npc.id+'"]');
 const readSave=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('yautja-long-hunt.save')));
 const resume=async()=>{await page.waitForFunction(()=>{const root=document.querySelector('[data-homeworld-region-v68]');return !!root&&(!root.querySelector('[role="dialog"]')||!!root.querySelector('[data-region-resume]'));});const button=scene().locator('[data-region-resume]');if(await button.isVisible()){if(touch)await button.tap();else await button.click();await tick(48);}await nav.focus();};
 const interact=async()=>{await nav.release();if(touch)await scene().locator('[data-region-interact]').tap();else await page.keyboard.press('KeyE');await tick(96);};
 const title=async()=>{
  const response=await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:120000});
  check(name,'local application HTML is served',response?.ok(),{url:response?.url(),status:response?.status()});
  await page.locator('[data-campaign-menu="main"]').waitFor({timeout:120000});
 };
 const pauseClock=async()=>{
  // The regional scene is still paused here. Do not race a 150ms CDP
  // round trip against its advancing wall clock on a busy CI runner.
  const snapshot=()=>scene().evaluate(root=>({tick:root.getAttribute('data-state-tick'),actor:{x:Number(root.querySelector('[data-region-player]').dataset.x),y:Number(root.querySelector('[data-region-player]').dataset.y)}}));
  const before=await snapshot(),attempts=[];
  for(const marginMs of [1000,5000,15000]){
   const timing=await page.evaluate(margin=>({observed:Date.now(),target:Date.now()+margin}),marginMs);
   assert(timing.target>timing.observed,'Clock target must point into the future');
   try{
    await page.clock.pauseAt(timing.target);
    const after=await snapshot();
    check(name,'clock acquisition preserves the paused native checkpoint',JSON.stringify(before)===JSON.stringify(after),{before,after,marginMs});
    clockAcquisitions.push({scenario:name,sourceCommit,status:'PASS',marginMs,timing,attempts,before,after});
    return;
   }catch(error){
    if(!String(error.message).includes('Cannot fast-forward to the past'))throw error;
    attempts.push({marginMs,timing,message:error.message});
   }
  }
  throw Error('Could not acquire the browser clock within three bounded future targets');
 };
 const continueCampaign=async()=>{
  const campaign=page.locator('[data-menu-section="campaign"]');if(await campaign.isVisible())await campaign.click();
  await page.locator('[data-menu-action="continue"]').click();
  await scene().waitFor({timeout:120000});
  if(fault){await host().locator('img[data-homeworld-npc-variant-v84]').waitFor();await pauseClock();return;}
  await scene().locator('[data-region-resume]').waitFor({timeout:120000});
  await pauseClock();await resume();
 };
 const observed=()=>page.evaluate(id=>{
  const actor=document.querySelector('[data-region-player]'),root=document.querySelector('[data-homeworld-region-v68]');
  const owner=[...document.querySelectorAll('[data-region-service-host],[data-region-specialist]')].find(e=>e.getAttribute('data-region-service-host')===id||e.getAttribute('data-region-specialist')===id);
  const image=owner?.querySelector('img[data-native-source]'),style=image?getComputedStyle(image):null;
  return{zone:root?.getAttribute('data-zone'),buildingId:root?.getAttribute('data-interior-building'),
   actor:actor?{x:Number(actor.dataset.x),y:Number(actor.dataset.y)}:null,host:owner?{x:Number(owner.dataset.x),y:Number(owner.dataset.y),z:Number(owner.style.zIndex),solid:owner.dataset.npcSolid,box:owner.getBoundingClientRect().toJSON()}:null,
   image:image?{src:new URL(image.src).pathname,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,complete:image.complete,
    clip:image.dataset.nativeClip,frame:image.dataset.nativeFrame,motion:image.dataset.nativeAnimationStatus,moving:image.dataset.actorMoving,
    identity:image.dataset.homeworldNpcIdentityV115??image.dataset.homeworldNpcIdentityV84,clanId:image.dataset.homeworldNpcClanV115??null,
    left:parseFloat(image.style.left),top:parseFloat(image.style.top),width:parseFloat(image.style.width),height:parseFloat(image.style.height),
    animationName:style.animationName,box:image.getBoundingClientRect().toJSON()}:null,
   caption:owner?.querySelector('b')?{text:owner.querySelector('b').textContent.trim(),box:owner.querySelector('b').getBoundingClientRect().toJSON(),fontSize:parseFloat(getComputedStyle(owner.querySelector('b')).fontSize),whiteSpace:getComputedStyle(owner.querySelector('b')).whiteSpace,scrollWidth:owner.querySelector('b').scrollWidth,clientWidth:owner.querySelector('b').clientWidth}:null,
   viewport:root?.querySelector('[aria-label^="Explorer "]')?.getBoundingClientRect().toJSON()};
 },npc.id);
 async function inspectBody(label){
  await host().waitFor({state:'attached'});await host().locator('img[data-native-source]').waitFor({state:'visible'});
  await host().locator('img[data-native-source]').evaluate(async img=>{await img.decode();});
  const dom=await observed(),scale=100/(source.bodyHeightPixels??source.alphaBounds.height);
  check(name,label+' uses the exact registered native file',dom.image?.src===source.src,{expected:source.src,actual:dom.image});
  check(name,label+' is the correct explicit actor identity',dom.image?.identity===npc.id,dom.image);
  check(name,label+' remains a static native pose',dom.image?.motion===source.motionStatus&&dom.image.clip==='idle'&&dom.image.frame==='0'&&dom.image.moving==='false'&&dom.image.animationName==='none',dom.image);
  check(name,label+' has complete native dimensions',dom.image.complete&&dom.image.naturalWidth===source.sourceWidth&&dom.image.naturalHeight===source.sourceHeight,dom.image);
  check(name,label+' sole pivot is on its declared ground point',Math.abs(dom.image.left+source.pivot.x*scale)<.05&&Math.abs(dom.image.top+source.pivot.y*scale)<.05&&Math.abs(dom.image.width-source.sourceWidth*scale)<.05&&Math.abs(dom.image.height-source.sourceHeight*scale)<.05&&dom.host.x===npc.point.x&&dom.host.y===npc.point.y&&dom.host.z===Math.round(npc.point.y)&&dom.host.solid==='false',{dom,expectedPivot:source.pivot,scale});
  if(isService&&npc.buildingId==='hall'&&!fault)check(name,label+' binds exactly its own authored clan',dom.image.clanId===npc.clanId,{expected:npc.clanId,actual:dom.image.clanId});
  const r=dom.image.box,v=dom.viewport;
  check(name,label+' body rectangle fits the actual scene viewport',!!v&&r.left>=v.left-1&&r.right<=v.right+1&&r.top>=v.top-1&&r.bottom<=v.bottom+1,{body:r,viewport:v});
  if(touch){
   const caption=dom.caption,c=caption?.box;
   check(name,label+' complete NPC job caption fits the mobile viewport',!!c&&caption.text===npc.displayName&&c.left>=v.left-1&&c.right<=v.right+1&&c.top>=v.top-1&&c.bottom<=v.bottom+1&&caption.scrollWidth<=caption.clientWidth+1,{caption,viewport:v});
  }
  return dom;
 }
 async function capture(label,bodyRequired=true){
  await nav.release();await tick(32);if(bodyRequired)await inspectBody(label);
  const preparation=name+'-'+label+'-paint-preparation.png';
  await page.screenshot({path:path.join(output,preparation)});
  const prepBytes=await fs.readFile(path.join(output,preparation));
  diagnostics.push({scenario:name,file:preparation,sha256:sha(prepBytes),bytes:prepBytes.length,sourceCommit,status:'DIAGNOSTIC_FIRST_PAINT'});
  await new Promise(resolve=>setTimeout(resolve,150));
  const before=await observed(),file=name+'-'+label+'.png';
  await page.screenshot({path:path.join(output,file)});
  const after=await observed(),bytes=await fs.readFile(path.join(output,file));
  const stable=JSON.stringify(before)===JSON.stringify(after);
  check(name,label+' capture preserves exact DOM and physical state',stable,{before,after});
  captures.push({scenario:name,label,file,sha256:sha(bytes),bytes:bytes.length,sourceCommit,driverCommit,
   viewport:{width,height},status:'CAPTURED_UNREVIEWED_ART',technicalStatus:'PASS_DOM_STABILITY',before,after});
 }
 async function touchStep(){
  const button=scene().getByRole('button',{name:'Marcher up',exact:true}),box=await button.boundingBox();
  check(name,'native touch movement target is visible and interactable',box&&box.width>0&&box.height>0&&await button.isVisible()&&await button.isEnabled(),box);
  if(box.width<44||box.height<44)findings.push({scenario:name,sourceCommit,status:'OPEN',severity:'P2',code:'REGIONAL_TOUCH_TARGET_BELOW_44PX',box,sourceFile:'app/game/HomeworldRegionV68.module.css',scope:'Existing regional control; native touch gameplay continues; 44px ergonomics not certified'});
  const cdp=await context.newCDPSession(page),before=await nav.position();
  try{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await tick(150);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await tick(32);}
  finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach();}
  const after=await nav.position();check(name,'trusted touch advances the real player',after.y<before.y-5,{before,after});
 }
 async function saveAndContinue(){
  await nav.release();await scene().getByRole('button',{name:'Pause',exact:true}).click();await tick(64);
  const before=await nav.position(),written=await readSave();
  check(name,'Pause writes the actual walked region checkpoint',written.homeworldRegionV68?.regionId===npc.regionId&&Math.hypot(written.homeworldRegionV68.actor.x-before.x,written.homeworldRegionV68.actor.y-before.y)<=2,{before,written:written.homeworldRegionV68});
  await page.clock.resume();await title();await continueCampaign();
  const after=await nav.position(),loaded=await readSave();
  check(name,'ordinary Continue restores walked position and evidence',Math.hypot(after.x-before.x,after.y-before.y)<=2&&JSON.stringify(evidence(loaded.homeworldRegionV68))===JSON.stringify(evidence(written.homeworldRegionV68)),{before,after});
  check(name,'ordinary Continue preserves reward ledger',JSON.stringify(rewards(loaded))===JSON.stringify(rewards(written)));
  journeys.push({scenario:name,status:'PASS_SAVE_AND_ORDINARY_CONTINUE',sourceCommit,before,after,checkpoint:written.homeworldRegionV68});
 }
 try{
  let state=api.createHomeworldRegionV68(npc.regionId,'npc-v115-'+name,true);
  if(isService)state={...state,zone:'interior',buildingId:npc.buildingId,visitedBuildings:[npc.buildingId],actor:{...state.actor,...api.HOMEWORLD_REGION_INTERIOR_V68.entry}};
  assert(api.normalizeHomeworldRegionV68(state),'Declared initial checkpoint is natively normalized');
  await title();await page.addScriptTag({content:bootstrap.outputFiles[0].text});
  await page.evaluate(async({source,state,name})=>{
   const q=window.__npcFixtureV115,defaults=q.defaultSave(source.createdAt);
   const raw={...defaults,...source,inventory:{...defaults.inventory,...source.inventory,fieldToolIds:['flaying-tool']},homeworldRegionV68:state};
   if(state.regionId==='forbidden-reserve'){
    // Explicit admission fixture only; this recipe does not claim either expedition was played.
    raw.homeworld.expeditions['ash-marches']={expeditionId:'ash-marches',trueTrailInspected:true,falseTrailRejected:true,obstacleMoved:true,convoyRecovered:true,shortcutOpened:true,secretFound:false,ticks:7250};
    raw.homeworld.expeditions['glass-desert']={expeditionId:'glass-desert',terrainSurveyed:true,transportLogRecovered:true,diversionCorroborated:true,safePassageOpened:true,crossingRoute:'stepping-stones',beaconDisposition:'preserve',secretFound:false,ticks:9000};
   }
   const save=q.normalizeSave(raw);save.profile.hunterName=('NPC QA '+name).slice(0,32);save.settings.masterVolume=0;
   if(!q.canEnterHomeworldRegionV68(save,state.regionId).allowed||!q.parseSaveImport(JSON.stringify(save)).save||JSON.stringify(save.homeworldRegionV68)!==JSON.stringify(state))throw Error('Rejected declared NPC fixture');
   localStorage.setItem(q.SAVE_STORAGE_KEY,JSON.stringify(save));
   const migrated=await q.migrateLegacyCampaignSlot();if(!migrated.ok)throw Error(migrated.message);
   const saved=await q.saveCampaignCheckpoint(1,{kind:'manual',index:1,location:'homeworld',expectedRevision:q.loadCampaignSlots().slots[0].revision});if(!saved.ok)throw Error(saved.message);
  },{source:structuredClone(initialCampaign),state,name});
  fixtures.push({scenario:name,npcId:npc.id,regionId:npc.regionId,sourceCommit,state,
   scope:'Declared normalized initial checkpoint; not browser travel into this community or earned campaign admission',
   reserveAdmission:npc.regionId==='forbidden-reserve'?'Declared normalized ash/glass expedition reports; not played here':null});
  await title();await continueCampaign();
  check(name,'ordinary campaign menu resumes the exact declared scene',(await scene().getAttribute('data-homeworld-region-v68'))===npc.regionId&&(await scene().getAttribute('data-zone'))===state.zone);
  const initial=await readSave(),beforeRewards=rewards(initial),beforeEvidence=evidence(initial.homeworldRegionV68);
  if(fault){
   await capture('native-static-fallback');
   const before=await nav.position(),frozenTick=await scene().getAttribute('data-state-tick');
   await tick(700);
   check(name,'declared network refusal selects the registered static herald fallback',await host().locator('img[data-homeworld-npc-variant-v84]').count()===1&&await host().locator('img[data-homeworld-clan-npc-v115]').count()===0,{refusedSource,fallback:source.src});
   check(name,'source refusal keeps input and physical state safely frozen',JSON.stringify(await nav.position())===JSON.stringify(before)&&await scene().getAttribute('data-state-tick')===frozenTick&&await scene().locator('[aria-label^="Explorer "]').evaluate(e=>e.inert),{refusedSource});
   const saved=await readSave();
   check(name,'declared source failure grants no reward or evidence',JSON.stringify(rewards(saved))===JSON.stringify(beforeRewards)&&JSON.stringify(evidence(saved.homeworldRegionV68))===JSON.stringify(beforeEvidence));
   journeys.push({scenario:name,npcId:npc.id,status:'PASS_DECLARED_NETWORK_FAULT_STATIC_FALLBACK',sourceCommit,injectedFault:{kind:'browser-request-abort',refusedSource},fallback:source.src,readinessPolicy:'Native source refusal freezes input; no claim of uninterrupted gameplay'});
   scenarioResults.push({scenario:name,npcId:npc.id,sourceCommit,status:'PASS_DECLARED_FAULT'});
   return;
  }
  if(touch)await touchStep();
  if(isService){
   await nav.walkTo({x:380,y:310});await capture('native-body');await interact();
   const servicePanel=page.locator('[data-village-interior-service-v70="'+npc.buildingId+'"]');await servicePanel.waitFor();dialogueText=await servicePanel.innerText();
   check(name,'exactly one supplemental host owns this room',await page.locator('[data-region-service-host]').count()===1);
   check(name,'native service dialogue names the physical host',await page.locator('[data-region-service-dialogue="'+npc.id+'"]').isVisible());
   await capture('service-dialogue',false);await resume();await nav.walkTo(api.HOMEWORLD_REGION_INTERIOR_V68.entry);await interact();
   check(name,'native south threshold returns to the village',(await scene().getAttribute('data-zone'))==='village');
   if(npc.regionId==='ash-marches'&&npc.buildingId==='hall'){
    // Stop beyond the active doorway, save by the real Pause action, then Continue.
    await resume();const building=api.HOMEWORLD_REGIONS_V68[npc.regionId].buildings.find(b=>b.id===npc.buildingId);
    await nav.walkTo({x:building.x+130,y:building.y+160});await saveAndContinue();
    await nav.walkTo({x:building.x,y:building.y+70});await interact();
    await resume();await nav.walkTo({x:380,y:310});await capture('continued-native-body');
   }
  }else{
   await nav.walkTo(npc.approach);await capture('native-body');await interact();
   const panel=page.locator('[data-village-service-v70="'+npc.activityId+'"]');await panel.waitFor();
   check(name,'trade dialogue belongs to the visible specialist',await page.locator('[data-region-specialist-dialogue="'+npc.id+'"]').isVisible());dialogueText=await panel.innerText();
   const activity=api.HOMEWORLD_VILLAGE_ACTIVITIES_V70[npc.regionId].find(a=>a.id===npc.activityId);
   const frozenTick=Number(await scene().getAttribute('data-state-tick'));await tick(700);
   check(name,'dialogue freezes the village clock',Number(await scene().getAttribute('data-state-tick'))===frozenTick);
   await page.locator('[data-village-activity-choice-v70="'+((activity.sequence[0]+1)%3)+'"]').click();
   check(name,'incorrect trade choice grants no local progress',Number(await panel.getAttribute('data-service-progress'))===0);
   for(const choice of activity.sequence){const button=page.locator('[data-village-activity-choice-v70="'+choice+'"]');if(touch)await button.tap();else await button.click();}
   check(name,'all three native trade choices complete locally',Number(await panel.getAttribute('data-service-progress'))===3);
   await capture('trade-completed',false);await resume();await nav.walkTo({x:520,y:2800});
   if(npc.id==='glass-desert:specialist:hydrologist'){
    await saveAndContinue();await nav.walkTo(npc.approach);await capture('continued-native-body');await interact();await panel.waitFor();
    check(name,'Continue starts a fresh local practice without duplicate durable reward',Number(await panel.getAttribute('data-service-progress'))===0);await resume();
   }
  }
  await nav.release();await scene().getByRole('button',{name:'Pause',exact:true}).click();await tick(64);
  const final=await readSave();
  check(name,'service and return preserve inventory, rank, appearance and contract rewards',JSON.stringify(rewards(final))===JSON.stringify(beforeRewards),{expectedReward:'none'});
  check(name,'supplemental civilian interaction creates no historic witness or field proof',JSON.stringify(evidence(final.homeworldRegionV68))===JSON.stringify(beforeEvidence));
  journeys.push({scenario:name,npcId:npc.id,status:'PASS_NATIVE_INTERACTION_AND_RETURN',sourceCommit,routes:nav.routes,
   dialogueText,rewardContract:{expected:'none',actual:'unchanged durable inventory/rank/contracts',beforeSha256:sha(JSON.stringify(beforeRewards)),afterSha256:sha(JSON.stringify(rewards(final)))},beforeEvidence,afterEvidence:evidence(final.homeworldRegionV68),artisticReview:'NOT_REVIEWED'});
  scenarioResults.push({scenario:name,npcId:npc.id,sourceCommit,status:'PASS_BEHAVIORAL_NATIVE_DEVELOPMENT'});
  console.log(JSON.stringify({scenario:name,status:'PASS_BEHAVIORAL_NATIVE_DEVELOPMENT'}));
 }catch(error){
  try{const file=name+'-failure.png';await page.screenshot({path:path.join(output,file)});const bytes=await fs.readFile(path.join(output,file));diagnostics.push({scenario:name,file,sourceCommit,sha256:sha(bytes),bytes:bytes.length,status:'FAILED_SCENARIO_DIAGNOSTIC'});}catch{}
  scenarioResults.push({scenario:name,npcId:npc.id,sourceCommit,status:'FAIL'});
  scenarioFailures.push({scenario:name,npcId:npc.id,sourceCommit,status:'FAIL',message:error.message,stack:error.stack});
 }finally{closing=true;await context.close();
 await fs.writeFile(path.join(output,'progress.json'),JSON.stringify({status:'RUNNING',sourceCommit,driverCommit,plannedCases:cases.length,completedInteractions:journeys.filter(j=>j.status==='PASS_NATIVE_INTERACTION_AND_RETURN').length,scenarioFailures,findings,checks,captures,diagnostics},null,2)+'\n');
 }
}
try{
 server=await createServer({configFile:path.join(root,'desktop/vite.config.ts'),plugins:[{name:'npc-qa-native-icon',transformIndexHtml(html){return html.replace('</head>','<link rel="icon" type="image/png" href="/game/homeworld/v81/prime-sky.png"/></head>');}}],server:{host:'127.0.0.1',port:Number(new URL(baseUrl).port),strictPort:true}});
 await server.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 for(const selected of cases)await scenario(selected);
 check('global','all selected native scenarios completed',scenarioFailures.length===0,scenarioFailures);
 for(const [name,errors]of [['page errors',pageErrors],['console errors',consoleErrors],['worker errors',workerErrors],['network errors',networkErrors]])check('global','no active '+name,errors.filter(e=>!e.closing&&!e.expectedFailure).length===0,errors);
}catch(error){failure={message:error.message,stack:error.stack};}
finally{
 await browser?.close().catch(()=>{});await server?.close().catch(()=>{});
 let sourceAfter=[];
 try{sourceAfter=await snapshot();assert.deepEqual(sourceAfter,sourceBefore,'QA source/native inputs changed during execution');}catch(error){failure??={message:error.message,stack:error.stack};}
 const completed=scenarioResults.filter(j=>j.status.startsWith('PASS_')).length;
 const fullSelection=caseIds===null&&requested.length===10&&formats==='both';
 const result={schemaVersion:1,domain:'V115 Homeworld village physical NPCs and native civilian trades',sourceCommit,expectedCommit,driverCommit,
  status:failure||scenarioFailures.length?'FAIL':fullSelection?'PASS_TARGETED_NATIVE_DEVELOPMENT':'PASS_TARGETED_NATIVE_DEVELOPMENT_PARTIAL',
  executionMode:'native-vite-development',accessibilityStatus:findings.length?'OPEN_FINDINGS':'NO_TOUCH_TARGET_FINDINGS',productionValidation:'NOT_EXECUTED',artisticReview:'NOT_REVIEWED',canonicalFidelity:'NOT_CERTIFIED_1_TO_1',
  plannedCases:cases.length,completedCases:completed,selection:{regions:requested,viewports:formats,caseIds},sourceBefore,sourceAfter,nativeSources,
  fixtures,checks,scenarioResults,findings,clockAcquisitions,journeys,captures,diagnostics,scenarioFailures,pageErrors,consoleErrors,workerErrors,networkErrors,failure,
  scope:'All default desktop fixtures cover ten clan halls, thirty other service rooms and four regional specialists, plus one explicit network-failure fallback case. Mobile samples cover four service families and all four specialists at 390×844. Any CASE_IDS filter is always a partial recipe, even if it happens to contain every NPC. Initial room/village checkpoints are explicit normalized fixtures. Subsequent walks, native interactions, three-choice trades, exits, Pause writes and selected ordinary Continue returns use real UI input. New civilian posts intentionally grant no durable reward; the recipe checks unchanged inventory, rank and contracts. The declared network fault checks registered static fallback plus frozen readiness and never claims uninterrupted gameplay. Captures certify source identity, pivots, dimensions, body and mobile job-caption framing and stable DOM only; native PNGs still require independent visual inspection. Existing touch targets below 44px are reported as open ergonomic findings without replacing their controls. No production, complete campaign, earned admission or 1:1 canon approval is claimed.',
  invocation:{command:'node '+driver,baseUrl,output,YAUTJA_NPC_QA_SOURCE_COMMIT:expectedCommit,YAUTJA_NPC_QA_DRIVER_COMMIT:driverCommit,YAUTJA_NPC_QA_VIEWPORTS:formats,YAUTJA_NPC_QA_REGIONS:requested.join(','),YAUTJA_NPC_QA_CASE_IDS:caseIds?.join(',')??null}};
 await fs.writeFile(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({status:result.status,sourceCommit,planned:cases.length,completed,checks:checks.length,captures:captures.length,output}));
 if(failure||scenarioFailures.length)process.exitCode=1;
}
