import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ReserveHuntDeploymentAudioV1, RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1,
  RESERVE_DEPLOYMENT_AUDIO_TIMING_V1, reserveHuntDeploymentSoundCuesV1, reserveHuntDeploymentWindV1,
} from '../app/game/systems/reserveHuntDeploymentAudioV1.ts';

/** Declared audio observations, not a played campaign or an acoustic model.
 * Unequal clocks and mixed transports detect hard-coded timing assumptions. */
const events = [
  { id: 'human', kind: 'prey', name: 'Prise humaine', sceneId: 'landing', transport: 'parachute', releaseTick: 18, openTick: 54, landTick: 168, readyTick: 186 },
  { id: 'alien', kind: 'prey', name: 'Prise extraterrestre', sceneId: 'landing', transport: 'pod', releaseTick: 36, openTick: 72, landTick: 168, readyTick: 186 },
  { id: 'mount', kind: 'support', name: 'Monture', sceneId: 'landing', transport: 'heavy', releaseTick: 80, openTick: 116, landTick: 248, readyTick: 266 },
  { id: 'cargo', kind: 'cargo', name: 'Paquetage', sceneId: 'landing', transport: 'parachute', releaseTick: 210, openTick: 246, landTick: 360, readyTick: 378 },
  { id: 'player', kind: 'player', name: 'Chasseur', sceneId: 'landing', transport: 'parachute', releaseTick: 270, openTick: 312, landTick: 420, readyTick: 456 },
].map(event => ({ x: 100, y: 200, ...event }));

function frame(tick, overrides = {}) {
  const roster = overrides.events ?? events;
  const readyTick = roster.find(event => event.kind === 'player')?.readyTick ?? 456;
  const observed = roster.map(event => ({ ...event,
    height: tick < event.landTick ? 100 : 0,
    progress: tick < event.releaseTick ? 0 : tick >= event.landTick ? 1 : .5,
    phase: tick < event.releaseTick ? 'waiting' : tick < event.openTick ? 'freefall'
      : tick < event.landTick ? 'braking' : tick < event.readyTick ? 'landed' : 'ready',
    canopyOpen: event.transport === 'parachute' && tick >= event.openTick && tick < event.landTick + 18,
  }));
  return { runId: overrides.runId ?? 'reserve:audio:one', tick, readout: {
    enabled: true, active: tick < readyTick, stage: tick < readyTick ? 'hunter' : 'complete', label: '',
    readyTick, focusSceneId: 'landing', focusActorIds: roster.map(event => event.id), events: observed,
    ...overrides.readout,
  } };
}

function harness(initial = frame(0)) {
  const calls = [], live = new Map(), disposed = new Set();
  let observed = initial, available = true;
  const soundId = sound => Object.keys(RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1).find(id => RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1[id] === sound);
  const port = name => ({
    play(sound, playback) {
      assert(!disposed.has(name));
      calls.push({ method: 'play', port: name, tick: observed.tick, soundId: soundId(sound), offset: playback?.offsetSeconds, accepted: available });
      if (available) live.set(name, { sound, playback });
      return available;
    },
    loop(key, sound) {
      assert(!disposed.has(name));
      calls.push({ method: 'loop', port: name, tick: observed.tick, key, soundId: soundId(sound) });
      if (available) live.set(name, { key, sound });
    },
    unlock() { assert(!disposed.has(name)); calls.push({ method: 'unlock', port: name }); },
    stop() { assert(!disposed.has(name)); calls.push({ method: 'stop', port: name }); live.delete(name); },
    dispose() { assert(!disposed.has(name)); calls.push({ method: 'dispose', port: name }); live.delete(name); disposed.add(name); },
  });
  const audio = new ReserveHuntDeploymentAudioV1({ wind: port('wind'), cues: [port('one'), port('two')] }, initial);
  return { audio, calls, live, disposed,
    sync(next, options = {}) { observed = next; audio.sync(next, { enabled: true, paused: false, ...options }); },
    setAvailable(value) { available = value; },
    get played() { return calls.filter(call => call.method === 'play'); },
  };
}

test('cues use the supplied actor clocks and transport, with one readiness contact for the hunter', () => {
  const observed = frame(0), before = JSON.stringify(observed);
  const cues = reserveHuntDeploymentSoundCuesV1(observed.readout);
  assert.equal(cues.length, 16);
  assert.equal(new Set(cues.map(cue => cue.id)).size, cues.length);
  for (const actor of events) {
    const own = cues.filter(cue => cue.actorId === actor.id);
    assert.deepEqual(own.map(cue => cue.atTick), [actor.releaseTick, actor.openTick, actor.landTick,
      ...(actor.kind === 'player' ? [actor.readyTick] : [])]);
    assert.equal(own[1].soundId, { parachute: 'canopy', pod: 'podBrake', heavy: 'heavyBrake' }[actor.transport]);
  }
  assert.equal(cues.find(cue => cue.actorId === 'cargo' && cue.kind === 'land').soundId, 'cargoLand');
  assert.equal(cues.find(cue => cue.actorId === 'mount' && cue.kind === 'land').soundId, 'heavyLand');
  assert.deepEqual(cues.filter(cue => cue.kind === 'ready').map(cue => cue.actorId), ['player']);
  assert.equal(JSON.stringify(observed), before, 'audio readout cannot move a body or change a manifest');
  assert.deepEqual(reserveHuntDeploymentSoundCuesV1({ ...observed.readout, enabled: false }), []);
});

