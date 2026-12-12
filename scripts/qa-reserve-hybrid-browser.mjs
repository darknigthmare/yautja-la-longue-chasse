/** Actual reserve components, pure simulation and canonical writer in an isolated
 * legacy campaign. This does not claim to run the full production GameClient. */
import {chromium} from 'playwright-core';
import {build,stop as stopBundler} from 'esbuild';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {waitForReserveDeploymentPauseV1} from './lib/qa-reserve-deployment-browser-v1.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.resolve(process.env.RESERVE_QA_OUTPUT??path.join(root,'outputs/reserve-hunt-hybrid-v2'));
await fs.mkdir(out,{recursive:true});
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/reserve-hunt-v2.fixture.tsx'],bundle:true,write:false,
 outfile:path.join(out,'app.js'),jsx:'automatic',format:'esm',target:'es2022',minify:true,metafile:true,
 define:{'process.env.NODE_ENV':'"production"','process.env':'{}'},
 plugins:[{name:'native-next-image',setup(builder){
  builder.onResolve({filter:/^next\/image$/},()=>({path:'next/image',namespace:'qa-image'}));
  builder.onLoad({filter:/.*/,namespace:'qa-image'},()=>({contents:'export {Image as default} from '+JSON.stringify(path.join(root,'node_modules/next/dist/client/image-component'))+';',loader:'js',resolveDir:root}));
 }}]});
