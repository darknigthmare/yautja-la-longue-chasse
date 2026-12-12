import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesMapV1';
  export * from './app/game/isles/islesVocalOcclusionV281';
  export * from './app/game/isles/islesRemoteAudioV270';
  export * from './app/game/systems/yautjaVocalAudio';
  export * from './app/game/huntFacePerformance';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));stop();
const rules=m.ISLES_VOCAL_OCCLUSION_V281;
const point=(x,z,y=0)=>({x,y,z});
const mapFrom=(rows,legend={})=>m.parseIslesMapV1({id:'acoustic-room',name:'Native column room',seed:0,
  legend:{'.':{kind:'grass',height:0},'#':{kind:'wall',height:5},'c':{kind:'crate',height:1},
    'T':{kind:'tree',height:7,base:0},'b':{kind:'bush',height:0},...legend},rows,markers:{}},2);
const query=(map,from=point(1,3),to=point(9,3))=>m.sampleIslesVocalOcclusionV281(map,from,to);

test('native wall columns muffle the head-to-head path while a clear doorway and low crate do not',()=>{
  const wall=mapFrom(['..#..','..#..','..#..']);
  assert.deepEqual(query(wall),rules.solid);
  assert.ok(query(wall).gain>0,'a wall attenuates without killing the live voice');
  assert.deepEqual(query(mapFrom(['..#..','.....','..#..'])),rules.clear);
  assert.deepEqual(query(mapFrom(['.....','..c..','.....'])),rules.clear);
  assert.deepEqual(query(mapFrom(['.....','..b..','.....'])),rules.clear,'zero-height cover is not a wall at ear height');
});

test('head height, relief, a sloping path and movement over the wall use world metres',()=>{
  const map=mapFrom(['..#..','..#..','..#..']);
  assert.deepEqual(query(map,point(1,3,5),point(9,3,5)),rules.clear);
  assert.deepEqual(query(map,point(1,3,0),point(9,3,8)),rules.solid,'first part crossing the wall still lies below its top');
  assert.deepEqual(query(map,point(1,3,3),point(9,3,10)),rules.clear);
  const plateau=mapFrom(['.....','..p..','.....'],{p:{kind:'grass',height:4}});
  assert.deepEqual(query(plateau),rules.solid,'terrain occludes even when it is not tagged as a wall');
});

test('vegetation has a softer filter but ground under elevated vegetation stays solid',()=>{
  const trees=mapFrom(['.....','..T..','.....']);
  assert.deepEqual(query(trees),rules.foliage);
  const elevated=mapFrom(['.....','..T..','.....'],{T:{kind:'pine',height:8,base:4}});
  assert.deepEqual(query(elevated),rules.solid);
  assert.deepEqual(query(elevated,point(1,3,4),point(9,3,4)),rules.foliage);
  assert.ok(rules.foliage.gain>rules.solid.gain&&rules.foliage.lowpassHz>rules.solid.lowpassHz);
});

test('a short diagonal crossing is observed and exact corner contact alone adds no obstruction',()=>{
  const map=mapFrom(['.#.','...','...']);
  assert.deepEqual(query(map,point(1.99,1.98),point(2.02,2.01)),rules.solid,
    'crossing a tiny portion of the wall cannot fall between fixed raymarch samples');
  assert.deepEqual(query(map,point(1,1),point(5,5)),rules.clear,
    'a ray that only touches the wall corner has no positive material thickness');
  assert.deepEqual(query(map,point(2.02,2.01),point(1.99,1.98)),rules.solid,'reverse trace reaches the same column');
});

test('streamed terrain is read through the actual provider, once per crossed tile, with bounded work',()=>{
  let calls=0;
  const streamed={id:'streamed',name:'streamed',width:100,depth:4,tileMeters:2,kinds:[],heights:new Float32Array(),markers:{},
    sample(tx){calls++;return tx===2?{kind:'wall',height:5}:{kind:'grass',height:0};}};
  assert.deepEqual(query(streamed),rules.solid);assert.equal(calls,3);
  calls=0;streamed.sample=()=>{calls++;return{kind:'grass',height:0};};
  assert.deepEqual(query(streamed),rules.clear);assert.equal(calls,5);
  calls=0;streamed.tileMeters=.00001;streamed.width=1e9;streamed.depth=1e9;
  assert.deepEqual(query(streamed),rules.solid);assert.ok(calls>0&&calls<=rules.maximumColumns,'zero-length boundary contacts may use no tile read');
});

