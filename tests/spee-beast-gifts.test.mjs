/** Beasts that fly, that hunt from under the ground, or whose wounds close: they stay fair to fight. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {api, copy, dt, eventsOf, play, scene, tuning} from './spee-exo-fixture.mjs';

const {giftTuning: gifts, giftGoal, giftStep, buried, exoSpecies} = api;
const flyer = {system: 'system-kaail', body: 'planet-kaail-prime'}, vermin = {system: 'system-umbra', body: 'planet-umbra-terminus'},
  lurker = {system: 'system-naraka', body: 'planet-naraka-delta'}, kalisk = {system: 'system-oseris', body: 'moon-saal-ridge'};
/** Plays tick by tick; keeps every event and stops when `until` says so. */
function run(start, ticks, input = () => ({}), until = () => false) {
  let turn = start; const events = [];
  for (let i = 0; i < ticks; i++) { turn = play(turn, input(turn, i)); events.push(...turn.events); if (until(turn)) return {turn, events, met: true}; }
  return {turn, events, met: false};
}
const met = (world, distance = 9, niche = 'stalker', edit) => ({...scene(niche, {world, distance, edit}), world});
const mode = (turn, id) => turn.hunt.actors[id]?.mode;

test('chaque don est écrit sur la carte de la bête, qui garde ses règles d’honneur', () => {
  for (const [w, niche, gift] of [[flyer, 'stalker', 'fly'], [vermin, 'stalker', 'fly'], [lurker, 'stalker', 'burrow'], [kalisk, 'alpha', 'regrow']]) {
    const {kin} = api.ecologyOf(w, api.exoHuntBody(w).biome).beasts[niche], card = exoSpecies(w, niche);
    assert.equal(api.giftOfKin(kin), gift); assert.ok(card.huntValue > 0 && card.hp > 0); assert.ok(!/Encerclement|Large cercle/.test(card.attack), card.attack);
  }
  assert.equal(api.giftOfKin(undefined), undefined); assert.equal(api.giftOfKin('hell-hound-stalker'), undefined);
});

test('la hauteur voulue est atteinte sans la dépasser, vers le haut comme vers le bas', () => {
  for (const gift of ['fly', 'burrow']) for (const m of ['circle', 'tell', 'charge', 'recover', 'flee', undefined]) {
    const goal = giftGoal(gift, m, 'hunt');
    for (const from of [-3, 0, 14]) { let h = from; for (let i = 0; i < 400; i++) { const next = giftStep(gift, h, goal, m, dt); assert.ok(Math.abs(next - goal) <= Math.abs(h - goal)); h = next; } assert.equal(h, goal); }
  }
});

test('une volante tourne hors de portée des lames, le tir l’atteint, puis elle plonge et se pose', () => {
  const s = met(flyer), up = run(s, 400, () => ({}), t => mode(t, s.id) === 'circle' && t.hunt.rise[s.id] > gifts.fly.circleM - .1);
  assert.ok(up.met, 'elle ne prend pas de hauteur');
  const strike = run(up.turn, 12, (_, i) => ({action: i ? undefined : 'blade'}));
  assert.equal(eventsOf({events: strike.events}, 'wound').length, 0);
  const dive = run(up.turn, 900, () => ({}), t => mode(t, s.id) === 'recover');
  assert.ok(dive.met && dive.turn.hunt.rise[s.id] < gifts.fly.reachM, 'elle ne descend pas');
  assert.ok(eventsOf({events: dive.events}, 'tell').length && eventsOf({events: dive.events}, 'charge').length);
  // On the ground long enough for a blade to answer.
  const down = run(dive.turn, gifts.fly.hunt.recoverTicks - 8, () => ({}), t => t.hunt.rise[s.id] === 0);
  assert.ok(down.met);
});

