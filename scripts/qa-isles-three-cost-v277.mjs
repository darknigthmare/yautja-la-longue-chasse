/** V277 current-main Three/GL cost diagnosis. Full scene and public controls unchanged.
 * Native default scene counts observed in receiver-baseline on main86fa64f7.
 * The integrated current map differs from the earlier V274 map; no radius,
 * quality, rendering command, seed or application source is changed by this probe.
 * Fixed visible/cloaked conditions: 3 x (2 warmup + 6 sampled completed renders).
 * ISLES_THREE_COST_STATE=visible|cloaked; ISLES_THREE_COST_CASE=baseline-v273-visible.
 * --bundle-only verifies the additive transformation without starting a browser.
 */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve,relative,extname,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {cpus,platform,arch,totalmem} from 'node:os';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {instrumentThreeCostV274} from './qa-isles-three-cost-v274-instrument.mjs';
import {installThreeCostV274} from './qa-isles-three-cost-v274-runtime.mjs';
import {installIslesRenderProfileV273} from './qa-isles-v273-render-profile-runtime.mjs';
import {createPinnedNativePublicServerV94} from './qa-native-public-server-v94-20261203.mjs';
import {createPinnedNativeAudioServer20261208} from './qa-native-audio-server-20261208.mjs';
import {attachIslesRealtimeRelayV269} from './qa-isles-realtime-relay-v269.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
// esbuild resolves a shared/symlinked node_modules directory to its real path.
// Still instrument the exact installed Three module and retain its canonical
// repository-relative evidence key; do not silently omit the engine probes.
const require=createRequire(import.meta.url);
const installedThree=resolve(dirname(require.resolve('three')),'three.module.js');
const condition=process.env.ISLES_THREE_COST_STATE??'visible';
assert.ok(['visible','cloaked'].includes(condition),'Condition must be visible or cloaked');
const caseName=process.env.ISLES_THREE_COST_CASE??'baseline-v277-'+condition;
const runtimeV273=installIslesRenderProfileV273.toString().replace('warmupFrames:15,sampleFrames:30','warmupFrames:2,sampleFrames:6');
assert.notEqual(runtimeV273,installIslesRenderProfileV273.toString(),'Only predetermined observer window lengths change');
assert.match(caseName,/^[a-z0-9][a-z0-9-]{0,63}$/,'Use an explicit, safe comparison case name');
const out=resolve(root,process.env.ISLES_THREE_COST_REPORT_DIR??`production/continuity-20261209-v274/three-cost-${caseName}`);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),sourceSha256={},transforms={};
await mkdir(out,{recursive:true});
const bundle=await build({absWorkingDir:root,entryPoints:{game:'tests/browser/isles-multiclient-v269.fixture.tsx',peer:'tests/browser/isles-vocal-peer-v270.fixture.ts'},bundle:true,write:false,
  platform:'browser',format:'esm',target:'es2022',jsx:'automatic',outdir:'fixture',loader:{'.module.css':'local-css'},external:['/game/*'],
  plugins:[{name:'explicit-v274-additive-three-profile',setup(builder){builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json|css)$/},async args=>{
    const isThree=args.path===installedThree;
    if(!isThree&&(!args.path.startsWith(root)||args.path.includes('node_modules')))return;
    const bytes=await readFile(args.path),path=isThree?'node_modules/three/build/three.module.js':relative(root,args.path);sourceSha256[path]=sha(bytes);
    const transformed=instrumentThreeCostV274(path,bytes.toString('utf8'));if(transformed.audit)transforms[path]=transformed.audit;
    return{contents:transformed.contents,loader:path.endsWith('.module.css')?'local-css':extname(path)==='.mjs'?'js':extname(path).slice(1)};
  });}}],define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_ISLES_V1_QA':'"1"'},logLevel:'silent'});
