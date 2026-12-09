import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:'export * from "./app/game/isles/islesRemoteAudioV270";',resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const M=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const durations={click:1.1,growl:1.6,roar:2.1,pain:.75,breath:1.4};
const listener={x:0,y:0,z:0,yaw:0};
const voice=(seq,at,cue='growl',extra={})=>({seq,startedAt:at/1000,cue,variant:2,duration:durations[cue],maskClosed:true,...extra});
const peer=(id='a',seq=0,event=null,extra={})=>{
  const session=extra.session??'remote-session-'+id,revision=extra.revision??1;
  return {id,state:{x:1,y:0,z:0,health:100,...extra.state},presentation:{session,revision,profile:{},frame:{maskWorn:true},
    receivedAt:0,ageMs:0,fresh:true,faceCue:null,maskFlashAt:null,...extra.presentation},
    vocal:{session,revision,seq,receivedAt:0,voice:event,...extra.vocal}};
};
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
const microtasks=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};

function harness(overrides={}){
  let now=1000;const channels=[],factories=[];
  const makeChannel=id=>{
    let token=0,dead=false;const c={id,calls:[],spatial:[],stops:0,disposes:0,invalid:false,
      cue(cue,options){const own=++token;this.calls.push({cue,options:{...options}});
        const startedAt=now/1000-options.offsetSeconds,duration=durations[cue];
        const receipt={cue,startedAt,duration,source:'synth',variant:options.variant,time:()=>{
          const age=now/1000-startedAt;return !dead&&!c.invalid&&own===token&&age>=0&&age<duration?age:null;}};
        this.last=receipt;return receipt;},
      setSpatial(gain,pan){this.spatial.push({gain,pan});},stop(){token++;this.stops++;},dispose(){dead=true;token++;this.disposes++;}};
    channels.push(c);return c;
  };
  const audio=M.createIslesRemoteAudioV270({nowMs:()=>now,createChannel:(id,session)=>{factories.push({id,session});return overrides.factory?overrides.factory(id,session,makeChannel,()=>now,value=>now=value):makeChannel(id);},
    ...overrides.options});
  return {audio,channels,factories,makeChannel,get now(){return now;},set now(value){now=value;},
    update(peers,at=now,extra={}){now=at;audio.update({nowMs:at,listener,peers,...extra});}};
}

test('a join consumes its first event; V269 visual cues alone never start or prolong audio',()=>{
  const h=harness();h.update([peer('a',1,voice(1,1000))]);assert.equal(h.factories.length,0);
  h.update([peer('a',1,voice(1,1000))],1010);assert.equal(h.factories.length,0);
  h.update([peer('a',1,voice(1,1000),{presentation:{frame:{maskWorn:true,faceCue:{seq:999,cue:'roar'}},faceCue:{seq:999,cue:'roar',at:1.02}}})],1020);
  assert.equal(h.factories.length,0,'legacy faceCue is visual only');
  h.update([peer('a',2,voice(2,1100))],1100);assert.equal(h.channels.length,1);
  const receipt=h.audio.receipt('a');assert.strictEqual(receipt,h.channels[0].last,'native face receives the actual audio receipt');
  h.update([peer('a',2,voice(2,1100))],1200);assert.strictEqual(h.audio.receipt('a'),receipt,'absence of pose faceCue does not cut audio');
  h.update([peer('a',3,null)],1210);assert.equal(h.audio.receipt('a'),null);assert.equal(receipt.time(),null);
});

test('source variant, filter state and start offset reach the owned channel and the face follows its receipt clock',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',1,voice(1,1100,'click',{variant:1,maskClosed:false}))],1125);
  const c=h.channels[0],call=c.calls[0];assert.equal(call.cue,'click');assert.equal(call.options.variant,1);assert.equal(call.options.maskClosed,false);
  assert.ok(Math.abs(call.options.offsetSeconds-.025)<1e-8);assert.equal(call.options.gain,.7);assert.equal(call.options.pan,1);
  const receipt=h.audio.receipt('a');assert.ok(Math.abs(receipt.time()-.025)<1e-8);
  h.update([peer('a',1,voice(1,1100,'click'),{state:{x:-2}})],1225);
  assert.equal(c.spatial.at(-1).pan,-1);assert.ok(Math.abs(receipt.time()-.125)<1e-8);
  assert.strictEqual(h.audio.receipt('a'),receipt);
});