test('the continuous clock plays every observed contact once, including natural handoff', () => {
  const f = harness();
  for (let tick = 0; tick <= 460; tick++) { f.sync(frame(tick)); f.sync(frame(tick)); }
  const expected = reserveHuntDeploymentSoundCuesV1(frame(0).readout).map(cue => `${cue.atTick}:${cue.soundId}`).sort();
  assert.deepEqual(f.played.map(cue => `${cue.tick}:${cue.soundId}`).sort(), expected);
  assert(f.played.every(cue => cue.offset === 0));
  assert.equal(f.played.filter(cue => cue.soundId === 'ready').length, 1);
  assert(!f.live.has('wind'), 'the landing stops wind before the field takes over');
  assert([...f.live.values()].some(entry => entry.sound === RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1.ready), 'normal handoff keeps the brief readiness tail');
  f.audio.dispose(); assert.equal(f.live.size, 0);
});

test('release, canopy opening and ground impact do not fire before the physical boundary', () => {
  const roster = [events.at(-1)];
  const f = harness(frame(260, { events: roster }));
  for (const at of [270, 312, 420, 456]) {
    // Baseline close to each event without a synthetic seek crossing it.
    f.sync(frame(at - 1, { events: roster }));
    const count = f.played.length;
    f.sync(frame(at, { events: roster }));
    assert.equal(f.played.length, count + 1);
    assert.equal(f.played.at(-1).tick, at);
  }
  assert.deepEqual(f.played.map(cue => cue.soundId), ['release', 'canopy', 'land', 'ready']);
});

test('wind follows only the visible airborne transport and ends during head start', () => {
  const one = [events[0]];
  assert.equal(reserveHuntDeploymentWindV1(frame(17, { events: one }).readout), null);
  assert.equal(reserveHuntDeploymentWindV1(frame(18, { events: one }).readout), 'freefallWind');
  assert.equal(reserveHuntDeploymentWindV1(frame(54, { events: one }).readout), 'canopyWind');
  assert.equal(reserveHuntDeploymentWindV1(frame(168, { events: one }).readout), null);
  assert.equal(reserveHuntDeploymentWindV1(frame(72, { events: [events[1]] }).readout), 'brakingWind');
  assert.equal(reserveHuntDeploymentWindV1(frame(60, { readout: { focusSceneId: 'elsewhere' } }).readout), null);
  assert.equal(reserveHuntDeploymentWindV1(frame(60, { readout: { focusActorIds: [] } }).readout), null);
  assert.equal(reserveHuntDeploymentWindV1(frame(60, { readout: { active: false } }).readout), null);
});

test('pausing or muting stops every owned channel and consumes intervening observations', () => {
  for (const blocked of [{ paused: true }, { enabled: false }]) {
    const f = harness(frame(15));
    f.sync(frame(18)); assert(f.live.size > 0);
    f.sync(frame(36), blocked); assert.equal(f.live.size, 0);
    const before = f.played.length;
    f.sync(frame(37)); assert.equal(f.played.length, before, 'no replay of the release reached during silence');
    assert(f.live.has('wind'), 'current wind resumes independently of a consumed impulse');
    f.sync(frame(53)); f.sync(frame(54)); assert.equal(f.played.at(-1).soundId, 'canopy');
  }
});

test('immediate stop latches against queued unpaused renders until the resume gesture', () => {
  const f = harness(frame(16)); f.sync(frame(18));
  f.audio.stop(); assert.equal(f.live.size, 0);
  const before = f.played.length;
  f.sync(frame(36)); assert.equal(f.live.size, 0); assert.equal(f.played.length, before);
  f.audio.unlock(); f.sync(frame(37));
  assert(f.live.has('wind')); assert.equal(f.played.length, before);
  f.sync(frame(53)); f.sync(frame(54)); assert.equal(f.played.at(-1).soundId, 'canopy');
});

test('an explicit last-tick skip remains silent on retry and later ticks', () => {
  const f = harness(frame(455)); f.sync(frame(455)); f.audio.skip();
  for (const tick of [456, 456, 457, 460]) f.sync(frame(tick));
  f.audio.unlock(); f.sync(frame(461));
  assert.equal(f.played.length, 0); assert.equal(f.live.size, 0);
});

test('large seeks consume every old cue instead of squeezing a montage into one frame', () => {
  const f = harness(); f.sync(frame(419));
  assert.equal(f.played.length, 0);
  assert(f.live.has('wind'), 'only the current descent can be heard at a seek destination');
  f.sync(frame(420)); assert.deepEqual(f.played.map(cue => cue.soundId), ['land']);
  f.sync(frame(455)); f.sync(frame(456));
  assert.deepEqual(f.played.map(cue => cue.soundId), ['land', 'ready']);
});

