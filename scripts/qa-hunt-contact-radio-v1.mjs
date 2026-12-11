#!/usr/bin/env node
/** Mounted production HuntCanvas. Fixture placement is declared; there is no
 * replacement clock, perception, radio reducer, AI or native checkpoint codec. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {createServer} from "node:http";
import {fileURLToPath} from "node:url";
import {build,stop} from "esbuild";
import {chromium} from "playwright-core";
import {createPinnedNativePublicServerV94} from "./qa-native-public-server-v94-20261203.mjs";

const root=fileURLToPath(new URL("../",import.meta.url));
const out=path.resolve(root,process.env.YAUTJA_CONTACT_RADIO_OUTPUT??"outputs/phase2-alerts/browser");
await fs.mkdir(out,{recursive:true});
const native=createPinnedNativePublicServerV94({root});
const sourceHead=native.evidence().sourceCommit;
const expectedSourceHead=process.env.YAUTJA_CONTACT_RADIO_SOURCE_COMMIT??
 (process.env.GITHUB_EVENT_NAME==="pull_request"?undefined:process.env.GITHUB_SHA);
if(expectedSourceHead)assert.equal(sourceHead,expectedSourceHead,"radio fixture must use the exact selected workflow head");
let runtimeHash;
const bundle=await build({absWorkingDir:root,entryPoints:["tests/browser/hunt-contact-radio-v1.fixture.jsx"],
 bundle:true,write:false,jsx:"automatic",platform:"browser",outfile:"fixture.js",logLevel:"silent",external:["/game/*"],
 plugins:[{name:"actual-mounted-contact-radio",setup(builder){
  builder.onResolve({filter:/^hunt-contact-native-v1$/},()=>({path:"actual-native-radio",namespace:"radio-native"}));
  builder.onLoad({filter:/.*/,namespace:"radio-native"},async()=>{
   let source=await fs.readFile(path.join(root,"app/game/HuntCanvas.tsx"),"utf8");
   runtimeHash=createHash("sha256").update(source).digest("hex");
   const marker="    const fixedStep = 1 / 60;";
   assert.equal(source.split(marker).length,2,"one production lifecycle observation point");
   source=source.replace(marker,"    window.__onContactRadioMountV1?.({get game(){return game;},input,get alive(){return alive;}});\n"+marker);
   const receiver="  state.contactRadioV1=update.state;";
   assert.equal(source.split(receiver).length,2,"one real contact radio reception update");
   source=source.replace(receiver,receiver+"\n  window.__onContactRadioTickV1?.(state);");
   return {loader:"tsx",resolveDir:path.join(root,"app/game"),contents:source+
    "\nexport const __contactRadioNativeV1={makeEnemy,captureCheckpoint,serializeActiveHuntCheckpoint,deserializeActiveHuntCheckpoint};\n"};
  });
 }}]});
