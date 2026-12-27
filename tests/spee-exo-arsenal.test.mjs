import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, eventsOf, jd, place, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {mains, wrists, kitOf, newLoadout, armProfile, validLoadout, ArsenalSession, ARSENAL_KEY, blowIn, exoHuntBody, rangeTo, validExoHuntState} = api;
const {radius} = exoHuntBody(world), {hz} = tuning.clock;
const kit = (main, wrist) => kitOf({...newLoadout(), ...main && {main}, ...wrist && {wrist}});
const whole = p => (p.startup + p.active + p.recovery + 1) * dt;
/** One gesture against beasts that stand still: only the weapon is judged. */
function pinned(s, input, seconds) {
  const spots = animals(s.log).map(({lat, lon}) => ({lat, lon})), events = [];
  let turn = s;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    animals(turn.log).forEach((a, n) => Object.assign(a, spots[n]));
    turn = play(turn, i ? {...input, action: undefined} : input); events.push(...turn.events);
  }
  return {...turn, events};
}
/** One full swing of the held weapon. */
const swung = (s, id, input = {}) => { const k = kit(id); return pinned(s, {action: 'lance', kit: k, ...input}, whole(k.main)); };
const wounds = turn => eventsOf(turn, 'wound');
const memory = (raw = {}) => ({raw, getItem: k => raw[k] ?? null, setItem(k, v) { raw[k] = v; }});

test('trente-sept armes tenues et vingt et un jeux de lames, tous complets et distincts', () => {
  assert.equal(mains.length, 37); assert.equal(wrists.length, 21);
  assert.equal(new Set([...mains, ...wrists].map(w => w.id)).size, 58);
  assert.equal(new Set([...mains, ...wrists].map(w => w.name)).size, 58);
  for (const m of mains) {
    for (const key of ['startup', 'active', 'recovery', 'cost', 'damage', 'range', 'halfArcDeg', 'noise']) assert.ok(m[key] > 0, m.id + ' ' + key);
    assert.ok(m.name && m.text && m.source, m.id); assert.ok(m.cost < tuning.hunter.stamina, m.id);
  }
  // Two weapons of the same kind never play the same way.
  assert.equal(new Set(mains.map(({startup, active, recovery, cost, damage, range, halfArcDeg}) => [startup, active, recovery, cost, damage, range, halfArcDeg].join())).size, mains.length);
  for (const w of wrists.slice(1)) {
    const gain = ([k, f]) => k === 'damage' || k === 'range' ? f > 1 : f < 1, all = Object.entries(w.factors);
    assert.ok(all.some(gain) && !all.every(gain), w.id + ' : un gain se paie');
  }
});

test('le premier équipement rejoue exactement la chasse d’avant', () => {
  for (const action of ['blade', 'heavy', 'lance']) for (const distance of [2.2, 4.5, 20]) {
    const bare = play(scene('stalker', {distance}), {action}, 1.4), worn = play(scene('stalker', {distance}), {action, kit: kit()}, 1.4);
    assert.deepEqual(copy(worn.hunt), copy(bare.hunt), action + ' à ' + distance);
    assert.deepEqual(worn.events.map(e => { const plain = {...e}; delete plain.blow; return plain; }), bare.events);
    assert.deepEqual(copy(worn.log), copy(bare.log));
  }
});

test('chaque arme tenue touche à sa portée, dépense son souffle et suit ses propres temps', () => {
  for (const m of mains) {
    const s = scene('alpha', {distance: 1.9}), turn = swung(s, m.id), hit = wounds(turn)[0];
    assert.ok(hit, m.id + ' ne touche pas'); assert.ok(hit.damage >= m.damage, m.id);
    assert.deepEqual(eventsOf(turn, 'blade').map(e => e.phase), ['startup', 'active', 'recovery', 'idle'], m.id);
    const cut = blowIn(turn.events); assert.equal(cut.reachM, m.range, m.id); assert.equal(cut.damage, m.damage, m.id);
    if (!m.thrown) assert.equal(wounds(swung(scene('stalker', {distance: m.range + 1.5}), m.id)).length, 0, m.id + ' dépasse sa portée');
    assert.ok(validExoHuntState(turn.hunt.save), m.id);
    const tired = scene('alpha'); tired.hunt.save.stamina = m.cost - 1;
    assert.equal(eventsOf(swung(tired, m.id), 'refused')[0].reason, 'stamina', m.id);
  }
});