assert.deepEqual(Object.keys(transforms).sort(),['app/game/IslesModeV1.tsx','app/game/isles/islesSceneV1.ts','node_modules/three/build/three.module.js']);
for(const file of ['scripts/qa-isles-three-cost-v277.mjs','scripts/qa-isles-three-cost-v274.mjs','scripts/qa-isles-three-cost-v274-instrument.mjs','scripts/qa-isles-three-cost-v274-runtime.mjs','scripts/qa-isles-three-cost-v274.test.mjs','scripts/qa-isles-v273-render-profile.mjs','scripts/qa-isles-v273-render-profile-instrument.mjs',
  'scripts/qa-isles-v273-render-profile-runtime.mjs','scripts/qa-isles-v273-render-profile.test.mjs','scripts/qa-isles-realtime-relay-v269.mjs','scripts/serve-isles-room-v1.mjs',
  'scripts/qa-native-public-server-v94-20261203.mjs','scripts/qa-native-audio-server-20261208.mjs','package.json','package-lock.json',
  'node_modules/three/build/three.core.js','node_modules/three/package.json','node_modules/three/src/textures/Texture.js','node_modules/three/src/renderers/webgl/WebGLTextures.js',
  'node_modules/three/src/renderers/WebGLRenderer.js'])sourceSha256[file]=sha(await readFile(resolve(root,file)));
const outputs=new Map(bundle.outputFiles.map(file=>['/'+file.path.split('/').pop(),file.contents]));
const manifest={schema:1,caseName,sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  sourceSha256,transforms,bundles:Object.fromEntries([...outputs].map(([key,bytes])=>[key,sha(bytes)])),
  instrumentationSha256:sha(JSON.stringify(transforms)),runtimeInitSha256:sha(runtimeV273),deepRuntimeInitSha256:sha(installThreeCostV274.toString()),condition};
await writeFile(resolve(out,'instrumentation.json'),JSON.stringify(manifest,null,2)+'\n');
if(process.argv.includes('--bundle-only')){
  console.log(JSON.stringify({status:'BUNDLE_VERIFIED_NO_BROWSER',caseName,transforms:Object.keys(transforms),output:out}));
  process.exit(0);
}