test('le plasma touche en vol ; un piège au sol ne la prend pas', () => {
  const s = met(flyer), up = run(s, 400, () => ({}), t => mode(t, s.id) === 'circle' && t.hunt.rise[s.id] > gifts.fly.circleM - .1).turn;
  const e = up.log.exo, a = api.exoResidentId && up.log.biosphere.regions.flatMap(h => h.animals)[0], {radius} = api.exoHuntBody(flyer), {distance, bearing} = api.rangeTo(e, a, radius);
  const terrain = api.makeTerrain(api.exoHuntBody(flyer)), aim = {...up, log: {...up.log, exo: {...e, heading: bearing, pitch: Math.atan2(terrain.sample(a) + tuning.aim.targetM + up.hunt.rise[s.id] - e.floor - tuning.aim.eyeM, distance)}}};
  assert.ok(eventsOf({events: run(aim, 6, (_, i) => ({action: i ? undefined : 'plasma'})).events}, 'wound').length, 'tir manqué');
  const flat = {...aim, log: {...aim.log, exo: {...aim.log.exo, pitch: 0}}};
  assert.equal(eventsOf({events: run(flat, 6, (_, i) => ({action: i ? undefined : 'plasma'})).events}, 'wound').length, 0);
  const {lat, lon} = a, set = turn => ({...turn, hunt: {...turn.hunt, gadgets: [{kind: 'trap', lat, lon, from: -9999, held: null, spent: false, marks: {}}]}});
  assert.equal(eventsOf({events: run(set(up), 2).events}, 'snared').length, 0);
  assert.equal(eventsOf({events: run(set({...up, hunt: {...up.hunt, rise: {[s.id]: 0}}}), 2).events}, 'snared').length, 1);
});

test('un fouisseur disparaît sous le sol, y échappe au tir, et jaillit pour mordre', () => {
  const s = met(lurker), under = run(s, 500, () => ({}), t => buried(t.hunt.rise[s.id] ?? 0));
  assert.ok(under.met && eventsOf({events: under.events}, 'gift').some(e => e.state === 'under'));
  const shot = run(under.turn, 5, (_, i) => ({action: i ? undefined : 'plasma'}));
  assert.equal(eventsOf({events: shot.events}, 'wound').length, 0);
  const out = run(under.turn, 900, () => ({}), t => mode(t, s.id) === 'recover');
  assert.ok(out.met && out.turn.hunt.rise[s.id] > -.2); assert.ok(eventsOf({events: out.events}, 'gift').some(e => e.state === 'out'));
});

test('le Kalisk referme ses plaies en se retirant, une fois, et revient plus dur ; une plaie ouverte l’en empêche', () => {
  const s = met(kalisk, 20, 'alpha'), full = exoSpecies(kalisk, 'alpha').hp;
  const wounded = extra => { const turn = run(s, 3).turn, hunt = copy(turn.hunt); hunt.save.tick = 400; hunt.cloaked = true;
    hunt.actors[s.id] = {...hunt.actors[s.id], hp: Math.round(full * .25), mode: 'flee', until: 400 + gifts.regrow.retreatTicks, forget: 400 + gifts.regrow.returnTicks, woundTick: 400, retreated: true, ...extra}; return {...turn, hunt}; };
  const healed = run(wounded({}), gifts.regrow.retreatTicks + 20, () => ({}), t => t.hunt.actors[s.id]?.raged);
  assert.ok(healed.met, 'elle ne revient pas');
  const {hp} = healed.turn.hunt.actors[s.id]; assert.ok(hp > full * .5 && hp <= Math.round(full * gifts.regrow.cap), `${hp} sur ${full}`);
  assert.ok(eventsOf({events: healed.events}, 'gift').some(e => e.state === 'mends'));
  const open = run(wounded({bleed: {each: 1, from: 400, until: 5000}}), 200);
  assert.ok(open.turn.hunt.actors[s.id].hp <= full * .25 + 1); assert.ok(!eventsOf({events: open.events}, 'gift').some(e => e.state === 'mends'));
});