test('seules les armes faites pour cela se lancent', () => {
  for (const m of mains) {
    const turn = swung(scene('stalker', {distance: 14}), m.id);
    assert.equal(eventsOf(turn, 'throw').length, m.thrown && m.thrown.range > 14 ? 1 : 0, m.id);
    if (!m.thrown) assert.equal(turn.hunt.spear, null, m.id);
    else if (m.thrown.range > 14) assert.equal(wounds(turn)[0].damage, m.thrown.damage, m.id);
  }
});

test('un balayage traverse plusieurs corps, une lance un seul', () => {
  const pack = () => { const s = scene('runner', {distance: 2.4}); [-.35, .35].forEach((bearing, i) => place(s.log, 'runner', {distance: 2.6, bearing, index: i + 1})); return s; };
  const many = pack(); assert.equal(animals(many.log).length, 3);
  assert.equal(wounds(swung(many, 'quarter-staff')).length, 3);
  assert.equal(new Set(wounds(swung(pack(), 'quarter-staff')).map(e => e.id)).size, 3);
  assert.equal(wounds(swung(pack(), 'bronze-spear')).length, 1);
  // Held light grows with the number of bodies.
  const alone = wounds(swung(scene('runner', {distance: 2.4}), 'plasma-glaive'))[0].damage, group = wounds(swung(pack(), 'plasma-glaive'));
  assert.ok(group.length === 3 && group[0].damage > alone);
});

test('une plaie ouverte affaiblit et marque le sol sans jamais achever', () => {
  const m = mains.find(w => w.id === 'long-sword'), cut = swung(scene('alpha', {distance: 2}), m.id);
  assert.equal(eventsOf(cut, 'bleeding').length, 1);
  const id = wounds(cut)[0].id, after = cut.hunt.actors[id].hp, marks = cut.hunt.tracks.length;
  const later = play(cut, {kit: kit(m.id)}, 2.2);
  assert.ok(later.hunt.actors[id].hp < after); assert.ok(later.hunt.tracks.length > marks);
  const near = copy(cut); near.hunt.actors[id].hp = 2;
  const end = play(near, {}, m.bleed[1] / hz + 1);
  assert.equal(end.hunt.actors[id].hp, 1); assert.equal(eventsOf(end, 'fall').length, 0); assert.equal(end.hunt.actors[id].bleed, undefined);
});

test('le crochet et le fouet acide ramènent la proie', () => {
  for (const id of ['war-hook', 'acid-whip']) {
    const m = kit(id).main, away = t => rangeTo(t.log.exo, animals(t.log)[0], radius).distance;
    const hit = pinned(scene('stalker', {distance: m.range - .3}), {action: 'lance', kit: kit(id)}, (m.startup + 1) * dt);
    assert.equal(eventsOf(hit, 'dragged').length, 1, id);
    const loose = copy(hit); delete Object.values(loose.hunt.actors)[0].dragged;
    const pulled = play(hit, {kit: kit(id)}, m.drag * dt), free = play(loose, {kit: kit(id)}, m.drag * dt);
    assert.ok(away(pulled) < away(free) - .3, id + ' ' + away(pulled) + ' / ' + away(free));
    assert.ok(away(play(hit, {kit: kit(id)}, 1)) > 1, 'jamais dans les jambes du chasseur');
  }
});

