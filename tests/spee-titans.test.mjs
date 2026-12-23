/** The colossi of SPEE: where they roam, how they strike, how they fall, what is kept. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
  export * from './exoTitanRules'; export * from './exoTitanSession'; export * from './exoTitans'; export * from './exoLineages'; export {exoHuntBody} from './exoBestiary'; export {hamletsNear} from './exoNaturalist';
  export {makeTerrain, travel, rangeTo, wrap} from './exoTerrain'; export {STAR_SYSTEMS, starSystem} from './starCatalog'; export {ruinsNear} from './exoRuins';
`}, bundle: true, format: 'esm', platform: 'node', write: false, loader: {'.css': 'empty'}});
const a = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {place, fight, attacks} = a.titanTuning, jd = 2451000.5, titans = a.lineages().titan;
const worlds = a.STAR_SYSTEMS.flatMap(({id}) => a.starSystem(id).bodies.map(b => ({w: {system: id, body: b.id}, body: a.exoHuntBody({system: id, body: b.id})}))).filter(o => o.body);
const spots = Array.from({length: 30}, (_, i) => ({lat: -66 + i * 4.6, lon: i * 47 % 360 - 180}));
const all = worlds.filter(({w, body}) => a.ecologyOf(w, body.biome).titans.length).flatMap(({w, body}) => {
  const terrain = a.makeTerrain(body, [], w.system);
  return spots.slice(0, 8).flatMap(p => a.titansNear(a.newTitanRegister(), w, p, 1600, terrain, jd).map(n => ({w, terrain, site: n.site, radius: body.radius})));
});
const byPlan = plan => { const hit = all.find(o => a.titanOf(o.site).plan === plan); assert.ok(hit, 'aucun ' + plan); return hit; };
/** Lives `seconds` with a hunter placed by `where(state)`, who may strike each second. */
function live(o, {seconds, where, titansNow = a.newTitans(), veiled = false, dodging = false, still = true, strike, holding = false, damage = 60}) {
  const cues = [], harm = []; let t = titansNow;
  for (let i = 0; i < seconds * 40; i++) {
    const s = t.awake[o.site.id] ?? a.wakeTitan(o.site, o.radius), at = where(s), hit = strike && i % 40 === 0;
    const n = a.stepTitans(t, 1 / 40, {at, still, dodging, veiled, sight: 1, sites: [o.site], radius: o.radius, strike: hit ? strike : undefined, reachM: 3, arc: .94, damage, holding});
    t = n.titans; cues.push(...n.cues.map(c => c.type)); harm.push(...n.harm);
  }
  return {t, s: t.awake[o.site.id], cues, harm};
}
const ahead = (radius, metres, turn = 0) => s => { const p = a.travel(s.at, s.heading + turn, metres, radius); return {...p, heading: a.rangeTo(p, s.at, radius).bearing, pitch: 0}; };
/** Beside the first knot that still holds, facing it. */
const atKnot = radius => s => {
  const i = Math.max(0, s.knots.findIndex(k => k > 0)), k = a.knotAt(s, i, radius), out = a.rangeTo(s.at, k, radius).bearing, p = a.travel(k, out, 1.4, radius);
  return {...p, heading: a.rangeTo(p, k, radius).bearing, pitch: 0};
};

test('plus de deux cents colosses, treize plans, de dix à soixante mètres', () => {
  assert.equal(titans.length, 208); assert.equal(new Set(titans.map(l => l.plan)).size, 13);
  for (const l of titans) {
    const b = a.titanBuild(l), tall = b.tall * l.size;
    if (l.gait !== 'fly') { assert.ok(tall > 10 && tall < 62, `${l.name} : ${tall}`); assert.ok(b.nodes.length >= 3 && b.nodes.length <= 4); }
    else assert.equal(b.nodes.length, 0);
    for (const n of b.nodes) assert.ok(n.at[1] * l.size < fight.bladeHighM, l.name + ' : nœud hors de portée de lame');
  }
  assert.ok(new Set(titans.map(l => [l.plan, l.head, l.ornament, l.pattern, l.tail].join())).size === 208);
});

