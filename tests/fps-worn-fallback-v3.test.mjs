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
const families=["classic","avp","feral"];
const cases=m.PRODUCED_ARSENAL.flatMap(entry=>entry.visuals
  .filter(v=>v.role==="main"&&(v.registration.anchor.startsWith("wrist-")||entry.binding.id==="shuriken"))
  .map(v=>({active:{...entry.binding,modelId:entry.id,state:v.state},id:v.id})));
cases.push({active:{kind:"weapon",id:"wristblades",state:"extended"},id:"legacy-blades"},
  {active:{kind:"weapon",id:"wristblades",state:"folded"},id:"legacy-blades-folded"});
const frame=(activeItem,family="classic",attack=0)=>({
  activeItem,weaponId:activeItem.id,attack,charge:0,seconds:0,
  appearance:{bodyMorphId:family==="feral"?"feral":"classic",armorStyleId:family==="avp"?"avp":"classic",presetId:"jungle-hunter"},
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const project=(rig,p)=>m.projectFpsHandsPointV1(p,rig.camera);

function paint(input,mode="layers"){
  const rig=m.resolveFpsHandsLayoutV1(input,640,480),images=new Map(),draws=[],widths=new Map();
  function register({src,width,height}){
    images.set(src,{src,complete:true,naturalWidth:width,naturalHeight:height});
  }
  for(const hand of [rig.left,rig.right])register(hand.art);
  for(const {visual} of rig.items){
    register(visual);
    if(mode!=="master")for(const part of visual.kit?.parts??[])register({src:part.src,...part.sourceRect});
  }
  if(mode==="complete"&&rig.foreground)register(rig.foreground);
  if(mode==="empty")images.clear();
  const ctx=new Proxy({canvas:{width:640,height:480},drawImage(image,x,y,w){draws.push(image.src);widths.set(image.src,w);}},
    {get:(target,key)=>key in target?target[key]:()=>{}});
  const receipt=m.drawFpsHandsV1(ctx,input,src=>images.get(src)??null);
  return {rig,draws,receipt,widths};
}

test("native wrist planes preserve their model, side, scale and arm exits across families and actions",()=>{
  assert.ok(cases.length>=79);
  for(const {active,id} of cases)for(const family of families)for(const [w,h] of [[640,480],[1280,720],[390,844]]){
    const units=new Map();
    for(const attack of [0,.5]){
      const rig=m.resolveFpsHandsLayoutV1(frame(active,family,attack),w,h);
      assert.equal(rig.items[0].sourceVisualId,id);
      for(const hand of [rig.left,rig.right])assert.ok(hand.cutBoundary.every(p=>project(rig,p).y>h),id);
      for(const model of rig.items){
        const v=model.visual,b=v.bounds;
        const xUnit=distance(model.quad[0],model.quad[1])/b.width;
        const yUnit=distance(model.quad[0],model.quad[3])/b.height;
        assert.ok(Math.abs(xUnit-yUnit)<1e-8,v.id+" distorted");
        assert.ok(model.quad.every(p=>project(rig,p)),v.id+" crosses the near plane");
        assert.ok(distance(model.sourcePoint(v.pivot.x,v.pivot.y),model.origin)<1e-8,v.id);
        const centre=project(rig,model.origin);
        assert.ok(centre.x>0&&centre.x<w&&centre.y>0&&centre.y<h,v.id);
        if(model.mount==="hand-grip")continue;
        const hand=model.mount==="wrist-blades"&&v.registration.wristSide!=="left"?rig.right:rig.left;
        assert.ok(distance(model.origin,hand.wrist)<1e-8,v.id);
        if(model.mount==="wrist-blades")assert.equal(hand.pose,v.state==="folded"?"open":"fist",v.id);
        if(!units.has(v.id))units.set(v.id,xUnit/hand.fitScale);
        assert.ok(Math.abs(xUnit/hand.fitScale-units.get(v.id))<1e-8,v.id);
      }
    }
  }
});

test("opaque distal artwork projects above the wrist and inward, including reversed masters and both Alpha blades",async()=>{
  for(const {active} of cases.filter(c=>c.active.id==="wristblades"&&c.active.state!=="folded")){
    const rig=m.resolveFpsHandsLayoutV1(frame(active),640,480);
    for(const model of rig.items){
      const v=model.visual,b=v.bounds,origin=project(rig,model.origin);
      const {data,info}=await sharp(root+"public"+v.src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
      const step=Math.max(1,Math.floor(Math.max(b.width,b.height)/100));
      let raised=0;
      for(let y=b.y;y<b.y+b.height;y+=step)for(let x=b.x;x<b.x+b.width;x+=step){
        if(data[(y*info.width+x)*4+3]<128)continue;
        const p=project(rig,model.sourcePoint(x,y));
        if(p.x>0&&p.x<640&&p.y>0&&p.y<origin.y-80&&(origin.x-p.x)*Math.sign(origin.x-320)>35)raised++;
      }
      assert.ok(raised>2,v.id+" points behind the forearm");
    }
  }
});

test("each throwing star stays pinched at its own solid hub and leaves the hand when released",async()=>{
  for(const {active,id} of cases.filter(c=>c.active.id==="shuriken")){
    for(const family of families){
      const input=frame(active,family),{rig,draws}=paint(input),model=rig.items[0];
      const contact=rig.gripProfile.sourceContacts.primary;
      assert.equal(contact.visualId,id);
      assert.equal(contact.evidence,"inspected-handle");
      assert.ok(distance(rig.right.grip,model.sourcePoint(contact.x,contact.y))<1e-8);
      assert.equal(draws.at(-1),rig.right.art.src,"no ray through the back of the hand");
      if(family==="classic"){
        const bytes=await readFile(root+"public"+model.visual.src);
        assert.equal(createHash("sha256").update(bytes).digest("hex"),contact.sourceSha256);
        const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
        assert.ok(data[(contact.y*info.width+contact.x)*4+3]>127,id);
      }
      const released=paint({...input,held:false});
      assert.equal(released.rig.items.length,0);
      assert.equal(released.rig.right.pose,"open");
    }
  }
});

test("the pointing hand meets the open wrist panel and paints above its native keys",()=>{
  const active=cases.find(c=>c.id==="jungle-wrist-gauntlet-open").active;
  for(const family of families){
    const {rig,draws}=paint(frame(active,family)),model=rig.items[0];
    assert.ok(distance(rig.right.interactionTip,model.sourcePoint(380,762))<1e-8);
    assert.ok(draws.indexOf(model.visual.src)>draws.indexOf(rig.left.art.src));
    assert.equal(draws.at(-1),rig.right.art.src);
    const closed=paint(frame({...active,state:"default"},family));
    assert.equal(closed.rig.right.interactionTip,null);
  }
});

test("missing complete images and missing parts fall back only to the same registered artwork",()=>{
  for(const {active,id} of cases)for(const family of families){
    const input=frame(active,family),full=paint(input,"complete");
    if(full.rig.foreground?.framingStatus==="ready")assert.deepEqual(full.draws,[full.rig.foreground.src]);
    for(const mode of ["layers","master","empty"]){
      const {rig,draws,receipt}=paint(input,mode);
      assert.equal(receipt.foregroundDrawn,false,id);
      if(mode==="empty"){assert.deepEqual(draws,[]);continue;}
      for(const {visual} of rig.items){
        const parts=visual.kit?.parts??[],assembled=mode==="layers"&&parts.length>0;
        assert.equal(draws.includes(visual.src),!assembled,id);
        for(const part of parts)assert.equal(draws.includes(part.src),assembled,id);
      }
    }
  }
});

test("a stowed wrist never displays loose sliding tips or a fully extended replacement master",()=>{
  for(const {active} of cases.filter(c=>c.active.id==="wristblades"&&c.active.modelId)){
    for(const input of [frame({...active,state:"folded"}),{...frame(active),bladeExtension:0}]){
      const {rig,draws,widths}=paint(input);
      for(const {visual} of rig.items){
        const hand=visual.registration.wristSide==="left"?rig.left:rig.right;
        assert.equal(hand.pose,"open",visual.id);
        if(visual.state!=="folded")assert.ok(!paint(input,"master").draws.includes(visual.src),visual.id);
        for(const part of visual.kit?.parts??[]){
          if(part.role==="blade"&&part.joint.type==="slide")assert.ok(!draws.includes(part.src),visual.id);
          if(part.role==="housing"||part.role==="body")assert.ok(draws.includes(part.src),visual.id);
          if(part.id==="housing"&&visual.id==="city-wrist-blades"){
            assert.equal(widths.get(part.src),898,"the detached sliver in the stowed City layer stays out of view");
            assert.equal(paint(frame(active)).widths.get(part.src),part.sourceRect.width);
          }
        }
      }
    }
  }
});
