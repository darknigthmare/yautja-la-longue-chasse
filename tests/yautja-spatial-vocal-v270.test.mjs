import test from 'node:test';
import assert from 'node:assert/strict';
import {GameSceneAudio} from '../app/game/systems/sceneAudio.ts';
import {YautjaVocalAudio} from '../app/game/systems/yautjaVocalAudio.ts';

// Scheduling/routing recorder; a separate browser proof checks real Web Audio samples.
function fixture(samples={}) {
  const nodes=[],sources=[];
  const parameter=value=>({value,calls:[],setValueAtTime(value,at){this.calls.push(['set',value,at]);this.value=value;},
    linearRampToValueAtTime(value,at){this.calls.push(['linear',value,at]);this.value=value;},
    exponentialRampToValueAtTime(value,at){assert.ok(value>0&&Number.isFinite(value));this.calls.push(['exponential',value,at]);this.value=value;},
    cancelScheduledValues(at){this.calls.push(['cancel',at]);}});
  const node=kind=>{const n={kind,connections:[],disconnects:0,connect(to){this.connections.push(to);return to;},disconnect(){this.disconnects++;}};nodes.push(n);return n;};
  const source=kind=>{const n=Object.assign(node(kind),{starts:[],stops:[],onended:null,start(...args){this.starts.push(args);},stop(at){this.stops.push(at);},end(){this.onended?.();}});sources.push(n);return n;};
  const context={currentTime:10,sampleRate:8000,state:'running',
    createGain:()=>Object.assign(node('gain'),{gain:parameter(1)}),
    createStereoPanner:()=>Object.assign(node('panner'),{pan:parameter(0)}),
    createBiquadFilter:()=>Object.assign(node('filter'),{frequency:parameter(350),Q:parameter(1)}),
    createOscillator:()=>Object.assign(source('oscillator'),{frequency:parameter(440)}),
    createBufferSource:()=>Object.assign(source('buffer'),{buffer:null,loop:false}),
    createBuffer:(channels,length,sampleRate)=>({duration:length/sampleRate,getChannelData:()=>new Float32Array(length)}),
  };
  const effects=context.createGain(),graph={context,effects};let enabled=true;
  const owner={graph:()=>enabled?graph:null,sample:id=>samples[id]??null,unlock:async()=>{}};
  const voice=new YautjaVocalAudio(owner);
  return {context,effects,graph,owner,voice,nodes,sources,enable(value){enabled=value;}};
}
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} ≈ ${expected}`);

test('spatial voices own one output bus; moving one does not change the local or another actor',()=>{
  const f=fixture(),local=new YautjaVocalAudio(f.owner),other=new YautjaVocalAudio(f.owner);
  const localReceipt=local.cue('growl');const localNodes=[...f.nodes];
  const remoteReceipt=f.voice.cue('roar',{gain:.4,pan:-.7});
  const remoteSources=f.sources.filter(n=>!localNodes.includes(n));
  const remoteOutput=remoteSources[0].connections[0].connections[0].connections[0];
  assert.equal(remoteOutput.kind,'gain');assert.equal(remoteOutput.gain.value,.4);
  assert.equal(remoteOutput.connections[0].pan.value,-.7);assert.equal(remoteOutput.connections[0].connections[0],f.effects);
  for(const s of remoteSources)assert.equal(s.connections[0].connections[0].connections[0],remoteOutput);
  const otherReceipt=other.cue('click',{gain:.2,pan:.8});
  f.voice.setSpatial(.1,.6);assert.deepEqual(remoteOutput.gain.calls.at(-1),['linear',.1,10.03]);
  assert.deepEqual(remoteOutput.connections[0].pan.calls.at(-1),['linear',.6,10.03]);
  assert.equal(f.effects.gain.value,1);assert.equal(localReceipt.time(),0);assert.equal(otherReceipt.time(),0);
  f.voice.stop();assert.equal(remoteReceipt.time(),null);assert.equal(localReceipt.time(),0);assert.equal(otherReceipt.time(),0);
  assert.equal(remoteOutput.disconnects,1);assert.equal(remoteOutput.connections[0].disconnects,1);
  local.dispose();other.dispose();f.voice.dispose();
  assert.ok(f.nodes.filter(n=>n!==f.effects).every(n=>n.disconnects===1));
});

test('elapsed click layers are skipped and noise resumes at its original sample offset',()=>{
  const f=fixture(),receipt=f.voice.cue('click',{offsetSeconds:.25,gain:.5,pan:0});
  assert.ok(receipt);assert.equal(f.sources.length,5,'expired first click and expired second noise are absent');
  near(receipt.time(),.25);near(receipt.startedAt,9.75);
  const tones=f.sources.filter(n=>n.kind==='oscillator'),noise=f.sources.filter(n=>n.kind==='buffer');
  near(tones[0].starts[0][0],10);near(tones[1].starts[0][0],10.12);near(tones[2].starts[0][0],10.42);
  assert.equal(noise.length,2);
  // A growl uses an already-started noise layer, exercising AudioBufferSource.start(when, offset).
  const growl=f.voice.cue('growl',{offsetSeconds:.2});assert.ok(growl);
  const newNoise=f.sources.filter(n=>n.kind==='buffer').slice(noise.length);
  near(newNoise[0].starts[0][1],.2);
  assert.ok(f.sources.every(s=>s.stops[0]>=s.starts[0][0]),'initial scheduling ends after the layer starts; preemption may cancel a future layer immediately');
  f.voice.dispose();
});

test('recorded take uses offset and full-duration receipt; no expired receipt can resurrect',()=>{
  const f=fixture({'yautja-growl-03':{duration:1.75}}),r=f.voice.cue('growl',{offsetSeconds:.19,variant:1,gain:.8,pan:.2});
  assert.equal(r.source,'recording');assert.equal(r.variant,2);assert.equal(r.duration,1.75);
  assert.deepEqual(f.sources[0].starts,[[10,.19]]);near(f.sources[0].stops[0],11.585);
  near(r.time(),.19);f.context.currentTime=11.55;near(r.time(),1.74);
  f.context.currentTime=11.56;assert.equal(r.time(),null);
  f.context.currentTime=10.4;assert.equal(r.time(),null);
  f.sources[0].end();assert.ok(f.nodes.filter(n=>n!==f.effects).every(n=>n.disconnects===1));f.voice.dispose();
});

test('natural synthesis expiry, reversed clocks and lost graph invalidate receipts permanently',()=>{
  for(const mode of ['duration','backward','nonfinite','paused','new-context']){
    const f=fixture(),r=f.voice.cue('pain');f.context.currentTime=10.2;near(r.time(),.2);
    if(mode==='duration')f.context.currentTime=10.75;
    if(mode==='backward')f.context.currentTime=10.1;
    if(mode==='nonfinite')f.context.currentTime=NaN;
    if(mode==='paused')f.enable(false);
    if(mode==='new-context')f.graph.context={...f.context};
    assert.equal(r.time(),null,mode);f.enable(true);f.graph.context=f.context;f.context.currentTime=10.3;
    assert.equal(r.time(),null,mode+' cannot restart');f.voice.dispose();
  }
});

test('invalid or fully elapsed playback allocates nothing and does not preempt a live voice',()=>{
  const f=fixture({'yautja-pain-01':{duration:.5}}),r=f.voice.cue('growl');
  const count=f.nodes.length;
  for(const offsetSeconds of [-1,NaN,Infinity,.5,20])assert.equal(f.voice.cue('pain',{offsetSeconds,gain:.4,pan:.5}),null);
  assert.equal(f.nodes.length,count);assert.equal(r.time(),0);f.voice.dispose();
  const base=new GameSceneAudio(f.owner);base.setSpatial(.4,.8);const before=f.nodes.length;
  for(const [id,offsetSeconds] of [['missing',0],['yautja-pain-01',.5],['yautja-pain-01',NaN]])
    assert.equal(base.playRecorded(id,{gain:1,pan:0,lowpassHz:9000,offsetSeconds}),false);
  assert.equal(f.nodes.length,before,'rejected recordings allocate no spatial bus');
  assert.equal(base.play({tones:[{frequency:100,duration:.4}]},{offsetSeconds:5}),false);
  assert.ok(f.nodes.slice(before).every(n=>n.disconnects===1));base.dispose();
});

test('all delayed layers retain the shared spatial output until the last ending',()=>{
  const f=fixture();f.voice.cue('click',{gain:.3,pan:-1});
  const bus=f.sources[0].connections[0].connections[0].connections[0];
  for(const source of f.sources.slice(0,-1)){source.end();assert.equal(bus.disconnects,0);}
  f.sources.at(-1).end();assert.equal(bus.disconnects,1);assert.equal(bus.connections[0].disconnects,1);
  f.voice.dispose();assert.equal(bus.disconnects,1);
});

test('unsupported stereo panning still applies bounded gain and releases on stop',()=>{
  const f=fixture();delete f.context.createStereoPanner;
  assert.ok(f.voice.cue('roar',{gain:20,pan:NaN}));
  const bus=f.sources[0].connections[0].connections[0].connections[0];
  assert.equal(bus.gain.value,1);assert.equal(bus.connections[0],f.effects);
  f.voice.setSpatial(NaN,Infinity);assert.equal(bus.gain.value,0);f.voice.stop();assert.equal(bus.disconnects,1);
});
