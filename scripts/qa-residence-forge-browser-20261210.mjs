import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import http from "node:http";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright-core";
const root=fileURLToPath(new URL("../",import.meta.url));
const out=path.resolve(root,process.env.QA_OUTPUT_DIR ?? "outputs/qa-bible-continuation-20261210/residence-browser");
await fs.mkdir(out,{recursive:true});
await build({entryPoints:[path.join(root,"tests/browser/residence-forge-20261210.fixture.tsx")],bundle:true,minify:true,define:{"process.env.NODE_ENV":JSON.stringify("production")},format:"iife",platform:"browser",jsx:"automatic",outfile:path.join(out,"bundle.js"),logLevel:"silent"});
const pageHtml='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/bundle.css"><style>body{margin:16px;background:#131c18;color:#eee7d4;font:14px Arial}main{max-width:1000px}h1{font-size:20px}button{padding:10px;margin:6px;min-height:44px}.qa-controls{display:flex;flex-wrap:wrap}</style><div id="root"></div><script src="/bundle.js"></script>';
await fs.writeFile(path.join(out,"index.html"),pageHtml);
const server=http.createServer(async(req,res)=>{try{const pathname=new URL(req.url,"http://local").pathname;if(pathname==="/favicon.ico"){res.statusCode=204;res.end();return;}const f=path.join(out,pathname==="/"?"/index.html":pathname);res.setHeader("content-type",f.endsWith(".css")?"text/css":f.endsWith(".js")?"text/javascript":"text/html");res.end(await fs.readFile(f));}catch{res.statusCode=404;res.end("missing");}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const port=server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]}),results=[],errors=[];
try{
 for(const [width,height]of [[1280,900],[390,844]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(10000);
 await page.goto("http://127.0.0.1:"+port,{timeout:20000});await page.locator("[data-residence-forge-clan=CL7] button").click();
 const object=page.locator("[data-residence-forged-object-v1]");assert.equal(await object.count(),0);
 await page.locator('[data-residence-floorplan-room="P2"]').click();
 await page.locator('[data-residence-slot="memory-1"] button').click();
 await object.locator("svg").waitFor();assert.equal(await object.getAttribute("data-residence-forged-slot-v1"),"memory-1");
 const id=await object.getAttribute("data-residence-forged-object-v1"),bounds=await object.locator("svg").boundingBox();assert.ok(bounds.width>15&&bounds.height>20);
 const stage=await page.locator("#stage").boundingBox();assert.ok(bounds.y>=stage.y && bounds.y+bounds.height<=stage.y+stage.height,"the complete mounted piece fits the scene");
 await page.locator("#reload").click();assert.equal(await object.getAttribute("data-residence-forged-object-v1"),id);
 await page.locator("#stage").screenshot({path:path.join(out,"memory-"+width+".png")});
 await page.locator('[data-residence-floorplan-room="P3"]').click();await page.locator('[data-residence-slot="display"] button').click();
 assert.equal(await object.getAttribute("data-residence-forged-slot-v1"),"display");
 await page.locator("[data-residence-transfer]").click();await page.getByRole("button",{name:"Décrocher",exact:true}).click();
 assert.equal(await object.count(),0);await page.getByRole("button",{name:"Mettre dans le contenant",exact:true}).click();assert.equal(await object.count(),0);
 await page.locator("#threshold").click();await page.locator("[data-residence-depart]").click();
 await page.locator("#destination").click();assert.equal(await object.count(),0);await page.locator("[data-residence-arrive]").click();
 assert.equal(await object.getAttribute("data-residence-forged-form-v1"),"stored");assert.equal(await object.getAttribute("data-residence-forged-object-v1"),id);
 await page.locator("#stage").screenshot({path:path.join(out,"arrival-"+width+".png")});
 await page.locator("#reload").click();assert.equal(await object.getAttribute("data-residence-forged-form-v1"),"stored");
 await page.locator("#destination").click();assert.equal(await object.count(),0);
 results.push({width,height,identity:id,actions:["forge","place-memory","reload","place-display","prepare-transfer","unmount","pack","depart","arrive","reload-arrival","observe-old-house-empty"],mountedBounds:bounds,passed:true});
 await page.close();
 }
 assert.deepEqual(errors,[]);
 await fs.writeFile(path.join(out,"results.json"),JSON.stringify({scope:"production component and residence reducers on prepared rights/materials; not a natural campaign traversal",results,errors},null,2)+"\n");
 console.log(JSON.stringify({passed:results.length,viewports:results.map(r=>r.width),errors:errors.length,output:out}));
}catch(error){await fs.writeFile(path.join(out,"failure.json"),JSON.stringify({error:error.message,errors},null,2)+"\n");throw error;}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
