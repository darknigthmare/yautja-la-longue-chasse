import test from 'node:test';
import assert from 'node:assert/strict';
import {api, copy, idle, jd, land, world} from './spee-exo-fixture.mjs';

const {mountTuning: tuning, STEED} = api, step = 1 / 60;
const radius = w => api.exoHuntBody(w).radius;
const terrainOf = w => api.makeTerrain(api.exoHuntBody(w), undefined, w.system);
const mem = (raw = null) => { const box = {raw, getItem: () => box.raw, setItem: (_, v) => { box.raw = v; }}; return box; };
/** The first world of the galaxy that keeps war horses, and one of them. */
function herd() {
  for (const s of api.STAR_SYSTEMS) for (const b of s.bodies) {
    const w = {system: s.id, body: b.id};
    if (!api.exoHuntBody(w) || !api.steedWorld(w)) continue;
    const terrain = terrainOf(w);
    for (const p of [{lat: 12, lon: 30}, {lat: -8, lon: 77}, {lat: 31, lon: -12}]) { const [n] = api.steedsNear(w, p, 1500, terrain); if (n) return {w, terrain, site: n.site}; }
  }
  throw Error('Aucun destrier');
}
const {w: home, terrain, site} = herd();
/** A real log, moved in front of `at`. */
function afoot(w = home, at = site, metres = 8) {
  const {log} = land(), e = log.exo, p = api.travel(at, Math.PI, metres, radius(w)), far = api.travel(at, Math.PI, 60, radius(w));
  log.interstellar.systemId = w.system; log.interstellar.anchor = log.interstellar.target = w.body; e.body = w.body; delete log.biosphere;
  Object.assign(e, {lat: p.lat, lon: p.lon, heading: 0, motion: 0, ship: {lat: far.lat, lon: far.lon, heading: 0}}); e.floor = terrainOf(w).footing(e);
  return log;
}
const calm = {events: [], veiled: false, holding: false, airborne: false};
/** One frame of the expedition, reduced to what a mount needs. */
function frame(s, log, input = {}, hunt = {}) {
  const raw = {...idle, ...input}, before = {lat: log.exo.lat, lon: log.exo.lon};
  api.stepExo(log, s.controls(raw, raw, log, false, step), step);
  s.hold(log, before);
  return s.step(log, jd, step, {...calm, ...hunt});
}
const run = (s, log, seconds, input, hunt) => { const words = []; for (let t = 0; t < seconds; t += step) { const w = frame(s, log, typeof input === 'function' ? input(s, log) : input, typeof hunt === 'function' ? hunt(s, log) : hunt); if (w) words.push(w.text); } return words; };
const hunt = () => api.createExoHunt();
const counter = s => { const b = s.readout.bind(s); return (_, log) => { const {buck} = b(log, hunt()); return !buck?.kick ? {} : buck.kick === 'rear' ? {forward: 1} : {right: buck.kick === 'left' ? 1 : -1}; }; };
/** From the first step towards it to the saddle. */
function tamed(store = mem()) {
  const s = new api.ExoMountSession(store), log = afoot();
  run(s, log, 12, {}, {holding: true});
  const w = s.readout(log, hunt()).wild; assert.ok(w.ready, 'confiance ' + w.trust);
  Object.assign(log.exo, api.travel(s.scene(log).beasts[0].at, Math.PI, 2, radius(home))); log.exo.floor = terrain.footing(log.exo); log.exo.heading = 0; delete log.exo.turn;
  assert.ok(s.take(log, hunt()).good); assert.ok(s.breaking);
  const words = run(s, log, 40, counter(s));
  assert.ok(words.some(t => t.includes('apprivoisée')), words.join('|'));
  return {s, log, store};
}

