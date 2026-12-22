/** Real Chromium control of the eight boss portraits and the encounter card.
 *   node scripts/qa-fps-boss-encounters-20261222.mjs [--save <dir>] [--part poses|menu]
 * poses: isolated boss, flat floor and staged stance, painted by the native subjective renderer.
 * menu: the native hunt component. The hunter is placed and the two duels are staged through the QA state;
 * pause, choice, resume and exit go through the real controls. Neither part claims a full playthrough. */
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
const part=option("--part");
const out=option("--save")?path.resolve(option("--save")):await mkdtemp(path.join(tmpdir(),"fps-boss-encounters-"));
await mkdir(out,{recursive:true});
console.log("Captures",out);
const read=name=>readFile(path.join(root,"public",name)).catch(()=>
  execFileSync("git",["-c","gc.auto=0","show","HEAD:public"+name],{cwd:root,maxBuffer:40*1024*1024}));
const shared={absWorkingDir:root,write:false,bundle:true,platform:"browser",jsx:"automatic",target:"es2022",
  define:{"process.env.NODE_ENV":'"production"',"process.env":"{}"},logLevel:"silent",external:["/game/*","/sprites/*","/audio/*","/fonts/*"]};
const mime={".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".mp3":"audio/mpeg",".ogg":"audio/ogg",".json":"application/json"};
const origin="http://127.0.0.1:9723",files=new Map(),errors=[];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage","--disable-accelerated-2d-canvas"]});
async function serve(page,host,body){
  page.setDefaultTimeout(60000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,200));});
  await page.route("**/*",async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname);
    try{
      if(name==="/")return route.fulfill({contentType:"text/html;charset=utf-8",body});
      if(host.has(name))return route.fulfill({contentType:name.endsWith(".js")?"text/javascript":"text/css",body:host.get(name)});
      assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(name)&&!name.includes(".."),name);
      if(!files.has(name))files.set(name,await read(name));
      return route.fulfill({contentType:mime[path.extname(name)]??"application/octet-stream",body:files.get(name)});
    }catch(error){errors.push(name+" "+String(error).slice(0,120));return route.abort();}
  });
}
const outputs=result=>new Map(result.outputFiles.map(f=>["/"+path.basename(f.path),Buffer.from(f.contents)]));

