#!/usr/bin/env node
/** Full native Isles scenes. Compilation and each browser run have separate
 * processes; memory diagnostics never change game state, art or resolution. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {spawn,execFileSync} from "node:child_process";
import {createReadStream} from "node:fs";
import {appendFile,mkdir,readFile,writeFile,stat,rm} from "node:fs/promises";
import {createServer} from "node:http";
import {relative,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {freemem,totalmem} from "node:os";

const root=fileURLToPath(new URL("../",import.meta.url));
const self=fileURLToPath(import.meta.url);
const out=resolve(root,process.env.QA_ISLES_PHG_V284_OUT??"production/phg-mimicry-arsenal-20261210/v284/isles/browser");
assert.ok(!out.startsWith(resolve(root,"production/phg-mimicry-arsenal-20261210/v283")),"Historical V283 evidence is immutable");
const bundleDir=resolve(out,"bundle");
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const head=()=>execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
const writeJson=(path,value)=>writeFile(path,JSON.stringify(value,null,2)+"\n");
const fileSha=async path=>{
  const hash=createHash("sha256");for await(const chunk of createReadStream(path))hash.update(chunk);return hash.digest("hex");
};
const sourceFiles=["scripts/qa-isles-phg-v284.mjs","scripts/qa-native-public-server-v94-20261203.mjs",
  "scripts/qa-native-audio-server-20261208.mjs","package-lock.json"];
const changedSources=async sources=>{
  const changed=[];for(const [file,hash]of Object.entries(sources))try{
    if(await fileSha(resolve(root,file))!==hash)changed.push(file);
  }catch{changed.push(file);}return changed;
};
const ownMemory=label=>({label,at:new Date().toISOString(),pid:process.pid,
  memory:process.memoryUsage(),maxRssKiB:process.resourceUsage().maxRSS,
  host:{freeBytes:freemem(),totalBytes:totalmem()},
  note:"Host memory is not a measured executor/cgroup limit."});

async function processTreeMemory(pid){
  const entries=[],pending=[pid],seen=new Set();
  while(pending.length){
    const current=pending.pop();if(seen.has(current))continue;seen.add(current);
    try{
      const status=await readFile(`/proc/${current}/status`,"utf8");
      const value=name=>Number(new RegExp(`^${name}:\\s+(\\d+)`,"m").exec(status)?.[1]??0)*1024;
      entries.push({pid:current,name:/^Name:\s+(.+)$/m.exec(status)?.[1],rssBytes:value("VmRSS"),peakRssBytes:value("VmHWM")});
      const children=await readFile(`/proc/${current}/task/${current}/children`,"utf8").catch(()=>"");
      pending.push(...children.trim().split(/\s+/).filter(Boolean).map(Number));
    }catch{/* A child may exit between the process and status reads. */}
  }
  return{at:new Date().toISOString(),rootPid:pid,available:entries.length>0,entries,
    sampledTreeRssBytes:entries.reduce((sum,p)=>sum+p.rssBytes,0),hostFreeBytes:freemem()};
}

