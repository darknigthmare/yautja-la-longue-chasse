#!/usr/bin/env node
/** Two production IslesPlay pages and the real loopback room. The visible cycle
 * uses public controls; head damage, placement and the foreign recovery attempt
 * are declared QA arrangements, never live enemy combat or played travel. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,relative,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build,stop} from 'esbuild';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
import {createIslesRoomServerV1} from './serve-isles-room-v1.mjs';

/** ISLES-HUD-BIOMASK-V2: on-demand panels live in drawers; open one through its rail button (no-op when already open or in the full HUD). */
const openHudDrawer = async (target, id) => { if (await target.locator('[data-isles-play-v1]').getAttribute('data-isles-hud-drawer') !== id && await target.locator('[data-isles-play-v1]').getAttribute('data-isles-hud-layout') === 'biomask') await target.locator(`[data-isles-hud-drawer-toggle=${id}]`).click(); };
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=resolve(root,process.env.ISLES_BIOMASK_PEER_OUTPUT??'production/biomask-lifecycle-v3/network-browser');
const twoUi=process.env.ISLES_BIOMASK_TWO_UI==='1';
const probeOnly=process.env.ISLES_BIOMASK_PROBE_ONLY==='1';
const audioV4=process.env.ISLES_BIOMASK_AUDIO_V4==='1';
if(audioV4&&(twoUi||probeOnly))throw Error('The V4 physical-audio recipe uses the production Node owner and one real browser.');
await mkdir(out,{recursive:true});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),sources={};
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/isles-biomask-peer-v3.fixture.tsx'],bundle:true,write:false,
  format:'iife',platform:'browser',target:'es2022',minify:true,outfile:'/tmp/isles-biomask-peer/fixture.js',logLevel:'silent',external:['/game/*'],
  define:{'process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"','process.env.NODE_ENV':'"production"'},
  plugins:[{name:'record-current-runtime',setup(b){b.onLoad({filter:/\.(tsx?|jsx?|json|css)$/},args=>{
    if(!args.path.startsWith(root+'/')||args.path.includes('/node_modules/'))return;
    const bytes=readFileSync(args.path);sources[relative(root,args.path)]=sha(bytes);
    const ext=args.path.split('.').pop();return{contents:bytes,loader:ext==='css'?(args.path.endsWith('.module.css')?'local-css':'css'):ext};
  });}},{name:'case-sensitive-biomask-modules',setup(b){b.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,args.path+(args.path.endsWith('/BiomaskEditions')?'.tsx':'.ts'))}));}}]});
