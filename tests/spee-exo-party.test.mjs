import test from 'node:test';
import assert from 'node:assert/strict';
import {api, dt, jd, play, scene, world} from './spee-exo-fixture.mjs';

const {partyTuning: data, houndTuning, exoHuntBody, rangeTo, travel} = api, {radius} = exoHuntBody(world);
const mem = (raw = null) => { const box = {raw, getItem: () => box.raw, setItem: (_, v) => { box.raw = v; }}; return box; };
const calm = {novice: false, apart: false, duel: false};
/** The same order as the expedition: the hunt turns, then the party. */
function run(k, s, seconds, extra = {}, each = () => {}, input = {}) {
  const words = [], events = [];
  for (let t = 0; t < seconds; t += dt) {
    const turn = play(s, {...input, party: k.presence(s.log)}); s.hunt = turn.hunt; s.log = turn.log; events.push(...turn.events);
    const w = k.step(s.log, dt, {...calm, ...extra, events: turn.events, hunt: s.hunt}); if (w) words.push(w.text);
    if (each(k, s, turn) === true) break;
  }
  return {words, events};
}
function out(s, ids = ['saar', 'vek'], store = mem()) {
  const k = new api.ExoPartySession(store); for (const id of ids) assert.ok(k.ask(id, true));
  run(k, s, 2.5); assert.equal(k.scene(s.log).length, ids.length, 'ils sortent de la navette'); return k;
}
const far = (s, p) => rangeTo(s.log.exo, p.at, radius).distance;

test('le registre est strict, et un contenu inconnu reste intact', () => {
  assert.deepEqual(api.readParty(null), {version: 1, along: null});
  for (const raw of ['{', '[]', '{"version":2,"along":null}', '{"version":1}', '{"version":1,"along":["ulu"]}', '{"version":1,"along":["vek","vek"]}', '{"version":1,"along":null,"plus":1}']) {
    assert.equal(api.readParty(raw), null); const store = mem(raw), k = new api.ExoPartySession(store); assert.ok(k.locked && k.warning); k.ask('vek', true); k.persist(); assert.equal(store.raw, raw);
  }
  const store = mem(), k = new api.ExoPartySession(store); assert.ok(k.persist()); assert.equal(store.raw, null, 'rien à écrire sans choix');
  assert.ok(k.ask('vek', true)); assert.equal(k.ask('vek', true), false); k.persist(); assert.deepEqual(new api.ExoPartySession(store).register.along, ['vek']);
});

test('ils viennent d’eux-mêmes à la première sortie, sur invitation ensuite', () => {
  const a = scene(), k = new api.ExoPartySession(mem()); run(k, a, 3); assert.equal(k.scene(a.log).length, 0);
  const b = scene(), n = new api.ExoPartySession(mem()), {words} = run(n, b, 3, {novice: true});
  assert.deepEqual(n.register.along, ['saar', 'vek']); assert.equal(n.scene(b.log).length, 2); assert.ok(words.includes('Saar et Vek chassent avec vous'));
  run(n, b, .1, {apart: true}); assert.equal(n.scene(b.log).length, 0, 'jamais dans la Fosse, la réserve ou la cité');
});

test('ils suivent sans se confondre, tiennent la place, puis regagnent la navette', () => {
  const s = scene(), k = out(s); run(k, s, 12); let [a, b] = k.scene(s.log);
  assert.ok(far(s, a) < 6 && far(s, b) < 6); assert.ok(rangeTo(a.at, b.at, radius).distance > 1.6);
  assert.match(k.shift(s.log).text, /couvrent/); assert.match(k.shift(s.log).text, /Tiennent/);
  const p = travel(s.log.exo, 1, 30, radius); s.log = {...s.log, exo: {...s.log.exo, lat: p.lat, lon: p.lon}}; run(k, s, 4); assert.ok(k.scene(s.log).every(v => far(s, v) > 20));
  k.give(s.log, 'regroup'); run(k, s, 12); assert.ok(k.scene(s.log).every(v => far(s, v) < 7)); assert.equal(k.readout(s.log).order, 'follow');
  k.give(s.log, 'extract'); run(k, s, 20); assert.equal(k.scene(s.log).length, 0); run(k, s, 5); assert.equal(k.scene(s.log).length, 0, 'ils attendent l’appel');
  assert.ok(k.signal(s.log).good); run(k, s, 2); assert.equal(k.scene(s.log).length, 2);
});

test('Vek lit trois appuis et mène à la bête sans la prévenir', () => {
  const s = scene('stalker', {distance: 95, bearing: 0}), k = out(s); assert.match(k.signal(s.log).text, /Vek · Je prends la piste/);
  const follow = () => { const v = k.scene(s.log).find(p => p.id === 'vek'), r = rangeTo(s.log.exo, v.at, radius); if (r.distance > 12) { const q = travel(s.log.exo, r.bearing, 4 * dt, radius); s.log = {...s.log, exo: {...s.log.exo, lat: q.lat, lon: q.lon, heading: r.bearing}}; } return k.readout(s.log)?.pointing; };
  const {words} = run(k, s, 60, {}, follow); assert.ok(k.readout(s.log).pointing); assert.deepEqual(words.filter(w => /repéré|dégagée/.test(w)).map(w => w.split(' · ')[1]), data.cues);
  assert.equal(k.readout(s.log).prey.name, 'Espèce inconnue'); assert.equal(s.hunt.actors[s.id], undefined, 'elle ne sait rien');
});

