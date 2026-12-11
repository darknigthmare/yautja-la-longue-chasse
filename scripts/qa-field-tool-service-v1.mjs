import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import ts from "typescript";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const root=process.cwd(),out=path.resolve(process.env.QA_OUTPUT_DIR??"outputs/phase2-forge/browser");
const sourceCommit=execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
assert.match(sourceCommit,/^[a-f0-9]{40}$/,"the browser source is the exact checked-out Git commit");
const expectedSourceCommit=process.env.YAUTJA_FIELD_TOOL_SOURCE_COMMIT;
if(expectedSourceCommit)assert.equal(sourceCommit,expectedSourceCommit,"the field-tool recipe must exercise the declared source head");
await mkdir(out,{recursive:true});
const source=await readFile(path.join(root,"app/game/GameClient.tsx"),"utf8");
const ast=ts.createSourceFile("GameClient.tsx",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let expression;
function visit(node){
  if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.name.text==="performConservationActionV112")
    expression=node.initializer.arguments[0].getText(ast);
  ts.forEachChild(node,visit);
}
visit(ast);assert.ok(expression,"actual GameClient conservation callback");
const built=await build({entryPoints:[path.join(root,"tests/browser/field-tool-service-v1.fixture.tsx")],
  bundle:true,write:false,outdir:out,entryNames:"bundle",format:"esm",platform:"browser",jsx:"automatic",
  define:{"process.env.NODE_ENV":'"production"'},logLevel:"silent",loader:{".css":"css"},
  plugins:[{name:"actual-conservation-callback",setup(build){
    build.onResolve({filter:/^field-tool-host$/},()=>({path:"field-tool-host",namespace:"fixture"}));
    build.onLoad({filter:/.*/,namespace:"fixture"},()=>({loader:"tsx",resolveDir:path.join(root,"app/game"),contents:
      'import {startConservationV112,workConservationV112,pauseConservationV112,resumeConservationV112,repairFieldToolV112,archiveMountedSpecimenV112} from "./systems/harvestInventoryV112";\n'+
      'import {forgeReinforcedFieldToolV1} from "./systems/fieldToolForgeV1";\n'+
      'import {actFieldToolServiceV1} from "./systems/fieldToolServiceV1";\n'+
      'import {loadActiveHuntSave} from "./systems/activeHuntSave";\n'+
      'export function makeConservationCallback(h){const {saveRef,entry,screen,settingsOpen,archiveTransferBusy,archiveRecoveryIssue,campaignSaveBusy,activeHuntSessionRef,persistSocialProgress,readFieldToolPostV2}=h; return '+expression+';}'}));
  }}]});
