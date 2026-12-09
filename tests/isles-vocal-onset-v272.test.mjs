import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:'export * from "./app/game/isles/islesVocalOnsetV272"; export * from "./app/game/isles/islesRealtimeV1"; export * from "./app/game/isles/islesHunterPresentationV269";',resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const M=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
function hub(){const sockets=[],presence=new Map();const deliver=(socket,frame)=>socket.onmessage?.({data:JSON.stringify(frame)});
  return{sockets,open(){const s={readyState:1,topic:null,key:null,sent:[],onopen:null,onmessage:null,onclose:null,onerror:null,
    send(raw){const f=JSON.parse(raw);this.sent.push(f);if(f.event==='phx_join'){this.topic=f.topic;this.key=f.payload.config.presence.key;deliver(this,{topic:f.topic,event:'phx_reply',ref:f.ref,payload:{status:'ok'}});}
      else if(f.event==='presence'){presence.set(this.key,{metas:[f.payload.payload]});deliver(this,{topic:this.topic,event:'presence_state',payload:Object.fromEntries(presence)});for(const other of sockets)if(other!==this&&other.topic===this.topic&&other.readyState===1)deliver(other,{topic:this.topic,event:'presence_diff',payload:{joins:{[this.key]:presence.get(this.key)},leaves:{}}});}
      else if(f.event==='broadcast')for(const other of sockets)if(other!==this&&other.topic===this.topic&&other.readyState===1)deliver(other,{topic:this.topic,event:'broadcast',payload:f.payload});},
    close(){this.readyState=3;presence.delete(this.key);this.onclose?.();}};sockets.push(s);queueMicrotask(()=>s.onopen?.());return s;}};}
const profile=M.buildIslesHunterAppearanceV269({appearance:{presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',skinId:'ochre-mottle',biomaskId:'jungle',dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',armorTintId:'bronze',trophyAdornmentId:'skull-spine',laserColorId:'crimson'},loadout:{armorId:'hunter',weaponIds:['wristblades','plasma-caster'],gearIds:['audio-decoy','motion-sensor']},gauntletVariantId:'jungle-hunter'});assert.ok(profile);
const frame={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:true,weaponSlot:0,aiming:false,aimAngle:0,bladeExtension:0,cloakProfile:'classic-1987',cloakAmount:0};
const event={action:'start',cue:'growl',variant:0,duration:1.6,maskClosed:true};
async function setup(){const clocks={a:10000,b:2000},h=hub(),clients=[];
  const make=id=>{const c=M.createIslesRealtimeClientV1({projectUrl:'https://example.supabase.co',publishableKey:'test',code:'K7M2QX',id,name:id,clock:()=>clocks[id],open:()=>h.open(),setInterval:()=>0,clearInterval:()=>{}});clients.push(c);return c;};
  const a=make('a'),b=make('b');await new Promise(resolve=>setTimeout(resolve,0));assert.ok(a.sendAppearance(profile));assert.ok(a.sendPresentation(frame));
  return{a,b,h,clocks,advance(ms){clocks.a+=ms;clocks.b+=ms;},close(){for(const c of clients)c.close();}};
}
const broadcasts=s=>s.sent.filter(f=>f.event==='broadcast'&&['presentation','vocal'].includes(f.payload?.event));

test('a fresh public onset after stalled pose publication reaches the real receiver with its current pose first',async()=>{
  const s=await setup();try{
    s.advance(900);assert.equal(s.b.presentation('a').fresh,false);
    const before=broadcasts(s.h.sockets[0]).length;
    assert.equal(M.publishIslesVocalOnsetV272(s.a,()=>({...frame,pose:'run',speed:4}),event),true);
    const sent=broadcasts(s.h.sockets[0]).slice(before);assert.deepEqual(sent.map(f=>f.payload.event),['presentation','vocal']);
    assert.equal(s.b.presentation('a').frame.pose,'run');assert.equal(s.b.presentation('a').ageMs,0);
    const voice=s.b.vocal('a').voice;assert.ok(voice);assert.equal(voice.startedAt,2.9);assert.equal(voice.cue,'growl');
  }finally{s.close();}
});

test('a recent pose rejected by the unchanged 75ms send cadence does not suppress the new voice',async()=>{
  const s=await setup();try{
    s.advance(10);const before=broadcasts(s.h.sockets[0]).length;
    assert.equal(M.publishIslesVocalOnsetV272(s.a,()=>frame,event),true);
    assert.deepEqual(broadcasts(s.h.sockets[0]).slice(before).map(f=>f.payload.event),['vocal']);
    assert.equal(s.b.presentation('a').ageMs,10);assert.ok(s.b.vocal('a').voice);
  }finally{s.close();}
});

test('a stop remains immediate with an old pose and cannot invoke a frame sampler',async()=>{
  const s=await setup();try{
    s.advance(10);assert.ok(M.publishIslesVocalOnsetV272(s.a,()=>frame,event));s.advance(900);
    const before=broadcasts(s.h.sockets[0]).length;
    assert.equal(M.publishIslesVocalOnsetV272(s.a,()=>{throw Error('stop must not sample a new pose');},{action:'stop'}),true);
    assert.deepEqual(broadcasts(s.h.sockets[0]).slice(before).map(f=>f.payload.event),['vocal']);
    assert.equal(s.b.vocal('a').voice,null);
  }finally{s.close();}
});

test('a stopped or absent transport owns no deferred onset and cannot replay it after reopening',async()=>{
  assert.equal(M.publishIslesVocalOnsetV272(null,()=>{throw Error('no client');},event),false);
  const s=await setup();try{
    const socket=s.h.sockets[0],before=socket.sent.length;socket.readyState=3;s.advance(900);
    assert.equal(M.publishIslesVocalOnsetV272(s.a,()=>frame,event),false);assert.equal(socket.sent.length,before);
    socket.readyState=1;assert.ok(s.a.sendPresentation(frame));assert.equal(s.b.vocal('a').voice,null);
    s.advance(10);assert.ok(M.publishIslesVocalOnsetV272(s.a,()=>frame,event));assert.equal(s.b.vocal('a').voice.seq,1);
  }finally{s.close();}
});
