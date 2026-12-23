import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, eventsOf, place, play, scene, tuning} from './spee-exo-fixture.mjs';

const {casters, rangeds, launcherOf, flightTuning, stockLeft, swollen, familyOf, kitOf, newLoadout, validLoadout, readLoadout, ArsenalSession, ARSENAL_KEY, blowIn, validExoHuntState} = api;
const {hz} = tuning.clock, all = [...casters, ...rangeds];
const slotOf = w => casters.includes(w) ? 'caster' : 'ranged', actionOf = w => casters.includes(w) ? 'plasma' : 'launch';
const kit = w => kitOf({...newLoadout(), [slotOf(w)]: w.id});
/** Beasts that stand still: only the weapon is judged. */
function pinned(s, input, seconds) {
  const spots = animals(s.log).map(({lat, lon}) => ({lat, lon})), events = [];
  let turn = s;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    animals(turn.log).forEach((a, n) => Object.assign(a, spots[n]));
    turn = play(turn, i ? {...input, action: undefined} : input); events.push(...turn.events);
  }
  return {...turn, events};
}
const shoot = (s, w, seconds = 2.6, input = {}) => pinned(s, {action: actionOf(w), kit: kit(w), maskOn: true, ...input}, seconds);
const wounds = turn => eventsOf(turn, 'wound');
const near = (w, niche = 'alpha') => scene(niche, {distance: Math.min(w.blast ? 12 : 9, w.range * .5)});

