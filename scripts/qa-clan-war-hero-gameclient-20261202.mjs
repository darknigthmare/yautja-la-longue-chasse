/** True production Next/GameClient entry to the native clan-war raid.
 * Historical profile fixture is declared; no fabricated result, runtime callback,
 * clock, avatar state or gamepad device is injected. DOM ownership proves the
 * configured menu binding only, never physical-controller operation. */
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
const out=path.resolve(root,process.env.WAR_HERO_GAMECLIENT_OUTPUT||"outputs/qa-clan-war-hero-gameclient-20261202");
const recipe=JSON.parse(await fs.readFile(path.join(root,"production/CLAN_WAR_HERO_GAMECLIENT_20261202.fixture.json"),"utf8"));
const sha=raw=>createHash("sha256").update(raw).digest("hex");
const key="yautja.clan-war.v115.operations.fenced.v2";
const campaignKey="yautja-long-hunt.save";
const sourcePaths=[
 "app/game/GameClient.tsx","app/game/CampaignMainMenu.tsx","app/game/ClanWarPanelV85.tsx","app/game/ClanWarBibleV6Panel.tsx",
 "app/game/ClanWarOperationsV115.tsx","app/game/ClanWarHeroActionV116.tsx",
 "app/game/systems/clanWarHeroActionV116.ts","app/game/systems/clanWarHeroContractV116.ts",
 "app/game/HuntCanvas.tsx","app/game/useMenuGamepad.ts",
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
 schema:"yautja.clan-war.hero-gameclient-browser.20261202",passed:false,checks:[],captures:[],
 sourceCommit:execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(),
 scope:recipe.scope,fixture:{...recipe,sha256:sha(fixtureRaw)},physicalGamepad:false,
 humanArtValidated:false,canonCertified:false,errors:[],httpErrors:[],requestFailures:[],servedScripts:[],
 sourceBefore:await source(),buildIdBefore:(await fs.readFile(path.join(root,".next/BUILD_ID"),"utf8")).trim(),
};
const record=(name,detail={})=>{report.checks.push({name,passed:true,detail});console.log("[HERO GAMECLIENT PASS] "+name);};
const pendingScripts=[];
let child,closed,childExited=false,browser,context,page,origin=process.env.WAR_HERO_NEXT_URL??null,serverOutput="";
const readWar=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||"null"),key);
const readCampaign=()=>page.evaluate(k=>localStorage.getItem(k),campaignKey);
const semantic=raw=>{const parsed=JSON.parse(raw);delete parsed.updatedAt;return parsed;};
const shell=()=>page.locator('main.game-shell[data-game-screen]').first();
const warPanel=()=>page.locator('[data-clan-war-v85="free-profile"]');
const screenshot=async filename=>{
 const full=path.join(out,filename);await page.screenshot({path:full});
 report.captures.push({path:filename,sha256:sha(await fs.readFile(full)),status:"CAPTURED_UNREVIEWED_ART"});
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
 await context.addInitScript(({save,origin})=>{
  if(location.origin===origin&&!localStorage.getItem("__heroGameClientProfileSeeded")){
   localStorage.setItem("yautja-long-hunt.save",JSON.stringify(save));
   localStorage.setItem("__heroGameClientProfileSeeded","1");
  }
 },{save,origin});
 page=await context.newPage();page.setDefaultTimeout(30000);
 page.on("pageerror",error=>report.errors.push(error.message));
 page.on("requestfailed",request=>report.requestFailures.push({url:request.url(),failure:request.failure()}));
 page.on("response",response=>{
  if(response.status()>=400)report.httpErrors.push({url:response.url(),status:response.status()});
  if(response.request().resourceType()==="script"&&response.url().includes("/_next/static/")&&response.status()<400){
   pendingScripts.push((async()=>{
    const pathname=new URL(response.url()).pathname,bytes=await response.body();
    const built=await fs.readFile(path.join(root,".next",pathname.slice("/_next/".length)));
    report.servedScripts.push({path:pathname,sha256:sha(bytes),builtSha256:sha(built),matches:sha(bytes)===sha(built)});
   })().catch(error=>report.errors.push("script-proof: "+error.message)));
  }
 });
 await page.goto(origin,{waitUntil:"networkidle",timeout:120000});
 await continueCampaign();await physicalCouncil();
 await page.waitForFunction(()=>document.querySelector('main.game-shell[data-game-screen]')?.getAttribute("data-game-screen")==="clan-war");
 record("Production GameClient reaches clan war through Continue and the physical clan-ship council");
 await warPanel().locator('[data-command-section="bible"]').click();
 await warPanel().locator('[data-war-tool-group="front"]').click();
 const ops=warPanel().locator('[data-testid="clan-operations-v115"]');await ops.waitFor();
 assert.equal(await readWar(),null,"An untouched browser context has no V115 war archive");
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
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.httpErrors,[]);assert.deepEqual(report.requestFailures,[]);
 record("Served production Next scripts match the built files and the real route has no page or resource errors",{scripts:report.servedScripts.length});
 report.sourceAfter=await source();report.buildIdAfter=(await fs.readFile(path.join(root,".next/BUILD_ID"),"utf8")).trim();
 assert.deepEqual(report.sourceAfter,report.sourceBefore);assert.equal(report.buildIdAfter,report.buildIdBefore);
 record("Runtime source and compiled Next build remain unchanged throughout the played route");
 report.passed=true;
}catch(error){
 report.failure=error instanceof Error?{message:error.message,stack:error.stack}:String(error);
 if(page)await screenshot("failure.png").catch(()=>{});throw error;
}finally{
 await Promise.all(pendingScripts);
 await fs.writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
 await context?.close();await browser?.close();
 if(child&&!childExited)child.kill("SIGTERM");
 if(closed)await Promise.race([closed,delay(3000)]);
 if(child&&!childExited){child.kill("SIGKILL");await Promise.race([closed,delay(3000)]);}
 console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,captures:report.captures.length,output:out}));
}
