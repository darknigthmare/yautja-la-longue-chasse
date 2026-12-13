import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterSwimGrappleV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesHunterSwimGrappleV1.json', 'utf8'));
const livingText = await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'), living = JSON.parse(livingText);
const tuning = JSON.parse(await readFile('app/game/data/islesTuningV1.json', 'utf8'));
const mapSource = await readFile('app/game/isles/islesMapV1.ts', 'utf8');
const S = rules.swim, B = rules.breath, G = rules.grapple, DT = 0.1;
const stroke = (more = {}) => ({dt: DT, swimming: true, moving: true, sprint: false, dive: false, masked: true, climate: 'tropical humide', weather: 'clair', trophies: 0, ...more});
/** Swims for some seconds; returns the last step, every event and the damage taken. */
function swim(state, seconds, input) {
  const events = []; let damage = 0, out = null;
  for (let i = 0; i < Math.round(seconds / DT); i++) { out = W.stepIslesHunterSwimV1(state, rules, input); state = out.state; events.push(...out.events); damage += out.damage; }
  return {state, events, damage, out};
}
const rested = () => W.createIslesHunterSwimV1(rules);

test('the data names climates and weathers of the living world, and tile kinds of the map', () => {
  for (const climate of Object.keys(S.coldFactor)) assert.ok(livingText.includes('"' + climate + '": {'), climate);
  for (const weather of Object.keys(S.weatherFactor)) assert.ok(living.weatherTypes[weather], weather);
  for (const kind of G.anchorKinds) assert.ok(mapSource.includes('"' + kind + '"'), kind);
  assert.ok(!G.anchorKinds.includes('water'));
});

test('a long swim wears the endurance: tired, then exhausted, in the time the data gives', () => {
  const calm = S.max * (1 - S.tiredAt) / S.drainPerSecond;
  const before = swim(rested(), calm - 2, stroke());
  assert.deepEqual(before.events, []);
  assert.equal(before.out.speedFactor, 1);
  const tired = swim(before.state, 4, stroke());
  assert.deepEqual(tired.events, ['tired']);
  assert.equal(tired.out.speedFactor, S.tiredSpeedFactor);
  const spent = swim(tired.state, S.max * S.tiredAt / S.drainPerSecond, stroke());
  assert.deepEqual(spent.events, ['exhausted']);
  assert.equal(spent.out.speedFactor, S.exhaustedSpeedFactor);
  assert.equal(spent.state.endurance, 0);
  const range = W.islesHunterSwimRangeV1(rules, tuning.movement.swimSpeed, 'tropical humide', 'clair', 0);
  assert.ok(range > 300, 'une vraie traversée : ' + Math.round(range) + ' m');
});

test('forcing goes faster and wears more; a tired hunter can no longer force', () => {
  const out = W.stepIslesHunterSwimV1(rested(), rules, stroke({sprint: true}));
  assert.ok(out.sprinting);
  assert.equal(out.speedFactor, S.sprintSpeedFactor);
  assert.ok(out.state.endurance < W.stepIslesHunterSwimV1(rested(), rules, stroke()).state.endurance);
  const tired = {...rested(), endurance: S.max * S.tiredAt, tired: true};
  assert.equal(W.stepIslesHunterSwimV1(tired, rules, stroke({sprint: true})).sprinting, false);
});

test('cold water, a storm and trophies carried shorten the crossing', () => {
  const base = W.islesHunterSwimRangeV1(rules, 2.4, 'tropical humide', 'clair', 0);
  assert.ok(W.islesHunterSwimRangeV1(rules, 2.4, 'polaire', 'clair', 0) < base);
  assert.ok(W.islesHunterSwimRangeV1(rules, 2.4, 'tropical humide', 'tempete', 0) < base);
  assert.ok(W.islesHunterSwimRangeV1(rules, 2.4, 'tropical humide', 'clair', 3) < base);
  assert.equal(W.islesHunterSwimWearV1(rules, 'inconnu', 'inconnue', NaN), 1);
  assert.equal(W.islesHunterSwimWearV1(rules, 'polaire', 'blizzard', 2), S.coldFactor.polaire * S.weatherFactor.blizzard * (1 + 2 * S.loadPerTrophy));
});

