import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationAudioV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8')).audio;
const CUES = Object.keys(R.cues), SEED = 0x51ed, CLOSE = 1, STEP = 0.1;
/** The five sounds the brief asks for, by their signal. */
const ASKED = {sifflements: 'hiss', cliquetis: 'clicks', alarme: 'seeder-alarm', bond: 'leap-warning'};
const WAVES = ['sine', 'square', 'sawtooth', 'triangle'], FILTERS = ['lowpass', 'highpass', 'bandpass'];

/** Seeded generator (mulberry32): the same draws on every run. */
function rng(seed = SEED) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const frame = (more = {}) => ({seconds: 0, yaw: 0, listener: {x: 0, z: 0}, events: [], hive: null, seeder: null, ...more});
const layers = sound => [...(sound.tones ?? []), ...(sound.noises ?? [])];

test('les règles exportées sont celles du fichier ; les sons demandés existent', () => {
  assert.deepEqual(A.ISLES_INFESTATION_AUDIO_RULES_V1, R);
  for (const id of Object.values(ASKED)) assert.ok(R.cues[id], id);
  assert.ok(R.loops.hive, 'ambiance de ruche');
});

test('chaque recette est jouable par Web Audio : nombres finis, durées et gains bornés, formes connues', () => {
  for (const id of CUES) {
    const cue = R.cues[id];
    assert.ok(cue.caption.startsWith('[') && cue.caption.endsWith(']'), id + ' : sous-titre');
    assert.ok(cue.audibleMeters > 0 && cue.minIntervalSeconds >= 0 && cue.pitchSpread >= 0 && cue.pitchSpread < 1);
    const made = A.infestationCueSoundV1(R, id, CLOSE, rng());
    assert.ok(made, id + ' sonne de près');
    assert.ok(layers(made.sound).length > 0, id + ' : au moins une couche');
    assert.ok(made.seconds > 0 && made.seconds < 4, id + ' : durée ' + made.seconds);
    for (const tone of made.sound.tones ?? []) {
      assert.ok(tone.frequency >= 20 && tone.frequency <= 12000, id + ' : fréquence ' + tone.frequency);
      assert.ok(WAVES.includes(tone.type)); assert.ok(tone.duration > 0 && tone.delay >= 0 && tone.gain > 0 && tone.gain <= 0.2);
    }
    for (const noise of made.sound.noises ?? []) {
      assert.ok(FILTERS.includes(noise.filterType)); assert.ok(noise.filterFrequency >= 20 && noise.filterFrequency <= 12000);
      assert.ok(noise.duration > 0 && noise.delay >= 0 && noise.gain > 0 && noise.gain <= 0.2);
    }
    assert.ok(Object.values(made.sound).flat().every(layer => Object.values(layer).every(value => typeof value === 'string' || Number.isFinite(value))));
  }
});

test('le gain d’un signal : entier de près, nul au-delà de sa portée, décroissant entre les deux', () => {
  for (const id of CUES) {
    const far = R.cues[id].audibleMeters, floor = R.cues[id].floorGain ?? 0;
    assert.equal(A.infestationCueGainV1(R, id, 0), 1);
    assert.equal(A.infestationCueGainV1(R, id, far * R.nearShare), 1);
    assert.equal(A.infestationCueGainV1(R, id, far), 0); assert.equal(A.infestationCueGainV1(R, id, far * 3), 0);
    assert.equal(A.infestationCueGainV1(R, id, NaN), 0);
    let last = 1;
    for (let i = 1; i < 20; i++) { const gain = A.infestationCueGainV1(R, id, far * i / 20); assert.ok(gain <= last + 1e-12 && gain >= floor); last = gain; }
    assert.equal(A.infestationCueSoundV1(R, id, far + 1, rng()), null);
  }
  assert.equal(A.infestationCueGainV1(R, 'signal-inconnu', 1), 0);
  assert.equal(A.infestationCueSoundV1(R, 'signal-inconnu', 1, rng()), null);
});

test('même graine, même son ; la hauteur varie d’un tirage à l’autre dans les bornes', () => {
  assert.deepEqual(A.infestationCueSoundV1(R, 'hiss', 5, rng(7)), A.infestationCueSoundV1(R, 'hiss', 5, rng(7)));
  const random = rng(), seen = new Set(), base = R.cues.hiss.tones[0].frequency, spread = R.cues.hiss.pitchSpread;
  for (let i = 0; i < 40; i++) {
    const frequency = A.infestationCueSoundV1(R, 'hiss', 5, random).sound.tones[0].frequency;
    assert.ok(frequency >= base * (1 - spread) - 1e-9 && frequency <= base * (1 + spread) + 1e-9); seen.add(Math.round(frequency));
  }
  assert.ok(seen.size > 10, 'des sifflements différents');
  const source = JSON.stringify(R.cues.hiss);
  A.infestationCueSoundV1(R, 'hiss', 5, rng());
  assert.equal(JSON.stringify(R.cues.hiss), source, 'la recette n’est pas modifiée');
});

