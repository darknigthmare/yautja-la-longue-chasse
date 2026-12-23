// Saut et gravité locale : règles pures, session, frappe plongeante. Sans navigateur.
import test from 'node:test';
import assert from 'node:assert/strict';
import {api, copy, eventsOf, idle, land, play, scene, tuning} from './spee-exo-fixture.mjs';

const {leapTuning: leaping} = api, dt = 1 / leaping.hz, R = 6e6;
const still = {forward: 0, right: 0, sprint: false, heading: 0, held: false}, ahead = {...still, forward: 1};
/** A world of one's own: height of the ground along the north axis, in metres from the origin. */
const ground = f => ({radius: R, footing: p => f(p.lat * Math.PI / 180 * R)});
const origin = {lat: 0, lon: 0}, north = p => p.lat * Math.PI / 180 * R;
function fly(terrain, g, input, {charge = 0, at = origin, blocked, during} = {}) {
  let leap = api.launch(at, terrain, g, charge, input), p = at, high = 0, n = 0;
  for (; n < 60 * 120; n++) {
    if (during) { const change = during({leap, p, n}); if (change?.leap) leap = change.leap; if (change?.input) input = change.input; }
    const turn = api.stepLeap(leap, p, terrain, g, input, blocked);
    p = turn.at; high = Math.max(high, turn.high); leap = turn.leap;
    if (!leap) return {landing: turn.landing, p, high, seconds: (n + 1) * dt};
  }
  throw new Error('Le saut ne finit jamais');
}

test('la gravité vient de la masse et du rayon, et diffère d’un monde à l’autre', () => {
  const worlds = api.STAR_SYSTEMS.flatMap(s => s.bodies.filter(b => b.kind === 'planet' || b.kind === 'moon'));
  const g = worlds.map(b => ({kind: b.kind, g: api.gravityOf(b)}));
  for (const w of g) assert.ok(w.kind === 'planet' ? w.g > 4 && w.g < 9.5 : w.g > .4 && w.g < 2.6, w.kind + ' ' + w.g);
  assert.ok(new Set(g.map(w => w.g.toFixed(2))).size > g.length / 2);
  assert.ok(Math.abs(api.gravityOf({mass: 5.972e24, radius: 6.371e6}) - 9.82) < .01);
});

test('l’arc suit la formule balistique sur trois gravités', () => {
  for (const g of [1.6, 4.8, 9.1]) for (const charge of [0, 1]) {
    const {high, seconds, landing} = fly(ground(() => 0), g, still, {charge}), v = api.takeOff(g, charge);
    assert.ok(Math.abs(high - v * v / (2 * g)) < .12, 'sommet ' + high + ' à ' + g);
    assert.ok(Math.abs(seconds - 2 * v / g) < .06, 'durée ' + seconds);
    assert.equal(landing.kind, 'ground'); assert.equal(landing.harm, 0);
    assert.ok(high <= leaping.apexM[1] + .1);
  }
  assert.ok(api.apexOf(1.6, 1) > api.apexOf(9.1, 1) * 2);
});

test('l’élan de la course porte plus loin, la charge aussi, et le repère annonce la chute', () => {
  const flat = ground(() => 0), reach = (i, charge) => north(fly(flat, 8, i, {charge}).p);
  assert.ok(reach({...ahead, sprint: true}, 0) > reach(ahead, 0) * 1.4);
  assert.ok(reach(ahead, 1) > reach(ahead, 0) * 1.8);
  assert.ok(Math.abs(reach(still, 1)) < .01);
  for (const [t, name] of [[flat, 'plat'], [ground(n => -.2 * n), 'pente']]) {
    const seen = api.foresee(origin, t, 8, 1, ahead), got = fly(t, 8, {...ahead, held: false}, {charge: 1}).p;
    assert.ok(Math.abs(north(seen) - north(got)) < 1.2, name + ' ' + north(seen) + ' / ' + north(got));
  }
});

