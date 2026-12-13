// Wiring of the residents and the traffic into the play (islesVieResidentsV1, islesVieTrafficV1): children never hurt,
// what a child sees costs honour and brings the highest alert, notoriety kept in the profile, residents bound to the people,
// the road window read around the hunter and its cars, and the boats of the sea.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesVieResidentsV1";
export * from "./app/game/isles/islesVieTrafficV1";
export {createIslesPeopleV1, damageIslesPeopleV1, islesPeopleChildV1} from "./app/game/isles/islesPeopleV1";
export {migrateIslesProfileV1} from "./app/game/isles/islesSaveV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const V = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name, 'utf8'));
const living = await json('islesLivingWorldV1.json'), residents = await json('islesResidentsV1.json'), traffic = await json('islesTrafficV1.json');
const peopleRules = living.people;
const person = (id, type, x, z, extra = {}) => ({id, type, label: type, x, z, health: 60, dead: false, seeing: false, ...extra});

test('children are typed as such and no blow ever wounds them', () => {
  for (const id of ['lyceen', 'enfant']) {
    assert.equal(V.islesPeopleChildV1(peopleRules, id), true, id);
    assert.equal(peopleRules.types[id].armed, false, id);
  }
  assert.equal(V.islesPeopleChildV1(peopleRules, 'touriste'), false);
  const state = {...V.createIslesPeopleV1(4), people: [person('p1', 'enfant', 0, 0), person('p2', 'lyceen', 2, 0)]};
  for (const id of ['p1', 'p2']) {
    const hit = V.damageIslesPeopleV1(state, peopleRules, id, 500, {blade: true});
    assert.equal(hit.state, state, id + ' untouched');
    assert.equal(hit.killed, false);
  }
});

test('a child who sees the hunter, or an adult killed before a child, costs honour and brings the highest alert', () => {
  const alertMax = peopleRules.alert.max;
  const people = [person('c', 'enfant', 3, 0, {seeing: true}), person('a', 'touriste', 4, 0)];
  const seen = V.islesVieChildWitnessV1(residents, people, peopleRules.types, {kind: 'chasseur-vu', x: 0, z: 0}, alertMax);
  assert.ok(seen, 'a child saw');
  assert.equal(seen.alertLevel, alertMax);
  // A child looking away has not seen the hunter.
  assert.equal(V.islesVieChildWitnessV1(residents, [{...people[0], seeing: false}], peopleRules.types, {kind: 'chasseur-vu', x: 0, z: 0}, alertMax), null);
  const before = V.islesVieChildWitnessV1(residents, [{...people[0], seeing: false}], peopleRules.types, {kind: 'tue-devant', x: 1, z: 0}, alertMax);
  assert.ok(before && before.alertLevel === alertMax, 'a kill before a child');
  let state = V.createIslesVieResidentsV1();
  const scared = V.islesVieWitnessV1(state, residents, 'calder', 'enfant-effraye', 600, alertMax);
  assert.ok(scared.outcome.honor < 0, 'honour lost: ' + scared.outcome.honor);
  const killed = V.islesVieWitnessV1(scared.state, residents, 'calder', 'adulte-tue-devant-enfant', 610, alertMax);
  assert.ok(killed.outcome.honor < scared.outcome.honor, 'a kill before a child costs more');
  state = killed.state;
  assert.notEqual(V.islesVieNotorietyTextV1(state, residents, 'calder', 'Calder', 0), V.islesVieNotorietyTextV1(V.createIslesVieResidentsV1(), residents, 'calder', 'Calder', 0));
});

test('what the islands know of the hunter is kept in the profile and older profiles stay valid', () => {
  let state = V.createIslesVieResidentsV1();
  for (let i = 0; i < 6; i++) state = V.islesVieWitnessV1(state, residents, 'calder', 'temoignage', 60 * i, 3).state;
  state = {...state, deceased: {'r-1': 2}};
  const saved = V.exportIslesVieResidentsV1(state);
  assert.deepEqual(V.migrateIslesVieResidentsV1(JSON.parse(JSON.stringify(saved))), saved);
  assert.equal(V.migrateIslesVieResidentsV1({notoriety: 'x'}), null);
  const restored = V.createIslesVieResidentsV1(saved);
  assert.equal(V.islesVieNotorietyTextV1(restored, residents, 'calder', 'Calder', 1), V.islesVieNotorietyTextV1(state, residents, 'calder', 'Calder', 1));
  // A bound resident killed stays dead; an anonymous person leaves no trace.
  const bound = {...restored, bound: {p9: 'r-7'}};
  assert.equal(V.islesVieResidentDiedV1(bound, 'p9', 3.4).deceased['r-7'], 3);
  assert.equal(V.islesVieResidentDiedV1(bound, 'p8', 3), bound);
});

