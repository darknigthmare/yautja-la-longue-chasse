/** Controlled pose studies in the native renderer. Isolated actor, flat floor,
 * staged distances, telegraphs and camera. No completion or live-play claim. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import path from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const output=path.resolve(process.argv[2]??"production/fps-immersion-20261212/bosses");
const file="app/game/HuntCanvas.tsx";
const source=await readFile(file,"utf8");
const {outputFiles}=await build({
  stdin:{contents:source+`
    export { makeGameState,createEmptyHunterAssetBank,nativeHuntFpsFrameV1,drawHuntFirstPersonV1,resolveFpsHandsLayoutV1 };
    export { defaultSave } from "./save";
    export { createAmengiNativeHuntV1 } from "./systems/amengiNativeHuntV1";
    export { createQueenDescentActionV1 } from "./systems/queenDescentActionV1";
    export { HUNT_GATE_SHEET_V1 } from "./fps/huntGateV1";
    export { HUNT_TERRAIN_TUNING_V1 } from "./systems/huntCustomRuntimeV1";
    export { MISSION_BY_ID } from "./data";`,loader:"tsx",resolveDir:path.resolve("app/game"),sourcefile:"HuntCanvas.tsx"},
  bundle:true,platform:"browser",write:false,format:"iife",globalName:"game",jsx:"automatic",
  define:{"process.env.NODE_ENV":'"production"'},loader:{".module.css":"empty"},logLevel:"silent",
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",
  args:["--no-sandbox","--disable-dev-shm-usage","--disable-accelerated-2d-canvas"]});
try{
  const page=await browser.newPage();
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!=="http://study.local")return route.abort();
    return url.pathname==="/"?route.fulfill({contentType:"text/html",body:"<!doctype html>"}):
      route.fulfill({path:path.join("public",url.pathname)});
  });
  await page.goto("http://study.local/");
  await page.addScriptTag({content:outputFiles[0].text});
  const atlas=JSON.parse(await readFile("app/game/data/fpsBossFacingV1.json","utf8"));
  const samples=await page.evaluate(async sheets=>{
    const image=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
    const canvas=document.createElement("canvas");canvas.width=960;canvas.height=600;
    document.body.appendChild(canvas);
    const ctx=canvas.getContext("2d"),save=game.defaultSave("2026-12-12T12:00:00Z");
    const assets=game.createEmptyHunterAssetBank(),samples=[],paint=ctx.drawImage.bind(ctx);
    const hosts={"AME-I08":"AME-A-M08","AME-I10":"AME-A-M09","AME-P08":"AME-P-M05",
      "AME-P10":"AME-P-M10","AME-I07":"AME-A-M03"};
    const gateSrc=game.HUNT_GATE_SHEET_V1.src;
    assets.fpsEnemyViewsV1={[gateSrc]:await image(gateSrc)};
    assets.fpsGroundV1=await image("/game/assets/fps/terrain-v1/surface.png");
    for(const sheet of sheets){
      const host=hosts[sheet.id];
      const {mission,level}=host?game.createAmengiNativeHuntV1(host):sheet.id==="boss-ice-cryostalker"
        ?game.createQueenDescentActionV1({seed:7}):{mission:game.MISSION_BY_ID[sheet.id.slice(5)]};
      const state=game.makeGameState(mission,save.loadout,save.inventory,"hunter",save.appearance,false,false,1,
        save.exploration,undefined,undefined,undefined,level);
      const sprite=assets.fpsEnemyViewsV1[sheet.src]=await image(sheet.src);
      const landscape=host?level.backdrop.image:"/game/backgrounds/"+(sheet.id.includes("ice-")?"ice":
        sheet.id.includes("volcano-")?"volcanic":"jungle")+"-depth-v4.webp";
      assets.background=await image(landscape);
      state.paused=false;state.phase="target";state.bossThermalVisibility=1;
      state.world={...state.world,platforms:[],hazards:[],covers:[],climbables:[]};
      state.enemies=[];
      const boss=state.boss,player=state.player,floor=state.world.floorY,action=mission.boss.attacks[0];
      if((boss.authoredRosterIdV1??boss.archetype)!==sheet.id)throw Error(sheet.id+" identity "+boss.archetype);
      const position=x=>Object.assign(player,{x:x-player.width/2,y:floor-player.height,
        velocityX:0,velocityY:0,grounded:true,facing:1,activeWeaponSlot:0,bladeExtension:1,maskOn:true});
      const draw=async mode=>{
        const frame=game.nativeHuntFpsFrameV1(ctx,state,mission,save.loadout,save.appearance,assets,{mode,pointer:null},false,1);
        const src=game.resolveFpsHandsLayoutV1(frame.hands,canvas.width,canvas.height).foreground?.src;
        if(!src)throw Error("Missing registered pose");
        assets.fpsHandsV1??={};assets.fpsHandsV1[src]??=await image(src);
        game.drawHuntFirstPersonV1(ctx,frame);
      };
      const record=(id,mode,cell)=>samples.push({id,mode,cell,roster:sheet.id,host:host??mission.id,
        seconds:state.elapsed,bytes:canvas.toDataURL("image/webp",.94).split(",")[1]});
      let cells=[];
      ctx.drawImage=(img,...args)=>{
        if(img===sprite)cells.push(sheet.frames.findIndex(c=>c.x===args[0]&&c.y===args[1]&&c.width===args[2]&&c.height===args[3]));
        paint(img,...args);
      };
      Object.assign(boss,{alive:true,active:true,y:floor-boss.height,hitStunSeconds:0,velocityY:0});
      position(boss.x+boss.width/2-Math.max(252,boss.height*2.35));
      for(let index=0;index<9;index++){
        const row=Math.floor(index/3),col=index%3,mode=col===0?"fixed":"mobile";
        Object.assign(boss,{facing:row===2?1:-1,velocityX:col===1?(row===0?-140:140):0,
          hitFlash:index===3?.12:0,pendingAttackId:col===2?action.id:null,
          telegraph:col===2?action.telegraphMs*(row===1?.00085:.0001):0});
        for(let tick=0;tick<(col===1?36:1);tick++){
          state.elapsed=3.625+tick/60;
          cells=[];await draw(mode);
          if(cells[0]===index)break;
        }
        if(cells.length!==1||cells[0]!==index)throw Error(sheet.id+" expected "+index+" displayed "+cells);
        record(sheet.id+"-"+index,mode,index);
      }
      if(sheet.id==="AME-P08"){
        const door=level.terrain.primitives.find(p=>p.kind==="sealed-door");
        position(door.x+door.width/2-435);
        boss.active=false;
        for(const [name,opening] of [["closed",0],["half",.5],["open",1]]){
          const duration=game.HUNT_TERRAIN_TUNING_V1.doorOpenSeconds;
          state.customTerrainV1={state:{pressedPlateIds:opening?[door.plateId]:[],
            openedAt:opening?{[door.id]:state.elapsed-duration*opening}:{}}};
          await draw("mobile");record("gate-"+name,"mobile",null);
        }
      }
    }
    return samples;
  },atlas);
  await mkdir(output,{recursive:true});
  const results=[];
  for(const {bytes,...details} of samples){
    const data=Buffer.from(bytes,"base64"),file=details.id+".webp";
    await writeFile(path.join(output,file),data);
    results.push({...details,file,sha256:createHash("sha256").update(data).digest("hex")});
  }
  assert.equal(results.length,atlas.length*9+3);
  await writeFile(path.join(output,"report.json"),JSON.stringify({browser:browser.version(),fixture:true,results},null,2)+"\n");
  console.log(results.length,"vues contrôlées",output);
}finally{await browser.close();}
