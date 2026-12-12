/** Controlled native renderer fixture. These initial formations, light
 * samples and hit timers are deliberately staged, unlike the game captures. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import path from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const output=path.resolve(process.argv[2]??"production/fps-hunt-20261212/formation");
const file="app/game/HuntCanvas.tsx";
const source=await readFile(file,"utf8");
const {outputFiles}=await build({
  stdin:{contents:source+`
    export { makeGameState,createEmptyHunterAssetBank,nativeHuntFpsFrameV1,drawHuntFirstPersonV1,resolveFpsHandsLayoutV1 };
    export { defaultSave } from "./save";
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
  const samples=await page.evaluate(async()=>{
    const image=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
    const canvas=document.createElement("canvas");canvas.width=960;canvas.height=600;
    document.body.appendChild(canvas);
    const ctx=canvas.getContext("2d"),save=game.defaultSave("2026-12-12T12:00:00Z");
    const mission=game.MISSION_BY_ID["jungle-vey"],assets=game.createEmptyHunterAssetBank();
    const state=game.makeGameState(mission,save.loadout,save.inventory,"hunter",save.appearance,false,false,1,save.exploration);
    const archetype="common--wandering-xeno-drone";
    const sprite=await image("/game/sprites/v8/ecology/common/wandering-xeno-drone-sheet.png");
    assets.enemyV8[archetype]=sprite;
    assets.background=await image("/game/backgrounds/jungle-depth-v4.webp");
    assets.fpsGroundV1=await image("/game/assets/fps/terrain-v1/surface.png");
    state.boss.active=false;state.paused=false;state.phase="tracking";state.elapsed=3.625;
    state.world={...state.world,platforms:[],hazards:[],covers:[],climbables:[]};
    Object.assign(state.player,{x:420,y:state.world.floorY-state.player.height,velocityX:0,velocityY:0,grounded:true,
      facing:1,activeWeaponSlot:0,bladeExtension:1,maskOn:true});
    const template=state.enemies[0],player=state.player;
    state.enemies=[265,339,386].map((distance,i)=>({...template,archetype,id:"formation-"+i,kind:"beast",
      x:player.x+player.width/2+distance-64,y:state.world.floorY-112,width:128,height:112,
      active:true,alive:true,boss:false,facing:-1,velocityX:-120,telegraph:0,hitFlash:0,hitStunSeconds:0}));
    const samples=[];
    let draws=0;
    const paint=ctx.drawImage.bind(ctx);
    ctx.drawImage=(img,...args)=>{if(img===sprite)draws++;paint(img,...args);};
    for(const [id,mode] of [["approche","fixed"],["annonce","mobile"],["impact","mobile"]]){
      const lead=state.enemies[0];
      lead.telegraph=id==="annonce"?.12:0;lead.hitFlash=id==="impact"?.12:0;
      const frame=game.nativeHuntFpsFrameV1(ctx,state,{...mission,palette:{...mission.palette,haze:"#304943"}},
        save.loadout,save.appearance,assets,{mode,pointer:null},false,1);
      const layout=game.resolveFpsHandsLayoutV1(frame.hands,canvas.width,canvas.height);
      if(!layout.foreground)throw Error("Missing registered pose");
      const src=layout.foreground.src;
      assets.fpsHandsV1??={};assets.fpsHandsV1[src]??=await image(src);
      // The neutral scene always uses the same palette. Isolate the flash
      // parameter for the final cell without simulating a fourth actor.
      if(id==="impact")frame.hands.illumination.flash=1;
      draws=0;game.drawHuntFirstPersonV1(ctx,frame);
      const positions=frame.actors.filter(a=>a.alive&&a.hostile).map(a=>a.side??0);
      samples.push({id,mode,src,draws,positions,light:frame.hands.illumination,bytes:canvas.toDataURL("image/webp",.96).split(",")[1]});
    }
    return samples;
  });
  await mkdir(output,{recursive:true});
  const results=[];
  for(const {bytes,...details} of samples){
    const data=Buffer.from(bytes,"base64"),file=details.id+".webp";
    assert.equal(details.draws,3);
    const [center,left,right]=details.positions;
    assert.ok(center===0&&left<0&&right>0);
    await writeFile(path.join(output,file),data);
    results.push({...details,file,sha256:createHash("sha256").update(data).digest("hex")});
  }
  await writeFile(path.join(output,"report.json"),JSON.stringify({browser:browser.version(),fixture:true,results},null,2)+"\n");
  console.log("3 vues contrôlées",output);
}finally{await browser.close();}
