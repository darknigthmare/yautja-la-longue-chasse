#!/usr/bin/env node
/** One diagnostic publication through the actual Isles observer and real client.
 * This measures delivery boundaries; it never turns a refused voice into a pass. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,relative,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {installIslesRuntimeObserverV272} from './qa-isles-runtime-observer-v272.mjs';
import {installIslesAdmissionCoordinatorV272} from './qa-isles-admission-coordinator-v272.mjs';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
import {createPinnedNativeAudioServer20261208} from './qa-native-audio-server-20261208.mjs';
import {attachIslesRealtimeRelayV269} from './qa-isles-realtime-relay-v269.mjs';

/** Installed first, so its receive wrapper is closest to native WebSocket.
 * There is no additional animation loop, timer, input, packet or clock change. */
function installIslesDeliveryObserverV272() {
  const limit=128,trace={timeOrigin:performance.timeOrigin,sends:[],receives:[],longtasks:[],errors:[],dropped:{},overhead:{},longtaskSupported:false};
  const clock=()=>{const nowMs=performance.now();return{nowMs,epochMs:performance.timeOrigin+nowMs,wallMs:Date.now()};};
  const push=(name,item)=>{trace[name].push(item);if(trace[name].length>limit){trace[name].shift();trace.dropped[name]=(trace.dropped[name]??0)+1;}};
  const measure=(name,start)=>{const value=trace.overhead[name]??{count:0,totalMs:0,maxMs:0},elapsed=performance.now()-start;
    value.count++;value.totalMs+=elapsed;value.maxMs=Math.max(value.maxMs,elapsed);trace.overhead[name]=value;};
  const vocal=data=>{if(typeof data!=='string'||data.length>65536||!data.includes('vocal'))return null;
    try{const value=JSON.parse(data),body=value?.payload,packet=body?.payload?.packet;
      return value.event==='broadcast'&&body?.event==='vocal'&&packet?{from:body.payload.from,packet}:null;
    }catch{return null;}};
  const audio=()=>{const value=window.__islesV1?.remoteAudio();return value?{lastUpdateMs:value.lastUpdateMs,started:value.started,
    active:value.active,suppressed:value.suppressed,expired:value.expired,channels:value.channels,closed:value.closed,peers:value.peers}:null;};
  const NativeSocket=window.WebSocket,descriptor=Object.getOwnPropertyDescriptor(NativeSocket.prototype,'onmessage');
  let nextSocket=0;
  window.WebSocket=class extends NativeSocket {
    constructor(...args){super(...args);this.__deliverySocketV272=++nextSocket;}
    get onmessage(){return this.__deliveryHandlerV272??null;}
    set onmessage(handler){this.__deliveryHandlerV272=handler;descriptor.set.call(this,typeof handler==='function'?function(event){
      const entered=clock();
      try{return handler.call(this,event);}finally{
        const returned=clock(),observationStart=performance.now();
        try{const info=vocal(event.data);if(info)push('receives',{socket:this.__deliverySocketV272,entered,returned,...info,audio:audio(),
          paused:window.__islesV1?.paused()??null,hidden:document.hidden});}catch(error){push('errors',String(error?.stack??error));}
        measure('receiveAfterHandler',observationStart);
      }
    }:handler);}
    send(data){const entered=clock();let returnedNormally=false;
      try{const result=super.send(data);returnedNormally=true;return result;}finally{
        const returned=clock(),observationStart=performance.now();
        try{const info=vocal(data);if(info)push('sends',{socket:this.__deliverySocketV272,entered,returned,returnedNormally,...info});}
        catch(error){push('errors',String(error?.stack??error));}measure('sendAfterNative',observationStart);
      }
    }
  };
  const tasks=entries=>{for(const entry of entries)push('longtasks',{name:entry.name,startTime:entry.startTime,duration:entry.duration,
    startEpochMs:performance.timeOrigin+entry.startTime,endEpochMs:performance.timeOrigin+entry.startTime+entry.duration});};
  let observer=null;
  if(typeof PerformanceObserver==='function'&&PerformanceObserver.supportedEntryTypes.includes('longtask')){
    try{observer=new PerformanceObserver(list=>tasks(list.getEntries()));observer.observe({type:'longtask',buffered:true});trace.longtaskSupported=true;}
    catch(error){push('errors',String(error));}
  }
  window.__islesDeliveryTraceV272={report(){if(observer)tasks(observer.takeRecords());return{...trace,reportedAt:clock()};},
    close(){if(observer){tasks(observer.takeRecords());observer.disconnect();observer=null;}}};
}

