import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterTrophyRoomV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const T = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesHunterTrophyRoomV1.json', 'utf8'));
const DAY = 1200, dayOf = seconds => seconds / DAY;
const trophy = (id, honor, more = {}) => ({id, kind: 'lion', label: 'lion', honor, takenAtSeconds: DAY * 2 + 5, place: '14.1 La savane', ...more});
const lion = trophy('t-lion', 28), jaguar = trophy('t-jaguar', 30, {kind: 'jaguar', label: 'jaguar', place: '9.3 Le fleuve'});
const legend = trophy('t-legend', 500, {kind: 'crocodile', label: 'crocodile', named: 'La Vieille'});
const relic = trophy('t-kost', 0, {kind: rules.reliquaries[0].kind, label: 'arme reprise'});
const all = [lion, jaguar, legend, relic];
const SLOTS = 8;

test('the room has the slots of the reputation plus a bounded bonus', () => {
  assert.equal(T.islesHunterTrophyRoomSlotsV1(rules, 3), 3);
  assert.equal(T.islesHunterTrophyRoomSlotsV1(rules, 3, 2), 5);
  assert.equal(T.islesHunterTrophyRoomSlotsV1(rules, 3, 99), 3 + rules.bonusSlotsMax);
  assert.equal(T.islesHunterTrophyRoomSlotsV1(rules, 0, -4), 1);
  assert.equal(T.islesHunterTrophyRoomSlotsV1(rules, NaN, NaN), 1);
});

test('the layout stays inside the hold, with distinct places and pedestals on the axis', () => {
  const layout = T.islesHunterTrophyRoomLayoutV1(rules, 16 + rules.bonusSlotsMax), room = rules.room;
  assert.equal(layout.length, 16 + rules.bonusSlotsMax);
  assert.equal(new Set(layout.map(slot => slot.id)).size, layout.length);
  assert.equal(new Set(layout.map(slot => [slot.x, slot.y, slot.z].join(':'))).size, layout.length, 'deux trophées ne se recouvrent pas');
  for (const slot of layout) {
    assert.ok(Math.abs(slot.x) <= room.widthMeters / 2 && slot.z >= 0 && slot.z <= room.lengthMeters, slot.id);
    assert.equal(slot.kind === 'pedestal', slot.x === 0);
  }
  assert.equal(layout.filter(slot => slot.kind === 'pedestal').length, Math.floor(layout.length / rules.pedestalEvery));
  assert.deepEqual(T.islesHunterTrophyRoomLayoutV1(rules, 5), layout.slice(0, 5), 'ouvrir un emplacement ne déplace pas les autres');
});

test('a trophy is hung, moved, swapped and taken down', () => {
  let room = T.createIslesHunterTrophyRoomV1();
  const place = (trophyId, slotId) => T.placeIslesHunterTrophyV1(room, rules, all, SLOTS, {trophyId, slotId});
  assert.equal(place('nope', 'mur-1').placed, false);
  assert.equal(place(lion.id, 'mur-99').placed, false);
  assert.equal(place(relic.id, 'mur-1').placed, false, 'une prise reprise va au reliquaire');
  room = place(lion.id, 'mur-1').room;
  room = place(jaguar.id, 'mur-2').room;
  assert.deepEqual(room.placed, {'mur-1': lion.id, 'mur-2': jaguar.id});
  room = place(lion.id, 'mur-2').room;
  assert.deepEqual(room.placed, {'mur-1': jaguar.id, 'mur-2': lion.id}, 'les deux échangent leur place');
  room = place(lion.id, 'mur-3').room;
  assert.deepEqual(room.placed, {'mur-1': jaguar.id, 'mur-3': lion.id});
  const down = T.removeIslesHunterTrophyV1(room, 'mur-1');
  assert.deepEqual(down.placed, {'mur-3': lion.id});
  assert.equal(T.removeIslesHunterTrophyV1(down, 'mur-1'), down);
});

test('a slot taken back by a fault sends its trophy to the reserve, and nothing is shown twice', () => {
  const room = {placed: {'mur-1': lion.id, 'mur-2': lion.id, 'mur-3': jaguar.id, 'mur-4': 'gone'}};
  assert.deepEqual(T.fitIslesHunterTrophyRoomV1(room, rules, all, SLOTS).placed, {'mur-1': lion.id, 'mur-3': jaguar.id});
  assert.deepEqual(T.fitIslesHunterTrophyRoomV1(room, rules, all, 1).placed, {'mur-1': lion.id});
  const fine = {placed: {'mur-1': lion.id}};
  assert.equal(T.fitIslesHunterTrophyRoomV1(fine, rules, all, SLOTS), fine);
});

test('the room arranges itself: the named prey on a pedestal, then by honour', () => {
  const room = T.arrangeIslesHunterTrophiesV1(rules, all, SLOTS);
  assert.equal(room.placed['socle-1'], legend.id);
  assert.equal(room.placed['mur-1'], jaguar.id);
  assert.equal(room.placed['mur-2'], lion.id);
  assert.ok(!Object.values(room.placed).includes(relic.id));
  assert.deepEqual(T.arrangeIslesHunterTrophiesV1(rules, [...all].reverse(), SLOTS), room, 'le même rangement quel que soit l’ordre');
  const tight = T.arrangeIslesHunterTrophiesV1(rules, all, 1);
  assert.deepEqual(tight.placed, {'mur-1': legend.id}, 'sans socle, la proie nommée passe d’abord');
});

test('the plaque tells where a trophy comes from', () => {
  assert.equal(T.islesHunterTrophyPlaqueV1(lion, dayOf), 'Lion · 14.1 La savane · jour 3 · honneur 28');
  assert.equal(T.islesHunterTrophyPlaqueV1(legend, dayOf), 'La Vieille (crocodile) · 14.1 La savane · jour 3 · honneur 500');
});

test('a visitor sees the trophies shown and the reliquaries, without their ids, in a bounded list', () => {
  const room = T.arrangeIslesHunterTrophiesV1(rules, all, SLOTS);
  const view = T.islesHunterTrophyRoomViewV1(room, rules, all, SLOTS, dayOf);
  assert.equal(view.length, 4);
  assert.equal(view.at(-1).slot, 'reliquaire-' + relic.kind);
  for (const shown of view) assert.deepEqual(Object.keys(shown).sort(), ['kind', 'label', 'named', 'plaque', 'slot']);
  assert.doesNotMatch(JSON.stringify(view), /t-lion|t-legend/);
  const many = Array.from({length: 60}, (_, index) => trophy('m-' + index, index));
  const crowded = T.islesHunterTrophyRoomViewV1(T.arrangeIslesHunterTrophiesV1(rules, many, 60), rules, many, 60, dayOf);
  assert.equal(crowded.length, rules.visit.maxShown);
});

test('a stored room is read back, and damaged data gives an empty hold', () => {
  const room = {placed: {'mur-1': lion.id}};
  assert.deepEqual(T.normalizeIslesHunterTrophyRoomV1(JSON.parse(JSON.stringify(room))), room);
  for (const raw of [null, 4, [], {placed: [1]}, {placed: {'mur-1': 7}}]) assert.deepEqual(T.normalizeIslesHunterTrophyRoomV1(raw), {placed: {}});
});
