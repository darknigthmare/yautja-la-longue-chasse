import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, eventsOf, place, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {airNote, clearAir, decoyTuning: decoy, senseAir, exoHuntBody, exoResidentControl, rangeTo, validBiosphere, validExoHuntState} = api;
const {radius} = exoHuntBody(world);
const calm = {fog: .2, grit: 0, fall: 0, falling: 'rain', wind: 4};
const {sense} = tuning;
const alerted = (niche, distance, input) => {
  const s = scene(niche, {distance});
  return !!play(s, input).hunt.actors[s.id];
};

test('un air calme ne change rien, chaque temps atténue ses propres sens et reste borné', () => {
  assert.deepEqual(senseAir(calm), clearAir);
  assert.equal(airNote(clearAir), '');
  const rain = senseAir({...calm, fall: 1}), snow = senseAir({...calm, fall: 1, falling: 'snow'}), sand = senseAir({...calm, fall: 1, falling: 'sand', grit: 1, wind: 20}), fog = senseAir({...calm, fog: 1});
  assert.ok(rain.scent < snow.scent && rain.sound < snow.sound && rain.marks < 1);
  assert.ok(sand.sight < rain.sight && fog.sight < rain.sight);
  assert.equal(fog.sound, 1);
  assert.equal(airNote(rain), 'Pas et odeur couverts');
  assert.equal(airNote(fog), 'Vue courte');
  for (const air of [rain, snow, sand, fog, senseAir({fog: 9, grit: 9, fall: 9, falling: 'rain', wind: 900})])
    for (const v of Object.values(air)) assert.ok(v > 0 && v <= 1);
});

test('la brume raccourcit la vue des bêtes et celle du masque, la pluie couvre les pas', () => {
  const far = sense.visionM * .8, fog = {...clearAir, sight: .42};
  assert.ok(alerted('stalker', far));
  assert.ok(!alerted('stalker', far, {air: fog}));
  const s = scene('grazer', {distance: 29});
  assert.equal(eventsOf(play(s, {action: 'scan'}), 'scan').length, 1);
  assert.equal(eventsOf(play(s, {action: 'scan', air: fog}), 'refused')[0].reason, 'target');
  assert.ok(api.readExoSight(s.hunt, s.log).sight);
  assert.equal(api.readExoSight(s.hunt, s.log, fog).sight, undefined);
  const heard = scene('grazer', {distance: sense.grazerM + 2});
  heard.log.exo.motion = (sense.grazerM + 4) / sense.footstepFactor;
  assert.ok(play(heard).hunt.actors[heard.id]);
  assert.ok(!play(heard, {air: {...clearAir, sound: .5}}).hunt.actors[heard.id]);
});

test('leurre : charge, délai, masque requis, durée exacte, entrées intactes et sauvegarde inchangée', () => {
  const s = scene(), before = copy(s);
  const thrown = play(s, {action: 'decoy'});
  assert.deepEqual(copy(s), before);
  assert.deepEqual(eventsOf(thrown, 'decoy').map(e => e.on), [true]);
  assert.equal(thrown.hunt.save.charge, tuning.mask.charge - decoy.charge);
  const {distance} = rangeTo(s.log.exo, thrown.hunt.decoy, radius);
  assert.ok(distance > 0 && distance <= decoy.throwM + .01);
  assert.ok(validExoHuntState(thrown.hunt.save));
  assert.equal(eventsOf(play(thrown, {action: 'decoy'}), 'refused')[0].reason, 'decoy');
  const almost = play(thrown, {}, (decoy.lifeTicks - 1) * dt);
  assert.ok(almost.hunt.decoy);
  const over = play(almost);
  assert.equal(over.hunt.decoy, null);
  assert.deepEqual(eventsOf(over, 'decoy').map(e => e.on), [false]);
  assert.equal(eventsOf(play(over, {}, (decoy.cooldownTicks - decoy.lifeTicks) * dt), 'decoy').length, 0);
  assert.equal(eventsOf(play(s, {action: 'decoy', maskOn: false}), 'refused')[0].reason, 'mask');
  const flat = scene(); flat.hunt.save.charge = decoy.charge - 1;
  assert.equal(eventsOf(play(flat, {action: 'decoy'}), 'refused')[0].reason, 'charge');
});

