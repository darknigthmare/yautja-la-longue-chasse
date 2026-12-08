import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleYautjaFaceV267, deformYautjaFacePointV267, YAUTJA_FACE_FAMILIES_V267, YAUTJA_FACE_CUES_V267 } from '../app/game/facialPerformanceV267.ts';
import { hunterMaskEyeRegistration, hunterMaskEyePolygons, HUNTER_MASK_EYE_SOCKETS } from '../app/game/hunterMaskEyes.ts';
import { sampleYautjaCloakV267, yautjaCloakCoverageAt, YAUTJA_CLOAK_PROFILES_V267, normalizeYautjaEffectsPreferences, yautjaMaskFlashV267 } from '../app/game/biomaskStealthEffectsV267.ts';
import { hunterCloakViewport } from '../app/game/hunterCloakCanvas.ts';
import { getHuntFacePerformance, triggerHuntFaceCue, attachHuntVocalReceipt, transitionHunterCloak, sampleHuntFace, pulseHunterMask } from '../app/game/huntFacePerformance.ts';

test('all facial triangles retain winding through every cue and family',()=>{
 let minimum=Infinity;
 for(const family of YAUTJA_FACE_FAMILIES_V267)for(const cue of YAUTJA_FACE_CUES_V267)for(const now of [.06,.2,.4,.7,1,1.4,1.9,3]){
  const sample=sampleYautjaFaceV267({morph:family,cue,cueAt:0,now});
  for(let y=0;y<20;y++)for(let x=0;x<20;x++){
   const a=deformYautjaFacePointV267(x/20,y/20,sample),b=deformYautjaFacePointV267((x+1)/20,y/20,sample),c=deformYautjaFacePointV267(x/20,(y+1)/20,sample),d=deformYautjaFacePointV267((x+1)/20,(y+1)/20,sample);
   for(const [p,q,r]of[[a,b,d],[a,d,c]]){const area=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);minimum=Math.min(minimum,area);assert.ok(area>0,`${family}/${cue}/${now}: folded triangle`);}
  }
 }
 assert.ok(minimum>.0001);
});
test('the neutral crop boundary remains fixed and future cues do not animate early',()=>{
 const sample=sampleYautjaFaceV267({morph:'super',cue:'roar',cueAt:0,now:.6});
 for(let t=0;t<=20;t++){const u=t/20;for(const [x,y]of[[0,u],[1,u],[u,0],[u,1]])assert.deepEqual(deformYautjaFacePointV267(x,y,sample),{x,y});}
 assert.equal(sampleYautjaFaceV267({morph:'classic',cue:'roar',cueAt:10,now:2}).jawOpen,0);
});
test('native 1254px optics have 25 measured contours and no unknown-mask fallback',()=>{
 assert.equal(Object.keys(HUNTER_MASK_EYE_SOCKETS).length,13);
 assert.equal(Object.values(HUNTER_MASK_EYE_SOCKETS).reduce((n,r)=>n+r.lenses.length,0),25);
 for(const value of Object.values(HUNTER_MASK_EYE_SOCKETS))for(const lens of value.lenses){assert.ok(lens.length>=6);for(const [x,y]of lens){assert.ok(x>0&&x<1&&y>0&&y<1);}}
 assert.equal(hunterMaskEyeRegistration('feral'),null);assert.equal(hunterMaskEyeRegistration('unknown-custom-head'),null);
 const a=hunterMaskEyePolygons('jungle',{x:0,y:0,width:1,height:1}),b=hunterMaskEyePolygons('jungle',{x:32,y:15,width:90,height:70});
 assert.equal(b[0][0].x,32+a[0][0].x*90);assert.equal(b[0][0].y,15+a[0][0].y*70);
});
test('flash cooldown and reduced-flash intensity are bounded',()=>{
 const owner={};assert.equal(pulseHunterMask(owner,1),true);assert.equal(pulseHunterMask(owner,1.1),false);assert.equal(pulseHunterMask(owner,1.2),true);
 for(let t=0;t<1;t+=.01)assert.ok(yautjaMaskFlashV267({maskId:'jungle',now:t,firedAt:0,aiming:true,reducedFlashes:true})<=.28);
 assert.equal(yautjaMaskFlashV267({maskId:'jungle',now:1,firedAt:2}),0);
});
test('cloak reversals start exactly at the currently visible amount',()=>{
 for(const profile of Object.keys(YAUTJA_CLOAK_PROFILES_V267)){
  const owner={};transitionHunterCloak(owner,true,profile,0);
  const state=getHuntFacePerformance(owner),before=sampleYautjaCloakV267({profile,cloaked:true,now:.2,changedAt:state.cloakAt,fromAmount:state.cloakFrom}).cloakAmount;
  transitionHunterCloak(owner,false,profile,.2);
  const after=sampleYautjaCloakV267({profile,cloaked:false,now:.2,changedAt:state.cloakAt,fromAmount:state.cloakFrom}).cloakAmount;
  assert.equal(after,before);assert.ok(after>0&&after<1);
 }
});
test('coverage profiles remain bounded with deterministic full endpoints',()=>{
 for(const profile of Object.keys(YAUTJA_CLOAK_PROFILES_V267))for(let x=0;x<=1;x+=.07)for(let y=0;y<=1;y+=.07){
  assert.equal(yautjaCloakCoverageAt(profile,0,x,y),0);assert.equal(yautjaCloakCoverageAt(profile,1,x,y),1);
  const middle=yautjaCloakCoverageAt(profile,.53,x,y);assert.ok(middle>=0&&middle<=1);
 }
});
test('clipped cloak buffers retain the original sprite UV origin',()=>{
 const box=hunterCloakViewport({x:-30,y:-45,width:100,height:160},300,200,0);
 assert.deepEqual(box,{x:0,y:0,width:70,height:115,uOffset:.3,vOffset:.28125});
 assert.equal(hunterCloakViewport({x:400,y:400,width:100,height:100},300,200).width,0);
});
test('invalid preferences normalize without retaining arbitrary fields',()=>{
 assert.deepEqual(normalizeYautjaEffectsPreferences({cloakProfile:'nonsense',eyeFlashIntensity:Infinity,automaticEyeFlash:'yes',extra:4}),{cloakProfile:'auto',eyeFlashIntensity:.85,automaticEyeFlash:true});
 assert.equal(normalizeYautjaEffectsPreferences({eyeFlashIntensity:8}).eyeFlashIntensity,1);
 assert.equal(normalizeYautjaEffectsPreferences({eyeFlashIntensity:-8}).eyeFlashIntensity,0);
});
test('transient facial and cloak state does not serialize into a save owner',()=>{
 const owner={player:{health:100}},before=JSON.stringify(owner);triggerHuntFaceCue(owner,'roar',2);pulseHunterMask(owner,2);transitionHunterCloak(owner,true,'feral-2022',2);
 assert.equal(JSON.stringify(owner),before);assert.equal(getHuntFacePerformance({player:{health:100}}).faceCue,undefined);
});
test('a rejected lower-priority vocal restores the previous audible expression',()=>{
 const owner={},receipt={cue:'roar',startedAt:0,duration:2.1,source:'synth',time:()=>.7};
 triggerHuntFaceCue(owner,'roar',0);attachHuntVocalReceipt(owner,receipt);
 triggerHuntFaceCue(owner,'click',.3);attachHuntVocalReceipt(owner,null);
 const sample=sampleHuntFace(owner,{morph:'classic',now:.3});assert.equal(sample.cue,'roar');assert.ok(sample.jawOpen>.8);
});
test('mandibles follow audible time at low simulation FPS and settle after the voice stops',()=>{
 const owner={};let at=.7;triggerHuntFaceCue(owner,'roar',0);attachHuntVocalReceipt(owner,{cue:'roar',startedAt:0,duration:2.1,source:'synth',time:()=>at});
 const a=sampleHuntFace(owner,{morph:'classic',now:.1}),b=sampleHuntFace(owner,{morph:'classic',now:.3});assert.equal(a.jawOpen,b.jawOpen);assert.deepEqual(a.mandibles,b.mandibles);assert.notEqual(a.leftBlink,b.leftBlink);
 at=null;const releasing=sampleHuntFace(owner,{morph:'classic',now:.4});assert.equal(releasing.cue,'idle');assert.equal(releasing.jawOpen,b.jawOpen);
 const ended=sampleHuntFace(owner,{morph:'classic',now:.6});assert.equal(ended.jawOpen,0);
});
