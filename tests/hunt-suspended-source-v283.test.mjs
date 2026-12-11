import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import { describeSuspendedCorpseV270, drawSuspendedCorpseV270,
  suspendedCorpseVisualBoundsV277 } from '../app/game/systems/huntRitualPresentationV270.ts';
import { resolveHuntCorpseSourceMaskV282 } from '../app/game/systems/huntCorpseSourceMasksV282.ts';
import { huntCorpseSourceFragmentsV283 } from '../app/game/systems/huntCorpseSourceFragmentsV283.ts';
import { resolveHuntSuspendedSourceV283, projectHuntSuspendedSourcePointV283,
  huntSuspendedSourceFragmentAngleV283, drawHuntSuspendedSourceBodyV283,
  huntCorpseSourceTorsoSocketV283, drawHuntSuspendedSourceFallbackV283 } from '../app/game/systems/huntSuspendedSourceV283.ts';

const species=['colonial-marine','weyland-synth','xeno-drone','bad-blood-duelist','hell-hound-stalker'];
const corpse={id:'body',erased:false,x:340,y:382,supportId:'hook',hangingAt:{x:340,y:300},defeatedAt:8,suspendedAtV270:12};
const poseAt=(elapsed=12.5,reducedMotion=false)=>describeSuspendedCorpseV270({corpse,width:64,height:104,elapsed,reducedMotion});
const frameFor=(speciesId,pose=poseAt())=>resolveHuntSuspendedSourceV283({speciesId,width:64,height:104,pose});
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} ≠ ${expected}`);
const pointNear=(actual,expected)=>{near(actual.x,expected.x);near(actual.y,expected.y);};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(bounds,point)=>point.x>=bounds.x&&point.x<=bounds.x+bounds.width
  &&point.y>=bounds.y&&point.y<=bounds.y+bounds.height;
const imageOptions=frame=>({imageSrc:frame.registration.imageSrc,
  imageWidth:frame.registration.imageWidth,imageHeight:frame.registration.imageHeight});

function recorder(throwOnImage=false,throwOnFill=false){
  const calls=[],stack=[],state={globalAlpha:.7,filter:'contrast(1.1)'};
  const context=new Proxy({
    save(){stack.push({...state});},
    restore(){assert.ok(stack.length,'balanced rendering scope');Object.assign(state,stack.pop());},
    drawImage(...args){calls.push(['drawImage',...args]);if(throwOnImage)throw new Error('decoder failed');},
    fill(...args){calls.push(['fill',...args]);if(throwOnFill)throw new Error('canvas paint failed');},
  },{
    get(target,key){if(key in target)return target[key];if(key in state)return state[key];return (...args)=>calls.push([key,...args]);},
    set(target,key,value){state[key]=value;return true;},
  });
  return {context,calls,state,stack};
}

test('all five raw death cells keep their ground scale and attach their own ankles to the existing cable',async()=>{
  for(const id of species){
    const pose=poseAt(),frame=frameFor(id,pose);assert.ok(frame,id);
    const native=resolveHuntCorpseSourceMaskV282({speciesId:id,corpse,width:64,height:104,...imageOptions(frame)});
    near(frame.sourceScale,native.scale);
    pointNear(projectHuntSuspendedSourcePointV283(frame,frame.sourceAnkles),pose.ankles);
    const a=frame.registration.headCutPoint,b=frame.registration.pivot;
    near(distance(projectHuntSuspendedSourcePointV283(frame,a),projectHuntSuspendedSourcePointV283(frame,b)),
      distance(a,b)*native.scale);
    pointNear(frame.headCutPoint,projectHuntSuspendedSourcePointV283(frame,a));
    assert.ok(inside(frame.bounds,frame.headCutPoint));assert.ok(inside(frame.bounds,frame.bracePoint));
    const r=frame.registration;
    const sourceTorso=huntCorpseSourceTorsoSocketV283({speciesId:id,corpse:r.pivot,
      width:r.alphaBounds.width,height:r.alphaBounds.height});
    pointNear(frame.torsoCutPoint,projectHuntSuspendedSourcePointV283(frame,sourceTorso));
    assert.ok(distance(frame.torsoCutPoint,frame.bracePoint)>1,'cutting edge and bracing palm use distinct surfaces');
    const root=fileURLToPath(new URL('../',import.meta.url)),path=root+'public'+r.imageSrc;
    const bytes=existsSync(path)?readFileSync(path):execFileSync('git',['show','HEAD:public'+r.imageSrc],
      {cwd:root,maxBuffer:1024*1024,timeout:20000});
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.ok(data[(sourceTorso.y*info.width+1280+sourceTorso.x)*info.channels+3]>=24,
      `${id}: flaying socket must be on visible torso pixels`);
  }
});

test('source geometry is continuous at the real hoist-to-attached transition',()=>{
  const support=corpse.hangingAt;
  const before=describeSuspendedCorpseV270({corpse:{...corpse,supportId:null,hangingAt:null},
    width:64,height:104,elapsed:12,hoist:{support,progress:1,dropHeight:82}});
  const after=poseAt(12);
  for(const id of species){
    const a=frameFor(id,before),b=frameFor(id,after);
    for(const key of ['a','b','c','d','e','f'])near(a.worldMatrix[key],b.worldMatrix[key]);
    pointNear(a.headCutPoint,b.headCutPoint);near(a.sourceScale,b.sourceScale);
    assert.deepEqual(a.fragments,b.fragments);
  }
});

test('member hinges preserve lengths and source sockets follow their own angle without an independent clock',()=>{
  for(const id of species)for(const elapsed of [12,12.4,13.8,16,30]){
    const frame=frameFor(id,poseAt(elapsed));
    for(const member of huntCorpseSourceFragmentsV283(id)){
      const joint=projectHuntSuspendedSourcePointV283(frame,member.joint,member.id);
      const tip=projectHuntSuspendedSourcePointV283(frame,member.tip,member.id);
      pointNear(joint,projectHuntSuspendedSourcePointV283(frame,member.joint));
      near(distance(joint,tip),distance(member.joint,member.tip)*frame.sourceScale);
      assert.ok(Math.abs(huntSuspendedSourceFragmentAngleV283(frame,member.id)-frame.bodyAngle)<=member.maxAngle+1e-10);
      assert.ok(inside(frame.bounds,tip));
    }
    assert.deepEqual(frameFor(id,poseAt(elapsed)),frame,'same simulation instant has identical presentation');
  }
  for(const id of species){
    assert.deepEqual(frameFor(id,poseAt(12,true)),frameFor(id,poseAt(90,true)));
    assert.ok(frameFor(id,poseAt(12,true)).fragments.every(member=>member.angle===0));
  }
});

test('unknown and invalid sources cannot acquire a hanging registration or touch the canvas',()=>{
  const valid={speciesId:'colonial-marine',width:64,height:104,pose:poseAt()};
  for(const patch of [{speciesId:'common--colonial-marine'},{speciesId:'unknown'},
    {width:0},{height:NaN},{pose:{...poseAt(),rotation:NaN}},{pose:{...poseAt(),ankles:{x:Infinity,y:0}}}]){
    assert.equal(resolveHuntSuspendedSourceV283({...valid,...patch}),null);
  }
  const frame=frameFor(valid.speciesId),r=recorder();
  assert.equal(huntCorpseSourceTorsoSocketV283({speciesId:'unknown',corpse,width:64,height:104}),null);
  for(const patch of [{imageSrc:'/unregistered.png'},{imageWidth:256},{imageHeight:0}]){
    assert.equal(drawHuntSuspendedSourceBodyV283(r.context,{},frame,{...imageOptions(frame),...patch}),false);
  }
  assert.equal(r.calls.length,0);assert.equal(r.stack.length,0);
});

test('the real source rectangle is painted once at rest; moving fragments replace their clipped regions',()=>{
  for(const id of species)for(const moving of [false,true]){
    const frame=frameFor(id,poseAt(12.5,!moving)),r=recorder(),image={id};
    assert.equal(drawHuntSuspendedSourceBodyV283(r.context,image,frame,imageOptions(frame)),true);
    const draws=r.calls.filter(call=>call[0]==='drawImage');
    assert.equal(draws.length,1+(moving?frame.fragments.length:0));
    for(const call of draws){assert.equal(call[1],image);assert.deepEqual(call.slice(2,6),[1280,0,256,192]);}
    if(moving){
      const firstDraw=r.calls.findIndex(call=>call[0]==='drawImage');
      assert.ok(r.calls.slice(0,firstDraw).filter(call=>call[0]==='clip'&&call[1]==='evenodd').length>=frame.fragments.length);
    }
    assert.equal(r.stack.length,0);assert.equal(r.state.globalAlpha,.7);assert.equal(r.state.filter,'contrast(1.1)');
  }
});

test('the registered head and hand masks stay applied after fragments begin to sway',()=>{
  for(const [id,part] of [['colonial-marine','limb'],['weyland-synth','hand'],['bad-blood-duelist','hand'],['xeno-drone','bone']]){
    const frame=frameFor(id),r=recorder();
    drawHuntSuspendedSourceBodyV283(r.context,{},frame,{...imageOptions(frame),skullRemoved:true,removedPartIds:[part]});
    const draws=r.calls.flatMap((call,index)=>call[0]==='drawImage'?[index]:[]);
    const clipsBetween=(start,end)=>r.calls.slice(start,end).filter(call=>call[0]==='clip'&&call[1]==='evenodd').length;
    assert.ok(clipsBetween(0,draws[0])>=2,'base loses head and selected part');
    for(let i=1;i<draws.length;i++)assert.ok(clipsBetween(draws[i-1]+1,draws[i])>=2,'same holes follow articulated pixels');
    assert.equal(r.stack.length,0);
  }
});

test('a wide curled source participates in occlusion bounds while invalid bounds are ignored',()=>{
  const pose=poseAt(),original=suspendedCorpseVisualBoundsV277(pose);
  const source={x:pose.ankles.x-100,y:pose.ankles.y-10,width:190,height:120};
  const result=suspendedCorpseVisualBoundsV277(pose,source);
  assert.ok(inside(result,{x:source.x,y:source.y}));
  assert.ok(inside(result,{x:source.x+source.width,y:source.y+source.height}));
  for(const patch of [{width:-1},{x:NaN},{height:Infinity}]){
    assert.deepEqual(suspendedCorpseVisualBoundsV277(pose,{...source,...patch}),original);
  }
});

test('an image or callback failure restores the suspended canvas state for the next actor',()=>{
  const frame=frameFor('colonial-marine'),r=recorder(true);
  assert.throws(()=>drawHuntSuspendedSourceBodyV283(r.context,{},frame,imageOptions(frame)),/decoder failed/);
  assert.equal(r.stack.length,0);assert.equal(r.state.filter,'contrast(1.1)');assert.equal(r.state.globalAlpha,.7);
  const callback=recorder();
  assert.throws(()=>drawSuspendedCorpseV270(callback.context,poseAt(),{kind:'human',flayed:false,
    drawBody(){throw new Error('decoder failed');}}),/decoder failed/);
  assert.equal(callback.stack.length,0);assert.equal(callback.state.globalAlpha,.7);
});

test('a missing or rejected image falls back to the same articulated source and keeps all recorded removals',()=>{
  for(const id of species)for(const reducedMotion of [false,true]){
    const frame=frameFor(id,poseAt(12.5,reducedMotion)),before=structuredClone(frame),r=recorder();
    assert.equal(drawHuntSuspendedSourceBodyV283(r.context,{},frame,{...imageOptions(frame),imageSrc:'/rejected.png'}),false);
    assert.equal(r.calls.length,0);
    assert.equal(drawHuntSuspendedSourceFallbackV283(r.context,frame,{skullRemoved:true,removedPartIds:['hand','limb','bone']}),true);
    assert.deepEqual(frame,before,'fallback cannot change simulation sockets or source scale');
    assert.equal(r.calls.some(call=>call[0]==='drawImage'),false,'fallback does not depend on image IO');
    const m=frame.localMatrix;
    assert.deepEqual(r.calls.find(call=>call[0]==='transform'),['transform',m.a,m.b,m.c,m.d,m.e,m.f]);
    const paints=r.calls.flatMap((call,index)=>call[0]==='fill'?[index]:[]);
    assert.equal(paints.length,1+(reducedMotion?0:frame.fragments.length));
    for(let i=0;i<paints.length;i++){
      assert.ok(r.calls.slice(i?paints[i-1]+1:0,paints[i]).some(call=>call[0]==='clip'&&call[1]==='evenodd'),
        'the head/part subtraction remains active in each body and member repaint');
    }
    assert.equal(r.stack.length,0);assert.equal(r.state.globalAlpha,.7);assert.equal(r.state.filter,'contrast(1.1)');
  }
});

test('fallback refuses a mismatched registration and restores the canvas after a painting failure',()=>{
  const frame=frameFor('colonial-marine'),r=recorder();
  assert.equal(drawHuntSuspendedSourceFallbackV283(r.context,{...frame,registration:{...frame.registration,sha256:'wrong'}}),false);
  assert.equal(r.calls.length,0);
  const failed=recorder(false,true);
  assert.throws(()=>drawHuntSuspendedSourceFallbackV283(failed.context,frame),/canvas paint failed/);
  assert.equal(failed.stack.length,0);assert.equal(failed.state.globalAlpha,.7);assert.equal(failed.state.filter,'contrast(1.1)');
});
