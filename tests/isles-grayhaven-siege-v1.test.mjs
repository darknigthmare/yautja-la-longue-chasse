import assert from 'node:assert/strict';
import test from 'node:test';
import {load, json, zoneAt} from './isles-grayhaven-helpers.mjs';

const S = await load('app/game/isles/islesGrayhavenSiegeV1');
const R = await json('app/game/data/islesGrayhavenSiegeV1.json');
const SIEGE = await json('app/game/data/islesSiegeIronhookV1.json');
const ALTAR = zoneAt(R.altar);
const here = (ids, away = 3) => ids.map((id, i) => ({id, x: ALTAR.x + away + i, z: ALTAR.z}));
const run = (state, hunters, seconds, flags = [], dt = 0.5) => {
  const events = [];
  for (let t = 0; t < seconds / dt; t++) { const out = S.stepIslesGrayhavenSiegeSceneV1(R, SIEGE, state, {ready: true, hunters, altar: ALTAR, dt, flags}); state = out.state; events.push(...out.events); }
  return {state, events};
};

test('the data: scene I-SC-12 at the altar of Verdant, thirty seconds, the line of the Bible, and it opens the siege', () => {
  assert.equal(R.id, 'I-SC-12');
  assert.equal(R.opens, SIEGE.mission.id);
  assert.ok(ALTAR);
  assert.equal(R.beats.reduce((n, b) => n + b.seconds, 0), R.durationSeconds);
  assert.equal(R.durationSeconds, 30);
  const line = R.beats.find(b => b.kind === 'line');
  assert.equal(line.speaker, 'Sœur-de-Pierre');
  assert.equal(line.text, 'Ironhook garde des choses qui sont à nous. Des armes de nos morts. Allez les chercher, ensemble.');
  assert.doesNotMatch(line.soloText, /ensemble/);
  assert.equal(S.islesGrayhavenSiegeSceneReadyV1(R, {openMissions: ['I-SG-01'], flags: []}), true);
  assert.equal(S.islesGrayhavenSiegeSceneReadyV1(R, {openMissions: ['I-MP-02'], flags: []}), false);
  assert.equal(S.islesGrayhavenSiegeSceneReadyV1(R, {openMissions: ['I-SG-01'], flags: [R.done.flag]}), false);
});

test('the same form as the siege: alone or up to four hunters, the count and the places read from the rules of the siege', () => {
  assert.equal(S.islesGrayhavenSiegeSceneCoopV1(SIEGE, 1), false);
  assert.equal(S.islesGrayhavenSiegeSceneCoopV1(SIEGE, SIEGE.coop.minHunters), true);
  const ids = ['d', 'b', 'a', 'c', 'e', 'f'];
  const stands = S.islesGrayhavenSiegeStandsV1(R, SIEGE, {seed: 4242, hunters: ids, altar: ALTAR});
  assert.deepEqual(stands.map(s => s.id), ['a', 'b', 'c', 'd']);
  assert.equal(stands.length, SIEGE.coop.maxHunters);
  for (const s of stands) assert.ok(Math.abs(Math.hypot(s.x - ALTAR.x, s.z - ALTAR.z) - R.gather.standMeters) < 1e-6);
  assert.deepEqual(stands, S.islesGrayhavenSiegeStandsV1(R, SIEGE, {seed: 4242, hunters: [...ids].reverse(), altar: ALTAR}));
  assert.notDeepEqual(stands, S.islesGrayhavenSiegeStandsV1(R, SIEGE, {seed: 4243, hunters: ids, altar: ALTAR}));
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(Math.hypot(stands[i].x - stands[j].x, stands[i].z - stands[j].z) > 3);
  assert.equal(S.islesGrayhavenSiegeBeatsV1(R, SIEGE, 4, []).length, R.beats.length);
});

