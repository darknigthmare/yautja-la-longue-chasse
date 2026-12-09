/** Browser contract QA for the original panel, access geometry and save writer.
 * Locations and old wounds are declared fixtures. This does not substitute for
 * a played GameClient itinerary or for an artistic 1:1 validation. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.resolve(root, process.env.YAUTJA_PROSTHETICS_QA_OUTPUT ?? "outputs/qa-player-prosthetics-panel-v1");
const saveKey = "qa-player-prosthetics-panel-v1";
const entry = `import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Panel from './app/game/ProstheticsWorkshopPanelV1';
import {defaultSave,writeSaveWithStatus,loadSaveWithStatus} from './app/game/save';
import {emptyPlayerProstheticsV1,recordPlayerSevereInjuryV1,transactPlayerProstheticsV1,playerProstheticsSavePatchV1} from './app/game/systems/playerProstheticsV1';
import {playerHomeworldWorkshopPresenceV1,playerShipWorkshopPresenceV1} from './app/game/systems/playerProstheticsAccessV1';
import {SHIP_INTERIOR_25D_ROOMS} from './app/game/systems/shipInterior25d';
import {HOMEWORLD_INTERIORS_V64} from './app/game/systems/homeworldInteriorsV64';
import {HOMEWORLD_BUILDINGS_V77} from './app/game/systems/homeworldWorldV77';
import {homeworldBuildingDoorwayV64} from './app/game/systems/homeworldGeometryV64';
const key=${JSON.stringify(saveKey)},owner='2026-12-08T10:00:00.000Z',at='2026-12-08T11:00:00.000Z';
const room=HOMEWORLD_INTERIORS_V64.find(x=>x.buildingId==='clan-lodge');
const point=room.points.find(x=>x.pointId==='medbay-service');
const building=HOMEWORLD_BUILDINGS_V77.find(x=>x.id==='clan-lodge');
function clinic(save){return {...save,homeworld:{...save.homeworld,locationV77:{version:1,layoutRevision:1,
ownerCreatedAt:save.createdAt,levelId:building.levelId,interiorId:'clan-lodge',
exterior:homeworldBuildingDoorwayV64(building).approach,local:{x:point.x,y:point.y+38}}}};}
function initial(){
 if(localStorage.getItem(key))return loadSaveWithStatus(localStorage,key).save;
 let save=clinic(defaultSave(owner));save.profile.clanMarks=80;
 let medical=emptyPlayerProstheticsV1(owner);
 medical=transactPlayerProstheticsV1(medical,{ownerCreatedAt:owner,now:at,clanMarks:80,isBadBlood:false,
 presence:playerHomeworldWorkshopPresenceV1(save)},{id:'declared-qa-risk',expectedRevision:0,action:'set-mode',mode:'severe'}).state;
 for(const [slot,severity] of [['right-arm','severed'],['torso','serious']])medical=recordPlayerSevereInjuryV1(medical,owner,
 {id:'declared-qa-'+slot,sessionId:'declared-qa-'+slot,missionId:'ruins-ancient-guardian',slot,source:'boss-finisher',severity,at},
 {confirmedSevere:true,protectedEncounter:false}).state;
 const written=writeSaveWithStatus({...save,prostheticsV1:medical},localStorage,key);
 if(!written.persisted)throw Error('Fixture write: '+written.failure);return written.save;
}
function Host(){
 const [save,setSave]=useState(initial),[station,setStation]=useState(sessionStorage.getItem('qa-station')??'remote');
 const presence=()=>station==='clan'?playerHomeworldWorkshopPresenceV1(save):station==='ship'
 ?playerShipWorkshopPresenceV1({roomId:'medical-bay',...SHIP_INTERIOR_25D_ROOMS['medical-bay'].station.approach}):{kind:'remote'};
 function command(command){
  const result=transactPlayerProstheticsV1(save.prostheticsV1,{ownerCreatedAt:save.createdAt,
   now:new Date().toISOString(),clanMarks:save.profile.clanMarks,isBadBlood:save.justice.declaration==='bad-blood',presence:presence()},command);
  const patch=playerProstheticsSavePatchV1(result,save.profile);if(!result.ok||!patch)return result;
  const written=writeSaveWithStatus({...save,...patch},localStorage,key);
  if(!written.persisted)return {ok:false,message:'Écriture refusée : '+written.failure};
  setSave(written.save);return {ok:true,message:result.message};
 }
 function place(next){sessionStorage.setItem('qa-station',next);setStation(next);}
 return <main><aside data-qa-scope='component'>Recette de composants : blessures et positions déclarées. Aucune navigation du monde simulée.
 <nav><button onClick={()=>place('remote')}>Hors du poste</button><button onClick={()=>place('ship')}>Fixture poste navire</button>
 <button onClick={()=>place('clan')}>Fixture poste clan</button></nav><output data-qa-presence={presence().kind}>{presence().kind}</output></aside>
 <Panel state={save.prostheticsV1} ownerCreatedAt={save.createdAt} clanMarks={save.profile.clanMarks}
 isBadBlood={save.justice.declaration==='bad-blood'} presence={presence()} onCommand={command}/></main>;
}
// Separate declared context fixtures exercise a still-mounted panel. Each
// campaign retains its own real writer/key; no consent state is injected.
function consentFixture(id){
 const storageKey=key+':consent:'+id;
 if(localStorage.getItem(storageKey))return loadSaveWithStatus(localStorage,storageKey).save;
 const save=clinic(defaultSave(id));save.profile.clanMarks=80;
 const written=writeSaveWithStatus(save,localStorage,storageKey);
 if(!written.persisted)throw Error('Consent fixture write: '+written.failure);return written.save;
}
function ConsentHost(){
 const [save,setSave]=useState(()=>consentFixture(owner)),[badBlood,setBadBlood]=useState(true),[refreshes,setRefreshes]=useState(0);
 function command(command){
  const result=transactPlayerProstheticsV1(save.prostheticsV1,{ownerCreatedAt:save.createdAt,
   now:new Date().toISOString(),clanMarks:save.profile.clanMarks,isBadBlood:badBlood,presence:playerHomeworldWorkshopPresenceV1(save)},command);
  const patch=playerProstheticsSavePatchV1(result,save.profile);if(!result.ok||!patch)return result;
  const written=writeSaveWithStatus({...save,...patch},localStorage,key+':consent:'+save.createdAt);
  if(!written.persisted)return {ok:false,message:'Écriture refusée : '+written.failure};
  setSave(written.save);return {ok:true,message:result.message};
 }
 function nextDossier(){const revision=save.prostheticsV1?.revision??0;command({id:'fixture-mode-'+revision,
  expectedRevision:revision,action:'set-mode',mode:'severe'});}
 return <main><aside data-qa-scope='consent'>Contexte déclaré : changements de dossier, de statut et de chasseur pendant la consultation.
 <nav><button onClick={()=>setRefreshes(n=>n+1)}>Fixture même devis</button>
 <button onClick={()=>setBadBlood(false)}>Fixture statut traditionaliste</button>
 <button onClick={nextDossier}>Fixture dossier suivant</button>
 <button onClick={()=>setSave(consentFixture(at))}>Fixture autre chasseur</button></nav>
 <output data-qa-consent-owner={save.createdAt} data-qa-consent-revision={save.prostheticsV1?.revision??0}>{refreshes}</output></aside>
 <Panel state={save.prostheticsV1} ownerCreatedAt={save.createdAt} clanMarks={save.profile.clanMarks}
 isBadBlood={badBlood} presence={playerHomeworldWorkshopPresenceV1(save)} onCommand={command}/></main>;
}
createRoot(document.getElementById('root')).render(new URLSearchParams(location.search).get('scenario')==='consent'?<ConsentHost/>:<Host/>);`;

const report = {
  scope: "Original React workshop panel, native ship/clan proximity resolvers, medical transaction and original campaign writer in a real browser. Declared wound, station and changing consent-context fixtures; no GameClient navigation, no played hunt, no art certification.",
  recordedAt: new Date().toISOString(), checks: [], errors: [], passed: false,
  limitations: ["The host supplies controlled station observations; it does not execute Homeworld/ship navigation or GameClient owner guards.",
    "The actual combat-to-save bridge is covered separately by native engine tests.",
    "This is esbuild delivery, not a Next production build/hydration check.",
    "No final anatomical loss or prosthesis visual has been certified."],
};
const check = (name, value, detail) => { report.checks.push({ name, passed: !!value, detail }); assert(value, name); console.log("PASS " + name); };
await mkdir(output, { recursive: true });
let browser, server, page;
try {
  const built = await build({ absWorkingDir: root, stdin: { contents: entry, resolveDir: root, loader: "tsx" },
    bundle: true, write: true, outdir: output, entryNames: "panel", platform: "browser", format: "esm",
    jsx: "automatic", target: "es2022", minify: true, metafile: true, logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' } });
  stop();
  const files = Object.keys(built.metafile.inputs).filter(file => file.startsWith("app/"));
  report.inputSha256 = Object.fromEntries(await Promise.all(files.map(async file => [file,
    createHash("sha256").update(await readFile(path.join(root, file))).digest("hex")])));
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/panel.css"><style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#080e0c;font-family:Arial,sans-serif;color:#eee}aside{max-width:1080px;margin:0 auto 20px;padding:14px;border:1px solid #b68b65}aside button{margin:10px;padding:8px}nav+output{display:block}</style></head><body><div id="root"></div><script type="module" src="/panel.js"></script></body></html>';
  server = createServer(async (req, res) => {
    if (req.url?.split("?")[0] === "/") { res.writeHead(200, { "Content-Type": "text/html" }).end(html); return; }
    const file = req.url === "/panel.js" ? "panel.js" : req.url === "/panel.css" ? "panel.css" : null;
    if (!file) { res.writeHead(404).end(); return; }
    try { const data = await readFile(path.join(output, file)); res.writeHead(200, { "Content-Type": file.endsWith("js") ? "text/javascript" : "text/css" }).end(data); }
    catch { res.writeHead(500).end(); }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const runtimeModule = process.env.YAUTJA_QA_CHROMIUM_PACKAGE ? createRequire(import.meta.url)(process.env.YAUTJA_QA_CHROMIUM_PACKAGE) : null;
  const runtime = runtimeModule?.default ?? runtimeModule;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", headless: true,
    args: runtime?.args ?? ["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => report.errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil: "domcontentloaded" });
  const panel = page.locator('[data-player-prosthetics-workshop="v1"]');
  await panel.waitFor();
  const disk = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  const initial = await disk();
  report.fixture = { owner: initial.createdAt, marks: initial.profile.clanMarks, honor: initial.profile.honor,
    rank: initial.profile.rankId, receiptCount: initial.prostheticsV1.receipts.length, mode: initial.prostheticsV1.mode,
    wounds: { rightArm: initial.prostheticsV1.limbs["right-arm"].condition, torso: initial.prostheticsV1.limbs.torso.condition } };
  await panel.getByRole("button", { name: /Bras droit/ }).click();
  const reconstruct = panel.getByRole("button", { name: "Poser une reconstruction · gratuit", exact: true });
  check("Remote fixture: the original panel refuses reconstruction outside native proximity", await reconstruct.isDisabled());
  await page.getByRole("button", { name: "Fixture poste navire", exact: true }).click();
  check("Ship fixture: the native geometry enables essential reconstruction", await reconstruct.isEnabled() &&
    await page.locator('[data-qa-presence="ship"]').isVisible());
  await reconstruct.click();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).prostheticsV1.limbs["right-arm"].prosthesis?.reason === "medical", saveKey);
  const repaired = await disk();
  check("Medical reconstruction is saved free, retains the lost natural arm and preserves honor/rank", repaired.prostheticsV1.limbs["right-arm"].condition === "missing" &&
    repaired.profile.clanMarks === initial.profile.clanMarks && repaired.profile.honor === initial.profile.honor &&
    repaired.profile.rankId === initial.profile.rankId && repaired.prostheticsV1.traditionalistStanding === 0 &&
    repaired.prostheticsV1.receipts.at(-1).locationId === "ship-medbay");
  await panel.getByRole("button", { name: /Tronc/ }).click();
  await panel.getByRole("button", { name: "Restaurer les fonctions · gratuit", exact: true }).click();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).prostheticsV1.limbs.torso.condition === "sound", saveKey);
  check("The second serious wound is treated through the original panel and writer", (await disk()).prostheticsV1.receipts.length === initial.prostheticsV1.receipts.length + 2);
  await panel.getByRole("button", { name: /Bras gauche/ }).click();
  await panel.getByRole("checkbox", { name: "Je choisis cette transformation et accepte ses conséquences.", exact: true }).check();
  const elective = panel.getByRole("button", { name: "Poser · 40 marques", exact: true });
  check("Ship fixture: elective implantation stays forbidden even with consent", await elective.isDisabled());
  await page.getByRole("button", { name: "Fixture poste clan", exact: true }).click();
  check("Clan fixture: native proximity enables the consented elective operation", await elective.isEnabled() &&
    await page.locator('[data-qa-presence="homeworld-interior"]').isVisible());
  await elective.click();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).profile.clanMarks === 40, saveKey);
  const transformed = await disk();
  check("Elective implant, one payment and local standing are persisted together without rank/honor loss", transformed.prostheticsV1.limbs["left-arm"].prosthesis?.reason === "elective" &&
    transformed.prostheticsV1.receipts.length === initial.prostheticsV1.receipts.length + 3 && transformed.prostheticsV1.traditionalistStanding === -4 &&
    transformed.profile.honor === initial.profile.honor && transformed.profile.rankId === initial.profile.rankId &&
    transformed.prostheticsV1.receipts.at(-1).locationId === "clan-lodge");
  await page.screenshot({ path: path.join(output, "clan-panel-result.png"), fullPage: true });
  await page.reload({ waitUntil: "domcontentloaded" });
  await panel.waitFor();
  const reloaded = await disk();
  check("Full browser reload preserves both reconstructions, scars, exact balance and receipts", JSON.stringify(reloaded.prostheticsV1) === JSON.stringify(transformed.prostheticsV1) && reloaded.profile.clanMarks === 40);
  await page.getByRole("button", { name: "Hors du poste", exact: true }).click();
  await panel.getByRole("button", { name: /Jambe gauche/ }).click();
  check("Leaving the declared station blocks further elective operations", await panel.getByRole("button", { name: "Poser · 40 marques", exact: true }).isDisabled() &&
    await page.locator('[data-qa-presence="remote"]').isVisible());

  await page.goto(`http://127.0.0.1:${server.address().port}/?scenario=consent`, { waitUntil: "domcontentloaded" });
  await panel.waitFor();
  const consent = panel.getByRole("checkbox", { name: "Je choisis cette transformation et accepte ses conséquences.", exact: true });
  const consentDisk = id => page.evaluate(storageKey => JSON.parse(localStorage.getItem(storageKey)), `${saveKey}:consent:${id}`);
  const consentOwner = "2026-12-08T10:00:00.000Z", nextOwner = "2026-12-08T11:00:00.000Z";
  await consent.check();
  await page.getByRole("button", { name: "Fixture même devis", exact: true }).click();
  check("An unchanged quote retains consent through a normal rerender", await consent.isChecked() && await elective.isEnabled());
  const beforeStatusChange = await consentDisk(consentOwner);
  await page.getByRole("button", { name: "Fixture statut traditionaliste", exact: true }).click();
  check("Ending the Bad Blood exemption clears consent before any payment or local sanction", !await consent.isChecked() && await elective.isDisabled() &&
    JSON.stringify(await consentDisk(consentOwner)) === JSON.stringify(beforeStatusChange));
  await page.screenshot({ path: path.join(output, "consent-quote-change.png"), fullPage: true });
  await consent.check();
  await page.getByRole("button", { name: "Fixture dossier suivant", exact: true }).click();
  const nextDossier = await consentDisk(consentOwner);
  check("A new clinical revision requires another review without altering limbs or balance", !await consent.isChecked() && await elective.isDisabled() &&
    nextDossier.prostheticsV1.revision === 1 && nextDossier.prostheticsV1.receipts.length === 1 &&
    nextDossier.prostheticsV1.limbs["left-arm"].prosthesis === null && nextDossier.profile.clanMarks === 80 && nextDossier.prostheticsV1.traditionalistStanding === 0);
  await consent.check();
  await page.getByRole("button", { name: "Fixture autre chasseur", exact: true }).click();
  const otherCampaign = await consentDisk(nextOwner);
  check("Switching the campaign owner cannot reuse the previous hunter's consent", !await consent.isChecked() && await elective.isDisabled() &&
    otherCampaign.createdAt === nextOwner && !otherCampaign.prostheticsV1 && otherCampaign.profile.clanMarks === 80);
  await consent.check();
  await elective.click();
  await page.waitForFunction(storageKey => JSON.parse(localStorage.getItem(storageKey)).profile.clanMarks === 40, `${saveKey}:consent:${nextOwner}`);
  const consentedCampaign = await consentDisk(nextOwner);
  check("Fresh consent applies only the new owner's reviewed price and local standing", consentedCampaign.prostheticsV1.receipts.length === 1 &&
    consentedCampaign.prostheticsV1.traditionalistStanding === -4 && consentedCampaign.profile.clanMarks === 40 &&
    consentedCampaign.profile.honor === otherCampaign.profile.honor && consentedCampaign.profile.rankId === otherCampaign.profile.rankId &&
    JSON.stringify(await consentDisk(consentOwner)) === JSON.stringify(nextDossier));
  check("No browser runtime exception", report.errors.length === 0, report.errors);
  report.passed = true;
} catch (error) {
  report.failure = error.message; process.exitCode = 1;
  if (page) { report.body = (await page.locator("body").innerText().catch(() => "")).slice(0, 10000);
    await page.screenshot({ path: path.join(output, "failure.png"), fullPage: true }).catch(() => {}); }
} finally {
  stop();
  await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, failure: report.failure, report: path.join(output, "report.json") }));
  await browser?.close();
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}
