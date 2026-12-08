/** Candidate 10: formerly unrecorded active sprites and actual medical pose transitions.
 * Real clicks/keyboard only. Inspect readonly snapshots, then freeze through the installed host.
 * No writable game-state/debug API, no synthetic drawnAssets and no source mutation.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {existsSync,createReadStream} from 'node:fs';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildArchiveDlcFiles} from '../../../../scripts/prepare-archive-dlc-runtime.mjs';

const require=createRequire(import.meta.url),{chromium}=require('playwright-core');
const here=dirname(fileURLToPath(import.meta.url));
const repo=resolve(here,'../../../..'),packRoot=resolve(here,'../../v0.4.0');
const output=resolve(process.argv[2]||resolve(here,'browser-existing-01'));
const scope=process.argv[3]||'all';
const scopes=['all','arrival','billy','dillon','net','trophies','impact','waterfall','medical','flash'];
assert.ok(scopes.includes(scope),'Unknown scope: '+scope);
assert.ok(!existsSync(resolve(output,'existing-sprites-report.json')),'Use a new receipt directory.');
await mkdir(output,{recursive:true});
const digest=value=>createHash('sha256').update(value).digest('hex');
const trackedSources=['JOUER_PREDATOR_1987.html','ASSET_BUILD.json','src/art-manifest.json','src/art-runtime.mjs',
 'src/film-completion.mjs','src/art-sequences.json','src/browser-engine.js','src/game-data.json',
 'src/progress.mjs','src/styles.css','src/template.html','scripts/build.mjs'];
const sourceHashes=async()=>Object.fromEntries(await Promise.all(trackedSources.map(async p=>[p,digest(await readFile(resolve(packRoot,p)))])));
const sourcesBefore=await sourceHashes();
const build=JSON.parse(await readFile(resolve(packRoot,'ASSET_BUILD.json'),'utf8'));
const manifest=JSON.parse(await readFile(resolve(packRoot,'src/art-manifest.json'),'utf8'));
const manifestById=new Map(manifest.assets.map(a=>[a.id,a]));
assert.equal(build.version,process.env.PREDATOR_QA_EXPECTED_VERSION||'0.4.0-candidate.10');
assert.equal(build.delivery,'relative-images');
const standalone=await readFile(resolve(packRoot,build.entry));
assert.equal(digest(standalone),build.htmlSha256);
const catalogue=JSON.parse(await readFile(resolve(repo,'app/game/data/archiveDlcCatalogue.json'),'utf8'));
const installed=await buildArchiveDlcFiles(catalogue.find(x=>x.id==='predator-1987'),repo);
const installedRoot=await mkdtemp(resolve(tmpdir(),'predator-existing-sprites-D-'));
const installedPaths=new Map();
for(const [p,bytes] of installed){const destination=resolve(installedRoot,p);await mkdir(dirname(destination),{recursive:true});await writeFile(destination,bytes);installedPaths.set(p,destination);}
installed.clear();
const runtimeImages=new Map(build.assets.map(a=>['/'+a.runtimePath,resolve(packRoot,a.runtimePath)]));
const checks=[],captures=[],states=[],errors=[],httpFailures=[];
const server=createServer((request,response)=>{
 const pathname=new URL(request.url,'http://127.0.0.1').pathname;
 let bytes,servedPath,type='text/html';
 if(pathname==='/favicon.ico'){response.writeHead(204);response.end();return;}
 if(pathname==='/standalone')bytes=standalone;
 else if(runtimeImages.has(pathname)){servedPath=runtimeImages.get(pathname);type='image/webp';}
 else if(pathname==='/harness')bytes='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id="reader" style="border:0;width:100vw;height:100dvh" src="/installed/index.html?owner=predator-existing-sprites-D"></iframe></body></html>';
 else if(pathname.startsWith('/installed/')){const p=pathname.slice('/installed/'.length);servedPath=installedPaths.get(p);type=p.endsWith('.webp')?'image/webp':p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'text/html';}
 if(bytes===undefined&&!servedPath){response.writeHead(404);response.end('Not found');return;}
 response.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
 if(servedPath)createReadStream(servedPath).pipe(response);else response.end(bytes);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const executablePath=process.env.PREDATOR_CHROMIUM_PATH||[chromium.executablePath(),'/tmp/chromium','/usr/bin/chromium'].find(existsSync);
const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1280,height:850}}),page=await context.newPage();
page.on('pageerror',error=>errors.push(String(error)));
page.on('response',response=>{if(response.status()>=400)httpFailures.push({path:new URL(response.url()).pathname,status:response.status()});});
const snapshot=target=>target.evaluate(()=>window.Predator1987ReadOnly.snapshot());
const ready=target=>target.waitForFunction(()=>document.body.dataset.artReady==='true');
const step=(index,target)=>target.waitForFunction(index=>window.Predator1987ReadOnly.snapshot().stepIndex===index,index,{timeout:18000});
const noCinematic=target=>target.waitForFunction(()=>!window.Predator1987ReadOnly.snapshot().cinematic,null,{timeout:15000});
let frame,failure;
const resume=()=>frame.evaluate(()=>window.YautjaArchiveHost.setPaused(false));
async function check(group,label,run){if(scope!=='all'&&scope!==group)return;await run();checks.push({group,label});console.log('PASS '+label);}
async function openChapter(id){
 await resume();await page.keyboard.press('Escape');
 await frame.locator('[data-campaign="'+(id.startsWith('H')?'human':'predator')+'"]').click();
 await frame.locator('.chapterPick').filter({hasText:id+' ·'}).click();
 await frame.waitForFunction(id=>window.Predator1987ReadOnly.snapshot().chapterId===id,id);
}
async function moveTo(x){
 await noCinematic(frame);const before=await snapshot(frame),forward=before.x<x;
 if(Math.abs(before.x-x)<8)return;
 const key=forward?'d':'q';await page.keyboard.down(key);
 try{await frame.waitForFunction(({x,forward})=>{const s=window.Predator1987ReadOnly.snapshot();return forward?s.x>=x:s.x<=x;},{x,forward},{timeout:20000});}
 finally{await page.keyboard.up(key);}
 await page.waitForTimeout(70);
}
async function freezeRendered(ids,conditions={}){
 // Pause in the same polling callback that sees the drawn frame. Merely seeing
 // an updated chapter/step is insufficient for short effects and pose changes.
 await frame.waitForFunction(({ids,conditions})=>{
  const s=window.Predator1987ReadOnly.snapshot();
  if(conditions.chapterId&&s.chapterId!==conditions.chapterId)return false;
  if(conditions.stepIndex!==undefined&&s.stepIndex!==conditions.stepIndex)return false;
  if(conditions.cinematicId&&s.cinematic?.id!==conditions.cinematicId)return false;
  if(conditions.noCinematic&&s.cinematic)return false;
  if(conditions.minElapsed!==undefined&&!(s.cinematic?.elapsed>=conditions.minElapsed))return false;
  if(conditions.maxElapsed!==undefined&&!(s.cinematic?.elapsed<conditions.maxElapsed))return false;
  if(conditions.proceduralIds&&!conditions.proceduralIds.every(id=>s.drawnProcedurals?.some(p=>p.id===id)))return false;
  if(conditions.absentProceduralIds&&conditions.absentProceduralIds.some(id=>s.drawnProcedurals?.some(p=>p.id===id)))return false;
  if(!ids.every(id=>s.drawnAssets.includes(id)))return false;
  window.YautjaArchiveHost.setPaused(true);return true;
 },{ids,conditions},{timeout:15000});
 const state=await snapshot(frame);for(const id of ids)assert.ok(state.drawnAssets.includes(id),'Missing rendered '+id);
 return state;
}
async function captureRendered(name,ids,conditions={},keepPaused=false){
 const before=await freezeRendered(ids,conditions),file=name+'.png';
 await page.screenshot({path:resolve(output,file)});
 const after=await snapshot(frame);
 assert.deepEqual(after.drawnSprites.filter(s=>ids.includes(s.id)),before.drawnSprites.filter(s=>ids.includes(s.id)),'Frozen sprite geometry changed.');
 assert.deepEqual(after.cinematic,before.cinematic,'Cinematic advanced while host paused.');
 assert.deepEqual(after.drawnProcedurals,before.drawnProcedurals,'Procedural effect changed while host paused.');
 for(const id of ids){const draws=before.drawnSprites.filter(s=>s.id===id);assert.ok(draws.length||manifestById.get(id)?.kind==='background','Expected an actual sprite/background draw for '+id);assert.ok(draws.every(s=>Number.isFinite(s.width)&&Number.isFinite(s.height)&&s.width>0&&s.height>0));}
 captures.push(file);states.push({capture:file,requiredIds:ids,conditions,before,after,hostPaused:true});
 if(!keepPaused)await resume();return before;
}
const requiredByScope={arrival:['bell206-jetranger','heliport-ground'],billy:['billy-challenge'],dillon:['dillon-hunt','dillon-wounded-r2'],net:['poncho-wounded','trap-net-occupied','trap-net-torn'],trophies:['hunter-trophy-skulls'],impact:['night-impact-fire'],waterfall:['waterfall-spray'],medical:['hunter-healing-prep','hunter-healing-apply'],flash:['blast-mushroom-background','extraction-cockpit-overlay']};
if(manifestById.get('medical-kit-panel-closed')?.enabled!==false&&manifestById.has('medical-kit-panel-closed'))requiredByScope.medical.push('medical-kit-panel-closed');
try{
 await page.goto(base+'/standalone');await ready(page);
 const initial=await snapshot(page);assert.equal(initial.art.length,build.totalAssetCount);assert.ok(initial.art.every(a=>a.status==='ready'));
 assert.equal(build.articulatedSequenceCount,4);assert.equal(build.articulatedFrameCount,20);
 checks.push({group:'decode',label:'All delivered images decode; four existing sequences retain 20 native cells.'});
 await page.goto(base+'/harness');frame=page.frames().find(f=>f.url().includes('/installed/'));assert.ok(frame);await ready(frame);

 await check('arrival','A02 shows the JetRanger on its separate heliport after actual arrival progression',async()=>{
  await frame.locator('#arrivalButton').click();await noCinematic(frame);
  await moveTo(1280);await step(1,frame);await page.keyboard.press('e');
  await frame.locator('#nextChapter').click();
  await frame.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().chapterId==='A02');
  await captureRendered('01-coastal-jetranger-and-heliport',['bell206-jetranger','heliport-ground'],{chapterId:'A02',stepIndex:0,noCinematic:true});
 });
 await check('billy','Billy stays behind in his challenge pose after the real H11 interaction',async()=>{
  await openChapter('H11');await moveTo(1060);await page.keyboard.press('e');await step(1,frame);await moveTo(1390);
  await captureRendered('02-billy-challenge-after-departure',['billy-challenge'],{chapterId:'H11',stepIndex:1,noCinematic:true});
 });
 await check('dillon','Dillon changes from his hunting costume to the wounded pose after the nonlethal plasma hit',async()=>{
  await openChapter('P07');await moveTo(1000);
  await captureRendered('03-dillon-hunt-before-injury',['dillon-hunt'],{chapterId:'P07',stepIndex:0,noCinematic:true});
  await moveTo(900);await page.keyboard.press('v');await step(1,frame);await page.keyboard.press('v');
  await moveTo(1140);
  const aimed=await captureRendered('03b-mac-three-dot-sight',['mac-hunt'],{chapterId:'P07',stepIndex:1,noCinematic:true,proceduralIds:['mac-three-dot-sight']});
  const sight=aimed.drawnProcedurals.find(p=>p.id==='mac-three-dot-sight'),mac=aimed.drawnSprites.find(s=>s.id==='mac-hunt');
  assert.equal(sight.target,'mac');assert.ok(aimed.targets.find(t=>t.id==='mac')?.alive);
  assert.ok(sight.x>=mac.x-mac.width/2&&sight.x<=mac.x+mac.width/2,'Sight must follow the drawn Mac, not an unrelated screen point.');
  assert.ok(sight.y>=mac.y-mac.height&&sight.y<=mac.y-mac.height*.65,'Sight must sit in the upper part of Mac’s drawn body.');
  await page.keyboard.press('k');await step(2,frame);
  await frame.waitForFunction(()=>{const s=window.Predator1987ReadOnly.snapshot();return s.stepIndex===2&&!s.targets.find(t=>t.id==='mac')?.alive&&!s.drawnAssets.includes('mac-hunt')&&!s.drawnProcedurals?.some(p=>p.id==='mac-three-dot-sight');});
  const cleared=await snapshot(frame);states.push({observation:'Mac is dead and the actually rendered sight has disappeared',before:cleared,after:cleared});
  await moveTo(1200);await page.keyboard.press('k');await step(3,frame);
  // The actual impact lasts0.4s. Let it dissipate so the injured pose can be
  // inspected without a temporary plasma flash covering Dillon's face.
  await page.waitForTimeout(500);
  const state=await captureRendered('04-dillon-wounded-after-plasma',['dillon-wounded-r2'],{chapterId:'P07',stepIndex:3,noCinematic:true});
  const dillon=state.targets.find(t=>t.id==='dillon');assert.ok(dillon?.alive&&dillon.wounded);
 });
 await check('net','The late occupied net becomes torn and Poncho uses the wounded pose after the same canonical wait',async()=>{
  await openChapter('H09');await step(1,frame);await moveTo(1050);await page.keyboard.press('f');await step(2,frame);
  await moveTo(1710);await page.keyboard.press('f');await step(3,frame);
  await captureRendered('05-net-occupied-before-escape',['trap-net-occupied'],{chapterId:'H09',stepIndex:3,noCinematic:true});
  await step(4,frame);
  await captureRendered('06-poncho-wounded-and-net-torn',['poncho-wounded','trap-net-torn'],{chapterId:'H09',stepIndex:4,noCinematic:true});
  // Move only Dutch to an allowed upper plane so the carried-injury pose is not
  // judged from a frame where the player stands directly in front of Poncho.
  await page.keyboard.down('z');
  try{await frame.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().lane>=1);}finally{await page.keyboard.up('z');}
  await captureRendered('07-poncho-wounded-with-player-on-upper-plane',['poncho-wounded'],{chapterId:'H09',stepIndex:4,noCinematic:true});
 });
 await check('trophies','The existing trophy skulls are drawn in the P11 retrieval beat',async()=>{
  await openChapter('P11');await moveTo(450);
  await captureRendered('08-trophy-skulls-before-retrieval',['hunter-trophy-skulls'],{chapterId:'P11',stepIndex:0,noCinematic:true});
 });
 await check('impact','An actual final-hunt arrow produces the native impact fire before it expires',async()=>{
  await openChapter('H15');await moveTo(1200);await page.keyboard.press('j');
  const state=await captureRendered('09-arrow-impact-fire-and-sparks',['night-impact-fire','impact-sparks'],{chapterId:'H15',stepIndex:0,noCinematic:true});
  assert.ok(state.bossHits>=1,'Impact must be caused by actual arrow resolution.');
 });
 await check('waterfall','The final fraction of the waterfall cinematic draws native surface spray after real H12 completion',async()=>{
  await openChapter('H12');await moveTo(980);await step(1,frame);await step(2,frame);
  await moveTo(1810);await page.keyboard.press('e');await step(3,frame);
  await page.keyboard.down('d');
  try{await frame.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().cinematic?.id==='waterfall-descent',null,{timeout:15000});}
  finally{await page.keyboard.up('d');}
  const state=await captureRendered('10-waterfall-contact-spray',['waterfall-spray','dutch-waterfall-fall'],{chapterId:'H12',cinematicId:'waterfall-descent',minElapsed:2.7});
  assert.ok(state.cinematic.elapsed<3);await noCinematic(frame);
 });
 await check('medical','Medical treatment really renders preparation then application after the composed-kit insert',async()=>{
  await openChapter('P05');await moveTo(2700);await step(1,frame);
  if(requiredByScope.medical.includes('medical-kit-panel-closed')){
   const closed=await captureRendered('10b-medical-kit-panel-before-treatment',['medical-kit-panel-closed'],{chapterId:'P05',stepIndex:1,noCinematic:true});
   assert.equal(closed.medicalTreated,false);
  }
  await page.keyboard.press('e');
  await frame.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().cinematic?.id==='hunter-treatment');
  const prep=await captureRendered('11-medical-preparation-pose',['hunter-healing-prep'],{chapterId:'P05',cinematicId:'hunter-treatment',minElapsed:.75,maxElapsed:1.5});
  assert.ok(prep.medicalTreated);
  const apply=await captureRendered('12-medical-application-pose',['hunter-healing-apply'],{chapterId:'P05',cinematicId:'hunter-treatment',minElapsed:1.5,maxElapsed:3});
  assert.ok(apply.cinematic.elapsed>prep.cinematic.elapsed);await noCinematic(frame);
  const after=await snapshot(frame);assert.equal(after.chapterId,'P05');assert.equal(after.stepIndex,1);assert.ok(after.medicalTreated);
 });
 await check('flash','Actual P12 completion produces a paused final flash, then the plume remains after the flash expires',async()=>{
  await openChapter('P12');await moveTo(1450);await step(1,frame);
  await page.keyboard.press('k');await step(2,frame);await moveTo(1650);await page.keyboard.press('e');await step(3,frame);
  // P12 already declares Dutch in targets, so spawnActors places him at900;
  // its secondary1950 fallback is not the active spawn route.
  await moveTo(965);
  await frame.waitForFunction(()=>window.Predator1987ReadOnly.snapshot().drawnAssets.includes('dutch-duel-wet'));
  const duel=await snapshot(frame),dutch=duel.drawnSprites.find(s=>s.id==='dutch-duel-wet');
  assert.ok(dutch&&Math.abs(dutch.x+duel.camera-duel.x)<100,'Approach the actually drawn Dutch before the real punch.');
  await page.keyboard.press('j');await step(4,frame);
  await moveTo(2210);await page.keyboard.press('e');await step(5,frame);await page.keyboard.press('e');
  const flashed=await captureRendered('13-final-self-destruct-flash',['blast-mushroom-background','extraction-cockpit-overlay'],
   {chapterId:'P12',cinematicId:'blast-panorama',maxElapsed:.45,proceduralIds:['self-destruct-flash']},true);
  const flash=flashed.drawnProcedurals.find(p=>p.id==='self-destruct-flash');assert.ok(flash.alpha>0&&flash.alpha<=.98);
  await page.waitForTimeout(500);const held=await snapshot(frame);
  assert.deepEqual(held.drawnProcedurals.find(p=>p.id==='self-destruct-flash'),flash);
  assert.equal(held.cinematic.elapsed,flashed.cinematic.elapsed);await resume();
  const plume=await captureRendered('14-final-plume-after-flash',['blast-mushroom-background','extraction-cockpit-overlay'],
   {chapterId:'P12',cinematicId:'blast-panorama',minElapsed:.6,absentProceduralIds:['self-destruct-flash']});
  assert.ok(plume.cinematic.elapsed>flashed.cinematic.elapsed);await noCinematic(frame);
 });
 const observed=new Set(states.flatMap(s=>s.before.drawnAssets));
 const required=scope==='all'?Object.values(requiredByScope).flat():requiredByScope[scope];
 assert.deepEqual(required.filter(id=>!observed.has(id)),[],'Every required ID needs a captured rendered frame.');
 checks.push({group:'coverage',label:'All '+required.length+' scoped IDs observed in frozen rendered frames.'});
 assert.deepEqual(errors,[]);assert.deepEqual(httpFailures,[]);
 checks.push({group:'errors',label:'No browser exception or failed image request.'});
}catch(error){
 failure=String(error.stack||error);
 if(frame){const before=await snapshot(frame).catch(()=>null);await page.screenshot({path:resolve(output,'failure.png')}).catch(()=>{});states.push({capture:'failure.png',before,failure:true});}
}finally{
 const sourcesAfter=await sourceHashes(),stable=JSON.stringify(sourcesBefore)===JSON.stringify(sourcesAfter);
 if(!stable)failure||='Source files changed during verification.';
 const report={review:'predator-1987-existing-sprite-integration-20261207D',generatedAt:new Date().toISOString(),version:build.version,scope,fullRequestedScope:scope==='all',
  htmlSha256:build.htmlSha256,totalAssetCount:build.totalAssetCount,browserVersion:browser.version(),executablePath,
  sourceHashesBefore:sourcesBefore,sourceHashesAfter:sourcesAfter,sourceStable:stable,checks,captures,states,errors,httpFailures,failure,passed:!failure,
  expectedPreviouslyUnrecordedIds:['bell206-jetranger','billy-challenge','dillon-hunt','dillon-wounded-r2','heliport-ground','hunter-trophy-skulls','night-impact-fire','poncho-wounded','waterfall-spray'],
  limitations:['Targeted desktop Chromium check with actual inputs and readonly state observations; not a full campaign playthrough.',
   'The host pause is invoked only after the required sprite IDs occur in drawnAssets; short effects and new cinematic poses are not inferred from HUD transitions.',
   'Source and rendered-frame evidence do not certify human artistic approval or exact 1:1 film fidelity.',
   'Historical screenshots remain historical; this receipt records only its own build and source hashes.']};
 await writeFile(resolve(output,'existing-sprites-report.json'),JSON.stringify(report,null,2)+'\n');
 await writeFile(resolve(output,'asset-build.source.json'),JSON.stringify(build,null,2)+'\n');
 await writeFile(resolve(output,'verification-script.source.txt'),await readFile(fileURLToPath(import.meta.url)));
 await browser.close();await new Promise(r=>server.close(r));await rm(installedRoot,{recursive:true,force:true});
 console.log(JSON.stringify({passed:!failure,scope,checks:checks.length,captures:captures.length,htmlSha256:build.htmlSha256,failure}));
}
if(failure)process.exitCode=1;
