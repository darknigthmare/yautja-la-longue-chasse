#!/usr/bin/env node
/** Real Free-hunt NPC rays, biomask wear and durable exit protection.
 * The fixture positions an existing NPC; only the production loop emits hits. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),".."),out=resolve(root,process.env.ISLES_BIOMASK_COMBAT_OUTPUT??"production/biomask-lifecycle-v3/isles/combat");
await mkdir(out,{recursive:true});
const sha=bytes=>createHash("sha256").update(bytes).digest("hex"),sources={};
const bundleCache="/tmp/isles-biomask-combat-v3-bundle";
let js,css;
if(process.env.ISLES_BIOMASK_COMBAT_REUSE_BUNDLE==="1"){
  const cached=JSON.parse(await readFile(resolve(bundleCache,"sources.json"),"utf8"));
  for(const[file,hash]of Object.entries(cached.sources))assert.equal(sha(await readFile(resolve(root,file))),hash,`Cached source changed: ${file}`);
  Object.assign(sources,cached.sources);js={contents:await readFile(resolve(bundleCache,"fixture.js"))};css={contents:await readFile(resolve(bundleCache,"fixture.css"))};
  assert.equal(sha(js.contents),cached.jsSha);assert.equal(sha(css.contents),cached.cssSha);
}else{
  const bundle=await build({absWorkingDir:root,entryPoints:["tests/browser/isles-biomask-combat-v3.fixture.tsx"],bundle:true,write:false,
  format:"iife",platform:"browser",target:"es2022",minify:true,outfile:"/tmp/isles-biomask-combat-v3/fixture.js",logLevel:"silent",external:["/game/*"],
  define:{"process.env.NEXT_PUBLIC_ISLES_V1_QA":'"1"',"process.env.NODE_ENV":'"development"'},
  plugins:[{name:"record-project-sources",setup(builder){builder.onLoad({filter:/\.(tsx?|jsx?|json|css)$/},args=>{
    if(!args.path.startsWith(root+"/")||args.path.includes("/node_modules/"))return;
    const bytes=readFileSync(args.path);sources[relative(root,args.path)]=sha(bytes);
    const ext=args.path.split(".").pop();return{contents:bytes,loader:ext==="css"?(args.path.endsWith(".module.css")?"local-css":"css"):ext};
  });}},{name:"case-sensitive-biomask-modules",setup(builder){builder.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,args.path+(args.path.endsWith("/BiomaskEditions")?".tsx":".ts"))}));}}]});
stop(); // Release the compiler service before the native browser/asset bank.
  js=bundle.outputFiles.find(file=>file.path.endsWith(".js"));css=bundle.outputFiles.find(file=>file.path.endsWith(".css"));
  await mkdir(bundleCache,{recursive:true});
  await writeFile(resolve(bundleCache,"fixture.js"),js.contents);await writeFile(resolve(bundleCache,"fixture.css"),css?.contents??"");
  await writeFile(resolve(bundleCache,"sources.json"),JSON.stringify({sources,jsSha:sha(js.contents),cssSha:sha(css?.contents??"")}));
}
console.log(`Compiled verified fixture: ${Object.keys(sources).length} project sources`);
const native=createPinnedNativePublicServerV94({root});
const audioCommit=native.evidence().sourceCommit,audioCache=new Map(),audioAssets=[];
const server=createServer(async(req,res)=>{
  const rawAudio=(req.url??"/").split("?")[0];
  if(/^\/audio\/[a-zA-Z0-9._/-]+$/.test(rawAudio)&&!rawAudio.split("/").includes("..")){
    try{let bytes=audioCache.get(rawAudio);if(!bytes){bytes=execFileSync("git",["show",`${audioCommit}:public${rawAudio}`],{cwd:root,maxBuffer:32*1024*1024,stdio:["ignore","pipe","ignore"]});audioCache.set(rawAudio,bytes);audioAssets.push({path:"public"+rawAudio,bytes:bytes.length,sha256:sha(bytes),sourceCommit:audioCommit});}
      res.writeHead(200,{"content-type":rawAudio.endsWith(".json")?"application/json":rawAudio.endsWith(".ogg")?"audio/ogg":rawAudio.endsWith(".wav")?"audio/wav":"audio/mpeg"});res.end(bytes);
    }catch{res.writeHead(404);res.end();}return;
  }
  if(await native.serve(req,res))return;
  const url=(req.url??"/").split("?")[0];
  if(url==="/favicon.ico"){res.writeHead(204);res.end();return;}
  if(!["/","/fixture.js","/fixture.css"].includes(url)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{"content-type":url.endsWith(".js")?"text/javascript":url.endsWith(".css")?"text/css":"text/html"});
  res.end(url==="/fixture.js"?js.contents:url==="/fixture.css"?css?.contents??"":'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#101b19;color:#dfeadc;font:14px system-ui}#root{min-height:100vh}</style><div id="root"></div><script src="/fixture.js"></script></html>');
});
await new Promise(done=>server.listen(0,"127.0.0.1",done));
const origin=`http://127.0.0.1:${server.address().port}`,report={schema:3,startedAt:new Date().toISOString(),
  scope:"Production IslesPlayV1 / Free Verdant: real seeded NPC shots, ray contacts, biomask damage/removal, native WebGL and confirmed save/exit/reload.",
  limitations:["QA positions one authored bounty NPC and controls its seeded dispersion and firing cooldown. It never injects a mask impact or a contact.",
    "The head is a registered upright gameplay envelope with an anterior surface filter, not an exact collision mesh for every morphology/mask.",
    "This local-browser proof does not certify artistic 1:1 fidelity, all terrain or persistence after an external browser/process crash."],
  sources,bundleSha256:sha(js.contents),checks:[],captures:[],errors:[],warnings:[],audioCancellations:[]};
let browser,page,failure;
const snapshot=()=>page.evaluate(()=>{const q=window.__islesV1;return{item:q.biomask(),online:q.mask(),vision:q.vision(),seconds:q.seconds(),
  actor:q.actor(),health:q.free()?.player.health,stats:q.stats(),device:window.islesBiomaskQaV3.device()};});
const check=async(name,run)=>{const evidence=await run();report.checks.push({name,status:"PASS",evidence});console.log("PASS "+name);};
const capture=async name=>{const bytes=await page.locator("[data-isles-play-v1]").screenshot();await writeFile(resolve(out,name+".png"),bytes);
  report.captures.push({file:name+".png",sha256:sha(bytes)});};
const shoot=async(seed,facing=0)=>page.evaluate(({seed,facing})=>{
  const q=window.__islesV1,f=q.free(),s=window.islesCombatV3.shooter;
  Object.assign(q.actor(),{facing,grounded:true,climbing:false,swimming:false,cloaked:false,vx:0,vy:0,vz:0});
  Object.assign(s,{state:"combat",fireTimer:0,seeing:9,lastSawAt:f.time,lastSeen:{x:q.actor().x,z:q.actor().z},reported:f.time,timer:99});
  f.rng=seed;const hp=f.player.health,before=q.biomask();q.advance(1/60);s.fireTimer=999;
  return{before,after:q.biomask(),beforeHp:hp,afterHp:f.player.health,contact:window.islesCombatV3.receipts.at(-1),online:q.mask(),vision:q.vision()};
},{seed,facing});
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,
    args:["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--in-process-gpu","--no-zygote","--js-flags=--max-old-space-size=512"]});
  report.browser=browser.version();page=await browser.newPage({viewport:{width:960,height:800},deviceScaleFactor:1});
  page.setDefaultTimeout(120000);page.on("crash",()=>{report.errors.push("Chromium renderer crashed");console.error("Chromium renderer crashed");});
  native.observe({on(event,listener){page.on(event,value=>{if(new URL(value.url()).pathname.startsWith("/game/"))listener(value);});}},origin);
  page.on("requestfailed",request=>{if(new URL(request.url()).pathname.startsWith("/audio/"))report.audioCancellations.push({url:request.url(),failure:request.failure()?.errorText});});
  page.on("pageerror",error=>report.errors.push(error.message));page.on("console",message=>{
    if(message.type()==="error")report.errors.push(message.text());else if(message.type()==="warning")report.warnings.push(message.text());});
  await page.goto(origin);console.log("Free hub loaded");await page.locator('[data-isles-start="free"]').click({noWaitAfter:true});
  await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady,null,{timeout:120000});console.log("Free native hunter ready");
  await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click();
  report.fixture=await page.evaluate(()=>{
    const q=window.__islesV1,f=q.free(),s=f.npcs.find(n=>n.role==="human"&&n.armed&&n.unique==="bounty");
    if(!s)throw Error("The authored human bounty is absent");
    q.place(1121,785,0);
    Object.assign(q.actor(),{facing:0,grounded:true,climbing:false,swimming:false,cloaked:false,vx:0,vy:0,vz:0});
    Object.assign(s,{x:1121,z:793,facing:Math.PI,state:"combat",fireTimer:999,seeing:9,lastSawAt:f.time,
      lastSeen:{x:1121,z:785},reported:f.time,timer:99,path:[],pathKey:"contact-test",moving:false,running:false});
    f.npcs=[s];f.popTimer=999;
    window.islesCombatV3={shooter:s,receipts:[]};
    const receive=f.mitigateDamageV268;
    f.mitigateDamageV268=(amount,id,contact)=>{const healthDamage=receive(amount,id,contact);
      window.islesCombatV3.receipts.push({amount,id,contact,healthDamage});return healthDamage;};
    window.islesBiomaskQaV3.fault("quota");
    return{npc:{id:s.id,role:s.role,type:s.type,unique:s.unique},actor:q.actor(),world:q.world().map.id,
      instrument:"Records the production mitigation callback without replacing its behavior; seeded inputs only."};
  });
  report.initialVision=await page.evaluate(()=>window.__islesV1.vision());
  await check("an emitted NPC shot meets the existing ruin cover before it can hit the hunter",async()=>{
    const result=await page.evaluate(()=>{
      const q=window.__islesV1,f=q.free(),s=window.islesCombatV3.shooter;
      q.place(1119,760,1);Object.assign(q.actor(),{facing:0,grounded:true,climbing:false,swimming:false,cloaked:false});
      Object.assign(s,{x:1109,z:779,facing:Math.atan2(10,-19),state:"combat",fireTimer:0,seeing:9,lastSawAt:f.time,
        lastSeen:{x:1119,z:760},reported:f.time,timer:99});
      f.rng=1;const hp=f.player.health,count=window.islesCombatV3.receipts.length;
      q.advance(1/60);
      const evidence={beforeHp:hp,afterHp:f.player.health,emittedCooldown:s.fireTimer,seeing:s.seeing,
        contacts:window.islesCombatV3.receipts.length-count,item:q.biomask(),hunter:q.actor(),shooter:{x:s.x,z:s.z}};
      q.place(1121,785,0);Object.assign(q.actor(),{facing:0,grounded:true,climbing:false,swimming:false});
      Object.assign(s,{x:1121,z:793,facing:Math.PI,fireTimer:999,lastSeen:{x:1121,z:785}});
      return evidence;
    });
    assert.ok(result.emittedCooldown>0);assert.ok(result.seeing>9);
    assert.equal(result.contacts,0);assert.equal(result.afterHp,result.beforeHp);assert.equal(result.item.mask.condition,100);
    return result;
  });
  await check("actual torso and rear-head rays hurt the hunter without wearing the front shell",async()=>{
    const torso=await shoot(1),rear=await shoot(52,Math.PI);
    assert.equal(torso.contact.contact.zone,"torso");assert.equal(rear.contact.contact.zone,"head");
    const c=rear.contact.contact,dot=c.normal.x*Math.sin(c.targetVolume.yaw)+c.normal.z*Math.cos(c.targetVolume.yaw);
    assert.ok(dot<0);assert.ok(torso.afterHp<torso.beforeHp);assert.ok(rear.afterHp<rear.beforeHp);
    assert.equal(torso.after.mask.condition,100);assert.equal(rear.after.mask.condition,100);return{torso,rear,anteriorDot:dot};
  });
  await check("an actual front-head shot damages the exact worn mask and preserves the selected electronic mode",async()=>{
    const hit=await shoot(52);assert.equal(hit.contact.contact.zone,"head");
    assert.equal(hit.after.mask.maskId,"jungle");assert.equal(hit.after.mask.condition,65);
    assert.equal(hit.vision,report.initialVision);assert.equal(hit.online,true);
    await capture("01-real-head-hit-mask-65");return hit;
  });
  await check("real repeated headshots start the forced gesture before the shell falls at its terrain contact",async()=>{
    const second=await shoot(52),critical=await shoot(52);
    assert.equal(second.after.mask.condition,30);assert.equal(critical.after.mask.condition,0);
    assert.equal(critical.after.mask.operation.kind,"remove");assert.equal(critical.after.mask.operation.forced,true);
    assert.equal(critical.after.mask.operation.elapsed,0,"the same hit must not immediately interrupt its new removal");
    assert.equal(critical.online,false);assert.equal(critical.vision,"native-red");
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="ground"&&!window.__islesV1.biomask()?.mask.operation,null,{timeout:15000});
    await page.waitForFunction(()=>window.__islesV1.nativeCapture("local-biomask")!==null,null,{timeout:30000});
    const ground=await snapshot();assert.equal(ground.item.mask.condition,0);
    await capture("02-real-broken-mask-ground");return{second,critical,ground};
  });
  await check("G recovers the broken object without repair, duplication or restored optics",async()=>{
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click();await page.keyboard.press("g");
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="stowed"&&!window.__islesV1.biomask()?.mask.operation);
    await page.keyboard.press("o");
    const state=await snapshot();assert.equal(state.item.mask.maskId,"jungle");assert.equal(state.item.mask.condition,0);
    assert.equal(state.item.mask.location,"stowed");assert.equal(state.online,false);
    assert.equal(await page.evaluate(()=>window.islesBiomaskQaV3.campaignUnchanged()),true);return state;
  });
  await check("a refused real storage write blocks exit while retaining the damaged live object",async()=>{
    await page.keyboard.press("Escape");await page.getByRole("button",{name:"Retour aux Îles",exact:true}).click();
    assert.equal(await page.locator("[data-isles-save-blocked]").isVisible(),true);
    const blocked=await snapshot();assert.equal(blocked.item.mask.condition,0);assert.equal(blocked.item.mask.location,"stowed");
    assert.equal(blocked.device.fault,"quota");assert.ok(blocked.device.writes>0);
    await capture("03-write-refused-exit-retained");return blocked;
  });
  await check("retry confirms the real write, permits exit and reload keeps the same broken carried mask",async()=>{
    await page.evaluate(()=>window.islesBiomaskQaV3.fault("none"));
    await page.getByRole("button",{name:"Réessayer et quitter",exact:true}).click();
    await page.locator('[data-isles-start="free"]').waitFor();
    const stored=await page.evaluate(()=>window.islesBiomaskQaV3.stored());assert.ok(Object.keys(stored).length>0);
    await page.reload();await page.locator('[data-isles-start="free"]').click();
    await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady,null,{timeout:45000});
    const reloaded=await snapshot();assert.equal(reloaded.item.mask.maskId,"jungle");assert.equal(reloaded.item.mask.condition,0);
    assert.equal(reloaded.item.mask.location,"stowed");assert.equal(reloaded.online,false);assert.equal(reloaded.item.mask.ground,null);
    assert.equal(await page.evaluate(()=>window.islesBiomaskQaV3.campaignUnchanged()),true);
    return{stored,reloaded};
  });
  native.assertSuccessful();assert.deepEqual(report.errors,[]);
  assert.ok(report.audioCancellations.every(item=>item.failure==="net::ERR_ABORTED"));
}catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);
  report.lastRuntime=await page?.evaluate(()=>({qa:!!window.__islesV1,stats:window.__islesV1?.stats(),item:window.__islesV1?.biomask(),receipts:window.islesCombatV3?.receipts})).catch(()=>null);
  await page?.screenshot({path:resolve(out,"failure.png"),fullPage:true,timeout:10000}).catch(()=>{});
}finally{
  report.changedDuringRun=[];for(const[file,hash]of Object.entries(sources))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  if(report.changedDuringRun.length&&!failure){failure=new Error("Executed sources changed during this proof");report.failure=String(failure);}
  report.assets=native.evidence();report.audioAssets=audioAssets;report.status=failure?"FAIL":"PASS";report.finishedAt=new Date().toISOString();
  await writeFile(resolve(out,"verification.json"),JSON.stringify(report,null,2)+"\n");
  await browser?.close();await new Promise(done=>server.close(done));
}
if(failure)process.exitCode=1;