test('distance attenuation and stereo use world metres and the same camera-right vector as the Isles view',()=>{
  const spatial=M.islesSpatialVocalV270;
  assert.deepEqual(spatial(listener,{x:0,y:0,z:0},'click'),{distance:0,gain:.7,pan:0});
  assert.equal(spatial(listener,{x:2,y:0,z:0},'click').gain,.7);
  assert.ok(Math.abs(spatial(listener,{x:11,y:0,z:0},'click').gain-.175)<1e-9);
  assert.equal(spatial(listener,{x:20,y:0,z:0},'click').gain,0);
  assert.equal(spatial(listener,{x:32,y:0,z:0},'growl').gain,0);
  assert.equal(spatial(listener,{x:80,y:0,z:0},'roar').gain,0);
  assert.equal(spatial(listener,{x:40,y:0,z:0},'pain').gain,0);
  assert.equal(spatial(listener,{x:10,y:0,z:0},'breath').gain,0);
  assert.equal(spatial({...listener,yaw:Math.PI/2},{x:0,y:0,z:-5},'roar').pan,1);
  assert.equal(spatial(listener,{x:0,y:8,z:0},'growl').pan,0);
  assert.equal(spatial(listener,{x:NaN,y:0,z:0},'growl').gain,0);
  assert.equal(spatial({...listener,yaw:Infinity},{x:1,y:0,z:0},'growl').gain,0);
});

test('inaudible starts are consumed; walking into range never replays them, and leaving range stops an active voice',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',1,voice(1,1100),{state:{x:100}})],1100);
  assert.equal(h.factories.length,0);
  h.update([peer('a',1,voice(1,1100))],1110);assert.equal(h.factories.length,0);
  h.update([peer('a',2,voice(2,1120))],1120);assert.ok(h.audio.receipt('a'));
  const receipt=h.audio.receipt('a');h.update([peer('a',2,voice(2,1120),{state:{x:32}})],1130);
  assert.equal(h.audio.receipt('a'),null);assert.equal(receipt.time(),null);
  h.update([peer('a',2,voice(2,1120))],1140);assert.equal(h.audio.receipt('a'),null);
  h.update([peer('a',3,voice(3,1150))],1150);assert.equal(h.channels[0].calls.length,2);
});

test('seven peers and four simultaneous remote voices are hard bounds; peer replacements never touch the local voice',()=>{
  const h=harness(),local=h.makeChannel('local'),localReceipt=local.cue('roar',{offsetSeconds:0,variant:0});
  const ids=Array.from({length:20},(_,i)=>'p'+i);h.update(ids.map(id=>peer(id)));
  assert.equal(h.audio.stats().slots,7);
  h.update(ids.map(id=>peer(id,1,voice(1,1100))),1100);
  assert.equal(h.audio.stats().active,4);assert.equal(h.factories.length,4);
  assert.equal(h.audio.receipt('p4'),null);
  h.update(ids.map(id=>peer(id,id==='p0'?2:1,voice(id==='p0'?2:1,1120,'pain'))),1120);
  assert.equal(h.audio.stats().active,4);assert.equal(local.stops,0);assert.equal(local.disposes,0);assert.ok(localReceipt.time()!==null);
  assert.equal(h.channels.find(c=>c.id==='p0').calls.length,2);
  assert.equal(h.audio.stats().maximumPeers,7);assert.equal(h.audio.stats().maximumVoices,4);
});