test('the notoriety of an island bends the alarms of its people', () => {
  let state = V.createIslesVieResidentsV1();
  for (let i = 0; i < 12; i++) state = V.islesVieWitnessV1(state, residents, 'calder', i % 2 ? 'civil-tue' : 'video', 30 * i, 3).state;
  const bent = V.islesViePeopleRulesV1(state, residents, 'calder', peopleRules);
  // An island that has never heard of the hunter is slower to call than one that fears him.
  const fresh = V.islesViePeopleRulesV1(V.createIslesVieResidentsV1(), residents, 'calder', peopleRules);
  assert.ok(bent.perception.reportSeconds < fresh.perception.reportSeconds, bent.perception.reportSeconds + ' < ' + fresh.perception.reportSeconds);
  assert.ok(bent.alert.decaySeconds >= fresh.alert.decaySeconds);
});

/** A drawn crossing of two wide streets (as in isles-traffic-map-v1) on a 200 × 200 map of 2 m tiles. */
function drawn(tx, tz) {
  const ew = tz >= 97 && tz < 103, ns = tx >= 97 && tx < 103;
  return ew || ns ? {kind: 'road', height: 0, mark: 3} : {kind: 'grass', height: 0};
}

test('the road window is read around the hunter, carries cars on the carriageway and is read again when he goes away', () => {
  const rules = traffic.road, map = {tileMeters: 2, width: 200, depth: 200, sample: drawn};
  let road = V.createIslesVieRoadV1(), events = [];
  for (let i = 0; i < 120; i++) {
    const step = V.stepIslesVieRoadV1(road, rules, map, {x: 200, z: 200}, {seed: 11, hour: 17, dt: rules.stepSeconds});
    road = step.road; events.push(...step.events);
  }
  assert.equal(road.readings, 1);
  assert.ok(road.graph.edges.length >= 4, 'four arms');
  const cars = V.islesVieRoadViewV1(road, rules, {x: 200, z: 200});
  assert.ok(cars.length > 0, 'cars at rush hour');
  for (const car of cars) assert.equal(drawn(Math.floor(car.x / 2), Math.floor(car.z / 2)).kind, 'road', car.id + ' on the road');
  assert.ok(V.islesVieRoadSignalsV1(road, rules, {x: 200, z: 200}).length >= 4, 'the junction of two wide streets has lights');
  // Far from the town: nothing drawn, and the window moves with the hunter.
  assert.equal(V.islesVieRoadViewV1(road, rules, {x: 1000, z: 1000}).length, 0);
  road = V.stepIslesVieRoadV1(road, rules, map, {x: 200 + rules.window.rebuildMeters + 5, z: 200}, {seed: 11, hour: 17, dt: rules.stepSeconds}).road;
  assert.equal(road.readings, 2);
  // Same seed, same steps: same traffic.
  let again = V.createIslesVieRoadV1();
  for (let i = 0; i < 120; i++) again = V.stepIslesVieRoadV1(again, rules, map, {x: 200, z: 200}, {seed: 11, hour: 17, dt: rules.stepSeconds}).road;
  assert.deepEqual(V.islesVieRoadViewV1(again, rules, {x: 200, z: 200}), cars);
});

test('the sea of a world is found again for the same seed, with the same boats and caches of its own (ISLES-VIE-PERF)', () => {
  const rules = traffic.sea, ids = [...new Set(rules.fleet.flatMap(g => [g.home, g.to]).filter(id => id && id !== 'large'))];
  const place = id => ids.includes(id) ? {x: ids.indexOf(id) * 3000, z: -50, label: id} : null;
  let reads = 0;
  const floats = (x, z) => { reads++; return z >= 0 && !(x > 2000 && x < 2600 && z < 1800); };
  const env = {weatherAt: () => 'clair'}, seed = 4242;
  const once = V.createIslesVieSeaV1(rules, place, seed, floats);
  const first = V.createIslesVieSeaBuildV1(rules, place, seed, floats);
  let built = null, ticks = 0;
  while (!(built = first.step(0.5, () => ticks++)));
  assert.deepEqual(V.islesVieBoatsV1(built, env, 30, {x: 3000, z: 500}, 1e6), V.islesVieBoatsV1(once, env, 30, {x: 3000, z: 500}, 1e6));
  reads = 0;
  const again = V.createIslesVieSeaBuildV1(rules, place, seed, floats).step(0);
  assert.ok(again, 'the second game of the same world has its sea at once');
  assert.equal(reads, 0, 'no way is looked for again');
  assert.equal(again.floats, floats);
  assert.notEqual(again.memo, built.memo);
  assert.deepEqual(V.islesVieBoatsV1(again, env, 30, {x: 3000, z: 500}, 1e6), V.islesVieBoatsV1(once, env, 30, {x: 3000, z: 500}, 1e6));
  let tick = 0;
  assert.equal(V.createIslesVieSeaBuildV1(rules, place, seed + 1, floats).step(0, () => tick++), null, 'another seed is built anew, a boat at a time');
});
