/** Plants that hunt and settled peoples: where they are, what they feel, what is kept. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {api, idle, land, world as home, jd} from './spee-exo-fixture.mjs';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
  export * from './exoNaturalist'; export * from './exoWildSession'; export * from './exoHuntSession'; export * from './exoLineages'; export {exoHuntBody} from './exoBestiary';
  export {createExoHunt, stepExoHunt} from './exoHunt';
  export {makeTerrain, travel, rangeTo} from './exoTerrain'; export {STAR_SYSTEMS, starSystem} from './starCatalog'; export {ruinsNear} from './exoRuins';
`}, bundle: true, format: 'esm', platform: 'node', write: false});
const a = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {snares, peoples} = a.naturalistTuning, terrain = a.makeTerrain(a.exoHuntBody(home), [], home.system);
const spots = Array.from({length: 24}, (_, i) => ({lat: -60 + i * 5, lon: i * 31 % 360 - 180}));
const byPlan = plan => {
  for (const {id} of a.STAR_SYSTEMS) for (const b of a.starSystem(id).bodies) {
    const w = {system: id, body: b.id}, body = a.exoHuntBody(w);
    if (!body) continue;
    const t = a.makeTerrain(body, [], id);
    for (const p of spots) { const hit = a.snaresNear(a.newNaturalist(), w, p, 260, t, jd).find(n => a.lineage(n.site.lineage).plan === plan); if (hit) return {w, site: hit.site, radius: body.radius}; }
  }
  throw Error('Aucune ' + plan);
};
/** Lets a plant live `seconds` with a hunter at `metres` ahead of it. */
function live({site, radius: r}, {metres, motion = 3, seconds = 4, dodging = false, strike, wild = a.newWild(), quiet = 1, damage = 34}) {
  const p = a.travel(site, site.heading, metres, r), at = {lat: p.lat, lon: p.lon, heading: 0, pitch: -.2}; at.heading = a.rangeTo(at, site, r).bearing;
  const cues = [], harm = [];
  for (let i = 0; i < seconds * 60; i++) {
    const t = a.stepWild(wild, 1 / 60, {at, motion, dodging, quiet, sites: [site], radius: r, strike: i === 0 ? strike : undefined, reachM: 3, arc: .7, damage});
    wild = t.wild; cues.push(...t.cues.map(c => c.type)); harm.push(...t.harm);
  }
  return {wild, cues, harm, state: wild.awake[site.id]};
}

test('les plantes chasseuses sont semées toujours au même endroit, loin des vestiges et des hameaux', () => {
  let found = 0;
  for (const p of spots) {
    const list = a.snaresNear(a.newNaturalist(), home, p, 160, terrain, jd); found += list.length;
    assert.deepEqual(a.snaresNear(a.newNaturalist(), home, p, 160, terrain, jd), list);
    for (const {site} of list) {
      assert.equal(a.ruinsNear(home, site, snares.quietM, terrain).length, 0);
      assert.equal(a.hamletsNear(home, site, peoples.clearM, terrain).length, 0);
      assert.ok(a.ecologyOf(home, a.exoHuntBody(home).biome).snares.some(l => l.id === site.lineage));
    }
  }
  assert.ok(found > spots.length && found < spots.length * 20, String(found));
});

test('elle sent les pas : immobile, on n’est jamais attaqué ; en marche, elle prévient avant de frapper', () => {
  const s = byPlan('gueule'), still = live(s, {metres: 1.6, motion: 0});
  assert.deepEqual([still.cues, still.harm], [[], []]);
  const walk = live(s, {metres: 1.6, seconds: 2});
  assert.deepEqual(walk.cues.slice(0, 3), ['tell', 'strike', 'reached']);
  assert.equal(walk.harm[0].damage, a.attackOf(a.lineage(s.site.lineage)).damage);
  assert.equal(live(s, {metres: 1.6, seconds: 2, dodging: true}).harm.length, 0);
  assert.equal(live(s, {metres: 12}).cues.length, 0);
});