test('death, leave, revision change and final disposal release exactly their owned channels',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',1,voice(1,1100))],1100);const first=h.channels[0],receipt=first.last;
  h.update([peer('a',1,voice(1,1100),{state:{health:0}})],1110);
  assert.equal(first.disposes,1);assert.equal(receipt.time(),null);assert.equal(h.audio.receipt('a'),null);
  h.update([peer('a',2,voice(2,1120))],1120);assert.equal(h.factories.length,1,'revival establishes a silent baseline');
  h.update([peer('a',3,voice(3,1130))],1130);assert.equal(h.factories.length,2);
  h.update([peer('a',4,voice(4,1140),{revision:2})],1140);assert.equal(h.channels[1].disposes,1);assert.equal(h.audio.receipt('a'),null);
  h.update([peer('a',5,voice(5,1150),{revision:2})],1150);assert.equal(h.factories.length,3);
  h.update([],1160);assert.equal(h.channels[2].disposes,1);assert.equal(h.audio.stats().slots,0);
  h.audio.dispose();h.audio.dispose();h.update([peer('a',6,voice(6,1170))],1170);
  assert.equal(h.factories.length,3);assert.ok(h.channels.every(c=>c.disposes===1));
});

test('pause, hidden and explicit suspension silence immediately and consume both in-pause and first resumed cues',()=>{
  for(const flag of ['paused','hidden']){
    const h=harness();h.update([peer()]);h.update([peer('a',1,voice(1,1100))],1100);const receipt=h.audio.receipt('a');
    h.update([peer('a',2,voice(2,1110))],1110,{[flag]:true});assert.equal(receipt.time(),null);
    assert.equal(h.audio.stats().peers[0].ready,false);assert.equal(h.audio.stats().lastUpdateMs,1110);
    h.update([peer('a',3,voice(3,1120))],1120);assert.equal(h.audio.receipt('a'),null);
    assert.equal(h.audio.stats().peers[0].ready,true);assert.equal(h.audio.stats().lastUpdateMs,1120);
    h.update([peer('a',3,voice(3,1120))],1130);assert.equal(h.channels[0].calls.length,1);
    h.update([peer('a',4,voice(4,1140))],1140);assert.ok(h.audio.receipt('a'));
    h.audio.suspend();assert.equal(h.audio.receipt('a'),null);assert.equal(h.audio.stats().peers[0].ready,false);
    assert.equal(h.audio.stats().lastUpdateMs,1140,'suspension itself is not a rendered update');
    h.update([peer('a',5,voice(5,1150))],1150);assert.equal(h.channels[0].calls.length,2);
    h.update([peer('a',6,voice(6,1160))],1160);assert.equal(h.channels[0].calls.length,3);
    h.audio.dispose();
  }
});

test('stale peers, a session replacement and backwards observer time establish silent baselines',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',1,voice(1,1100))],1100);
  h.update([peer('a',2,voice(2,1200),{presentation:{fresh:false,ageMs:751}})],1200);assert.equal(h.audio.receipt('a'),null);
  h.update([peer('a',3,voice(3,1300))],1300);assert.equal(h.channels[0].calls.length,1);
  h.update([peer('a',4,voice(4,1400))],1400);assert.ok(h.audio.receipt('a'));
  h.update([peer('a',1,voice(1,1410),{session:'replacement-session-a'})],1410);assert.equal(h.channels[0].disposes,1);
  h.update([peer('a',2,voice(2,1420),{session:'replacement-session-a'})],1420);assert.ok(h.audio.receipt('a'));
  h.update([peer('a',3,voice(3,1400),{session:'replacement-session-a'})],1400);assert.equal(h.audio.receipt('a'),null);
  assert.equal(h.channels[1].disposes,1);h.audio.dispose();
});

