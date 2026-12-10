import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:'export * from "./app/game/isles/islesHunterPresentationV269";export * from "./app/game/isles/islesVocalProtocolV270";',resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node',logLevel:'silent'});
const M=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const session='native-burst-v271',appearance={presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',skinId:'ochre-mottle',biomaskId:'jungle',dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',armorTintId:'bronze',trophyAdornmentId:'skull-spine',laserColorId:'crimson'};
const profile=M.buildIslesHunterAppearanceV269({appearance,loadout:{armorId:'hunter',weaponIds:['wristblades','plasma-caster'],gearIds:['audio-decoy','motion-sensor']},gauntletVariantId:'jungle-hunter'});assert.ok(profile);
const frame={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:true,weaponSlot:0,aiming:false,aimAngle:0,bladeExtension:0,cloakProfile:'classic-1987',cloakAmount:0};
const pose=(seq,t,extra={})=>({v:1,session,revision:1,seq,t,frame:{...frame,...extra}});
const setup=()=>{const store=M.createIslesPresentationStoreV269();store.sync([{id:'a',presentationSession:session}]);assert.equal(store.appearance('a',{v:1,session,revision:1,profile},0),true);assert.equal(store.presentation('a',pose(1,10),1000),true);return store;};

test('a valid fresh pose in a queued batch immediately repairs the clock before any view call',()=>{
  for(const explicit of [false,true]){
  const store=setup(),vocals=M.createIslesVocalStoreV270(id=>store.clock(id));vocals.sync([{id:'a',presentationSession:session}]);
  const receive=(packet,now)=>explicit?store.receivePresentation('a',packet,now):store.presentation('a',packet,now);
  assert.deepEqual(receive(pose(2,10.1),2000),explicit?{accepted:true,publishable:true}:true);
  assert.equal(store.clock('a').receivedAt,1100);
  assert.deepEqual(receive(pose(3,10.9,{pose:'run',speed:4}),2001),explicit?{accepted:true,publishable:false}:false,'valid snapshot admission is distinct from the retained 25ms publication/cue budget');
  assert.deepEqual(store.clock('a'),{session,revision:1,offsetMs:-9000,receivedAt:1900});
  const packet={v:1,session,revision:1,seq:1,t:10.9,action:'start',cue:'roar',variant:1,duration:2.1,maskClosed:true};
  assert.equal(vocals.receive('a',packet,2001),true,'fresh actual voice is admitted without a preceding presentation view');
  assert.equal(vocals.view('a',2001).voice.startedAt,1.9);
  const view=store.view('a',2001);assert.equal(view.fresh,true);assert.equal(view.ageMs,101);assert.equal(view.frame.pose,'run');
  }
});

test('coalescing does not invent a fresh timestamp for an old or aged baseline pose',()=>{
  const store=setup();store.presentation('a',pose(2,10.1),5000);
  store.presentation('a',{...pose(3,10.2),baseline:true,ageMs:3000},5001);
  assert.equal(store.clock('a').receivedAt,1200);
  const view=store.view('a',6000);assert.equal(view.receivedAt,1200);assert.equal(view.ageMs,4800);assert.equal(view.fresh,false);
});

test('the 25ms cue budget consumes throttled IDs without replay or replacing an existing cue anchor',()=>{
  const store=setup();
  store.presentation('a',pose(2,10.1,{maskFlash:{seq:1},faceCue:{seq:1,cue:'click'}}),1150);
  assert.equal(store.view('a',1150).maskFlashAt,1.1);
  assert.equal(store.presentation('a',pose(3,10.125,{maskWorn:false,maskFlash:{seq:2},faceCue:{seq:2,cue:'roar'}}),1151),false);
  let view=store.view('a',1151);assert.equal(view.frame.maskWorn,false);assert.equal(view.maskFlashAt,1.1);assert.equal(view.faceCue.cue,'click');
  store.presentation('a',pose(4,10.2,{maskFlash:{seq:2},faceCue:{seq:2,cue:'roar'}}),1250);
  view=store.view('a',1250);assert.equal(view.maskFlashAt,1.1);assert.equal(view.faceCue.cue,'click');
  store.presentation('a',pose(5,10.3,{maskFlash:{seq:3},faceCue:{seq:3,cue:'growl'}}),1350);
  view=store.view('a',1350);assert.equal(view.maskFlashAt,1.3);assert.equal(view.faceCue.seq,3);
});

test('a stale event ID in a delayed batch cannot acquire the newer pose timestamp',()=>{
  const store=setup();
  store.presentation('a',pose(2,10.1,{maskFlash:{seq:8},faceCue:{seq:8,cue:'roar'}}),5000);
  store.presentation('a',pose(3,13.9,{maskFlash:{seq:8},faceCue:{seq:8,cue:'roar'}}),5001);
  const view=store.view('a',5001);assert.equal(view.fresh,true);assert.equal(view.maskFlashAt,null);assert.equal(view.faceCue,null);
  store.presentation('a',pose(4,14,{maskFlash:{seq:8},faceCue:{seq:8,cue:'roar'}}),5100);
  assert.equal(store.view('a',5100).faceCue,null);
});

test('reordered sequence/source time, wrong identity and backwards receipt time cannot alter the current snapshot',()=>{
  const store=setup();store.presentation('a',pose(2,10.1),1100);store.presentation('a',pose(3,10.2),1101);
  const before=store.view('a',1101),clock=store.clock('a');
  for(const [id,packet,now]of [['a',pose(2,10.3),1102],['a',pose(4,10.1),1102],['a',{...pose(4,10.3),session:'wrong-session'},1102],['a',{...pose(4,10.3),revision:2},1102],['other',pose(4,10.3),1102],['a',pose(4,10.3),1099],['a',pose(4,10.3),1100.5]]){
    assert.deepEqual(store.receivePresentation(id,packet,now),{accepted:false,publishable:false});assert.deepEqual(store.clock('a'),clock);assert.deepEqual(store.view('a',1101),before);
  }
  store.sync([]);assert.equal(store.clock('a'),null);assert.equal(store.view('a',1200),null);assert.equal(store.size(),0);
});