test('cliquetis : une rafale de clics, en nombre et en espacement tirés dans les bornes', () => {
  const rule = R.cues.clicks, random = rng(), counts = new Set();
  for (let i = 0; i < 60; i++) {
    const made = A.infestationCueSoundV1(R, 'clicks', 2, random), clicks = made.sound.noises;
    assert.ok(clicks.length >= rule.repeat.count[0] && clicks.length <= rule.repeat.count[1]); counts.add(clicks.length);
    assert.equal(made.sound.tones.length, clicks.length);
    for (let k = 1; k < clicks.length; k++) {
      const gap = clicks[k].delay - clicks[k - 1].delay;
      assert.ok(gap >= rule.repeat.intervalSeconds[0] - 1e-9 && gap <= rule.repeat.intervalSeconds[1] + 1e-9, 'écart ' + gap);
    }
  }
  assert.ok(counts.size >= 3, 'des rafales de longueurs différentes');
});

test('signal avant le bond : trois crissements montants, audible partout où le parasite peut bondir', () => {
  const made = A.infestationCueSoundV1(R, 'leap-warning', 4, rng());
  assert.equal(made.sound.tones.length, 3);
  for (const tone of made.sound.tones) assert.ok(tone.endFrequency > tone.frequency, 'montant');
  const top = Math.max(...CUES.map(id => R.cues[id].priority));
  assert.equal(R.cues['leap-warning'].priority, top); assert.equal(R.cues['leap-warning'].minIntervalSeconds, 0);
  for (let meters = 0; meters < R.cues['leap-warning'].audibleMeters; meters += 0.5) assert.ok(A.infestationCueGainV1(R, 'leap-warning', meters) >= R.cues['leap-warning'].floorGain);
  assert.ok(made.seconds < 0.7, 'plus court que le délai avant le bond (0,7 s)');
});

test('un pas : le signal du bond passe toujours, même sous un déluge de sifflements', () => {
  const events = [...Array.from({length: 30}, (_, i) => ({cue: i % 2 ? 'hiss' : 'clicks', x: 1 + i * 0.2, z: 0})),
    {cue: 'leap-warning', x: 0, z: 3}, {cue: 'leap-warning', x: 3, z: 0}, {cue: 'leap-warning', x: -3, z: 0}];
  const step = A.stepInfestationAudioV1(A.createInfestationAudioStateV1(), R, frame({events}), rng());
  assert.deepEqual(step.cues.slice(0, 3).map(cue => cue.cue), ['leap-warning', 'leap-warning', 'leap-warning'], 'les plus urgents d’abord, tous');
  assert.equal(step.cues.filter(cue => cue.cue === 'hiss').length, 1, 'un seul sifflement par pas : le plus proche');
  assert.equal(step.cues.find(cue => cue.cue === 'hiss').meters, 1.2);
  assert.equal(step.dropped, 28);
  const flood = Array.from({length: 40}, (_, i) => ({cue: 'leap-warning', x: 1, z: i * 0.1}));
  assert.equal(A.stepInfestationAudioV1(A.createInfestationAudioStateV1(), R, frame({events: flood}), rng()).cues.length, 40, 'aucun signal de bond n’est écarté');
});

test('un pas : intervalle minimal entre deux signaux du même genre ; plafond par pas', () => {
  let state = A.createInfestationAudioStateV1();
  const random = rng(), hiss = [{cue: 'hiss', x: 2, z: 0}];
  let played = 0;
  const seconds = 6;
  for (let i = 0; i < seconds / STEP; i++) { const step = A.stepInfestationAudioV1(state, R, frame({seconds: i * STEP, events: hiss}), random); played += step.cues.length; state = step.state; }
  assert.equal(played, seconds / R.cues.hiss.minIntervalSeconds);
  const kinds = CUES.filter(id => R.cues[id].floorGain === undefined);
  const capped = {...R, maxCuesPerStep: 2};
  const step = A.stepInfestationAudioV1(A.createInfestationAudioStateV1(), capped, frame({events: kinds.map(cue => ({cue, x: 1, z: 0}))}), rng());
  assert.equal(step.cues.length, 2); assert.equal(step.dropped, kinds.length - 2);
  assert.ok(step.cues.every(cue => R.cues[cue.cue].priority >= 1), 'les plus prioritaires');
  const input = A.createInfestationAudioStateV1();
  A.stepInfestationAudioV1(input, R, frame({events: hiss}), rng());
  assert.deepEqual(input, A.createInfestationAudioStateV1(), 'l’état d’entrée n’est pas modifié');
});

