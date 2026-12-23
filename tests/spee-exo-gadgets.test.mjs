import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, eventsOf, place, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {gadgetTuning: data, gadgetNear, gadgetsLeft, gadgetThrow, readGadgets, exoHuntBody, rangeTo, travel, validExoHuntState, validBiosphere} = api;
const {radius} = exoHuntBody(world);
const {trap, sensor} = data;
const wait = (turn, ticks, input = {}) => play(turn, input, ticks * dt);
/** A trap already armed, `metres` ahead of the hunter. */
const armed = (s, metres = 6) => {
  s.hunt.world = world;
  const {lat, lon} = travel(s.log.exo, s.log.exo.heading, metres, radius);
  s.hunt.gadgets.push({kind: 'trap', lat, lon, from: -trap.armTicks, held: null, spent: false, marks: {}});
  return s;
};
const states = turn => eventsOf(turn, 'gadget').map(e => e.kind + ' ' + e.state);
const refused = turn => eventsOf(turn, 'refused').map(e => e.reason);

test('trois pièges et deux capteurs à la ceinture, lancés sans charge ni bruit, et rien dans la sauvegarde', () => {
  const s = scene(), before = copy(s);
  let turn = play(s, {action: 'trap', cloak: true});
  assert.deepEqual(copy(s), before, 'entrées intactes');
  assert.deepEqual(states(turn), ['trap thrown']);
  assert.ok(turn.hunt.cloaked, 'le voile tient');
  assert.equal(refused(play(turn, {action: 'trap'}))[0], 'busy');
  for (let i = 1; i < trap.carry; i++) turn = play(wait(turn, data.throwTicks), {action: 'trap'});
  assert.equal(gadgetsLeft(turn.hunt.gadgets, 'trap'), 0);
  assert.equal(refused(play(wait(turn, data.throwTicks), {action: 'trap'}))[0], 'trap');
  for (let i = 0; i < sensor.carry; i++) turn = play(wait(turn, data.throwTicks), {action: 'sensor', maskOn: false});
  assert.equal(refused(play(wait(turn, data.throwTicks), {action: 'sensor'}))[0], 'sensor');
  assert.equal(turn.hunt.save.charge, tuning.mask.charge);
  assert.ok(validExoHuntState(turn.hunt.save));
  assert.ok(!('gadgets' in turn.hunt.save));
  for (const g of turn.hunt.gadgets) assert.ok(rangeTo(s.log.exo, g, radius).distance <= data[g.kind].throwM + .01);
});

test('le regard règle la distance du jet', () => {
  assert.equal(gadgetThrow(trap.throwM, 0, 1.7), trap.throwM);
  assert.ok(gadgetThrow(trap.throwM, -.4, 1.7) < 5 && gadgetThrow(trap.throwM, -1.4, 1.7) > data.pickM, 'jamais repris par le même geste');
});

test('armé après un délai exact, puis repris en main avec la même commande', () => {
  let turn = play(scene(), {action: 'sensor'});
  turn = wait(turn, sensor.armTicks - 1);
  assert.deepEqual(states(turn), []);
  turn = wait(turn, 1);
  assert.deepEqual(states(turn), ['sensor ready']);
  const g = turn.hunt.gadgets[0], at = {...turn, log: {...turn.log, exo: {...turn.log.exo, lat: g.lat, lon: g.lon}}};
  assert.equal(gadgetNear(turn.hunt.gadgets, at.log.exo, radius), g);
  const taken = play(at, {action: 'sensor'});
  assert.deepEqual(states(taken), ['sensor taken']);
  assert.deepEqual(taken.hunt.gadgets, []);
});

for (const niche of ['alpha', 'stalker']) test('le piège tient ' + niche + ' le temps prévu, blesse peu et ne tue jamais', () => {
  let turn = play(armed(scene(niche, {distance: 6})));
  const [{id}] = eventsOf(turn, 'snared'), full = turn.hunt.actors[id].hp + trap.damage;
  assert.equal(turn.hunt.actors[id].mode, 'held');
  assert.equal(turn.hunt.gadgets[0].held, id);
  const [{lat, lon}] = animals(turn.log);
  turn = wait(turn, trap.holdTicks[niche] - 1);
  assert.deepEqual([animals(turn.log)[0].lat, animals(turn.log)[0].lon], [lat, lon], 'elle ne bouge pas');
  assert.equal(turn.hunt.save.health, tuning.hunter.health);
  assert.equal(eventsOf(turn, 'freed').length, 0);
  turn = wait(turn, 1);
  assert.equal(eventsOf(turn, 'freed').length, 1);
  assert.ok(turn.hunt.gadgets[0].spent && !turn.hunt.gadgets[0].held);
  turn = wait(turn, 3);
  assert.equal(eventsOf(turn, 'snared').length, 0, 'un piège refermé attend d’être repris');
  assert.ok(full > trap.damage && validBiosphere(turn.log.biosphere));
  const weak = armed(scene(niche, {distance: 6}));
  weak.hunt.actors[weak.id] = {hp: 3, mode: 'circle', until: 999, lastSeen: weak.log.exo, forget: 999, axis: 0, fled: true, challenged: false, ambushed: false, woundTick: 0};
  assert.equal(play(weak).hunt.actors[weak.id].hp, 1);
});

test('jeunes, mères, bêtes sans défense et troupeaux marchent dessus sans danger', () => {
  for (const [niche, protection] of [['alpha', 'pregnant'], ['stalker', 'nursing'], ['stalker', 'helpless'], ['grazer', 'helpless']]) {
    const turn = play(armed(scene(niche, {distance: 6, protection})), {cloak: true});
    assert.equal(eventsOf(turn, 'snared').length, 0, niche + ' ' + protection);
  }
  const young = armed(scene('alpha', {distance: 6, edit: {age: 1}}));
  assert.equal(eventsOf(wait(young, 5), 'snared').length, 0);
});