const stamp=()=>{const nowMs=performance.now();return{nowMs,epochMs:performance.timeOrigin+nowMs,wallMs:Date.now()};};
const packetKey=(from,packet)=>JSON.stringify([from,packet?.session,packet?.revision,packet?.seq,packet?.action]);
/** Runtime observation of the historical relay, with its source left unchanged.
 * The data stamp belongs to the final TCP chunk needed by that decoder call;
 * socket.write is submission to Node's socket, not proof of browser arrival. */
function observeRelayV272(server) {
  const limit=64,trace={timeOrigin:performance.timeOrigin,decoded:[],writes:[],errors:[],dropped:{},overhead:{},sockets:[]};
  const sockets=new Map();let nextSocket=0,currentData=null,relay=null,originalPush=null,wrappedPush=null;
  const push=(name,item)=>{trace[name].push(item);if(trace[name].length>limit){trace[name].shift();trace.dropped[name]=(trace.dropped[name]??0)+1;}};
  const measure=(name,start)=>{const value=trace.overhead[name]??{count:0,totalMs:0,maxMs:0},elapsed=performance.now()-start;
    value.count++;value.totalMs+=elapsed;value.maxMs=Math.max(value.maxMs,elapsed);trace.overhead[name]=value;};
  const outgoingVocal=value=>{
    if(!Buffer.isBuffer(value)||value.length<2||value[0]!==0x81||(value[1]&0x80)!==0)return null;
    let length=value[1]&0x7f,offset=2;
    if(length===126){if(value.length<4)return null;length=value.readUInt16BE(2);offset=4;}
    if(length===127||length>65536||value.length!==offset+length)return null;
    const text=value.toString('utf8',offset);if(!text.includes('vocal'))return null;
    try{const frame=JSON.parse(text),body=frame?.payload,packet=body?.payload?.packet;
      return frame.event==='broadcast'&&body?.event==='vocal'&&packet?{from:body.payload.from,packet}:null;
    }catch{return null;}
  };
  const upgrade=(request,socket,head)=>{
    if(request.url!=='/realtime/v1/websocket')return;
    const record={socket:++nextSocket,connectedAt:stamp(),headBytes:head.length,dataCallbacks:0,dataBytes:0};
    push('sockets',record);const originalWrite=socket.write;
    const data=chunk=>{const start=performance.now();record.dataCallbacks++;record.dataBytes+=chunk.length;
      currentData={socket:record.socket,chunk:record.dataCallbacks,bytes:chunk.length,entered:stamp()};measure('dataEntry',start);};
    const wrappedWrite=function(...args){const entered=stamp();let result,returnedNormally=false;
      try{result=Reflect.apply(originalWrite,this,args);returnedNormally=true;return result;}finally{
        const returned=stamp(),observationStart=performance.now();
        try{const info=outgoingVocal(args[0]);if(info)push('writes',{socket:record.socket,key:packetKey(info.from,info.packet),entered,returned,
          returnedNormally,acceptedWithoutBackpressure:result===true,writableLength:socket.writableLength,...info});}
        catch(error){push('errors',String(error?.stack??error));}measure('writeAfterNative',observationStart);
      }
    };
    socket.prependListener('data',data);socket.write=wrappedWrite;sockets.set(socket,{data,originalWrite,wrappedWrite});
  };
  server.prependListener('upgrade',upgrade);
  return {
    attach(value){relay=value;originalPush=relay.messages.push;wrappedPush=function(...messages){
      const decodedAt=stamp(),result=Reflect.apply(originalPush,this,messages),observationStart=performance.now();
      try{for(const message of messages)if(message.event==='vocal')push('decoded',{key:packetKey(message.from,message.payload?.packet),
        data:currentData?{...currentData}:null,decodedAt,from:message.from,bytes:message.bytes,packet:message.payload?.packet});}
      catch(error){push('errors',String(error?.stack??error));}measure('decodedObservation',observationStart);return result;
    };relay.messages.push=wrappedPush;},
    report:()=>({...trace,reportedAt:stamp()}),
    close(){server.removeListener('upgrade',upgrade);if(relay&&relay.messages.push===wrappedPush)relay.messages.push=originalPush;
      for(const [socket,entry]of sockets){socket.removeListener('data',entry.data);if(socket.write===entry.wrappedWrite)socket.write=entry.originalWrite;}sockets.clear();},
  };
}