const js=bundle.outputFiles.find(file=>file.path.endsWith('.js')),css=bundle.outputFiles.find(file=>file.path.endsWith('.css'));
await stop();
console.log(`Compiled actual client (${js.contents.byteLength} bytes, ${Object.keys(sources).length} source hashes)`);
const native=createPinnedNativePublicServerV94({root}),head=native.evidence().sourceCommit,audioCache=new Map(),audioAssets=[];
const server=createServer(async(req,res)=>{
  const path=(req.url??'/').split('?')[0];
  if(/^\/audio\/[a-zA-Z0-9._/-]+$/.test(path)&&!path.split('/').includes('..')){
    try{let bytes=audioCache.get(path);if(!bytes){bytes=execFileSync('git',['show',`${head}:public${path}`],{cwd:root,maxBuffer:32*1024*1024,stdio:['ignore','pipe','ignore']});audioCache.set(path,bytes);audioAssets.push({path:'public'+path,bytes:bytes.length,sha256:sha(bytes)});}
      res.writeHead(200,{'content-type':path.endsWith('.json')?'application/json':path.endsWith('.ogg')?'audio/ogg':path.endsWith('.wav')?'audio/wav':'audio/mpeg'});res.end(bytes);
    }catch{res.writeHead(404);res.end();}return;
  }
  if(await native.serve(req,res))return;
  if(!['/','/fixture.js','/fixture.css'].includes(path)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'content-type':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'});
  res.end(path==='/fixture.js'?js.contents:path==='/fixture.css'?css?.contents??'':'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#101b19;color:#dfeadc;font:14px system-ui}#root{min-height:100vh}</style><div id="root"></div><script src="/fixture.js"></script></html>');
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin=`http://127.0.0.1:${server.address().port}`,service=await createIslesRoomServerV1({allowedOrigins:[origin],preyWanders:false});
await stop();
const ownerEntry='export * from "./app/game/isles/islesNetClientV1";export * from "./app/game/isles/islesBiomaskV1";export * from "./app/game/systems/biomaskLifecycleV1";export * from "./app/game/isles/islesBiomaskSfxV4";';
const ownerBundle=await build({stdin:{contents:ownerEntry,resolveDir:root,loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const G=await import('data:text/javascript;base64,'+Buffer.from(ownerBundle.outputFiles[0].text).toString('base64'));
for(const file of ['scripts/qa-isles-biomask-peer-v3.mjs','scripts/serve-isles-room-v1.mjs'])sources[file]=sha(readFileSync(resolve(root,file)));
// Both browser and relay modules are already materialized. Release the Go
// compiler before starting two native WebGL clients in this bounded runner.
await stop();
await new Promise(done=>service.server.listen(0,'127.0.0.1',done));
const room=`ws://127.0.0.1:${service.server.address().port}/isles`;
const report={schema:1,startedAt:new Date().toISOString(),head,
  scope:probeOnly?'Isolated real native painter copy diagnostic, with symmetric Canvas readbacks; no gameplay or transport is exercised in this diagnostic.':twoUi?'Two production IslesPlay clients and the real loopback service.':'One real IslesMode browser observer and a production NetClientV1 Node owner, real loopback WebSocket service, real Isles lifecycle commands at1/60s and original native rendering.',
  arrangements:[twoUi?'Two pages share a Chromium context; each owns a distinct JavaScript realm, campaign fixture, profile store and real WebSocket client.':'The Node owner runs the real Isles biomask adapter with declared contact/position inputs. It has no substitute renderer or second UI. Its outgoing packets come only from the production NetClientV1.'],
  limitations:['Test-island room, not an external Supabase deployment. Realtime protocol is verified separately with production clients.',
    'Head contacts use the explicit QA adapter. Recovery positioning and the foreign-player attempt through the actual local command gate are declared arrangements after the walking check.',
    'The pure-copy probe uses a synthetic receipt object to compare clocks and pixels; it does not claim recorded audio playback.',
    'Software Chromium evidence does not establish target-device performance or artistic 1:1 fidelity.'],
  sourceHashes:sources,bundleSha256:sha(js.contents),bundleBytes:js.contents.byteLength,ownerBundleSha256:sha(ownerBundle.outputFiles[0].contents),checks:[],captures:[],errors:[],warnings:[],audioCancellations:[],
  physicalAudioV4:audioV4?{scope:'Real owner lifecycle events through the production WebSocket clients/service and browser dispatcher, real GameAudio scene bus and native AudioContext source starts. Instrumentation delegates unchanged; no acoustic or film-fidelity claim.',events:[],playback:[]}:null};
let browser,failure,reportedAssetCount=0,nodeClient,nodeTimer;const pages=[];
report.memory=[];
const memory=stage=>{const rows=execFileSync('ps',['-eo','rss,comm'],{encoding:'utf8'}).trim().split('\n').slice(1)
  .map(line=>line.trim().split(/\s+/)).filter(row=>['node','chromium','chrome','esbuild'].includes(row[1]));
  const available=/^MemAvailable:\s+(\d+)/m.exec(readFileSync('/proc/meminfo','utf8'));
  report.memory.push({stage,processRssMiB:Math.round(rows.reduce((sum,row)=>sum+Number(row[0]),0)/1024),availableMiB:available?Math.round(Number(available[1])/1024):null});};
const snapshot=page=>page.evaluate(()=>{const q=window.__islesV1;return{local:q.biomask(),actor:{...q.actor()},paused:q.paused(),seconds:q.seconds(),online:q.mask(),
  vision:q.vision(),stats:q.stats(),room:q.localRoom(),peers:q.remotePresentation(),visuals:q.hunterVisuals()};});
const wait=ms=>new Promise(done=>setTimeout(done,ms));
const bounded=async(promise,ms)=>{let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('QA observation timeout')),ms);})]);}finally{clearTimeout(timer);}};
const check=(name,evidence={})=>{report.checks.push({name,status:'PASS',evidence});console.log('PASS '+name);};
const shot=async(page,name,id)=>{
  const data=await page.evaluate(id=>id?window.__islesV1.nativeCapture(id):document.querySelector('[data-isles-play-v1] > canvas[tabindex="0"]').toDataURL('image/png'),id);
  assert.ok(data,`${name} canvas is available`);const bytes=Buffer.from(data.split(',')[1],'base64');
  const {data:raw,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});let opaque=0;
  for(let i=3;i<raw.length;i+=4)if(raw[i]>16)opaque++;
  assert(opaque>50,`${name} has visible original pixels`);
  await writeFile(resolve(out,name+'.png'),bytes);report.captures.push({file:name+'.png',sha256:sha(bytes),opaque,width:info.width,height:info.height});return{hash:sha(bytes),opaque};
};
const focus=async page=>{if(await page.evaluate(()=>window.__islesV1?.paused()))await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();};
const start=async page=>{console.log('Opening actual test island');await page.locator('[data-isles-start="view"]').click({timeout:180000});
  await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.localRoom()?.status==='open',null,{timeout:180000});await focus(page);};
