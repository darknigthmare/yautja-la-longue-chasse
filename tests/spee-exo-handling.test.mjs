import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, dt, eventsOf, land, jd, play, scene, tuning} from './spee-exo-fixture.mjs';

const {mains, casters, rangeds, launcherOf, kitOf, newLoadout, mainSecond, farSecond, swingOf, stockLeft, validExoHuntState, blowIn, HandlingState, handling, handheld, restOf, careOf, createExoHunt, recallTuning, rangeds: throws} = api;
const slotOf = w => casters.includes(w) ? 'caster' : 'ranged', kit = part => kitOf({...newLoadout(), ...part});
/** Beasts that stand still: only the weapon is judged. */
function pinned(s, input, seconds, each) {
  const spots = animals(s.log).map(({lat, lon}) => ({lat, lon})), events = []; let turn = s;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    animals(turn.log).forEach((a, n) => Object.assign(a, spots[n]));
    turn = play(turn, {...input, action: i ? undefined : input.action}); events.push(...turn.events); each?.(turn);
  }
  return {...turn, events};
}
const wounds = t => eventsOf(t, 'wound');

test('chaque arme a un second usage, nommé, sourcé et différent du premier', () => {
  for (const m of mains) {
    const s = mainSecond(m); assert.ok(s.name && s.text && s.source, m.id);
    if (m.thrown) assert.equal(s.throw, 1, m.id);
    else { const a = swingOf('lance', kit({main: m.id})), b = s.blow; assert.ok(b.style && (b.style !== m.style || b.damage !== a.damage), m.id); for (const k of ['startup', 'active', 'recovery', 'cost', 'damage', 'range', 'halfArcDeg', 'noise']) assert.ok(b[k] > 0, m.id + ' ' + k); assert.ok(b.cost < tuning.hunter.stamina); }
  }
  for (const w of [...casters, ...rangeds]) {
    const s = farSecond(w); assert.ok(s?.name && s.text && s.source, w.id); assert.ok('blow' in s || 'shot' in s, w.id);
    if (s.shot) { assert.equal(s.shot.id, w.id); assert.notDeepEqual({...s.shot}, {...w}, w.id); assert.ok(s.shot.damage > 0 && (s.shot.charge ?? 0) < tuning.mask.charge, w.id); }
  }
});

test('le second usage touche, paie son prix et garde un registre valide', () => {
  for (const m of mains) {
    const k = kit({main: m.id}), s = mainSecond(m), range = s.throw ? 12 : s.blow.range * .7, t = pinned(scene('alpha', {distance: range}), {action: 'second:main', kit: k, maskOn: true}, 2);
    assert.ok(wounds(t).length, m.id + ' ne touche pas'); assert.ok(validExoHuntState(t.hunt.save), m.id);
    if (s.throw) assert.ok(eventsOf(t, 'throw').length, m.id); else assert.equal(blowIn(t.events).reachM, s.blow.range, m.id);
  }
  for (const w of [...casters, ...rangeds]) {
    const s = farSecond(w), slot = slotOf(w), at = s.blow ? s.blow.range * .7 : w.blast ? 3 : Math.min(9, s.shot.range * .5), start = scene('alpha', {distance: at}), before = {...start.hunt.save};
    const input = {action: 'second:' + slot, kit: kit({[slot]: w.id}), maskOn: true}, first = play(start, input), t = pinned(scene('alpha', {distance: at}), input, w.blast ? 4.5 : 2.4);
    assert.ok(wounds(t).length, w.id + ' ne touche pas'); assert.ok(validExoHuntState(t.hunt.save), w.id);
    if (s.blow) { assert.ok(first.hunt.save.stamina <= before.stamina - s.blow.cost + 1, w.id); assert.equal(first.hunt.stock[w.id], undefined, w.id + ' ne quitte pas la main'); }
    else if (s.shot.charge) assert.ok(first.hunt.save.charge <= before.charge - s.shot.charge + .01, w.id);
  }
});

test('une arme absente de la main ne tranche pas', () => {
  const w = launcherOf('fork-gun'), s = play(scene('alpha', {distance: 2}), {}); s.hunt.stock[w.id] = {left: 0, at: 0};
  const t = play(s, {action: 'second:ranged', kit: kit({ranged: w.id}), maskOn: true});
  assert.equal(eventsOf(t, 'refused')[0]?.reason, 'ammo'); assert.equal(t.hunt.blade, null);
});

test('la lance lancée revient à l’appel du bracelet, une seule fois et sans blesser', () => {
  const k = kit({}), s = scene('alpha', {distance: 20}), thrown = pinned(s, {action: 'second:main', kit: k, maskOn: true}, 1.2);
  assert.ok(thrown.hunt.spear); const before = thrown.hunt.save.charge;
  const called = play(thrown, {action: 'second:main', kit: k}); assert.equal(eventsOf(called, 'recall').length, 1); assert.ok(called.hunt.save.charge <= before - recallTuning.charge + .1);
  assert.equal(eventsOf(play(called, {action: 'second:main', kit: k}), 'refused')[0]?.reason, 'busy');
  const back = pinned(called, {kit: k}, 1.2); assert.equal(back.hunt.spear, null); assert.equal(eventsOf(back, 'spear').length, 1); assert.equal(wounds(back).length, 0);
});