test('contourner : la bête fait face au verrou, montre son dos, et ne perd pas une goutte de sang', () => {
  const s = scene('stalker', {distance: 60, bearing: 0}), k = out(s); assert.ok(k.give(s.log, 'flank').good);
  const {events, words} = run(k, s, 34, {}, () => !!s.hunt.bayed && k.readout(s.log).left < .3), a = s.log.biosphere.regions.flatMap(h => h.animals).find(v => v.seed === s.a.seed);
  assert.ok(events.some(e => e.type === 'bayed' && e.by)); assert.ok(events.some(e => e.type === 'snapped' && e.by)); assert.ok(words.some(w => / · .*Va$/.test(w)));
  assert.ok(Math.abs(api.wrap(rangeTo(a, s.log.exo, radius).bearing - a.heading)) > 1.2, 'elle ne regarde pas le chasseur');
  assert.ok(!events.some(e => e.type === 'wound' || e.type === 'fall')); assert.equal(s.hunt.save.takes.length, 0);
  assert.ok(k.readout(s.log).list.some(m => m.health < 1), 'elle leur répond');
  run(k, s, 14); assert.equal(k.give(s.log, 'flank').good, false, 'le souffle manque ensuite');
});

test('couvrir : chacun brise une charge à son tour, et l’honneur n’en sait rien', () => {
  const s = scene('stalker', {distance: 9, bearing: 0}), k = out(s); k.give(s.log, 'guard');
  const {events} = run(k, s, 60, {}, () => { s.hunt = {...s.hunt, save: {...s.hunt.save, health: 100}}; }), broke = events.filter(e => e.type === 'broken');
  assert.ok(broke.length >= 2); assert.ok(new Set(broke.map(e => e.by)).size === 2); assert.equal(s.hunt.save.honor, 0);
  assert.ok(k.readout(s.log).list.every(m => m.health < 1));
});

test('à terre : on les soigne, ou ils se soignent seuls ; personne ne disparaît', () => {
  const s = scene(), k = out(s, ['vek']), harm = Array.from({length: 40}, () => ({type: 'snapped', id: 'x', harm: 13, by: 'vek', tick: 0}));
  assert.match(k.step(s.log, dt, {...calm, hunt: s.hunt, events: harm}).text, /Vek est à terre/); assert.equal(k.scene(s.log)[0].mood, 'down'); assert.equal(k.presence(s.log), undefined);
  const v = k.scene(s.log)[0], at = travel(v.at, 0, 1.6, radius); s.log = {...s.log, exo: {...s.log.exo, lat: at.lat, lon: at.lon, heading: Math.PI}};
  assert.ok(k.hurt(s.log, false)); assert.equal(k.tend(s.log), 'vek'); assert.equal(k.scene(s.log)[0].mood, 'stand');
  k.step(s.log, dt, {...calm, hunt: s.hunt, events: harm}); for (let t = 0; t < data.care.riseS + 1; t += .1) k.step(s.log, .1, {...calm, hunt: s.hunt, events: []});
  assert.equal(k.readout(s.log).list[0].down, false);
});

test('un défi se livre seul, et les jeunes ne sont jamais pistés', () => {
  const s = scene('stalker', {distance: 12, bearing: 0}), k = out(s); run(k, s, .1, {duel: true});
  assert.equal(k.presence(s.log), undefined); assert.match(k.give(s.log, 'guard').text, /à toi seul/);
  for (const [niche, options] of [['stalker', {edit: {age: 6}}], ['grazer', {protection: 'nursing'}]]) { const y = scene(niche, {distance: 40, bearing: 0, ...options}), n = out(y); assert.equal(n.signal(y.log).good, false); }
});

test('leur coup ne compte ni pour le chien, ni comme charge lue', () => {
  const s = scene('stalker', {distance: 9, bearing: 0}), h = new api.ExoHoundSession(mem()); h.kennel({type: 'adopt', breed: 'cornu'}, 9, jd); h.step(s.log, 2, {events: [], state: s.hunt}); const was = h.register.hounds[0].health;
  h.step(s.log, dt, {events: [{type: 'broken', id: s.id, harm: houndTuning.guard.harm.stalker, by: 'saar', tick: 0}], state: s.hunt}); assert.equal(h.register.hounds[0].health, was);
});

test('leur tenue suit la planche de la cohorte : visage nu, Saar plus grand que Vek', () => {
  const [saar, vek] = api.PARTNERS; assert.equal(saar.mask, undefined); assert.equal(vek.mask, undefined);
  assert.ok(Math.abs(saar.height / vek.height - 113 / 106) < .01);
});
