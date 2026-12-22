import test from 'node:test';
import assert from 'node:assert/strict';
import {api, copy, dt, play, scene, world} from './spee-exo-fixture.mjs';

const {monsterTuning: data} = api, ecology = api.ecologyOf(world, api.exoHuntBody(world).biome);
const styles = ['pounce', 'claw', 'bite', 'stab', 'coil'];
const pose = (attack, more) => api.bodyPose({attack, gallop: 1}, {age: 0, niche: 'stalker', outcome: null, activity: 'hunt', moving: false, stride: 0, lean: 0, flinch: 0, time: 3, seed: .3, ...more});
/** Plays a fight and collects what the eye and the ear receive. */
const film = (start, seconds, input = {}) => {
  const m = new api.MonsterMotion(), cues = [], modes = new Map(); let turn = start;
  for (let i = 0; i < seconds / dt; i++) { turn = play(turn, input); m.update(world, ecology, turn.log, turn.hunt, turn.events, dt); cues.push(...m.cues); for (const [id, s] of m.states) modes.set(id + s.mode, {...s}); }
  return {turn, cues, m, modes};
};

test('chaque plan de bête a son style, ses pieds et sa voix', () => {
  const beasts = api.lineages().beast; assert.ok(beasts.length > 200);
  for (const l of beasts) { const p = api.planOf(l); assert.ok(p && data.timbres[p.timbre], l.plan); if (l.roles.some(r => r === 'stalker' || r === 'alpha')) assert.ok(styles.includes(p.attack), l.plan); }
  for (const l of api.lineages().titan) assert.ok(data.timbres[api.titanTimbre(l.plan)], l.plan);
  for (const l of api.lineages().snare) assert.ok(data.timbres[api.snareTimbre(l.attack)], l.attack);
});

test('l’annonce d’une attaque se lit : cinq styles, cinq silhouettes', () => {
  const told = styles.map(a => pose(a, {mode: 'tell', age: 29})), key = p => [p.rear, p.ahead, p.crouch, p.head].map(n => n.toFixed(1)).join();
  assert.equal(new Set(told.map(key)).size, styles.length);
  for (const p of told) { assert.ok(p.gape > .4 && p.warn > 1); assert.ok(Math.abs(p.rear) + Math.abs(p.ahead) + Math.abs(p.crouch) > .2); }
});

test('la pose reste bornée et finie, du premier au dernier instant', () => {
  for (const a of [...styles, 'ram', 'none']) for (const mode of ['circle', 'tell', 'charge', 'recover', 'flee', 'lost', undefined]) for (const outcome of [null, 'hit', 'miss', 'stun', 'stagger']) for (let age = 0; age < 80; age += 5) {
    const p = pose(a, {mode, outcome, age, stride: age / 9, flinch: age < 9 ? 1 : 0, fled: mode === 'flee', moving: age % 2 === 0});
    for (const [k, v] of Object.entries(p)) assert.ok(Number.isFinite(v) && Math.abs(v) < (k === 'warn' ? 3 : 1.5), a + mode + outcome + age + k + v);
  }
});

test('manquer coûte plus que toucher, une parade la fait chanceler', () => {
  const late = o => pose('claw', {mode: 'recover', outcome: o, age: 28});
  assert.ok(late('miss').crouch > late('hit').crouch);
  const sway = [4, 9, 14].map(age => Math.abs(pose('claw', {mode: 'recover', outcome: 'stun', age}).roll)); assert.ok(Math.max(...sway) > .06);
});

test('combat réel : annonce, charge et coup sortent une fois chacun, à leur place', () => {
  const {cues, modes, turn} = film(scene('stalker', {distance: 8}), 6), of = k => cues.filter(c => c.kind === k);
  assert.ok(of('tell').length >= 1 && of('charge').length >= 1); 
  // Each charge ends in one blow. Only the last one may still be running when the film stops.
  const order = cues.filter(c => c.kind === 'charge' || c.kind === 'blow').map(c => c.kind); assert.ok(of('blow').length >= 1);
  order.forEach((k, i) => assert.equal(k, i % 2 ? 'blow' : 'charge', order.join()));
  assert.ok(of('step').length > 12); assert.ok([...modes.values()].some(s => s.outcome === 'hit'));
  for (const c of of('step')) assert.ok(c.distance < 45 && Math.abs(c.at.lat - turn.log.exo.lat) < .01);
  assert.ok(of('step').some(c => c.fast));
});

test('pas : un par pied et par foulée, rien à l’arrêt', () => {
  const s = scene('stalker', {distance: 8}), m = new api.MonsterMotion(), feet = api.planOf(ecology.beasts.stalker).feet.length; let steps = 0;
  const seen = () => { m.update(world, ecology, s.log, s.hunt, [], dt); steps += m.cues.filter(c => c.kind === 'step').length; };
  seen(); for (let i = 0; i < 20; i++) seen(); assert.equal(steps, 0);
  for (let i = 0; i < 100; i++) { s.a.stride = (s.a.stride + Math.PI / 25) % (2 * Math.PI); seen(); } assert.equal(steps, 2 * feet);
});

test('observer ne change ni le monde ni la chasse', () => {
  const s = scene('alpha', {distance: 8}), before = copy({log: s.log, hunt: s.hunt}); new api.MonsterMotion().update(world, ecology, s.log, s.hunt, [], dt);
  assert.deepEqual(copy({log: s.log, hunt: s.hunt}), before);
});

test('voix : plus grave quand le corps est lourd, propre au timbre, dans les limites du mélangeur', () => {
  const kinds = ['call', 'alert', 'tell', 'charge', 'strike', 'pain', 'fall', 'pant', 'step'];
  for (const t of Object.keys(data.timbres)) for (const k of kinds) for (const w of [.3, 1, 12, 60]) {
    const v = api.monsterVoice(t, w, k); assert.ok(v.tones.length <= 6 && v.noises.length <= 4 && v.tones.length > 0);
    for (const x of v.tones) assert.ok(x.frequency > 12 && x.frequency < 6000 && x.duration > .03 && x.duration < 2 && x.gain <= .2, t + k + w);
  }
  assert.ok(api.monsterVoice('growl', 8, 'tell').tones[0].frequency < api.monsterVoice('growl', 1, 'tell').tones[0].frequency / 2);
  assert.notDeepEqual(api.monsterVoice('hiss', 1, 'tell'), api.monsterVoice('click', 1, 'tell'));
});

test('écoute : plus faible au loin, du bon côté, plus sourde derrière', () => {
  const at = (distance, bearing) => api.heard({distance, bearing}, 0, 16);
  assert.ok(at(5, 1).gain > 3 * at(50, 1).gain); assert.ok(at(9, 1.5).pan > .7 && at(9, -1.5).pan < -.7); assert.ok(at(9, Math.PI).cutoff < at(9, 0).cutoff);
  const [s] = api.giantSounds([{type: 'tell', id: 'a'}, {type: 'tell', id: 'absent'}, {type: 'lost', id: 'a'}], [{id: 'a', at: scene().log.exo, size: 5, timbre: 'bellow', seed: .5}], scene().log.exo, 6e6);
  assert.equal(s.role, 'warning');
});
