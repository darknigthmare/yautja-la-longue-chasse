#!/usr/bin/env node
/** Real Free-hunt NPC rays intercepted by the native dropped-mask surface.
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

const root=resolve(dirname(fileURLToPath(import.meta.url)),".."),out=resolve(root,process.env.ISLES_BIOMASK_MOTION_V6_OUTPUT??"production/biomask-lifecycle-v6/browser");
await mkdir(out,{recursive:true});
const sha=bytes=>createHash("sha256").update(bytes).digest("hex"),sources={};
const bundleCache="/tmp/isles-biomask-motion-v6-bundle";
let js,css;
if(process.env.ISLES_BIOMASK_MOTION_V6_REUSE_BUNDLE==="1"){
  const cached=JSON.parse(await readFile(resolve(bundleCache,"sources.json"),"utf8"));
  for(const[file,hash]of Object.entries(cached.sources))assert.equal(sha(await readFile(resolve(root,file))),hash,`Cached source changed: ${file}`);
  Object.assign(sources,cached.sources);js={contents:await readFile(resolve(bundleCache,"fixture.js"))};css={contents:await readFile(resolve(bundleCache,"fixture.css"))};
  assert.equal(sha(js.contents),cached.jsSha);assert.equal(sha(css.contents),cached.cssSha);
}else{
  const bundle=await build({absWorkingDir:root,entryPoints:["tests/browser/isles-biomask-ground-v5.fixture.tsx"],bundle:true,write:false,
  format:"iife",platform:"browser",target:"es2022",minify:true,outfile:"/tmp/isles-biomask-ground-v5/fixture.js",logLevel:"silent",external:["/game/*"],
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
const origin=`http://127.0.0.1:${server.address().port}`,report={schema:6,startedAt:new Date().toISOString(),
  runnerSha256:sha(readFileSync(fileURLToPath(import.meta.url))),viewport:{width:800,height:640},
  restartRequested:process.env.ISLES_BIOMASK_MOTION_V6_RESTART==="1",
  scope:"Actual Free Verdant NPC ray, bounded shell motion, paused pose, rotated native bitmap, relocated recovery and real saved position.",
  limitations:["QA positions one authored bounty, defers ambient population/radio calls and chooses its real dispersion seed/firing cooldown; it never injects a mask contact or damage.",
    "The native alpha bounds produce a camera-independent 2.5D gameplay envelope, not a hollow physical 3D shell.",
    "This covers the Free-hunt browser path; other shared attack families have separate deterministic engine tests.",
    "The default recipe verifies native play plus real durable profile write/readback and exit. A fresh browser restart is optional via ISLES_BIOMASK_MOTION_V6_RESTART=1; interrupted restart attempts are preserved separately and are not counted as passed.",
    "Original synthesized sound playback is measured, not film-audio or human artistic 1:1 approval."],
  sources,bundleSha256:sha(js.contents),checks:[],captures:[],errors:[],warnings:[],audioCancellations:[]};
let browser,page,failure;
const snapshot=()=>page.evaluate(()=>{const q=window.__islesV1;return{item:q.biomask(),online:q.mask(),vision:q.vision(),seconds:q.seconds(),
  actor:q.actor(),health:q.free()?.player.health,stats:q.stats(),surface:q.biomaskGroundSurfaceV5(),contacts:q.biomaskGroundContactsV5()};});
const check=async(name,run)=>{const evidence=await run();report.checks.push({name,status:"PASS",evidence});console.log("PASS "+name);};
const capture=async name=>{const bytes=await page.locator("[data-isles-play-v1]").screenshot();await writeFile(resolve(out,name+".png"),bytes);
  report.captures.push({file:name+".png",sha256:sha(bytes)});};
const shoot=async(seed=20,freeze=false)=>page.evaluate(({seed,freeze})=>{
  const q=window.__islesV1,f=q.free(),s=window.islesGroundCombatV5.shooter;
  if(f.npcs.length!==1||f.npcs[0]!==s)throw Error("The controlled scene must retain exactly its authored shooter");
  Object.assign(q.actor(),{facing:0,grounded:true,climbing:false,swimming:false,cloaked:false,vx:0,vy:0,vz:0});
  Object.assign(s,{x:1121,z:793,facing:Math.PI,state:"combat",fireTimer:0,seeing:9,lastSawAt:f.time,
    lastSeen:{x:q.actor().x,z:q.actor().z},reported:f.time+3600,timer:99,path:[],pathKey:"ground-contact-v5",moving:false,running:false});
  f.rng=seed;const hp=f.player.health,before=q.biomask(),contacts=q.biomaskGroundContactsV5().length;
  q.advance(1/60);s.fireTimer=999;
  const launched=q.biomask(),movingRecovery=freeze?q.biomaskCommand("recover"):null;
  if(freeze){q.advance(1/60);window.dispatchEvent(new KeyboardEvent("keydown",{code:"Escape",key:"Escape",bubbles:true}));window.dispatchEvent(new KeyboardEvent("keyup",{code:"Escape",key:"Escape",bubbles:true}));}
  return{launched,movingRecovery,before,after:q.biomask(),beforeHp:hp,afterHp:f.player.health,contactsBefore:contacts,
    contactsAfter:q.biomaskGroundContactsV5().length,contact:q.biomaskGroundContactsV5().at(-1),surface:q.biomaskGroundSurfaceV5(),
    bodyContacts:window.islesGroundCombatV5.bodyContacts,online:q.mask(),vision:q.vision(),audio:window.islesBiomaskGroundQaV5.audio()};
},{seed,freeze});
async function launchPage(storageState){
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,
    args:["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--in-process-gpu","--no-zygote","--single-process","--js-flags=--max-old-space-size=512"]});
  report.browser=browser.version();page=await browser.newPage({viewport:{width:800,height:640},deviceScaleFactor:1,...(storageState?{storageState}: {})});
  page.setDefaultTimeout(120000);page.on("crash",()=>{report.errors.push("Chromium renderer crashed");});
  native.observe({on(event,listener){page.on(event,value=>{if(new URL(value.url()).pathname.startsWith("/game/"))listener(value);});}},origin);
  page.on("requestfailed",request=>{if(new URL(request.url()).pathname.startsWith("/audio/"))report.audioCancellations.push({url:request.url(),failure:request.failure()?.errorText});});
  page.on("pageerror",error=>report.errors.push(error.message));page.on("console",message=>{
    if(message.type()==="error")report.errors.push(message.text());else if(message.type()==="warning")report.warnings.push(message.text());});
}
try{
  await launchPage();
  await page.goto(origin);await page.locator('[data-isles-start="free"]').click({noWaitAfter:true});
  await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady,null,{timeout:120000});
  await page.locator("canvas").first().click();
  report.fixture=await page.evaluate(()=>{
    const q=window.__islesV1,f=q.free(),s=f.npcs.find(n=>n.role==="human"&&n.armed&&n.unique==="bounty");
    if(!s)throw Error("The authored human bounty is absent");
    q.place(1121,785,0);
    Object.assign(q.actor(),{facing:0,grounded:true,climbing:false,swimming:false,wading:false,cloaked:false,vx:0,vy:0,vz:0});
    Object.assign(s,{x:1121,z:793,facing:Math.PI,state:"combat",fireTimer:999,seeing:9,lastSawAt:f.time,
      lastSeen:{x:1121,z:785},reported:f.time+3600,timer:99,path:[],pathKey:"ground-contact-v5",moving:false,running:false});
    // Keep this combat recipe's one authored shooter: do not let an unrelated
    // radio reinforcement shoot during slow native screenshots/camera turns.
    // Both are ordinary finite cooldown inputs; attack geometry stays native.
    f.npcs=[s];f.popTimer=3600;f.alert.lastReport=f.time+3600;window.islesGroundCombatV5={shooter:s,bodyContacts:[]};
    const receive=f.mitigateDamageV268;
    f.mitigateDamageV268=(amount,id,contact)=>{const damage=receive(amount,id,contact);window.islesGroundCombatV5.bodyContacts.push({amount,id,contact,damage});return damage;};
    return{npc:{id:s.id,role:s.role,type:s.type,unique:s.unique},actor:q.actor(),world:q.world().map.id,
      instrument:"Records the real body mitigation callback unchanged. Uses the production command, native surface and seeded NPC emitter; ambient population and radio cooldowns are deferred by3600seconds."};
  });
  await check("real voluntary drop creates the native recoverable collider",async()=>{
    const accepted=await page.evaluate(()=>window.__islesV1.biomaskCommand("drop"));assert.equal(accepted,true);
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="ground"&&!window.__islesV1.biomask()?.mask.operation&&window.__islesV1.biomaskGroundSurfaceV5(),null,{timeout:30000});
    const state=await snapshot();assert.equal(state.item.mask.maskId,"jungle");assert.equal(state.item.mask.condition,100);
    assert.equal(state.online,false);assert.equal(state.vision,"native-red");assert.ok(state.surface.source.alpha.width>0);assert.equal(state.surface.ownerId,"me");
    await capture("01-native-mask-ground");return state;
  });
  await check("camera quarter turns cannot move or resize the authoritative ground volume",async()=>{
    const before=await page.evaluate(()=>({rotation:window.__islesV1.rotation(),surface:window.__islesV1.biomaskGroundSurfaceV5()})),rotations=[];
    for(let i=1;i<=4;i++){
      await page.keyboard.press("r");await page.waitForFunction(rotation=>window.__islesV1.rotation()===rotation,(before.rotation+i)%4);
      const current=await page.evaluate(()=>window.__islesV1.biomaskGroundSurfaceV5());assert.deepEqual(current,before.surface);rotations.push(current);
    }return{before,rotations};
  });

  await check("a real NPC hit launches the shell, refuses a moving pickup and leaves body health intact",async()=>{
    const result=await shoot(20,true);assert.equal(result.after.mask.condition,86);assert.equal(result.beforeHp,result.afterHp);
    assert.equal(result.contactsAfter,result.contactsBefore+1);assert.equal(result.contact.kind,"hitscan");
    assert.equal(result.bodyContacts.length,0);assert.equal(result.movingRecovery,false);
    assert.ok(result.launched.mask.groundMotionV6);assert.ok(result.launched.mask.groundMotionV6.vy<0);
    assert.ok(result.after.mask.ground.y<result.before.mask.ground.y);assert.notEqual(result.after.mask.groundMotionV6.angle,0);
    assert.equal(await page.evaluate(()=>window.__islesV1.paused()),true);
    assert.ok(result.audio.some(entry=>entry.id==="mask-damage"&&entry.accepted&&entry.starts>0));
    report.launched=result;await capture("02-paused-moving-shell");return result;
  });
  await check("pause retains exact position, rotation and substep without another sound",async()=>{
    const before=await snapshot(),audio=await page.evaluate(()=>window.islesBiomaskGroundQaV5.audio());
    await page.evaluate(()=>window.__islesV1.advance(.2));const after=await snapshot();
    assert.deepEqual(after.item,before.item);assert.deepEqual(after.surface,before.surface);
    assert.deepEqual(await page.evaluate(()=>window.islesBiomaskGroundQaV5.audio()),audio);
    await page.keyboard.press("Escape");return{before,after};
  });
  await check("the native shell settles at its moved point with retained roll and no additional wear",async()=>{
    await page.waitForFunction(()=>{const m=window.__islesV1.biomask()?.mask.groundMotionV6;return m&&m.vx===0&&m.vy===0&&m.vz===0&&m.lift===0&&m.spin===0;},null,{timeout:15000});
    const state=await snapshot();assert.equal(state.item.mask.condition,86);assert.equal(state.item.mask.operation,null);
    assert.ok(state.item.mask.ground.y<report.launched.before.mask.ground.y);assert.notEqual(state.item.mask.groundMotionV6.angle,0);
    assert.equal(state.surface.ground.z,state.item.mask.ground.y/160);assert.equal(state.health,report.launched.beforeHp);
    assert.ok((await page.evaluate(()=>window.islesBiomaskGroundQaV5.audio())).filter(e=>e.id==="mask-ground"&&e.accepted&&e.starts>0).length>=2,
      "the real positional mixer plays the voluntary drop and at least one landing");
    await capture("03-settled-rolled-shell");report.settled=state;return state;
  });
  await check("camera turns preserve the rolled measured collision and its support anchor",async()=>{
    const before=await snapshot(),rotation=await page.evaluate(()=>window.__islesV1.rotation());
    for(let i=1;i<=4;i++){
      await page.keyboard.press("r");await page.waitForFunction(value=>window.__islesV1.rotation()===value,(rotation+i)%4);
      const current=await snapshot();assert.deepEqual(current.surface,before.surface);assert.deepEqual(current.item,before.item);
    }return before;
  });
  if(process.env.ISLES_BIOMASK_MOTION_V6_RESTART==="1")await check("real save and exit preserve the moved ground shell across a fresh browser process",async()=>{
    const before=await snapshot();await page.keyboard.press("Escape");
    await page.getByRole("button",{name:"Retour aux Îles",exact:true}).click();await page.locator('[data-isles-start="free"]').waitFor();
    const stored=await page.evaluate(()=>window.islesBiomaskQaV3.stored());assert.ok(Object.keys(stored).length>0);
    const storageState=await page.context().storageState();
    await browser.close();await launchPage(storageState);report.browserRestarts=1;
    await page.goto(origin);await page.locator('[data-isles-start="free"]').click({noWaitAfter:true});
    await page.waitForFunction(()=>window.__islesV1?.stats().hunterReady,null,{timeout:120000});
    // Defer all ordinary NPC actions before approaching the saved object. This
    // changes no mask data, collider, inventory or recovery command.
    await page.evaluate(()=>{const f=window.__islesV1.free();f.npcs=[];f.popTimer=3600;f.alert.lastReport=f.time+3600;});
    const after=await snapshot();assert.deepEqual(after.item,before.item);assert.equal(after.item.mask.location,"ground");
    assert.equal(await page.evaluate(()=>window.islesBiomaskQaV3.campaignUnchanged()),true);
    report.savedGround=after.item;return{before,after,stored};
  });
  else await check("the real profile writer and durable readback retain the moved ground shell",async()=>{
    const result=await page.evaluate(()=>{const q=window.__islesV1,before=q.biomask(),saved=q.save(),stored=window.islesBiomaskQaV3.stored();
      const profile=Object.values(stored).map(value=>JSON.parse(value)).find(value=>value.biomasksV1);
      return{before,saved,entry:profile?.biomasksV1?.items.find(item=>item.mask.maskId===before.mask.maskId),campaignUnchanged:window.islesBiomaskQaV3.campaignUnchanged()};});
    assert.equal(result.saved,true);assert.deepEqual(result.entry,result.before);assert.equal(result.campaignUnchanged,true);
    report.savedGround=result.entry;return result;
  });
  await check("the relocated object needs nearby hands and G transfers that same worn shell once",async()=>{
    const far=await page.evaluate(()=>{const q=window.__islesV1,b=q.biomask();q.place(b.mask.ground.x/160,b.mask.ground.y/160-4,b.elevation);return{accepted:q.biomaskCommand("recover"),item:q.biomask()};});
    assert.equal(far.accepted,false);assert.equal(far.item.mask.location,"ground");
    await page.evaluate(()=>{const q=window.__islesV1,b=q.biomask();q.place(b.mask.ground.x/160,b.mask.ground.y/160-.12,b.elevation);});
    await page.locator("canvas").first().click();await page.keyboard.press("g");
    await page.waitForFunction(()=>window.__islesV1.biomask()?.mask.location==="stowed"&&!window.__islesV1.biomask()?.mask.operation,null,{timeout:15000});
    const state=await snapshot();assert.equal(state.item.mask.maskId,"jungle");assert.equal(state.item.mask.condition,86);
    assert.equal(state.item.mask.ground,null);assert.equal(state.item.mask.groundMotionV6,undefined);assert.equal(state.surface,null);
    assert.equal(await page.evaluate(()=>window.__islesV1.biomaskCommand("recover")),false);
    await capture("04-recovered-same-shell");return{far,state};
  });
  await check("exit writes the recovered shell once without restoring its old ground position",async()=>{
    const before=await snapshot();await page.keyboard.press("Escape");await page.getByRole("button",{name:"Retour aux Îles",exact:true}).click();
    await page.locator('[data-isles-start="free"]').waitFor();
    const result=await page.evaluate(()=>{const stored=window.islesBiomaskQaV3.stored(),profile=Object.values(stored).map(value=>JSON.parse(value)).find(value=>value.biomasksV1);
      return{items:profile?.biomasksV1?.items,campaignUnchanged:window.islesBiomaskQaV3.campaignUnchanged()};});
    assert.equal(result.items.length,1);assert.deepEqual(result.items[0],before.item);assert.equal(result.campaignUnchanged,true);return result;
  });
  native.assertSuccessful();assert.deepEqual(report.errors,[]);
  assert.ok(report.audioCancellations.every(item=>item.failure==="net::ERR_ABORTED"));
}catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);
  report.lastRuntime=await page?.evaluate(()=>({qa:!!window.__islesV1,stats:window.__islesV1?.stats(),item:window.__islesV1?.biomask(),surface:window.__islesV1?.biomaskGroundSurfaceV5(),contacts:window.__islesV1?.biomaskGroundContactsV5()})).catch(()=>null);
  await page?.screenshot({path:resolve(out,"failure.png"),fullPage:true,timeout:10000}).catch(()=>{});
}finally{
  report.changedDuringRun=[];for(const[file,hash]of Object.entries(sources))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  if(report.changedDuringRun.length&&!failure){failure=new Error("Executed sources changed during this proof");report.failure=String(failure);}
  report.assets=native.evidence();report.audioAssets=audioAssets;report.status=failure?"FAIL":"PASS";report.finishedAt=new Date().toISOString();
  await writeFile(resolve(out,"verification.json"),JSON.stringify(report,null,2)+"\n");
  await browser?.close();await new Promise(done=>server.close(done));
}
if(failure)process.exitCode=1;