test('un pas : côté du son selon la caméra ; rien hors de portée', () => {
  const at = (x, z, yaw = 0) => A.stepInfestationAudioV1(A.createInfestationAudioStateV1(), R, frame({yaw, events: [{cue: 'hiss', x, z}]}), rng()).cues[0];
  assert.ok(at(5, 0).pan > 0.9, 'à droite'); assert.ok(at(-5, 0).pan < -0.9, 'à gauche'); assert.ok(Math.abs(at(0, 5).pan) < 1e-9, 'devant');
  assert.ok(at(5, 0, Math.PI).pan < -0.9, 'caméra retournée : à gauche');
  assert.equal(at(R.cues.hiss.audibleMeters + 1, 0), undefined);
});

test('alarme de l’engin semeur : tout de suite, puis à sa période, tant qu’il pond', () => {
  let state = A.createInfestationAudioStateV1();
  const random = rng(), seeder = {x: 40, z: 0, alarm: true}, times = [];
  for (let i = 0; i < 80; i++) {
    const seconds = i * STEP, step = A.stepInfestationAudioV1(state, R, frame({seconds, seeder}), random);
    if (step.cues.some(cue => cue.cue === 'seeder-alarm')) times.push(seconds);
    state = step.state;
  }
  assert.equal(times[0], 0);
  assert.equal(times.length, Math.ceil(8 / R.alarm.periodSeconds));
  for (let i = 1; i < times.length; i++) assert.ok(Math.abs(times[i] - times[i - 1] - R.alarm.periodSeconds) < STEP + 1e-9);
  const made = A.infestationCueSoundV1(R, 'seeder-alarm', 40, rng());
  assert.equal(made.sound.tones.length, 4, 'deux appels de deux tons');
  assert.ok(made.seconds < R.alarm.periodSeconds, 'un appel finit avant le suivant');
  const quiet = A.stepInfestationAudioV1(state, R, frame({seconds: 9, seeder: {...seeder, alarm: false}}), random);
  assert.equal(quiet.cues.length, 0); assert.equal(quiet.state.nextAlarm, 0);
  const farAway = A.stepInfestationAudioV1(A.createInfestationAudioStateV1(), R, frame({seeder: {x: R.cues['seeder-alarm'].audibleMeters + 5, z: 0, alarm: true}}), random);
  assert.equal(farAway.cues.length, 0);
});

test('ambiance de ruche : une boucle dont le gain suit la distance et la taille, par paliers', () => {
  const loop = R.loops.hive;
  const near = A.infestationLoopSoundV1(R, 'hive', 0, 1);
  assert.equal(near.gain, loop.gain); assert.equal(near.sound.tones.length, loop.tones.length); assert.equal(near.sound.noises.length, loop.noises.length);
  assert.ok(near.sound.tones.every(tone => tone.duration === undefined), 'tons tenus');
  assert.equal(A.infestationLoopSoundV1(R, 'hive', loop.far, 1), null);
  const small = A.infestationLoopSoundV1(R, 'hive', 0, 0);
  assert.ok(small.gain < near.gain && small.gain > 0, 'une jeune ruche s’entend déjà, moins');
  const keys = new Set();
  let last = Infinity;
  for (let meters = 0; meters < loop.far; meters += 0.25) {
    const made = A.infestationLoopSoundV1(R, 'hive', meters, 1);
    if (!made) continue;
    assert.ok(made.gain <= last + 1e-12); last = made.gain; keys.add(made.key);
    assert.ok(Math.abs(made.gain / loop.gain * R.steps - Math.round(made.gain / loop.gain * R.steps)) < 1e-9, 'sur un palier');
  }
  assert.equal(keys.size, R.steps, 'autant de boucles que de paliers');
  assert.equal(A.infestationLoopSoundV1(R, 'boucle-inconnue', 0), null);
});

