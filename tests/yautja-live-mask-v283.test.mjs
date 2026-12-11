import assert from 'node:assert/strict';
import test from 'node:test';
import { YautjaVocalAudio } from '../app/game/systems/yautjaVocalAudio.ts';
import { attachHuntVocalReceipt, sampleHuntFace } from '../app/game/huntFacePerformance.ts';
import { build, stop } from 'esbuild';

const bundle = await build({ stdin: { contents: `export * from './app/game/isles/islesRemoteAudioV270';`,
  resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
const { createIslesRemoteAudioV270 } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
stop();

/** Record the native audio graph, source scheduling and parameter automation.
 * No sound policy, receipt clock or facial animation is replaced. */
function fixture(samples = {}) {
  const nodes = [], sources = [];
  const parameter = value => ({ value, calls: [],
    setValueAtTime(value, at) { this.calls.push(['set', value, at]); this.value = value; },
    linearRampToValueAtTime(value, at) { this.calls.push(['linear', value, at]); this.value = value; },
    exponentialRampToValueAtTime(value, at) { assert.ok(value > 0); this.calls.push(['exponential', value, at]); this.value = value; },
    cancelScheduledValues(at) { this.calls.push(['cancel', at]); },
  });
  const node = kind => { const result = { kind, connections: [], disconnects: 0,
    connect(to) { this.connections.push(to); return to; },
    disconnect() { this.disconnects++; this.connections.length = 0; },
  }; nodes.push(result); return result; };
  const source = kind => { const result = Object.assign(node(kind), { starts: [], stops: [], onended: null,
    start(...args) { this.starts.push(args); }, stop(...args) { this.stops.push(args); }, end() { this.onended?.(); },
  }); sources.push(result); return result; };
  const context = { currentTime: 10, sampleRate: 48_000,
    createGain: () => Object.assign(node('gain'), { gain: parameter(1) }),
    createStereoPanner: () => Object.assign(node('pan'), { pan: parameter(0) }),
    createBiquadFilter: () => Object.assign(node('filter'), { frequency: parameter(350), Q: parameter(1) }),
    createOscillator: () => Object.assign(source('oscillator'), { frequency: parameter(440) }),
    createBufferSource: () => Object.assign(source('buffer'), { buffer: null, loop: false }),
    createBuffer: (_, length, rate) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) }),
  };
  const effects = context.createGain(), graph = { context, effects }; let enabled = true, releases = 0;
  const owner = { graph: () => enabled ? graph : null, sample: id => samples[id] ?? null,
    unlock: async () => {}, released: () => { releases++; } };
  const voice = new YautjaVocalAudio(owner);
  return { nodes, sources, context, effects, owner, voice, enable(value) { enabled = value; }, get releases() { return releases; } };
}
const pathToOutput = (source, output) => {
  const path = []; let node = source;
  while (node && node !== output) {
    assert.ok(!path.includes(node), 'audio graph is acyclic'); path.push(node);
    assert.equal(node.connections.length, 1, 'a voice has one exclusively owned output path');
    node = node.connections[0];
  }
  assert.equal(node, output); return path;
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≈ ${b}`);

test('removing and replacing an opaque mask changes the same recorded voice without restarting its audio or face clock', () => {
  const buffer = { duration: 2.4 }, f = fixture({ 'yautja-roar-01': buffer });
  const receipt = f.voice.cue('roar', { maskClosed: true, variant: 0 });
  const source = f.sources[0], starts = structuredClone(source.starts), stops = structuredClone(source.stops);
  assert.equal(source.buffer, buffer); assert.equal(receipt.source, 'recording');
  const before = pathToOutput(source, f.effects);
  assert.ok(before.some(n => n.kind === 'filter' && n.frequency.value === 1050));
  const face = {}; attachHuntVocalReceipt(face, receipt); sampleHuntFace(face, { morph: 'classic', now: 1 });
  f.context.currentTime = 10.3;
  f.voice.setMaskClosed?.(false);
  assert.ok(pathToOutput(source, f.effects).filter(n => n.kind === 'filter').every(n => n.frequency.value > 1050),
    'taking off the mask must open its filter during the already playing take');
  near(receipt.time(), .3);
  f.context.currentTime = 10.5; f.voice.setMaskClosed?.(true);
  assert.ok(pathToOutput(source, f.effects).some(n => n.kind === 'filter' && n.frequency.value === 1050));
  assert.ok(sampleHuntFace(face, { morph: 'classic', now: 1.5 }).jawOpen > .5);
  near(receipt.time(), .5); assert.equal(receipt.duration, 2.4);
  assert.deepEqual(f.sources, [source]); assert.deepEqual(source.starts, starts); assert.deepEqual(source.stops, stops);
  assert.equal(source.buffer, buffer, 'the authored recording is never replaced'); f.voice.dispose();
});

test('putting on a mask during an unmasked synthesis adds one shared filter while preserving every delayed layer', () => {
  const f = fixture(), receipt = f.voice.cue('click', { variant: 0 });
  const sources = [...f.sources], schedules = sources.map(s => ({ starts: structuredClone(s.starts), stops: structuredClone(s.stops) }));
  f.context.currentTime = 10.05; f.voice.setMaskClosed?.(true);
  const paths = sources.map(s => pathToOutput(s, f.effects));
  const mask = paths[0].filter(n => n.kind === 'filter' && n.frequency.value === 1050).at(-1);
  assert.ok(mask, 'the existing click must gain a live mask filter');
  for (const path of paths) assert.ok(path.includes(mask), 'all delayed and currently audible layers share the one mask');
  assert.ok(mask.frequency.calls.some(call => call[0] === 'linear' && call[1] === 1050 && call[2] === 10.08));
  f.context.currentTime = 10.2; f.voice.setMaskClosed?.(false);
  assert.equal(mask.frequency.value, f.context.sampleRate / 2);
  assert.deepEqual(f.sources, sources); near(receipt.time(), .2);
  sources.forEach((s, i) => { assert.deepEqual(s.starts, schedules[i].starts); assert.deepEqual(s.stops, schedules[i].stops); });
  f.voice.dispose(); assert.equal(receipt.time(), null);
});

test('mask filtering, wall obstruction and spatial gain remain independent for the same live voice', () => {
  const f = fixture({ 'yautja-growl-01': { duration: 2 } });
  const receipt = f.voice.cue('growl', { maskClosed: true, variant: 0, gain: .4, pan: -.6, lowpassHz: 1100 });
  const source = f.sources[0], path = pathToOutput(source, f.effects);
  const wall = path.find(n => n.kind === 'filter' && n.frequency.value === 1100);
  const spatialGain = path.find(n => n.kind === 'gain' && n.gain.value === .4);
  const pan = path.find(n => n.kind === 'pan' && n.pan.value === -.6);
  f.context.currentTime = 10.2; f.voice.setMaskClosed?.(false);
  const mask = pathToOutput(source, f.effects).filter(n => n.kind === 'filter' && n !== wall && n.frequency.value === f.context.sampleRate / 2).at(-1);
  assert.ok(mask, 'unmasking has its own bypass and cannot remove the world wall');
  assert.equal(wall.frequency.value, 1100); assert.equal(spatialGain.gain.value, .4); assert.equal(pan.pan.value, -.6);
  f.voice.setMaskClosed?.(true); f.voice.setSpatial(.25, .3, null);
  assert.equal(mask.frequency.value, 1050); assert.equal(wall.frequency.value, f.context.sampleRate / 2);
  assert.equal(spatialGain.gain.value, .25); assert.equal(pan.pan.value, .3); near(receipt.time(), .2);
  assert.equal(f.effects.gain.value, 1); assert.equal(f.sources.length, 1); f.voice.dispose();
});

test('a live mask update never changes another hunter, the global mix, or a refused higher-priority voice', () => {
  const f = fixture(), other = new YautjaVocalAudio(f.owner);
  const own = f.voice.cue('roar', { maskClosed: false }), distant = other.cue('growl', { gain: .3, pan: .7 });
  const otherSource = f.sources.at(-1), otherPath = pathToOutput(otherSource, f.effects);
  const unchanged = otherPath.filter(n => n.kind === 'filter' || n.kind === 'gain' || n.kind === 'pan')
    .map(n => [n, n.frequency?.value, n.gain?.value, n.pan?.value]);
  f.context.currentTime = 10.2; f.voice.setMaskClosed?.(true);
  assert.equal(f.voice.cue('click', { maskClosed: false }), null, 'the refusal must not undo the current mask state');
  assert.ok(pathToOutput(f.sources[0], f.effects).some(n => n.kind === 'filter' && n.frequency.value === 1050));
  for (const [node, frequency, gain, pan] of unchanged) {
    assert.equal(node.frequency?.value, frequency); assert.equal(node.gain?.value, gain); assert.equal(node.pan?.value, pan);
  }
  near(own.time(), .2); near(distant.time(), .2); assert.equal(f.effects.gain.value, 1);
  other.dispose(); f.voice.dispose();
});

test('silent mask changes allocate no sources and cannot revive stopped, paused or disposed audio', () => {
  const f = fixture(); f.voice.setMaskClosed?.(true); f.voice.setMaskClosed?.(false);
  assert.equal(f.nodes.length, 1); assert.equal(f.sources.length, 0);
  const receipt = f.voice.cue('roar', { maskClosed: true }); f.voice.stop();
  const count = f.nodes.length; f.voice.setMaskClosed?.(false); f.voice.setMaskClosed?.(true);
  assert.equal(f.nodes.length, count); assert.equal(receipt.time(), null);
  const resumed = f.voice.cue('growl', { maskClosed: false }); f.enable(false); f.voice.setMaskClosed?.(true);
  assert.equal(resumed.time(), null); f.enable(true); f.voice.setMaskClosed?.(false);
  assert.equal(resumed.time(), null, 'unlock cannot revive an old receipt');
  f.voice.dispose(); const disposedCount = f.nodes.length; f.voice.setMaskClosed?.(true); f.voice.dispose();
  assert.equal(f.nodes.length, disposedCount); assert.equal(f.releases, 1);
  assert.ok(f.nodes.filter(n => n !== f.effects).every(n => n.disconnects >= 1));
});

test('the last scheduled layer releases the shared mask output and an ended receipt stays consumed', () => {
  const f = fixture(), receipt = f.voice.cue('click', { maskClosed: true });
  const mask = pathToOutput(f.sources[0], f.effects).filter(n => n.kind === 'filter' && n.frequency.value === 1050).at(-1);
  for (const source of f.sources.slice(0, -1)) source.end();
  assert.equal(mask.disconnects, 0, 'later clicks still own the same mask output');
  f.sources.at(-1).end(); assert.equal(mask.disconnects, 1); assert.equal(receipt.time(), null);
  const count = f.nodes.length; f.voice.setMaskClosed?.(false); assert.equal(f.nodes.length, count);
  f.voice.dispose(); assert.equal(mask.disconnects, 1);
});

function remoteSession({ mask = 'jungle', worn = true, onsetClosed = true } = {}) {
  const f = fixture({ 'yautja-roar-01': { duration: 2.4 } });
  const session = 'live-mask-observer', appearance = { bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: mask };
  const audio = createIslesRemoteAudioV270({ nowMs: () => f.context.currentTime * 1000, createChannel: () => f.voice });
  const peer = { id: 'peer', state: { x: 1, y: 0, z: 0, health: 100 },
    presentation: { session, revision: 1, profile: { appearance }, frame: { maskWorn: worn }, ageMs: 0, fresh: true },
    vocal: { session, revision: 1, seq: 0, receivedAt: 10_000, voice: null } };
  const update = (now, maskWorn, extra = {}) => {
    f.context.currentTime = now; peer.presentation.frame.maskWorn = maskWorn;
    audio.update({ nowMs: now * 1000, listener: { x: 0, y: 0, z: 0, yaw: 0 }, peers: [peer], ...extra });
  };
  update(10, worn);
  peer.vocal.seq = 1; peer.vocal.voice = { seq: 1, cue: 'roar', variant: 0, duration: 2.4, maskClosed: onsetClosed, startedAt: 10.1 };
  update(10.1, worn);
  return { ...f, audio, peer, update };
}

test('a remote hunter can remove and put back the mask during the same received voice', () => {
  const s = remoteSession(), receipt = s.audio.receipt('peer'), source = s.sources[0];
  const mask = pathToOutput(source, s.effects).find(n => n.kind === 'filter' && n.frequency.value === 1050);
  assert.ok(receipt); assert.ok(mask);
  s.update(10.3, false); assert.equal(mask.frequency.value, s.context.sampleRate / 2);
  s.update(10.5, true); assert.equal(mask.frequency.value, 1050);
  assert.strictEqual(s.audio.receipt('peer'), receipt); near(receipt.time(), .4);
  assert.equal(s.audio.stats().started, 1); assert.equal(s.sources.length, 1);
  s.update(10.6, false, { paused: true }); assert.equal(receipt.time(), null);
  s.update(10.7, true); s.update(10.8, false); assert.equal(s.audio.stats().started, 1);
  assert.equal(s.audio.receipt('peer'), null); s.audio.dispose();
});

test('a remote voice started bare-faced follows the equipped full mask even though its onset bit was open', () => {
  const s = remoteSession({ worn: false, onsetClosed: false }), receipt = s.audio.receipt('peer'), source = s.sources[0];
  s.update(10.3, true);
  assert.ok(pathToOutput(source, s.effects).some(n => n.kind === 'filter' && n.frequency.value === 1050));
  assert.strictEqual(s.audio.receipt('peer'), receipt); assert.equal(s.audio.stats().started, 1);
  s.audio.dispose();
});

test('the Feral bone mask never acquires the closed-face filter when a remote hunter equips it', () => {
  const s = remoteSession({ mask: 'feral', worn: false, onsetClosed: false }), receipt = s.audio.receipt('peer'), source = s.sources[0];
  s.update(10.3, true);
  assert.ok(pathToOutput(source, s.effects).filter(n => n.kind === 'filter').every(n => n.frequency.value > 1050));
  assert.strictEqual(s.audio.receipt('peer'), receipt); assert.equal(s.sources.length, 1); s.audio.dispose();
});
