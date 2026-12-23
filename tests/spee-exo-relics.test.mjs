import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, eventsOf, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {techTuning: data, techLeft, exoHuntBody, rangeTo, travel, validExoHuntState, readTech, readGadgets} = api;
const {radius} = exoHuntBody(world);
const wait = (turn, ticks, input = {}) => play(turn, input, ticks * dt);
const use = (turn, kind, input = {}) => play(turn, {action: 'tech:' + kind, ...input});
const states = turn => eventsOf(turn, 'tech').map(e => e.kind + ' ' + e.state);
const refused = turn => eventsOf(turn, 'refused').map(e => e.reason);
const planted = (s, kind, metres, age = 0) => {
  s.hunt.world = world;
  s.hunt.tech.out.push({kind, ...(({lat, lon}) => ({lat, lon}))(travel(s.log.exo, s.log.exo.heading, metres, radius)), from: -age, next: {}});
  return s;
};
/** The gaze on the body, whatever the slope. */
const facing = s => { const g = api.makeTerrain(exoHuntBody(world)).sample(s.a), {exo} = s.log; exo.pitch = Math.atan2(g + tuning.aim.targetM - exo.floor - tuning.aim.eyeM, rangeTo(exo, s.a, radius).distance); return s; };
const body = (s, more = {}) => { const {lat, lon} = s.log.exo; s.hunt.world = world; s.hunt.save.takes.push({...world, id: 'corps', lat, lon, value: 3, takenJd: null, niche: 'stalker', tick: 0, ...more}); return s; };

test('l’entrave tient et brûle une proie digne, jamais un petit ni le vide', () => {
  const s = facing(scene('stalker', {distance: 10})), before = copy(s);
  let turn = use(s, 'snare'); assert.deepEqual(copy(s), before); assert.deepEqual(states(turn), ['snare used']);
  assert.equal(turn.hunt.actors[s.id].mode, 'held'); assert.equal(turn.hunt.tech.bound.id, s.id);
  turn = wait(turn, data.snare.everyTicks * 3 + 1); assert.equal(eventsOf(turn, 'wound').length, 3);
  turn = wait(turn, data.snare.holdTicks.stalker); assert.equal(turn.hunt.tech.bound, null); assert.notEqual(turn.hunt.actors[s.id].mode, 'held');
  assert.equal(refused(use(scene(), 'snare'))[0], 'target');
  assert.equal(refused(use(facing(scene('stalker', {distance: 10, protection: 'helpless'})), 'snare'))[0], 'target');
});

test('le collet attend, hisse une proie digne puis la relâche', () => {
  let turn = play(planted(scene('stalker', {distance: 6}), 'noose', 6, data.noose.armTicks));
  assert.ok(turn.hunt.tech.hung); assert.equal(turn.hunt.tech.out.length, 0); assert.equal(eventsOf(turn, 'netted')[0].by, 'noose'); assert.equal(eventsOf(turn, 'wound').length, 0);
  turn = wait(turn, data.noose.holdTicks.stalker + 1); assert.equal(turn.hunt.tech.hung, null);
  assert.equal(play(planted(scene('stalker', {distance: 6}), 'noose', 6, 2)).hunt.tech.hung, null, 'pas encore tendu');
  assert.equal(play(planted(scene('stalker', {distance: 6, protection: 'nursing'}), 'noose', 6, data.noose.armTicks)).hunt.tech.hung, null);
});

test('l’éclat soigne, coupe le souffle, se compte et ne touche pas aux soins', () => {
  const s = scene(); assert.equal(refused(use(s, 'shard'))[0], 'healthy');
  s.hunt.save.health = 30; const turn = use(s, 'shard');
  assert.equal(turn.hunt.save.health, 30 + data.shard.heal); assert.equal(turn.hunt.save.kits, s.hunt.save.kits); assert.ok(turn.hunt.save.stamina <= tuning.hunter.stamina - data.shard.cost);
  assert.equal(techLeft(turn.hunt.tech, 'shard'), 2); s.hunt.save.stamina = 5; assert.equal(refused(use(s, 'shard'))[0], 'stamina');
});

test('la seringue veut un corps ou une bête prise, puis le masque suit l’espèce', () => {
  assert.equal(refused(use(scene(), 'sampler'))[0], 'sample');
  const s = body(scene('stalker', {distance: 40})); let turn = wait(use(s, 'sampler'), data.sampler.everyTicks + 1);
  assert.equal(turn.hunt.tech.trail.niche, 'stalker'); assert.ok(turn.hunt.tech.trail.marks[s.id] > 0);
  const seen = readGadgets([], turn.log, world, turn.log.exo, radius, turn.hunt.save.tick, null, turn.hunt.tech.trail); assert.equal(seen.mark.by, 'Piste');
  const other = body(scene('alpha', {distance: 40})); turn = wait(use(other, 'sampler'), data.sampler.everyTicks + 1); assert.deepEqual(turn.hunt.tech.trail.marks, {}, 'une autre espèce reste cachée');
});

