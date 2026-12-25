// Wounds limb by limb, and the case that closes them: the rules, without a canvas.
import assert from 'node:assert/strict';
import test from 'node:test';
import {api, dt, eventsOf, idle, jd, play, scene, tuning} from './spee-exo-fixture.mjs';

const {bodySlots, bodyTuning, newBody, openWound, closeWounds, ageWounds, bodyEffects, struck, readBody, ExoBodySession} = api, {hunter} = tuning;
const store = (raw = {}) => { const data = new Map(Object.entries(raw)); return {data, getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v)}; };

test('un coup léger ne marque pas, un coup grave ouvre une plaie, deux entailles aussi', () => {
  const b = newBody(); assert.equal(openWound(b, 'leftArm', bodyTuning.wound.light - 1), b);
  assert.equal(openWound(b, 'leftArm', bodyTuning.wound.light).wounds[0].severity, 1); assert.equal(openWound(b, 'leftArm', bodyTuning.wound.grave).wounds[0].severity, 2);
  const twice = openWound(openWound(b, 'torso', 15), 'torso', 15); assert.equal(twice.wounds.length, 1); assert.equal(twice.wounds[0].severity, 2);
});
test('le membre est toujours le même pour un même coup ; une chute blesse une jambe', () => {
  const seen = new Set(); for (let t = 0; t < 400; t++) { const s = struck('bête', t); assert.equal(s, struck('bête', t)); seen.add(s); assert.match(struck('fall', t), /Leg$/); }
  assert.deepEqual([...seen].sort(), [...bodySlots].sort());
});
test('chaque membre pèse sur ce qu’il fait, et rien de plus', () => {
  const at = (slot, d = 30) => bodyEffects(openWound(newBody(), slot, d)), whole = {pace: 1, reach: 1, breath: 1};
  for (const [slot, key] of [['leftLeg', 'pace'], ['rightLeg', 'pace'], ['leftArm', 'reach'], ['rightArm', 'reach'], ['torso', 'breath']]) for (const k of Object.keys(whole)) assert.equal(at(slot)[k] < 1, k === key, slot + ' ' + k);
  assert.ok(at('leftLeg', 15).pace > at('leftLeg').pace);
});
test('une entaille se ferme seule, une plaie ouverte jamais ; la cicatrice ne coûte rien', () => {
  const long = bodyTuning.wound.closeSeconds + 1, small = ageWounds(openWound(newBody(), 'leftLeg', 15), long); assert.equal(small.wounds.length, 0); assert.equal(small.scars.leftLeg, 1); assert.equal(bodyEffects(small).pace, 1);
  assert.equal(ageWounds(openWound(newBody(), 'leftLeg', 40), long * 9).wounds.length, 1);
  let b = newBody(); for (let i = 0; i < 9; i++) b = closeWounds(openWound(b, 'torso', 40)); assert.equal(b.scars.torso, bodyTuning.wound.scarMax);
});
test('registre strict ; un registre illisible n’est jamais remplacé', () => {
  const b = openWound(newBody(), 'rightArm', 30); assert.deepEqual(readBody(JSON.stringify(b)), b); assert.deepEqual(readBody(null), newBody());
  for (const bad of ['{', '{}', JSON.stringify({...b, more: 1}), JSON.stringify({...b, wounds: [...b.wounds, ...b.wounds]}), JSON.stringify({...b, scars: {...b.scars, torso: 99}})]) assert.equal(readBody(bad), null);
  const s = store({[api.BODY_KEY]: 'futur'}), session = new ExoBodySession(s); session.hurt('x', 40, 1); session.persist(); assert.equal(s.data.get(api.BODY_KEY), 'futur'); assert.ok(session.warning);
  const fresh = store(); new ExoBodySession(fresh).persist(); assert.equal(fresh.data.size, 0);
});
test('la trousse : l’aiguille coûte le soin, la pince ferme et s’entend, puis se relever est libre', () => {
  const s = scene(); s.hunt.save.health = 20; const at = share => (Math.round(hunter.healTicks * share) + 1) * dt;
  const early = play(s, {action: 'heal'}, at(.4)); assert.equal(early.hunt.save.kits, hunter.initialKits); assert.equal(early.hunt.save.health, 20);
  const mid = play(s, {action: 'heal'}, at(.6)); assert.equal(mid.hunt.save.kits, hunter.initialKits - 1); assert.ok(mid.hunt.save.health > 20 && mid.hunt.save.health < 20 + hunter.heal); assert.equal(eventsOf(mid, 'needle').length, 1);
  const late = play(s, {action: 'heal'}, at(.8)); assert.equal(late.hunt.save.health, 20 + hunter.heal); assert.equal(eventsOf(late, 'healed').length, 1); assert.ok(late.hunt.healUntil);
  late.log.exo.motion = 2; const up = play(late); assert.equal(up.hunt.healUntil, 0); assert.equal(eventsOf(up, 'healCancel').length, 0);
});
test('un corps entier refuse la trousse, une plaie ouverte la demande même à pleine vie', () => {
  const s = scene(); assert.equal(eventsOf(play(s, {action: 'heal'}), 'refused')[0].reason, 'healthy'); assert.equal(eventsOf(play(s, {action: 'heal', body: {reach: 1, open: 1}}), 'healStart').length, 1);
});
test('un bras ouvert affaiblit le coup', () => {
  const blow = body => { let s = scene('grazer', {distance: 1.6, heading: 0}); const out = []; s = play(s, {action: 'blade', body}, 1); out.push(...eventsOf(s, 'wound')); return out[0]?.damage; };
  const whole = blow(undefined), hurt = blow({reach: .85, open: 1}); assert.ok(whole > 0); assert.equal(hurt, Math.round(whole * .85));
});
test('la chasse tient le corps : coup, pas plus court, soin, sauvegarde', () => {
  const slot = store(), h = new api.ExoHuntSession(slot); let {log} = scene();
  h.suffer([{id: 'fall', damage: 30}]); for (let i = 0; i < 4; i++) log = h.step(log, jd, 1 / 60);
  assert.equal(h.body.register.wounds.length, 1); assert.ok(h.controls(idle, log).stride < 1); assert.equal(h.readout(log, jd).wounds[0].severity, 2); assert.ok(!h.whole(0));
  h.act('heal'); for (let i = 0; i < 60 * 6; i++) log = h.step(log, jd, 1 / 60);
  assert.equal(h.body.register.wounds.length, 0); assert.equal(h.controls(idle, log), idle); h.persist(); assert.equal(Object.values(readBody(slot.data.get(api.BODY_KEY)).scars).reduce((a, b) => a + b), 1);
});
test('chaque nécessaire a ses outils, qui mordent quand la règle agit', () => {
  const kits = new Set(api.HUNTERS.map(h => h.care ?? 'field')); assert.deepEqual([...kits].sort(), Object.keys(api.careSteps).sort());
  for (const kit of kits) { for (const at of [bodyTuning.care.needleAt, bodyTuning.care.clampAt]) { const m = api.careMoment(kit, at); assert.ok(m, kit); assert.ok(m.reach > .9 && m.bite > .9, kit + ' ' + at + ' ' + m.reach); } assert.equal(api.careMoment(kit, .02), undefined); assert.equal(api.careMoment(kit, .97), undefined); assert.ok(api.careWord(kit, 0) && api.careWord(kit, 1)); }
});
