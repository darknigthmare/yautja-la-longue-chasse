import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesTrophyV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const T = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const free = JSON.parse(await readFile('app/game/data/islesFreeHuntV1.json', 'utf8'));
// The archipelago uses the trophy rules of the free hunt of Verdant.
const rules = {...free.trophy, deliveredBonus: free.honor.deliveredBonus};
const DT = 0.1;
const lion = {kind: 'lion', label: 'lion', honor: 28, place: '14.1 La savane'};
const body = {id: 'lion-1', x: 10, z: 10};
const at = (x, z, more = {}) => ({held: false, x, z, time: 0, atLair: false, worldSeconds: 1000, ...more});

function hold(state, seconds, input, bodies = [body]) {
  const events = []; let revealing = false;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    const out = T.stepIslesTrophyV1(state, rules, {...input, time: input.time + i * DT}, bodies, DT);
    state = out.state; events.push(...out.events); revealing ||= out.revealing;
  }
  return {state, events, revealing};
}

test('a trophy is taken by holding T beside a recorded kill for the time of the rules, and it reveals the hunter', () => {
  let state = T.recordIslesKillV1(T.createIslesTrophyStateV1(), body.id, lion);
  const short = hold(state, rules.seconds - 0.5, at(10.5, 10, {held: true}));
  assert.equal(short.state.carried.length, 0);
  assert.ok(short.revealing, 'prendre un trophée coupe le camouflage');
  const done = hold(state, rules.seconds + 0.2, at(10.5, 10, {held: true}));
  assert.equal(done.state.carried.length, 1);
  assert.deepEqual(done.events.map(event => event.type), ['taken']);
  assert.equal(done.state.carried[0].kind, 'lion');
  assert.equal(done.state.carried[0].honor, 28);
  // The same body gives only one trophy.
  const again = hold(done.state, rules.seconds + 0.2, at(10.5, 10, {held: true}));
  assert.equal(again.state.carried.length, 1);
  state = done.state;
});

test('letting go of T, or stepping away, starts again; an unrecorded body (a civilian) gives nothing', () => {
  const state = T.recordIslesKillV1(T.createIslesTrophyStateV1(), body.id, lion);
  const half = hold(state, rules.seconds / 2, at(10.5, 10, {held: true}));
  const released = T.stepIslesTrophyV1(half.state, rules, at(10.5, 10), [body], DT).state;
  assert.equal(released.taking, null);
  const far = hold(state, rules.seconds + 0.5, at(10 + rules.range + 1, 10, {held: true}));
  assert.equal(far.state.carried.length, 0);
  const civilian = hold(T.createIslesTrophyStateV1(), rules.seconds + 0.5, at(0.5, 0, {held: true}), [{id: 'civil', x: 0, z: 0}]);
  assert.equal(civilian.state.carried.length, 0, 'pas de trophée sur une personne non armée');
});

test('a lair keeps the carried trophies with the bonus of the delivery', () => {
  const state = hold(T.recordIslesKillV1(T.createIslesTrophyStateV1(), body.id, lion), rules.seconds + 0.2, at(10.5, 10, {held: true})).state;
  const out = T.stepIslesTrophyV1(state, rules, at(50, 50, {atLair: true}), [], DT);
  assert.deepEqual(out.events, [{type: 'delivered', count: 1, bonus: Math.round(28 * rules.deliveredBonus)}]);
  const delivered = T.deliverIslesTrophiesV1(out.state);
  assert.equal(delivered.trophies.length, 1);
  assert.equal(delivered.state.carried.length, 0);
  // Nothing carried: a lair gives nothing more.
  assert.deepEqual(T.stepIslesTrophyV1(delivered.state, rules, at(50, 50, {atLair: true}), [], DT).events, []);
});

test('a death drops the trophies where the hunter fell; they come back on contact, and are lost once the time is over', () => {
  const carrying = hold(T.recordIslesKillV1(T.createIslesTrophyStateV1(), body.id, lion), rules.seconds + 0.2, at(10.5, 10, {held: true})).state;
  const dropped = T.dropIslesTrophiesV1(carrying, rules, 30, 30, 100);
  assert.equal(dropped.carried.length, 0);
  assert.equal(dropped.drops.length, 1);
  const back = T.stepIslesTrophyV1(dropped, rules, at(30.5, 30, {time: 200}), [], DT);
  assert.deepEqual(back.events, [{type: 'picked', count: 1}]);
  assert.equal(back.state.carried.length, 1);
  const late = T.stepIslesTrophyV1(dropped, rules, at(0, 0, {time: 100 + rules.dropSeconds + 1}), [], DT);
  assert.deepEqual(late.events, [{type: 'lost', count: 1}]);
  assert.equal(late.state.drops.length, 0);
});

test('a trophy is only kept from a worthy prey: a kill without honour (a guard dog, a sheep) leaves nothing, a relic is kept', () => {
  let state = T.createIslesTrophyStateV1();
  state = T.recordIslesKillV1(state, 'dog-1', {kind: 'chien', label: 'chien', honor: 0, place: 'Calder'});
  assert.deepEqual(state.kills, {}, 'pas de trophée sur une proie indigne');
  state = T.recordIslesKillV1(state, 'lion-1', {kind: 'lion', label: 'lion', honor: 40, place: 'Tallgrass'});
  assert.ok('lion-1' in state.kills);
  state = T.recordIslesRelicV1(state, 'hale-mask', {kind: 'hale-mask', label: 'masque de Hale', honor: 0, place: 'Frost Isle'});
  assert.ok('hale-mask' in state.kills, 'un objet repris se garde sans honneur');
});
