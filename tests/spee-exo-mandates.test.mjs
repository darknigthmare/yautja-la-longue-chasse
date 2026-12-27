import assert from 'node:assert/strict';
import test from 'node:test';
import {api, jd, scene} from './spee-exo-fixture.mjs';

const {ExoBannedSession, ExoMandateSession, MANDATE_KEY, acceptMandate, banishedAt, bannedTuning, mandateOffers, mandateTuning, newBanned, newMandates, readMandates, readTrace, reportMandate, settleMandate, tuning} = api;
const hz = tuning.clock.hz, memory = (raw = null) => ({raw, getItem() { return this.raw; }, setItem(_, t) { this.raw = t; }});
const first = () => mandateOffers(newMandates(), newBanned())[0];
const taken = () => acceptMandate(newMandates(), newBanned(), first(), jd);
const site = {lat: 1, lon: 1, heading: 0};

test('deux noms, toujours les mêmes, et la capsule jamais sur le monde du fugitif', () => {
  const o = mandateOffers(newMandates(), newBanned()); assert.equal(o.length, 2); assert.deepEqual(o, mandateOffers(newMandates(), newBanned()));
  for (const w of o) { assert.ok(banishedAt(w.system, w.body)); assert.notEqual(w.trace, w.body); assert.ok(api.exoHuntBody({system: w.system, body: w.trace})); }
  const met = {version: 1, marks: [{system: o[0].system, body: o[0].body, jd, duel: true, mask: true}]};
  assert.ok(!mandateOffers(newMandates(), met).some(w => w.system === o[0].system && w.body === o[0].body));
});
test('les étapes ne se sautent pas et le registre reste strict', () => {
  const r = taken(), w = first(); assert.equal(r.active.step, 'trace'); assert.equal(readTrace(r), r, 'capsule non trouvée'); assert.equal(reportMandate(r, jd), r);
  const read = readTrace({...r, active: {...r.active, site}}); assert.equal(read.active.step, 'hunt');
  assert.equal(settleMandate(read, {system: w.system, body: w.trace}, true), read);
  const done = settleMandate(read, w, true), told = reportMandate(done, jd); assert.deepEqual([told.active, told.done.length, told.done[0].alive], [null, 1, true]);
  for (const v of [r, read, done, told]) assert.deepEqual(readMandates(JSON.stringify(v)), v);
  for (const bad of ['{', '{"version":2}', JSON.stringify({...r, active: {...r.active, trace: r.active.body}}), JSON.stringify({...r, active: {...r.active, alive: true}}), JSON.stringify({...told, done: [...told.done, ...told.done]})]) assert.equal(readMandates(bad), null);
  const store = memory('{"version":2}'), s = new ExoMandateSession({salvage: () => 0}, store); assert.ok(s.warning); s.persist(); assert.equal(store.raw, '{"version":2}');
});
test('la capsule se capte en vol bas, se lit à pied, et nomme le monde du fugitif', () => {
  const w = first(), store = memory(JSON.stringify(taken())), s = new ExoMandateSession({salvage: () => 3}, store), {log} = scene(null, {world: {system: w.system, body: w.trace}});
  for (let i = 0; i < 61 * 40 && !s.register.active.site; i++) { s.step(log); if (i % 61 === 60) log.exo.lon += .05; }
  const at = s.register.active.site; assert.ok(at); assert.ok(s.readout(log).bearing.distance > 1000); assert.equal(s.act(log, false), null);
  Object.assign(log.exo, {lat: at.lat, lon: at.lon}); assert.ok(s.readout(log).act); assert.equal(s.act(log, true).done, false);
  assert.ok(s.act(log, false).text.includes(api.exoHuntBody(w).name)); assert.equal(s.register.active.step, 'hunt'); assert.ok(s.seeks(w)); assert.ok(s.scene(log));
  s.settle(w, true); assert.equal(s.answer({type: 'report'}, jd, false), null); assert.match(s.answer({type: 'report'}, jd, true).text, /Prisonnier rendu · .*3 parts/); s.persist(); assert.equal(readMandates(store.raw).done.length, 1); void MANDATE_KEY;
});

function trail(w, over = {}) {
  const {log} = scene(null, {world: w}), s = Object.assign(new ExoBannedSession(memory()), over), seen = []; s.verdict = (what, at) => seen.push([what, at.body]);
  log.exo.ship = {...api.travel(log.exo, Math.PI / 2, 40, api.exoHuntBody(w).radius), heading: 0};
  const go = (o = {}, n = 1) => { const said = []; for (let i = 0; i < n; i++) { const r = s.step(log, jd, 1 / hz, {events: [], dodging: false, veiled: false, holding: false, busy: false, ...o}); if (r) said.push(r.text); } return said; };
  return {s, log, go, seen};
}
const {system, body} = first(), lair = {system, body}, come = (bannedTuning.meet.firstS + 1) * hz;
const kneel = f => { Object.assign(f.s.foe, {mode: 'down', hold: 0, at: {lat: f.log.exo.lat, lon: f.log.exo.lon}}); return f.go({holding: true}, bannedTuning.end.takeTicks + 2); };

test('sous serment le fugitif est lié et part vivant ; sans serment le mandat finit sans lui', () => {
  const f = trail(lair, {sought: () => true}); f.go({}, come); f.s.foe.oath = 'sworn'; f.s.foe.mode = 'down'; f.s.foe.at = {...f.log.exo};
  assert.match(f.s.readout(f.log, 'bare').gather.label, /liens/); assert.match(kneel(f).join(), /est lié/);
  assert.deepEqual(f.seen, [['bound', body]]); assert.deepEqual(f.s.register.marks.map(m => [m.duel, m.mask]), [[true, false]]);
  const g = trail(lair, {sought: () => true}); g.go({}, come); g.s.foe.torn = true; g.s.foe.oath = 'none'; kneel(g); assert.deepEqual(g.seen, [['lost', body]]);
});
test('un justicier suit qui n’a plus de clan : vaincu il repart vivant, vainqueur il raconte, et un voile tenu loin le perd', () => {
  const law = {chased: () => true, outcast: () => true}, f = trail(lair, law); assert.match(f.go({}, come).join(), /justicier/);
  const {foe} = f.s; assert.ok(foe.lawful && mandateTuning.law.names.includes(foe.who.name) && !foe.faithless); foe.oath = 'none';
  assert.match(kneel(f).join(), /reprend son arme/); assert.ok(foe.freed); assert.deepEqual(f.seen, [['law', body]]); assert.equal(f.s.register.marks.length, 0);
  f.go({}, 30 * hz); assert.equal(f.s.foe, null); f.go({}, 5 * come); assert.equal(f.s.foe, null, 'une seule fois par pose, et les bannis laissent passer');
  const lost = trail(lair, law); lost.go({}, come); lost.s.foe.mode = 'circle'; assert.match(lost.go({events: [{type: 'defeat', tick: 0}]}).join(), /ramène/); assert.deepEqual(lost.seen, [['law', body]]);
  const veil = trail(lair, law); veil.go({}, come); assert.match(veil.go({veiled: true}, (mandateTuning.law.veilS + 1) * hz).join(), /perdu votre piste/); assert.deepEqual(veil.seen, []);
});
test('les bannis laissent passer un chasseur sans clan', () => {
  const f = trail(lair, {outcast: () => true}); assert.deepEqual(f.go({}, 3 * come), [mandateTuning.outcastWord]); assert.equal(f.s.foe, null);
});
