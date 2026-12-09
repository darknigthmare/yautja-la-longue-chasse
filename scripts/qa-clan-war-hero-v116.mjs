/** Native action integration proof: the actual OperationsV115 host, HuntCanvas,
 * Web Locks, IDB, browser controls and checkpoints. No terminal result injection. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {createServer} from "node:http";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const root=fileURLToPath(new URL("../",import.meta.url));
const out=path.resolve(root,process.env.CLAN_WAR_HERO_OUTPUT||"outputs/qa-clan-war-hero-v116");
const key="yautja.clan-war.v115.operations.fenced.v2",campaignKey="yautja-long-hunt.save";
const git=args=>execFileSync("git",args,{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024}).trim();
const sourceCommit=git(["rev-parse","HEAD"]);
if(process.env.CLAN_WAR_SOURCE_COMMIT)assert.equal(sourceCommit,process.env.CLAN_WAR_SOURCE_COMMIT);
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const tree=new Map(git(["ls-tree","-r","-z","HEAD","--","public"]).split("\0").filter(Boolean).map(line=>{
 const at=line.indexOf("\t"),header=line.slice(0,at).split(" ");return [line.slice(at+1),{mode:header[0],type:header[1],blob:header[2]}];
}));
const checks=[],captures=[],errors=[],httpErrors=[],served=new Map(),scenarioRecords=[];
const report={schema:"yautja.clan-war-native-action-browser.v116",sourceCommit,sourceAppTree:git(["rev-parse","HEAD:app"]),status:"RUNNING",
 scope:"Actual OperationsV115 and HuntCanvas in a declared component host, synthetic read-only campaign fixture, native movement and controls, archive/IDB fencing, pause, suspension and same-run reload. No GameClient campaign traversal, terminal victory, remote multiplayer or human artistic approval.",
 clock:"Real browser time; no game clock, reducer, frame loop, saved result or physics state replaced.",
 campaignFixture:"defaultSave fixture created once by tests/browser/clan-war-hero-v116.fixture.tsx, not a user campaign.",
 nativeCompletionQualified:false,remoteMultiplayerTested:false,humanArtReview:"not-recorded",canonicalOneToOne:"not-certified",
 checks,captures,errors,httpErrors,scenarios:scenarioRecords,servedNativeAssets:[]};
const pass=(name,detail={})=>{checks.push({name,status:"PASS",detail});console.log("[NATIVE WAR HERO PASS] "+name);};
const bundle=await build({external:['/game/*'],absWorkingDir:root,entryPoints:["tests/browser/clan-war-hero-v116.fixture.tsx"],bundle:true,platform:"browser",format:"iife",jsx:"automatic",write:false,outfile:"hero.js",logLevel:"warning"});
const js=bundle.outputFiles.find(file=>file.path.endsWith(".js"))?.contents,css=bundle.outputFiles.find(file=>file.path.endsWith(".css"))?.contents;
assert(js&&css);report.bundle={jsSha256:sha(js),cssSha256:sha(css)};
const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Raid natif de guerre</title><link rel="stylesheet" href="/hero.css"><style>*{box-sizing:border-box}body{margin:0;background:#081410;color:#e9efdf;font:15px system-ui}main{max-width:1280px;margin:auto}main>p{font-size:12px;padding:8px}button{font:inherit}</style></head><body><div id="root"></div><script src="/hero.js"></script></body></html>';
const publicRoot=path.join(root,"public");
const mime=file=>/\.png$/i.test(file)?"image/png":/\.webp$/i.test(file)?"image/webp":/\.svg$/i.test(file)?"image/svg+xml":/\.json$/i.test(file)?"application/json":/\.jpe?g$/i.test(file)?"image/jpeg":/\.wav$/i.test(file)?"audio/wav":/\.ogg$/i.test(file)?"audio/ogg":/\.mp3$/i.test(file)?"audio/mpeg":"application/octet-stream";
const server=createServer(async(request,response)=>{
 let pathname;
 try{pathname=new URL(request.url??"/","http://localhost").pathname;}catch{response.writeHead(400);response.end();return;}
 if(pathname==="/"){response.writeHead(200,{"content-type":"text/html;charset=utf-8"});response.end(html);return;}
 if(pathname==="/hero.js"){response.writeHead(200,{"content-type":"text/javascript"});response.end(js);return;}
 if(pathname==="/hero.css"){response.writeHead(200,{"content-type":"text/css"});response.end(css);return;}
 if(pathname==="/favicon.ico"){response.writeHead(204);response.end();return;}
 try{
  const decoded=decodeURIComponent(pathname),parts=decoded.slice(1).split("/");
  assert(parts.every(part=>part&&part!=="."&&part!==".."&&!/[\\\0\r\n]/.test(part)));
  assert(["game","audio"].includes(parts[0]));
  const relative="public"+decoded,pin=tree.get(relative);assert(pin&&pin.type==="blob"&&pin.mode==="100644","Not a regular committed public input");
  const file=path.resolve(publicRoot,...parts);assert(file.startsWith(publicRoot+path.sep));
  let bytes,materialization="sparse-working-tree";
  try{
   const [actual,info]=await Promise.all([fs.realpath(file),fs.lstat(file)]);
   assert.equal(actual,file);assert(info.isFile()&&!info.isSymbolicLink());
   bytes=await fs.readFile(file);
  }catch(error){
   if(error.code!=="ENOENT")throw error;
   bytes=execFileSync("git",["show","HEAD:"+relative],{cwd:root,maxBuffer:32*1024*1024});
   materialization="exact-HEAD-blob-read-only";
  }
  const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");assert.equal(blob,pin.blob);
  served.set(decoded,{path:relative,bytes:bytes.length,sha256:sha(bytes),gitBlob:blob,materialization});
  response.writeHead(200,{"content-type":mime(file)});response.end(bytes);
 }catch(error){httpErrors.push({path:pathname,status:404,message:error.message});response.writeHead(404);response.end("Committed native resource missing");}
});
let browser,online=false;
const ops=page=>page.getByTestId("clan-operations-v115");
const hunt=page=>page.locator('.hunt-screen');
const archive=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||"null"),key);
const hero=async page=>{const state=await archive(page);assert(state?.active?.hero);return state.active.hero;};
async function live(page){
 return hunt(page).evaluate(node=>Object.fromEntries(["elapsed","x","y","health"].map(key=>{
  const value=Number(node.getAttribute("data-hunt-native-"+key));if(!Number.isFinite(value))throw new Error("Missing actual native UI value "+key);return [key,value];
 })));
}
async function shot(page,name,locator=hunt(page)){
 await locator.scrollIntoViewIfNeeded();
 const file=name+".png",bytes=await locator.screenshot({path:path.join(out,file),animations:"disabled",timeout:30000});
 captures.push({path:file,sha256:sha(bytes),status:"CAPTURED_UNREVIEWED_ART",viewport:page.viewportSize()});
}
async function waitCheckpoint(page,sequence=-1){
 await page.waitForFunction(({key,sequence})=>{try{const run=JSON.parse(localStorage.getItem(key)).active.hero;const node=document.querySelector("[data-war-hero-run]");return run.sequence>sequence&&!!run.checkpoint?.snapshot?.checkpoint?.player&&node?.getAttribute("data-war-hero-run")===run.runId&&Number(node.getAttribute("data-war-hero-sequence"))>=run.sequence;}catch{return false;}},{key,sequence},{timeout:30000});
 return hero(page);
}
try{
 await fs.mkdir(out,{recursive:true});
 await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});online=true;
 const url="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({...(process.env.AUDIT_CHROME_EXECUTABLE?{executablePath:process.env.AUDIT_CHROME_EXECUTABLE}:{channel:process.env.AUDIT_CHROME_CHANNEL||"chrome"}),headless:true,args:["--no-sandbox"]});
 report.browserVersion=browser.version();
 for(const viewport of [{name:"desktop",width:1280,height:900},{name:"touch-390",width:390,height:844,touch:true}]){
  const context=await browser.newContext({locale:"fr-FR",viewport:{width:viewport.width,height:viewport.height},...(viewport.touch?{isMobile:true,hasTouch:true}:{})});
  const page=await context.newPage();page.setDefaultTimeout(25000);
  // Prepare the browser target before any native runtime mounts. This setup
  // gesture is not expected to emit a gameplay checkpoint.
  const otherTab=await context.newPage();await otherTab.waitForLoadState("domcontentloaded");
  await otherTab.bringToFront();await page.bringToFront();
  const focusSessions=await Promise.all([context.newCDPSession(page),context.newCDPSession(otherTab)]);
  const restoreRealTabVisibility=async()=>{
    // Playwright 1.63 enables focus emulation for main frames. Restore Chromium's
    // real tab lifecycle so the production blur/hidden handlers can be exercised.
    // Headless Chrome can keep both pages visible; exclusive focus is the actual
    // prerequisite. Keep sessions attached so their override remains installed.
    await Promise.all(focusSessions.map(session=>session.send("Emulation.setFocusEmulationEnabled",{enabled:false})));
    await page.bringToFront();
    await Promise.all([
      page.waitForFunction(()=>document.hasFocus(),null,{polling:50,timeout:5000}),
      otherTab.waitForFunction(()=>!document.hasFocus(),null,{polling:50,timeout:5000}),
    ]);
    assert.equal(await page.evaluate(()=>document.hidden),false,"The actual native tab must be visible before gameplay");
    assert.equal(await page.evaluate(()=>document.hasFocus()),true,"The actual native tab must own input focus before gameplay");
    assert.equal(await otherTab.evaluate(()=>document.hasFocus()),false,"The actual secondary tab must not own input focus before the real pause event");
  };
  page.on("pageerror",error=>errors.push({viewport:viewport.name,message:error.message}));
  page.on("response",response=>{if(new URL(response.url()).origin===url&&response.status()>=400)httpErrors.push({viewport:viewport.name,url:response.url(),status:response.status()});});
  await page.goto(url+"/",{waitUntil:"domcontentloaded"});
  await restoreRealTabVisibility();
  await page.getByTestId("native-war-fixture-v116").waitFor();
  await ops(page).locator('[data-war-command="briefing"]').waitFor();
  const originalCampaign=await page.evaluate(key=>localStorage.getItem(key),campaignKey);assert(originalCampaign);
  const campaignSha256=sha(originalCampaign);
  assert.equal(await archive(page),null);
  await ops(page).locator('[data-war-mode-card="stealth"]').click();
  const briefing=page.getByRole("dialog",{name:"Préparer un mandat",exact:true});await briefing.waitFor();
  await briefing.locator('[data-war-briefing-step-button="mode"]').click();
  await briefing.locator('[data-war-hero-choice="native"]').click();
  await briefing.locator('[data-war-briefing-step-button="teams"]').click();
  const teamPanel=briefing.locator('[data-war-briefing-panel="teams"]');
  for(const choice of await teamPanel.getByRole("checkbox").all())if(await choice.isChecked())await choice.uncheck();
  await teamPanel.getByRole("checkbox",{name:/W115-TEAM-02/}).check();
  const launch=briefing.getByRole("button",{name:/^Lancer : Action classique/});assert.equal(await launch.isEnabled(),true);
  await launch.click();await briefing.waitFor({state:"hidden"});
  await page.locator('[data-war-native-hunt-v116="volcano-bad-blood"]').waitFor();
  const started=await archive(page),run=started.active.hero;assert(run);assert.equal(run.templateMissionId,"volcano-bad-blood");
  const assigned=started.teams.find(team=>team.id===run.teamId);assert.equal(assigned.members.length,1);assert.equal(assigned.members[0].id,run.participantId);
  const startingRav=started.rav,serial=started.serial,runId=run.runId,operationId=run.operationId,hunter=structuredClone(run.hunter);
  pass(viewport.name+": the real command UI reserves one identified participant for the native forge raid",{runId,operationId,participantId:run.participantId,rav:startingRav,campaignSha256});
  await page.getByRole("button",{name:"Commencer la chasse",exact:true}).waitFor({timeout:180000});
  const canvas=hunt(page).locator("canvas.hunt-canvas");await canvas.waitFor();
  assert.equal(await canvas.evaluate(node=>node.width>0&&node.height>0),true);
  await page.getByRole("button",{name:"Commencer la chasse",exact:true}).click();
  const first=await waitCheckpoint(page);
  await canvas.focus();const beginning=await live(page);
  await page.keyboard.down("ArrowRight");await page.waitForTimeout(500);
  const preJump=await live(page);
  await page.keyboard.down("Space");await page.waitForTimeout(170);
  const jumped=await live(page);assert(jumped.y<preJump.y-1,"The actual hunter must leave the supporting ground during a held jump");
  await page.keyboard.up("Space");
  await page.waitForTimeout(230);await page.keyboard.up("ArrowRight");await page.waitForTimeout(250);
  const moved=await live(page);assert(moved.x>beginning.x+1,"Actual native input must move the physical hunter");
  assert(moved.elapsed>beginning.elapsed,"Actual native frame time must advance");
  await shot(page,viewport.name+"-native-move-jump");
  pass(viewport.name+": the actual HuntCanvas moves and accepts a held jump on its own frame loop",{before:beginning,after:moved,jump:{before:preJump,apexSample:jumped},firstCheckpointSequence:first.sequence});
  const beforeHost=await hero(page);
  await ops(page).locator('[data-war-command="reports"]').click();
  const reports=page.getByRole("dialog",{name:"Comptes rendus",exact:true});await reports.waitFor();
  await page.waitForFunction(()=>document.querySelector(".hunt-screen")?.getAttribute("data-hunt-host-paused")==="true");
  await waitCheckpoint(page,beforeHost.sequence);
  await page.waitForTimeout(250);const stopped=await live(page);
  await page.waitForTimeout(600);assert.deepEqual(await live(page),stopped,"Host modal must freeze actual UI coordinates, HP and frame elapsed, not only an old checkpoint");
  await shot(page,viewport.name+"-native-host-pause",reports);
  await reports.getByRole("button",{name:"Fermer : Comptes rendus",exact:true}).click();
  const paused=page.getByRole("dialog",{name:"Chasse en pause · Carte et sac",exact:true});await paused.waitFor();
  await paused.getByRole("button",{name:"Reprendre",exact:true}).click();await paused.waitFor({state:"hidden"});
  pass(viewport.name+": host report modal checkpoints and freezes the real frame, then restores explicit native pause",{frozen:stopped});
  await hunt(page).getByRole("button",{name:/^Lames, raccourci/}).click();await page.waitForTimeout(120);
  await shot(page,viewport.name+"-native-wristblades");
  const elapsedBeforeActions=(await live(page)).elapsed;
  await hunt(page).getByRole("button",{name:/^Scan, raccourci/}).click();await page.waitForTimeout(120);
  await hunt(page).locator("summary").filter({hasText:"Équipement et techniques"}).click();
  await hunt(page).getByRole("button",{name:/^Camouflage, raccourci/}).click();
  await hunt(page).getByRole("button",{name:/^Visible, raccourci/}).waitFor();
  const beforeActionPause=await hero(page);
  await hunt(page).getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();await paused.waitFor();
  const persisted=await waitCheckpoint(page,beforeActionPause.sequence);
  assert.equal(persisted.checkpoint.snapshot.checkpoint.player.cloaked,true);
  assert.equal(persisted.runId,runId);assert.deepEqual(persisted.hunter,hunter);
  assert(persisted.elapsed>=elapsedBeforeActions);
  await shot(page,viewport.name+"-native-equipment-paused",paused);
  pass(viewport.name+": native blade and scan controls are exercised; the real cloak state and equipment are persisted",{cloaked:true,sequence:persisted.sequence,elapsed:persisted.elapsed});
  await paused.getByRole("button",{name:"Suspendre et sauvegarder",exact:true}).click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).active.hero.suspended===true,key);
  await page.getByRole("button",{name:"Reprendre le raid sauvegardé",exact:true}).waitFor();
  const suspended=await archive(page),saved=suspended.active.hero,savedSnapshot=structuredClone(saved.checkpoint.snapshot);
  assert.equal(suspended.rav,startingRav);assert.equal(suspended.serial,serial);assert.deepEqual(saved.hunter,hunter);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),campaignKey),originalCampaign);
  await shot(page,viewport.name+"-native-suspended",page.locator('[data-war-hero-run]'));
  await page.reload({waitUntil:"domcontentloaded"});
  await restoreRealTabVisibility();
  const resume=page.getByRole("button",{name:"Reprendre le raid sauvegardé",exact:true});await resume.waitFor();
  const reloaded=await archive(page);assert.equal(reloaded.active.hero.runId,runId);assert.equal(reloaded.active.id,operationId);
  assert.equal(reloaded.rav,startingRav);assert.equal(reloaded.serial,serial);
  assert.deepEqual(reloaded.active.hero.checkpoint.snapshot,savedSnapshot);assert.deepEqual(reloaded.active.hero.hunter,hunter);
  await resume.click();await hunt(page).waitFor({timeout:180000});
  await paused.waitFor({timeout:180000});
  const resumed=await archive(page);assert.equal(resumed.active.hero.runId,runId);assert.equal(resumed.rav,startingRav);assert.equal(resumed.serial,serial);
  assert.deepEqual(resumed.active.hero.checkpoint.snapshot,savedSnapshot);
  const restoredPosition=await live(page),expected=savedSnapshot.checkpoint.player;
  assert(Number.isFinite(expected.width)&&Number.isFinite(expected.height),"The checkpoint must contain the actual native actor dimensions");
  assert(Math.abs(restoredPosition.x-(expected.x+expected.width/2))<.01);assert(Math.abs(restoredPosition.y-(expected.y+expected.height/2))<.01);
  assert.equal(restoredPosition.health,expected.health);assert.equal(restoredPosition.elapsed,saved.elapsed);
  await shot(page,viewport.name+"-native-restored-paused",paused);
  await paused.getByRole("button",{name:"Reprendre",exact:true}).click();await paused.waitFor({state:"hidden"});
  await page.waitForTimeout(350);const beforeFinalPause=await hero(page);
  await hunt(page).getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();await paused.waitFor();
  const continued=await waitCheckpoint(page,beforeFinalPause.sequence);
  assert.equal(continued.runId,runId);assert(continued.elapsed>saved.elapsed);
  const final=await archive(page);assert.equal(final.rav,startingRav);assert.equal(final.serial,serial);assert.equal(final.reports.length,0);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),campaignKey),originalCampaign);
  pass(viewport.name+": actual suspension, page reload and resume preserve position, HP, run, equipment and single RAV debit",{runId,sequence:continued.sequence,rav:startingRav,campaignSha256,nativeMissionCompleted:false});
  // Deliberately queue a genuine archive writer behind a real, read-only-in-effect
  // IDB readwrite transaction, then let native blur deliver a checkpoint while busy.
  // This is a bounded local concurrency probe, not a remote multiplayer simulation.
  await paused.getByRole("button",{name:"Reprendre",exact:true}).click();await paused.waitFor({state:"hidden"});
  await page.waitForTimeout(120);
  const beforeRecruitModal=await hero(page);
  await ops(page).locator('[data-war-command="recruitment"]').click();
  const recruitment=page.getByRole("dialog",{name:"Renforts de clan",exact:true});await recruitment.waitFor();
  await waitCheckpoint(page,beforeRecruitModal.sequence);
  const recruitChoice=recruitment.getByRole("combobox",{name:"Former un nouveau détachement",exact:true});
  await recruitChoice.selectOption("W3-U09");
  const optionText=await recruitChoice.locator('option:checked').innerText();
  const priceMatch=/·\s*(\d+)\s*RAV\s*$/.exec(optionText);assert(priceMatch,"Real source recruitment cost must be visible");
  const recruitPrice=Number(priceMatch[1]),beforeRecruit=await archive(page);
  assert.equal((beforeRecruit.pendingRecruits??[]).length,0);
  assert(beforeRecruit.rav>=recruitPrice);
  const queuedSequence=beforeRecruit.active.hero.sequence,queuedSnapshot=structuredClone(beforeRecruit.active.hero.checkpoint.snapshot);
  const recruitButton=recruitment.getByRole("button",{name:/^Recruter ·/});
  await recruitButton.evaluate(button=>new Promise((resolve,reject)=>{
    // Open the real connection before Playwright scrolls/waits for actionability.
    // The transaction itself starts only in the trusted capture phase of its click.
    const request=indexedDB.open("yautja.clan-war.v94.fences");
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      let active=false,started=false,heldAt=0,transaction=null,resolveStarted;
      window.__nativeArchiveProbeStarted=new Promise(done=>{resolveStarted=done;});
      window.__nativeArchiveProbeReceipt=null;
      window.__nativeArchiveProbeError=null;
      const detach=()=>{
        document.removeEventListener("click",onRecruitClick,true);
        window.removeEventListener("blur",onProbeBlur);
        document.removeEventListener("visibilitychange",onProbeVisibility);
      };
      const fail=error=>{
        const message=error instanceof Error?error.message:String(error);
        window.__nativeArchiveProbeError=message;
        active=false;detach();delete window.__releaseNativeArchiveProbe;
        resolveStarted({error:message});db.close();
      };
      const release=reason=>{
        if(!active)return;
        active=false;
        window.__nativeArchiveProbeReceipt={heldAt,releasedAt:Date.now(),reason};
        detach();delete window.__releaseNativeArchiveProbe;
      };
      // These listeners run after HuntCanvas's genuine native pause listeners.
      const onProbeBlur=event=>{if(event.isTrusted)release("trusted-blur");};
      const onProbeVisibility=event=>{if(event.isTrusted&&document.hidden)release("trusted-hidden");};
      const onRecruitClick=event=>{
        if(!(event.target instanceof Node)||!button.contains(event.target))return;
        document.removeEventListener("click",onRecruitClick,true);
        const capture={trusted:event.isTrusted,phase:event.eventPhase,capturedAt:Date.now()};
        if(!event.isTrusted){fail(new Error("The IDB probe requires the actual trusted recruitment click"));return;}
        try{
          // A document capture listener precedes the React production click
          // handler. Do not cancel, replace or redispatch that original event.
          transaction=db.transaction("intents","readwrite");
          const store=transaction.objectStore("intents");
          active=true;
          transaction.onerror=()=>fail(transaction.error??new Error("QA IDB read lock failed"));
          transaction.onabort=()=>fail(transaction.error??new Error("QA IDB read lock aborted"));
          transaction.oncomplete=()=>{detach();db.close();};
          const read=()=>{
            const get=store.get("__qa_native_archive_read_only_probe__");
            get.onerror=()=>fail(get.error??new Error("QA IDB read failed"));
            get.onsuccess=()=>{
              if(!started){started=true;heldAt=Date.now();resolveStarted({...capture,heldAt});}
              if(active)read();
            };
          };
          read();
        }catch(error){fail(error);}
      };
      window.__releaseNativeArchiveProbe=()=>{
        if(active)release("cleanup");
        else{detach();delete window.__releaseNativeArchiveProbe;db.close();}
      };
      document.addEventListener("click",onRecruitClick,true);
      window.addEventListener("blur",onProbeBlur);
      document.addEventListener("visibilitychange",onProbeVisibility);
      resolve(true);
    };
  }));
  try{
    await recruitButton.click();
    const beforeBlur=await page.evaluate(async key=>({
      started:await window.__nativeArchiveProbeStarted,
      world:JSON.parse(localStorage.getItem(key)),
      error:window.__nativeArchiveProbeError,
      held:typeof window.__releaseNativeArchiveProbe==="function"&&window.__nativeArchiveProbeReceipt===null,
    }),key);
    assert.equal(beforeBlur.error,null,"The real IDB holder must start without error");
    assert.equal(beforeBlur.started.trusted,true,"The actual recruitment click must start the holder");
    assert.equal(beforeBlur.started.phase,1,"The holder must start in document capture before the production click handler");
    const heldAt=beforeBlur.started.heldAt;
    assert(Number.isSafeInteger(heldAt)&&heldAt>=beforeBlur.started.capturedAt,"The hold clock starts at the first active real IDB get");
    assert.equal((beforeBlur.world.pendingRecruits??[]).length,0,"The actual recruitment writer must still await the held IDB transaction");
    assert.equal(beforeBlur.held,true,"The real IDB transaction must still be held before the genuine native pause event");
    await otherTab.bringToFront();
    await page.waitForFunction(()=>window.__nativeArchiveProbeReceipt!==null,null,{polling:50,timeout:3000});
    const released=await page.evaluate(()=>window.__nativeArchiveProbeReceipt);
    assert(["trusted-blur","trusted-hidden"].includes(released.reason),"Only the actual browser blur or hidden visibility event may release the exercised transaction");
    assert.equal(released.heldAt,heldAt);
    const heldFor=released.releasedAt-released.heldAt;
    assert(heldFor>=0&&heldFor<1500,"Release the real IDB transaction before the production writer timeout; actual hold "+heldFor+" ms");
    await page.bringToFront();
    await page.waitForFunction(({key,sequence})=>{
      const raw=JSON.parse(localStorage.getItem(key)||"null"),world=raw?.payload??raw;
      return world?.pendingRecruits?.length===1&&world.active?.hero?.sequence>sequence;
    },{key,sequence:queuedSequence});
    await waitCheckpoint(page,queuedSequence);
    assert.equal(await page.evaluate(()=>window.__nativeArchiveProbeError),null,"The real holder must complete without aborting");
    const afterRecruit=await archive(page),order=afterRecruit.pendingRecruits[0];
    assert.equal(order.unitId,"W3-U09");assert.equal(order.paidRav,recruitPrice);
    assert.equal(afterRecruit.rav,beforeRecruit.rav-recruitPrice);
    assert.equal(afterRecruit.active.hero.runId,runId);assert.deepEqual(afterRecruit.active.hero.hunter,hunter);
    assert(afterRecruit.active.hero.sequence>queuedSequence,"Native blur checkpoint must survive the occupied local writer");
    assert(afterRecruit.active.hero.elapsed>=beforeRecruit.active.hero.elapsed);
    assert.deepEqual(afterRecruit.active.hero.checkpoint.snapshot.checkpoint.player,queuedSnapshot.checkpoint.player);
    assert.equal(afterRecruit.reports.length,0);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),campaignKey),originalCampaign);
    await page.waitForTimeout(150);const stableRecruit=await archive(page);
    assert.equal(stableRecruit.pendingRecruits.length,1);assert.equal(stableRecruit.rav,beforeRecruit.rav-recruitPrice);
    await shot(page,viewport.name+"-native-queued-checkpoint",recruitment);
    pass(viewport.name+": a real recruitment writer queued by IDB preserves the later native blur checkpoint and one debit",{runId,heldForMs:heldFor,holdStartedBy:"trusted-recruitment-click-capture",releaseReason:released.reason,recruitedUnit:order.unitId,paidRav:recruitPrice,sequenceBefore:queuedSequence,sequenceAfter:afterRecruit.active.hero.sequence,scope:"Actual local Web Lock/IDB/UI only; no terminal native result or remote MP."});
  }finally{
    await page.evaluate(()=>window.__releaseNativeArchiveProbe?.()).catch(()=>{});
    await otherTab.close();
  }
  await recruitment.getByRole("button",{name:"Fermer : Renforts de clan",exact:true}).click();
  await paused.waitFor();await paused.getByRole("button",{name:"Suspendre et sauvegarder",exact:true}).click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).active.hero.suspended===true,key);
  await page.getByRole("button",{name:"Reprendre le raid sauvegardé",exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,"Native component host overflows viewport");
  scenarioRecords.push({viewport,campaignSha256,runId,operationId,startingRav,serial,savedSequence:saved.sequence,resumedSequence:continued.sequence,fixture:"synthetic-read-only-save",nativeCompletionQualified:false});
  await context.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
 assert.equal(git(["rev-parse","HEAD"]),sourceCommit);assert.equal(git(["diff","--name-only","--","app","public"]),"");
 assert(served.size>0);report.status="PASS";
}catch(error){report.status="FAIL";report.failure={message:error.message,stack:error.stack};throw error;}
finally{
 report.servedNativeAssets=[...served.values()];report.finishedAt=new Date().toISOString();
 await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
 await fs.copyFile(fileURLToPath(import.meta.url),path.join(out,"recipe-used.mjs"));
 console.log(JSON.stringify({status:report.status,checks:checks.length,captures:captures.length,httpErrors:httpErrors.length,out}));
 await browser?.close();if(online){server.closeAllConnections();await new Promise(ok=>server.close(ok));}
}