test('un pas : boucles de la ruche et du lance-braise ; gouttes de la ruche à des délais tirés', () => {
  let state = A.createInfestationAudioStateV1();
  const random = rng(), hive = {x: 6, z: 0, size: 0.8}, drips = [];
  const first = A.stepInfestationAudioV1(state, R, frame({hive, fire: true}), random);
  assert.ok(first.loops.hive.pan > 0.9); assert.ok(first.loops.hive.key.startsWith('hive:')); assert.ok(first.loops.fire.key.startsWith('fire:'));
  assert.equal(A.stepInfestationAudioV1(state, R, frame(), random).loops.hive, null);
  for (let i = 0; i < 600; i++) {
    const seconds = i * STEP, step = A.stepInfestationAudioV1(state, R, frame({seconds, hive}), random);
    if (step.cues.some(cue => cue.cue === 'hive-drip')) drips.push(seconds);
    state = step.state;
  }
  assert.ok(drips.length >= 60 / R.hiveDrip.maxSeconds - 1 && drips.length <= 60 / R.hiveDrip.minSeconds);
  for (let i = 1; i < drips.length; i++) {
    const gap = drips[i] - drips[i - 1];
    assert.ok(gap >= R.hiveDrip.minSeconds - 1e-9 && gap <= R.hiveDrip.maxSeconds + STEP + 1e-9, 'écart ' + gap);
  }
  const away = A.stepInfestationAudioV1(state, R, frame({seconds: 61, hive: {x: 500, z: 0, size: 1}}), random);
  assert.equal(away.state.nextDrip, null); assert.equal(away.loops.hive, null);
});

/** A voice that records what it is asked: no AudioContext anywhere. */
function fakeVoices() {
  const log = [], voices = [];
  const create = () => {
    const id = voices.length, voice = {id, pan: 0,
      play(sound) { log.push({op: 'play', id, pan: voice.pan, layers: layers(sound).length}); return true; },
      loop(key) { log.push({op: 'loop', id, key}); }, stop() { log.push({op: 'stop', id}); },
      setSpatial(gain, pan) { voice.pan = pan; }, dispose() { log.push({op: 'dispose', id}); }};
    voices.push(voice); return voice;
  };
  return {log, voices, create};
}

test('le lecteur joue sans AudioContext : voix à tour de rôle, boucles reconstruites aux paliers, pause, sous-titres', () => {
  const fake = fakeVoices(), player = new A.IslesInfestationAudioV1(R, fake.create, rng());
  assert.equal(fake.voices.length, R.voices + Object.keys(R.loops).length);
  const started = player.update(frame({events: [{cue: 'leap-warning', x: 3, z: 0}, {cue: 'hiss', x: -3, z: 0}], hive: {x: 0, z: 5, size: 1}}));
  assert.deepEqual(started, [R.cues['leap-warning'].caption, R.cues.hiss.caption, R.loops.hive.caption]);
  const plays = fake.log.filter(entry => entry.op === 'play');
  assert.deepEqual(plays.map(entry => entry.id), [0, 1], 'une voix par signal');
  assert.ok(plays[0].pan > 0.9 && plays[1].pan < -0.9, 'chacun de son côté');
  assert.equal(fake.log.filter(entry => entry.op === 'loop').length, 1);
  player.update(frame({seconds: STEP, hive: {x: 0, z: 5, size: 1}}));
  assert.equal(fake.log.filter(entry => entry.op === 'loop').length, 1, 'même palier : la boucle n’est pas reconstruite');
  player.update(frame({seconds: 2 * STEP, hive: {x: 0, z: 60, size: 1}}));
  assert.equal(fake.log.filter(entry => entry.op === 'loop').length, 2, 'autre palier : reconstruite');
  player.setPaused(true);
  assert.deepEqual(player.update(frame({seconds: 1, events: [{cue: 'leap-warning', x: 1, z: 0}]})), [], 'en pause : rien');
  assert.deepEqual(player.report().loops, {});
  player.setPaused(false);
  player.update(frame({seconds: 2, hive: {x: 0, z: 5, size: 1}}));
  const report = player.report();
  assert.equal(report.counts['leap-warning'], 1); assert.equal(report.counts.hiss, 1); assert.equal(report.counts['loop:hive'], 3);
  assert.ok(report.loops.hive.startsWith('hive:')); assert.ok(report.captions.length >= 3);
  player.dispose(); player.dispose();
  assert.equal(fake.log.filter(entry => entry.op === 'dispose').length, fake.voices.length);
  assert.deepEqual(player.update(frame({seconds: 3, events: [{cue: 'hiss', x: 1, z: 0}]})), []);
});
