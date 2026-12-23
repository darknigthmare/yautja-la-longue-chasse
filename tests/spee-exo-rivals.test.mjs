import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, jd, play, scene, world} from './spee-exo-fixture.mjs';

const {rivalData: data} = api, radius = api.exoHuntBody(world).radius, terrain = api.makeTerrain(api.exoHuntBody(world));
const met = (more = {}) => ({...api.newEncounter(), ...more, wounds: {blade: 0, plasma: 0, lance: 0, ...more.wounds}});
const shelf = () => { const kept = new Map(); return {getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v)}; };
const events = (id, ...types) => types.map(type => ({type, id, weapon: 'blade'}));
const watch = (s, log, hunt, list = [], seconds = dt, quiet = false) => s.step(log, jd, seconds, {events: list, hunt, quiet});
const named = (more = {}, niche = 'stalker') => {
  const s = scene(niche, {distance: 9}), r = api.remember(api.newRivals(), world, s.a, met({wounds: {blade: 2}, ...more}), false, jd);
  return {...s, r, b: r.beasts[0]};
};

test('un nom se gagne : deux blessures survécues ou un chasseur au sol, jamais une égratignure', () => {
  const {a} = scene('stalker'), start = api.newRivals(), before = copy(start);
  assert.equal(api.remember(start, world, a, met({wounds: {plasma: 1}, dodge: 9}), false, jd), start);
  const burnt = api.remember(start, world, a, met({wounds: {plasma: 2}}), false, jd).beasts[0];
  assert.equal(burnt.origin, 'plasma'); assert.equal(burnt.meets, 1); assert.equal(burnt.wins, 0);
  const victor = api.remember(start, world, a, met(), true, jd).beasts[0];
  assert.equal(victor.origin, 'victor'); assert.equal(victor.wins, 1);
  assert.deepEqual(start, before);
  assert.equal(api.rivalName(burnt), api.rivalName(copy(burnt))); assert.notEqual(api.rivalName(burnt), api.rivalName(victor));
  assert.ok(data.names.plasma.some(t => api.rivalName(burnt).endsWith(t)));
});

test('ni proie, ni Terre, ni seconde rivale sur le même monde', () => {
  const start = api.newRivals(), hurt = met({wounds: {blade: 5}});
  for (const niche of ['grazer', 'runner']) assert.equal(api.remember(start, world, scene(niche).a, hurt, true, jd), start);
  assert.equal(api.remember(start, {system: 'sol', body: 'earth'}, scene('alpha').a, hurt, true, jd), start);
  const {r} = named(); assert.equal(api.remember(r, world, scene('alpha').a, hurt, true, jd), r);
});

test('elle garde ses cicatrices et n’apprend que ce qu’elle a vu', () => {
  const {r, a, b} = named();
  assert.deepEqual(api.lessons(b), []); assert.equal(api.scarCode(b), 2);
  const again = more => api.remember(r, world, a, met(more), false, jd + 1).beasts[0];
  assert.deepEqual(api.lessons(again({dodge: 2, parry: 1})), ['feint']);
  assert.deepEqual(api.lessons(again({wounds: {plasma: 3}})), ['weave']);
  assert.deepEqual(api.lessons(again({veil: 1})), ['nose']);
  assert.deepEqual(api.lessons(again({wounds: {lance: 2}})), ['stout']);
  assert.equal(api.scarCode(again({wounds: {blade: 9, plasma: 1, lance: 2}})), 3 + 4 + 32);
  assert.equal(again({}).meets, 2); assert.equal(again({}).seen, jd + 1);
  const old = {...b, meets: 400, wins: 50}, top = data.growth.most;
  assert.equal(api.edgeOf(old, 'x').bulk, 1 + data.growth.bulk * top); assert.ok(api.rivalSize(old) < 1.25);
});

test('feinte : elle bande ses muscles deux fois avant de partir ; louvoiement et peau épaisse', () => {
  const {hunt, log, id, b} = named({dodge: 3}), rival = api.edgeOf(b, id);
  const count = input => { const seen = []; let turn = {hunt, log}; for (let i = 0; i < 500 && !seen.includes('charge'); i++) { turn = play(turn, input); for (const e of turn.events) if (['tell', 'feint', 'charge'].includes(e.type)) seen.push(e.type); } return seen; };
  assert.deepEqual(count({rival}), ['tell', 'feint', 'charge']); assert.deepEqual(count({}), ['tell', 'charge']);
});

test('elle est plus dure et frappe plus fort, dans les limites du registre', () => {
  const {hunt, log, id, b} = named(), rival = api.edgeOf({...b, meets: 8}, id);
  const alone = play({hunt, log}), feared = play({hunt, log}, {rival});
  assert.equal(feared.hunt.actors[id].hp, Math.round(alone.hunt.actors[id].hp * rival.bulk)); assert.ok(rival.bulk <= 1.4 && rival.bite <= 1.32);
  const sight = api.readExoSight(feared.hunt, feared.log, undefined, rival).sight; assert.equal(sight.hp, 1);
});