test('la faux de plasma abat toute bête en quatre coups et le trophée retient l’arme', () => {
  let s = scene('alpha', {distance: 2}), blows = 0;
  while (!s.hunt.save.takes.length && blows < 9) {
    const beast = animals(s.log)[0], {bearing} = rangeTo(s.log.exo, beast, radius), at = api.travel(beast, bearing + Math.PI, 2, radius);
    s.log.exo.lat = at.lat; s.log.exo.lon = at.lon; s.log.exo.heading = bearing; s.hunt.save.stamina = tuning.hunter.stamina; s.hunt.save.health = 100;
    s = swung(s, 'plasma-scythe'); blows += wounds(s).length;
  }
  assert.ok(blows <= 4, blows + ' coups'); assert.equal(s.hunt.save.takes[0].weapon, 'plasma');
  assert.ok(validExoHuntState(s.hunt.save));
});

test('les dagues comptent comme des lames, les autres comme une arme tenue', () => {
  for (const [id, family] of [['claw-knife', 'blade'], ['rune-hammer', 'lance']]) {
    const s = scene('runner', {distance: 1.8}); let turn = s;
    for (let i = 0; i < 6 && !turn.hunt.save.takes.length; i++) { const b = animals(turn.log)[0], at = api.travel(b, 0, 1.8, radius); Object.assign(turn.log.exo, {lat: at.lat, lon: at.lon, heading: rangeTo(at, b, radius).bearing}); turn.hunt.save.stamina = tuning.hunter.stamina; turn = swung(turn, id); }
    assert.equal(turn.hunt.save.takes[0]?.weapon, family, id);
  }
});

test('les lames de poignet changent portée, force et vitesse des deux coups', () => {
  for (const w of wrists) for (const arm of ['blade', 'heavy']) {
    const p = armProfile(arm, kit(null, w.id)), base = tuning[arm];
    assert.ok(p.range >= 1.6 && p.range <= base.range * 1.6 && p.damage >= base.damage * .6 && p.damage <= base.damage * 1.6, w.id);
    const turn = pinned(scene('alpha', {distance: 1.5}), {action: arm, kit: kit(null, w.id)}, whole(p));
    assert.ok(wounds(turn)[0].damage >= p.damage, w.id); assert.equal(turn.hunt.save.stamina <= tuning.hunter.stamina - 1, true);
  }
});

test('le choix est gardé, et ce qui est illisible n’est jamais remplacé', () => {
  const store = memory(), a = new ArsenalSession(store);
  assert.equal(a.kit.main.id, 'bronze-spear'); assert.equal(a.choose('main', 'bronze-spear'), false); assert.equal(a.choose('main', 'inconnue'), false);
  assert.ok(a.choose('main', 'great-axe') && a.choose('wrist', 'tusk')); assert.equal(a.warning, '');
  const b = new ArsenalSession(store); assert.equal(b.kit.main.id, 'great-axe'); assert.equal(b.kit.wrist.id, 'tusk');
  for (const bad of ['{', '{"version":2,"main":"great-axe","wrist":"tusk"}', '{"version":1,"main":"x","wrist":"tusk"}', '{"version":1,"main":"great-axe","wrist":"tusk","more":1}']) {
    const kept = memory({[ARSENAL_KEY]: bad}), c = new ArsenalSession(kept);
    assert.equal(c.kit.main.id, 'bronze-spear'); assert.ok(c.warning); assert.ok(c.choose('main', 'maul')); assert.equal(kept.raw[ARSENAL_KEY], bad);
  }
  assert.ok(validLoadout(newLoadout())); assert.ok(new ArsenalSession({getItem() { throw Error('refus'); }, setItem() {}}).kit);
  const full = new ArsenalSession({getItem: () => null, setItem() { throw Error('plein'); }}); assert.ok(full.choose('main', 'maul')); assert.ok(full.warning);
});

test('la session de chasse frappe avec l’arme choisie', () => {
  const s = scene('alpha', {distance: 5.8}), session = new api.ExoHuntSession(memory());
  session.kit = kit('tail-whip'); let {log} = s; session.act('lance');
  let hit; for (let i = 0; i < 60 && !hit; i++) { log = session.step(log, jd, dt, false); hit = session.turn.find(e => e.type === 'wound'); }
  assert.equal(hit.damage, kit('tail-whip').main.damage);
});
