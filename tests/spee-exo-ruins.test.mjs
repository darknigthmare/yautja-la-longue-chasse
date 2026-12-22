import assert from 'node:assert/strict';
import test from 'node:test';
import {api, copy, idle, jd, land, scene, world} from './spee-exo-fixture.mjs';

const {ExoRuinSession, RUIN_KEY, STELAE, makeTerrain, ruinsNear, ruinPlan, ruinPoint, ruinLocal, ruinBlocks, stelaAt} = api;
const body = api.exoHuntBody(world), terrain = makeTerrain(body), radius = body.radius;
const near = (p, reach = 4000) => ruinsNear(world, p, reach, terrain).map(r => r.site);
const origin = {lat: 12, lon: 34};
const kinds = ['circle', 'sanctuary', 'gate'].map(kind => near(origin, 9000).find(s => s.kind === kind));
function memory(raw = null) {
  const data = new Map(raw === null ? [] : [[RUIN_KEY, raw]]);
  return {data, writes: 0, getItem: k => data.get(k) ?? null, setItem(k, v) { this.writes++; data.set(k, v); }};
}
const stones = site => ruinPlan(site).filter(p => p.part === 'stela');
/** Stand one metre and a half in front of a stela. */
function before(site, i, gap = 1.5) {
  const s = stones(site)[i], k = 1 + gap / Math.hypot(s.x, s.z);
  return ruinPoint(site, s.x * k, s.z * k, radius);
}
function visit(site, i, gap) { const {log} = scene(); Object.assign(log.exo, before(site, i, gap)); return log; }

test('sites belong to the world: same place from anywhere, poles and seams included, never on Earth', () => {
  for (const p of [origin, {lat: 89.99, lon: 10}, {lat: -89.99, lon: -170}, {lat: 3, lon: 179.999}, {lat: 0, lon: 0}]) {
    const list = near(p, 6000);
    assert.ok(list.length > 3, 'sites autour de ' + p.lat);
    for (const s of list.slice(0, 6)) {
      const again = near(api.travel(p, 1.1, 900, radius), 7000).find(o => api.sameRuin(o, s));
      assert.deepEqual(again, s);
    }
    assert.equal(new Set(list.map(s => [s.x, s.y, s.z].join())).size, list.length);
  }
  assert.deepEqual(ruinsNear({system: 'sol', body: 'earth'}, origin, 9000, terrain), []);
});

test('the ground of a site is never too steep, and a drill hole does not move it', () => {
  const s = kinds[0], hole = {lat: s.lat, lon: s.lon, depth: 6, ...world};
  const cut = makeTerrain(body, [hole]);
  assert.ok(terrain.sample(s) - cut.sample(s) > 5);
  assert.deepEqual(ruinsNear(world, s, 5, cut)[0].site, s);
  const h = Array.from({length: 12}, (_, i) => terrain.sample(api.travel(s, i * Math.PI / 6, i % 2 ? 15 : 7, radius)));
  assert.ok(Math.max(...h) - Math.min(...h) <= 5.5);
});

test('three plans, four stelae each, room to walk between the stones', () => {
  for (const site of kinds) {
    assert.ok(site);
    const plan = ruinPlan(site);
    assert.equal(plan.filter(p => p.part === 'stela').length, STELAE);
    for (const a of plan) {
      assert.ok(Math.hypot(a.x, a.z) + a.r <= 15 + .01, a.part);
      for (const b of plan) if (a !== b && a.part !== 'rubble') {
        const gap = Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;
        assert.ok(gap > 1, site.kind + ' : ' + a.part + ' / ' + b.part + ' ' + gap.toFixed(2));
      }
    }
    for (let i = 0; i < STELAE; i++) for (const gap of [1.5, -1.5]) assert.equal(stelaAt(site, before(site, i, gap), radius), i);
    const round = ruinLocal(site, ruinPoint(site, 5, -9, radius), radius);
    assert.ok(Math.hypot(round.x - 5, round.z + 9) < .01);
  }
});

test('a stone stops a walker on the real path, and never traps someone inside', () => {
  const site = kinds[1], {log} = land(), e = log.exo;
  const start = ruinPoint(site, 0, 13, radius);
  Object.assign(e, start, {floor: terrain.sample(start), heading: api.wrap(site.heading)});
  e.ship = {...ruinPoint(site, 0, 60, radius), heading: 0};
  // Straight towards the pyramid, past the southern stela by a step to the side.
  Object.assign(e, ruinPoint(site, 3, 12.6, radius)); e.floor = terrain.sample(e);
  for (let i = 0; i < 60 * 8; i++) api.stepExo(log, {...idle, forward: 1}, 1 / 60);
  const at = ruinLocal(site, e, radius), d = Math.hypot(at.x, at.z);
  assert.ok(d > 6.1 && d < 8, 'arrêt à ' + d.toFixed(2));
  const inside = ruinPoint(site, 0, .5, radius);
  assert.equal(ruinBlocks(site, inside, ruinPoint(site, 0, 1, radius), radius), false);
  assert.equal(ruinBlocks(site, inside, ruinPoint(site, 0, .1, radius), radius), true);
});

