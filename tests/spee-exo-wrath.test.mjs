/** Natural disasters of the hunt worlds: when they come, how they hurt, and how to live through them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from './spee-exo-fixture.mjs';

const {wrathTuning: tuning, natures, wrathsOf, wrathDate, wrathAt, wrathsNear, eyeOf, crestOf, surgeHigh, floodLevel, shakeOf, lavaAt, jetOf, pulseOf, tollAt, strikesOf, dreadOf, gemsOf, readWrathRegister, newWrathRegister, recall, WRATH_KEY, ExoWrathSession, STAR_SYSTEMS, starSystem, makeTerrain, exoHuntBody, rangeTo, travel} = api;
const store = (seed = {}) => { const m = new Map(Object.entries(seed)); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m}; };
const kinds = Object.keys(natures), still = {high: 0, motion: 0, cover: 1};
const worlds = STAR_SYSTEMS.flatMap(s => starSystem(s.id).bodies.filter(b => exoHuntBody({system: s.id, body: b.id})).map(b => ({w: {system: s.id, body: b.id}, b})));
const grounds = new Map(), groundOf = w => { const k = w.system + w.body; if (!grounds.has(k)) grounds.set(k, makeTerrain(exoHuntBody(w), [], w.system)); return grounds.get(k); };
const cache = new Map();
/** A disaster of this kind, on a real world, at a real date. */
function find(kind) {
  if (!cache.has(kind)) cache.set(kind, (() => {
    for (const {w, b} of worlds) if (wrathsOf(b.biome).includes(kind)) for (let n = 0; n < 60; n++) {
      const date = wrathDate(w, n); if (date.kind !== kind) continue;
      const d = wrathsNear(w, date, {lat: 12, lon: 33}, groundOf(w))[0]; if (d) return {w, d, t: groundOf(w), r: groundOf(w).radius};
    }
  })() ?? assert.fail(kind));
  return cache.get(kind);
}
const logAt = (w, p, time) => ({interstellar: {systemId: w.system, time, mode: 'coast', anchor: w.body, target: w.body}, exo: {body: w.body, onFoot: true, phase: 'foot', underground: false, altitude: 0, heading: 0, motion: 0, alert: 0, lat: p.lat, lon: p.lon, floor: groundOf(w).sample(p), ship: null}});
const calm = {high: 0, safe: false, cover: 1};
const run = (s, log, seconds, body = calm, each = () => {}) => { for (let i = 0; i < seconds * 20; i++) { log.interstellar.time += .05; s.step(log, .05, body); each(i); } };
const words = s => { const out = []; for (let w = s.takeWord(); w; w = s.takeWord()) out.push(w.text); return out; };
const toll = (f, p, time, body = still) => tollAt(f.d, p, f.t.sample(p), time, f.t, body);

test('the calendar of a world is fixed, never doubled, and goes through every anger of its biome', () => {
  for (const {w, b} of worlds.filter((_, i) => i % 6 === 0)) {
    const own = wrathsOf(b.biome), seen = new Set(); let last = -Infinity;
    assert.ok(own.length >= 4, b.biome);
    for (let n = 0; n < own.length; n++) {
      const d = wrathDate(w, n); assert.deepEqual(d, wrathDate(w, n)); assert.ok(d.start > last && d.end > d.start, w.body + n); last = d.end;
      assert.ok(own.includes(d.kind)); seen.add(d.kind);
      assert.equal(wrathAt(w, d.start + 1).n, n); assert.ok(wrathAt(w, d.start + 1).on); assert.ok(!wrathAt(w, d.start - 1).on); assert.equal(wrathAt(w, d.end + 1).n, n + 1);
    }
    assert.equal(seen.size, own.length);
  }
  assert.ok(kinds.length >= 24 && new Set(kinds.map(k => natures[k].form)).size === 11);
});

test('a place is hit in the same way at each visit, and towns are left alone', () => {
  for (const k of kinds) { const {w, d, t} = find(k); assert.deepEqual(wrathsNear(w, wrathDate(w, +d.n || wrathAt(w, d.start + 1).n), d.site, t)[0].site, wrathsNear(w, wrathAt(w, d.start + 1), d.site, t)[0].site, k); }
  assert.ok(tuning.townM > 100);
});

