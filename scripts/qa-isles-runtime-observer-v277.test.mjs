import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {installIslesRuntimeObserverV272} from './qa-isles-runtime-observer-v272.mjs';

function fixture() {
  const pending=new Map(),listeners=new Map(),sent=[];let nextHandle=0;
  const model={now:1000,render:0,paused:false,face:{cue:'growl',audioAge:.4},
    audio:{lastUpdateMs:900,started:0,active:1,channels:1,creating:0,suppressed:0,expired:0,failures:0,closed:false,
      peers:[{id:'peer',session:'remote-session',sequence:1,ready:true,cue:'roar',age:.6}]},
    native:[{id:'remote:peer',native:true,vocalCue:'roar',vocalAge:.6}]};
  class NativeSocket {
    get onmessage(){return this.handler;}
    set onmessage(handler){this.handler=handler;}
    send(data){sent.push(data);return 'native-send-result';}
  }
  const game={
    actor:()=>({cloaked:false,cloakEnergy:100}),living:()=>({health:160}),
    remoteAudio:()=>structuredClone(model.audio),face:()=>({...model.face}),
    remotePresentation:()=>({peers:[]}),hunterVisuals:()=>structuredClone(model.native),
    timing:()=>({render:model.render}),seconds:()=>1,roomClock:()=>({simulationSeconds:1,worldSeconds:1}),
    paused:()=>model.paused,vision:()=>'normal',mask:()=>true,
  };
  const window={__islesV1:game,WebSocket:NativeSocket,
    requestAnimationFrame(callback){const handle=++nextHandle;pending.set(handle,callback);return handle;},
    addEventListener(name,callback){listeners.set(name,callback);}};
  const sandbox={window,performance:{timeOrigin:1_000_000,now:()=>model.now},
    document:{hidden:false,hasFocus:()=>true,activeElement:null},Element:class{},Date};
  vm.runInNewContext('('+installIslesRuntimeObserverV272.toString()+')({label:"test"})',sandbox);
  const observer=window.__islesRuntimeTraceV272,socket=new window.WebSocket();socket.onmessage=message=>{
    const body=JSON.parse(message.data).payload.payload.packet;
    if(body.action==='start'&&!model.deferRemoteStart)model.audio.started++;
  };
  const packet=(cue,session,action='start',seq=1)=>({v:1,session,revision:1,seq,t:1,action,cue});
  const wire=(from,body)=>JSON.stringify({event:'broadcast',payload:{event:'vocal',payload:{from,packet:body}}});
  const emit=(direction,action='start',sequence=1)=>{
    const data=direction==='local'?wire('me',packet('growl','local-session',action,sequence)):wire('peer',packet('roar','remote-session',action,sequence));
    return direction==='local'?socket.send(data):socket.handler({data});
  };
  const arm=()=>observer.armVoices('overlap','growl','roar');
  const start=({localAt=1100,remoteAt=1200,frameAt=1400}={})=>{
    assert.equal(arm(),true);model.now=localAt;emit('local');model.now=remoteAt;emit('remote');model.audio.started=1;model.now=frameAt;
  };
  const frame=(complete=true)=>{
    let seenTimestamp=null,seenThis=null;
    // The callback receiver itself is asserted: it must stay the window passed by the observer.
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const handle=window.requestAnimationFrame(function(timestamp){seenTimestamp=timestamp;seenThis=this;if(complete)model.render++;return 'native-callback-result';});
    assert.equal(pending.size,1,'the observer must not create another animation loop');
    const callback=pending.get(handle);pending.delete(handle);
    const result=callback.call(window,37.5);
    assert.equal(seenTimestamp,37.5);assert.equal(seenThis,window);assert.equal(result,'native-callback-result');
    assert.equal(pending.size,0);
  };
  return{model,observer,emit,arm,start,frame,sent};
}

test('voice witness bounds completed playback by positive acceptance observations',()=>{
  const f=fixture();f.start();f.frame();
  const [record]=f.observer.voiceObservations();
  assert.equal(record.name,'overlap');assert.equal(record.state.renderIndex,1);
  assert.equal(record.localVoice.from,'me');assert.equal(record.remoteVoice.from,'peer');
  assert.equal(record.localVoice.cue,'growl');assert.equal(record.remoteVoice.cue,'roar');
  assert.equal(record.playbackStarts.local.epochMs,1_001_100);
  assert.equal(record.playbackStarts.remote.epochMs,1_001_200);
  assert.equal(record.playbackSpan.fromEpochMs,1_001_200);
  assert.equal(record.playbackSpan.throughEpochMs,1_001_400);
  assert.equal(f.observer.report().errors.length,0);
  assert.equal(f.sent.length,1,'observing a socket must not send another packet');
});

test('active voices without a completed render cannot satisfy the witness',()=>{
  const f=fixture();f.start();f.frame(false);
  assert.equal(f.observer.voiceObservations().length,0);
  assert.equal(f.observer.report().updates.length,0);
});

test('an absent actual remote channel or receipt cannot satisfy the witness',()=>{
  for(const change of [m=>{m.audio.active=0;},m=>{m.audio.channels=0;},m=>{m.audio.peers=[];},m=>{m.audio.peers[0].age=null;}]){
    const f=fixture();f.start();change(f.model);f.frame();assert.equal(f.observer.voiceObservations().length,0);
  }
});

