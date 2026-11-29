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
const output=resolve(root,"outputs/dreads-bagues-v145");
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
    if(p.startsWith("/game/assets/")&&/\.(webp|svg|png|jpg|jpeg)$/.test(p)){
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
async function installDreadAudit(page) {
 await page.addInitScript(() => {
   const colouredLayers = new WeakSet();
   const originalPut = CanvasRenderingContext2D.prototype.putImageData;
   const originalDraw = CanvasRenderingContext2D.prototype.drawImage;
   window.__paintedDreadsInHunt = false;
   CanvasRenderingContext2D.prototype.putImageData = function (data, ...args) {
     if (data.width === 256 && data.height === 384) {
       let green = 0, magenta = 0, cyan = 0;
       for (let i = 0; i < data.data.length; i += 4) {
         const [r,g,b,a] = data.data.subarray(i,i+4);
         if (a < 130) continue;
         if (g > 130 && r < 95 && b < 120) green++;
         if (r > 110 && b > 130 && g < 85) magenta++;
         if (b > 135 && g > 110 && r < 105) cyan++;
       }
       if (green > 12 && magenta > 80 && cyan > 10) colouredLayers.add(this.canvas);
     }
     return originalPut.call(this,data,...args);
   };
   CanvasRenderingContext2D.prototype.drawImage = function (source,...args) {
     if (colouredLayers.has(source) && document.querySelector('[data-stage="mission"]')) window.__paintedDreadsInHunt = true;
     return originalDraw.call(this,source,...args);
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
 const ctx=await browser.newContext({viewport:{width:1280,height:900},locale:"fr-FR"});
 const page=await ctx.newPage();
 await installDreadAudit(page);
 await page.goto(origin+"?forge",{waitUntil:"domcontentloaded"});
 await page.getByRole("button",{name:"Dreads",exact:true}).click();
 const colors=page.locator('[data-hunter-pieces-v146] input[type=color]');
 const palette=["#c020d9","#10dfff","#10f92e"];
 for (let index=0;index<palette.length;index++) await colors.nth(index).fill(palette[index]);
 const portraits='#portrait canvas[data-piece-zones-v148="dreads"]';
 const resident='#worn canvas[data-piece-zones-v148="dreads"]';
 const inspect = async (selector) => {
   const canvas=page.locator(selector).first();
   await canvas.waitFor({state:"visible"});
   const count=await canvas.evaluate(image=>{
     const data=image.getContext("2d").getImageData(0,0,image.width,image.height).data;
     const n={ornaments:0,fibers:0,tips:0};
     for (let i=0;i<data.length;i+=4) {
       const [r,g,b,a]=data.subarray(i,i+4);
       if(a<130) continue;
       if(g>130&&r<95&&b<120)n.ornaments++;
       if(r>110&&b>130&&g<85)n.fibers++;
       if(g>110&&b>135&&r<105)n.tips++;
     }
     return n;
   });
   assert.ok(count.ornaments>12 && count.fibers>80 && count.tips>10,JSON.stringify(count));
   return count;
 };
 assert.equal(await page.locator(resident).count(),0,"The draft does not propagate to the worn save");
 const draft=await inspect(portraits);
 await page.locator("#portrait").screenshot({path:resolve(output,"01-dreads-preview.png")});
 await page.getByRole("button",{name:"Confirmer les couleurs"}).click();
 await page.getByText("Couleurs enregistrées dans la campagne.").waitFor();
 const homeworld=await inspect(resident);
 await page.reload({waitUntil:"domcontentloaded"});
 const restored=await inspect(resident);
 assert.deepEqual(restored,homeworld);
 await page.locator("#worn").screenshot({path:resolve(output,"02-worn-after-reload.png")});
 await page.getByRole("button",{name:"Partir en chasse"}).click();
 await page.getByRole("button",{name:"Commencer la chasse"}).click({timeout:45000});
 await page.waitForFunction(()=>window.__paintedDreadsInHunt===true,null,{timeout:24000});
 await page.screenshot({path:resolve(output,"03-dreads-in-hunt.png")});
 pass("V145 ringed choice, independently painted dreads, saved appearance and native HuntCanvas",{draft,homeworld,restored});
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({checks,errors}));
 await writeFile(resolve(output,"report.json"),JSON.stringify({checks,errors},null,2)+"\n");
}finally{
 await browser?.close();
 if(online)await new Promise(ok=>server.close(ok));
}