test('a column drags towards its eye, wounds in it, and lets go of whoever crosses its road', () => {
  const f = find('tornade'), time = f.d.start + 40, eye = eyeOf(f.d, time, f.r), core = tuning.forms.vortex.coreM * f.d.nature.wide;
  assert.ok(toll(f, eye, time).blow.damage > 0);
  const near = toll(f, travel(eye, 1, core * 1.6, f.r), time); assert.ok(!near.blow && near.push.mps > .5 && near.slow < 1);
  const far = toll(f, travel(eye, eye.heading + Math.PI / 2, tuning.forms.vortex.graspM * f.d.nature.wide + 2, f.r), time); assert.ok(!far.push && !far.blow);
  assert.ok(rangeTo(eye, eyeOf(f.d, time + 20, f.r), f.r).distance > 20, 'it walks');
});

test('a front passes once: ahead of it is safe, under it hurts, a height or a leap spares', () => {
  for (const k of ['tsunami', 'boue', 'avalanche', 'nuee', 'dune', 'floraison']) {
    const f = find(k), mid = (f.d.start + f.d.end) / 2, on = travel(f.d.site, f.d.bearing, crestOf(f.d, mid) - 3, f.r), ahead = travel(f.d.site, f.d.bearing, crestOf(f.d, mid) + 20, f.r);
    assert.ok(!toll(f, ahead, mid).blow, k); const under = tollAt(f.d, on, f.t.sample(on), mid, f.t, still), above = tollAt(f.d, on, f.t.sample(on), mid, f.t, {...still, high: f.d.nature.high + 1});
    assert.ok(surgeHigh(f.d, mid, 3, 0) > 1); assert.ok(!above.blow, k + ' above');
    if (under.depth) { assert.ok(under.push.bearing === f.d.bearing && under.slow < 1); assert.equal(!!under.blow.damage, f.d.nature.harm > 0, k); }
  }
  const f = find('tsunami'), mid = (f.d.start + f.d.end) / 2; let wet = 0;
  for (let i = -6; i < 7; i++) { const p = travel(travel(f.d.site, f.d.bearing, crestOf(f.d, mid) - 4, f.r), f.d.bearing + Math.PI / 2, i * 12, f.r); if (toll(f, p, mid).blow) wet++; }
  assert.ok(wet >= 6, 'it covers its ground: ' + wet);
});

test('water rises and falls back; only deep water, or acid, wounds', () => {
  const f = find('crue'), {riseS} = tuning.forms.flood, top = floodLevel(f.d, f.d.start + riseS + 5);
  assert.ok(floodLevel(f.d, f.d.start) < f.d.floor && top > f.d.floor + 1 && floodLevel(f.d, f.d.end) < f.d.floor);
  const at = (d, depth, time = d.d.start + riseS + 5) => tollAt(d.d, d.d.site, floodLevel(d.d, time) - depth, time, d.t, still);
  assert.ok(!at(f, .6).blow && at(f, .6).slow < 1); assert.ok(at(f, tuning.forms.flood.drownM + .2).blow); assert.ok(!at(f, -.5).depth);
  assert.ok(at(find('acide'), .4).blow, 'acid bites from the first step');
});

test('the ground shakes by shocks: running falls, walking holds, an open crack is an end', () => {
  const f = find('seisme'), {shocks} = tuning.forms.quake, time = f.d.start + shocks[1] + 1, beside = travel(f.d.site, 2, 60, f.r);
  assert.ok(shakeOf(f.d, time, 20) > .6 && shakeOf(f.d, f.d.start + shocks[1] - 2, 20) < .1);
  const clear = [0, 1, 2, 3, 4, 5].map(a => travel(f.d.site, a, 45, f.r)).find(p => f.d.cracks.every(c => c.at.every(q => rangeTo(p, q, f.r).distance > 4)));
  assert.equal(toll(f, clear, time, {...still, motion: 6}).blow.id, 'stumble'); assert.ok(!toll(f, clear, time, {...still, motion: 2}).blow);
  const c = f.d.cracks[0], p = c.at[2]; assert.ok(toll(f, p, c.time - .5).blow?.id !== 'crack'); assert.equal(toll(f, p, c.time + 1).blow.id, 'crack'); assert.ok(!toll(f, p, c.time + 1, {...still, high: 1}).blow); void beside;
});