const native=createPinnedNativePublicServerV94({root}),audio=await createPinnedNativeAudioServer20261208({root});
const server=createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(outputs.has(pathname)){res.writeHead(200,{'content-type':pathname.endsWith('.css')?'text/css':'text/javascript'});res.end(outputs.get(pathname));return;}
  if(pathname==='/'||pathname==='/peer'){
    res.writeHead(200,{'content-type':'text/html;charset=utf-8'});
    res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Isles · coût Three V274</title><link rel="stylesheet" href="/game.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/${pathname==='/peer'?'peer':'game'}.js"></script></html>`);return;
  }
  if(await audio.serve(req,res)||await native.serve(req,res))return;res.writeHead(404);res.end();
});
const relay=attachIslesRealtimeRelayV269(server);
const args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--in-process-gpu','--no-zygote',
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding','--disable-background-timer-throttling'];
const report={schema:1,status:'DIAGNOSTIC_INCOMPLETE',createdAt:new Date().toISOString(),caseName,...manifest,
  scope:'Full IslesMode scene and real lightweight Realtime peer; actual Three shadows, color phases and GL calls. Product sources unchanged by this diagnostic.',
  configuration:{viewport:{width:1000,height:760},deviceScaleFactor:1,chromiumArgs:args,seed:269,
    startupActionTimeoutMs:60000,
    expectedLoadedScene:{zones:49,terrainTriangles:61914,instances:4178},warmupFramesPerWindow:2,samplesPerWindow:6,
    windows:['control-before','detailed','control-after'],localProfile:'classic / jungle',remoteProfile:'feral / feral',
    setupInput:'KeyL after native readiness; cloaked condition then uses public KeyC and waits for local cloak >0.99. One screenshot outside measurement.',
    inputDuringWindows:'none',renderCommandChanges:'none',qualityOrRadiusChanges:'none',readbackDuringWindows:'none'},
  environment:{node:process.version,platform:platform(),arch:arch(),cpuModel:cpus()[0]?.model,cpuCount:cpus().length,totalMemoryBytes:totalmem()},
  limitations:[
    'Durations measure synchronous main-thread occupancy around original calls. They are not isolated GPU durations or display/presentation latency.',
    'Texture.version deltas count needsUpdate requests in native blocks. onUpdate callbacks count Three update paths, not GPU completion or transferred bytes.',
    'The native texture onUpdate wrapper forwards any original callback with its original this, arguments, result and exception.',
    'Three0.186.1 resets renderer.info BEFORE shadowMap.render; pass counters include shadows plus color work. Shadow counter deltas are recorded separately.',
    'scene.stream is nested within scene.prepare; painter measurements are nested within scene.entities. Those nested durations must not be added again to their parents.',
    'Controls retain additive no-op probe calls and frame accounting. Recorder self-time is a lower bound excluding call-site/return/clock-entry costs and JIT effects.',
    'The detailed-window difference from bracketing controls is observational: simulation progression, scheduling and GPU work can also cause that difference. No overhead subtraction is applied.',
    'Warmup is predetermined: 2 completed production renders then 6 samples in each of 3 windows; no selection or retries. Short windows preserve public cloak energy.',
    'No screenshots, PNG encoding, readPixels, gl.finish, network vocal event or additional animation loop is used during the profile. A setup screenshot is taken before it.',
    'WebGL methods are forwarded with original this, arguments, result and exception. No additional GL command is inserted. Extension entry points are not wrapped.',
    'GL call times are synchronous CPU occupancy and may include driver/GPU waits; they are not isolated GPU durations. Timing overhead and GPU queue boundaries prevent causal overhead subtraction.',
    'Three substage probes and GL wrappers add overhead during detailed samples. Short fixed samples establish attribution and repeated work, not stable hardware FPS.',
    'This diagnostic does not establish hardware FPS, visual fidelity, multiplayer gameplay acceptance or total end-to-end voice latency.'
  ],errors:[],warnings:[],crashes:[],cleanup:{},changedDuringRun:[]};

const describe=values=>{
  if(!values.length)return{count:0,min:null,median:null,p95:null,max:null,mean:null,total:0};
  const sorted=[...values].sort((a,b)=>a-b),n=sorted.length,total=sorted.reduce((a,b)=>a+b,0);
  return{count:n,min:sorted[0],median:n%2?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2,
    p95:sorted[Math.max(0,Math.ceil(n*.95)-1)],max:sorted[n-1],mean:total/n,total};
};
function summarize(profile){
  const result={};
  for(const window of profile.windows){
    const frames=window.frames,stageNames=['entities','scene.prepare','scene.stream','scene.entities','scene.passPreparation','three.refraction','three.main'];
    const nativePainters=frames.flatMap(frame=>frame.nativePainters),requests={},callbacks={};
    for(const frame of frames){for(const [key,value]of Object.entries(frame.textureRequests))requests[key]=(requests[key]??0)+value;
      for(const [key,value]of Object.entries(frame.textureCallbacks))callbacks[key]=(callbacks[key]??0)+value;}
    result[window.name]={warmupCompleted:window.warmup.length,samples:frames.length,callbackMs:describe(frames.map(frame=>frame.callbackMs)),
      productionRenderMs:describe(frames.map(frame=>frame.productionRenderMs)),observerSelfMs:describe(frames.map(frame=>frame.observerSelfMs)),
      stagesMs:Object.fromEntries(stageNames.map(name=>[name,describe(frames.flatMap(frame=>Number.isFinite(frame.stagesMs[name])?[frame.stagesMs[name]]:[]))])),
      painterMs:Object.fromEntries(['local','remote','support'].map(role=>[role,describe(nativePainters.filter(value=>value.role===role).map(value=>value.ms))])),
      entityLoopExcludingPainterMs:describe(frames.flatMap(frame=>Number.isFinite(frame.stagesMs['scene.entities'])?[frame.stagesMs['scene.entities']-frame.nativePainters.reduce((sum,value)=>sum+value.ms,0)]:[])),
      textureRequests:requests,textureUpdateCallbacks:callbacks,
      passes:Object.fromEntries(['refraction','main'].map(name=>{const passes=frames.flatMap(frame=>frame.passes).filter(pass=>pass.name===name);return[name,{count:passes.length,
        calls:describe(passes.map(pass=>pass.calls)),triangles:describe(passes.map(pass=>pass.triangles)),textures:describe(passes.map(pass=>pass.textures))}];}))};
  }
  const before=result['control-before'],detail=result.detailed,after=result['control-after'];
  if(before?.samples&&detail?.samples&&after?.samples){
    const reference=(before.productionRenderMs.median+after.productionRenderMs.median)/2;
    result.overheadObservation={bracketedControlMedianMs:reference,detailedMedianMs:detail.productionRenderMs.median,
      observedMedianDifferenceMs:detail.productionRenderMs.median-reference,controlDriftMs:after.productionRenderMs.median-before.productionRenderMs.median,
      detailedRecorderSelfMeanMs:detail.observerSelfMs.mean,note:'Observed difference, not isolated causal overhead; retain raw timings and recorder self-time.'};
  }
  return result;
}
function summarizeThree(three){
  const frames=three.frames.filter(frame=>frame.detailed&&!frame.warmup),result={samples:frames.length,passes:{}};
  result.intraFrameShadowPairs=frames.flatMap(frame=>{
    const refraction=frame.passes.find(pass=>pass.name==='refraction'),main=frame.passes.find(pass=>pass.name==='main');
    if(!refraction?.shadowAfter||!main?.shadowAfter)return[];
    return[{frame:frame.index,refractionCalls:refraction.shadowWork.calls,mainCalls:main.shadowWork.calls,
      matchingWork:JSON.stringify(refraction.shadowWork)===JSON.stringify(main.shadowWork),
      matchingLightMatrices:JSON.stringify(refraction.shadowAfter.state.lights.map(light=>light.matrix))===JSON.stringify(main.shadowAfter.state.lights.map(light=>light.matrix))}];
  });
  for(const name of ['refraction','main']){
    const passes=frames.flatMap(frame=>frame.passes).filter(pass=>pass.name===name),stageNames=[...new Set(passes.flatMap(pass=>Object.keys(pass.stagesMs)))];
    const gl={};
    for(const pass of passes)for(const [key,value]of Object.entries(pass.gl)){
      const record=gl[key]??(gl[key]={phase:value.phase,method:value.method,count:0,ms:0,maxMs:0});
      record.count+=value.count;record.ms+=value.ms;record.maxMs=Math.max(record.maxMs,value.maxMs);
    }
    result.passes[name]={count:passes.length,stagesMs:Object.fromEntries(stageNames.map(stage=>[stage,describe(passes.map(pass=>pass.stagesMs[stage]))])),
      shadowCalls:describe(passes.flatMap(pass=>pass.shadowWork?[pass.shadowWork.calls]:[])),shadowTriangles:describe(passes.flatMap(pass=>pass.shadowWork?[pass.shadowWork.triangles]:[])),
      totalCalls:describe(passes.flatMap(pass=>pass.totalWork?[pass.totalWork.calls]:[])),totalTriangles:describe(passes.flatMap(pass=>pass.totalWork?[pass.totalWork.triangles]:[])),
      glByPhaseAndMethod:Object.values(gl).sort((a,b)=>b.ms-a.ms)};
  }
  return result;
}
let browser,game,peer,failure,measurementComplete=false;
const state=()=>game.evaluate(()=>{const value=window.__islesV1;return value?{actor:value.actor(),paused:value.paused(),hidden:document.hidden,
  vision:value.vision(),mask:value.mask(),audio:value.remoteAudio(),stats:value.stats(),peers:value.remotePresentation(),native:value.hunterVisuals(),timing:value.timing()}:null;});
try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',headless:true,args});report.browser=browser.version();
  const context=await browser.newContext({viewport:{width:1000,height:760},deviceScaleFactor:1});
  await context.addInitScript({content:`(${runtimeV273})();(${installThreeCostV274.toString()})();`});
  game=await context.newPage();peer=await context.newPage();
  for(const [name,page]of [['observer',game],['peer',peer]]){
    // Initial native asset decoding can exceed the old UI-action timeout on a
    // sparse checkout. This only bounds setup, before any measured window.
    page.setDefaultTimeout(60000);page.on('pageerror',error=>report.errors.push({page:name,error:error.message}));
    page.on('crash',()=>report.crashes.push({page:name,at:new Date().toISOString()}));
    page.on('console',message=>{if(message.type()==='error')report.errors.push({page:name,error:message.text()});if(message.type()==='warning')report.warnings.push({page:name,error:message.text()});});
    native.observe(page,origin);
  }
  await peer.goto(origin+'/peer');await peer.waitForFunction(()=>window.islesVocalPeerQA?.state().status==='open');
  await game.goto(origin+'/?hunter=a');await game.locator('[data-isles-room-name]').fill('Observateur V270');
  await game.locator('[data-isles-room-code]').fill('K7M2QX');await game.locator('[data-isles-room-join]').click();
  await game.waitForFunction(()=>window.__islesV1?.stats().hunterReady&&window.__islesV1.room()?.status==='open',null,{timeout:240000});
  await game.bringToFront();report.setup={initialPaused:(await state()).paused};
  if(report.setup.initialPaused)await game.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
  await game.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();
  const base=(await state()).actor;await peer.evaluate(value=>window.islesVocalPeerQA.place({x:value.x+5,y:value.y,z:value.z}),base);
  await game.waitForFunction(()=>window.__islesV1.stats().nativeRemoteReady===1,null,{timeout:240000});
  game.setDefaultTimeout(15000);peer.setDefaultTimeout(15000);
  await game.keyboard.press('KeyL');await game.waitForTimeout(1000);
  if(condition==='cloaked'){await game.keyboard.press('KeyC');
    await game.waitForFunction(()=>window.__islesV1.actor().cloaked&&window.__islesV1.hunterVisuals().find(entry=>entry.id==='me')?.cloaked>.99,null,{timeout:15000});}
  await game.locator('[data-isles-play-v1] > canvas[tabindex="0"]').screenshot({path:resolve(out,'condition-before.png')});
  report.before=await state();
  assert.equal(report.before.actor.cloaked,condition==='cloaked');
  assert.ok(condition==='visible'?report.before.native.find(entry=>entry.id==='me').cloaked===0:report.before.native.find(entry=>entry.id==='me').cloaked>.99);
  assert.equal(report.before.paused,false);assert.equal(report.before.hidden,false);assert.equal(report.before.vision,'normal');
  assert.equal(report.before.stats.hunterMissing,0);assert.equal(report.before.stats.nativeRemoteMissing,0);assert.equal(report.before.audio.active,0);
  assert.equal(report.before.peers.peers[0]?.view?.profile?.appearance?.bodyMorphId,'feral');
  for(const [key,value]of Object.entries(report.configuration.expectedLoadedScene))assert.equal(report.before.stats[key],value,`Complete V272 scene: ${key}`);
  report.graphics=await game.evaluate(()=>{
    const canvas=document.querySelector('[data-isles-play-v1] > canvas[tabindex="0"]'),gl=canvas.getContext('webgl2'),debug=gl?.getExtension('WEBGL_debug_renderer_info');
    return{canvas:{width:canvas.width,height:canvas.height,cssWidth:canvas.clientWidth,cssHeight:canvas.clientHeight},
      contextAttributes:gl?.getContextAttributes(),version:gl?.getParameter(gl.VERSION),renderer:gl?.getParameter(gl.RENDERER),
      unmaskedRenderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,unmaskedVendor:debug?gl.getParameter(debug.UNMASKED_VENDOR_WEBGL):null};
  });
  console.log('V274 '+condition+': full original scene ready; fixed 3 × (2 warmup + 6 completed renders), no commands during windows.');
  // The promise resolves from the existing production callback. No polling RAF,
  // interval, screenshot, CDP evaluation or injected event occurs in the windows.
  let deadline;
  try{await Promise.race([game.evaluate(()=>window.__islesThreeCostV274.start()),new Promise((_,reject)=>{deadline=setTimeout(()=>reject(new Error('Fixed profile did not complete within 240 seconds')),240000);})]);}
  finally{clearTimeout(deadline);}
  report.profile=await game.evaluate(()=>window.__islesRenderProfileV273.report());
  report.three=await game.evaluate(()=>window.__islesThreeCostV274.report());report.after=await state();
  assert.equal(report.three.errors.length,0);assert.equal(report.three.completedFrames,24);
  for(const frame of report.three.frames){assert.equal(frame.local.cloaked,condition==='cloaked');
    assert.ok(condition==='visible'?frame.local.cloakAmount===0:frame.local.cloakAmount>.99,'Condition must remain unchanged in every completed frame');
    assert.equal(frame.passes.filter(pass=>pass.name==='refraction').length,condition==='cloaked'?1:0);}
  assert.equal(report.profile.finished,true);assert.equal(report.profile.errors.length,0);assert.equal(report.profile.completedFrames,24);
  for(const window of report.profile.windows){
    assert.equal(window.warmup.length,2);assert.equal(window.frames.length,6);
    for(const frame of [...window.warmup,...window.frames]){
      assert.equal(frame.completedRender,true);assert.ok(frame.renderTokenAfter>frame.renderTokenBefore);assert.equal(frame.paused,false);assert.equal(frame.hidden,false);
      assert.equal(frame.scene.zones,49);assert.equal(frame.scene.vision,'normal');
    }
  }
  for(const frame of report.profile.windows.find(window=>window.name==='detailed').frames){
    assert.equal(frame.passes.filter(pass=>pass.name==='main').length,1);assert.ok(frame.passes.every(pass=>pass.autoReset===true));
    assert.equal(frame.nativePainters.filter(value=>value.role==='local').length,1);assert.equal(frame.nativePainters.filter(value=>value.role==='remote').length,1);
    assert.ok(frame.nativePainters.every(value=>value.opticsIntensity===0),'Idle comparison requires zero optics intensity');
  }
  for(const [key,value]of Object.entries(report.configuration.expectedLoadedScene))assert.equal(report.after.stats[key],value,`Scene remains complete: ${key}`);
  assert.equal(report.after.stats.nativeRemoteReady,1);assert.equal(report.after.stats.hunterMissing,0);assert.equal(report.after.stats.nativeRemoteMissing,0);
  measurementComplete=true;
}catch(error){failure=error;report.failure=String(error?.stack??error);console.error(report.failure);
  if(game)try{report.failurePage=await game.evaluate(()=>({url:location.href,readyState:document.readyState,body:document.body.innerHTML.slice(0,24000)}));}catch{}
}
finally{
  if(game){
    if(!report.three)try{report.three=await game.evaluate(()=>window.__islesThreeCostV274?.report());}catch(error){report.errors.push({stage:'collect Three profile',error:String(error)});}
    if(!report.profile)try{report.profile=await game.evaluate(()=>window.__islesRenderProfileV273?.report());}catch(error){report.errors.push({stage:'collect profile',error:String(error)});}
    try{
      if(await game.evaluate(()=>!!window.__islesV1)){
        await game.evaluate(()=>{window.__profileDisposedStatsV273=window.__islesV1.stats;window.__profileDisposedAudioV273=window.__islesV1.remoteAudio;});
        await game.getByRole('button',{name:'Quitter',exact:true}).click();await game.locator('[data-isles-hub-v1]').waitFor();
        report.cleanup.observer=await game.evaluate(()=>({resources:window.__profileDisposedStatsV273().resources,audio:window.__profileDisposedAudioV273(),
          campaignUnchanged:localStorage.getItem('yautja-long-hunt.save')===window.__islesCampaignBefore}));
      }
    }catch(error){report.cleanup.observerError=String(error);}
  }
  if(peer)try{await peer.evaluate(()=>window.islesVocalPeerQA?.dispose());report.cleanup.peerDisposed=true;}catch(error){report.cleanup.peerError=String(error);}
  try{await browser?.close();report.cleanup.browserClosed=!!browser;}catch(error){report.cleanup.browserError=String(error);}
  relay.close();await new Promise(ok=>server.close(ok));report.cleanup.serverClosed=true;
  report.nativeAssets=native.evidence();report.nativeAudio=audio.evidence();
  try{native.assertSuccessful();audio.assertSuccessful();}catch(error){report.errors.push({stage:'native resources',error:String(error)});}
  if(measurementComplete){const cleaned=report.cleanup.observer;
    if(!cleaned?.resources?.closed||cleaned.resources.resources!==0||cleaned.resources.scopes!==0||!cleaned.audio?.closed||cleaned.audio.channels!==0||cleaned.audio.slots!==0||
      !cleaned.campaignUnchanged||!report.cleanup.peerDisposed||!report.cleanup.browserClosed||!report.cleanup.serverClosed)
      report.errors.push({stage:'cleanup',error:'Resource/audio/peer/browser/server cleanup or unchanged campaign was not confirmed.'});
  }
  for(const [file,hash]of Object.entries(sourceSha256))try{if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);}catch{report.changedDuringRun.push(file);}
  if(report.profile){report.summary=summarize(report.profile);if(report.profile.errors.length)report.errors.push({stage:'instrumentation',errors:report.profile.errors});}
  if(report.three){report.threeSummary=summarizeThree(report.three);if(report.three.errors.length)report.errors.push({stage:'Three instrumentation',errors:report.three.errors});}
  report.status=measurementComplete&&!failure&&!report.errors.length&&!report.crashes.length&&!report.changedDuringRun.length?'DIAGNOSTIC_COMPLETE':'DIAGNOSTIC_INCOMPLETE';
  report.finishedAt=new Date().toISOString();await writeFile(resolve(out,'verification.json'),JSON.stringify(report)+'\n');
}
console.log(JSON.stringify({status:report.status,caseName,detailed:report.summary?.detailed,overheadObservation:report.summary?.overheadObservation,
  three:report.threeSummary,errors:report.errors.length,warnings:report.warnings.length,output:out}));
if(report.status!=='DIAGNOSTIC_COMPLETE')process.exitCode=1;
