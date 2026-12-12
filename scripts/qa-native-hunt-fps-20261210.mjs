/** Real Amengi/ClanWar component hosts and native hunt controls. No gameplay setter. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url)),execute=promisify(execFile),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const host=process.env.NATIVE_FPS_CONTEXT??'campaign';assert.ok(['campaign','clan'].includes(host));
const preflight=process.argv.includes('--preflight');
const out=path.resolve(root,process.env.NATIVE_FPS_OUTPUT??`production/fps-20261210/native-${host}-${preflight?'preflight':'final'}`);
const entry=host==='campaign'?'tests/browser/amengi-campaign-v1.fixture.tsx':'tests/browser/clan-war-hero-v116.fixture.tsx';
const inputs={},assets={},assetErrors=[];await fs.mkdir(out,{recursive:true});
const imageAdapter='import React from "react";export default function Image({src,alt,width,height,loading,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,loading,style,className});}';
const bundled=await build({absWorkingDir:root,entryPoints:[entry],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outfile:'native-fps.js',loader:{'.module.css':'local-css'},external:['/game/*','/sprites/*','/audio/*','/fonts/*'],
  define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent',plugins:[{name:'native-host-source',setup(builder){
    builder.onResolve({filter:/^next\/image$/},()=>({path:'native-img-adapter',namespace:'qa-image'}));
    builder.onLoad({filter:/.*/,namespace:'qa-image'},()=>({contents:imageAdapter,loader:'js',resolveDir:root}));
    builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/,namespace:'file'},async args=>{const bytes=await fs.readFile(args.path);inputs[path.relative(root,args.path)]=sha(bytes);return{contents:bytes,resolveDir:path.dirname(args.path),loader:args.path.endsWith('.module.css')?'local-css':args.path.endsWith('.mjs')?'js':path.extname(args.path).slice(1)};});
  }}]});
const outputs=new Map(bundled.outputFiles.map(file=>['/'+path.basename(file.path),file.contents]));
for(const file of ['scripts/qa-native-hunt-fps-20261210.mjs','scripts/qa-fps-materialize-native-20261210.mjs','package.json','package-lock.json'])inputs[file]=sha(await fs.readFile(path.join(root,file)));
const report={schema:1,startedAt:new Date().toISOString(),host,phase:preflight?'exploratory-preflight':'targeted-ui',status:'RUNNING',sourceCommit:(await execute('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'})).stdout.trim(),entry,
  scope:host==='campaign'?'Actual AmengiCampaignV1 + HuntCanvas + serializer, existing explicitly synthetic owner fixture. Query memory is absent; no seeded success report is executed. Not the full GameClient.':'Actual ClanWarOperationsV115 + HuntCanvas + fenced IDB/native checkpoint, existing explicitly synthetic read-only campaign fixture. Not a full GameClient or multiplayer service.',
  sourceSha256:inputs,bundles:Object.fromEntries([...outputs].map(([file,bytes])=>[file,sha(bytes)])),nextImageAdapterSha256:sha(imageAdapter),checks:[],captures:[],errors:[],httpErrors:[]};
if(process.argv.includes('--bundle-only')){report.status='BUNDLE_ONLY_NO_BROWSER';await fs.writeFile(path.join(out,'native-fps.json'),JSON.stringify(report,null,2)+'\n');console.log('Native host bundle ready; no browser launched.');process.exit(0);}