test('un prédateur qui ne sent pas le chasseur rejoint le leurre et le casse, sans engager le duel', () => {
  const s = scene('stalker', {distance: 52});
  let turn = play(s, {action: 'decoy', cloak: true});
  const start = rangeTo(turn.hunt.decoy, animals(turn.log)[0], radius).distance;
  turn = play(turn, {cloak: true}, 2);
  assert.ok(turn.hunt.decoy.drawn[s.id]);
  assert.equal(turn.hunt.actors[s.id], undefined);
  const [a] = animals(turn.log);
  assert.ok(rangeTo(turn.hunt.decoy, a, radius).distance < start - 4);
  assert.ok(exoResidentControl(turn.hunt, turn.log)(turn.log.biosphere.regions[0], a), 'le monde vivant ne le conduit plus');
  assert.ok(validBiosphere(turn.log.biosphere));
  let ticks = 0;
  while (turn.hunt.decoy && ticks++ < decoy.lifeTicks) turn = play(turn, {cloak: true});
  assert.ok(ticks < decoy.lifeTicks - 90, 'cassé avant son terme');
  const [there] = animals(turn.log);
  assert.ok(!exoResidentControl(turn.hunt, turn.log)(turn.log.biosphere.regions[0], there));
});

test('un troupeau s’écarte, un jeune et une bête qui voit le chasseur ne sont pas distraits', () => {
  const s = scene('grazer', {distance: 34});
  let turn = play(s, {action: 'decoy', cloak: true});
  const start = rangeTo(turn.hunt.decoy, animals(turn.log)[0], radius).distance;
  turn = play(turn, {cloak: true}, 2);
  assert.ok(rangeTo(turn.hunt.decoy, animals(turn.log)[0], radius).distance > start + 3);
  const near = scene('stalker', {distance: 10});
  const seen = play(play(near, {action: 'decoy'}), {}, .5);
  assert.ok(seen.hunt.actors[near.id]);
  assert.ok(!seen.hunt.decoy.drawn[near.id]);
});

test('un prédateur qui a perdu le chasseur suit le leurre, et le coup suivant compte comme une approche', () => {
  const s = scene('stalker', {distance: 24});
  let turn = play(s);
  assert.equal(turn.hunt.actors[s.id].mode, 'circle');
  turn = play(turn, {action: 'decoy', cloak: true}, .5);
  assert.equal(turn.hunt.actors[s.id], undefined);
  const e = turn.log.exo, [a] = animals(turn.log), {bearing, distance} = rangeTo(e, a, radius);
  const pitch = Math.atan2(api.makeTerrain(exoHuntBody(world)).sample(a) + tuning.aim.targetM - e.floor - tuning.aim.eyeM, distance);
  assert.ok(api.readExoSight(turn.hunt, {...turn.log, exo: {...e, heading: bearing, pitch}}).sight.drawn);
  const shot = play({...turn, log: {...turn.log, exo: {...e, heading: bearing, pitch}}}, {action: 'plasma', cloak: true});
  assert.equal(eventsOf(shot, 'wound').length, 1);
  assert.ok(shot.hunt.actors[s.id].ambushed);
});

test('même déroulé à 30 et 144 images par seconde avec un leurre', () => {
  const s = scene('alpha', {distance: 45});
  place(s.log, 'grazer', {distance: 30, bearing: .3});
  const run = hz => { let t = s; for (let i = 0; i < 3 * hz; i++) t = play(t, {action: i ? undefined : 'decoy', cloak: true}, 1 / hz); return copy([t.hunt, t.log]); };
  assert.deepEqual(run(30), run(144));
});
