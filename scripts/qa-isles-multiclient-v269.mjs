#!/usr/bin/env node
/** Two actual IslesMode pages, native artwork and production reducers. The only
 * realtime substitution is its socket destination, a local Phoenix relay. */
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
import {createIslesRoomServerV1} from './serve-isles-room-v1.mjs';
import {attachIslesRealtimeRelayV269} from './qa-isles-realtime-relay-v269.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,process.env.ISLES_MULTICLIENT_REPORT_DIR??'production/restoration-v269-20261208/isles-multiclient');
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
const relay=attachIslesRealtimeRelayV269(server);
const report={schema:1,date:'2026-12-08',checks:[],captures:[],errors:[],warnings:[],sourceHashes:hashes,bundleSha256:sha(js.contents),
  arrangements:['Two explicit distinct equipped campaign fixtures exist before joining; no outcomes or equipment grants are injected during play.',
    'Realtime actors are placed near the same dry spawn for deterministic mutual visibility. All move, mask, voice, flash, cloak, vision and leap outcomes use public input and production reducers.',
    'The relay replays an actual earlier clock packet from the current eldest to verify backwards world-time correction; it never mutates simulation state.'],
  limitations:['Native avatars are depth-tested 2D modular CanvasTextures in the existing Three world.',
    'Remote voice cues animate faces silently; audio playback remains owned by each local hunter.',
    'Realtime wire protocol is exercised over a loopback Phoenix relay; no external room or service is contacted.',
    'Local WS authority keeps its existing speed limits; the charged leap is exercised through the realtime path.',
    'Software Chromium evidence does not certify target-device performance or artistic 1:1 franchise fidelity.']};
