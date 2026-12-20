import test from 'node:test';
import assert from 'node:assert/strict';
import { YautjaVocalAudio, yautjaVocalSynthesis, YAUTJA_VOCAL_RECORDING_SLOTS } from '../app/game/systems/yautjaVocalAudio.ts';
function audioGraph() {
  const nodes = [], sources = [], parameters = [];
  const parameter = (initial = 1) => {
    const calls = [];
    const value = {
      value: initial, calls,
      setValueAtTime(value, at) { calls.push({ type: 'set', value, at }); this.value = value; },
      linearRampToValueAtTime(value, at) { calls.push({ type: 'linear', value, at }); this.value = value; },
      exponentialRampToValueAtTime(value, at) {
        assert.ok(Number.isFinite(value) && value > 0, 'exponential target must be positive');
        calls.push({ type: 'exponential', value, at }); this.value = value;
      },
      cancelScheduledValues(at) { calls.push({ type: 'cancel', at }); },
    };
    parameters.push(value);
    return value;
  };
  const node = kind => {
    const result = {
      kind, connections: [], disconnected: false,
      connect(target) { this.connections.push(target); return target; },
      disconnect() { this.disconnected = true; },
    };
    nodes.push(result);
    return result;
  };
  const source = kind => {
    const result = Object.assign(node(kind), {
      starts: [], stops: [], onended: null,
      start(at = context.currentTime) { this.starts.push(at); },
      stop(at = context.currentTime) { this.stops.push(at); },
      end() { this.onended?.(); },
    });
    sources.push(result);
    return result;
  };
  const context = {
    currentTime: 10, sampleRate: 8_000, state: 'running',
    destination: node('destination'),
    createGain() { return Object.assign(node('gain'), { gain: parameter() }); },
    createBiquadFilter() { return Object.assign(node('filter'), { frequency: parameter(350), Q: parameter(1), type: 'lowpass' }); },
    createStereoPanner() { return Object.assign(node('panner'), { pan: parameter(0) }); },
    createOscillator() { return Object.assign(source('oscillator'), { frequency: parameter(440), type: 'sine' }); },
    createBufferSource() { return Object.assign(source('buffer-source'), { buffer: null, loop: false }); },
    createBuffer(channels, length, sampleRate) {
      const arrays = Array.from({ length: channels }, () => new Float32Array(length));
      return { length, sampleRate, numberOfChannels: channels, getChannelData(channel) { return arrays[channel]; } };
    },
    close() { this.state = 'closed'; return Promise.resolve(); },
    suspend() { this.state = 'suspended'; return Promise.resolve(); },
    resume() { this.state = 'running'; return Promise.resolve(); },
  };
  const effects = context.createGain();
  return { context, effects, nodes, sources, parameters };
}

function fixture(samples={}){const graph=audioGraph();let enabled=true,releases=0;const channel=new YautjaVocalAudio({graph:()=>enabled?graph:null,sample:id=>samples[id]??null,unlock:async()=>{},released:()=>releases++});return {...graph,channel,disable(){enabled=false;},get releases(){return releases;}};}
test('priority pre-emption invalidates only the interrupted receipt',()=>{
 const f=fixture(),growl=f.channel.cue('growl');assert.equal(growl.source,'synth');assert.equal(f.channel.cue('click'),null);assert.equal(growl.time(),0);
 const roar=f.channel.cue('roar');assert.equal(growl.time(),null);assert.ok(roar);const pain=f.channel.cue('pain');assert.equal(roar.time(),null);assert.ok(pain);assert.equal(f.channel.cue('pain'),null);
 f.context.currentTime+=.25;assert.ok(f.channel.cue('pain'));assert.equal(pain.time(),null);
});
test('stop and dispose cancel delayed click layers and receipt clocks',()=>{
 const f=fixture(),receipt=f.channel.cue('click');assert.ok(f.sources.some(source=>source.starts[0]>f.context.currentTime));f.channel.stop();assert.equal(receipt.time(),null);assert.ok(f.sources.every(source=>source.disconnected));
 assert.ok(f.channel.cue('roar'));f.channel.dispose();f.channel.dispose();assert.equal(f.releases,1);assert.equal(f.channel.cue('pain'),null);assert.ok(f.nodes.filter(n=>n.kind!=='destination'&&n!==f.effects).every(n=>n.disconnected));
});
test('unavailable graph never queues a one-shot or allocates a voice',()=>{
 const f=fixture();f.disable();assert.equal(f.channel.cue('roar'),null);assert.equal(f.sources.length,0);
});
test('only a real loaded take can replace synthesis and keeps its authored envelope',()=>{
 const buffer={duration:1.75},f=fixture({'yautja-growl-02':buffer});const receipt=f.channel.cue('growl',{maskClosed:true});
 assert.equal(receipt.source,'recording');assert.equal(receipt.duration,1.75);assert.equal(f.sources.length,1);assert.equal(f.sources[0].buffer,buffer);
 const filter=f.sources[0].connections[0],gain=filter.connections[0].gain;
 assert.equal(filter.frequency.value,12000,'the authored take stays open upstream of the live mask');
 assert.ok(gain.calls.some(call=>call.type==='set'&&call.value===1&&call.at>11.7),'the recording retains its complete envelope');
 const maskGain=filter.connections[0].connections[0].connections[0];
 assert.equal(maskGain.gain.value,.84);assert.equal(maskGain.connections[0].frequency.value,1050);
 assert.equal(Object.values(YAUTJA_VOCAL_RECORDING_SLOTS).flat().length,15);
});
test('closed masks soften synthesis without muting Feral or altering cue duration',()=>{
 const open=yautjaVocalSynthesis('roar',false,0),closed=yautjaVocalSynthesis('roar',true,0);
 assert.equal(open.tones[0].duration,closed.tones[0].duration);assert.ok(closed.tones[0].gain<open.tones[0].gain);assert.ok(closed.tones[0].filterFrequency<open.tones[0].filterFrequency);
});

test('numbered vocal takes precede the common cue and synthesis stays available', () => {
  for (const [cue, takes] of Object.entries(YAUTJA_VOCAL_RECORDING_SLOTS)) {
    const base = {duration:1.55}, take = {duration:1.75};
    const id = 'yautja-' + cue;
    const common = fixture({[id]:base});
    assert.equal(common.channel.cue(cue,{variant:2}).source, 'recording');
    assert.equal(common.sources[0].buffer, base);
    const preferred = fixture({[id]:base, [takes[1]]:take});
    assert.equal(preferred.channel.cue(cue,{variant:2}).duration, take.duration);
    assert.equal(preferred.sources[0].buffer, take);
    assert.equal(fixture({[id]:{duration:NaN}}).channel.cue(cue).source, 'synth');
  }
});
