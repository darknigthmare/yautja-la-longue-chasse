#!/usr/bin/env node
/** Two actual IslesMode pages, native artwork and production reducers. The only
 * realtime substitution is its socket destination, a local Phoenix relay. V272
 * keeps both complete scenes, their production stream radius and 800×600 views (fewer software-rendered pixels per frame on CI, so that a remote voice is more likely to overlap a completed render; thresholds unchanged).
 * Renderer failures remain failures and retain CDP/process diagnostics. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,relative,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {installIslesRuntimeObserverV272} from './qa-isles-runtime-observer-v272.mjs';
import {awaitRecentIslesUpdateV272,captureIslesPNGWithCostV272} from './qa-isles-browser-barrier-v272.mjs';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
import {createPinnedNativeAudioServer20261208} from './qa-native-audio-server-20261208.mjs';
import {createIslesRoomServerV1,decodeFramesV1} from './serve-isles-room-v1.mjs';
import {attachIslesRealtimeRelayV269} from './qa-isles-realtime-relay-v269.mjs';

function installLocalTransportDiagnostics374(){
  if(new URLSearchParams(location.search).get('transport')!=='local')return;
  const trace={schema:1,url:location.href,timeOrigin:performance.timeOrigin,limit:96,events:[],dropped:0,sockets:0};
  Object.defineProperty(window,'__islesLocalTransportDiagnostics374',{value:trace,configurable:true});
  const note=(socket,event,detail={})=>{try{
    const row={socket,event,at:Date.now(),nowMs:performance.now(),phase:window.__islesV1?'local-runtime':'local-document',...detail};
    if(trace.events.length>=trace.limit){trace.events.splice(32,1);trace.dropped++;}trace.events.push(row);
  }catch{}};
  const NativeSocket=window.WebSocket;
  let messagePrototype=NativeSocket.prototype,messageDescriptor;
  while(messagePrototype&&!messageDescriptor){messageDescriptor=Object.getOwnPropertyDescriptor(messagePrototype,'onmessage');messagePrototype=Object.getPrototypeOf(messagePrototype);}
  window.WebSocket=class extends NativeSocket{
    get onmessage(){return messageDescriptor.get.call(this);}
    set onmessage(value){messageDescriptor.set.call(this,value);}
    constructor(...args){
      super(...args);const id=++trace.sockets;let messages=0;
      note(id,'constructed',{url:this.url});
      this.addEventListener('open',()=>note(id,'open',{readyState:this.readyState}));
      this.addEventListener('message',event=>{try{
        const ordinal=++messages;if(typeof event.data!=='string'||event.data.length>65536)return;
        const message=JSON.parse(event.data),type=typeof message?.t==='string'?message.t:'unknown';
        if(ordinal>8&&!['welcome','full','error'].includes(type))return;
        note(id,'received',{ordinal,type,bytes:event.data.length,id:message.id??null,protocol:message.protocol??null,maxPlayers:message.maxPlayers??null});
      }catch{}});
      this.addEventListener('close',event=>note(id,'close',{code:event.code,reason:event.reason.slice(0,160),wasClean:event.wasClean,readyState:this.readyState}));
      this.addEventListener('error',()=>note(id,'error',{readyState:this.readyState}));
    }
  };
}
function observeLocalService374(service,report){
  const diagnostic={schema:1,limit:16,eventLimit:96,sockets:[],droppedSockets:0,observerErrors:[]};
  report.localServiceDiagnostics=diagnostic;
  const fault=error=>{if(diagnostic.observerErrors.length<8)diagnostic.observerErrors.push(String(error?.message??error).slice(0,160));};
  service.server.on('upgrade',(request,socket,head)=>{try{
    if(diagnostic.sockets.length>=diagnostic.limit){diagnostic.droppedSockets++;return;}
    const row={socket:diagnostic.sockets.length+1,url:request.url,origin:request.headers.origin??null,remotePort:socket.remotePort,
      at:Date.now(),nowMs:performance.now(),events:[],dropped:0,receivedBytes:0,receivedFrames:0,counts:{},firstHello:null,lastInput:null};
    diagnostic.sockets.push(row);let buffer=Buffer.alloc(0);
    const note=(event,detail={})=>{const item={event,at:Date.now(),nowMs:performance.now(),...detail};
      if(row.events.length>=diagnostic.eventLimit){row.events.splice(32,1);row.dropped++;}row.events.push(item);};
    note('upgrade',{headBytes:head.length});
    const observe=chunk=>{try{
      row.receivedBytes+=chunk.length;
      if(buffer.length+chunk.length>65536){note('observer-buffer-limit',{bytes:buffer.length+chunk.length});buffer=Buffer.alloc(0);return;}
      buffer=Buffer.concat([buffer,chunk]);const decoded=decodeFramesV1(buffer);buffer=decoded.rest;
      if(decoded.error)note('frame-decode-error',{error:decoded.error});
      for(const frame of decoded.frames){
        row.receivedFrames++;
        if(frame.opcode===8){note('received-close-frame',{code:frame.payload.length>=2?frame.payload.readUInt16BE(0):null,reason:frame.payload.subarray(2).toString('utf8').slice(0,160)});continue;}
        if(frame.opcode!==1)continue;
        let message;try{message=JSON.parse(frame.payload.toString('utf8'));}catch{note('received-invalid-json');continue;}
        const type=['hello','input','strike','appearance','presentation','vocal'].includes(message?.t)?message.t:'other';
        row.counts[type]=(row.counts[type]??0)+1;
        if(type==='hello'){row.firstHello??={at:Date.now(),nowMs:performance.now()};note('received-hello',{protocol:message.protocol??null});}
        if(type==='input')row.lastInput={at:Date.now(),nowMs:performance.now(),seq:message.seq??null};
        if(row.receivedFrames<=8&&type!=='hello')note('received-message',{type,seq:message.seq??null});
      }
    }catch(error){fault(error);}};
    socket.on('data',observe);
    socket.on('end',()=>{try{note('end');}catch(error){fault(error);}});
    socket.on('close',hadError=>{try{note('close',{hadError,destroyed:socket.destroyed,bytesRead:socket.bytesRead,bytesWritten:socket.bytesWritten,roomSize:service.room.size()});}catch(error){fault(error);}});
    socket.on('error',error=>{try{note('error',{code:error.code??null,message:error.message.slice(0,160)});}catch(caught){fault(caught);}});
    if(head.length)observe(Buffer.from(head));
  }catch(error){fault(error);}});
}

const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,process.env.ISLES_MULTICLIENT_REPORT_DIR??'production/continuity-20261208-v272/isles-multiclient');
await mkdir(out,{recursive:true});
const native=createPinnedNativePublicServerV94({root}),audio=await createPinnedNativeAudioServer20261208({root}),hashes={};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/isles-multiclient-v269.fixture.tsx'],bundle:true,write:false,
  platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outfile:'fixture.js',loader:{'.module.css':'local-css'},external:['/game/*'],
  plugins:[{name:'actual-native-isles-sources',setup(builder){builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/},async args=>{
    if(!args.path.startsWith(root)||args.path.includes('/node_modules/'))return;
    const contents=await readFile(args.path);hashes[relative(root,args.path).replaceAll('\\','/')]=sha(contents);
    return{contents,loader:args.path.endsWith('.module.css')?'local-css':extname(args.path)==='.mjs'?'js':extname(args.path).slice(1)};
  });}}],define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},logLevel:'silent'});
for(const file of ['scripts/qa-isles-multiclient-v272.mjs','scripts/qa-isles-runtime-observer-v272.mjs','scripts/qa-isles-browser-barrier-v272.mjs','scripts/qa-isles-realtime-relay-v269.mjs','scripts/qa-native-public-server-v94-20261203.mjs','scripts/qa-native-audio-server-20261208.mjs','scripts/serve-isles-room-v1.mjs'])hashes[file]=sha(await readFile(resolve(root,file)));
const js=bundle.outputFiles.find(file=>file.path.endsWith('.js')),css=bundle.outputFiles.find(file=>file.path.endsWith('.css'));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Isles · deux chasseurs</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}button{cursor:pointer}</style><body><div id="root"></div><script type="module" src="/fixture.js"></script>';
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});res.end(html);return;}
  if(path==='/fixture.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(js.contents);return;}
  if(path==='/fixture.css'){res.writeHead(200,{'content-type':'text/css'});res.end(css?.contents??'');return;}
  if(await audio.serve(req,res)||await native.serve(req,res))return;
  res.writeHead(404);res.end();
});
let interruptedSender=null,droppedPresentations=0,notifyDrop=null;
const relay=attachIslesRealtimeRelayV269(server,{dropPresentation(id){
  if(interruptedSender===null||id!==interruptedSender)return false;
  droppedPresentations++;
  notifyDrop?.();
  return true;
}});
const report={schema:2,createdAt:new Date().toISOString(),scope:'Two complete production IslesMode scenes at 800×600, default stream radius, actual native assets and actual local/remote vocal playback. Realtime loopback relay and real local WS server.',checks:[],captures:[],errors:[],warnings:[],sourceSha256:hashes,bundleSha256:sha(js.contents),
  crashes:[],contextEvents:[],processSamples:[],cleanups:[],
  arrangements:['Two explicit distinct equipped campaign fixtures exist before joining; no outcomes or equipment grants are injected during play.',
    'Realtime actors are placed near the same dry spawn for deterministic mutual visibility. All move, mask, voice, flash, cloak, vision and leap outcomes use public input and production reducers.',
    'The native remote-roar image is captured after the temporal overlap assertion; it is not an atomic image of that assertion.',
    'Two-client voice overlap is armed before public vocal input and latched only after a completed native render with actual local and remote playback. Start bounds require positively observed playback, never audio positions that include catch-up offsets; later readback is recorded separately.',
    'The isolated remote roar is checked before any local growl and ends naturally on both clients. Its received stop precedes a separately armed scenario with a second public roar and a public growl issued together; no stop or replay is injected.',
    'Each freshly mounted local WS scene receives an actual public canvas click to activate its audio through the normal gesture path; focus alone does not unlock the new GameAudio.',
    'Pulse observation latches telemetry after a completed production render without PNG encoding; captures are separate and timed. Every public transient after a capture waits for newly completed production renders.',
    'Local pause keeps broadcasting a frozen pose. After observing the paused biomask and a fresh pose, only presentation packets from the paused player are dropped until the remote animation settles. The relay then resumes live forwarding without replay.',
    'The relay replays an actual earlier clock packet from the current eldest right after forwarding its next live clock, so no newer clock supersedes it in the same receive batch, to verify backwards world-time correction; it never mutates simulation state.'],
  limitations:['Native avatars are depth-tested 2D modular CanvasTextures in the existing Three world.',
    'Both clients use the actual audio backend and receipt-driven native faces; this does not certify target speakers or franchise SFX fidelity.',
    'Realtime wire protocol is exercised over a loopback Phoenix relay; no external room or service is contacted.',
    'Local WS authority keeps its existing speed limits; the charged leap is exercised through the realtime path.',
    'Software Chromium evidence does not certify target-device performance or artistic 1:1 franchise fidelity.']};
const check=(name,detail={})=>{report.checks.push({name,status:'PASS',...detail});console.log('PASS '+name);};
let browser,localService,failure,browserCDP,diagnosticTimer,diagnosticBusy=false;const pages=[];let captureNeedsUpdate=false;
const captureBarrier=async()=>{if(!captureNeedsUpdate)return;(report.captureBarriers??=[]).push(await awaitRecentIslesUpdateV272(pages));captureNeedsUpdate=false;};
const key=async(page,method,...args)=>{await captureBarrier();return page.keyboard[method](...args);};
const sampleProcesses=async()=>{
  if(diagnosticBusy||!browserCDP)return;diagnosticBusy=true;
  try{
    const processInfo=await browserCDP.send('SystemInfo.getProcessInfo'),processes=[];
    for(const entry of processInfo.processInfo){try{const status=await readFile('/proc/'+entry.id+'/status','utf8');processes.push({pid:entry.id,type:entry.type,cpuTime:entry.cpuTime,rssKiB:Number(/^VmRSS:\s+(\d+)/m.exec(status)?.[1]??0),peakKiB:Number(/^VmHWM:\s+(\d+)/m.exec(status)?.[1]??0)});}catch{}}
    const mem=await readFile('/proc/meminfo','utf8');report.processSamples.push({at:new Date().toISOString(),availableKiB:Number(/^MemAvailable:\s+(\d+)/m.exec(mem)?.[1]??0),processes});
  }catch(error){report.diagnosticFailure=String(error);}finally{diagnosticBusy=false;}
};
try{
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  const origin='http://127.0.0.1:'+server.address().port;
  localService=await createIslesRoomServerV1({allowedOrigins:[origin]});
  await new Promise((ok,fail)=>{localService.server.once('error',fail);localService.server.listen(0,'127.0.0.1',ok);});
  const localUrl='ws://127.0.0.1:'+localService.server.address().port+'/isles';
  observeLocalService374(localService,report);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH??'/tmp/chromium',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--in-process-gpu','--no-zygote',
      '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  report.browser=browser.version();report.viewport={width:800,height:600,deviceScaleFactor:1};
  browserCDP=await browser.newBrowserCDPSession();
  browserCDP.on('Target.targetCrashed',event=>report.crashes.push({at:new Date().toISOString(),...event}));
  await browserCDP.send('Target.setDiscoverTargets',{discover:true});
  await sampleProcesses();diagnosticTimer=setInterval(()=>void sampleProcesses(),2000);
  const pending=new Map();let lastNative=Date.now();
  for(const id of ['a','b']){
    const context=await browser.newContext({viewport:{width:800,height:600},deviceScaleFactor:1});
    await context.addInitScript(installLocalTransportDiagnostics374);
    await context.addInitScript(installIslesRuntimeObserverV272,{label:id});const page=await context.newPage();pages.push(page);page.setDefaultTimeout(45000);
    page.on('crash',()=>report.crashes.push({at:new Date().toISOString(),page:id,event:'page-crash'}));
    await page.addInitScript(()=>{window.__islesDualSceneDiagnosticsV271=[];for(const event of ['webglcontextlost','webglcontextrestored'])document.addEventListener(event,e=>window.__islesDualSceneDiagnosticsV271.push({event,at:performance.now(),message:e.statusMessage??''}),true);});
    page.on('pageerror',error=>report.errors.push({page:id,error:error.message}));
    page.on('console',message=>{if(message.type()==='error')report.errors.push({page:id,error:message.text()});else if(message.type()==='warning')report.warnings.push({page:id,error:message.text()});});
    native.observe(page,origin);
    page.on('request',request=>{const url=new URL(request.url());if(url.origin===origin&&/^\/(audio|game)\//.test(url.pathname)){pending.set(request,url.pathname);lastNative=Date.now();}});
    const finish=request=>{if(pending.delete(request))lastNative=Date.now();};page.on('requestfinished',finish);page.on('requestfailed',finish);
    await page.goto(origin+'/?hunter='+id,{timeout:240000});
  }
  const [a,b]=pages;
  const settle=async()=>{const deadline=Date.now()+240000;while((pending.size||Date.now()-lastNative<800)&&Date.now()<deadline)await new Promise(ok=>setTimeout(ok,100));assert.deepEqual([...pending.values()],[]);};
  const state=page=>page.evaluate(()=>{const q=window.__islesV1;return{actor:q.actor(),vision:q.vision(),paused:q.paused(),seconds:q.seconds(),face:q.face(),mask:q.mask(),leap:q.leap(),stats:q.stats(),visuals:q.hunterVisuals(),peers:q.remotePresentation(),room:q.room(),localRoom:q.localRoom(),clock:q.roomClock(),field:q.fieldView(),equipment:q.equipment(),audio:q.remoteAudio(),timing:q.timing()};});
  const focus=async page=>{if(await page.evaluate(()=>window.__islesV1?.paused()))await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();};
  const shot=async(page,name,nativeId)=>{const captured=await captureIslesPNGWithCostV272(page,nativeId);assert.ok(captured.image);const bytes=Buffer.from(captured.image.split(',')[1],'base64');assert.ok(bytes.length>1000);await writeFile(resolve(out,name+'.png'),bytes);const {image,...cost}=captured;report.captures.push({file:name+'.png',sha256:sha(bytes),...cost});captureNeedsUpdate=true;return bytes;};
  // Joining mounts the scene synchronously; it does not navigate. Playwright's default post-click
  // epilogue is a renderer round trip that waits out that boot (locally ~5 s of the ~6 s to ready;
  // over 45 s on CI rejoin). The click returns once dispatched; boot keeps its 240 s readiness wait.
  const join=async(page,name,code='K7M2QX')=>{
    await page.locator('[data-isles-room-name]').fill(name);await page.locator('[data-isles-room-code]').fill(code);await page.locator('[data-isles-room-join]').click({noWaitAfter:true});
    await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.room()?.status==='open',null,{timeout:240000});await focus(page);
  };
  const waitPeer=async page=>{await page.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===1,null,{timeout:240000});const s=await state(page);assert.equal(s.stats.nativeRemoteMissing,0);assert.equal(s.stats.hunterMissing,0);return s;};
  const quit=async page=>{
    await settle();await page.evaluate(()=>{window.__islesDisposedV271={stats:window.__islesV1.stats,audio:window.__islesV1.remoteAudio};});
    await page.getByRole('button',{name:'Quitter',exact:true}).click();await page.locator('[data-isles-hub-v1]').waitFor();
    const cleanup=await page.evaluate(()=>{const q=window.__islesDisposedV271;const result={resources:q.stats().resources,audio:q.audio(),campaignUnchanged:localStorage.getItem('yautja-long-hunt.save')===window.__islesCampaignBefore};delete window.__islesDisposedV271;return result;});
    report.cleanups.push({page:pages.indexOf(page),...cleanup});
    const contextEvents=await page.evaluate(()=>{const events=window.__islesDualSceneDiagnosticsV271.slice();window.__islesDualSceneDiagnosticsV271.length=0;return events;});
    report.contextEvents.push({page:pages.indexOf(page),events:contextEvents});assert.deepEqual(contextEvents,[],'no WebGL context may be lost during either complete scene');
    assert.equal(cleanup.resources.closed,true);assert.equal(cleanup.resources.resources,0);assert.equal(cleanup.resources.scopes,0);
    assert.equal(cleanup.audio.closed,true);assert.equal(cleanup.audio.slots,0);assert.equal(cleanup.audio.channels,0);assert.equal(cleanup.audio.active,0);assert.equal(cleanup.campaignUnchanged,true);
    // The lobby starts its own music. The next step may leave the page: wait for that load as well,
    // or the browser cancels it and the strict resource verdict counts a request nobody refused.
    await settle();
  };
  const audioReady=async page=>{await awaitRecentIslesUpdateV272([page]);await page.waitForFunction(()=>window.__islesV1.remoteAudio().peers.some(p=>p.ready)&&window.__islesV1.remotePresentation().peers[0]?.view?.fresh);};
  // A remote roar can end within one slow SwiftShader frame (CI: active on one completed render,
  // ended on the next ~1.1 s later). A page poll runs at the start of the next frame, so on such
  // frames it can miss the only image where the voice was active (run 50577192234: played and
  // ended, never read). The same predicate is now read right after each completed render, through
  // the bounded afterRender hook of the runtime observer, armed before the key press; the first
  // snapshot that satisfies it is kept and returned. Predicate and the page's default bound unchanged.
  const armVoiceActive=(page,cue)=>page.evaluate(cue=>{window.__qaVoiceActiveV277=null;const off=window.__islesRuntimeTraceV272.afterRender(()=>{
    if(window.__qaVoiceActiveV277)return;const q=window.__islesV1,audio=q.remoteAudio();
    if(audio.peers.some(p=>p.cue===cue&&p.age!==null)&&q.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.vocalCue===cue&&v.vocalAge!==null)){window.__qaVoiceActiveV277={face:q.face(),audio};off();}});
    return off!==null;},cue);
  const voiceActive=async(page,cue,armed)=>{assert.equal(await armed,true,'the render hook of the voice witness is armed before the press');
    return (await page.waitForFunction(()=>window.__qaVoiceActiveV277)).jsonValue();};
  // The two complete scenes share one software GPU. Use the same one-frame
  // sender yield as the cloaked check below. Require a live pulse on the other client.
  const manualFlash=async()=>{
    assert.equal(await a.evaluate(()=>window.__islesV1.qaYieldDrawAfterFlash(true)),true);
    try {
      await awaitRecentIslesUpdateV272([b]);
      await key(a,'press','KeyL');
      await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.maskFlashAt!==null);
    } finally {
      assert.equal(await a.evaluate(()=>window.__islesV1.qaYieldDrawAfterFlash(false)),false);
    }
  };
  await join(a,'Classique cuivre');await join(b,'Feral turquoise');await focus(a);await focus(b);
  await waitPeer(a);await waitPeer(b);await settle();
  const identities=await Promise.all(pages.map(page=>page.evaluate(()=>({local:window.__islesV1.nativeAppearance(),remote:window.__islesV1.remotePresentation().peers[0].view.profile}))));
  assert.equal(identities[0].remote.appearance.bodyMorphId,'feral');assert.equal(identities[1].remote.appearance.bodyMorphId,'classic');
  assert.deepEqual(identities[0].local,identities[1].remote);assert.deepEqual(identities[1].local,identities[0].remote);
  check('two independent realtime clients receive the exact native equipped profiles',{identities,scenes:(await Promise.all(pages.map(state))).map(s=>({stats:s.stats,timing:s.timing}))});
  const base=(await state(a)).actor;
  await a.evaluate(at=>window.__islesV1.place(at.x-3,at.z,at.y),base);await b.evaluate(at=>window.__islesV1.place(at.x+3,at.z,at.y),base);
  await b.waitForFunction(()=>window.__islesV1.room().remotes.length===1);
  const peerA=()=>b.evaluate(()=>window.__islesV1.hunterVisuals().find(v=>v.id.startsWith('remote:')));
  const peerB=()=>a.evaluate(()=>window.__islesV1.hunterVisuals().find(v=>v.id.startsWith('remote:')));
  await shot(a,'01-realtime-classic-observes-feral');await shot(b,'02-realtime-feral-observes-classic');
  await shot(a,'03-native-feral', (await peerB()).id);await shot(b,'04-native-classic',(await peerA()).id);
  await focus(a);await key(a,'down','KeyW');await key(a,'down','ShiftLeft');
  await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.pose==='run'));
  await shot(b,'05-remote-running',(await peerA()).id);await key(a,'up','ShiftLeft');await key(a,'up','KeyW');
  check('remote movement uses the native run pose and observer-relative facing');
  await key(a,'down','KeyK');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.aiming));
  await manualFlash();
  await shot(b,'06-remote-aim-and-lens',(await peerA()).id);check('public aim and manual mask flash reach the remote native compositor');
  await key(a,'up','KeyK');await key(a,'press','KeyC');
  await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.cloaked>.9));
  await shot(b,'07-remote-optical-cloak');
  // The remote pulse lasts 0.56 s of observer wall time; frames of two SwiftShader scenes can
  // be slower, so one public flash may be consumed before any completed render. Only after the
  // witness proves that miss on a completed render, and the sender's own pulse has ended, is a
  // new public KeyL edge issued. Same single 45 s budget; the latch condition is unchanged.
  // Game-side QA hook: the sender leaves the shared software GPU to the witness page for the one
  // image after it publishes a new flash pulse (islesQaFlashYieldV277). Pulse, budget and latch are unchanged.
  assert.equal(await a.evaluate(()=>window.__islesV1.qaYieldDrawAfterFlash(true)),true);
  const opticsDeadline=Date.now()+45000,opticsLeft=()=>({timeout:Math.max(1,opticsDeadline-Date.now())});let opticsAttempts=0;
  for(;;){
    assert.equal(await b.evaluate(()=>window.__islesRuntimeTraceV272.armOptics('second-cloaked-flash','remote')),true);opticsAttempts++;await key(a,'press','KeyL');
    await b.waitForFunction(misses=>{const t=window.__islesRuntimeTraceV272;return t.observedOptics().includes('second-cloaked-flash')||t.missedOptics('second-cloaked-flash')>misses;},opticsAttempts-1,opticsLeft());
    if(await b.evaluate(()=>window.__islesRuntimeTraceV272.observedOptics().includes('second-cloaked-flash')))break;
    await a.waitForFunction(()=>window.__islesV1.face().maskFlashAt<0,null,opticsLeft());
  }
  assert.equal(await a.evaluate(()=>window.__islesV1.qaYieldDrawAfterFlash(false)),false);
  const optics=await b.evaluate(()=>window.__islesRuntimeTraceV272.observations().find(item=>item.name==='second-cloaked-flash'));
  await shot(b,'07b-remote-cloaked-lenses');
  check('manual network flash reaches the optical layer while the native peer remains camouflaged',{visual:optics.visual,pulseObservedAt:optics.state,publicFlashes:opticsAttempts,unrenderedFlashes:opticsAttempts-1,scope:'Active optical telemetry latched after a real update; the separately timed scene capture may follow the pulse. Not an isolated pixel-difference certification.'});
  await focus(b);await key(b,'press','KeyX');await b.waitForFunction(()=>window.__islesV1.vision()==='thermal');
  assert.equal((await state(a)).vision,'normal');await shot(b,'08-cloaked-hunter-in-observer-thermal');await shot(b,'09-native-thermal-pieces',(await peerA()).id);
  // Public edge inputs are consumed once per simulation update. Wait for each
  // observed mode so three automated presses cannot coalesce into one edge.
  for(const mode of ['electro','predtech','normal']){await key(b,'press','KeyX');await b.waitForFunction(mode=>window.__islesV1.vision()===mode,mode);}
  await key(a,'press','KeyC');check('optical cloak and per-piece spectral response belong to each observer');
  await key(b,'press','KeyO');await a.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.maskWorn===false));
  await shot(a,'10-native-bare-feral',(await peerB()).id);await audioReady(a);await audioReady(b);
  const aArmed=armVoiceActive(a,'roar');await aArmed;await key(b,'press','Backslash');const aVoice=await voiceActive(a,'roar',aArmed);
  assert.notEqual(aVoice.face.cue,'roar');assert.equal(aVoice.audio.active,1);
  check('a public roar from a complete client plays remotely and drives its native face',{audio:aVoice.audio});
  // Preserve the remote-only check, then let that first public roar finish naturally.
  const isolatedRoar=aVoice.audio.peers.find(peer=>peer.cue==='roar'&&peer.age!==null);
  await Promise.all(pages.map(page=>page.waitForFunction(()=>window.__islesV1.face().audioAge===null&&window.__islesV1.remoteAudio().active===0)));
  await a.waitForFunction(({id,session,sequence})=>window.__islesV1.remoteAudio().peers.some(peer=>peer.id===id&&peer.session===session&&peer.sequence===sequence+1&&peer.cue===null&&peer.age===null),isolatedRoar);
  await captureBarrier();
  const voiceWitness='two-client-voices';
  assert.deepEqual(await Promise.all([[a,'growl','roar'],[b,'roar','growl']].map(([page,localCue,remoteCue])=>page.evaluate(({name,localCue,remoteCue})=>window.__islesRuntimeTraceV272.armVoices(name,localCue,remoteCue),{name:voiceWitness,localCue,remoteCue}))),[true,true]);
  // This is a second, distinct public roar, paired with growl before any readback.
  await Promise.all([key(b,'press','Backslash'),key(a,'press','Quote')]);
  await Promise.all(pages.map(page=>page.waitForFunction(name=>window.__islesRuntimeTraceV272.observedVoices().includes(name),voiceWitness)));
  const voiceReadbacks=await Promise.all(pages.map(page=>page.evaluate(name=>({readbackEpochMs:performance.timeOrigin+performance.now(),observation:window.__islesRuntimeTraceV272.voiceObservations().find(item=>item.name===name)}),voiceWitness)));
  const voiceObservations=voiceReadbacks.map(item=>item.observation),both=voiceObservations.map(item=>item.state);
  const overlap={fromEpochMs:Math.max(...voiceObservations.map(item=>item.playbackSpan.fromEpochMs)),throughEpochMs:Math.min(...voiceObservations.map(item=>item.playbackSpan.throughEpochMs))};
  report.simultaneousVoices={readbacks:voiceReadbacks,overlap};
  assert.equal(both[0].face.cue,'growl');assert.equal(both[1].face.cue,'roar');
  assert.ok(both.every(s=>s.face.audioAge!==null&&s.audio.active===1));
  for(const [sender,receiver]of [[0,1],[1,0]])for(const field of ['from','session','revision','sequence','cue'])assert.equal(voiceObservations[sender].localVoice[field],voiceObservations[receiver].remoteVoice[field]);
  assert.ok(overlap.throughEpochMs>overlap.fromEpochMs,'all four real audio receipts must share a past playback interval');
  check('simultaneous two-client voices preserve independent local and remote playback',{voices:both.map(s=>({local:s.face,remote:s.audio})),overlapMs:overlap.throughEpochMs-overlap.fromEpochMs});
  await shot(a,'11-native-remote-roar',(await peerB()).id);
  await focus(a);await key(a,'down','KeyB');
  await a.waitForFunction(()=>window.__islesV1.leap().phase==='aim'&&window.__islesV1.leap().charge>.7);
  await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.leapRig));
  await shot(b,'12-remote-leap-anticipation',(await peerA()).id);const beforeLeap=(await state(a)).actor;
  await key(a,'up','KeyB');await a.waitForFunction(()=>window.__islesV1.leap().phase==='flight');
  await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.frame?.leap?.phase==='flight');
  await shot(b,'13-remote-leap-flight',(await peerA()).id);
  await a.waitForFunction(()=>window.__islesV1.leap().phase==='idle'&&window.__islesV1.actor().grounded);
  const afterLeap=(await state(a)).actor;assert.ok(Math.hypot(afterLeap.x-beforeLeap.x,afterLeap.z-beforeLeap.z)>5);
  check('charged leap uses the shared native rig through realtime presentation',{from:beforeLeap,to:afterLeap});
  await key(a,'press','Escape');await a.waitForFunction(()=>window.__islesV1.paused());
  // syncHunterVisualsV3 deliberately sends frozen frames during pause. First
  // prove that contract, then exercise expiry through real transport loss.
  const pausedSender=await state(a);
  await b.waitForFunction(id=>window.__islesV1.remotePresentation().peers.some(({id:sender,view})=>
    sender===id&&view?.fresh&&view.biomask?.snapshot.paused),pausedSender.room.id);
  const initialReceipt=(await state(b)).peers.peers[0].view.receivedAt;
  await b.waitForFunction(previous=>{
    const view=window.__islesV1.remotePresentation().peers[0]?.view;
    return view?.fresh&&view.receivedAt>previous&&view.biomask?.snapshot.paused;
  },initialReceipt);
  // A slow frame can already have made the previous pose stale before the
  // relay intercepts its first packet. Prove real transport loss first.
  let expired,dropTimeout;
  try{
    await new Promise((resolve,reject)=>{
      notifyDrop=resolve;
      interruptedSender=pausedSender.room.id;
      dropTimeout=setTimeout(()=>reject(new Error('No paused presentation reached the relay in 45 s')),45000);
    });
    clearTimeout(dropTimeout);
    notifyDrop=null;
    await b.waitForFunction(()=>{
      const view=window.__islesV1.remotePresentation().peers[0]?.view;
      const actor=window.__islesV1.hunterVisuals().find(v=>v.id.startsWith('remote:'));
      return view?.fresh===false&&actor?.pose==='idle'&&actor.maskFlashAt===-100;
    });
    expired=(await state(b)).peers.peers[0].view;
    assert.equal(expired.fresh,false);assert.ok(expired.ageMs>750);
    assert.equal((await peerA()).pose,'idle');assert.equal((await peerA()).maskFlashAt,-100);
    assert.ok(droppedPresentations>0,'the relay must observe and drop real paused presentation packets');
  }finally{
    clearTimeout(dropTimeout);
    notifyDrop=null;
    interruptedSender=null;
  }
  await b.waitForFunction(receipt=>{
    const view=window.__islesV1.remotePresentation().peers[0]?.view;
    return view?.fresh&&view.receivedAt>receipt&&view.biomask?.snapshot.paused;
  },expired.receivedAt);
  assert.equal((await state(a)).seconds,pausedSender.seconds);
  assert.equal((await peerA()).maskFlashAt,-100);
  check('stale peer animation settles without lens or cue replay',{droppedPresentations,ageMs:expired.ageMs});
  const beforePausedVoice=(await state(a)).audio.started;await key(b,'press','Backslash');
  await b.waitForFunction(()=>window.__islesV1.face().cue==='roar'&&window.__islesV1.face().audioAge!==null);
  await focus(a);const resumedAt=await a.evaluate(()=>performance.now());
  await a.waitForFunction(at=>window.__islesV1.remoteAudio().peers[0]?.ready&&window.__islesV1.remoteAudio().lastUpdateMs>at,resumedAt);
  const resumed=await state(a);assert.equal(resumed.audio.started,beforePausedVoice);assert.equal(resumed.audio.active,0);
  check('a voice sent by the other complete client during pause is consumed without replay',{audio:resumed.audio});
  await b.waitForFunction(()=>window.__islesV1.face().audioAge===null);
  const aBeforeClock=await state(a),host=aBeforeClock.room.eldest?a:b,observer=host===a?b:a;
  await focus(observer);if(!(await state(observer)).mask)await key(observer,'press','KeyO');
  await observer.waitForFunction(()=>window.__islesV1.mask());
  const clockBefore=await state(observer),hostState=await state(host),replayed=relay.replayClock(hostState.room.id,{afterNextLive:true});
  assert.ok(replayed,'a real earlier clock packet must exist');assert.ok(replayed.seconds<clockBefore.clock.worldSeconds-.5);
  // The replay is queued behind the host's next live clock: applied in arrival order, the old
  // value is last and the backwards world time persists until the following live clock.
  await observer.waitForFunction(previous=>window.__islesV1.roomClock().worldSeconds<previous-.5,clockBefore.clock.worldSeconds);
  assert.ok(replayed.deliveredAt,'the earlier clock must have been delivered after a live host clock');
  const clockAfter=await state(observer);assert.ok(clockAfter.seconds>=clockBefore.seconds);
  assert.notEqual(clockAfter.equipment.message,'Temps de terrain invalide.');
  assert.equal(clockAfter.peers.peers[0].view.maskFlashAt,null);assert.equal(clockAfter.peers.peers[0].view.faceCue,null);
  await key(observer,'press','KeyN');await observer.waitForFunction(()=>window.__islesV1.fieldcraft().scanReadyAt>window.__islesV1.seconds());
  check('backwards eldest clock corrects world time while fieldcraft and cue clocks remain monotone',{before:clockBefore.clock,after:clockAfter.clock,replayed});
  await quit(a);await b.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===0&&window.__islesV1.remotePresentation().slots===0);
  const afterLeave=await state(b);assert.equal(afterLeave.stats.nativePool.slots,0);assert.ok(afterLeave.stats.nativePool.disposedCount>=1);
  check('leave removes native painter, texture owner and per-peer cue anchors',{pool:afterLeave.stats.nativePool});
  await join(a,'Classique cuivre');await waitPeer(b);await waitPeer(a);
  assert.equal((await peerA()).maskFlashAt,-100);assert.equal((await state(b)).peers.peers[0].view.faceCue,null);assert.equal((await state(b)).audio.active,0);
  check('rejoin receives current appearance without replaying prior voice or lens cues');
  await quit(a);await join(a,'Classique cuivre','N6T3QA');await b.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===0);
  assert.equal((await state(a)).stats.nativeRemoteReady,0);check('room switch isolates membership and native render resources');await quit(a);await quit(b);
  for(const [index,page]of pages.entries()){
    await page.goto(origin+'/?hunter='+(['a','b'][index])+'&transport=local&localUrl='+encodeURIComponent(localUrl),{timeout:240000});
    await page.locator('[data-isles-start="view"]').click();
    await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.localRoom()?.status==='open',null,{timeout:240000});await focus(page);
    // The entry click precedes mounting GameAudio. Activate the new scene using
    // its public pointer gesture before asking it to receive a remote voice.
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click();
  }
  await waitPeer(a);await waitPeer(b);await settle();
  check('real local WS service renders both native owned profiles through the same mode');
  await focus(a);await key(a,'down','KeyW');await key(a,'down','ShiftLeft');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.pose==='run'));
  await key(a,'up','ShiftLeft');await key(a,'up','KeyW');await key(a,'press','KeyO');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&!v.maskWorn));
  // Remote detachment precedes the end of the physical removal. A second O
  // during that gesture is refused; lenses remain unavailable until re-equip boots.
  await a.waitForFunction(()=>{const mask=window.__islesV1.biomask()?.mask;return mask?.location==='stowed'&&mask.operation===null;});
  const stowedMask=await a.evaluate(()=>window.__islesV1.biomask());
  await key(a,'press','KeyO');
  await a.waitForFunction(()=>{const q=window.__islesV1,mask=q.biomask()?.mask;return mask?.location==='worn'&&mask.operation===null&&q.mask();});
  await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.maskWorn));
  const equippedMask=await a.evaluate(()=>window.__islesV1.biomask());
  assert.equal(equippedMask.mask.maskId,stowedMask.mask.maskId);assert.equal(equippedMask.mask.condition,stowedMask.mask.condition);
  // Let the real boot pulse expire on both clients so it cannot satisfy the
  // following manual-flash assertion before KeyL is consumed.
  await a.waitForFunction(()=>window.__islesV1.face().maskFlashAt<0);
  await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.maskFlashAt===null);
  await manualFlash();
  await shot(b,'14-local-ws-native-peer',(await peerA()).id);check('local WS carries admitted motion, mask and transient lens state',{maskCycle:{stowed:stowedMask,equipped:equippedMask}});
  await audioReady(a);await audioReady(b);const bArmed=armVoiceActive(b,'roar');await bArmed;await key(a,'press','Backslash');const localVoice=await voiceActive(b,'roar',bArmed);
  assert.notEqual(localVoice.face.cue,'roar');assert.equal(localVoice.audio.active,1);
  check('real local WS voice playback drives the native observer face',{audio:localVoice.audio});
  await key(a,'press','KeyC');await b.waitForFunction(()=>window.__islesV1.localRoom().view.players[0].cloaked);
  await focus(b);await key(b,'press','KeyX');await b.waitForFunction(()=>window.__islesV1.vision()==='thermal');
  const localThermal=await shot(b,'15-local-ws-thermal'),pixels=await sharp(localThermal).removeAlpha().raw().toBuffer();let bluePixels=0;
  for(let i=0;i<pixels.length;i+=3)if(pixels[i+2]>pixels[i]*1.8&&pixels[i+2]>pixels[i+1]*1.15)bluePixels++;
  assert.ok(bluePixels>20000,'the captured local WS observer view must actually show cold blue terrain');
  check('local WS cloak retains per-observer material vision',{bluePixels});
  const legacy=new WebSocket(localUrl);await new Promise((ok,fail)=>{legacy.addEventListener('open',()=>{legacy.send(JSON.stringify({t:'hello',protocol:1,name:'Ancien pair'}));ok();},{once:true});legacy.addEventListener('error',fail,{once:true});});
  await b.waitForFunction(()=>window.__islesV1.hunterVisuals().filter(v=>v.id.startsWith('remote:')).length===2);
  assert.equal((await state(b)).visuals.filter(v=>v.id.startsWith('remote:')&&!v.native).length,1);legacy.close();
  check('a real legacy local peer remains visible through the existing fallback');
  await quit(a);await b.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===0);await quit(b);
  for(const page of pages)assert.equal(await page.evaluate(()=>localStorage.getItem('yautja-long-hunt.save')===window.__islesCampaignBefore),true);
  check('all scene exits release tracked native and audio ownership and preserve both campaigns',{cleanups:report.cleanups});await settle();
  const packets=relay.messages.filter(message=>message.event==='appearance'||message.event==='presentation');
  assert.ok(packets.some(message=>message.event==='appearance')&&packets.some(message=>message.event==='presentation'));
  assert.ok(packets.every(message=>message.bytes<=16384));
  const profilePackets=packets.filter(message=>message.event==='appearance');
  for(const message of profilePackets){assert.deepEqual(Object.keys(message.payload.packet.profile).sort(),['appearance','gauntletVariantId','loadout']);assert.equal(JSON.stringify(message.payload).includes('inventory'),false);}
  check('bounded native appearance packets exclude campaign and inventory',{appearancePackets:profilePackets.length,presentationPackets:packets.length-profilePackets.length,maxBytes:Math.max(...packets.map(v=>v.bytes))});
  report.transport={relayMessages:relay.messages.length,vocalPackets:relay.messages.filter(p=>p.event==='vocal').length,appearancePackets:profilePackets.length,localRoomRemaining:localService.room.size()};assert.ok(report.transport.vocalPackets>0);
  report.changedDuringRun=[];for(const [file,hash]of Object.entries(hashes))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  assert.deepEqual(report.changedDuringRun,[],'proof must match sources at end of run');native.assertSuccessful();audio.assertSuccessful();assert.deepEqual(report.errors,[]);assert.deepEqual(report.warnings,[],"WebGL warnings are not accepted as a visual pass");
  for(const [index,page]of pages.entries())report.contextEvents.push({page:index,events:await page.evaluate(()=>window.__islesDualSceneDiagnosticsV271)});assert.ok(report.contextEvents.every(p=>p.events.length===0));assert.deepEqual(report.crashes,[]);
}catch(error){failure=error;report.failure=error.stack??String(error);console.error(report.failure);report.failureStates=[];for(const [i,page]of pages.entries())try{report.failureStates.push(await page.evaluate(()=>{const q=window.__islesV1;return q?{actor:q.actor(),paused:q.paused(),stats:q.stats(),visuals:q.hunterVisuals(),peers:q.remotePresentation(),seconds:q.seconds(),face:q.face(),equipment:q.equipment(),audio:q.remoteAudio(),timing:q.timing(),now:performance.now(),hidden:document.hidden,localRoom:q.localRoom?.()??null,url:location.href,phase:window.__islesRuntimeTraceV272?.report()?.phase??null,transportDiagnostics:window.__islesLocalTransportDiagnostics374??null}:{url:location.href,phase:'runtime-unavailable',localRoom:null,transportDiagnostics:window.__islesLocalTransportDiagnostics374??null};}));await page.screenshot({path:resolve(out,'failure-'+i+'.png')});}catch{}}
finally{
  report.localTransportDiagnostics=[];for(const page of pages)try{report.localTransportDiagnostics.push(await page.evaluate(()=>({url:location.href,localRoom:window.__islesV1?.localRoom?.()??null,trace:window.__islesLocalTransportDiagnostics374??null})));}catch(error){report.localTransportDiagnosticFailure=String(error);}
  clearInterval(diagnosticTimer);await sampleProcesses();report.runtimeTraces=[];for(const page of pages)try{report.runtimeTraces.push(await page.evaluate(()=>window.__islesRuntimeTraceV272.report()));}catch(error){report.traceFailure=String(error);}report.finishedAt=new Date().toISOString();
  report.processSummary={samples:report.processSamples.length,peakSummedRssKiB:Math.max(0,...report.processSamples.map(s=>s.processes.reduce((sum,p)=>sum+p.rssKiB,0))),minimumAvailableKiB:Math.min(...report.processSamples.map(s=>s.availableKiB)),scope:'CDP-listed browser processes; summed RSS can double-count shared pages. Not GPU bytes or a target-device performance benchmark.'};
  report.nativeAssets=native.evidence();report.nativeAudio=audio.evidence();report.status=failure?'FAIL':'PASS';
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report)+'\n');
  await browser?.close();relay.close();await localService?.stop();await new Promise(done=>server.close(done));
}
if(failure)process.exitCode=1;else console.log(JSON.stringify({status:'PASS',checks:report.checks.length,output:out}));
