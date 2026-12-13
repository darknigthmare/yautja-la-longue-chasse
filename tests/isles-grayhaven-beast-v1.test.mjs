import assert from 'node:assert/strict';
import test from 'node:test';
import {load, json, LIVING, zoneAt, spot, dryOn, islandOfZone} from './isles-grayhaven-helpers.mjs';

const B = await load('app/game/isles/islesGrayhavenBeastV1');
const R = await json('app/game/data/islesGrayhavenBeastV1.json');
const SEED = 4242;
const one = (day = 3) => B.islesGrayhavenBeastSpawnsV1(R, SEED, day, zoneAt)[0];
const input = (hunter, more = {}) => ({hunter: {cloaked: true, moving: false, ...hunter}, contamination: 0, night: true, ...more});
const run = (state, make, seconds, dt = 0.1) => {
  const events = []; let damage = 0;
  for (let t = 0; t < seconds / dt; t++) { const out = B.stepIslesGrayhavenBeastV1(R, state, make(state), dt); state = out.state; events.push(...out.events); damage += out.hunterDamage; }
  return {state, events, damage};
};
const awake = () => run(one(), s => input({x: s.x + 500, z: s.z}), R.retreat.fireSeconds + 1).state;

test('the data: an altered animal of the Earth with the values of the species of the living world, and no link to any other creature', () => {
  const species = LIVING.species[R.species];
  assert.equal(species.label, 'bête de la quarantaine');
  for (const key of ['health', 'damage', 'speed', 'honor']) assert.equal(R[key], species[key], key);
  assert.deepEqual(R.group, species.group);
  assert.ok(LIVING.islands.grayhaven.fauna.includes(R.species));
  assert.match(R.animal, /ours/);
  // Besides the note that says so, nothing in the data names another creature or its life cycle.
  assert.match(R.note, /sans lien xénomorphe/);
  assert.doesNotMatch(JSON.stringify({...R, note: '', hypotheses: []}), /x[ée]no|alien|parasite|h[ôo]te|œuf|ponte|reine|acide/i);
  assert.deepEqual(R.never, ['reste']);
  for (const den of R.dens) { const p = spot(den); assert.ok(dryOn(p.x, p.z, islandOfZone(den.zone)), den.id); }
  for (const prey of R.preys) assert.ok(LIVING.species[prey], prey);
});

test('the table of the beast: every mode is known, death ends everything', () => {
  const T = B.ISLES_GRAYHAVEN_BEAST_TRANSITIONS_V1;
  for (const [mode, moves] of Object.entries(T)) { for (const to of Object.values(moves)) assert.ok(T[to], to); if (mode !== 'dead') assert.equal(moves.killed, 'dead'); }
  assert.deepEqual(T.dead, {});
});

test('spawns: one or two a night, each in its own den, the same for every hunter of a room', () => {
  const counts = new Set();
  for (let day = 0; day < 40; day++) {
    const beasts = B.islesGrayhavenBeastSpawnsV1(R, SEED, day, zoneAt);
    counts.add(beasts.length);
    assert.deepEqual(beasts, B.islesGrayhavenBeastSpawnsV1(R, SEED, day, zoneAt));
    assert.equal(new Set(beasts.map(b => b.den.id)).size, beasts.length);
    for (const b of beasts) assert.ok(b.mode === 'den' && b.health === R.health && b.id.startsWith('bete:' + day + ':'));
  }
  assert.deepEqual([...counts].sort(), [1, 2]);
  assert.notDeepEqual(B.islesGrayhavenBeastSpawnsV1(R, SEED, 1, zoneAt).map(b => b.den.id).join(), B.islesGrayhavenBeastSpawnsV1(R, SEED + 1, 1, zoneAt).map(b => b.den.id).join() + 'x');
});

test('by day it stays in its den; at night it prowls around it and never strays far', () => {
  const day = run(one(), s => input({x: s.x + 500, z: s.z}, {night: false}), 30);
  assert.equal(day.state.mode, 'den');
  const night = run(one(), s => input({x: s.x + 500, z: s.z}), 600);
  assert.equal(night.state.mode, 'prowl');
  assert.ok(Math.hypot(night.state.x - night.state.den.x, night.state.z - night.state.den.z) <= R.prowl.radius + 30);
  assert.ok(Math.hypot(night.state.x - night.state.den.x, night.state.z - night.state.den.z) > 1);
  assert.deepEqual(night.state, run(one(), s => input({x: s.x + 500, z: s.z}), 600).state);
  // Dawn sends it home, where it heals.
  const home = run({...night.state, health: 100}, s => input({x: s.x + 500, z: s.z}, {night: false}), 120);
  assert.equal(home.state.mode, 'den');
  assert.ok(home.state.health > 100);
});

