import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/fps/fpsHandsV1';
  export * from './app/game/fps/fpsHandLightV1';
  export * from './app/game/fps/huntCrowdV1';
  export * from './app/game/fps/huntFirstPersonV1';`,resolveDir:process.cwd(),loader:"ts"},
  bundle:true,platform:"node",format:"esm",write:false,logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const frame=(modelId,charge,attack=0,family="classic")=>({
  weaponId:"yautja-bow",modelId,charge,attack,seconds:0,
  appearance:{bodyMorphId:family==="feral"?"feral":"classic",armorStyleId:family==="avp"?"avp":"classic",presetId:"jungle-hunter"},
});
const models=["dek-bow-badlands","yautja-bow-phg"];
test("the two authored bow planes keep grip, nock and wrists registered across all three families",()=>{
  for(const model of models)for(const family of ["classic","avp","feral"])
    for(const [w,h] of [[640,480],[1280,720],[2032,820],[390,844],[844,286]]){
      let last=0;
      for(const charge of [0,.04,.10,.25,.5,.75,1]){
        const f=frame(model,charge,0,family),before=JSON.stringify(f);
        const l=m.resolveFpsHandsLayoutV1(f,w,h),i=l.items[0],p=i.visual.pivot;
        assert.equal(JSON.stringify(f),before);
        assert.equal(l.bow.style,model===models[0]?"dek":"phg");
        assert.deepEqual(i.sourcePoint(p.x,p.y),l.left.grip);
        assert.deepEqual(l.right.grip,l.bow.stringHand);
        const px=a=>m.projectFpsHandsPointV1(a,l.camera);
        if(charge>=.10){
          assert.deepEqual(l.right.grip,l.bow.nock);
          const separation=px(l.right.grip).x-px(l.left.grip).x;
          assert.ok(separation>last,model+" separation "+charge);
          last=separation;
          assert.ok(px(l.bow.arrowTip).y<px(l.left.grip).y);
        }
        for(const arm of [l.left,l.right]){
          assert.ok(arm.art);
          for(const p of arm.cutBoundary)assert.ok(px(p).y>=h||px(p).x<=0||px(p).x>=w);
        }
      }
      const fired=m.resolveFpsHandsLayoutV1(frame(model,0,.2,family),w,h);
      assert.equal(fired.bow.loaded,false);
      assert.notDeepEqual(fired.bow.nock,fired.right.grip);
    }
});
test("no ghost projectile at rest or during recovery, no master behind the six Dek pieces",()=>{
  for(const model of models)for(const [charge,attack] of [[0,0],[.7,0],[0,.2]]){
    const f=frame(model,charge,attack),l=m.resolveFpsHandsLayoutV1(f,640,480);
    const images=new Map([l.left.art,l.right.art,l.items[0].visual].map(a=>[a.src,[a.width,a.height]]));
    const draws=new Set(),ctx=new Proxy({canvas:{width:640,height:480},drawImage(img){draws.add(img.src);}},
      {get:(target,key)=>key in target?target[key]:()=>{}});
    m.drawFpsHandsV1(ctx,f,src=>{
      const [naturalWidth,naturalHeight]=images.get(src)??[256,384];
      return {src,complete:true,naturalWidth,naturalHeight};
    });
    if(model===models[0]){
      assert.ok(!draws.has(l.items[0].visual.src));
      for(const part of l.items[0].visual.kit.parts)assert.equal(draws.has(part.src),part.role!=="projectile"||charge>0);
    }else{
      assert.ok(draws.has(l.items[0].visual.src));
      assert.equal([...draws].some(p=>p.endsWith("/arrow.webp")),charge>0);
    }
  }
});
test("scene lighting is bounded, preserves neutral art and gives a transient flash precedence over night",()=>{
  assert.equal(m.fpsHandLightFilterV1(),"none");
  assert.equal(m.huntAmbientShadeV1("rgba(0,0,0,1)"),0);
  assert.ok(m.huntAmbientShadeV1("#102233")>m.huntAmbientShadeV1("#72a7b5"));
  assert.equal(m.fpsHandLightFilterV1({night:NaN,flash:Infinity}),"none");
  assert.equal(m.fpsHandLightFilterV1({night:20,flash:-3}),"brightness(58%) saturate(72%)");
  assert.equal(m.fpsHandLightFilterV1({night:1,flash:1}),"brightness(122%) saturate(88%)");
});
test("crowds never expose occluded or inactive bodies and preserve the near fight",()=>{
  const c=m.huntFirstPersonCameraV1({x:0,y:0,width:40,height:100,facing:1},640,480);
  const a={id:"a",x:280,y:0,width:60,height:100,alive:true,hostile:true},b={...a,id:"b",x:305};
  for(const skip of [{occluded:true},{alive:false},{hostile:false},{id:"boss"},{x:4000},{x:-60},{y:1500}]){
    assert.equal(m.huntCrowdSidesV1(c,[a,{...b,...skip}],"boss").size,0);
  }
  assert.equal(m.huntCrowdSidesV1(c,[{...a,x:34},{...b,x:55}],"boss").size,0);
  assert.deepEqual(m.huntCrowdSidesV1(c,[a,b],"boss"),m.huntCrowdSidesV1(c,[b,a],"boss"));
  const body={...a,hitFlash:0,hitStunSeconds:0,telegraph:0,velocityX:0,facing:1,restrainedUntil:0};
  const reaction=(overrides={},reduce=false,onFloor=true)=>m.huntBodyResponseV1({...body,...overrides},.5,reduce,onFloor);
  assert.ok(reaction({telegraph:.1}).lean>0);
  assert.ok(reaction({hitFlash:.12}).lean<0);
  assert.notEqual(reaction({velocityX:125}).step,0);
  for(const still of [{boss:true},{alive:false},{restrainedUntil:2},{nettedUntilV275:1}])
    assert.deepEqual(reaction({...still,hitFlash:.12}),reaction());
  assert.deepEqual(reaction({telegraph:.1},true),reaction());
  assert.deepEqual(reaction({hitFlash:.12},false,false),reaction());
});
test("objective labels leave space for the projected group without throwing away their native anchors",()=>{
  for(const [w,h] of [[960,600],[390,844],[844,286]]){
    const c=m.huntFirstPersonCameraV1({x:0,y:0,width:40,height:100,facing:1},w,h);
    const markers=["RELEVÉ","RÉCUPÉRATION","RELEVÉ","OBJECTIF DU CLAN"].map((label,i)=>({x:390+i*90,y:15+i*68,label}));
    const full=m.layoutHuntFirstPersonMarkersV1(c,markers,undefined,w*.8);
    assert.equal(full.labels.reduce((n,l)=>n+l.count,0),markers.length);
    for(const {rect,members} of full.labels){
      assert.ok(rect.x>=w*.069&&rect.x+rect.width<=w*.931);
      assert.ok(rect.x+rect.width<=w*.2||rect.x>=w*.8);
      for(const member of members)assert.deepEqual(member.anchor,m.projectHuntFirstPersonV1(c,markers[member.index]));
    }
  }
});
