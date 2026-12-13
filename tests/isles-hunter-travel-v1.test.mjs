import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterTravelV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const V = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesHunterTravelV1.json', 'utf8'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const cordon = JSON.parse(await readFile('app/game/data/islesCordonV1.json', 'utf8'));
const bibleWorld = JSON.parse(await readFile('app/game/data/islesBibleWorldV1.json', 'utf8'));
const nihon = JSON.parse(await readFile('app/game/data/islesBibleWorldNihonV1.json', 'utf8'));
const C = rules.call, HOME = 'verdant-chutes', FAR = 'frost-baleiniere';
const known = [HOME, FAR, 'calder-toit'];
const here = (more = {}) => ({timeSeconds: 100, x: 50, z: 60, island: 'verdant', openSky: true, alert: 0, busy: false, lairTier: 1, ...more});
const call = (more, state = V.createIslesHunterTravelV1(), discovered = known) => V.callIslesHunterShipV1(state, rules, here(more), discovered);
/** The ship landed beside the hunter at second 100 + arrival. */
function landed() {
  const called = call().state;
  const out = V.stepIslesHunterTravelV1(called, rules, {timeSeconds: called.untilSeconds, alert: 0});
  assert.deepEqual(out.events, [{type: 'landed', x: 50, z: 60}]);
  return out.state;
}

test('every lair of the data stands in a zone of its island, and the lair already in the game is one of them', () => {
  const zones = new Map();
  for (const island of [...source.islands, source.chain]) for (const zone of island.zones) zones.set(zone.id, island.id);
  // Zones the archipelago data does not hold yet: the islets and Nihon, anchored by the Bible world data.
  for (const [id, zone] of Object.entries(bibleWorld.zones)) if (zone.role === 'islet') zones.set(id, zone.island);
  for (const zone of nihon.island.zones) zones.set(zone.id, nihon.island.id);
  assert.equal(new Set(rules.lairs.map(lair => lair.id)).size, rules.lairs.length);
  for (const lair of rules.lairs) assert.equal(zones.get(lair.zone), lair.island, lair.id);
  for (const id of Object.keys(cordon.lairStages)) assert.ok(rules.lairs.some(lair => lair.id === id), id);
  assert.equal(new Set(rules.lairs.map(lair => lair.island)).size, rules.lairs.length, 'un repaire par île');
});

test('the ship never goes to Calder nor to Ironhook', () => {
  assert.deepEqual(rules.forbiddenIslands.sort(), ['calder', 'ironhook']);
  assert.ok(!rules.lairs.some(lair => lair.island === 'ironhook'));
  assert.deepEqual(V.islesHunterTravelDestinationsV1(rules, known).map(lair => lair.id), [HOME, FAR]);
  assert.deepEqual(V.islesHunterTravelDestinationsV1(rules, rules.lairs.map(lair => lair.id)).filter(lair => rules.forbiddenIslands.includes(lair.island)), []);
  assert.equal(call({island: 'calder'}).accepted, false);
  assert.equal(call({island: 'ironhook'}).accepted, false);
  assert.equal(call({island: null}).accepted, false, 'pas sur l’eau');
});

test('the ship is called under an open sky, without alert, by a hunter who knows a lair', () => {
  assert.equal(call({openSky: false}).accepted, false);
  assert.equal(call({alert: C.maxAlert + 1}).accepted, false);
  assert.equal(call({busy: true}).accepted, false);
  assert.equal(call({}, undefined, []).accepted, false);
  assert.equal(call({}, undefined, ['calder-toit']).accepted, false);
  const out = call();
  assert.ok(out.accepted);
  assert.equal(out.state.phase, 'called');
  assert.equal(out.state.untilSeconds, 100 + C.arrivalSeconds);
  assert.equal(call({}, out.state).accepted, false, 'déjà en route');
});

test('a larger lair brings the ship sooner, never under the floor', () => {
  assert.equal(V.islesHunterShipArrivalSecondsV1(rules, 1), C.arrivalSeconds);
  let last = Infinity;
  for (let tier = 1; tier <= 10; tier++) {
    const seconds = V.islesHunterShipArrivalSecondsV1(rules, tier);
    assert.ok(seconds <= last && seconds >= C.minArrivalSeconds);
    last = seconds;
  }
  assert.equal(V.islesHunterShipArrivalSecondsV1(rules, 1000), C.minArrivalSeconds);
  assert.equal(V.islesHunterShipArrivalSecondsV1(rules, NaN), C.arrivalSeconds);
});