test('l’étrangleuse tient sa prise jusqu’à la lame', () => {
  const s = byPlan('etrangleuse'), held = live(s, {metres: 1.3, seconds: 1.3});
  assert.ok(held.cues.includes('caught')); assert.equal(held.wild.held, s.site.id);
  const cut = live(s, {metres: 1.3, seconds: .02, strike: 'blade', wild: held.wild});
  assert.equal(cut.wild.held, null); assert.ok(cut.cues.includes('freed'));
  // Left alone she lets go by herself: nobody can be held for ever.
  assert.ok(live(s, {metres: 1.3, seconds: 4, motion: 0, wild: held.wild}).cues.includes('freed'));
});

test('elle meurt sous les coups et reste au sol', () => {
  const s = byPlan('fouet'); let wild = a.newWild();
  for (let i = 0; i < 6 && wild.awake[s.site.id]?.mode !== 'dead'; i++) wild = live(s, {metres: 1.6, motion: 0, seconds: .5, strike: 'blade', wild}).wild;
  assert.equal(wild.awake[s.site.id].mode, 'dead');
  assert.equal(live(s, {metres: 1.6, wild}).harm.length, 0);
});

test('le pas des plantes ne dépend pas de la cadence d’affichage', () => {
  const s = byPlan('canon'), run = hz => { let wild = a.newWild(), harm = 0; const p = a.travel(s.site, s.site.heading, 2, s.radius);
    for (let i = 0; i < 6 * hz; i++) { const t = a.stepWild(wild, 1 / hz, {at: {lat: p.lat, lon: p.lon, heading: 0, pitch: 0}, motion: 3, dodging: false, quiet: 1, sites: [s.site], radius: s.radius, reachM: 0, arc: 0, damage: 0}); wild = t.wild; harm += t.harm.length; } return [wild.tick, harm]; };
  assert.deepEqual(run(30), run(120)); assert.ok(run(30)[1] > 2);
});

test('un spécimen vide la place, la plante repousse, et le registre refuse ce qui est faux', () => {
  const {w, site} = byPlan('gueule'), t = a.makeTerrain(a.exoHuntBody(w), [], w.system);
  const r = a.cutSnare(a.newNaturalist(), w, site, jd);
  assert.ok(a.validNaturalist(r)); assert.equal(a.cutSnare(r, w, site, jd), r);
  const there = (reg, date) => a.snaresNear(reg, w, site, 5, t, date).some(n => n.site.id === site.id);
  assert.equal(there(r, jd), false); assert.equal(there(r, jd + snares.regrowDays + 1), true);
  assert.equal(a.cutSnare(r, w, site, jd + 30).flora[0].count, 2);
  for (const bad of [{...r, version: 2}, {...r, extra: 1}, {...r, flora: [{...r.flora[0], lineage: 'beast-x'}]}, {...r, flora: [r.flora[0], r.flora[0]]}, {...r, cut: [{id: 'a/b/1/2/3', jd}]}, {...r, flora: [{...r.flora[0], count: 0}]}])
    assert.equal(a.validNaturalist(bad), false);
  assert.equal(a.readNaturalist('{'), null); assert.deepEqual(a.readNaturalist(null), a.newNaturalist());
});

test('une blessure de plante passe par les règles de la chasse, sans honneur', () => {
  const {log} = land(), hunt = a.createExoHunt(), idle = {jd};
  const turn = a.stepExoHunt(hunt, log, {...idle, harm: [{id: 'plante', damage: 20}]}, 1 / 40);
  assert.equal(turn.hunt.save.health, hunt.save.health - 20); assert.equal(turn.hunt.save.honor, 0);
  assert.equal(turn.events.filter(e => e.type === 'hurt').length, 1);
  const fatal = a.stepExoHunt(hunt, log, {...idle, harm: [{id: 'plante', damage: 500}]}, 1 / 40);
  assert.ok(fatal.hunt.save.health >= 0);
});

