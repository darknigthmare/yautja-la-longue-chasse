import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";

const {outputFiles}=await build({stdin:{contents:`
  export * from "./app/game/fps/fpsFingerPoseV1";
  export {fpsFingerBonesV1} from "./app/game/fps/fpsFingerRigV1";
  export {FPS_GRIP_ROLES_V1,resolveFpsGripProfileV1} from "./app/game/fps/fpsGripProfilesV1";
  export {observeFpsGripV1,sampleFpsGripV1} from "./app/game/fps/fpsGripGestureV1";
  export {resolveFpsHandsLayoutV1,drawFpsHandsV1,projectFpsHandsPointV1} from "./app/game/fps/fpsHandsV1";
  export {PRODUCED_ARSENAL} from "./app/game/producedArsenal";
`,resolveDir:process.cwd()},bundle:true,format:"esm",platform:"node",write:false});
const {fpsFingerReachV1:curl,fpsFingerGuardV1:guard,fpsFingerBonesV1:bones,FPS_GRIP_ROLES_V1:roles,
  resolveFpsGripProfileV1:profile,observeFpsGripV1:observe,sampleFpsGripV1:sample,drawFpsHandsV1:paint,
  resolveFpsHandsLayoutV1:layout,projectFpsHandsPointV1:project,PRODUCED_ARSENAL:models}=
    await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));

const bow={kind:"weapon",id:"yautja-bow"};
const rifle={kind:"weapon",id:"rifle",modelId:"broken-tusk-rifle-neca"};
const sensor={kind:"gear",id:"motion-sensor"};
function frame(activeItem,seconds,extra={}){
  return {activeItem,seconds,weaponId:activeItem.kind==="weapon"?activeItem.id:"wristblades",
    modelId:activeItem.modelId,appearance:{presetId:"jungle-hunter"},attack:0,charge:0,held:true,...extra};
}
function switched(item,elapsed,extra={}){
  const owner={};
  observe(owner,frame(item===sensor?bow:sensor,0));
  const gesture=observe(owner,frame(item,1));
  return frame(item,1+elapsed,{gesture,...extra});
}

test("all hand tasks have separate finger targets, and pinches lead with the index",()=>{
  const terminal=new Set();
  for(const role of roles){
    terminal.add(curl(role,1,false).join(","));
    let last=curl(role,0,true);
    for(let i=1;i<=100;i++){
      const release=curl(role,i/100,true);
      assert.ok(release.every((x,j)=>x<=last[j]&&x>=0));
      assert.ok(curl(role,i/100,false).every(x=>Number.isFinite(x)&&x>=0&&x<=1));
      last=release;
    }
  }
  assert.equal(terminal.size,roles.length);
  const hilt=curl("blade-hilt",.34,false),pinch=curl("syringe-pinch",.34,false);
  assert.ok(hilt[4]>hilt[1]&&hilt[1]>hilt[0]);
  assert.ok(pinch[1]>pinch[0]&&pinch[0]>pinch[4]);
  assert.ok(curl("rifle-trigger",1,false)[1]<curl("rifle-support",1,false)[1]);
});

test("folding shortens each projected phalanx while preserving length in depth",()=>{
  const finger={index:1,alongX:false,strip:[[470,290,320],[440,310,340],[415,320,350],[385,345,375]]};
  const rest=bones(finger,0,false),closed=bones(finger,.7,false);
  assert.deepEqual(rest[0],closed[0]);
  const planar=(p,q)=>Math.hypot(p.u-q.u,p.v-q.v);
  for(let i=1;i<closed.length;i++){
    const length=planar(rest[i],rest[i-1]),shortened=planar(closed[i],closed[i-1]);
    const depth=closed[i].depth-closed[i-1].depth;
    assert.ok(depth>0&&shortened<length);
    assert.ok(Math.abs(Math.hypot(depth,shortened)-length)<1e-8);
  }
});

test("the support hand trails the lead, controller index stays extended, interruption clears the gesture",()=>{
  const shot=switched(bow,.207),motion=sample(shot,960,600);
  assert.deepEqual(motion.roles,{left:"bow-grip",right:"bow-string"});
  assert.deepEqual(motion.fingers.left,curl("bow-grip",motion.reach,false));
  assert.deepEqual(motion.fingers.right,curl("bow-string",motion.reach-.16,false));
  assert.deepEqual(sample(shot,390,638).fingers,motion.fingers);
  assert.equal(sample({...shot,surface:{reducedMotion:true}},960,600),null);
  const control=sample(switched({kind:"weapon",id:"plasma-caster"},.21),960,600);
  assert.deepEqual(control.roles,{left:"wrist-braced-fist",right:"wrist-control"});
  assert.ok(control.fingers.right[1]<control.fingers.right[2]);
});

