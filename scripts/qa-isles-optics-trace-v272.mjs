#!/usr/bin/env node
/** One instrumented diagnosis, two unchanged complete scenes. It observes two
 * public manual flashes and one public vocal start without retries or new limits.
 * COMPLETE means the trace was collected, never a full gameplay PASS. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,relative,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
import {createPinnedNativeAudioServer20261208} from './qa-native-audio-server-20261208.mjs';
import {attachIslesRealtimeRelayV269} from './qa-isles-realtime-relay-v269.mjs';
import {installIslesOpticsObserverV272} from './qa-isles-optics-observer-v272.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,process.env.ISLES_OPTICS_TRACE_REPORT_DIR??'production/continuity-20261208-v272/optics-diagnostic');
await mkdir(out,{recursive:true});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hashes={};
const native=createPinnedNativePublicServerV94({root}),audio=await createPinnedNativeAudioServer20261208({root});
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/isles-multiclient-v269.fixture.tsx'],bundle:true,write:false,
  platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outfile:'fixture.js',loader:{'.module.css':'local-css'},external:['/game/*'],
  plugins:[{name:'capture-sources',setup(builder){builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/},async args=>{
    if(!args.path.startsWith(root)||args.path.includes('/node_modules/'))return;
    const contents=await readFile(args.path);hashes[relative(root,args.path).replaceAll('\\','/')]=sha(contents);
    return{contents,loader:args.path.endsWith('.module.css')?'local-css':extname(args.path)==='.mjs'?'js':extname(args.path).slice(1)};
  });}}],define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},logLevel:'silent'});
for(const file of ['scripts/qa-isles-optics-trace-v272.mjs','scripts/qa-isles-optics-observer-v272.mjs','scripts/qa-isles-realtime-relay-v269.mjs','scripts/qa-native-public-server-v94-20261203.mjs','scripts/qa-native-audio-server-20261208.mjs','scripts/serve-isles-room-v1.mjs'])hashes[file]=sha(await readFile(resolve(root,file)));
const js=bundle.outputFiles.find(file=>file.path.endsWith('.js')),css=bundle.outputFiles.find(file=>file.path.endsWith('.css'));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Isles · diagnostic optique V272</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}button{cursor:pointer}</style><body><div id="root"></div><script type="module" src="/fixture.js"></script>';
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});res.end(html);return;}
  if(path==='/fixture.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(js.contents);return;}
  if(path==='/fixture.css'){res.writeHead(200,{'content-type':'text/css'});res.end(css?.contents??'');return;}
  if(await audio.serve(req,res)||await native.serve(req,res))return;res.writeHead(404);res.end();
});
const relay=attachIslesRealtimeRelayV269(server),originalPush=relay.messages.push;let relayDropped=0;
relay.messages.push=function(...items){const result=originalPush.apply(this,items.map(item=>({...item,observed:{wallMs:Date.now(),epochMs:performance.timeOrigin+performance.now(),nowMs:performance.now()}})));if(this.length>4096){relayDropped+=this.length-4096;this.splice(0,this.length-4096);}return result;};
const report={schema:1,diagnosticOnly:true,createdAt:new Date().toISOString(),head:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  scope:'Two complete production IslesMode scenes at 1100×800/DPR1/default stream radius. Public input, actual native visuals and audio, real realtime client over the loopback Phoenix relay.',
  arrangements:['Same distinct equipped fixture and scenario prefix as V271, with timestamped read-only observation.','RAF wrapper samples only after the actual remoteAudio lastUpdateMs changes; no new animation loop.','WebSocket wrappers call the real handlers/sends once and keep bounded before/after observations.','Two manual KeyL commands and one Backslash voice command only; no retries, clock/packet rewrites or product limit changes.','An optional image is captured on the first actually sampled optical emission under cloak per armed actor. Its cost is reported.'],
  limitations:['Observation adds measured JavaScript work and image capture cost; no performance improvement or target FPS is claimed.','Native scene telemetry shows the adapter frame and optical layer, not a pixel-difference certification.','A completed diagnosis is not a full Isles gameplay PASS or external-network proof.'],
  sourceSha256:hashes,bundleSha256:sha(js.contents),stages:[],captures:[],errors:[],warnings:[],crashes:[],processSamples:[],traces:[],cleanups:[]};
let browser,browserCDP,diagnosticTimer,diagnosticBusy=false,failure;const pages=[];
const boundedPush=(list,item,limit=256)=>{list.push(item);if(list.length>limit)list.shift();};
const sampleProcesses=async()=>{if(diagnosticBusy||!browserCDP)return;diagnosticBusy=true;try{const info=await browserCDP.send('SystemInfo.getProcessInfo'),processes=[];
  for(const entry of info.processInfo)try{const status=await readFile('/proc/'+entry.id+'/status','utf8');processes.push({pid:entry.id,type:entry.type,cpuTime:entry.cpuTime,rssKiB:Number(/^VmRSS:\s+(\d+)/m.exec(status)?.[1]??0),peakKiB:Number(/^VmHWM:\s+(\d+)/m.exec(status)?.[1]??0)});}catch{}
  const mem=await readFile('/proc/meminfo','utf8');boundedPush(report.processSamples,{wallMs:Date.now(),availableKiB:Number(/^MemAvailable:\s+(\d+)/m.exec(mem)?.[1]??0),processes},512);
}catch(error){report.diagnosticFailure=String(error);}finally{diagnosticBusy=false;}};
const snapshot=page=>page.evaluate(()=>window.__islesOpticsTraceV272.snapshot());
const mark=async(name)=>{await Promise.all(pages.map(page=>page.evaluate(name=>window.__islesOpticsTraceV272.mark(name),name)));report.stages.push({name,wallMs:Date.now()});console.log('STAGE '+name);};
const shot=async(page,name,nativeId)=>{const data=nativeId?await page.evaluate(id=>window.__islesV1.nativeCapture(id),nativeId):await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').evaluate(canvas=>canvas.toDataURL('image/png'));assert.ok(data);const bytes=Buffer.from(data.split(',')[1],'base64');assert.ok(bytes.length>1000);await writeFile(resolve(out,name+'.png'),bytes);report.captures.push({file:name+'.png',sha256:sha(bytes)});};
const observe=async(name,run)=>{try{await run();report.stages.push({name,observed:true,wallMs:Date.now()});console.log('OBSERVED '+name);return true;}catch(error){report.stages.push({name,observed:false,error:String(error),wallMs:Date.now()});console.log('NOT OBSERVED '+name+': '+String(error));return false;}};
try{
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--in-process-gpu','--no-zygote','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  report.browser=browser.version();report.viewport={width:1100,height:800,deviceScaleFactor:1};browserCDP=await browser.newBrowserCDPSession();browserCDP.on('Target.targetCrashed',event=>boundedPush(report.crashes,{wallMs:Date.now(),...event}));await browserCDP.send('Target.setDiscoverTargets',{discover:true});await sampleProcesses();diagnosticTimer=setInterval(()=>void sampleProcesses(),2000);
  const pending=new Map();let lastNative=Date.now();
  for(const label of ['a','b']){const context=await browser.newContext({viewport:{width:1100,height:800},deviceScaleFactor:1});await context.addInitScript(installIslesOpticsObserverV272,{label});const page=await context.newPage();pages.push(page);page.setDefaultTimeout(45000);
    page.on('crash',()=>boundedPush(report.crashes,{label,wallMs:Date.now(),event:'page-crash'}));page.on('pageerror',error=>boundedPush(report.errors,{label,error:error.message}));page.on('console',message=>{if(message.type()==='error')boundedPush(report.errors,{label,error:message.text()});if(message.type()==='warning')boundedPush(report.warnings,{label,error:message.text()});});native.observe(page,origin);
    page.on('request',request=>{const url=new URL(request.url());if(url.origin===origin&&/^\/(audio|game)\//.test(url.pathname)){pending.set(request,url.pathname);lastNative=Date.now();}});const finish=request=>{if(pending.delete(request))lastNative=Date.now();};page.on('requestfinished',finish);page.on('requestfailed',finish);
    await page.goto(origin+'/?hunter='+label,{timeout:240000});}
  const[a,b]=pages;
  const focus=async page=>{if(await page.evaluate(()=>window.__islesV1?.paused()))await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();};
  const join=async(page,name)=>{await page.locator('[data-isles-room-name]').fill(name);await page.locator('[data-isles-room-code]').fill('K7M2QX');await page.locator('[data-isles-room-join]').click();await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.room()?.status==='open',null,{timeout:240000});await focus(page);};
  await join(a,'Classique cuivre');await join(b,'Feral turquoise');await focus(a);await focus(b);
  for(const page of pages)await page.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===1,null,{timeout:240000});
  const settleDeadline=Date.now()+240000;while((pending.size||Date.now()-lastNative<800)&&Date.now()<settleDeadline)await new Promise(ok=>setTimeout(ok,100));assert.deepEqual([...pending.values()],[]);
  report.initialScenes=await Promise.all(pages.map(page=>page.evaluate(()=>({stats:window.__islesV1.stats(),local:window.__islesV1.nativeAppearance(),remote:window.__islesV1.remotePresentation().peers[0].view.profile}))));
  assert.deepEqual(report.initialScenes[0].local,report.initialScenes[1].remote);assert.deepEqual(report.initialScenes[1].local,report.initialScenes[0].remote);
  const base=await a.evaluate(()=>window.__islesV1.actor());await a.evaluate(p=>window.__islesV1.place(p.x-3,p.z,p.y),base);await b.evaluate(p=>window.__islesV1.place(p.x+3,p.z,p.y),base);await mark('two-scenes-ready');
  const peerId=page=>page.evaluate(()=>window.__islesV1.hunterVisuals().find(v=>v.id.startsWith('remote:')).id);
  await shot(a,'01-classic-observes-feral');await shot(b,'02-feral-observes-classic');await shot(a,'03-native-feral',await peerId(a));await shot(b,'04-native-classic',await peerId(b));
  await focus(a);await a.keyboard.down('KeyW');await a.keyboard.down('ShiftLeft');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.pose==='run'));await shot(b,'05-remote-running',await peerId(b));await a.keyboard.up('ShiftLeft');await a.keyboard.up('KeyW');
  await a.keyboard.down('KeyK');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.aiming));await mark('first-manual-command');await a.keyboard.press('KeyL');
  await observe('first-manual-flash-reached-view',()=>b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.maskFlashAt!==null));await shot(b,'06-first-aim-and-flash',await peerId(b));
  await a.keyboard.up('KeyK');await mark('cloak-command');await a.keyboard.press('KeyC');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.cloaked>.9));await shot(b,'07-before-second-flash');
  await a.evaluate(()=>window.__islesOpticsTraceV272.armCapture('08-source-cloaked-optics','local'));await b.evaluate(()=>window.__islesOpticsTraceV272.armCapture('09-observer-cloaked-optics','remote'));
  await mark('second-manual-command');await a.keyboard.press('KeyL');
  await observe('second-manual-flash-positive-optics-under-cloak',()=>b.waitForFunction(()=>window.__islesOpticsTraceV272.captureNames().includes('09-observer-cloaked-optics'),null,{timeout:8000}));
  // The trace retains every real update, even if a short pulse was missed by polling.
  await b.waitForTimeout(1000);await mark('single-public-vocal-command');await a.keyboard.press('Backslash');await b.waitForTimeout(3500);await mark('observation-finished');
  report.finalStates=await Promise.all(pages.map(snapshot));await shot(a,'10-final-source');await shot(b,'11-final-observer');
  for(const [index,page]of pages.entries()){
    await page.evaluate(()=>{window.__islesTraceDisposedV272={stats:window.__islesV1.stats,audio:window.__islesV1.remoteAudio};});
    await page.getByRole('button',{name:'Quitter',exact:true}).click();await page.locator('[data-isles-hub-v1]').waitFor();report.cleanups.push({index,...await page.evaluate(()=>({resources:window.__islesTraceDisposedV272.stats().resources,audio:window.__islesTraceDisposedV272.audio(),campaignUnchanged:localStorage.getItem('yautja-long-hunt.save')===window.__islesCampaignBefore}))});
  }
  native.assertSuccessful();audio.assertSuccessful();
}catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);for(const [index,page]of pages.entries())try{await page.screenshot({path:resolve(out,'failure-'+index+'.png')});}catch{}}
finally{
  clearInterval(diagnosticTimer);await sampleProcesses();
  for(const [index,page]of pages.entries())try{const trace=await page.evaluate(()=>window.__islesOpticsTraceV272.report()),captures=await page.evaluate(()=>window.__islesOpticsTraceV272.captured());report.traces.push(trace);for(const capture of captures){const bytes=Buffer.from(capture.image.split(',')[1],'base64');await writeFile(resolve(out,capture.name+'.png'),bytes);report.captures.push({file:capture.name+'.png',sha256:sha(bytes),index,state:capture.state,captureMs:capture.captureMs});}}catch(error){boundedPush(report.errors,{index,error:'trace retrieval: '+String(error)});}
  report.changedDuringRun=[];for(const[file,hash]of Object.entries(hashes))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  if(report.changedDuringRun.length)failure??=new Error('Sources changed during diagnosis');
  report.relay={limit:4096,dropped:relayDropped,messages:[...relay.messages]};report.nativeAssets=native.evidence();report.nativeAudio=audio.evidence();report.finishedAt=new Date().toISOString();report.status=failure?'FAIL':'DIAGNOSTIC_COMPLETE';
  report.processSummary={samples:report.processSamples.length,peakSummedRssKiB:Math.max(0,...report.processSamples.map(s=>s.processes.reduce((sum,p)=>sum+p.rssKiB,0))),minimumAvailableKiB:Math.min(...report.processSamples.map(s=>s.availableKiB)),scope:'CDP-listed browser RSS may count shared pages more than once; not GPU memory or target-device performance.'};
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();relay.close();await new Promise(ok=>server.close(ok));
}
console.log(JSON.stringify({status:report.status,stages:report.stages.length,captures:report.captures.length,output:out}));if(failure)process.exitCode=1;
