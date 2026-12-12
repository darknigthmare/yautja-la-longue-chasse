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
   const transport="  const update=stepHuntContactRadioV1(state.contactRadioV1,state.elapsed,contactRadioActorsV1(state.enemies));";
   assert.equal(source.split(transport).length,2,"one production transport input");
   source=source.replace(transport,"  const qaContactRadioBeforeV1=state.contactRadioV1;\n"+transport);
   const receiver="  state.contactRadioV1=update.state;";
   assert.equal(source.split(receiver).length,2,"one real contact radio reception update");
   source=source.replace(receiver,receiver+"\n  window.__onContactRadioTickV1?.(state);\n  window.__onContactRadioTransportV1?.(qaContactRadioBeforeV1,state,contactRadioActorsV1(state.enemies),update.deliveries);");
   const serialReturn="    return isJsonObject(detached) && isBoundedJsonValue(detached)\n      ? detached\n      : null;";
   assert.equal(source.split(serialReturn).length,2,"one native checkpoint serialization result");
   source=source.replace(serialReturn,"    const qaNativePointAcceptedV1=isJsonObject(detached) && isBoundedJsonValue(detached);\n    if(qaNativePointAcceptedV1)window.__onContactRadioPointV1?.(detached);\n    return qaNativePointAcceptedV1?detached:null;");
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
const epsilon=1e-6,receiptChecks=[];
function packetIdentity(message){
 return {id:message.id,origin:message.origin,recipient:message.recipient,revision:message.revision,
  sentAt:message.sentAt,relayHops:message.relayHops,observation:message.observation};
}
function checkProvenance(message,messages){
 assert(Number.isInteger(message.relayHops)&&message.relayHops>=0&&message.relayHops<=4);
 assert.notEqual(message.recipient,message.observation.observerId,"no return to initial witness");
 if(message.relayHops===0){
  assert.equal(message.origin,message.observation.observerId);
  assert.equal(message.observation.observedAt,message.sentAt);
  return;
 }
 const parent=messages.find(m=>m.id===message.observation.id+":"+message.origin);
 assert(parent,"sender must have received this observation");
 assert.equal(parent.recipient,message.origin);
 assert.equal(parent.relayHops+1,message.relayHops);
 assert.equal(parent.receivedAt,message.sentAt);
 assert.deepEqual(message.observation,parent.observation);
}
function availableLink(actors,origin,recipient){
 const from=actors.find(actor=>actor.id===origin),to=actors.find(actor=>actor.id===recipient);
 return !!from&&!!to&&from.id!==to.id&&from.alive&&from.active&&from.radio&&
  to.alive&&to.active&&to.radio&&from.factionId===to.factionId&&
  Math.hypot(from.x-to.x,from.y-to.y)<=540+epsilon;
}
function checkedTransport(evidence,through){
 assert.equal(evidence.overflow,false,"bounded native evidence must remain complete");
 const deliveries=new Map(),acks=new Map();
 for(const tick of evidence.ticks.filter(tick=>tick.index<through)){
  assert.equal(tick.at,tick.networkElapsed,"same native radio clock");
  for(const message of tick.deliveries){
   assert.equal(message.beforeReceivedAt,null,"a received packet must never be delivered again");
   assert.equal(message.receivedAt,tick.at);
   assert(tick.at+epsilon>=message.sentAt+.8&&tick.at+epsilon>=message.dueAt,"real preparation delay");
   assert(availableLink(tick.actors,message.origin,message.recipient),"real equipped outgoing endpoints");
   assert(!deliveries.has(message.id),"one native delivery per packet across both lifecycles");
   deliveries.set(message.id,{...message,tick:tick.index});
  }
  for(const message of tick.acks){
   assert.equal(message.beforeAcknowledgedAt,null);
   assert.notEqual(message.receivedAt,null);
   assert.equal(message.acknowledgedAt,tick.at);
   assert(tick.at+epsilon>=message.receivedAt+.4&&tick.at+epsilon>=message.ackDueAt,"real return delay");
   assert(availableLink(tick.actors,message.recipient,message.origin),"real equipped return endpoints");
   acks.set(message.id,{...message,tick:tick.index});
  }
 }
 return {deliveries,acks};
}
function checkPacketProgress(before,after,evidence,label){
 assert(after.elapsed+epsilon>=before.elapsed&&after.tickIndex>=before.tickIndex,label+": monotone native progress");
 for(const key of ["version","runId","sceneId"])assert.equal(after.network[key],before.network[key],label+": "+key);
 const messages=new Map(after.network.messages.map(message=>[message.id,message]));
 assert.equal(messages.size,after.network.messages.length,label+": unique packet identities");
 const transport=checkedTransport(evidence,after.tickIndex);
 for(const previous of before.network.messages){
  const current=messages.get(previous.id);
  assert(current,label+": original packet retained");
  assert.deepEqual(packetIdentity(current),packetIdentity(previous),label+": frozen identity and content");
  if(previous.receivedAt!==null){
   assert.equal(current.receivedAt,previous.receivedAt,label+": received date is immutable");
   const delivery=transport.deliveries.get(previous.id);
   assert(!delivery||delivery.tick<before.tickIndex,label+": no replay after the point");
  }else if(current.receivedAt!==null){
   const delivery=transport.deliveries.get(previous.id);
   assert(delivery&&delivery.tick>=before.tickIndex,label+": pending reception needs its real native event");
   assert.equal(current.receivedAt,delivery.receivedAt);
   assert.deepEqual(packetIdentity(delivery),packetIdentity(previous));
  }
  if(previous.acknowledgedAt!==null)assert.equal(current.acknowledgedAt,previous.acknowledgedAt,label+": ACK date is immutable");
  else if(current.acknowledgedAt!==null){
   const ack=transport.acks.get(previous.id);
   assert(ack&&ack.tick>=before.tickIndex,label+": pending ACK needs its real native event");
   assert.equal(current.acknowledgedAt,ack.acknowledgedAt);
   assert.equal(current.receivedAt,ack.receivedAt);
  }
  if(current.receivedAt===null)assert.equal(current.acknowledgedAt,null);
 }
 const originalIds=new Set(before.network.messages.map(message=>message.id));
 for(const message of after.network.messages.filter(message=>!originalIds.has(message.id))){
  assert(message.sentAt+epsilon>=before.elapsed,"a new packet comes from a later observation or receipt");
  checkProvenance(message,after.network.messages);
 }
 receiptChecks.push({label,from:before.elapsed,to:after.elapsed,originalPackets:originalIds.size,
  additionalLivePackets:messages.size-originalIds.size,pendingAtPoint:before.network.messages.filter(message=>message.receivedAt===null).length});
}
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
 await page.addInitScript(()=>{
  const evidence={ticks:[],points:[],nextTick:0,overflow:false};
  window.__contactRadioEvidenceV1=evidence;
  const copy=value=>JSON.parse(JSON.stringify(value));
  const packet=message=>({id:message.id,origin:message.origin,recipient:message.recipient,
   revision:message.revision,relayHops:message.relayHops,sentAt:message.sentAt,dueAt:message.dueAt,ackDueAt:message.ackDueAt,
   receivedAt:message.receivedAt,acknowledgedAt:message.acknowledgedAt,observation:copy(message.observation)});
  window.__onContactRadioTransportV1=(before,state,actors,delivered)=>{
   const previous=new Map(before.messages.map(message=>[message.id,message]));
   const index=evidence.nextTick++;
   if(evidence.ticks.length>=2048||actors.length>64){evidence.overflow=true;return;}
   evidence.ticks.push({index,at:state.elapsed,networkElapsed:state.contactRadioV1.elapsed,actors:copy(actors),
    deliveries:delivered.map(message=>({...packet(message),
     beforeReceivedAt:previous.has(message.id)?previous.get(message.id).receivedAt:"missing"})),
    acks:state.contactRadioV1.messages.filter(message=>message.acknowledgedAt!==null&&
     previous.get(message.id)?.acknowledgedAt!==message.acknowledgedAt).map(message=>({...packet(message),
      beforeAcknowledgedAt:previous.has(message.id)?previous.get(message.id).acknowledgedAt:"missing"}))});
  };
  window.__onContactRadioPointV1=value=>{
   if(!value?.checkpoint?.contactRadioV1)return;
   if(evidence.points.length>=128){evidence.overflow=true;return;}
   evidence.points.push({checksum:value.checksum,elapsed:value.checkpoint.elapsed,
    network:copy(value.checkpoint.contactRadioV1),tickIndex:evidence.nextTick,
    paused:window.__contactRadioQaV1?.runtime?.game?.paused===true});
  };
 });
 await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
 const read=()=>page.evaluate(()=>{
  const state=window.__contactRadioQaV1?.read?.();
  return state?{...state,tickIndex:window.__contactRadioEvidenceV1.nextTick}:null;
 });
 const evidence=()=>page.evaluate(()=>window.__contactRadioEvidenceV1);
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
 let pausedPoint;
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
  await page.waitForFunction(()=>window.__contactRadioQaV1?.read?.()?.network.messages.some(m=>
   m.observation.observerId==="radio-A"&&m.recipient==="radio-D"&&m.acknowledgedAt!==null));
  const events=await page.evaluate(()=>window.__contactRadioQaV1.events);
  const queued=events.find(s=>s.network.messages.some(m=>m.receivedAt===null));
  const delivered=events.find(s=>s.network.messages.some(m=>m.receivedAt!==null));
  assert(queued,"native callback observed a genuine in-flight report");
  assert(delivered);
  const first=queued.network.messages[0],received=delivered.network.messages.find(m=>m.id===first.id);
  assert(received.receivedAt+1e-6>=first.sentAt+.8);
  assert.deepEqual(received.observation,first.observation);
  const state=await read();
  assert.equal(first.origin,"radio-A","the fixture's original observer really emitted its packet");
  for(const message of state.network.messages){
   checkProvenance(message,state.network.messages);
   if(message.receivedAt!==null)assert(message.receivedAt+epsilon>=message.sentAt+.8);
   if(message.acknowledgedAt!==null){
    assert.notEqual(message.receivedAt,null);
    assert(message.acknowledgedAt+epsilon>=message.receivedAt+.4);
   }
  }
  assert(state.brains["radio-B"]?.lastKnownTarget,"the real receiver uses the report");
  const remote=state.network.messages.filter(m=>m.observation.id===first.observation.id&&m.recipient==="radio-D");
  assert.equal(remote.length,1,"only one branch reaches the remote receiver");
  assert.equal(remote[0].origin,"radio-C");
  assert.equal(remote[0].relayHops,1);
  assert.deepEqual(remote[0].observation,first.observation);
  const proof=await evidence();
  const handoff=proof.ticks.find(t=>t.deliveries.some(m=>m.id===remote[0].id));
  assert(handoff&&!availableLink(handoff.actors,"radio-A","radio-D"),"out of reach of the original witness");
  assert(availableLink(handoff.actors,"radio-C","radio-D"));
  assert(state.brains["radio-D"]?.lastKnownTarget,"remote receiver reacts after the relay");
  await page.getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();
  const paused=await read();assert(paused.paused);
  await capture("radio-received-native-host");
  await resumePausedHunt();
  await page.locator("canvas").first().focus();
  await page.keyboard.down("ArrowLeft");await page.waitForTimeout(350);await page.keyboard.up("ArrowLeft");
  const moved=await read();
  assert(moved.player.x<paused.player.x,"actual keyboard input moves the native hunter");
  checkPacketProgress(state,moved,await evidence(),"live keyboard interval");
 });
 await scenario("native pause freezes the same radio clock",async()=>{
  await page.getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();
  const before=await read();assert(before.paused);
  const points=(await evidence()).points.filter(point=>point.paused&&point.elapsed===before.elapsed);
  pausedPoint=points.at(-1);
  assert(pausedPoint,"the real pause control emitted a native serialized checkpoint");
  assert.deepEqual(pausedPoint.network,before.network);
  await page.waitForTimeout(500);
  const after=await read();assert.equal(after.elapsed,before.elapsed);
  assert.deepEqual(after.network,before.network);
  assert.deepEqual(after.brains,before.brains,"pause cannot replay a search");
  assert.equal(after.tickIndex,before.tickIndex,"no transport or delivery runs during pause");
 });
 await scenario("native checkpoint remount keeps receipts and does not replay a delivery",async()=>{
  const before=await read();assert(before.paused);
  // Leave through the real modal control before using a fixture control that
  // correctly remains outside the production dialog while it is open.
  await resumePausedHunt();
  await page.getByRole("button",{name:"Recharger le point natif",exact:true}).click();
  await page.waitForFunction(()=>window.__contactRadioQaV1.mounts===2&&window.__contactRadioQaV1.read()?.paused===true);
  const stored=await page.evaluate(()=>{
   const value=JSON.parse(localStorage.getItem("qa-contact-radio-v1"));
   return {checksum:value.checksum,elapsed:value.checkpoint.elapsed,network:value.checkpoint.contactRadioV1};
  });
  const audit=await evidence();
  const captured=audit.points.find(point=>point.checksum===stored.checksum&&point.elapsed===stored.elapsed);
  assert(captured,"the fixture remount used the real native serialized point");
  assert.deepEqual(captured.network,stored.network);
  checkPacketProgress(pausedPoint,captured,audit,"pause point to active native capture");
  const resumed=await read();
  assert.equal(resumed.elapsed,captured.elapsed);
  assert.deepEqual(resumed.network,captured.network,"all captured packets, including pending ones, restore exactly");
  const old=await page.evaluate(()=>window.__contactRadioQaV1.old());
  assert.equal(old.alive,false,"the old React lifecycle was cleaned up");
  await resumePausedHunt();
  await page.waitForTimeout(500);
  const running=await read();assert(running.elapsed>resumed.elapsed);
  checkPacketProgress(captured,running,await evidence(),"native remount and live resume");
  await capture("radio-native-checkpoint-resumed");
 });
 checkedTransport(await evidence(),(await read()).tickIndex);
 native.assertSuccessful();
 assert.deepEqual(errors,[],"no browser runtime errors");
}finally{
 const resources=native.evidence();
 const status=results.length===3&&results.every(result=>result.status==="PASS")&&errors.length===0&&
  resources.assets.length>0&&resources.serverErrors.length===0&&resources.httpErrors.length===0?"PASS":"FAIL";
 const report={status,scope:"Mounted real HuntCanvas with declared four stationary human posts and an actual relay, flat fixture terrain and zero damage. Keyboard movement, simulation clock, decision/reception and native checkpoint codecs are production. No full campaign, artwork, real devices or frame-time performance qualification.",
  sourceHead,runtimeSourceSha256:runtimeHash,results,errors,captures,resources,receiptChecks};
 await fs.writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
 await browser?.close();await new Promise(resolve=>server.close(resolve));await stop();
}
if(results.length!==3||results.some(r=>r.status!=="PASS")||errors.length)process.exitCode=1;