test('les destriers vivent sur une partie des mondes, toujours aux mêmes endroits', () => {
  const worlds = api.STAR_SYSTEMS.flatMap(s => s.bodies.map(b => ({system: s.id, body: b.id}))).filter(w => api.exoHuntBody(w)), kept = worlds.filter(api.steedWorld);
  assert.ok(kept.length > worlds.length * .3 && kept.length < worlds.length * .7, kept.length + '/' + worlds.length);
  assert.deepEqual(api.steedsNear(home, site, 400, terrain), api.steedsNear(home, site, 400, terrainOf(home)));
  assert.equal(api.steedsNear(home, site, 50, terrain, [{id: site.id}]).length, 0, 'celui de l’écurie a quitté sa terre');
});

test('la main tendue gagne la confiance, la course et le bruit la perdent, le voile l’inquiète', () => {
  const at = m => api.travel(site, 1, m, terrain.radius), v = o => ({at: at(8), motion: 0, veiled: false, offering: false, noise: false, ...o});
  const after = (seconds, visitor, w = api.wakeSteed(site)) => { for (let t = 0; t < seconds; t += step) w = api.stepSteed(w, visitor, terrain, t, step); return w; };
  const hand = after(6, v({offering: true})), still = after(6, v({}));
  assert.ok(hand.trust > .5 && still.trust > .1 && still.trust < hand.trust / 2, hand.trust + ' ' + still.trust);
  assert.equal(after(6, v({veiled: true})).trust, 0);
  const ran = api.stepSteed({...hand}, v({motion: 7}), terrain, 6, step);
  assert.equal(ran.mood, 'bolt'); assert.ok(ran.trust < hand.trust);
  const shot = api.stepSteed({...hand}, v({at: at(50), noise: true}), terrain, 6, step);
  assert.equal(shot.trust, 0); assert.equal(shot.reason, 'noise');
  const gone = after(5, v({motion: 0}), ran); assert.ok(api.rangeTo(gone.at, site, terrain.radius).distance > 25, 'il s’éloigne au galop');
});

test('débourrage : le contrepoids gagne, l’immobilité jette à terre, la prise serrée se paie en temps', () => {
  const ride = answer => { let b = api.startBuck(.37, .5), t = 0; for (; t < 90; t += step) { const n = api.stepBuck(b, answer(b), step); b = n.buck; if (n.end) return {end: n.end, t, b}; } return {end: 'none', t, b}; };
  const good = b => b.kick === 'rear' ? {forward: 1, right: 0, clench: false} : {forward: 0, right: b.kick === 'left' ? 1 : -1, clench: false};
  const best = ride(good), none = ride(() => ({forward: 0, right: 0, clench: false})), tight = ride(b => ({...good(b), clench: true}));
  assert.equal(best.end, 'tamed'); assert.ok(best.t > 5 && best.t < 20, 'durée ' + best.t);
  assert.equal(none.end, 'thrown'); assert.ok(none.t < best.t);
  assert.ok(tight.end !== 'tamed' || tight.t > best.t);
  const wrong = ride(b => ({forward: 0, right: b.kick === 'left' ? -1 : 1, clench: false})); assert.equal(wrong.end, 'thrown');
});

test('du premier pas à la selle : la monture entre au registre et porte le chasseur', () => {
  const {s, log} = tamed();
  assert.equal(s.register.mounts.length, 1); assert.ok(s.riding);
  const [m] = s.register.mounts; assert.equal(m.kind, STEED); assert.equal(m.id, site.id); assert.ok(m.name);
  assert.ok(!s.scene(log).beasts.some(b => b.id === site.id && b.wild), 'plus de double sauvage');
  const from = copy(log.exo);
  run(s, log, 6, {forward: 1, sprint: true});
  const r = s.readout(log, hunt()).ride, far = api.rangeTo(from, log.exo, radius(home)).distance;
  assert.ok(far > 30, 'parcouru ' + far); assert.ok(r.breath < 100);
  assert.ok(api.validExo(log), 'le registre de vol reste valide au galop');
  assert.ok(s.register.mounts[0].ridden > 20);
  assert.ok(s.saddle.high > 1.5 && s.saddle.impetus >= 1);
});

