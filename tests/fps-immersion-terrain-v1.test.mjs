import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";
import {Color,MeshLambertMaterial,Scene,ShaderLib} from "three";
import {createIslesRenderResourcesV270} from "../app/game/isles/islesRenderResourcesV270.ts";
import {ENVIRONMENT_PROP_RUNTIME_ASSETS} from "../app/game/environmentPropRuntimeData.ts";
import {ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS} from "../app/game/environmentPropAvailabilityData.ts";
import {huntFirstPersonCameraV1} from "../app/game/fps/huntFirstPersonV1.ts";
import {drawHuntGroundV1} from "../app/game/fps/huntGroundV1.ts";
import {drawHuntPassageDepthV1,huntMarginSitesV1} from "../app/game/fps/huntPassageDepthV1.ts";
import {loadHuntFpsReliefV1} from "../app/game/fps/huntPassageReliefV1.ts";

const player={x:780,y:508,width:72,height:116,facing:1};
const camera=huntFirstPersonCameraV1(player,1280,720);
const ferns={naturalWidth:490,naturalHeight:279};
const trunks={naturalWidth:402,naturalHeight:474};
const imagery={naturalWidth:256,naturalHeight:400};
const frame={camera,floorY:624,passageWidth:8400,scenery:{ferns,trunks,placements:[],images:{}},platforms:[]};
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+" / "+b);

test("near and far banks stay planted when moving, jumping, turning around or changing optics",()=>{
  const sites=huntMarginSitesV1(frame);
  assert.ok(sites.some(s=>s.source===ferns)&&sites.some(s=>s.source===trunks));
  assert.deepEqual(huntMarginSitesV1({...frame,seconds:97,mode:"fixed"}),sites);
  const moved=huntMarginSitesV1({...frame,camera:{...camera,x:camera.x+64}});
  let near,far;
  for(const a of sites){
    const b=moved.find(b=>b.worldX===a.worldX);
    if(!b)continue;
    far??=b;near=b;
    approx((b.x-camera.width/2)/(a.x-camera.width/2),a.depth/b.depth);
    approx(b.y+b.height,camera.horizon+(624-camera.eyeY)*camera.focal/b.depth);
  }
  assert(near.depth<far.depth);
  for(const [w,h] of [[320,740],[390,844],[640,480],[844,390],[1920,1080]]){
    for(const facing of [-1,1])for(const zoom of [1,2,4])for(const y of [320,508]){
      const c=huntFirstPersonCameraV1({...player,x:3670,y,facing},w,h,zoom);
      const points=huntMarginSitesV1({...frame,camera:c});
      assert(points.length<=18,"two strips bounded independently of resolution");
      for(const p of points){
        assert(p.opacity>0&&p.opacity<=1);
        assert(Math.abs(p.x-w/2)-p.width/2>.047*Math.min(w,h*4/3));
        approx(p.y+p.height,c.horizon+(624-c.eyeY)*c.focal/p.depth);
        approx(c.x+p.depth*c.facing,p.worldX);
      }
    }
  }
});

test("both V19 passes follow authored anchors, leave pits empty and respect native mirrors",()=>{
  const prop={x:camera.x+720,anchor:"floor",estimatedWidth:126,opacity:.85,mirrored:true,asset:{runtimeUrl:"prop"},renderPass:"world-back"};
  const hanging={...prop,anchor:"ceiling",anchorY:316,renderPass:"actor-occluder"};
  const scenery={placements:[[prop],[hanging]],images:{prop:imagery}};
  const sites=huntMarginSitesV1({...frame,scenery});
  assert.equal(sites.length,2);
  const mirror=huntMarginSitesV1({...frame,scenery,camera:{...camera,x:camera.x+1440,facing:-1}});
  for(const [i,p] of sites.entries()){
    approx(p.x+mirror[i].x,camera.width);
    assert.equal(p.flip,!mirror[i].flip);
    approx(p.y+(p.hanging?0:p.height),camera.horizon+((p.hanging?316:624)-camera.eyeY)*camera.focal/720);
  }
  const pits=[{x:prop.x-2,width:220}];
  const remaining=huntMarginSitesV1({...frame,scenery:{...scenery,pits}});
  assert.equal(remaining.length,1);assert(remaining[0].hanging);
  const drawn=[];
  const ctx={save(){},restore(){},createLinearGradient(){return {addColorStop(){}};},fillRect(...rect){drawn.push(rect);}};
  drawHuntPassageDepthV1(ctx,{...frame,scenery:{...scenery,images:{},pits},palette:{ground:"#453",haze:"#abc"}});
  const drop=(624-camera.eyeY)*camera.focal;
  approx(drawn[0][1],camera.horizon+drop/938);
  approx(drawn[0][1]+drawn[0][3],camera.horizon+drop/718);
});

