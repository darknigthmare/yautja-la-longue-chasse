/** Dated events of the hunt worlds: showers of stones and great migrations. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {api, world, demo, destination} from './spee-exo-fixture.mjs';

const {eventTuning: tuning, occurrence, eventAt, strikesNear, herdsNear, onRoute, leadAt, walkerPlace, ironOf, reachOf, strikeHarm, makeTerrain, exoHuntBody, rangeTo, travel, ExoEventSession} = api;
const store = (seed = {}) => { const m = new Map(Object.entries(seed)); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m}; };
const terrain = makeTerrain(exoHuntBody(world), [], world.system), radius = terrain.radius;
/** A hunter on foot at this place and moment. */
const logAt = (p, time) => ({interstellar: {systemId: world.system, time, mode: 'coast', anchor: world.body, target: world.body}, exo: {body: world.body, onFoot: true, phase: 'foot', underground: false, altitude: 0, heading: 0, motion: 0, alert: 0, lat: p.lat, lon: p.lon, ship: null}});
const calm = {events: [], veiled: false, safe: false};
const shot = (damage = 40, quiet = false) => [{type: 'launch', by: 'x', quiet, blow: {range: 30, halfArcDeg: 180, damage}}];
const places = Array.from({length: 24}, (_, i) => ({lat: -50 + i * 4.1, lon: i * 13.7 - 160}));
/** The first place with something to test, and what it holds. */
const find = pick => { for (const p of places) for (let n = 40; n < 46; n++) { const v = pick(p, n); if (v) return v; } assert.fail('nothing found'); };
const stone = want => find((p, n) => { const o = occurrence(world, 'meteors', n), s = strikesNear(world, o, p, terrain).find(want); return s && {s, o}; });
const column = () => find((p, n) => { const o = occurrence(world, 'migration', n), h = herdsNear(world, o, p, terrain)[0]; return h && {h, o}; });
const run = (session, log, seconds, hunt = calm, each = () => {}) => { for (let i = 0; i < seconds * 20; i++) { log.interstellar.time += .05; session.step(log, .05, typeof hunt === 'function' ? hunt(i) : hunt); each(i); } };
const words = s => { const out = []; for (let w = s.takeWord(); w; w = s.takeWord()) out.push(w.text); return out; };

test('the calendar of a world is fixed: same dates, apart, and never two at once', () => {
  for (const kind of ['meteors', 'migration']) {
    let last = -Infinity;
    for (let n = 0; n < 60; n++) {
      const o = occurrence(world, kind, n);
      assert.deepEqual(o, occurrence(world, kind, n));
      assert.ok(o.start >= last && Math.abs(o.end - o.start - tuning[kind].lastS) < 1e-6, kind + n); last = o.end;
      const mid = eventAt(world, kind, (o.start + o.end) / 2); assert.equal(mid.id, o.id); assert.ok(mid.on);
      assert.ok(!eventAt(world, kind, o.start - .01).on); assert.equal(eventAt(world, kind, o.end + .01).n, n + 1);
    }
    const other = destination(api.STAR_SYSTEMS.find(s => s.id !== demo && s.bodies.some(b => b.kind === 'planet')).id);
    assert.notEqual(occurrence(other, kind, 3).start, occurrence(world, kind, 3).start);
  }
});

test('stones belong to the ground: two hunters a few metres apart see the same ones', () => {
  const {s, o} = stone(() => true), here = strikesNear(world, o, s, terrain), there = strikesNear(world, o, travel(s, 1, 60, radius), terrain);
  const near = here.filter(x => rangeTo(s, x, radius).distance < 300), ids = new Map(there.map(x => [x.id, x]));
  assert.ok(near.length); for (const x of near) assert.deepEqual(ids.get(x.id), x);
  assert.equal(new Set(here.map(x => x.id)).size, here.length);
  for (const x of here) assert.ok(x.time >= o.start && x.time <= o.end && x.size >= tuning.meteors.size[0] && x.size <= tuning.meteors.size[1]);
  const counts = places.map(p => strikesNear(world, o, p, terrain).length);
  assert.ok(counts.reduce((a, b) => a + b) / counts.length > 15 && Math.max(...counts) < 90, counts.join());
});

test('a stone hurts at the centre, less at the rim, and nobody beyond', () => {
  const s = {size: 1.2}; let last = Infinity;
  for (let d = 0; d <= reachOf(s); d += .5) { const h = strikeHarm(s, d); assert.ok(h <= last); last = h; }
  assert.ok(strikeHarm(s, 0) > 40 && strikeHarm(s, 0) < 100); assert.equal(strikeHarm(s, reachOf(s)), 0);
});

