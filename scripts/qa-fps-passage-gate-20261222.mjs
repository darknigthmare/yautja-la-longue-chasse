/** Real Chromium control of the hunt passage and the Amengi gates.
 *   node scripts/qa-fps-passage-gate-20261222.mjs [--save <dir>] [--bench] [--baseline <rev>]
 * The hunter is moved next to the subject through the QA state (declared setup).
 * Entering the subjective view, walking on the plate and the opening are native.
 * --bench replays one captured frame of both revisions; software raster, relative only. */
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdir,mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url));
const option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:null;
const baseline=option("--baseline")??"e7815cf504";
const out=option("--save")?path.resolve(option("--save")):await mkdtemp(path.join(tmpdir(),"fps-passage-gate-"));
await mkdir(out,{recursive:true});
console.log("Captures",out);
const git=(...args)=>execFileSync("git",["-c","gc.auto=0",...args],{cwd:root,maxBuffer:40*1024*1024});
const exchanged=["app/game/HuntCanvas.tsx",...["fpsEnemyFacingV1","huntFirstPersonV1","huntGroundV1","huntPassageReliefV1"].map(n=>`app/game/fps/${n}.ts`)];
async function bundle(legacy){
  const output=await build({absWorkingDir:root,entryPoints:["tests/browser/fps-passage-gate-20261222.fixture.tsx"],outfile:"host.js",
    write:false,bundle:true,platform:"browser",format:"esm",jsx:"automatic",target:"es2022",loader:{".module.css":"local-css"},
    external:["/game/*","/sprites/*","/audio/*","/fonts/*"],define:{"process.env.NODE_ENV":'"production"'},logLevel:"silent",
    plugins:[{name:"qa",setup(builder){
      builder.onResolve({filter:/^next\/image$/},()=>({path:"img",namespace:"qa"}));
      builder.onLoad({filter:/.*/,namespace:"qa"},()=>({loader:"js",resolveDir:root,
        contents:'import React from "react";export default function Image({src,alt,width,height,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,style,className});}'}));
      builder.onLoad({filter:/\.tsx?$/},async({path:file})=>{
        const name=path.relative(root,file),probe=name==="app/game/fps/huntFirstPersonV1.ts";
        if(!probe&&!(legacy&&exchanged.includes(name)))return undefined;
        let contents=legacy&&exchanged.includes(name)?git("show",baseline+":"+name).toString():await readFile(file,"utf8");
        // Read-only probe: keep the last frame the native host asked to paint.
        if(probe){
          const head=/(export function drawHuntFirstPersonV1\([^)]*\)[^{]*\{)/;
          assert.match(contents,head);
          contents=contents.replace(head,"$1 (globalThis as any).__fpsLast=frame;(globalThis as any).__fpsDraw=drawHuntFirstPersonV1;");
        }
        return {contents,loader:file.endsWith("x")?"tsx":"ts"};
      });
    }}]});
  return new Map(output.outputFiles.map(file=>["/"+path.basename(file.path),Buffer.from(file.contents)]));
}
const bundles={apres:await bundle(false),avant:await bundle(true)};
const origin="http://127.0.0.1:9716",files=new Map(),errors=[];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage","--disable-accelerated-2d-canvas"]});
const mime={".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".mp3":"audio/mpeg",".ogg":"audio/ogg",".json":"application/json"};
const views={bureau:{width:1280,height:720},portrait:{width:390,height:844}};
async function open(revision,scene,view){
  const context=await browser.newContext({viewport:views[view],deviceScaleFactor:1,hasTouch:view==="portrait",isMobile:view==="portrait"});
  const page=await context.newPage();page.setDefaultTimeout(30000);
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname),host=bundles[revision];
    try{
      if(name==="/")return route.fulfill({contentType:"text/html;charset=utf-8",body:'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/host.css"><style>body{margin:0;background:#09110c;color:#eee;font:14px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/host.js"></script>'});
      if(host.has(name))return route.fulfill({contentType:name.endsWith(".js")?"text/javascript":"text/css",body:host.get(name)});
      assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(name)&&!name.includes(".."),name);
      if(!files.has(name))files.set(name,await readFile(path.join(root,"public",name)).catch(()=>git("show","HEAD:public"+name)));
      return route.fulfill({contentType:mime[path.extname(name)]??"application/octet-stream",body:files.get(name)});
    }catch(error){errors.push(name+" "+String(error).slice(0,120));return route.abort();}
  });
  await page.addInitScript(()=>{window.__HUNT_QA_EXPOSE__=true;
    window.hunt=()=>document.querySelector("canvas.hunt-canvas")?.__huntQaState;});
  await page.goto(origin+"/?scene="+scene);
  await page.getByRole("button",{name:"Commencer la chasse"}).click({timeout:110000});
  await page.waitForFunction(()=>window.hunt()?.elapsed>0);
  const put=x=>page.evaluate(x=>{const g=window.hunt(),p=g.player;
    Object.assign(p,{x:x-p.width/2,y:g.world.floorY-p.height,previousY:g.world.floorY-p.height,velocityX:0,velocityY:0,grounded:true,facing:1});},x);
  const pause=()=>page.getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();
  const subjective=async()=>{
    await pause();
    const modal=page.getByRole("dialog",{name:"Chasse en pause · Carte et sac"});
    await modal.getByRole("radio",{name:"Chasse subjective",exact:true}).check();
    await modal.getByRole("button",{name:"Reprendre",exact:true}).click();
    await page.locator("canvas.hunt-canvas").focus();
    assert.equal(await page.evaluate(()=>document.querySelector(".hunt-screen").dataset.huntFirstPersonV1),"mobile");
  };
  const shot=async name=>{const bytes=await page.screenshot({type:"jpeg",quality:55});await writeFile(path.join(out,name+".jpg"),bytes);
    console.log(name,bytes.length,JSON.stringify(await page.evaluate(()=>{const g=window.hunt();return {x:Math.round(g.player.x),hp:g.player.health,opened:g.customTerrainV1?.state.openedAt,pressed:g.customTerrainV1?.state.pressedPlateIds};})));};
  return {page,context,put,subjective,shot,pause};
}
// [scene, label, x]: a volcanic campaign ledge and an authored rocky passage, both open to the FPS before this lot.
const PASSAGES=process.env.PASSAGES?JSON.parse(process.env.PASSAGES):[["cinder","cinder",300],["AME-P-M01","p-m01",2950]];
// Close enough that no authored actor or site prop stands between the hunter and the plate.
const GATE_DISTANCE=215;
try{
  if(!process.argv.includes("--bench"))for(const view of Object.keys(views)){
    for(const [scene,label,x] of PASSAGES)for(const revision of process.env.SURVEY?["apres"]:["avant","apres"]){
      const h=await open(revision,scene,view);
      await h.put(x);await h.subjective();await h.page.waitForTimeout(1800);
      await h.put(x);await h.page.waitForTimeout(120);
      await h.shot(`passage-${label}-${view}-${revision}`);await h.context.close();
    }
    if(process.env.SURVEY)break;
    for(const [scene,gate] of [["AME-P-M05",5050],["AME-A-M01",2150],["AME-P-M09",3520]]){
      const h=await open("apres",scene,view),label=scene.slice(4).toLowerCase();
      await h.put(gate-GATE_DISTANCE);await h.subjective();await h.page.waitForTimeout(1500);
      await h.put(gate-GATE_DISTANCE);await h.page.waitForTimeout(120);
      assert.equal(await h.page.evaluate(()=>Object.keys(window.hunt().customTerrainV1.state.openedAt).length),0,"closed at first");
      await h.shot(`porte-${label}-${view}-fermee`);
      // Walk onto the plate with the real key: the simulation alone opens the leaf.
      await h.page.keyboard.down("KeyD");
      try{await h.page.waitForFunction(()=>Object.keys(window.hunt().customTerrainV1.state.openedAt).length>0,null,{timeout:15000});}
      finally{await h.page.keyboard.up("KeyD");}
      await h.page.waitForTimeout(1200);
      await h.put(gate-GATE_DISTANCE);await h.page.waitForTimeout(150);
      await h.shot(`porte-${label}-${view}-ouverte`);
      await h.put(gate-60);
      await h.page.keyboard.down("KeyD");
      try{await h.page.waitForFunction(x=>window.hunt().player.x>x,gate+60,{timeout:8000});}finally{await h.page.keyboard.up("KeyD");}
      console.log(scene,view,"franchie");
      await h.context.close();
    }
  }else{
    const report={};
    for(const [scene,label,x] of PASSAGES)for(const view of Object.keys(views)){
      const hosts={};
      for(const revision of ["avant","apres"]){
        const h=hosts[revision]=await open(revision,scene,view);
        await h.put(x);await h.subjective();await h.page.waitForTimeout(2500);
        await h.put(x);
        await h.page.evaluate(()=>{const g=window.hunt();for(const e of [...g.enemies,g.boss])e.active=false;});
        await h.page.waitForTimeout(150);await h.pause();await h.page.waitForTimeout(400);
      }
      const runs={avant:[],apres:[]};
      let same;
      for(let round=0;round<8;round++)for(const revision of round%2?["apres","avant"]:["avant","apres"]){
        const r=await hosts[revision].page.evaluate(()=>{
          // Footprints, scents and shots depend on the seconds spent loading: leave them out of both frames.
          const last=window.__fpsLast,frame={...last,seconds:10,projectiles:[],
            actors:last.actors.filter(a=>!/^(track|scent|motion|scout)/.test(a.id))};
          const {camera}=frame,canvas=document.createElement("canvas");canvas.width=camera.width;canvas.height=camera.height;
          const ctx=canvas.getContext("2d"),times=[];
          for(let i=0;i<30;i++){const t=performance.now();window.__fpsDraw(ctx,frame);ctx.getImageData(0,0,1,1);times.push(performance.now()-t);}
          return {times:times.slice(5),scene:[camera.x,camera.eyeY,camera.width,camera.height,frame.platforms.length,...frame.actors.map(a=>a.id).sort()]};
        });
        runs[revision].push(...r.times);same??=r.scene;assert.deepEqual(r.scene,same,"same scene");
      }
      const q=(list,p)=>Number([...list].sort((a,b)=>a-b)[Math.floor((list.length-1)*p)].toFixed(2));
      report[label+" "+view]={surface:same.slice(2,4).join("x"),...Object.fromEntries(Object.entries(runs).map(([k,v])=>[k,{n:v.length,mediane:q(v,.5),p95:q(v,.95)}]))};
      console.log(label,view,JSON.stringify(report[label+" "+view]));
      for(const h of Object.values(hosts))await h.context.close();
    }
  }
  if(errors.length)console.log("ERREURS",[...new Set(errors)]);
  process.exitCode=errors.length?1:0;
}finally{await browser.close();}