// The bundle is immutable now; release the compiler service before Chromium
// decodes the world's native atlases on a shared, memory-limited QA host.
await stopBundler();
const bundled=new Map(bundle.outputFiles.map(file=>['/'+path.basename(file.path),file.contents]));
const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve · Recette interface</title><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8}button,input,select{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const publicRoot=path.join(root,'public');
const assetHashes={},changedAssets=[];
const server=createServer(async(request,response)=>{
 const pathname=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
 if(pathname==='/'){response.writeHead(200,{'Content-Type':mime['.html']});response.end(html);return;}
 if(bundled.has(pathname)){response.writeHead(200,{'Content-Type':mime[path.extname(pathname)]});response.end(bundled.get(pathname));return;}
 const file=path.resolve(publicRoot,'.'+pathname);
 if(!pathname.startsWith('/game/')||!file.startsWith(publicRoot+path.sep)){response.writeHead(404);response.end();return;}
 try{const data=await fs.readFile(file),digest=createHash('sha256').update(data).digest('hex');
  if(assetHashes[pathname]&&assetHashes[pathname]!==digest)changedAssets.push(pathname);
  assetHashes[pathname]??=digest;
  response.writeHead(200,{'Content-Type':mime[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store'});response.end(data);}
 catch{response.writeHead(404);response.end('Missing native asset');}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const address=server.address();assert(address&&typeof address==='object');
// Prefer the host's available shared-memory mount. Redirecting Chromium's
// decoded surfaces into a crowded /tmp can crash the renderer with no page error.
const sharedMemory=await fs.statfs('/dev/shm').catch(()=>null);
const nativeSharedMemory=!!sharedMemory&&sharedMemory.bavail*sharedMemory.bsize>=256*1024*1024;
const browser=await chromium.launch({...(process.env.RESERVE_QA_CHROMIUM?{executablePath:process.env.RESERVE_QA_CHROMIUM}:{}),headless:true,
 ...(nativeSharedMemory?{ignoreDefaultArgs:['--disable-dev-shm-usage']}:{}),args:['--no-sandbox','--disable-gpu','--renderer-process-limit=1','--js-flags=--max-old-space-size=512']});
const sourceHashes={};
const inspectedSources=new Set(['app/game/GameClient.tsx','scripts/qa-reserve-hybrid-browser.mjs',
 'scripts/lib/qa-reserve-deployment-browser-v1.mjs',
 ...Object.keys(bundle.metafile.inputs).filter(name=>/^(?:app|tests|public)\//.test(name))]);
for(const name of [...inspectedSources].sort())
 sourceHashes[name]=createHash('sha256').update(await fs.readFile(path.join(root,name))).digest('hex');
let page=await browser.newPage({viewport:{width:1440,height:900}});
const checks=[],errors=[],missing=[],terrainMetrics=[],aerialMetrics=[],resourceSamples=[],deploymentTransitions=[];
const diagnostics=await browser.newBrowserCDPSession();
let heapPage=null,heapSession=null,resourceBusy=false;
const resourceTimer=setInterval(async()=>{
 if(resourceBusy)return;
 resourceBusy=true;
 try{
  const {processInfo}=await diagnostics.send('SystemInfo.getProcessInfo');
  const processes=await Promise.all(processInfo.map(async process=>{
   const status=await fs.readFile(`/proc/${process.id}/status`,'utf8').catch(()=>'');
   return{type:process.type,rssKiB:Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1]??0)};
  }));
  const sample={at:Date.now(),processes};
  // RSS also includes native images and DOM. Record the JavaScript heap and
  // its effective limit separately before attributing a renderer crash to V8.
  try{
   if(heapPage!==page){
    await heapSession?.detach().catch(()=>{});
    heapSession=await page.context().newCDPSession(page);heapPage=page;
    await heapSession.send('Performance.enable');
   }
   const [{metrics},{result}]=await Promise.all([
    heapSession.send('Performance.getMetrics'),
    heapSession.send('Runtime.evaluate',{expression:'performance.memory?.jsHeapSizeLimit ?? null',returnByValue:true}),
   ]);
   sample.jsHeap={usedBytes:metrics.find(metric=>metric.name==='JSHeapUsedSize')?.value??null,
    totalBytes:metrics.find(metric=>metric.name==='JSHeapTotalSize')?.value??null,limitBytes:result.value??null};
  }catch{sample.jsHeap={unavailable:true};heapPage=null;heapSession=null;}
  resourceSamples.push(sample);console.log('RESOURCE '+JSON.stringify(sample));
 }catch{/* Closing or a renderer crash must not hide the scenario's own error. */}
 finally{resourceBusy=false;}
},10000);resourceTimer.unref();
const observePage=page=>{page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.push({url:r.url(),status:r.status()});});};
observePage(page);
const check=(name,value)=>{assert.ok(value,name);checks.push(name);console.log('PASS '+name);};
// Network idle does not cover the fixture's React effect. Wait for the
// campaign and the rendered command panel to agree before inspecting either.
// Leave the expected world and checkpoint contents to the scenario assertions.
async function waitForReserveMount(phase) {
 await page.waitForFunction(expected=>{
  const view=window.__reserveQa?.view;
  const panel=document.querySelector('[data-reserve-command-v1]')?.dataset;
  return !!view?.state?.draft&&typeof window.__pilot==='function'&&view.phase===expected&&
   panel?.reserveCommandV1===expected&&panel.reserveCommandRevision===String(view.state.revision);
 },phase);
}
const field=()=>page.locator('[data-reserve-managed-field]');
const getState=()=>field().evaluate(n=>({...n.dataset}));
const pulse=async(code,ms=90)=>{await page.keyboard.down(code);await page.waitForTimeout(ms);await page.keyboard.up(code);};
const measureTerrain=async(minimum)=>{
 const metric=await page.locator('[data-reserve-terrain-viewport]').evaluate(node=>({width:innerWidth,height:innerHeight,terrainHeight:node.getBoundingClientRect().height,ratio:node.getBoundingClientRect().height/innerHeight}));
 terrainMetrics.push(metric);check(`Terrain occupies at least ${Math.round(minimum*100)} percent at ${metric.width}x${metric.height}`,metric.ratio>=minimum);
};
const measureAerialFrame=async(label)=>{
 const metric=await page.evaluate(()=>{
  const box=selector=>{const r=document.querySelector(selector)?.getBoundingClientRect();return r?{left:r.left,top:r.top,right:r.right,bottom:r.bottom}:null;};
  return{width:innerWidth,height:innerHeight,phase:document.querySelector('[data-reserve-managed-field]')?.dataset.divePhase,
   viewport:box('[data-reserve-terrain-viewport]'),hunter:box('[data-reserve-hunter] [data-hunter-rig]'),
   hud:box('[data-reserve-target]'),landing:box('[data-reserve-dive-marker] [data-footprint-mode], [data-reserve-dive-marker] ellipse')};
 });
 aerialMetrics.push({label,...metric});
 const {viewport:v,hunter:h,hud,landing:l}=metric;
 const inside=r=>r&&v&&r.left>=v.left-1&&r.right<=v.right+1&&r.top>=v.top-1&&r.bottom<=v.bottom+1;
 const overlaps=h&&hud&&Math.min(h.right,hud.right)>Math.max(h.left,hud.left)&&Math.min(h.bottom,hud.bottom)>Math.max(h.top,hud.top);
 check(label,inside(h)&&inside(l)&&!overlaps);
};
const pauseActionsFit=()=>page.locator('[aria-label="Pause de chasse"] > div:last-child button').evaluateAll(nodes=>nodes.length>0&&nodes.every(node=>{
 const box=node.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth+1&&box.top>=0&&box.bottom<=innerHeight+1&&box.height>=43.8;
}));
const deploymentCheckpoint=()=>page.evaluate(()=>{
 const active=window.__reserveQa.view.state.active;
 return{runId:active.runId,tick:active.tick,readyTick:active.deploymentV1?.readyTick,marks:window.__reserveQa.save.profile.clanMarks,
  manifest:JSON.stringify({deployment:active.deploymentV1,draft:active.draft,loadout:active.loadout,
   prey:active.prey.map(actor=>({id:actor.id,definitionId:actor.definitionId})),supports:active.supports.map(actor=>({id:actor.id,kind:actor.kind}))})};
});
async function engageDeployment(label,timeout=30000){
 // Observe the real loading pause and automatic departure without changing
 // the scene, its actors, clocks, resources or persisted campaign.
 await page.evaluate(()=>{
  window.__hybridDeploymentStart={initial:null,automatic:null};
  const observer=new MutationObserver(()=>{
   const node=document.querySelector('[data-reserve-managed-field]');if(!node)return;
   const start=window.__hybridDeploymentStart;
   if(!start.initial){
    const button=document.querySelector('[aria-label="Pause de chasse"] > div:last-child button');
    start.initial={paused:node.dataset.fieldPaused,tick:Number(node.dataset.fieldTick),
     loading:button?.textContent==='Chargement du territoire…',disabled:button?.disabled===true};
   }
   if(node.dataset.fieldPaused==='false'){
    start.automatic={paused:node.dataset.fieldPaused,tick:Number(node.dataset.fieldTick),deploymentActive:node.dataset.fieldDeploymentActive};
    observer.disconnect();
   }
  });
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true,
   attributeFilter:['data-field-paused','data-field-tick','disabled']});
 });
 await page.getByRole('button',{name:/Engager la chasse/}).click();
 await page.waitForFunction(()=>{
  const node=document.querySelector('[data-reserve-managed-field]');
  return node?.dataset.fieldPaused==='false'&&node.dataset.fieldDeploymentActive==='true';
 },null,{timeout});
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 await page.getByRole('button',{name:'Continuer le déploiement',exact:true}).waitFor({timeout});
 const start=await deploymentCheckpoint();
 const observed=await page.evaluate(()=>({startup:window.__hybridDeploymentStart,traceLength:window.__commandTrace.length,
  launchCount:window.__commandTrace.filter(entry=>entry.persisted&&entry.command.type==='launch').length,
  launch:window.__commandTrace.findLast(entry=>entry.persisted&&entry.command.type==='launch')?.command}));
 assert(observed.startup.initial?.paused==='true'&&observed.startup.initial.tick===0
  &&observed.startup.initial.loading&&observed.startup.initial.disabled,'The real departure initially waits for native resources');
 assert(observed.startup.automatic?.paused==='false'&&observed.startup.automatic.deploymentActive==='true','Native resource readiness starts the real deployment');
 assert(observed.launch?.deploymentRules==='airdrop-v1'&&Number.isInteger(start.readyTick),'The confirmed departure owns the cinematic timeline');
 const departure={label,...start,...observed};deploymentTransitions.push(departure);return departure;
}
async function resumeDeploymentToHunt(departure,{skip=false}={}){
 // The main journeys play the whole native sequence. One independent unarmed
 // sortie retains the explicit deterministic skip and its single paid receipt.
 await waitForReserveDeploymentPauseV1(page,{skip});
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.waitForFunction(({runId,readyTick})=>{
  const node=document.querySelector('[data-reserve-managed-field]');
  return node?.dataset.runId===runId&&node.dataset.fieldDeploymentActive==='false'
   &&node.dataset.fieldPhase==='hunt'&&node.dataset.fieldPaused==='false'&&Number(node.dataset.fieldTick)>=readyTick;
 },{runId:departure.runId,readyTick:departure.readyTick});
 const after=await deploymentCheckpoint();
 const receipts=await page.evaluate(from=>window.__commandTrace.slice(from)
  .filter(entry=>entry.persisted&&entry.command.type==='deployment-skip').map(entry=>entry.command),departure.traceLength);
 check(`${departure.label}: official deployment handoff preserves the paid run and manifest`,after.runId===departure.runId
  &&after.manifest===departure.manifest&&after.marks===departure.marks&&after.tick>=departure.readyTick&&receipts.length===(skip?1:0));
 departure.completed={tick:after.tick,mode:skip?'explicit-native-skip':'complete-native-airdrop',command:receipts[0]??null};
}
let down=new Set(),lastInput={};
async function apply(input={}) {
 const desired=new Set();
 if(input.move<0)desired.add('ArrowLeft');if(input.move>0)desired.add('ArrowRight');
 if(input.moveY<0)desired.add('ArrowUp');if(input.moveY>0)desired.add('ArrowDown');
 if(input.jump)desired.add('Space');if(input.interact||input.capture||input.extract)desired.add('KeyE');
 if(input.attack==='stun')desired.add('KeyJ');if(input.attack==='lethal')desired.add('KeyK');
 for(const key of down)if(!desired.has(key))await page.keyboard.up(key);
 for(const key of desired)if(!down.has(key))await page.keyboard.down(key);
 down=desired;lastInput={...input,interact:desired.has('KeyE'),jump:desired.has('Space')};
}
let sawJump=false;
async function navigate(goal,stop,timeout=60000) {
 const start=Date.now(); let lastScene=null;
 while(Date.now()-start<timeout){
  const state=await getState();
  if(stop(state)) {await apply();return state;}
  if(state.fieldPaused==='true')throw Error('Pilot unexpectedly paused: '+await page.locator('[role=alert]').allTextContents());
  if(state.fieldPhase==='incapacitated'||state.fieldPhase==='returned')throw Error('Unexpected terminal during route '+goal);
  if(lastScene&&state.fieldScene!==lastScene){await apply();await page.waitForTimeout(70);}
  lastScene=state.fieldScene;if(state.fieldMode==='side'&&Number(state.fieldZ)>30)sawJump=true;
  const input=await page.evaluate(({goal,lastInput})=>window.__pilot(goal,lastInput),{goal,lastInput});
  await apply(input);await page.waitForTimeout(32);
 }
 throw Error('Route timeout '+goal+' '+JSON.stringify(await getState()));
}
try {
 await page.goto(`http://127.0.0.1:${address.port}/?crew=1&terrain=legacy`,{waitUntil:'networkidle'});
 await waitForReserveMount('planning');
 check('Legacy map campaign retains its original Vharuun sector IDs',await page.evaluate(()=>window.__reserveQa.view.state.draft.worldId==='vharuun'));
 await page.getByRole('heading',{name:/Réserve.*Vharuun/i}).waitFor();
 check('Planning describes all three physical play modes',await page.getByText('Traque isométrique',{exact:true}).isVisible()&&await page.getByText('Forêt et corniches en 2D',{exact:true}).isVisible()&&await page.getByText('Combat en profondeur',{exact:true}).isVisible());
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(1).click();
 await page.getByRole('button',{name:'Marché des caissons →',exact:true}).click();
 await page.getByRole('button',{name:/Acquérir ·/}).first().click();
 check('Market and deployment still use the real campaign writer',await page.evaluate(()=>window.__reserveQa.view.captives.length===1&&window.__reserveQa.save.profile.clanMarks===2890));
 await page.getByRole('button',{name:'← Soute de stase'}).click();await page.getByRole('button',{name:'Ajouter à la chasse'}).click();
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(2).click();
 const buttons=page.getByRole('button',{name:'Embarquer',exact:true});
 for(let i=0;i<await buttons.count();i++)if(await buttons.nth(i).isEnabled()){await buttons.nth(i).click();break;}
 for(let i=0;i<await buttons.count();i++)if(await buttons.nth(i).isEnabled()){await buttons.nth(i).click();break;}
 check('Owned acolyte and hound join the manifest',await page.evaluate(()=>window.__reserveQa.view.state.draft.allyIds[0]==='karhek'&&window.__reserveQa.view.state.draft.houndId==='hound-qa-breche'));
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(3).click();
 await page.getByRole('button',{name:/^Armement neutralisé/}).click();
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
 await page.getByLabel('Avance accordée aux proies').selectOption('0');
 await page.getByRole('button',{name:/^Chasse sans restriction/}).click();
 check('Connected map has seven authored sectors',await page.locator('[data-reserve-map-scene]').count()===7);
 await page.setViewportSize({width:1440,height:1400});await page.locator('[data-reserve-terrain-v2]').scrollIntoViewIfNeeded();
 await page.screenshot({path:out+'/01-connected-preparation.png'});
 await page.setViewportSize({width:1440,height:900});
 const beforeLaunch=await page.evaluate(()=>({marks:window.__reserveQa.save.profile.clanMarks,cost:window.__reserveQa.view.quote.cost}));
 await page.getByRole('button',{name:'Préparer le départ →'}).click();const groupDeparture=await engageDeployment('Group hunt',25000);
 check('New sortie freezes the V2 layout and charges only once',groupDeparture.launchCount===1&&await page.evaluate(({marks,cost})=>window.__reserveQa.view.state.active.hybrid.version===2&&window.__reserveQa.save.profile.clanMarks===marks-cost,beforeLaunch));
 check('New sortie freezes tactical rules with the same manifest',await page.evaluate(launch=>window.__reserveQa.view.state.active.hybrid.tactics.version===1&&launch.encounterRules==='tactics-v1',groupDeparture.launch));
 check('New sortie freezes habitat, canopy and rescue rules in the same launch receipt',await page.evaluate(launch=>window.__reserveQa.view.state.active.hybrid.habitat.version===3&&window.__reserveQa.view.state.active.hybrid.canopy.version===1&&window.__reserveQa.view.state.active.hybrid.rescue.version===1&&launch.terrainRules==='habitat-v4'&&launch.rescueRules==='support-rescue-v1',groupDeparture.launch));
 check('Active terrain replaces the preparation masthead',await page.locator('[data-reserve-terrain-active="true"]').count()===1&&await page.getByText('LA LONGUE CHASSE / INTENDANCE',{exact:true}).count()===0);
 check('Scene starts paused until native resources are ready',groupDeparture.startup.initial.paused==='true'
  &&groupDeparture.startup.initial.loading&&groupDeparture.startup.initial.disabled&&(await getState()).fieldPaused==='true');
 const mapCheckpoint=await page.evaluate(()=>({field:JSON.stringify(window.__reserveQa.view.state.active),bytes:localStorage.getItem('reserve-qa')}));
 await page.getByRole('tab',{name:'Territoire',exact:true}).click();
 check('Tactical map names seven real sectors',await page.locator('[data-map-scene]').count()===7&&await page.locator('[data-map-cap]').count()===7);
 await page.locator('[data-map-cap="vharuun-roots"]').click();
 check('Choosing a cap leaves positions ticks and durable bytes unchanged',await page.evaluate(checkpoint=>JSON.stringify(window.__reserveQa.view.state.active)===checkpoint.field&&localStorage.getItem('reserve-qa')===checkpoint.bytes,mapCheckpoint));
 check('The selected cap describes a physical route',await page.locator('[data-reserve-tactical-map]').getAttribute('data-map-destination')==='vharuun-roots'&&await page.locator('[data-reserve-route-status]').getAttribute('data-reserve-route-status')==='route');
 check('Desktop tactical pause keeps its footer actions in the viewport',await pauseActionsFit());
 await page.getByRole('tab',{name:'Territoire',exact:true}).focus();
 await page.keyboard.press('ArrowLeft');check('Pause tabs respond to the keyboard',await page.getByRole('tab',{name:'Chasse',exact:true}).getAttribute('aria-selected')==='true');
 await page.keyboard.press('End');await page.keyboard.press('Shift+Tab');
 check('Pause focus remains inside the modal when wrapping backwards',await page.evaluate(()=>!!document.activeElement?.closest('[aria-label="Pause de chasse"]')));
 await page.screenshot({path:out+'/02a-pause-tactical-map.png'});
 await resumeDeploymentToHunt(groupDeparture);
 await page.waitForFunction(()=>Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick)>185);
 await measureTerrain(.65);
 await page.screenshot({path:out+'/02-isometric-hunt.png'});
 check('Native acolyte and hound descend into the same hunt',await page.locator('[data-support-id]').count()===2);
 const start=await getState();await pulse('ArrowUp',250);const moved=await getState();
 check('Isometric screen movement changes both ground coordinates',start.fieldX!==moved.fieldX&&start.fieldY!==moved.fieldY);
 const beforeScan=await page.evaluate(()=>window.__reserveQa.view.state.active.player.energy);
 await pulse('KeyV');await page.waitForTimeout(1100);
 check('Scan consumes energy and creates a timed trail overlay',await page.evaluate(beforeScan=>{
  const active=window.__reserveQa.view.state.active;
  return active.hybrid.scanUntil>active.tick&&active.hybrid.scanCooldownUntil>active.hybrid.scanUntil&&active.player.energy<beforeScan;
 },beforeScan));
 await pulse('KeyT');check('Squad order changes to hold',(await getState()).fieldOrder==='hold');
 await pulse('KeyT');check('Squad order changes to track',(await getState()).fieldOrder==='track');
 await pulse('KeyT');check('Squad order returns to follow',(await getState()).fieldOrder==='follow');
 await page.evaluate(()=>{for(let i=0;i<2;i++){
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT',key:'t',repeat:false,bubbles:true}));
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyT',key:'t',bubbles:true}));
 }});
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.fieldOrder==='track');
 check('Two brief order presses between physics frames are both consumed',(await getState()).fieldOrder==='track');
 await pulse('KeyT');await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.fieldOrder==='follow');
 await page.evaluate(()=>window.__setExternalPause(true));await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused==='true');
 const pausedTick=(await getState()).fieldTick;await page.waitForTimeout(250);check('Settings suspension freezes physics',pausedTick===(await getState()).fieldTick);
 await page.evaluate(()=>window.__setExternalPause(false));await page.waitForTimeout(150);check('Closing settings requires a deliberate resume',(await getState()).fieldPaused==='true');
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 const beforeBlur=await getState();
 await page.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight',key:'ArrowRight',bubbles:true}));window.dispatchEvent(new Event('blur'));});
 await page.waitForTimeout(120);
 check('Window blur freezes the field',(await getState()).fieldPaused==='true');
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight',key:'ArrowRight',repeat:false,bubbles:true})));
 await page.waitForTimeout(180);
 await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight',key:'ArrowRight',bubbles:true})));
 const afterBlur=await getState();
 check('A fresh key press works after release outside the window',beforeBlur.fieldX!==afterBlur.fieldX||beforeBlur.fieldY!==afterBlur.fieldY);
 await navigate('vharuun-roots',s=>s.fieldScene==='vharuun-roots');await page.waitForTimeout(700);
 check('Physical entrance changes from isometric to side view',(await getState()).fieldMode==='side');
 await page.screenshot({path:out+'/03-side-forest.png'});
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 const storedBefore=await page.evaluate(()=>localStorage.getItem('reserve-qa'));
 await page.evaluate(()=>window.__rejectNext=true);
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.getByRole('button',{name:'Réessayer et reprendre',exact:true}).waitFor({timeout:7000});
 check('Rejected field write freezes the input stream',(await getState()).fieldPaused==='true');
 check('Rejected field write preserves previous bytes',storedBefore===await page.evaluate(()=>localStorage.getItem('reserve-qa')));
 const failedCommand=await page.evaluate(()=>JSON.stringify(window.__commandTrace.filter(c=>!c.persisted).at(-1).command));
 await page.getByRole('button',{name:'Réessayer et reprendre',exact:true}).click();
 check('Retry replays exactly the rejected command',await page.evaluate(failedCommand=>window.__commandTrace.some(c=>c.persisted&&JSON.stringify(c.command)===failedCommand),failedCommand));
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 const checkpoint=await page.evaluate(()=>JSON.stringify(window.__reserveQa.view.state.active));
 await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).waitFor();
 await waitForReserveMount('field');
 check('Reload restores exact scene actors and elevation',checkpoint===await page.evaluate(()=>JSON.stringify(window.__reserveQa.view.state.active)));
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('tab',{name:'Territoire',exact:true}).click();
 check('Mobile tactical pause keeps its footer actions in the viewport',await pauseActionsFit());
 await page.screenshot({path:out+'/04a-pause-map-mobile390.png'});
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await page.waitForTimeout(100);
 await page.screenshot({path:out+'/04-side-mobile390.png'});
 await measureTerrain(.55);
 check('No horizontal document overflow at390',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 check('All touch controls fit390x844',await page.locator('[aria-label="Commandes tactiles de chasse"] button').evaluateAll(ns=>ns.every(n=>n.getBoundingClientRect().bottom<=innerHeight+1)));
 check('Touch controls retain44px targets',await page.locator('[aria-label="Commandes tactiles de chasse"] button').evaluateAll(ns=>ns.every(n=>n.getBoundingClientRect().height>=43.8&&n.getBoundingClientRect().width>=43.8)));
 await page.setViewportSize({width:360,height:800});await page.screenshot({path:out+'/04b-side-mobile360.png'});
 await measureTerrain(.55);
 check('All controls fit360x800 without horizontal overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&Array.from(document.querySelectorAll('[aria-label="Commandes tactiles de chasse"] button')).every(n=>n.getBoundingClientRect().bottom<=innerHeight+1)));
 await page.setViewportSize({width:1440,height:900});
 await navigate('vharuun-floodplain',s=>s.fieldScene==='vharuun-floodplain');await page.waitForTimeout(700);
 check('The lateral passage requires and executes a real jump',sawJump);
 check('The next entrance opens combat with depth',(await getState()).fieldMode==='belt');
 await page.screenshot({path:out+'/05-depth-combat.png'});
 const beltBefore=await getState();await pulse('ArrowDown',250);const beltAfter=await getState();
 check('Depth input changes lane without lateral teleport',beltBefore.fieldY!==beltAfter.fieldY&&Math.abs(Number(beltBefore.fieldX)-Number(beltAfter.fieldX))<5);
 await pulse('Digit3',100);await page.waitForTimeout(1000);
 check('Dodge spends energy and starts its cooldown',await page.evaluate(()=>window.__reserveQa.view.state.active.hybrid.dodgeCooldownUntil>0&&window.__reserveQa.view.state.active.player.energy<100));
 await navigate('vharuun-confluence',s=>s.fieldScene==='vharuun-confluence');await page.waitForTimeout(700);
 check('A quieter isometric hub follows the combat clearing',(await getState()).fieldMode==='isometric');
 await page.screenshot({path:out+'/06-isometric-hub.png'});
 await page.getByRole('button',{name:'Carte du territoire',exact:true}).click();
 await page.locator('[data-map-cap="vharuun-roots"]').click();
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.evaluate(()=>{
  window.__captureUiTrace={stun:false,capture:false,target:false};
  window.__captureUiTimer=setInterval(()=>{
   const trace=window.__captureUiTrace;
   trace.target ||= !!document.querySelector('[data-reserve-target][data-target-reason]');
   trace.stun ||= Array.from(document.querySelectorAll('[data-target-stun]')).some(node=>Number(node.dataset.targetStun)>0);
   trace.capture ||= Array.from(document.querySelectorAll('[data-capture-progress]')).some(node=>Number(node.dataset.captureProgress)>0);
  },16);
 });
 await navigate('capture',s=>Number(s.fieldCaptured)>0,90000);
 check('Keyboard stun and context interaction capture the original prey',await page.evaluate(()=>window.__reserveQa.view.state.active.prey[0].id==='stasis:1:sere-voss')&&Number((await getState()).fieldCaptured)===1);
 const captureTrace=await page.evaluate(()=>{clearInterval(window.__captureUiTimer);return window.__captureUiTrace;});
 check('Contact HUD shows real target resistance and caisson progress',captureTrace.target&&captureTrace.stun&&captureTrace.capture);
 await page.getByRole('button',{name:'Carte du territoire',exact:true}).click();
 check('Resolving the manifest replaces the stale cap with the ship return',await page.locator('[data-reserve-tactical-map]').getAttribute('data-map-destination')==='vharuun-landing');
 await page.screenshot({path:out+'/06b-return-route.png'});
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await navigate('return',s=>s.fieldPhase==='extraction'||s.fieldPhase==='returned',90000);
 await page.waitForFunction(()=>document.querySelector('[data-reserve-command-v1]')?.dataset.reserveCommandV1==='debrief',{},{timeout:20000});
 check('Physical return settles the same captive once',await page.evaluate(()=>window.__reserveQa.view.state.history.length===1&&window.__reserveQa.view.state.captives[0].status==='stasis'&&window.__reserveQa.view.state.captives[0].recaptures===1));
 check('Surviving companions physically return before settlement',await page.evaluate(()=>window.__reserveQa.view.state.active.supports.every(s=>s.status==='extracted')));
 await page.getByRole('region',{name:'Bilan individuel de la chasse'}).scrollIntoViewIfNeeded();await page.screenshot({path:out+'/07-hybrid-debrief.png'});
 await page.getByRole('button',{name:'Archiver et préparer la prochaine chasse'}).click();check('Archive releases the sortie for the next preparation',await page.evaluate(()=>window.__reserveQa.view.phase==='planning'&&window.__reserveQa.view.state.active===null));
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(2).click();
 // The first sortie may have wounded a companion on a physical hazard. Prepare
 // the second challenge in solo through the real manifest instead of healing it.
 while(await page.getByRole('button',{name:'Retirer',exact:true}).count())await page.getByRole('button',{name:'Retirer',exact:true}).first().click();
 check('Next sortie can leave the returned group aboard',await page.evaluate(()=>window.__reserveQa.view.state.draft.allyIds.length===0&&window.__reserveQa.view.state.draft.houndId===null));
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(3).click();
 await page.getByRole('button',{name:/^Mains nues/}).click();await page.getByRole('button',{name:'Préparer le départ →'}).click();
 const unarmedDeparture=await engageDeployment('Unarmed hunt');await resumeDeploymentToHunt(unarmedDeparture,{skip:true});
 check('Unarmed hybrid hunt strips armor biomask gauntlet and weapons',await page.evaluate(()=>{
  const rig=document.querySelector('[data-reserve-hunter] [data-hunter-rig]');
  return rig?.getAttribute('data-armor-equipped')==='none'&&rig?.getAttribute('data-gauntlet-equipped')==='none'&&rig?.getAttribute('data-mask')==='off'&&!rig?.querySelector('[data-rig-slot^="armor"],[data-rig-slot^="gauntlet"],[data-rig-slot^="mask"],[data-rig-slot^="weapon"],[data-rig-slot^="caster"],[data-rig-slot^="blade"]');
 }));
 await page.waitForTimeout(1350);
 await page.getByRole('button',{name:'Retour',exact:true}).click();await page.waitForFunction(()=>window.__fieldExit===true);
 check('Header return flushes remaining hybrid inputs before exiting',await page.evaluate(()=>window.__reserveQa.view.state.active.tick===Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick)&&document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused==='true'));
 // A fresh campaign exercises an armed encounter through the same market,
 // preparation and physical controls. No simulation position is injected.
 await apply();await page.close();
 page=await browser.newPage({viewport:{width:1440,height:900}});observePage(page);
 await page.goto(`http://127.0.0.1:${address.port}/`,{waitUntil:'networkidle'});
 await waitForReserveMount('planning');
 check('Fresh encounter uses the current expanded terrain',await page.evaluate(()=>window.__reserveQa.view.state.draft.worldId==='vharuun-expanse-v3'));
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(1).click();
 await page.getByRole('button',{name:'Marché des caissons →',exact:true}).click();
 const armedOfferName=await page.evaluate(()=>window.__reserveQa.view.offers.find(offer=>offer.definitionId==='sere-voss')?.name);
 assert(armedOfferName,'The independent market offers the expected human captive');
 await page.locator('article').filter({has:page.getByRole('heading',{name:armedOfferName,exact:true})}).getByRole('button',{name:/Acquérir ·/}).click();
 await page.getByRole('button',{name:'← Soute de stase'}).click();await page.getByRole('button',{name:'Ajouter à la chasse'}).click();
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
 await page.getByLabel('Avance accordée aux proies').selectOption('0');
 await page.getByRole('button',{name:'Préparer le départ →'}).click();const armedDeparture=await engageDeployment('Armed encounter');
 check('Independent encounter keeps the human original armament',await page.evaluate(()=>window.__reserveQa.view.state.active.draft.preyArmament==='original'&&window.__reserveQa.view.state.active.supports.length===0));
 await page.evaluate(()=>{
  window.__encounterUiTrace={windups:[],impacts:[],intents:[],target:false};
  window.__encounterUiTimer=setInterval(()=>{
   const trace=window.__encounterUiTrace;
   for(const node of document.querySelectorAll('[data-enemy-telegraph]'))if(!trace.windups.includes(node.dataset.enemyTelegraph))trace.windups.push(node.dataset.enemyTelegraph);
   for(const node of document.querySelectorAll('[data-enemy-intent]'))if(!trace.intents.includes(node.dataset.enemyIntent))trace.intents.push(node.dataset.enemyIntent);
   for(const node of document.querySelectorAll('[data-enemy-impact]'))if(!trace.impacts.includes(node.dataset.enemyImpact))trace.impacts.push(node.dataset.enemyImpact);
   trace.target ||= !!document.querySelector('[data-reserve-target][data-target-reason]');
  },16);
 });
 await resumeDeploymentToHunt(armedDeparture);
 await page.waitForFunction(()=>Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick)>185);
 const encounterStarted=Date.now();let observedWindup=false;
 while(Date.now()-encounterStarted<60000){
  const state=await getState();
  if(state.fieldPaused==='true'||state.fieldPhase==='incapacitated')throw Error('Armed encounter interrupted '+JSON.stringify(state));
  if(await page.locator('[data-enemy-telegraph]').count()){observedWindup=true;await apply();break;}
  await apply(await page.evaluate(previous=>window.__pilot('approach',previous),lastInput));await page.waitForTimeout(20);
 }
 check('An armed human announces a real attack on the terrain',observedWindup);
 await page.screenshot({path:out+'/08-armed-encounter-telegraph.png'});
 await pulse('ArrowDown',650);await pulse('Digit3',100);await page.waitForTimeout(1700);
 const encounterTrace=await page.evaluate(()=>{clearInterval(window.__encounterUiTimer);return window.__encounterUiTrace;});
 check('Enemy intent targeting and impact render through the same encounter',encounterTrace.windups.includes('burst')&&encounterTrace.intents.includes('windup')&&encounterTrace.intents.includes('recover')&&encounterTrace.impacts.includes('burst')&&encounterTrace.target);
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 const encounterCheckpoint=await page.evaluate(()=>JSON.stringify(window.__reserveQa.view.state.active));
 await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).waitFor();
 await waitForReserveMount('field');
 check('Encounter memory and attack feedback survive an exact reload',encounterCheckpoint===await page.evaluate(()=>JSON.stringify(window.__reserveQa.view.state.active)));
 // Independent canopy campaign keeps the intended captive in the far sector,
 // so a nearby stunned captive cannot take priority over the shared E action.
 await apply();await page.close();
 page=await browser.newPage({viewport:{width:1440,height:900}});observePage(page);
 await page.goto(`http://127.0.0.1:${address.port}/?terrain=legacy`,{waitUntil:'networkidle'});
 await waitForReserveMount('planning');
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(1).click();
 await page.getByRole('button',{name:'Marché des caissons →',exact:true}).click();
 await page.getByRole('button',{name:/Acquérir ·/}).first().click();
 await page.getByRole('button',{name:'← Soute de stase'}).click();await page.getByRole('button',{name:'Ajouter à la chasse'}).click();
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(3).click();
 await page.getByRole('button',{name:/^Armement neutralisé/}).click();
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
 await page.getByLabel('Secteur de largage des proies').selectOption('far');
 await page.getByLabel('Avance accordée aux proies').selectOption('0');
 await page.getByRole('button',{name:/^Chasse sans restriction/}).click();
 await page.getByRole('button',{name:'Préparer le départ →'}).click();const canopyDeparture=await engageDeployment('Canopy traversal');
 await resumeDeploymentToHunt(canopyDeparture);
 await page.waitForFunction(()=>Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick)>185);
 await navigate('vharuun-floodplain',s=>s.fieldScene==='vharuun-floodplain');await page.waitForTimeout(700);
 // The canopy is reached through normal ground inputs. Pauses and reloads use
 // the component's real controls and writer; no actor coordinates are injected.
 check('Belt habitat renders six climbable trees and cover at three depths',await page.locator('[data-reserve-tree]').count()===6
  &&await page.locator('[data-reserve-cover][data-habitat-plane="back"]').count()>0
  &&await page.locator('[data-reserve-cover][data-habitat-plane="middle"]').count()>0
  &&await page.locator('[data-reserve-cover][data-habitat-plane="front"]').count()>0);
 await navigate({x:345,y:115},s=>Math.hypot(Number(s.fieldX)-345,Number(s.fieldY)-115)<18);
 await page.waitForTimeout(1400);
 check('Standing in the far reed island gives real optical shelter',(await getState()).fieldCoverReason==='hidden');
 check('Tree access has a contextual climb command',await page.locator('[data-context-action="climb"]').count()===1&&await page.getByRole('button',{name:'Grimper',exact:true}).isEnabled());
 await page.screenshot({path:out+'/09-ground-shelter.png'});
 await pulse('KeyE',50);
 await page.waitForFunction(()=>{const n=document.querySelector('[data-reserve-managed-field]');return n?.dataset.canopyMode==='climb'&&Number(n.dataset.fieldZ)>10;});
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 const climbingState=await getState();
 check('The climb gains height over time while keeping its ground plane',climbingState.canopyMode==='climb'&&Number(climbingState.fieldZ)>0&&Number(climbingState.fieldZ)<132&&Math.abs(Number(climbingState.fieldY)-115)<18);
 const canopyCheckpoint=await page.evaluate(()=>JSON.stringify(window.__reserveQa.view.state.active));
 await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).waitFor();
 await waitForReserveMount('field');
 check('Reload preserves the exact in-progress tree climb',canopyCheckpoint===await page.evaluate(()=>JSON.stringify(window.__reserveQa.view.state.active))&&(await getState()).canopyMode==='climb');
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.canopyMode==='perch');
 await page.waitForTimeout(1000);
 check('Canopy foliage gives shelter at the actual branch height',(await getState()).fieldCoverReason==='hidden'&&Number((await getState()).fieldZ)===132);
 check('The branch displays its physically linked leap target',await page.locator('[data-canopy-link-target]').count()===1);
 await page.screenshot({path:out+'/10-canopy-far-plane.png'});
 await apply({move:1,jump:true});
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.canopyMode==='leap');
 await apply();
 const leapState=await getState();
 check('A linked leap interpolates position instead of teleporting',Number(leapState.fieldX)>=345&&Number(leapState.fieldX)<665&&Math.abs(Number(leapState.fieldY)-115)<1);
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 await page.screenshot({path:out+'/11-canopy-leap.png'});
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.waitForFunction(()=>{const n=document.querySelector('[data-reserve-managed-field]');return n?.dataset.canopyMode==='perch'&&n.dataset.canopyPerch==='vharuun-floodplain:back-middle:perch';});
 check('The second branch retains independent depth and elevation',Number((await getState()).fieldZ)===164&&Math.abs(Number((await getState()).fieldY)-115)<1);
 await pulse('KeyE',60);await page.waitForFunction(()=>{const n=document.querySelector('[data-reserve-managed-field]');return n?.dataset.canopyMode==='ground'&&Number(n.dataset.fieldZ)===0;});
 await navigate({x:785,y:510},s=>Math.hypot(Number(s.fieldX)-785,Number(s.fieldY)-510)<18);
 await pulse('KeyE',60);await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.canopyMode==='perch');
 check('The near-plane tree is reached through the actual ground depth',Number((await getState()).fieldY)===510&&Number((await getState()).fieldZ)===126);
 await page.screenshot({path:out+'/12-canopy-near-plane.png'});
 await page.setViewportSize({width:390,height:844});
 check('Canopy mobile controls remain44px and inside the viewport',await page.locator('[aria-label="Commandes tactiles de chasse"] button').evaluateAll(ns=>ns.every(n=>{
  const b=n.getBoundingClientRect();return b.height>=43.8&&b.width>=43.8&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth+1;
 }))&&await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:out+'/13-canopy-mobile390.png'});
 await page.getByRole('button',{name:'Descendre',exact:true}).click();
 await page.waitForFunction(()=>{const n=document.querySelector('[data-reserve-managed-field]');return n?.dataset.canopyMode==='ground'&&Number(n.dataset.fieldZ)===0;});
 check('The touch descent returns to the matching tree foot',Math.abs(Number((await getState()).fieldX)-785)<1&&Number((await getState()).fieldY)===510);
 // Keep pointer taps short: holding them for a physics frame would conceal a
 // lost-input bug. Exercise ascent and directional leap through the real
 // controls, then activate the focused descent button with the keyboard.
 await page.getByRole('button',{name:'Grimper',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.canopyMode==='perch');
 check('A brief pointer tap climbs the same tree without holding interact',Number((await getState()).fieldY)===510&&Number((await getState()).fieldZ)===126);
 await page.keyboard.down('ArrowRight');
 await page.getByRole('button',{name:'Bondir',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.canopyMode==='leap');
 await page.keyboard.up('ArrowRight');
 await page.waitForFunction(()=>{const n=document.querySelector('[data-reserve-managed-field]');return n?.dataset.canopyMode==='perch'&&n.dataset.canopyPerch==='vharuun-floodplain:front-middle:perch';});
 check('A brief pointer leap reaches the linked front-plane branch',Number((await getState()).fieldY)===510&&Number((await getState()).fieldZ)===158);
 await page.getByRole('button',{name:'Descendre',exact:true}).focus();
 await page.keyboard.press('Enter');
 await page.waitForFunction(()=>{const n=document.querySelector('[data-reserve-managed-field]');return n?.dataset.canopyMode==='ground'&&Number(n.dataset.fieldZ)===0;});
 check('Keyboard activation of the focused descent button returns to ground',Math.abs(Number((await getState()).fieldX)-1085)<1&&Number((await getState()).fieldY)===510);
 // A zero-detail click represents the button activation path used without a
 // pointer sequence. This checks that path, not a physical screen reader.
 await page.getByRole('button',{name:'Grimper',exact:true}).dispatchEvent('click',{detail:0});
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.canopyMode==='perch');
 await page.getByRole('button',{name:'Descendre',exact:true}).dispatchEvent('click',{detail:0});
 await page.waitForFunction(()=>{const n=document.querySelector('[data-reserve-managed-field]');return n?.dataset.canopyMode==='ground'&&Number(n.dataset.fieldZ)===0;});
 check('Button activation without a pointer sequence climbs and descends once',Math.abs(Number((await getState()).fieldX)-1085)<1&&Number((await getState()).fieldY)===510);
 await page.screenshot({path:out+'/14-canopy-mobile-return.png'});
 await page.setViewportSize({width:1440,height:900});
 // A fourth campaign owns its netgun before the first save. Everything after
 // that initial fixture uses the market, preparation and real physical inputs.
 await apply();await page.close();
 page=await browser.newPage({viewport:{width:1440,height:900}});observePage(page);
 await page.goto(`http://127.0.0.1:${address.port}/?canopy=1&terrain=legacy`,{waitUntil:'networkidle'});
 await waitForReserveMount('planning');
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(1).click();
 await page.getByRole('button',{name:'Marché des caissons →',exact:true}).click();
 const canopyOfferName=await page.evaluate(()=>window.__reserveQa.view.offers.find(offer=>offer.definitionId==='ghost-amber')?.name);
 assert(canopyOfferName,'The independent market offers the expected alien captive');
 await page.locator('article').filter({has:page.getByRole('heading',{name:canopyOfferName,exact:true})}).getByRole('button',{name:/Acquérir ·/}).click();
 await page.getByRole('button',{name:'← Soute de stase'}).click();await page.getByRole('button',{name:'Ajouter à la chasse'}).click();
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
 await page.getByLabel('Secteur de largage des proies').selectOption('far');
 await page.getByLabel('Avance accordée aux proies').selectOption('0');
 await page.getByRole('button',{name:/^Chasse sans restriction/}).click();
 await page.getByRole('button',{name:'Préparer le départ →'}).click();const aerialDeparture=await engageDeployment('Aerial encounter');
 const diveCaptiveId=await page.evaluate(()=>window.__reserveQa.view.state.active.prey[0].id);
 check('The aerial encounter freezes the owned netgun and the actual purchased alien',await page.evaluate(()=>window.__reserveQa.view.state.active.loadout.gearIds.includes('netgun')
  &&window.__reserveQa.view.state.active.prey[0].definitionId==='ghost-amber'&&window.__reserveQa.view.state.active.supports.length===0));
 await resumeDeploymentToHunt(aerialDeparture);
 await page.waitForFunction(()=>Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick)>185);
 await navigate('vharuun-ring',s=>s.fieldScene==='vharuun-ring');await page.waitForTimeout(700);
 await navigate({x:1505,y:600},s=>Math.hypot(Number(s.fieldX)-1505,Number(s.fieldY)-600)<18);
 await page.getByRole('button',{name:'Grimper',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.canopyMode==='perch');
 // An ordinary attack exposes the hunter and gives the beast a perceived
 // position to investigate. The recipe never writes its destination or timer.
 await pulse('KeyJ',50);
 await page.waitForFunction(()=>{
  const active=window.__reserveQa.view.state.active, prey=active.prey[0],node=document.querySelector('[data-reserve-managed-field]');
  return Math.hypot(prey.x-Number(node?.dataset.fieldX),prey.y-Number(node?.dataset.fieldY))<100;
 },null,{timeout:25000});
 await page.evaluate(()=>{
  window.__diveUiTrace={verticalNet:false,phases:[],impacts:[],lockedPoints:[]};
  window.__diveUiTimer=setInterval(()=>{
   const trace=window.__diveUiTrace,node=document.querySelector('[data-reserve-managed-field]');
   const active=window.__reserveQa.view.state.active,prey=active.prey[0];
   if(document.querySelector('[data-reserve-projectile="net"]')&&Number(node?.dataset.fieldZ)>100
     &&Math.hypot(prey.x-Number(node?.dataset.fieldX),prey.y-Number(node?.dataset.fieldY))<105)trace.verticalNet=true;
   const phase=node?.dataset.divePhase;if(phase&&!trace.phases.includes(phase))trace.phases.push(phase);
   for(const impact of document.querySelectorAll('[data-reserve-dive-impact]')){
    const outcome=impact.dataset.reserveDiveImpact+':'+impact.dataset.diveHit;if(!trace.impacts.includes(outcome))trace.impacts.push(outcome);
   }
   const marker=document.querySelector('[data-reserve-dive-marker][data-dive-locked="true"]');
   if(marker){const point=[marker.dataset.divePointX,marker.dataset.divePointY,marker.dataset.divePointZ].join(',');if(!trace.lockedPoints.includes(point))trace.lockedPoints.push(point);}
  },16);
 });
 await pulse('ArrowLeft',65);await apply({attack:'stun'});
 await page.waitForFunction(()=>window.__reserveQa.view.state.active.prey[0].status==='stunned');await apply();
 check('A nearly vertical net uses its real projectile instead of a melee arc',await page.evaluate(()=>window.__diveUiTrace.verticalNet));
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.diveReady==='true');
 await page.locator('[data-reserve-dive="stun"]').focus();
 await page.locator('[data-reserve-dive-marker][data-dive-point-z="0"]').waitFor();
 check('The branch offers two explicit aerial actions and a grounded landing marker',await page.locator('[data-reserve-dive="stun"]').isEnabled()
  &&await page.locator('[data-reserve-dive="lethal"]').isEnabled()&&await page.locator('[data-reserve-dive-marker][data-dive-point-z="0"]').count()===1);
 await page.screenshot({path:out+'/15-dive-preview.png'});
 await page.setViewportSize({width:390,height:844});
 check('Aerial touch buttons remain44px without horizontal overflow',await page.locator('[data-reserve-dive]').evaluateAll(nodes=>nodes.length===2&&nodes.every(node=>{
  const b=node.getBoundingClientRect();return b.width>=43.8&&b.height>=43.8&&b.left>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
 }))&&await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator('[data-reserve-dive="stun"]').click();
 await page.waitForFunction(()=>{const n=document.querySelector('[data-reserve-managed-field]');return n?.dataset.divePhase==='dive'&&Number(n.dataset.fieldZ)<140;});
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 const divingState=await getState(),diveCheckpoint=await page.evaluate(()=>({field:JSON.stringify(window.__reserveQa.view.state.active),
  marks:window.__reserveQa.save.profile.clanMarks,energy:window.__reserveQa.view.state.active.player.energy,point:window.__reserveQa.view.state.active.hybrid.canopy.dive.landing}));
 check('A brief touch commits a moving aerial strike with a locked landing point',divingState.divePhase==='dive'&&Number(divingState.fieldZ)>0&&Number(divingState.fieldZ)<144);
 await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).waitFor();
 await waitForReserveMount('field');
 check('Reload in flight preserves the exact action energy and paid balance',await page.evaluate(expected=>JSON.stringify(window.__reserveQa.view.state.active)===expected.field
  &&window.__reserveQa.view.state.active.player.energy===expected.energy&&window.__reserveQa.save.profile.clanMarks===expected.marks,diveCheckpoint));
 check('The restored overlay keeps the committed point instead of retargeting',await page.locator('[data-reserve-dive-marker]').evaluate((node,point)=>node.dataset.diveLocked==='true'
  &&Number(node.dataset.divePointX)===point.x&&Number(node.dataset.divePointY)===point.y,diveCheckpoint.point));
 await measureAerialFrame('Mobile flight keeps the full hunter and landing clear of the target HUD');
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.screenshot({path:out+'/16-dive-flight-mobile.png'});
 await page.locator('[data-reserve-dive-impact="stun"][data-dive-hit="true"]').waitFor();
 await page.screenshot({path:out+'/17-dive-impact-mobile.png'});
 check('A successful aerial neutralization has its own recovery and does not capture automatically',(await getState()).divePhase==='recover'
  &&Number((await getState()).fieldCaptured)===0&&await page.evaluate(()=>window.__reserveQa.view.state.captives[0].status==='deployed'));
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.divePhase==='idle');
 // The neighbouring tree is reached on foot, outside capture priority. Its
 // different perch supplies a second real trajectory for the keyboard attack.
 await page.setViewportSize({width:1440,height:900});
 await navigate({x:1215,y:600},s=>Math.hypot(Number(s.fieldX)-1215,Number(s.fieldY)-600)<18);
 await page.getByRole('button',{name:'Grimper',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.canopyMode==='perch');
 await pulse('ArrowRight',65);await pulse('KeyJ',70);
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.diveReady==='true');
 await page.keyboard.down('ArrowDown');await pulse('KeyK',65);await page.keyboard.up('ArrowDown');
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.divePhase==='dive');
 await measureAerialFrame('Desktop flight keeps the full hunter and landing clear of the target HUD');
 await page.screenshot({path:out+'/18-dive-keyboard-flight.png'});
 await page.locator('[data-reserve-dive-impact="lethal"][data-dive-hit="true"]').waitFor();
 check('Down plus attack commits the lethal dive through the real keyboard bindings',(await getState()).divePhase==='recover'
  &&await page.evaluate(()=>window.__reserveQa.view.state.active.prey[0].hp>0));
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.divePhase==='idle');
 await navigate('capture',s=>Number(s.fieldCaptured)===1,15000);
 await page.waitForFunction(()=>window.__reserveQa.view.state.active.prey[0].status==='captured');
 check('Capture remains a separate physical action on the same alien identity',await page.evaluate(id=>window.__reserveQa.view.state.active.prey[0].id===id
  &&window.__reserveQa.view.state.active.prey[0].status==='captured',diveCaptiveId));
 await navigate('return',s=>s.fieldPhase==='extraction'||s.fieldPhase==='returned',90000);
 await page.waitForFunction(()=>window.__reserveQa.view.state.active.phase==='returned');
 check('Aerial hunt returns the original captive to stasis exactly once',await page.evaluate(id=>window.__reserveQa.view.state.captives[0].id===id
  &&window.__reserveQa.view.state.captives[0].status==='stasis'&&window.__reserveQa.view.state.captives[0].recaptures===1
  &&window.__reserveQa.view.state.history.length===1,diveCaptiveId));
 check('No browser exceptions',errors.length===0);check('Every requested native asset is available',missing.length===0);
 check('Requested native assets retain the same bytes throughout the journey',changedAssets.length===0);
 await fs.writeFile(out+'/report.json',JSON.stringify({scope:'Isolated real reserve UI, simulation, writer, localStorage and parser; keyboard/pointer, software rendering, no physical gamepad or full production route.',viewports:[[1440,900],[1440,1400],[390,844],[360,800]],sourceHashes,assetHashes,changedAssets,terrainMetrics,aerialMetrics,deploymentTransitions,resourceSamples,checks,errors,missing},null,2));
 console.log(JSON.stringify({passed:checks.length,errors,missing}));
} catch(error){
 await apply().catch(()=>{});
 const checkpointActors=await page.evaluate(()=>{
  const active=window.__reserveQa?.view.state.active;
  return active?{tick:active.tick,prey:active.prey.map(prey=>({id:prey.id,x:prey.x,y:prey.y,status:prey.status,scene:active.hybrid?.actors[prey.id]?.sceneId,z:active.hybrid?.actors[prey.id]?.z}))}:null;
 }).catch(()=>null);
 // A failed planning mount has no field. Read the DOM without waiting for one.
 const failedState=await field().evaluateAll(nodes=>nodes[0]?{...nodes[0].dataset}:null).catch(()=>null);
 await fs.writeFile(out+'/failure.json',JSON.stringify({error:error.message,checks,errors,missing,sourceHashes,assetHashes,changedAssets,resourceSamples,aerialMetrics,deploymentTransitions,state:failedState,checkpointActors},null,2));
 await page.screenshot({path:out+'/failure.png'}).catch(()=>{});console.error(error);process.exitCode=1;
}
finally{clearInterval(resourceTimer);await browser.close();await new Promise(resolve=>server.close(resolve));}
