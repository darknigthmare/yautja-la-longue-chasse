/** Controlled native renderer fixture. These initial formations, light
 * samples and hand deposits are deliberately staged, unlike the game captures. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import path from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const output=path.resolve(process.argv[2]??"production/fps-trails-20261212/studies");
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
  const atlas=JSON.parse(await readFile("app/game/data/fpsEnemyFacingV1.json","utf8"));
  const samples=await page.evaluate(async sheets=>{
    const image=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
    const canvas=document.createElement("canvas");canvas.width=960;canvas.height=600;
    document.body.appendChild(canvas);
    const ctx=canvas.getContext("2d"),save=game.defaultSave("2026-12-12T12:00:00Z");
    const mission=game.MISSION_BY_ID["jungle-vey"],assets=game.createEmptyHunterAssetBank();
    const state=game.makeGameState(mission,save.loadout,save.inventory,"hunter",save.appearance,false,false,1,save.exploration);
    assets.fpsEnemyViewsV1={};
    for(const s of sheets)assets.fpsEnemyViewsV1[s.src]=await image(s.src);
    assets.background=await image("/game/backgrounds/jungle-depth-v4.webp");
    assets.fpsGroundV1=await image("/game/assets/fps/terrain-v1/surface.png");
    state.boss.active=false;state.paused=false;state.phase="tracking";state.elapsed=3.625;
    state.world={...state.world,platforms:[],hazards:[],covers:[],climbables:[]};
    Object.assign(state.player,{x:420,y:state.world.floorY-state.player.height,velocityX:0,velocityY:0,grounded:true,
      facing:1,activeWeaponSlot:0,bladeExtension:1,maskOn:true});
    const template=state.enemies[0],player=state.player;
    const samples=[],paint=ctx.drawImage.bind(ctx);
    const conditions=[
      ["sec","clear",100],["pluie","rain",34,"xenomorph"],["neige","snow",60,"human"],
      ["sable","dust",45,"alien"],["cendres","ash",20,"yautja"],["brume","fog",85,"synthetic"],
      ["filtre","rain",34,"xenomorph",true],
    ];
    for(const sheet of sheets){
      const staged=sheet.id.startsWith("AME-");
      const archetype=staged?template.archetype:sheet.id;
      const sprite=assets.fpsEnemyViewsV1[sheet.src];
      let cells=[];
      ctx.drawImage=(img,...args)=>{
        if(img===sprite){
          if(ctx.globalAlpha<.999)throw Error(sheet.id+" see-through body during windup");
          cells.push(sheet.frames.findIndex(c=>c.x===args[0]&&c.y===args[1]&&c.width===args[2]&&c.height===args[3]));
        }
        paint(img,...args);
      };
      // Pick the first live walking frame by advancing the actual scene clock.
      // All three contacts share one velocity and animation clock.
      const views=[];
      for(const [suffix,weather,health,fluid,reducedGore] of sheet.id==="common--colonial-patrol"?conditions:[conditions[0]]){
        for(const [step,mode] of [[0,"fixed"],[1,"mobile"],[2,"mobile"]]){
          if(suffix!=="sec"&&step!==0)continue;
          const h=sheet.id==="common--spore-tick"?70:118;
          state.enemies=[265,339,386].map((distance,i)=>({...template,archetype,id:"formation-"+i,kind:"beast",
            authoredRosterIdV1:staged?sheet.id:undefined,
            x:player.x+player.width/2+distance-64,y:state.world.floorY-h,width:128,height:h,
            active:true,alive:true,boss:false,facing:i===2?1:-1,velocityX:step===1?-120:0,
            telegraph:step===2?.12:0,pendingAttackId:null,hitFlash:0,hitStunSeconds:0}));
          player.health=health;player.maxHealth=100;
          let frame,src;
          for(let tick=0;tick<25;tick++){
            state.elapsed=3.625+tick/60;
            frame=game.nativeHuntFpsFrameV1(ctx,state,{...mission,palette:{...mission.palette,haze:"#304943"}},
              save.loadout,save.appearance,assets,{mode,pointer:null},false,1);
            const layout=game.resolveFpsHandsLayoutV1(frame.hands,canvas.width,canvas.height);
            if(!layout.foreground)throw Error("Missing registered pose");
            src=layout.foreground.src;
            assets.fpsHandsV1??={};assets.fpsHandsV1[src]??=await image(src);
            frame.hands.surface={weather,intensity:weather==="clear"?0:1,health,maxHealth:100,
              contact:fluid?{fluid,strength:1}:null,reducedMotion:false,reducedGore:!!reducedGore};
            cells=[];game.drawHuntFirstPersonV1(ctx,frame);
            if(cells.includes(step))break;
          }
          cells.sort((a,b)=>a-b);
          if(cells.join()!==[step,step+3,step+6].join())throw Error(sheet.id+" step "+step+" unexpected frames "+cells);
          const positions=frame.actors.filter(a=>a.alive&&a.hostile).map(a=>a.side??0);
          views.push({mode,step,cells,positions,seconds:state.elapsed});
          if(suffix==="sec"&&step!==2)continue;
          samples.push({id:suffix==="sec"?sheet.id:"mains-"+suffix,roster:sheet.id,src,surface:frame.hands.surface,
            views:views.splice(0),bytes:canvas.toDataURL("image/webp",.96).split(",")[1]});
        }
      }
    }
    return samples;
  },atlas);
  await mkdir(output,{recursive:true});
  const results=[];
  for(const {bytes,...details} of samples){
    const data=Buffer.from(bytes,"base64"),file=details.id+".webp";
    for(const {positions:[center,left,right]} of details.views)assert.ok(center===0&&left<0&&right>0);
    await writeFile(path.join(output,file),data);
    results.push({...details,file,sha256:createHash("sha256").update(data).digest("hex")});
  }
  assert.equal(results.length,atlas.length+6);
  await writeFile(path.join(output,"report.json"),JSON.stringify({browser:browser.version(),fixture:true,results},null,2)+"\n");
  console.log(results.length,"vues contrôlées",output);
}finally{await browser.close();}