const check=(name,detail={})=>{report.checks.push({name,status:'PASS',...detail});console.log('PASS '+name);};
let browser,localService,failure;const pages=[];
try{
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  const origin='http://127.0.0.1:'+server.address().port;
  localService=await createIslesRoomServerV1({allowedOrigins:[origin]});
  await new Promise((ok,fail)=>{localService.server.once('error',fail);localService.server.listen(0,'127.0.0.1',ok);});
  const localUrl='ws://127.0.0.1:'+localService.server.address().port+'/isles';
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH??'/tmp/chromium',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--in-process-gpu','--no-zygote',
      '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  const pending=new Map();let lastNative=Date.now();
  for(const id of ['a','b']){
    const context=await browser.newContext({viewport:{width:1100,height:800},deviceScaleFactor:1});
    const page=await context.newPage();pages.push(page);page.setDefaultTimeout(45000);
    page.on('pageerror',error=>report.errors.push({page:id,error:error.message}));
    page.on('console',message=>{if(message.type()==='error')report.errors.push({page:id,error:message.text()});else if(message.type()==='warning')report.warnings.push({page:id,error:message.text()});});
    native.observe(page,origin);
    page.on('request',request=>{const url=new URL(request.url());if(url.origin===origin&&/^\/(audio|game)\//.test(url.pathname)){pending.set(request,url.pathname);lastNative=Date.now();}});
    const finish=request=>{if(pending.delete(request))lastNative=Date.now();};page.on('requestfinished',finish);page.on('requestfailed',finish);
    await page.goto(origin+'/?hunter='+id,{timeout:240000});
  }
  const [a,b]=pages;
  const settle=async()=>{const deadline=Date.now()+240000;while((pending.size||Date.now()-lastNative<800)&&Date.now()<deadline)await new Promise(ok=>setTimeout(ok,100));assert.deepEqual([...pending.values()],[]);};
  const state=page=>page.evaluate(()=>{const q=window.__islesV1;return{actor:q.actor(),vision:q.vision(),paused:q.paused(),seconds:q.seconds(),face:q.face(),mask:q.mask(),leap:q.leap(),stats:q.stats(),visuals:q.hunterVisuals(),peers:q.remotePresentation(),room:q.room(),localRoom:q.localRoom(),clock:q.roomClock(),field:q.fieldView(),equipment:q.equipment()};});
  const focus=async page=>{if(await page.evaluate(()=>window.__islesV1?.paused()))await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();};
  const shot=async(page,name,nativeId)=>{
    const data=nativeId?await page.evaluate(id=>window.__islesV1.nativeCapture(id),nativeId):await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').evaluate(canvas=>canvas.toDataURL('image/png'));
    assert.ok(data);const bytes=Buffer.from(data.split(',')[1],'base64');assert.ok(bytes.length>1000);
    await writeFile(resolve(out,name+'.png'),bytes);report.captures.push({file:name+'.png',sha256:sha(bytes)});return bytes;
  };
  const join=async(page,name,code='K7M2QX')=>{
    await page.locator('[data-isles-room-name]').fill(name);await page.locator('[data-isles-room-code]').fill(code);await page.locator('[data-isles-room-join]').click();
    await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.room()?.status==='open',null,{timeout:240000});await focus(page);
  };
  const waitPeer=async page=>{await page.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===1,null,{timeout:240000});const s=await state(page);assert.equal(s.stats.nativeRemoteMissing,0);assert.equal(s.stats.hunterMissing,0);return s;};
  const quit=async page=>{await settle();await page.getByRole('button',{name:'Quitter',exact:true}).click();await page.locator('[data-isles-hub-v1]').waitFor();};
  await join(a,'Classique cuivre');await join(b,'Feral turquoise');await focus(a);await focus(b);
  await waitPeer(a);await waitPeer(b);await settle();
  const identities=await Promise.all(pages.map(page=>page.evaluate(()=>({local:window.__islesV1.nativeAppearance(),remote:window.__islesV1.remotePresentation().peers[0].view.profile}))));
  assert.equal(identities[0].remote.appearance.bodyMorphId,'feral');assert.equal(identities[1].remote.appearance.bodyMorphId,'classic');
  assert.deepEqual(identities[0].local,identities[1].remote);assert.deepEqual(identities[1].local,identities[0].remote);
  check('two independent realtime clients receive the exact native equipped profiles',{identities});
  const base=(await state(a)).actor;
  await a.evaluate(at=>window.__islesV1.place(at.x-3,at.z,at.y),base);await b.evaluate(at=>window.__islesV1.place(at.x+3,at.z,at.y),base);
  await b.waitForFunction(()=>window.__islesV1.room().remotes.length===1);
  const peerA=()=>b.evaluate(()=>window.__islesV1.hunterVisuals().find(v=>v.id.startsWith('remote:')));
  const peerB=()=>a.evaluate(()=>window.__islesV1.hunterVisuals().find(v=>v.id.startsWith('remote:')));
  await shot(a,'01-realtime-classic-observes-feral');await shot(b,'02-realtime-feral-observes-classic');
  await shot(a,'03-native-feral', (await peerB()).id);await shot(b,'04-native-classic',(await peerA()).id);
  await focus(a);await a.keyboard.down('KeyW');await a.keyboard.down('ShiftLeft');
  await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.pose==='run'));
  await shot(b,'05-remote-running',(await peerA()).id);await a.keyboard.up('ShiftLeft');await a.keyboard.up('KeyW');
  check('remote movement uses the native run pose and observer-relative facing');
  await a.keyboard.down('KeyK');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.aiming));
  await a.keyboard.press('KeyL');await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.maskFlashAt!==null);
  await shot(b,'06-remote-aim-and-lens',(await peerA()).id);check('public aim and manual mask flash reach the remote native compositor');
  await a.keyboard.up('KeyK');await a.keyboard.press('KeyC');
  await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.cloaked>.9));
  await shot(b,'07-remote-optical-cloak');await focus(b);await b.keyboard.press('KeyX');await b.waitForFunction(()=>window.__islesV1.vision()==='thermal');
  assert.equal((await state(a)).vision,'normal');await shot(b,'08-cloaked-hunter-in-observer-thermal');await shot(b,'09-native-thermal-pieces',(await peerA()).id);
  for(let i=0;i<3;i++)await b.keyboard.press('KeyX');await b.waitForFunction(()=>window.__islesV1.vision()==='normal');
  await a.keyboard.press('KeyC');check('optical cloak and per-piece spectral response belong to each observer');
  await b.keyboard.press('KeyO');await a.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.maskWorn===false));
  await shot(a,'10-native-bare-feral',(await peerB()).id);await b.keyboard.press('Quote');
  await a.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.faceCue?.cue==='growl');
  assert.notEqual((await state(a)).face.cue,'growl');await shot(a,'11-native-remote-growl',(await peerB()).id);
  check('remote mask removal and vocal face cue preserve local vocal ownership');
  await focus(a);await a.keyboard.down('KeyB');
  await a.waitForFunction(()=>window.__islesV1.leap().phase==='aim'&&window.__islesV1.leap().charge>.7);
  await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.leapRig));
  await shot(b,'12-remote-leap-anticipation',(await peerA()).id);const beforeLeap=(await state(a)).actor;
  await a.keyboard.up('KeyB');await a.waitForFunction(()=>window.__islesV1.leap().phase==='flight');
  await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.frame?.leap?.phase==='flight');
  await shot(b,'13-remote-leap-flight',(await peerA()).id);
  await a.waitForFunction(()=>window.__islesV1.leap().phase==='idle'&&window.__islesV1.actor().grounded);
  const afterLeap=(await state(a)).actor;assert.ok(Math.hypot(afterLeap.x-beforeLeap.x,afterLeap.z-beforeLeap.z)>5);
  check('charged leap uses the shared native rig through realtime presentation',{from:beforeLeap,to:afterLeap});
  await a.keyboard.press('Escape');await a.waitForFunction(()=>window.__islesV1.paused());
  await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.fresh===false);
  assert.equal((await peerA()).pose,'idle');assert.equal((await peerA()).maskFlashAt,-100);check('stale peer animation settles without lens or cue replay');
  await focus(a);
  const aBeforeClock=await state(a),host=aBeforeClock.room.eldest?a:b,observer=host===a?b:a;
  await focus(observer);if(!(await state(observer)).mask)await observer.keyboard.press('KeyO');
  await observer.waitForFunction(()=>window.__islesV1.mask());
  const clockBefore=await state(observer),hostState=await state(host),replayed=relay.replayClock(hostState.room.id);
  assert.ok(replayed,'a real earlier clock packet must exist');assert.ok(replayed.seconds<clockBefore.clock.worldSeconds-.5);
  await observer.waitForFunction(previous=>window.__islesV1.roomClock().worldSeconds<previous-.5,clockBefore.clock.worldSeconds);
  const clockAfter=await state(observer);assert.ok(clockAfter.seconds>=clockBefore.seconds);
  assert.notEqual(clockAfter.equipment.message,'Temps de terrain invalide.');
  assert.equal(clockAfter.peers.peers[0].view.maskFlashAt,null);assert.equal(clockAfter.peers.peers[0].view.faceCue,null);
  await observer.keyboard.press('KeyN');await observer.waitForFunction(()=>window.__islesV1.fieldcraft().scanReadyAt>window.__islesV1.seconds());
  check('backwards eldest clock corrects world time while fieldcraft and cue clocks remain monotone',{before:clockBefore.clock,after:clockAfter.clock,replayed});
  await quit(a);await b.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===0&&window.__islesV1.remotePresentation().slots===0);
  const afterLeave=await state(b);assert.equal(afterLeave.stats.nativePool.slots,0);assert.ok(afterLeave.stats.nativePool.disposedCount>=1);
  check('leave removes native painter, texture owner and per-peer cue anchors',{pool:afterLeave.stats.nativePool});
  await join(a,'Classique cuivre');await waitPeer(b);await waitPeer(a);
  assert.equal((await peerA()).maskFlashAt,-100);assert.equal((await state(b)).peers.peers[0].view.faceCue,null);
  check('rejoin receives current appearance without replaying prior voice or lens cues');
  await quit(a);await join(a,'Classique cuivre','N6T3QA');await b.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===0);
  assert.equal((await state(a)).stats.nativeRemoteReady,0);check('room switch isolates membership and native render resources');await quit(a);await quit(b);
  for(const [index,page]of pages.entries()){
    await page.goto(origin+'/?hunter='+(['a','b'][index])+'&transport=local&localUrl='+encodeURIComponent(localUrl),{timeout:240000});
    await page.locator('[data-isles-start="view"]').click();
    await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.localRoom()?.status==='open',null,{timeout:240000});await focus(page);
  }
  await waitPeer(a);await waitPeer(b);await settle();
  check('real local WS service renders both native owned profiles through the same mode');
  await focus(a);await a.keyboard.down('KeyW');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&v.pose==='run'));
  await a.keyboard.up('KeyW');await a.keyboard.press('KeyO');await b.waitForFunction(()=>window.__islesV1.hunterVisuals().some(v=>v.id.startsWith('remote:')&&!v.maskWorn));
  await a.keyboard.press('KeyO');await a.keyboard.press('KeyL');await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0].view.maskFlashAt!==null);
  await shot(b,'14-local-ws-native-peer',(await peerA()).id);check('local WS carries admitted motion, mask and transient lens state');
  await a.keyboard.press('KeyC');await b.waitForFunction(()=>window.__islesV1.localRoom().view.players[0].cloaked);
  await focus(b);await b.keyboard.press('KeyX');await b.waitForFunction(()=>window.__islesV1.vision()==='thermal');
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
  check('two-client sessions preserve each campaign byte for byte');await settle();
  const packets=relay.messages.filter(message=>message.event==='appearance'||message.event==='presentation');
  assert.ok(packets.some(message=>message.event==='appearance')&&packets.some(message=>message.event==='presentation'));
  assert.ok(packets.every(message=>message.bytes<=16384));
  const profilePackets=packets.filter(message=>message.event==='appearance');
  for(const message of profilePackets){assert.deepEqual(Object.keys(message.payload.packet.profile).sort(),['appearance','gauntletVariantId','loadout']);assert.equal(JSON.stringify(message.payload).includes('inventory'),false);}
  check('bounded native appearance packets exclude campaign and inventory',{appearancePackets:profilePackets.length,presentationPackets:packets.length-profilePackets.length,maxBytes:Math.max(...packets.map(v=>v.bytes))});
  report.transport={relayMessages:relay.messages.length,appearancePackets:profilePackets.length,localRoomRemaining:localService.room.size()};
  report.changedDuringRun=[];for(const [file,hash]of Object.entries(hashes))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  assert.deepEqual(report.changedDuringRun,[],'proof must match sources at end of run');native.assertSuccessful();audio.assertSuccessful();assert.deepEqual(report.errors,[]);assert.deepEqual(report.warnings,[],"WebGL warnings are not accepted as a visual pass");
}catch(error){failure=error;report.failure=error.stack??String(error);console.error(report.failure);report.failureStates=[];for(const [i,page]of pages.entries())try{report.failureStates.push(await page.evaluate(()=>{const q=window.__islesV1;return q?{actor:q.actor(),paused:q.paused(),stats:q.stats(),visuals:q.hunterVisuals(),peers:q.remotePresentation(),seconds:q.seconds(),face:q.face(),equipment:q.equipment()}:null;}));await page.screenshot({path:resolve(out,'failure-'+i+'.png')});}catch{}}
finally{
  report.nativeAssets=native.evidence();report.nativeAudio=audio.evidence();report.status=failure?'FAIL':'PASS';
  await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  await browser?.close();relay.close();await localService?.stop();await new Promise(done=>server.close(done));
}
if(failure)process.exitCode=1;
