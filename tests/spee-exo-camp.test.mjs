import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
    export * from './exoCamp'; export * from './exoCampSession'; export * from './exoGear'; export * from './exoGearSession'; export * from './exoHuntSession';
    export {exoHuntBody} from './exoBestiary'; export {makeTerrain, rangeTo, travel} from './exoTerrain'; export {ruinsNear} from './exoRuins';
    export {default as campData} from './data/exoCamp.json';
  `}, bundle: true, format: 'esm', platform: 'node', write: false,
});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const {CAMP_KEY, answerFire, barter, campBlocks, campPoint, campSite, campTuning, fireSpan, fireTuning, firesNear, greet, mayAnswer, meeting, newCampRegister,
  newGearRegister, people, raiseCamp, readCampRegister, someone, rangeTo, travel, ExoCampSession, ExoGearSession} = api;

const world = {system: 'system-nivalis', body: 'nivalis-prime'}, jd = 2451000.5;
const {starSystem} = await (async () => {
  const {outputFiles: [o]} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `export {starSystem} from './starCatalog'`}, bundle: true, format: 'esm', platform: 'node', write: false});
  return import('data:text/javascript;base64,' + Buffer.from(o.text).toString('base64'));
})();
if (!api.exoHuntBody(world)) world.body = starSystem(world.system).bodies.find(b => api.exoHuntBody({system: world.system, body: b.id})).id;
const body = api.exoHuntBody(world), terrain = api.makeTerrain(body), {radius} = body;
const bag = (metal, crystal, resin) => ({...newGearRegister(), bag: {metal, crystal, resin}});
const memory = (raw = null) => ({raw, writes: 0, getItem() { return this.raw; }, setItem(k, t) { this.writes++; this.raw = t; }});
/** Fires over a wide area, so that every person can be found. */
function survey(register = newCampRegister(), at = jd, reach = 3200) { return firesNear(register, world, {lat: 12, lon: 30}, reach, at, terrain); }
function session(gear, store = memory()) {
  const g = new ExoGearSession(memory(JSON.stringify(gear)));
  return {g, store, s: new ExoCampSession(g, store)};
}
const logAt = (p, heading = 0, onFoot = true) => ({exo: {body: world.body, lat: p.lat, lon: p.lon, heading, floor: 0, altitude: 0, motion: 0, onFoot, underground: false, ship: {...travel(p, 1, 200, radius), heading: 0}, phase: onFoot ? 'foot' : 'flight'},
  interstellar: {systemId: world.system, anchor: world.body, time: 0}, exoDigs: [], exoGalleries: []});
/** Flat ground away from every stone and fire. */
function flat() {
  for (let i = 0; i < 400; i++) {
    const p = travel({lat: 12, lon: 30}, i * 2.4, 40 + i * 9, radius), at = {lat: p.lat, lon: p.lon, heading: 0};
    if (typeof campSite({world, terrain, at, ship: null, digs: []}) !== 'string' && !firesNear(newCampRegister(), world, at, 60, jd, terrain).length) return at;
  }
  throw Error('Aucun terrain plat');
}
const calm = {hunted: false, veiled: false, whole: false};

test('fires are stable for a few days, on calm ground away from the stones, one place per person', () => {
  const list = survey();
  assert.ok(list.length >= 3, String(list.length));
  assert.deepEqual(survey().map(n => n.fire), list.map(n => n.fire));
  assert.equal(new Set(list.map(n => n.fire.who)).size, list.length);
  for (const {fire} of list) assert.equal(api.ruinsNear(world, fire, fireTuning.quietM, terrain).length, 0);
  assert.notDeepEqual(survey(undefined, jd + fireTuning.days).map(n => n.fire.id), list.map(n => n.fire.id));
});

test('someone met at one fire is not at another during the same days', () => {
  const [{fire}] = survey(), r = answerFire(newCampRegister(), fire, 0, jd);
  assert.equal(survey(r).filter(n => n.fire.who === fire.who && n.fire.id !== fire.id).length, 0);
  assert.ok(survey(r).some(n => n.fire.id === fire.id));
});

test('every person has a motive, two different answers and a memory of each', () => {
  assert.equal(people.length, 5);
  for (const who of people) {
    const s = someone(who);
    assert.ok(s.words.length > 60 && s.role);
    assert.equal(s.choices.length, 2);
    assert.equal(new Set(s.choices.flatMap(c => [c.reply, c.again])).size, 4);
    // Helping costs or gives something, never honour.
    for (const c of s.choices) for (const k of Object.keys(c)) assert.ok(['label', 'cost', 'gain', 'heal', 'kits', 'reply', 'again'].includes(k), k);
  }
});

test('an answer is final; a trade comes back with the next stay', () => {
  const fires = survey(undefined, jd, 9000), plain = fires.find(n => !someone(n.fire.who).trade).fire, smith = fires.find(n => someone(n.fire.who).trade).fire;
  let r = answerFire(newCampRegister(), plain, 1, jd);
  assert.equal(answerFire(r, plain, 0, jd + 1), r);
  const later = {...plain, id: plain.id.replace(/-?\d+$/, '7'), span: plain.span + 1};
  r = greet(r, later, jd + 3);
  assert.equal(meeting(r, plain.who).choice, 1); assert.equal(meeting(r, plain.who).fire, later.id);
  const t = answerFire(newCampRegister(), smith, 0, jd);
  assert.equal(mayAnswer(t, smith), false);
  assert.equal(mayAnswer(t, {...smith, span: fireSpan(jd) + 1}), true);
});

test('an exchange is paid in full or does not happen', () => {
  assert.equal(barter(bag(1, 0, 0), {metal: 2}), 'poor');
  assert.equal(barter(bag(24, 0, 0), {}, {crystal: 1}), 'full');
  assert.deepEqual(barter(bag(24, 0, 0), {metal: 4}, {crystal: 3}).bag, {metal: 20, crystal: 3, resin: 0});
});

test('a camp needs materials, firm ground, distance from the ship and no beast behind', () => {
  const at = flat();
  const poor = session(bag(0, 0, 0));
  assert.equal(poor.s.pitch(logAt(at), jd, false).done, false);
  const {s, g} = session(bag(5, 0, 5));
  assert.equal(s.pitch(logAt(at), jd, true).done, false);
  const close = logAt(at); close.exo.ship = {...at};
  assert.match(s.pitch(close, jd, false).text, /navette/);
  const dug = logAt(at); dug.exoDigs = [{...at, ...world, depth: 2}];
  assert.match(s.pitch(dug, jd, false).text, /creusé/);
  assert.deepEqual(g.register.bag, {metal: 5, crystal: 0, resin: 5}, 'a refusal costs nothing');
  assert.equal(s.pitch(logAt(at), jd, false).done, true);
  assert.deepEqual(g.register.bag, {metal: 3, crystal: 0, resin: 2});
  assert.ok(s.scene(logAt(at), jd).camp && s.readout(logAt(at), jd).fold);
});

test('a night by the fire costs resin, restores the hunter, and the camp folds back into the bag', () => {
  const at = flat(), {s, g} = session(bag(2, 0, 5)), log = logAt(at);
  s.pitch(log, jd, false);
  assert.equal(s.tend(log, jd, {...calm, whole: true}).done, false);
  assert.equal(s.tend(log, jd, {...calm, hunted: true}).done, false);
  assert.equal(g.register.bag.resin, 2);
  assert.deepEqual(s.tend(log, jd, calm).rest, {kits: campTuning.kits});
  assert.equal(g.register.bag.resin, 1);
  assert.equal(s.pitch(log, jd, false).done, true);
  assert.equal(s.register.camp, null); assert.equal(g.register.bag.metal, 2);
});

test('a talk needs a lowered veil, takes one answer, then remembers it', () => {
  const {fire} = survey().find(n => n.fire.who !== 'ysra'), who = someone(fire.who), p = travel(fire, 1, 2.6, radius);
  const {s, g, store} = session(bag(6, 6, 6)), log = logAt(p);
  assert.match(s.tend(log, jd, {...calm, veiled: true}).text, /voile/);
  assert.equal(s.tend(log, jd, calm).done, true); assert.equal(s.talking, true);
  assert.equal(s.readout(log, jd).talk.words, who.words);
  s.move(-1); assert.equal(s.readout(log, jd).talk.pick, 1); s.move(1);
  const before = {...g.register.bag}, turn = s.tend(log, jd, calm), c = who.choices[0];
  assert.equal(!!turn.rest, !!c.heal);
  for (const m of Object.keys(before)) assert.equal(g.register.bag[m], before[m] - (c.cost?.[m] ?? 0) + (c.gain?.[m] ?? 0));
  assert.equal(s.readout(log, jd).talk.words, c.reply);
  s.tend(log, jd, calm); assert.equal(s.talking, false);
  assert.equal(s.persist(), true);
  const back = new ExoCampSession(g, store);
  back.tend(log, jd, calm); assert.equal(back.readout(log, jd).talk.words, c.again);
  // Walking away ends the talk.
  back.scene(logAt(travel(fire, 1, 20, radius)), jd); assert.equal(back.talking, false);
});

test('an answer that cannot be paid leaves the question open', () => {
  const smith = [0, 1, 2, 3, 4, 5].map(i => survey(undefined, jd + 3 * i, 9000).find(n => n.fire.who === 'ysra')).findIndex(Boolean);
  const day = jd + 3 * smith, {fire} = survey(undefined, day, 9000).find(n => n.fire.who === 'ysra');
  const {s} = session(bag(0, 0, 0)), log = logAt(travel(fire, 1, 2.6, radius));
  s.tend(log, day, calm);
  assert.equal(s.tend(log, day, calm).done, false);
  assert.equal(s.register.met.length, 0); assert.equal(s.readout(log, day).talk.answered, false);
});

test('fire, shelter and host stop a walker who can always step back', () => {
  const site = {lat: 12, lon: 30, heading: .7}, p = (x, z) => campPoint(site, x, z, radius);
  assert.equal(campBlocks(site, false, p(0, 2), p(0, .5), radius), true);
  assert.equal(campBlocks(site, false, p(0, .5), p(0, .8), radius), false);
  assert.equal(campBlocks(site, false, p(0, -.9), p(0, -1.8), radius), true);
  assert.equal(campBlocks(site, true, p(-1.7, 1.2), p(-1.7, .3), radius), true);
  assert.equal(campBlocks(site, false, p(-1.7, 1.2), p(-1.7, .3), radius), false);
});

test('damaged or newer notebooks are kept as they are', () => {
  const good = raiseCamp(newCampRegister(), world, {lat: 1, lon: 2, heading: 0}, jd);
  assert.ok(readCampRegister(JSON.stringify(good)));
  const m = {who: 'drenn', choice: 0, fire: [world.system, world.body, 1, -2, 3].join('/'), jd};
  assert.ok(readCampRegister(JSON.stringify({...good, met: [m]})));
  for (const bad of [{...good, version: 2}, {...good, camp: {...good.camp, lat: 91}}, {...good, met: [m, m]}, {...good, met: [{...m, choice: 2}]}, {...good, met: [{...m, fire: 'x/y/1/2/3'}]}, {...good, met: [null]}, {...good, z: 1}])
    assert.equal(readCampRegister(JSON.stringify(bad)), null, JSON.stringify(bad));
  const store = memory('{"version":2}'), {s} = session(bag(9, 0, 9), store);
  assert.ok(s.locked && s.warning); assert.equal(s.persist(), false); assert.equal(store.raw, '{"version":2}');
  const untouched = memory(), fresh = session(bag(0, 0, 0), untouched).s;
  assert.equal(fresh.persist(), true); assert.equal(untouched.writes, 0); assert.ok(CAMP_KEY && rangeTo);
});

test('forged tools reach the rules of the hunt in the real loop', async () => {
  const {readFile} = await import('node:fs/promises');
  const loop = await readFile(new URL('../app/game/spee/Expedition.ts', import.meta.url), 'utf8');
  assert.match(loop, /this\.hunting\.gear=this\.gear\.effects;[\s\S]{0,900}this\.hunting\.step\(/);
});