test('un disque en vol et une étoile plantée répondent au rappel ; un harpon non', () => {
  const disc = launcherOf('hunter-disc'), k = kit({ranged: disc.id}), out = pinned(scene('alpha', {distance: 30}), {action: 'launch', kit: k, maskOn: true}, .4);
  assert.ok(out.hunt.flight && !out.hunt.flight.home);
  const home = pinned(out, {action: 'second:ranged', kit: k, maskOn: true}, 1.5); assert.equal(eventsOf(home, 'recall').length, 1); assert.equal(eventsOf(home, 'caught').length, 1); assert.equal(stockLeft(home.hunt.stock, disc), 1);
  const star = launcherOf('six-shuriken'), q = kit({ranged: star.id}), low = scene('stalker', {distance: 60}); low.log.exo.pitch = -.12;
  const lost = pinned(low, {action: 'launch', kit: q, maskOn: true}, 2);
  assert.equal(lost.hunt.shafts.length, 1); const got = pinned(lost, {action: 'second:ranged', kit: q, maskOn: true}, 1.6); assert.equal(got.hunt.shafts.length, 0); assert.equal(stockLeft(got.hunt.stock, star), 1);
  const fork = launcherOf('fork-gun'), f = kit({ranged: fork.id}), shot = pinned(scene('alpha', {distance: 60}), {action: 'launch', kit: f, maskOn: true}, 1.2);
  const cut = play(shot, {action: 'second:ranged', kit: f, maskOn: true}); assert.equal(eventsOf(cut, 'recall').length, 0); assert.equal(cut.hunt.blade?.arm, 'ranged');
});

/** The hands alone, over a hunt that nothing disturbs. */
function hold(state, k, seconds, {hunt = createExoHunt(), at = 0, events = [], ...rest} = {}) {
  const cues = []; let now = at;
  for (let i = 0; i < Math.round(seconds / dt); i++) cues.push(...state.step(dt, {now: ++now, hunt, kit: k, events: i ? [] : events, moving: false, alert: false, ...rest}));
  return {cues, now};
}
test('dégainer puis ranger : une arme à la fois, chacune depuis sa place', () => {
  const k = kit({ranged: 'fork-gun', caster: 'twin-pistol'}), h = new HandlingState();
  assert.equal(h.cycle(k), 'main'); let r = hold(h, k, .5); assert.deepEqual(r.cues.map(c => c.slot + c.state), ['maindraw']); assert.equal(h.out.main, 1); assert.equal(h.hand, 'main');
  assert.equal(h.cycle(k), 'ranged'); for (let i = 0; i < 60; i++) { hold(h, k, dt, {at: r.now + i}); assert.ok(!(h.out.main > handling.swap && h.out.ranged > handling.swap), 'deux armes dans un seul poing'); }
  assert.equal(h.hand, 'ranged'); assert.equal(h.cycle(k), 'caster'); hold(h, k, 1); assert.equal(h.hand, 'caster'); assert.equal(h.cycle(k), null); hold(h, k, 1); assert.equal(h.hand, null); assert.deepEqual(h.out, {main: 0, caster: 0, ranged: 0});
  const worn = kit({main: 'chain-whip', caster: 'jungle-caster', ranged: 'horn-gun'}); assert.equal(new HandlingState().cycle(worn), null, 'rien à tenir : tout est porté');
  for (const m of mains) assert.ok(restOf(kit({main: m.id}), 'main')); for (const w of throws) if (handheld(kit({ranged: w.id}), 'ranged')) assert.ok(restOf(kit({ranged: w.id}), 'ranged'), w.id);
});

test('les lames chassent l’arme tenue, qui revient ensuite', () => {
  const k = kit({}), h = new HandlingState(), cut = {...createExoHunt(), blade: {arm: 'blade', phase: 'active', until: 1e9, hit: false}};
  h.cycle(k); hold(h, k, .5); hold(h, k, .3, {hunt: cut}); assert.equal(h.hand, null); hold(h, k, .6); assert.equal(h.hand, 'main');
});

test('le repos appelle un geste, puis du calme ; un pas ou une bête l’interrompt', () => {
  const k = kit({}), h = new HandlingState(); hold(h, k, handling.calmS - .2); assert.equal(h.idle, null); hold(h, k, .5); assert.equal(h.idle?.slot, null);
  hold(h, k, handling.gestureS); assert.equal(h.idle, null); hold(h, k, handling.restS); assert.equal(h.idle?.turn, 1);
  hold(h, k, dt, {moving: true}); assert.equal(h.idle, null); h.cycle(k); hold(h, k, 4.2); assert.equal(h.idle?.slot, 'main'); hold(h, k, dt, {alert: true}); assert.equal(h.idle, null);
});

test('le rechargement suit le tir, seulement s’il reste quelque chose à charger', () => {
  const w = launcherOf('scoped-gun'), k = kit({ranged: w.id}), fired = {...createExoHunt(), fired: {slot: 'ranged', id: w.id, tick: 0}}, seen = left => { const h = new HandlingState(), hunt = {...fired, stock: {[w.id]: {left, at: 0}}}, kinds = new Set(); let now = 0;
    for (let i = 0; i < 70; i++) { h.step(dt, {now: ++now, hunt, kit: k, events: i ? [] : [{type: 'launch', by: w.id, tick: 0}], moving: false, alert: false}); if (h.care) kinds.add(h.care.kind); } return [...kinds]; };
  assert.deepEqual(seen(4), ['breech']); assert.deepEqual(seen(0), []);
  assert.equal(careOf(launcherOf('great-bow')), 'quiver'); assert.equal(careOf(launcherOf('twin-pistol')), 'cock'); assert.equal(careOf(launcherOf('hunter-disc')), undefined);
});

test('les mains ne changent rien aux règles : même chasse avec ou sans arme sortie', () => {
  const run = swap => { const s = new api.ExoHuntSession(null); let log = land(); if (swap) s.swapHands(); for (let i = 0; i < 90; i++) log = s.step(log, jd, dt); return s.hunt.save; };
  assert.deepEqual(run(true), run(false));
});
