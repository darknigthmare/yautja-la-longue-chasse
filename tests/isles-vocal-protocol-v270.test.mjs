import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {build} from 'esbuild';
import {createIslesRoomServerV1} from '../scripts/serve-isles-room-v1.mjs';

const bundle=await build({stdin:{contents:'export * from "./app/game/isles/islesVocalProtocolV270"; export * from "./app/game/isles/islesHunterPresentationV269"; export * from "./app/game/isles/islesRealtimeV1"; export * from "./app/game/isles/islesNetClientV1"; export * from "./app/game/isles/islesRoomV1";',resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const M=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const session='native-vocal-session-a';
const profile=M.buildIslesHunterAppearanceV269({appearance:{presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',skinId:'ochre-mottle',biomaskId:'jungle',
  dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',armorTintId:'bronze',trophyAdornmentId:'skull-spine',laserColorId:'crimson'},
  loadout:{armorId:'hunter',weaponIds:['wristblades','plasma-caster'],gearIds:['audio-decoy','motion-sensor']},gauntletVariantId:'jungle-hunter'});
assert.ok(profile);
const frame={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:true,weaponSlot:0,aiming:false,aimAngle:0,bladeExtension:0,cloakProfile:'surface-2010',cloakAmount:0};
const appearance=(revision=1,s=session)=>({v:1,session:s,revision,profile});
const pose=(seq=1,t=100,revision=1,s=session)=>({v:1,session:s,revision,seq,t,frame});
const start=(seq=1,t=100.1,extra={})=>({v:1,session,revision:1,seq,t,action:'start',cue:'growl',variant:2,duration:1.6,maskClosed:true,...extra});
const stop=(seq=2,t=100.2,extra={})=>({v:1,session,revision:1,seq,t,action:'stop',...extra});
const event={action:'start',cue:'growl',variant:2,duration:1.6,maskClosed:true};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(predicate,label,ms=3000){const end=Date.now()+ms;while(Date.now()<end){const value=predicate();if(value)return value;await delay(10);}throw new Error('timeout '+label);}

function stores(ready=true){
  const presentation=M.createIslesPresentationStoreV269(),vocal=M.createIslesVocalStoreV270(presentation.clock);
  const members=[{id:'a',presentationSession:session}];presentation.sync(members);vocal.sync(members);
  if(ready){assert.ok(presentation.appearance('a',appearance(),0));assert.ok(presentation.presentation('a',pose(),1000));}
  return {presentation,vocal};
}

test('vocal packets have a closed cue/variant/mask/duration contract and no asset paths or replay fields',()=>{
  assert.deepEqual(M.parseIslesVocalPacketV270(start()),start());assert.deepEqual(M.parseIslesVocalPacketV270(stop()),stop());
  for(const changed of [{v:2},{session:'bad'},{seq:0},{seq:2147483648},{revision:0},{t:-1},{t:Infinity},{action:'loop'},
    {cue:'http://evil.invalid/audio'},{variant:3},{variant:-1},{variant:.5},{duration:0},{duration:8.1},{duration:NaN},
    {maskClosed:1},{url:'http://evil.invalid/audio'},{sampleId:'yautja-growl-01'},{data:'x'.repeat(10000)},{baseline:true},{ageMs:0}])
    assert.equal(M.parseIslesVocalPacketV270(start(1,100,changed)),null,JSON.stringify(changed));
  assert.equal(M.parseIslesVocalPacketV270({...stop(),cue:'click'}),null);
  const inherited=Object.create(start());assert.equal(M.parseIslesVocalPacketV270(inherited),null);
  assert.ok(JSON.stringify(start()).length<=M.ISLES_VOCAL_LIMITS_V270.packetBytes);
});

test('both transports validate the optional envelope while legacy V269 pose parsing remains strict',()=>{
  assert.deepEqual(M.parseIslesClientMessageV1(JSON.stringify({t:'vocal',packet:start()})),{t:'vocal',packet:start()});
  assert.equal(M.parseIslesClientMessageV1(JSON.stringify({t:'vocal',id:'other-seat',packet:start()})),null);
  assert.deepEqual(M.parseIslesServerMessageV1(JSON.stringify({t:'vocal',id:'a',packet:stop()})),{t:'vocal',id:'a',packet:stop()});
  assert.equal(M.parseIslesServerMessageV1(JSON.stringify({t:'vocal',id:'a',packet:start(),source:'untrusted'})),null);
  assert.deepEqual(M.islesRealtimeParseV1('vocal',{from:'a',packet:start()}),{type:'vocal',from:'a',packet:start()});
  assert.equal(M.islesRealtimeParseV1('vocal',{from:'a',packet:start(),id:'other'}),null);
  assert.equal(M.parseIslesPresentationPacketV269({...pose(),vocal:start()}),null);
  assert.ok(M.parseIslesPresentationPacketV269(pose()),'old strict wire stays valid');
});

test('a live voice uses the established monotonic peer mapping and keeps explicit variant and real duration',()=>{
  const {presentation,vocal}=stores();
  assert.deepEqual(presentation.clock('a'),{session,revision:1,offsetMs:-99000,receivedAt:1000});
  assert.ok(vocal.receive('a',start(),1120));
  const seen=vocal.view('a',1120);assert.equal(seen.seq,1);assert.equal(seen.voice.startedAt,1.1);
  assert.deepEqual(seen.voice,{seq:1,cue:'growl',variant:2,duration:1.6,maskClosed:true,startedAt:1.1});
  // A later pose may refine the clock estimate but cannot move an already audible voice's phase.
  presentation.presentation('a',pose(2,100.2),1195);assert.equal(vocal.view('a',1200).voice.startedAt,1.1);
  assert.ok(vocal.receive('a',stop(),1220));assert.equal(vocal.view('a',1220).voice,null);
  assert.equal(vocal.view('a',1220).seq,2,'stop sequence remains a tombstone');
});

test('duplicates, delayed starts, future timestamps and out-of-order stops are consumed without later replay',()=>{
  const {vocal}=stores();assert.ok(vocal.receive('a',start(3),1100));
  assert.equal(vocal.receive('a',stop(2),1110),false);assert.equal(vocal.view('a',1110).voice.seq,3);
  assert.equal(vocal.receive('a',start(3),1110),false);assert.equal(vocal.view('a',1110).voice.seq,3);
  assert.equal(vocal.receive('a',start(4,100.1),1400),false);assert.equal(vocal.view('a',1400).voice,null);
  assert.equal(vocal.receive('a',start(4,100.4),1400),false,'cannot rejuvenate a consumed sequence');
  assert.equal(vocal.receive('a',start(5,105),1500),false);assert.equal(vocal.view('a',1500).seq,5);
  assert.ok(vocal.receive('a',start(6,100.5),1510),'a future rejected t cannot poison the monotonic clock');
  assert.equal(vocal.receive('a',start(7,100.4),1510),false);assert.equal(vocal.view('a',1510).voice,null);
});

test('pre-appearance, unknown-session and departed events allocate no history; cosmetic revisions invalidate active voices',()=>{
  const {presentation,vocal}=stores(false);
  assert.equal(vocal.receive('a',start(),1100),false);
  assert.ok(presentation.appearance('a',appearance(),1100));assert.ok(presentation.presentation('a',pose(),1100));
  assert.equal(vocal.receive('a',start(),1100),false,'not queued across equip or unlock');
  assert.ok(vocal.receive('a',start(2,100.01),1110));
  assert.ok(presentation.appearance('a',appearance(2),1400));assert.equal(vocal.view('a',1400),null);
  assert.ok(presentation.presentation('a',pose(2,100.3,2),1400));
  assert.equal(vocal.view('a',1400).voice,null);assert.equal(vocal.receive('a',start(3,100.3),1400),false);
  assert.ok(vocal.receive('a',start(4,100.31,{revision:2}),1410));
  vocal.sync([]);presentation.sync([]);assert.equal(vocal.view('a',1410),null);assert.equal(vocal.receive('a',start(5),1410),false);
  const next=[{id:'a',presentationSession:'replacement-session-a'}];vocal.sync(next);presentation.sync(next);
  assert.equal(vocal.receive('a',start(900),1500),false);assert.equal(vocal.view('a',1500),null);
  const many=Array.from({length:1000},(_,i)=>({id:'h'+i,presentationSession:session}));vocal.sync(many);assert.equal(vocal.size(),8);
  for(let i=8;i<1000;i++)assert.equal(vocal.receive('h'+i,start(),1500),false);
  vocal.clear();assert.equal(vocal.size(),0);
});

test('expired or stale voices never revive after pose freshness returns',()=>{
  const {presentation,vocal}=stores();assert.ok(vocal.receive('a',start(1,100.1,{duration:.2}),1100));
  assert.equal(vocal.view('a',1301).voice,null);assert.equal(vocal.view('a',1200).voice,null);
  assert.ok(vocal.receive('a',start(2,100.4),1400));assert.equal(vocal.view('a',1800).voice,null,'pose stale even if audio duration remains');
  assert.ok(presentation.presentation('a',pose(2,100.85),1850));assert.equal(vocal.view('a',1850).voice,null);
  assert.equal(vocal.receive('a',start(2,100.85),1850),false);
  assert.ok(vocal.receive('a',start(3,100.86),1860));
});

test('start cadence is bounded while an accepted voice always retains one immediate stop',()=>{
  const {vocal}=stores();
  for(let seq=1;seq<=4;seq++)assert.ok(vocal.receive('a',start(seq),1100));
  assert.equal(vocal.receive('a',start(5),1100),false);
  assert.ok(vocal.receive('a',stop(6,100.1),1100),'stop has reserved capacity after a rejected replacement');
  assert.equal(vocal.receive('a',stop(7,100.1),1100),false,'cannot flood unlimited standalone stops');
  assert.ok(vocal.receive('a',start(8,100.225),1225));assert.ok(vocal.receive('a',stop(9,100.225),1225));
  assert.equal(vocal.receive('a',start(10,100.225),1225),false);
});

test('outgoing calls are immediate only, validated, monotonic and never queued through reconnect',()=>{
  let now=1000,connected=false;const sent=[];
  const sender=M.createIslesVocalSenderV270(session,()=>now,packet=>{if(!connected)return false;sent.push(packet);return true;});
  assert.equal(sender.send(event,1),false);connected=true;
  assert.equal(sender.send({action:'stop'},1),false);assert.equal(sent.length,0);
  assert.equal(sender.send({...event,url:'https://evil.invalid'},1),false);
  assert.ok(sender.send(event,1));assert.equal(sent[0].seq,1);assert.equal(sent[0].t,1);
  now=900;assert.equal(sender.send(event,1),false);now=1000;
  assert.ok(sender.send({action:'stop'},2));assert.equal(sent.at(-1).revision,1,'stop owns the started revision even during an appearance edit');
  assert.equal(sender.send({action:'stop'},1),false);
  now=1500;for(let i=0;i<4;i++)assert.ok(sender.send(event,1));
  assert.equal(sender.send(event,1),false);assert.ok(sender.send({action:'stop'},1));
  sender.clear();now=2000;assert.equal(sender.send({action:'stop'},1),false);assert.ok(sender.send(event,2));
  assert.ok(sent.at(-1).seq>sent[0].seq);assert.equal(sent.at(-1).revision,2);
});

function hub(){const sockets=[],presence=new Map();const deliver=(socket,frame)=>socket.onmessage?.({data:JSON.stringify(frame)});
  return {sockets,deliver,open(){const s={readyState:1,topic:null,key:null,sent:[],onopen:null,onmessage:null,onclose:null,onerror:null,
    send(raw){const f=JSON.parse(raw);this.sent.push(f);if(f.event==='phx_join'){this.topic=f.topic;this.key=f.payload.config.presence.key;deliver(this,{topic:f.topic,event:'phx_reply',ref:f.ref,payload:{status:'ok'}});}
      else if(f.event==='presence'){presence.set(this.key,{metas:[f.payload.payload]});deliver(this,{topic:this.topic,event:'presence_state',payload:Object.fromEntries(presence)});
        for(const other of sockets)if(other!==this&&other.topic===this.topic&&other.readyState===1)deliver(other,{topic:this.topic,event:'presence_diff',payload:{joins:{[this.key]:presence.get(this.key)},leaves:{}}});}
      else if(f.event==='broadcast')for(const other of sockets)if(other!==this&&other.topic===this.topic&&other.readyState===1)deliver(other,{topic:this.topic,event:'broadcast',payload:f.payload});},
    close(){if(this.readyState===3)return;this.readyState=3;presence.delete(this.key);for(const other of sockets)if(other!==this&&other.readyState===1)deliver(other,{topic:this.topic,event:'presence_diff',payload:{joins:{},leaves:{[this.key]:{}}}});this.onclose?.();}};
    sockets.push(s);queueMicrotask(()=>s.onopen?.());return s;}};}

test('actual Realtime clients send start/stop with differing clock origins and never reannounce a playing voice to late joins',async()=>{
  const h=hub(),clocks={a:10000,b:2000,c:3000},clients=[];
  const make=id=>{const c=M.createIslesRealtimeClientV1({projectUrl:'https://example.supabase.co',publishableKey:'test',code:'ABC2D3',id,name:id,clock:()=>clocks[id],open:()=>h.open(),setInterval:()=>0,clearInterval:()=>{}});clients.push(c);return c;};
  try{
    const a=make('a'),b=make('b');await delay(0);assert.equal(a.sendVocal(event),false);
    assert.ok(a.sendAppearance(profile));assert.ok(a.sendPresentation(frame));clocks.a+=10;clocks.b+=10;
    assert.ok(a.sendVocal(event));assert.equal(b.vocal('a').voice.startedAt,2.01);assert.equal(b.vocal('a').voice.variant,2);
    assert.deepEqual(b.take(),[],'audio does not enter the gameplay inbox');
    const original=h.sockets[0].sent.find(f=>f.payload?.event==='vocal').payload.payload.packet;
    const c=make('c');await delay(0);assert.equal(c.vocal('a').voice,null);assert.equal(c.vocal('a').seq,0);
    assert.equal(h.sockets[0].sent.filter(f=>f.payload?.event==='vocal').length,1,'presence reannounce contains no vocal history');
    assert.equal(a.sendAppearance({...profile,appearance:{...profile.appearance,biomaskId:'feral'}}),false,'appearance update is waiting for its pacing interval');
    assert.ok(a.sendVocal({action:'stop'}));assert.equal(b.vocal('a').voice,null,'stop bypasses a pending appearance/pose revision');
    assert.equal(a.sendVocal({action:'stop'}),false);
    const incoming=(from,packet)=>h.deliver(h.sockets[1],{topic:'realtime:isles:ABC2D3',event:'broadcast',payload:{event:'vocal',payload:{from,packet}}});
    incoming('outsider',original);assert.equal(b.vocal('outsider'),null);
    incoming('a',original);assert.equal(b.vocal('a').voice,null,'old start cannot undo stop');
    a.close();assert.equal(b.vocal('a'),null);
    clocks.a=11000;clocks.b=3000;const next=make('a');await delay(0);assert.ok(next.sendAppearance(profile));assert.ok(next.sendPresentation(frame));
    incoming('a',{...original,seq:999,t:11});assert.equal(b.vocal('a').voice,null,'a prior session cannot repopulate the new membership');
    assert.ok(next.sendVocal(event));assert.ok(b.vocal('a').voice);
    h.sockets[1].onerror?.();assert.equal(b.vocal('a'),null);assert.equal(b.sendVocal(event),false);
  }finally{for(const c of clients)c.close();}
});

test('real loopback WS clients deliver transient voices, stop immediately, and give new members no audio replay',async()=>{
  const service=await createIslesRoomServerV1({preyWanders:false});await new Promise(resolve=>service.server.listen(0,'127.0.0.1',resolve));
  const url='ws://127.0.0.1:'+service.server.address().port+'/isles',clients=[];
  const make=name=>{const c=M.createIslesNetClientV1(url,name,()=>{});clients.push(c);return c;};
  try{
    const a=make('Alpha'),b=make('Bravo');a.sendAppearance(profile);b.sendAppearance(profile);
    assert.equal(a.sendVocal(event),false);await until(()=>a.status==='open'&&b.status==='open'&&b.presentation(a.id),'members');
    assert.ok(a.sendPresentation(frame));await until(()=>b.presentation(a.id)?.frame,'pose clock');
    assert.ok(a.sendVocal(event));await until(()=>b.vocal(a.id)?.voice,'live growl');
    assert.equal(b.vocal(a.id).voice.variant,2);assert.equal(b.vocal(a.id).voice.duration,1.6);
    const c=make('Late');await until(()=>c.status==='open'&&c.presentation(a.id)?.frame,'late baseline');
    assert.equal(c.vocal(a.id).voice,null);assert.equal(c.vocal(a.id).seq,0);
    assert.equal(service.room.presentationReplay().some(m=>m.t==='vocal'),false);
    assert.ok(a.sendVocal({action:'stop'}));await until(()=>b.vocal(a.id)?.seq===2,'explicit stop');assert.equal(b.vocal(a.id).voice,null);
    const id=a.id;a.close();await until(()=>!b.view(0).players.some(p=>p.id===id),'leave');assert.equal(b.vocal(id),null);
  }finally{for(const c of clients)c.close();await service.stop();}
});

test('the real WS relay derives vocal ownership from the socket seat and consumes stale/replayed sequences',async()=>{
  let serverNow=1;const service=await createIslesRoomServerV1({preyWanders:false,clock:()=>serverNow});
  await new Promise(resolve=>service.server.listen(0,'127.0.0.1',resolve));const sockets=[];
  async function connect(name,s){const socket=new WebSocket('ws://127.0.0.1:'+service.server.address().port+'/isles'),messages=[];sockets.push(socket);
    socket.addEventListener('message',e=>messages.push(JSON.parse(e.data)));await once(socket,'open');socket.send(JSON.stringify({t:'hello',protocol:1,name,presentationSession:s}));
    const welcome=await until(()=>messages.find(m=>m.t==='welcome'),name);return {socket,messages,id:welcome.id};}
  try{
    const a=await connect('Alpha',session),b=await connect('Bravo','native-vocal-session-b');
    a.socket.send(JSON.stringify({t:'appearance',packet:appearance()}));a.socket.send(JSON.stringify({t:'presentation',packet:pose()}));
    await until(()=>b.messages.some(m=>m.t==='presentation'),'clock');serverNow=1.1;
    a.socket.send(JSON.stringify({t:'vocal',id:b.id,packet:start()}));b.socket.send(JSON.stringify({t:'vocal',packet:start()}));
    await delay(25);assert.equal(b.messages.some(m=>m.t==='vocal'),false);
    a.socket.send(JSON.stringify({t:'vocal',packet:start()}));await until(()=>b.messages.some(m=>m.t==='vocal'),'owned voice');
    assert.equal(b.messages.find(m=>m.t==='vocal').id,a.id);
    a.socket.send(JSON.stringify({t:'vocal',packet:start()}));serverNow=1.5;
    a.socket.send(JSON.stringify({t:'vocal',packet:start(2,100.1)}));await delay(25);
    assert.equal(b.messages.filter(m=>m.t==='vocal').length,1);
    a.socket.send(JSON.stringify({t:'vocal',packet:stop(3,100.5)}));await until(()=>b.messages.filter(m=>m.t==='vocal').length===2,'reserved stop');
    assert.equal(b.messages.filter(m=>m.t==='vocal').at(-1).packet.action,'stop');
  }finally{for(const s of sockets)s.close();await service.stop();}
});
