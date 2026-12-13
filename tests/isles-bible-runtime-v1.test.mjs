import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleRuntimeV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const B = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

// A small fake world: every zone sits on a grid by its id; the altar of Verdant (9.1) and Dustwater (1S.3) are far apart.
const ZONES = {'9.1': {x: 1000, z: 1000}, '9.2': {x: 1400, z: 1000}, '1S.3': {x: 5000, z: 5000}, '13.1': {x: 9000, z: 2000}};
const zoneAt = id => ZONES[id] ?? null;
const NOW = Date.parse('2026-12-13T12:00:00Z');
const step = (rt, more = {}) => B.stepIslesBibleRuntimeV1(rt, {dt: 1, nowMs: NOW, worldSeconds: 100, day: 0, hour: 12, hunter: {x: 0, z: 0}, zoneAt, inside: null,
  island: 'verdant', night: false, weather: 'clair', reputation: 1, faults: 0, missionsDone: {}, alert: 0, ...more});
/** Runs `seconds` of one-second steps with the same input; returns the last runtime and every note. */
function run(rt, seconds, more = {}) {
  const notes = [], effects = [];
  for (let i = 0; i < seconds; i++) { const out = step(rt, typeof more === 'function' ? more(i) : more); rt = out.runtime; notes.push(...out.notes); effects.push(out.effects); }
  return {rt, notes, effects};
}

test('a hunter who never met the Bible keeps no sub-document', () => {
  assert.equal(B.islesBibleRuntimeSaveV1(B.createIslesBibleRuntimeV1()), null);
  assert.equal(B.islesBibleRuntimeSaveV1(B.createIslesBibleRuntimeV1({})), null);
});

test('the first session plays I-SC-01 and opens the season of the real date as a scene', () => {
  const out = step(B.createIslesBibleRuntimeV1());
  assert.ok(out.notes.some(note => note.startsWith('Saison : ')), out.notes.join(' | '));
  assert.ok(out.notes.some(note => note.includes('I-SC-01')));
  const view = B.islesBibleViewV1(out.runtime, {nowMs: NOW, worldSeconds: 100});
  assert.equal(view.scene.id, 'I-SC-01');
  assert.ok(view.season && view.season.dates.length > 0);
  // The scene waits for the altar, then speaks there.
  let {rt} = run(out.runtime, 15);
  assert.equal(B.islesBibleViewV1(rt, {nowMs: NOW, worldSeconds: 100}).scene.wait, true);
  rt = step(rt, {hunter: {x: 1000, z: 1010}}).runtime;
  assert.equal(B.islesBibleViewV1(rt, {nowMs: NOW, worldSeconds: 100}).scene.speaker, 'Sœur-de-Pierre');
  // Saved, the opened season is not shown again.
  const again = B.createIslesBibleRuntimeV1(B.islesBibleRuntimeSaveV1(rt));
  assert.ok(!step(again).notes.some(note => note.startsWith('Saison : ')));
});

test('the sheriff Ortiz: the side mission places her, follows her, then waits for the choice; sparing her pays honour', () => {
  let rt = run(B.createIslesBibleRuntimeV1(), 1).rt;
  const there = {hunter: {x: 5050, z: 5000}, island: 'redmesa', missionsDone: {'I-MP-05': 'done'}};
  const started = step(rt, there);
  const ortiz = started.spawns.find(spawn => spawn.tag === 'ortiz');
  assert.ok(ortiz, started.notes.join(' | '));
  assert.equal(ortiz.id, 'an:I-AN-14:ortiz:0');
  assert.equal(ortiz.type, 'story-ortiz');
  rt = started.runtime;
  const cast = [{id: ortiz.id, x: ortiz.x, z: ortiz.z, dead: false, fleeing: false}];
  rt = run(rt, 50, {...there, cast}).rt;
  const view = B.islesBibleViewV1(rt, {nowMs: NOW, worldSeconds: 100});
  assert.equal(view.choice?.annex, 'I-AN-14');
  assert.deepEqual(view.choice.options.map(option => [option.id, option.available]), [['spare', true], ['honor', false], ['confront', true]]);
  const chosen = step(rt, {...there, cast, choice: {annex: 'I-AN-14', choice: 'spare'}});
  const honor = chosen.effects.honor;
  assert.equal(honor, 60 + 100 + 60);
  assert.equal(chosen.effects.alert, -1);
  assert.ok(B.islesBibleFlagsV1(chosen.runtime).includes('ortizSpared'));
  assert.equal(B.islesBibleViewV1(chosen.runtime, {nowMs: NOW, worldSeconds: 100}).choice, null);
});

