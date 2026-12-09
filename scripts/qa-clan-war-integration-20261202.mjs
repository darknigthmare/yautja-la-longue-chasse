/** Native clan-war integration browser proof. Production UI/reducers/storage;
 * explicit non-terminal assault checkpoints and a browser-controlled clock.
 * Component-host evidence only: no GameClient, remote server, PvP or art certification. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url));
const out=path.resolve(root,process.env.CLAN_WAR_INTEGRATION_OUTPUT||"outputs/qa-clan-war-integration-20261202");
const git=args=>execFileSync("git",args,{cwd:root,encoding:"utf8",maxBuffer:12*1024*1024}).trim();
const sourceCommit=git(["rev-parse","HEAD"]);
if(process.env.CLAN_WAR_SOURCE_COMMIT)assert.equal(sourceCommit,process.env.CLAN_WAR_SOURCE_COMMIT);
const digest=value=>createHash("sha256").update(value).digest("hex");
const key="yautja.clan-war.v115.operations.fenced.v2";
const lockName=key+".write",sentinel="qa.clan-war.integration.unrelated-campaign";
const checks=[],captures=[],errors=[],httpErrors=[],served=new Map();
const report={schema:"yautja.clan-war-integration-browser.v1",sourceCommit,sourceAppTree:git(["rev-parse","HEAD:app"]),
 status:"RUNNING",scope:"Production OperationsV115 components, native W3 images, real reducers, localStorage/IDB fencing and two cooperating Chromium tabs. Explicit component host, no full GameClient or remote multiplayer.",
 fixtures:{assault:"Two explicitly prepared non-terminal checkpoints: occupied arrival before its scheduled wave, and two native formations in contact near the bastion. Exact source HP and native serializer; no MissionResult injected.",
 clock:"Playwright browser clock controls Date and actual browser timers. No reducer, archive writer or Web Lock API is replaced. Pauses allow deterministic single-order commit counts and exact Outer Ops boundaries.",
 gallery:"Production image components in a separate declared gallery. Gallery coverage is not a claim that all units or structures were used in combat."},
 humanArtReview:"not-recorded",canonicalOneToOne:"not-certified",remoteMultiplayerTested:false,
 checks,captures,errors,httpErrors,servedNativeAssets:[]};
const pass=(name,detail={})=>{checks.push({name,status:"PASS",detail});console.log("[CLAN INTEGRATION PASS] "+name);};
const domain=await build({stdin:{contents:[
 "export * from './app/game/systems/clanWarOperationsV115';",
 "export * from './app/game/systems/clanWarBibleV6';",
 "export * from './app/game/systems/clanWarOpenBacklogV140';",
].join("\n"),resolveDir:root},bundle:true,platform:"node",format:"esm",write:false,logLevel:"silent"});
const api=await import("data:text/javascript;base64,"+Buffer.from(domain.outputFiles[0].contents).toString("base64"));
const rules=api.DEFAULT_WAR_RULES_V6,origin=api.createWarOperationsV115(rules);
const target="W3-K02",fourTeams=origin.teams.slice(0,4).map(team=>team.id),outerTeams=[origin.teams[0].id];
assert.equal(api.warMissionEligibleV115(origin,rules,target,fourTeams),null);
assert.equal(api.warMissionEligibleV115(origin,rules,target,outerTeams),null);
function accepted(update){assert.equal(update.accepted,true,update.message);return update.state;}
function roundtrip(value){const restored=api.readWarOperationsV115(JSON.stringify(value),rules);assert(restored,"Native archive reader rejected checkpoint");return restored;}
function assaultCheckpoint(kind){
 const team=origin.teams[0].id;
 const site=rules.territories.find(item=>item.id!==origin.baseId&&item.garrisonPc>0&&api.warMissionEligibleV115(origin,rules,item.id,[team])===null);
 assert(site);
 let world=accepted(api.beginWarOperationV115(origin,"assault",site.id,[team],rules,1000));
 world=accepted(api.stepAssaultV115(world,rules));
 const unit=rules.units.find(item=>item.id===world.teams.find(item=>item.id===team).unitId);
 const life=Math.max(6,Math.min(45,Math.round(unit.defense/2)+unit.fullMembers*2));
 if(kind==="arrival"){
  const first=api.planWarAssaultWavesV140(site.id,rules)[0];assert(first);
  world={...world,active:{...world.active,tick:first.turn-1,assault:{...world.active.assault,
   actors:[{id:"arrival-guard",teamId:null,side:"rival",unitId:unit.id,x:95,hp:life}]}}};
  return {state:roundtrip(world),firstWave:first};
 }
 world=accepted(api.deployAssaultUnitV115(world,team,rules));
 world={...world,active:{...world.active,assault:{...world.active.assault,actors:[
  {...world.active.assault.actors.find(actor=>actor.teamId===team),x:94},
  {id:"contact-rival",teamId:null,side:"rival",unitId:unit.id,x:95,hp:life},
 ]}}};
 return {state:roundtrip(world)};
}
const seeds={arrival:assaultCheckpoint("arrival"),contact:assaultCheckpoint("contact")};
const field=JSON.parse(await fs.readFile(path.join(root,"app/game/data/clanWarFieldArt.json"),"utf8"));
const units=JSON.parse(await fs.readFile(path.join(root,"app/game/data/clanWarUnitSprites.json"),"utf8"));
assert.equal(field.entries.filter(item=>item.kind==="props").length,12);
assert.equal(field.entries.filter(item=>item.kind==="structures").length,18);
assert.equal(units.entries.length,60);assert.equal(new Set(units.entries.map(item=>item.unitId)).size,30);
const sourceAssets=new Map();
for(const item of [...field.entries,...units.entries]){
 const file="public"+item.src,bytes=await fs.readFile(path.join(root,file));
 assert.equal(digest(bytes),item.sha256,file);
 const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 assert.equal(blob,git(["rev-parse","HEAD:"+file]),file);
 const previous=sourceAssets.get(item.src);if(previous)assert.equal(previous.sha256,item.sha256);
 sourceAssets.set(item.src,{path:file,bytes:bytes.length,sha256:item.sha256,gitBlob:blob});
}
report.nativeInputFiles=[...sourceAssets.values()];
const fixture=[
 'import React from "react";',
 'import {createRoot} from "react-dom/client";',
 'import ClanWarOperationsV115 from "./app/game/ClanWarOperationsV115";',
 'import ClanWarFieldSprite,{FIELD_SPRITE_IDS} from "./app/game/ClanWarFieldSprite";',
 'import ClanWarStructureSprite from "./app/game/ClanWarStructureSprite";',
 'import ClanWarUnitSprite from "./app/game/ClanWarUnitSprite";',
 'import {CLAN_WAR_FIELD_ART} from "./app/game/systems/clanWarFieldArt";',
 'import {CLAN_WAR_UNIT_SPRITES} from "./app/game/systems/clanWarUnitSprites";',
 'import {DEFAULT_WAR_RULES_V6} from "./app/game/systems/clanWarBibleV6";',
 'const gallery=new URL(location.href).searchParams.has("gallery");',
 'function Gallery(){return <main data-testid="native-war-gallery"><h1>Galerie technique des composants natifs</h1><p>Cette galerie vérifie les composants et leurs cellules. Elle ne simule pas trente unités combattantes.</p>',
 '<section data-native-gallery="props"><h2>12 objets et états</h2><div className="native-grid">{FIELD_SPRITE_IDS.map(id=><figure key={id}><ClanWarFieldSprite id={id} label={id} size={80}/><figcaption>{id}</figcaption></figure>)}</div></section>',
 '<section data-native-gallery="structures"><h2>18 cellules de structure</h2><div className="native-grid">{CLAN_WAR_FIELD_ART.filter(item=>item.kind==="structures").map(item=><figure key={item.id}><ClanWarStructureSprite id={item.id} label={item.label} sourceLabel={item.label} size={112}/><figcaption>{item.id} · {item.label}</figcaption></figure>)}</div></section>',
 '<section data-native-gallery="units"><h2>30 unités, deux orientations dessinées</h2><div className="unit-grid">{Array.from(new Set(CLAN_WAR_UNIT_SPRITES.entries.map(item=>item.unitId))).map(id=><figure key={id}><div className="pair">{(["right","left"]).map(facing=><ClanWarUnitSprite key={facing} unitId={id} facing={facing} bodyHeight={96}/>)}</div><figcaption>{id} · {CLAN_WAR_UNIT_SPRITES.entries.find(item=>item.unitId===id)?.label}</figcaption></figure>)}</div></section></main>;}',
 'createRoot(document.getElementById("root")).render(gallery?<Gallery/>:<main data-testid="native-war-host"><h1>Composant de guerre et archive dédiée</h1><ClanWarOperationsV115 rules={DEFAULT_WAR_RULES_V6} active={!new URL(location.href).searchParams.has("inactive")} persist/></main>);',
].join("\n");
const bundled=await build({external:['/game/*'],stdin:{contents:fixture,resolveDir:root,loader:"tsx"},bundle:true,platform:"browser",format:"iife",jsx:"automatic",write:false,outfile:"integration.js",logLevel:"warning"});
const js=bundled.outputFiles.find(item=>item.path.endsWith(".js"))?.contents;
const css=bundled.outputFiles.find(item=>item.path.endsWith(".css"))?.contents;
assert(js&&css);
report.bundle={jsSha256:digest(js),cssSha256:digest(css),fixtureSha256:digest(fixture)};
const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Intégration native · guerre des clans</title><link rel="stylesheet" href="/integration.css"><style>*{box-sizing:border-box}body{margin:0;background:#0c1814;color:#edf1df;font:15px system-ui}main{max-width:1280px;margin:auto}h1{font-size:15px;padding:12px}figure{margin:0;padding:10px;border:1px solid #455846;background:#172b20}figcaption{overflow-wrap:anywhere;font-size:12px;margin-top:8px}.native-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;padding:8px}.unit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;padding:8px}.pair{display:flex;gap:12px;align-items:flex-end;justify-content:center;min-height:110px}</style></head><body><div id="root"></div><script src="/integration.js"></script></body></html>';
const publicRoot=path.join(root,"public");
const mime=file=>/\.png$/i.test(file)?"image/png":/\.webp$/i.test(file)?"image/webp":/\.svg$/i.test(file)?"image/svg+xml":/\.json$/i.test(file)?"application/json":/\.jpe?g$/i.test(file)?"image/jpeg":/\.wav$/i.test(file)?"audio/wav":/\.ogg$/i.test(file)?"audio/ogg":/\.mp3$/i.test(file)?"audio/mpeg":"application/octet-stream";
const server=createServer(async(request,response)=>{
 let pathname;
 try{pathname=new URL(request.url??"/","http://localhost").pathname;}catch{response.writeHead(400);response.end();return;}
 if(pathname==="/"){response.writeHead(200,{"content-type":"text/html;charset=utf-8"});response.end(html);return;}
 if(pathname==="/integration.js"){response.writeHead(200,{"content-type":"text/javascript"});response.end(js);return;}
 if(pathname==="/integration.css"){response.writeHead(200,{"content-type":"text/css"});response.end(css);return;}
 if(pathname==="/favicon.ico"){response.writeHead(204);response.end();return;}
 try{
  const decoded=decodeURIComponent(pathname),parts=decoded.slice(1).split("/");
  assert(parts.every(part=>part&&part!=="."&&part!==".."&&!/[\\\0\r\n]/.test(part)));
  assert(["game","audio"].includes(parts[0]));
  const file=path.resolve(publicRoot,...parts);assert(file.startsWith(publicRoot+path.sep));
  const [bytes,real,info]=await Promise.all([fs.readFile(file),fs.realpath(file),fs.lstat(file)]);
  assert.equal(real,file);assert(info.isFile()&&!info.isSymbolicLink());
  const fingerprint={path:"public"+decoded,bytes:bytes.length,sha256:digest(bytes)};
  const pin=sourceAssets.get(decoded);if(pin)assert.equal(fingerprint.sha256,pin.sha256);
  served.set(decoded,fingerprint);response.writeHead(200,{"content-type":mime(file)});response.end(bytes);
 }catch(error){httpErrors.push({path:pathname,status:404,message:error.message});response.writeHead(404);response.end("Committed public input missing");}
});
let browser,online=false;
const op=page=>page.getByTestId("clan-operations-v115");
const raw=page=>page.evaluate(key=>localStorage.getItem(key),key);
const read=async page=>{const value=JSON.parse(await raw(page));assert(value);return roundtrip(value);};
async function tick(page,milliseconds){await page.clock.runFor(milliseconds);await page.waitForTimeout(10);}
async function freeze(page){const now=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(now+20));}
async function capture(page,name,locator=op(page)){
 await locator.scrollIntoViewIfNeeded();
 const file=name+".png",bytes=await locator.screenshot({path:path.join(out,file),animations:"disabled",timeout:30000});
 captures.push({path:file,sha256:digest(bytes),status:"CAPTURED_UNREVIEWED_ART",viewport:page.viewportSize()});
}
async function flush(journal,url){await journal.cdp.send("DOMStorage.getDOMStorageItems",{storageId:{securityOrigin:url,isLocalStorage:true}});return journal.states;}
async function fresh(viewport,url,scenario,seed){
 const context=await browser.newContext({locale:"fr-FR",viewport:{width:viewport.width,height:viewport.height},...(viewport.touch?{isMobile:true,hasTouch:true}:{})});
 await context.addInitScript(({key,sentinel,seed})=>{
  if(!localStorage.getItem("qa.clan-war.seeded")){
   localStorage.setItem(sentinel,"campaign-byte-sentinel");
   if(seed)localStorage.setItem(key,JSON.stringify(seed));
   localStorage.setItem("qa.clan-war.seeded","yes");
  }
 },{key,sentinel,seed:seed??null});
 const page=await context.newPage();page.setDefaultTimeout(20000);
 await page.clock.install({time:new Date("2026-12-02T15:00:00.000Z")});
 page.on("pageerror",error=>errors.push({scenario,viewport:viewport.name,message:error.message}));
 page.on("response",response=>{if(new URL(response.url()).origin===url&&response.status()>=400)httpErrors.push({scenario,viewport:viewport.name,url:response.url(),status:response.status()});});
 const cdp=await context.newCDPSession(page),states=[];
 const record=event=>{if(event.storageId.isLocalStorage&&event.key===key&&event.newValue)states.push(JSON.parse(event.newValue));};
 cdp.on("DOMStorage.domStorageItemAdded",record);cdp.on("DOMStorage.domStorageItemUpdated",record);await cdp.send("DOMStorage.enable");
 await page.goto(url+"/",{waitUntil:"domcontentloaded"});
 await op(page).locator('[data-war-command="briefing"]').waitFor();await freeze(page);
 return {context,page,journal:{cdp,states}};
}
async function closeCase(context,page){
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),sentinel),"campaign-byte-sentinel");
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,"Component host overflows viewport");
 await context.close();
}
async function launch(page,mode,teamCount=1,preflight){
 await op(page).locator('[data-war-mode-card="'+mode+'"]').click();
 const dialog=page.getByRole("dialog",{name:"Préparer un mandat",exact:true});await dialog.waitFor();
 await dialog.locator('[data-war-briefing-step-button="target"]').click();
 await dialog.getByRole("combobox",{name:"Territoire de la Bible V6",exact:true}).selectOption(target);
 await dialog.locator('[data-war-briefing-step-button="teams"]').click();
 const choices=dialog.locator('input[type="checkbox"]');
 for(const choice of await choices.all())await choice.uncheck();
 for(let index=0;index<teamCount;index++)await choices.nth(index).check();
 if(preflight)await preflight(dialog);
 const button=dialog.getByRole("button",{name:/^Lancer :/});assert.equal(await button.isEnabled(),true);
 await button.click();await dialog.waitFor({state:"hidden"});
 await page.waitForFunction(({key,mode})=>{try{const value=JSON.parse(localStorage.getItem(key));return mode==="outer"?value.outer.length===1:value.active?.mode===mode;}catch{return false;}},{key,mode});
 return read(page);
}
async function galleryCase(viewport,url){
 const {context,page}=await fresh(viewport,url,"gallery");
 await page.clock.resume();await page.goto(url+"/?gallery=1",{waitUntil:"domcontentloaded"});
 const gallery=page.getByTestId("native-war-gallery");await gallery.waitFor();
 assert.equal(await gallery.locator("[data-field-prop]").count(),12);
 assert.equal(await gallery.locator("[data-war-structure-art]").count(),18);
 assert.equal(await gallery.locator("[data-clan-war-unit]").count(),60);
 const decoded=await page.evaluate(async()=>{
  const images=[...document.querySelectorAll("svg image")],urls=[...new Set(images.map(image=>image.getAttribute("href")))];
  const result=[];
  for(const src of urls){const image=new Image();image.src=src;await image.decode();if(image.naturalWidth<=0||image.naturalHeight<=0)throw new Error("Empty native image "+src);result.push({src,width:image.naturalWidth,height:image.naturalHeight});}
  return result;
 });
 assert.equal(decoded.length,sourceAssets.size);
 for(const item of decoded)assert(sourceAssets.has(item.src));
 for(const section of ["props","structures","units"])await capture(page,viewport.name+"-gallery-"+section,gallery.locator('[data-native-gallery="'+section+'"]'));
 pass(viewport.name+": production components decode 12 props, 18 structure cells and 60 authored unit views",{uniqueNativeFiles:decoded.length,galleryOnly:true});
 await closeCase(context,page);
}
async function combatModalPause(page,mode){
 const before=await read(page);
 assert.equal(before.active.mode,mode);
 await op(page).locator('[data-war-command="medical"]').click();
 const modal=page.locator('dialog[data-command-overlay][open]');await modal.waitFor();
 const paused=await raw(page);await tick(page,2100);
 assert.equal(await raw(page),paused,"A management modal must freeze the real combat without an archive write or catch-up tick");
 await page.keyboard.press("Escape");await modal.waitFor({state:"hidden"});
 const after=await read(page);
 assert.equal(after.active.id,before.active.id);assert.equal(after.active.tick,before.active.tick);
 assert.equal(after.rav,before.rav);assert.equal(after.serial,before.serial);
 pass(mode+": a real management modal freezes the same field and Escape restores command without spending or ticking",{missionId:before.active.id,tick:before.active.tick,pausedMs:2100});
}
async function rtsCase(viewport,url){
 const {context,page,journal}=await fresh(viewport,url,"rts-group-lock");
 const started=await launch(page,"rts",4);assert.deepEqual(started.active.teamIds,fourTeams);assert.equal(started.active.rts.realtime,true);
 await combatModalPause(page,"rts");
 const group=page.getByTestId("war-rts-group-orders");await group.waitFor();
 const boxes=group.getByRole("checkbox"),column=group.getByRole("spinbutton",{name:"Colonne de rassemblement"}),row=group.getByRole("spinbutton",{name:"Ligne de rassemblement"});
 assert.equal(await boxes.count(),4);
 await column.fill("0.5");assert.equal(await group.getByRole("button",{name:"Confirmer le rassemblement"}).isDisabled(),true);
 assert.deepEqual(await read(page),started);await column.fill("4");await row.fill("2");
 for(const count of [2,3,4]){
  for(let index=0;index<4;index++)await boxes.nth(index).setChecked(index<count);
  const before=await read(page);await flush(journal,url);const writes=journal.states.length;
  await group.getByRole("button",{name:"Confirmer le rassemblement"}).click();
  await page.waitForFunction(({key,count})=>Object.keys(JSON.parse(localStorage.getItem(key)).active.rts.orders).length>=count,{key,count});
  const after=await read(page);await flush(journal,url);
  assert.equal(journal.states.length-writes,1,"A group confirmation must commit once");
  assert.equal(after.clock,before.clock);assert.equal(after.active.tick,before.active.tick);assert.equal(after.rav,before.rav);
  const orders=after.active.rts.orders,ids=after.active.teamIds.slice(0,count);
  assert.equal(new Set(ids.map(id=>orders[id].x+","+orders[id].y)).size,count);
  pass(viewport.name+": "+count+" RTS formations receive distinct orders in one durable commit",{clock:after.clock,rav:after.rav});
 }
 const beforeLock=await raw(page),lockHolder=await context.newPage();
 await lockHolder.goto(url+"/?inactive=1",{waitUntil:"domcontentloaded"});await lockHolder.getByTestId("native-war-host").waitFor();
 // The inactive host deliberately does not hydrate OperationsV115. The origin
 // is fully loaded and its actual Web Locks API is the only holder needed.
 await lockHolder.evaluate(name=>new Promise(resolve=>{
  void navigator.locks.request(name,async()=>{let release;const held=new Promise(done=>{release=done;});window.__releaseClanWarLock=release;resolve(true);await held;});
 }),lockName);
 await tick(page,1400);assert.equal(await raw(page),beforeLock,"A contended real Web Lock must prevent native RTS ticks");
 await capture(page,viewport.name+"-rts-real-lock");
 await lockHolder.evaluate(()=>window.__releaseClanWarLock());await lockHolder.close();
 const beforeResume=await read(page);await tick(page,700);
 await page.waitForFunction(({key,tick})=>JSON.parse(localStorage.getItem(key)).active.tick>tick,{key,tick:beforeResume.active.tick});
 const moved=await read(page);assert.equal(moved.rav,beforeResume.rav);assert.equal(moved.serial,beforeResume.serial);
 assert.equal(moved.active.id,beforeResume.active.id);
 const own=moved.active.rts.actors.filter(actor=>actor.side==="ally"&&actor.hp>0);
 assert.equal(new Set(own.map(actor=>actor.x+","+actor.y)).size,own.length);
 for(const old of beforeResume.active.rts.actors.filter(actor=>actor.side==="ally")){
  const actor=own.find(item=>item.teamId===old.teamId);assert(actor);assert(Math.abs(actor.x-old.x)+Math.abs(actor.y-old.y)<=1);
 }
 pass(viewport.name+": another real tab blocks the native tick and the same mission resumes without a second debit");
 await group.getByRole("combobox",{name:"Ordre",exact:true}).selectOption("hold");
 const beforeHold=await read(page);await group.getByRole("button",{name:"Ordonner la défense du groupe"}).click();
 await page.waitForFunction(key=>Object.values(JSON.parse(localStorage.getItem(key)).active.rts.orders).every(item=>item.kind==="hold"),key);
 const held=await read(page);assert.equal(held.active.tick,beforeHold.active.tick);
 for(const actor of held.active.rts.actors.filter(actor=>actor.side==="ally"))assert.deepEqual(held.active.rts.orders[actor.teamId],{x:actor.x,y:actor.y,kind:"hold"});
 await capture(page,viewport.name+"-rts-native-group");
 await page.clock.resume();await page.reload({waitUntil:"domcontentloaded"});await group.waitFor();await freeze(page);
 const resumed=await read(page);assert.equal(resumed.active.id,held.active.id);assert.equal(resumed.rav,held.rav);assert.equal(resumed.serial,held.serial);
 assert.deepEqual(resumed.active.rts.orders,held.active.rts.orders);
 pass(viewport.name+": committed group defence survives an actual page reload",{missionId:held.active.id});
 await closeCase(context,page);
}
async function outerCase(viewport,url,orderFirst="halt"){
 const {context,page}=await fresh(viewport,url,"outer-"+orderFirst);
 const started=await launch(page,"outer",1,async dialog=>{
  const before=await raw(page),preflight=dialog.locator("[data-war-outer-briefing]");await preflight.waitFor();
  for(const focus of ["recon","escort","intercept","recon"]){
   await preflight.locator('[data-war-outer-focus="'+focus+'"]').click();
   assert.equal(await preflight.locator('[data-war-outer-focus="'+focus+'"]').getAttribute("aria-pressed"),"true");
   assert.equal(await raw(page),before,"Comparing a preflight focus cannot write an archive");
  }
  for(const label of ["Effectifs aptes","Préparation relative","Entretien au départ","Durée prévue"])await preflight.getByText(label,{exact:false}).first().waitFor();
  await capture(page,viewport.name+"-outer-preflight-"+orderFirst,dialog);
 });
 assert.equal(started.rav,origin.rav-1);assert.equal(started.outer[0].dueAt-started.outer[0].startedAt,40000);
 pass(viewport.name+": three Outer Ops preflight focuses are read-only and the selected source team costs one RAV",{first:orderFirst});
 await tick(page,1000);
 await op(page).locator('[data-war-command="outer"]').click();
 const outerDialog=page.getByRole("dialog",{name:"Transmissions des détachements",exact:true});await outerDialog.waitFor();
 const dossier=()=>page.locator('[data-war-outer-active-dossier="'+started.outer[0].id+'"]');await dossier().waitFor();
 const halt=()=>dossier().getByRole("button",{name:/^Halte de reconnaissance/});
 const detour=()=>dossier().getByRole("button",{name:/^Contourner · \+10 secondes/});
 await halt().waitFor();await detour().waitFor();
 const action=async kind=>{
  const before=await read(page);
  if(kind==="halt")await halt().click();else await detour().click();
  await page.waitForFunction(({key,due})=>JSON.parse(localStorage.getItem(key)).outer[0]?.dueAt>due,{key,due:before.outer[0].dueAt});
  // These labels are rendered from committed world state, after the IDB fence
  // is confirmed; the localStorage mirror alone is an earlier write phase.
  // Date.now at the click can lead the UI's sampled clock. Advance one
  // sampling interval inside the physical pause before waiting for its DOM.
  // The exact endsAt-1/endsAt boundaries below remain unchanged.
  await tick(page,1000);
  await dossier().locator("[data-war-outer-physical-pause]").waitFor();
  const after=await read(page);assert.equal(after.outer[0].dueAt-before.outer[0].dueAt,kind==="halt"?15000:10000);
  assert.equal(after.rav,before.rav);return after;
 };
 const completePhysicalPause=async(state,kind,nextControl)=>{
  const order=state.outer[0],receipt=kind==="halt"?order.reconHalt:order.routeIncident;
  assert(receipt&&Number.isSafeInteger(receipt.orderedAt));
  const duration=kind==="halt"?15000:10000,endsAt=receipt.orderedAt+duration;
  const absentControl=kind==="halt"?detour:halt;
  await tick(page,1000);
  await dossier().locator("[data-war-outer-physical-pause]").waitFor();
  assert.equal(await absentControl().count(),0,"No second maneuver during the actual physical pause");
  const progress=dossier().locator("[data-war-outer-progress]");
  const stoppedProgress=await progress.textContent();
  const now=await page.evaluate(()=>Date.now());assert(endsAt-now>1);
  await tick(page,endsAt-now-1);
  assert.equal(await page.evaluate(()=>Date.now()),endsAt-1);
  assert.equal(await absentControl().count(),0,"No second maneuver one millisecond before the exact physical boundary");
  assert.equal(await progress.textContent(),stoppedProgress,"The displayed native passage cannot progress during the pause");
  await tick(page,1);assert.equal(await page.evaluate(()=>Date.now()),endsAt);
  // OperationsV115 samples Date.now every 1000ms. Its interval phase precedes
  // the click, so refresh one bounded UI cycle after reaching the exact end.
  await tick(page,1000);
  assert.equal(await dossier().locator("[data-war-outer-physical-pause]").count(),0);
  if(nextControl)await nextControl().waitFor();
  return {kind,orderedAt:receipt.orderedAt,endsAt,pausedThrough:endsAt-1,uiRefreshMs:1000,stoppedProgress};
 };
 const first=await action(orderFirst),secondKind=orderFirst==="halt"?"detour":"halt";
 const pauseAudits=[await completePhysicalPause(first,orderFirst,secondKind==="halt"?halt:detour)];
 const second=await action(secondKind);
 pauseAudits.push(await completePhysicalPause(second,secondKind,null));
 const planned=await read(page);assert.equal(planned.outer[0].dueAt-started.outer[0].dueAt,25000);
 assert.equal(planned.outer[0].id,first.outer[0].id);assert.equal(planned.rav,origin.rav-1);
 await capture(page,viewport.name+"-outer-two-orders-"+orderFirst,outerDialog);
 await page.clock.resume();await page.reload({waitUntil:"domcontentloaded"});await op(page).locator('[data-war-command="briefing"]').waitFor();await freeze(page);
 const restored=await read(page);assert.equal(restored.outer[0].id,planned.outer[0].id);assert.equal(restored.rav,planned.rav);
 const now=await page.evaluate(()=>Date.now()),remaining=restored.outer[0].dueAt-now;
 assert(remaining>1000);
 await tick(page,Math.max(1,remaining-1));assert.equal((await read(page)).reports.some(item=>item.id===planned.outer[0].id),false);
 await tick(page,1100);
 await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).reports.some(item=>item.id===id),{key,id:planned.outer[0].id});
 const finished=await read(page);assert.equal(finished.reports.filter(item=>item.id===planned.outer[0].id).length,1);assert.equal(finished.outer.length,0);
 const once=JSON.stringify(finished);
 await tick(page,2000);assert.equal(await raw(page),once);
 await op(page).locator('[data-war-command="reports"]').click();
 await capture(page,viewport.name+"-outer-native-report-"+orderFirst,page.getByRole("dialog",{name:"Comptes rendus",exact:true}));
 await page.clock.resume();await page.reload({waitUntil:"domcontentloaded"});await op(page).locator('[data-war-command="briefing"]').waitFor();await freeze(page);
 assert.equal((await read(page)).reports.filter(item=>item.id===planned.outer[0].id).length,1);
 pass(viewport.name+": Outer Ops "+orderFirst+" and second order survive reload; the genuine timed report is emitted once",{missionId:planned.outer[0].id,orderFirst,pauseAudits});
 await closeCase(context,page);
}
async function assaultCase(viewport,url,kind){
 const seed=seeds[kind],{context,page}=await fresh(viewport,url,"assault-"+kind,seed.state);
 const before=await read(page);assert.equal(before.active.mode,"assault");
 if(kind==="contact")await combatModalPause(page,"assault");
 await tick(page,700);
 await page.waitForFunction(({key,old})=>JSON.parse(localStorage.getItem(key)).active.tick>old,{key,old:before.active.tick});
 const after=await read(page);
 if(kind==="arrival"){
  assert.equal(after.active.assault.spawnedWaves.length,0);assert(after.active.assault.actors[0].x<95);
  await op(page).getByText(/Des renforts attendent une ouverture/).waitFor();
  await capture(page,viewport.name+"-assault-arrival-blocked");
  await page.clock.resume();await page.reload({waitUntil:"domcontentloaded"});await op(page).locator('[data-war-field-mode="assault"]').waitFor();await freeze(page);
  const reloaded=await read(page);assert.equal(reloaded.active.id,after.active.id);assert.equal(reloaded.rav,after.rav);
  await tick(page,700);
  await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).active.assault.spawnedWaves.some(wave=>wave.id===id),{key,id:seed.firstWave.id});
  const arrived=await read(page);assert.equal(arrived.active.assault.spawnedWaves.filter(wave=>wave.id===seed.firstWave.id).length,1);
  assert.deepEqual(arrived.active.assault.spawnedWaves[0],seed.firstWave);
  await tick(page,700);assert.equal((await read(page)).active.assault.spawnedWaves.filter(wave=>wave.id===seed.firstWave.id).length,1);
  await capture(page,viewport.name+"-assault-arrival-admitted");
  pass(viewport.name+": a real occupied arrival postpones its authored wave and admits it once after reload",{sourceTurn:seed.firstWave.turn,preparedCheckpoint:true});
 }else{
  assert(Number.isFinite(before.active.assault.ownBase)&&Number.isFinite(before.active.assault.rivalBase));
  assert.equal(after.active.assault.ownBase,before.active.assault.ownBase);
  assert.equal(after.active.assault.rivalBase,before.active.assault.rivalBase);
  for(const actor of before.active.assault.actors){const current=after.active.assault.actors.find(item=>item.id===actor.id);assert(current);assert(current.hp<actor.hp);}
  await capture(page,viewport.name+"-assault-formation-contact");
  pass(viewport.name+": actual contact reduces formation HP without a second strike on either bastion",{preparedCheckpoint:true});
 }
 assert.equal((await read(page)).rav,before.rav);
 await closeCase(context,page);
}
try{
 await fs.mkdir(out,{recursive:true});
 await fs.writeFile(path.join(out,"fixture-used.tsx.txt"),fixture);
 await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});online=true;
 const url="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({...(process.env.AUDIT_CHROME_EXECUTABLE?{executablePath:process.env.AUDIT_CHROME_EXECUTABLE}:{channel:process.env.AUDIT_CHROME_CHANNEL||"chrome"}),headless:true,args:["--no-sandbox"]});
 report.browserVersion=browser.version();
 for(const viewport of [{name:"desktop",width:1280,height:900},{name:"touch-390",width:390,height:844,touch:true},{name:"touch-320",width:320,height:740,touch:true}]){
  await galleryCase(viewport,url);
  await rtsCase(viewport,url);
  await outerCase(viewport,url,"halt");
  await outerCase(viewport,url,"detour");
  await assaultCase(viewport,url,"arrival");
  await assaultCase(viewport,url,"contact");
 }
 assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
 for(const [src,pin]of sourceAssets){assert.equal(served.get(src)?.sha256,pin.sha256,"Expected original source was not served: "+src);assert.equal(digest(await fs.readFile(path.join(root,pin.path))),pin.sha256);}
 assert.equal(git(["rev-parse","HEAD"]),sourceCommit);assert.equal(git(["diff","--name-only","--","app","public"]), "","Production source or image bytes changed during browser proof");
 report.status="PASS";
}catch(error){report.status="FAIL";report.failure={message:error.message,stack:error.stack};throw error;}
finally{
 report.servedNativeAssets=[...served.values()];
 report.finishedAt=new Date().toISOString();
 await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
 await fs.copyFile(fileURLToPath(import.meta.url),path.join(out,"recipe-used.mjs"));
 console.log(JSON.stringify({status:report.status,checks:checks.length,captures:captures.length,httpErrors:httpErrors.length,out}));
 await browser?.close();if(online){server.closeAllConnections();await new Promise(ok=>server.close(ok));}
}