test('un vide se franchit en bondissant et une chute trop haute blesse', () => {
  const gorge = ground(n => n > 3 && n < 8 ? -40 : 0);
  const over = fly(gorge, 8, {...ahead, sprint: true}, {charge: .6});
  assert.ok(north(over.p) >= 8); assert.ok(over.landing.fallen < 5);
  const cliff = h => fly(ground(n => n > 1 ? -h : 0), 9, ahead).landing;
  assert.equal(cliff(6).harm, 0); assert.ok(cliff(22).harm > 10); assert.ok(cliff(60).harm > cliff(22).harm);
  assert.ok(cliff(400).harm <= leaping.harm.most);
  // The same height is gentler where the world pulls less.
  assert.ok(fly(ground(n => n > 1 ? -22 : 0), 2, ahead).landing.harm < cliff(22).harm);
  assert.ok(cliff(22).thud > cliff(6).thud);
});

test('une paroi se saisit en vol, un rebord à portée se franchit, un mur trop haut arrête', () => {
  const face = ground(n => n > 2 ? (n - 2) * 3 : 0), wall = fly(face, 8, {...ahead, sprint: true}, {charge: .4});
  assert.equal(wall.landing.kind, 'wall'); assert.ok(face.footing(wall.p) > .5, 'prise en hauteur');
  const step = h => ground(n => n > 3 ? h : 0);
  const up = fly(step(2.6), 8, {...ahead, sprint: true}, {charge: .4});
  assert.equal(up.landing.kind, 'ledge'); assert.ok(north(up.p) > 3);
  const stop = fly(step(30), 8, {...ahead, sprint: true}, {charge: .4});
  assert.equal(stop.landing.kind, 'ground'); assert.ok(north(stop.p) <= 3 + 1e-6);
});

test('sur une paroi, pousser vers la roche fait monter, sans appui le corps s’écarte', () => {
  const face = ground(n => n * 2), at = {lat: 10 / R * 180 / Math.PI, lon: 0};
  const up = fly(face, 8, ahead, {at, charge: 1});
  assert.equal(up.landing.kind, 'wall'); assert.ok(face.footing(up.p) - face.footing(at) > 1.5);
  assert.ok(north(fly(face, 8, still, {at}).p) < north(at) - 1);
});

test('relâcher puis reprendre la touche fait plonger, la garder depuis le départ non', () => {
  const flat = ground(() => 0), slow = fly(flat, 1.2, {...still, held: true}, {charge: 1});
  const dive = fly(flat, 1.2, still, {charge: 1, during: ({n}) => n === 60 ? {input: {...still, held: true}} : undefined});
  assert.ok(dive.seconds < slow.seconds * .6); assert.ok(dive.landing.speed > slow.landing.speed);
  // Diving from an ordinary bound never wounds.
  assert.equal(dive.landing.harm, 0);
});

test('un vieux mur ou la coque arrêtent le vol sans le finir', () => {
  const {p, landing} = fly(ground(() => 0), 8, ahead, {blocked: (_, to) => north(to) > 1});
  assert.ok(north(p) <= 1); assert.equal(landing.kind, 'ground');
});

test('la session garde le monde valide à chaque instant et rend le sol à la réception', () => {
  const {log} = land(), leaps = new api.ExoLeapSession(), breath = {tied: false, cost: 0, spend(n) { this.cost += n; return true; }};
  const before = copy(log.exo);
  assert.ok(leaps.weight(log) > .4 && leaps.weight(log) < 1);
  assert.ok(leaps.begin(log, breath)); assert.ok(!leaps.begin(log, breath), 'un seul saut à la fois');
  let top = 0, seen = false;
  for (let n = 0; n < 900 && leaps.busy; n++) {
    const c = leaps.controls({...idle, forward: 1});
    if (leaps.busy) assert.equal(c.forward, 0);
    api.stepExo(log, c, dt); leaps.step(log, dt, n < 30, breath);
    top = Math.max(top, leaps.high); seen ||= leaps.scene(log)?.phase === 'crouch' && !!leaps.scene(log).aim;
    assert.ok(api.validExo(log), 'journal valide au tick ' + n); assert.equal(log.exo.altitude, 0);
  }
  assert.ok(!leaps.busy); assert.ok(top > 2); assert.ok(seen); assert.equal(leaps.high, 0);
  assert.ok(breath.cost >= leaping.cost[0]);
  assert.ok(api.rangeTo(before, log.exo, api.starSystem(log.interstellar.systemId).bodies.find(b => b.id === log.exo.body).radius).distance > 3);
  assert.deepEqual(leaps.drain().map(c => c.type), ['leap', 'land']);
});