test('la monture a du poids : elle accélère, tourne large, ralentit essoufflée', () => {
  const stats = api.mountStats(STEED), go = (c, i, n) => { for (let t = 0; t < n; t += step) c = api.stepReins(c, {forward: 0, right: 0, sprint: false, heading: 0, ...i}, stats, 50, step); return c; };
  const rest = {at: site, heading: 0, pace: 0, stride: 0, breath: 100, winded: false};
  assert.ok(go(rest, {forward: 1, sprint: true}, .5).pace < 5);
  const fast = go(rest, {forward: 1, sprint: true}, 4); assert.ok(Math.abs(fast.pace - stats.gallop) < .1);
  const turn = (c, n) => Math.abs(go(c, {right: 1, sprint: true}, n).heading); assert.ok(turn(rest, .3) > turn(fast, .3) * 1.4);
  const spent = go(rest, {forward: 1, sprint: true}, 40); assert.ok(spent.pace < stats.gallop * .8, 'allure ' + spent.pace);
  assert.equal(api.gaitOf(0, stats), 'stand'); assert.equal(api.gaitOf(4, stats), 'walk'); assert.equal(api.gaitOf(9, stats), 'trot'); assert.equal(api.gaitOf(17, stats), 'gallop');
});

test('pied à terre, attendre, suivre, rappeler, repartir avec la navette', () => {
  const {s, log} = tamed();
  assert.ok(s.take(log, hunt()).good); assert.ok(!s.riding);
  const mount = () => s.scene(log).beasts.find(b => b.id === site.id), gap = () => api.rangeTo(log.exo, mount().at, radius(home)).distance;
  assert.ok(gap() > .9 && gap() < 3, 'à côté : ' + gap());
  log.exo.heading = 0; assert.ok(s.whistle(log).text.includes('attend'));
  run(s, log, 5, {forward: 1, sprint: true}); const left = gap(); assert.ok(left > 12, 'reste sur place ' + left);
  assert.ok(s.whistle(log).text.includes('rejoint')); run(s, log, 8, {}); assert.ok(gap() < 7.6, 'rejoint ' + gap());
  // The key answers what the hunter faces.
  log.exo.heading = api.wrap(api.rangeTo(log.exo, mount().at, radius(home)).bearing + Math.PI); assert.ok(gap() < .4 || !s.take(log, hunt()) || gap() > tuning.care.nearM);
  const foot = copy(log.exo); Object.assign(log.exo, {onFoot: false, phase: 'landed', ship: null, altitude: 0});
  assert.ok(s.step(log, jd, step, calm).text.includes('À bord')); assert.equal(s.register.mounts[0].at, null);
  Object.assign(log.exo, foot); const words = run(s, log, 3, {}); assert.ok(words.some(t => t.includes('descend')), words.join('|')); assert.ok(mount());
});

test('le registre survit, refuse l’inconnu et ne double jamais une bête', () => {
  const {s, store} = tamed(); assert.ok(s.persist()); const raw = store.raw;
  const again = new api.ExoMountSession(mem(raw)); assert.deepEqual(again.register, s.register);
  const bad = [r => { r.version = 2; }, r => { r.mounts[0].bond = 400; }, r => { r.mounts[0].kind = 'chien'; }, r => { r.active = 'autre'; }, r => { r.mounts.push(copy(r.mounts[0])); }, r => { r.mounts[0].plus = 1; }];
  for (const b of bad) { const r = JSON.parse(raw); b(r); const keep = mem(JSON.stringify(r)), t = new api.ExoMountSession(keep); assert.ok(t.locked && t.warning); t.persist(); assert.equal(keep.raw, JSON.stringify(r)); }
  const m = s.register.mounts[0]; assert.equal(api.adopt(s.register, {...m, at: m.at}, jd), s.register);
  let r = api.newMountRegister(); for (let i = 0; i < 9; i++) r = api.adopt(r, {id: 'd' + i, kind: STEED, seed: i / 10, from: home, at: m.at}, jd);
  assert.equal(r.mounts.length, tuning.clock.stableMax); assert.equal(new Set(r.mounts.map(n => n.name)).size, r.mounts.length);
  assert.equal(api.answerStable(r, {type: 'free', id: r.active}).active, null);
});

