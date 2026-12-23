import test from 'node:test';
import assert from 'node:assert/strict';
import {api, dt, eventsOf, jd, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {rites, ExoRitesSession, exoSpecies, exoHuntBody, rangeTo, travel} = api, {blade, combo, finish, clock} = tuning, data = rites.ritesTuning;
const radius = exoHuntBody(world).radius, horned = {horns: true}, bare = {horns: false};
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
  const hung = rites.performRite(r, t, 'hang', horned, jd); assert.equal(rites.staging(hung.bodies[0]), 'hang'); assert.deepEqual(rites.ritesFor(hung, t, horned), ['erase']);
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
