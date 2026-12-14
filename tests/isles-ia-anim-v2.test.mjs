// Story ISLES-IA-ANIM-2: cover takes part of the blows, armed searchers share the ground, the animals hear, smell and track the
// hunter, bosses telegraph their attacks, new silhouettes for the animals that were blocks; minors stay out of every rule.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesActorPoseV1";
export * from "./app/game/isles/islesActorSensesV2";
export * from "./app/game/isles/islesPeopleTacticsV1";
export * from "./app/game/isles/islesLivingLookV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const motion2 = JSON.parse(await readFile('app/game/data/islesActorMotionV2.json', 'utf8'));
const lookJson = JSON.parse(await readFile('app/game/data/islesLivingLookV1.json', 'utf8'));
const mode = await readFile('app/game/IslesModeV1.tsx', 'utf8');

const W = 200, TILE = 2;
const kinds = new Array(W * W).fill('grass'), heights = new Float32Array(W * W);
const map = {id: 'meadow', name: 'meadow', width: W, depth: W, tileMeters: TILE, kinds, heights, markers: {}};
const peopleWorld = {map, sites: [], placeAt: () => ({islandId: 'nowhere', island: 'nowhere', zone: null})};
const faunaWorld = {map, sites: [], placeAt: () => ({islandId: 'nowhere'}), tileAt: (tx, tz) => ({kind: map.kinds[tz * W + tx] ?? 'water', height: map.heights[tz * W + tx] ?? -1, base: 0})};
const NOON = {hour: 12, day: 0}, CLEAR = {humanSight: 1, noiseCover: 0};
const plain = {...living.people, islands: {}};
const second = F.islesPeopleWithReactionsV2(plain);
const hunter = (x, z, more = {}) => ({x, y: 0, z, cloaked: false, moving: false, ...more});

function person(id, type, x, z, more = {}) {
  const kind = living.people.types[type];
  return {id, group: 'test', type, label: kind.label, model: type, role: kind.armed ? 'armed' : 'civil', armed: !!kind.armed, responder: false, period: null,
    x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, lastX: x, lastZ: z, health: kind.health, maxHealth: kind.health, state: 'idle', dead: false,
    serial: 0, bodySeen: 0, struck: false, seeing: false, seen: 0, unseen: 0, timer: 5, mind: 0, fireTimer: 0, reportTimer: 0, lookTimer: 0, turn: 1,
    aboard: null, seatAlong: 0, seatAcross: 0, aboardOpen: false, driver: false, provoked: null, ...more};
}
const crowd = people => ({...F.createIslesPeopleV1(7), settled: true, people});
const byId = (state, id) => state.people.find(p => p.id === id);
const armedType = Object.entries(living.people.types).find(([, t]) => t.armed && !t.dog && !t.minor && !t.child)[0];

test('cover takes part of a ranged blow, never of a blade; the first pass is unchanged', () => {
  const cover = motion2.people.coverDamage;
  assert.equal(F.islesCoverDamageFactorV2('hide', cover), cover.hide);
  assert.equal(F.islesCoverDamageFactorV2('peek', cover), cover.peek);
  assert.equal(F.islesCoverDamageFactorV2('cover', cover), cover.cover);
  assert.equal(F.islesCoverDamageFactorV2(undefined, cover), 1);
  assert.equal(F.islesCoverDamageFactorV2('hide', cover, true), 1, 'a blade at arm\'s length');
  assert.ok(cover.hide < cover.peek && cover.peek < cover.cover && cover.cover < 1);
  const max = living.people.types[armedType].health;
  const state = crowd([person('a', armedType, 100, 100, {react: 'hide'}), person('b', armedType, 110, 100)]);
  const hidden = F.damageIslesPeopleV1(state, second, 'a', 10), open = F.damageIslesPeopleV1(state, second, 'b', 10);
  assert.equal(byId(hidden.state, 'a').health, max - 10 * cover.hide);
  assert.equal(byId(open.state, 'b').health, max - 10);
  assert.equal(byId(F.damageIslesPeopleV1(state, second, 'a', 10, {blade: true}).state, 'a').health, max - 10);
  assert.equal(byId(F.damageIslesPeopleV1(state, plain, 'a', 10).state, 'a').health, max - 10, 'without reactionsV2: as before');
});

