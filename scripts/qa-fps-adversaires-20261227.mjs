/** Native Chromium renders on controlled ground, without writing a save.
 * node scripts/qa-fps-adversaires-20261227.mjs [--save directory] */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url));
const dest=process.argv.indexOf("--save");
const out=dest>=0?path.resolve(process.argv[dest+1]):await mkdtemp(path.join(tmpdir(),"fps-adversaires-"));
await mkdir(out,{recursive:true});
console.log(out);
const host=await readFile(path.join(root,"app/game/HuntCanvas.tsx"),"utf8");
const {outputFiles}=await build({absWorkingDir:root,write:false,bundle:true,platform:"browser",jsx:"automatic",target:"es2022",
  define:{"process.env.NODE_ENV":'"production"',"process.env":"{}"},logLevel:"silent",external:["/game/*","/sprites/*","/audio/*","/fonts/*"],
  outfile:"study.js",format:"iife",globalName:"game",loader:{".module.css":"empty"},stdin:{contents:host+`
    export { makeGameState,createEmptyHunterAssetBank,nativeHuntFpsFrameV1,drawHuntFirstPersonV1,resolveFpsHandsLayoutV1 };
    export { defaultSave } from "./save";
    export { MISSION_BY_ID } from "./data";
    export { createIslesSceneV1 } from "./isles/islesSceneV1";
    export { islesPersonPoseV1 } from "./isles/islesActorPoseV1";
    export { default as sheets } from "./data/fpsEnemyFacingV1.json";
  `,loader:"tsx",resolveDir:path.join(root,"app/game"),sourcefile:"HuntCanvas.tsx"}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage","--disable-accelerated-2d-canvas","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage(),errors=[],models=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,200));});
  await page.route("**/*",async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname);
    if(name==="/")return route.fulfill({contentType:"text/html;charset=utf-8",body:'<!doctype html><link rel="icon" href="data:,"><script src="/game.js"></script>'});
    if(name==="/game.js")return route.fulfill({contentType:"text/javascript;charset=utf-8",body:Buffer.from(outputFiles.find(f=>f.path.endsWith(".js")).contents)});
    try{
      assert.ok(/^\/game\/[a-zA-Z0-9._/-]+$/.test(name)&&!name.includes(".."),name);
      if(name.endsWith(".glb"))models.push(name);
      await route.fulfill({path:path.join(root,"public",name)});
    }catch(error){errors.push(name+" "+String(error).slice(0,120));return route.abort();}
  });
  await page.goto("http://127.0.0.1:9718/");
  assert.deepEqual(errors,[]);
  const files={};
  async function save(scenes){
    for(const [name,bytes] of Object.entries(scenes)){
      const buffer=Buffer.from(bytes.split(",")[1],"base64");
      assert.equal(buffer.toString("ascii",8,12),"WEBP");
      files[name]=createHash("sha256").update(buffer).digest("hex");
      await writeFile(path.join(out,name+".webp"),buffer);
      console.log(name,buffer.length);
    }
  }
  await save(await page.evaluate(async ()=>{
    const image=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
    const save=game.defaultSave("2026-12-27T12:00:00Z");
    const canvas=document.createElement("canvas");canvas.width=768;canvas.height=512;
    const ctx=canvas.getContext("2d"),paint=ctx.drawImage.bind(ctx);
    const assets=game.createEmptyHunterAssetBank(),mission=game.MISSION_BY_ID["jungle-vey"];
    assets.fpsEnemyViewsV1={};
    assets.background=await image("/game/backgrounds/jungle-depth-v4.webp");
    assets.fpsGroundV1=await image("/game/assets/fps/terrain-v1/surface.png");
    const scenes={};
    for(const mode of ["fixed","mobile"]){
      const state=game.makeGameState(mission,save.loadout,save.inventory,"hunter",save.appearance,false,false,1,save.exploration);
      state.world={...state.world,platforms:[],hazards:[],covers:[],climbables:[]};
      state.paused=false;state.scanNodes=[];state.elapsed=3.625;state.boss.active=false;
      const p=state.player,floor=state.world.floorY;
      Object.assign(p,{x:420,y:floor-p.height,velocityX:0,velocityY:0,facing:1,maskOn:true,grounded:true,activeWeaponSlot:0,bladeExtension:1});
      const beast=mode==="fixed",id=beast?"xeno-drone":"common--colonial-patrol";
      const sheet=game.sheets.find(s=>s.id===id),sprite=await image(sheet.src);
      assets.fpsEnemyViewsV1[sheet.src]=sprite;
      const width=beast?123:82,height=beast?135:123;
      const body={...state.enemies[0],id:"stage",archetype:id,kind:beast?"beast":"human",
        width,height,x:p.x+p.width/2+266-width/2,y:floor-height,alive:true,active:true,boss:false,facing:-1,
        velocityX:0,velocityY:0,hitFlash:0,hitStunSeconds:0,telegraph:0,pendingAttackId:null};
      state.enemies=[body];
      const seen=[];
      ctx.drawImage=(img,...args)=>{
        if(img===sprite)seen.push(sheet.frames.findIndex(c=>c.x===args[0]&&c.y===args[1]));
        paint(img,...args);
      };
      async function draw(expected,change={},dt=.08){
        seen.length=0;
        Object.assign(body,change);state.elapsed+=dt;
        const before=JSON.stringify(body);
        const frame=game.nativeHuntFpsFrameV1(ctx,state,mission,save.loadout,save.appearance,assets,{mode,pointer:null},false,1);
        const src=game.resolveFpsHandsLayoutV1(frame.hands,canvas.width,canvas.height).foreground?.src;
        if(src){assets.fpsHandsV1??={};assets.fpsHandsV1[src]??=await image(src);}
        game.drawHuntFirstPersonV1(ctx,frame);
        if(seen.length!==1||seen[0]!==expected)throw Error(id+" expected "+expected+" displayed "+seen);
        if(JSON.stringify(body)!==before)throw Error("mutation");
      }
      const strip=document.createElement("canvas");strip.width=canvas.width*3;strip.height=canvas.height;
      const shot=i=>strip.getContext("2d").drawImage(canvas,i*canvas.width,0);
      await draw(0);
      if(beast){
        for(const cell of [0,0,1])await draw(cell,{x:body.x-18,velocityX:-225});
        shot(0);
        await draw(5,{velocityX:0,telegraph:.38,pendingAttackId:"regular-melee"});shot(1);
        await draw(2,{telegraph:.05});
        state.noiseEvents=[{kind:"melee",sourceId:body.id,createdAtSeconds:state.elapsed}];
        await draw(2,{telegraph:0,pendingAttackId:null,x:body.x-18});shot(2);
        await draw(1,{},.14);
        await draw(3,{hitFlash:.12});await draw(3,{hitFlash:0,facing:1});await draw(6,{},.14);
        scenes["fixe-approche-menace-bond"]=strip.toDataURL("image/webp",.94);
      }else{
        state.aiBrains[body.id]={mode:"search",searchDirection:1,timeInMode:.69};
        await draw(3);shot(0);
        state.aiBrains[body.id].mode="engage";
        await draw(2,{pendingAttackId:"regular-ranged",telegraph:.08});shot(1);
        state.noiseEvents=[{kind:"weapon",sourceId:body.id,createdAtSeconds:state.elapsed}];
        await draw(0,{telegraph:0,pendingAttackId:null},.04);
        await draw(3,{hitFlash:.12});shot(2);
        scenes["mobile-guet-alerte-impact"]=strip.toDataURL("image/webp",.94);
      }
    }
    return scenes;
  }));
  await save(await page.evaluate(async ()=>{
    const canvas=document.createElement("canvas");
    const court={id:"fps-court",name:"court",width:32,depth:32,tileMeters:1,kinds:[],heights:new Float32Array(),markers:{},
      sample(x,z){return z===18?{kind:"wall",height:5}:{kind:"road",height:0};}};
    const scene=game.createIslesSceneV1(canvas,court,{pitchDegrees:35,distance:100,cutawayRadius:2,cutawayMinDepth:1,cutawayFeetMargin:.1},{streamRadius:0,models:{}});
    scene.resize(768,512,1);
    const feet={x:8.5,y:0,z:9.7},at={x:8.5,y:0,z:12.9};
    const pose=react=>game.islesPersonPoseV1({state:"combat",armed:true,dead:false,react});
    const human={...at,id:"soldier",kind:"npc",model:"militaire",color:"#53664e",surrendered:false,alive:true,facing:Math.PI,pose:pose("peek")};
    const rival={...at,id:"rival",kind:"yautja",yautja:"dissident-braise",alive:true,facing:Math.PI,pose:pose("strafe")};
    const state={feet,target:at,yaw:0,zoomHalfHeight:4,thermal:false,vision:"normal",seconds:40,entities:[human,rival],firstPerson:{yaw:0,pitch:-.19,fovDegrees:58}};
    scene.render(state);
    for(let i=0;i<80&&scene.stats().modelsReady<2;i++)await new Promise(r=>setTimeout(r,100));
    if(scene.stats().modelsReady!==2)throw Error("GLB "+scene.stats().modelsReady);
    await new Promise(r=>setTimeout(r,600));
    const scenes={};
    for(const entity of [human,rival]){
      human.x=entity===human?at.x:0;
      rival.x=entity===rival?at.x:0;
      const strip=document.createElement("canvas");strip.width=canvas.width*3;strip.height=canvas.height;
      const shot=i=>strip.getContext("2d").drawImage(canvas,i*canvas.width,0);
      const tick=(react,dx=0)=>{entity.x+=dx;entity.pose=pose(react);state.seconds+=.08;scene.render(state);};
      for(let i=0;i<4;i++)tick(entity===human?"hide":"strafe");shot(0);
      for(let i=0;i<4;i++)tick(entity===human?"strafe":"dodge",.135);shot(1);
      tick("flinch");tick("flinch");shot(2);
      scenes[entity===human?"iles-abri-decalage-impact":"iles-garde-esquive-impact"]=strip.toDataURL("image/webp",.94);
    }
    scene.dispose();
    if(scene.stats().resources.resources!==0)throw Error("Undisposed resources");
    return scenes;
  }));
  assert.deepEqual(errors,[]);
  await writeFile(path.join(out,"controle.json"),JSON.stringify({
    protocole:"Vues natives Chromium sur terrain contrôlé. Les positions, intentions et événements de combat sont imposés. Chaque planche se lit de gauche à droite.",
    taille:[2304,512],modeles:[...new Set(models)].sort(),sha256:files,
  },null,2)+"\n");
}finally{await browser.close();}
