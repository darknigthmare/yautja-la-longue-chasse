import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, eventsOf, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {blade, heavy, lance, parry, hunter, predators, clock} = tuning, cast = tuning.throw;
const radius = api.exoHuntBody(world).radius;
const until = (start, type, input = {}, max = 400) => {
  let turn = start;
  for (let i = 0; i < max; i++) { turn = play(turn, i ? {...input, action: undefined} : input); if (eventsOf(turn, type).length) return turn; }
  assert.fail('Signal absent : ' + type);
};
const swing = arm => (arm.startup + arm.active + arm.recovery + 1) * dt;
/** Follows a charge until the beast is about to touch, then closes the guard. */
const meet = (start, action = 'parry') => {
  let turn = start;
  for (let i = 0; i < 60; i++) {
    const a = animals(turn.log)[0], {distance, bearing} = api.rangeTo(turn.log.exo, a, radius);
    turn.log = {...turn.log, exo: {...turn.log.exo, heading: bearing}};
    if (distance < 4) return play(turn, {action}, .5);
    turn = play(turn);
  }
  assert.fail('La charge ne vient pas');
};

test('coup lourd : lent, cher, il casse l’élan d’un prédateur que les lames n’arrêtent pas', () => {
  const told = until(scene('alpha', {distance: 8}), 'tell'), beast = animals(told.log)[0];
  const beside = api.travel(beast, beast.heading, 2.4, radius), s = {hunt: told.hunt, log: {...told.log, exo: {...told.log.exo, lat: beside.lat, lon: beside.lon, heading: beside.turn + beast.heading + Math.PI}}};
  const light = play(s, {action: 'blade'}, swing(blade)), hard = play(s, {action: 'heavy'}, swing(heavy));
  assert.ok(heavy.startup > 2 * blade.startup);
  assert.equal(eventsOf(light, 'stagger').length, 0);
  assert.equal(eventsOf(hard, 'stagger').length, 1);
  assert.equal(eventsOf(hard, 'wound')[0].weapon, 'blade');
  assert.equal(eventsOf(hard, 'wound')[0].damage, heavy.damage);
  assert.deepEqual(eventsOf(hard, 'blade').map(e => [e.phase, e.arm]), ['startup', 'active', 'recovery', 'idle'].map(p => [p, 'heavy']));
  const tired = scene('alpha'); tired.hunt.save.stamina = heavy.cost - 1;
  assert.equal(eventsOf(play(tired, {action: 'heavy'}), 'refused')[0].reason, 'stamina');
});

test('aucune arme de main ne domine : le débit par seconde et par souffle reste voisin', () => {
  const rate = a => a.damage / (a.startup + a.active + a.recovery), thrift = a => a.damage / a.cost;
  for (const f of [rate, thrift]) { const all = [blade, heavy, lance].map(f); assert.ok(Math.max(...all) / Math.min(...all) < 1.3, all.join()); }
  assert.ok(lance.range > blade.range && lance.halfArcDeg < blade.halfArcDeg);
});

test('lance : elle touche hors de portée des lames, dans un axe étroit', () => {
  const s = scene('stalker', {distance: 4.6});
  assert.equal(eventsOf(play(s, {action: 'blade'}, swing(blade)), 'wound').length, 0);
  const thrust = play(s, {action: 'lance'}, (lance.startup + 1) * dt);
  assert.equal(eventsOf(thrust, 'wound')[0].weapon, 'lance'); assert.equal(thrust.hunt.spear, null);
  const wide = scene('stalker', {distance: 4.6, bearing: s.log.exo.heading + .5});
  assert.equal(eventsOf(play(wide, {action: 'lance'}, .4), 'wound').length, 0);
});

test('lancer : plus loin, la lance part, reste où elle tombe et se reprend à pied', () => {
  const s = scene('stalker', {distance: 20}), before = copy(s), gone = play(s, {action: 'lance'});
  assert.deepEqual(copy(s), before);
  assert.equal(eventsOf(gone, 'throw').length, 1); assert.equal(eventsOf(gone, 'wound')[0].damage, cast.damage);
  assert.equal(gone.hunt.save.stamina, hunter.stamina - cast.cost);
  const {spear} = gone.hunt; assert.ok(Math.abs(api.rangeTo(gone.log.exo, spear, radius).distance - 20) < .2);
  const wait = play({...gone, log: {...gone.log, biosphere: undefined}}, {}, 2);
  assert.equal(eventsOf(play(wait, {action: 'lance'}), 'refused')[0].reason, 'spear');
  assert.ok(wait.hunt.spear);
  const there = play({hunt: wait.hunt, log: {...wait.log, exo: {...wait.log.exo, lat: spear.lat, lon: spear.lon}}});
  assert.equal(eventsOf(there, 'spear').length, 1); assert.equal(there.hunt.spear, null);
  // A colossus or a sentinel in the axis is worth a throw as well; nothing in sight is worth none.
  const bare = {...scene('stalker', {distance: 60})};
  assert.equal(eventsOf(play(bare, {action: 'lance'}), 'throw').length, 0);
  const far = play(bare, {action: 'lance', mark: 18});
  assert.equal(eventsOf(far, 'throw').length, 1); assert.equal(eventsOf(far, 'miss').length, 1);
  assert.ok(api.rangeTo(far.log.exo, far.hunt.spear, radius).distance <= 18.1);
});