test('wrong local, remote or native facial voices cannot satisfy the witness',()=>{
  for(const change of [m=>{m.face.cue='click';},m=>{m.audio.peers[0].cue='click';},m=>{m.native[0].vocalCue='click';},m=>{m.native[0].native=false;}]){
    const f=fixture();f.start();change(f.model);f.frame();assert.equal(f.observer.voiceObservations().length,0);
  }
});

test('expired local playback and pre-arm starts cannot satisfy the witness',()=>{
  const expired=fixture();expired.start();expired.model.face.audioAge=null;expired.frame();assert.equal(expired.observer.voiceObservations().length,0);
  const old=fixture();old.emit('local');old.emit('remote');old.arm();old.model.audio.started=1;old.frame();assert.equal(old.observer.voiceObservations().length,0);
});

test('stop, replay and mismatched packet ownership cannot satisfy the witness',()=>{
  for(const [direction,action]of [['local','stop'],['remote','stop'],['local','start'],['remote','start']]){
    const f=fixture();f.start();f.emit(direction,action);f.frame();assert.equal(f.observer.voiceObservations().length,0);
  }
  const f=fixture();f.start();f.model.audio.peers[0].sequence=2;f.frame();assert.equal(f.observer.voiceObservations().length,0);
});

test('a later readback keeps the original observation without extending playback',()=>{
  const f=fixture();f.start();f.frame();const before=JSON.stringify(f.observer.voiceObservations());
  f.model.now=5000;f.model.face.audioAge=null;f.model.audio.active=0;f.model.audio.peers[0].age=null;f.frame();
  assert.equal(JSON.stringify(f.observer.voiceObservations()),before);
  assert.equal(f.observer.snapshot().face.audioAge,null);assert.equal(f.observer.snapshot().audio.active,0);
  assert.equal(f.observer.armVoices('overlap','growl','roar'),false);
});

test('voice observation storage is bounded independently of later arming requests',()=>{
  const f=fixture();f.start();f.frame();
  assert.equal(f.observer.armVoices('second','growl','roar'),true);
  f.model.now=1500;f.emit('local','start',2);f.model.audio.peers[0].sequence=2;f.emit('remote','start',2);f.model.audio.started=2;f.model.now=1600;f.frame();
  assert.equal(f.observer.voiceObservations().length,2);
  assert.equal(f.observer.armVoices('third','growl','roar'),false);
});

test('network catch-up offsets cannot create an overlap between disjoint observed spans',()=>{
  const a=fixture();a.model.face.audioAge=.3;a.model.audio.peers[0].age=.4;a.start();a.frame();
  const b=fixture();b.model.face.audioAge=.35;b.model.audio.peers[0].age=.3;b.start({localAt:1150,remoteAt:1450,frameAt:1500});b.frame();
  const records=[a.observer.voiceObservations()[0],b.observer.voiceObservations()[0]];
  const oldStarts=records.map(record=>Math.max(record.state.epochMs-record.state.face.audioAge*1000,record.state.epochMs-record.remote.age*1000));
  const through=Math.min(...records.map(record=>record.playbackSpan.throughEpochMs));
  assert.ok(through>Math.max(...oldStarts),'subtracting offset-inclusive audio positions would produce a false overlap');
  assert.ok(through<Math.max(...records.map(record=>record.playbackSpan.fromEpochMs)),'positive observations keep the actual spans disjoint');
});

test('an asynchronous channel needs a later active render to form a positive span',()=>{
  const f=fixture();f.model.deferRemoteStart=true;f.start();f.frame();
  assert.equal(f.observer.voiceObservations().length,0,'the first active observation alone is an instant, not a played interval');
  f.model.now=1600;f.frame();
  const [record]=f.observer.voiceObservations();
  assert.equal(record.playbackStarts.remote.source,'first-active-native-render');
  assert.equal(record.playbackStarts.remote.epochMs,1_001_400);
  assert.equal(record.playbackSpan.throughEpochMs,1_001_600);
});

test('render hooks run once per completed render, after its update is recorded, and can be released',()=>{
  const f=fixture(),seen=[];
  const release=f.observer.afterRender(()=>{const update=f.observer.lastObservedUpdate();seen.push({index:update.renderIndex,finishedAt:update.callbackFinishedAt,now:f.model.now});});
  assert.equal(typeof release,'function');
  f.frame(false);assert.deepEqual(seen,[],'a frame without a completed render must not call a barrier hook');
  f.model.now=1400;f.frame();
  assert.deepEqual(seen,[{index:1,finishedAt:1400,now:1400}],'the hook sees the update completed in the same frame callback');
  release();f.model.now=1500;f.frame();assert.equal(seen.length,1);
  assert.equal(f.observer.report().errors.length,0);
});

test('render hooks are bounded and isolate a failing hook',()=>{
  const f=fixture(),releases=[];let calls=0;
  releases.push(f.observer.afterRender(()=>{throw new Error('broken QA hook');}));
  for(let i=1;i<8;i++)releases.push(f.observer.afterRender(()=>{calls++;}));
  assert.ok(releases.every(release=>typeof release==='function'));
  assert.equal(f.observer.afterRender(()=>{}),null,'a ninth simultaneous hook is refused');
  assert.equal(f.observer.afterRender('not a function'),null);
  f.frame();assert.equal(calls,7);assert.equal(f.observer.report().errors.length,1);
  assert.equal(f.observer.report().updates.length,1,'a failing hook cannot remove the completed update');
  releases[0]();assert.equal(typeof f.observer.afterRender(()=>{}),'function');
});
