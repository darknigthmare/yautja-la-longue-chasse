/** Native capital smoke test. Each isolated scenario starts from a declared,
 * normalized campaign checkpoint; movement and dialogue then use real UI.
 * Static V84 poses are never certified as authored walking/social animation. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';
import {homeworldSceneSsrV78} from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import {firstTracksCompleted} from '../tests/helpers/solo-v67-campaign-route.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
process.chdir(root);
const baseUrl=process.env.YAUTJA_QA_BASE_URL??'http://127.0.0.1:3105';
assert(['127.0.0.1','localhost'].includes(new URL(baseUrl).hostname));
const mode=process.env.YAUTJA_QA_MODE??'development';
assert(['development','compiled-app'].includes(mode));
const buildId=process.env.YAUTJA_QA_BUILD_ID??null;
const runtimeCommit=process.env.YAUTJA_QA_RUNTIME_COMMIT??null;
if(mode==='compiled-app'){
 assert(buildId&&buildId!=='development');
 assert.match(runtimeCommit??'',/^[a-f0-9]{40}$/);
 assert.equal(process.env.YAUTJA_CAPITAL_EXTERNAL_SERVER,'1');
}
const output=path.resolve(process.env.YAUTJA_CAPITAL_OUTPUT??'outputs/qa-homeworld-capital-v115');
await fs.mkdir(output,{recursive:true});
assert.equal((await fs.readdir(output)).length,0,'Preserve prior attempts');
const qa=homeworldSceneSsrV78();
const population=qa.load('app/game/systems/homeworldCapitalPopulationV115.ts');
const street=qa.load('app/game/systems/homeworldStreetContactsV100.ts');
const world=qa.load('app/game/systems/homeworldWorldV77.ts');
const variants=qa.load('app/game/systems/homeworldNpcCastingV115.ts');
const posts=population.HOMEWORLD_CAPITAL_POSTS_V115;
assert.equal(posts.length,10);
for(const post of posts)assert(street.homeworldStreetContactV100(post.id),post.id+' must be admitted');
const bootstrap=await build({stdin:{contents:"import * as save from './app/game/save';import * as slots from './app/game/systems/campaignSlots';import * as location from './app/game/systems/homeworldLocationV77';window.__capitalFixtureV115={...save,...slots,...location};",resolveDir:root,loader:'ts'},bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',logLevel:'silent'});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const sourcePaths=['scripts/qa-homeworld-capital-v115.mjs','app/game/systems/homeworldCapitalPopulationV115.ts','app/game/systems/homeworldUrbanPopulationV78.ts','app/game/systems/homeworldStreetContactsV100.ts','app/game/systems/homeworldResidentVisibilityV100.ts','app/game/HomeworldWorldSceneV77.tsx','app/game/HomeworldCivilianV72.tsx','app/game/HomeworldNpcSpriteV84.tsx','app/game/systems/homeworldNpcCastingV115.ts','app/game/data/homeworldNpcCastV115.json'];
const snapshot=()=>Promise.all(sourcePaths.map(async file=>({file,sha256:sha(await fs.readFile(file))})));
const sourceBefore=await snapshot();
const report={mode,buildId,runtimeCommit,sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),scope:'Ten declared capital checkpoints; real native walking, local conversations, static images, pause, kennel panel and rewards guard. No browser journey between checkpoints or canon/artist approval claimed.',sourceBefore,checks:[],fixtures:[],observations:[],captures:[],served:[],errors:[],consoleErrors:[],httpErrors:[],failedRequests:[],passed:false};
const check=(name,ok,detail)=>{report.checks.push({name,passed:!!ok,detail});assert(ok,name);console.log('PASS '+name);};
let server,browser,failure;
try{
 if(process.env.YAUTJA_CAPITAL_EXTERNAL_SERVER!=='1'){
  assert.equal(mode,'development');
  server=await createServer({configFile:path.join(root,'desktop/vite.config.ts'),plugins:[{name:'capital-native-icon-v115',transformIndexHtml(html){return html.replace('</head>','<link rel="icon" type="image/png" href="/game/homeworld/v81/prime-sky.png"/></head>');}}],server:{host:'127.0.0.1',port:Number(new URL(baseUrl).port),strictPort:true}});
  await server.listen();
 }
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 for(const [index,post]of posts.entries()){
  const context=await browser.newContext({viewport:{width:1440,height:1050},reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(45000);
  page.on('pageerror',error=>report.errors.push({id:post.id,message:error.message}));
  page.on('console',message=>{if(message.type()==='error')report.consoleErrors.push({id:post.id,message:message.text()});});
  page.on('response',response=>{if(response.status()>=400)report.httpErrors.push({id:post.id,url:response.url(),status:response.status()});});
  page.on('requestfailed',request=>report.failedRequests.push({id:post.id,url:request.url(),failure:request.failure()}));
  await page.clock.install();
  const tick=async(ms=60)=>{await page.clock.runFor(ms);await new Promise(resolve=>setTimeout(resolve,30));};
  const actor=()=>page.locator('[data-homeworld-actor]').evaluate(element=>({x:Number(element.dataset.x),y:Number(element.dataset.y),level:element.dataset.homeworldLevelV77}));
  const focus=async()=>{await page.locator('[data-homeworld-viewport]').focus();await tick(35);};
  async function title(){
   const response=await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:120000});assert(response?.ok());
   const html=await response.text();
   const ids=[...new Set([...html.matchAll(/(?:\\)*"(?:buildId|b)(?:\\)*"\s*:\s*(?:\\)*"([^"\\]+)(?:\\)*"/g)].map(row=>row[1]))];
   const identity={id:post.id,url:response.url(),status:response.status(),htmlSha256:sha(html),observedBuildIds:ids,expectedBuildId:buildId};
   report.served.push(identity);
   if(mode==='compiled-app')assert(ids.length===1&&ids[0]===buildId&&html.includes(buildId),'Exact compiled HTML identity required');
   await page.locator('[data-campaign-menu="main"]').waitFor({timeout:120000});
  }
  async function capture(label){
   await tick(40);
   const filename=post.id.replace(/[^a-z0-9-]/gi,'-')+'-'+label+'.png';
   await page.screenshot({path:path.join(output,filename),animations:'disabled'});
   const bytes=await fs.readFile(path.join(output,filename));report.captures.push({id:post.id,file:filename,sha256:sha(bytes),bytes:bytes.length});
  }
  async function steer(target){
   await focus();let held=[];
   try{
    for(let n=0;n<160;n++){
     const p=await actor(),dx=target.x-p.x,dy=target.y-p.y;
     if(Math.hypot(dx,dy)<=5)return p;
     const wanted=[...(Math.abs(dx)>2?[dx>0?'ArrowRight':'ArrowLeft']:[]),...(Math.abs(dy)>2?[dy>0?'ArrowDown':'ArrowUp']:[])];
     for(const key of held)if(!wanted.includes(key))await page.keyboard.up(key);
     for(const key of wanted)if(!held.includes(key))await page.keyboard.down(key);
     held=wanted;await tick(17);
     for(const key of held)await page.keyboard.up(key);held=[];await tick(45);
    }
    throw Error('Native keyboard approach stalled: '+post.id);
   }finally{for(const key of held)await page.keyboard.up(key);await tick(45);}
  }
  try{
   await title();await page.addScriptTag({content:bootstrap.outputFiles[0].text});
   const fixture=await page.evaluate(async({source,post})=>{
    const q=window.__capitalFixtureV115,defaults=q.defaultSave(source.createdAt);
    const save=q.normalizeSave({...defaults,...source,inventory:{...defaults.inventory,...source.inventory}});
    save.profile.hunterName=('Capital '+post.id.split(':').at(-1)).slice(0,32);save.settings.masterVolume=0;
    save.homeworld.locationV77=q.createHomeworldCheckpointV77(save.createdAt,post.levelId,post.approach,null,post.approach);
    if(!q.parseSaveImport(JSON.stringify(save)).save)throw Error('Invalid capital fixture');
    localStorage.setItem(q.SAVE_STORAGE_KEY,JSON.stringify(save));
    const migration=await q.migrateLegacyCampaignSlot();if(!migration.ok)throw Error(migration.message);
    const saved=await q.saveCampaignCheckpoint(1,{kind:'manual',index:1,location:'homeworld',expectedRevision:q.loadCampaignSlots().slots[0].revision});if(!saved.ok)throw Error(saved.message);
    return{storageKey:q.SAVE_STORAGE_KEY,owner:save.createdAt,profile:save.profile,inventory:save.inventory,trophies:save.trophies,hounds:save.houndsV147??null,point:post.approach,levelId:post.levelId};
   },{source:firstTracksCompleted(),post});
   report.fixtures.push({id:post.id,...fixture,description:'Declared normalized checkpoint; not browser travel or played First Tracks.'});
   const disk=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),fixture.storageKey);
   await title();const campaign=page.locator('[data-menu-section="campaign"]');if(await campaign.isVisible())await campaign.click();await page.locator('[data-menu-action="continue"]').click();
   await page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]').waitFor({timeout:120000});
   await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await page.bringToFront();await focus();
   const restored=await actor();check(post.id+' restores its declared approach',restored.level===post.levelId&&Math.hypot(restored.x-post.approach.x,restored.y-post.approach.y)<=2,restored);
   const npc=page.locator('[data-homeworld-resident="'+post.id+'"]');
   await npc.waitFor({state:'attached'});
   const image=npc.locator('[data-homeworld-npc-role-v84="'+post.variantRole+'"]');await image.waitFor({state:'visible'});
   await image.evaluate(async element=>{await element.decode();if(!element.complete||!element.naturalWidth)throw Error('Native specialist image not decoded');});
   const read=()=>npc.evaluate(element=>{const img=element.querySelector('img');return{x:Number(element.dataset.x),y:Number(element.dataset.y),level:element.dataset.worldLevelV77,moving:element.dataset.moving,role:img?.dataset.homeworldNpcRoleV84,src:img?.getAttribute('src'),width:img?.naturalWidth,frame:img?.dataset.nativeFrame,motion:img?.dataset.nativeAnimationStatus,foot:element.getBoundingClientRect().toJSON(),body:img?.getBoundingClientRect().toJSON()};});
   const actual=await read(),expected=variants.homeworldNpcVariantV115(post.id,post.variantRole);
   check(post.id+' paints its real static source on the right floor',actual.level===post.levelId&&actual.role===post.variantRole&&actual.src===expected.src&&actual.width>0&&actual.moving==='false'&&Math.abs(actual.x-post.point.x)<.01&&Math.abs(actual.y-post.point.y)<.01,actual);
   const camera=await page.locator('[data-homeworld-camera-mode]').evaluate(element=>{const matrix=new DOMMatrixReadOnly(getComputedStyle(element).transform);return{mode:element.dataset.homeworldCameraMode,declaredZoom:Number(element.dataset.homeworldCameraZoom),scale:Math.hypot(matrix.a,matrix.b)};});
   const expectedBodyHeight=100*expected.sourceHeight/expected.alphaBounds.height*camera.scale;
   const sourceFootY=actual.body.top+expected.pivot.y/expected.sourceHeight*actual.body.height;
   check(post.id+' source proportions follow the actual scene camera',Number.isFinite(camera.scale)&&camera.scale>0&&Math.abs(actual.body.height-expectedBodyHeight)<=Math.max(.5,expectedBodyHeight*.01)&&Math.abs(actual.body.width/actual.body.height-expected.sourceWidth/expected.sourceHeight)<.01&&Math.abs(sourceFootY-actual.foot.y)<1.5,{actual,camera,expectedBodyHeight,sourceFootY,expectedSource:expected});
   await capture('native-source');
   if(index===0){
    await page.getByRole('button',{name:'Pause',exact:true}).click();await tick(60);const paused=await read();await tick(1500);
    check('Native pause preserves exact specialist pose/frame',JSON.stringify(await read())===JSON.stringify(paused));
    await page.getByRole('button',{name:'Reprendre',exact:true}).click();await tick(60);await focus();
   }
   await steer(post.point);const close=await actor();check(post.id+' native body can reach its non-solid post',Math.hypot(close.x-post.point.x,close.y-post.point.y)<=5,close);
   await steer(post.approach);
   await focus();await page.keyboard.press('KeyE');await tick(120);
   const conversation=page.locator('[data-homeworld-street-conversation-v100="'+post.id+'"]');await conversation.waitFor({state:'visible'});
   check(post.id+' native E opens the correct worker conversation',(await conversation.locator('[data-homeworld-street-topic-v100="work"]').innerText()).includes(post.work));
   await conversation.getByRole('button',{name:'Ta prochaine halte',exact:true}).click();await tick(60);
   const rhythm=await conversation.locator('[data-homeworld-street-topic-v100="rhythm"]').innerText();
   check(post.id+' dialogue describes its stationary original work',rhythm.includes('Poste de travail')&&rhythm.includes(post.origin)&&!rhythm.includes('reprendre le même passage'),{rhythm});
   if(post.id==='urban-v84:kennel-return'||post.id==='urban-v84:kennel-care'){
    await page.locator('[data-hound-kennel-v147]').waitFor({state:'visible'});
    check(post.id+' preserves the existing kennel service panel',await page.getByRole('heading',{name:'Tes chiens de chasse',exact:true}).isVisible());
   }
   await capture('conversation');await page.keyboard.press('Escape');await tick(60);
   check(post.id+' native Escape closes only its conversation',await conversation.count()===0);
   const after=await disk();
   check(post.id+' dialogue adds no profile, inventory, trophy or hound reward',JSON.stringify(after.profile)===JSON.stringify(fixture.profile)&&JSON.stringify(after.inventory)===JSON.stringify(fixture.inventory)&&JSON.stringify(after.trophies)===JSON.stringify(fixture.trophies)&&JSON.stringify(after.houndsV147??null)===JSON.stringify(fixture.hounds));
   report.observations.push({id:post.id,source:actual,after:await read(),actor:await actor(),origin:post.origin,status:post.status});
  }catch(error){await capture('failed-state').catch(()=>{});report.observations.push({id:post.id,failure:error.message,body:(await page.locator('body').innerText().catch(()=>'' )).slice(0,6000)});throw error;}
  finally{await context.close();}
 }
 check('All ten source scenarios completed',report.observations.length===10);
 check('No page or console error',report.errors.length===0&&report.consoleErrors.length===0,{page:report.errors,console:report.consoleErrors});
 check('No failed native asset request',report.httpErrors.length===0&&report.failedRequests.length===0,{http:report.httpErrors,requests:report.failedRequests});
 report.passed=true;
}catch(error){failure={message:error.message,stack:error.stack};report.failure=failure;}
finally{
 await browser?.close();await server?.close();
 report.sourceAfter=await snapshot();check('QA preserves product sources',JSON.stringify(report.sourceAfter)===JSON.stringify(sourceBefore));
 await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.log('CAPITAL_V115_REPORT '+JSON.stringify({passed:report.passed,checks:report.checks.length,scenarios:report.observations.length,output,failure}));
}
if(failure)throw Error(failure.message);