test('parade : au bon moment elle retourne la charge et ouvre une riposte ; trop tôt elle laisse à découvert', () => {
  for (const role of ['stalker', 'alpha']) {
    const charge = until(scene(role, {distance: 8}), 'charge'), held = meet(charge);
    assert.equal(eventsOf(held, 'parried').length, 1, role); assert.equal(eventsOf(held, 'hurt').length, 0);
    assert.equal(held.hunt.save.health, hunter.health);
    const a = Object.values(held.hunt.actors)[0]; assert.equal(a.mode, 'recover');
    assert.ok(a.until - held.hunt.save.tick > predators[role].recoverTicks - 20, 'plus longtemps à découvert qu’après une esquive');
    const beast = animals(held.log)[0], {bearing} = api.rangeTo(held.log.exo, beast, radius);
    const answer = play({hunt: held.hunt, log: {...held.log, exo: {...held.log.exo, heading: bearing}}}, {action: 'blade'}, .3);
    const wound = eventsOf(answer, 'wound')[0]; assert.ok(wound.riposte); assert.ok(wound.damage >= Math.round(blade.damage * parry.riposte));
    assert.equal(answer.hunt.riposteUntil, 0);
    const early = until(until(scene(role, {distance: 8}), 'tell'), 'hurt', {action: 'parry'}, 90);
    assert.equal(eventsOf(early, 'parried').length, 0, 'garde fermée dès l’avertissement : déjà rouverte à l’impact');
  }
  const blind = until(scene('stalker', {distance: 8}), 'charge');
  let turn = blind;
  while (api.rangeTo(turn.log.exo, animals(turn.log)[0], radius).distance >= 4) turn = play(turn);
  turn.log = {...turn.log, exo: {...turn.log.exo, heading: api.rangeTo(turn.log.exo, animals(turn.log)[0], radius).bearing + Math.PI}};
  assert.equal(eventsOf(play(turn, {action: 'parry'}, .5), 'hurt').length, 1, 'une garde ne couvre pas le dos');
});

test('parade des autres mondes : un coup se détourne, un colosse s’adoucit, un gaz passe', () => {
  const s = {...scene('stalker', {distance: 60})}, closed = play(s, {action: 'parry'});
  const taken = raw => play(closed, {harm: [{id: 'x', damage: raw}]});
  assert.equal(eventsOf(taken(26), 'parried')[0].id, 'x');
  assert.equal(taken(40).hunt.save.health, hunter.health - 40 * parry.softened);
  assert.equal(taken(5).hunt.save.health, hunter.health - 5);
  assert.equal(eventsOf(play(closed, {action: 'blade'}), 'refused')[0].reason, 'busy');
  const over = play(closed, {}, (parry.window + parry.recovery + 1) * dt);
  assert.equal(over.hunt.guard, null);
});

test('même combat à 30, 60 et 144 images par seconde', () => {
  const s = scene('alpha', {distance: 9}), run = hz => {
    let turn = s; const events = [], plan = {0: 'lance', 2: 'parry', 3: 'heavy', 5: 'lance'};
    for (let i = 0; i < 6 * hz; i++) { turn = play(turn, {action: i % hz ? undefined : plan[i / hz]}, 1 / hz); events.push(...turn.events); }
    return {hunt: turn.hunt, events};
  };
  assert.deepEqual(run(30), run(60)); assert.deepEqual(run(144), run(60));
});

test('le coup se traduit pour les plantes, colosses et cités avec sa propre portée', () => {
  const of = events => api.blowIn(events.map(e => ({tick: 1, ...e})));
  assert.equal(of([]), undefined);
  assert.equal(of([{type: 'blade', phase: 'startup', arm: 'heavy'}]), undefined);
  assert.deepEqual([of([{type: 'blade', phase: 'active', arm: 'heavy'}])].map(b => [b.weapon, b.damage, b.quiet])[0], ['blade', heavy.damage, true]);
  assert.equal(of([{type: 'blade', phase: 'active', arm: 'lance'}]).reachM, lance.range);
  assert.deepEqual([of([{type: 'throw'}, {type: 'wound', weapon: 'lance'}])].map(b => [b.weapon, b.reachM, b.quiet, b.struck])[0], ['plasma', cast.range, true, true]);
  assert.equal(of([{type: 'plasma'}]).quiet, false);
});

test('registre : V2 devient V3 sans rien perdre ; une V2 qui cite la lance est refusée ; le trophée de lance est honoré', () => {
  let turn = scene('stalker', {distance: 4});
  turn.hunt = {...turn.hunt, save: {...turn.hunt.save}};
  for (let i = 0; i < 12 && !turn.hunt.save.takes.length; i++) {
    const {bearing} = api.rangeTo(turn.log.exo, animals(turn.log)[0], radius);
    turn = play({hunt: {...turn.hunt, save: {...turn.hunt.save, health: 100, stamina: 100}}, log: {...turn.log, exo: {...turn.log.exo, heading: bearing}}}, {action: 'lance'}, swing(lance));
  }
  const [take] = turn.hunt.save.takes; assert.equal(take?.weapon, 'lance'); assert.ok(take.value > 0);
  assert.ok(api.validExoHuntState(turn.hunt.save));
  const old = {...turn.hunt.save, version: 2, takes: []}, read = api.readExoHuntState(JSON.stringify(old));
  assert.equal(read.status, 'ok'); assert.deepEqual(read.state, {...old, version: 3});
  assert.equal(api.readExoHuntState(JSON.stringify({...turn.hunt.save, version: 2})).status, 'invalid');
  assert.ok(api.exoHonorValue(20, 'duel', 'lance') < api.exoHonorValue(20, 'duel', 'blade') && api.exoHonorValue(20, 'duel', 'lance') > api.exoHonorValue(20, 'duel', 'plasma'));
  assert.equal(clock.hz, 40);
});