test('ils vivent toujours au même endroit, sur leur monde, loin des vestiges et des toits', () => {
  assert.ok(all.length > 60, String(all.length));
  assert.ok(new Set(all.map(o => o.site.lineage)).size > 40);
  for (const {w, terrain, site} of all.slice(0, 60)) {
    const again = a.titansNear(a.newTitanRegister(), w, site, 200, terrain, jd)[0];
    assert.deepEqual(again.site, site);
    assert.ok(a.ecologyOf(w, a.exoHuntBody(w).biome).titans.some(l => l.id === site.lineage));
    if (site.aloft) continue;
    assert.equal(a.ruinsNear(w, site, place.quietM, terrain).length, 0); assert.equal(a.hamletsNear(w, site, place.quietM, terrain).length, 0);
  }
  const {w, terrain, site} = all[0], r = a.fellTitan(a.newTitanRegister(), site, jd);
  assert.ok(!a.titansNear(r, w, site, 200, terrain, jd + 1).some(n => n.site.id === site.id));
  assert.ok(a.titansNear(r, w, site, 200, terrain, jd + place.emptyDays).some(n => n.site.id === site.id));
});

test('il fait le tour de sa terre sans la quitter, et ses pas tiennent le sol', () => {
  const o = byPlan('longcou'), far = live(o, {seconds: 60, where: ahead(o.radius, 200)});
  assert.equal(far.s.mode, 'calm'); assert.equal(far.harm.length, 0);
  const off = a.rangeTo(o.site, far.s.at, o.radius).distance; assert.ok(Math.abs(off - o.site.roam) < 25, String(off));
  const moved = a.rangeTo(a.wakeTitan(o.site, o.radius).at, far.s.at, o.radius).distance; assert.ok(moved > 60);
  // A sole swings back exactly as fast as the body goes forward, in the middle of its step.
  const l = a.titanOf(o.site), m = a.titanBuild(l).limbs[0]; let s = far.t;
  while (Math.abs(Math.cos(s.awake[o.site.id].stride + m.phase) + 1) > .02) s = live(o, {seconds: .025, where: ahead(o.radius, 200), titansNow: s}).t;
  const before = s.awake[o.site.id], after = live(o, {seconds: .025, where: ahead(o.radius, 200), titansNow: s}).s;
  const k = x => a.knotAt({...x, walk: 1}, 0, o.radius), slip = a.rangeTo(k(before), k(after), o.radius).distance, body = a.rangeTo(before.at, after.at, o.radius).distance;
  assert.ok(slip < body * .65, `${slip} / ${body}`);
});

test('le paisible ignore le chasseur, le prédateur le voit, le voile le cache', () => {
  const calm = byPlan('defenses'), beast = byPlan('ossuaire');
  assert.deepEqual(live(calm, {seconds: 8, where: ahead(calm.radius, 40)}).cues.filter(c => c !== 'step'), []);
  assert.ok(live(beast, {seconds: 8, where: ahead(beast.radius, 60)}).cues.includes('rage'));
  assert.ok(!live(beast, {seconds: 8, where: ahead(beast.radius, 60), veiled: true}).cues.includes('rage'));
});

test('il prévient avant de frapper ; l’esquive et le recul sauvent', () => {
  const o = byPlan('ossuaire'), close = ahead(o.radius, 14), r = live(o, {seconds: 14, where: close});
  assert.ok(r.cues.indexOf('tell') < r.cues.indexOf('impact')); assert.ok(r.harm.length > 0);
  assert.ok(r.harm.every(h => Object.values(attacks).some(x => x.damage === h.damage)));
  assert.equal(live(o, {seconds: 14, where: close, dodging: true}).harm.length, 0);
  // Out of the ring once the foot is committed.
  let goal = null; const run = live(o, {seconds: 14, where: s => { if (s.mode === 'tell' && s.goal) goal = s.goal; return (s.mode === 'strike' ? ahead(o.radius, 50, 1.2) : close)(s); }});
  assert.ok(goal); assert.equal(run.harm.length, 0);
});

