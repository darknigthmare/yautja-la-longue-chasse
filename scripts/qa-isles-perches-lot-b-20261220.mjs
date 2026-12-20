#!/usr/bin/env node
/** The Isles · lot B. Load the full game fixture used by lot AP.
 * Run node scripts/qa-isles-perches-lot-b-20261220.mjs with Chromium and the project dependencies installed.
 * Discover generated structures, place the hunter on their ground ring once,
 * then climb with the keyboard. No simulated clock, grapple or summit placement.
 */
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {readFile, writeFile, stat, mkdir} from "node:fs/promises";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");

const out = resolve(root,"outputs/perches");
await mkdir(out,{recursive:true});
const data = async file => JSON.parse(await readFile(resolve(root,"app/game/data",file+".json"),"utf8"));
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")), css = bundle.outputFiles.find(f => f.path.endsWith(".css"));
const cache = new Map();
async function asset(url) {
  const local = resolve(root, "public" + url);
  try { if ((await stat(local)).isFile()) return readFile(local); } catch {}
  if (cache.has(url)) return cache.get(url);
  let bytes = null; try { bytes = execFileSync("git", ["-C", root, "show", "HEAD:public" + url], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"]}); } catch {}
  cache.set(url, bytes); return bytes;
}
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".wav": "audio/wav"};
const server = createServer(async (rq, res) => {
  const url = decodeURIComponent((rq.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const bytes = await asset(url); if (!bytes) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": types[extname(url)] ?? "application/octet-stream"}); res.end(bytes); return; }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"}); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const {port}=server.address();

const report = {schema:1,date:new Date().toISOString().slice(0,10),startedAt:new Date().toISOString(),renderer:"Chromium headless, WebGL via SwiftShader",viewport:"960x540@1",seed:(await data("islesArchipelagoV1")).seed,
  sourceCommit:execFileSync("git",["-C",root,"rev-parse","HEAD"],{encoding:"utf8"}).trim(),
  keys:["KeyS"],hooks:["ground","mapTileAt","place at foot","calm","quietCordon","forceWeather"],
  steps:[],checks:{},captures:[],errors:[]};
let browser,page;
const wait=ms=>page.waitForTimeout(ms);
const q=(fn,value)=>page.evaluate(([source,arg])=>new Function("q","arg","return ("+source+")(q,arg)")(window.__islesV1,arg),[fn.toString(),value]);
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,
    args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox","--disable-dev-shm-usage"]});
  report.browser=browser.version();
  page=await browser.newPage({viewport:{width:960,height:540}});
  page.on("pageerror",error=>report.errors.push(String(error).slice(0,300)));
  await page.goto("http://127.0.0.1:"+port+"/");
  await page.locator("[data-isles-start=world]").click({timeout:60000});
  await page.waitForFunction(()=>window.__islesV1?.living?.(),null,{timeout:120000});
  await wait(2500);
  await q(q=>{q.forceWeather("clair");q.quietCordon(true);});
  const mod = await build({absWorkingDir:root,entryPoints:["app/game/isles/islesVerticaliteV1.ts"], bundle:true, write:false, format:"esm", platform:"node"});
  const G = await import('data:text/javascript;base64,'+Buffer.from(mod.outputFiles[0].text).toString('base64'));
  const {structures,tileMeters:T}=await data("islesVerticaliteV1");
  const {sites,width,depth}=await q(q=>q.archipelago());
  for(const id of ['antenne','eolienne','pylone']){
    report.checks[id]=false;
    try {
      const spec=structures[id],i=Object.keys(structures).indexOf(id),cells=[],c=spec.celluleTuiles;
      if(spec.ligne){
        for(let z=0;z<depth;z+=spec.ligne.bandeTuiles){
          const l=G.islesVerticaliteLigneV1(spec,i,0,z,report.seed);
          if(l)for(let x=l.ax;x<width;x+=spec.ligne.espacementTuiles)cells.push([x,l.row]);
        }
      }else for(const s of sites.filter(s=>spec.stamps.includes(s.stamp))){
        for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
          const a=G.islesVerticaliteAnchorV1(spec,i,Math.floor(s.x/T)+dx*c,Math.floor(s.z/T)+dz*c,report.seed);
          if(a)cells.push(a);
        }
      }
      const p=await q((q,{spec,cells,T})=>{
        const r=spec.rayonTuiles;
        for(const [tx,tz] of cells){
          const x=(tx+.5)*T,z=(tz+.5)*T,foot=z-(r+1)*T;
          const t=q.ground(x,z);
          if(!t?.prop||![spec.prop,spec.propFin].includes(t.prop)||t.kind!=='crate')continue;
          const base=q.ground(x,foot).height;
          if(Math.abs(t.height-base-spec.hauteur)<1e-6&&base>=0)return {tx,tz,r,x,z,foot,base,top:t.height,prop:t.prop};
        }
      },{spec,cells,T});
      if(!p?.prop)throw Error(id+" absent "+JSON.stringify(p));
      // KeyS follows a diagonal with the camera at rotation zero. Approach
      // the one-tile turbine from the north-west to land inside its footprint.
      await q((q,p)=>{q.calm();q.place(p.x-(p.r===0?1.5:.5),p.foot,p.base);},p);
      await wait(1200);
      const start=await q((q,p)=>({x:q.actor().x,y:q.actor().y,z:q.actor().z,stance:q.actor().grounded,top:q.mapTileAt(p.x,p.z).height,rotation:q.rotation()}),p);
      if(start.y!==p.base||!start.stance||start.top!==p.top||start.rotation!==0)throw Error(id+" pied "+JSON.stringify({p,start}));
      await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();
      let ascent;
      await page.keyboard.down("KeyS");
      try {
        ascent=await (await page.waitForFunction(p=>{const a=window.__islesV1.actor();return a.climbing&&a.y>p.base&&a.y<p.top?{y:a.y,climbing:a.climbing}:null;},p,{timeout:45000})).jsonValue();
        await page.waitForFunction(top=>{const a=window.__islesV1.actor();return a.grounded&&a.y===top;},p.top,{timeout:180000});
      } finally {await page.keyboard.up("KeyS");}
      await wait(550);
      const actor=await q(q=>{const {x,y,z,grounded}=q.actor();return {x,y,z,grounded};});
      const hud=await page.locator('[data-isles-hud-drawer-panel="etat"] p').filter({hasText:/hauteur .*perché/}).first().textContent({timeout:5000});
      const pass=actor.y===p.top&&actor.grounded&&hud.includes('hauteur '+p.top.toFixed(1)+' m')&&Math.abs(actor.x-p.x)<=(p.r+.5)*T&&Math.abs(actor.z-p.z)<=(p.r+.5)*T;
      const file="perche-"+id+".png", png=await page.screenshot({path:resolve(out,file)});
      const receipt={file,sha256:createHash("sha256").update(png).digest("hex"),perch:{...p,id,start,ascent,climbed:{key:"KeyS",y:actor.y},actor,hud}};
      report.checks[id]=pass;report.captures.push(receipt);
      if(pass)report.steps.push({step:id+" gravi par KeyS jusqu’à "+p.top.toFixed(1)+" m · "+hud});
      else throw Error("Sommet ou affichage à vérifier");
    } catch (error) {
      report.errors.push(id+" · "+String(error?.message??error).slice(0,350));
      await page.screenshot({path:resolve(out,id+"-incomplet.png"),timeout:10000}).catch(()=>{});
    }
  }
} catch(error) {
  report.errors.push(String(error?.stack??error).slice(0,600));
} finally {
  await browser?.close();
  server.close();
  report.finishedAt=new Date().toISOString();
  report.passed=Object.values(report.checks).filter(Boolean).length;
  report.ok=report.passed===3&&report.captures.length===3&&report.errors.length===0;
  await writeFile(resolve(out,"verification.json"),JSON.stringify(report,null,2)+"\n");
  console.log("PERCH_RECEIPT "+JSON.stringify(report));
  if(!report.ok)process.exitCode=1;
}