test('the mask warns before the stone falls; it strikes once, and spares a hunter who leaves', () => {
  const {s} = stone(x => x.size > .9), stay = logAt(s, s.time - 6), a = new ExoEventSession(store()), warned = [], harm = [];
  run(a, stay, 8, calm, () => { const t = a.readout(stay).threat; if (t) warned.push(t.left); harm.push(...a.takeHarm().filter(h => h.id === 'meteor')); });
  assert.ok(Math.max(...warned) > 3.5, 'four seconds of warning'); assert.ok(harm.length >= 1 && harm[0].damage > 30); assert.equal(stay.exo.alert, 6);
  const far = logAt(travel(s, 2, reachOf(s) + 1, radius), s.time - 6), b = new ExoEventSession(store()), none = [];
  run(b, far, 8, calm, () => none.push(...b.takeHarm()));
  assert.ok(!none.some(h => h.damage === harm[0].damage));
  const cues = b.drain(); assert.ok(cues.some(c => c.type === 'whistle') && cues.some(c => c.type === 'boom'));
});

test('sky iron cools, is lifted once, and stays lifted after a reload', () => {
  const {s} = stone(x => ironOf(x) > 0), shelf = store(), a = new ExoEventSession(shelf), log = logAt(s, s.time + 2);
  a.step(log, .05, calm);
  assert.match(a.take(log, n => n).text, /brûlant/); assert.ok(a.readout(log).iron.hot > 0);
  log.interstellar.time = s.time + tuning.meteors.iron.coolS + 1; a.step(log, .05, calm);
  assert.equal(a.take(log, () => 0).good, false, 'a full bag leaves it there');
  let got = 0; assert.ok(a.take(log, n => { got += n; return n; }).good); assert.equal(got, ironOf(s)); assert.equal(a.take(log, n => n)?.good ?? false, false);
  assert.ok(a.takeDirty() && a.persist());
  const b = new ExoEventSession(shelf); b.step(log, .05, calm); assert.ok(!b.readout(log).iron);
  assert.equal(b.scene(log).strikes.find(x => x.id === s.id).iron, false);
});

test('the register is strict: what it cannot read is kept as it is', () => {
  const good = {version: 1, taken: [], followed: []}, {s} = stone(x => ironOf(x) > 0), {h} = column();
  assert.ok(api.readEventRegister(JSON.stringify({...good, taken: [s.id], followed: [h.id]})));
  for (const bad of ['{', '3', JSON.stringify({...good, version: 2}), JSON.stringify({...good, more: 1}), JSON.stringify({...good, taken: [s.id, s.id]}), JSON.stringify({...good, taken: [h.id]}), JSON.stringify({...good, taken: ['a/b/meteors/1/1,1,1,1']})]) {
    assert.equal(api.readEventRegister(bad), null, bad);
    const shelf = store({[api.EVENT_KEY]: bad}), a = new ExoEventSession(shelf); assert.ok(a.locked && a.warning); assert.equal(a.persist(), false); assert.equal(shelf.m.get(api.EVENT_KEY), bad);
  }
  let r = api.newEventRegister(); for (let i = 0; i < 200; i++) r = api.note(r, 'taken', s.id.replace(/\/\d+\/(?=[^/]*$)/, '/' + i + '/')); assert.equal(r.taken.length, tuning.register.taken); assert.ok(api.readEventRegister(JSON.stringify(r)));
});

test('a column crosses walkable ground, the leader first and the young inside', () => {
  const {h} = column(), all = Array.from({length: h.count}, (_, i) => walkerPlace(h, i));
  assert.ok(h.count >= tuning.migration.count[0] && h.count <= tuning.migration.count[1]);
  assert.ok(all.slice(1).every(r => r.back > all[0].back)); const young = all.filter(r => r.young); assert.ok(young.length >= 2 && young.every(r => Math.abs(r.aside) < 1));
  const half = tuning.migration.lastS * tuning.migration.paceMps / 2; let last;
  for (let s = -half; s <= half; s += tuning.migration.probeM) { const y = terrain.sample(onRoute(h, s, 0, radius)); if (last !== undefined) assert.ok(Math.abs(y - last) / tuning.migration.probeM <= tuning.migration.slope + 1e-6); last = y; }
  const a = onRoute(h, leadAt(h, h.start + 100), 0, radius), b = onRoute(h, leadAt(h, h.start + 110), 0, radius);
  assert.ok(Math.abs(rangeTo(a, b, radius).distance - 10 * tuning.migration.paceMps) < .1);
});

