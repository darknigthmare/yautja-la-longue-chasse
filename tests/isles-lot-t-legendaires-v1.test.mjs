/** Story ISLES-LOT-T — the Isles: one legendary for each of the fourteen islands, each with a routine (territory in its hours,
 * den at rest outside them), ruses that are phases of its conduct (lot C), a memory of the hunter, numbers above its species,
 * a look and a trophy; the human legendary of Calder counted by the same memory. islesLegendaryRoutineV1 on the real data. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLegendaryRoutineV1";
export * from "./app/game/isles/islesLegendaryMindV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const T = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const routines = await json('app/game/data/islesLegendaryRoutinesV1.json');
const mind = await json('app/game/data/islesLegendaryMindV1.json');
const living = await json('app/game/data/islesLivingWorldV1.json');
const legendRules = await json('app/game/data/islesLegendaryV1.json');
const story = await json('app/game/data/islesStoryV2.json');
const archipelago = await json('app/game/data/islesArchipelagoV1.json');

const ISLANDS = ['grayhaven', 'redmesa', 'hollowpine', 'ember', 'calder', 'steelwater', 'eastbank', 'highland', 'halcyon-cay', 'verdant', 'solana', 'saltmarsh', 'frost-isle', 'tallgrass'];
const zonesOf = Object.fromEntries(archipelago.islands.map(island => [island.id, new Set(island.zones.map(zone => zone.id))]));
const legendOf = id => living.legendaries.find(item => item.id === id) ?? legendRules.legendaries.find(item => item.id === id);
const HEX = /^#[0-9a-f]{6}$/i;

test('the fourteen islands each hold one legendary, with routine, ruses, conduct, memory, look and trophy', () => {
  const held = T.islesIslandLegendariesV1();
  const ids = new Set();
  for (const island of ISLANDS) {
    const item = held[island];
    assert.ok(item, island);
    assert.ok(!ids.has(item.id), 'un légendaire par île : ' + item.id); ids.add(item.id);
    const spec = item.spec, conduct = mind.minds[item.id], legend = legendOf(item.id);
    assert.ok(spec && conduct && legend, item.id);
    assert.equal(spec.island, island, item.id);
    assert.equal(legend.island, island, item.id);
    // Routine: hours, a den on its island other than its territory, a rest phase of its conduct.
    const [from, to] = spec.routine.active;
    assert.ok(from >= 0 && from <= 24 && to >= 0 && to <= 24 && from !== to, item.id);
    assert.ok(zonesOf[island].has(spec.routine.den), item.id + ' gîte ' + spec.routine.den);
    assert.ok(zonesOf[island].has(conduct.zones[0]), item.id + ' territoire');
    assert.ok(conduct.phases[spec.routine.restPhase], item.id + ' phase de repos');
    assert.ok(spec.routine.text.length > 20, item.id);
    // Ruses: at least two, each a phase of the conduct (or its trap).
    assert.ok(spec.ruses.length >= 2, item.id);
    assert.ok(T.islesLegendaryRusesValidV1(item.id), item.id + ' ruses');
    // Phases: at least three, every exit leads to a phase; memory complete.
    assert.ok(Object.keys(conduct.phases).length >= 3, item.id);
    for (const phase of Object.values(conduct.phases)) for (const exit of phase.to) assert.ok(conduct.phases[exit.go], item.id + ' → ' + exit.go);
    for (const key of ['fleeAt', 'fleePerMeet', 'fleePerWound', 'fleeMax', 'wary', 'relocateFrom']) assert.equal(typeof conduct.memory[key], 'number', item.id + ' ' + key);
    // Stronger than its species (or its person type).
    assert.ok(legend.health > 1 && legend.damage > 1 && legend.honor >= 1, item.id);
    // Look and trophy.
    assert.ok(spec.look.scale > 1 && spec.look.scale <= 1.6 && HEX.test(spec.look.tint), item.id);
    assert.ok(spec.trophy.length > 3, item.id);
  }
  assert.equal(ids.size, 14);
});

test('the animal legendaries stand on species of the living world; the human one on a person type', () => {
  for (const [id, spec] of Object.entries(routines.legendaries)) {
    const legend = legendOf(id);
    assert.ok(legend, id);
    if (spec.person) { assert.ok(living.people.types[spec.person.type]?.armed, id); assert.ok(!living.people.types[spec.person.type].child && !living.people.types[spec.person.type].minor, id); assert.equal(legend.kind, 'human'); }
    else assert.ok(living.species[legend.species], id + ' ' + legend.species);
  }
});

test('the routine: territory in its hours, at rest at its den outside them, the memory wins after escapes', () => {
  const spec = routines.legendaries['cendre'];
  assert.deepEqual(T.islesLegendaryPlaceV1('cendre', 22, null, ''), {zone: mind.minds.cendre.zones[0], moved: false, resting: false, phase: null});
  assert.deepEqual(T.islesLegendaryPlaceV1('cendre', 2, null, ''), {zone: mind.minds.cendre.zones[0], moved: false, resting: false, phase: null});
  assert.deepEqual(T.islesLegendaryPlaceV1('cendre', 12, null, ''), {zone: spec.routine.den, moved: false, resting: true, phase: 'gite'});
  // Escaped often enough: the new territory of lot C, at any hour.
  const memory = {cendre: {met: 2, wounded: 0, escaped: 1, zone: '1N.4', day: 1}};
  const moved = T.islesLegendaryPlaceV1('cendre', 12, memory, '');
  assert.equal(moved.moved, true); assert.equal(moved.resting, false); assert.equal(moved.phase, null);
  assert.equal(moved.zone, T.islesLegendaryZoneV1(T.ISLES_LEGENDARY_MIND_RULES_V1, 'cendre', memory, '').zone);
  // Always on the glacier.
  for (const hour of [0, 6, 12, 18, 23.5]) assert.equal(T.islesLegendaryPlaceV1('roi-des-glaces', hour, null, '').resting, false);
  assert.equal(T.islesLegendaryHoursV1([5, 10], 4.99), false); assert.equal(T.islesLegendaryHoursV1([5, 10], 5), true);
  assert.equal(T.islesLegendaryHoursV1([20, 5], 23), true); assert.equal(T.islesLegendaryHoursV1([20, 5], 12), false);
});

test('a legendary found at its den starts at rest and wakes into its conduct, ruses told in words', () => {
  const animal = {id: 'leg:cendre', group: 'leg:cendre', species: 'lion', label: 'Cendre', honor: 1, damage: 30, speed: 7.5, temper: 'hunter', active: 'nuit',
    swims: false, waterOnly: false, flies: false, x: 0, y: 0, z: 0, yaw: 0, homeX: 0, homeZ: 0, goalX: 0, goalZ: 0, health: 400, maxHealth: 400, state: 'idle',
    airborne: false, altitude: 0, hurt: false, struck: false, dead: false, timer: 0, alarm: 0, attackTimer: 0, turn: 1, prey: null, migrate: 0, legendary: 'cendre'};
  const fauna = {seed: 1, rng: 1, minutes: 0, lastClock: null, scanTimer: 1e9, scanCell: '', cells: {}, killed: {}, animals: [animal]};
  let state = {}, phases = [];
  for (let i = 0; i < 80; i++) {
    const step = T.stepIslesLegendaryMindV1({fauna, hunter: {x: 0, z: Math.max(4, 40 - i * 0.6)}, memory: null, state, day: 0, startOf: () => 'gite', dt: 0.1});
    state = step.state; phases.push(state.cendre.phase);
  }
  assert.equal(phases[0], 'gite');
  assert.ok(phases.includes('rode') || phases.includes('rugit'), phases.join(','));
  // Without a routine start: its start phase, as in lot C.
  const fresh = T.stepIslesLegendaryMindV1({fauna, hunter: {x: 0, z: 200}, memory: null, state: {}, day: 0, startOf: () => 'nope', dt: 0.1});
  assert.equal(fresh.state.cendre.phase, mind.minds.cendre.start);
  assert.match(T.islesLegendaryRuseNoteV1('cendre', 'Cendre', 'feinte'), /^Cendre, une ruse : .*rompre/);
  assert.equal(T.islesLegendaryRuseNoteV1('cendre', 'Cendre', 'charge'), null);
  assert.match(T.islesLegendaryDenNoteV1('Cendre', 'Banlieue figée'), /Cendre.*Banlieue figée/);
});

test('the look of a legendary over its species', () => {
  assert.deepEqual(T.islesLegendaryLookV1('molosse-de-l-abattoir'), routines.legendaries['molosse-de-l-abattoir'].look);
  assert.equal(T.islesLegendaryLookV1('chien-de-garde'), null);
  assert.equal(T.islesLegendaryLookV1(undefined), null);
});

test('the human legendary of Calder: met, wounded, broken off and escaped, once each per appearance', () => {
  const base = {persons: [], hunter: {x: 0, z: 0}, memory: null, state: {}, names: {'boucher-de-calder': 'Le Boucher de Calder'}, day: 3};
  const near = T.stepIslesLegendaryPersonsV1({...base, persons: [{id: 'boucher-de-calder', x: 0, z: 30, health: 300, maxHealth: 300, dead: false}]});
  assert.equal(near.memory['boucher-de-calder'].met, 1); assert.equal(near.changed, true);
  assert.match(near.notes[0], /Boucher/);
  const again = T.stepIslesLegendaryPersonsV1({...base, memory: near.memory, state: near.state, persons: [{id: 'boucher-de-calder', x: 0, z: 25, health: 60, maxHealth: 300, dead: false}]});
  assert.equal(again.memory['boucher-de-calder'].met, 1, 'une rencontre par apparition');
  assert.equal(again.memory['boucher-de-calder'].wounded, 1);
  assert.deepEqual(again.flee, ['boucher-de-calder']);
  const gone = T.stepIslesLegendaryPersonsV1({...base, memory: again.memory, state: again.state, persons: []});
  assert.equal(gone.memory['boucher-de-calder'].escaped, 1);
  // Dead: no escape counted.
  const dead = T.stepIslesLegendaryPersonsV1({...base, memory: again.memory, state: again.state, persons: [{id: 'boucher-de-calder', x: 0, z: 25, health: 0, maxHealth: 300, dead: true}]});
  assert.equal(dead.memory['boucher-de-calder'].escaped, 0);
  // A second appearance: recognised.
  const later = T.stepIslesLegendaryPersonsV1({...base, memory: gone.memory, persons: [{id: 'boucher-de-calder', x: 0, z: 10, health: 300, maxHealth: 300, dead: false}]});
  assert.match(later.notes[0], /reconnaît/);
});

test('the Bible list of islesStoryV2 names a legendary on each of the fourteen islands', () => {
  const list = story.legendaries.list;
  for (const island of ISLANDS) assert.ok(list.some(item => item.island === island), island);
  for (const item of list) assert.ok(item.text && item.condition && item.name, item.id);
  const held = T.islesIslandLegendariesV1();
  for (const island of ISLANDS) assert.ok(list.some(item => item.island === island && (item.id === held[island].id || item.existing === held[island].id)), island + ' ' + held[island].id);
});