test('minors and children: never wounded, never searchers, whatever the second pass does', () => {
  const minors = Object.entries(living.people.types).filter(([, t]) => t.minor || t.child).map(([id]) => id);
  assert.ok(minors.includes('lyceen'));
  for (const type of minors) {
    const state = crowd([person('kid', type, 100, 100, {react: 'hide'})]);
    for (const rules of [plain, second]) {
      const hit = F.damageIslesPeopleV1(state, rules, 'kid', 999);
      assert.equal(hit.killed, false); assert.equal(hit.state, state);
      assert.equal(F.islesPeopleMinorV1(rules, type), true);
      assert.equal(living.people.types[type].armed ?? false, false, type + ' is never armed');
    }
  }
  // A minor is never counted in a search team (only the armed are).
  const slot = F.islesTeamSearchSlotV2([{id: 'kid', armed: false, dead: false, state: 'search', lastX: 0, lastZ: 0}, {id: 'cop', armed: true, dead: false, state: 'search', lastX: 0, lastZ: 0}],
    {id: 'cop', lastX: 0, lastZ: 0}, motion2.people.teamSearch);
  assert.deepEqual(slot, {index: 0, count: 1});
});

test('armed searchers around the same point each search their own sector', () => {
  const team = motion2.people.teamSearch, at = {lastX: 50, lastZ: 50, armed: true, dead: false, state: 'search'};
  const people = ['c', 'a', 'b'].map(id => ({id, ...at})).concat([{id: 'far', ...at, lastX: 500}]);
  const slots = ['a', 'b', 'c'].map(id => F.islesTeamSearchSlotV2(people, {id, lastX: 50, lastZ: 50}, team));
  assert.deepEqual(slots, [{index: 0, count: 3}, {index: 1, count: 3}, {index: 2, count: 3}]);
  for (const roll of [0, 0.3, 0.99]) {
    const angles = slots.map(slot => F.islesTeamSearchAngleV2(slot, roll));
    angles.forEach((angle, i) => { assert.ok(angle >= i * 2 * Math.PI / 3 - 1e-9 && angle <= (i + 1) * 2 * Math.PI / 3 + 1e-9); });
  }
  assert.equal(F.islesTeamSearchAngleV2({index: 0, count: 1}, 0.4), 0.4 * Math.PI * 2, 'alone: the draw of the first pass');
  // In the step: two searchers that lost the hunter at the same point head for different sides of it.
  const start = crowd([person('s1', armedType, 100, 100, {state: 'search', mind: 30, timer: 0, lastX: 100, lastZ: 100, yaw: Math.PI}),
    person('s2', armedType, 101, 100, {state: 'search', mind: 30, timer: 0, lastX: 100, lastZ: 100, yaw: Math.PI})]);
  // First the look around at the end of the current leg, then the next leg.
  let out = start;
  for (let i = 0; i < 18; i++) out = F.stepIslesPeopleV1(out, second, peopleWorld, hunter(100, 150, {cloaked: true}), NOON, CLEAR, 0.1).state;
  const a1 = Math.atan2(byId(out, 's1').goalX - 100, byId(out, 's1').goalZ - 100), a2 = Math.atan2(byId(out, 's2').goalX - 100, byId(out, 's2').goalZ - 100);
  const norm = a => (a + 2 * Math.PI) % (2 * Math.PI);
  assert.ok(norm(a1) <= Math.PI + 1e-9, 's1 searches the first half: ' + norm(a1));
  assert.ok(norm(a2) >= Math.PI - 1e-9, 's2 searches the second half: ' + norm(a2));
});