async function poses(){
  const source=await readFile(path.join(root,"app/game/HuntCanvas.tsx"),"utf8");
  const host=outputs(await build({...shared,outfile:"study.js",format:"iife",globalName:"game",loader:{".module.css":"empty"},
    stdin:{contents:source+`
      export { makeGameState,createEmptyHunterAssetBank,nativeHuntFpsFrameV1,drawHuntFirstPersonV1,resolveFpsHandsLayoutV1 };
      export { defaultSave } from "./save";
      export { createAmengiNativeHuntV1 } from "./systems/amengiNativeHuntV1";
      export { createQueenDescentActionV1 } from "./systems/queenDescentActionV1";
      export { MISSION_BY_ID } from "./data";`,loader:"tsx",resolveDir:path.join(root,"app/game"),sourcefile:"HuntCanvas.tsx"}}));
  const page=await browser.newPage();
  await serve(page,host,'<!doctype html><link rel="icon" href="data:,"><script src="/study.js"></script>');
  await page.goto(origin+"/");
  const atlas=JSON.parse(await readFile(path.join(root,"app/game/data/fpsBossFacingV1.json"),"utf8"));
  for(const sheet of atlas){
    const bytes=await page.evaluate(async sheet=>{
      const image=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
      const strip=document.createElement("canvas");strip.width=1920;strip.height=420;
      const canvas=document.createElement("canvas");canvas.width=640;canvas.height=420;
      const ctx=canvas.getContext("2d"),save=game.defaultSave("2026-12-12T12:00:00Z");
      const assets=game.createEmptyHunterAssetBank(),paint=ctx.drawImage.bind(ctx);
      const host={"AME-I08":"AME-A-M08","AME-I10":"AME-A-M09","AME-P08":"AME-P-M05","AME-P10":"AME-P-M10","AME-I07":"AME-A-M03"}[sheet.id];
      const {mission,level}=host?game.createAmengiNativeHuntV1(host):sheet.id==="boss-ice-cryostalker"
        ?game.createQueenDescentActionV1({seed:7}):{mission:game.MISSION_BY_ID[sheet.id.slice(5)]};
      const state=game.makeGameState(mission,save.loadout,save.inventory,"hunter",save.appearance,false,false,1,
        save.exploration,undefined,undefined,undefined,level);
      const sprite=await image(sheet.src);
      assets.fpsEnemyViewsV1={[sheet.src]:sprite};
      assets.fpsGroundV1=await image("/game/assets/fps/terrain-v1/surface.png");
      assets.background=await image(host?level.backdrop.image:"/game/backgrounds/"+(sheet.id.includes("ice-")?"ice":
        sheet.id.includes("volcano-")?"volcanic":"jungle")+"-depth-v4.webp");
      state.paused=false;state.phase="target";state.bossThermalVisibility=1;state.elapsed=3.625;
      state.world={...state.world,platforms:[],hazards:[],covers:[],climbables:[]};
      state.enemies=[];state.customTerrainV1=undefined;
      if(state.customLevel)state.customLevel={...state.customLevel,terrain:undefined};
      const boss=state.boss,player=state.player,floor=state.world.floorY,action=mission.boss.attacks[0];
      if((boss.authoredRosterIdV1??boss.archetype)!==sheet.id)throw Error(sheet.id+" identity "+boss.archetype);
      Object.assign(boss,{alive:true,active:true,y:floor-boss.height,hitStunSeconds:0,velocityX:0,velocityY:0,hitFlash:0});
      Object.assign(player,{x:boss.x+boss.width/2-Math.max(235,boss.height*1.7)-player.width/2,y:floor-player.height,
        velocityX:0,velocityY:0,grounded:true,facing:1,activeWeaponSlot:0,bladeExtension:1,maskOn:true});
      const seen=[];
      ctx.drawImage=(img,...args)=>{
        if(img===sprite)seen.push(sheet.frames.findIndex(c=>c.x===args[0]&&c.y===args[1]&&c.width===args[2]&&c.height===args[3]));
        paint(img,...args);
      };
      // Front guard, three-quarter warning, back.
      for(const [column,index] of [0,5,6].entries()){
        seen.length=0;
        Object.assign(boss,{facing:index===6?1:-1,pendingAttackId:index===5?action.id:null,telegraph:index===5?action.telegraphMs*.00085:0});
        const frame=game.nativeHuntFpsFrameV1(ctx,state,mission,save.loadout,save.appearance,assets,{mode:"mobile",pointer:null},false,1);
        const src=game.resolveFpsHandsLayoutV1(frame.hands,canvas.width,canvas.height).foreground?.src;
        if(src){assets.fpsHandsV1??={};assets.fpsHandsV1[src]??=await image(src);}
        game.drawHuntFirstPersonV1(ctx,frame);
        if(seen.length!==1||seen[0]!==index)throw Error(sheet.id+" expected "+index+" displayed "+seen);
        strip.getContext("2d").drawImage(canvas,column*640,0);
      }
      return strip.toDataURL("image/webp",.86).split(",")[1];
    },sheet);
    await writeFile(path.join(out,`boss-${sheet.id.replace(/^boss-/,"")}-face-trois-quarts-dos.webp`),Buffer.from(bytes,"base64"));
    console.log("pose",sheet.id,"face, trois quarts, dos");
  }
  await page.close();
}

