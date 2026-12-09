import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`export * from './app/game/isles/islesRemoteHunterV269';
export {defaultSave} from './app/game/save';
export {buildIslesHunterAppearanceV269} from './app/game/isles/islesHunterPresentationV269';`,resolveDir:process.cwd(),loader:'ts'},
  bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const G=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const save=G.defaultSave(),profile=G.buildIslesHunterAppearanceV269({...save,gauntletVariantId:'jungle-hunter'});
assert.ok(profile);
const frame={pose:'run',phase:2,speed:7.5,verticalVelocity:-20,maskWorn:true,weaponSlot:1,aiming:true,aimAngle:.25,bladeExtension:1,
  cloakProfile:'feral-2022',cloakAmount:.4,mud:.7,leap:{phase:'flight',charge:.8,elapsedSeconds:.2}};
const view={session:'peer-session-one',revision:1,profile,frame,receivedAt:1000,ageMs:100,fresh:true,maskFlashAt:1,faceCue:{cue:'growl',at:1,seq:4}};
const input={id:'p1',state:{x:10,y:2,z:5,facing:1,cloaked:true,health:100},presentation:view,nowMs:1100,seconds:20,yaw:0};

test('native remote keeps equipped identity and observer-relative rig, without gameplay fields',()=>{
  const map=G.createIslesRemoteHuntersV269(),entity=map.entity(input);
  assert.equal(entity.hunterKit,profile);assert.equal(entity.hunterKitKey,'p1:peer-session-one:1');
  assert.equal(entity.hunterFrame.speed,300);assert.equal(entity.hunterFrame.verticalVelocity,-800);assert.equal(entity.hunterFrame.facing,1);assert.equal(entity.hunterFrame.weaponSlot,1);assert.ok(entity.hunterFrame.rigFrame);
  assert.equal(entity.hunterFrame.maskWorn,true);assert.equal(entity.signature.mud,.7);
  assert.equal(entity.hunterFrame.vocalReceipt,undefined,'remote cue cannot play or control local audio');
  assert.deepEqual([entity.x,entity.y,entity.z],[10,2,5]);
  assert.equal(map.entity({...input,yaw:Math.PI}).hunterFrame.facing,-1);
  assert.equal('damage' in entity,false);assert.equal('inventory' in entity,false);
});

test('cue clocks stay stable across fixed-step jitter and change only on a new event',()=>{
  const map=G.createIslesRemoteHuntersV269(),first=map.entity(input);
  const next=map.entity({...input,seconds:20.016,nowMs:1119});
  assert.equal(next.hunterFrame.faceCue.at,first.hunterFrame.faceCue.at);
  assert.equal(next.hunterFrame.maskFlashAt,first.hunterFrame.maskFlashAt);
  assert.equal(first.hunterFrame.maskFlashAt,1);assert.equal(first.hunterFrame.maskFlashNow,1.1);
  const newCue=map.entity({...input,seconds:21,nowMs:2100,presentation:{...view,faceCue:{cue:'roar',at:2,seq:5},maskFlashAt:2}});
  assert.equal(newCue.hunterFrame.faceCue.cue,'roar');assert.equal(newCue.hunterFrame.faceCue.at,20.9);
  assert.equal(newCue.hunterFrame.maskFlashAt,2);assert.equal(newCue.hunterFrame.maskFlashNow,2.1);
});

test('stale peers settle to idle without replaying optics, voice, aim, leap or blade motion',()=>{
  const entity=G.createIslesRemoteHuntersV269().entity({...input,presentation:{...view,fresh:false,ageMs:1200}});
  assert.equal(entity.hunterKit,profile);assert.equal(entity.hunterFrame.pose,'idle');assert.equal(entity.hunterFrame.speed,0);
  assert.equal(entity.hunterFrame.faceCue,undefined);assert.equal(entity.hunterFrame.maskFlashAt,-100);assert.equal(entity.hunterFrame.rigFrame,undefined);
  assert.equal(entity.hunterFrame.aiming,false);assert.equal(entity.hunterFrame.bladeExtension,0);assert.equal(entity.hunterFrame.maskWorn,true);
});

test('legacy peers retain their existing volume; membership and session changes release cue anchors',()=>{
  const map=G.createIslesRemoteHuntersV269();
  const old=map.entity({...input,presentation:null});assert.equal(old.hunterKit,undefined);assert.equal(old.hunterFrame,undefined);
  map.entity(input);map.retain([]);assert.equal(map.size(),0);
  const rejoin=map.entity({...input,seconds:80,nowMs:90000,presentation:{...view,session:'peer-session-two',faceCue:null,maskFlashAt:null}});
  assert.equal(rejoin.hunterFrame.faceCue,undefined);assert.equal(rejoin.hunterFrame.maskFlashAt,-100);
  assert.equal(rejoin.hunterKitKey,'p1:peer-session-two:1');map.clear();assert.equal(map.size(),0);
});

test('local eight-seat room bounds cue memory to its seven other participants',()=>{
  const map=G.createIslesRemoteHuntersV269();
  for(let i=0;i<20;i++)map.entity({...input,id:'p'+i});
  assert.equal(map.size(),7);map.retain(['p0']);assert.equal(map.size(),1);
});

test('native thermal death age begins on observed death and clears on revival',()=>{
  const map=G.createIslesRemoteHuntersV269(),dead={...input,state:{...input.state,health:0}};
  assert.equal(map.entity(dead).signature.deadFor,0);
  const cooled=map.entity({...dead,nowMs:16100,seconds:35});
  assert.equal(cooled.signature.alive,false);assert.equal(cooled.signature.deadFor,15);
  assert.equal(map.entity({...input,nowMs:17100,seconds:36}).signature.deadFor,0);
});

test('V270 remote receipt drives the native face without replaying the old visual cue after stop',()=>{
  const map=G.createIslesRemoteHuntersV269(),receipt={cue:'roar',duration:2.1,source:'synth',startedAt:1,time:()=>.4};
  const speaking=map.entity({...input,vocalManaged:true,vocalReceipt:receipt});
  assert.equal(speaking.hunterFrame.vocalReceipt,receipt);assert.equal(speaking.hunterFrame.faceCue,undefined);
  const stopped=map.entity({...input,vocalManaged:true,vocalReceipt:null});
  assert.equal(stopped.hunterFrame.vocalReceipt,null);assert.equal(stopped.hunterFrame.faceCue,undefined);
  assert.equal(map.entity(input).hunterFrame.faceCue.cue,'growl','legacy visual-only event stays compatible');
});

test('observer pause, death and stale presentation never pass an audible receipt or optics to the native face',()=>{
  const receipt={cue:'breath',duration:1.4,source:'synth',startedAt:1,time:()=>.4},map=G.createIslesRemoteHuntersV269();
  for(const override of [{paused:true},{state:{...input.state,health:0}},{presentation:{...view,fresh:false}}]){
    const entity=map.entity({...input,vocalManaged:true,vocalReceipt:receipt,...override});
    assert.equal(entity.hunterFrame.vocalReceipt,undefined);assert.equal(entity.hunterFrame.faceCue,undefined);assert.equal(entity.hunterFrame.maskFlashAt,-100);
  }
});

test('appearance revision resets transient event anchors for the newly equipped mask',()=>{
  const map=G.createIslesRemoteHuntersV269();map.entity(input);
  const next=map.entity({...input,presentation:{...view,revision:2,maskFlashAt:null,faceCue:null}});
  assert.equal(next.hunterKitKey,'p1:peer-session-one:2');assert.equal(next.hunterFrame.maskFlashAt,-100);assert.equal(next.hunterFrame.faceCue,undefined);
});