test('it hunts by smell: the camouflage does not hide the hunter, and contamination carries his scent further', () => {
  assert.equal(B.islesGrayhavenBeastReachV1(R, {cloaked: true, moving: false}, 0), R.senses.scentMeters);
  assert.equal(B.islesGrayhavenBeastReachV1(R, {cloaked: true, moving: false}, 1), R.senses.scentMeters + R.senses.scentPerContamination);
  assert.ok(R.senses.sightMeters < R.senses.scentMeters, 'presque aveugle');
  const beast = awake(), far = R.senses.scentMeters + 15;
  const clean = B.stepIslesGrayhavenBeastV1(R, beast, input({x: beast.x + far, z: beast.z}), 0.1);
  assert.equal(clean.state.mode, 'prowl');
  const dirty = B.stepIslesGrayhavenBeastV1(R, beast, input({x: beast.x + far, z: beast.z}, {contamination: 0.8}), 0.1);
  assert.equal(dirty.state.mode, 'stalk');
  assert.match(dirty.events[0].text, /senti/);
  // Out of reach for long enough, it gives up.
  const lost = run(dirty.state, s => input({x: s.x + 60, z: s.z}), R.senses.loseSeconds + 1);
  assert.equal(lost.state.mode, 'prowl');
});

test('stalk, gather, charge straight, maul: standing still is struck; stepping aside makes it miss and rest', () => {
  const beast = awake(), hunter = {x: beast.x + 25, z: beast.z};
  const still = run(beast, () => input(hunter), 20);
  const modes = still.events.filter(e => e.type === 'mode').map(e => e.to);
  assert.deepEqual(modes.slice(0, 4), ['stalk', 'windup', 'charge', 'maul']);
  const attacks = still.events.filter(e => e.type === 'attack');
  assert.deepEqual([attacks[0].attack, attacks[0].damage], ['charge', R.charge.damage]);
  assert.ok(attacks.slice(1).every(a => a.attack === 'maul' && a.damage === R.maul.damage) && attacks.length > 3);
  assert.equal(still.damage, attacks.reduce((n, a) => n + a.damage, 0));
  // Sidestep once the charge has started.
  let dodged = false;
  const dodge = run(beast, s => { if (s.mode === 'charge') dodged = true; return input(dodged ? {x: hunter.x, z: hunter.z + 14} : hunter); }, 9);
  const seen = dodge.events.filter(e => e.type === 'mode').map(e => e.to);
  assert.ok(seen.includes('rest') && seen.indexOf('rest') === seen.indexOf('charge') + 1);
  assert.equal(dodge.events.filter(e => e.type === 'attack' && e.attack === 'charge').length, 0);
});

test('fire turns it away until it rages; badly hurt it rages and no longer gives ground; killed, it leaves its trophy', () => {
  const beast = awake(), hunter = {x: beast.x + 20, z: beast.z};
  const scared = B.stepIslesGrayhavenBeastV1(R, B.stepIslesGrayhavenBeastV1(R, beast, input(hunter), 0.1).state, input(hunter, {fireMeters: 6}), 0.1);
  assert.equal(scared.state.mode, 'retreat');
  const hurt = B.stepIslesGrayhavenBeastV1(R, beast, input(hunter, {hits: [R.health * 0.7]}), 0.1);
  assert.ok(hurt.state.enraged && hurt.events.some(e => e.type === 'rage'));
  const brave = run(hurt.state, () => input(hunter, {fireMeters: 6}), 12);
  assert.ok(!brave.events.some(e => e.type === 'mode' && e.to === 'retreat'));
  const blows = brave.events.filter(e => e.type === 'attack');
  assert.ok(blows.some(a => a.attack === 'maul' && a.damage === Math.round(R.maul.damage * R.rage.damageFactor)));
  // A blow wakes it in its den, by day too.
  assert.equal(B.stepIslesGrayhavenBeastV1(R, one(), input(hunter, {night: false, hits: [10]}), 0.1).state.mode, 'stalk');
  const dead = B.stepIslesGrayhavenBeastV1(R, hurt.state, input(hunter, {hits: [R.health]}), 0.1);
  assert.equal(dead.state.mode, 'dead');
  const last = dead.events.find(e => e.type === 'dead');
  assert.deepEqual([last.honor, last.trophy.kind], [R.honor, 'bete-quarantaine']);
  assert.deepEqual(B.stepIslesGrayhavenBeastV1(R, dead.state, input(hunter, {hits: [50]}), 1), {state: dead.state, events: [], hunterDamage: 0});
});

test('step B: on Grayhaven the beast is played by this module, never also by the common fauna', () => {
  const without = B.islesGrayhavenFaunaWithoutBeastV1(LIVING, R, 'grayhaven');
  assert.ok(LIVING.islands.grayhaven.fauna.includes(R.species), 'la faune commune la nomme');
  assert.ok(!without.islands.grayhaven.fauna.includes(R.species));
  assert.deepEqual(without.islands.grayhaven.fauna, LIVING.islands.grayhaven.fauna.filter(item => item !== R.species));
  assert.equal(without.islands.verdant, LIVING.islands.verdant, 'les autres îles intactes');
  assert.ok(LIVING.islands.grayhaven.fauna.includes(R.species), 'la donnée n’est pas touchée');
  assert.equal(B.islesGrayhavenFaunaWithoutBeastV1(without, R, 'grayhaven'), without);
});
