import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import sharp from "sharp";

const root=fileURLToPath(new URL("../",import.meta.url));
const bundle=await build({stdin:{contents:`
  export {resolveFpsHandsLayoutV1,projectFpsHandsPointV1,drawFpsHandsV1} from './app/game/fps/fpsHandsV1';
  export {PRODUCED_ARSENAL} from './app/game/producedArsenal';
`,resolveDir:root,loader:"ts"},bundle:true,format:"esm",platform:"node",write:false,logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const shafts=m.PRODUCED_ARSENAL.filter(entry=>["combistick","polearm"].includes(entry.binding.id))
  .flatMap(entry=>entry.visuals.filter(v=>v.role==="main").map(v=>({
    kind:"weapon",id:entry.binding.id,modelId:entry.id,state:v.state,
  })));
const items=[...shafts,{kind:"weapon",id:"combistick"},{kind:"weapon",id:"combistick",state:"folded"},
  {kind:"weapon",id:"smart-disc"},{kind:"weapon",id:"sword",modelId:"golden-angel-sword"},{kind:"gear",id:"netgun"}];
const frame=(activeItem,family="classic",attack=0)=>({
  activeItem,weaponId:activeItem.kind==="gear"?"wristblades":activeItem.id,attack,charge:0,seconds:0,
  appearance:{bodyMorphId:family==="feral"?"feral":"classic",armorStyleId:family==="avp"?"avp":"classic",presetId:"jungle-hunter"},
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

test("the fallback grips belong to opaque pixels of the individual native masters",async()=>{
  assert.ok(shafts.length>=34);
  for(const item of items){
    const rig=m.resolveFpsHandsLayoutV1(frame(item),640,480),visual=rig.items[0].visual;
    const file=await readFile(root+"public"+visual.src),hash=createHash("sha256").update(file).digest("hex");
    const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const contacts=rig.gripProfile.sourceContacts;
    assert.deepEqual(rig.gripProfile.missingMeasurements,[],visual.id);
    for(const point of [contacts.primary,contacts.support].filter(Boolean)){
      assert.equal(point.visualId,visual.id);
      assert.equal(point.evidence,"inspected-handle");
      assert.equal(point.sourceSha256,hash,visual.id);
      assert.ok(data[(point.y*info.width+point.x)*4+3]>127,visual.id);
    }
  }
});

test("the fallback moves each grip and illustration together, with the forearm cuts outside the frame",()=>{
  for(const item of items)for(const family of ["classic","avp","feral"])for(const [w,h] of [[640,480],[1280,720],[390,844]]){
    let unit;
    for(const attack of [0,.5]){
      const rig=m.resolveFpsHandsLayoutV1(frame(item,family,attack),w,h),model=rig.items[0],v=model.visual;
      const px=p=>m.projectFpsHandsPointV1(p,rig.camera);
      const {primary,support}=rig.gripProfile.sourceContacts;
      assert.ok(model.quad.every(px),v.id+" crosses the near plane");
      assert.ok(distance(model.sourcePoint(primary.x,primary.y),rig.right.grip)<1e-8,v.id);
      const xUnit=distance(model.quad[0],model.quad[1])/v.bounds.width;
      const yUnit=distance(model.quad[0],model.quad[3])/v.bounds.height;
      unit??=xUnit;
      assert.ok(Math.abs(unit-xUnit)<1e-8&&Math.abs(unit-yUnit)<1e-8,v.id+" source pixels must keep a uniform scale");
      for(const hand of [rig.left,rig.right]){
        assert.ok(hand.cutBoundary.every(p=>px(p).y>h),v.id);
        const palm=px(hand.grip);
        assert.ok(palm.y>.70*h&&palm.y<h&&palm.x>0&&palm.x<w,v.id);
      }
      if(["combistick","polearm"].includes(item.id)&&v.state!=="folded"){
        assert.ok(distance(model.sourcePoint(support.x,support.y),rig.left.grip)<1e-8,v.id);
        assert.ok(rig.left.grip.z>rig.right.grip.z,v.id);
        assert.ok(px(rig.right.grip).x-px(rig.left.grip).x>.31*Math.min(h,w*.75),v.id);
        assert.ok(model.quad.every(p=>px(p).x>0),v.id+" far end disappears at the left edge");
      }else{
        assert.equal(support,null);
        assert.equal(rig.left.requestedRole,"free-open");
      }
      if(item.id==="netgun"){
        assert.equal(model.sourceMirrored,true);
        assert.ok(px(model.muzzle).x<px(rig.right.grip).x&&px(model.muzzle).y<px(rig.right.grip).y);
      }
      if(item.id==="sword"){
        const tip=px(model.sourcePoint(167,1483));
        assert.ok(tip.y>0&&tip.y<h*.65&&tip.x>w*.5&&tip.x<px(rig.right.grip).x);
      }
    }
  }
});

test("an unavailable foreground paints the native item and both registered hands in depth order",()=>{
  for(const item of items){
    const f=frame(item),rig=m.resolveFpsHandsLayoutV1(f,640,480),v=rig.items[0].visual;
    // Deliberately omit the complete foreground and any individual kit parts.
    const images=new Map([v,rig.left.art,rig.right.art].map(a=>[a.src,{
      src:a.src,complete:true,naturalWidth:a.width,naturalHeight:a.height,
    }]));
    const draws=[];
    const ctx=new Proxy({canvas:{width:640,height:480},drawImage(image){draws.push(image.src);}},
      {get:(target,key)=>key in target?target[key]:()=>{}});
    const receipt=m.drawFpsHandsV1(ctx,f,src=>images.get(src)??null);
    assert.equal(receipt.foregroundDrawn,false);
    for(const src of images.keys())assert.ok(draws.includes(src),v.id+" lost "+src);
    if(["combistick","polearm","smart-disc"].includes(item.id)){
      assert.ok(draws.indexOf(rig.right.art.src)>draws.lastIndexOf(v.src),v.id+" back of the hand must cover the shaft or rim");
      if(rig.gripProfile.sourceContacts.support)assert.ok(draws.indexOf(rig.left.art.src)>draws.lastIndexOf(v.src),v.id);
    }
  }
});
