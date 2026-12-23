#!/usr/bin/env node
/** Full native Isles scenes. Compilation and each browser run have separate
 * processes; memory diagnostics never change game state, art or resolution. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {spawn,execFileSync} from "node:child_process";
import {createReadStream,statfsSync} from "node:fs";
import {appendFile,mkdir,mkdtemp,readFile,readdir,writeFile,stat,rm} from "node:fs/promises";
import {createServer} from "node:http";
import {relative,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {freemem,totalmem,tmpdir} from "node:os";

const root=fileURLToPath(new URL("../",import.meta.url));
const self=fileURLToPath(import.meta.url);
const out=resolve(root,process.env.QA_ISLES_PHG_V284_OUT??"production/phg-mimicry-arsenal-20261210/v284/isles/browser");
assert.ok(!out.startsWith(resolve(root,"production/phg-mimicry-arsenal-20261210/v283")),"Historical V283 evidence is immutable");
let temporaryDir=process.env.QA_ISLES_PHG_V284_WORK_DIR;
let bundleDir=resolve(temporaryDir??out,"bundle");
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const head=()=>execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
const writeJson=(path,value)=>writeFile(path,JSON.stringify(value,null,2)+"\n");
const fileSha=async path=>{
  const hash=createHash("sha256");for await(const chunk of createReadStream(path))hash.update(chunk);return hash.digest("hex");
};
const sourceFiles=["scripts/qa-isles-phg-v284.mjs","scripts/qa-native-public-server-v94-20261203.mjs",
  "scripts/qa-native-audio-server-20261208.mjs","tests/fixtures/isles-phg-assets-v284.json","package-lock.json"];
const changedSources=async sources=>{
  const changed=[];for(const [file,hash]of Object.entries(sources))try{
    if(await fileSha(resolve(root,file))!==hash)changed.push(file);
  }catch{changed.push(file);}return changed;
};
const diskState=path=>{if(!path)return null;try{const disk=statfsSync(path);return{path,availableBytes:disk.bavail*disk.bsize,totalBytes:disk.blocks*disk.bsize};}catch{return null;}};
const ownMemory=label=>({label,at:new Date().toISOString(),pid:process.pid,
  memory:process.memoryUsage(),maxRssKiB:process.resourceUsage().maxRSS,
  host:{freeBytes:freemem(),totalBytes:totalmem()},
  disk:{reports:diskState(out),temporary:diskState(temporaryDir)},
  note:"Host memory is not a measured executor/cgroup limit."});

async function processTreeMemory(pid){
  // PPid discovery includes children launched by non-main Node threads. Only
  // this stage's descendants are retained, never unrelated process details.
  const pids=(await readdir("/proc").catch(()=>[])).filter(value=>/^\d+$/.test(value));
  const records=await Promise.all(pids.map(async value=>{
    try{
      const status=await readFile(`/proc/${value}/status`,"utf8");
      const scalar=name=>Number(new RegExp(`^${name}:\\s+(\\d+)`,"m").exec(status)?.[1]??0);
      return{pid:Number(value),parentPid:scalar("PPid"),name:/^Name:\s+(.+)$/m.exec(status)?.[1],
        rssBytes:scalar("VmRSS")*1024,peakRssBytes:scalar("VmHWM")*1024};
    }catch{return null;}
  }));
  const entries=[],pending=[pid],seen=new Set();
  while(pending.length){const current=pending.pop();if(seen.has(current))continue;seen.add(current);
    const record=records.find(entry=>entry?.pid===current);if(record)entries.push(record);
    pending.push(...records.filter(entry=>entry?.parentPid===current).map(entry=>entry.pid));
  }
  return{at:new Date().toISOString(),rootPid:pid,available:entries.some(entry=>entry.pid===pid),source:"proc-ppid",entries,
    sampledTreeRssBytes:entries.reduce((sum,p)=>sum+p.rssBytes,0),hostFreeBytes:freemem()};
}

async function childStage(stage,args){
  const startedAt=new Date().toISOString(),log=resolve(out,stage+"-memory.ndjson");
  const child=spawn(process.execPath,[self,...args],{cwd:root,
    env:{...process.env,QA_ISLES_PHG_V284_OUT:out,QA_ISLES_PHG_V284_WORK_DIR:temporaryDir,TMPDIR:temporaryDir},stdio:"inherit"});
  const completed=new Promise((ok,fail)=>{child.once("error",fail);child.once("close",(code,signal)=>ok({code,signal}));});
  let busy=false,samples=0,sampledPeakTreeRssBytes=0;
  const record=async()=>{
    if(busy||!child.pid)return;busy=true;
    try{const item=await processTreeMemory(child.pid);samples++;
      sampledPeakTreeRssBytes=Math.max(sampledPeakTreeRssBytes,item.sampledTreeRssBytes);
      await appendFile(log,JSON.stringify(item)+"\n");
    }finally{busy=false;}
  };
  const sampleIntervalMs=stage==="compile"?100:1000;
  await record();const timer=setInterval(()=>{void record().catch(error=>console.error("Memory observation failed:",error.message));},sampleIntervalMs);
  let result;
  try{result=await completed;}
  finally{clearInterval(timer);}
  return{stage,startedAt,finishedAt:new Date().toISOString(),...result,samples,sampleIntervalMs,sampledPeakTreeRssBytes,
    limitation:"Sampled process-tree RSS can miss a shorter peak. Child-reported VmHWM/resourceUsage are recorded separately."};
}

async function compile(){
  await mkdir(bundleDir,{recursive:true});
  const report={schema:1,startedAt:new Date().toISOString(),sourceCommit:head(),node:process.version,
    sources:{},phases:[ownMemory("before-esbuild-import")],configuration:{write:true,platform:"browser",target:"es2022",jsx:"automatic",viewport:{width:1100,height:800},deviceScaleFactor:1},status:"FAIL"};
  let stop=()=>{};
  try{
    const esbuild=await import("esbuild");stop=esbuild.stop;report.esbuildVersion=esbuild.version;
    report.phases.push(ownMemory("before-build"));
    const build=await esbuild.build({absWorkingDir:root,entryPoints:["tests/browser/isles-phg-v284.fixture.tsx"],bundle:true,write:true,
      format:"esm",platform:"browser",target:"es2022",jsx:"automatic",outfile:resolve(bundleDir,"fixture.js"),metafile:true,
      loader:{".module.css":"local-css"},external:["/game/*"],
      define:{"process.env.NODE_ENV":'"production"',"process.env.NEXT_PUBLIC_ISLES_V1_QA":'"1"'},logLevel:"silent",
      plugins:[{name:"native-isles-source-provenance",setup(builder){builder.onLoad({filter:/\.(tsx?|jsx?|mjs|json|css)$/},async args=>{
        if(!args.path.startsWith(root)||args.path.includes("/node_modules/"))return;
        // Hash, then let esbuild's normal file loader read the same source.
        // This avoids copying every module through the JavaScript plugin IPC.
        // Every input hash is checked again after compilation and the browser.
        report.sources[relative(root,args.path).replaceAll("\\","/")]=await fileSha(args.path);
      });}},{name:"case-sensitive-biomask-modules",setup(builder){
        builder.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,args.path+(args.path.endsWith("/BiomaskEditions")?".tsx":".ts"))}));
      }}]});
    report.phases.push(ownMemory("after-disk-build"));
    report.moduleCount=Object.keys(build.metafile.inputs).length;
    report.inputBytes=Object.values(build.metafile.inputs).reduce((sum,input)=>sum+input.bytes,0);
    report.outputs={};for(const file of ["fixture.js","fixture.css"]){
      const path=resolve(bundleDir,file);report.outputs[file]={bytes:(await stat(path)).size,sha256:await fileSha(path)};
    }
    for(const file of sourceFiles)report.sources[file]=await fileSha(resolve(root,file));
    report.changedDuringCompile=await changedSources(report.sources);
    assert.deepEqual(report.changedDuringCompile,[],"Sources changed while compiling");assert.equal(head(),report.sourceCommit,"Source commit changed while compiling");
    report.status="PASS";
  }catch(error){report.failure=String(error.stack??error);console.error(report.failure);process.exitCode=1;}
  finally{stop();report.phases.push(ownMemory("after-esbuild-stop"));report.finishedAt=new Date().toISOString();await writeJson(resolve(out,"compile.json"),report);}
  console.log(JSON.stringify({phase:"compile",status:report.status,modules:report.moduleCount,outputs:report.outputs}));
}

async function prepareNativeAssets(sourceCommit,manifestHash){
  // Resolve the bounded V284 fixture leaves before a browser has live audio
  // deadlines. A promisor fetch here cannot starve the HTTP server's event loop.
  const manifestPath="tests/fixtures/isles-phg-assets-v284.json",bytes=await readFile(resolve(root,manifestPath));
  assert.equal(sha(bytes),manifestHash,"Prepared native asset inventory must match the source snapshot");
  const paths=JSON.parse(bytes.toString("utf8")).assets;
  assert.ok(Array.isArray(paths)&&paths.every(path=>/^\/(game|assets|audio|sprites)\//.test(path)&&!path.includes("..")&&!path.includes("\\")),"Invalid bounded native asset list");
  const required=[...new Set([...paths,"/audio/manifest.json"])].map(path=>"public"+path);
  const report={sourceCommit,manifestPath,manifestSha256:manifestHash,startedAt:new Date().toISOString(),assets:[],
    scope:"Exact Git blobs prepared before Chromium; no game state, asset substitution or request-failure exception."};
  const tree=execFileSync("git",["ls-tree","-z",sourceCommit,"--",...required],{cwd:root,encoding:"utf8",maxBuffer:1024*1024});
  const entries=new Map(tree.split("\0").filter(Boolean).map(entry=>{
    const parsed=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(entry);assert.ok(parsed,"Native inventory leaves must be regular Git blobs");return[parsed[3],parsed[2]];
  }));
  for(const path of required){
    const gitBlob=entries.get(path);assert.ok(gitBlob,"Missing committed native fixture resource: "+path);
    const started=performance.now();
    const blob=execFileSync("git",["cat-file","blob",gitBlob],{cwd:root,maxBuffer:32*1024*1024});
    assert.equal(createHash("sha1").update("blob "+blob.length+"\0").update(blob).digest("hex"),gitBlob,"Prepared bytes must match HEAD");
    report.assets.push({path,gitBlob,bytes:blob.length,sha256:sha(blob),readMilliseconds:performance.now()-started});
  }
  report.status="PASS";report.finishedAt=new Date().toISOString();return report;
}

async function runBrowser(caseName){
  const compileReport=JSON.parse(await readFile(resolve(out,"compile.json"),"utf8"));
  assert.equal(compileReport.status,"PASS");
  assert.deepEqual(await changedSources(compileReport.sources),[],"The browser must consume the exact compiled source snapshot");
  assert.equal(head(),compileReport.sourceCommit,"Committed assets must remain pinned to the compiled HEAD");
  for(const [file,record]of Object.entries(compileReport.outputs))assert.equal(await fileSha(resolve(bundleDir,file)),record.sha256,"Compiled bytes changed: "+file);
  const caseDir=resolve(out,caseName);await mkdir(caseDir,{recursive:true});
  const {chromium}=await import("playwright-core");
  const {createPinnedNativePublicServerV94}=await import("./qa-native-public-server-v94-20261203.mjs");
  const {createPinnedNativeAudioServer20261208}=await import("./qa-native-audio-server-20261208.mjs");
  const native=createPinnedNativePublicServerV94({root,publicPrefixes:["/game/","/sprites/"]});
  const audio=await createPinnedNativeAudioServer20261208({root});
  const catalog=JSON.parse(await readFile(resolve(root,"app/game/data/producedArsenal.json"),"utf8"));
  const modelIds=["feral-crossbolt-gun-phg","jotun-shock-gauntlet-phg","feral-wrist-shield","witch-scout-drone-phg","city-wrist-launcher-phg"];
  const assetIds=new Set(catalog.entries.filter(entry=>modelIds.includes(entry.id)).flatMap(entry=>entry.visuals.map(v=>v.assetId)));
  const allowed=new Set(catalog.assets.filter(asset=>assetIds.has(asset.id)).map(asset=>"public"+asset.src));
  allowed.add("public/assets/phg-crossbolt-v282/crossbolt.png");
  const kitManifestPath="app/game/data/modularWeaponKits.json";
  const kitManifestBytes=execFileSync("git",["show",compileReport.sourceCommit+":"+kitManifestPath],{cwd:root,maxBuffer:8*1024*1024});
  assert.equal(sha(kitManifestBytes),compileReport.sources[kitManifestPath],"Native kit declarations must match the compiled source");
  const kitParts=new Map(JSON.parse(kitManifestBytes.toString("utf8")).kits.filter(kit=>modelIds.includes(kit.modelId))
    .flatMap(kit=>kit.parts.map(part=>["public"+part.src,{modelId:kit.modelId,partId:part.id,sha256:part.sha256,bytes:part.bytes}])));
  for(const path of kitParts.keys()){
    assert.ok(/^public\/assets\/modular-weapons\/[^/]+\/[^/]+\.png$/.test(path)&&!path.includes("..")&&!path.includes("\\"),"Invalid declared native kit path");
    allowed.add(path);
  }
  const served=new Map();
  const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Isles · PHG V284</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}button{cursor:pointer}</style><body><div id="root"></div><script type="module" src="/fixture.js"></script>';
  const server=createServer(async(req,res)=>{
    try{
      const path=new URL(req.url??"/","http://localhost").pathname;
      if(path==="/"){res.writeHead(200,{"content-type":"text/html;charset=utf-8"});res.end(html);return;}
      if(path==="/fixture.js"||path==="/fixture.css"){
        res.writeHead(200,{"content-type":path.endsWith(".js")?"text/javascript":"text/css","cache-control":"no-store"});
        createReadStream(resolve(bundleDir,path.slice(1))).on("error",error=>res.destroy(error)).pipe(res);return;
      }
      const gitPath="public"+path;
      if(allowed.has(gitPath)){
        // Read exact committed bytes for this request, without retaining their
        // buffers between requests or substituting missing native art.
        const bytes=execFileSync("git",["show",compileReport.sourceCommit+":"+gitPath],{cwd:root,maxBuffer:8*1024*1024});
        const part=kitParts.get(gitPath);
        if(part){assert.equal(bytes.length,part.bytes,"Native kit part bytes: "+gitPath);assert.equal(sha(bytes),part.sha256,"Native kit part SHA256: "+gitPath);}
        const previous=served.get(gitPath);served.set(gitPath,{path:gitPath,bytes:bytes.length,sha256:sha(bytes),requests:(previous?.requests??0)+1});
        res.writeHead(200,{"content-type":"image/png","cache-control":"no-store"});res.end(bytes);return;
      }
      if(await audio.serve(req,res)||await native.serve(req,res))return;
      res.writeHead(404);res.end();
    }catch(error){res.writeHead(500);res.end("Native fixture resource failed");console.error(String(error));}
  });
  await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
  const origin=`http://127.0.0.1:${server.address().port}`;
  const report={schema:1,case:caseName,createdAt:new Date().toISOString(),sourceCommit:compileReport.sourceCommit,
    sourceSha256:compileReport.sources,bundle:compileReport.outputs,checks:[],captures:[],errors:[],warnings:[],phases:[],resourceEvents:[],
    modularKitSource:{path:kitManifestPath,sourceCommit:compileReport.sourceCommit,sha256:sha(kitManifestBytes),parts:[...kitParts].map(([path,part])=>({path,...part}))},
    scope:"Complete production IslesMode with native Canvas/Three, actual audio bus, ordinary buttons, keyboard and mouse. QA observations are read-only.",
    limitations:["No multiplayer transport is exercised.","Software WebGL does not certify target performance or franchise 1:1 art.",
      "Process memory is observational; a crash without a diagnostic cause is not automatically attributed to an OOM."]};
  let browser,page,cdp,failure;
  const observe=async label=>{
    const item=ownMemory(label);
    if(cdp)try{const {metrics}=await cdp.send("Performance.getMetrics");
      item.browser=Object.fromEntries(metrics.filter(m=>["JSHeapUsedSize","JSHeapTotalSize","Nodes","Documents","TaskDuration"].includes(m.name)).map(m=>[m.name,m.value]));
    }catch(error){item.browserObservationError=String(error.message);}
    report.phases.push(item);await writeJson(resolve(caseDir,"progress.json"),{case:caseName,phases:report.phases,checks:report.checks.length,errors:report.errors});
  };
  const check=(name,evidence)=>{report.checks.push({name,status:"PASS",evidence});console.log("PASS "+caseName+": "+name);};
  const wait=async(fn,arg)=>page.waitForFunction(fn,arg,{timeout:45000,polling:50});
  const key=async code=>page.keyboard.press(code,{delay:30});
  const snapshot=()=>page.evaluate(()=>{const q=window.__islesV1,e=q.equipment();return{equipment:JSON.parse(JSON.stringify(e)),visual:q.hunterVisuals().find(v=>v.id==="me"),
    mask:q.mask(),face:q.face(),seconds:q.seconds(),paused:q.paused(),stats:q.stats(),actor:q.actor(),vision:q.vision(),rotation:q.rotation(),
    feedback:typeof q.weaponFeedback==="function"?q.weaponFeedback():null,
    subjects:typeof q.subjects==="function"?q.subjects():[],
    weaponText:document.querySelector("[data-isles-weapon]")?.textContent,magazineText:document.querySelector("[data-isles-magazine]")?.textContent};});
  const capture=async name=>{const path=resolve(caseDir,name+".png");await page.screenshot({path});report.captures.push({file:name+".png",sha256:await fileSha(path)});};
  try{
    report.nativePreparation=await prepareNativeAssets(compileReport.sourceCommit,compileReport.sources["tests/fixtures/isles-phg-assets-v284.json"]);
    await writeJson(resolve(caseDir,"native-preparation.json"),report.nativePreparation);
    await observe("pinned-v284-assets-prepared");
    await observe("before-browser-launch");
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,
      args:["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--in-process-gpu","--no-zygote","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
    report.browser=browser.version();report.viewport={width:1100,height:800};report.deviceScaleFactor=1;
    page=await browser.newPage({viewport:report.viewport,deviceScaleFactor:1});
    page.on("pageerror",e=>report.errors.push(e.message));page.on("crash",()=>report.errors.push("Page crashed"));
    page.on("console",m=>{if(m.type()==="warning")report.warnings.push(m.text());if(m.type()==="error")report.errors.push(m.text());});
    const requestIds=new WeakMap();let nextRequestId=0;const networkStarted=performance.now();
    const traceRequest=(event,request,extra={})=>{
      const url=new URL(request.url());if(url.origin!==origin)return;
      if(!requestIds.has(request))requestIds.set(request,++nextRequestId);
      report.resourceEvents.push({id:requestIds.get(request),event,path:url.pathname,at:new Date().toISOString(),
        elapsedMilliseconds:performance.now()-networkStarted,phase:report.phases.at(-1)?.label,...extra});
    };
    page.on("request",request=>traceRequest("request",request));
    page.on("response",response=>traceRequest("response",response.request(),{status:response.status()}));
    page.on("requestfinished",request=>traceRequest("finished",request));
    page.on("requestfailed",request=>traceRequest("failed",request,{failure:request.failure()?.errorText}));
    cdp=await page.context().newCDPSession(page);await cdp.send("Performance.enable");
    await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());native.observe(page,origin);
    await page.goto(origin+"/?case="+encodeURIComponent(caseName));await observe("document-loaded");
    await page.waitForSelector("[data-isles-hub-v1]",{timeout:90000});await observe("native-hub-mounted");
    const fixture=await page.evaluate(()=>window.__islesPhgV284Fixture);assert.equal(fixture.case,caseName);
    if(fixture.reverseMap)await page.locator(`[data-isles-reverse-choice="${fixture.reverseMap}"]`).click();
    await page.locator(`[data-isles-start="${fixture.mode}"]`).click({timeout:45000});
    await wait(()=>window.__islesV1?.hunterVisuals().some(v=>v.id==="me"&&v.native&&v.missing===0));
    if(caseName==="burn"){
      // Reverse hunt streams wildlife when the world opens. Wait for the
      // initial local requests before the player starts the approach.
      report.networkSettledAtSpawn=await native.settled(page);
      assert.ok(report.networkSettledAtSpawn.settled,"Native resources must settle at spawn");
      await observe("native-spawn-ready");
    }
    const playCanvas=page.locator('[data-isles-play-v1] > canvas[tabindex="0"]');
    assert.equal(await playCanvas.count(),1,"One interactive Isles canvas must be present");
    await playCanvas.click({position:{x:550,y:400}});
    assert.equal(await playCanvas.evaluate(node=>document.activeElement===node),true,"The Isles canvas must have keyboard focus");
    await observe("native-scene-ready");
    if(caseName==="crossbolt")await crossbolt({page,wait,key,snapshot,capture,check,observe,report});
    else if(caseName==="burn")await burn({page,wait,key,snapshot,capture,check,observe,fixture,report});
    else await activation({page,wait,key,snapshot,capture,check,observe,fixture});
    // The approach can stream new wildlife even after a quiet network sample.
    // Stop movement via the player controls before waiting for those models.
    if(caseName==="burn"){
      if(!await page.evaluate(()=>window.__islesV1.paused()))await page.locator("[data-isles-pause]").click();
      await wait(()=>window.__islesV1.paused());
      await page.getByRole("dialog",{name:"Chasse en pause"}).waitFor();
      await observe("native-pause-before-leave");
    }
    const exit=caseName==="burn"?"Retour aux Îles":"Quitter";
    const button=page.getByRole("button",{name:exit,exact:true});
    await button.waitFor({state:"visible"});
    report.networkSettledBeforeLeave=await native.settled(page,{quietMs:caseName==="burn"?2000:750});
    assert.ok(report.networkSettledBeforeLeave.settled,"Native resources must settle before leaving");
    await observe("network-settled-before-leave");
    await button.click();await wait(()=>!window.__islesV1);
    const campaign=await page.evaluate(()=>{const f=window.__islesPhgV284Fixture;return{unchanged:localStorage.getItem(f.campaignKey)===f.before,active:!!window.__islesV1};});
    assert.equal(campaign.unchanged,true);assert.equal(campaign.active,false);check("leaving destroys the scene without changing the campaign snapshot",campaign);
    if(caseName==="burn"){
      const wildlife=report.resourceEvents.filter(e=>e.path.endsWith(".glb"));
      console.log("WILDLIFE",JSON.stringify(wildlife.map(({event,path,phase,status})=>({event,path,phase,status}))));
      for(const path of ["/game/isles/models/lion.glb","/game/isles/models/cerf.glb"])
        assert.ok(wildlife.some(e=>e.path===path&&e.event==="finished"),"Incomplete native model "+path);
    }
    native.assertSuccessful();audio.assertSuccessful();
    if(caseName==="crossbolt")assert.ok(served.get("public/assets/phg-crossbolt-v282/crossbolt.png")?.requests>0&&served.get("public/assets/produced-arsenal/feral-crossbolt-gun-phg-v280.png")?.requests>0);
    assert.deepEqual(report.errors,[]);check("all requested native artwork and audio were served from their pinned Git bytes",{producedArt:[...served.values()]});
    if(caseName==="crossbolt")assert.equal(report.checks.length,8,"All eight original native Isles checks remain mandatory");
    await observe("native-scene-disposed");
  }catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);}
  finally{
    if(failure&&page)try{await capture("failure");report.pageText=await page.locator("body").innerText();report.lastObservation=await snapshot();}catch{}
    report.changedDuringRun=await changedSources(compileReport.sources);
    if(report.changedDuringRun.length||head()!==compileReport.sourceCommit){failure??=Error("Sources changed during the proof");report.failure??=String(failure);}
    report.assets=native.evidence();report.audio=audio.evidence();report.producedArt=[...served.values()];
    await browser?.close();await new Promise(ok=>server.close(ok));report.phases.push(ownMemory("after-browser-close"));
    report.status=failure?"FAIL":"PASS";report.finishedAt=new Date().toISOString();await writeJson(resolve(caseDir,"verification.json"),report);
    console.log(JSON.stringify({phase:"browser",case:caseName,status:report.status,checks:report.checks.length,out:caseDir}));
  }
  if(failure)process.exitCode=1;
}

async function crossbolt({page,wait,key,snapshot,capture,check,observe,report}){
  const model="feral-crossbolt-gun-phg";
  await key("u");await wait(()=>document.querySelector("[data-isles-weapon]")?.textContent.includes("Crossbolt"));
  const initial=await snapshot(),reserve=initial.equipment.ammo["spear-gun"];
  assert.equal(initial.equipment.modelIds["spear-gun"],model);assert.equal(initial.visual.crossboltLoaded,true);
  assert.match(initial.magazineText,/3\/3/);check("the equipped campaign model reaches the native scene, loaded component and magazine HUD",initial);await capture("crossbolt-ready");
  for(let i=1;i<=3;i++){
    await wait(()=>!window.__islesV1.equipment().cooldowns["spear-gun"]);await key("f");
    await wait(expected=>window.__islesV1.equipment().ammo["spear-gun"]===expected,reserve-i);
  }
  await wait(()=>!window.__islesV1.equipment().cooldowns["spear-gun"]);
  await wait(()=>document.querySelector("[data-isles-magazine]")?.textContent.includes("0/3"));
  const empty=await snapshot();assert.equal(empty.equipment.weaponMechanics.models[model].magazineRemaining,0);assert.equal(empty.visual.crossboltLoaded,false);
  check("three public shots empty the actual magazine while the remaining reserve cannot display a loaded bolt",empty);await capture("crossbolt-empty");await observe("crossbolt-empty");
  await key("f");await wait(id=>window.__islesV1.equipment().weaponMechanics.models[id].reloadRemainingSeconds>0,model);
  await key("Escape");await wait(()=>window.__islesV1.paused());
  const interrupted=await snapshot();assert.equal(interrupted.equipment.weaponMechanics.models[model].magazineRemaining,0);
  assert.equal(interrupted.equipment.weaponMechanics.models[model].reloadRemainingSeconds,0);assert.equal(interrupted.equipment.ammo["spear-gun"],reserve-3);
  check("public pause interrupts rearming without a free chamber or ammunition",interrupted);
  // The actual public resume button is retained, including the original pause
  // and weapon-switch sequence; no QA state setter is used.
  await page.getByRole("button",{name:"Reprendre la chasse",exact:true}).click();
  await wait(()=>!window.__islesV1.paused());await key("u");await wait(()=>window.__islesV1.equipment().selected===0);
  await key("u");await wait(()=>window.__islesV1.equipment().selected===1);
  const switched=await snapshot();assert.equal(switched.equipment.weaponMechanics.models[model].magazineRemaining,0);assert.equal(switched.visual.crossboltLoaded,false);
  check("switching away and back preserves the empty magazine",switched);
  // Observe the actual public key event before native input consumes it. A Node
  // snapshot requested after the key can arrive part-way through the reload.
  // Neither this listener nor its frame sampler writes to the game or its clock.
  const reloadObserver=await page.evaluateHandle(id=>{
    let inputAt=null,frame=0,stopped=false;
    const trace=[];
    const sample=()=>{
      if(stopped)return;
      const q=window.__islesV1,e=q.equipment(),m=e.weaponMechanics.models[id];
      const row={seconds:q.seconds(),remaining:m.reloadRemainingSeconds,magazine:m.magazineRemaining,
        loaded:q.hunterVisuals().find(v=>v.id==="me")?.crossboltLoaded,ammo:e.ammo["spear-gun"]};
      trace.push(row);
      if(row.magazine===3&&row.remaining===0&&row.loaded===true||trace.length>=600)return;
      frame=requestAnimationFrame(sample);
    };
    const onKey=event=>{
      if(event.code!=="KeyF"||inputAt!==null)return;
      inputAt=window.__islesV1.seconds();frame=requestAnimationFrame(sample);
    };
    window.addEventListener("keydown",onKey,true);
    return{evidence:()=>({inputAt,trace}),stop:()=>{
      stopped=true;cancelAnimationFrame(frame);window.removeEventListener("keydown",onKey,true);
    }};
  },model);
  try{
    await key("f");await wait(id=>window.__islesV1.equipment().weaponMechanics.models[id].reloadRemainingSeconds>0,model);
    const reloading=await snapshot();assert.equal(reloading.visual.crossboltLoaded,false);assert.equal(reloading.equipment.ammo["spear-gun"],reserve-3);
    await wait(id=>window.__islesV1.equipment().weaponMechanics.models[id].magazineRemaining===3,model);
    await wait(()=>window.__islesV1.hunterVisuals().find(v=>v.id==="me")?.crossboltLoaded===true);
    // The 50 ms polls above can see the restored chamber between two frames.
    // The sampler records it on its next frame; read the trace only after that.
    await page.waitForFunction(observer=>observer.evidence().trace.some(row=>row.magazine===3&&row.remaining===0),
      reloadObserver,{timeout:45000,polling:50});
    const ready=await snapshot(),timing=await reloadObserver.evaluate(observer=>observer.evidence());
    report.reloadTimingV285={...timing,lateSnapshotElapsed:ready.seconds-reloading.seconds};
    assert.equal(ready.equipment.ammo["spear-gun"],reserve-3);
    assert.notEqual(timing.inputAt,null,"The real public rearm key must be observed");
    assert.ok(ready.seconds-timing.inputAt>1,"The full native reload still takes more than one second");
    assert.ok(ready.seconds-timing.inputAt>=1.25-1/60-.0001,"The authored 1.25 s rearm cannot finish early");
    const active=timing.trace.filter(row=>row.remaining>0),completed=timing.trace.find(row=>row.magazine===3&&row.remaining===0);
    assert.ok(active.length>0&&completed,"Real active and completed states must both be sampled");
    assert.ok(active.every(row=>row.magazine===0&&row.loaded===false&&row.ammo===reserve-3));
    assert.ok(completed.seconds-active[0].seconds>=active[0].remaining-1/60-.0001,
      "The first observed remaining time must fully elapse before a chamber is restored");
    check("only the completed native reload restores the loaded component",{reloading,ready,timing:report.reloadTimingV285});await capture("crossbolt-rearmed");
  }finally{
    if(!report.reloadTimingV285)report.reloadTimingV285=await reloadObserver.evaluate(observer=>observer.evidence());
    await reloadObserver.evaluate(observer=>observer.stop());await reloadObserver.dispose();
  }
  // The recorded roar lasts a fixed real time; the removal follows the game clock, slower than real time on a loaded software renderer.
  // Every frame is therefore observed until the mask is off: the voice may only fall silent at its own natural end.
  const roarBytes=execFileSync("git",["show",report.sourceCommit+":public/audio/sfx/yautja-roar/signal.wav"],{cwd:root,maxBuffer:8*1024*1024});
  const roarSeconds=(roarBytes.length-44)/roarBytes.readUInt32LE(28);assert.ok(roarSeconds>1&&roarSeconds<4,"The roar is a plain PCM recording");
  const voiceObserver=await page.evaluateHandle(()=>{
    let frame=0,stopped=false,removalSeen=false;const trace=[];
    const record=point=>{
      const q=window.__islesV1,face=q.face(),operation=q.biomask()?.mask.operation?.kind??null;
      if(face.cue==="roar")trace.push({at:performance.now()/1000,point,age:face.audioAge,startedAt:face.vocalStartedAt,source:face.vocalSource,mask:!!q.mask(),operation});
    };
    const sample=()=>{
      if(stopped)return;
      record("frame");
      if(trace.length<1200)frame=requestAnimationFrame(sample);
    };
    // A frame is drawn after its input is applied. On a renderer near one frame per second the drawing alone can outlast
    // the recording, so the first frame of the removal is also read when it starts to draw. The draw itself is unchanged.
    const context=WebGL2RenderingContext.prototype,clear=context.clear;
    context.clear=function(...args){
      if(!stopped&&!removalSeen&&window.__islesV1.biomask()?.mask.operation?.kind==="remove"){removalSeen=true;record("draw");}
      return clear.apply(this,args);
    };
    frame=requestAnimationFrame(sample);
    return{evidence:()=>trace,stop:()=>{stopped=true;cancelAnimationFrame(frame);context.clear=clear;}};
  });
  try{
    // The removal key follows the first sounding frame at once: on a renderer near one frame per second,
    // one more round trip lets this two-second recording end before the removal is even asked for.
    await key("Backslash");
    const sounding=await wait(()=>{const face=window.__islesV1.face();return face.cue==="roar"&&face.audioAge!==null?face:null;});
    await key("o");const voice={face:await sounding.jsonValue()};await sounding.dispose();await wait(()=>!window.__islesV1.mask());
    const unmasked=await snapshot();
    await page.waitForFunction(observer=>observer.evidence().some(row=>!row.mask),voiceObserver,{timeout:45000,polling:50});
    const rows=await voiceObserver.evaluate(observer=>observer.evidence());report.vocalTraceV285=rows;
    assert.equal(voice.face.vocalSource,"recording");
    assert.equal(unmasked.face.vocalStartedAt,voice.face.vocalStartedAt);assert.equal(unmasked.face.cue,"roar");
    assert.ok(rows.every(row=>row.startedAt===voice.face.vocalStartedAt&&row.source==="recording"),"One vocal receipt during the whole removal");
    const heard=rows.filter(row=>row.age!==null),last=heard.at(-1),next=rows[rows.indexOf(last)+1];
    assert.ok(heard.some(row=>row.operation==="remove"),"The voice is heard while the mask is being removed");
    assert.ok(heard.every((row,i)=>i===0||row.age>=heard[i-1].age),"The voice never restarts");
    assert.ok(rows.slice(0,rows.indexOf(last)).every(row=>row.age!==null),"The voice has no gap");
    if(unmasked.face.audioAge!==null)assert.ok(unmasked.face.audioAge>=voice.face.audioAge);
    else assert.ok(next&&last.age+(next.at-last.at)+.05>=roarSeconds,"A silent voice has reached the end of its recording");
    check("removing the biomask through public input preserves the running vocal receipt",{before:voice.face,after:unmasked.face,roarSeconds,rows});
  }finally{await voiceObserver.evaluate(observer=>observer.stop());await voiceObserver.dispose();}
  // The removal is still running when the optics go offline: a toggle during it is refused as busy. Wait for it to end.
  await wait(()=>!window.__islesV1.biomask()?.mask.operation);
  await key("o");await wait(()=>window.__islesV1.mask());
}

async function selectModel({page,wait,key,fixture}){
  const index=fixture.loadout.weaponIds.indexOf(fixture.weapon);
  assert.ok(index>=0,"The equipped model must belong to a real carried family");
  for(let n=0;n<fixture.loadout.weaponIds.length;n++){
    const selected=await page.evaluate(()=>window.__islesV1.equipment().selected);if(selected===index)break;
    await key("u");await wait(before=>window.__islesV1.equipment().selected!==before,selected);
  }
  await wait(wanted=>window.__islesV1.equipment().selected===wanted,index);
  assert.equal(await page.evaluate(weapon=>window.__islesV1.equipment().modelIds[weapon],fixture.weapon),fixture.modelId);
}

async function activation({page,wait,key,snapshot,capture,check,observe,fixture}){
  await selectModel({page,wait,key,fixture});
  const kind={jotun:"sonic",shield:"shield",drone:"recon"}[fixture.case];assert.ok(kind);
  if(kind==="sonic"){
    await key("o");await wait(()=>!window.__islesV1.mask());
  }
  const before=await snapshot();assert.ok(before.feedback,"Native read-only equipment feedback is present");
  await key("f");
  await wait(wanted=>window.__islesV1.weaponFeedback().activations.some(a=>a.kind===wanted.kind&&a.modelId===wanted.modelId),{kind,modelId:fixture.modelId});
  const accepted=await snapshot(),event=accepted.feedback.activations.find(a=>a.kind===kind&&a.modelId===fixture.modelId&&a.action==="activate");
  assert.ok(event);assert.ok(accepted.equipment.energy<before.equipment.energy,"The accepted activation pays its native energy cost");
  assert.equal(accepted.equipment.projectiles.length,0,"A support activation does not become an inert bullet");
  assert.equal(event.weapon,fixture.weapon);assert.ok(event.duration>0);
  if(kind==="sonic"){assert.equal(accepted.mask,false);assert.ok(accepted.equipment.weaponMechanics.models[fixture.modelId].heat>0);}
  if(kind==="shield")assert.ok(accepted.equipment.weaponMechanics.shieldRemainingSeconds>0);
  if(kind==="recon"){
    assert.equal(accepted.feedback.recon.modelId,fixture.modelId);assert.equal(accepted.feedback.recon.charges,1);
    assert.equal(accepted.feedback.recon.deploymentSerial,1);
  }
  check("public activation pays the selected native mechanism and records its real event",{before,accepted,event});
  const effectId=kind==="shield"?"active-wrist-shield":kind==="recon"?"recon:"+fixture.modelId:"weapon-feedback:"+event.serial;
  await wait(id=>window.__islesV1.weaponFeedback().effects.some(effect=>effect.id===id&&effect.ready),effectId);
  const visible=await snapshot();
  check("the accepted action reaches a ready native scene effect",{effectId,effects:visible.feedback.effects,stats:visible.stats});
  await key("f");await wait(at=>window.__islesV1.seconds()>at,visible.seconds);
  const rejected=await snapshot();
  const activations=value=>value.feedback.activations.filter(a=>a.modelId===fixture.modelId&&a.action==="activate").length;
  assert.equal(activations(rejected),activations(accepted));
  if(kind==="recon"){assert.equal(rejected.feedback.recon.charges,1);assert.equal(rejected.feedback.recon.deploymentSerial,1);}
  check("a repeated public trigger cannot duplicate the active action",rejected.feedback);
  await capture(fixture.case+"-active");await observe(fixture.case+"-effect-ready");
  if(kind==="recon"){
    await wait(first=>{const d=window.__islesV1.weaponFeedback().recon;
      return d&&d.resource<first.resource&&Math.hypot(d.x-first.x,d.y-first.y,d.z-first.z)>.03;
    },accepted.feedback.recon);
    const moving=await snapshot();assert.equal(moving.feedback.recon.deploymentSerial,1);assert.equal(moving.feedback.recon.charges,1);
    check("the same finite-stock drone moves in the native 3D world and spends its resource",{first:accepted.feedback.recon,later:moving.feedback.recon});
    await capture("drone-in-flight");
  }
  await key("Escape");await wait(()=>window.__islesV1.paused());const paused=await snapshot();
  await page.waitForTimeout(350);const still=await snapshot();
  assert.equal(still.seconds,paused.seconds);assert.deepEqual(still.equipment,paused.equipment);
  if(kind==="recon")assert.deepEqual(still.feedback.recon,paused.feedback.recon);
  await page.getByRole("button",{name:"Reprendre la chasse",exact:true}).click();await wait(()=>!window.__islesV1.paused());
  await wait(at=>window.__islesV1.seconds()>at,paused.seconds);const resumed=await snapshot();
  assert.equal(activations(resumed),activations(paused));
  if(kind==="recon"){assert.equal(resumed.feedback.recon.charges,1);assert.equal(resumed.feedback.recon.deploymentSerial,1);}
  check("public pause freezes the actual equipment and resume creates no extra activation",{paused,still,resumed});
  if(kind==="recon"){
    await key("o");await wait(()=>!window.__islesV1.mask());
    await wait(()=>window.__islesV1.weaponFeedback().recon?.phase==="spent");
    const lost=await snapshot();assert.equal(lost.feedback.recon.charges,1);assert.equal(lost.feedback.recon.deploymentSerial,1);
    await wait(id=>!window.__islesV1.weaponFeedback().effects.some(effect=>effect.id===id),effectId);
    check("loss of the real mask link ends the deployed Witch unit without refunding its stock",lost.feedback.recon);
  }
}

async function burn({page,wait,key,snapshot,capture,check,observe,fixture,report}){
  await selectModel({page,wait,key,fixture});
  await key("c"); // The ordinary cloak protects the approach; it does not move the hunter.
  await key("x");await wait(()=>window.__islesV1.vision()==="thermal");
  const controls=JSON.parse(await readFile(resolve(root,"app/game/data/islesTuningV1.json"),"utf8")).camera;
  const directions=[{keys:["d"],x:1,y:0},{keys:["a"],x:-1,y:0},{keys:["w"],x:0,y:1},{keys:["s"],x:0,y:-1},
    {keys:["d","w"],x:Math.SQRT1_2,y:Math.SQRT1_2},{keys:["d","s"],x:Math.SQRT1_2,y:-Math.SQRT1_2},
    {keys:["a","w"],x:-Math.SQRT1_2,y:Math.SQRT1_2},{keys:["a","s"],x:-Math.SQRT1_2,y:-Math.SQRT1_2}];
  const path=[];report.approach=path;
  let arrived=false;
  for(let step=0;step<80;step++){
    const current=await page.evaluate(()=>{const q=window.__islesV1,m=q.match();
      const humanIds=new Set(m.humans.filter(h=>h.health>80&&!h.dead).map(h=>h.id));
      return{actor:q.actor(),rotation:q.rotation(),seconds:q.seconds(),health:m.yautja.health,
        targets:q.subjects().filter(t=>humanIds.has(t.id)&&!t.dead&&t.health>80)};
    });
    assert.ok(current.health>0,"The native hunter must survive the approach");
    const target=current.targets.sort((a,b)=>Math.hypot(a.x-current.actor.x,a.z-current.actor.z)-Math.hypot(b.x-current.actor.x,b.z-current.actor.z))[0];
    assert.ok(target,"A real living human target must remain available");
    const dx=target.x-current.actor.x,dz=target.z-current.actor.z,distance=Math.hypot(dx,dz);
    path.push({seconds:current.seconds,actor:current.actor,target:{id:target.id,x:target.x,y:target.y,z:target.z,health:target.health},distance});
    if(distance<12){arrived=true;break;}
    const yaw=(controls.baseYawDegrees+90*current.rotation)*Math.PI/180,s=Math.sin(yaw),c=Math.cos(yaw);
    const move=directions.map(d=>({...d,score:(c*d.x-s*d.y)*dx+(-s*d.x-c*d.y)*dz})).sort((a,b)=>b.score-a.score)[0];
    const pressed=[...move.keys,"Shift"];
    for(const code of pressed)await page.keyboard.down(code);
    try{
      if(path.length>2){const prior=path.at(-2).actor;if(Math.hypot(current.actor.x-prior.x,current.actor.z-prior.z)<.1)await key("Space");}
      await page.waitForTimeout(500);
    }finally{for(const code of pressed.reverse())await page.keyboard.up(code);}
  }
  assert.ok(arrived,"The bounded approach using public movement did not reach a real human; no contact is invented");
  check("public movement reaches the native reverse-hunt team without moving game state through QA",{steps:path.length,first:path[0],last:path.at(-1)});
  await page.keyboard.down("k");
  try{
    await wait(()=>window.__islesV1.hunterVisuals().find(v=>v.id==="me")?.aiming);
    const aimed=await snapshot(),reserve=aimed.equipment.ammo[fixture.weapon];
    for(let shot=0;shot<Math.min(6,reserve);shot++){
      await wait(weapon=>!window.__islesV1.equipment().cooldowns[weapon],fixture.weapon);
      await key("f");
      await wait(expected=>window.__islesV1.equipment().ammo[expected.weapon]===expected.reserve, {weapon:fixture.weapon,reserve:reserve-shot-1});
      await page.waitForTimeout(350);
      const hit=await snapshot();if(hit.feedback.contacts.some(c=>c.modelId===fixture.modelId&&c.installed&&c.after>0))break;
    }
  }finally{await page.keyboard.up("k");}
  const contacted=await snapshot(),contact=contacted.feedback.contacts.find(c=>c.modelId===fixture.modelId&&c.installed&&c.after>0);
  assert.ok(contact,"A real paid City projectile must reduce a living native target's health and install its status");
  assert.ok(contact.before>contact.after);assert.equal(contact.contact,"projectile");
  const status=contacted.feedback.statuses.find(s=>s.targetId===contact.targetId&&s.burn);assert.ok(status);
  check("a confirmed native City hit installs burning only after actual health loss",{contact,status});
  const effectId="burn:"+contact.targetId;
  await wait(id=>window.__islesV1.weaponFeedback().effects.some(effect=>effect.id===id&&effect.ready),effectId);
  const rendered=await snapshot();check("the surviving real actor receives the native rendered burn effect",{effectId,effects:rendered.feedback.effects});
  await capture("city-native-burning");await observe("native-burn-rendered");
  await wait(wanted=>window.__islesV1.weaponFeedback().contacts.some(c=>c.targetId===wanted.targetId&&c.modelId===wanted.modelId&&c.contact==="status"&&c.before>c.after),
    {targetId:contact.targetId,modelId:fixture.modelId});
  const later=await snapshot();check("a later native status pulse keeps the original model and damages that same actor",later.feedback.contacts.filter(c=>c.targetId===contact.targetId));
}

async function orchestrate(){
  await mkdir(out,{recursive:true});
  const reportPath=resolve(out,"run.json");
  try{await stat(reportPath);throw Error("This proof directory already has a run. Select a fresh QA_ISLES_PHG_V284_OUT to preserve it.");}
  catch(error){if(error.code!=="ENOENT")throw error;}
  const temporaryRoot=resolve(process.env.QA_ISLES_PHG_V284_TEMP_ROOT??tmpdir());
  await mkdir(temporaryRoot,{recursive:true});temporaryDir=await mkdtemp(resolve(temporaryRoot,"yautja-isles-v284-"));bundleDir=resolve(temporaryDir,"bundle");
  const report={schema:1,startedAt:new Date().toISOString(),sourceCommit:head(),status:"COMPILING",stages:[],
    temporaryDirectory:temporaryDir,
    scope:"Native scene proof with isolated compilation/browser processes. A completed compilation is not a gameplay success."};
  await writeJson(reportPath,report);
  try{
    const compiled=await childStage("compile",["--compile-worker"]);report.stages.push(compiled);
    assert.equal(compiled.code,0,"Native fixture compilation failed (see compile.json and memory samples)");
    if(process.argv.includes("--compile-only")){report.status="COMPILE_ONLY";return;}
    const cases=(process.env.QA_ISLES_PHG_V284_CASES??"crossbolt,jotun,shield,drone,burn").split(",");
    assert.ok(cases.length&&new Set(cases).size===cases.length&&cases.every(c=>["crossbolt","jotun","shield","drone","burn"].includes(c)));
    report.cases=cases;
    for(const name of cases){
      report.status="BROWSER_"+name.toUpperCase();await writeJson(reportPath,report);
      const child=await childStage(name,["--browser-worker",name]);report.stages.push(child);
      assert.equal(child.code,0,"Native scene failed: "+name+" (see its report and memory samples)");
    }
    report.status="PASS";
  }catch(error){report.status="FAIL";report.failure=String(error.stack??error);console.error(report.failure);process.exitCode=1;}
  finally{
    report.finishedAt=new Date().toISOString();report.reproducibleBundleRetained=process.env.QA_ISLES_PHG_V284_KEEP_BUNDLE==="1";
    if(!report.reproducibleBundleRetained)await rm(temporaryDir,{recursive:true,force:true});
    await writeJson(reportPath,report);console.log(JSON.stringify({status:report.status,out}));
  }
}

if(process.argv.includes("--compile-worker"))await compile();
else if(process.argv.includes("--browser-worker"))await runBrowser(process.argv.at(-1));
else await orchestrate();