test('invalid geometry stays finite and coincident or vertical positions terminate',()=>{
  const map=mapFrom(['...','...','...']);
  assert.deepEqual(query(map,point(1,1),point(1,1)),rules.clear);
  assert.deepEqual(query(map,point(1,1),point(1,1,6)),rules.clear);
  assert.deepEqual(query({...map,tileMeters:0}),rules.solid);
  assert.deepEqual(query(map,point(NaN,1),point(2,1)),rules.solid);
});

// Real remote dispatcher, vocal channel, source ownership and face mixer.
// Only the browser hardware nodes are recorded, not their game policies.
function hardware(clock){
  const nodes=[],sources=[];
  const param=value=>({value,setValueAtTime(value){this.value=value;},linearRampToValueAtTime(value){this.value=value;},
    exponentialRampToValueAtTime(value){assert.ok(value>0);this.value=value;},cancelScheduledValues(){}});
  const node=kind=>{const n={kind,connections:[],disconnects:0,connect(to){this.connections.push(to);return to;},disconnect(){this.disconnects++;}};nodes.push(n);return n;};
  const source=kind=>{const n=Object.assign(node(kind),{starts:[],stops:[],onended:null,start(...a){this.starts.push(a);},stop(...a){this.stops.push(a);}});sources.push(n);return n;};
  const context={get currentTime(){return clock()/1000;},sampleRate:24000,state:'running',
    createGain:()=>Object.assign(node('gain'),{gain:param(1)}),
    createStereoPanner:()=>Object.assign(node('panner'),{pan:param(0)}),
    createBiquadFilter:()=>Object.assign(node('filter'),{frequency:param(350),Q:param(1)}),
    createOscillator:()=>Object.assign(source('oscillator'),{frequency:param(440)}),
    createBufferSource:()=>Object.assign(source('buffer'),{buffer:null,loop:false}),
    createBuffer:(_,length,rate)=>({duration:length/rate,getChannelData:()=>new Float32Array(length)})};
  const graph={context,effects:context.createGain()};
  return{context,nodes,sources,owner:{graph:()=>graph,sample:()=>null,unlock:async()=>{}},graph};
}
function session(map,options={}){
  let now=1000;const h=hardware(()=>now),channels=[];
  const audio=m.createIslesRemoteAudioV270({nowMs:()=>now,createChannel:()=>{const c=new m.YautjaVocalAudio(h.owner);channels.push(c);return c;},
    occlusion:(listener,source)=>query(map,listener,source),...options});
  const listener={...point(1,3),yaw:0},peer=(seq,event,x=9,z=3)=>({id:'remote',state:{...point(x,z),health:100},
    presentation:{session:'acoustic-peer-session',revision:1,profile:{},frame:{maskWorn:true},ageMs:0,fresh:true},
    vocal:{session:'acoustic-peer-session',revision:1,seq,receivedAt:now,voice:event}});
  const event=(seq=1)=>({seq,cue:'roar',duration:2.1,maskClosed:true,variant:1,startedAt:1.1});
  const update=(p,at,extra={})=>{now=at;audio.update({nowMs:now,listener,peers:[p],...extra});};
  update(peer(0,null),1000);
  return{h,audio,channels,peer,event,update,listener};
}
const filterOf=s=>s.channels[0].spatialOutput.lowpass;

