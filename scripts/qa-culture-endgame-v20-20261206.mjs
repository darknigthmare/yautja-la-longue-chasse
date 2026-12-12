/** Real endgame panel, extracted GameClient callbacks and durable save path.
 * Campaign admission/honor changes are fixtures. The helper plays the hives,
 * defenses, fronts, Queen Mother and transmission before the browser scenarios.
 * This does not claim full campaign navigation or a browser memory playthrough. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import ts from "typescript";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { endgameHonorFixtureV20 } from "../tests/helpers/endgame-honor-fixture-v20.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = process.env.CULTURE_ENDGAME_QA_OUTPUT
  ? path.resolve(process.env.CULTURE_ENDGAME_QA_OUTPUT)
  : path.join(root, "outputs/qa-culture-v20-20261206/endgame/browser");
const hash = value => createHash("sha256").update(value).digest("hex");
const gameClient = await fs.readFile(path.join(root, "app/game/GameClient.tsx"), "utf8");
const ast = ts.createSourceFile("GameClient.tsx", gameClient, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function callback(name) {
  const found = [];
  const visit = node => {
    if (ts.isFunctionDeclaration(node) && node.name?.getText(ast) === name) found.push(node.getText(ast));
    else if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) found.push(node.initializer.arguments[0].getText(ast));
    else ts.forEachChild(node, visit);
  };
  visit(ast); assert.equal(found.length, 1, "production callback " + name); return found[0];
}
const callbacks = Object.fromEntries(["reconcileMimicryAttemptV276", "writeCampaignAfterMimicryV276", "reserveIntakeStateChangedV1", "trackReserveCaptureWriteV1", "persistSocialProgress", "elderRiteAvailable", "onEndgameCommandV213"].map(name => [name, callback(name)]));
const stages = endgameHonorFixtureV20();
const honor = (save, value) => ({ ...save, profile: { ...save.profile, honor: value } });
const seeds = { front: honor(stages.front, 17_999), extract: honor(stages.beforeExtract, 17_999),
  memoryStarted: stages.memoryStarted, memoryReady: honor(stages.memoryReady, 24_999) };
const entrySource = `
import React, {useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import EndgamePanel from './app/game/EndgamePanelV213';
import {actEndgameV213} from './app/game/systems/endgameV213';
import {endgameContextFromSaveV213 as endgameContextV213} from './app/game/systems/endgameCampaignV213';
import {getChronicleRank} from './app/game/systems/clanChronicle';
import {isExplorationMission} from './app/game/systems/explorationProgress';
import {tribunalBlocksChroniclePromotionV147} from './app/game/systems/honorTribunalV147';
import {confirmedMainlineYearV1} from './app/game/systems/galacticChronologyV1';
import {readPlanetaryClockV1} from './app/game/systems/planetaryClockV1';
import {activeLifeActivityV2} from './app/game/systems/lifeActivitiesV2';
import {historicalDepartureOnArrivalV1} from './app/game/systems/historicalDepartureV1';
import {inspectSpaceRoutesV159} from './app/game/systems/spaceRoutesV159';
import {temporalHistoricalSaveIntegrityV1, temporalDepartureWarningV1, temporalConsentMatchesV1,
  temporalWarningFingerprintV1, temporalDeparturePreflightBlockV1} from './app/game/systems/temporalDepartureWarningV1';

import {loadSaveWithStatus,writeSaveWithStatus as durableWrite,replaceSaveWithStatus,reconcileSaveWrite as durableReconcile} from './app/game/save';
import {retainUnchangedSaveReferencesV276} from './app/game/systems/mimicrySaveReferencesV276';
const seeds=${JSON.stringify(seeds)}, key='qa-culture-endgame-v20';
let rejectPrimary=false;
const storage={getItem:item=>localStorage.getItem(item),removeItem:item=>localStorage.removeItem(item),setItem:(item,value)=>{
  if(rejectPrimary&&item===key){rejectPrimary=false;throw Error('QA refused primary write');}localStorage.setItem(item,value);
}};
const writeSaveWithStatus=save=>durableWrite(save,storage,key);
const reconcileSaveWrite=(attempt,owner)=>durableReconcile(attempt,owner,storage,key);
const unavailableHunt=()=>{throw Error('This fixture has no active exploration hunt');};
const explorationWriteFailure=unavailableHunt,reconcileHuntWrite=unavailableHunt;
function replace(save){const result=replaceSaveWithStatus(save,storage,key);if(!result.persisted)throw Error(result.failure);return result.save;}
const loaded=loadSaveWithStatus(storage,key),initial=loaded.loaded?loaded.save:replace(structuredClone(seeds.front));
const snapshot=save=>({honor:save.profile.honor,state:save.endgameV213,context:endgameContextV213(save)});
function Fixture(){
  const [save,setSave]=useState(initial),saveRef=useRef(initial);
  const [failure,setSaveFailure]=useState(null),[notice,setToast]=useState('');
  const sessionAliveRef=useRef(true),activeHuntSessionRef=useRef(null),pendingSocialWriteRef=useRef(null);
  const mimicryWriteAttemptRefV276=useRef(null);
  const pendingTrophyCommitRef=useRef(null),pendingTerminalRunRef=useRef(null);
  const reserveCapturePendingUpdateRefV1=useRef(null);
  const planetaryWriteStateRefV1=useRef({pending:null}),planetaryWriterOwnsRefV1=useRef(false);
  const planetaryClockRefV1=useRef(readPlanetaryClockV1(initial.planetaryClockV1,initial.createdAt));
  const pendingTemporalProgressionRefV1=useRef(null),pendingTemporalRouteRefV1=useRef(null);
  const [temporalProgression,setPendingTemporalProgressionV1]=useState(null);
  const [captureWritePending,setReserveCaptureWritePendingV1]=useState(false);
  const reserveIntakeStateChangedV1=${callbacks.reserveIntakeStateChangedV1};
  const trackReserveCaptureWriteV1=${callbacks.trackReserveCaptureWriteV1};
  const entry={ownerCreatedAt:initial.createdAt},screen='clan-chronicle',gameFocusedV89=true;
  const settingsOpen=false,archiveTransferBusy=false,archiveRecoveryIssue=null,campaignSaveBusy=false,resumableHunt=null;
  const reconcileMimicryAttemptV276=${callbacks.reconcileMimicryAttemptV276};
  const writeCampaignAfterMimicryV276=${callbacks.writeCampaignAfterMimicryV276};
  const persistSocialProgress=${callbacks.persistSocialProgress};
  const elderRiteAvailable=${callbacks.elderRiteAvailable};
  const onEndgameCommandV213=${callbacks.onEndgameCommandV213};
  window.readEndgameHonorV20=()=>{const primary=localStorage.getItem(key);return{live:snapshot(saveRef.current),durable:snapshot(JSON.parse(primary)),primary,failure,captureWritePending,temporalProgression};};
  window.prepareEndgameHonorV20=name=>{
    rejectPrimary=false;pendingSocialWriteRef.current=null;trackReserveCaptureWriteV1(null);
    const next = replace(structuredClone(seeds[name]));
    planetaryClockRefV1.current = readPlanetaryClockV1(next.planetaryClockV1, next.createdAt);
    saveRef.current = next; setSave(next); setSaveFailure(null);
  };
  window.setEndgameHonorV20=honor=>{const current=saveRef.current,next=replace({...current,profile:{...current.profile,honor}});saveRef.current=next;setSave(next);};
  window.rejectEndgameWriteV20=()=>{rejectPrimary=true;};
  window.commandEndgameHonorV20=onEndgameCommandV213;
  return <main data-fixture-ready={JSON.stringify([save.profile.honor,save.endgameV213.queenMother.phase,save.clanShipOperations?.longMemory?.longMemorySuccess])}><header><h1>Épreuves de fin de jeu · contrôle V20</h1><p>Honneur préparé : <span data-fixture-honor>{save.profile.honor}</span></p></header>
    <EndgamePanel state={save.endgameV213} ctx={endgameContextV213(save)} disabled={false} onCommand={onEndgameCommandV213}/>
    {notice&&<p role="status">{notice}</p>}</main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;
const bundle = await build({external:['/game/*'], absWorkingDir: root, stdin: { contents: entrySource, resolveDir: root, loader: "tsx", sourcefile: "culture-endgame-v20-fixture.tsx" },
  outfile: "culture-endgame-v20.js", bundle: true, write: false, metafile: true, format: "esm", platform: "browser", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"development"' }, logLevel: "silent" });
const sourceFiles = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith("node_modules/") && file !== "culture-endgame-v20-fixture.tsx"),
  "app/game/GameClient.tsx", "tests/helpers/endgame-honor-fixture-v20.mjs", "tests/helpers/long-memory-r2-m055.mjs",
  "tests/helpers/elder-workshop-fixture-v172.mjs", "tests/helpers/clan-ship-trophy-hearing-fixture.mjs", "scripts/qa-culture-endgame-v20-20261206.mjs",
  "public/game/xeno-prime/berceau-v1/sprites/personnages/059_matriarche_intacte.png"])].sort();
const hashes = () => Promise.all(sourceFiles.map(async file => [file, hash(await fs.readFile(path.resolve(root, file)))])).then(Object.fromEntries);
const report = { scope: "Real EndgamePanel/EarthDuelScene/QueenDescentScene, common campaign context, extracted GameClient availability/command/persistSocialProgress and actual writer/reconciliation/reader.",
  fixtures: "Rank, mission receipts, honor changes, reserve survey and prior captive are admitted. Helpers play workshop, Oseris return, successor trial, five total hives, foundation, nine defenses, fronts, Queen Mother and memory handover. Browser starts at prepared encounter/decision states.",
  limits: "No full GameClient navigation, regional campaign traversal or browser playthrough of the preceding admission/transmission. No artistic validation.",
  startedAt: new Date().toISOString(), passed: false, checks: [], errors: [], missingAssets: [], layout: [], screenshots: [],
  sourceSha256: await hashes(), callbackSha256: Object.fromEntries(Object.entries(callbacks).map(([name, source]) => [name, hash(source)])) };
report.sourceSha256["app/game/GameClient.tsx"] = hash(gameClient);
await fs.mkdir(output, { recursive: true });
const generated = new Map(bundle.outputFiles.map(file => [path.basename(file.path), file.contents]));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/culture-endgame-v20.css"><style>body{margin:0;background:#050b0e;color:#e8dcc5;font:16px sans-serif}main{max-width:1000px;margin:auto}header{padding:1rem}header h1{font-size:1.3rem}button{font:inherit}</style><div id="root"></div><script type="module" src="/culture-endgame-v20.js"></script></html>';
const server = http.createServer(async(req,res) => {
  const pathname = new URL(req.url,"http://127.0.0.1").pathname;
  if(pathname === "/"){res.setHeader("content-type","text/html");return res.end(html);}
  if(pathname === "/favicon.ico"){res.statusCode=204;return res.end();}
  const file=pathname.slice(1);if(generated.has(file)){res.setHeader("content-type",file.endsWith(".css")?"text/css":"text/javascript");return res.end(generated.get(file));}
  try{
    const asset=path.resolve(root,"public","."+pathname);
    if(!asset.startsWith(path.resolve(root,"public")+path.sep)){res.statusCode=404;return res.end();}
    const bytes=await fs.readFile(asset);res.setHeader("content-type",asset.endsWith(".png")?"image/png":"application/octet-stream");res.end(bytes);
  }catch{res.statusCode=404;res.end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
  report.browserVersion=browser.version();
  for(const width of [1100,390]){
    const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,reducedMotion:"reduce"});
    const page=await context.newPage(),panel=page.locator("[data-endgame-v213]");
    page.on("pageerror",error=>report.errors.push({width,kind:"pageerror",message:error.message}));
    page.on("console",message=>{if(message.type()==="error")report.errors.push({width,kind:"console",message:message.text()});});
    page.on("response",response=>{if(response.status()>=400)report.missingAssets.push({width,status:response.status(),url:response.url()});});
    page.on("requestfailed",request=>report.errors.push({width,kind:"request",message:request.failure()?.errorText}));
    const read=()=>page.evaluate(()=>window.readEndgameHonorV20());
    const activate=async locator=>{if(width===390)await locator.tap();else{await locator.focus();await locator.press("Enter");}};
    const check=label=>report.checks.push({width,label,passed:true});
    const prepare=async name=>{
      await page.evaluate(value=>window.prepareEndgameHonorV20(value),name);
      const seed=seeds[name],expected=JSON.stringify([seed.profile.honor,seed.endgameV213.queenMother.phase,seed.clanShipOperations?.longMemory?.longMemorySuccess]);
      await page.waitForFunction(value=>document.querySelector('main')?.getAttribute('data-fixture-ready')===value,expected);
    };
    const setHonor=async value=>{await page.evaluate(h=>window.setEndgameHonorV20(h),value);await page.waitForFunction(h=>document.querySelector('[data-fixture-honor]').textContent===String(h),value);};
    const reload=async()=>{await page.reload();await panel.waitFor();};
    const layout=async scenario=>{const measure=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));
      report.layout.push({width,scenario,...measure,overflow:measure.document>measure.viewport});assert.equal(measure.document>measure.viewport,false);};
    const screenshot=async(file,locator)=>{const destination=path.join(output,file);await locator.screenshot({path:destination});report.screenshots.push({file,width,sha256:hash(await fs.readFile(destination))});};
    await page.goto("http://127.0.0.1:"+server.address().port);await panel.waitFor();
    const front=await read(),frontPanel=page.locator('[data-endgame-encounter="qm-front"]');
    assert.equal(await frontPanel.locator("button:not(:disabled)").count(),0);
    await page.locator("#endgame-title").click();await page.keyboard.press("g");
    assert.equal((await read()).primary,front.primary);
    assert.equal((await page.evaluate(()=>window.commandEndgameHonorV20({type:"qm-front",action:"parry"}))).ok,false);
    check("Below 18000 the front rejects keyboard and direct production callback actions without mutation");
    await reload();assert.deepEqual((await read()).live,front.live);
    await layout("suspended front");
    if(width===1100)await screenshot("1100-adjudicator-suspended.png",page.locator('[data-endgame-trial="adjudicator"]'));
    await setHonor(18_000);
    if(width===1100){await page.locator("#endgame-title").click();await page.keyboard.press("g");}
    else await activate(frontPanel.getByRole("button",{name:"Parer la charge",exact:true}));
    await page.waitForFunction(()=>window.readEndgameHonorV20().live.state.queenMother.view.opening);
    check("At 18000 the same front resumes through keyboard or touch");

    await prepare("extract");const extract=page.getByRole("button",{name:"Remonter et archiver",exact:true});
    assert.equal(await extract.isDisabled(),true);const descent=await read();
    const refused=await page.evaluate(()=>{const s=window.readEndgameHonorV20().live.state;return window.commandEndgameHonorV20({type:"qm-descent",action:"extract",revision:s.queenMother.descent.revision});});
    assert.equal(refused.ok,false);assert.equal((await read()).primary,descent.primary);
    await setHonor(18_000);const ready=await read();await page.evaluate(()=>window.rejectEndgameWriteV20());
    await activate(extract);assert.equal((await read()).primary,ready.primary);assert.deepEqual((await read()).live,ready.live);
    assert.match(await panel.innerText(),/Le geste attend la confirmation de sauvegarde/);
    check("Final extraction remains locked below 18000; a refused write grants no Adjudicator title");
    assert.equal(await extract.isDisabled(),true,"the original gesture stays disabled while its exact command awaits retry");
    const retry=panel.locator('[data-reserve-write-retry]');assert.equal(await retry.isVisible(),true);
    await activate(retry);await page.waitForFunction(()=>window.readEndgameHonorV20().live.state.adjudicator);
    const acquired=await read();await reload();assert.deepEqual((await read()).live,acquired.live);
    check("Retry commits the actual extraction and acquired Adjudicator title once, surviving reload");

    await prepare("memoryStarted");const vision=page.getByRole("button",{name:"Recevoir la vision du Philosopher",exact:true});
    assert.equal(await vision.isDisabled(),true);assert.match(await page.locator('[data-endgame-trial="philosopher"]').innerText(),/Achève la transmission de la longue mémoire/);
    const partial=await read();assert.equal(partial.live.honor,25_000);assert.equal(partial.live.context.longMemory,false);
    assert.equal((await page.evaluate(()=>window.commandEndgameHonorV20({type:"philosopher-vision"}))).ok,false);
    assert.equal((await read()).primary,partial.primary);
    check("A real started but unfinished memory record cannot grant Philosopher even at 25000");
    await prepare("memoryReady");assert.equal(await vision.isDisabled(),true);
    assert.match(await page.locator('[data-endgame-trial="philosopher"]').innerText(),/Honneur : 24999 \/ 25000/);
    await layout("Philosopher below threshold with complete transmission");
    if(width===390)await screenshot("390-philosopher-suspended.png",page.locator('[data-endgame-trial="philosopher"]'));
    await setHonor(25_000);await activate(vision);await page.waitForFunction(()=>window.readEndgameHonorV20().live.state.philosopher);
    check("Only completed transmission and restored 25000 honor allow the vision");
    await setHonor(0);const held=await read();await reload();assert.deepEqual((await read()).live,held.live);
    assert.match(await page.locator("#endgame-title").innerText(),/Adjudicator.*Philosopher/i);
    check("Both acquired titles remain after honor falls to zero and after reload");
    await layout("acquired titles at zero honor");await context.close();
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.missingAssets,[]);
  report.endingSourceSha256=await hashes();report.changedSourcesDuringRun=sourceFiles.filter(file=>report.sourceSha256[file]!==report.endingSourceSha256[file]);
  assert.deepEqual(report.changedSourcesDuringRun,[]);report.passed=true;
}catch(error){report.failure={name:error.name,message:error.message,stack:error.stack};throw error;
}finally{report.finishedAt=new Date().toISOString();await fs.writeFile(path.join(output,"report.json"),JSON.stringify(report,null,2)+"\n");
  if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,sources:sourceFiles.length,screenshots:report.screenshots,
  errors:report.errors,missingAssets:report.missingAssets,layout:report.layout},null,2));
