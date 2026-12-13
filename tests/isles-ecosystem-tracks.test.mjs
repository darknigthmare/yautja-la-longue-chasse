import assert from 'node:assert/strict';
import test from 'node:test';
import {F, eco, rules} from './isles-ecosystem-helpers.mjs';

const T = eco.tracks, STEP_SECONDS = 1, STEP_HOURS = 1 / 360, STRIDE = 3.5;
const mud = () => 'mud', rock = () => 'rock';
/** Walks an animal `steps` steps of `STRIDE` metres to the north-east, then returns the state. */
function walk(animal, steps, surfaceAt = mud, state = F.createIslesEcosystemTracksV1(), more = {}) {
  let hours = state.hours ?? 0;
  const dx = STRIDE * Math.SQRT1_2, dz = -STRIDE * Math.SQRT1_2;
  for (let i = 0; i <= steps; i++) {
    state = F.stepIslesEcosystemTracksV1(state, rules, [{...animal, x: animal.x + dx * i, z: animal.z + dz * i}], {hours, seconds: STEP_SECONDS, surfaceAt, ...more});
    hours += STEP_HOURS;
  }
  return state;
}
const DEER = {id: '1:2:0:0', species: 'cerf', x: 0, z: 0};
const kinds = state => state.tracks.map(t => t.kind);

test('a walking animal leaves a footprint every stride, where the ground takes it', () => {
  const state = walk(DEER, 20);
  const prints = state.tracks.filter(t => t.kind === 'empreinte');
  assert.equal(prints.length, Math.floor(20 / Math.ceil(T.strideMeters / STRIDE)), "une empreinte dès que la foulée est atteinte");
  assert.ok(prints.every(t => t.species === 'cerf' && t.animalId === DEER.id && Math.abs(t.heading - Math.PI * 3 / 4) < 1e-9));
  assert.equal(walk(DEER, 20, rock).tracks.filter(t => t.kind === 'empreinte').length, 0, 'la roche ne garde pas d’empreinte');
  assert.equal(walk({...DEER, species: 'aigle', airborne: true}, 20).tracks.length, 0, 'un oiseau en vol ne laisse rien');
  assert.equal(walk({...DEER, species: 'hareng'}, 20).tracks.filter(t => t.kind === 'empreinte').length, 0, 'un poisson ne laisse pas d’empreinte');
  assert.deepEqual(walk(DEER, 20), state, 'déterministe');
});

test('blood, beds, droppings and remains complete the tracks', () => {
  assert.ok(kinds(walk({...DEER, hurt: true}, 10)).filter(k => k === 'sang').length >= 9);
  let state = F.createIslesEcosystemTracksV1();
  for (let s = 0; s <= T.bedSeconds + 5; s++) state = F.stepIslesEcosystemTracksV1(state, rules, [DEER], {hours: s / 3600, seconds: 1, surfaceAt: mud});
  assert.deepEqual(kinds(state), ['couche'], 'une seule couche pour un repos');
  let drops = F.createIslesEcosystemTracksV1();
  for (let h = 0; h <= T.dropHours * 20; h += 1) drops = F.stepIslesEcosystemTracksV1(drops, rules, [{...DEER, x: h * 0.001}], {hours: h, seconds: 3600, surfaceAt: rock});
  assert.ok(drops.tracks.some(t => t.kind === 'crotte'));
  const dead = F.stepIslesEcosystemTracksV1(walk(DEER, 2), rules, [{...DEER, dead: true}], {hours: 1, seconds: 1, surfaceAt: mud});
  assert.equal(kinds(F.stepIslesEcosystemTracksV1(dead, rules, [{...DEER, dead: true}], {hours: 1.1, seconds: 1, surfaceAt: mud})).filter(k => k === 'restes').length, 1);
  const kill = F.islesEcosystemTracksKillV1(F.createIslesEcosystemTracksV1(), rules, {prey: 'gazelle', x: 5, z: 6}, 3);
  assert.equal(kill.tracks[0].kind, 'restes'); assert.equal(kill.tracks[0].species, 'gazelle');
  for (const kind of ['empreinte', 'crotte', 'restes', 'sang', 'couche']) assert.ok(T.kinds[kind] && rules.profiles.cerf.signs.includes(kind), kind);
});

test('tracks wear with the hours, faster under the rain, and hold in the snow', () => {
  const fresh = walk(DEER, 4), later = hours => (weatherType, state = fresh) => F.stepIslesEcosystemTracksV1(state, rules, [], {hours: fresh.hours + hours, seconds: 1, weatherType});
  const clear = later(2)('clair'), rain = later(2)('pluie');
  const freshness = state => F.islesEcosystemTrackFreshnessV1(state.tracks.find(t => t.kind === 'empreinte'));
  assert.ok(freshness(fresh) > 0.99 && freshness(clear) < freshness(fresh) && freshness(rain) < freshness(clear));
  assert.equal(later(200)('clair').tracks.length, 0, 'tout s’efface');
  const snow = walk(DEER, 4, () => 'snow'), grass = walk(DEER, 4, () => 'grass');
  assert.ok(snow.tracks[0].lifeHours > fresh.tracks[0].lifeHours && fresh.tracks[0].lifeHours > grass.tracks[0].lifeHours);
  assert.ok(walk(DEER, 2000).tracks.length <= T.maxTracks);
});