const pending=new Map();let queue=Promise.resolve();
async function bytesFor(url){
  assert.ok(/^\/(game|audio|sprites|fonts)\/[a-zA-Z0-9._/-]+$/.test(url)&&!url.split('/').some(part=>part==='.'||part==='..'));
  if(!pending.has(url))pending.set(url,(async()=>{const file='public'+url;let bytes;
    try{bytes=await fs.readFile(path.join(root,file));}catch(error){if(error.code!=='ENOENT')throw error;queue=queue.catch(()=>{}).then(()=>execute(process.execPath,['scripts/qa-fps-materialize-native-20261210.mjs',file],{cwd:root,maxBuffer:1024*1024}));await queue;bytes=await fs.readFile(path.join(root,file));}
    assets[file]={sha256:sha(bytes),bytes:bytes.length};return bytes;
  })());return pending.get(url);
}
const mime={'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;
  try{
    if(outputs.has(pathname)){res.writeHead(200,{'content-type':mime[path.extname(pathname)],'cache-control':'no-store'});res.end(outputs.get(pathname));return;}
    if(pathname==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/native-fps.css"><div id="root"></div><script type="module" src="/native-fps.js"></script>');return;}
    const bytes=await bytesFor(decodeURIComponent(pathname));res.writeHead(200,{'content-type':mime[path.extname(pathname)]??'application/octet-stream','cache-control':'no-store'});res.end(bytes);
  }catch(error){assetErrors.push({path:pathname,error:String(error)});res.writeHead(404);res.end('Missing verified native resource');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
const warKey='yautja.clan-war.v115.operations.fenced.v2';let browser,page;
const hunt=()=>page.locator('.hunt-screen'),paused=()=>page.getByRole('dialog',{name:'Chasse en pause · Carte et sac',exact:true});
const live=()=>page.evaluate(()=>{const node=document.querySelector('.hunt-screen'),canvas=node?.querySelector('canvas.hunt-canvas'),g=canvas?.__huntQaState;if(!g)throw Error('Native readonly QA state not ready');const p=g.player;return{mode:node.getAttribute('data-hunt-first-person-v1'),paused:g.paused,elapsed:g.elapsed,nextProjectileId:g.nextProjectileId,projectileCount:g.projectiles.length,phase:g.phase,melee:structuredClone(p.melee),player:{x:p.x,y:p.y,facing:p.facing,grounded:p.grounded,health:p.health,energy:p.energy,stamina:p.stamina,weaponAmmo:[...p.weaponAmmo],maskOn:p.maskOn,visionMode:p.visionMode,bladeExtension:p.bladeExtension}};});
const pass=(name,evidence={})=>{report.checks.push({name,status:'PASS',...evidence});console.log('PASS '+name);};
async function photo(name){
  await page.waitForLoadState('networkidle');await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await hunt().evaluate(node=>node.scrollIntoView({block:'start'}));const framing=await hunt().locator('canvas.hunt-canvas').evaluate(canvas=>{const r=canvas.getBoundingClientRect();return{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height,backingWidth:canvas.width,backingHeight:canvas.height,viewportWidth:innerWidth,viewportHeight:innerHeight};});
  const snapshot=await live();if(snapshot.mode!=='classic'){const aspectError=Math.abs((framing.backingWidth/framing.backingHeight)/(framing.width/framing.height)-1);assert.ok(aspectError<.01,'FPS backing store and CSS rectangle must share their aspect ratio');framing.relativeAspectError=aspectError;}
  if(host==='campaign'&&snapshot.mode!=='classic'){assert.ok(framing.top>=-.5&&framing.bottom<=framing.viewportHeight+.5,'Portrait FPS canvas must fit the actual viewport after normal scroll-to-start');assert.ok(framing.left>=-.5&&framing.right<=framing.viewportWidth+.5);}
  const viewport=await page.screenshot(),component=await hunt().screenshot();await fs.writeFile(path.join(out,name+'-component.png'),component);await fs.writeFile(path.join(out,name+'-viewport.png'),viewport);
  report.captures.push({file:name+'-component.png',sha256:sha(component),viewportFile:name+'-viewport.png',viewportSha256:sha(viewport),framing,state:snapshot,scope:'Actual Canvas2D native passage perspective, not Isles WebGL. Component crop may exceed the viewport; the separate viewport image and bounds record actual framing after normal scrolling. Consecutive frames, not a single synchronized frame.'});
}
async function actualBlades(){
  await page.evaluate(()=>{
    const canvas=document.querySelector('canvas.hunt-canvas'),start=canvas.__huntQaState.player.melee.actionSequence,began=performance.now();
    window.__nativeBladeCapture=new Promise(resolve=>{const poll=()=>{const g=canvas.__huntQaState,m=g.player.melee;
      if(m.actionSequence>start&&m.phase==='active'&&m.profile?.weaponId==='wristblades'){resolve({png:canvas.toDataURL('image/png'),elapsed:g.elapsed,melee:structuredClone(m),bladeExtension:g.player.bladeExtension,startSequence:start});return;}
      if(performance.now()-began>6000){resolve({notCaptured:true,elapsed:g.elapsed,melee:structuredClone(m),startSequence:start});return;}requestAnimationFrame(poll);};requestAnimationFrame(poll);});
  });
  await hunt().getByRole('button',{name:/^Lames, raccourci/}).click();const capture=await page.evaluate(()=>window.__nativeBladeCapture);
  if(capture.notCaptured){assert.ok(capture.melee.actionSequence>capture.startSequence,'The real Lames button must produce a native melee action');report.checks.push({name:'real native Lames action sample',status:'NOT_CAPTURED',scope:'Action sequence advanced, but no artistic active-frame acceptance is claimed.',evidence:capture});return;}
  const raw=Buffer.from(capture.png.split(',')[1],'base64');await fs.writeFile(path.join(out,'blades-active-canvas.png'),raw);
  const beforeViewport=await live(),viewport=await page.screenshot(),afterViewport=await live();await fs.writeFile(path.join(out,'blades-later-viewport.png'),viewport);
  const sameActiveInterval=beforeViewport.melee.phase==='active'&&afterViewport.melee.phase==='active'&&beforeViewport.melee.actionSequence===afterViewport.melee.actionSequence;
  const component=await hunt().screenshot(),afterComponent=await live();await fs.writeFile(path.join(out,'blades-later-component.png'),component);
  const componentActiveInterval=afterViewport.melee.phase==='active'&&afterComponent.melee.phase==='active'&&afterViewport.melee.actionSequence===afterComponent.melee.actionSequence;
  report.captures.push({file:'blades-active-canvas.png',sha256:sha(raw),nativeActiveState:{elapsed:capture.elapsed,melee:capture.melee,bladeExtension:capture.bladeExtension},viewportFile:'blades-later-viewport.png',viewportSha256:sha(viewport),viewportActiveInterval:sameActiveInterval,componentFile:'blades-later-component.png',componentSha256:sha(component),componentActiveInterval,beforeViewport,afterViewport,afterComponent,scope:'Raw canvas sampled during the actual wristblades active phase after the real Lames button. Each later screenshot is qualified as active only when both surrounding readonly samples belong to the same active interval.'});
  pass('real native wristblades active frame captured',{melee:capture.melee,scope:'Actual attack state and pixels, not an injected pose; human image review remains separate.'});
}
async function pause(){await hunt().getByRole('button',{name:'Mettre en pause, consulter la carte et le sac',exact:true}).click();await paused().waitFor();}
async function resume(){await paused().getByRole('button',{name:'Reprendre',exact:true}).click();await paused().waitFor({state:'hidden'});}
async function select(mode,label){
  if(!(await live()).paused)await pause();const before=await live();await paused().getByRole('radio',{name:label,exact:true}).check();
  await page.waitForFunction(value=>document.querySelector('.hunt-screen')?.getAttribute('data-hunt-first-person-v1')===value,mode);const after=await live();
  for(const key of ['x','y','health','energy','stamina'])assert.equal(after.player[key],before.player[key]);assert.deepEqual(after.player.weaponAmmo,before.player.weaponAmmo);assert.equal(after.elapsed,before.elapsed);await resume();
}
async function simWait(seconds){const from=(await live()).elapsed;await page.waitForFunction(([start,length])=>document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed>=start+length,[from,seconds]);}
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
  const context=await browser.newContext({viewport:host==='campaign'?{width:390,height:844}:{width:1280,height:900},hasTouch:host==='campaign'});page=await context.newPage();page.setDefaultTimeout(45000);
  // Existing production opt-in exposes a readonly state reference. This harness
  // only serializes selected fields and never assigns to that reference.
  await page.addInitScript(()=>{window.__HUNT_QA_EXPOSE__=true;});
  page.on('pageerror',error=>report.errors.push(error.message));page.on('response',response=>{if(response.url().startsWith(origin)&&response.status()>=400)report.httpErrors.push({url:response.url(),status:response.status()});});
  await page.goto(origin);let sourceCampaign;
  if(host==='campaign'){
    await page.locator('[data-amengi-campaign="journal"]').waitFor();assert.equal(await page.locator('[data-qa-amengi-completed]').getAttribute('data-qa-amengi-completed'),'0');
    await page.locator('[data-amengi-start="AME-P-M01"]').click();
  }else{
    const ops=page.getByTestId('clan-operations-v115');await ops.locator('[data-war-command="briefing"]').waitFor();sourceCampaign=await page.evaluate(()=>localStorage.getItem('yautja-long-hunt.save'));
    await ops.locator('[data-war-mode-card="stealth"]').click();const briefing=page.getByRole('dialog',{name:'Préparer un mandat',exact:true});await briefing.waitFor();
    await briefing.locator('[data-war-briefing-step-button="mode"]').click();await briefing.locator('[data-war-hero-choice="native"]').click();await briefing.locator('[data-war-briefing-step-button="teams"]').click();
    const teams=briefing.locator('[data-war-briefing-panel="teams"]');for(const choice of await teams.getByRole('checkbox').all())if(await choice.isChecked())await choice.uncheck();await teams.getByRole('checkbox',{name:/W115-TEAM-02/}).check();await briefing.getByRole('button',{name:/^Lancer : Action classique/}).click();
  }
  await page.getByRole('button',{name:'Commencer la chasse',exact:true}).waitFor({timeout:240000});await page.getByRole('button',{name:'Commencer la chasse',exact:true}).click();
  await page.waitForFunction(()=>{const g=document.querySelector('canvas.hunt-canvas')?.__huntQaState;return g&&g.elapsed>0&&!g.paused;},null,{timeout:240000});pass('real '+host+' host starts native HuntCanvas');
  await select('mobile','Chasse subjective');await photo('mobile');
  const nativeCanvas=hunt().locator('canvas.hunt-canvas');await nativeCanvas.scrollIntoViewIfNeeded();const rect=await nativeCanvas.boundingBox();assert.ok(rect);const beforeShot=await live();
  await nativeCanvas.click({position:{x:rect.width*.5,y:rect.height*.6}});await page.waitForFunction(sequence=>document.querySelector('canvas.hunt-canvas')?.__huntQaState?.nextProjectileId>sequence,beforeShot.nextProjectileId);const afterShot=await live();assert.ok(afterShot.player.energy<beforeShot.player.energy);await photo('actual-shot');pass('actual native projectile and energy cost',{before:beforeShot,after:afterShot,scope:'Real Canvas pointer action; no impact or victory is injected or claimed.'});
  await actualBlades();
  const beforeMove=await live();await nativeCanvas.focus();await page.keyboard.down('ArrowRight');try{await simWait(.2);}finally{await page.keyboard.up('ArrowRight');}await simWait(.2);const moved=await live();assert.ok(moved.player.x>beforeMove.player.x+1);pass('native longitudinal mobile movement',{before:beforeMove,after:moved});
  await page.waitForFunction(()=>{const g=document.querySelector('canvas.hunt-canvas')?.__huntQaState;return g?.player.grounded&&Math.abs(g.player.velocityX)<1;});await select('fixed','Poste d’affût');const post=await live();await hunt().locator('canvas.hunt-canvas').focus();await page.keyboard.down('ArrowRight');try{await simWait(.2);}finally{await page.keyboard.up('ArrowRight');}const fixed=await live();assert.equal(fixed.mode,'fixed');assert.ok(Math.abs(fixed.player.x-post.player.x)<.75);assert.ok(Math.abs(fixed.player.y-post.player.y)<.75);assert.equal(fixed.player.facing,post.player.facing);assert.equal(await hunt().getByRole('button',{name:'Demi-tour',exact:true}).isEnabled(),false);await photo('fixed');pass('fixed post suppresses locomotion and turn');
  await select('mobile','Chasse subjective');const beforeTurn=await live();await hunt().getByRole('button',{name:'Demi-tour',exact:true}).click();await page.waitForFunction(facing=>document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player.facing!==facing,beforeTurn.player.facing);pass('manual return to mobile and actual native turn');
  await select('classic','Classique');await photo('classic-return');pass('return to existing classic presentation');
  await pause();
  if(host==='clan'){
    await paused().getByRole('button',{name:'Suspendre et sauvegarder',exact:true}).click();await page.getByRole('button',{name:'Reprendre le raid sauvegardé',exact:true}).waitFor();
    const archived=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),warKey);assert.ok(archived.active.hero.checkpoint);const expected=archived.active.hero.checkpoint.snapshot.checkpoint.player;
    await page.reload();await page.getByRole('button',{name:'Reprendre le raid sauvegardé',exact:true}).click();await paused().waitFor({timeout:240000});const restored=await live();assert.equal(restored.mode,'classic');for(const key of ['x','y','health','energy'])assert.ok(Math.abs(restored.player[key]-expected[key])<.01);assert.deepEqual(restored.player.weaponAmmo,expected.weaponAmmo);assert.equal(await page.evaluate(()=>localStorage.getItem('yautja-long-hunt.save')),sourceCampaign);pass('real fenced checkpoint reload; native position/stock restored; view stays transient; campaign bytes unchanged',{expectedPlayer:expected,restored});
  }else{
    await paused().getByRole('button',{name:'Abandonner la chasse',exact:true}).click();const confirm=page.getByRole('button',{name:'Abandonner',exact:true});if(await confirm.isVisible().catch(()=>false))await confirm.click();
    await page.locator('[data-amengi-outcome="abandoned"]').waitFor();await page.locator('[data-amengi-report]').click();await page.locator('[data-amengi-campaign="journal"]').waitFor();assert.equal(await page.locator('[data-qa-amengi-completed]').getAttribute('data-qa-amengi-completed'),'0');pass('native abandonment/report return without seeded success');
  }
  report.status='PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE';
}catch(error){report.status='FAIL';report.failure=String(error.stack??error);process.exitCode=1;console.error(report.failure);await page?.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});}
finally{
  await browser?.close();await new Promise(resolve=>server.close(resolve));report.assets=assets;report.assetErrors=assetErrors;report.changedInputs=[];report.changedAssets=[];
  for(const[file,hash]of Object.entries(inputs))if(sha(await fs.readFile(path.join(root,file)))!==hash)report.changedInputs.push(file);for(const[file,value]of Object.entries(assets))if(sha(await fs.readFile(path.join(root,file)))!==value.sha256)report.changedAssets.push(file);
  report.technicalPass=report.status==='PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE'&&report.errors.length===0&&report.httpErrors.length===0&&assetErrors.length===0&&(preflight||(report.changedInputs.length===0&&report.changedAssets.length===0));
  report.eligibleForUiQualification=!preflight&&report.technicalPass;
  if(!report.technicalPass&&report.status==='PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE'){report.status='FAIL_TECHNICAL';process.exitCode=1;}
  report.limitations=['Native fixed-post release after an externally imposed physical impulse is covered by engine tests, not arranged by this browser recipe. No displacement setter or invented AltLeft binding is used.','The native passage remains its real X/Y simulation in perspective Canvas2D, with no added strafe axis; it is distinct from Isles WebGL3D.'];
  report.finishedAt=new Date().toISOString();await fs.writeFile(path.join(out,'native-fps.json'),JSON.stringify(report,null,2)+'\n');
}
assert.ok(report.checks.length>0);assert.equal(report.status,'PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE');assert.deepEqual(report.errors,[]);assert.deepEqual(report.httpErrors,[]);assert.deepEqual(assetErrors,[]);if(!preflight){assert.deepEqual(report.changedInputs,[]);assert.deepEqual(report.changedAssets,[]);}