test('the ship lands, waits, and leaves alone when nobody boards', () => {
  const called = call().state;
  assert.deepEqual(V.stepIslesHunterTravelV1(called, rules, {timeSeconds: called.untilSeconds - 1, alert: 0}), {state: called, events: []});
  const state = landed();
  assert.ok(V.islesHunterShipOpenV1(state, rules, {x: 50 + C.boardMeters, z: 60}));
  assert.equal(V.islesHunterShipOpenV1(state, rules, {x: 50 + C.boardMeters + 1, z: 60}), false);
  const gone = V.stepIslesHunterTravelV1(state, rules, {timeSeconds: state.untilSeconds, alert: 0});
  assert.deepEqual(gone.events, [{type: 'left', why: 'wait'}]);
  assert.equal(gone.state.phase, 'idle');
  assert.equal(call({timeSeconds: gone.state.readyAtSeconds - 1}, gone.state).accepted, false);
  assert.ok(call({timeSeconds: gone.state.readyAtSeconds}, gone.state).accepted);
});

test('an alert sends the ship away before the flight, never during it', () => {
  const called = call().state;
  assert.deepEqual(V.stepIslesHunterTravelV1(called, rules, {timeSeconds: 101, alert: C.maxAlert + 1}).events, [{type: 'left', why: 'alert'}]);
  assert.deepEqual(V.stepIslesHunterTravelV1(landed(), rules, {timeSeconds: 150, alert: C.maxAlert + 1}).events, [{type: 'left', why: 'alert'}]);
  const state = landed();
  const flying = V.boardIslesHunterShipV1(state, rules, {timeSeconds: 150, x: 50, z: 60, to: FAR, km: 10, discovered: known}).state;
  assert.deepEqual(V.stepIslesHunterTravelV1(flying, rules, {timeSeconds: 151, alert: 5}).events, []);
});

test('boarding flies the hunter to a discovered lair in a time that grows with the distance', () => {
  const state = landed(), at = {timeSeconds: 150, x: 50, z: 60, km: 10, discovered: known};
  assert.equal(V.boardIslesHunterShipV1(V.createIslesHunterTravelV1(), rules, {...at, to: FAR}).accepted, false);
  assert.equal(V.boardIslesHunterShipV1(state, rules, {...at, x: 50 + C.boardMeters + 1, to: FAR}).accepted, false);
  assert.equal(V.boardIslesHunterShipV1(state, rules, {...at, to: 'calder-toit'}).accepted, false);
  assert.equal(V.boardIslesHunterShipV1(state, rules, {...at, to: 'ember-tunnel'}).accepted, false, 'repaire non découvert');
  const out = V.boardIslesHunterShipV1(state, rules, {...at, to: FAR});
  assert.ok(out.accepted);
  assert.equal(out.state.untilSeconds, 150 + rules.flight.baseSeconds + rules.flight.secondsPerKm * 10);
  assert.ok(V.islesHunterFlightSecondsV1(rules, 20) > V.islesHunterFlightSecondsV1(rules, 10));
  assert.ok(V.islesHunterShipOpenV1(out.state, rules, {x: 0, z: 0}), 'à bord, la salle des trophées est ouverte');
  assert.deepEqual(V.stepIslesHunterTravelV1(out.state, rules, {timeSeconds: out.state.untilSeconds - 1, alert: 0}).events, []);
  const arrived = V.stepIslesHunterTravelV1(out.state, rules, {timeSeconds: out.state.untilSeconds, alert: 0});
  assert.deepEqual(arrived.events, [{type: 'arrived', lair: rules.lairs.find(lair => lair.id === FAR)}]);
  assert.equal(arrived.state.phase, 'idle');
  assert.equal(arrived.state.readyAtSeconds, out.state.untilSeconds + C.cooldownSeconds);
});

test('a flight is never kept across sessions', () => {
  assert.deepEqual(V.normalizeIslesHunterTravelV1({phase: 'flying', to: FAR, readyAtSeconds: 500}), {...V.createIslesHunterTravelV1(), readyAtSeconds: 500});
  for (const raw of [null, 'x', {readyAtSeconds: 'soon'}]) assert.deepEqual(V.normalizeIslesHunterTravelV1(raw), V.createIslesHunterTravelV1());
});