test('floating still gives back part of the endurance, the land all of it', () => {
  const spent = {...rested(), endurance: 0, tired: true, exhausted: true};
  const floated = swim(spent, 600, stroke({moving: false}));
  assert.ok(Math.abs(floated.state.endurance - S.max * S.restCap) < 1e-6);
  const ashore = swim(spent, S.max / S.landRegenPerSecond + 1, stroke({swimming: false}));
  assert.equal(ashore.state.endurance, S.max);
  assert.equal(ashore.out.speedFactor, 1);
});

test('under the surface the breath runs and the hunter is hard to see; out of breath he comes up', () => {
  const dived = W.stepIslesHunterSwimV1(rested(), rules, stroke({dive: true}));
  assert.deepEqual(dived.events, ['dived']);
  assert.equal(dived.exposure, B.diveExposure);
  assert.equal(dived.speedFactor, B.diveSpeedFactor);
  assert.equal(W.stepIslesHunterSwimV1(rested(), rules, stroke()).exposure, 1);
  const long = swim(rested(), B.max + 0.5, stroke({dive: true, moving: false}));
  assert.deepEqual(long.events, ['dived', 'gasp', 'drowning', 'surfaced']);
  assert.ok(long.damage > 0 && long.damage <= B.drownDamagePerSecond * DT + 1e-9, 'une gorgée, puis il remonte');
  assert.equal(W.stepIslesHunterSwimV1(long.state, rules, stroke({dive: true, moving: false})).state.submerged, false, 'il reprend son souffle avant de replonger');
  const back = swim(long.state, B.max / B.recoverPerSecond + 1, stroke({moving: false}));
  assert.equal(back.state.breath, B.max);
  assert.equal(W.createIslesHunterSwimV1(rules, false).breath, B.noMaskMax);
  assert.equal(W.stepIslesHunterSwimV1(rested(), rules, stroke({masked: false})).state.breath, B.noMaskMax, 'sans biomasque, moins de souffle');
});

test('an exhausted hunter swallows water at the surface and ends by drowning', () => {
  const spent = {...rested(), endurance: 0, tired: true, exhausted: true};
  const out = swim(spent, B.max / B.exhaustedSurfaceDrain + 5, stroke());
  assert.ok(out.events.includes('gasp') && out.events.includes('drowning'));
  assert.ok(out.damage > 0);
  assert.ok(Math.abs(out.damage - 5 * B.drownDamagePerSecond) < B.drownDamagePerSecond * DT * 2);
  assert.equal(swim(rested(), 5, stroke()).damage, 0);
});

const FROM = {x: 0, y: 0, z: 0}, ROOF = {x: 12, y: 9, z: 0, kind: 'roof'};
const fire = (more = {}, state = W.createIslesHunterGrappleV1()) => W.fireIslesHunterGrappleV1(state, rules, {timeSeconds: 10, from: FROM, target: ROOF, lineClear: true, busy: false, ...more});

test('the hook holds on what stands, within its range and with a clear line', () => {
  assert.ok(W.islesHunterGrappleAimV1(rules, FROM, ROOF, true).valid);
  assert.equal(W.islesHunterGrappleAimV1(rules, FROM, ROOF, true).meters, 15);
  assert.equal(W.islesHunterGrappleAimV1(rules, FROM, {...ROOF, kind: 'water'}, true).valid, false);
  assert.equal(W.islesHunterGrappleAimV1(rules, FROM, {...ROOF, kind: 'sand'}, true).valid, false);
  assert.equal(W.islesHunterGrappleAimV1(rules, FROM, {x: G.minMeters - 1, y: 0, z: 0, kind: 'wall'}, true).valid, false);
  assert.equal(W.islesHunterGrappleAimV1(rules, FROM, {x: G.maxMeters + 1, y: 0, z: 0, kind: 'wall'}, true).valid, false);
  assert.equal(W.islesHunterGrappleAimV1(rules, FROM, ROOF, false).valid, false);
  assert.ok(W.islesHunterGrappleAimV1(rules, {x: 0, y: 20, z: 0}, {x: 20, y: 2, z: 0, kind: 'rock'}, true).valid, 'vers le bas d’un ravin aussi');
});

