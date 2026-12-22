import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {runInNewContext} from "node:vm";
import {build} from "esbuild";
import sharp from "sharp";

const {outputFiles}=await build({stdin:{contents:`export * from "./huntGateV1";`,resolveDir:"app/game/fps"},
  bundle:true,format:"esm",platform:"node",write:false});
const {huntGateLayersV1,mappedHuntGatesV1,HUNT_GATE_SHEET_V1}=await import(
  "data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));

test("the gate sheet is lossless WebP and still decodes to the pixels of the reviewed PNG",async()=>{
  const bytes=await readFile("public"+HUNT_GATE_SHEET_V1.src);
  assert.equal(bytes.toString("latin1",0,4)+bytes.toString("latin1",8,12),"RIFFWEBP");
  assert.ok(bytes.includes("VP8L"),"no lossy bitstream");
  const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[HUNT_GATE_SHEET_V1.width,HUNT_GATE_SHEET_V1.height,4]);
  assert.equal(createHash("sha256").update(data).digest("hex"),"f53f12604f7976c486d87bf897a16dd578a36c3e14da85129965d52b5054983a");
});

test("the native gate masks only the obstructed interval, on both approaches, with or without art",async()=>{
  const plate={kind:"pressure-plate",id:"plate",x:61,width:60};
  const door={kind:"sealed-door",plateId:"plate",id:"door",x:182,width:36,height:320};
  const level={authoredScene:{missionKey:"AME-P-M05"},terrain:{primitives:[plate,door]}};
  assert.ok(mappedHuntGatesV1(level));
  assert.equal(mappedHuntGatesV1({...level,terrain:{primitives:[door]}}),false);
  assert.equal(mappedHuntGatesV1({...level,terrain:{primitives:[door,plate,{kind:"other"}]}}),false);
  assert.deepEqual([HUNT_GATE_SHEET_V1.width,HUNT_GATE_SHEET_V1.height],[1536,1024]);
  for(const facing of [-1,1]){
    const terrain=Object.freeze({pressedPlateIds:["plate"],openedAt:{door:1}});
    const bank={},cam={near:4,far:980,facing,x:facing===1?0:400,eyeY:220};
    const gate=(time,still=false)=>huntGateLayersV1(level,terrain,cam,320,time,still,bank,async()=>null);
    const target={x:facing===1?400:0,y:220};
    assert.equal(gate(.8).actors.length,2);
    assert.equal(gate(.8).blocks(target),true);
    assert.equal(gate(1.3).blocks(target),true);
    assert.equal(gate(1.3).blocks({...target,y:0}),false);
    assert.equal(gate(.8).blocks({...target,x:cam.x+50*facing}),false);
    assert.equal(gate(1.61).blocks(target),false);
    assert.equal(gate(1.3,true).blocks(target),false);
    assert.deepEqual(terrain,{pressedPlateIds:["plate"],openedAt:{door:1}});
  }
});

test("a closed gate withholds a contact behind it and a marker is hidden the same way",()=>{
  const level={authoredScene:{missionKey:"AME-P-M05"},terrain:{primitives:[{kind:"pressure-plate",id:"plate",x:61,width:60},
    {kind:"sealed-door",plateId:"plate",id:"door",x:182,width:36,height:320}]}};
  const cam={near:4,far:980,facing:1,x:0,eyeY:220};
  const closed=huntGateLayersV1(level,undefined,cam,320,40,false,{},async()=>null);
  assert.equal(closed.blocks({x:400,y:220}),true,"a gate without runtime state is closed");
  assert.equal(closed.blocks({x:0,y:220}),false,"the observer's own column is never behind the gate");
  assert.ok(closed.actors.every(actor=>!actor.hostile&&!actor.alive),"scenery never becomes a target");
});

// The seven missions run through the real host, not a copy of its admission rule.
const url=new URL("../app/game/HuntCanvas.tsx",import.meta.url);
const result=await build({stdin:{contents:(await readFile(url,"utf8"))+`
  export { makeGameState, nativeHuntFpsUnavailableV1, nativeHuntFpsFrameV1, createEmptyHunterAssetBank };
  export { defaultSave } from "./save";
  export { createAmengiNativeHuntV1 } from "./systems/amengiNativeHuntV1";`,
  resolveDir:fileURLToPath(new URL("../app/game/",import.meta.url)),sourcefile:fileURLToPath(url),loader:"tsx"},
  bundle:true,write:false,format:"cjs",platform:"node",jsx:"automatic",loader:{".module.css":"empty"},
  external:["react","react/jsx-runtime","react-dom"],logLevel:"silent"});