test('elle vient d’elle-même, sans avoir senti le chasseur', () => {
  const s = scene('stalker', {distance: 95, heading: 0}), r = api.remember(api.newRivals(), world, s.a, met({wounds: {blade: 2}}), false, jd), rival = api.edgeOf(r.beasts[0], s.id);
  const gap = turn => api.rangeTo(turn.log.exo, animals(turn.log)[0], radius).distance;
  const near = play(s, {rival}, 5), still = play(s, {}, 5);
  assert.ok(gap(near) < 95 - 3 * data.back.stalkMps); assert.ok(Math.abs(gap(still) - 95) < .5);
  assert.equal(near.hunt.rival, s.id); assert.ok(api.exoResidentControl(near.hunt, near.log)(s.h, s.a)); assert.ok(!api.exoResidentControl(still.hunt, still.log)(s.h, s.a));
});

test('retour : dans le dos, à bonne distance, une seule fois au monde', () => {
  const {log, b, a} = named();
  // Every neighbouring habitat carries forage, as the living world does.
  const here = log.biosphere.regions, bare = {...copy(here[0]), plots: Array(27).fill(null), animals: []};
  const life = {fraction: 0, regions: [...here]};
  for (let turn = 0; turn < 600; turn++) {
    const p = api.travel(log.exo, turn * .73, 60 + turn % 10 * 5, radius), pos = api.mul(api.surfaceFrame(p).up, radius), cell = api.regionOf(pos), i = api.plotIndex(pos);
    let h = life.regions.find(n => api.regionKey(n) === api.regionKey(cell)); if (!h) life.regions.push(h = {...copy(bare), ...cell});
    h.plots[i] ??= {lat: p.lat, lon: p.lon, food: .8, stress: 0, litter: 0};
  }
  const before = copy(life), valid = l => l.regions.every(h => api.validBiosphere({fraction: 0, regions: [h]})); let found = 0;
  for (let k = 0; k < 12; k++) {
    const at = {...log.exo, heading: api.wrap(k * Math.PI / 6)}, next = api.comeBack(life, b, at, terrain, k);
    if (next === life) continue;
    found++; assert.ok(valid(next));
    const back = next.regions.flatMap(h => h.animals).filter(n => n.seed === a.seed); assert.equal(back.length, 1);
    const {distance, bearing} = api.rangeTo(at, back[0], radius);
    assert.ok(distance >= data.back.nearM - 1 && distance <= data.back.farM + 1); assert.ok(Math.cos(bearing - at.heading) < 0);
    assert.equal(api.exoProtection(world, back[0]), 'worthy');
  }
  assert.ok(found >= 9, 'Retours possibles : ' + found); assert.deepEqual(copy(life), before);
});

test('séance : la fuite, la rencontre suivante et la mort s’écrivent une seule fois', () => {
  const store = shelf(), s = new api.ExoRivalSession(store), {log, hunt, id} = scene('stalker', {distance: 9});
  const fight = {...hunt, actors: {[id]: {mode: 'flee', forget: 10}}}, gone = {...hunt, actors: {[id]: {mode: 'lost', forget: 10}}};
  assert.equal(watch(s, log, fight, events(id, 'wound', 'wound')), null); assert.equal(s.register.beasts.length, 0);
  assert.match(watch(s, log, gone).text, /vous échappe/); assert.equal(watch(s, log, gone), null);
  assert.equal(s.edge(log).id, id); assert.equal(s.mark.wounds, 2);
  watch(s, log, fight, events(id, 'evaded', 'evaded', 'parried')); assert.match(watch(s, log, gone).text, /a appris · Elle feinte/);
  assert.ok(s.persist()); const kept = new api.ExoRivalSession(store); assert.deepEqual(kept.register, s.register);
  const take = {id}; assert.match(watch(s, log, hunt, [{type: 'fall', take}]).text, /est tombée/);
  assert.equal(s.edge(log), undefined); assert.equal(s.register.beasts[0].felled, jd); assert.ok(api.validRivals(copy(s.register)));
});

test('séance : le chasseur au sol lui donne un nom, un coup de colosse n’accuse personne', () => {
  const s = new api.ExoRivalSession(null), {log, hunt, id} = scene('alpha', {distance: 9});
  watch(s, log, {...hunt, actors: {[id]: {mode: 'circle', forget: 10}}}, events(id, 'hurt'));
  assert.match(watch(s, log, hunt, [{type: 'defeat'}]).text, /laissé au sol/); assert.equal(s.register.beasts[0].wins, 1);
  const other = new api.ExoRivalSession(null); watch(other, log, hunt, [{type: 'hurt', id: 'titan/1'}, {type: 'defeat'}]); assert.equal(other.register.beasts.length, 0);
});

test('registre : un contenu étranger, futur ou incohérent est conservé tel quel, jamais écrasé', () => {
  const {r} = named(), good = JSON.stringify(r); assert.deepEqual(api.readRivals(good), r);
  const bad = [{...r, version: 2}, {...r, beasts: [r.beasts[0], r.beasts[0]]}, {...r, more: 1}, ...[{seed: 2}, {niche: 'grazer'}, {body: 'earth'}, {origin: 'victor'}, {meets: 0}, {wins: 9}, {scars: {blade: -1, plasma: 0, lance: 0}}, {felled: 5}, {seen: jd - 9}].map(e => ({...r, beasts: [{...r.beasts[0], ...e}]}))];
  for (const v of bad) {
    const text = JSON.stringify(v), store = shelf(); store.setItem(api.RIVAL_KEY, text); assert.equal(api.readRivals(text), null, text);
    const s = new api.ExoRivalSession(store); assert.match(s.warning, /illisible/); assert.equal(s.persist(), false); assert.equal(store.getItem(api.RIVAL_KEY), text);
  }
});