test("the three jungle source bands retain their actual heights, even on a half-size source",()=>{
  const backdrop={naturalWidth:836,naturalHeight:470.5},draws=[];
  const ctx={save(){},restore(){},fillRect(){},drawImage(...p){draws.push(p);}};
  for(const [y,height] of [[0,430],[430,206],[636,305]]){
    drawHuntGroundV1(ctx,{...frame,backdrop,palette:{ground:"#292a20"},scenery:{backdropBand:{y,height,sourceHeight:941}}});
    const [image,sx,sy,sw,sh,,dy,dw,dh]=draws.at(-1);
    assert.equal(image,backdrop);assert.deepEqual([sx,sy,sw,sh],[0,y/2,836,height/2]);
    approx(dw/dh,1672/height);approx(dy+dh*.44,camera.horizon);
  }
});

test("Cinder basalt is opt-in and resolves only two registered V19 plates",async()=>{
  const catalogue=ENVIRONMENT_PROP_RUNTIME_ASSETS.filter(a=>ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS.includes(a.id));
  const requests=[],load=async url=>{requests.push(url);return {url};};
  assert.deepEqual(loadHuntFpsReliefV1(undefined,catalogue,load),{});
  assert.deepEqual(loadHuntFpsReliefV1(undefined,[],load,true),{});
  const bank=loadHuntFpsReliefV1(undefined,catalogue,load,true);await Promise.resolve();
  assert.equal(requests.length,2);
  assert.match(bank.basaltLip.url,/volcano\/plt\/plt-basalt-slab-01-low-wide/);
  assert.match(bank.basaltPier.url,/volcano\/plt\/plt-basalt-slab-02-high-narrow/);
});

test("the four vault finishes reuse a single depth-safe background and release it on disposal",async()=>{
  const bundle=await build({entryPoints:["app/game/isles/islesFpsSurfaceV1.ts"],bundle:true,format:"esm",platform:"node",write:false,
    plugins:[{name:"same-three",setup(builder){
      builder.onResolve({filter:/^three$/},()=>({path:import.meta.resolve("three"),external:true}));
    }}]});
  const {createIslesFpsSurfacesV1}=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
  const scene=new Scene(),resources=createIslesRenderResourcesV270(),surfaces=createIslesFpsSurfacesV1(scene,resources.scope(),2,new Color());
  const material=surfaces.finish(new MeshLambertMaterial(),"terrain");
  const shader={uniforms:{},fragmentShader:ShaderLib.lambert.fragmentShader,vertexShader:ShaderLib.lambert.vertexShader};
  material.onBeforeCompile(shader);
  const u=shader.uniforms;
  surfaces.enable(false,0);assert.equal(scene.children.length,0);
  let vault,disposed=0;
  try{
    for(const [index,room] of ["cave","lava","metro","interior"].entries()){
      surfaces.enable(false,0,false,room);
      surfaces.setVault(4+index,new Color("#273842"),new Color("#b09f8d"),{x:27+index,z:95-index});
      assert.deepEqual(u.uIslesExit.value.toArray(),[27+index,95-index,1]);
      const current=scene.getObjectByName("isles-fps-vault");
      assert(current.visible&&!scene.getObjectByName("isles-fps-sky").visible);
      assert.equal(current.material.depthWrite,false);assert.equal(current.castShadow,false);
      assert.equal(current.material.uniforms.uIslesCeiling.value,4+index);
      assert.equal(current.material.uniforms.uIslesExit,u.uIslesExit);
      assert.equal(u.uIslesRoom.value,index+1);assert.equal(u.uIslesSurface.value,0);
      if(!vault){
        vault=current;
        for(const resource of [vault.material,vault.geometry,u.uIslesNoise.value])resource.addEventListener("dispose",()=>disposed++);
      }
      assert.equal(vault,current);assert.equal(scene.children.length,2);
      surfaces.enable(false,0);assert.equal(u.uIslesRoom.value,0);assert(!vault.visible);assert.deepEqual(u.uIslesExit.value.toArray(),[0,0,0]);
    }
    surfaces.enable(true,.3);
    assert(!vault.visible&&scene.getObjectByName("isles-fps-sky").visible);
    assert.equal(u.uIslesSurface.value,1);assert.equal(disposed,0);
  }finally{resources.dispose();material.dispose();}
  assert.equal(disposed,3);
});