test('out-of-order stops cannot cancel a later start and rejected sequences cannot be repaired into a replay',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',3,voice(3,1100))],1100);const receipt=h.audio.receipt('a');
  h.update([peer('a',2,null)],1110);assert.strictEqual(h.audio.receipt('a'),receipt);
  h.update([peer('a',4,null)],1120);assert.equal(h.audio.receipt('a'),null);
  h.update([peer('a',4,voice(4,1130))],1130);assert.equal(h.channels[0].calls.length,1);
  h.update([peer('a',5,voice(5,1200))],1140);assert.equal(h.audio.receipt('a'),null,'future event refused');
  h.update([peer('a',5,voice(5,1200))],1200);assert.equal(h.channels[0].calls.length,1);
  h.update([peer('a',6,voice(6,1210,'click',{duration:99}))],1210);assert.equal(h.audio.receipt('a'),null);
  h.update([peer('a',6,voice(6,1220))],1220);assert.equal(h.channels[0].calls.length,1);
  h.update([peer('a',7,voice(7,1230))],1230);assert.ok(h.audio.receipt('a'));
});

test('slow asynchronous channel preparation never starts on resolution or restarts an expired cue from its beginning',async()=>{
  const pending=deferred(),h=harness({factory:()=>pending.promise});h.update([peer()]);h.update([peer('a',1,voice(1,1100))],1100);
  assert.equal(h.audio.stats().creating,1);h.now=1400;const c=h.makeChannel('a');pending.resolve(c);await microtasks();
  assert.equal(c.calls.length,0,'promise completion never plays sound');
  h.update([peer('a',1,voice(1,1100))],1400);assert.equal(c.calls.length,0);assert.equal(h.audio.stats().expired,1);
  h.update([peer('a',2,voice(2,1410))],1430);assert.equal(c.calls.length,1);assert.ok(Math.abs(c.calls[0].options.offsetSeconds-.02)<1e-8);
});

test('a pending channel may serve a fresh replacement only, while stop, pause, departure and disposal cancel its original request',async()=>{
  for(const action of ['replace','stop','pause','leave','dispose']){
    const pending=deferred(),h=harness({factory:()=>pending.promise});h.update([peer()]);h.update([peer('a',1,voice(1,1100))],1100);
    if(action==='replace')h.update([peer('a',2,voice(2,1110,'pain'))],1110);
    if(action==='stop')h.update([peer('a',2,null)],1110);
    if(action==='pause')h.audio.suspend();
    if(action==='leave')h.update([],1110);
    if(action==='dispose')h.audio.dispose();
    const c=h.makeChannel('a');pending.resolve(c);await microtasks();assert.equal(c.calls.length,0);
    if(action==='replace'){h.update([peer('a',2,voice(2,1110,'pain'))],1120);assert.equal(c.calls[0].cue,'pain');}
    else if(action==='pause'){h.update([peer('a',2,voice(2,1120))],1120);assert.equal(c.calls.length,0);}
    else if(action==='stop'){h.update([peer('a',2,null)],1120);assert.equal(c.calls.length,0);}
    else assert.equal(c.disposes,1);
    h.audio.dispose();assert.equal(c.disposes,1);
  }
});

test('pending factory work stays bounded across rapid membership churn and every orphan channel is disposed once',async()=>{
  const requests=[],h=harness({factory:()=>{const d=deferred();requests.push(d);return d.promise;}});
  const ids=Array.from({length:7},(_,i)=>'p'+i);h.update(ids.map(id=>peer(id)));
  h.update(ids.map(id=>peer(id,1,voice(1,1100))),1100);assert.equal(requests.length,7);assert.equal(h.audio.stats().creating,7);
  for(let round=0;round<20;round++){
    const ids=Array.from({length:7},(_,i)=>'r'+round+'p'+i),at=1120+round*10;
    h.update(ids.map(id=>peer(id)),at);h.update(ids.map(id=>peer(id,1,voice(1,at))),at+1);
    assert.equal(requests.length,7);assert.equal(h.audio.stats().channels,0);
  }
  const orphaned=requests.map((d,i)=>{const c=h.makeChannel('orphan'+i);d.resolve(c);return c;});await microtasks();
  assert.equal(h.audio.stats().creating,0);assert.ok(orphaned.every(c=>c.disposes===1&&c.calls.length===0));
  h.audio.dispose();assert.ok(orphaned.every(c=>c.disposes===1));
});

