import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const root=fileURLToPath(new URL("../",import.meta.url));
const bundle=await build({stdin:{contents:`
  export {resolveFpsHandsLayoutV1,projectFpsHandsPointV1,drawFpsHandsV1} from './app/game/fps/fpsHandsV1';
  export {fpsChainDepthV1} from './app/game/fps/fpsWhipAndSupportV1';
  export {solveModularWeapon} from './app/game/modularWeapons';
  export {PRODUCED_ARSENAL} from './app/game/producedArsenal';
`,resolveDir:root,loader:"ts"},bundle:true,format:"esm",platform:"node",write:false,logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const cases=m.PRODUCED_ARSENAL.filter(e=>["whip","articulated-arm"].includes(e.binding.id)).flatMap(e=>
  e.visuals.filter(v=>v.role==="main").map(v=>({id:v.id,activeItem:{...e.binding,modelId:e.id,state:v.state}})));
const supports=cases.filter(c=>c.activeItem.id==="articulated-arm");
const whips=cases.filter(c=>c.activeItem.id==="whip");
const viewports=[[640,480],[1280,720],[1920,820],[390,844]];
const frame=({activeItem},attack=0,family="classic",remainingSeconds=0)=>({
  activeItem,weaponId:activeItem.id,attack,charge:0,seconds:0,
  stabilizer:{modelId:activeItem.modelId,remainingSeconds},
  appearance:{bodyMorphId:family==="feral"?"feral":"classic",armorStyleId:family==="avp"?"avp":"classic",presetId:"jungle-hunter"},
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const project=(rig,p)=>m.projectFpsHandsPointV1(p,rig.camera);
const rigFor=(input,[w,h]=viewports[0])=>m.resolveFpsHandsLayoutV1(input,w,h);

test("the ten native views retain their own source pixels and continuous arms throughout the gesture",()=>{
  assert.equal(whips.length,5);
  assert.equal(supports.length,5);
  for(const entry of cases)for(const family of ["classic","avp","feral"])for(const size of viewports){
    const [w,h]=size;
    for(const attack of [0,.16,.28,.48,.61,.8,1]){
      const rig=rigFor(frame(entry,attack,family,8*(1-attack)),size);
      const model=rig.items[0],{visual,whipOrSupport:pose}=model,b=visual.bounds;
      assert.equal(model.sourceVisualId,entry.id);
      assert.equal(pose.id,entry.id);
      assert.ok(model.quad.every(p=>project(rig,p)),entry.id);
      const xUnit=distance(model.quad[0],model.quad[1])/b.width;
      const yUnit=distance(model.quad[0],model.quad[3])/b.height;
      assert.ok(Math.abs(xUnit-yUnit)<1e-8,entry.id);
      for(const hand of [rig.left,rig.right])assert.ok(hand.cutBoundary.every(p=>project(rig,p).y>h),entry.id);
      if(pose.base){
        const anchor=project(rig,model.origin);
        const aperture=Math.min(h,.75*w);
        assert.ok(anchor.x>.13*aperture&&anchor.x<.26*aperture,entry.id);
        assert.ok(anchor.y>h-.40*aperture&&anchor.y<h-.23*aperture,entry.id);
        assert.equal(rig.left.pose,"open");
        assert.equal(rig.right.pose,"open");
      }else if(model.mount==="wrist-gauntlet"){
        assert.equal(rig.left.pose,"fist");
        assert.ok(distance(model.origin,rig.left.wrist)<1e-8);
      }else{
        const contact=rig.gripProfile.sourceContacts.primary;
        assert.equal(contact.visualId,entry.id);
        assert.ok(distance(rig.right.grip,model.sourcePoint(contact.x,contact.y))<1e-8);
      }
    }
  }
});

test("each held grip lands on opaque handle art, release only clears the hand-held views",async()=>{
  for(const entry of whips){
    const rig=rigFor(frame(entry)),model=rig.items[0];
    const released=rigFor({...frame(entry),held:false});
    if(model.mount==="wrist-gauntlet"){
      assert.equal(released.items[0].sourceVisualId,entry.id);
      continue;
    }
    const contact=rig.gripProfile.sourceContacts.primary;
    assert.equal(contact.evidence,"inspected-handle");
    const bytes=await readFile(root+"public"+model.visual.src);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),contact.sourceSha256);
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.ok(data[(contact.y*info.width+contact.x)*4+3]>127);
    assert.equal(released.items.length,0);
    assert.equal(released.right.pose,"open");
  }
});

test("whips turn, reach forward and return to the same rest pose, independently of wall time",()=>{
  for(const entry of whips){
    const models=[0,.12,.34,.68,1].map(t=>rigFor(frame(entry,t)).items[0]);
    assert.deepEqual(models.map(v=>v.whipOrSupport.phase),["rest","windup","extend","return","rest"]);
    assert.ok(models[2].origin.z>models[0].origin.z+.03,entry.id);
    assert.deepEqual(models[0].quad,models.at(-1).quad);
    assert.deepEqual(models[2].quad,rigFor({...frame(entry,.34),seconds:123.9}).items[0].quad);
  }
});

test("native Wolf and Clan Leader joints carry rigid links in depth without separating",()=>{
  const chains=whips.filter(e=>rigFor(frame(e)).items[0].whipOrSupport.chain);
  assert.deepEqual(chains.map(e=>e.id).sort(),["clan-leader-tentacle-neca","wolf-chain-whip-avpr"]);
  for(const entry of chains)for(const t of [.45,.6,.77]){
    const model=rigFor(frame(entry,t)).items[0],pose=model.whipOrSupport;
    const solved=m.solveModularWeapon(model.visual.kit,{phase:pose.chain.phase,attack:pose.chain.amplitude});
    const bend=m.fpsChainDepthV1(pose,solved,model.sourcePoint);
    const point=({masterMatrix:a},{x,y})=>model.sourcePoint(a.a*x+a.c*y+a.e,a.b*x+a.d*y+a.f);
    let depth=0;
    for(const child of solved.filter(c=>c.part.parentId)){
      const {part}=child,parent=solved.find(c=>c.part.id===part.parentId);
      const pivot=point(child,part.pivot),edge=point(child,part.sourceRect);
      const moved=bend(part,pivot),end=bend(part,edge);
      assert.ok(distance(moved,bend(parent.part,point(parent,part.pivot)))<1e-8,part.id);
      assert.ok(Math.abs(distance(moved,end)-distance(pivot,edge))<1e-8,part.id);
      depth=Math.max(depth,Math.abs(end.z-edge.z));
    }
    assert.ok(depth>.001,entry.id);
  }
});

test("only the correct live support unfolds, holds and settles within the existing timer",()=>{
  const angles=new Set();
  for(const entry of supports){
    const pose=input=>rigFor(input).items[0].whipOrSupport;
    const [rest,start,rise,hold,fall,end]=[0,8,7.85,4,.15,0].map(t=>pose(frame(entry,0,"classic",t)));
    assert.deepEqual([rest,start,rise,hold,fall,end].map(p=>p.phase),["rest","extend","extend","hold","return","rest"]);
    assert.equal(start.deployment,0);
    assert.ok(rise.deployment>0&&rise.deployment<1);
    assert.equal(hold.deployment,1);
    assert.ok(Math.abs(rise.deployment-fall.deployment)<1e-8);
    assert.deepEqual(rest,end);
    for(const t of [-1,8.1,NaN,Infinity])assert.deepEqual(pose(frame(entry,.5,"classic",t)),rest);
    assert.deepEqual(pose({...frame(entry,.5),stabilizer:{modelId:"wrong",remainingSeconds:4}}),rest);
    angles.add(hold.axis.x);
  }
  assert.equal(angles.size,5);
});

test("the painter uses only the native kit or the same master if one link is missing",()=>{
  for(const entry of cases){
    const input=frame(entry,.6,"classic",4),rig=rigFor(input),visual=rig.items[0].visual;
    const images=new Map(),parts=visual.kit?.parts??[];
    const register=({src,width,height})=>images.set(src,{src,complete:true,naturalWidth:width,naturalHeight:height});
    for(const art of [rig.left.art,rig.right.art,visual])register(art);
    for(const part of parts)register({src:part.src,...part.sourceRect});
    const paint=frame=>{
      let matrix;
      const pixels=new Map();
      const ctx=new Proxy({canvas:{width:640,height:480},transform(...args){matrix=args;},
        drawImage({src}){assert.ok(matrix.every(Number.isFinite));pixels.set(src,matrix);}},
      {get:(target,key)=>key in target?target[key]:()=>{}});
      m.drawFpsHandsV1(ctx,frame,src=>images.get(src)??null);
      return pixels;
    };
    const full=paint(input);
    assert.deepEqual(full,paint({...input,seconds:213.2}));
    assert.notDeepEqual(full,paint(frame(entry)));
    if(parts.length){
      for(const part of parts)assert.ok(full.has(part.src),part.src);
      assert.equal(full.has(visual.src),false);
      images.delete(parts.at(-1).src);
      const fallback=paint(input);
      assert.ok(fallback.has(visual.src));
      for(const part of parts)assert.equal(fallback.has(part.src),false);
    }else assert.ok(full.has(visual.src));
    images.delete(visual.src);
    assert.deepEqual(new Set(paint(input).keys()),new Set([rig.left.art.src,rig.right.art.src]));
  }
});
