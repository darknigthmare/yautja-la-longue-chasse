// Postures, bare face and veil of the hunter: the rules, without a canvas.
import assert from 'node:assert/strict';
import test from 'node:test';
import {api, dt, jd, play, scene, eventsOf} from './spee-exo-fixture.mjs';

const still = {broken: false, onFoot: true};
const pick = id => { const s = new api.PresenceSession(); while (s.chosen.id !== id) s.next(); return s; };
const run = (s, seconds, now = still) => { const said = []; for (let t = 0; t < seconds; t += dt) { const v = s.step(dt, now); if (v) said.push(v); } return said; };

test('chaque posture a son mouvement, et toutes reviennent au repos', () => {
  for (const p of api.POSTURES) {
    const keys = api.gestures[p.id]; assert.ok(keys, p.id); assert.ok(p.source.length > 10);
    if (p.seconds) { assert.equal(keys.at(-1)[0], p.seconds, p.id); assert.deepEqual(api.gestureAt(p.id, p.seconds), api.gestureAt(p.id, 0)); }
    for (const v of Object.values(api.gestureAt(p.id, .9))) assert.ok(Number.isFinite(v));
  }
});
test('un rugissement est entendu une fois, puis la posture finit seule', () => {
  const s = pick('roar'); assert.ok(s.strike());
  const said = run(s, 4); assert.equal(said.length, 1); assert.equal(said[0].id, 'roar'); assert.ok(said[0].dare > 30 && said[0].shows); assert.equal(s.posture, undefined);
});
test('un pas rompt la posture ; le guet se tient jusque-là', () => {
  const s = pick('perch'); s.strike(); assert.equal(run(s, 20).length, 0); assert.ok(s.posture); s.step(dt, {...still, broken: true}); assert.equal(s.posture, undefined);
});
test('le masque met du temps à quitter le visage, et la voix nue porte plus loin', () => {
  const s = pick('roar'); s.toggleMask(); assert.ok(s.faceless); run(s, .5); assert.ok(s.mask > .1 && s.mask < .5); run(s, 3); assert.equal(s.mask, 1);
  s.strike(); const bare = run(s, 3)[0]; const t = pick('roar'); t.strike(); assert.ok(bare.noise > run(t, 3)[0].noise);
  s.toggleMask(); assert.ok(s.faceless, 'encore à la main'); run(s, 3); assert.equal(s.mask, 0); assert.ok(!s.faceless);
  s.toggleMask(); run(s, 3); s.step(dt, {broken: false, onFoot: false}); assert.equal(s.mask, 0);
});
test('un prédateur digne relève le défi ; il ne l’aurait pas vu sans lui', () => {
  const far = () => scene('stalker', {distance: 36, heading: 0}), taunt = {noise: 0, dare: 42, shows: true};
  const quiet = far(), calm = play(quiet); assert.equal(calm.hunt.actors[quiet.id], undefined);
  const s = far(), turn = play(s, {taunt}); assert.equal(turn.hunt.actors[s.id].mode, 'circle'); assert.ok(turn.hunt.actors[s.id].challenged); assert.equal(eventsOf(turn, 'alert').length, 1);
  const beyond = scene('stalker', {distance: 60, heading: 0}); assert.equal(play(beyond, {taunt}).hunt.actors[beyond.id], undefined);
});
test('ni jeune, ni mère, ni herbivore ne sont provoqués', () => {
  for (const [niche, protection] of [['stalker', 'nursing'], ['stalker', 'helpless'], ['grazer', null]]) { const s = scene(niche, {distance: 30, heading: 0, protection}); assert.ok(!play(s, {taunt: {noise: 0, dare: 42, shows: false}}).hunt.actors[s.id]?.challenged, niche + ' ' + protection); }
});
test('rugir fait tomber le voile ; sans masque il ne se lève pas', () => {
  const s = scene(), on = play(s, {cloak: true}); assert.ok(on.hunt.cloaked);
  assert.ok(!play(on, {cloak: true, taunt: {noise: 10, dare: 0, shows: true}}).hunt.cloaked);
  assert.ok(!play(on, {cloak: true, maskOn: false}).hunt.cloaked);
});
test('à visage nu, la session coupe vision, voile et analyse, puis les rend', () => {
  const {log} = scene(), s = new api.ExoHuntSession(null), read = () => s.readout(log, jd);
  s.cycleVision(); s.toggleVeil(); s.step(log, jd, dt); assert.ok(read().cloaked && s.vision !== 'bare');
  s.toggleMask(); s.step(log, jd, dt); assert.equal(s.vision, 'bare'); assert.ok(!read().cloaked && read().presence.bare);
  s.cycleVision(); s.toggleVeil(); s.act('scan'); s.step(log, jd, dt); assert.equal(s.vision, 'bare'); assert.ok(!s.veiled); assert.match(read().notice.text, /masque/i);
  s.toggleMask(); for (let i = 0; i < 100; i++) s.step(log, jd, dt); s.toggleVeil(); s.step(log, jd, dt); assert.ok(read().cloaked);
});
test('lames sorties et visage nu libèrent les mains', () => {
  const s = new api.ExoHuntSession(null); s.swapHands(); assert.ok(s.hands.kept); s.toggleMask(); assert.equal(s.hands.kept, null);
  s.swapHands(); s.posture(true); s.posture(); assert.ok(s.hands.kept, 'l’arme levée se garde'); s.posture(true); s.posture(); assert.equal(s.hands.kept, null);
});
test('le cri de la session atteint les règles même entre deux pas de l’horloge', () => {
  const at = scene('stalker', {distance: 26, heading: 0}), s = new api.ExoHuntSession(null); s.posture(); let log = {...at.log, interstellar: {...at.log.interstellar, time: 0}}, heard = 0;
  for (let i = 0; i < 90; i++) { log = s.step(log, jd, 1 / 60); heard += s.turn.filter(e => e.type === 'alert').length; }
  assert.equal(heard, 1); assert.ok(s.hunt.actors[at.id].challenged);
});
test('le pas s’allonge avec l’allure', () => { assert.ok(api.stepLength(1.5) < api.stepLength(4.4) && api.stepLength(4.4) < api.stepLength(8)); });