const peers=async page=>{await page.waitForFunction(()=>window.__islesV1?.stats().nativeRemoteReady===1&&window.__islesV1.remotePresentation().peers[0]?.view?.biomask,null,{timeout:180000});};
async function nodeOwnerScenario(page){
  const until=async(read,label)=>{const end=Date.now()+10000;while(Date.now()<end){if(read())return;await wait(20);}throw Error('timeout '+label);};
  const profile=await page.evaluate(()=>window.islesBiomaskPeerQaV3.ownerProfile());
  const world='view:'+JSON.parse(readFileSync(resolve(root,'app/game/data/islesMapTestV1.json'),'utf8')).id;
  let session=G.createIslesBiomaskV1(profile.appearance,world),paused=false,actor={x:53,y:0,z:55,facing:0,grounded:true,health:100,cloaked:false};
  const input=()=>({actor,paused,groundAt:()=>0,clear:()=>true});
  const frame={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:true,weaponSlot:0,aiming:false,aimAngle:0,bladeExtension:0,cloakProfile:'classic-1987',cloakAmount:0};
  const publish=()=>{if(!nodeClient)return;nodeClient.sendInput(actor);nodeClient.sendAppearance(profile);
    nodeClient.sendPresentation({...frame,maskWorn:G.biomaskWornV1(session.item?.mask)});nodeClient.sendBiomask({world,paused,item:session.item});};
  const connect=async()=>{nodeClient=G.createIslesNetClientV1(room,'Jungle propriétaire Node',()=>{});await until(()=>nodeClient.status==='open','Node owner socket');
    actor={...actor,...nodeClient.spawn};publish();};
  const physicalEvents=result=>{
    if(!audioV4)return;
    const packet=G.islesBiomaskSfxEventV4(session,result.events,actor,{paused,groundAt:()=>0,appearance:profile.appearance});
    if(packet){report.physicalAudioV4.events.push(packet);nodeClient.sendBiomaskSfx(packet);}
  };
  const advance=async seconds=>{for(let i=0;i<Math.round(seconds*60);i++){physicalEvents(G.stepIslesBiomaskV1(session,1/60,input()));await wait(1000/60);}publish();};
  const command=type=>{const result=G.commandIslesBiomaskV1(session,{type},input());assert(result.accepted,`${type}: ${result.reason}`);publish();physicalEvents(result);return result;};
  await connect();nodeTimer=setInterval(publish,85);await peers(page);let owner=nodeClient.id;
  const remote=async()=>{const value=await snapshot(page);return value.peers.peers.find(peer=>peer.id===owner)?.view;};
  assert.equal((await remote()).profile.appearance.biomaskId,'jungle');
  if(audioV4){
    const visiblePoint=await page.evaluate(()=>{
      const canvas=document.querySelector('[data-isles-play-v1] > canvas[tabindex="0"]'),rect=canvas.getBoundingClientRect();
      for(let y=Math.max(0,rect.top)+60;y<Math.min(innerHeight,rect.bottom)-10;y+=24)
        for(let x=Math.max(0,rect.left)+12;x<Math.min(innerWidth,rect.right)-10;x+=24)
          if(document.elementFromPoint(x,y)===canvas)return{x,y};
      return null;
    });
    assert(visiblePoint,'an uncovered piece of the real game canvas accepts the audio-unlock gesture');
    await page.mouse.click(visiblePoint.x,visiblePoint.y);
    await page.waitForFunction(()=>window.__islesV1.remoteBiomaskAudio().peers.some(peer=>peer.ready));
  }
  check('Two actual production clients exchange exact physical identity',{owner,observer:(await snapshot(page)).room.id,ownerRuntime:'Node NetClientV1',observerRuntime:'IslesModeV1 Chromium'});
  await shot(page,'01-observer-two-native-hunters');
  command('remove');await advance(.55);paused=true;publish();
  await page.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0]?.view?.biomask?.snapshot.paused);
  assert.equal((await remote()).biomask.snapshot.item.mask.location,'worn');assert.equal(G.biomaskOnlineV1((await remote()).biomask.snapshot.item.mask),false);
  assert.equal((await snapshot(page)).visuals.find(v=>v.id===`remote:${owner}`).optics,0);
  await shot(page,'02-native-disconnected',`remote:${owner}`);const held=cloneItem(session.item);await advance(.25);assert.deepEqual(session.item,held);
  check('Confirmed source pause preserves the disconnected gesture and extinguishes remote electronics',{elapsed:held.mask.operation.elapsed});
  if(audioV4){
    const audio=await page.evaluate(()=>({stats:window.__islesV1.remoteBiomaskAudio(),playback:window.islesBiomaskPeerQaV3.audioProofV4()}));
    assert(audio.stats.scheduled>0);assert.equal(audio.stats.active,0);
    assert(audio.playback.some(play=>play.accepted&&play.nativeStarts>0&&play.states.every(state=>state==='running')&&
      !play.mix.muted&&play.mix.master>0&&play.mix.effects>0));
    assert(report.physicalAudioV4.events.some(packet=>packet.action==='events'&&packet.events.some(event=>event.type==='air-release')));
    check('Remote disconnection starts real native WebAudio through GameAudio; source pause releases the voices',audio);
  }
  await focus(page);await page.keyboard.press('KeyO');await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==='stowed'&&!window.__islesV1.biomask()?.mask.operation);
  const observer=(await snapshot(page)).room.id;await until(()=>nodeClient.presentation(observer)?.biomask?.snapshot.item.mask.location==='stowed','observer public removal reaches owner');
  assert.deepEqual(session.item,held);check('Browser O completes the other player’s native gesture while the owner remains paused');
  paused=false;await advance(1.3);command('drop');await advance(1);
  assert.equal(session.item.mask.location,'ground');assert.equal(session.item.mask.operation,null);
  await page.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)!==null,owner);
  const dropped=cloneItem(session.item),ground=await shot(page,'03-exact-remote-ground-mask',`remote-biomask:${owner}`);
  const body=await shot(page,'05-unmasked-owner-without-ground-duplicate',`remote:${owner}`);
  assert(body.opaque>ground.opaque*3);assert.equal((await snapshot(page)).stats.nativePool.ready,1);
  check('One fixed native ground object reuses one remote painter without a duplicate in the body',{point:dropped.mask.ground,condition:dropped.mask.condition,readyPainters:1});
  // The trace changes only the source position. The one85ms sender remains
  // responsible for publication, within the service's existing message budget.
  const before={...actor};for(let i=0;i<35;i++){actor={...actor,x:actor.x+.06};await wait(30);}await wait(250);
  assert.equal(nodeClient.status,'open');assert(Math.abs(nodeClient.view(0).self.x-before.x)>1);assert.deepEqual(session.item.mask.ground,dropped.mask.ground);
  assert.equal((await shot(page,'06-ground-remains-after-owner-walks',`remote-biomask:${owner}`)).hash,ground.hash);
  check('A declared bounded position trace over the real client leaves the ground contact and pixels fixed',{from:before,to:actor});
  await page.getByRole('button',{name:'Quitter',exact:true}).click();await page.locator('[data-isles-hub-v1]').waitFor();await start(page);await peers(page);
  await page.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)!==null,owner);
  assert.deepEqual((await remote()).biomask.snapshot.item.mask.ground,dropped.mask.ground);
  check('A newly joined browser receives the retained ground mask baseline');
  const saved=G.exportIslesBiomasksV1(session,input()),retired=owner;nodeClient.close();nodeClient=null;
  await page.waitForFunction(id=>window.__islesV1.stats().nativeRemoteReady===0&&window.__islesV1.nativeCapture(`remote-biomask:${id}`)===null,retired);
  check('Owner departure disposes the private ground texture and remote native painter');
  session=G.createIslesBiomaskV1(profile.appearance,world,saved);await connect();owner=nodeClient.id;assert.notEqual(owner,retired);await peers(page);
  await page.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)!==null,owner);
  actor={...actor,...G.islesGroundBiomaskV1(session)};command('recover');await advance(.9);
  await page.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)===null,owner);
  command('equip');await advance(1.7);await page.waitForFunction(()=>{const m=window.__islesV1.remotePresentation().peers[0]?.view?.biomask?.snapshot.item?.mask;return m?.location==='worn'&&!m.operation;});
  await shot(page,'07-reconnected-owner-mask-equipped',`remote:${owner}`);
  check('A new owner session retains, recovers and equips its own saved piece with real Isles transitions',{retiredOwner:retired,owner});
  physicalEvents(G.damageIslesBiomaskV1(session,{hit:'head',amount:24},input()));physicalEvents(G.damageIslesBiomaskV1(session,{hit:'head',amount:24},input()));await advance(1.8);
  assert.equal(session.item.mask.condition,0);assert.equal(session.item.mask.location,'ground');
  await page.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0]?.view?.biomask?.snapshot.item?.mask.condition===0);
  await page.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)!==null,owner);
  await shot(page,'08-broken-remote-ground-mask',`remote-biomask:${owner}`);
  const own=cloneItem((await snapshot(page)).local),broken=cloneItem(session.item),point=G.islesGroundBiomaskV1(session);
  const contact=await page.evaluate(point=>{const q=window.__islesV1;q.place(point.x,point.z,point.y);q.biomaskCommand('recover');return{item:q.biomask(),x:q.actor().x,z:q.actor().z};},point);
  assert.deepEqual(contact.item,own);assert.deepEqual(session.item,broken);assert(Math.hypot(contact.x-point.x,contact.z-point.z)<.05);
  check('Declared head contacts replicate breakage; the observer’s real recovery command cannot take the owner’s piece',{entry:'QA call to the production command gate at a declared contact'});
  actor={...actor,...point};command('recover');await advance(.9);assert.equal(G.commandIslesBiomaskV1(session,{type:'equip'},input()).reason,'broken');
  paused=true;publish();await focus(page);await page.keyboard.press('Escape');
  if(audioV4){
    const atPause=await page.evaluate(()=>window.__islesV1.remoteBiomaskAudio());
    assert.equal(atPause.active,0);await focus(page);await wait(450);
    const resumed=await page.evaluate(()=>window.__islesV1.remoteBiomaskAudio());
    assert.equal(resumed.scheduled,atPause.scheduled);assert.equal(resumed.active,0);
    report.physicalAudioV4.playback=await page.evaluate(()=>window.islesBiomaskPeerQaV3.audioProofV4());
    const publicTypes=report.physicalAudioV4.events.flatMap(packet=>packet.events?.map(event=>event.type)??[]);
    assert(!publicTypes.includes('boot')&&!publicTypes.includes('failure'));
    assert(publicTypes.includes('ground-impact')&&publicTypes.includes('pickup')&&publicTypes.includes('impact'));
    check('Pause/resume replays no old physical audio and the emitted stream excludes private HUD boot/failure',{atPause,resumed,publicTypes});
    // V3's isolated copy probe passed, while its busy-scene probe encountered
    // Canvas backend/readback differences. Keep every pixel assertion below,
    // but release the live WebGL scene before creating the symmetric pair.
    await page.getByRole('button',{name:'Quitter',exact:true}).click();
    await page.locator('[data-isles-hub-v1]').waitFor();
    report.physicalAudioV4.copyProbeAfterSceneUnmount=true;
  }
  const {normalGround,nativeGround:unusedNative,...pure}=await page.evaluate(([mask,profile])=>window.islesBiomaskPeerQaV3.pureCopyProbe(mask,profile),[dropped.mask,profile]);
  report.pureCopyProbe=pure;
  assert(unusedNative.startsWith('data:image/png;'));const originalHash=sha(Buffer.from(normalGround.split(',')[1],'base64'));assert.equal(originalHash,ground.hash);
  assert(pure.copied&&pure.opaquePixels>50&&pure.rejectsOwnerCanvas);assert.equal(pure.bodyBefore,pure.bodyAfter);assert.equal(pure.opticsBefore,pure.opticsAfter);
  assert.equal(pure.bodyBefore,pure.controlBodyBefore);assert.equal(pure.opticsBefore,pure.controlOpticsBefore);
  assert.equal(pure.intensityBefore,pure.intensityAfter);assert(pure.intensityBefore>0);
  assert.equal(pure.laterBody,pure.controlBody);
  assert.equal(pure.laterOptics,pure.controlOptics);
  assert.equal(pure.laterIntensity,pure.controlIntensity);assert.deepEqual(pure.missing,[]);
  check('The remote ground pixels exactly match the owner painter; pure copies preserve body, live optics and later face/clock output',{originalHash,...pure});
  assert(await page.evaluate(()=>window.islesBiomaskPeerQaV3.campaignUnchanged()));check('The browser campaign fixture stays unchanged throughout this read-only remote replication');
}
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/tmp/chromium',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--in-process-gpu','--no-zygote',
      '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
      '--process-per-site','--js-flags=--max-old-space-size=384',
      '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  report.browser=browser.version();
  const context=await browser.newContext({viewport:{width:960,height:720},deviceScaleFactor:1});
  for(const id of twoUi?['a','b']:['b']){
    const page=await context.newPage();pages.push(page);page.setDefaultTimeout(30000);
    native.observe({on(event,listener){page.on(event,value=>{if(new URL(value.url()).pathname.startsWith('/game/'))listener(value);});}},origin);
    page.on('pageerror',error=>report.errors.push({page:id,error:error.message}));
    page.on('requestfinished',request=>{if(new URL(request.url()).pathname.startsWith('/game/')){
      const count=native.evidence().assets.length;if(count>=reportedAssetCount+40){reportedAssetCount=count;console.log(`Native resources served: ${count}`);}
    }});
    page.on('console',message=>{if(message.type()==='error')report.errors.push({page:id,error:message.text()});else if(message.type()==='warning')report.warnings.push({page:id,error:message.text()});});
    page.on('requestfailed',request=>{if(new URL(request.url()).pathname.startsWith('/audio/'))report.audioCancellations.push({page:id,error:request.failure()?.errorText});});
    await page.goto(`${origin}/?hunter=${id}&room=${encodeURIComponent(room)}${audioV4?'&audioV4=1':''}`);console.log(`Loaded hub ${id}`);memory(`hub-${id}`);
    if(!probeOnly){await start(page);memory(`native-${id}`);console.log(`Native local client ${id} ready`);}
  }
  if(probeOnly){
    const profile=await pages[0].evaluate(()=>window.islesBiomaskPeerQaV3.ownerProfile());
    const mask={...G.createBiomaskLifecycleV1('jungle'),location:'ground',ground:{x:192,y:436},operation:null};
    const {normalGround,nativeGround,...pure}=await pages[0].evaluate(([mask,profile])=>window.islesBiomaskPeerQaV3.pureCopyProbe(mask,profile),[mask,profile]);
    report.pureCopyProbe=pure;
    assert(pure.copied&&pure.opaquePixels>50&&pure.rejectsOwnerCanvas);assert.equal(pure.bodyBefore,pure.bodyAfter);assert.equal(pure.opticsBefore,pure.opticsAfter);
    assert.equal(pure.bodyBefore,pure.controlBodyBefore);assert.equal(pure.opticsBefore,pure.controlOpticsBefore);
    assert.equal(pure.intensityBefore,pure.intensityAfter);assert(pure.intensityBefore>0);assert.equal(pure.laterIntensity,pure.controlIntensity);
    assert.equal(pure.laterBody,pure.controlBody);assert.deepEqual(pure.missing,[]);
    const bytes=Buffer.from(normalGround.split(',')[1],'base64'),nativeBytes=Buffer.from(nativeGround.split(',')[1],'base64');
    await writeFile(resolve(out,'native-ground-normal.png'),bytes);await writeFile(resolve(out,'native-ground-1987.png'),nativeBytes);
    report.captures.push({file:'native-ground-normal.png',sha256:sha(bytes)},{file:'native-ground-1987.png',sha256:sha(nativeBytes)});
    check('Pure copies preserve exact body and optical pixels, pulse intensities and subsequent body output',{...pure,normalGroundHash:sha(bytes)});
    report.diagnostics={subsequentOpticsHashEqual:pure.laterOptics===pure.controlOptics,...pure.opticsDifference};
  }else if(!twoUi){await nodeOwnerScenario(pages[0]);}else{
  const[a,b]=pages;await peers(a);await peers(b);
  const initialA=await snapshot(a),initialB=await snapshot(b),owner=initialA.room.id;
  assert.equal(initialB.peers.peers[0].view.profile.appearance.biomaskId,'jungle');
  assert.equal(initialA.peers.peers[0].view.profile.appearance.biomaskId,'feral');
  assert.equal(initialB.peers.peers[0].view.biomask.snapshot.item.mask.condition,100);
  check('Two actual game pages receive each other’s exact original mask and physical state',{owner,observer:initialB.room.id});
  await shot(b,'01-observer-two-native-hunters');
  await focus(a);await a.keyboard.press('KeyO');
  await a.waitForFunction(()=>{const op=window.__islesV1.biomask()?.mask.operation;return op?.kind==='remove'&&op.elapsed>=.46;});
  await a.keyboard.press('Escape');
  await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0]?.view?.biomask?.snapshot.paused);
  const paused=await snapshot(a),remotePaused=await snapshot(b);
  assert.equal(paused.local.mask.location,'worn');assert.equal(paused.online,false);
  assert.equal(remotePaused.peers.peers[0].view.biomask.snapshot.item.mask.location,'worn');
  assert.equal(remotePaused.visuals.find(v=>v.id===`remote:${owner}`).optics,0);
  await shot(b,'02-native-disconnected',`remote:${owner}`);
  await wait(400);assert.deepEqual((await snapshot(a)).local,paused.local);
  check('Actual O removal disconnects electronics before detachment and owner pause holds the confirmed gesture',{elapsed:paused.local.mask.operation.elapsed});
  await focus(b);await b.keyboard.press('KeyO');await b.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==='stowed'&&!window.__islesV1.biomask()?.mask.operation);
  await a.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0]?.view?.biomask?.snapshot.item.mask.location==='stowed');
  assert.deepEqual((await snapshot(a)).local,paused.local);
  check('The other player completes its gesture while this observer remains locally paused');
  // Both are unmasked, but their native vision profiles differ: Jungle 1987 is
  // red; Feral stays natural. Compare each actual canvas to its own palette in
  // the later pure-copy probe, never equate these two different observations.
  await focus(a);await a.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==='stowed'&&!window.__islesV1.biomask()?.mask.operation);
  await openHudDrawer(a, 'etat');await a.locator('[data-isles-biomask-panel] summary').click();await a.getByRole('button',{name:'Déposer le masque',exact:true}).click();
  await a.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==='ground'&&!window.__islesV1.biomask()?.mask.operation);
  await b.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)!==null,owner);
  const dropped=await snapshot(a),maskCapture=await shot(b,'03-exact-remote-ground-mask',`remote-biomask:${owner}`),localCapture=await shot(a,'04-owner-ground-mask','local-biomask');
  assert.equal(dropped.vision,'native-red');assert.equal((await snapshot(b)).vision,'normal');
  assert.equal((await snapshot(b)).stats.nativePool.slots,1,'ground object reuses the admitted remote painter');
  const bodyCapture=await shot(b,'05-unmasked-owner-without-ground-duplicate',`remote:${owner}`);assert(bodyCapture.opaque>maskCapture.opaque*3);
  check('One fixed ground object uses each observer’s native vision without another asset bank',{point:dropped.local.mask.ground,ownerVision:'native-red',observerVision:'normal',maskPixels:maskCapture.opaque,bodyPixels:bodyCapture.opaque});
  await focus(a);await a.keyboard.down('KeyW');await a.keyboard.down('ShiftLeft');await wait(850);await a.keyboard.up('ShiftLeft');await a.keyboard.up('KeyW');
  const away=await snapshot(a);assert(Math.hypot(away.actor.x-dropped.actor.x,away.actor.z-dropped.actor.z)>1);
  assert.deepEqual(away.local.mask.ground,dropped.local.mask.ground);await wait(250);
  assert.equal((await shot(b,'06-ground-remains-after-owner-walks',`remote-biomask:${owner}`)).hash,maskCapture.hash);
  check('Actual owner movement leaves the native ground texture at its original fixed contact',{before:dropped.actor,after:away.actor});
  await b.getByRole('button',{name:'Quitter',exact:true}).click();await b.locator('[data-isles-hub-v1]').waitFor();await start(b);await peers(b);
  await b.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)!==null,owner);
  assert.deepEqual((await snapshot(b)).peers.peers[0].view.biomask.snapshot.item.mask.ground,dropped.local.mask.ground);
  check('A newly joined observer receives the already dropped mask as a baseline');
  await a.getByRole('button',{name:'Quitter',exact:true}).click();await a.locator('[data-isles-hub-v1]').waitFor();
  await b.waitForFunction(id=>window.__islesV1.stats().nativeRemoteReady===0&&window.__islesV1.nativeCapture(`remote-biomask:${id}`)===null,owner);
  check('Owner departure releases its body and private ground texture without affecting the observer’s own mask');
  await start(a);await peers(a);await peers(b);const rejoined=(await snapshot(a)).room.id;assert.notEqual(rejoined,owner);
  await b.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)!==null,rejoined);
  assert.equal((await snapshot(a)).local.mask.location,'ground');
  const point={x:dropped.local.mask.ground.x/160,y:dropped.local.elevation,z:dropped.local.mask.ground.y/160};
  await a.evaluate(p=>window.__islesV1.place(p.x,p.z,p.y),point);await focus(a);await a.keyboard.press('KeyG');
  await a.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==='stowed'&&!window.__islesV1.biomask()?.mask.operation);
  await b.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)===null,rejoined);
  await a.keyboard.press('KeyO');await a.waitForFunction(()=>window.__islesV1.mask()&&!window.__islesV1.biomask()?.mask.operation);
  await b.waitForFunction(()=>{const m=window.__islesV1.remotePresentation().peers[0]?.view?.biomask?.snapshot.item?.mask;return m?.location==='worn'&&!m.operation;});
  await shot(b,'07-reconnected-owner-mask-equipped',`remote:${rejoined}`);
  check('Reconnection retains the ground piece; public G and O recover and equip it once',{retiredOwner:owner,newOwner:rejoined});
  await a.evaluate(()=>{window.__islesV1.biomaskHeadImpact(24);window.__islesV1.biomaskHeadImpact(24);});
  await a.waitForFunction(()=>window.__islesV1.biomask()?.mask.condition===0&&window.__islesV1.biomask()?.mask.location==='ground'&&!window.__islesV1.biomask()?.mask.operation);
  await b.waitForFunction(()=>window.__islesV1.remotePresentation().peers[0]?.view?.biomask?.snapshot.item.mask.condition===0);
  await b.waitForFunction(id=>window.__islesV1.nativeCapture(`remote-biomask:${id}`)!==null,rejoined);
  await shot(b,'08-broken-remote-ground-mask',`remote-biomask:${rejoined}`);
  const broken=await snapshot(a),ownBefore=cloneItem((await snapshot(b)).local);
  await focus(b);
  const foreignContact=await b.evaluate(p=>{
    const q=window.__islesV1;q.place(p.x,p.z,p.y);
    // This declared QA entry calls the same production command gate used by
    // the public action. Keep placement and command atomic so room correction
    // cannot invalidate the contact; it still has only this player's item.
    q.biomaskCommand('recover');
    return{distance:Math.hypot(q.actor().x-p.x,q.actor().z-p.z),item:q.biomask()};
  },{x:broken.local.mask.ground.x/160,y:broken.local.elevation,z:broken.local.mask.ground.y/160});
  assert(foreignContact.distance<.05);assert.deepEqual(foreignContact.item,ownBefore);await wait(300);
  assert.deepEqual((await snapshot(b)).local,ownBefore);assert.deepEqual((await snapshot(a)).local,broken.local);
  assert.equal((await snapshot(b)).peers.peers[0].view.biomask.snapshot.item.mask.condition,0);
  check('Declared head contacts replicate breakage; another player’s recovery command at that contact cannot collect or repair the piece',{declaredContactDistance:foreignContact.distance,entry:'QA call to the actual local recovery command gate'});
  await focus(a);await a.keyboard.press('KeyG');await a.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==='stowed'&&!window.__islesV1.biomask()?.mask.operation);
  await a.keyboard.press('KeyO');assert.equal((await snapshot(a)).online,false);assert.equal((await snapshot(a)).local.mask.condition,0);
  await a.keyboard.press('Escape');await b.keyboard.press('Escape');
  const {normalGround,nativeGround,...pure}=await a.evaluate(mask=>window.islesBiomaskPeerQaV3.pureCopyProbe(mask),dropped.local.mask);
  const originalNormalHash=sha(Buffer.from(normalGround.split(',')[1],'base64')),originalNativeHash=sha(Buffer.from(nativeGround.split(',')[1],'base64'));
  assert.equal(originalNormalHash,maskCapture.hash,'remote natural-view canvas matches the exact owner painter and original mask');
  assert.equal(originalNativeHash,localCapture.hash,'owner 1987-view canvas matches the same painter in its own native palette');
  check('Both actual ground canvases match the original owner’s painter pixel for pixel in their respective vision palettes',{originalNormalHash,originalNativeHash});
  assert(pure.copied);assert(pure.opaquePixels>50);assert.equal(pure.bodyBefore,pure.bodyAfter);assert.equal(pure.opticsBefore,pure.opticsAfter);
  assert.equal(pure.intensityBefore,pure.intensityAfter);assert(pure.intensityBefore>0,'probe observes a real optical pulse');
  assert.equal(pure.laterBody,pure.controlBody);assert.equal(pure.laterOptics,pure.controlOptics);assert(pure.rejectsOwnerCanvas);assert.deepEqual(pure.missing,[]);
  check('Pure ground drawing preserves body pixels, active optics and later face/clock output against an untouched control painter',pure);
  for(const page of pages)assert(await page.evaluate(()=>window.islesBiomaskPeerQaV3.campaignUnchanged()));
  check('Remote replication and all Isles mask operations leave both declared campaign snapshots unchanged');
  }
  native.assertSuccessful();assert.deepEqual(report.errors,[]);
  assert(report.audioCancellations.every(item=>item.error==='net::ERR_ABORTED'));
}catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);memory('failure');report.lastStates=[];
  for(const[i,page]of pages.entries()){report.lastStates.push(await bounded(snapshot(page),5000).catch(()=>null));await page.screenshot({path:resolve(out,`failure-${i}.png`),timeout:10000}).catch(()=>{});}
}finally{
  clearInterval(nodeTimer);nodeClient?.close();
  report.changedDuringRun=[];for(const[file,hash]of Object.entries(sources))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  if(report.changedDuringRun.length&&!failure){failure=Error('Executed sources changed during this proof');report.failure=String(failure);}
  report.assets=native.evidence();report.audioAssets=audioAssets;report.status=failure?'FAIL':'PASS';report.finishedAt=new Date().toISOString();
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await service.stop();await new Promise(done=>server.close(done));
}
if(failure)process.exitCode=1;else console.log(JSON.stringify({status:'PASS',checks:report.checks.length,captures:report.captures.length,output:out}));
function cloneItem(value){return JSON.parse(JSON.stringify(value));}