test('un appui bref en vol suffit pour plonger, une seule fois', () => {
  const fall = tap => {
    const {log} = land(), leaps = new api.ExoLeapSession(), breath = {tied: false, spend: () => true}; let n = 0;
    assert.ok(leaps.begin(log, breath));
    for (; n < 900 && leaps.busy; n++) {
      if (tap && n === 40) { assert.ok(leaps.airborne); assert.ok(leaps.begin(log, breath)); assert.ok(!leaps.begin(log, breath)); assert.ok(leaps.readout(log).dive); }
      leaps.step(log, dt, n < 20, breath);
    }
    return {n, dives: leaps.drain().filter(c => c.type === 'dive').length};
  };
  const slow = fall(false), dive = fall(true);
  assert.ok(dive.n < slow.n, dive.n + ' / ' + slow.n); assert.deepEqual([slow.dives, dive.dives], [0, 1]);
});

test('sans souffle, à la porte de la navette ou les mains prises, le chasseur reste au sol', () => {
  const {log} = land();
  const run = breath => { const l = new api.ExoLeapSession(); const ok = l.begin(log, breath); for (let n = 0; n < 12; n++) l.step(log, dt, false, breath); return ok && l.busy; };
  assert.ok(run({tied: false, spend: () => true}));
  assert.ok(!run({tied: true, spend: () => true})); assert.ok(!run({tied: false, spend: () => false}));
  const hunting = new api.ExoHuntSession(null);
  assert.ok(hunting.spend(30, 10)); assert.equal(hunting.hunt.save.stamina, tuning.hunter.stamina - 30);
  assert.ok(!hunting.spend(1000, 10)); assert.equal(hunting.hunt.save.stamina, tuning.hunter.stamina - 30);
});

test('une bête qui charge passe sous le chasseur en l’air', () => {
  const charge = high => {
    let {log, hunt} = scene('alpha', {distance: 7, heading: Math.PI}), hurt = 0, evaded = 0;
    for (let n = 0; n < 900 && !hurt && !evaded; n++) {
      const turn = play({hunt, log}, {high}); ({log, hunt} = turn);
      hurt += eventsOf(turn, 'hurt').length; evaded += eventsOf(turn, 'evaded').length;
    }
    return {hurt, evaded};
  };
  assert.deepEqual(charge(0), {hurt: 1, evaded: 0}); assert.deepEqual(charge(2.4), {hurt: 0, evaded: 1});
});

test('la frappe plongeante grandit avec la chute et coûte du souffle', () => {
  const strike = fallen => {
    const {log, hunt} = scene('grazer', {distance: 2, heading: 0}), turn = play({hunt, log}, {action: 'plunge', fallen, thud: 8});
    const [wound] = eventsOf(turn, 'wound');
    assert.ok(wound, 'touche'); assert.equal(wound.weapon, 'blade');
    assert.equal(eventsOf(turn, 'blade')[0].arm, 'heavy');
    assert.ok(turn.hunt.save.stamina < tuning.hunter.stamina);
    return api.plungeDamage(fallen);
  };
  assert.ok(strike(6) > strike(2)); assert.equal(api.plungeDamage(99), leaping.plunge.most);
  const tired = scene('grazer', {distance: 2}); tired.hunt.save.stamina = 3;
  assert.equal(eventsOf(play(tired, {action: 'plunge', fallen: 4}), 'refused')[0].reason, 'stamina');
});

test('une réception lourde s’entend de loin', () => {
  const wakes = thud => {
    const {log, hunt} = scene('alpha', {distance: 24, heading: 0}); hunt.save.tick = 100;
    const turn = play({hunt, log}, {thud, cloak: true}, 2 / tuning.clock.hz);
    return eventsOf(turn, 'alert').length;
  };
  assert.equal(wakes(api.thudOf(20)), 1); assert.ok(wakes(0) <= wakes(30));
});