const bundled={exports:{}};
runInNewContext(result.outputFiles[0].text,{module:bundled,exports:bundled.exports,require:createRequire(import.meta.url),console,
  document:{hasFocus:()=>true,visibilityState:"visible",createElement:()=>({getContext:()=>null})},
  navigator:{getGamepads:()=>[]}});
const r=bundled.exports;
function fixture(key){
  const {mission,level,encounterRun=1}=r.createAmengiNativeHuntV1(key),save=r.defaultSave("2026-12-12T12:00:00.000Z");
  const game=r.makeGameState(mission,save.loadout,save.inventory,"hunter",save.appearance,false,false,
    encounterRun,save.exploration,undefined,undefined,undefined,level);
  const place=(x,y=game.world.floorY)=>Object.assign(game.player,{x:x-game.player.width/2,y:y-game.player.height,
    grounded:true,climbing:false,velocityX:0,velocityY:0,facing:1});
  const frame=()=>r.nativeHuntFpsFrameV1({canvas:{width:960,height:720}},game,mission,save.loadout,save.appearance,
    r.createEmptyHunterAssetBank(),{mode:"mobile",pointer:null},false,encounterRun);
  return {game,mission,level,place,frame};
}

test("mapped Amengi doors admit both views without unlocking terrain or unrelated scenes", () => {
  for (const key of ["AME-P-M05","AME-P-M06","AME-P-M09","AME-A-M01","AME-A-M04","AME-A-M07","AME-A-M09"]) {
    const f=fixture(key);
    const parts=f.level.terrain.primitives;
    assert.equal(r.nativeHuntFpsUnavailableV1(f.mission,f.level),null,key);
    assert.ok(r.nativeHuntFpsUnavailableV1(f.mission,{...f.level,authoredScene:undefined}));
    assert.ok(r.nativeHuntFpsUnavailableV1(f.mission,{...f.level,terrain:{primitives:parts.slice(1)}}));
    const gate=parts.find(p=>p.kind==="sealed-door");
    f.place(gate.x-400);
    const before=JSON.stringify(f.game.customTerrainV1);
    const frame=f.frame();
    assert.ok(frame.actors.find(a=>a.id==="door:"+gate.id),key);
    assert.ok(frame.actors.find(a=>a.id==="plate:"+gate.plateId),key);
    assert.equal(JSON.stringify(f.game.customTerrainV1),before);
  }
});

test("across the twenty Amengi routes, the gates open seven missions and flooded or cabin terrain stays closed",()=>{
  const opened=[];
  for(const clan of ["P","A"])for(let n=1;n<=10;n++){
    const key=`AME-${clan}-M${String(n).padStart(2,"0")}`,{mission,level}=r.createAmengiNativeHuntV1(key);
    const parts=level.terrain?.primitives??[];
    if(!parts.length)continue;
    const reason=r.nativeHuntFpsUnavailableV1(mission,level);
    if(level.terrain.waters?.length)assert.ok(reason,key+" keeps its water restriction");
    if(reason===null)opened.push(key);
    for(const extra of [
      {kind:"ship-cabin-lift",id:"cabin",x:1050,width:90,rise:262,periodSeconds:14,travelSeconds:4,dwellSeconds:3,phase:0},
      {kind:"vacuum-leak",id:"leak",x:3640,width:120,height:240,force:-350,damagePerSecond:17,cycle:{periodSeconds:10,activeSeconds:9},sealPlateId:"plate"},
      {kind:"ship-gravlift",id:"lift",x:850,width:100,height:290,lift:600,cycle:{periodSeconds:6,activeSeconds:2}},
    ])assert.ok(r.nativeHuntFpsUnavailableV1(mission,{...level,terrain:{...level.terrain,primitives:[...parts,extra]}}),key+" "+extra.kind);
    assert.match(r.nativeHuntFpsUnavailableV1(mission,level,false,false,{arms:[],missingArms:["left-arm"]}),/membre absent/);
    assert.ok(r.nativeHuntFpsUnavailableV1(mission,level,false,true),"pursuit keeps the classic view");
  }
  assert.deepEqual(opened,["AME-P-M05","AME-P-M06","AME-P-M09","AME-A-M01","AME-A-M04","AME-A-M07","AME-A-M09"]);
});
