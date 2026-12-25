// Course d'arbre en arbre : règles pures et session, sans navigateur.
import assert from 'node:assert/strict';
import test from 'node:test';
import {api, idle, land, world} from './spee-exo-fixture.mjs';

const {canopy, ExoLeapSession, travel, rangeTo} = api, {canopyTuning: tuning} = canopy, R = 6e6, origin = {lat: 0, lon: 0};
/** A limb `far` metres along `bearing`, its trunk 1.5 m behind. */
const limb = (far, bearing, y = 7, from = origin, radius = R) => ({...pick(travel(from, bearing, far, radius)), y, root: pick(travel(from, bearing, far - 1.5, radius))});
const pick = ({lat, lon}) => ({lat, lon});

test('on grimpe à l’arbre proche et regardé, pas à celui de dos', () => {
  const l = limb(3, 0); assert.equal(canopy.treeAhead([l], {...origin, heading: 0}, R), l);
  assert.equal(canopy.treeAhead([l], {...origin, heading: Math.PI}, R), undefined); assert.equal(canopy.treeAhead([limb(9, 0)], {...origin, heading: 0}, R), undefined);
});
test('la branche suivante est devant, à portée, ni trop haute ni trop basse', () => {
  const from = {...origin, y: 7}, good = limb(9, .1), next = (l, b = 0) => canopy.nextLimb(l, from, b, R);
  assert.equal(next([limb(30, 0), limb(9, 2), limb(8, 0, 7 + tuning.upM + 1), limb(8, 0, 7 - tuning.downM - 1), good]), good);
  assert.equal(next([limb(9, .9), good]), good); assert.equal(next([limb(1, 0)]), undefined);
});
test('la route éclairée garde sa ligne et ne revient jamais', () => {
  const l = [0, 9, 18, 27, 36, 45].map(d => limb(d || .001, 0)), way = canopy.road(l, l[0], 0, R);
  assert.deepEqual(way, l.slice(1, 1 + tuning.marks));
});
test('chaque mouvement part et arrive à sa place, sans passer sous la terre', () => {
  const l = limb(4, .4), from = {...origin, y: 0}, ground = () => 0;
  for (const kind of ['climb', 'hop', 'down']) {
    const c = canopy.begin(kind, l, kind === 'down' ? l : from, R, false), at = k => canopy.placeOf({...c, k}, ground, R); assert.ok(c.seconds > 0 && c.seconds < 4);
    const ends = kind === 'down' ? [l, {...l.root, y: 0}] : [from, l];
    ends.forEach((p, i) => { assert.ok(rangeTo(at(i), p, R).distance < .02, kind); assert.ok(Math.abs(at(i).y - p.y) < .02, kind); });
    let old = at(0); for (let k = .02; k <= 1; k += .02) { const p = at(k); assert.ok(p.y >= -1e-9); assert.ok(Math.hypot(rangeTo(old, p, R).distance, p.y - old.y) < 1.6, kind + ' saute à ' + k); old = p; }
  }
});

function forest() {
  const {log} = land(), s = new ExoLeapSession(), {exo} = log, {radius} = api.exoHuntBody(world);
  exo.heading = 0; exo.ship = null; const y = exo.floor + 7; s.limbs = [2.5, 11, 20].map(d => limb(d, 0, y, pick(exo), radius)); return {log, s, radius};
}
const breath = () => ({tied: false, spent: 0, spend(n) { this.spent += n; return true; }});
const run = (s, log, seconds, c, b) => { for (let i = 0; i < seconds * 60; i++) { s.controls({...idle, ...c}, undefined); s.step(log, 1 / 60, false, b); } };

test('grimper, courir tout droit, s’arrêter au bout, redescendre', () => {
  const {log, s, radius} = forest(), b = breath(); assert.ok(s.tree(log)); assert.ok(s.begin(log, b)); assert.equal(b.spent, tuning.cost.climb);
  run(s, log, 3, {}, b); assert.equal(s.readout(log).limb, 'stand'); assert.ok(s.clear); assert.equal(s.readout(log).ahead, 2);
  run(s, log, 4, {forward: 1}, b); assert.equal(s.readout(log).limb, 'stand'); assert.ok(rangeTo(log.exo, s.limbs[2], radius).distance < .05); assert.equal(b.spent, tuning.cost.climb + 2 * tuning.cost.hop);
  assert.ok(s.drain().filter(c => c.type === 'limb' && c.move === 'hop').length === 2);
  run(s, log, 3, {forward: -1}, b); assert.equal(s.readout(log).phase, null); assert.ok(!s.busy);
});
test('bondir de la branche, tomber sous un coup, lames prêtes : trois façons d’en partir', () => {
  for (const leave of [s => s.begin, s => s.knock, s => s.ready]) {
    const {log, s} = forest(), b = breath(); s.begin(log, b); run(s, log, 3, {}, b); assert.equal(s.readout(log).limb, 'stand');
    s.limbs = s.limbs.slice(0, 1); s.controls({...idle, forward: 1}); leave(s).call(s, log, b); run(s, log, .1, {}, b); assert.equal(s.readout(log).limb, null); assert.ok(s.airborne);
    let fall = 0; for (let i = 0; i < 400 && s.busy; i++) { s.controls(idle); s.step(log, 1 / 60, false, b); if (s.landing) fall = s.landing.fallen; } assert.ok(!s.busy); assert.ok(fall > 3, 'chute ' + fall);
  }
});
test('sans souffle, le corps reste sur sa branche', () => {
  const {log, s} = forest(), b = breath(); s.begin(log, b); run(s, log, 3, {}, b); b.spend = () => false; run(s, log, 2, {forward: 1}, b); assert.equal(s.readout(log).limb, 'stand'); assert.ok(!s.drain().some(c => c.move === 'hop'));
});
test('un corps qui retombe près d’une branche s’y pose', () => {
  const l = limb(5, 0); assert.equal(canopy.caught([l], pick(travel(origin, 0, 4, R)), 7.2, R), l); assert.equal(canopy.caught([l], origin, 7.2, R), undefined); assert.equal(canopy.caught([l], pick(l), 3, R), undefined);
});
test('un chapeau se prend d’un bond par le bord, au-dessus de sa tranche, et jamais par-dessous', () => {
  const cap = {...limb(6, 0, 7), rim: 3}, from = {...origin, y: 0}, c = canopy.begin('climb', cap, from, R, false);
  assert.equal(canopy.treeAhead([cap], {...origin, heading: 0}, R), cap); assert.equal(canopy.treeAhead([cap], {...pick(travel(origin, 0, 4, R)), heading: 0}, R), undefined);
  for (let k = 0; k <= 1; k += .02) { const p = canopy.placeOf({...c, k}, () => 0, R); if (rangeTo(p, cap, R).distance < cap.rim) assert.ok(p.y > cap.y - 1.3, 'traverse le chapeau à ' + k); }
});