test('no drill, no gallery and no landing gear on a site', () => {
  const {log} = land(), e = log.exo, w = {system: log.interstellar.systemId, body: e.body};
  const t = makeTerrain(api.exoHuntBody(w)), r = t.radius, site = ruinsNear(w, e, 6000, t)[0].site;
  const at = ruinPoint(site, 3, 13, r), f = log.interstellar;
  Object.assign(e, at, {floor: t.sample(at)});
  e.ship = {...ruinPoint(site, 0, 60, r), heading: 0};
  for (const action of ['dig', 'bore']) { assert.equal(api.exoCommand(log, action), false); assert.match(f.warning, /Vestiges/); }
  assert.deepEqual([log.exoDigs, log.exoGalleries], [undefined, undefined]);
  Object.assign(e, {phase: 'flight', onFoot: false, ship: null, altitude: 10});
  assert.equal(api.exoCommand(log, 'interact'), false);
  assert.match(f.warning, /Vestiges/);
  const away = ruinPoint(site, 0, 40, r);
  Object.assign(e, away, {floor: t.sample(away)});
  assert.ok(api.exoCommand(log, 'interact'));
  assert.ok(api.validSpace(log));
});

test('reading: once per stela, order free, the text follows the hunter and closes on leaving', () => {
  const s = new ExoRuinSession(memory()), site = kinds[0];
  let log = visit(site, 2);
  assert.deepEqual(s.readout(log).stela, {read: false});
  assert.equal(s.read(log, jd), 'new');
  let {text} = s.readout(log);
  assert.deepEqual([text.index, text.read, text.completed, text.learned], [2, 1, false, 6]);
  assert.ok(text.words.some(w => !w.known));
  assert.equal(s.scene(log).reading.stela, 2);
  assert.equal(s.readout(log).here, true);
  assert.equal(s.read(log, jd), 'closed');
  assert.equal(s.read(log, jd), 'open');
  assert.equal(s.register.visits[0].read.length, 1);
  log = visit(site, 2, 7);
  assert.equal(s.scene(log).reading, undefined);
  assert.equal(s.readout(log).text, null);
  assert.equal(s.read(log, jd), null);
  for (const i of [0, 3, 1]) { log = visit(site, i); assert.equal(s.read(log, jd), 'new'); text = s.readout(log).text; s.close(); }
  assert.deepEqual([text.completed, text.read, text.learned], [true, 4, 12]);
  assert.deepEqual(s.register.visits[0].read, [2, 0, 3, 1]);
});

test('the mask feels close stones; a finished site points to a far one', () => {
  const s = new ExoRuinSession(memory());
  let far;
  for (let i = 0; !far && i < 400; i++) {
    const p = api.travel(origin, i, 137 * i, radius), [first] = ruinsNear(world, p, 9000, terrain);
    if (first?.distance > 1000 && first.distance < 2500) far = {p, first};
  }
  const {log} = scene();
  Object.assign(log.exo, {lat: far.p.lat, lon: far.p.lon});
  assert.equal(s.readout(log).next, null);
  log.exo.altitude = 900;
  assert.ok(Math.abs(s.readout(log).next.distance - far.first.distance) < 1e-6);
  log.exo.altitude = 0;
  for (let i = 0; i < STELAE; i++) { s.read(visit(kinds[0], i), jd); s.close(); }
  const {next} = s.readout(log);
  assert.ok(next && !api.sameRuin(far.first.site, kinds[0]) && Math.abs(next.distance - far.first.distance) < 1e-6);
});

test('signs: a word is learned once and for all, everything is readable in the end', () => {
  const line = 'La bête aux hautes cornes ne dort que debout.';
  let before = 0;
  for (let n = 0; n <= api.SIGNS; n++) {
    const words = api.decipher(line, n), known = words.filter(w => w.known).length;
    assert.ok(known >= before); before = known;
    assert.equal(words.map(w => w.text).join(' '), line);
  }
  assert.equal(before, line.split(' ').length);
  const shapes = new Set();
  for (let i = 0; i < api.SIGNS; i++) {
    const strokes = api.signStrokes(i);
    assert.equal(strokes.length, 4);
    shapes.add(JSON.stringify(strokes));
  }
  assert.equal(shapes.size, api.SIGNS);
});

test('register: strict, silent before the first reading, never written over an unknown one', () => {
  const store = memory(), s = new ExoRuinSession(store);
  assert.ok(s.persist() && store.writes === 0);
  s.read(visit(kinds[2], 1), jd);
  assert.ok(s.persist() && store.writes === 1 && s.persist() && store.writes === 1);
  const again = new ExoRuinSession(store);
  assert.deepEqual(again.register, s.register);
  const good = s.register;
  for (const edit of [r => { r.version = 2; }, r => { r.visits[0].read = [1, 1]; }, r => { r.visits[0].read = []; }, r => { r.visits[0].read = [4]; },
    r => { r.visits[0].x += .5; }, r => { r.visits.push(copy(r.visits[0])); }, r => { r.visits[0].body = 'earth'; }, r => { r.visits[0].extra = 1; }, r => { r.visits[0].jd = null; }]) {
    const bad = copy(good); edit(bad);
    assert.equal(api.validRuinRegister(bad), false, edit.toString());
    const raw = JSON.stringify(bad), locked = memory(raw), other = new ExoRuinSession(locked);
    assert.match(other.warning, /illisibles/);
    other.read(visit(kinds[0], 0), jd);
    assert.equal(other.persist(), false);
    assert.equal(locked.data.get(RUIN_KEY), raw);
  }
  // Another tab moved on to a newer format in the meantime.
  store.data.set(RUIN_KEY, '{"version":9}');
  assert.equal(s.persist(), false);
  assert.equal(store.data.get(RUIN_KEY), '{"version":9}');
});
