/** Riding a colossus: grip, climb, thrash, strike, fall. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
  export * from './exoTitanRules'; export * from './exoTitanRide'; export * from './exoTitans'; export * from './exoLineages';
  export {travel, rangeTo, makeTerrain} from './exoTerrain';
`}, bundle: true, format: 'esm', platform: 'node', write: false, loader: {'.css': 'empty'}});
const a = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {ride: tuning, attacks, clock} = a.titanTuning, radius = 3e6;
const walkers = [...new Map(a.lineages().titan.filter(l => l.gait !== 'fly').map(l => [l.plan, l])).values()];
const site = l => ({id: 'qa/' + l.id, lineage: l.id, lat: 2, lon: 3, seed: .4, size: l.size, roam: l.gait === 'walk' ? 60 : 0, aloft: 0});
const awake = l => a.wakeTitan(site(l), radius);
/** Next to the first thing a hand can hold. */
function beside(s) {
  const b = a.titanBuild(a.titanOf(s.site)), m = b.limbs[0];
  if (m) return a.travel(a.onTitan(s, m.sole[0], m.sole[2], radius), 1, m.r * s.site.size + .8, radius);
  const q = a.backOf(a.titanOf(s.site)).nearest(9, 0);
  return a.onTitan(s, q[0] + .6 / s.site.size, q[2], radius);
}
function climbUp(s, r) {
  const input = {forward: 1, right: 0, heading: s.heading, brace: false};
  let n = 0; while (r.on === 'limb' && n++ < 40 * 60) { if (a.stepRide(r, s, input)) break; r.grip = 100; }
  return n / 40;
}
function toKnot(s, r) {
  for (let i = 0; i < 40 * 60 && a.toSpot(s, r) > tuning.spotM * .8; i++) { r.grip = 100; assert.equal(a.stepRide(r, s, {forward: 1, right: 0, heading: a.spotWay(s, r), brace: false}), null); }
  return a.toSpot(s, r);
}

test('chaque plan terrestre a un dos : on l’atteint et on gagne la nuque', () => {
  assert.ok(walkers.length >= 11);
  for (const l of walkers) {
    const s = awake(l), r = a.holdNear([s], beside(s), radius, 0);
    assert.ok(r, l.plan + ' : aucune prise');
    const time = climbUp(s, r); assert.equal(r.on, 'back', l.plan); assert.ok(time < 45, `${l.plan} : ${time} s`);
    const left = toKnot(s, r); assert.ok(left <= tuning.spotM, `${l.plan} : nuque à ${left.toFixed(1)} m`);
    assert.ok(a.perch(s, r, 0, radius).high > 2, l.plan);
  }
});

test('la prise suit le corps sans saut, et ses axes restent droits', () => {
  for (const l of walkers) {
    const s = awake(l), r = a.holdNear([s], beside(s), radius, 0); let old = a.gripAt(s, r);
    for (let i = 0; i < 40 * 45; i++) {
      r.grip = 100; if (a.stepRide(r, s, {forward: 1, right: 0, heading: r.on === 'back' ? a.spotWay(s, r) : 0, brace: false})) break;
      const now = a.gripAt(s, r), jump = Math.hypot(...now.map((v, k) => v - old[k])) * s.site.size; assert.ok(jump < 1.2, `${l.plan} : saut de ${jump.toFixed(2)} m`); old = now;
      if (i % 40 === 0) { const {out, up} = a.gripFrame(s, r); for (const v of [out, up]) assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-6, l.plan); assert.ok(Math.abs(out[0] * up[0] + out[1] * up[1] + out[2] * up[2]) < 1e-6, l.plan); }
    }
  }
});

test('quand il se débat, agrippé on tient, sinon on tombe', () => {
  const l = walkers.find(w => w.plan === 'belier'), run = brace => {
    const s = awake(l), r = a.holdNear([s], beside(s), radius, 0); climbUp(s, r); Object.assign(s, {mode: 'strike', attack: 'shake'}); r.grip = 100;
    for (let i = 0; i < attacks.shake.strike; i++) if (a.stepRide(r, s, {forward: 0, right: 0, heading: 0, brace})) return 'thrown';
    return r.grip;
  };
  assert.equal(run(false), 'thrown'); assert.ok(run(true) > 20);
  // Rest gives the hands back their strength.
  const s = awake(l), r = a.holdNear([s], beside(s), radius, 0); climbUp(s, r); r.grip = 30;
  for (let i = 0; i < clock.hz * 3; i++) a.stepRide(r, s, {forward: 0, right: 0, heading: 0, brace: false}); assert.ok(r.grip > 70);
});

test('une chute blesse selon la hauteur, un saut voulu amortit', () => {
  const s = awake(walkers.find(w => w.plan === 'longcou')), r = a.holdNear([s], beside(s), radius, 0); climbUp(s, r);
  const drop = leapt => { const f = a.letGo(s, r, 0, radius, leapt); let at = a.perch(s, r, 0, radius), n = 0; while (f.high > 0 && n++ < 400) at = a.stepFall(f, at, radius); assert.equal(f.high, 0); assert.ok(n < 40 * 6); return a.fallHarm(f); };
  assert.ok(drop(false) > drop(true)); assert.ok(drop(false) <= tuning.harm.most);
});

test('de la nuque, les lames le couchent ; à terre, elles l’achèvent', () => {
  const o = site(walkers.find(w => w.plan === 'belier')), at = a.travel(o, 0, 1, radius);
  let t = {...a.newTitans(), awake: {[o.id]: a.wakeTitan(o, radius)}}; const cues = [];
  const live = (seconds, spot, strike) => { for (let i = 0; i < seconds * 40; i++) {
    const n = a.stepTitans(t, 1 / 40, {at: {...at, heading: 0, pitch: 0}, still: false, dodging: false, veiled: false, sight: 1, sites: [o], radius, strike: strike && i % 40 === 0 ? 'blade' : undefined, reachM: 3, arc: .94, damage: 32, holding: false, rider: {id: o.id, spot, knot: -1}});
    t = n.titans; cues.push(...n.cues.map(c => c.type)); assert.equal(n.harm.length, 0, 'il ne se frappe pas lui-même');
    if (t.awake[o.id].mode === 'down') return; } };
  live(12, false, true); assert.ok(cues.includes('glance')); assert.ok(cues.includes('shake'), 'il finit par se débattre'); assert.equal(t.awake[o.id].master, tuning.masterHp);
  live(8, true, true); assert.ok(cues.includes('stab')); assert.equal(t.awake[o.id].mode, 'down');
  for (let i = 0; i < 400 && t.awake[o.id].mode === 'down'; i++) t = a.stepTitans(t, 1 / 40, {at: {...at, heading: 0, pitch: 0}, still: true, dodging: false, veiled: false, sight: 1, sites: [o], radius, strike: i % 30 === 0 ? 'blade' : undefined, reachM: 3, arc: .94, damage: 32, holding: false, rider: {id: o.id, spot: false, knot: -1}}).titans;
  assert.equal(t.awake[o.id].mode, 'dead');
});