test('reload starts at its saved high-water mark with no delayed release or landing', () => {
  for (const savedTick of [54, 168, 312, 420, 456]) {
    const f = harness(frame(savedTick));
    f.sync(frame(savedTick)); f.audio.unlock(); f.sync(frame(savedTick));
    assert.equal(f.played.length, 0, `no replay at saved tick ${savedTick}`);
    f.sync(frame(savedTick + 1)); assert.equal(f.played.length, 0);
  }
});

test('reverse observations cannot repeat a contact or restart stale wind after handoff', () => {
  const f = harness(frame(53)); f.sync(frame(54));
  f.sync(frame(50)); assert.equal(f.live.size, 0);
  f.sync(frame(54)); assert.equal(f.played.length, 1);
  f.sync(frame(455)); f.sync(frame(456));
  const before = f.played.length;
  f.sync(frame(311)); assert.equal(f.live.size, 0);
  f.sync(frame(312)); assert.equal(f.played.length, before);
});

test('a late render starts at elapsed audio offset and cannot repeat on the next render', () => {
  const f = harness(frame(50));
  f.sync(frame(57)); f.sync(frame(57)); f.sync(frame(58));
  assert.deepEqual(f.played.map(cue => [cue.soundId, cue.tick, cue.offset]), [['canopy', 57, 3 / 30]]);
  const stale = harness(frame(40)); stale.sync(frame(55));
  assert.equal(stale.played.filter(cue => cue.soundId === 'release').length, 0);
  assert.equal(RESERVE_DEPLOYMENT_AUDIO_TIMING_V1.maxLatenessTicks, 8);
});

test('an unavailable audio graph drops the impulse without retry after unlock', () => {
  const f = harness(frame(17)); f.setAvailable(false); f.sync(frame(18));
  assert.equal(f.played.length, 1); assert.equal(f.played[0].accepted, false);
  f.setAvailable(true); f.audio.unlock(); f.sync(frame(19));
  assert.equal(f.played.length, 1);
  assert(f.live.has('wind'));
});

test('off-camera sectors never announce contacts, including when the camera later arrives', () => {
  const f = harness(frame(17));
  f.sync(frame(18, { readout: { focusSceneId: 'other-sector' } }));
  assert.equal(f.played.length, 0); assert.equal(f.live.size, 0);
  f.sync(frame(19)); assert.equal(f.played.length, 0); assert(f.live.has('wind'));
  f.sync(frame(53)); f.sync(frame(54)); assert.equal(f.played.at(-1).soundId, 'canopy');
});

test('a crowded landing prioritizes hunter and cargo and never exceeds two short channels', () => {
  const crowd = Array.from({ length: 60 }, (_, i) => ({ ...events[0], id: `prey:${i}`, landTick: 420, readyTick: 438 }));
  crowd.push({ ...events[3], landTick: 420, readyTick: 438 }, events[4]);
  const f = harness(frame(419, { events: crowd }));
  f.sync(frame(420, { events: crowd }));
  assert.deepEqual(f.played.map(cue => cue.soundId), ['land', 'cargoLand']);
  assert.equal(f.live.size, 2);
  f.sync(frame(421, { events: crowd })); assert.equal(f.played.length, 2, 'discarded contacts are not queued');
  f.sync(frame(455, { events: crowd })); f.sync(frame(456, { events: crowd }));
  assert(f.live.size <= 2);
});

test('a new run resets local skip state but begins from its actual observation', () => {
  const f = harness(frame(0)); f.audio.skip();
  f.sync(frame(17, { runId: 'reserve:audio:two' }));
  f.sync(frame(18, { runId: 'reserve:audio:two' }));
  assert.deepEqual(f.played.map(cue => cue.soundId), ['release']);
  assert(f.calls.some(call => call.method === 'loop' && call.key.startsWith('reserve:audio:two:')));
});

test('legacy deployments, invalid observations and disposal leave no live voices', () => {
  const f = harness(frame(17)); f.sync(frame(18));
  f.sync(frame(NaN)); assert.equal(f.live.size, 0);
  f.sync(frame(19, { readout: { enabled: false } })); assert.equal(f.live.size, 0);
  f.audio.dispose(); f.audio.dispose();
  const before = f.calls.length;
  f.sync(frame(54)); f.audio.unlock(); f.audio.stop(); f.audio.skip();
  assert.equal(f.calls.length, before);
  assert.equal(f.disposed.size, 3);
});

test('the authored palette uses brief bounded synth layers and has no implicit voice or mask signal', () => {
  for (const [id, sound] of Object.entries(RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1)) {
    const layers = [...sound.tones ?? [], ...sound.noises ?? []];
    assert(layers.length > 0 && layers.length <= 2, id);
    assert(layers.every(layer => layer.gain > 0 && layer.gain <= .052), id);
    if (!id.endsWith('Wind')) assert(layers.every(layer => layer.duration > 0 && (layer.delay ?? 0) + layer.duration <= .3), id);
  }
});