test("catalogue switches use the selected grip and never expose the cut at the sleeve",()=>{
  const seen=new Set();
  for(const model of models){
    const states=new Set(["default",...model.visuals.filter(v=>v.role==="main").map(v=>v.state)]);
    for(const state of states){
      const item={kind:model.binding.kind,id:model.binding.id,modelId:model.id,state};
      for(const family of ["classic","avp","feral"]){
        const appearance={presetId:"jungle-hunter",armorStyleId:family==="avp"?"avp":"classic",
          bodyMorphId:family==="feral"?"feral":"classic"};
        const selected=switched(item,.277,{appearance}),expected=profile(item,appearance);
        for(const [w,h] of [[390,638],[1280,720]]){
          const plan=layout(selected,w,h);
          assert.equal(plan.gesture.profileId,expected.id);
          for(const hand of [plan.left,plan.right]){
            const grip=hand.closingGrip;
            if(!grip)continue;
            const art=grip.art;
            assert.equal(art.family,family);
            assert.equal(art.side,hand.side);
            assert.equal(art.role,plan.gesture.roles[hand.side]);
            assert.ok(!art.profileIds||art.profileIds.includes(expected.id));
            assert.deepEqual(grip.wrist,hand.wrist);
            assert.ok(grip.cutBoundary.every(p=>project(p,plan.camera).y>h+3));
            seen.add(art.sourceCellId);
          }
        }
      }
    }
  }
  assert.ok(seen.size>=30,"specialized drawings used "+seen.size);
});

test("release uncurls the departed item without painting it and recovery uses its own grip",()=>{
  const owner={};
  observe(owner,frame(rifle,0));
  const dropped=observe(owner,frame(rifle,1,{held:false}));
  const loose=layout(frame(rifle,1.19,{held:false,gesture:dropped}),640,480);
  assert.equal(loose.items.length,0);
  assert.equal(loose.foreground,null);
  assert.deepEqual(loose.gesture.fingers.right,curl("vertical-foregrip",loose.gesture.reach,true));
  assert.ok(!loose.left.closingGrip&&!loose.right.closingGrip);
  const recovered=observe(owner,frame(rifle,2));
  const grasp=layout(frame(rifle,2.185,{gesture:recovered}),640,480);
  assert.equal(grasp.gesture.trigger,"recover");
  assert.equal(grasp.left.closingGrip.art.role,"vertical-foregrip");
  assert.equal(grasp.right.closingGrip.art.role,"vertical-foregrip");
});

test("load closes the visible free claws, leaves the free wrist fixed, and honours reduced motion",()=>{
  const ready=guard("palm-device",0,0),load=guard("palm-device",0,1);
  assert.deepEqual(guard("palm-device",.5,0),load);
  assert.ok(load.slice(0,3).every((v,i)=>v>ready[i]&&v<=1));
  assert.deepEqual(load.slice(3),[0,0]);
  const current=frame(sensor,2);
  const plan=layout(current,960,600),images={};
  for(const {art} of [plan.left,plan.right])images[art.src]={complete:true,naturalWidth:art.width,naturalHeight:art.height};
  const paintJoints=extra=>{
    const joints=[];
    let matrix;
    const context=new Proxy({canvas:{width:960,height:600},createPattern:()=>({}),
      transform:(...args)=>{matrix=args;},fill:()=>joints.push(matrix)},
      {get:(target,key)=>key in target?target[key]:()=>{}});
    paint(context,{...current,...extra},src=>images[src]??null);
    return joints;
  };
  const neutral=paintJoints({}),tense=paintJoints({attack:.5});
  assert.equal(neutral.length,8); // 3 + 3 + 2 segments
  assert.deepEqual(plan.left.wrist,layout({...current,attack:.5},960,600).left.wrist);
  assert.notDeepEqual(neutral,tense);
  assert.deepEqual(paintJoints({surface:{reducedMotion:true}}),[]);
});