test('walking with the column hides the hunter and is written down once', () => {
  const {h} = column(), start = h.start + 200, a = new ExoEventSession(store()), log = logAt(onRoute(h, leadAt(h, start) - 40, 0, radius), start), air = {sight: 1, sound: 1, scent: 1, marks: 1};
  let hidden = 0; const said = [];
  for (let i = 0; i < 20 * 60; i++) {
    const p = onRoute(h, leadAt(h, log.interstellar.time) - 40, 0, radius); Object.assign(log.exo, {lat: p.lat, lon: p.lon, motion: tuning.migration.paceMps});
    log.interstellar.time += .05; a.step(log, .05, calm); if (a.shade(air).scent < .5) hidden++; said.push(...words(a));
  }
  assert.ok(hidden > 600, 'hidden ' + hidden); assert.deepEqual(a.takeHarm(), []);
  assert.equal(said.filter(t => /Migration suivie/.test(t)).length, 1); assert.deepEqual(a.register.followed, [h.id]);
  assert.equal(said.filter(t => /^Grande migration/.test(t)).length, 1);
});

test('a loud blow scatters the column; the young are never struck and no honour is promised', () => {
  const {h} = column(), start = h.start + 200, a = new ExoEventSession(store()), log = logAt(onRoute(h, leadAt(h, start) - 40, 7, radius), start);
  run(a, log, 1); const before = a.scene(log).herd; assert.equal(before.panic, 0);
  run(a, log, 3, i => i % 10 ? calm : {...calm, events: shot(60)});
  const {herd} = a.scene(log), said = words(a); assert.ok(herd.panic > .7); assert.ok(herd.walkers.some(w => w.down !== null)); assert.ok(herd.walkers.filter(w => w.young).every(w => w.health === tuning.migration.health && w.down === null));
  assert.ok(said.some(t => /Aucun honneur/.test(t)) && said.some(t => /s’emballe/.test(t)));
  assert.equal(a.shade({sight: 1, sound: 1, scent: 1, marks: 1}).scent, 1); run(a, log, 20); assert.ok(a.scene(log).herd.panic < .1);
});

test('standing in front of a stampede costs blood, never more than one blow a second', () => {
  const {h} = column(), start = h.start + 200, a = new ExoEventSession(store()), log = logAt(onRoute(h, leadAt(h, start) - 20, 0, radius), start); let hits = 0;
  run(a, log, 1); run(a, log, 6, i => ({...calm, veiled: true, events: i ? [] : shot(1)}), () => { hits += a.takeHarm().filter(x => x.id === 'trample').length; });
  assert.ok(hits >= 1 && hits <= 6, 'hits ' + hits);
});

test('nothing appears in front of the hunter, and nothing remains once the world is left', () => {
  const {h} = column(), a = new ExoEventSession(store()), log = logAt(onRoute(h, leadAt(h, h.start + 2), 0, radius), h.start + 1); a.step(log, .05, calm); run(a, log, 1);
  assert.ok(a.scene(log).herd.walkers.every(w => rangeTo(log.exo, w, radius).distance > tuning.migration.appearM - 5));
  a.reset(); assert.equal(a.readout(log), null); assert.equal(a.scene(log), null);
});

test('one step stays cheap', () => {
  const {h} = column(), a = new ExoEventSession(store()), log = logAt(onRoute(h, leadAt(h, h.start + 200) - 40, 3, radius), h.start + 200); run(a, log, 1);
  const t = performance.now(); run(a, log, 30); const each = (performance.now() - t) / 600; console.log('pas ' + each.toFixed(3) + ' ms'); assert.ok(each < 4);
  const u = performance.now(); new ExoEventSession(store()).step(logAt(h.site, h.start + 200), .05, calm); console.log('premier pas ' + (performance.now() - u).toFixed(1) + ' ms');
});

test('every cue has a finite sound', () => {
  const at = {lat: 1, lon: 1}, beast = api.ecologyOf(world, exoHuntBody(world).biome).beasts.grazer.id;
  const list = api.eventSounds(['whistle', 'boom', 'low', 'hoof', 'rush'].map(type => ({type, at, size: 1.2, lineage: beast})), {...at, heading: 0}, radius);
  for (const s of list) { assert.ok(s.sound.tones.length + s.sound.noises.length); for (const v of [...s.sound.tones, ...s.sound.noises]) assert.ok(v.gain > 0 && v.gain < .5 && v.duration > 0); assert.ok(Number.isFinite(s.gain + s.pan + s.cutoff)); }
});