test('a native remote voice starts muffled behind a wall and clears without replacing its source, receipt or facial clock',()=>{
  const map=mapFrom(['..#..','..#..','..#..']),s=session(map),source=s.peer(1,s.event());
  s.update(source,1100);const receipt=s.audio.receipt('remote'),sources=[...s.h.sources];
  assert.ok(receipt);assert.equal(filterOf(s).frequency.value,rules.solid.lowpassHz);
  const blocked=s.audio.stats().peers[0];assert.ok(blocked.gain>0);assert.equal(blocked.lowpassHz,1100);
  const owner={};m.attachHuntVocalReceipt(owner,receipt);m.sampleHuntFace(owner,{morph:'classic',now:1.1,reduceMotion:true});
  // The actual column is cleared, as with a doorway/current map update.
  map.heights[1*map.width+2]=0;
  s.update(source,1250);const open=s.audio.stats().peers[0];
  assert.strictEqual(s.audio.receipt('remote'),receipt);assert.ok(open.age>blocked.age);
  assert.equal(open.gain,blocked.gain/rules.solid.gain);assert.equal(open.lowpassHz,null);
  assert.equal(filterOf(s).frequency.value,s.h.context.sampleRate/2,'clear paths bypass the world filter at Nyquist');
  assert.equal(s.audio.stats().started,1);assert.deepEqual(s.h.sources,sources,'no oscillator or noise layer was restarted');
  const face=m.sampleHuntFace(owner,{morph:'classic',now:1.25,reduceMotion:true});assert.equal(face.cue,'roar');assert.ok(face.jawOpen>0);
  assert.ok(s.h.nodes.some(n=>n.kind==='filter'&&n.frequency.value===1050),'the authored closed-mask vocal filter remains independent');
  s.audio.dispose();assert.equal(receipt.time(),null);
});

test('a moving listener updates obstruction and stereo while another local vocal channel keeps its own mix',()=>{
  const s=session(mapFrom(['..#..','..#..','.....']));
  const local=new m.YautjaVocalAudio(s.h.owner),localReceipt=local.cue('growl');
  const source=s.peer(1,s.event());s.update(source,1100);const receipt=s.audio.receipt('remote'),start=s.audio.stats().peers[0];
  s.update(source,1200,{listener:{...point(9,3),yaw:Math.PI}});
  const clear=s.audio.stats().peers[0];assert.equal(clear.lowpassHz,null);assert.ok(clear.gain>start.gain);
  assert.strictEqual(s.audio.receipt('remote'),receipt);assert.ok(localReceipt.time()!==null);
  assert.equal(s.h.graph.effects.gain.value,1,'world obstruction does not modify the global effects volume');
  s.audio.dispose();assert.ok(localReceipt.time()!==null);local.dispose();
});

test('pause, death and range loss still stop the filtered native sources and never replay a consumed event',()=>{
  for(const reason of ['pause','death','range']){
    const s=session(mapFrom(['..#..','..#..','..#..'])),source=s.peer(1,s.event());
    s.update(source,1100);const receipt=s.audio.receipt('remote'),sources=[...s.h.sources];
    if(reason==='pause')s.update(source,1150,{paused:true});
    if(reason==='death')s.update({...source,state:{...source.state,health:0}},1150);
    if(reason==='range')s.update(s.peer(1,s.event(),1000),1150);
    assert.equal(s.audio.receipt('remote'),null,reason);assert.equal(receipt.time(),null,reason);
    assert.ok(sources.every(source=>source.stops.length>0&&source.disconnects===1),reason);
    s.update(source,1200);s.update(source,1250);assert.equal(s.audio.stats().started,1,reason+' cannot revive the old onset');
    s.audio.dispose();
  }
});

test('occlusion is queried only within vocal range and failures cannot crash or restart the playing voice',()=>{
  let calls=0,broken=false;
  const s=session(mapFrom(['.....','.....','.....']),{occlusion:()=>{calls++;if(broken)throw new Error('tile unavailable');return rules.clear;}});
  s.update(s.peer(1,s.event(),1000),1100);assert.equal(calls,0,'out-of-range voices do not traverse world tiles');
  s.update(s.peer(2,s.event(2)),1150);const receipt=s.audio.receipt('remote');assert.ok(receipt);
  broken=true;s.update(s.peer(2,s.event(2)),1200);assert.strictEqual(s.audio.receipt('remote'),receipt);
  assert.equal(s.audio.stats().peers[0].lowpassHz,1100);assert.ok(s.audio.stats().peers[0].gain>0);
  broken=false;s.update(s.peer(2,s.event(2)),1250);assert.equal(s.audio.stats().peers[0].lowpassHz,null);
  assert.equal(s.audio.stats().started,1);s.audio.dispose();
});