const memory = (raw = null) => { let v = raw; return {getItem: () => v, setItem: (_, n) => { v = n; }, get value() { return v; }}; };
test('un registre d’une version future est conservé intact', () => {
  const store = memory('{"version":9}'), s = new a.ExoWildSession(store);
  assert.ok(s.locked && s.warning); assert.equal(s.persist(), false); assert.equal(store.value, '{"version":9}');
  const fresh = memory(); assert.ok(new a.ExoWildSession(fresh).persist()); assert.equal(fresh.value, null);
});

/** A hamlet of a real world, and a session standing `metres` from its hearth. */
function visit(metres) {
  for (const {id} of a.STAR_SYSTEMS) for (const b of a.starSystem(id).bodies) {
    const w = {system: id, body: b.id}, body = a.exoHuntBody(w);
    if (!body || !a.ecologyOf(w, body.biome).people) continue;
    const t = a.makeTerrain(body, [], id), h = spots.flatMap(p => a.hamletsNear(w, p, 1500, t))[0]?.site;
    if (!h) continue;
    const log = api.newSpace({lat: 43.72, lon: 7.42}); api.separate(log);
    if (!api.departSystem(log, id, jd)) continue;
    const f = log.interstellar; api.stepStarflight(f, idle, f.leg.duration);
    if (f.anchor !== b.id) { if (!api.starTarget(f, b.id) || !api.starCommand(f, 'jump')) continue; api.stepStarflight(f, idle, f.leg.duration); }
    if (!api.exoCommand(log, 'land')) continue;
    api.stepExo(log, idle, 13); api.exoCommand(log, 'interact'); api.exoCommand(log, 'interact');
    const p = a.travel(h, 1, metres, body.radius);
    Object.assign(log.exo, {body: b.id, lat: p.lat, lon: p.lon, ship: null, onFoot: true, phase: 'foot', altitude: 0, motion: 0});
    return {log, h, w, people: a.ecologyOf(w, body.biome).people};
  }
  throw Error('Aucun hameau');
}
const calm = {events: [], dodging: false, quiet: 1, veiled: false, hunted: false, holding: false};
test('un hameau vit, rencontre le visiteur visible une fois, et se ferme au premier tir', () => {
  const v = visit(5);
  const s = new a.ExoWildSession(memory());
  let met = null;
  for (let i = 0; i < 60 * 90 && !met; i++) met = s.step(v.log, jd, 1 / 60, {...calm, veiled: false});
  assert.match(met.text, /Première rencontre/); assert.equal(met.kits, undefined); assert.equal(s.register.met[0].lineage, v.people.id);
  assert.ok(a.validNaturalist(s.register));
  const folk = () => s.scene(v.log, jd).hamlets[0].folk;
  assert.equal(folk().length, v.h.adults); assert.ok(v.h.adults >= peoples.adults[0]);
  s.step(v.log, jd, 1 / 60, {...calm, events: [{type: 'plasma'}]});
  for (let i = 0; i < 60 * 12; i++) s.step(v.log, jd, 1 / 60, calm);
  assert.ok(folk().every(f => f.inside > .9), 'tous rentrés');
  assert.ok(s.under(v.log, jd));
});

test('on glisse le long d’une maison sans jamais y entrer', () => {
  const v = visit(18), s = new a.ExoWildSession(memory()), {radius} = a.exoHuntBody(v.w), {e = v.log.exo} = {};
  const wall = a.hamletPlan(v.h)[0], q = a.localPoint(v.h, wall.x, wall.z, radius);
  Object.assign(e, a.travel(q, 2, 5, radius)); delete e.turn; s.step(v.log, jd, 1 / 60, calm);
  const start = a.rangeTo(e, q, radius).bearing + .25;
  for (let i = 0; i < 300; i++) {
    const before = {lat: e.lat, lon: e.lon}, p = a.travel(e, start, .05, radius);
    e.lat = p.lat; e.lon = p.lon; s.hold(v.log, before);
    assert.ok(a.rangeTo(e, q, radius).distance > peoples.homeBlockM - .01);
  }
  assert.ok(a.rangeTo(e, q, radius).distance > 5, 'a contourné la maison');
});
