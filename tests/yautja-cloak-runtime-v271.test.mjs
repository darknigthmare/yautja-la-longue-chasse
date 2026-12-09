import test from 'node:test';
import assert from 'node:assert/strict';
import {getHuntFacePerformance,transitionHunterCloak,sampleHunterCloak,clearHuntFacePerformance} from '../app/game/huntFacePerformance.ts';
import {YAUTJA_CLOAK_PROFILES_V267,sampleYautjaCloakV267} from '../app/game/biomaskStealthEffectsV267.ts';
const profiles=Object.keys(YAUTJA_CLOAK_PROFILES_V267),causes=['manual','water','damage','energy'];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('gameplay rendering keeps the engaged cloak profile when the appearance preference changes',()=>{
  for(const first of profiles)for(const selected of profiles){
    const owner={};transitionHunterCloak(owner,true,first,1);
    const frame=sampleHunterCloak(owner,{profile:selected,cloaked:true,now:1.21});
    const expected=sampleYautjaCloakV267({profile:first,cloaked:true,now:1.21,changedAt:1,fromAmount:0});
    assert.equal(frame.profile,first);close(frame.cloakAmount,expected.cloakAmount);close(frame.refractionPx,expected.refractionPx);
    assert.equal(getHuntFacePerformance(owner).cloakProfile,first);
  }
});

test('reversing a ruptured decloak uses its actual amount and old cause before the next profile begins',()=>{
  for(const profile of profiles)for(const next of profiles)for(const rupture of causes){
    const owner={};transitionHunterCloak(owner,true,profile,0);
    transitionHunterCloak(owner,false,profile,2,rupture);
    const before=sampleHunterCloak(owner,{profile:next,cloaked:false,now:2.1});
    assert.equal(before.rupture,rupture);assert.ok(before.cloakAmount>0&&before.cloakAmount<1);
    transitionHunterCloak(owner,true,next,2.1);
    const after=sampleHunterCloak(owner,{profile,cloaked:true,now:2.1});
    assert.equal(after.profile,next);assert.equal(after.rupture,'manual');close(after.cloakAmount,before.cloakAmount);
    const advancing=sampleHunterCloak(owner,{profile,cloaked:true,now:2.2});assert.ok(advancing.cloakAmount>after.cloakAmount);
  }
});

test('duplicate target notifications preserve transition timing, amount and rupture ownership',()=>{
  const owner={};transitionHunterCloak(owner,true,'feral-2022',0);
  transitionHunterCloak(owner,false,'feral-2022',2,'water');
  const before=sampleHunterCloak(owner,{profile:'classic-1987',cloaked:false,now:2.2});
  transitionHunterCloak(owner,false,'upgrade-2018',2.2,'manual');
  const after=sampleHunterCloak(owner,{profile:'surface-2010',cloaked:false,now:2.2});
  assert.deepEqual(after,before);assert.equal(getHuntFacePerformance(owner).cloakAt,2);
});

test('invalid transition requests leave the current visible state intact',()=>{
  const owner={};transitionHunterCloak(owner,true,'classic-1987',1);
  const before=sampleHunterCloak(owner,{profile:'classic-1987',cloaked:true,now:1.2});
  for(const now of [NaN,Infinity,-Infinity,-1])transitionHunterCloak(owner,false,'feral-2022',now,'damage');
  assert.deepEqual(sampleHunterCloak(owner,{profile:'classic-1987',cloaked:true,now:1.2}),before);
});

test('baseline and cleared scenes use their own appearance without inheriting another actor transition',()=>{
  const a={},b={};transitionHunterCloak(a,true,'feral-2022',1);
  assert.equal(sampleHunterCloak(b,{profile:'surface-2010',cloaked:false,now:1.2}).cloakAmount,0);
  const loaded=sampleHunterCloak(b,{profile:'surface-2010',cloaked:true,now:1.2});assert.equal(loaded.cloakAmount,1);assert.equal(loaded.profile,'surface-2010');
  clearHuntFacePerformance(a);const reset=sampleHunterCloak(a,{profile:'upgrade-2018',cloaked:false,now:0});assert.equal(reset.cloakAmount,0);assert.equal(reset.profile,'upgrade-2018');
});

test('reduced motion snaps the visible target while retaining the engaged profile and no refraction or rim',()=>{
  const owner={};transitionHunterCloak(owner,true,'surface-2010',1);
  const frame=sampleHunterCloak(owner,{profile:'feral-2022',cloaked:true,now:1.01,reduceMotion:true});
  assert.equal(frame.profile,'surface-2010');assert.equal(frame.cloakAmount,1);assert.equal(frame.refractionPx,0);assert.equal(frame.edgePulse,0);
});

test('a resumed already-cloaked hunter keeps its appearance profile on the first forced interruption',()=>{
  for(const profile of profiles){
    const owner={};const loaded=sampleHunterCloak(owner,{profile,cloaked:true,now:12});
    assert.equal(loaded.cloakAmount,1);assert.equal(getHuntFacePerformance(owner).cloakProfile,profile);
    transitionHunterCloak(owner,false,getHuntFacePerformance(owner).cloakProfile??'classic-1987',12,'water');
    const interrupted=sampleHunterCloak(owner,{profile:'classic-1987',cloaked:false,now:12.1});
    assert.equal(interrupted.profile,profile);assert.equal(interrupted.rupture,'water');assert.ok(interrupted.cloakAmount<1);
  }
});
