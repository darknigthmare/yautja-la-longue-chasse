import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {createIslesRoomServerV1} from '../scripts/serve-isles-room-v1.mjs';

const bundle=await build({stdin:{contents:`export * from './app/game/isles/islesBiomaskSfxV4';
export * from './app/game/isles/islesBiomaskSfxProtocolV4';export * from './app/game/isles/islesRemoteBiomaskAudioV4';
export * from './app/game/isles/islesBiomaskV1';export * from './app/game/isles/islesHunterPresentationV269';
export * from './app/game/isles/islesNetClientV1';export * from './app/game/isles/islesRealtimeV1';
export * from './app/game/isles/islesRoomV1';export * from './app/game/isles/islesMapV1';
export * from './app/game/systems/biomaskLifecycleV1';export * from './app/game/biomaskPresentationV1';
export * from './app/game/systems/sceneAudio';export * from './app/game/hunterRig';`,resolveDir:process.cwd(),loader:'ts'},
  bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent',minify:true});
stop();
const M=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const clone=value=>JSON.parse(JSON.stringify(value)),session='biomask-sfx-session-one',world='view:test-island-v1';
const appearance={presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',skinId:'ochre-mottle',biomaskId:'jungle',
  dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',armorTintId:'bronze',trophyAdornmentId:'none',laserColorId:'crimson'};
const profile=M.buildIslesHunterAppearanceV269({appearance,loadout:{armorId:'hunter',weaponIds:['wristblades','plasma-caster'],
  gearIds:['audio-decoy','motion-sensor']},gauntletVariantId:'jungle-hunter'});
const frame={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:true,weaponSlot:0,aiming:false,aimAngle:0,
  bladeExtension:0,cloakProfile:'classic-1987',cloakAmount:0};
const mask=()=>M.createBiomaskLifecycleV1('jungle');
const snapshot=(paused=false)=>({world,paused,item:{mask:mask(),world:null,elevation:null}});
const physical=(seq=1,t=10,snap=snapshot(),extra={})=>({v:1,session,revision:1,seq,t,snapshot:snap,...extra});
const position={x:1,y:0,z:0};
const event=(type='air-release',point=position)=>({action:'events',maskId:'jungle',world,events:[{type,position:{...point}}]});
const packet=(seq=1,t=10.1,value=event(),extra={})=>({v:1,session,revision:1,seq,t,...value,...extra});
const sourcePose=(seq=1,t=10,revision=1,s=session)=>({v:1,session:s,revision,seq,t,frame});
const input={actor:{x:6,y:2,z:5,facing:0,grounded:true,health:100},groundAt:()=>2,clear:()=>true};

function stores() {
  const presentation=M.createIslesPresentationStoreV269();
  const sounds=M.createIslesBiomaskSfxStoreV4((id,now)=>{
    const clock=presentation.clock(id),view=presentation.view(id,now);
    return clock&&view?{clock,maskId:view.profile.appearance.biomaskId}:null;
  });
  const members=[{id:'a',presentationSession:session}];presentation.sync(members);sounds.sync(members,1000);
  assert(presentation.appearance('a',{v:1,session,revision:1,profile},1000));
  assert(presentation.receivePresentation('a',sourcePose(),1000).accepted);
  const observe=(p,at)=>{assert(presentation.biomask('a',p,at));sounds.observeBiomask('a',p,at);};
  observe(physical(),1000);return {presentation,sounds,observe};
}
const listener={x:0,y:0,z:0,yaw:0};
const batch=(seq=1,at=1100,value=event())=>({seq,startedAt:at/1000,...value});
const peer=(id='a',seq=0,current=null,extra={})=>({id,state:{x:1,y:0,z:0},
  presentation:{session:'peer-session-'+id,revision:1,profile,frame,fresh:true,ageMs:0,receivedAt:1000,faceCue:null,maskFlashAt:null},
  biomaskSfx:{session:'peer-session-'+id,revision:1,seq,receivedAt:1100,world,blocked:false,batch:current},...extra});
function harness({available=true,...options}={}) {
  let now=1000,canPlay=available;const channels=[];
  const audio=M.createIslesRemoteBiomaskAudioV4({nowMs:()=>now,createChannel:(id,s)=>{
    const channel={id,session:s,calls:[],spatial:[],stops:0,disposes:0,
      play(sound,playback){this.calls.push({sound,playback});return canPlay;},setSpatial(gain,pan){this.spatial.push({gain,pan});},
      stop(){this.stops++;},dispose(){this.disposes++;}};channels.push(channel);return channel;
  },...options});
  return {audio,channels,unlock(){canPlay=true;},update(peers,at=1000,extra={}){now=at;audio.update({nowMs:at,world,listener,peers,...extra});}};
}

test('only explicit public mechanical cues cross the boundary; Feral has no hose release or private HUD audio',()=>{
  for(const type of ['boot','failure','interrupted'])assert.equal(M.islesBiomaskWorldSfxV4(type,'jungle'),null);
  assert.equal(M.islesBiomaskWorldSfxV4('ground-damage','jungle'),'mask-damage');
  assert.equal(M.islesBiomaskWorldSfxV4('ground-failure','jungle'),'mask-ground');
  assert.equal(M.islesBiomaskWorldSfxV4('air-release','feral'),null);
  assert.equal(M.islesBiomaskWorldSfxV4('air-release','wolf'),null);
  for(const id of ['classic','jungle'])assert.equal(M.islesBiomaskWorldSfxV4('air-release',id),'mask-air-release');
  assert.equal(M.islesBiomaskWorldSfxV4('connect','feral'),'mask-connect');
  for(const type of M.ISLES_BIOMASK_WORLD_EVENTS_V4){const cue=M.islesBiomaskWorldSfxV4(type,'jungle'),sound=M.islesBiomaskSoundV4(cue);
    assert.deepEqual([...sound.tones.map(value=>({kind:'tone',...value})),...sound.noises.map(value=>({kind:'noise',...value}))].sort((a,b)=>a.kind.localeCompare(b.kind)),
      [...M.BIOMASK_SFX_SYNTH_V1[cue]].sort((a,b)=>a.kind.localeCompare(b.kind)));}
});

test('real lifecycle events use native rig heights and retain the actual ground point after the pickup cursor disappears',()=>{
  const live=M.createIslesBiomaskV1(appearance,world);assert(M.commandIslesBiomaskV1(live,{type:'drop'},input).accepted);
  const disconnected=M.stepIslesBiomaskV1(live,.43,input),out=M.islesBiomaskSfxEventV4(live,disconnected.events,input.actor);
  assert.deepEqual(out.events.map(e=>e.type),['seal-release','air-release']);
  const rig=M.solveHunterRig({pose:'idle',facing:1,phase:0});
  assert.equal(out.events[0].position.y,input.actor.y+(M.HUNTER_RIG_CANVAS.groundY-rig.anchors.maskCenter.y)/160);
  const native={...frame,seconds:0};
  assert.equal(M.islesBiomaskEmitterHeightV4('air-release',{nativeFrame:native}),M.islesBiomaskEmitterHeightV4('air-release'));
  assert(M.islesBiomaskEmitterHeightV4('stow')<M.islesBiomaskEmitterHeightV4('air-release'));
  assert.equal(M.islesBiomaskSfxEventV4(live,disconnected.events,input.actor,{paused:true}),null);
  assert.equal(M.islesBiomaskSfxEventV4(live,disconnected.events,input.actor,{hidden:true}),null);
  const dropped=M.stepIslesBiomaskV1(live,1.4,input),ground=M.islesGroundBiomaskV1(live);
  const sound=M.islesBiomaskSfxEventV4(live,dropped.events,{...input.actor,x:20});
  assert.deepEqual(sound.events.find(e=>e.type==='ground-impact').position,ground);
  assert(M.commandIslesBiomaskV1(live,{type:'recover'},input).accepted);
  const picked=M.stepIslesBiomaskV1(live,.85,input);assert.equal(live.item.elevation,null);assert.equal(live.item.mask.operation,null);
  assert.equal(M.islesBiomaskSfxEventV4(live,picked.events,input.actor),null,'unknown altitude is not invented');
  assert.deepEqual(M.islesBiomaskSfxEventV4(live,picked.events,input.actor,{groundAt:()=>2}).events[0].position,ground);
  assert(M.commandIslesBiomaskV1(live,{type:'equip'},input).accepted);
  const equipped=M.stepIslesBiomaskV1(live,1.65,input);
  assert.deepEqual(M.islesBiomaskSfxEventV4(live,equipped.events,input.actor).events.map(e=>e.type),['attach','connect']);
  assert.equal(M.islesBiomaskSfxEventV4(live,[{type:'boot',at:1.4},{type:'failure',at:0}],input.actor),null);
  assert.deepEqual(M.islesBiomaskSfxEventV4(live,[{type:'interrupted',at:.1}],input.actor),{action:'stop'});
});

test('closed, byte-bounded envelopes reject internal sounds, invalid profiles, history, owner IDs and accessors',()=>{
  const clean=M.parseIslesBiomaskSfxPacketV4(packet());assert.deepEqual(clean,packet());
  const mutations=[p=>p.owner='b',p=>p.baseline=true,p=>p.ageMs=0,p=>p.t=Infinity,p=>p.seq=0,p=>p.revision=0,p=>p.session='bad',
    p=>p.maskId='https://invalid/mask',p=>p.world='..//x',p=>p.events[0].type='boot',p=>p.events[0].type='failure',p=>p.maskId='feral',
    p=>p.events[0].position.y=10001,p=>p.events[0].position.x=62501,p=>p.events[0].position.owner='b',p=>p.events[0].file='audio.ogg',
    p=>p.events=[],p=>p.events.push(clone(p.events[0])),p=>p.events=Array(5).fill(p.events[0])];
  for(const mutate of mutations){const p=packet();mutate(p);assert.equal(M.parseIslesBiomaskSfxPacketV4(p),null);}
  const accessor={};Object.defineProperty(accessor,'action',{get(){throw Error('accessor executed');}});
  assert.equal(M.parseIslesBiomaskSfxPacketV4(accessor),null);
  const p=packet();Object.defineProperty(p.events,'0',{get(){throw Error('event accessor executed');}});
  assert.equal(M.parseIslesBiomaskSfxPacketV4(p),null);
  assert.equal(M.parseIslesClientMessageV1(JSON.stringify({t:'biomask-sfx',id:'other',packet:packet()})),null);
  assert.equal(M.islesRealtimeParseV1('biomask-sfx',{from:'a',owner:'b',packet:packet()}),null);
  assert.deepEqual(M.parseIslesServerMessageV1(JSON.stringify({t:'biomask-sfx',id:'a',packet:packet()})),{t:'biomask-sfx',id:'a',packet:packet()});
  assert(M.parseIslesPresentationPacketV269(sourcePose()),'legacy pose wire stays unchanged');
});

test('sender drops unavailable calls and bounds starts while retaining one immediate owner stop',()=>{
  let now=1000,open=false;const sent=[],sender=M.createIslesBiomaskSfxSenderV4(session,()=>now,p=>{if(!open)return false;sent.push(p);return true;});
  assert.equal(sender.send(event(),1),false);open=true;assert.equal(sent.length,0);
  now=1100;assert(sender.send(event(),1));assert.equal(sent[0].seq,1);
  for(let i=0;i<5;i++)sender.send(event(),1);
  assert.equal(sender.send(event(),1),false);
  assert(sender.send({action:'stop'},99));assert.equal(sent.at(-1).revision,1);
  assert.equal(sender.send({action:'stop'},1),false);
  now=1099;assert.equal(sender.send(event(),1),false);now=1500;assert(sender.send(event(),1));
  const high=sent.at(-1).seq;sender.clear();assert.equal(sender.send({action:'stop'},1),false);
  now=1600;assert(sender.send(event(),1));assert.equal(sent.at(-1).seq,high+1);
});

test('fresh events bind exact identity/session/revision and consume stale, future, foreign or already used sequences',()=>{
  const {sounds,presentation,observe}=stores();
  assert.equal(sounds.receive('stranger',packet(),1100),false);
  assert(sounds.receive('a',packet(1),1100));assert.equal(sounds.view('a',1100).batch.startedAt,1.1);
  assert.equal(sounds.receive('a',packet(1,10.2),1200),false);
  assert.equal(sounds.receive('a',packet(2,10.1),1400),false);assert.equal(sounds.view('a',1400).batch,null);
  assert.equal(sounds.receive('a',packet(2,10.4),1400),false,'consumed packet cannot be rejuvenated');
  assert.equal(sounds.receive('a',packet(3,1000),1400),false);
  assert(sounds.receive('a',packet(4,10.4),1400));
  assert.equal(sounds.receive('a',packet(5,10.3),1400),false);
  assert.equal(sounds.receive('a',packet(6,10.4,event('impact'),{maskId:'wolf'}),1400),false);
  assert.equal(sounds.receive('a',packet(7,10.4,event(),{world:'other-world'}),1400),false);
  assert(presentation.appearance('a',{v:1,session,revision:2,profile},1400));
  assert(presentation.receivePresentation('a',sourcePose(2,10.4,2),1400).accepted);
  assert.equal(sounds.receive('a',packet(8,10.41,event(),{revision:2}),1410),false,'old physical revision cannot authorize the new one');
  observe(physical(2,10.42,snapshot(),{revision:2}),1420);
  assert(sounds.receive('a',packet(9,10.43,event(),{revision:2}),1430));
  sounds.sync([],1440);assert.equal(sounds.view('a',1440),null);assert.equal(sounds.receive('a',packet(10),1440),false);
});

test('confirmed pause blocks events without consulting interpolated phases; unpause never replays the prior batch',()=>{
  const {sounds,observe}=stores();assert(sounds.receive('a',packet(1),1100));
  observe(physical(2,10.12,snapshot(true)),1120);assert.equal(sounds.view('a',1120).blocked,true);
  assert.equal(sounds.view('a',1120).batch,null);
  assert.equal(sounds.receive('a',packet(2,10.13),1130),false);
  observe(physical(3,10.15,snapshot()),1150);assert.equal(sounds.view('a',1150).batch,null);
  assert.equal(sounds.receive('a',packet(3,10.11),1150),false,'a delayed pre-pause cue cannot sound after resume');
  assert(sounds.receive('a',packet(4,10.16),1160));
  assert(sounds.receive('a',packet(5,10.17,{action:'stop'}),1170));
  assert.equal(sounds.view('a',1170).batch,null);
  assert.equal(sounds.receive('a',packet(4,10.18),1180),false,'old start cannot undo stop');
  assert.equal(sounds.receive('a',packet(6,10.18,{action:'stop'},{session:'different-session'}),1180),false);
});

test('late admission and old physical baselines create no audio history',()=>{
  const {sounds,presentation}=stores();sounds.sync([],1200);sounds.sync([{id:'a',presentationSession:session}],1250);
  sounds.observeBiomask('a',physical(),1250);
  assert.equal(sounds.receive('a',packet(1,10.2),1250),false,'event predates membership even within the250ms arrival budget');
  assert(sounds.receive('a',packet(2,10.26),1260));assert.equal(sounds.view('a',1700).batch,null);
  presentation.receivePresentation('a',sourcePose(2,10.8),1800);
  sounds.observeBiomask('a',physical(2,10.1,snapshot(),{baseline:true,ageMs:900}),1800);
  assert.equal(sounds.view('a',1800).blocked,true);
  assert.equal(sounds.receive('a',packet(3,10.8),1800),false);
});

test('the dispatcher skips join baselines and never infers an onset from a visual gesture, calibration or duplicate receipt',()=>{
  const h=harness();h.update([peer('a',1,batch(1,1000))]);h.update([peer('a',1,batch(1,1000))],1010);
  assert.equal(h.channels.length,0);
  const p=peer('a',1,batch(1,1000));p.presentation.biomask={snapshot:{...snapshot(),item:{...snapshot().item,mask:{...mask(),operation:{kind:'remove',elapsed:.5}}}}};
  h.update([p],1020);assert.equal(h.channels.length,0);
  h.update([peer('a',2,batch(2,1100))],1125);assert.equal(h.channels.length,1);
  assert(Math.abs(h.channels[0].calls[0].playback.offsetSeconds-.025)<1e-8);
  assert.deepEqual(h.channels[0].calls[0].sound,M.islesBiomaskSoundV4('mask-air-release'));
  h.update([peer('a',2,batch(2,1100))],1140);assert.equal(h.channels.length,1);
  h.update([peer('a',3,null)],1150);assert.equal(h.channels[0].disposes,1);
});

test('a later latch does not truncate an already audible air release; each expires at its own source deadline',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',1,batch(1,1100))],1100);
  h.update([peer('a',2,batch(2,1140,event('attach')))],1140);
  assert.equal(h.channels.length,2);assert.equal(h.channels[0].stops,0);assert.equal(h.audio.stats().active,2);
  h.update([peer('a',2,batch(2,1140,event('attach')))],1300);
  assert.equal(h.channels[1].disposes,1);assert.equal(h.channels[0].disposes,0);
  h.update([peer('a',2,null)],1441);assert.equal(h.channels[0].disposes,1);
});

test('stereo and attenuation use world metres; a ground impact remains at its contact when the owner moves',()=>{
  assert.deepEqual(M.islesSpatialBiomaskV4(listener,position,'impact'),{distance:1,gain:.7,pan:1});
  assert.equal(M.islesSpatialBiomaskV4(listener,{x:20,y:0,z:0},'impact').gain,0);
  assert.equal(M.islesSpatialBiomaskV4({...listener,yaw:Math.PI/2},{x:0,y:0,z:-5},'impact').pan,1);
  assert.equal(M.islesSpatialBiomaskV4(listener,{x:NaN,y:0,z:0},'impact').gain,0);
  const h=harness();h.update([peer()]);h.update([peer('a',1,batch(1,1100,event('ground-impact',{x:-1,y:0,z:0})))],1100);
  const channel=h.channels[0];assert.equal(channel.spatial[0].pan,-1);
  const moved=peer('a',1,batch(1,1100));moved.state={x:1000,y:0,z:1000};h.update([moved],1120);
  assert.equal(channel.spatial.at(-1).pan,-1);assert.equal(channel.spatial.at(-1).gain,.7);
  h.update([moved],1130,{listener:{x:-1,y:0,z:20,yaw:0}});assert.equal(channel.disposes,1);
});

test('blocked autoplay and out-of-range events are consumed, with no deferred playback on unlock or approach',()=>{
  const h=harness({available:false});h.update([peer()]);h.update([peer('a',1,batch())],1100);assert.equal(h.audio.stats().scheduled,0);
  h.unlock();h.update([peer('a',1,batch())],1120);assert.equal(h.audio.stats().scheduled,0);
  h.update([peer('a',2,batch(2,1130,event('impact',{x:100,y:0,z:0})))],1130);assert.equal(h.channels.length,1);
  h.update([peer('a',2,batch(2,1130,event('impact')))],1140);assert.equal(h.channels.length,1);
  h.update([peer('a',3,batch(3,1100,event('attach')))],1240);assert.equal(h.channels.length,1,'expired short click is not restarted');
  h.update([peer('a',4,batch(4,1250))],1250);assert.equal(h.audio.stats().scheduled,1);
});

test('pause, hidden, owner stop, reconnect and disposal cannot cut another owner or resurrect a suspended sound',()=>{
  for(const flag of ['paused','hidden']) {
    const h=harness();h.update([peer('a'),peer('b')]);h.update([peer('a',1,batch()),peer('b',1,batch())],1100);
    h.update([peer('a',2,null),peer('b',1,batch())],1110);assert.equal(h.channels[0].disposes,1);assert.equal(h.channels[1].disposes,0);
    h.update([peer('a',3,batch(3,1120)),peer('b',1,batch())],1120,{[flag]:true});assert.equal(h.channels[1].disposes,1);
    h.update([peer('a',3,batch(3,1120)),peer('b',1,batch())],1130);assert.equal(h.channels.length,2);
    h.update([peer('a',4,batch(4,1140))],1140);assert.equal(h.channels.length,3);
    const replaced=peer('a',5,batch(5,1150));replaced.biomaskSfx.session='new-session';replaced.presentation.session='new-session';
    h.update([replaced],1150);assert.equal(h.channels[2].disposes,1);assert.equal(h.channels.length,3);
    h.audio.dispose();h.audio.dispose();assert(h.channels.every(c=>c.disposes===1));
  }
});

test('source pause, stale membership and a backwards observer clock establish silent baselines',()=>{
  const h=harness();h.update([peer()]);h.update([peer('a',1,batch())],1100);
  const frozen=peer('a',1,batch());frozen.biomaskSfx.blocked=true;h.update([frozen],1110);assert.equal(h.channels[0].disposes,1);
  h.update([peer('a',2,batch(2,1120))],1120);assert.equal(h.channels.length,1);
  h.update([peer('a',3,batch(3,1130))],1130);assert.equal(h.channels.length,2);
  h.update([peer('a',4,batch(4,1120))],1120);assert.equal(h.channels[1].disposes,1);assert.equal(h.channels.length,2);
  h.update([],1140);assert.equal(h.audio.stats().slots,0);
});

test('peer and simultaneous sound budgets remain bounded without touching a local channel',()=>{
  const h=harness(),ids=Array.from({length:20},(_,i)=>'p'+i);h.update(ids.map(id=>peer(id)));
  h.update(ids.map(id=>peer(id,1,batch())),1100);assert.equal(h.audio.stats().slots,7);assert.equal(h.audio.stats().active,4);
  assert.equal(h.channels.length,4);h.audio.suspend();assert.equal(h.audio.stats().active,0);
  assert(h.channels.every(c=>c.disposes===1));
});

const wait=ms=>new Promise(done=>setTimeout(done,ms));
async function until(read,label,timeout=4000){const end=Date.now()+timeout;while(Date.now()<end){const result=read();if(result)return result;await wait(10);}throw Error('timeout '+label);}

test('two actual production WebSocket clients transmit physical cues once, exclude join replay and stop before the75ms state throttle',async()=>{
  const server=await createIslesRoomServerV1({preyWanders:false});stop();await new Promise(done=>server.server.listen(0,'127.0.0.1',done));
  const url=`ws://127.0.0.1:${server.server.address().port}/isles`,clients=[];
  const connect=name=>{const c=M.createIslesNetClientV1(url,name,()=>{});clients.push(c);return c;};
  try {
    const a=connect('owner'),b=connect('observer');await until(()=>a.status==='open'&&b.status==='open','WS membership');
    await until(()=>b.view(0).players.some(p=>p.id===a.id),'snapshot membership');
    assert(a.sendAppearance(profile));assert(a.sendPresentation(frame));assert(a.sendBiomask(snapshot()));
    await until(()=>b.biomaskSfx(a.id)?.blocked===false,'confirmed baseline');assert.equal(b.biomaskSfx(a.id).batch,null);
    const live=M.createIslesBiomaskV1(appearance,world);M.commandIslesBiomaskV1(live,{type:'remove'},input);
    const result=M.stepIslesBiomaskV1(live,.43,input),out=M.islesBiomaskSfxEventV4(live,result.events,input.actor);
    assert(a.sendBiomaskSfx(out));const heard=await until(()=>b.biomaskSfx(a.id)?.batch,'first event');
    assert.deepEqual(heard.events.map(e=>e.type),['seal-release','air-release']);
    const c=connect('late');await until(()=>c.biomaskSfx(a.id),'late physical baseline');assert.equal(c.biomaskSfx(a.id).batch,null);
    await wait(90);a.sendPresentation(frame);assert(a.sendBiomask(snapshot()));assert(a.sendBiomaskSfx(event()));
    const seq=await until(()=>b.biomaskSfx(a.id)?.batch?.seq>heard.seq&&b.biomaskSfx(a.id).seq,'new receipt');
    assert.equal(a.sendBiomask(snapshot(true)),false,'physical state still throttled');
    await until(()=>b.biomaskSfx(a.id)?.seq>seq&&b.biomaskSfx(a.id).batch===null,'immediate source stop');
    assert.equal(a.sendBiomaskSfx(event()),false,'throttled pause also blocks local sender');
    const departed=a.id;a.close();await until(()=>b.biomaskSfx(departed)===null,'departed audio release');
    assert.equal(c.biomaskSfx(departed),null);
  }finally{for(const c of clients)c.close();await server.stop();}
});

test('room coalescing publishes prerequisites before audio and excludes a newly joined seat from a pending event',async()=>{
  const tuning=JSON.parse(await readFile('app/game/data/islesTuningV1.json','utf8')),net=JSON.parse(await readFile('app/game/data/islesNetConfigV1.json','utf8'));
  const map=M.parseIslesMapV1(JSON.parse(await readFile('app/game/data/islesMapTestV1.json','utf8')),tuning.tileMeters);
  const room=M.createIslesRoomV1({map,net,runSpeed:tuning.movement.runSpeed??8,preyWanders:false});
  const a=room.join('a',1,session).id,b=room.join('b',1,'biomask-observer-session').id;
  assert(room.appearance(a,{v:1,session,revision:1,profile},1));assert(room.presentation(a,sourcePose(),1));assert(room.biomask(a,physical(),1));
  assert.equal(room.presentation(a,sourcePose(2,10.01),1.01),null);assert.equal(room.biomask(a,physical(2,10.01),1.01),null);
  assert.equal(room.biomaskSfx(a,packet(1,10.015),1.015),null);
  const c=room.join('late',1.02,'biomask-late-session').id;
  const delivery=room.tick(1.05,.05).outbound,types=delivery.map(value=>value.message.t);
  assert(types.indexOf('presentation')<types.indexOf('biomask-sfx'));assert(types.indexOf('biomask')<types.indexOf('biomask-sfx'));
  const audible=delivery.find(value=>value.message.t==='biomask-sfx');assert(audible);assert(audible.audience.includes(b));assert.equal(audible.audience.includes(c),false);
  assert.equal(room.presentationReplay(1.06).some(value=>value.t==='biomask-sfx'),false);
  assert.equal(room.biomaskSfx(b,packet(2,10.06,{action:'stop'}),1.06),null,'another socket cannot stop owner a');
});

/** Deterministic Phoenix transport; both endpoint parsers/stores/senders below
 * are the production Realtime clients. This is not a hosted Supabase test. */
function realtimeHub(){
  const sockets=[],members=new Map();let now=1000;
  const deliver=(socket,name,payload)=>queueMicrotask(()=>socket.readyState===1&&socket.onmessage?.({data:JSON.stringify({topic:socket.topic,event:name,payload})}));
  const broadcast=(source,name,payload)=>{for(const socket of sockets)if(socket!==source&&socket.readyState===1&&socket.topic===source.topic)deliver(socket,name,payload);};
  return {advance(ms){now+=ms;},clock:()=>now,
    open(){const socket={readyState:1,onopen:null,onmessage:null,onclose:null,onerror:null,topic:null,clientId:null,sent:[],
      send(raw){const f=JSON.parse(raw);socket.sent.push(f);socket.topic=f.topic;
        if(f.event==='phx_join')queueMicrotask(()=>socket.onmessage?.({data:JSON.stringify({topic:f.topic,event:'phx_reply',ref:'1',payload:{status:'ok'}})}));
        if(f.event==='presence') {members.set(socket,{metas:[f.payload.payload]});const current={};
          for(const [member,value]of members)current[member.clientId]=value;for(const member of members.keys())deliver(member,'presence_state',current);}
        if(f.event==='broadcast')broadcast(socket,'broadcast',f.payload);
      },close(){if(socket.readyState!==1)return;socket.readyState=3;members.delete(socket);
        broadcast(socket,'presence_diff',{joins:{},leaves:{[socket.clientId]:{metas:[]}}});socket.onclose?.();}};
      sockets.push(socket);return socket;},
    start(id){const socket=sockets.at(-1);socket.clientId=id;socket.onopen();return socket;},
    inject(socket,value){deliver(socket,'broadcast',value);}};
}
test('production Realtime clients carry explicit cues, reject stale source sessions and never reannounce audio to a late peer',async()=>{
  const hub=realtimeHub(),clients=[];
  const connect=id=>{const client=M.createIslesRealtimeClientV1({projectUrl:'https://fixture.invalid',publishableKey:'fixture',code:'K7M2QX',id,name:id,
    open:()=>hub.open(),clock:hub.clock,setInterval:()=>0,clearInterval:()=>{}});clients.push(client);return {client,socket:hub.start(id)};};
  try{
    const a=connect('a'),b=connect('b');await until(()=>a.client.hunters().length===2&&b.client.hunters().length===2,'Realtime membership');
    assert(a.client.sendAppearance(profile));assert(a.client.sendPresentation(frame));assert(a.client.sendBiomask(snapshot()));
    await until(()=>b.client.biomaskSfx('a')?.blocked===false,'Realtime baseline');
    hub.advance(100);assert(a.client.sendBiomaskSfx(event()));
    const first=await until(()=>b.client.biomaskSfx('a')?.batch,'Realtime event');
    const captured=a.socket.sent.findLast(f=>f.event==='broadcast'&&f.payload.event==='biomask-sfx').payload;
    hub.inject(b.socket,captured);await wait(5);assert.equal(b.client.biomaskSfx('a').seq,first.seq);
    hub.advance(50);const c=connect('c');await until(()=>c.client.biomaskSfx('a'),'late Realtime baseline');
    assert.equal(c.client.biomaskSfx('a').batch,null);
    assert.equal(a.socket.sent.filter(f=>f.event==='broadcast'&&f.payload.event==='biomask-sfx').length,1,'presence reannouncement excludes audio');
    assert(a.client.sendBiomask(snapshot(true)));await until(()=>b.client.biomaskSfx('a')?.blocked,'confirmed source pause');
    const stopped=b.client.biomaskSfx('a').seq;assert.equal(a.client.sendBiomaskSfx(event()),false);
    hub.inject(b.socket,captured);await wait(5);assert.equal(b.client.biomaskSfx('a').seq,stopped);assert.equal(b.client.biomaskSfx('a').batch,null);
    a.client.close();await until(()=>b.client.biomaskSfx('a')===null,'retired source');hub.advance(1000);
    const next=connect('a');await until(()=>next.client.status==='open'&&b.client.hunters().some(h=>h.id==='a'),'new session');
    assert(next.client.sendAppearance(profile));assert(next.client.sendPresentation(frame));assert(next.client.sendBiomask(snapshot()));
    await until(()=>b.client.biomaskSfx('a')?.blocked===false,'replacement baseline');
    hub.inject(b.socket,captured);await wait(5);assert.equal(b.client.biomaskSfx('a').seq,0);assert.equal(b.client.biomaskSfx('a').batch,null);
    hub.inject(b.socket,{...captured,payload:{...captured.payload,from:'unjoined'}});await wait(5);assert.equal(b.client.biomaskSfx('unjoined'),null);
    assert.equal(b.client.take().length,0,'audio never enters gameplay commands');
    hub.advance(10);assert(next.client.sendBiomaskSfx(event('impact')));await until(()=>b.client.biomaskSfx('a')?.batch,'new live session sound');
  }finally{for(const client of clients)client.close();}
});

test('the real scene-audio channel crops elapsed synthesis and routes every source through its owned stereo bus to shared effects',()=>{
  const nodes=[],sources=[];
  const parameter=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},cancelScheduledValues(){}});
  const node=kind=>{const n={kind,connections:[],disconnected:false,connect(target){this.connections.push(target);return target;},disconnect(){this.disconnected=true;}};nodes.push(n);return n;};
  const source=kind=>{const n=Object.assign(node(kind),{starts:[],stops:[],onended:null,start(...args){this.starts.push(args);},stop(...args){this.stops.push(args);}});sources.push(n);return n;};
  const context={currentTime:3,sampleRate:8000,createGain:()=>Object.assign(node('gain'),{gain:parameter()}),
    createStereoPanner:()=>Object.assign(node('pan'),{pan:parameter()}),
    createBiquadFilter:()=>Object.assign(node('filter'),{frequency:parameter(),Q:parameter()}),
    createOscillator:()=>Object.assign(source('tone'),{frequency:parameter()}),createBufferSource:()=>source('noise'),
    createBuffer:(channels,length)=>({getChannelData:()=>new Float32Array(length)})};
  const effects=node('shared-effects');let available=true,released=0;
  const channel=new M.GameSceneAudio({graph:()=>available?{context,effects}:null,unlock:async()=>{},released:()=>released++});
  channel.setSpatial(.35,-.75);assert(channel.play(M.islesBiomaskSoundV4('mask-air-release'),{offsetSeconds:.15}));
  assert.equal(sources.length,2);
  for(const s of sources){let cursor=s;const route=[];while(cursor){route.push(cursor.kind);cursor=cursor.connections[0];}
    assert.deepEqual(route,['noise','filter','gain','gain','pan','shared-effects']);assert(s.starts[0][1]>.1);}
  const stereo=nodes.find(n=>n.kind==='pan');assert.equal(stereo.pan.value,-.75);
  available=false;assert.equal(channel.play(M.islesBiomaskSoundV4('mask-seat')),false);available=true;assert.equal(sources.length,2);
  channel.stop();assert(sources.every(s=>s.disconnected));channel.dispose();assert.equal(released,1);
});
