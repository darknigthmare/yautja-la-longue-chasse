/** Actual production Next/GameClient command-console and native-raid proof.
 * Three isolated browser contexts use the same exact historical profile fixture
 * and real Continue/council route. No clock, reducer, callback, physics, gamepad
 * or terminal outcome is injected. Touch emulation is declared, not a device test. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {execFileSync,spawn} from "node:child_process";
import {createServer} from "node:net";
import {setTimeout as delay} from "node:timers/promises";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url));
const out=path.resolve(root,process.env.WAR_COMMAND_OUTPUT||"outputs/qa-clan-war-command-20261202");
const recipe=JSON.parse(await fs.readFile(path.join(root,"production/CLAN_WAR_HERO_GAMECLIENT_20261202.fixture.json"),"utf8"));
const consoleArt=JSON.parse(await fs.readFile(path.join(root,"app/game/data/clanWarConsoleArt.json"),"utf8"));
const sha=raw=>createHash("sha256").update(raw).digest("hex");
const key="yautja.clan-war.v115.operations.fenced.v2";
const campaignKey="yautja-long-hunt.save";
const sourcePaths=[
 "app/game/GameClient.tsx","app/game/CampaignMainMenu.tsx","app/game/ClanWarPanelV85.tsx","app/game/ClanWarBibleV6Panel.tsx",
 "app/game/ClanWarOperationsV115.tsx","app/game/ClanWarHeroActionV116.tsx",
 "app/game/systems/clanWarHeroActionV116.ts","app/game/systems/clanWarHeroContractV116.ts",
 "app/game/HuntCanvas.tsx","app/game/useMenuGamepad.ts",
 "app/game/ClanWarPanelV85.module.css","app/game/ClanWarOperationsV115.module.css",
 "app/game/ClanWarCommandOverlay.tsx","app/game/ClanWarCommandOverlay.module.css",
 "app/game/ClanWarHeroActionV116.module.css","app/game/ClanWarConsoleArt.tsx",
 "app/game/ClanWarConsoleArt.module.css","app/game/data/clanWarConsoleArt.json",
 "app/game/systems/clanWarConsoleArt.ts",
];
const source=async()=>Object.fromEntries(await Promise.all(sourcePaths.map(async name=>[name,sha(await fs.readFile(path.join(root,name)))])));
await fs.mkdir(out,{recursive:true});
let fixtureRaw;
try{fixtureRaw=await fs.readFile(path.join(root,recipe.sourcePath),"utf8");}
catch{fixtureRaw=execFileSync("git",["show",recipe.sourceCommit+":"+recipe.sourcePath],{cwd:root,encoding:"utf8",maxBuffer:2*1024*1024});}
assert.equal(createHash("sha1").update("blob "+Buffer.byteLength(fixtureRaw)+"\0").update(fixtureRaw).digest("hex"),recipe.sourceBlob,"The declared historical profile must retain its exact Git bytes");
const save=JSON.parse(fixtureRaw);
assert.equal(save.clanShipDocking?.status,"aboard");
assert.equal(save.profile.rankId,"blooded");
const bible=JSON.parse(await fs.readFile(path.join(root,"app/game/clanWarBibleV6Source.json"),"utf8"));
const sourceUnit=bible.entries.find(entry=>entry.sheet==="Unités de guerre"&&entry.id===recipe.sourceUnitId);
const upkeep=Number(sourceUnit.fields.find(field=>field.column==="G").value);
const ravCap=Number(bible.entries.find(entry=>entry.sheet==="Paramètres de guerre"&&entry.fields.some(field=>field.column==="C"&&field.value==="rav_cap")).fields.find(field=>field.column==="D").value);
assert.equal(Number(sourceUnit.fields.find(field=>field.column==="D").value),1,"One real individual must inhabit the raid");
const gameClientSource=await fs.readFile(path.join(root,"app/game/GameClient.tsx"),"utf8");
assert.ok(gameClientSource.includes("useMenuGamepad(gameShellRef, menuGamepadEnabled&&!warHeroOwnsInput"),"Ownership DOM must reflect the actual disabled menu hook");
assert.ok(gameClientSource.includes("settingsOpen || warHeroOwnsInput) return"),"GameClient document back must yield to the native owner");
const report={
 schema:"yautja.clan-war.command-console-browser.20261202",status:"RUNNING",passed:false,checks:[],captures:[],
 sourceCommit:execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(),
 sourceAppTree:execFileSync("git",["rev-parse","HEAD:app"],{cwd:root,encoding:"utf8"}).trim(),
 scope:"Actual production Next GameClient, three declared desktop/touch browser contexts, command console navigation/dialog focus and native raid mandate/pause/durable exit. Exact historical campaign fixture; no full mission victory, physical device/controller, remote multiplayer or human/canonical approval.",
 originalHeroScope:recipe.scope,fixture:{...recipe,sha256:sha(fixtureRaw)},physicalGamepad:false,physicalTouchDevice:false,mobileContexts:[],mobileFailures:[],layoutSamples:[],servedNativeArt:[],
 humanArtValidated:false,canonCertified:false,errors:[],httpErrors:[],requestFailures:[],servedScripts:[],
 sourceBefore:await source(),buildIdBefore:(await fs.readFile(path.join(root,".next/BUILD_ID"),"utf8")).trim(),
};
const record=(name,detail={})=>{report.checks.push({name,passed:true,detail});console.log("[COMMAND CONSOLE PASS] "+name);};
const pendingScripts=[];
let child,closed,childExited=false,browser,context,page,origin=process.env.WAR_COMMAND_NEXT_URL??process.env.WAR_HERO_NEXT_URL??null,serverOutput="";
const readWar=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||"null"),key);
const readCampaign=()=>page.evaluate(k=>localStorage.getItem(k),campaignKey);
const semantic=raw=>{const parsed=JSON.parse(raw);delete parsed.updatedAt;return parsed;};
const shell=()=>page.locator('main.game-shell[data-game-screen]').first();
const warPanel=()=>page.locator('[data-clan-war-v85="free-profile"]');
const screenshot=async filename=>{
 const full=path.join(out,filename);await page.screenshot({path:full});
 report.captures.push({path:filename,sha256:sha(await fs.readFile(full)),viewport:page.viewportSize(),status:"CAPTURED_UNREVIEWED_ART"});
};
const nativeState=()=>page.locator(".hunt-screen").evaluate(element=>Object.fromEntries(
 ["elapsed","x","y","health"].map(name=>[name,element.getAttribute("data-hunt-native-"+name)])));
const settleFrames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function continueCampaign(){
 await page.locator("[data-campaign-menu]").waitFor({timeout:90000});
 const campaign=page.locator('[data-menu-section="campaign"]');
 if(await campaign.isVisible())await campaign.click();
 await page.locator('[data-menu-action="continue"]').click();
}
async function physicalCouncil(){
 await page.locator("[data-clan-interior]").waitFor({timeout:90000});
 await page.locator('[data-clan-ship-room-target="conseil"]').click();
 await page.waitForFunction(()=>{const e=document.querySelector("[data-clan-interior]");return e?.getAttribute("data-interior-room")==="conseil"&&e.getAttribute("data-interior-moving")==="false"&&!e.getAttribute("data-interior-target-room");},null,{timeout:90000});
 const service=page.locator('[data-interior-service="conseil"]');
 if(await service.getAttribute("data-interior-ready")!=="true"){
  await service.click();await page.waitForFunction(()=>document.querySelector('[data-interior-service="conseil"]')?.getAttribute("data-interior-ready")==="true",null,{timeout:45000});
 }
 await service.click();await page.locator("[data-clan-operations]").waitFor();
 await page.locator('[data-clan-operations-tab="post"]').click();
 await page.locator("[data-clan-general-war]").click();
 await warPanel().waitFor({timeout:90000});
}

function trackPage(tracked,viewportLabel){
 tracked.on("pageerror",error=>report.errors.push(viewportLabel+": "+error.message));
 tracked.on("requestfailed",request=>report.requestFailures.push({viewport:viewportLabel,url:request.url(),failure:request.failure()}));
 tracked.on("response",response=>{
  if(response.status()>=400)report.httpErrors.push({viewport:viewportLabel,url:response.url(),status:response.status()});
  if(response.request().resourceType()==="script"&&response.url().includes("/_next/static/")&&response.status()<400){
   pendingScripts.push((async()=>{
    const pathname=new URL(response.url()).pathname,bytes=await response.body();
    const built=await fs.readFile(path.join(root,".next",pathname.slice("/_next/".length)));
    report.servedScripts.push({viewport:viewportLabel,path:pathname,sha256:sha(bytes),builtSha256:sha(built),matches:sha(bytes)===sha(built)});
   })().catch(error=>report.errors.push("script-proof: "+error.message)));
  }
  const native=consoleArt.entries.find(entry=>entry.src===new URL(response.url()).pathname);
  if(native&&response.status()<400){
   pendingScripts.push((async()=>{
    const bytes=await response.body(),built=await fs.readFile(path.join(root,native.path));
    report.servedNativeArt.push({viewport:viewportLabel,id:native.id,path:native.src,bytes:bytes.length,sha256:sha(bytes),sourceSha256:native.sha256,builtSha256:sha(built),matches:sha(bytes)===native.sha256&&sha(bytes)===sha(built)});
   })().catch(error=>report.errors.push("native-art-proof: "+error.message)));
  }
 });
}
async function seedProfile(targetContext){
 await targetContext.addInitScript(({save,origin})=>{
  if(location.origin===origin&&!localStorage.getItem("__heroGameClientProfileSeeded")){
   localStorage.setItem("yautja-long-hunt.save",JSON.stringify(save));
   localStorage.setItem("__heroGameClientProfileSeeded","1");
  }
 },{save,origin});
}
async function assertLayout(label,dialog=null){
 const layout=await page.evaluate(()=>{
  const rectValue=rect=>rect?{x:rect.x,y:rect.y,left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width,height:rect.height}:null;
  const dialogValue=element=>{
   const style=getComputedStyle(element),bounds=element.getBoundingClientRect();
   return {clientWidth:element.clientWidth,scrollWidth:element.scrollWidth,
    ...rectValue(bounds),title:element.getAttribute("aria-label")||element.getAttribute("aria-labelledby")?.split(/\s+/).map(id=>document.getElementById(id)?.textContent?.trim()).filter(Boolean).join(" ")||"",
    kind:element.getAttribute("data-command-overlay"),
    computed:{position:style.position,inset:style.inset,left:style.left,right:style.right,top:style.top,bottom:style.bottom,
     width:style.width,minWidth:style.minWidth,maxWidth:style.maxWidth,boxSizing:style.boxSizing,
     margin:style.margin,padding:style.padding,borderWidth:style.borderWidth,transform:style.transform,
     animationName:style.animationName,animationDuration:style.animationDuration,animationDelay:style.animationDelay},
    animations:element.getAnimations().map(animation=>({name:animation.animationName??null,id:animation.id,
     playState:animation.playState,currentTime:animation.currentTime,startTime:animation.startTime,
     playbackRate:animation.playbackRate,timing:animation.effect?.getComputedTiming()??null}))};
  };
  const openDialogs=[...document.querySelectorAll("dialog[open]")];
  const active=openDialogs[0],boundary=active?.getBoundingClientRect();
  const controls=active?[...active.querySelectorAll("button,a[href],input,select,textarea,[tabindex]")]:[];
  const clippedControls=controls.filter(element=>{
   const style=getComputedStyle(element),rect=element.getBoundingClientRect();
   if(!rect.width||!rect.height||style.visibility==="hidden"||style.display==="none"||element.closest("[hidden],[inert]"))return false;
   return rect.left < Math.max(0,boundary.left)-1||rect.right > Math.min(innerWidth,boundary.right)+1;
  }).map(element=>({name:element.getAttribute("aria-label")||element.textContent?.trim().slice(0,100)||element.tagName,
   rect:rectValue(element.getBoundingClientRect())}));
  return {viewport:innerWidth,viewportHeight:innerHeight,documentWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,
   scroll:{x:scrollX,y:scrollY},deviceScale:devicePixelRatio,
   visualViewport:visualViewport?{width:visualViewport.width,height:visualViewport.height,offsetLeft:visualViewport.offsetLeft,offsetTop:visualViewport.offsetTop,pageLeft:visualViewport.pageLeft,pageTop:visualViewport.pageTop,scale:visualViewport.scale}:null,
   dialog:active?dialogValue(active):null,openDialogs:openDialogs.map(dialogValue),clippedControls};
 });
 report.layoutSamples.push({label,configuredViewport:page.viewportSize(),layout});
 const diagnostic=JSON.stringify(layout);
 assert.ok(layout.documentWidth<=layout.viewport+1,label+": global horizontal overflow "+diagnostic);
 assert.ok(layout.bodyWidth<=layout.viewport+1,label+": body horizontal overflow "+diagnostic);
 if(dialog){
  assert.ok(layout.dialog,label+": expected an open modal "+diagnostic);
  assert.ok(layout.dialog.left>=-1&&layout.dialog.right<=layout.viewport+1,label+": modal escapes viewport "+diagnostic);
  assert.ok(layout.dialog.scrollWidth<=layout.dialog.clientWidth+1,label+": modal horizontal overflow "+diagnostic);
  assert.deepEqual(layout.clippedControls,[],label+": interactive controls clipped horizontally "+diagnostic);
 }
 return layout;
}
async function assertModalKeyboard(dialog,label){
 const focusables=dialog.locator('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])').filter({visible:true});
 assert.ok(await focusables.count()>=2,label+": at least two actual modal controls");
 await focusables.last().focus();await page.keyboard.press("Tab");
 assert.equal(await dialog.evaluate(element=>element.contains(document.activeElement)),true,label+": Tab escaped the modal");
 await focusables.first().focus();await page.keyboard.press("Shift+Tab");
 assert.equal(await dialog.evaluate(element=>element.contains(document.activeElement)),true,label+": Shift+Tab escaped the modal");
}
async function nativeImagesReady(scope,{requireTable=false}={}){
 if(requireTable)await scope.locator('[data-clan-console-art="council-table"] img').waitFor();
 const images=scope.locator("[data-clan-console-art] img");
 await images.evaluateAll(elements=>Promise.all(elements.map(element=>element.complete?Promise.resolve():new Promise((resolve,reject)=>{
  element.addEventListener("load",resolve,{once:true});element.addEventListener("error",()=>reject(new Error("Native console image failed")),{once:true});
 }))));
 const mounted=await images.evaluateAll(elements=>elements.map(element=>({src:new URL(element.currentSrc||element.src).pathname,complete:element.complete,width:element.naturalWidth,height:element.naturalHeight})));
 for(const item of mounted){
  const original=consoleArt.entries.find(entry=>entry.src===item.src);
  assert.ok(original,"An actual native console source is required");
  assert.equal(item.complete,true);assert.equal(item.width,original.width);assert.equal(item.height,original.height);
 }
 return mounted;
}
async function commandConsoleRoute(label){
 assert.equal(await readWar(),null,label+": opening the console must not create a V115 operation archive");
 const campaignBefore=await readCampaign();assert.ok(campaignBefore);
 await screenshot("command-"+label+"-01-front.png");
 const opener=warPanel().locator('[data-command-open="stations"]');
 assert.equal(await opener.isVisible(),true);await opener.click();
 const command=page.getByRole("dialog",{name:"Poste de commandement",exact:true});await command.waitFor();
 const stations=["conduct","deployment","records"],stationDetails=[];
 for(const station of stations){
  const target=command.locator('[data-war-room-station="'+station+'"]');
  assert.equal(await target.isEnabled(),true);await target.click();
  assert.equal(await target.getAttribute("aria-pressed"),"true");
  await command.locator('[data-war-room-station-content="'+station+'"]').waitFor();
  await assertModalKeyboard(command,label+"/"+station);
  const images=await nativeImagesReady(command,{requireTable:station==="conduct"});
  stationDetails.push({station,layout:await assertLayout(label+"/"+station,command),images});
  await screenshot("command-"+label+"-02-"+station+".png");
 }
 record(label+": real command stations, native art and modal keyboard confinement",{stations:stationDetails});
 await page.keyboard.press("Escape");await command.waitFor({state:"hidden"});
 assert.equal(await shell().getAttribute("data-game-screen"),"clan-war");
 assert.equal(await opener.evaluate(element=>element===document.activeElement),true,label+": closing command must restore its opener");
 record(label+": Escape closes only the command modal and restores focus");
 await opener.click();await command.waitFor();
 await command.locator('[data-war-room-station="conduct"]').click();
 await command.locator('[data-war-room-action="front"]').click();await command.waitFor({state:"hidden"});
 assert.equal(await warPanel().locator('[data-command-section="korthas"]').getAttribute("aria-pressed"),"true");
 await warPanel().locator('[data-command-open="worlds"]').waitFor({state:"visible"});
 const frontLayout=await assertLayout(label+"/front");
 record(label+": front order reaches the actual strategic theater",{layout:frontLayout});
 const deployment=warPanel().locator('[data-war-room-action="deployment"]');
 assert.equal(await deployment.isVisible(),true);await deployment.click();await command.waitFor();
 assert.equal(await command.locator('[data-war-room-station="deployment"]').getAttribute("aria-pressed"),"true");
 await command.locator('[data-war-room-action="forces"]').click();await command.waitFor({state:"hidden"});
 const forces=page.getByRole("dialog",{name:"Forces et garnisons",exact:true});await forces.waitFor();
 const forcesLayout=await assertLayout(label+"/forces",forces);
 await assertModalKeyboard(forces,label+"/forces");
 await screenshot("command-"+label+"-03-forces.png");
 await forces.getByRole("button",{name:"Fermer : Forces et garnisons",exact:true}).click();await forces.waitFor({state:"hidden"});
 await page.waitForFunction(()=>{
  const focused=document.activeElement;
  return focused instanceof HTMLButtonElement&&focused.matches('[data-war-room-shortcut="forces"],[data-war-room-action="deployment"],[data-command-open="stations"]')&&
   Boolean(focused.closest('[data-clan-war-v85="free-profile"]'))&&!focused.closest('dialog:not([open]),[hidden],[inert]')&&focused.getClientRects().length>0;
 },null,{timeout:5000});
 const restoredFocus=await page.evaluate(()=>{
  const focused=document.activeElement;
  return {name:focused.getAttribute("aria-label")||focused.textContent?.trim(),
   action:focused.getAttribute("data-war-room-action"),shortcut:focused.getAttribute("data-war-room-shortcut"),open:focused.getAttribute("data-command-open")};
 });
 assert.equal(await shell().getAttribute("data-game-screen"),"clan-war");
 await page.keyboard.press("Tab");await settleFrames();
 const nextFocus=await page.evaluate(()=>{
  const focused=document.activeElement,rect=focused?.getBoundingClientRect();
  return {name:focused?.getAttribute("aria-label")||focused?.textContent?.trim()?.slice(0,100),tag:focused?.tagName,
   inShell:Boolean(focused?.closest('main.game-shell[data-game-screen="clan-war"]')),
   hidden:Boolean(focused?.closest('dialog:not([open]),[hidden],[inert]')),
   visible:Boolean(rect&&rect.width>0&&rect.height>0&&rect.left>=-1&&rect.right<=innerWidth+1&&rect.top>=-1&&rect.bottom<=innerHeight+1)};
 });
 assert.notEqual(nextFocus.tag,"BODY",label+": keyboard focus must not fall back to the document body");
 assert.ok(nextFocus.inShell&&!nextFocus.hidden&&nextFocus.visible,label+": Tab after closing forces must reach a visible live game control "+JSON.stringify(nextFocus));
 record(label+": permanent deployment shortcut opens actual forces and garrisons",{layout:forcesLayout,restoredFocus,nextFocus});
 const records=warPanel().locator('[data-war-room-action="records"]');
 assert.equal(await records.isVisible(),true);await records.click();await command.waitFor();
 assert.equal(await command.locator('[data-war-room-station="records"]').getAttribute("aria-pressed"),"true");
 await assertLayout(label+"/records-shortcut",command);
 await page.keyboard.press("Escape");await command.waitFor({state:"hidden"});
 assert.equal(await records.evaluate(element=>element===document.activeElement),true);
 assert.equal(await shell().getAttribute("data-game-screen"),"clan-war");
 assert.equal(await readWar(),null,label+": command navigation must leave the operation archive absent");
 assert.deepEqual(semantic(await readCampaign()),semantic(campaignBefore),label+": command navigation must preserve the real campaign");
 record(label+": records shortcut, independent archives and campaign preservation");
 await page.waitForLoadState("networkidle");
}
async function mobileCommandRoutes(){
 const desktopPage=page,desktopContext=context;
 for(const width of [390,320]){
  const mobile=await browser.newContext({locale:"fr-FR",viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const label="touch-"+width;let mobilePage=null;
  try{
   context=mobile;await seedProfile(mobile);page=await mobile.newPage();mobilePage=page;page.setDefaultTimeout(30000);
   trackPage(page,label);
   await page.goto(origin,{waitUntil:"networkidle",timeout:120000});
   const input=await page.evaluate(()=>({maxTouchPoints:navigator.maxTouchPoints,coarsePointer:matchMedia("(pointer: coarse)").matches}));
   assert.ok(input.maxTouchPoints>0&&input.coarsePointer,"A real Playwright touch context is required");
   await continueCampaign();await physicalCouncil();
   assert.equal(await shell().getAttribute("data-game-screen"),"clan-war");
   await commandConsoleRoute(label);
   report.mobileContexts.push({width,height:844,isMobile:true,hasTouch:true,input,route:"Real Continue → physical clan-ship council → clan war",fixtureSourceBlob:recipe.sourceBlob,archiveAbsentBeforeMission:true});
   await Promise.all(pendingScripts);
  }catch(error){
   const diagnostic={label,configuredViewport:{width,height:844},viewport:mobilePage?.viewportSize()??null,
    lastLayout:report.layoutSamples.filter(sample=>sample.label.startsWith(label+"/")).at(-1)??null,
    message:error instanceof Error?error.message:String(error),capture:null};
   report.mobileFailures.push(diagnostic);
   // Preserve this still-open mobile context before restoring the desktop page.
   // Capturing after finally would falsely show a desktop scene for a mobile fault.
   if(mobilePage&&!mobilePage.isClosed()){
    page=mobilePage;
    await screenshot("failure-"+label+".png").then(()=>{diagnostic.capture="failure-"+label+".png";})
     .catch(captureError=>{diagnostic.captureError=captureError instanceof Error?captureError.message:String(captureError);});
   }
   throw error;
  }finally{await mobile.close();page=desktopPage;context=desktopContext;}
 }
 await desktopPage.bringToFront();await settleFrames();
}

async function operationServiceDossiers(ops){
 const campaignBefore=await readCampaign();
 assert.equal(await readWar(),null,"Read-only service inspection starts without a V115 archive");
 for(const [command,title,art]of [
  ["recruitment","Renforts de clan","armory-rack"],
  ["medical","Triage du clan","medical-bed"],
  ["outer","Transmissions des détachements","berth-console"],
  ["archive","Archives et règles","archive-terminal"],
  ["reports","Comptes rendus",null],
 ]){
  const opener=ops.locator('[data-war-command="'+command+'"]');await opener.click();
  const dialog=page.getByRole("dialog",{name:title,exact:true});await dialog.waitFor();
  if(art)await dialog.locator('[data-clan-console-art="'+art+'"] img').waitFor();
  const images=await nativeImagesReady(dialog);
  const layout=await assertLayout("desktop/service-"+command,dialog);
  await screenshot("command-desktop-service-"+command+".png");
  await page.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});
  assert.equal(await opener.evaluate(element=>element===document.activeElement),true,"Closing a service returns focus to its actual command");
  assert.equal(await shell().getAttribute("data-game-screen"),"clan-war");
  assert.equal(await readWar(),null,"Reading "+command+" must not create or write a V115 archive");
  assert.deepEqual(semantic(await readCampaign()),semantic(campaignBefore),"Reading "+command+" must preserve the original campaign");
  record("Read-only real operations service: "+command,{title,images,layout,archiveAbsent:true,actionsCommitted:0});
 }
}

async function nativeMandateRoute(native,runId,started){
 const hero=page.locator('[data-war-hero-run="'+runId+'"]');
 const opener=hero.getByRole("button",{name:"Consulter le mandat",exact:true});
 const originalCanvas=await native.locator(".hunt-screen canvas").first().elementHandle();assert.ok(originalCanvas);
 const dossier=page.getByRole("dialog",{name:"Mandat du relais de forge",exact:true});
 const nativePause=page.getByRole("dialog",{name:"Chasse en pause · Carte et sac",exact:true});
 const before=await readWar();
 await opener.click();await dossier.waitFor();
 await page.waitForFunction(()=>document.querySelector(".hunt-screen")?.getAttribute("data-hunt-host-paused")==="true");
 await settleFrames();const paused=await nativeState();await page.waitForTimeout(1250);
 assert.deepEqual(await nativeState(),paused,"Mandate must freeze position, health and elapsed time");
 for(const [name,id]of [["Objectifs","mandat"],["Équipement","equipement"],["Commandes","commandes"]]){
  const target=dossier.getByRole("button",{name,exact:true});await target.click();
  assert.equal(await target.getAttribute("aria-pressed"),"true");
  assert.equal(await hero.getAttribute("data-war-hero-dossier"),id);
  await dossier.locator("[data-war-hero-dossier-content]").waitFor();
  assert.ok((await dossier.innerText()).trim().length>100,"The actual dossier content must be rendered");
  await assertModalKeyboard(dossier,"native-mandate/"+id);
  await assertLayout("native-mandate/"+id,dossier);
 }
 assert.equal(await originalCanvas.evaluate(element=>element.isConnected&&element===document.querySelector("[data-war-native-hunt-v116] .hunt-screen canvas")),true,"Opening mandate must retain the exact native canvas");
 const afterTabs=await readWar();
 assert.equal(afterTabs.active.hero.runId,runId);
 assert.deepEqual(afterTabs.active.hero.hunter,started.active.hero.hunter);
 assert.ok(afterTabs.active.hero.sequence>=before.active.hero.sequence,"Only a genuine checkpoint may advance its sequence");
 assert.equal(afterTabs.rav,started.rav);assert.equal(afterTabs.reports.length,0);
 record("Native mandate tabs freeze the same run and canvas without changing equipment, upkeep or outcome",{runId,paused,beforeSequence:before.active.hero.sequence,afterSequence:afterTabs.active.hero.sequence});
 await screenshot("command-desktop-04-native-mandate.png");
 await dossier.getByRole("button",{name:"Retour au terrain",exact:true}).click();await dossier.waitFor({state:"hidden"});
 await nativePause.waitFor();
 assert.equal(await hero.getAttribute("data-war-hero-dossier"),"closed");
 await settleFrames();const stillPaused=await nativeState();await page.waitForTimeout(350);
 assert.deepEqual(await nativeState(),stillPaused,"Closing the mandate must not auto-resume the native game");
 await nativePause.getByRole("button",{name:"Reprendre",exact:true}).click();await nativePause.waitFor({state:"hidden"});
 await page.waitForFunction(elapsed=>Number(document.querySelector(".hunt-screen")?.getAttribute("data-hunt-native-elapsed"))>elapsed,Number(stillPaused.elapsed),{timeout:10000});
 record("Returning from the mandate requires the real native Reprendre action");
 await opener.click();await dossier.waitFor();
 await page.waitForFunction(()=>document.querySelector(".hunt-screen")?.getAttribute("data-hunt-host-paused")==="true");
 await page.keyboard.press("Escape");await dossier.waitFor({state:"hidden"});
 await nativePause.waitFor();
 assert.equal(await shell().getAttribute("data-game-screen"),"clan-war");
 await settleFrames();
 assert.equal(await nativePause.evaluate(element=>element.contains(document.activeElement)),true,"The real native pause owns focus until the player resumes");
 assert.equal(await originalCanvas.evaluate(element=>element.isConnected&&element===document.querySelector("[data-war-native-hunt-v116] .hunt-screen canvas")),true);
 assert.equal((await readWar()).active.hero.runId,runId);
 await nativePause.getByRole("button",{name:"Reprendre",exact:true}).click();await nativePause.waitFor({state:"hidden"});
 record("Escape leaves the mandate only, retains clan war and resumes the same canvas explicitly",{runId});
 await originalCanvas.dispose();
}

try{
 if(origin){
  const supplied=new URL(origin);assert(["127.0.0.1","localhost","[::1]"].includes(supplied.hostname)&&supplied.protocol==="http:","This historical fixture is restricted to local production Next");
  origin=supplied.origin;
 }else{
  const reservation=createServer();await new Promise((ok,fail)=>{reservation.once("error",fail);reservation.listen(0,"127.0.0.1",ok);});
  const address=reservation.address();assert.ok(address&&typeof address==="object");const port=address.port;
  await new Promise((ok,fail)=>reservation.close(error=>error?fail(error):ok()));
  child=spawn(process.execPath,[path.join(root,"node_modules/next/dist/bin/next"),"start","--hostname","127.0.0.1","--port",String(port)],{
   cwd:root,env:{...process.env,NEXT_TELEMETRY_DISABLED:"1",YAUTJA_LOCAL_VISUAL_QA_V90:"0"},stdio:["ignore","pipe","pipe"],shell:false,
  });
  closed=new Promise(resolve=>child.once("close",()=>{childExited=true;resolve();}));
  for(const stream of [child.stdout,child.stderr])stream.on("data",bytes=>{serverOutput=(serverOutput+bytes.toString()).slice(-20000);});
  origin="http://127.0.0.1:"+port;
  const deadline=Date.now()+30000;let ready=false;
  while(Date.now()<deadline&&!ready){
   if(childExited)throw new Error("Next exited before readiness: "+serverOutput);
   try{const response=await fetch(origin,{signal:AbortSignal.timeout(2000)});ready=response.status===200;await response.arrayBuffer();}
   catch{await delay(100);}
  }
  assert.ok(ready,"Compiled Next must start: "+serverOutput);
 }
 report.origin=origin;
 browser=await chromium.launch({headless:true,...(process.env.AUDIT_CHROME_EXECUTABLE?
  {executablePath:process.env.AUDIT_CHROME_EXECUTABLE}:process.env.CHROMIUM_PATH?
  {executablePath:process.env.CHROMIUM_PATH}:{channel:process.env.AUDIT_CHROME_CHANNEL||"chrome"})});
 report.browserVersion=browser.version();
 context=await browser.newContext({locale:"fr-FR",viewport:{width:1440,height:1000}});
 await seedProfile(context);
 page=await context.newPage();page.setDefaultTimeout(30000);
 trackPage(page,"desktop");
 await page.goto(origin,{waitUntil:"networkidle",timeout:120000});
 await continueCampaign();await physicalCouncil();
 await page.waitForFunction(()=>document.querySelector('main.game-shell[data-game-screen]')?.getAttribute("data-game-screen")==="clan-war");
 record("Production GameClient reaches clan war through Continue and the physical clan-ship council");
 await commandConsoleRoute("desktop");
 await mobileCommandRoutes();
 await warPanel().locator('[data-command-section="bible"]').click();
 await warPanel().locator('[data-war-tool-group="front"]').click();
 const ops=warPanel().locator('[data-testid="clan-operations-v115"]');await ops.waitFor();
 assert.equal(await readWar(),null,"An untouched browser context has no V115 war archive");
 await operationServiceDossiers(ops);
 const campaignBefore=await readCampaign();assert.ok(campaignBefore);
 await fs.writeFile(path.join(out,"campaign-before.json"),campaignBefore);
 await ops.locator('[data-war-command="briefing"]').click();
 const briefing=page.getByRole("dialog",{name:"Préparer un mandat",exact:true});await briefing.waitFor();
 await briefing.getByRole("button",{name:"Infiltration et sabotage",exact:true}).click();
 const nativeChoice=briefing.locator('[data-war-hero-choice="native"]');
 assert.equal(await nativeChoice.isEnabled(),true,"Actual GameClient hunter import must be valid");
 await nativeChoice.check();
 await briefing.locator('[data-war-briefing-step-button="target"]').click();
 await briefing.getByRole("combobox",{name:"Territoire de la Bible V6",exact:true}).selectOption(recipe.forgeTargetId);
 await briefing.locator('[data-war-briefing-step-button="teams"]').click();
 const teams=briefing.locator('[data-war-briefing-panel="teams"] input[type="checkbox"]');
 for(const item of await teams.all())if(await item.isChecked())await item.uncheck();
 assert.equal(await teams.nth(1).isEnabled(),true,"The second source team is the real single-person W3-U02");
 await teams.nth(1).check();
 const launch=briefing.getByRole("button",{name:"Lancer : Action classique · raid de forge",exact:true});
 assert.equal(await launch.isEnabled(),true);await launch.click();await briefing.waitFor({state:"hidden"});
 await page.waitForFunction(k=>Boolean(JSON.parse(localStorage.getItem(k)||"null")?.active?.hero),key);
 const started=await readWar(),runId=started.active.hero.runId;
 assert.equal(started.active.targetId,recipe.forgeTargetId);
 assert.equal(started.active.hero.templateMissionId,recipe.expectedTemplateMissionId);
 assert.equal(started.active.hero.teamId,recipe.sourceTeamId);
 assert.equal(started.teams.find(team=>team.id===recipe.sourceTeamId).unitId,recipe.sourceUnitId);
 assert.equal(started.rav,ravCap-upkeep);assert.equal(started.reports.length,0);
 record("Real briefing launches one native raid with a real campaign hunter and one source upkeep debit",{runId,rav:started.rav,team:recipe.sourceTeamId});
 const native=page.locator('[data-war-native-hunt-v116="'+recipe.expectedTemplateMissionId+'"]');
 await native.waitFor({timeout:90000});await native.locator(".hunt-screen").waitFor();
 await page.waitForFunction(()=>document.querySelector('main.game-shell[data-game-screen]')?.getAttribute("data-war-hero-input-owner")==="true");
 assert.equal(await shell().getAttribute("data-menu-gamepad-enabled"),"false");
 record("The actual GameClient delegates input and disables its menu gamepad binding",{physicalGamepad:false,evidence:"Runtime DOM ownership mirrors the boolean passed to useMenuGamepad; no simulated or physical pad"});
 const start=page.getByRole("button",{name:"Commencer la chasse",exact:true});
 await start.waitFor({state:"visible",timeout:90000});await start.click();
 await native.locator(".hunt-screen").focus();
 const beforeMove=await nativeState();
 await page.keyboard.down("ArrowRight");await page.waitForTimeout(300);await page.keyboard.up("ArrowRight");
 await page.waitForFunction(x=>Number(document.querySelector(".hunt-screen")?.getAttribute("data-hunt-native-x"))>x,Number(beforeMove.x),{timeout:10000});
 record("A real keyboard movement reaches HuntCanvas inside clan war without navigating the parent",{before:beforeMove,after:await nativeState()});
 await nativeMandateRoute(native,runId,started);
 const quitActive=warPanel().getByRole("button",{name:/^Quitter le conseil/});
 const beforeExitAttempt=await nativeState(),canAttemptExit=await quitActive.isEnabled();
 if(canAttemptExit)await quitActive.click();
 await page.waitForTimeout(200);
 assert.equal(await shell().getAttribute("data-game-screen"),"clan-war");
 assert.equal(await warPanel().isVisible(),true);assert.equal(await native.locator(".hunt-screen").count(),1);
 const stillActive=await readWar();
 assert.equal(stillActive.active.hero.runId,runId);assert.equal(stillActive.rav,started.rav);
 assert.equal(stillActive.reports.length,0);
 assert.ok(Number((await nativeState()).x)>=Number(beforeExitAttempt.x)-1,"A refused exit must not remount the hunter at the initial position");
 record("An active unsuspended native raid cannot be left through the real council exit",{actualButtonAttempt:canAttemptExit,buttonDisabled:!canAttemptExit,runId});
 await native.locator(".hunt-screen").focus();
 await page.keyboard.press("Escape");
 const pause=page.getByRole("dialog",{name:"Chasse en pause · Carte et sac",exact:true});await pause.waitFor();
 assert.equal(await warPanel().isVisible(),true);assert.equal(await shell().getAttribute("data-game-screen"),"clan-war");
 assert.equal(await shell().getAttribute("data-war-hero-input-owner"),"true");
 assert.equal(await shell().getAttribute("data-menu-gamepad-enabled"),"false");
 await settleFrames();const paused=await nativeState();await page.waitForTimeout(1250);
 assert.deepEqual(await nativeState(),paused);
 record("Escape opens the native pause, freezes the real avatar and never runs GameClient back navigation",{paused});
 await screenshot("01-native-escape-pause.png");
 await pause.getByRole("button",{name:"Reprendre",exact:true}).click();await pause.waitFor({state:"hidden"});
 const beforeProgress=Number((await nativeState()).elapsed);
 await page.waitForFunction(elapsed=>Number(document.querySelector(".hunt-screen")?.getAttribute("data-hunt-native-elapsed"))>elapsed,beforeProgress,{timeout:10000});
 await page.locator(".top-bar").getByRole("button",{name:"Réglages",exact:true}).click();
 const settings=page.getByRole("dialog",{name:"Réglages du biomask",exact:true});await settings.waitFor();
 await page.waitForFunction(()=>document.querySelector('main.game-shell[data-game-screen]')?.getAttribute("data-war-hero-input-owner")==="false");
 assert.equal(await shell().getAttribute("data-menu-gamepad-enabled"),"true");
 await page.waitForFunction(k=>{
  const field=document.querySelector(".hunt-screen");
  return field?.getAttribute("data-hunt-host-paused")==="true"||JSON.parse(localStorage.getItem(k)||"null")?.active?.hero?.suspended===true;
 },key);
 // Host suspension emits a genuine native checkpoint. Its durable acknowledgement
 // may replace the canvas with the existing suspended-run UI, which is safe too.
 await page.waitForTimeout(1500);
 const hostRun=(await readWar()).active.hero;
 let hostPaused;
 if(hostRun.suspended){
  hostPaused={kind:"durable-native-checkpoint",runId:hostRun.runId,elapsed:hostRun.elapsed,sequence:hostRun.sequence,checkpoint:sha(JSON.stringify(hostRun.checkpoint))};
  await page.waitForTimeout(1250);
  const still=(await readWar()).active.hero;
  assert.equal(still.runId,hostRun.runId);assert.equal(still.elapsed,hostRun.elapsed);
  assert.equal(still.sequence,hostRun.sequence);assert.equal(sha(JSON.stringify(still.checkpoint)),hostPaused.checkpoint);
 }else{
  assert.equal(await native.locator(".hunt-screen").getAttribute("data-hunt-host-paused"),"true");
  await settleFrames();hostPaused={kind:"mounted-native-canvas",state:await nativeState()};
  await page.waitForTimeout(1250);assert.deepEqual(await nativeState(),hostPaused.state);
 }
 record("Host settings reclaim menu input and pause the actual native simulation or its confirmed checkpoint",{hostPaused});
 await screenshot("02-host-settings-paused-raid.png");
 await settings.getByRole("button",{name:"Fermer",exact:true}).click();await settings.waitFor({state:"hidden"});
 const savedResume=page.getByRole("button",{name:"Reprendre le raid sauvegardé",exact:true});
 if(await savedResume.isVisible())await savedResume.click();
 await native.locator(".hunt-screen").waitFor({timeout:90000});
 await page.waitForFunction(()=>document.querySelector('main.game-shell[data-game-screen]')?.getAttribute("data-war-hero-input-owner")==="true");
 assert.equal(await shell().getAttribute("data-menu-gamepad-enabled"),"false");
 assert.equal(await native.locator(".hunt-screen").getAttribute("data-hunt-host-paused"),"false");
 if(await pause.isVisible())await pause.getByRole("button",{name:"Reprendre",exact:true}).click();
 record("Closing host settings restores the native input owner without leaving clan war");
 await native.locator(".hunt-screen").focus();await page.keyboard.press("Escape");await pause.waitFor();
 await pause.getByRole("button",{name:"Suspendre et sauvegarder",exact:true}).click();
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||"null")?.active?.hero?.suspended===true,key,{timeout:30000});
 const suspended=await readWar();
 assert.equal(suspended.active.hero.runId,runId);assert.ok(suspended.active.hero.sequence>0);
 assert.ok(suspended.active.hero.checkpoint?.snapshot?.checkpoint?.player);
 assert.equal(suspended.rav,started.rav);assert.equal(suspended.reports.length,0);
 await page.waitForFunction(()=>document.querySelector('main.game-shell[data-game-screen]')?.getAttribute("data-war-hero-input-owner")==="false");
 assert.equal(await page.getByRole("button",{name:"Reprendre le raid sauvegardé",exact:true}).isEnabled(),true);
 record("Native suspend confirms a real checkpoint and releases ownership without a second debit or fake outcome",{runId,sequence:suspended.active.hero.sequence});
 await screenshot("03-durable-suspended-native-raid.png");
 await page.locator(".top-bar").getByRole("button",{name:"Réglages",exact:true}).click();await settings.waitFor();
 await settings.locator("[data-campaign-save-panel]").getByRole("button",{name:"Sauvegarder et revenir au menu principal",exact:true}).click();
 await page.locator("[data-campaign-menu]").waitFor({timeout:60000});
 assert.equal(await page.locator('main.game-shell[data-game-screen]').count(),0);
 assert.equal((await readWar()).active.hero.runId,runId);
 assert.equal((await readWar()).active.hero.suspended,true);
 record("Returning to the real main menu unmounts GameClient while preserving the suspended independent raid");
 await continueCampaign();
 await page.waitForFunction(()=>Boolean(document.querySelector('main.game-shell[data-game-screen]')),null,{timeout:90000});
 assert.equal(await shell().getAttribute("data-war-hero-input-owner"),"false","A new GameClient must not inherit the previous avatar input owner");
 const campaignAfter=await readCampaign();
 assert.deepEqual(semantic(campaignAfter),semantic(campaignBefore),"Raid input and checkpoints do not modify campaign gameplay data; only a host update timestamp is ignored");
 await fs.writeFile(path.join(out,"campaign-after.json"),campaignAfter);
 record("New campaign entry has no stale native input owner and preserves campaign gameplay data",{ignoredFields:["updatedAt"],primaryBytesIdentical:campaignAfter===campaignBefore});
 await Promise.all(pendingScripts);
 assert.ok(report.servedScripts.length>0);assert.ok(report.servedScripts.every(item=>item.matches));
 for(const original of consoleArt.entries)assert.ok(report.servedNativeArt.some(item=>item.id===original.id),"The native console asset must actually be served: "+original.id);
 assert.ok(report.servedNativeArt.every(item=>item.matches),"Native console responses must retain their exact Git bytes");
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.httpErrors,[]);assert.deepEqual(report.requestFailures,[]);
 record("Served production Next scripts match the built files and the real route has no page or resource errors",{scripts:report.servedScripts.length});
 report.sourceAfter=await source();report.buildIdAfter=(await fs.readFile(path.join(root,".next/BUILD_ID"),"utf8")).trim();
 assert.deepEqual(report.sourceAfter,report.sourceBefore);assert.equal(report.buildIdAfter,report.buildIdBefore);
 record("Runtime source and compiled Next build remain unchanged throughout the played route");
 report.status="PASS";report.passed=true;
}catch(error){
 report.status="FAIL";
 report.failure=error instanceof Error?{message:error.message,stack:error.stack}:String(error);
 if(page&&report.mobileFailures.length===0)await screenshot("failure.png").catch(()=>{});throw error;
}finally{
 await Promise.all(pendingScripts);
 await fs.writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
 await context?.close();await browser?.close();
 if(child&&!childExited)child.kill("SIGTERM");
 if(closed)await Promise.race([closed,delay(3000)]);
 if(child&&!childExited){child.kill("SIGKILL");await Promise.race([closed,delay(3000)]);}
 console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,captures:report.captures.length,output:out}));
}