test('the shot is heard, betrays the cloak, and carries the hunter to the anchor', () => {
  assert.equal(fire({busy: true}).accepted, false);
  assert.equal(fire({lineClear: false}).accepted, false);
  const shot = fire();
  assert.ok(shot.accepted);
  assert.deepEqual([shot.noiseMeters, shot.revealSeconds], [G.noiseFireMeters, G.revealSeconds]);
  assert.equal(fire({}, shot.state).accepted, false, 'déjà lancé');
  const flight = 15 / G.hookSpeed;
  assert.deepEqual(W.stepIslesHunterGrappleV1(shot.state, rules, {timeSeconds: 10 + flight / 2, dt: DT}).events, []);
  const hooked = W.stepIslesHunterGrappleV1(shot.state, rules, {timeSeconds: 10 + flight, dt: DT});
  assert.deepEqual(hooked.events, ['hooked']);
  assert.equal(hooked.noiseMeters, G.noiseHitMeters);
  let state = hooked.state, time = 10 + flight, last = -1, out = null; const events = [];
  for (let i = 0; i < 200 && state.phase === 'reeling'; i++) {
    time += DT; out = W.stepIslesHunterGrappleV1(state, rules, {timeSeconds: time, dt: DT}); state = out.state; events.push(...out.events);
    const done = Math.hypot(out.position.x, out.position.y, out.position.z);
    assert.ok(done > last, 'il avance le long du câble'); last = done;
  }
  assert.deepEqual(events, ['arrived']);
  assert.deepEqual(out.position, {x: ROOF.x, y: ROOF.y, z: ROOF.z});
  assert.ok(Math.abs((time - 10 - flight) - 15 / G.reelSpeed) <= DT + 1e-9, 'à la vitesse du treuil');
  assert.equal(state.phase, 'cooling');
  assert.equal(fire({timeSeconds: time + G.cooldownSeconds - 0.1}, state).accepted, false);
  assert.ok(fire({timeSeconds: time + G.cooldownSeconds}, state).accepted);
  assert.equal(W.stepIslesHunterGrappleV1(state, rules, {timeSeconds: time + G.cooldownSeconds, dt: DT}).state.phase, 'ready');
});

test('letting go on the way keeps the speed of the winch along the line', () => {
  const shot = fire(), hooked = W.stepIslesHunterGrappleV1(shot.state, rules, {timeSeconds: 11, dt: DT});
  const mid = W.stepIslesHunterGrappleV1(hooked.state, rules, {timeSeconds: 11.5, dt: 0.5});
  const out = W.stepIslesHunterGrappleV1(mid.state, rules, {timeSeconds: 11.6, dt: DT, release: true});
  assert.deepEqual(out.events, ['released']);
  assert.ok(Math.abs(Math.hypot(out.velocity.x, out.velocity.y, out.velocity.z) - G.reelSpeed) < 1e-9);
  assert.deepEqual(out.position, mid.position);
  assert.equal(out.state.phase, 'cooling');
  const early = W.stepIslesHunterGrappleV1(shot.state, rules, {timeSeconds: 10.01, dt: DT, release: true});
  assert.deepEqual([early.events, early.position], [['released'], null]);
});

test('the grapple pulls a swimmer out of the water', () => {
  const dock = {x: 6, y: 2, z: 0, kind: 'pillar'};
  assert.ok(W.fireIslesHunterGrappleV1(W.createIslesHunterGrappleV1(), rules, {timeSeconds: 0, from: {x: 0, y: -1.1, z: 0}, target: dock, lineClear: true, busy: false}).accepted);
});
