import test from 'node:test';
import assert from 'node:assert/strict';
import {api, dt, eventsOf, jd, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {rites, anchors, HungRope, riteMove, landmarkShape, plantBody, ecologyOf, ExoRitesSession, exoSpecies, exoHuntBody, rangeTo, travel} = api, {blade, combo, finish, clock} = tuning, data = rites.ritesTuning;
const radius = exoHuntBody(world).radius, horned = {horns: true}, bare = {horns: false};
const limb = (at, high = 6) => ({lat: at.lat, lon: at.lon, high, name: 'Branche', spike: false, thick: .1, top: [0, high, 0]});
const store = (raw = null) => ({raw, getItem() { return this.raw; }, setItem(_, v) { this.raw = v; }});
const corpse = (s, edit = {}) => ({id: s.id, ...world, lat: s.a.lat, lon: s.a.lon, niche: 'stalker', tick: 0, weapon: 'blade', style: 'duel', value: 6, takenJd: null, ...edit});
const all = (r, t, list, a = horned) => list.reduce((v, rite) => rites.performRite(v, t, rite, a, jd), r);
/** Presses the blade key whenever the arm is free, until enough wounds are dealt. */
function chain(start, blows, press = turn => !turn.hunt.blade) {
  let turn = start; const wounds = [], swings = [];
  for (let i = 0; i < 600 && wounds.length < blows; i++) {
    turn = play(turn, {cloak: true, action: press(turn) ? 'blade' : undefined});
    wounds.push(...eventsOf(turn, 'wound')); swings.push(...eventsOf(turn, 'blade').filter(e => e.phase === 'startup').map(e => ({tick: turn.hunt.save.tick, link: e.link ?? 0, finish: !!e.finish})));
  }
  return {turn, wounds, swings};
}
// A beast that takes every blow without answering, so that only the arm is measured.
const post = niche => { const s = scene(niche, {distance: 1.6}); return s; };

test('lames : trois coups enchaînés, le dernier plus lourd et plus lent, puis la chaîne repart', () => {
  const s = post('alpha'), {swings} = chain(s, 4);
  assert.deepEqual(swings.slice(0, 4).map(e => e.link), [0, 1, 2, 0]);
  const gaps = swings.slice(1, 4).map((e, i) => e.tick - swings[i].tick);
  assert.ok(gaps[2] > gaps[0], 'le troisième coup coûte plus de temps');
  assert.equal(combo.damage.length, 3); assert.ok(combo.damage[2] > combo.damage[1] && combo.damage[1] > combo.damage[0]);
});

test('lames : la chaîne se perd si l’on attend, et une touche un peu tôt est gardée', () => {
  const s = post('alpha'); let turn = play(s, {action: 'blade', cloak: true});
  const len = blade.startup + blade.active + blade.recovery;
  turn = play(turn, {cloak: true}, (len + combo.linkTicks + 4) * dt);
  turn = play(turn, {cloak: true, action: 'blade'}); assert.equal(turn.hunt.blade.link, 0);
  let early = play(s, {action: 'blade', cloak: true}); while (early.hunt.blade.phase !== 'recovery' || early.hunt.blade.until - early.hunt.save.tick > combo.bufferTicks - 1) early = play(early, {cloak: true});
  early = play(early, {cloak: true, action: 'blade'}); assert.equal(eventsOf(early, 'refused').length, 0); assert.equal(early.hunt.combo.queued, true);
  early = play(early, {cloak: true}, (combo.bufferTicks + 1) * dt); assert.equal(early.hunt.blade.link, 1);
});

test('coup de grâce : seulement sur une bête digne à bout de forces, à portée de bras', () => {
  const s = post('alpha'), full = exoSpecies(world, 'alpha').hp, weak = play(s, {action: 'blade', cloak: true}, blade.startup * dt + dt);
  const down = structuredClone(weak); down.hunt.blade = null; down.hunt.combo = null; down.hunt.actors[s.id].hp = full * finish.healthRatio - 1;
  // Wounded, it has stepped back: the hunter closes in again.
  const prey = down.log.biosphere.regions.flatMap(h => h.animals)[0], {bearing} = rangeTo(down.log.exo, prey, radius);
  const near = {...down.log, exo: {...down.log.exo, ...travel(prey, bearing + Math.PI, 1.2, radius), heading: bearing}}; down.log = near;
  const turn = play(down, {action: 'blade', cloak: true}); assert.equal(turn.hunt.blade.finish, s.id);
  const end = play(turn, {cloak: true}, (finish.startup + finish.active) * dt); assert.equal(eventsOf(end, 'finished').length, 1); assert.equal(eventsOf(end, 'fall').length, 1);
  const strong = structuredClone(down); strong.hunt.actors[s.id].hp = full; assert.equal(play(strong, {action: 'blade', cloak: true}).hunt.blade.finish, undefined);
  assert.equal(api.finishing({hp: .1, distance: finish.range + .1, protection: 'worthy'}), false);
  assert.equal(api.finishing({hp: .1, distance: 1, protection: 'nursing'}), false);
});

test('rites : un corps se découpe dans l’ordre, une fois chaque partie, et rien sur une proie sans valeur', () => {
  const t = corpse(post('stalker')), r0 = rites.newRitesRegister();
  assert.match(rites.riteBlock(r0, t, 'hide', horned), /Écorchez/); assert.match(rites.riteBlock(r0, t, 'horn', bare), /cornes/);
  const r = all(r0, t, ['mark', 'tooth', 'claw', 'horn', 'flay', 'hide', 'bone', 'spine']);
  assert.deepEqual(r.pieces.map(p => p.part), ['tooth', 'claw', 'horn', 'hide', 'bone', 'spine']); assert.ok(rites.validRites(r)); assert.equal(rites.staging(r.bodies[0]), 'flay');
  assert.equal(rites.performRite(r, t, 'tooth', horned, jd), r);
  // No hold, no rope: the gesture is refused rather than hung from nothing.
  assert.match(rites.riteBlock(r, t, 'hang', horned), /Aucune prise/); assert.equal(rites.performRite(r, t, 'hang', horned, jd), r);
  const hold = limb(travel(t, .4, 1.8, radius)), hung = rites.performRite(r, t, 'hang', horned, jd, hold), [row] = hung.bodies; assert.equal(rites.staging(row), 'hang');
  assert.deepEqual([row.lat, row.lon, row.high], [hold.lat, hold.lon, hold.high]); assert.ok(rites.validRites(hung)); assert.equal(rites.validRites({...hung, bodies: [{...row, high: 0}]}), false);
  assert.deepEqual(rites.ritesFor(hung, t, horned), ['erase']);
  assert.match(rites.riteBlock(r0, {...t, niche: 'alpha'}, 'hang', horned), /lourd/);
  assert.deepEqual(rites.ritesFor(r0, {...t, value: 0}, horned), ['carry', 'erase']); assert.match(rites.riteBlock(r0, t, 'carry', horned), /crâne/);
  assert.equal(rites.qualityOf({style: 'duel', weapon: 'blade'}), 'flawless'); assert.equal(rites.qualityOf({style: 'slaughter', weapon: 'plasma'}), 'worthy');
});

test('établi : nettoyer, préparer, porter trois pièces au plus, étudier, offrir ; aucun honneur en jeu', () => {
  const t = corpse(post('stalker')); let r = all(rites.newRitesRegister(), t, ['tooth', 'claw', 'horn', 'flay', 'hide', 'bone']);
  const id = part => t.id + '/' + part, ready = part => { r = rites.workPiece(rites.workPiece(r, id(part), 'worthy'), id(part), 'worthy'); };
  assert.equal(typeof rites.wearPiece(r, id('tooth')), 'string'); for (const p of ['tooth', 'claw', 'horn', 'hide', 'bone']) ready(p);
  assert.equal(typeof rites.wearPiece(r, id('hide')), 'string'); for (const p of ['tooth', 'claw', 'horn']) r = rites.wearPiece(r, id(p));
  assert.match(rites.wearPiece(r, id('bone')), /Trois/); assert.ok(rites.awe(r) > 0 && rites.awe(r) <= data.worn.fleeCeiling);
  assert.match(rites.tradePiece(r, id('tooth')), /armure/); const given = rites.tradePiece(r, id('bone')); assert.equal(given.metal, data.quality.flawless.trade); assert.equal(given.register.pieces.length, r.pieces.length - 1);
  const known = rites.studyPiece(r, id('hide')); assert.deepEqual(known.known, [rites.speciesKey(t)]); assert.equal(typeof rites.studyPiece(known, id('tooth')), 'string');
  assert.ok(rites.respect(r) > 0); assert.ok(rites.validRites(known));
});

test('savoir et crainte : les coups portent mieux sur une espèce étudiée, une bête impressionnée rompt plus tôt', () => {
  const s = post('stalker'), hit = input => eventsOf(play(s, {action: 'blade', cloak: true, ...input}, (blade.startup + blade.active) * dt), 'wound')[0].damage;
  const plain = hit({}), learnt = hit({insight: [rites.speciesKey({...world, niche: 'stalker'})]});
  assert.equal(learnt, Math.round(plain * data.study.damage)); assert.equal(hit({insight: ['ailleurs/x/stalker']}), plain);
  const full = exoSpecies(world, 'stalker').hp, one = play(s, {cloak: true, action: 'blade'}, (blade.startup + blade.active) * dt), {hp} = one.hunt.actors[s.id];
  assert.ok(hp > full * tuning.wound.flightBelow && one.hunt.actors[s.id].mode !== 'flee', 'une seule blessure ne suffit pas');
  const afraid = play(s, {cloak: true, action: 'blade', awe: 1}, (blade.startup + blade.active) * dt); assert.equal(afraid.hunt.actors[s.id].mode, 'flee');
});

test('corps découvert : la harde s’en éloigne, le prédateur vient lire, chacun une seule fois', () => {
  const near = (a, o) => rangeTo(a, o, radius).distance;
  for (const niche of ['grazer', 'stalker']) {
    const s = scene(niche, {distance: 60, bearing: 0, protection: niche === 'grazer' ? 'helpless' : 'worthy'}), body = travel(s.a, 1, 12, radius), omens = [{id: 'corps', ...body, fear: 20, seenM: 48}];
    const beast = t => t.log.biosphere.regions.flatMap(h => h.animals)[0]; let turn = s, found = 0; const first = near(s.a, body);
    for (let i = 0; i < clock.hz * 5; i++) { turn = play(turn, {cloak: true, omens}); found += eventsOf(turn, 'found').length; }
    assert.equal(found, 1, niche); assert.ok(niche === 'grazer' ? near(beast(turn), body) > first : near(beast(turn), body) < first, niche);
    for (let i = 0; i < clock.hz * 6; i++) { turn = play(turn, {cloak: true, omens}); found += eventsOf(turn, 'found').length; } assert.equal(found, 1, niche + ' ne relit pas');
  }
});

test('session : geste tenu sur place, perdu sur une blessure ou un départ, registre conservé et jamais écrasé', () => {
  const s = post('stalker'), box = store(), session = new ExoRitesSession(box), hunt = structuredClone(s.hunt), t = corpse(s, {tick: 0}); hunt.save.takes = [t];
  const step = (over = {}, n = 1) => { let w; for (let i = 0; i < n; i++) w = session.step(s.log, hunt, {jd, seconds: 1 / 60, holding: true, events: [], ...over}) ?? w; return w; };
  assert.equal(step(), undefined); assert.ok(session.cycle(s.log, hunt)); assert.equal(session.pick, 'mark');
  step({}, 30); assert.ok(session.busy); step({events: [{type: 'hurt'}]}); assert.ok(!session.busy);
  assert.match(step({}, 62).text, /signe/); assert.equal(session.pick, 'tooth'); assert.match(step({}, 116).text, /Croc/); session.persist();
  const again = new ExoRitesSession(box); assert.equal(again.register.pieces.length, 1); assert.equal(again.omens(s.log, hunt)[0].fear, data.found.fear.mark);
  const away = structuredClone(s.log); Object.assign(away.exo, travel(away.exo, 0, 30, radius)); assert.ok(session.pick); session.step(away, hunt, {jd, seconds: 1 / 60, holding: true, events: []}); assert.equal(session.pick, null);
  const foreign = store('{"version":9}'), locked = new ExoRitesSession(foreign); locked.persist(); assert.equal(foreign.raw, '{"version":9}'); assert.match(locked.warning, /conservé/);
});

test('corps porté : pris après le crâne, déposé ailleurs, lâché au premier coup', () => {
  const s = post('stalker'), session = new ExoRitesSession(store()), hunt = structuredClone(s.hunt), t = corpse(s, {takenJd: jd}); hunt.save.takes = [t];
  const step = (log, over = {}) => session.step(log, hunt, {jd, seconds: .4, holding: true, events: [], ...over});
  while (session.pick !== 'carry') assert.ok(session.cycle(s.log, hunt) && session.pick);
  assert.match(step(s.log).text, /épaule/); assert.equal(session.carried, t.id); assert.deepEqual(session.omens(s.log, hunt), []); assert.equal(session.readout(s.log, hunt).carried, true);
  const away = structuredClone(s.log); Object.assign(away.exo, travel(away.exo, 0, 40, radius)); assert.ok(session.cycle(away, hunt)); assert.equal(session.carried, null);
  const lies = session.placeOf(t); assert.ok(rangeTo(away.exo, lies, radius).distance < .01); assert.equal(session.omens(away, hunt)[0].lat, lies.lat); assert.ok(rites.validRites(session.register));
  while (session.pick !== 'carry') session.cycle(away, hunt); step(away); step(away, {events: [{type: 'hurt'}]}); assert.equal(session.carried, null);
  assert.match(rites.riteBlock(session.register, {...t, niche: 'alpha'}, 'carry', horned), /lourd/);
});

test('suspension : prise signalée au porteur, posée dessous, la corde vient ensuite', () => {
  const s = post('stalker'), session = new ExoRitesSession(store()), hunt = structuredClone(s.hunt), t = corpse(s, {takenJd: jd}); hunt.save.takes = [t];
  const step = (log, seconds = .4) => session.step(log, hunt, {jd, seconds, holding: true, events: []});
  while (session.pick !== 'carry') session.cycle(s.log, hunt); step(s.log); assert.equal(session.carried, t.id); assert.equal(session.readout(s.log, hunt).anchor, undefined);
  const spot = travel(s.log.exo, 1, 30, radius); session.around = [limb(travel(s.log.exo, 2, 5, radius), 2.5), limb(spot)];
  // The nearer limb is too low for this body.
  const far = session.readout(s.log, hunt).anchor; assert.ok(Math.abs(far.distance - 30) < .1 && !far.ready);
  const there = structuredClone(s.log); Object.assign(there.exo, travel(there.exo, 1, 29, radius)); assert.ok(session.readout(there, hunt).anchor.ready);
  session.cycle(there, hunt); assert.equal(session.pick, 'hang'); step(there, 1); assert.equal(session.gesture(t.id).hold, session.around[1]);
  assert.match(step(there, 2).text, /suspendu/); const row = session.register.bodies[0]; assert.equal(row.high, 6); assert.ok(rangeTo(row, spot, radius).distance < .01);
  session.around = []; const bare = new ExoRitesSession(store()); while (bare.cycle(s.log, hunt) && bare.pick) assert.notEqual(bare.pick, 'hang');
});

test('prises : lues sur la vraie forme, rien dessous, et chaque monde en offre', () => {
  const {holdsOf, bestHolds, holdTuning} = anchors; let trees = 0;
  const free = (g, list, clear) => { const p = g.getAttribute('position'), live = g.getAttribute('live'); for (const h of list) for (let i = 0; i < p.count; i++) if (live.getY(i) !== 3 && live.getY(i) !== 2 && Math.hypot(p.getX(i) - h.x, p.getZ(i) - h.z) < clear * .9) assert.ok(p.getY(i) > h.y - clear * 1.2, 'rien sous la prise'); };
  for (const plant of ecologyOf(world, exoHuntBody(world).biome).plants.flat(3).filter(l => l.storey === 2)) {
    const g = plantBody(plant, 1), clear = holdTuning.clearM / 9, list = holdsOf(g, clear), best = bestHolds(list, 9, 9); trees += Math.min(1, best.length); free(g, list, clear);
    for (const h of best) assert.ok(h.y * 9 >= holdTuning.lowM && Math.hypot(h.x, h.z) * 9 >= holdTuning.trunkM);
  }
  assert.ok(trees > 0); const arch = landmarkShape('arche', 1); assert.ok(bestHolds(holdsOf(arch, holdTuning.clearM / 7), 7, 7).length);
});

test('corde : longueur tenue, balancement amorti selon la gravité, corps à la verticale, retombée si on lâche', () => {
  const air = {gravity: 9.8, wind: [0, 0], floor: () => 0}, make = () => new HungRope([0, 6, 0], [1.6, .3, 0], [1.6, .3, 1.6], 1.6, .3, 3.5), run = (r, s, a = air) => { for (let i = 0; i < s * 60; i++) r.step(1 / 60, a); };
  const r = make(); for (let i = 0; i < 90; i++) { r.long = Math.max(3.5, r.long - .05); r.step(1 / 60, air); } let wide = 0, late = 0;
  for (let i = 0; i < 60; i++) { r.step(1 / 60, air); wide = Math.max(wide, Math.hypot(r.head[0], r.head[2])); } run(r, 40); for (let i = 0; i < 60; i++) { r.step(1 / 60, air); late = Math.max(late, Math.hypot(r.head[0], r.head[2])); }
  assert.ok(wide > .15, 'il se balance : ' + wide); assert.ok(late < wide * .4, 'puis s’immobilise : ' + late);
  assert.ok(Math.abs(6 - r.feet[1] - 3.5) < .12); assert.ok(Math.abs(Math.hypot(...r.feet.map((v, i) => v - r.head[i])) - 1.6) < .05); assert.ok(r.head[1] > .3 && r.head[1] < r.feet[1]);
  // A lighter world swings more slowly.
  const beats = g => { const q = HungRope.still([0, 6, 0], 1.6, .3, 3.5); q.push(1.6, 0); let n = 0, old = 0; for (let i = 0; i < 720; i++) { q.step(1 / 60, {...air, gravity: g}); if (q.head[0] * old < 0) n++; if (q.head[0]) old = q.head[0]; } return n; };
  assert.ok(beats(9.8) > beats(3)); const calm = HungRope.still([0, 6, 0], 1.6, .3, 3.5); run(calm, 2); assert.ok(calm.speed < .02);
  const pushed = HungRope.still([0, 4, 0], 1.6, .3, 1.6); run(pushed, 1, {...air, walker: [-.2, 0, 0]}); assert.ok(pushed.head[0] > .1, 'le passant l’écarte');
  calm.long = 9; run(calm, 3); assert.ok(calm.head[1] < .45, 'la corde lâchée le laisse au sol');
});

test('gestes : chaque rite a son mouvement, sans saut, et la pièce ne se détache qu’à la fin', () => {
  for (const rite of rites.rites) {
    let old = riteMove(rite, 0); const start = old;
    for (let i = 1; i <= 400; i++) { const m = riteMove(rite, i / 400); assert.ok(m.free >= old.free && m.stroke >= old.stroke); for (const v of [...m.right, ...m.left]) assert.ok(Number.isFinite(v) && Math.abs(v) < 2.6); old = m; }
    assert.ok(old.stroke > start.stroke || rite === 'carry', rite); if (old.part) assert.ok(start.free === 0 && old.free > .99, rite);
  }
});