test('an Honoured sheriff keeps the alert of Red Mesa at one mark', () => {
  const rt = B.createIslesBibleRuntimeV1({annexes: {done: {'I-AN-14': {kept: true, choice: 'honor'}}, triggers: {}, flags: ['ortizHonored']}});
  assert.equal(B.islesBibleAlertCeilingV1(rt, 'redmesa'), 1);
  assert.equal(B.islesBibleAlertCeilingV1(rt, 'verdant'), null);
});

test('the judgement of the clan: summoned by the end of Hale, heard at the altar, blamed; the altar closes meanwhile', () => {
  let rt = run(B.createIslesBibleRuntimeV1(), 1).rt;
  rt = step(rt, {events: [{type: 'flag', flag: 'tribunal'}]}).runtime;
  assert.equal(rt.tribunal.status, 'summoned');
  assert.equal(B.islesBibleAltarOpenV1(rt), false);
  const heard = run(rt, 20, {hunter: {x: 1000, z: 1005}, faults: 1});
  assert.ok(heard.notes.some(note => note.startsWith('Verdict : ')), heard.notes.join(' | '));
  assert.equal(heard.rt.tribunal.status, 'blamed');
  assert.equal(heard.effects.reduce((sum, e) => sum + e.honor, 0), -100);
});

test('three grave faults make a Bad Blood; the hunt of redemption at the altar gives the clan back', () => {
  let rt = run(B.createIslesBibleRuntimeV1(), 1).rt;
  for (let i = 0; i < 3; i++) rt = step(rt, {faultsDone: [{kind: 'unarmed-kill', witnesses: 1, place: 'Verdant'}]}).runtime;
  assert.equal(rt.badBlood.status, 'bad-blood');
  assert.ok(B.islesBibleHonorGainV1(rt, 100) < 100);
  assert.equal(B.islesBibleAltarOpenV1(rt), false);
  const altar = {hunter: {x: 1000, z: 1000}};
  rt = step(rt, {...altar, interact: true}).runtime;
  assert.ok(rt.badBlood.redemption);
  rt = step(rt, {kills: [{id: 'animal:7', kind: 'animal', type: 'jaguar', x: 0, z: 0, blade: true, armed: false, honor: 30, label: 'jaguar', fault: false, seen: false}]}).runtime;
  assert.ok(rt.badBlood.redemption.trophy);
  const redeemed = step(rt, {...altar, interact: true});
  assert.equal(redeemed.runtime.badBlood.status, 'clan');
  assert.equal(redeemed.effects.reputation, 1);
});

test('the ship: called under an open sky, landed, boarded for a discovered lair, arrived', () => {
  let rt = run(B.createIslesBibleRuntimeV1(), 1).rt;
  const discovered = ['verdant-chutes', 'frost-baleiniere'];
  const called = B.islesBibleCallShipV1(rt, {worldSeconds: 100, x: 10, z: 10, island: 'verdant', openSky: true, alert: 0, busy: false, level: 1}, discovered);
  assert.match(called.message, /Vaisseau appelé/);
  rt = called.runtime;
  let landed = step(rt, {worldSeconds: 200});
  assert.ok(landed.notes.some(note => note.includes('posé')));
  const boarded = B.islesBibleBoardShipV1(landed.runtime, {worldSeconds: 200, x: 10, z: 10, to: 'frost-baleiniere', discovered, zoneAt});
  assert.match(boarded.message, /Cap sur/);
  const arrived = step(boarded.runtime, {worldSeconds: 10000});
  assert.equal(arrived.effects.arrived?.id, 'frost-baleiniere');
  assert.equal(B.islesBibleShipDestinationsV1(['calder-toit']).length, 0);
  assert.equal(B.islesBibleLairAtV1({x: 1400, z: 1010}, zoneAt, 60)?.id, 'verdant-chutes');
});

test('the trophy room aboard shows the trophies on the slots of the reputation', () => {
  const rt = B.createIslesBibleRuntimeV1();
  const trophies = [{id: 't1', kind: 'jaguar', label: 'jaguar', honor: 30, takenAtSeconds: 0, place: 'Verdant'}];
  const room = B.islesBibleTrophyRoomV1(rt, trophies, 3, seconds => seconds / 86400);
  assert.ok(room.slots.length > 0);
  assert.equal(room.shown.length, 1);
  assert.match(room.shown[0].plaque, /Jaguar · Verdant · jour 1/);
});

test('the radio of an island opens its side mission after a while there', () => {
  const rt = run(B.createIslesBibleRuntimeV1(), 1).rt;
  const there = run(rt, 45, {island: 'calder', reputation: 10, missionsDone: Object.fromEntries(['I-MP-01', 'I-MP-02', 'I-MP-03', 'I-MP-04', 'I-MP-05', 'I-MP-06', 'I-MP-07', 'I-MP-08'].map(id => [id, 'done']))});
  assert.ok(there.notes.some(note => note.startsWith('Mission annexe · ')), there.notes.join(' | '));
});