test('une charge qui traverse le cercle s’y arrête', () => {
  const s = armed(scene('stalker', {distance: 11}), 5);
  s.hunt.actors[s.id] = {hp: 50, mode: 'charge', until: 60, lastSeen: s.log.exo, forget: 999, axis: Math.PI, fled: false, challenged: true, ambushed: false, woundTick: 0};
  let turn = s, hit = 0;
  for (let i = 0; i < 60 && !hit; i++) { turn = play(turn); hit = eventsOf(turn, 'snared').length; }
  assert.equal(hit, 1);
  assert.equal(turn.hunt.save.health, tuning.hunter.health);
});

test('chaque blessure hâte la fuite du piège, et la mise à mort d’une bête prise n’a ni duel ni traque', () => {
  const s = armed(scene('stalker', {distance: 2}), 2);
  let turn = play(s);
  const {until} = turn.hunt.actors[s.id], e = turn.log.exo;
  const pitch = Math.atan2(api.makeTerrain(exoHuntBody(world)).sample(animals(turn.log)[0]) + tuning.aim.targetM - e.floor - tuning.aim.eyeM, 2);
  turn = {...turn, log: {...turn.log, exo: {...e, pitch}}};
  let cut = play(turn, {action: 'blade'});
  for (let i = 0; i < 30 && !eventsOf(cut, 'wound').length; i++) cut = play(cut);
  assert.equal(eventsOf(cut, 'wound').length, 1);
  assert.equal(cut.hunt.actors[s.id].until, until - trap.woundTicks);
  const last = {...turn, hunt: {...turn.hunt, actors: {[s.id]: {...turn.hunt.actors[s.id], hp: 1, challenged: true, ambushed: true}}}};
  let kill = play(last, {action: 'blade'});
  for (let i = 0; i < 30 && !eventsOf(kill, 'fall').length; i++) kill = play(kill);
  assert.equal(eventsOf(kill, 'fall')[0].take.style, 'ordinary');
  assert.ok(play(kill).hunt.gadgets[0].spent);
});

test('le capteur signale une fois ce qui bouge dans son champ, l’oublie après son départ, et ignore l’immobile', () => {
  const s = scene('grazer', {distance: 30, edit: {activity: 'graze'}});
  place(s.log, 'stalker', {distance: 200, bearing: 1, edit: {activity: 'hunt'}});
  const still = place(s.log, 'alpha', {distance: 24, bearing: 2, protection: 'helpless', edit: {activity: 'rest'}});
  const at = travel(s.log.exo, 0, 20, radius);
  s.hunt.world = world;
  s.hunt.gadgets.push({kind: 'sensor', lat: at.lat, lon: at.lon, from: -sensor.armTicks, held: null, spent: false, marks: {}});
  const calm = {perched: true};
  let turn = wait(s, sensor.everyTicks, calm);
  assert.deepEqual(eventsOf(turn, 'sensed').map(e => [e.id, e.hunter]), [[s.id, false]]);
  assert.ok(!turn.hunt.gadgets[0].marks[still.id]);
  assert.equal(eventsOf(wait(turn, sensor.everyTicks * 3, calm), 'sensed').length, 0);
  const seen = readGadgets(turn.hunt.gadgets, turn.log, world, turn.log.exo, radius, turn.hunt.save.tick);
  assert.equal(seen.count, 1); assert.ok(seen.mark.name && !seen.mark.hunter); assert.equal(seen.sensors, sensor.carry - 1);
  for (const h of turn.log.biosphere.regions) for (const a of h.animals) a.activity = 'rest';
  turn = wait(turn, 20, calm);
  for (let i = 0; i < 20; i++) turn = wait(turn, 20, calm);
  assert.deepEqual(turn.hunt.gadgets[0].marks, {});
});

test('le leurre conduit un prédateur dans le piège', () => {
  const s = scene('stalker', {distance: 52});
  let turn = play(s, {action: 'decoy', cloak: true});
  const {lat, lon} = turn.hunt.decoy;
  turn.hunt.gadgets.push({kind: 'trap', lat, lon, from: -trap.armTicks, held: null, spent: false, marks: {}});
  let ticks = 0, caught = 0;
  while (!caught && ticks++ < 560) { turn = play(turn, {cloak: true}); caught = eventsOf(turn, 'snared').length; }
  assert.equal(caught, 1);
});

test('abandonnés au loin ou en quittant le monde, ils reviennent à la ceinture', () => {
  let turn = play(scene(), {action: 'trap'});
  const far = travel(turn.log.exo, 2, data.leaveM + 60, radius);
  const away = wait({...turn, log: {...turn.log, exo: {...turn.log.exo, lat: far.lat, lon: far.lon}}}, 41);
  assert.deepEqual(away.hunt.gadgets, []);
  turn = play({...turn, log: {...turn.log, exo: {...turn.log.exo, onFoot: false}}});
  assert.deepEqual(turn.hunt.gadgets, []);
});

test('même déroulé à 30 et 144 images par seconde', () => {
  const s = armed(scene('alpha', {distance: 14}), 9);
  const run = hz => { let t = s; for (let i = 0; i < 6 * hz; i++) t = play(t, {action: i ? undefined : 'sensor'}, 1 / hz); return copy([t.hunt, t.log]); };
  assert.deepEqual(run(30), run(144));
});