test('elle encaisse avec le chasseur, s’effondre, se soigne et ne meurt pas', () => {
  const {s, log} = tamed(), hurt = {events: [{type: 'hurt', id: 'x', damage: 20, health: 80, tick: 1}]};
  const full = s.register.mounts[0].health; frame(s, log, {}, hurt); assert.ok(s.register.mounts[0].health < full);
  const words = []; for (let i = 0; i < 20 && s.riding; i++) { const w = frame(s, log, {}, hurt); if (w) words.push(w.text); }
  assert.ok(words.some(t => t.includes('effondre'))); assert.ok(!s.riding); assert.ok(s.takeHarm().length);
  log.exo.heading = 0; assert.ok(s.register.mounts[0].down);
  assert.ok(s.tend(log)); assert.ok(!s.register.mounts[0].down && s.register.mounts[0].health > 0);
});

test('une bête du catalogue se monte prise au piège, disparaît de sa terre, et y revient si elle gagne', () => {
  const kinds = api.lineages().beast.filter(l => api.mountStats(l.id)); assert.ok(kinds.length > 100, kinds.length + ' espèces montables');
  assert.ok(kinds.every(l => { const m = api.mountStats(l.id); return m.saddle > .9 && m.gallop <= tuning.ride.topMps; }));
  const {log} = land(); let life = log.biosphere; assert.ok(life);
  const h = life.regions.find(r => r.animals.some(a => a.age >= api.MATURITY && ['worthy', 'helpless'].includes(api.exoProtection(world, a)) && api.mountStats(api.ecologyOf(world, api.exoHuntBody(world).biome).beasts[api.exoNiche(world, a)].id)));
  if (!h) return assert.fail('aucune bête montable sur le monde de référence');
  const a = h.animals.find(n => n.age >= api.MATURITY && ['worthy', 'helpless'].includes(api.exoProtection(world, n)) && api.mountStats(api.ecologyOf(world, api.exoHuntBody(world).biome).beasts[api.exoNiche(world, n)].id));
  const id = api.exoResidentId(h, a.seed), there = () => log.biosphere.regions.flatMap(r => r.animals.map(n => api.exoResidentId(r, n.seed))).includes(id);
  const s = new api.ExoMountSession(mem()), p = api.travel(a, Math.PI, 2, radius(world)); Object.assign(log.exo, {lat: p.lat, lon: p.lon, heading: 0}); log.exo.floor = terrainOf(world).footing(log.exo);
  assert.equal(s.take(log, {...hunt(), actors: {[id]: {mode: 'charge'}}}), null, 'une bête qui charge ne se monte pas');
  assert.ok(s.take(log, {...hunt(), actors: {[id]: {mode: 'held'}}}).good); assert.ok(!there());
  s.lean = {forward: 0, right: 0};
  for (let t = 0; t < 30 && s.breaking; t += step) s.step(log, jd, step, calm);
  assert.ok(!s.breaking && there(), 'elle a jeté son cavalier et repris sa place'); assert.ok(api.validBiosphere(log.biosphere)); assert.equal(s.register.mounts.length, 0);
});

test('le galop donne du poids à la lame et le poitrail bouscule', () => {
  assert.equal(api.impetusOf(3), 1); assert.ok(api.impetusOf(17) > 1.4 && api.impetusOf(60) <= tuning.impetus.most);
  const {s, log} = tamed(); assert.equal(s.ram, undefined);
  let r; run(s, log, 5, () => { r ??= s.ram; return {forward: 1, sprint: true}; }); assert.ok(r?.damage > 20);
  assert.ok(api.mountSounds(s.drain(), log.exo, radius(home)).every(x => x.gain > 0 && x.gain <= 1));
});