const views={bureau:{width:1280,height:720},portrait:{width:390,height:844}};
async function menu(){
  const host=outputs(await build({...shared,entryPoints:["tests/browser/fps-boss-encounters-20261222.fixture.tsx"],outfile:"host.js",
    format:"esm",loader:{".module.css":"local-css"},plugins:[{name:"qa",setup(builder){
      builder.onResolve({filter:/^next\/image$/},()=>({path:"img",namespace:"qa"}));
      builder.onLoad({filter:/.*/,namespace:"qa"},()=>({loader:"js",resolveDir:root,
        contents:'import React from "react";export default function Image({src,alt,width,height,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,style,className});}'}));
    }}]}));
  const cases=[["AME-P-M01","corniche","corniche-patrol","mobile"],["descente","descente","brood-watch","fixed"],["forge","forge","forge-duel","mobile"],
    ["AME-A-M08","champion","court-duel","mobile"]];
  const only=process.env.SCENE,view1=process.env.VIEW;
  for(const view of Object.keys(views).filter(v=>!view1||v===view1))for(const [scene,label,id,mode] of cases.filter(c=>!only||c[1]===only)){
    const context=await browser.newContext({viewport:views[view],deviceScaleFactor:1,hasTouch:view==="portrait",isMobile:view==="portrait"});
    const page=await context.newPage();
    await serve(page,host,'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/host.css"><style>body{margin:0;background:#09110c;color:#eee;font:14px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/host.js"></script>');
    await page.addInitScript(()=>{window.__HUNT_QA_EXPOSE__=true;window.hunt=()=>document.querySelector("canvas.hunt-canvas")?.__huntQaState;});
    await page.goto(origin+"/?scene="+scene);
    await page.getByRole("button",{name:"Commencer la chasse"}).click({timeout:110000});
    await page.waitForFunction(()=>window.hunt()?.elapsed>0);
    const place=()=>page.evaluate(scene=>{const g=window.hunt(),p=g.player;
      const duel=scene==="forge"||scene==="AME-A-M08";
      // Staged duel: the previous objectives are declared met, the adversary is the native one.
      if(duel){g.phase="target";Object.assign(g.boss,{active:true,alive:true});
        for(const step of g.customLevel?.authoredScene?.objectives.slice(0,3)??[])g.completedObjectives.add(step.id);}
      const target=duel?g.boss:scene==="descente"?g.enemies[0]:null;
      if(target)p.x=target.x-(scene==="forge"?150:duel?300:330);
      Object.assign(p,{y:g.world.floorY-p.height,previousY:g.world.floorY-p.height,velocityX:0,velocityY:0,grounded:true,facing:1,health:p.maxHealth});
    },scene);
    const data=()=>page.evaluate(()=>{const d=document.querySelector(".hunt-screen").dataset;
      return {mode:d.huntFirstPersonV1,offer:d.huntFpsOffer,encounter:d.huntFpsEncounter,stage:d.huntFpsStage};});
    const roster=()=>page.evaluate(()=>{const g=window.hunt();return [...g.enemies,g.boss].map(e=>[e.id,e.maxHealth]);});
    const pause=()=>page.getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();
    const shot=async name=>writeFile(path.join(out,name+".jpg"),await page.screenshot({type:"jpeg",quality:68}));
    const modal=page.getByRole("dialog",{name:"Chasse en pause · Carte et sac"});
    await place();await page.waitForTimeout(350);
    if(scene!=="AME-P-M01")await place();
    const before=await roster();
    await pause();
    const start=modal.locator("[data-hunt-fps-encounter-start]");
    await start.waitFor();
    assert.equal((await data()).offer,id);assert.equal((await data()).mode,"classic");
    await start.scrollIntoViewIfNeeded();
    const box=await start.boundingBox();
    assert.ok(box.height>=44&&box.x>=0&&box.x+box.width<=views[view].width,JSON.stringify(box));
    await shot(`menu-${label}-${view}`);
    await start.click();
    const stop=modal.locator("[data-hunt-fps-encounter-stop]");
    await stop.waitFor();
    assert.deepEqual([(await data()).encounter,(await data()).mode],[id,mode]);
    await modal.getByRole("button",{name:"Reprendre",exact:true}).click();
    await page.waitForTimeout(1500);
    const live=await data(),text=await page.locator("[data-hunt-fps-progress]").textContent().catch(()=>null);
    await shot(`rencontre-${label}-${view}`);
    assert.deepEqual(await roster(),before,"no actor added, no health changed");
    console.log(view,label,JSON.stringify(live),text);
    assert.equal(live.encounter,id);
    await pause();
    await stop.click();
    await start.waitFor();
    assert.deepEqual([(await data()).encounter,(await data()).mode],[undefined,"classic"]);
    await context.close();
  }
}
try{
  if(part!=="menu")await poses();
  if(part!=="poses")await menu();
  if(errors.length)console.log("ERREURS",[...new Set(errors)]);else console.log("0 erreur de console");
  process.exitCode=errors.length?1:0;
}finally{await browser.close();}