test('vingt-cinq armes d’énergie et vingt-trois de jet ou de tir, complètes et distinctes', () => {
  assert.equal(casters.length, 25); assert.equal(rangeds.length, 23);
  assert.equal(new Set(all.map(w => w.id)).size, 48); assert.equal(new Set(all.map(w => w.name)).size, 48);
  assert.equal(new Set(all.map(({id, name, text, source, tint, ...rule}) => (void [id, name, text, source, tint], JSON.stringify(rule)))).size, 48, 'deux armes jouent pareil');
  for (const w of all) {
    assert.ok(w.name && w.text && w.source && /^#[0-9a-f]{6}$/.test(w.tint), w.id);
    for (const key of ['damage', 'range', 'halfArcDeg', 'noise', 'cooldown']) assert.ok(w[key] > 0, w.id + ' ' + key);
    assert.ok(casters.includes(w) ? w.charge !== undefined && w.charge < tuning.mask.charge : w.cost > 0 && w.cost < tuning.hunter.stamina && w.carry >= 1, w.id);
    assert.equal(familyOf(w), casters.includes(w) ? 'plasma' : 'lance');
  }
});

test('chaque arme touche, paie son prix et se tait hors de portée', () => {
  for (const w of all) {
    const s = near(w), before = s.hunt.save, turn = shoot(s, w), hit = wounds(turn).filter(e => e.by === w.id);
    assert.ok(hit.length, w.id + ' ne touche pas'); assert.ok(hit[0].damage >= Math.min(w.damage, 1), w.id);
    const first = shoot(near(w), w, dt);
    if (w.charge) assert.ok(first.hunt.save.charge <= before.charge - w.charge + .01, w.id + ' charge');
    if (w.cost) assert.ok(first.hunt.save.stamina <= before.stamina - w.cost + 1, w.id + ' souffle');
    if (w.carry !== undefined) assert.equal(stockLeft(first.hunt.stock, w), w.carry - 1, w.id);
    assert.equal(blowIn(first.events).reachM, w.range, w.id); assert.ok(validExoHuntState(turn.hunt.save), w.id);
    if (w.range < 80) { const out = shoot(scene('stalker', {distance: w.range + (w.blast?.[0] ?? 0) + 6}), w); assert.equal(wounds(out).length, 0, w.id + ' dépasse sa portée'); assert.ok(w.blast || eventsOf(out, 'miss').length, w.id); }
  }
});

test('rien ne part et rien n’est dépensé tant qu’une condition manque', () => {
  const refuse = (w, edit, input, reason) => {
    const s = near(w); edit?.(s); const saved = copy(s.hunt.save), turn = shoot(s, w, dt, input);
    assert.equal(eventsOf(turn, 'refused')[0]?.reason, reason, w.id); assert.equal(turn.hunt.fired, null); assert.ok(turn.hunt.save.charge >= saved.charge && turn.hunt.save.stamina >= saved.stamina);
  };
  const jungle = launcherOf('jungle-caster'), disc = launcherOf('hunter-disc');
  refuse(jungle, s => { s.hunt.save.charge = jungle.charge - 1; }, {}, 'charge');
  refuse(disc, s => { s.hunt.save.stamina = disc.cost - 1; }, {}, 'stamina');
  refuse(jungle, undefined, {maskOn: false}, 'mask'); refuse(launcherOf('bolt-gun'), undefined, {maskOn: false}, 'mask');
  refuse(launcherOf('missile-battery'), s => { s.log.exo.motion = 3; }, {}, 'still');
  assert.ok(wounds(shoot(near(launcherOf('wrist-cannon')), launcherOf('wrist-cannon'), 1, {maskOn: false})).length, 'le canon de poignet se passe du masque');
});

test('une rafale part coup par coup et suit le regard', () => {
  for (const w of all.filter(w => w.volley)) {
    const turn = shoot(near(w), w), shots = turn.events.filter(e => (e.type === 'plasma' || e.type === 'launch') && e.by === w.id);
    assert.equal(shots.length, Math.min(w.volley[0], w.carry ?? 99), w.id); assert.ok(shots.every((e, i) => !i || e.tick - shots[i - 1].tick === w.volley[1]), w.id);
  }
  const w = launcherOf('spinning-caster'), dodged = play(play(near(w), {action: 'plasma', kit: kit(w), maskOn: true}, dt * 4), {action: 'dodge', kit: kit(w)}, .1);
  assert.equal(dodged.hunt.volley, null, 'une esquive coupe la rafale');
});

test('tenir la détente charge le tir ; la lâcher le libère, plus fort et plus cher', () => {
  const w = launcherOf('jungle-caster'), k = kit(w);
  let s = pinned(near(w), {action: 'plasma', draw: 'caster', kit: k, maskOn: true}, w.swell.ticks / hz + .1);
  assert.equal(s.hunt.fired, null); assert.ok(s.hunt.swell); assert.equal(swollen(w, s.hunt.save.tick - s.hunt.swell.from), 1);
  const charge = s.hunt.save.charge; s = pinned(s, {kit: k, maskOn: true}, .1);
  const [hit] = wounds(s), [light] = wounds(shoot(near(w), w, .2));
  assert.ok(hit.damage > light.damage * 1.6, hit.damage + ' contre ' + light.damage); assert.ok(charge - s.hunt.save.charge > w.charge * 1.5);
});

test('le disque passe d’un corps à l’autre puis revient dans la main', () => {
  const w = launcherOf('hunter-disc'), s = scene('stalker', {distance: 12});
  for (const [index, side] of [[1, .35], [2, -.35]]) place(s.log, 'stalker', {distance: 14, bearing: s.log.exo.heading + side, index});
  const turn = shoot(s, w, 5), hits = wounds(turn).filter(e => e.by === w.id);
  assert.equal(new Set(hits.map(e => e.id)).size, 3); assert.equal(hits.length, 3); assert.equal(eventsOf(turn, 'caught').length, 1);
  assert.ok(hits.every((e, i) => !i || e.tick > hits[i - 1].tick)); assert.equal(turn.hunt.flight, null); assert.equal(stockLeft(turn.hunt.stock, w), 1);
  const away = pinned(shoot(scene('stalker', {distance: 30}), w, dt), {kit: kit(w)}, w.cooldown / hz + .1);
  assert.ok(away.hunt.flight); assert.equal(eventsOf(shoot(away, w, dt), 'refused')[0].reason, 'ammo');
});

test('l’étoile qui manque reste plantée et se reprend à pied', () => {
  const w = launcherOf('six-shuriken'), s = scene('stalker', {distance: 60}); s.log.exo.pitch = -.12;
  let turn = shoot(s, w, 2); assert.equal(eventsOf(turn, 'stuck').length, 1); assert.equal(turn.hunt.shafts.length, 1); assert.equal(stockLeft(turn.hunt.stock, w), 0);
  Object.assign(turn.log.exo, (({lat, lon}) => ({lat, lon}))(turn.hunt.shafts[0])); turn = play(turn, {kit: kit(w)}, .2);
  assert.equal(eventsOf(turn, 'fetched').length, 1); assert.equal(turn.hunt.shafts.length, 0); assert.equal(stockLeft(turn.hunt.stock, w), 1);
});

test('filets, bolas et froid immobilisent, moins longtemps les plus grands, et n’offrent aucun duel', () => {
  for (const w of rangeds.filter(w => w.hold)) {
    const small = shoot(near(w, 'stalker'), w, w.blast ? 1.6 : .4), big = shoot(near(w), w, w.blast ? 1.6 : .4), [net] = eventsOf(small, 'netted');
    assert.equal(net?.by, w.id, w.id); const a = small.hunt.actors[net.id], b = big.hunt.actors[eventsOf(big, 'netted')[0].id];
    assert.equal(a.mode, 'held', w.id); assert.equal(b.mode, 'held', w.id); assert.ok(w.hold[0] > w.hold[1]);
    const at = copy(animals(small.log)[0]), later = play(small, {kit: kit(w)}, 1); assert.ok(Math.abs(animals(later.log)[0].lat - at.lat) < 1e-9, w.id + ' marche encore');
    const freed = play(small, {kit: kit(w)}, w.hold[0] / hz + .2); assert.ok(eventsOf(freed, 'freed').length, w.id); assert.ok(!eventsOf(freed, 'charge').some(e => e.tick < net.tick + w.hold[0] - 2), w.id);
  }
});

test('un souffle frappe autour de lui, épargne les petits, et brûle qui l’a lancé trop près', () => {
  const w = launcherOf('plasma-grenade'), s = scene('stalker', {distance: 14}); place(s.log, 'stalker', {distance: 16, bearing: s.log.exo.heading + .15, index: 1}); s.log.exo.pitch = -.06;
  const turn = shoot(s, w, 2), [boom] = eventsOf(turn, 'blast'); assert.ok(boom); assert.equal(turn.hunt.fuses.length, 0); assert.ok(wounds(turn).length >= 1);
  assert.equal(turn.hunt.save.health, 100);
  const close = scene('stalker', {distance: 40}); close.log.exo.pitch = -1.3; const burnt = shoot(close, w, 2);
  assert.equal(burnt.hunt.save.health, 100 - flightTuning.selfHarm);
  const cold = scene('stalker', {distance: 40}); cold.log.exo.pitch = -1.3; assert.equal(shoot(cold, launcherOf('cryo-grenade'), 2).hunt.save.health, 100);
});

test('le plasma sombre pèse selon la vie, le rayon long traverse, la brûlure continue', () => {
  const dark = launcherOf('omni-dark'), hit = niche => wounds(shoot(near(dark, niche), dark, .2))[0].damage; assert.ok(hit('alpha') > hit('stalker'));
  const rail = launcherOf('rail-caster'), line = scene('stalker', {distance: 10}); place(line.log, 'stalker', {distance: 18, index: 1}); assert.equal(new Set(wounds(shoot(line, rail, .2)).map(e => e.id)).size, 2);
  const fire = launcherOf('omni-fire'), burnt = shoot(near(fire), fire, .1), id = wounds(burnt)[0].id, hp = burnt.hunt.actors[id].hp; assert.ok(pinned(burnt, {kit: kit(fire)}, 2).hunt.actors[id].hp < hp - 5);
});

test('ce qui se refait revient avec le temps, jamais au-delà du compte', () => {
  const w = launcherOf('net-gauntlet'), s = shoot(scene('stalker', {distance: 60}), w, dt), later = play(s, {kit: kit(w)}, w.restock / hz + 1);
  assert.equal(stockLeft(s.hunt.stock, w), w.carry - 1); assert.equal(stockLeft(later.hunt.stock, w), w.carry); assert.equal(stockLeft(play(later, {kit: kit(w)}, w.restock / hz + 1).hunt.stock, w), w.carry);
});

test('l’équipement d’avant est repris avec les deux nouvelles armes de départ', () => {
  const old = {version: 1, main: 'great-axe', wrist: 'scimitar'}, now = readLoadout(old);
  assert.deepEqual(now, {...newLoadout(), main: 'great-axe', wrist: 'scimitar'}); assert.ok(validLoadout(now)); assert.equal(now.version, 2);
  for (const bad of [{...now, caster: 'x'}, {...now, ranged: 'jungle-caster'}, {...now, more: 1}, {...now, version: 3}]) assert.ok(!validLoadout(bad));
  const raw = {[ARSENAL_KEY]: JSON.stringify(old)}, store = {getItem: k => raw[k] ?? null, setItem(k, v) { raw[k] = v; }}, session = new ArsenalSession(store);
  assert.equal(session.kit.main.id, 'great-axe'); assert.equal(session.kit.caster.id, 'jungle-caster'); assert.equal(session.kit.ranged.id, 'hunter-disc');
});