async function childStage(stage,args){
  const startedAt=new Date().toISOString(),log=resolve(out,stage+"-memory.ndjson");
  const child=spawn(process.execPath,[self,...args],{cwd:root,env:{...process.env,QA_ISLES_PHG_V284_OUT:out},stdio:"inherit"});
  const completed=new Promise((ok,fail)=>{child.once("error",fail);child.once("close",(code,signal)=>ok({code,signal}));});
  let busy=false,samples=0,sampledPeakTreeRssBytes=0;
  const record=async()=>{
    if(busy||!child.pid)return;busy=true;
    try{const item=await processTreeMemory(child.pid);samples++;
      sampledPeakTreeRssBytes=Math.max(sampledPeakTreeRssBytes,item.sampledTreeRssBytes);
      await appendFile(log,JSON.stringify(item)+"\n");
    }finally{busy=false;}
  };
  await record();const timer=setInterval(()=>{void record().catch(error=>console.error("Memory observation failed:",error.message));},1000);
  let result;
  try{result=await completed;}
  finally{clearInterval(timer);}
  return{stage,startedAt,finishedAt:new Date().toISOString(),...result,samples,sampledPeakTreeRssBytes,
    limitation:"One-second process-tree samples can miss a shorter peak. Child-reported VmHWM/resourceUsage are recorded separately."};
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
    sourceSha256:compileReport.sources,bundle:compileReport.outputs,checks:[],captures:[],errors:[],warnings:[],phases:[],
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
    mask:q.mask(),face:q.face(),seconds:q.seconds(),paused:q.paused(),stats:q.stats(),actor:q.actor(),
    feedback:typeof q.weaponFeedback==="function"?q.weaponFeedback():null,
    subjects:typeof q.subjects==="function"?q.subjects():[],
    weaponText:document.querySelector("[data-isles-weapon]")?.textContent,magazineText:document.querySelector("[data-isles-magazine]")?.textContent};});
  const capture=async name=>{const path=resolve(caseDir,name+".png");await page.screenshot({path});report.captures.push({file:name+".png",sha256:await fileSha(path)});};
  try{
    await observe("before-browser-launch");
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,
      args:["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--in-process-gpu","--no-zygote","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
    report.browser=browser.version();report.viewport={width:1100,height:800};report.deviceScaleFactor=1;
    page=await browser.newPage({viewport:report.viewport,deviceScaleFactor:1});
    page.on("pageerror",e=>report.errors.push(e.message));page.on("crash",()=>report.errors.push("Page crashed"));
    page.on("console",m=>{if(m.type()==="warning")report.warnings.push(m.text());if(m.type()==="error")report.errors.push(m.text());});
    cdp=await page.context().newCDPSession(page);await cdp.send("Performance.enable");
    await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());native.observe(page,origin);
    await page.goto(origin+"/?case="+encodeURIComponent(caseName));await observe("document-loaded");
    await page.waitForSelector("[data-isles-hub-v1]",{timeout:90000});await observe("native-hub-mounted");
    const fixture=await page.evaluate(()=>window.__islesPhgV284Fixture);assert.equal(fixture.case,caseName);
    await page.locator(`[data-isles-start="${fixture.mode}"]`).click({timeout:45000});
    await wait(()=>window.__islesV1?.hunterVisuals().some(v=>v.id==="me"&&v.native&&v.missing===0));
    await page.locator("[data-isles-play-v1] > canvas").click({position:{x:550,y:400}});await observe("native-scene-ready");
    if(caseName==="crossbolt")await crossbolt({page,wait,key,snapshot,capture,check,observe});
    else throw Error("Additional V284 scene scenarios are being bound to the final read-only production API: "+caseName);
    await page.getByRole("button",{name:"Quitter",exact:true}).click();await wait(()=>!window.__islesV1);
    const campaign=await page.evaluate(()=>{const f=window.__islesPhgV284Fixture;return{unchanged:localStorage.getItem(f.campaignKey)===f.before,active:!!window.__islesV1};});
    assert.equal(campaign.unchanged,true);assert.equal(campaign.active,false);check("leaving destroys the scene without changing the campaign snapshot",campaign);
    native.assertSuccessful();audio.assertSuccessful();
    if(caseName==="crossbolt")assert.ok(served.get("public/assets/phg-crossbolt-v282/crossbolt.png")?.requests>0&&served.get("public/assets/produced-arsenal/feral-crossbolt-gun-phg-v280.png")?.requests>0);
    assert.deepEqual(report.errors,[]);check("all requested native artwork and audio were served from their pinned Git bytes",{producedArt:[...served.values()]});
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

async function crossbolt({page,wait,key,snapshot,capture,check,observe}){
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
  await key("f");await wait(id=>window.__islesV1.equipment().weaponMechanics.models[id].reloadRemainingSeconds>0,model);
  const reloading=await snapshot();assert.equal(reloading.visual.crossboltLoaded,false);assert.equal(reloading.equipment.ammo["spear-gun"],reserve-3);
  await wait(id=>window.__islesV1.equipment().weaponMechanics.models[id].magazineRemaining===3,model);
  await wait(()=>window.__islesV1.hunterVisuals().find(v=>v.id==="me")?.crossboltLoaded===true);
  const ready=await snapshot();assert.equal(ready.equipment.ammo["spear-gun"],reserve-3);assert.ok(ready.seconds-reloading.seconds>1);
  check("only the completed native reload restores the loaded component",{reloading,ready});await capture("crossbolt-rearmed");
  await key("Backslash");await wait(()=>window.__islesV1.face().cue==="roar"&&window.__islesV1.face().audioAge!==null);
  const voice=await snapshot();await key("o");await wait(()=>!window.__islesV1.mask());
  const unmasked=await snapshot();assert.equal(unmasked.face.vocalStartedAt,voice.face.vocalStartedAt);
  assert.equal(unmasked.face.cue,"roar");assert.ok(unmasked.face.audioAge!==null&&unmasked.face.audioAge>=voice.face.audioAge);
  check("removing the biomask through public input preserves the running vocal receipt",{before:voice.face,after:unmasked.face});
  await key("o");await wait(()=>window.__islesV1.mask());
}

async function orchestrate(){
  await mkdir(out,{recursive:true});
  const reportPath=resolve(out,"run.json");
  try{await stat(reportPath);throw Error("This proof directory already has a run. Select a fresh QA_ISLES_PHG_V284_OUT to preserve it.");}
  catch(error){if(error.code!=="ENOENT")throw error;}
  const report={schema:1,startedAt:new Date().toISOString(),sourceCommit:head(),status:"COMPILING",stages:[],
    scope:"Native scene proof with isolated compilation/browser processes. A completed compilation is not a gameplay success."};
  await writeJson(reportPath,report);
  try{
    const compiled=await childStage("compile",["--compile-worker"]);report.stages.push(compiled);
    assert.equal(compiled.code,0,"Native fixture compilation failed (see compile.json and memory samples)");
    if(process.argv.includes("--compile-only")){report.status="COMPILE_ONLY";return;}
    const cases=(process.env.QA_ISLES_PHG_V284_CASES??"crossbolt").split(",");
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
    if(!report.reproducibleBundleRetained)await rm(bundleDir,{recursive:true,force:true});
    await writeJson(reportPath,report);console.log(JSON.stringify({status:report.status,out}));
  }
}

if(process.argv.includes("--compile-worker"))await compile();
else if(process.argv.includes("--browser-worker"))await runBrowser(process.argv.at(-1));
else await orchestrate();
