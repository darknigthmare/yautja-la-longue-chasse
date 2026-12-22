import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const compiled=await build({stdin:{contents:`
  export {resolveFpsHandsLayoutV1,projectFpsHandsPointV1} from './app/game/fps/fpsHandsV1';
  export {fpsWolfLinksV1,fpsOniLinksV1,paintFpsWhipV1} from './app/game/fps/fpsWhipLinksV1';
`,resolveDir:root,loader:"ts"},bundle:true,format:"esm",platform:"node",write:false,logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(compiled.outputFiles[0].text).toString("base64"));
const wolf="wolf-chain-whip-avpr",oni="oni-chain-whip-phg";
const views=[[640,480],[1280,720],[844,286],[390,844]];
const layout=(modelId,attack,[w,h]=views[0],family="classic")=>m.resolveFpsHandsLayoutV1({
  appearance:{bodyMorphId:family==="feral"?"feral":"classic",armorStyleId:family==="avp"?"avp":"classic",presetId:"jungle-hunter"},
  weaponId:"whip",activeItem:{kind:"weapon",id:"whip",modelId,state:attack?"extended":"coiled"},attack,seconds:0,charge:0,
},w,h);
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const sum=links=>links.reduce((n,l)=>n+length(l.start,l.end),0);

test("Wolf forms a compact turn at rest, unfolds across the swing and coils again",()=>{
  for(const size of views)for(const family of ["classic","avp","feral"]){
    const poses=[0,.24,.50,.75,1].map(t=>layout(wolf,t,size,family).items[0]);
    const [closed,rising,open,falling,returned]=poses.map(p=>p.whipOrSupport.unfurl);
    assert.equal(closed,0);
    assert.ok(rising>0&&rising<open);
    assert.equal(open,1);
    assert.ok(falling>0&&falling<open);
    assert.equal(returned,0);
    const [coil,,full,,back]=poses.map(m.fpsWolfLinksV1);
    assert.deepEqual(coil,back);
    assert.ok(length(coil[0].start,coil.at(-1).end)<sum(coil)*.32);
    assert.ok(length(full[0].start,full.at(-1).end)>sum(full)*.75);
    const rig=layout(wolf,0,size,family);
    const path=coil.map(l=>m.projectFpsHandsPointV1(l.start,rig.camera));
    const headings=path.slice(1).map((p,i)=>Math.atan2(p.y-path[i].y,p.x-path[i].x));
    const turn=headings.slice(1).reduce((total,angle,i)=>{
      const d=angle-headings[i];return total+Math.atan2(Math.sin(d),Math.cos(d));
    },0);
    assert.ok(Math.abs(turn)>Math.PI*2,"one full turn must be visible");
  }
});

test("Wolf's painted links stay connected and keep their lengths through the entire motion",()=>{
  let rest;
  for(let i=0;i<=100;i++){
    const model=layout(wolf,i/100).items[0],links=m.fpsWolfLinksV1(model);
    const scale=length(model.sourcePoint(333,434),model.sourcePoint(334,434));
    assert.equal(links.length,44);
    assert.deepEqual(links[0].start,model.sourcePoint(333,434));
    const units=links.map(l=>length(l.start,l.end)/scale);
    rest??=units;
    for(const [j,l] of links.entries()){
      if(j)assert.ok(length(l.start,links[j-1].end)<1e-10);
      assert.ok(Math.abs(units[j]-rest[j])<1e-7);
      const r=l.part.sourceRect,[x,y,w,h]=l.crop;
      assert.ok(x>=r.x&&y>=r.y&&x+w<=r.x+r.width&&y+h<=r.y+r.height,l.part.id);
      assert.ok(l.quad.every(p=>Number.isFinite(p.x+p.y+p.z)&&p.z>.075));
    }
  }
});

test("Oni feeds from the original wrist socket only during the gesture and withdraws smoothly",()=>{
  for(const size of views){
    const poses=[0,.12,.20,.30,.41,.58,.76,.93,.94,1].map(t=>layout(oni,t,size));
    const counts=poses.map(r=>m.fpsOniLinksV1(r.items[0]).length);
    assert.deepEqual(counts.slice(0,2),[0,0]);
    assert.ok(counts[2]>0&&counts[2]<counts[3]&&counts[3]<counts[4]);
    assert.equal(counts[4],counts[5]);
    assert.ok(counts[5]>counts[6]&&counts[6]>counts[7]&&counts[7]>0);
    assert.deepEqual(counts.slice(-2),[0,0]);
    for(const rig of poses){
      const model=rig.items[0],links=m.fpsOniLinksV1(model);
      assert.equal(model.visual.id,oni);
      assert.equal(rig.left.pose,"fist");
      assert.ok(length(model.origin,rig.left.wrist)<1e-8);
      if(!links.length)continue;
      assert.deepEqual(links.at(-1).start,model.sourcePoint(2014,394));
      for(const [j,l] of links.entries()){
        if(j)assert.ok(length(l.end,links[j-1].start)<1e-8);
        assert.ok(l.end.z>l.start.z);
        const p=m.projectFpsHandsPointV1(l.end,rig.camera);
        assert.ok(p.x>0&&p.x<size[0]&&p.y>0&&p.y<size[1]);
      }
    }
  }
  for(const modelId of [wolf,oni]){
    const tip=t=>{
      const model=layout(modelId,t).items[0];
      return modelId===wolf?m.fpsWolfLinksV1(model).at(-1).end:m.fpsOniLinksV1(model)[0]?.end??model.sourcePoint(2014,394);
    };
    for(const t of [.12,.15,.18,.37,.42,.46,.50,.59,.60,.94,.97])assert.ok(length(tip(t-1e-6),tip(t+1e-6))<.0002);
  }
});

test("kit fallback keeps Wolf's entire coil and no loose Oni chain can paint without the wrist",()=>{
  function paint(id,t,mode){
    const rig=layout(id,t),model=rig.items[0],images=new Map(),quads=[];
    let strokes=0;
    if(mode!=="missing"){
      const {visual:v}=model;
      images.set(v.src,{complete:true,naturalWidth:v.width});
      if(mode==="kit")for(const p of v.kit.parts)images.set(p.src,{complete:true,naturalWidth:p.sourceRect.width});
    }
    const ctx=new Proxy({stroke(){strokes++;}},{get:(target,key)=>target[key]??(()=>{})});
    assert.ok(m.paintFpsWhipV1(ctx,model,rig.camera,s=>images.get(s)??null,
      (_ctx,_image,_crop,q)=>quads.push(q),m.projectFpsHandsPointV1));
    return {quads,strokes};
  }
  for(const t of [0,.28,.50,.76,1]){
    const kit=paint(wolf,t,"kit");
    assert.ok(kit.quads.length>40);
    assert.deepEqual(kit,paint(wolf,t,"master"));
    assert.deepEqual(paint(wolf,t,"missing"),{quads:[],strokes:0});
    assert.deepEqual(paint(oni,t,"missing"),{quads:[],strokes:0});
    assert.equal(paint(oni,t,"master").strokes>0,t!==0&&t!==1);
  }
});

test("the extended Oni tip projects onto the active sight at every tested aspect",()=>{
  for(const [w,h] of views)for(const [x,y] of [[.5,.5],[.37,.30],[.72,.60]]){
    const rig=m.resolveFpsHandsLayoutV1({
      appearance:{bodyMorphId:"classic",armorStyleId:"classic",presetId:"jungle-hunter"},
      weaponId:"whip",activeItem:{kind:"weapon",id:"whip",modelId:oni,state:"coiled"},
      attack:.48,seconds:0,charge:0,aim:{x,y,depth:5,locked:false},
    },w,h);
    const p=m.projectFpsHandsPointV1(m.fpsOniLinksV1(rig.items[0])[0].end,rig.camera);
    assert.ok(Math.hypot(p.x-x*w,p.y-y*h)<1e-6);
  }
});