test('the people of the cities of the reverse hunt carry the reactions of both passes', () => {
  assert.match(mode, /const reversePeople = islesPeopleWithReactionsV2\(livingJson\.people/);
  assert.match(mode, /const peopleRules = islesPeopleWithReactionsV2\(/);
  assert.match(mode, /islesFaunaWithSensesV2\(islesFaunaWithBehaviourV1\(/);
  // A struck townsman with those rules flinches, then runs.
  let state = F.damageIslesPeopleV1(crowd([person('t', 'employe', 100, 100, {yaw: Math.PI})]), second, 't', 1).state;
  for (let i = 0; i < 2; i++) state = F.stepIslesPeopleV1(state, second, peopleWorld, hunter(100, 134), NOON, CLEAR, 0.1).state;
  assert.equal(byId(state, 't').react, 'flinch');
});

test('senses of the animals: steps, smell carried by the wind, the trail', () => {
  const s = motion2.fauna;
  assert.equal(F.islesFaunaStepsReachV2(s, {moving: false, cloaked: false}, 0), 0);
  assert.equal(F.islesFaunaStepsReachV2(s, {moving: true, cloaked: false}, 0), s.stepsMeters);
  assert.equal(F.islesFaunaStepsReachV2(s, {moving: true, cloaked: true}, 0), s.stepsMeters * s.stepsCloakedFactor);
  assert.equal(F.islesFaunaStepsReachV2(s, {moving: true, cloaked: false}, 1), 0, 'a storm drowns the steps');
  const h = {x: 0, z: 0, cloaked: false}, nose = {x: 0, z: 30};
  assert.equal(F.islesFaunaSmellReachV2(s, h, nose, null), s.smellMeters);
  assert.equal(F.islesFaunaSmellReachV2(s, h, nose, {x: 0, z: 1}), s.smellMeters * s.smellUpwindFactor, 'downwind of the hunter');
  assert.equal(F.islesFaunaSmellReachV2(s, h, nose, {x: 0, z: -1}), s.smellMeters * s.smellDownwindFactor, 'upwind of him');
  let trail = [];
  for (let i = 0; i < 40; i++) trail = F.islesTrailStepV2(trail, {x: i, z: 0}, i, s);
  assert.ok(trail.length <= s.trailPoints);
  assert.ok(trail.every((p, i) => i === 0 || Math.hypot(p.x - trail[i - 1].x, p.z - trail[i - 1].z) >= s.trailEveryMeters));
  assert.equal(F.islesTrailStepV2(trail, {x: 39, z: 0}, 39 + s.trailSeconds + 1, s).length, 1, 'stale points dropped');
  assert.equal(F.islesTrailUnderV2(trail, {x: 39, z: 40}, s), null);
  assert.equal(F.islesTrailUnderV2(trail, {x: trail[3].x, z: 1}, s).head, trail[trail.length - 1]);
});

const faunaRules = senses => ({species: living.species, islands: {}, ...(senses ? {sensesV2: motion2.fauna} : {})});
function animal(id, species, x, z, more = {}) {
  const s = living.species[species];
  return {id, group: id, species, label: s.label, honor: s.honor, damage: s.damage, speed: s.speed, temper: s.temper, active: 'jour et nuit',
    swims: false, waterOnly: false, flies: false, x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, health: s.health, maxHealth: s.health,
    state: 'idle', airborne: false, altitude: 0, hurt: false, struck: false, dead: false, timer: 5, alarm: 0, attackTimer: 0, turn: 1, prey: null, ...more};
}
function runFauna(rules, animals, seconds, player, weather = CLEAR, extra = {}) {
  let s = {...F.createIslesFaunaV1(3), animals, scanTimer: 1e9, scanCell: '0:0', ...extra};
  for (let t = 0; t < seconds - 1e-9; t += 0.1) {
    s = F.stepIslesFaunaV1({...s, scanTimer: 1e9, scanCell: Math.floor(player.x / 128) + ':' + Math.floor(player.z / 128)}, rules, faunaWorld, player, NOON, weather, 0.1).state;
  }
  return s;
}
const pick = temper => Object.entries(living.species).find(([, s]) => s.temper === temper && (temper !== 'hunter' || s.damage > 0))[0];

test('an animal downwind smells the hunter out of sight and sniffs toward him; upwind it does not', () => {
  const id = pick('flee'), player = hunter(200, 236);
  const down = runFauna(faunaRules(true), [animal('p', id, 200, 200)], 0.3, player, {...CLEAR, wind: {x: 0, z: -1}}).animals[0];
  assert.equal(down.act, 'sniff'); assert.ok(down.alarm > 0);
  assert.ok(Math.abs(down.yaw) < 1e-6, 'it faces the hunter');
  const up = runFauna(faunaRules(true), [animal('p', id, 200, 200)], 0.3, player, {...CLEAR, wind: {x: 0, z: 1}}).animals[0];
  assert.notEqual(up.act, 'sniff'); assert.equal(up.alarm, 0);
  const off = runFauna(faunaRules(false), [animal('p', id, 200, 200)], 0.3, player, {...CLEAR, wind: {x: 0, z: -1}}).animals[0];
  assert.equal(off.alarm, 0, 'without sensesV2: as before');
  const pose = F.islesAnimalPoseV1({state: 'alert', dead: false, airborne: false, act: 'sniff'});
  assert.ok(pose.lean < 0 && pose.stride === 0);
});

test('a predator that crosses a fresh trail follows it toward the hunter', () => {
  const id = pick('hunter'), player = hunter(200, 330);
  const trail = [{x: 200, z: 201, at: -2}, {x: 200, z: 230, at: -1}];
  const s = runFauna(faunaRules(true), [animal('w', id, 200, 200)], 1, player, CLEAR, {trailV2: trail});
  const w = s.animals[0];
  assert.equal(w.act, 'track'); assert.ok(w.z > 201, 'it walks along the trail: ' + w.z);
  assert.equal(F.islesAnimalPoseV1({state: 'wander', dead: false, airborne: false, act: 'track'}).lean > 0.3, true);
  const off = runFauna(faunaRules(false), [animal('w', id, 200, 200)], 1, player, CLEAR, {trailV2: trail}).animals[0];
  assert.notEqual(off.act, 'track');
});

test('boss telegraph: grows as the blow comes; its tone fades with distance', async () => {
  assert.equal(F.islesBossTelegraphV2(null, 0.3, 0.55), 0);
  assert.equal(F.islesBossTelegraphV2('slam', 0, 0.55), 1);
  assert.ok(F.islesBossTelegraphV2('slam', 0.5, 0.55) < F.islesBossTelegraphV2('slam', 0.1, 0.55));
  assert.ok(F.islesBossTelegraphV2('slam', 0.55, 0.55) >= 0.15);
  const t = motion2.telegraph;
  assert.ok(F.islesBossTelegraphGainV2(1) > F.islesBossTelegraphGainV2(40));
  assert.equal(F.islesBossTelegraphGainV2(t.sound.maxMeters), 0);
  assert.match(mode, /telegraph: islesBossTelegraphV2\(b\.windup/);
  assert.match(mode, /sound\.telegraph\(/);
  const audio = await readFile('app/game/isles/islesAudioEngineV1.ts', 'utf8');
  assert.match(audio, /telegraph\(dx: number, dz: number, yaw: number, gain: number\)/);
});

test('the animals that were blocks have silhouettes with legs', () => {
  const rules = lookJson;
  const want = {renard: 'quadruped', chat: 'quadruped', rat: 'quadruped', lapin: 'quadruped', ecureuil: 'quadruped', ragondin: 'quadruped', tatou: 'quadruped',
    'renard-arctique': 'quadruped', salamandre: 'lizard', iguane: 'lizard', singe: 'primate', tortue: 'turtle', crabe: 'crab', raie: 'ray'};
  for (const [species, kind] of Object.entries(want)) assert.equal(F.islesAnimalLookV1(species, species + ':1', rules).shape.kind, kind, species);
  const blocks = Object.entries(rules.animals.species).filter(([, s]) => s.shape === 'small' || s.shape === 'flat').map(([id]) => id);
  assert.deepEqual(blocks, [], 'no species left as plain blocks');
});