test('a mountain is born: lava runs downhill, its bombs are announced and are dodged by leaving the ring', () => {
  const f = find('eruption'), {d, t} = f;
  assert.equal(toll(f, d.site, d.start + 40).blow.id, 'lava'); assert.ok(lavaAt(d, d.start + 10) === 0 && lavaAt(d, d.start + 60) > 60);
  assert.ok(t.sample(d.lava.at(-1)) <= t.sample(d.lava[0]) + .5, 'downhill');
  const far = d.lava[8]; assert.ok(toll(f, far, d.start + 90).blow); assert.ok(!toll(f, far, d.start + 90, {...still, high: 1}).blow);
  const s = strikesOf(d); assert.equal(s.length, tuning.forms.vent.bombs); assert.ok(s.every(b => b.time > d.start && b.time < d.end && b.reach < 14));
});

test('jets have a rhythm that shows before it burns, lightning marks its place, crystals are worth taking', () => {
  for (const k of ['geysers', 'cryovolcan']) {
    const f = find(k), j = f.d.jets[0]; let warned = false, burst = 0, rest = 0;
    for (let t = f.d.start + 12; t < f.d.start + 12 + j.cycle; t += .1) { const v = jetOf(j, f.d, t); if (v < 0 && !burst) warned = true; if (v > .15) { burst++; if (burst === 1) assert.ok(warned || rest === 0); assert.ok(toll(f, j, t).blow); } else { rest++; assert.ok(!toll(f, j, t).blow); } }
    assert.ok(burst > 15 && rest > burst, k);
  }
  const b = find('foudre'); assert.ok(b.d.bombs.length > 25); assert.ok(strikesOf(b.d).every(s => s.harm > 0));
  const c = find('cristaux'); assert.ok(c.d.spikes.some(s => gemsOf(s) > 0) && c.d.spikes.every(s => gemsOf(s) <= tuning.crystal.most));
});

test('a roof stops what falls: rain wounds only bare heads, and only under the cloud', () => {
  for (const k of ['pluieacide', 'diamants']) {
    const f = find(k), time = f.d.start + 60; assert.ok(toll(f, f.d.site, time).blow, k); assert.ok(!toll(f, f.d.site, time, {...still, cover: 0}).blow, k);
    assert.ok(!toll(f, travel(f.d.site, 1, tuning.forms.rain.ringM + 5, f.r), time).blow);
  }
});

test('animals leave before the instruments speak, along a way that takes them out', () => {
  for (const k of kinds) {
    const f = find(k), {d, t, r} = f, form = d.nature.form, before = d.start - 5;
    const p = form === 'surge' ? travel(d.site, d.bearing, crestOf(d, d.start) + 60, r)  : travel(form === 'vortex' ? eyeOf(d, d.start, r) : d.site, 1, 14, r), v = dreadOf(d, p, form === 'flood' ? d.floor : t.sample(p), .5, before, t);
    if (['ebb', 'pulse', 'rain'].includes(form)) { assert.equal(v, null, k); continue; }
    assert.ok(v && !v.dead, k); assert.equal(dreadOf(d, p, t.sample(p), .5, d.start - tuning.omenS - 5, t), null);
    if (form !== 'surge' && form !== 'quake') { const from = form === 'vortex' ? eyeOf(d, d.start, r) : d.site; assert.ok(rangeTo(travel(p, v.bearing, 20, r), from, r).distance > rangeTo(p, from, r).distance, k); }
  }
});

