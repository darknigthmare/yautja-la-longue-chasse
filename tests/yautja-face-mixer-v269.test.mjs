import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleYautjaFaceV267, deformYautjaFacePointV267, YAUTJA_FACE_FAMILIES_V267 } from '../app/game/facialPerformanceV267.ts';
import { getHuntFacePerformance, triggerHuntFaceCue, attachHuntVocalReceipt, sampleHuntFace, setHuntFaceIntent, releaseHuntFaceVoice, clearHuntFacePerformance } from '../app/game/huntFacePerformance.ts';

const sample=(owner,now,other={})=>sampleHuntFace(owner,{morph:'classic',now,...other});
function voice(cue,age=0,duration=cue==='roar'?2.1:cue==='pain'?.75:1.6){
 const clock={age};const receipt={cue,startedAt:0,duration,source:'synth',time:()=>clock.age};return{clock,receipt};
}
const lower=face=>({jaw:face.jawOpen,throat:face.throatCompression,mandibles:face.mandibles});

test('look and deliberate blink overlap an audible roar without replacing its receipt or clock',()=>{
 const owner={},v=voice('roar',.7);triggerHuntFaceCue(owner,'roar',0);attachHuntVocalReceipt(owner,v.receipt);sample(owner,1);
 setHuntFaceIntent(owner,{gaze:{x:.8,y:-.5},exertion:.6});triggerHuntFaceCue(owner,'observe',1);triggerHuntFaceCue(owner,'blink',1);
 const layered=sample(owner,1.1);assert.equal(getHuntFacePerformance(owner).vocalReceipt,v.receipt);assert.equal(layered.cue,'roar');assert.equal(layered.jawOpen,1);
 assert.ok(layered.gazeX>.5&&layered.gazeY<-.3);assert.ok(layered.leftBlink>.9);
 assert.deepEqual(lower(layered),lower(sampleYautjaFaceV267({morph:'classic',cue:'roar',cueAt:0,now:.7,reduceMotion:true})));
});
test('natural eyelids use scene time while mandibles follow a received sound at low simulation FPS',()=>{
 const owner={},v=voice('roar',.7);attachHuntVocalReceipt(owner,v.receipt);
 const blinking=sample(owner,4.79),open=sample(owner,5);assert.ok(blinking.leftBlink>.99);assert.equal(open.leftBlink,0);assert.deepEqual(lower(blinking),lower(open));
 v.clock.age=1.99;const ending=sample(owner,5.05);assert.ok(ending.jawOpen<.2);
});
test('voice pre-emption starts at the last displayed articulation and then follows the new receipt',()=>{
 const owner={},roar=voice('roar',.65),pain=voice('pain',0);attachHuntVocalReceipt(owner,roar.receipt);const before=sample(owner,1);
 roar.clock.age=null;triggerHuntFaceCue(owner,'pain',1);attachHuntVocalReceipt(owner,pain.receipt);
 const first=sample(owner,1);assert.deepEqual(lower(first),lower(before));assert.equal(first.cue,'pain');
 pain.clock.age=.05;const middle=sample(owner,1.05);assert.ok(middle.jawOpen>0&&middle.jawOpen<before.jawOpen);
 pain.clock.age=.15;const settled=sample(owner,1.15),raw=sampleYautjaFaceV267({morph:'classic',cue:'pain',cueAt:0,now:.15,reduceMotion:true});assert.deepEqual(lower(settled),lower(raw));
});
test('entry from a visible neutral face is continuous even when its first received frame is late',()=>{
 const owner={},v=voice('roar',.5);sample(owner,1);attachHuntVocalReceipt(owner,v.receipt);
 assert.equal(sample(owner,1).jawOpen,0);v.clock.age=.55;const middle=sample(owner,1.05);assert.ok(middle.jawOpen>.3&&middle.jawOpen<.7);
 v.clock.age=.61;assert.equal(sample(owner,1.11).jawOpen,1);
});
test('invalidated receipt releases in 160 ms and can never fall back to replaying its old scene cue',()=>{
 const owner={},v=voice('roar',.7);triggerHuntFaceCue(owner,'roar',0);attachHuntVocalReceipt(owner,v.receipt);const before=sample(owner,.1);
 v.clock.age=null;const start=sample(owner,.2);assert.equal(start.cue,'idle');assert.deepEqual(lower(start),lower(before));
 const half=sample(owner,.28);assert.ok(half.jawOpen>.45&&half.jawOpen<.55);assert.equal(sample(owner,.37).jawOpen,0);
 v.clock.age=.8;attachHuntVocalReceipt(owner,v.receipt);assert.equal(sample(owner,.4).jawOpen,0);assert.equal(getHuntFacePerformance(owner).vocalReceipt,undefined);
});
test('finished, nonfinite, reversed and throwing audio clocks cannot produce NaNs or restart a vocal',()=>{
 for(const invalid of [NaN,Infinity,-.1,2.1,null,'throw']){
  const owner={},v=voice('roar',.7);attachHuntVocalReceipt(owner,v.receipt);sample(owner,0);
  v.clock.age=invalid;if(invalid==='throw')v.receipt.time=()=>{throw new Error('disposed');};
  sample(owner,.1);const ended=sample(owner,.3);assert.equal(ended.jawOpen,0);assert.equal(ended.cue,'idle');assert.ok(Number.isFinite(ended.gazeX));
 }
 const owner={},v=voice('roar',.7);attachHuntVocalReceipt(owner,v.receipt);sample(owner,0);v.clock.age=.6;sample(owner,.1);assert.equal(sample(owner,.3).jawOpen,0);
});
test('a rejected lower-priority request preserves an audible pose even while gaze is changing',()=>{
 const owner={},v=voice('roar',.7);attachHuntVocalReceipt(owner,v.receipt);sample(owner,1);
 triggerHuntFaceCue(owner,'click',1.1);attachHuntVocalReceipt(owner,null);setHuntFaceIntent(owner,{gaze:{x:-1,y:0}});
 const face=sample(owner,1.15);assert.equal(face.cue,'roar');assert.equal(face.jawOpen,1);assert.ok(face.gazeX<-.8);
});
test('a pending asynchronous vocal request cannot erase the still-audible expression between renders',()=>{
 const owner={},v=voice('roar',.7);attachHuntVocalReceipt(owner,v.receipt);sample(owner,1);
 triggerHuntFaceCue(owner,'click',1.1);const pending=sample(owner,1.15);assert.equal(pending.cue,'roar');assert.equal(pending.jawOpen,1);
 attachHuntVocalReceipt(owner,null);const refused=sample(owner,1.2);assert.equal(refused.cue,'roar');assert.deepEqual(lower(refused),lower(pending));
});
test('breath receipts articulate softly without borrowing the roar curve or inventing a sixth voice',()=>{
 const owner={},v=voice('breath',.4,1.4);attachHuntVocalReceipt(owner,v.receipt);const face=sample(owner,1);
 assert.equal(face.cue,'idle');assert.ok(face.jawOpen>.03&&face.jawOpen<.08);assert.ok(face.throatCompression>face.jawOpen);
 const base=sampleYautjaFaceV267({morph:'classic',now:1,reduceMotion:true}),point={x:.74,y:.75};
 assert.notDeepEqual(deformYautjaFacePointV267(point.x,point.y,{...base,throatCompression:.3}),point);
});
test('physical effort is visual intent only, relaxes smoothly, and respects opaque versus open masks',()=>{
 const owner={};sample(owner,1);setHuntFaceIntent(owner,{exertion:1});const active=sample(owner,1.5);
 assert.ok(active.jawOpen>0&&active.jawOpen<.05);assert.equal(getHuntFacePerformance(owner).vocalReceipt,undefined);
 const closed=sample(owner,1.6,{maskWorn:true});assert.equal(closed.jawOpen,0);assert.equal(closed.throatCompression,0);assert.ok(Object.values(closed.mandibles).every(x=>x===0));
 const openFeral=sample(owner,1.7,{morph:'feral',maskWorn:false});assert.ok(openFeral.jawOpen>0);
 setHuntFaceIntent(owner,{exertion:0});const release=sample(owner,1.7);assert.equal(release.jawOpen,openFeral.jawOpen);assert.ok(sample(owner,4.7).jawOpen<.0001);
});
test('pause freezes all four layers and resumes by settling an invalidated voice without replay',()=>{
 const owner={},v=voice('roar',.7);attachHuntVocalReceipt(owner,v.receipt);sample(owner,1);setHuntFaceIntent(owner,{gaze:{x:.8,y:.5},exertion:.8});const before=sample(owner,1.2);
 v.clock.age=null;assert.deepEqual(sample(owner,1.2,{paused:true}),before);assert.deepEqual(sample(owner,20,{paused:true}),before);
 const resumed=sample(owner,20.1);assert.deepEqual(lower(resumed),lower(before));assert.ok(Math.abs(resumed.gazeX-before.gazeX)<1e-10);
 assert.ok(sample(owner,20.3).jawOpen<.05);assert.equal(getHuntFacePerformance(owner).vocalReceipt,undefined);
});
test('reduced motion removes automatic blink and breathing oscillation but retains explicit intent',()=>{
 const owner={};sample(owner,4.7,{reduceMotion:true});setHuntFaceIntent(owner,{exertion:1,gaze:{x:0,y:-1}});
 const a=sample(owner,10,{reduceMotion:true}),b=sample(owner,10.6,{reduceMotion:true});assert.equal(a.leftBlink,0);assert.ok(Math.abs(a.jawOpen-b.jawOpen)<1e-10);assert.ok(a.gazeY<-.99);
 triggerHuntFaceCue(owner,'blink',10.6);assert.ok(sample(owner,10.7,{reduceMotion:true}).leftBlink>.9);
});
test('owner disposal, timeline reversal and invalid intents retain finite independent state',()=>{
 const owner={player:{health:100}},before=JSON.stringify(owner);sample(owner,1);setHuntFaceIntent(owner,{gaze:{x:Infinity,y:NaN,weight:NaN},exertion:Infinity});const face=sample(owner,2);
 assert.equal(face.gazeX,0);assert.equal(face.gazeY,0);assert.equal(face.jawOpen,0);assert.equal(JSON.stringify(owner),before);
 const v=voice('roar',.7);attachHuntVocalReceipt(owner,v.receipt);sample(owner,3);releaseHuntFaceVoice(owner);sample(owner,3.1);assert.equal(sample(owner,0).jawOpen,0);
 clearHuntFacePerformance(owner);assert.equal(getHuntFacePerformance(owner).mixer,undefined);assert.equal(sample({},1).jawOpen,0);
});
test('every native family retains positive mesh winding with voice, gaze, blink and effort combined',()=>{
 for(const morph of YAUTJA_FACE_FAMILIES_V267){const owner={},v=voice('roar',.6);sample(owner,1,{morph});attachHuntVocalReceipt(owner,v.receipt);sample(owner,1,{morph});v.clock.age=.8;setHuntFaceIntent(owner,{gaze:{x:1,y:-1},exertion:1});triggerHuntFaceCue(owner,'blink',1.1);
 const face=sample(owner,1.2,{morph});assert.ok(face.jawOpen>.8&&face.leftBlink>.9&&face.gazeX>.8);
 for(let y=0;y<20;y++)for(let x=0;x<20;x++){
  const a=deformYautjaFacePointV267(x/20,y/20,face),b=deformYautjaFacePointV267((x+1)/20,y/20,face),c=deformYautjaFacePointV267(x/20,(y+1)/20,face),d=deformYautjaFacePointV267((x+1)/20,(y+1)/20,face);
  for(const[p,q,r]of[[a,b,d],[a,d,c]])assert.ok((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)>.0001,`${morph}: folded triangle`);
 }
 }
});
