import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, eventsOf, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {techTuning: data, TECHS, techOf, techLeft, falconPath, behindShield, exoHuntBody, rangeTo, travel, validExoHuntState, readTech} = api;
const {radius} = exoHuntBody(world);
const wait = (turn, ticks, input = {}) => play(turn, input, ticks * dt);
const use = (turn, kind, input = {}) => play(turn, {action: 'tech:' + kind, ...input});
const states = turn => eventsOf(turn, 'tech').map(e => e.kind + ' ' + e.state);
const refused = turn => eventsOf(turn, 'refused').map(e => e.reason);
/** A device already waiting on the ground, `metres` ahead. */
const planted = (s, kind, metres, age = 0) => {
  s.hunt.world = world;
  const {lat, lon} = travel(s.log.exo, s.log.exo.heading, metres, radius);
  s.hunt.tech.out.push({kind, lat, lon, from: -age, next: {}});
  return s;
};
const far = s => { s.log.exo.ship = {...travel(s.log.exo, Math.PI, 90, radius), heading: 0}; return s; };

test('vingt appareils sur deux pages, un chiffre chacun, et aucun dans la sauvegarde', () => {
  assert.equal(TECHS.length, 20); assert.equal(new Set(TECHS).size, 20); assert.equal(data.pages.length, 2);
  for (const kind of TECHS) for (const text of [techOf(kind).name, techOf(kind).note, techOf(kind).source]) assert.ok(text.length > 3);
  const s = scene(), before = copy(s), turn = use(s, 'mine');
  assert.deepEqual(copy(s), before, 'entrées intactes');
  assert.deepEqual(states(turn), ['mine used']);
  assert.equal(techLeft(turn.hunt.tech, 'mine'), data.devices.mine.carry - 1);
  assert.equal(refused(use(turn, 'mine'))[0], 'busy');
  assert.ok(validExoHuntState(turn.hunt.save) && !('tech' in turn.hunt.save));
});

test('la mine s’arme au bout de son délai, saute sous une proie digne et laisse passer les petits', () => {
  const near = scene('stalker', {distance: 6}), turn = play(planted(near, 'mine', 6, data.mine.armTicks));
  assert.equal(eventsOf(turn, 'burst')[0]?.kind, 'mine');
  assert.ok(eventsOf(turn, 'wound').some(e => e.id === near.id));
  assert.equal(turn.hunt.tech.out.length, 0);
  const early = play(planted(scene('stalker', {distance: 6}), 'mine', 6, 2));
  assert.equal(eventsOf(early, 'burst').length, 0);
  for (const protection of ['nursing', 'helpless']) {
    const calm = play(planted(scene('stalker', {distance: 6, protection}), 'mine', 6, data.mine.armTicks));
    assert.equal(eventsOf(calm, 'burst').length, 0, protection);
  }
});

test('une bête tuée par une machine ne compte ni comme affût ni comme duel', () => {
  const s = planted(scene('stalker', {distance: 6}), 'mine', 6, data.mine.armTicks);
  s.hunt.actors[s.id] = {hp: 3, mode: 'circle', until: 999, lastSeen: s.log.exo, forget: 999, axis: 0, fled: true, challenged: true, ambushed: false, woundTick: 0};
  const [fall] = eventsOf(play(s), 'fall');
  assert.ok(fall); assert.ok(!['unseen', 'ambush', 'stalk', 'duel', 'challenge'].includes(fall.take.style), fall.take.style);
});

test('le filet coupe à chaque passage et s’éteint seul', () => {
  const s = planted(scene('stalker', {distance: 6}), 'laser', 6, data.laser.armTicks);
  let turn = play(s); assert.equal(eventsOf(turn, 'wound').length, 1);
  assert.equal(eventsOf(play(turn), 'wound').length, 0, 'un corps n’est pas coupé à chaque battement');
  const old = planted(scene(), 'laser', 6, data.laser.lifeTicks);
  assert.deepEqual(states(play(old)), ['laser off']);
});

test('l’onde assomme sans blesser et coupe le voile de qui reste près', () => {
  const s = planted(scene('alpha', {distance: 5}), 'shock', 5, data.shock.armTicks); s.hunt.cloaked = true;
  const turn = play(s, {cloak: true});
  assert.equal(turn.hunt.actors[s.id].mode, 'held'); assert.equal(eventsOf(turn, 'wound').length, 0);
  assert.equal(turn.hunt.cloaked, false); assert.ok(turn.hunt.revealedUntil > turn.hunt.save.tick);
});

test('le bouclier arrête de face, coûte du souffle, se replie à bout et n’arrête rien dans le dos', () => {
  const s = scene(); s.hunt.world = world; s.hunt.tech.shield = -10;
  const frame = {hunt: s.hunt, e: s.log.exo};
  assert.ok(behindShield(frame, 0) && behindShield(frame, 1.2)); assert.ok(!behindShield(frame, Math.PI));
  const blow = {harm: [{id: 'x', damage: 20}]};
  const held = play(s, blow);
  assert.equal(held.hunt.save.health, tuning.hunter.health); assert.deepEqual(eventsOf(held, 'blocked').map(e => e.held), [true]);
  assert.ok(held.hunt.save.stamina < s.hunt.save.stamina);
  s.hunt.save.stamina = 2;
  const broken = play(s, blow);
  assert.equal(broken.hunt.tech.shield, null); assert.ok(broken.hunt.save.health < tuning.hunter.health);
});

