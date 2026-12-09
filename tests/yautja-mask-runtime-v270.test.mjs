import test from 'node:test';
import assert from 'node:assert/strict';
import {bindHunterMask,pulseHunterMask,sampleHunterMask,adoptHunterMaskFlash,clearHunterMask,getHuntFacePerformance,transitionHunterCloak} from '../app/game/huntFacePerformance.ts';
import {YAUTJA_CLOAK_PROFILES_V267,sampleYautjaCloakV267} from '../app/game/biomaskStealthEffectsV267.ts';
const bind=(owner,now,maskId='jungle',worn=true)=>bindHunterMask(owner,{maskId,worn,now});

test('real mask identity gates runtime flashes, including Feral and removal',()=>{
  const owner={};bind(owner,1);assert.equal(pulseHunterMask(owner,1),true);
  assert.ok(sampleHunterMask(owner,{now:1.12})>0);
  bind(owner,1.15,'jungle',false);assert.equal(sampleHunterMask(owner,{now:1.15}),0);
  bind(owner,1.16);assert.equal(sampleHunterMask(owner,{now:1.16}),0);assert.equal(getHuntFacePerformance(owner).maskFlashAt,undefined);
  bind(owner,2,'feral');assert.equal(pulseHunterMask(owner,2),false);assert.equal(sampleHunterMask(owner,{now:2.1,aiming:true}),0);
  bind(owner,3,'unregistered-mask');assert.equal(pulseHunterMask(owner,3),false);
});

test('manual pulse remains usable with automatic flashes disabled',()=>{
  const owner={};bind(owner,1);assert.equal(pulseHunterMask(owner,1,'activation',false),false);
  assert.equal(pulseHunterMask(owner,1,'manual',false),true);
  assert.ok(sampleHunterMask(owner,{now:1.12,automatic:false})>0);
  bind(owner,2);assert.equal(pulseHunterMask(owner,2,'weapon',true),true);
  assert.equal(sampleHunterMask(owner,{now:2.12,automatic:false}),0);
});

test('native adoption uses event age once and cannot replay across pause, mask change or rewind',()=>{
  const owner={};bind(owner,1.1);adoptHunterMaskFlash(owner,{token:'room-a-1',at:1,now:1.1});
  assert.equal(getHuntFacePerformance(owner).maskFlashAt,1);assert.ok(sampleHunterMask(owner,{now:1.12})>0);
  clearHunterMask(owner);bind(owner,1.2);adoptHunterMaskFlash(owner,{token:'room-a-1',at:1,now:1.2});
  assert.equal(sampleHunterMask(owner,{now:1.2}),0);
  bind(owner,1.22,'city');adoptHunterMaskFlash(owner,{token:'room-a-1',at:1,now:1.22});assert.equal(sampleHunterMask(owner,{now:1.22}),0);
  bind(owner,.5);adoptHunterMaskFlash(owner,{token:'room-a-old',at:.4,now:.5});assert.equal(sampleHunterMask(owner,{now:.5}),0);
  bind(owner,2);adoptHunterMaskFlash(owner,{token:'room-a-2',at:2,now:2});assert.ok(sampleHunterMask(owner,{now:2.12})>0);
});

test('events received without a worn mask are consumed, never delayed until equip',()=>{
  const owner={};bind(owner,1,'jungle',false);adoptHunterMaskFlash(owner,{token:1,at:1,now:1});
  bind(owner,1.1);adoptHunterMaskFlash(owner,{token:1,at:1,now:1.1});assert.equal(sampleHunterMask(owner,{now:1.12}),0);
  adoptHunterMaskFlash(owner,{token:2,at:2,now:2});assert.ok(sampleHunterMask(owner,{now:2.12})>0);
});

test('cloak changes profile without recomputing the current amount under the new duration',()=>{
  const profiles=Object.keys(YAUTJA_CLOAK_PROFILES_V267);
  for(const previous of profiles)for(const next of profiles){
    const owner={};transitionHunterCloak(owner,true,previous,1);
    const before=getHuntFacePerformance(owner),amount=sampleYautjaCloakV267({profile:previous,cloaked:true,now:1.2,changedAt:before.cloakAt,fromAmount:before.cloakFrom}).cloakAmount;
    transitionHunterCloak(owner,false,next,1.2,'water');const after=getHuntFacePerformance(owner);
    assert.equal(after.cloakFrom,amount,previous+' → '+next);
    assert.equal(sampleYautjaCloakV267({profile:next,cloaked:false,now:1.2,changedAt:after.cloakAt,fromAmount:after.cloakFrom,rupture:'water'}).cloakAmount,amount);
  }
});