test("authored settings own their V19 material families even when the host biome differs",async()=>{
  const catalogue=ENVIRONMENT_PROP_RUNTIME_ASSETS.filter(a=>ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS.includes(a.id));
  const loaded=[], load=async url=>{loaded.push(url);return {url,naturalWidth:320,naturalHeight:650};};
  for(const [habitat,ledge,levelId,expected] of [
    ["gallery","cave-basalt","amengi-p-m05-native-v1","cov-obsidian-pylon"],
    ["foundry","reserve-metal","amengi-p-m08-native-v1","cov-reactive-stela"],
    ["canopy","marsh-root","jungle-level","cov-strangler-root-wall"],
    ["canopy",undefined,undefined,"cov-strangler-root-wall"],
    ["frost",undefined,"queen-descent-action-7","cov-fractured-ice-pillar"],
  ]){
    const bank=loadHuntFpsReliefV1(ledge?{ledge}:undefined,catalogue,load,false,{levelId,biome:"jungle"});
    await Promise.resolve();
    assert.equal(bank.habitat,habitat);assert(bank.column.url.includes(expected));
    assert(bank.detail&&bank.verge&&(bank.crossing||bank.basaltLip));
    assert(!bank.column.url.includes("/clm/"),"scenery must not advertise a playable ladder");
  }
  assert(loaded.every(url=>url.includes("/v19/biome-decor/")));
  const fallback=loadHuntFpsReliefV1(undefined,[],load,false,{levelId:"other-world",biome:"jungle"});
  assert.deepEqual(fallback,{});
});

test("raised crosspieces keep the aim corridor clear through climbing, reversing, portrait, zoom and pits",()=>{
  const column={naturalWidth:302,naturalHeight:768}, crossing={naturalWidth:768,naturalHeight:207};
  const relief={habitat:"foundry",column,crossing,detail:imagery,verge:ferns};
  const pit={x:1820,width:484};
  const scene={...frame,relief,scenery:{placements:[],images:{},pits:[pit]}};
  let caps=0, shafts=0;
  for(const facing of [-1,1]) for(const zoom of [1,2,4]) for(const [width,height] of [[1280,720],[393,852]]) {
    for(const y of [508,318,114]) {
      const c=huntFirstPersonCameraV1({...player,x:2550,facing,y},width,height,zoom);
      const sites=huntMarginSitesV1({...scene,camera:c});
      assert.deepEqual(sites,huntMarginSitesV1({...scene,camera:c,mode:"fixed",seconds:33}));
      for(const s of sites){
        assert(s.worldX<pit.x||s.worldX>pit.x+pit.width);
        assert(s.depth>=c.near&&s.depth<c.far);
        assert(s.opacity>0&&s.opacity<=1);
        approx(c.x+s.depth*c.facing,s.worldX);
        if(s.source===crossing){
          caps++;approx(s.x,c.width/2);
          assert(s.y+s.height<c.horizon-.09*height);
        } else {
          assert(Math.abs(s.x-width/2)>s.width/2+.047*Math.min(width,height*4/3));
          if(s.source===column){
            shafts++;approx(s.y+s.height,c.horizon+(624-c.eyeY)*c.focal/s.depth);
          }
        }
      }
    }
  }
  assert(caps>0&&shafts>0);
  assert.deepEqual(huntMarginSitesV1({...scene,relief:{...relief,column:null,verge:null}}),[]);
});
