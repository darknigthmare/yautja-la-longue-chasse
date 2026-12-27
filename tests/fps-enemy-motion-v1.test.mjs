import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {build} from "esbuild";
import * as THREE from "three";
import {fpsEnemyGaitV1,fpsEnemyMotionV1} from "../app/game/fps/fpsEnemyMotionV1.ts";
import {islesFootworkV1} from "../app/game/isles/islesFootworkV1.ts";
import {humanRigV1,poseHumanV1} from "../app/game/isles/islesHumanBodyV1.ts";
import {islesPersonPoseV1} from "../app/game/isles/islesActorPoseV1.ts";

const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * from "./app/game/isles/islesYautjaBodyV1";
  export * from "./app/game/fps/fpsEnemyFacingV1";
  export * from "./app/game/fps/fpsBossFacingV1";
  export * from "./app/game/fps/huntCrowdV1";
`},write:false,bundle:true,platform:"node",format:"esm",external:["three"]});
const code=bundle.outputFiles[0].text.replace(/from "(three[^"]*)"/g,(_,name)=>"from "+JSON.stringify(import.meta.resolve(name)));
const {yautjaRigV1,poseYautjaV1,paintHuntEnemyFacingV1,paintFpsContactV1,fpsBossPoseV1}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const actor=()=>({x:0,y:0,width:72,height:100,facing:-1,velocityX:-90,hitFlash:0,telegraph:0,restrainedUntil:0,alive:true,active:true});
const cue=seconds=>({seconds,windup:.5,reducedMotion:false,grounded:true});
const view=(body,time,changes={},side=0)=>fpsEnemyMotionV1("xeno-drone",body,1,side,{...cue(time),...changes});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+" != "+b);

test("distance drives each visible instance independently, without a clock step in place or on pause",()=>{
  const moving=actor(),blocked=actor();
  for(let i=0;i<6;i++){
    moving.x=-i*8;
    const before={...moving};
    assert.equal(view(moving,i*.05).index,i>=4?1:0);
    assert.deepEqual(view(moving,i*.05),view(moving,i*.05));
    assert.deepEqual(moving,before);
    assert.equal(view(blocked,i*.05).index,0);
  }
  close(fpsEnemyGaitV1("xeno-drone",moving,.25,true,false).phase,40/65);
  moving.x=1000;
  assert.equal(view(moving,.35).index,0);
  moving.facing=1;
  assert.equal(view(moving,.4).phase,"turn");
  assert.equal(view(moving,.5).index,3);
  assert.equal(view(moving,.55).index,6);
  assert.equal(view(moving,.2).index,6);
  moving.facing=-1;
  assert.equal(view(moving,.3,{reducedMotion:true}).phase,"guard");
  assert.equal(view(moving,.31).phase,"stride");
});

test("only live events follow through a warning, with hit, restraint and landing taking precedence",()=>{
  const body=actor();
  body.telegraph=.42;
  assert.equal(view(body,1).index,5);
  body.telegraph=.09;
  assert.equal(view(body,1.05).index,2);
  body.telegraph=0;
  assert.equal(view(body,1.1).phase,"stride");
  const strike={action:{kind:"melee",createdAtSeconds:1.2}};
  assert.equal(view(body,1.15,strike).phase,"stride");
  assert.equal(view(body,1.24,strike).index,2);
  assert.equal(view(body,1.38,strike).index,1);
  body.nettedUntilV275=2;
  assert.equal(view(body,1.39,strike).phase,"held");
  body.hitStunSeconds=.1;
  assert.equal(view(body,1.4,strike).phase,"impact");
  body.hitStunSeconds=0;
  assert.equal(view(body,2.1,{...strike,grounded:false}).phase,"air");
  assert.equal(view(body,2.2,strike).phase,"stride");
  const shot={action:{kind:"weapon",createdAtSeconds:2.22}};
  assert.ok(view(body,2.23,shot).lean<0);
  assert.equal(view(body,2.24,{...shot,reducedMotion:true}).lean,0);
  assert.equal(view(body,2.46,shot).phase,"stride");
  assert.equal(view(body,2.47,{action:{kind:"hazard",createdAtSeconds:2.47}}).phase,"stride");
});

test("a guard follows its own search order and keeps its back on a retreat",()=>{
  const b={...actor(),velocityX:0};
  for(const sign of [-1,1]){
    const brain={mode:"search",timeInMode:.45,searchDirection:sign};
    const scan=view(b,1,{brain});
    assert.equal(scan.index,3);
    assert.equal(scan.mirror,sign===-1);
    assert.equal(view(b,1,{brain,reducedMotion:true}).index,0);
    assert.equal(view(b,1,{brain:{...brain,mode:"cover"}}).phase,"cover");
    assert.equal(view(b,1,{},sign*45).mirror,sign>0);
    assert.equal(fpsEnemyMotionV1("xeno-drone",b,-1,0,{...cue(1),brain}).index,6);
  }
});

test("all boss atlases retain their approach, turn and follow-through at a measured cadence",()=>{
  for(const {id} of JSON.parse(readFileSync("app/game/data/fpsBossFacingV1.json"))){
    const body=actor(),now={...cue(9),facing:1,travel:{phase:.76,turnedAt:1}};
    assert.equal(fpsBossPoseV1(id,body,now).index,1);
    assert.equal(fpsBossPoseV1(id,body,{...now,travel:{phase:.1,turnedAt:8.95}}).index,3);
    assert.equal(fpsBossPoseV1(id,body,{...now,reducedMotion:true}).sway,0);
    assert.ok(fpsBossPoseV1(id,body,{...now,lastAction:8.87}).sway>0);
  }
});

test("81 measured chest and foot anchors scale uniformly from the sole, never the end of the tail",()=>{
  const marks=JSON.parse(readFileSync("app/game/data/fpsEnemyPivotsV1.json"));
  for(const sheet of JSON.parse(readFileSync("app/game/data/fpsEnemyFacingV1.json"))){
    const b=actor(),image={naturalWidth:sheet.width,naturalHeight:sheet.height,complete:true};
    for(const [index,c] of sheet.frames.entries()){
      const [chest,ground]=marks[sheet.id][index];
      let rendered=0;
      const ctx={save(){},restore(){},translate(x,y){assert.deepEqual([x,y],[36,100]);},
        transform(a,b,c,d,e,f){assert.deepEqual([a,b,c,d,e,f],[1,0,-.06,1,0,0]);},
        drawImage(img,sx,sy,sw,sh,x,y,w,h){
          rendered++;assert.equal(img,image);
          assert.deepEqual([sx,sy,sw,sh],[c.x,c.y,c.width,c.height]);
          close(x+w*chest/sw,0);close(y+h*ground/sh,0);close(w/sw,h/sh);
        }};
      paintHuntEnemyFacingV1(ctx,sheet.id,b,1,0,{index,mirror:false,lean:.06},1,{[sheet.src]:image},assert.fail);
      assert.equal(rendered,1);
    }
  }
});

test("contact and scan remain separate, without a rectangular hit flash or a pulse in reduced motion",()=>{
  for(const reduced of [true,false]){
    let corners=0,strokes=0,flash=0;
    const ctx={save(){},restore(){},translate(){},beginPath(){},moveTo(){corners++;},lineTo(){},stroke(){strokes++;},
      createRadialGradient(){return {addColorStop(){}};},fillRect(){flash++;}};
    paintFpsContactV1(ctx,{...actor(),hitFlash:.09},true,"#5da",reduced);
    assert.deepEqual([corners,strokes,flash],[8,2,reduced?0:1]);
  }
});

test("island movement is resolved in the body frame with independent lateral and backward travel",()=>{
  const at={x:0,z:0,facing:Math.PI/2,scale:1.25};
  let step=islesFootworkV1(undefined,at,0);
  at.x=-.1;at.z=.12;
  step=islesFootworkV1(step,at,.1);
  assert.ok(step.forward<0&&step.lateral<0);
  const old={...step};
  assert.deepEqual(islesFootworkV1(step,at,.1),old);
  for(const time of [.5,.2]){
    step=islesFootworkV1(step,at,time);
    assert.equal(step.cycle,0);assert.equal(step.pace,0);
  }
  assert.equal(islesFootworkV1(step,{...at,x:300},.3).forward,0);
});

/** Rebuild joint hierarchies from shipped GLBs without textures, materials or WebGL. */
function skeleton(name){
  const bytes=readFileSync("public/game/models/"+name+".glb");
  const {nodes}=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
  const tree=nodes.map(n=>{
    const o=new THREE.Group();o.name=n.name??"";
    if(n.translation)o.position.fromArray(n.translation);
    if(n.rotation)o.quaternion.fromArray(n.rotation);
    return o;
  });
  nodes.forEach((n,i)=>n.children?.forEach(k=>tree[i].add(tree[k])));
  const root=new THREE.Group();
  for(const o of tree)if(!o.parent)root.add(o);
  if(name.startsWith("humains")){ const dummy=new THREE.Mesh();dummy.name="corps";root.add(dummy); }
  return root;
}
const intent=react=>islesPersonPoseV1({state:"combat",armed:true,dead:false,react});
const world=joint=>joint.getWorldPosition(new THREE.Vector3());
const stance=(cycle,lateral=0,forward=0)=>({cycle,lateral,forward,pace:1});
function support(foot,pose,front){
  for(const [lateral,forward] of [[.85,0],[-.85,0],[0,1.42],[0,-1.42],[.5,.9]]){
    pose(stance(.05,lateral,forward));
    const a=world(foot);
    pose(stance(.35,lateral,forward));
    const b=world(foot);
    close(a.x-b.x,.30*lateral*front);
    close(a.z-b.z,.30*forward*front);
    close(a.y,b.y);
    assert.ok(a.y>.03&&a.y<.11,a.y);
  }
}
test("a soldier keeps the supporting boot still through a sidestep or backward step, then returns to native poses",()=>{
  const rig=humanRigV1(skeleton("humains/homme-chemise"));
  const pose=step=>poseHumanV1(rig,intent("strafe"),step.cycle,2,true,step);
  support(rig.joints.footL,pose,1);
  for(const lateral of [-1,1])for(let i=0;i<40;i++){
    pose(stance(i/40,lateral));
    assert.ok(world(rig.joints.footL).x<world(rig.joints.footR).x);
  }
  poseHumanV1(rig,intent("hide"),0,2,true);
  close(rig.joints.pelvis.position.x,0);
});
test("all three island outcasts plant claws facing -Z, pull the striking wrist back when hurt and keep visor and head together",()=>{
  for(const id of JSON.parse(readFileSync("app/game/data/islesYautjaV1.json")).outcasts){
    const scene=skeleton("yautja/"+id);
    const rig=yautjaRigV1(scene,id,"rival",m=>m);
    const joint=name=>rig.joints.get(name);
    support(joint("ankle-1"),step=>poseYautjaV1(rig,intent("dodge"),step.cycle,2,step),-1);
    poseYautjaV1(rig,{...intent("strafe"),kick:1},0,2,stance(0));
    const strike=joint("shoulder1").rotation.x;
    poseYautjaV1(rig,intent("flinch"),0,2,stance(0));
    assert.ok(joint("shoulder1").rotation.x<strike-.6);
    assert.deepEqual(joint("planet-neck").quaternion.toArray(),joint("planet-visor").quaternion.toArray());
  }
});
