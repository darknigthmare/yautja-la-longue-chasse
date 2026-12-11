import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {writeFile,mkdir} from 'node:fs/promises';
import {createIslesRoomServerV1} from '../scripts/serve-isles-room-v1.mjs';

const out=await build({stdin:{contents:`export * from './app/game/isles/islesBiomaskNetworkV3';
export * from './app/game/isles/islesHunterPresentationV269';export * from './app/game/isles/islesRemoteHunterV269';
export * from './app/game/isles/islesRealtimeV1';export * from './app/game/isles/islesNetClientV1';
export * from './app/game/isles/islesRoomV1';export * from './app/game/systems/biomaskLifecycleV1';`,resolveDir:process.cwd(),loader:'ts'},
bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const G=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const clone=value=>JSON.parse(JSON.stringify(value));
const appearance={presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',skinId:'ochre-mottle',biomaskId:'jungle',
  dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',armorTintId:'bronze',trophyAdornmentId:'none',laserColorId:'crimson'};
const profile=G.buildIslesHunterAppearanceV269({appearance,loadout:{armorId:'hunter',weaponIds:['wristblades','plasma-caster'],
  gearIds:['audio-decoy','motion-sensor']},gauntletVariantId:'jungle-hunter'});
assert.ok(profile);
const otherProfile=G.buildIslesHunterAppearanceV269({...profile,appearance:{...profile.appearance,biomaskId:'wolf'}});
const session='biomask-session-one',world='view:test-island-v1';
const frame={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:true,weaponSlot:0,aiming:false,aimAngle:0,
  bladeExtension:0,cloakProfile:'classic-1987',cloakAmount:0};
const context={x:1000,y:800,facing:1,alive:true,grounded:true,dropPosition:{x:1048,y:800}};
const worn=()=>G.createBiomaskLifecycleV1('jungle');
const entry=mask=>({mask,world:mask.ground||mask.operation?.ground?world:null,elevation:mask.ground||mask.operation?.ground?2:null});
const snapshot=(mask=worn(),paused=false)=>({world,paused,item:mask?entry(mask):null});
const packet=(seq=1,t=10,snap=snapshot(),overrides={})=>({v:1,session,revision:1,seq,t,snapshot:snap,...overrides});
function store(){const s=G.createIslesPresentationStoreV269();s.sync([{id:'a',presentationSession:session}]);
  assert(s.appearance('a',{v:1,session,revision:1,profile},1000));
  assert(s.receivePresentation('a',{v:1,session,revision:1,seq:1,t:10,frame},1000).accepted);return s;}
function removing(at,destination='stowed'){
  const start=G.commandBiomaskV1(worn(),{type:destination==='ground'?'drop':'remove'},context);
  assert(start.accepted);return G.stepBiomaskV1(start.state,at,context).state;
}
const wait=ms=>new Promise(done=>setTimeout(done,ms));
async function until(read,label,timeout=5000){const end=Date.now()+timeout;while(Date.now()<end){const value=read();if(value)return value;await wait(15);}throw Error('timeout '+label);}

test('bounded biomask envelopes retain exact condition, operation and fixed terrain point without shared references',()=>{
  const p=packet(2,10.1,snapshot(removing(1.05,'ground'))),clean=G.parseIslesBiomaskPacketV3(p);
  assert.deepEqual(clean,p);assert.notEqual(clean.snapshot.item.mask,p.snapshot.item.mask);
  p.snapshot.item.mask.operation.ground.x=999;assert.equal(clean.snapshot.item.mask.operation.ground.x,1048);
  assert.deepEqual(G.parseIslesBiomaskSnapshotV3(snapshot(null),'jungle'),snapshot(null));
  assert.equal(G.parseIslesBiomaskSnapshotV3(snapshot(),'wolf'),null);
  assert.equal(G.parseIslesBiomaskSnapshotV3(snapshot(),null),null);
});

test('closed network shapes reject owner commands, sources, impossible phases and unbounded numbers',()=>{
  const mutations=[p=>p.owner='other',p=>p.snapshot.item.owner='other',p=>p.snapshot.action='recover',p=>p.snapshot.item.mask.repair=true,
    p=>p.snapshot.item.mask.maskId='https://invalid/mask',p=>p.snapshot.item.mask.condition=101,p=>p.snapshot.item.mask.condition=-1,
    p=>p.snapshot.item.mask.ground={x:0,y:0},p=>p.snapshot.world='x'.repeat(161),p=>p.snapshot.paused=1,
    p=>p.snapshot.item.elevation=0,p=>p.snapshot.item.mask.operation={kind:'equip',elapsed:500,destination:'stowed',forced:false},
    p=>p.t=Infinity,p=>p.t=-1,p=>p.seq=0,p=>p.seq=2147483648,p=>p.revision=0,p=>p.session='bad',p=>p.v=99,
    p=>p.ageMs=4,p=>{p.baseline=true;p.ageMs=60001;}];
  for(const mutate of mutations){const p=packet();mutate(p);assert.equal(G.parseIslesBiomaskPacketV3(p),null);}
  const p=packet(2,10,snapshot(removing(1.5,'ground')));p.snapshot.item.mask.ground.x=1e8;
  assert.equal(G.parseIslesBiomaskPacketV3(p),null);
  const accessor={};Object.defineProperty(accessor,'v',{enumerable:true,get(){throw Error('getter executed');}});
  assert.equal(G.parseIslesBiomaskPacketV3(accessor),null);
  const cycle=packet();cycle.snapshot.item.mask.operation=cycle;assert.equal(G.parseIslesBiomaskPacketV3(cycle),null);
});

test('membership, exact appearance, revision and monotonic source clocks reject stale or cross-owner mask packets',()=>{
  const s=store();assert.equal(s.biomask('stranger',packet(),1000),false);
  assert(s.biomask('a',packet(1),1000));
  assert.equal(s.biomask('a',packet(1,10.1),1100),false);
  assert.equal(s.biomask('a',packet(2,9.9),1100),false);
  assert.equal(s.biomask('a',packet(2,1000),1100),false,'future packet cannot poison the accepted clock');
  assert.equal(s.biomask('a',packet(2,10.1,snapshot(G.createBiomaskLifecycleV1('wolf'))),1100),false);
  assert.equal(s.biomask('a',packet(2,10.1,snapshot(),{session:'another-session'}),1100),false);
  assert(s.biomask('a',packet(2,10.1,snapshot(removing(.1))),1100));
  assert(s.appearance('a',{v:1,session,revision:2,profile},1300));assert.equal(s.view('a',1300).biomask,undefined);
  assert.equal(s.biomask('a',packet(3,10.3),1300),false);
  assert(s.biomask('a',packet(3,10.3,snapshot(),{revision:2}),1300));
  s.sync([]);assert.equal(s.view('a',1300),null);assert.equal(s.biomask('a',packet(4,10.4),1400),false);
  s.sync([{id:'a',presentationSession:'biomask-session-two'}]);
  assert(s.appearance('a',{v:1,session:'biomask-session-two',revision:1,profile},1500));
  assert.equal(s.biomask('a',packet(999,10.5),1500),false);assert.equal(s.view('a',1500).biomask,undefined);
});

test('gesture interpolation stays between received samples inside one phase and never crosses a disconnect latch alone',()=>{
  const s=store();assert(s.biomask('a',packet(1,10,snapshot(removing(.1))),1000));
  assert(s.biomask('a',packet(2,10.1,snapshot(removing(.2))),1100));
  assert(Math.abs(s.view('a',1200).biomask.snapshot.item.mask.operation.elapsed-.15)<1e-8);
  assert.equal(s.view('a',5000).biomask.snapshot.item.mask.operation.elapsed,.2,'no prediction after the last sample');
  assert(s.biomask('a',packet(3,10.2,snapshot(removing(.4))),1200));
  assert(s.biomask('a',packet(4,10.3,snapshot(removing(.5))),1300));
  const prior=s.view('a',1400).biomask.snapshot.item.mask;
  assert.equal(prior.operation.elapsed,.4);assert(G.biomaskOnlineV1(prior));
  const next=s.view('a',1450).biomask.snapshot.item.mask;
  assert.equal(next.operation.elapsed,.5);assert.equal(G.biomaskOnlineV1(next),false);
  assert.equal(next.location,'worn','electronics stop before the physical detach');
  const gap=store();assert(gap.biomask('a',packet(1,10,snapshot(removing(.1))),1000));
  assert(gap.biomask('a',packet(2,13,snapshot(removing(.2))),4000));
  assert.equal(gap.view('a',4100).biomask.snapshot.item.mask.operation.elapsed,.1,'a long outage cannot interpolate two potentially different gestures');
  assert.equal(gap.view('a',4150).biomask.snapshot.item.mask.operation.elapsed,.2);
});

test('pause holds the received simulation phase; a baseline restores ground condition without replaying a gesture',()=>{
  const s=store();assert(s.biomask('a',packet(1,10,snapshot(removing(.2),true)),1000));
  assert(s.biomask('a',packet(2,11,snapshot(removing(.2),true)),2000));
  const held=s.view('a',9000).biomask.snapshot;assert.equal(held.paused,true);assert.equal(held.item.mask.operation.elapsed,.2);
  assert.equal(s.view('a',9000).biomask.seq,2);
  const ground=removing(1.75,'ground');ground.condition=38;
  const baseline=store();assert(baseline.biomask('a',packet(4,10,snapshot(ground),{baseline:true,ageMs:2000}),3000));
  const seen=baseline.view('a',3000).biomask;assert.equal(seen.snapshot.item.mask.condition,38);
  assert.equal(seen.snapshot.item.mask.operation,null);assert.deepEqual(seen.snapshot.item.mask.ground,context.dropPosition);
  seen.snapshot.item.mask.condition=100;assert.equal(baseline.view('a',3000).biomask.snapshot.item.mask.condition,38);
});

test('remote native frames carry exact physical state and one owner-bound fixed ground object',()=>{
  const s=store(),mapper=G.createIslesRemoteHuntersV269();
  assert(s.biomask('a',packet(1,10,snapshot(removing(.5))),1000));
  const base={id:'a',state:{x:5,y:2,z:5,facing:1,cloaked:false,health:100},presentation:s.view('a',1200),nowMs:1200,seconds:7,yaw:0,world};
  const disconnect=mapper.entities(base);assert.equal(disconnect.length,1);
  assert.equal(disconnect[0].hunterFrame.maskWorn,true);assert.equal(G.biomaskOnlineV1(disconnect[0].hunterFrame.biomaskV1),false);
  const ground=removing(1.75,'ground');ground.condition=21;
  assert(s.biomask('a',packet(2,10.3,snapshot(ground)),1300));
  const input={...base,presentation:s.view('a',1500),nowMs:1500};
  const pair=mapper.entities(input);assert.equal(pair.length,2);
  assert.equal(pair[0].hunterFrame.drawGroundBiomaskV1,false);assert.equal(pair[0].hunterFrame.maskWorn,false);
  assert.equal(pair[1].id,'remote-biomask:a');assert.equal(pair[1].biomaskOwnerId,'remote:a');
  assert.deepEqual([pair[1].x,pair[1].y,pair[1].z],[1048/160,2,800/160]);
  assert.deepEqual(pair[1].hunterFrame.biomaskV1.ground,{x:192,y:436});assert.equal(pair[1].hunterFrame.biomaskV1.condition,21);
  assert.equal(pair[1].signature.electrical,0);assert.equal(pair[1].signature.predtech,0);
  assert.equal('command' in pair[1],false);assert.equal('recover' in pair[1],false);
  const moved=mapper.entities({...input,state:{...input.state,x:1000,z:1000,facing:3},yaw:2});
  assert.deepEqual([moved[1].x,moved[1].y,moved[1].z],[pair[1].x,pair[1].y,pair[1].z]);
  assert.equal(mapper.entities({...input,world:'another-world'}).length,1);
  assert.equal(mapper.entities({...input,paused:true})[0].hunterFrame.paused,false,'observer pause does not freeze a live V3 peer');
  mapper.retain([]);assert.equal(mapper.size(),0);
});

test('old presentation parsers still accept unchanged frames and ignore the additive mask message',async()=>{
  const source=execFileSync('git',['show','338ffbe9115c41ee667c5ebb62f08b7e0ca78757:app/game/isles/islesRoomV1.ts'],{encoding:'utf8'});
  const old=await build({stdin:{contents:source,resolveDir:resolve('app/game/isles'),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node',logLevel:'silent'});
  const L=await import('data:text/javascript;base64,'+Buffer.from(old.outputFiles[0].text).toString('base64'));
  const body={t:'presentation',id:'a',packet:{v:1,session,revision:1,seq:1,t:10,frame}};
  assert.deepEqual(L.parseIslesServerMessageV1(JSON.stringify(body)),body);
  assert.equal(L.parseIslesServerMessageV1(JSON.stringify({t:'biomask',id:'a',packet:packet()})),null);
  assert.equal(G.parseIslesClientMessageV1(JSON.stringify({t:'biomask',id:'other',packet:packet()})),null);
  assert.equal(G.parseIslesClientMessageV1(JSON.stringify({t:'repair-biomask',id:'other'})),null);
});

test('two actual WebSocket clients relay the cycle, late join baseline and reconnect without sharing ownership',async()=>{
  const service=await createIslesRoomServerV1({preyWanders:false});await new Promise(done=>service.server.listen(0,'127.0.0.1',done));
  const url=`ws://127.0.0.1:${service.server.address().port}/isles`,clients=[];
  const connect=name=>{const client=G.createIslesNetClientV1(url,name,()=>{});clients.push(client);return client;};
  const observation=[];
  try{
    const a=connect('Owner A'),b=connect('Observer B');await until(()=>a.status==='open'&&b.status==='open','two real socket clients');
    assert(a.sendAppearance(profile));assert(b.sendAppearance(otherProfile));
    assert(a.sendPresentation(frame));assert(b.sendPresentation(frame));
    assert(a.sendBiomask(snapshot()));assert(b.sendBiomask(snapshot(G.createBiomaskLifecycleV1('wolf'))));
    await until(()=>b.presentation(a.id)?.biomask,'initial physical snapshot');
    assert.equal(b.sendBiomask(snapshot()),false,'B cannot claim A’s exact mask through its profile');
    let mask=G.damageBiomaskV1(worn(),{hit:'head',amount:27},context).state;
    await wait(85);assert(a.sendBiomask(snapshot(mask)));await until(()=>b.presentation(a.id)?.biomask?.snapshot.item.mask.condition===73,'damage at observer');
    observation.push({stage:'damage',mask:clone(b.presentation(a.id).biomask.snapshot.item.mask)});
    mask=G.commandBiomaskV1(mask,{type:'drop'},context).state;mask=G.stepBiomaskV1(mask,.55,context).state;
    await wait(85);assert(a.sendBiomask(snapshot(mask,true)));await until(()=>b.presentation(a.id)?.biomask?.snapshot.paused,'paused disconnect');
    const elapsed=b.presentation(a.id).biomask.snapshot.item.mask.operation.elapsed;await wait(200);
    assert.equal(b.presentation(a.id).biomask.snapshot.item.mask.operation.elapsed,elapsed);
    assert.equal(G.biomaskOnlineV1(b.presentation(a.id).biomask.snapshot.item.mask),false);
    mask=G.stepBiomaskV1(mask,2,context).state;assert.equal(mask.location,'ground');
    assert(a.sendBiomask(snapshot(mask)));await until(()=>b.presentation(a.id)?.biomask?.snapshot.item.mask.location==='ground','ground object');
    const c=connect('Late peer');await until(()=>c.status==='open'&&c.presentation(a.id)?.biomask,'late peer baseline');
    assert.deepEqual(c.presentation(a.id).biomask.snapshot.item.mask,mask);
    observation.push({stage:'late-join-ground',owner:a.id,item:clone(c.presentation(a.id).biomask.snapshot.item)});
    const retired=a.id;a.close();await until(()=>b.presentation(retired)===null&&c.presentation(retired)===null,'departed identity cleanup');
    const resumed=connect('Owner reconnect');await until(()=>resumed.status==='open','reconnect');
    assert.notEqual(resumed.id,retired);assert(resumed.sendAppearance(profile));assert(resumed.sendPresentation({...frame,maskWorn:false}));
    assert(resumed.sendBiomask(snapshot(mask)));await until(()=>b.presentation(resumed.id)?.biomask,'reconnected ground snapshot');
    assert.equal(b.presentation(retired),null);assert.equal(b.presentation(resumed.id).biomask.snapshot.item.mask.condition,73);
    const recoverContext={...context,x:1048,y:800};
    mask=G.commandBiomaskV1(mask,{type:'recover'},recoverContext).state;mask=G.stepBiomaskV1(mask,1,recoverContext).state;
    await wait(85);assert(resumed.sendBiomask(snapshot(mask)));await until(()=>b.presentation(resumed.id)?.biomask?.snapshot.item.mask.location==='stowed','own recovery');
    mask=G.commandBiomaskV1(mask,{type:'equip'},recoverContext).state;mask=G.stepBiomaskV1(mask,2,recoverContext).state;
    await wait(85);assert(resumed.sendBiomask(snapshot(mask)));await until(()=>G.biomaskOnlineV1(b.presentation(resumed.id)?.biomask?.snapshot.item?.mask),'reconnected mask boot');
    assert.equal(mask.condition,73);assert.equal(b.presentation(resumed.id).biomask.snapshot.item.mask.condition,73);
    assert.equal(a.status,'closed');observation.push({stage:'recovered-equipped',owner:resumed.id,mask:clone(mask)});
    if(process.env.ISLES_BIOMASK_NETWORK_PROOF){const destination=resolve(process.env.ISLES_BIOMASK_NETWORK_PROOF);await mkdir(resolve(destination,'..'),{recursive:true});
      await writeFile(destination,JSON.stringify({status:'PASS',transport:'actual loopback WebSocket service and production clients',observations:observation,
        ownership:'Each remote snapshot stays in presentation memory; no foreign recovery/repair command or campaign writer is called.'},null,2)+'\n');}
  }finally{for(const client of clients)client.close();await service.stop();}
});

/** Local Phoenix delivery preserves actual JSON envelopes; no Supabase account
 * is contacted. Production realtime clients own all validation and replay. */
function realtimeHub(){
  const sockets=[],members=new Map();let now=1000;
  const deliver=(socket,event,payload)=>queueMicrotask(()=>socket.readyState===1&&socket.onmessage?.({data:JSON.stringify({topic:socket.topic,event,payload})}));
  const broadcast=(source,event,payload)=>{for(const s of sockets)if(s!==source&&s.readyState===1&&s.topic===source.topic)deliver(s,event,payload);};
  return {advance(ms){now+=ms;},clock:()=>now,sockets,
    open(){const s={readyState:1,onopen:null,onmessage:null,onclose:null,onerror:null,topic:null,id:null,sent:[],
      send(raw){const f=JSON.parse(raw);s.sent.push(f);s.topic=f.topic;
        if(f.event==='phx_join'){queueMicrotask(()=>s.onmessage?.({data:JSON.stringify({topic:f.topic,event:'phx_reply',ref:'1',payload:{status:'ok'}})}));}
        if(f.event==='presence'){s.id=f.payload.payload.presentationSession;members.set(s,{metas:[f.payload.payload]});
          const current={};for(const [socket,value]of members)current[socket.clientId]=value;
          for(const socket of members.keys())deliver(socket,'presence_state',current);}
        if(f.event==='broadcast')broadcast(s,'broadcast',f.payload);
      },close(){if(s.readyState!==1)return;s.readyState=3;members.delete(s);
        if(s.clientId)broadcast(s,'presence_diff',{joins:{},leaves:{[s.clientId]:{metas:[]}}});s.onclose?.();}};
      sockets.push(s);return s;},
    start(clientId){const socket=sockets.at(-1);socket.clientId=clientId;socket.onopen();return socket;},
    inject(socket,message){deliver(socket,'broadcast',message);}};
}

test('two production realtime clients preserve confirmed phases, late replay and same-id reconnect session boundaries',async()=>{
  const hub=realtimeHub(),clients=[];
  const connect=id=>{const c=G.createIslesRealtimeClientV1({projectUrl:'https://fixture.invalid',publishableKey:'fixture',code:'K7M2QX',id,name:id,
    open:()=>hub.open(),clock:hub.clock,setInterval:()=>0,clearInterval:()=>{}});clients.push(c);const socket=hub.start(id);return {client:c,socket};};
  try{
    const A=connect('a'),B=connect('b');await until(()=>A.client.hunters().length===2&&B.client.hunters().length===2,'realtime presence');
    assert(A.client.sendAppearance(profile));assert(B.client.sendAppearance(otherProfile));
    assert(A.client.sendPresentation(frame));assert(A.client.sendBiomask(snapshot(removing(.55),true)));
    await until(()=>B.client.presentation('a')?.biomask,'realtime mask');hub.advance(200);
    assert.equal(B.client.presentation('a').biomask.snapshot.item.mask.operation.elapsed,.55);
    assert.equal(G.biomaskOnlineV1(B.client.presentation('a').biomask.snapshot.item.mask),false);
    const C=connect('c');await until(()=>C.client.presentation('a')?.biomask,'presence-triggered biomask replay');
    assert.equal(C.client.presentation('a').biomask.snapshot.item.mask.operation.elapsed,.55);
    const captured=A.socket.sent.findLast(f=>f.event==='broadcast'&&f.payload.event==='biomask').payload;
    A.client.close();await until(()=>B.client.presentation('a')===null,'old realtime peer retired');hub.advance(1000);
    const restored=connect('a');await until(()=>B.client.hunters().some(h=>h.id==='a'),'same id new session');
    assert(restored.client.sendAppearance(profile));assert(restored.client.sendPresentation(frame));
    assert(restored.client.sendBiomask(snapshot()));await until(()=>B.client.presentation('a')?.biomask,'new session baseline');
    const seq=B.client.presentation('a').biomask.seq;
    hub.inject(B.socket,captured);await wait(20);hub.advance(200);
    assert.equal(B.client.presentation('a').biomask.seq,seq);assert.equal(B.client.presentation('a').biomask.snapshot.item.mask.operation,null);
    hub.inject(B.socket,{...captured,payload:{...captured.payload,from:'unjoined'}});await wait(20);
    assert.equal(B.client.presentation('unjoined'),null);assert.equal(B.client.take().length,0,'physical replicas never enter gameplay command inbox');
  }finally{for(const c of clients)c.close();}
});
