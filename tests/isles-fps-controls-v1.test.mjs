import assert from "node:assert/strict";
import test from "node:test";
import { aimIslesFpsV1,createIslesFpsControlV1,islesFpsAimViewV1,islesFpsStickLookV1,islesFpsViewV1,lookIslesFpsV1,releaseMovedIslesPostV1,selectIslesPresentationV1 } from "../app/game/isles/islesFpsControlsV1.ts";
const actor={x:0,y:0,z:0,facing:.4,grounded:true,climbing:false,swimming:false,vx:0,vy:0,vz:0};
const start=()=>createIslesFpsControlV1();
test("switching presentation preserves the actor and enters first person in its actual facing",()=>{
  const before=structuredClone(actor),s=selectIslesPresentationV1(start(),"fps-mobile",actor).state;
  assert.equal(s.yaw,actor.facing);assert.equal(s.mode,"fps-mobile");assert.equal(s.post,null);assert.deepEqual(actor,before);
  const looked=lookIslesFpsV1(s,.25,.2);assert.ok(looked.yaw<s.yaw);assert.ok(looked.pitch>s.pitch);
  assert.deepEqual(lookIslesFpsV1(start(),1,1),start());
});
test("a fixed post rejects unsafe positions and suppresses no external motion by teleport",()=>{
  for(const [a,context] of [[{...actor,grounded:false},{}],[{...actor,swimming:true},{}],[{...actor,climbing:true},{}],[{...actor,vx:1},{}],[actor,{networked:true}],[actor,{riding:true}]])assert.ok(selectIslesPresentationV1(start(),"fps-fixed",a,context).reason);
  const s=selectIslesPresentationV1(start(),"fps-fixed",actor,{placeId:"cave"}).state;
  assert.equal(releaseMovedIslesPostV1(s,actor,{placeId:"cave"}),s);
  const displaced={...actor,x:1},before=structuredClone(displaced);
  assert.equal(releaseMovedIslesPostV1(s,displaced,{placeId:"cave"}).mode,"fps-mobile");assert.deepEqual(displaced,before);
  assert.equal(releaseMovedIslesPostV1(s,actor,{placeId:"outside"}).mode,"fps-mobile");
});
test("zoom keeps the reticle ray fixed and never mutates its target or actor",()=>{
  const s={...start(),mode:"fps-mobile",yaw:.2,pitch:.1},feet={x:2,y:3,z:4};
  const a=aimIslesFpsV1(feet,islesFpsViewV1(s),[],()=>true),b=aimIslesFpsV1(feet,islesFpsViewV1({...s,zoom:4}),[],()=>true);
  assert.deepEqual(a,b);assert.ok(islesFpsViewV1({...s,zoom:4}).fovDegrees<islesFpsViewV1(s).fovDegrees);
  assert.deepEqual(feet,{x:2,y:3,z:4});
});
test("free aim follows the actual ray, not the closest target in the forward half-plane",()=>{
  const targets=[{id:"near-off-axis",x:3,y:.9,z:4},{id:"on-ray",x:0,y:.9,z:9}],view={yaw:0,pitch:0,fovDegrees:82};
  const picked=aimIslesFpsV1(actor,view,targets,()=>true);assert.equal(picked.targetId,"on-ray");assert.equal(picked.point.x,0);assert.ok(picked.point.z>8&&picked.point.z<9);
  const miss=aimIslesFpsV1(actor,view,[targets[0]],()=>true);assert.equal(miss.targetId,null);assert.equal(miss.point.z,80);
});
test("opaque terrain stops the reticle before a target, without scanning through the wall",()=>{
  const view={yaw:0,pitch:0,fovDegrees:82},targets=[{id:"hidden",x:0,y:.9,z:8}];
  const picked=aimIslesFpsV1(actor,view,targets,(a,b)=>a.z<=3&&b.z<=3);
  assert.equal(picked.targetId,null);assert.equal(picked.hit,"terrain");assert.ok(picked.point.z<=3&&picked.point.z>2.99);
  const empty=aimIslesFpsV1(actor,view,[],()=>true);assert.equal(empty.hit,"range");assert.equal(empty.distance,80);
  assert.equal(aimIslesFpsV1(actor,view,targets,()=>true).hit,"target");
  const own=structuredClone(targets);aimIslesFpsV1(actor,view,targets,()=>true);assert.deepEqual(targets,own);
});
test("the fixed camera keeps its yaw and pitch while aiming moves independently inside the portrait optic",()=>{
  const s=selectIslesPresentationV1(start(),"fps-fixed",actor).state,changed=lookIslesFpsV1(s,1,1,390/844);
  assert.deepEqual(islesFpsViewV1(changed),islesFpsViewV1(s));assert.notDeepEqual(islesFpsAimViewV1(changed),islesFpsAimViewV1(s));
  assert.deepEqual(changed.post,s.post);assert.ok(Math.abs(changed.yaw-s.yaw)<.4);assert.ok(Math.abs(changed.pitch-s.pitch)<.7);
});
test("right-stick look has a dead zone and frame cap and shares the anchored camera in fixed mode",()=>{
  const s=selectIslesPresentationV1(start(),"fps-fixed",actor).state;
  assert.deepEqual(islesFpsStickLookV1(s,[0,0,.1,-.1],.05),s);
  const looked=islesFpsStickLookV1(s,[0,0,.8,-.6],.05);
  assert.ok(looked.yaw<s.yaw);assert.ok(looked.pitch>s.pitch);assert.deepEqual(islesFpsViewV1(looked),islesFpsViewV1(s));
  assert.deepEqual(islesFpsStickLookV1(s,[0,0,.8,-.6],9),looked);
  assert.deepEqual(islesFpsStickLookV1(s,[0,0,NaN,Infinity],.05),s);
});