test('the hunter reads a track: foot, species, age, direction', () => {
  const state = walk({...DEER, hurt: true}, 6), print = state.tracks.find(t => t.kind === 'empreinte'), read = F.islesEcosystemReadTrackV1(rules, print);
  assert.match(read.title, /^Empreinte : sabot \(\d+ cm\)$/);
  assert.equal(read.species, 'cerf'); assert.equal(read.label, 'cerf'); assert.equal(read.age, 'toute fraîche'); assert.equal(read.heading, 'le nord-est');
  assert.ok(read.lines.includes('va vers le nord-est'));
  const old = F.islesEcosystemReadTrackV1(rules, {...print, wear: print.lifeHours * 0.9});
  assert.equal(old.species, null); assert.equal(old.age, 'ancienne, presque effacée'); assert.match(old.title, /sabot/);
  assert.ok(F.islesEcosystemReadTrackV1(rules, state.tracks.find(t => t.kind === 'sang')).lines.includes(T.read.bloodText));
  assert.ok(F.islesEcosystemReadTrackV1(rules, {...print, young: true}).lines.includes(T.read.youngText));
  const wolf = F.islesEcosystemReadTrackV1(rules, {...print, species: 'loup'}), bear = F.islesEcosystemReadTrackV1(rules, {...print, species: 'ours-brun'});
  assert.match(wolf.title, /coussinets ovales à griffes/); assert.match(bear.title, /plantigrade/);
  assert.match(F.islesEcosystemReadTrackV1(rules, {...print, kind: 'crotte'}).title, /^Crotte : /);
  assert.match(F.islesEcosystemReadTrackV1(rules, {...print, kind: 'restes', species: 'pigeon'}).title, /plumée/);
});

test('a trail is followed from track to track up to the animal', () => {
  const other = {id: '9:9:0:0', species: 'loup', x: 200, z: 200};
  let state = walk(DEER, 20);
  state = walk(other, 10, mud, state);
  const trail = F.islesEcosystemTrailV1(state, rules, {x: 1, z: -1});
  assert.equal(trail.animalId, DEER.id); assert.equal(trail.species, 'cerf');
  assert.ok(trail.tracks.length >= 9 && trail.tracks.every((t, i) => i === 0 || t.id > trail.tracks[i - 1].id));
  assert.ok(Math.abs(trail.bearing - Math.PI * 3 / 4) < 0.3, 'cap vers le nord-est');
  // Walking from track to track ends at the last track, next to the animal.
  let at = {x: 1, z: -1}, hops = 0, current = trail;
  while (current && current.next !== current.tracks[0] && hops++ < 50) { at = {x: current.next.x, z: current.next.z}; current = F.islesEcosystemTrailV1(state, rules, at, {species: 'cerf'}); }
  assert.ok(Math.hypot(at.x - 20 * STRIDE * Math.SQRT1_2, at.z + 20 * STRIDE * Math.SQRT1_2) < T.strideMeters + 1);
  assert.equal(F.islesEcosystemTrailV1(state, rules, {x: 1, z: -1}, {species: 'loup'}), null);
  assert.equal(F.islesEcosystemTrailV1(state, rules, {x: 205, z: 195}).species, 'loup');
  assert.equal(F.islesEcosystemTrailV1(state, rules, {x: -500, z: 500}), null);
});

test('a group out of sight leaves older signs that lead to it', () => {
  const group = {key: '12:30:0', species: 'gnou', members: [{x: 1000, z: 2000}, {x: 1004, z: 2003}]};
  const signs = F.islesEcosystemGroupSignsV1(rules, group, 50);
  assert.deepEqual(signs, F.islesEcosystemGroupSignsV1(rules, group, 50));
  assert.ok(signs.some(t => t.kind === 'couche' && t.x === 1000 && t.z === 2000) && signs.some(t => t.kind === 'crotte'));
  const prints = signs.filter(t => t.kind === 'empreinte');
  assert.equal(prints.length, T.signs.trail);
  assert.ok(signs.every(t => t.id < 0 && t.wear > 0 && t.wear < t.lifeHours));
  // The freshest footprint is the closest, and every footprint points to the group.
  const far = t => Math.hypot(t.x - 1000, t.z - 2000);
  const byAge = [...prints].sort((a, b) => a.wear - b.wear);
  assert.ok(byAge.every((t, i) => i === 0 || far(t) > far(byAge[i - 1])));
  for (const t of prints) assert.ok(Math.hypot(t.x + Math.sin(t.heading) * far(t) - 1000, t.z + Math.cos(t.heading) * far(t) - 2000) < 1e-6);
  assert.ok(Math.abs(far(byAge[byAge.length - 1]) - T.signs.trailMeters) < 1e-6);
  assert.equal(F.islesEcosystemGroupSignsV1(rules, {...group, species: 'hareng'}, 50).filter(t => t.kind === 'empreinte').length, 0);
  const state = {...F.createIslesEcosystemTracksV1(), tracks: signs};
  assert.equal(F.islesEcosystemTrailV1(state, rules, {x: byAge[byAge.length - 1].x + 2, z: byAge[byAge.length - 1].z}).species, 'gnou');
});
