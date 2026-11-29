/** V142 real interactive HuntCanvas + native sidecar + two-tab resume.
 * This mounts the actual 12k-line production hunt engine with a seeded QA
 * campaign, but not GameClient's whole narrative/menu navigation. */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {resolve,sep,extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url));
const publicRoot=resolve(root,"public");
const output=resolve(root,"outputs/hunter-laser-optics");
const app=await build({
  absWorkingDir:root,entryPoints:["tests/browser/gauntlet-real-hunt-v142.fixture.tsx"],
  bundle:true,platform:"browser",format:"iife",jsx:"automatic",
  outfile:"real-hunt-v142.js",logLevel:"warning",write:false,
});
const js=app.outputFiles.find(x=>x.path.endsWith(".js"))?.contents;
const css=app.outputFiles.find(x=>x.path.endsWith(".css"))?.contents;
assert.ok(js&&css,"Actual HuntCanvas fixture bundles JS and real CSS modules");
const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>V142 Native HuntCanvas + V1 Save</title><style>body{margin:0;color:#e8faf0;background:#0d1720;font-family:system-ui}*{box-sizing:border-box}button{padding:7px 12px;min-height:40px}</style><link rel="stylesheet" href="/real-hunt-v142.css"></head><body><div id="root"></div><script src="/real-hunt-v142.js"></script></body></html>`;
const served=new Map(),bad=[];
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url??"/","http://127.0.0.1");
    const p=decodeURIComponent(url.pathname);
    if(p==="/"){res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(html);return;}
    if(p==="/real-hunt-v142.js"){res.writeHead(200,{"content-type":"text/javascript; charset=utf-8"});res.end(js);return;}
    if(p==="/real-hunt-v142.css"){res.writeHead(200,{"content-type":"text/css; charset=utf-8"});res.end(css);return;}
    if(p==="/favicon.ico"){res.writeHead(204);res.end();return;}
    if(p.startsWith("/game/")&&/\.(webp|svg|png|jpg|jpeg)$/.test(p)){
      const path=resolve(publicRoot,p.slice(1));
      if(!path.startsWith(publicRoot+sep)){res.writeHead(403);res.end();return;}
      try{
        const file=await readFile(path);
        const ext=extname(path),mime=ext===".svg"?"image/svg+xml":ext===".webp"?"image/webp":ext===".png"?"image/png":"image/jpeg";
        served.set(p,(served.get(p)||0)+1);
        res.writeHead(200,{"content-type":mime,"cache-control":"no-store"});
        res.end(file);
      }catch{
        // Sparse checkout excludes most unrelated gigabyte world art;
        // do NOT fake a successful film/biome asset or a gameplay claim.
        if(bad.length<250)bad.push(p);
        res.writeHead(404,{"content-type":"text/plain"});res.end("asset unavailable in sparse QA checkout");
      }
      return;
    }
    res.writeHead(404);res.end("Not found");
  }catch(e){res.writeHead(404);res.end(String(e));}
});
let browser,online=false;
const errors=[],checks=[];
function pass(name,detail){checks.push({name,status:"PASS",detail});}
async function installOpticalAudit(page) {
 await page.addInitScript(() => {
   const methods = CanvasRenderingContext2D.prototype;
   const originals = Object.fromEntries(["beginPath","arc","moveTo","lineTo","stroke","fill"].map(key=>[key,methods[key]]));
   const paths = new WeakMap();
   window.__laserPaint={rays:[],dots:[],reticles:[],ports:[]};
   const color="#3af090";
   const field=()=>document.querySelector('[data-laser-qa="hunt"]');
   methods.beginPath=function() {
     if(field())paths.set(this,{lines:[],arcs:[]});
     return originals.beginPath.apply(this,arguments);
   };
   for(const name of ["arc","moveTo","lineTo"]){
     methods[name]=function(...args){
       const path=paths.get(this);
       if(path) path[name==="arc"?"arcs":"lines"].push(args);
       return originals[name].apply(this,args);
     };
   }
   methods.stroke=function(){
     if(field()&&this.strokeStyle===color){
       const path=paths.get(this);
       if(path&&this.lineWidth===1.25&&path.lines.length===2&&window.__laserPaint.rays.length<90) window.__laserPaint.rays.push(path.lines);
       if(path?.arcs.some(arc=>arc[2]===18)&&window.__laserPaint.reticles.length<30) window.__laserPaint.reticles.push(path.arcs[0]);
     }
     return originals.stroke.apply(this,arguments);
   };
   methods.fill=function(){
     if(field()&&this.fillStyle===color){
       const arc=paths.get(this)?.arcs[0];
       if(arc?.[2]===2.1&&window.__laserPaint.dots.length<90) window.__laserPaint.dots.push(arc);
       if(arc?.[2]===1.2&&window.__laserPaint.ports.length<500) window.__laserPaint.ports.push(arc);
     }
     return originals.fill.apply(this,arguments);
   };
 });
 page.on("pageerror",e=>errors.push(e.message));
}
try{
 await mkdir(output,{recursive:true});
 await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok)});
 online=true;
 const address=server.address();assert.ok(address&&typeof address==="object");
 const origin=`http://127.0.0.1:${address.port}`;
 browser=await chromium.launch({channel:process.env.AUDIT_CHROME_CHANNEL||"chrome",headless:true});
 const ctx=await browser.newContext({viewport:{width:1350,height:900},locale:"fr-FR"});
 const page=await ctx.newPage();
 await installOpticalAudit(page);
 await page.goto(origin,{waitUntil:"domcontentloaded"});
 const input=page.locator("[data-hunter-laser-color]");
 const optic=page.locator("#laser-preview [data-hunter-laser-emitter]");
 const reticle=page.locator("#laser-preview [data-hunter-rig-reticle]");
 const beams=page.locator("#laser-preview [data-hunter-laser-beam]");
 const ship=page.locator('#laser-ship [data-physical-ship-hunter] [data-hunter-laser-emitter]');
 const expectColor=async(locator,hex)=>{
   await locator.waitFor({state:"attached"});
   await page.waitForFunction(({selector,hex})=>document.querySelector(selector)?.getAttribute("data-hunter-laser-hex")===hex,
    {selector:locator===ship?"#laser-ship [data-hunter-laser-emitter]":locator===reticle?"#laser-preview [data-hunter-rig-reticle]":"#laser-preview [data-hunter-laser-emitter]",hex});
 };
 const openLights=()=>page.getByRole("tab",{name:"Lumières",exact:true}).click();
 await openLights();
 assert.equal(await input.inputValue(),"#40efff");
 await expectColor(ship,"#40efff");
 await page.locator('[data-hunter-laser-preset="electric"]').click();
 assert.equal(await input.inputValue(),"#2989ff");
 await input.fill("#3af090");
 await expectColor(optic,"#3af090");
 await expectColor(reticle,"#3af090");
 assert.equal(await beams.count(),3);
 await page.locator("[data-hunter-laser-reset]").click();
 assert.equal(await input.inputValue(),"#2989ff");
 await input.fill("#3af090");
 await expectColor(optic,"#3af090");
 await expectColor(ship,"#40efff");
 await page.getByRole("button",{name:"Confirmer les couleurs"}).click();
 await page.getByText("Couleurs enregistrées dans la campagne.").waitFor();
 await expectColor(ship,"#3af090");
 await page.locator("#laser-preview").screenshot({path:resolve(output,"01-three-rays-from-mask.png")});
 await page.locator("#laser-ship").screenshot({path:resolve(output,"02-live-ship-mask-optic.png")});
 await page.getByRole("button",{name:"Basculer le biomasque"}).click();
 assert.equal(await optic.count(),0);
 assert.equal(await beams.count(),0);
 await page.reload({waitUntil:"domcontentloaded"});
 await expectColor(ship,"#3af090");
 await expectColor(reticle,"#3af090");
 await openLights();
 assert.equal(await input.inputValue(),"#3af090");
 pass("The actual workbench, physical ship deck and native save reuse one laser colour",{hex:"#3af090",rays:3,namedReset:"#2989ff"});
 await page.getByRole("region",{name:"Forge de qualification"}).getByRole("button",{name:"Partir en chasse",exact:true}).click();
 await page.getByRole("button",{name:"Commencer la chasse"}).click({timeout:45000});
 const canvas=page.locator("canvas").first();
 await canvas.scrollIntoViewIfNeeded();
 const box=await canvas.boundingBox();
 assert.ok(box);
 await page.mouse.move(box.x+box.width*0.72,box.y+box.height*0.46);
 await page.mouse.down({button:"right"});
 await page.waitForFunction(()=>{
   const p=window.__laserPaint;
   return p.rays.length>=3&&p.dots.length>=3&&p.reticles.length>0&&p.ports.length>=3;
 },null,{timeout:30000});
 const native=await page.evaluate(()=>window.__laserPaint);
 for(const [origin] of native.rays.slice(0,3))
   assert.ok(native.ports.some(port=>Math.hypot(port[0]-origin[0],port[1]-origin[1])<3),"Each hunt ray starts at one of the emitted mask ports");
 await page.screenshot({path:resolve(output,"03-native-hunt-laser.png")});
 await page.mouse.up({button:"right"});
 assert.deepEqual(errors,[]);
 pass("Live mask ports, three projected rays, and the aim reticle share a colour",{rays:native.rays.length,dots:native.dots.length,reticles:native.reticles.length});
 await writeFile(resolve(output,"report.json"),JSON.stringify({ checks, errors },null,2)+"\n");
 console.log(JSON.stringify({checks,errors}));
}finally{
 await browser?.close();
 if(online)await new Promise(ok=>server.close(ok));
}
