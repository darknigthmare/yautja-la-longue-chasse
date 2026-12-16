#!/usr/bin/env node
/** Full production Isles UI, simulation, native assets and actual WebGL.
 * Explicit QA head contacts exercise an adapter; they are not enemy headshots. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";

/** ISLES-HUD-BIOMASK-V2: on-demand panels live in drawers; open one through its rail button (no-op when already open or in the full HUD). */
const openHudDrawer = async (target, id) => { if (await target.locator('[data-isles-play-v1]').getAttribute('data-isles-hud-drawer') !== id && await target.locator('[data-isles-play-v1]').getAttribute('data-isles-hud-layout') === 'biomask') await target.locator(`[data-isles-hud-drawer-toggle=${id}]`).click(); };
const root=resolve(dirname(fileURLToPath(import.meta.url)),".."),out=resolve(root,process.env.ISLES_BIOMASK_OUTPUT??"production/biomask-lifecycle-v2/isles/gameplay");
await mkdir(out,{recursive:true});
const sha=bytes=>createHash("sha256").update(bytes).digest("hex"),sources={};
const bundle=await build({absWorkingDir:root,entryPoints:["tests/browser/isles-biomask-lifecycle-v1.fixture.tsx"],bundle:true,write:false,
  format:"iife",platform:"browser",target:"es2022",outfile:"/tmp/isles-biomask-fixture/fixture.js",logLevel:"silent",external:["/game/*"],
  define:{"process.env.NEXT_PUBLIC_ISLES_V1_QA":'"1"',"process.env.NODE_ENV":'"development"'},
  plugins:[{name:"record-project-sources",setup(builder){builder.onLoad({filter:/\.(tsx?|jsx?|json|css)$/},args=>{
    if(!args.path.startsWith(root+"/")||args.path.includes("/node_modules/"))return;
    const bytes=readFileSync(args.path);sources[relative(root,args.path)]=sha(bytes);
    const ext=args.path.split(".").pop();return{contents:bytes,loader:ext==="css"?(args.path.endsWith(".module.css")?"local-css":"css"):ext};
  });}},{name:"case-sensitive-biomask-modules",setup(builder){builder.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,args.path+(args.path.endsWith("/BiomaskEditions")?".tsx":".ts"))}));}}]});
const js=bundle.outputFiles.find(file=>file.path.endsWith(".js")),css=bundle.outputFiles.find(file=>file.path.endsWith(".css"));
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
const origin=`http://127.0.0.1:${server.address().port}`,report={schema:1,startedAt:new Date().toISOString(),
  scope:"Production IslesPlayV1 on its test island: real controls, fixed-step loop, native modular assets, WebGL material shaders and ground-object ownership.",
  limitations:["Damage is injected through an explicit QA-only head-contact adapter; live Isles enemies still report non-localised damage.",
    "One local player and the existing test-island map; this does not certify multiplayer replication, every island or artistic 1:1 fidelity."],
  sources,bundleSha256:sha(js.contents),checks:[],captures:[],errors:[],warnings:[]};