test('the session warns, wounds with a rhythm, spares a dodge, and writes what was lived through', () => {
  const f = find('eruption'), s = new ExoWrathSession(store()), p = f.d.lava[4], log = logAt(f.w, p, f.d.start - 40);
  run(s, log, 1); assert.match(words(s).join(), /bêtes s’agitent · Éruption/); assert.equal(s.readout(log).now.on, false); assert.ok(s.readout(log).now.soon); assert.equal(s.takeHarm().length, 0);
  log.interstellar.time = f.d.start + 60; run(s, log, 3); const harm = s.takeHarm().filter(h => h.id === 'lava');
  assert.ok(harm.length >= 3 && harm.length <= 7, String(harm.length)); assert.ok(s.readout(log).now.on);
  run(s, log, 3, {...calm, safe: true}); assert.ok(!s.takeHarm().length);
  log.interstellar.time = f.d.end - 1; run(s, log, 4, {...calm, safe: true}); assert.equal(s.register.lived.length, 1); assert.ok(s.takeDirty()); assert.match(words(s).join(), /Catastrophe traversée/);
  run(s, log, 3); assert.equal(s.register.lived.length, 1);
});

test('a tide makes the world light, a pulse blinds the instruments, and both pass', () => {
  const a = find('apesanteur'), s = new ExoWrathSession(store()), log = logAt(a.w, a.d.site, a.d.start + 20);
  run(s, log, 1); assert.equal(s.gravity, tuning.forms.ebb.gravity); assert.equal(s.takeHarm().length, 0); log.interstellar.time = a.d.end + 1; run(s, log, 1); assert.equal(s.gravity, 1);
  const m = find('magnetar'), q = new ExoWrathSession(store()), l = logAt(m.w, m.d.site, m.d.start + .5); let drain = 0, on = 0, off = 0;
  run(q, l, tuning.forms.pulse.cycleS, calm, () => { drain += q.drain; if (q.jam > .3) on++; else off++; }); assert.ok(on > 40 && off > on && drain > 5, [on, off, drain].join()); assert.ok(pulseOf(m.d, m.d.start + tuning.forms.pulse.burstS + 1) === 0);
  assert.deepEqual(q.controls({forward: 1, right: 0, sprint: true}), {forward: 1, right: 0, sprint: true});
});

test('a living crystal is cut once, when the bag has room, and stays cut', () => {
  const f = find('cristaux'), k = f.d.spikes.find(s => gemsOf(s) > 1), m = store(), s = new ExoWrathSession(m), log = logAt(f.w, k, k.time + 5);
  run(s, log, .2, {...calm, safe: true}); assert.ok(s.readout(log).crystal.amount > 0); assert.equal(s.take(log, () => 0).good, false); assert.equal(s.register.cut.length, 0);
  assert.match(s.take(log, n => n).text, /Cristal \+/); assert.equal(s.register.cut.length, 1); assert.ok(s.persist());
  const again = new ExoWrathSession(m); assert.deepEqual(again.register.cut, s.register.cut);
});

test('the register is strict, bounded, and never written over when it cannot be read', () => {
  assert.deepEqual(readWrathRegister(null), newWrathRegister());
  for (const bad of ['', '{', '[]', '{"version":2,"lived":[],"cut":[]}', '{"version":1,"lived":[1],"cut":[]}', '{"version":1,"lived":[],"cut":[],"more":1}', '{"version":1,"lived":["a","a"],"cut":[]}']) assert.equal(readWrathRegister(bad), null, bad);
  let r = newWrathRegister(); const f = find('cristaux'); for (const s of f.d.spikes) r = recall(r, 'cut', s.id); assert.ok(r.cut.length <= tuning.register.cut); assert.deepEqual(readWrathRegister(JSON.stringify(r)), r);
  const m = store({[WRATH_KEY]: '{"version":9}'}), s = new ExoWrathSession(m); assert.ok(s.locked && s.warning); assert.equal(s.persist(), false); assert.equal(m.getItem(WRATH_KEY), '{"version":9}');
  const silent = store(); assert.ok(new ExoWrathSession(silent).persist()); assert.equal(silent.getItem(WRATH_KEY), null, 'nothing lived, nothing written');
});