const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,process.env.ISLES_DELIVERY_REPORT_DIR??'production/continuity-20261208-v272/vocal-delivery-diagnostic');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),sourceSha256={};
await mkdir(out,{recursive:true});
const bundle=await build({absWorkingDir:root,entryPoints:{game:'tests/browser/isles-multiclient-v269.fixture.tsx',peer:'tests/browser/isles-vocal-peer-v270.fixture.ts'},bundle:true,write:false,
  platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outdir:'fixture',loader:{'.module.css':'local-css'},external:['/game/*'],
  plugins:[{name:'capture-sources',setup(builder){builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/},async args=>{
    if(!args.path.startsWith(root)||args.path.includes('node_modules'))return;const bytes=await readFile(args.path);sourceSha256[relative(root,args.path)]=sha(bytes);
    return{contents:bytes,loader:args.path.endsWith('.module.css')?'local-css':extname(args.path)==='.mjs'?'js':extname(args.path).slice(1)};});}}],
  define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},logLevel:'silent'});
for(const file of ['scripts/diagnose-isles-vocal-delivery-v272.mjs','scripts/qa-isles-runtime-observer-v272.mjs',
  'scripts/qa-isles-admission-coordinator-v272.mjs','scripts/qa-isles-realtime-relay-v269.mjs',
  'scripts/qa-native-public-server-v94-20261203.mjs','scripts/qa-native-audio-server-20261208.mjs','scripts/serve-isles-room-v1.mjs']){
  sourceSha256[file]=sha(await readFile(resolve(root,file)));
}
const native=createPinnedNativePublicServerV94({root}),audio=await createPinnedNativeAudioServer20261208({root});
const outputs=new Map(bundle.outputFiles.map(file=>['/'+file.path.split('/').pop(),file.contents]));
const server=createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;
  if(outputs.has(pathname)){res.writeHead(200,{'content-type':pathname.endsWith('.css')?'text/css':'text/javascript'});res.end(outputs.get(pathname));return;}
  if(pathname==='/'||pathname==='/peer'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});
    res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Isles · livraison vocale V272</title><link rel="stylesheet" href="/game.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/${pathname==='/peer'?'peer':'game'}.js"></script></html>`);return;}
  if(await audio.serve(req,res)||await native.serve(req,res))return;res.writeHead(404);res.end();});
const transportObserver=observeRelayV272(server),relay=attachIslesRealtimeRelayV269(server);transportObserver.attach(relay);
const report={schema:1,status:'DIAGNOSTIC_INCOMPLETE',createdAt:new Date().toISOString(),scope:'One vocal publication through one full IslesMode observer and one lightweight real Realtime client.',
  arrangements:['Same fixtures, native assets/audio, viewport 1000x760 DPR1 and Chromium options as qa-isles-vocal-v272.mjs.',
    'One coordinator request after a newly completed production render; no retries and no captures before, during or after the measurement.',
    'No app source, packet, clock, admission limit, stream radius, quality or render scheduling changes.',
    'QA wrappers preserve native send/write calls, arguments, return values and exceptions. Observations occur after forwarding except entry timestamps.',
    'All relative segments use one monotonic clock. Cross-process segments use explicit performance.timeOrigin + performance.now epochs.'],
  limitations:['socket.write records submission to Node, not an acknowledgement of browser receipt.',
    'The server data timestamp is callback entry for the final chunk needed to decode the frame; queueing before that callback is not measured separately.',
    'Observer callback entry does not reveal when bytes reached the browser network service. An overlapping longtask is evidence of main-thread occupation, not an exact network-arrival timestamp.',
    'Epoch clocks are recorded, not adjusted. Clock-order contradictions prevent segment attribution.',
    'A refused voice is a valid diagnostic observation. This report is never a gameplay PASS or a performance certification.'],
  sourceSha256,bundles:Object.fromEntries([...outputs].map(([key,bytes])=>[key,sha(bytes)])),errors:[],warnings:[],crashes:[],cleanup:{},changedDuringRun:[]};
let browser,game,peer,failure,measurementComplete=false;
const state=()=>game.evaluate(()=>{const value=window.__islesV1;return value?{actor:value.actor(),paused:value.paused(),hidden:document.hidden,
  audio:value.remoteAudio(),stats:value.stats(),peers:value.remotePresentation(),native:value.hunterVisuals(),timing:value.timing()}:null;});
try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage',
    '--autoplay-policy=no-user-gesture-required','--in-process-gpu','--no-zygote','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']});report.browser=browser.version();
  const context=await browser.newContext({viewport:{width:1000,height:760},deviceScaleFactor:1});
  // One ordered script: Playwright does not promise ordering of separate init scripts.
  await context.addInitScript({content:`(${installIslesDeliveryObserverV272.toString()})();\n(${installIslesRuntimeObserverV272.toString()})({label:'delivery-diagnostic'});\n(${installIslesAdmissionCoordinatorV272.toString()})();`});
  game=await context.newPage();peer=await context.newPage();
  for(const [name,page]of [['observer',game],['peer',peer]]){
    page.setDefaultTimeout(15000);page.on('pageerror',error=>report.errors.push({page:name,error:error.message}));
    page.on('crash',()=>report.crashes.push({page:name,at:stamp()}));
    page.on('console',message=>{if(message.type()==='error')report.errors.push({page:name,error:message.text()});if(message.type()==='warning')report.warnings.push({page:name,error:message.text()});});native.observe(page,origin);
  }
  await peer.goto(origin+'/peer');await peer.waitForFunction(()=>window.islesVocalPeerQA?.state().status==='open');
  await game.goto(origin+'/?hunter=a');await game.locator('[data-isles-room-name]').fill('Observateur V270');await game.locator('[data-isles-room-code]').fill('K7M2QX');await game.locator('[data-isles-room-join]').click();
  await game.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.room()?.status==='open',null,{timeout:240000});
  await game.bringToFront();report.setup={initialPaused:(await state()).paused};
  if(report.setup.initialPaused)await game.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
  await game.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();
  const base=(await state()).actor;await peer.evaluate(value=>window.islesVocalPeerQA.place({x:value.x+5,y:value.y,z:value.z}),base);
  await game.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===1,null,{timeout:240000});
  await game.keyboard.press('KeyL');await game.waitForTimeout(1000);
  report.before=await state();assert.equal(report.before.paused,false);assert.equal(report.before.hidden,false);
  assert.equal(report.before.stats.hunterMissing,0);assert.equal(report.before.stats.nativeRemoteMissing,0);assert.equal(report.before.audio.active,0);
  assert.equal(report.before.peers.peers[0]?.view?.profile?.appearance?.bodyMorphId,'feral');
  console.log('Diagnostic ready: original scene/profile, one coordinator publication next.');
  report.publication=await game.evaluate(()=>window.__islesAdmissionCoordinatorV272.start('roar'));
  assert.equal(report.publication.sent,true);assert.equal(report.publication.packet?.action,'start');
  await game.waitForFunction(packet=>window.__islesDeliveryTraceV272.report().receives.some(item=>item.packet.session===packet.session&&item.packet.seq===packet.seq),report.publication.packet);
  const afterReceiveRender=await game.evaluate(()=>{const observed=window.__islesRuntimeTraceV272.lastObservedUpdate();return{generation:observed.renderGeneration,index:observed.renderIndex};});
  await game.waitForFunction(previous=>{const observed=window.__islesRuntimeTraceV272.lastObservedUpdate();return observed&&observed.renderGeneration===previous.generation&&observed.renderIndex>=previous.index+3;},afterReceiveRender);
  report.after=await state();report.followingRenders={required:3,from:afterReceiveRender,to:await game.evaluate(()=>{const observed=window.__islesRuntimeTraceV272.lastObservedUpdate();return{generation:observed.renderGeneration,index:observed.renderIndex};})};
  measurementComplete=true;
}catch(error){failure=error;report.failure=String(error?.stack??error);console.error(report.failure);}
finally{
  for(const [name,page]of [['observer',game],['peer',peer]]){
    if(!page)continue;
    try{const traces=await page.evaluate(()=>({delivery:window.__islesDeliveryTraceV272?.report(),runtime:window.__islesRuntimeTraceV272?.report(),admission:window.__islesAdmissionCoordinatorV272?.report()}));
      (report.browserTraces??={})[name]=traces;
    }catch(error){report.errors.push({page:name,stage:'collect trace',error:String(error)});}
  }
  report.relay=transportObserver.report();
  try{
    const sender=report.browserTraces?.peer?.delivery?.sends??[],receiver=report.browserTraces?.observer?.delivery?.receives??[];
    assert.equal(sender.length,1,'exactly one source vocal send');assert.equal(sender[0].packet.action,'start');assert.equal(sender[0].returnedNormally,true);
    const sent=sender[0],key=packetKey(sent.from,sent.packet),decoded=report.relay.decoded.filter(item=>item.key===key),writes=report.relay.writes.filter(item=>item.key===key),received=receiver.filter(item=>packetKey(item.from,item.packet)===key);
    assert.equal(decoded.length,1,'one real relay decode');assert.equal(writes.length,1,'one relay destination write');assert.equal(received.length,1,'one observer callback');
    assert.ok(decoded[0].data,'server callback-entry timestamp must exist');
    const read=decoded[0],write=writes[0],arrival=received[0],taskStart=sent.entered.epochMs,taskEnd=arrival.entered.epochMs;
    assert.ok(arrival.audio&&Number.isFinite(arrival.audio.lastUpdateMs),'actual observer audio-update timestamp must exist');
    const rawSegments={senderSendToServerDataEpochMs:read.data.entered.epochMs-sent.entered.epochMs,
      serverDataToDecodedMs:read.decodedAt.nowMs-read.data.entered.nowMs,serverDecodedToWriteMs:write.entered.nowMs-read.decodedAt.nowMs,
      serverWriteToObserverCallbackEpochMs:arrival.entered.epochMs-write.entered.epochMs,
      observerCallbackToAudioUpdateMs:arrival.audio.lastUpdateMs-arrival.entered.nowMs};
    const backwards=Object.entries(rawSegments).filter(([,value])=>Number.isFinite(value)&&value<-.5).map(([name,value])=>({name,value}));
    const taskOverlaps=(report.browserTraces.observer.delivery.longtasks??[]).filter(task=>task.startEpochMs<taskEnd&&task.endEpochMs>taskStart);
    const spans=[['sender_send_to_server_data',rawSegments.senderSendToServerDataEpochMs],['inside_relay_callback',rawSegments.serverDataToDecodedMs+rawSegments.serverDecodedToWriteMs],['server_write_to_observer_callback',rawSegments.serverWriteToObserverCallbackEpochMs]];
    const largest=spans.reduce((best,item)=>item[1]>best[1]?item:best);
    const coordinator=(report.browserTraces.observer.admission?.vocals??[]).find(item=>packetKey(item.from,item.packet)===key);
    report.delivery={key,packet:sent.packet,boundaries:{senderSend:sent.entered,senderReturned:sent.returned,serverData:read.data,
      relayDecoded:read.decodedAt,serverWrite:write.entered,serverWriteReturned:write.returned,observerCallback:arrival.entered,observerCallbackReturned:arrival.returned},
      segments:rawSegments,totalSendToObserverEpochMs:taskEnd-taskStart,mappedAgeAtObserverMs:coordinator?.mappedAgeMs??null,
      clockOrderingIssues:backwards,largestObservedInterval:backwards.length?null:{name:largest[0],milliseconds:largest[1]},
      observerLongtaskSupported:report.browserTraces.observer.delivery.longtaskSupported,overlappingObserverLongtasks:taskOverlaps,
      audioAfterCallback:arrival.audio,audioStartedDelta:(report.after?.audio?.started??report.before?.audio?.started??0)-(report.before?.audio?.started??0),
      admittedAudibly:(report.after?.audio?.started??0)>(report.before?.audio?.started??0),
      interpretation:backwards.length?'Clock ordering contradicts cross-process attribution; cause unknown.':
        'Intervals locate observed delay boundaries only. Server write to callback includes transport and browser scheduling; longtask overlap alone cannot separate their exact portions.'};
  }catch(error){measurementComplete=false;report.correlationError=String(error?.stack??error);}
  if(game){try{
    const running=await game.evaluate(()=>!!window.__islesV1);
    if(running){await game.evaluate(()=>{window.__deliveryDisposedStatsV272=window.__islesV1.stats;window.__deliveryDisposedAudioV272=window.__islesV1.remoteAudio;});
      await game.getByRole('button',{name:'Quitter',exact:true}).click();await game.locator('[data-isles-hub-v1]').waitFor();
      report.cleanup.observer=await game.evaluate(()=>({resources:window.__deliveryDisposedStatsV272().resources,audio:window.__deliveryDisposedAudioV272(),campaignUnchanged:localStorage.getItem('yautja-long-hunt.save')===window.__islesCampaignBefore}));}
  }catch(error){report.cleanup.observerError=String(error);}}
  if(peer){try{await peer.evaluate(()=>window.islesVocalPeerQA?.dispose());report.cleanup.peerDisposed=true;}catch(error){report.cleanup.peerError=String(error);}}
  for(const page of [game,peer])if(page)try{await page.evaluate(()=>{window.__islesAdmissionCoordinatorV272?.close();window.__islesDeliveryTraceV272?.close();});}catch{}
  try{await browser?.close();report.cleanup.browserClosed=!!browser;}catch(error){report.cleanup.browserError=String(error);}
  transportObserver.close();relay.close();
  await new Promise(ok=>server.close(ok));report.cleanup.serverClosed=true;
  report.nativeAssets=native.evidence();report.nativeAudio=audio.evidence();
  try{native.assertSuccessful();audio.assertSuccessful();}catch(error){report.errors.push({stage:'native resources',error:String(error)});}
  if(measurementComplete){
    const cleaned=report.cleanup.observer;
    if(!cleaned?.resources?.closed||cleaned.resources.resources!==0||cleaned.resources.scopes!==0||
      !cleaned.audio?.closed||cleaned.audio.channels!==0||cleaned.audio.slots!==0||!cleaned.campaignUnchanged||
      !report.cleanup.peerDisposed||!report.cleanup.browserClosed||!report.cleanup.serverClosed){
      report.errors.push({stage:'cleanup',error:'Expected observer resources/audio, peer, browser and server cleanup was not confirmed.'});
    }
  }
  for(const [file,hash]of Object.entries(sourceSha256)){
    try{if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);}catch{report.changedDuringRun.push(file);}
  }
  const observationErrors=[report.browserTraces?.observer?.delivery,report.browserTraces?.peer?.delivery,report.browserTraces?.observer?.runtime,report.browserTraces?.peer?.runtime,report.relay].flatMap(trace=>trace?.errors??[]);
  if(observationErrors.length)report.errors.push({stage:'instrumentation',errors:observationErrors});
  report.status=measurementComplete&&!failure&&!report.errors.length&&!report.crashes.length&&!report.changedDuringRun.length?'DIAGNOSTIC_COMPLETE':'DIAGNOSTIC_INCOMPLETE';
  report.finishedAt=new Date().toISOString();await writeFile(resolve(out,'verification.json'),JSON.stringify(report)+'\n');
}
console.log(JSON.stringify({status:report.status,delivery:report.delivery?{segments:report.delivery.segments,mappedAgeAtObserverMs:report.delivery.mappedAgeAtObserverMs,
  largestObservedInterval:report.delivery.largestObservedInterval,admittedAudibly:report.delivery.admittedAudibly}:null,errors:report.errors.length,warnings:report.warnings.length,output:out}));
if(report.status!=='DIAGNOSTIC_COMPLETE')process.exitCode=1;