const assets=new Map(built.outputFiles.map(file=>["/"+path.basename(file.path),file.text]));
const server=http.createServer((request,response)=>{
  const pathname=new URL(request.url,"http://localhost").pathname;
  if(pathname==="/"){response.setHeader("Content-Type","text/html");response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script type="module" src="/bundle.js"></script></html>');return;}
  if(assets.has(pathname)){response.setHeader("Content-Type",pathname.endsWith(".css")?"text/css":"text/javascript");response.end(assets.get(pathname));return;}
  response.writeHead(404);response.end();
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??"/usr/bin/google-chrome",headless:true,args:["--no-sandbox"]});
const report={source:sourceCommit,expectedSourceCommit:expectedSourceCommit??null,sourceIdentity:"git-checkout-head",host:"ConservationPanelV112 + extracted GameClient callback + native writer/localStorage",
  fullGameClient:false,preparedCorpseProximity:true,preparedNativeHomeworldPost:true,playedTravel:false,cases:[],errors:[]};
try{
  for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
    const context=await browser.newContext({viewport});const page=await context.newPage();
    page.on("pageerror",error=>report.errors.push(error.message));
    await page.goto("http://127.0.0.1:"+server.address().port);
    const summary=page.locator("[data-service-summary]");
    const state=async()=>summary.evaluate(element=>Object.fromEntries([...element.attributes].filter(a=>a.name.startsWith("data-")).map(a=>[a.name,a.value])));
    await page.locator('[data-field-forge-clan="CL7"] button').click();
    await page.waitForFunction(()=>document.querySelector("[data-service-summary]")?.getAttribute("data-status")==="working");
    let snap=await state();assert.equal(snap["data-ownership"],"true");assert.equal(snap["data-available"],"false");
    assert.equal(snap["data-purchase"],"already-owned");
    await page.locator("[data-guide-preparation-summary-v112]").click();
    await page.getByText("Ton Flaying Tool est déposé à la forge.",{exact:false}).waitFor({state:"visible"});
    await page.locator("[data-guide-preparation-summary-v112]").click();assert.equal(snap["data-stock"],"3");
    await page.getByRole("button",{name:"Refuser la prochaine écriture",exact:true}).click();
    await page.getByRole("button",{name:"Effectuer un geste de forge",exact:true}).click();
    await page.getByText(/Travail non confirmé/).waitFor();assert.equal((await state())["data-work"],"0");
    await page.getByRole("button",{name:"Perdre le prochain accusé",exact:true}).click();
    await page.getByRole("button",{name:"Effectuer un geste de forge",exact:true}).click();
    await page.waitForFunction(()=>document.querySelector("[data-service-summary]")?.getAttribute("data-work")==="1");
    await page.getByRole("button",{name:"Suspendre le travail sans perte",exact:true}).click();
    await page.waitForFunction(()=>document.querySelector("[data-service-summary]")?.getAttribute("data-status")==="paused");
    await page.getByRole("button",{name:"Tenter une ancienne écriture",exact:true}).click();
    await page.locator("[data-fixture-status]").filter({hasText:"Écriture ancienne refusée"}).waitFor();
    await page.locator("[data-field-tool-service-v1]").screenshot({path:path.join(out,"paused-"+viewport.width+".png")});
    await page.reload();await page.locator('[data-field-tool-service-v1="paused"]').waitFor();
    snap=await state();assert.equal(snap["data-work"],"1");assert.equal(snap["data-stock"],"3");
    await page.getByRole("button",{name:"Salle des trophées",exact:true}).click();
    assert.equal(await page.getByRole("button",{name:"Reprendre le travail sans frais",exact:true}).isDisabled(),true);
    await page.getByRole("button",{name:"Armurerie",exact:true}).click();
    await page.getByRole("button",{name:"Préparer la présence aux Forges",exact:true}).click();
    await page.getByText("Rejoins le poste de dépôt indiqué",{exact:false}).waitFor();
    assert.equal(await page.getByRole("button",{name:"Reprendre le travail sans frais",exact:true}).isDisabled(),true);
    await page.reload();await page.locator('[data-field-tool-service-v1="paused"]').waitFor();
    assert.equal(await page.getByRole("button",{name:"Reprendre le travail sans frais",exact:true}).isDisabled(),true);
    await page.getByRole("button",{name:"Préparer le retour chez l’artisan",exact:true}).click();
    await page.getByRole("button",{name:"Reprendre le travail sans frais",exact:true}).click();
    await page.getByRole("button",{name:"Effectuer un geste de forge",exact:true}).click();
    await page.getByRole("button",{name:"Effectuer un geste de forge",exact:true}).click();
    await page.locator('[data-field-tool-service-v1="ready"]').waitFor();
    await page.getByRole("button",{name:"Perdre le prochain accusé",exact:true}).click();
    await page.getByRole("button",{name:"Reprendre l’outil et poser le renfort",exact:true}).click();
    await page.locator('[data-field-tool-service-v1="received"]').waitFor();
    await page.reload();await page.locator('[data-field-tool-service-v1="received"]').waitFor();
    snap=await state();assert.equal(snap["data-ownership"],"true");assert.equal(snap["data-available"],"true");
    assert.equal(snap["data-stock"],"3");assert.equal(snap["data-condition"],"60");assert.equal(snap["data-work"],"3");
    await page.locator("[data-guide-preparation-summary-v112]").click();
    await page.getByText("Flaying Tool possédé · état 60/100",{exact:false}).waitFor({state:"visible"});
    await page.locator("[data-guide-preparation-summary-v112]").click();
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
    assert.equal(overflow,false,"no horizontal overflow");
    await page.locator("[data-field-tool-service-v1]").screenshot({path:path.join(out,"received-"+viewport.width+".png")});
    report.cases.push({viewport,status:"passed",checks:["deposit","ownership","availability","deposited-tool-hud","received-tool-hud","write-refused","lost-ack-gesture","pause","stale-write-refused","reload","remote-post-refused","different-native-post-refused","different-post-reload-refused","return-to-deposit-post","resume","three-gestures","lost-ack-receive","native-reload"],horizontalOverflow:overflow});
    await context.close();
    const legacyContext=await browser.newContext({viewport}),legacy=await legacyContext.newPage();
    legacy.on("pageerror",error=>report.errors.push(error.message));
    await legacy.goto("http://127.0.0.1:"+server.address().port+"/?legacy=1");
    await legacy.locator('[data-field-tool-service-v1="paused"]').waitFor();
    const takeover=legacy.getByRole("button",{name:"Reprendre cette commande ici",exact:true});
    assert.equal(await legacy.getByRole("button",{name:"Reprendre le travail sans frais",exact:true}).isDisabled(),true);
    await legacy.getByRole("button",{name:"Refuser la prochaine écriture",exact:true}).click();
    await takeover.click();await legacy.getByText(/Travail non confirmé/).waitFor();
    assert.equal(await takeover.isVisible(),true);
    await legacy.getByRole("button",{name:"Perdre le prochain accusé",exact:true}).click();
    await takeover.click();await legacy.locator("[data-field-tool-post-v2]").waitFor();
    await legacy.getByText("Origine de la commande non consignée",{exact:false}).waitFor();
    await legacy.reload();await legacy.locator('[data-field-tool-service-v1="paused"]').waitFor();
    assert.equal(await takeover.count(),0);
    await legacy.getByRole("button",{name:"Préparer la présence aux Forges",exact:true}).click();
    assert.equal(await legacy.getByRole("button",{name:"Reprendre le travail sans frais",exact:true}).isDisabled(),true);
    await legacy.getByRole("button",{name:"Préparer le retour chez l’artisan",exact:true}).click();
    await legacy.getByRole("button",{name:"Reprendre le travail sans frais",exact:true}).click();
    await legacy.getByRole("button",{name:"Effectuer un geste de forge",exact:true}).click();
    await legacy.getByRole("button",{name:"Effectuer un geste de forge",exact:true}).click();
    await legacy.getByRole("button",{name:"Reprendre l’outil et poser le renfort",exact:true}).click();
    await legacy.reload();await legacy.locator('[data-field-tool-service-v1="received"]').waitFor();
    const summaryLegacy=legacy.locator("[data-service-summary]");
    assert.equal(await summaryLegacy.getAttribute("data-stock"),"3");
    assert.equal(await summaryLegacy.getAttribute("data-work"),"3");
    assert.equal(await summaryLegacy.getAttribute("data-condition"),"60");
    assert.equal(await summaryLegacy.getAttribute("data-available"),"true");
    await legacy.locator("[data-field-tool-service-v1]").screenshot({path:path.join(out,"legacy-received-"+viewport.width+".png")});
    report.cases.push({viewport,status:"passed",journey:"unrecorded-origin-take-charge",
      checks:["explicit-choice-required","take-charge-write-refused","take-charge-lost-ack","origin-not-invented","bound-post-reload","different-post-refused","one-payment","retained-work","receive"]});
    await legacyContext.close();
  }
  assert.deepEqual(report.errors,[]);
}catch(error){report.failure=error.stack??String(error);throw error;}
finally{await writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2));await browser.close();await new Promise(resolve=>server.close(resolve));}