test('live channels and orphaned asynchronous work share the same total peer resource budget',async()=>{
  const pending=[],h=harness({options:{maxPeers:3},factory:(id,s,make)=>{
    if(id==='live')return make(id);const d=deferred();pending.push(d);return d.promise;
  }});
  h.update([peer('live'),peer('a'),peer('b')]);h.update(['live','a','b'].map(id=>peer(id,1,voice(1,1100))),1100);
  assert.equal(h.audio.stats().channels,1);assert.equal(h.audio.stats().creating,2);
  h.update([peer('live',1,voice(1,1100)),peer('c'),peer('d')],1110);
  h.update([peer('live',1,voice(1,1100)),peer('c',1,voice(1,1120)),peer('d',1,voice(1,1120))],1120);
  assert.equal(pending.length,2,'departed work still reserves capacity until disposed');
  for(let i=0;i<pending.length;i++)pending[i].resolve(h.makeChannel('old'+i));await microtasks();
  assert.equal(h.audio.stats().creating,0);h.audio.dispose();assert.ok(h.channels.every(c=>c.disposes===1));
});

test('synchronous factory delays, failed preparation and unavailable unlock consume the event without future retries',async()=>{
  const slow=harness({factory:(id,s,make,now,set)=>{set(now()+400);return make(id);}});slow.update([peer()]);slow.update([peer('a',1,voice(1,1100))],1100);
  assert.equal(slow.channels[0].calls.length,0);assert.equal(slow.audio.stats().expired,1);
  const h=harness({factory:()=>null});h.update([peer()]);h.update([peer('a',1,voice(1,1100))],1100);h.update([peer('a',1,voice(1,1100))],1120);
  assert.equal(h.factories.length,1,'no queued unlock replay');
  const pending=deferred(),failed=harness({factory:()=>pending.promise});failed.update([peer()]);failed.update([peer('a',1,voice(1,1100))],1100);
  pending.reject(new Error('decode unavailable'));await microtasks();failed.update([peer('a',1,voice(1,1100))],1120);
  assert.equal(failed.factories.length,1);assert.equal(failed.audio.stats().failures,1);assert.equal(failed.audio.stats().creating,0);
});

test('actual receipt expiry, invalidated audio graphs and source duration caps release the face and voice together',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',1,voice(1,1100,'growl',{duration:.2}))],1100);
  const receipt=h.audio.receipt('a');h.now=1301;assert.equal(h.audio.receipt('a'),null);assert.equal(receipt.time(),null);assert.equal(h.channels[0].stops,1);
  h.update([peer('a',2,voice(2,1400,'pain'))],1400);const next=h.audio.receipt('a');h.channels[0].invalid=true;
  assert.equal(h.audio.receipt('a'),null);assert.equal(next.time(),null);assert.equal(h.audio.stats().active,0);
  assert.equal(h.audio.stats().peers[0].cue,null);assert.equal(h.audio.stats().peers[0].gain,0);
  h.channels[0].invalid=false;h.update([peer('a',3,voice(3,1500,'pain'))],1500);h.now=2251;
  assert.equal(h.audio.receipt('a'),null);assert.equal(h.audio.stats().active,0);
});

test('nonfinite listener state blocks playback and the first valid frame consumes any intervening cue',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',1,voice(1,1100))],1100);const receipt=h.audio.receipt('a');
  h.update([peer('a',2,voice(2,1110))],1110,{listener:{...listener,yaw:NaN}});assert.equal(receipt.time(),null);
  h.update([peer('a',3,voice(3,1120))],1120);assert.equal(h.audio.receipt('a'),null);
  h.update([peer('a',4,voice(4,1130))],1130);assert.ok(h.audio.receipt('a'));
  h.audio.clear();assert.equal(h.audio.stats().slots,0);assert.equal(h.channels[0].disposes,1);
});
