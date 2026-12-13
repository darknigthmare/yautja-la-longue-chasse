#!/usr/bin/env node
/** One complete IslesMode observer and one lightweight real-protocol sender.
 * This verifies reception/rendering/audio, not two simultaneous full 3D clients. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,relative,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
import {createPinnedNativeAudioServer20261208} from './qa-native-audio-server-20261208.mjs';
import {attachIslesRealtimeRelayV269} from './qa-isles-realtime-relay-v269.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),out=resolve(root,process.env.ISLES_VOCAL_REPORT_DIR??'production/continuity-20261208-v271/isles/admission-diagnostic');
await mkdir(out,{recursive:true});const hashes={},sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const bundle=await build({absWorkingDir:root,entryPoints:{game:'tests/browser/isles-multiclient-v269.fixture.tsx',peer:'tests/browser/isles-vocal-peer-v270.fixture.ts'},bundle:true,write:false,
  platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outdir:'fixture',loader:{'.module.css':'local-css'},external:['/game/*'],
  plugins:[{name:'capture-sources',setup(b){b.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/},async args=>{if(!args.path.startsWith(root)||args.path.includes('node_modules'))return;const bytes=await readFile(args.path);hashes[relative(root,args.path)]=sha(bytes);return{contents:bytes,loader:args.path.endsWith('.module.css')?'local-css':extname(args.path)==='.mjs'?'js':extname(args.path).slice(1)};});}}],
  define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},logLevel:'silent'});
for(const file of ['scripts/qa-isles-vocal-admission-diagnostic-v271.mjs','scripts/qa-isles-realtime-relay-v269.mjs','scripts/qa-native-public-server-v94-20261203.mjs','scripts/qa-native-audio-server-20261208.mjs','scripts/serve-isles-room-v1.mjs'])hashes[file]=sha(await readFile(resolve(root,file)));
const native=createPinnedNativePublicServerV94({root}),audio=await createPinnedNativeAudioServer20261208({root});
const outputs=new Map(bundle.outputFiles.map(file=>['/'+file.path.split('/').pop(),file.contents]));
const server=createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;
  if(outputs.has(pathname)){res.writeHead(200,{'content-type':pathname.endsWith('.css')?'text/css':'text/javascript'});res.end(outputs.get(pathname));return;}
  if(pathname==='/'||pathname==='/peer'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Isles · voix V270</title><link rel="stylesheet" href="/game.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/${pathname==='/peer'?'peer':'game'}.js"></script></html>`);return;}
  if(await audio.serve(req,res)||await native.serve(req,res))return;res.writeHead(404);res.end();});
const relay=attachIslesRealtimeRelayV269(server);
const report={schema:1,createdAt:new Date().toISOString(),diagnosticOnly:true,scope:'Instrumented admission observation; not a 13-step gate. One actual IslesMode receiver, native committed assets and audio, plus one lightweight peer using the real realtime client over a loopback Phoenix relay.',
  arrangements:['The lightweight sender supplies explicit deterministic voice/pose/position events; it runs no gameplay or Three scene.','The observer uses public controls for its own voices, mask, visions, charged leap and pause.','QA placement puts the two peers in mutual visibility; no inventory or campaign rewards are injected.'],
  limitations:['Not a two-full-scene concurrency or external-hosting proof.','Not a target-device performance benchmark.','Original provisional vocal synthesis; no 1:1 franchise certification.'],sourceSha256:hashes,
  bundles:Object.fromEntries([...outputs].map(([key,bytes])=>[key,sha(bytes)])),checks:[],captures:[],errors:[],warnings:[]};let browser,game,peer,failure;
const check=async(name,run)=>{try{const evidence=await run();report.checks.push({name,status:'PASS',evidence});console.log('PASS '+name);}catch(error){report.checks.push({name,status:'FAIL',error:String(error)});throw error;}};
const state=()=>game.evaluate(()=>{const q=window.__islesV1;return{actor:q.actor(),face:q.face(),mask:q.mask(),paused:q.paused(),vision:q.vision(),seconds:q.seconds(),visuals:q.hunterVisuals(),audio:q.remoteAudio(),stats:q.stats(),peers:q.remotePresentation()};});
const active=cue=>game.waitForFunction(cue=>window.__islesV1.remoteAudio().peers.some(p=>p.cue===cue&&p.age!==null),cue);
const idle=()=>game.waitForFunction(()=>window.__islesV1.remoteAudio().active===0&&window.__islesV1.hunterVisuals().filter(p=>p.id.startsWith('remote:')).every(p=>p.vocalCue===null));
const start=async(cue='roar')=>{await game.waitForFunction(()=>window.__islesV1.remoteAudio().peers[0]?.ready&&window.__islesV1.remotePresentation().peers[0]?.view?.fresh);assert.equal(await peer.evaluate(cue=>window.islesVocalPeerQA.start(cue),cue),true);await active(cue);};
const shot=async(name,nativeId)=>{const data=nativeId?await game.evaluate(id=>window.__islesV1.nativeCapture(id),nativeId):await game.locator('[data-isles-play-v1] > canvas[tabindex="0"]').evaluate(canvas=>canvas.toDataURL('image/png'));assert.ok(data);const bytes=Buffer.from(data.split(',')[1],'base64');assert.ok(bytes.length>1000);await writeFile(resolve(out,name+'.png'),bytes);report.captures.push({file:name+'.png',sha256:sha(bytes)});return bytes;};
try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--in-process-gpu','--no-zygote','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']});report.browser=browser.version();
  const context=await browser.newContext({viewport:{width:1000,height:760},deviceScaleFactor:1});game=await context.newPage();peer=await context.newPage();
  await context.addInitScript(()=>{
    const trace={wire:[],frames:[],marks:[],offsets:{}};window.__islesAdmissionTraceV271=trace;
    const snapshot=()=>{const q=window.__islesV1;if(!q)return null;const p=q.remotePresentation().peers[0]?.view,a=q.remoteAudio();return{now:performance.now(),paused:q.paused(),hidden:document.hidden,lastUpdateMs:a.lastUpdateMs,audio:{slots:a.slots,channels:a.channels,creating:a.creating,active:a.active,started:a.started,suppressed:a.suppressed,expired:a.expired,failures:a.failures,peers:a.peers},pose:p?{session:p.session,revision:p.revision,receivedAt:p.receivedAt,ageMs:p.ageMs,fresh:p.fresh,frame:!!p.frame}:null};};
    const push=(list,value)=>{list.push(value);if(list.length>1600)list.shift();};
    const NativeSocket=window.WebSocket,received=new Map(),onmessage=Object.getOwnPropertyDescriptor(NativeSocket.prototype,'onmessage');
    const observe=(message,at)=>{let raw;try{raw=JSON.parse(message.data);}catch{return;}const body=raw.payload,packet=body?.payload?.packet,from=body?.payload?.from;
      if(raw.event!=='broadcast'||!['presentation','vocal','appearance'].includes(body?.event))return;
      const priorOffset=trace.offsets[from],state=snapshot();
      if(body.event==='presentation'&&packet&&state?.pose?.session===packet.session&&state.pose.receivedAt!==received.get(from)){received.set(from,state.pose.receivedAt);trace.offsets[from]=state.pose.receivedAt-packet.t*1000;}
      push(trace.wire,{at,event:body.event,from,packet:packet?{session:packet.session,revision:packet.revision,seq:packet.seq,t:packet.t,action:packet.action,cue:packet.cue,baseline:packet.baseline,ageMs:packet.ageMs}:null,offsetBefore:priorOffset,offsetAfter:trace.offsets[from],mappedAgeMs:packet&&Number.isFinite(priorOffset)?at-packet.t*1000-priorOffset:null,state});
    };
    window.WebSocket=class extends NativeSocket{
      get onmessage(){return this.__observedHandlerV271??null;}
      set onmessage(handler){this.__observedHandlerV271=handler;onmessage.set.call(this,typeof handler==='function'?function(message){const at=performance.now();try{return handler.call(this,message);}finally{observe(message,at);}}:handler);}
    };
    let lastAt=-Infinity,lastKey='',lastLogged=-Infinity;const frame=()=>{const now=performance.now(),state=snapshot(),key=state?JSON.stringify([state.paused,state.hidden,state.audio,state.pose?.fresh]):'';
      if(state&&(key!==lastKey||now-lastAt>250||now-lastLogged>250)){push(trace.frames,{at:now,frameGap:now-lastAt,state});lastLogged=now;lastKey=key;}lastAt=now;requestAnimationFrame(frame);};requestAnimationFrame(frame);
    window.__islesAdmissionMarkV271=label=>push(trace.marks,{label,state:snapshot(),at:performance.now()});
  });
  for(const [name,page]of [['observer',game],['peer',peer]]){page.setDefaultTimeout(15000);page.on('pageerror',error=>report.errors.push({page:name,error:error.message}));page.on('console',message=>{if(message.type()==='error')report.errors.push({page:name,error:message.text()});if(message.type()==='warning')report.warnings.push({page:name,error:message.text()});});native.observe(page,origin);}
  await peer.goto(origin+'/peer');await peer.waitForFunction(()=>window.islesVocalPeerQA?.state().status==='open');
  await game.goto(origin+'/?hunter=a');await game.locator('[data-isles-room-name]').fill('Observateur V270');await game.locator('[data-isles-room-code]').fill('K7M2QX');await game.locator('[data-isles-room-join]').click();
  await game.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.room()?.status==='open',null,{timeout:240000});
  await game.bringToFront();if((await state()).paused)await game.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await game.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();
  const base=(await state()).actor;await peer.evaluate(p=>window.islesVocalPeerQA.place({x:p.x+5,y:p.y,z:p.z}),base);
  await game.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===1,null,{timeout:240000});
  await game.keyboard.press('KeyL');await game.waitForTimeout(1000);
  const remoteId='remote:v270-audio-peer';
  await check('complete Isles observer renders the exact native remote equipped profile',async()=>{const s=await state();assert.equal(s.stats.hunterMissing,0);assert.equal(s.stats.nativeRemoteMissing,0);assert.equal(s.peers.peers[0].view.profile.appearance.bodyMorphId,'feral');assert.equal(s.audio.active,0);await shot('01-native-feral-rest',remoteId);return{stats:s.stats,peer:s.peers.peers[0].view.profile};});
  await game.evaluate(()=>window.__islesAdmissionMarkV271('before original ready/fresh wait'));
  await game.waitForFunction(()=>window.__islesV1.remoteAudio().peers[0]?.ready&&window.__islesV1.remotePresentation().peers[0]?.view?.fresh);
  await game.evaluate(()=>window.__islesAdmissionMarkV271('after original ready/fresh wait'));
  report.sent=await peer.evaluate(()=>({sent:window.islesVocalPeerQA.start('roar'),at:performance.now(),state:window.islesVocalPeerQA.state()}));assert.equal(report.sent.sent,true);
  await active('roar');await game.evaluate(()=>window.__islesAdmissionMarkV271('voice active'));
  await check('single traced original admission completed',async()=>({state:await state()}));
}catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);try{report.failureState=await state();await game.screenshot({path:resolve(out,'failure.png')});}catch{}}
finally{
  try{report.admissionTrace=await game.evaluate(()=>window.__islesAdmissionTraceV271);}catch(error){report.traceFailure=String(error);}
  report.nativeAssets=native.evidence();report.nativeAudio=audio.evidence();report.status=failure?'FAIL':'PASS';report.finishedAt=new Date().toISOString();
  report.changedDuringRun=[];for(const [file,hash]of Object.entries(hashes))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();relay.close();await new Promise(ok=>server.close(ok));
}
if(failure)process.exitCode=1;else console.log(JSON.stringify({diagnosticOnly:true,status:'PASS',checks:report.checks.length,output:out}));