let browser,page,failure;
const snapshot=()=>page.evaluate(()=>{const q=window.__islesV1;return{item:q.biomask(),online:q.mask(),vision:q.vision(),seconds:q.seconds(),actor:q.actor(),stats:q.stats()};});
const check=async(name,run)=>{const evidence=await run();report.checks.push({name,status:"PASS",evidence});console.log("PASS "+name);};
const capture=async name=>{const bytes=await page.locator("[data-isles-play-v1]").screenshot();await writeFile(resolve(out,name+".png"),bytes);report.captures.push({file:name+".png",sha256:sha(bytes)});};
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,
    args:["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  report.browser=browser.version();page=await browser.newPage({viewport:{width:1360,height:1000},deviceScaleFactor:1});
  // The image verifier owns /game. Audio preloads can be deliberately aborted
  // by pause/unlock; retain those separately instead of calling them missing art.
  native.observe({on(event,listener){page.on(event,value=>{if(new URL(value.url()).pathname.startsWith("/game/"))listener(value);});}},origin);
  report.audioCancellations=[];
  page.on("requestfailed",request=>{if(new URL(request.url()).pathname.startsWith("/audio/"))report.audioCancellations.push({url:request.url(),failure:request.failure()?.errorText});});
  page.on("pageerror",e=>report.errors.push(e.message));page.on("console",m=>{if(m.type()==="error")report.errors.push(m.text());else if(m.type()==="warning")report.warnings.push(m.text());});
  await page.goto(origin);await page.locator('[data-isles-start="view"]').click();
  console.log("Initial runtime",await page.evaluate(()=>({webdriver:navigator.webdriver,qa:!!window.__islesV1,stats:window.__islesV1?.stats()})));
  await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady,null,{timeout:30000});
  await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click();
  await check("real O input runs a removal gesture and enters native vision",async()=>{
    await page.keyboard.press("x");await page.waitForFunction(()=>window.__islesV1.vision()==="thermal");
    await page.keyboard.press("o");
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.operation?.kind==="remove");
    const started=await snapshot();assert.ok(started.item.mask.operation);
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="stowed"&&!window.__islesV1.biomask()?.mask.operation);
    const ended=await snapshot();assert.equal(ended.online,false);assert.equal(ended.vision,"native-red");await capture("01-native-unmasked");return{started,ended};
  });
  await check("pause freezes the live mask clock and resume restores the selected mode only after boot",async()=>{
    await page.keyboard.press("o");await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.operation?.kind==="equip");
    await page.keyboard.press("Escape");const before=await snapshot();
    await new Promise(resolve=>setTimeout(resolve,300));const frozen=await snapshot();
    assert.deepEqual(frozen.item,before.item);assert.equal(frozen.seconds,before.seconds);
    await page.keyboard.press("Escape");await page.waitForFunction(()=>window.__islesV1.mask()&&!window.__islesV1.biomask()?.mask.operation);
    const after=await snapshot();assert.equal(after.vision,"thermal");return{before,frozen,after};
  });
  await check("actual deposit and G recovery transfer one fixed native ground object",async()=>{
    await openHudDrawer(page, "etat");await page.locator("[data-isles-biomask-panel] summary").click();await page.getByRole("button",{name:"Déposer le masque",exact:true}).click();
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="ground"&&!window.__islesV1.biomask()?.mask.operation);
    await page.waitForFunction(()=>window.__islesV1.nativeCapture("local-biomask")!==null,null,{timeout:30000});
    const dropped=await snapshot();await capture("02-native-mask-ground");
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click();await page.keyboard.press("g");
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="stowed"&&!window.__islesV1.biomask()?.mask.operation);
    const recovered=await snapshot();assert.equal(recovered.item.mask.maskId,dropped.item.mask.maskId);assert.equal(recovered.item.mask.condition,dropped.item.mask.condition);
    assert.equal(recovered.item.mask.ground,null);assert.equal(recovered.online,false);return{dropped,recovered};
  });
  await check("explicit QA head contact demonstrates failure and broken recovery without claiming live headshots",async()=>{
    await page.keyboard.press("o");await page.waitForFunction(()=>window.__islesV1.mask()&&!window.__islesV1.biomask()?.mask.operation);
    await page.evaluate(()=>{window.__islesV1.biomaskHeadImpact(24);window.__islesV1.biomaskHeadImpact(24);});
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="ground"&&!window.__islesV1.biomask()?.mask.operation);
    const broken=await snapshot();assert.equal(broken.item.mask.condition,0);assert.equal(broken.online,false);await capture("03-native-broken-ground");
    await page.keyboard.press("g");await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="stowed"&&!window.__islesV1.biomask()?.mask.operation);
    await page.keyboard.press("o");const attempted=await snapshot();assert.equal(attempted.item.mask.condition,0);assert.equal(attempted.online,false);
    assert.equal(await page.evaluate(()=>window.islesBiomaskQaV1.campaignUnchanged()),true);return{broken,attempted};
  });
  native.assertSuccessful();assert.deepEqual(report.errors,[]);
  assert.ok(report.audioCancellations.every(item=>item.failure==="net::ERR_ABORTED"),"only intentional audio request cancellation is admitted");
}catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);report.lastRuntime=await page?.evaluate(()=>({webdriver:navigator.webdriver,qa:!!window.__islesV1,stats:window.__islesV1?.stats()})).catch(()=>null);console.log("Runtime failure",report.lastRuntime,report.errors);await page?.screenshot({path:resolve(out,"failure.png"),fullPage:true,timeout:10000}).catch(()=>{});}
finally{
  report.changedDuringRun=[];for(const[file,hash]of Object.entries(sources))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  if(report.changedDuringRun.length&&!failure){failure=new Error("Executed sources changed during this proof");report.failure=String(failure);}
  report.assets=native.evidence();report.audioAssets=audioAssets;report.status=failure?"FAIL":"PASS";report.finishedAt=new Date().toISOString();
  await writeFile(resolve(out,"verification.json"),JSON.stringify(report,null,2)+"\n");await browser?.close();await new Promise(done=>server.close(done));
}
if(failure)process.exitCode=1;else console.log(JSON.stringify({status:"PASS",checks:report.checks.length,output:out}));