test('la balise reste où elle est plantée et se lit de loin', () => {
  let turn = use(scene(), 'beacon'); assert.equal(turn.hunt.tech.out[0].kind, 'beacon');
  const s = planted(scene(), 'beacon', 600, 50); turn = wait(s, 41); assert.equal(turn.hunt.tech.out.length, 1);
  const read = readTech(turn.hunt.tech, turn.hunt.save.tick, tuning.clock.hz, turn.log.exo, radius, 100); assert.ok(Math.abs(read.beacon.distance - 600) < 5); assert.ok(Math.abs(read.beacon.turn) < .05);
});

test('la voix volée attire comme un leurre, et seulement si elle a été apprise', () => {
  assert.equal(refused(use(scene(), 'mimic'))[0], 'voice');
  const s = scene('stalker', {distance: 30}); s.hunt.save.catalogue = [{...world, core: false, sightings: [{niche: 'stalker', jd: 1}]}];
  const turn = use(s, 'mimic'); assert.equal(turn.hunt.decoy.voice, true); assert.ok(turn.hunt.save.charge < s.hunt.save.charge);
  assert.equal(refused(use(wait(turn, data.useTicks), 'mimic'))[0], 'busy');
});

test('le petit disque traverse, fait saigner, et se perd dans le vide sans blesser', () => {
  const s = facing(scene('stalker', {distance: 12})), turn = use(s, 'keel'); assert.equal(eventsOf(turn, 'wound')[0].id, s.id); assert.ok(turn.hunt.actors[s.id].bleed); assert.equal(turn.hunt.tech.dart.prey, s.id);
  const lost = use(scene(), 'keel'); assert.equal(eventsOf(lost, 'miss').length, 1); assert.equal(lost.hunt.tech.dart.prey, null);
});

test('la bille voile sans masque ni charge, et un coup la grille', () => {
  const s = scene(); s.hunt.save.charge = 10; let turn = wait(use(s, 'pearl', {maskOn: false}), 40, {maskOn: false});
  assert.equal(turn.hunt.cloaked, true); assert.ok(turn.hunt.save.charge >= 10);
  turn = play(turn, {action: 'blade', maskOn: false}); turn = wait(turn, 30, {maskOn: false}); assert.equal(turn.hunt.cloaked, false); assert.equal(turn.hunt.tech.veilUntil, 0);
  assert.equal(refused(use(wait(turn, 60), 'pearl'))[0], 'tech');
});

test('l’outil de dépouille divise par deux le temps du prélèvement', () => {
  const ticks = flay => { const s = body(scene()); s.hunt.tech.flay = flay; let turn = s; for (let n = 1; n < 400; n++) { turn = play(turn, {harvest: true}); if (!turn.hunt.taking) return n; } return 0; };
  const slow = ticks(false), fast = ticks(true); assert.ok(slow > 10); assert.ok(Math.abs(fast - slow / 2) <= 1, slow + ' / ' + fast);
  assert.deepEqual(states(use(scene(), 'flayer')), ['flayer used']);
});

test('l’autel rend souffle et charge, ne tire que sur qui attaque, et repart', () => {
  const s = planted(scene(), 'shrine', 2, 60); s.hunt.save.charge = 20; s.hunt.save.stamina = 10; s.hunt.restUntil = 9999; s.hunt.rechargeAt = 9999;
  const near = wait(s, 40); assert.ok(near.hunt.save.charge > 23 && near.hunt.save.stamina > 20);
  const calm = planted(scene('stalker', {distance: 12, protection: 'nursing'}), 'shrine', 2, 60); assert.equal(eventsOf(wait(calm, 60), 'wound').length, 0);
  const foe = planted(scene('stalker', {distance: 12}), 'shrine', 2, 60), hit = wait(foe, 60); assert.ok(eventsOf(hit, 'wound').length > 0); assert.equal(hit.hunt.tech.ray.to, foe.id);
  assert.deepEqual(states(play(planted(scene(), 'shrine', 2, data.shrine.lifeTicks))), ['shrine off']);
  assert.ok(validExoHuntState(hit.hunt.save)); assert.ok(animals(hit.log).length);
});