test('alone: the hunter comes to the altar, the scene plays its beats in order, then gives its flag and opens the siege', () => {
  const fresh = S.createIslesGrayhavenSiegeSceneV1();
  // Not ready, or nobody at the altar: nothing.
  assert.equal(S.stepIslesGrayhavenSiegeSceneV1(R, SIEGE, fresh, {ready: false, hunters: here(['a']), altar: ALTAR, dt: 1}).state, fresh);
  assert.equal(run(fresh, here(['a'], 400), 10).state.phase, 'waiting');
  const out = run(fresh, here(['a']), R.gather.seconds + R.durationSeconds + 3);
  assert.equal(out.state.phase, 'done');
  assert.deepEqual(out.events.map(e => e.type), ['gather', 'image', 'line', 'image', 'image', 'done']);
  assert.equal(out.events[2].text, 'Ironhook garde des choses qui sont à nous. Des armes de nos morts. Va les chercher.');
  assert.match(out.events[1].text, /^Le chasseur/);
  assert.deepEqual([out.events.at(-1).flag, out.events.at(-1).opens], ['siegeBriefed', 'I-SG-01']);
  assert.equal(run(out.state, here(['a']), 20).events.length, 0);
});

test('a room of four: the scene waits for every hunter, says « ensemble », and goes back to waiting when one walks away', () => {
  const ids = ['a', 'b', 'c', 'd'], fresh = S.createIslesGrayhavenSiegeSceneV1();
  const three = [...here(ids.slice(0, 3)), {id: 'd', x: ALTAR.x + 20, z: ALTAR.z}];
  const waiting = run(fresh, three, 30);
  assert.equal(waiting.state.phase, 'gathering');
  assert.match(waiting.events[0].text, /3 chasseur\(s\) sur 4/);
  const briefing = run(waiting.state, here(ids), R.gather.seconds + 8);
  assert.equal(briefing.state.phase, 'briefing');
  assert.ok(briefing.events.some(e => e.type === 'line' && /ensemble/.test(e.text)));
  const left = run(briefing.state, [...here(ids.slice(0, 3)), {id: 'd', x: ALTAR.x + 200, z: ALTAR.z}], 0.5);
  assert.equal(left.state.phase, 'waiting');
  assert.equal(left.events[0].type, 'left');
  // It plays again from its start, with the mark of Vash'Tar when his name was kept.
  const again = run(left.state, here(ids), R.gather.seconds + R.durationSeconds + R.vashtar.seconds + 3, [R.vashtar.flag]);
  assert.equal(again.state.phase, 'done');
  assert.deepEqual(again.events.map(e => e.type), ['gather', 'image', 'line', 'image', 'image', 'image', 'done']);
  assert.match(again.events[3].text, /Vash'Tar/);
});

test('the table of the scene, and the room: the guests follow the beat of the host', () => {
  const T = S.ISLES_GRAYHAVEN_SIEGE_SCENE_TRANSITIONS_V1;
  for (const moves of Object.values(T)) for (const to of Object.values(moves)) assert.ok(T[to]);
  assert.deepEqual(T.done, {});
  const hunters = [{id: 'host'}, {id: 'guest'}];
  assert.deepEqual(S.islesGrayhavenSiegeRoomBeatV1(R, null, [{type: 'siege-scene', from: 'host', beat: 2}], {self: 'host', hunters}), {held: null, beat: null});
  const heard = S.islesGrayhavenSiegeRoomBeatV1(R, null, [{type: 'siege-scene', from: 'guest', beat: 3}, {type: 'siege-scene', from: 'host', beat: 2}, {type: 'cordon', from: 'host', beat: 1}], {self: 'guest', hunters});
  assert.deepEqual(heard, {held: {from: 'host', beat: 2}, beat: 2});
  assert.equal(S.islesGrayhavenSiegeRoomBeatV1(R, heard.held, [], {self: 'guest', hunters}).beat, 2);
  assert.equal(S.islesGrayhavenSiegeRoomBeatV1(R, heard.held, [], {self: 'guest', hunters: [{id: 'other'}, {id: 'guest'}]}).beat, null);
  assert.equal(S.islesGrayhavenSiegeRoomBeatV1(R, null, [{type: 'siege-scene', from: 'host', beat: 99}], {self: 'guest', hunters}).beat, R.beats.length + 1);
  assert.equal(S.islesGrayhavenSiegeRoomBeatV1(R, null, [{type: 'siege-scene', from: 'host', beat: 1.5}], {self: 'guest', hunters}).beat, null);
});
