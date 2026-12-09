/** Full HuntCanvas loading/retry plus its actual body painter in Chromium.
 * One discovery pass lists missing exact Git blobs; one batch fetch precedes
 * validation. Render-only pose copies never mutate the live hunt. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url)), out=resolve(root,"production/freeroam-continuation-v254/hunt-equipment");
await mkdir(out,{recursive:true});
const hash=bytes=>createHash("sha256").update(bytes).digest("hex"), source=await readFile(resolve(root,"app/game/HuntCanvas.tsx"),"utf8");
const marker="    const fixedStep = 1 / 60;";
assert.equal(source.split(marker).length,2,"one live Hunt lifecycle observation boundary");
const hook=`    window.__onHunterEquipmentHuntV254?.({get game(){return game;},get alive(){return alive;},get loaded(){return assetsLoaded;},assets,native:{drawHunterLayered,solvePlayerRigFrame,huntEquipmentUseV254,playerMeleeParry}});\n`;
const bundle=await build({absWorkingDir:root,entryPoints:["tests/browser/hunter-equipment-hunt-v254.fixture.tsx"],
  bundle:true,write:false,platform:"browser",format:"iife",jsx:"automatic",target:"es2022",metafile:true,
  outfile:"/tmp/yautja-hunt-equipment-v254/fixture.js",external:["/game/*","/assets/*"],logLevel:"silent",
  define:{"process.env.NODE_ENV":'"production"'},plugins:[{name:"readonly-hunt-observer",setup(builder){
    builder.onLoad({filter:/\/HuntCanvas\.tsx$/},()=>({loader:"tsx",resolveDir:resolve(root,"app/game"),contents:source.replace(marker,hook+marker)}));
  }}]});
const js=bundle.outputFiles.find(file=>file.path.endsWith(".js")),css=bundle.outputFiles.find(file=>file.path.endsWith(".css"));
assert.ok(js);
const sourceHashes=Object.fromEntries(await Promise.all([...new Set([...Object.keys(bundle.metafile.inputs)
  .filter(path=>!path.startsWith("node_modules/")),"app/game/HuntCanvas.tsx","scripts/qa-hunter-equipment-hunt-v254.mjs"])]
  .sort().map(async path=>[path,hash(await readFile(resolve(root,path)))])));
const tree=execFileSync("git",["ls-tree","-r","HEAD","--","public"],{cwd:root,encoding:"utf8",maxBuffer:24*1024*1024});
const tracked=new Map(tree.trim().split("\n").filter(Boolean).map(line=>{const [meta,path]=line.split("\t");return[path,meta.split(" ")[2]];}));
const objects=[...new Set(tracked.values())];
const checked=spawnSync("git",["--no-lazy-fetch","cat-file","--batch-check"],{cwd:root,encoding:"utf8",input:objects.join("\n")+"\n",maxBuffer:24*1024*1024});
assert.equal(checked.status,0,checked.stderr);
const present=new Set(checked.stdout.trim().split("\n").filter(line=>!line.endsWith(" missing")).map(line=>line.split(" ")[0]));
const requests=new Map(),missingDiscovery=new Set(),cache=new Map(),errors=[],captures=[],cases=[];
const report={schemaVersion:1,sourceCommit:execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(),
  workingTreeOverlay:true,sourceHashes,bundleSha256:hash(js.contents),hookSha256:hash(hook),browserExecuted:false,passed:false,
  scope:"Production HuntCanvas lifecycle; deliberate selected-image failure and retry; actual body renderer on disclosed copies of native/modular state.",
  limits:["Pose copies are staging for artwork comparisons, not a played campaign.","No artistic 1:1 certification.",
    "Camouflage alpha is checked pixel by pixel in desktop Chromium; other browsers and devices are outside this recipe."],
  errors,captures,cases};
let server,browser,failure,discovery=true,blocked=false;
const blockedSource="/assets/produced-arsenal/lasershot-detachable-claw-grip-v254.png";
const bodies=["native","observations-hornhead"];
const log=stage=>console.log(JSON.stringify({stage}));
try{
  server=createServer((request,response)=>{
    const path=new URL(request.url||"/","http://localhost").pathname;
    const send=(status,type,body="")=>{response.writeHead(status,{"Content-Type":type,"Cache-Control":"no-store"});response.end(body);};
    if(path==="/")return send(200,"text/html",'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hunt V254</title><link rel="stylesheet" href="/qa.css"><style>body{margin:18px;background:#102019;color:#e8e9df;font:15px Arial}button{font:inherit;cursor:pointer}.proof-images{display:flex;gap:12px}figure{margin:0;background:#263a2d}figcaption{padding:10px}canvas[data-proof-opaque],canvas[data-proof-cloak]{display:block;width:400px;height:420px}.hunt-screen{margin-top:24px}button:disabled{cursor:default}</style><div id="root"></div><script src="/qa.js"></script></html>');
    if(path==="/qa.js")return send(200,"text/javascript",js.contents);
    if(path==="/qa.css")return send(200,"text/css",css?.contents??"");
    if(path==="/favicon.ico")return send(204,"text/plain");
    if(blocked&&path===blockedSource){requests.set("injected:"+path,{path,status:503,intentional:true});return send(503,"text/plain");}
    const local=resolve(root,"public","."+decodeURIComponent(path));
    if(!local.startsWith(resolve(root,"public")+sep))return send(400,"text/plain");
    try{
      if(!cache.has(path)){
        const oid=tracked.get("public"+path);
        if(!existsSync(local)&&(!oid||!present.has(oid))){
          if(discovery&&oid)missingDiscovery.add(path);
          else if(!discovery)errors.push({kind:"missing-source",path});
          return send(404,"text/plain");
        }
        const bytes=existsSync(local)?readFileSync(local):execFileSync("git",["--no-lazy-fetch","cat-file","blob",oid],{cwd:root,maxBuffer:64*1024*1024});
        cache.set(path,bytes);requests.set(path,{path,bytes:bytes.length,sha256:hash(bytes),gitBlob:oid??null});
      }
      return send(200,({".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".ogg":"audio/ogg",".wav":"audio/wav"})[extname(path)]??"application/octet-stream",cache.get(path));
    }catch(error){errors.push({kind:"source-read",path,error:String(error)});return send(404,"text/plain");}
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,
    args:["--no-sandbox","--disable-dev-shm-usage","--no-zygote","--single-process","--disable-gpu"]});
  report.browserExecuted=true;
  const page=await browser.newPage({viewport:{width:1250,height:1000},deviceScaleFactor:1});
  page.on("pageerror",error=>errors.push({kind:"page",message:String(error)}));page.setDefaultTimeout(20000);
  const state=()=>page.evaluate(()=>window.hunterHuntQA.state());
  const ready=()=>page.waitForFunction(()=>window.hunterHuntQA?.state()?.loaded===true,undefined,{timeout:60000});
  const open=body=>page.goto(`http://127.0.0.1:${server.address().port}/?body=${body}`,{waitUntil:"networkidle",timeout:60000});
  const capture=async(name,locator=page.locator("[data-proof]"))=>{
    const path=resolve(out,name+".png");await locator.screenshot({path});
    captures.push({path:relative(root,path).split(sep).join("/"),sha256:hash(await readFile(path))});
  };
  log("discovering-exact-initial-hunt-sources");
  for(const body of bodies)await open(body);
  const missingObjects=[...new Set([...missingDiscovery].map(path=>tracked.get("public"+path)))];
  if(missingObjects.length){
    execFileSync("git",["fetch","--no-tags","--no-write-fetch-head","origin",...missingObjects],{cwd:root,stdio:"pipe",maxBuffer:16*1024*1024});
    for(const oid of missingObjects)present.add(oid);
  }
  report.prefetch={discoveredPaths:missingDiscovery.size,fetchedObjects:missingObjects.length};
  discovery=false;blocked=true;
  log("real-load-failure-no-time-or-resource-consumption");
  await open("native");
  await page.locator('[data-hunt-equipment-status-v254="error"]').waitFor();
  const failedBefore=await state();
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(300);
  await page.keyboard.up("KeyD");
  const failedAfter=await state();
  for(const key of ["elapsed","x","y","health","energy","stamina"])assert.equal(failedAfter[key],failedBefore[key],`loading gate preserves ${key}`);
  assert.equal(failedAfter.loaded,false);assert.equal(failedAfter.elapsed,0);
  assert.deepEqual(failedAfter.appearance,failedBefore.appearance);assert.deepEqual(failedAfter.inventory,failedBefore.inventory);
  await capture("01-hunt-selected-image-error",page.locator("[data-hunt-equipment-error-v254]"));
  blocked=false;
  await page.getByRole("button",{name:"Réessayer le chargement",exact:true}).click();
  await ready();
  assert.equal(await page.locator("[data-hunt-equipment-error-v254]").count(),0);
  const recovered=await state();assert.equal(recovered.elapsed,0);assert.deepEqual(recovered.appearance,failedBefore.appearance);
  assert.deepEqual(recovered.loadout,failedBefore.loadout);assert.deepEqual(recovered.inventory,failedBefore.inventory);
  cases.push({name:"real-image-error-and-retry",before:failedBefore,whileBlocked:failedAfter,recovered});
  await capture("02-hunt-retry-ready",page.locator(".hunt-screen"));
  for(const body of bodies){
    log("real-render-and-alpha-"+body);if(body!=="native")await open(body);await ready();
    for(const action of ["idle","run","guard","climb","extract","scan"])for(const facing of [-1,1]){
      const observation=await page.evaluate(([action,facing])=>window.hunterHuntQA.render(action,facing),[action,facing]);
      assert.ok(observation.pixels>4000);assert.ok(observation.opaquePixels>2000);
      assert.ok(observation.alphaError<=1,JSON.stringify(observation));assert.equal(observation.ghostPixels,0);
      const shield=observation.layers.find(layer=>layer.kind==="shield"),wrist=observation.layers.find(layer=>layer.kind==="wrist-computer");
      assert.equal(shield.state,action==="guard"?"deployed":"folded");
      assert.equal(wrist.state,action==="scan"||action==="extract"?.8:0);
      cases.push(observation);
      if(facing===1&&["idle","guard","climb","scan"].includes(action))await capture(`${body}-${action}`);
    }
  }
  assert.deepEqual(errors,[]);report.passed=true;log("passed");
}catch(error){failure=error;report.failure=String(error.stack??error);console.error(report.failure);}
finally{
  await browser?.close();await new Promise(resolve=>server?server.close(resolve):resolve());
  report.requests=[...requests.values()];report.finishedAt=new Date().toISOString();
  await writeFile(resolve(out,"report.json"),JSON.stringify(report,null,2)+"\n");
}
if(failure)process.exitCode=1;