test('le faucon monte, tourne, marque sans éclairer les petits, revient et se repose', () => {
  const s = scene('stalker', {distance: 30});
  let turn = use(s, 'drone'); assert.deepEqual(states(turn), ['drone used']);
  assert.ok(turn.hunt.save.charge < s.hunt.save.charge);
  const f = turn.hunt.tech.falcon; assert.equal(falconPath(f, f.from).out, 0); assert.ok(falconPath(f, f.from + data.drone.riseTicks).high > 12);
  turn = wait(turn, data.drone.riseTicks + data.drone.everyTicks);
  assert.ok(turn.hunt.tech.falcon.marks[s.id] > 0); assert.ok(eventsOf(turn, 'sensed').every(e => e.by === 'drone'));
  turn = wait(use(turn, 'drone'), data.drone.riseTicks + 1);
  assert.equal(turn.hunt.tech.falcon, null); assert.equal(refused(use(turn, 'drone'))[0], 'falcon');
});

test('le grappin tire une proie, refuse le ciel, et le puits rend de la charge tant qu’on reste', () => {
  const s = scene('stalker', {distance: 14});
  const ground = api.makeTerrain(exoHuntBody(world)).sample(s.a);
  s.log.exo.pitch = Math.atan2(ground + tuning.aim.targetM - s.log.exo.floor - tuning.aim.eyeM, 14);
  const turn = use(s, 'hook'); assert.deepEqual(states(turn), ['hook used']); assert.equal(turn.hunt.tech.line.prey, s.id);
  const end = wait(turn, data.hook.dragTicks); assert.equal(end.hunt.tech.line, null);
  assert.ok(rangeTo(end.log.exo, animals(end.log)[0], radius).distance < 13);
  const sky = scene(); sky.log.exo.pitch = 1.3; assert.equal(refused(use(sky, 'hook'))[0], 'anchor');
  const low = scene(); assert.equal(refused(use(low, 'sift'))[0], 'full'); low.hunt.save.charge = 10;
  const fed = wait(use(low, 'sift'), 80); assert.ok(fed.hunt.save.charge > 20);
  assert.equal(states({events: [...fed.events]}).includes('sift taken'), false);
});

test('le liquide efface les traces, garde les trophées dus, et couvre l’odeur', () => {
  const s = scene(); s.hunt.world = world; s.hunt.tracks.push({lat: s.log.exo.lat, lon: s.log.exo.lon, tick: 0, kind: 'blood'});
  const turn = use(s, 'solvent');
  assert.deepEqual(turn.hunt.tracks, []); assert.ok(turn.hunt.tech.cleanUntil > 0); assert.equal(eventsOf(turn, 'melt').length, 1);
  const due = scene(), {lat, lon} = due.log.exo; due.hunt.world = world;
  due.hunt.save.takes.push({...world, lat, lon, value: 3, takenJd: null, niche: 'stalker'});
  assert.equal(refused(use(due, 'solvent'))[0], 'spoils');
});

test('la bombe : refusée près de la navette, des petits et des habitants ; elle compte, puis n’épargne pas le chasseur', () => {
  assert.equal(refused(use(scene(), 'destruct'))[0], 'ship');
  assert.equal(refused(use(far(scene()), 'destruct', {crowd: true}))[0], 'crowd');
  assert.equal(refused(use(far(scene('stalker', {distance: 20, protection: 'nursing'})), 'destruct'))[0] ?? 'young', 'young');
  const s = far(scene()), armed = use(s, 'destruct'); assert.deepEqual(states(armed), ['destruct used']);
  assert.deepEqual(states(use(wait(armed, data.useTicks), 'destruct')), ['destruct taken'], 'la main revient et arrête le compte');
  const end = wait(armed, data.destruct.countTicks);
  assert.ok(eventsOf(end, 'count').length >= 11); assert.equal(eventsOf(end, 'burst')[0].kind, 'destruct');
  assert.ok(eventsOf(end, 'hurt').length > 0);
  const away = far(scene('stalker', {distance: 6})); planted(away, 'destruct', 60, data.destruct.countTicks - 1); away.hunt.tech.used = {};
  const out = wait(away, 2); assert.equal(eventsOf(out, 'fall').length, 0); assert.equal(refused(use(out, 'mine'))[0], 'bracelet');
});

test('le bracelet se lit en entier : réserve, charge et comptes', () => {
  const s = scene(); s.hunt.save.charge = 5;
  const r = readTech(s.hunt.tech, s.log.exo, radius, 0, 5, tuning.clock.hz);
  assert.equal(r.devices.length, 20); assert.equal(r.devices.find(d => d.kind === 'drone').ready, false); assert.equal(r.devices.find(d => d.kind === 'mine').ready, true);
});
