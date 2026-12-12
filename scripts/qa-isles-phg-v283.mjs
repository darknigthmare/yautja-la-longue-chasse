#!/usr/bin/env node
/** One complete Isles scene, public input, unchanged native reducers and artwork.
 * This is a local integration proof, not a multiplayer or art certification. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {createServer} from "node:http";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {dirname,extname,relative,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {build,stop} from "esbuild";
import {chromium} from "playwright-core";
import {createPinnedNativePublicServerV94} from "./qa-native-public-server-v94-20261203.mjs";
import {createPinnedNativeAudioServer20261208} from "./qa-native-audio-server-20261208.mjs";

const root=fileURLToPath(new URL("../",import.meta.url));
const out=resolve(root,process.env.QA_ISLES_PHG_V283_OUT??"production/phg-mimicry-arsenal-20261210/v283/isles/browser");
const sha=bytes=>createHash("sha256").update(bytes).digest("hex"),sources={};
const bundle=await build({absWorkingDir:root,entryPoints:["tests/browser/isles-phg-v283.fixture.tsx"],bundle:true,write:false,
  format:"esm",platform:"browser",target:"es2022",jsx:"automatic",outfile:"fixture.js",loader:{".module.css":"local-css"},external:["/game/*"],
  define:{"process.env.NODE_ENV":'"production"',"process.env.NEXT_PUBLIC_ISLES_V1_QA":'"1"'},logLevel:"silent",
  plugins:[{name:"native-isles-source-provenance",setup(builder){builder.onLoad({filter:/\.(tsx?|jsx?|mjs|json|css)$/},async args=>{
    if(!args.path.startsWith(root)||args.path.includes("/node_modules/"))return;
    const contents=await readFile(args.path);sources[relative(root,args.path).replaceAll("\\","/")]=sha(contents);
    return{contents,loader:args.path.endsWith(".module.css")?"local-css":extname(args.path)===".mjs"?"js":extname(args.path).slice(1),resolveDir:dirname(args.path)};
  });}},{name:"case-sensitive-biomask-modules",setup(builder){
    builder.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,args.path+(args.path.endsWith("/BiomaskEditions")?".tsx":".ts"))}));
  }}]});
stop();
for(const file of ["scripts/qa-isles-phg-v283.mjs","scripts/qa-native-public-server-v94-20261203.mjs","scripts/qa-native-audio-server-20261208.mjs"])
  sources[file]=sha(await readFile(resolve(root,file)));
const js=bundle.outputFiles.find(file=>file.path.endsWith(".js")),css=bundle.outputFiles.find(file=>file.path.endsWith(".css"));
const native=createPinnedNativePublicServerV94({root,publicPrefixes:["/game/","/sprites/"]}),audio=await createPinnedNativeAudioServer20261208({root});
// The new bolt is the exact committed PNG, outside the older server's allowlist.
const boltPath="public/assets/phg-crossbolt-v282/crossbolt.png";
const sourceCommit=execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
const bolt=execFileSync("git",["show",sourceCommit+":"+boltPath],{cwd:root,maxBuffer:2*1024*1024});
const gunPath="public/assets/produced-arsenal/feral-crossbolt-gun-phg-v280.png";
const gun=execFileSync("git",["show",sourceCommit+":"+gunPath],{cwd:root,maxBuffer:4*1024*1024});
let boltServed=0,gunServed=0;
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Isles · PHG V283</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}button{cursor:pointer}</style><body><div id="root"></div><script type="module" src="/fixture.js"></script>';
const server=createServer(async(req,res)=>{
  const path=new URL(req.url??"/","http://localhost").pathname;
  if(path==="/"){res.writeHead(200,{"content-type":"text/html;charset=utf-8"});res.end(html);return;}
  if(path==="/fixture.js"||path==="/fixture.css"){res.writeHead(200,{"content-type":path.endsWith(".js")?"text/javascript":"text/css"});res.end(path.endsWith(".js")?js.contents:css?.contents??"");return;}
  if(path==="/"+boltPath.slice(7)){boltServed++;res.writeHead(200,{"content-type":"image/png","cache-control":"no-store"});res.end(bolt);return;}
  if(path==="/"+gunPath.slice(7)){gunServed++;res.writeHead(200,{"content-type":"image/png","cache-control":"no-store"});res.end(gun);return;}
  if(await audio.serve(req,res)||await native.serve(req,res))return;
  res.writeHead(404);res.end();
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const origin=`http://127.0.0.1:${server.address().port}`;
const report={schema:1,createdAt:new Date().toISOString(),sourceCommit,sourceSha256:sources,bundleSha256:sha(js.contents),checks:[],captures:[],errors:[],warnings:[],
  scope:"One complete production IslesMode test island, native Canvas/Three renderer, actual audio bus, public keyboard and buttons. Read-only QA observations.",
  limitations:["No multiplayer transport is exercised by this recipe.","The sound-filter PCM proof is separate; this recipe checks the public scene's uninterrupted vocal receipt.",
    "Software WebGL does not certify target performance or franchise 1:1 art."]};
const model="feral-crossbolt-gun-phg";
let browser,page,failure;
const check=(name,evidence)=>{report.checks.push({name,status:"PASS",evidence});console.log("PASS "+name);};
const snapshot=()=>page.evaluate(()=>{const q=window.__islesV1,e=q.equipment();return{equipment:JSON.parse(JSON.stringify(e)),visual:q.hunterVisuals().find(v=>v.id==="me"),
  mask:q.mask(),face:q.face(),seconds:q.seconds(),paused:q.paused(),stats:q.stats(),weaponText:document.querySelector("[data-isles-weapon]")?.textContent,
  magazineText:document.querySelector("[data-isles-magazine]")?.textContent};});
const wait=async(fn,arg)=>page.waitForFunction(fn,arg,{timeout:45000,polling:50});
async function key(code){await page.keyboard.press(code,{delay:30});}
async function capture(name){const path=resolve(out,name+".png");await page.screenshot({path});report.captures.push({file:name+".png",sha256:sha(await readFile(path))});}
try{
  await mkdir(out,{recursive:true});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,
    args:["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required","--in-process-gpu","--no-zygote","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  report.browser=browser.version();page=await browser.newPage({viewport:{width:1100,height:800},deviceScaleFactor:1});
  page.on("pageerror",e=>report.errors.push(e.message));page.on("crash",()=>report.errors.push("Page crashed"));
  page.on("console",m=>{if(m.type()==="warning")report.warnings.push(m.text());if(m.type()==="error")report.errors.push(m.text());});
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());native.observe(page,origin);
  await page.goto(origin);
  await page.waitForSelector("[data-isles-hub-v1]",{timeout:90000});
  console.log("Native Isles hub mounted");
  await page.locator('[data-isles-start="view"]').click({timeout:45000});
  await wait(()=>window.__islesV1?.hunterVisuals().some(v=>v.id==="me"&&v.native&&v.missing===0));
  const playCanvas=page.locator('[data-isles-play-v1] > canvas[tabindex="0"]');
  assert.equal(await playCanvas.count(),1,"One interactive Isles canvas must be present");
  await playCanvas.click({position:{x:550,y:400}});
  assert.equal(await playCanvas.evaluate(node=>document.activeElement===node),true,"The Isles canvas must have keyboard focus");
  await key("u");
  await wait(()=>document.querySelector("[data-isles-weapon]")?.textContent.includes("Crossbolt"));
  const initial=await snapshot(),reserve=initial.equipment.ammo["spear-gun"];
  assert.equal(initial.equipment.modelIds["spear-gun"],model);assert.equal(initial.visual.crossboltLoaded,true);
  assert.match(initial.magazineText,/3\/3/);check("the equipped campaign model reaches the native scene, loaded component and magazine HUD",initial);
  await capture("crossbolt-ready");
  for(let i=1;i<=3;i++){
    await wait(()=>!window.__islesV1.equipment().cooldowns["spear-gun"]);
    await key("f");
    await wait(expected=>window.__islesV1.equipment().ammo["spear-gun"]===expected,reserve-i);
  }
  await wait(()=>!window.__islesV1.equipment().cooldowns["spear-gun"]);
  await wait(()=>document.querySelector("[data-isles-magazine]")?.textContent.includes("0/3"));
  const empty=await snapshot();assert.equal(empty.equipment.weaponMechanics.models[model].magazineRemaining,0);assert.equal(empty.visual.crossboltLoaded,false);
  check("three public shots empty the actual magazine while the remaining reserve cannot display a loaded bolt",empty);await capture("crossbolt-empty");
  await key("f");await wait(id=>window.__islesV1.equipment().weaponMechanics.models[id].reloadRemainingSeconds>0,model);
  await key("Escape");await wait(()=>window.__islesV1.paused());
  const interrupted=await snapshot();assert.equal(interrupted.equipment.weaponMechanics.models[model].magazineRemaining,0);
  assert.equal(interrupted.equipment.weaponMechanics.models[model].reloadRemainingSeconds,0);assert.equal(interrupted.equipment.ammo["spear-gun"],reserve-3);
  check("public pause interrupts rearming without a free chamber or ammunition",interrupted);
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
  await page.getByRole("button",{name:"Quitter",exact:true}).click();await wait(()=>!window.__islesV1);
  const campaign=await page.evaluate(()=>{const f=window.__islesPhgV283Fixture;return{unchanged:localStorage.getItem(f.campaignKey)===f.before,active:!!window.__islesV1};});
  assert.equal(campaign.unchanged,true);assert.equal(campaign.active,false);check("leaving destroys the scene without changing the campaign snapshot",campaign);
  native.assertSuccessful();audio.assertSuccessful();assert.ok(boltServed>0&&gunServed>0);assert.deepEqual(report.errors,[]);
  check("all requested native artwork and audio were served from their pinned Git bytes",{boltRequests:boltServed,gunRequests:gunServed});
}catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);}
finally{
  if(failure&&page)try{await capture("failure");report.pageText=await page.locator("body").innerText();report.lastObservation=await snapshot();}catch{}
  report.changedDuringRun=[];for(const [file,hash]of Object.entries(sources))if(sha(await readFile(resolve(root,file)))!==hash)report.changedDuringRun.push(file);
  if(report.changedDuringRun.length){failure??=Error("Sources changed during the proof");report.failure??=String(failure);}
  report.assets=native.evidence();report.audio=audio.evidence();report.bolt={path:boltPath,sha256:sha(bolt),bytes:bolt.length,requests:boltServed};
  report.gun={path:gunPath,sha256:sha(gun),bytes:gun.length,requests:gunServed};
  await browser?.close();await new Promise(ok=>server.close(ok));report.status=failure?"FAIL":"PASS";report.finishedAt=new Date().toISOString();
  await mkdir(out,{recursive:true});await writeFile(resolve(out,"verification.json"),JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify({status:report.status,checks:report.checks.length,out}));
}
if(failure)process.exitCode=1;
