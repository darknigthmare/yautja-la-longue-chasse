/** Actual group-order component + V115 simulation, desktop and touch.
 * Explicit in-memory fixture: does not certify GameClient or archive fencing. */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url));
const output=resolve(root,"outputs/qa-clan-war-rts-groups-20261202");
const bundle=await build({external:['/game/*'],absWorkingDir:root,entryPoints:["tests/browser/clan-war-rts-group-orders.fixture.tsx"],
 bundle:true,platform:"browser",format:"iife",jsx:"automatic",write:false,outfile:"groups.js",logLevel:"warning"});
const js=bundle.outputFiles.find(file=>file.path.endsWith(".js"))?.contents;
const css=bundle.outputFiles.find(file=>file.path.endsWith(".css"))?.contents;
assert.ok(js&&css,"Native component CSS and JS must compile");
const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ordres groupés RTS</title><link rel="stylesheet" href="/groups.css"><style>*{box-sizing:border-box}body{margin:0;padding:12px;background:#0d1915;color:#f0f3df;font:16px system-ui}main{max-width:1180px;margin:auto}.fixture-controls{display:flex;flex-wrap:wrap;gap:8px}.fixture-controls button{min-height:44px;padding:8px;max-width:100%;font:inherit}</style></head><body><div id="root"></div><script src="/groups.js"></script></body></html>';
const server=createServer((request,response)=>{
 const pathname=new URL(request.url??"/","http://localhost").pathname;
 if(pathname==="/"){response.writeHead(200,{"content-type":"text/html;charset=utf-8"});response.end(html);return;}
 if(pathname==="/groups.js"){response.writeHead(200,{"content-type":"text/javascript;charset=utf-8"});response.end(js);return;}
 if(pathname==="/groups.css"){response.writeHead(200,{"content-type":"text/css;charset=utf-8"});response.end(css);return;}
 if(pathname==="/favicon.ico"){response.writeHead(204);response.end();return;}
 response.writeHead(404);response.end("Not a fixture resource");
});
const checks=[],captures=[],errors=[];
const pass=(name,detail={})=>{checks.push({name,status:"PASS",detail});console.log("[RTS GROUP PASS] "+name);};
const read=async page=>JSON.parse(await page.getByTestId("rts-native-state").textContent());
const xy=actor=>actor.x+","+actor.y;
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
let browser,online=false;
const report={
 sourceCommit:execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(),
 scope:"Native group-order component, real V115 simulation and serializer; in-memory fixture, no GameClient or archive-fence claim.",
 humanArtReview:"not-recorded",canonicalOneToOne:"not-certified",checks,captures,errors,status:"RUNNING",
};
try{
 await mkdir(output,{recursive:true});
 await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});online=true;
 const address=server.address();assert.ok(address&&typeof address==="object");
 browser=await chromium.launch(process.env.AUDIT_CHROME_EXECUTABLE?
  {executablePath:process.env.AUDIT_CHROME_EXECUTABLE,headless:true}:
  {channel:process.env.AUDIT_CHROME_CHANNEL||"chrome",headless:true});
 for(const viewport of [{name:"desktop",width:1280,height:900},{name:"touch-390",width:390,height:844},{name:"touch-320",width:320,height:740}]){
  const context=await browser.newContext({locale:"fr-FR",viewport:{width:viewport.width,height:viewport.height},
   ...(viewport.name.startsWith("touch")?{isMobile:true,hasTouch:true}:{})});
  const page=await context.newPage();page.setDefaultTimeout(20000);
  page.on("pageerror",error=>errors.push(viewport.name+": "+error.message));
  await page.goto("http://127.0.0.1:"+address.port+"/",{waitUntil:"domcontentloaded"});
  const group=page.getByTestId("war-rts-group-orders");await group.waitFor();
  const origin=await read(page),boxes=group.getByRole("checkbox");
  assert.equal(await boxes.count(),4);
  for(let index=0;index<4;index++)assert.equal(await boxes.nth(index).isChecked(),true);
  pass(viewport.name+": four actual source-budgeted teams are selected",{teams:origin.active.teamIds});
  const column=group.getByRole("spinbutton",{name:"Colonne de rassemblement"});
  const row=group.getByRole("spinbutton",{name:"Ligne de rassemblement"});
  await column.fill("4");await row.fill("2");
  const confirm=group.getByRole("button",{name:"Confirmer le rassemblement"});
  assert.equal(await confirm.isEnabled(),true);
  await column.fill("0.5");assert.equal(await confirm.isDisabled(),true);
  assert.deepEqual(await read(page),origin,"Fractional preview cannot change live simulation");
  await column.fill("4");assert.equal(await confirm.isEnabled(),true);
  pass(viewport.name+": fractional coordinates are refused before confirmation");
  const grid=group.getByRole("grid",{name:"Choisir le point de rassemblement"});
  await grid.getByTestId("rts-rally-cell-4-2").click();
  assert.equal(await column.inputValue(),"4");assert.equal(await row.inputValue(),"2");
  assert.deepEqual(await read(page),origin,"A trusted tactical-map click is a preview, not an order");
  await grid.getByTestId("rts-rally-cell-4-2").focus();
  const scrollBeforeKeyboard=await page.evaluate(()=>({x:scrollX,y:scrollY}));
  await page.keyboard.press("ArrowRight");
  assert.deepEqual(await page.evaluate(()=>({x:scrollX,y:scrollY})),scrollBeforeKeyboard,"Grid navigation does not scroll the document");
  assert.ok(Number(await column.inputValue())>4,"Directional keyboard input chooses the next traversable cell");
  assert.deepEqual(await read(page),origin,"Arrow selection must not advance a tactical tick");
  await grid.getByTestId("rts-rally-cell-4-2").click();
  await boxes.nth(0).uncheck();await boxes.nth(2).uncheck();
  assert.deepEqual((await grid.getByTestId("rts-destination-badge").allTextContents()).sort(),["2","4"],
   "Destination badges keep the actual detachment numbers for a noncontiguous group");
  assert.deepEqual(await read(page),origin,"Selecting a smaller group is still only planning");
  await boxes.nth(0).check();await boxes.nth(2).check();
  pass(viewport.name+": noncontiguous group destinations keep the roster's real numbers");
  await group.getByRole("combobox",{name:"Doctrine de rassemblement"}).selectOption("cover");
  assert.match(await group.getByRole("status").textContent(),/position.*couvert/);
  assert.deepEqual(await read(page),origin,"Doctrine changes are local plans only");
  pass(viewport.name+": trusted map selection, roving keyboard and cover doctrine only preview the order");
  const previewDestinations=await group.locator("ol li strong").allTextContents();
  const physicalCoverCells=await grid.locator('button[data-ground="cover"]').evaluateAll(items=>items.map(item=>item.dataset.cell));
  await confirm.click();
  await page.waitForFunction(()=>Object.keys(JSON.parse(document.querySelector('[data-testid="rts-native-state"]').textContent).active.rts.orders).length===4);
  const ordered=await read(page);
  assert.equal(ordered.clock,origin.clock);assert.equal(ordered.active.tick,origin.active.tick);
  assert.equal(ordered.rav,origin.rav);assert.equal(ordered.serial,origin.serial);
  assert.deepEqual(ordered.active.rts.actors,origin.active.rts.actors);
  assert.equal(new Set(Object.values(ordered.active.rts.orders).map(xy)).size,4);
  assert.match(await page.getByTestId("fixture-feedback").textContent(),/Rassemblement ordonné/);
  assert.deepEqual(Object.values(ordered.active.rts.orders).map(order=>order.x+":"+order.y).sort(),previewDestinations.sort(),
   "The exact previewed cover formation reaches the actual battle orders");
  assert.ok(Object.values(ordered.active.rts.orders).some(order=>physicalCoverCells.includes(xy(order))),
   "The source terrain actually supplies covered destinations, rather than only a cover label");
  assert.equal(await group.getByRole("img").count(),1);
  pass(viewport.name+": one group confirmation installs four distinct destinations without an extra tick or RAV debit");
  await page.getByRole("button",{name:"Avancer un vrai tick RTS"}).click();
  const advanced=await read(page);
  assert.equal(advanced.clock,origin.clock+1);assert.equal(advanced.active.tick,origin.active.tick+1);
  assert.equal(advanced.rav,origin.rav);
  const live=advanced.active.rts.actors.filter(actor=>actor.hp>0);
  assert.equal(new Set(live.map(xy)).size,live.length);
  let moved=0;for(const old of origin.active.rts.actors.filter(actor=>actor.side==="ally")){
   const current=live.find(actor=>actor.teamId===old.teamId);assert.ok(current);
   assert.ok(distance(old,current)<=1);if(distance(old,current))moved++;
  }
  assert.ok(moved>0);
  pass(viewport.name+": next real tactical tick moves the ordered formations one cell at most");
  await page.getByRole("button",{name:"Relire l’état sérialisé"}).click();
  assert.deepEqual(await read(page),advanced);
  pass(viewport.name+": native serializer roundtrip preserves the real group orders");
  await page.getByRole("button",{name:"Verrouiller la préparation"}).click();
  assert.equal(await grid.locator("button:not(:disabled)").count(),0,"Every rally cell respects the same read-only state");
  assert.deepEqual(await read(page),advanced);
  await page.getByRole("button",{name:"Déverrouiller la préparation"}).click();
  pass(viewport.name+": the tactical map cannot change a read-only plan or bypass the field fence");
  await group.getByRole("combobox",{name:"Ordre",exact:true}).selectOption("hold");
  const defend=group.getByRole("button",{name:"Ordonner la défense du groupe"});
  assert.equal(await defend.isEnabled(),true);await defend.click();
  const held=await read(page);
  assert.equal(held.clock,advanced.clock);assert.equal(held.rav,advanced.rav);
  for(const actor of held.active.rts.actors.filter(actor=>actor.side==="ally")){
   assert.deepEqual(held.active.rts.orders[actor.teamId],{x:actor.x,y:actor.y,kind:"hold"});
  }
  pass(viewport.name+": group defence refers to actual current positions without free movement");
  await page.getByRole("button",{name:"Verrouiller la préparation"}).click();
  assert.equal(await defend.isDisabled(),true);
  for(let index=0;index<4;index++)assert.equal(await boxes.nth(index).isDisabled(),true);
  assert.deepEqual(await read(page),held);
  pass(viewport.name+": read-only group controls cannot confirm or alter the field");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true);
  if(viewport.name.startsWith("touch")){
   const touchTargets=await group.locator('button,select,input[type="number"],label:has(input[type="checkbox"])')
    .evaluateAll(items=>items.map(item=>({tag:item.tagName,height:item.getBoundingClientRect().height})));
   assert.ok(touchTargets.length>=6);
   assert.ok(touchTargets.every(item=>item.height>=44),JSON.stringify(touchTargets));
  }
  pass(viewport.name+": controls and route preview fit the viewport");
  const filename=viewport.name+"-confirmed-native-group.png",capturePath=resolve(output,filename);
  await group.screenshot({path:capturePath});const bytes=await readFile(capturePath);
  captures.push({path:filename,sha256:createHash("sha256").update(bytes).digest("hex"),
   viewport,status:"CAPTURED_UNREVIEWED_ART"});
  await context.close();
 }
 assert.deepEqual(errors,[],"No browser page errors");pass("No browser page errors");
 report.status="PASS";
}catch(error){report.status="FAIL";report.failure=error instanceof Error?error.stack:String(error);throw error;}
finally{
 await mkdir(output,{recursive:true});await writeFile(resolve(output,"report.json"),JSON.stringify(report,null,2)+"\n");
 if(browser)await browser.close();if(online)await new Promise(ok=>server.close(ok));
}