const js=bundle.outputFiles.find(f=>f.path.endsWith(".js")),css=bundle.outputFiles.find(f=>f.path.endsWith(".css"));
assert(js);
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Radio locale native</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#111a18;color:#e7eee6;font:16px system-ui}main{max-width:1100px;margin:auto;padding:12px}main>h1{font-size:20px}main>p{font-size:13px}button{min-height:44px}canvas{max-width:100%;height:auto}</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const server=createServer(async(req,res)=>{
 try{
  if(req.url==="/"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(html);}
  else if(req.url==="/fixture.js"){res.writeHead(200,{"Content-Type":"text/javascript"});res.end(js.contents);}
  else if(req.url==="/fixture.css"){res.writeHead(200,{"Content-Type":"text/css"});res.end(css?.contents??"");}
  else if(await native.serve(req,res))return;
  else{res.writeHead(404);res.end();}
 }catch{res.writeHead(404);res.end();}
});
const results=[],errors=[],captures=[];
let browser,page;
const scenario=async(name,fn)=>{
 try{await fn();results.push({name,status:"PASS"});console.log("PASS "+name);}
 catch(error){results.push({name,status:"FAIL",error:String(error.stack??error)});console.error("FAIL "+name+": "+error.message);}
};
try{
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 const address=server.address();assert(address&&typeof address==="object");
 const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH??process.env.CHROMIUM_PATH??process.env.CHROMIUM_EXECUTABLE;
 browser=await chromium.launch(executablePath?{executablePath,args:["--no-sandbox","--disable-dev-shm-usage"]}:{});
 page=await browser.newPage({viewport:{width:1120,height:900}});page.setDefaultTimeout(15000);
 const url="http://127.0.0.1:"+address.port;native.observe(page,url);
 page.on("pageerror",error=>errors.push(error.message));
 await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
 const read=()=>page.evaluate(()=>window.__contactRadioQaV1?.read?.());
 const resumePausedHunt=async()=>{
  const dialog=page.getByRole("dialog",{name:"Chasse en pause · Carte et sac",exact:true});
  await dialog.getByRole("button",{name:"Reprendre",exact:true}).click();
  await dialog.waitFor({state:"hidden"});
  await page.waitForFunction(()=>window.__contactRadioQaV1?.read?.()?.paused===false);
 };
 const capture=async name=>{
  await native.ready(page);
  const buffer=await page.screenshot({animations:"disabled"});
  assert(buffer.length>1000&&buffer.length<8*1024*1024);
  const file=name+".png";await fs.writeFile(path.join(out,file),buffer);
  captures.push({file,bytes:buffer.length,sha256:createHash("sha256").update(buffer).digest("hex")});
 };
 let receivedIds,receivedTimes,ackTimes;
 await scenario("mounted native loop queues, receives, acknowledges and keeps the original report",async()=>{
  // Enter through the real opening dialog: until this action the native hunt
  // clock and radio are intentionally held by missionOpeningActiveRef.
  const opening=page.locator("[data-mission-opening-v78]");
  await page.getByRole("button",{name:"Commencer la chasse",exact:true}).waitFor({timeout:60000});
  await page.getByRole("button",{name:"Commencer la chasse",exact:true}).click();
  await opening.waitFor({state:"hidden"});
  await page.waitForFunction(()=>{
   const state=window.__contactRadioQaV1?.read?.();
   return state&&state.elapsed>0&&!state.paused;
  });
  await page.waitForFunction(()=>window.__contactRadioQaV1?.read?.()?.network.messages.some(m=>m.acknowledgedAt!==null));
  const events=await page.evaluate(()=>window.__contactRadioQaV1.events);
  const queued=events.find(s=>s.network.messages.some(m=>m.receivedAt===null));
  const delivered=events.find(s=>s.network.messages.some(m=>m.receivedAt!==null));
  assert(queued,"native callback observed a genuine in-flight report");
  assert(delivered);
  const first=queued.network.messages[0],received=delivered.network.messages.find(m=>m.id===first.id);
  assert(received.receivedAt+1e-6>=first.sentAt+.8);
  assert.deepEqual(received.observation,first.observation);
  const state=await read();
  for(const message of state.network.messages){
   assert(message.acknowledgedAt+1e-6>=message.receivedAt+.4);
   assert.equal(message.origin,"radio-A","memory at B/C never becomes a new origin");
  }
  assert(state.brains["radio-B"]?.lastKnownTarget,"the real receiver uses the report");
  const frozen=JSON.stringify(state.network.messages.map(m=>m.observation));
  await page.getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();
  const paused=await read();assert(paused.paused);
  await capture("radio-received-native-host");
  await resumePausedHunt();
  await page.locator("canvas").first().focus();
  await page.keyboard.down("ArrowLeft");await page.waitForTimeout(350);await page.keyboard.up("ArrowLeft");
  const moved=await read();
  assert(moved.player.x<paused.player.x,"actual keyboard input moves the native hunter");
  assert.equal(JSON.stringify(moved.network.messages.map(m=>m.observation)),frozen);
  receivedIds=moved.network.messages.map(m=>m.id);
  receivedTimes=moved.network.messages.map(m=>m.receivedAt);
  ackTimes=moved.network.messages.map(m=>m.acknowledgedAt);
 });
 await scenario("native pause freezes the same radio clock",async()=>{
  await page.getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();
  const before=await read();assert(before.paused);
  await page.waitForTimeout(500);
  const after=await read();assert.equal(after.elapsed,before.elapsed);
  assert.deepEqual(after.network,before.network);
 });
 await scenario("native checkpoint remount keeps receipts and does not replay a delivery",async()=>{
  const before=await read();assert(before.paused);
  // Leave through the real modal control before using a fixture control that
  // correctly remains outside the production dialog while it is open.
  await resumePausedHunt();
  await page.getByRole("button",{name:"Recharger le point natif",exact:true}).click();
  await page.waitForFunction(()=>window.__contactRadioQaV1.mounts===2&&window.__contactRadioQaV1.read()?.paused===true);
  const resumed=await read();
  assert.deepEqual(resumed.network.messages.map(m=>m.id),receivedIds);
  assert.deepEqual(resumed.network.messages.map(m=>m.receivedAt),receivedTimes);
  assert.deepEqual(resumed.network.messages.map(m=>m.acknowledgedAt),ackTimes);
  const old=await page.evaluate(()=>window.__contactRadioQaV1.old());
  assert.equal(old.alive,false,"the old React lifecycle was cleaned up");
  await resumePausedHunt();
  await page.waitForTimeout(500);
  const running=await read();assert(running.elapsed>resumed.elapsed);
  assert.deepEqual(running.network.messages.map(m=>m.receivedAt),receivedTimes);
  assert.deepEqual(running.network.messages.map(m=>m.acknowledgedAt),ackTimes);
  await capture("radio-native-checkpoint-resumed");
 });
 native.assertSuccessful();
 assert.deepEqual(errors,[],"no browser runtime errors");
}finally{
 const resources=native.evidence();
 const status=results.length===3&&results.every(result=>result.status==="PASS")&&errors.length===0&&
  resources.assets.length>0&&resources.serverErrors.length===0&&resources.httpErrors.length===0?"PASS":"FAIL";
 const report={status,scope:"Mounted real HuntCanvas with declared three stationary human posts, flat fixture terrain and zero damage. Keyboard movement, simulation clock, decision/reception and native checkpoint codecs are production. No full campaign, artwork, real devices or frame-time performance qualification.",
  sourceHead,runtimeSourceSha256:runtimeHash,results,errors,captures,resources};
 await fs.writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
 await browser?.close();await new Promise(resolve=>server.close(resolve));await stop();
}
if(results.length!==3||results.some(r=>r.status!=="PASS")||errors.length)process.exitCode=1;
