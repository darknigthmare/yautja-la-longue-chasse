import assert from 'node:assert/strict';
import test from 'node:test';
import { coverMedicompTreatmentV112 } from '../scripts/lib/qa-hunt-campaign-input-v112.mjs';

const scout = {x:100,y:200,width:72,height:116,grounded:true,climbing:false,
  melee:{phase:'idle',defensePhase:'neutral'}};
const route = {held:['right','aim'],pressed:['heal','scan'],pointer:{x:20,y:70},reason:'travel'};
const scene = {
  player:scout,enemies:[],boss:{active:false,alive:true,x:7000,y:0},
  world:{hazards:[]},huntRites:{},
};
const prepare = game => coverMedicompTreatmentV112(game,route);

test('the campaign controller releases movement and aims only after Medicomp',()=>{
  assert.deepEqual(prepare(scene),{
    held:[],pressed:['heal'],pointer:null,reason:'begin or resume the native Medicomp under cover',
  });
  assert.deepEqual(route.held,['right','aim']);
  assert.deepEqual(prepare({...scene,player:{...scout,medicompTreatment:{phase:'preparation',interrupted:false}}}),{
    held:[],pressed:[],pointer:null,reason:'let the native Medicomp finish',
  });
});

test('the controller resumes an engaged last dose and never restarts on each frame',()=>{
  const paused={...scene,player:{...scout,medicomps:0,medicompTreatment:{phase:'application',interrupted:true}}};
  const travel={...route,pressed:['scan']};
  assert.deepEqual(coverMedicompTreatmentV112(paused,travel).pressed,['heal']);
  const applying={...paused,player:{...paused.player,medicompTreatment:{phase:'application',interrupted:false}}};
  assert.deepEqual(coverMedicompTreatmentV112(applying,travel).pressed,[]);
});

test('the controller retains ordinary evasive actions near a live threat or hazard',()=>{
  const enemy={active:true,alive:true,x:400,y:200,width:70,height:110};
  const hazard={x:99,y:290,width:200,height:70};
  for(const game of [
    {...scene,enemies:[enemy]},
    {...scene,boss:{...enemy,x:720}},
    {...scene,world:{hazards:[hazard]}},
  ]){
    const decision=prepare(game);
    assert.deepEqual(decision.held,route.held);
    assert.deepEqual(decision.pressed,['scan']);
  }
});

test('the controller protects a held rite and leaves unmodified routes alone',()=>{
  assert.deepEqual(prepare({...scene,trophyExtracting:true}).pressed,['scan']);
  assert.deepEqual(prepare({...scene,trophyVictory:{complete:false}}).pressed,['scan']);
  assert.deepEqual(prepare({...scene,huntRites:{operation:{action:'harvest-bone'}}}).pressed,['scan']);
  assert.deepEqual(prepare({...scene,player:{...scout,grounded:false}}).pressed,['scan']);
  const travel={...route,pressed:['scan']};
  assert.equal(coverMedicompTreatmentV112(scene,travel),travel);
});