test('la peau tient : seuls les nœuds le couchent, puis le cœur l’achève', () => {
  const o = byPlan('montagne'), b = a.titanBuild(a.titanOf(o.site));
  const front = live(o, {seconds: 3, where: s => { const p = a.travel(s.at, s.heading, b.radius * o.site.size * .8, o.radius); return {...p, heading: a.rangeTo(p, s.at, o.radius).bearing, pitch: 0}; }, strike: 'blade'});
  assert.ok(front.cues.includes('glance') || front.cues.includes('wound'));
  const fightOn = live(o, {seconds: b.nodes.length * 2, where: atKnot(o.radius), strike: 'blade', dodging: true});
  assert.equal(fightOn.cues.filter(c => c === 'knot').length, b.nodes.length); assert.ok(fightOn.cues.includes('down'));
  assert.ok(['down', 'dead'].includes(fightOn.s.mode));
  const beside = s => { const p = a.travel(s.at, s.heading + 1.5, a.girth(s) + 1, o.radius); return {...p, heading: a.rangeTo(p, s.at, o.radius).bearing, pitch: 0}; };
  const end = live(o, {seconds: 6, where: beside, strike: 'blade', titansNow: fightOn.t});
  assert.ok(end.cues.includes('fall')); assert.equal(end.s.mode, 'dead'); assert.deepEqual(end.harm, []);
  // Left alone, it would have risen again.
  const risen = live(o, {seconds: fight.downTicks / 40 + 1, where: ahead(o.radius, 150), titansNow: live(o, {seconds: b.nodes.length * 2 - .5, where: atKnot(o.radius), strike: 'blade', dodging: true}).t});
  assert.ok(risen.cues.includes('rise')); assert.ok(risen.s.knots.some(k => k > 0));
});

test('observer un colosse immobile, le prélever une fois mort : deux gestes tenus', () => {
  const o = byPlan('longcou'), seen = live(o, {seconds: 5.2, where: ahead(o.radius, 80)});
  assert.equal(seen.t.watching.id, o.site.id); assert.ok(seen.t.watching.ticks >= a.titanTuning.watch.ticks);
  assert.equal(live(o, {seconds: 2, where: ahead(o.radius, 80), still: false}).t.watching, null);
  const dead = {...a.newTitans(), awake: {[o.site.id]: {...a.wakeTitan(o.site, o.radius), mode: 'dead'}}};
  const close = s => ahead(o.radius, a.girth(s) + 1)(s);
  assert.ok(live(o, {seconds: 2.4, where: close, titansNow: dead, holding: true}).t.taking.ticks >= fight.holdTicks);
  assert.equal(live(o, {seconds: 1, where: close, titansNow: dead}).t.taking, null);
});

test('le registre relit ce qu’il écrit et refuse ce qui n’existe pas', () => {
  const {w, site} = all[0]; let r = a.sightTitan(a.newTitanRegister(), w, site.lineage, jd);
  assert.equal(a.sightTitan(r, w, site.lineage, jd), r);
  r = a.markTitan(a.fellTitan(r, site, jd), site.id);
  assert.deepEqual(a.readTitans(JSON.stringify(r)), r); assert.equal(r.fallen[0].marked, true);
  assert.deepEqual(a.readTitans(null), a.newTitanRegister());
  for (const bad of ['{', '{}', JSON.stringify({...r, version: 2}), JSON.stringify({...r, seen: [{...r.seen[0], lineage: 'beast-rodeur-0'}]}), JSON.stringify({...r, fallen: [{...r.fallen[0], id: 'x/y/1/2/3'}]}), JSON.stringify({...r, seen: [r.seen[0], r.seen[0]]}), JSON.stringify({...r, honor: 9})]) assert.equal(a.readTitans(bad), null, bad);
  // A register written by a later version is kept as it is.
  const kept = {text: '{"version":9}', getItem() { return this.text; }, setItem(_, v) { this.text = v; }}, session = new a.ExoTitanSession(kept);
  assert.ok(session.locked && session.warning); session.persist(); assert.equal(kept.text, '{"version":9}');
});
