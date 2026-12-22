import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
    export * from './starDuel'; export * from './starDuelSession'; export * from './starflight';
    export * from './starCatalog'; export {newVoyage} from './voyage'; export {START_JD} from './physics';
    export {newGearRegister, stow, carried, BAG} from './exoGear';
  `}, bundle: true, format: 'esm', platform: 'node', write: false,
});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const {
  STAR_SYSTEMS, starSystem, START_JD, V, add, cross, norm, sub, unit, banishedAt, banishedIn, beaten, canChallenge, duelRank, duelTuning,
  exposed, lead, newDuelRegister, readDuelRegister, startDuel, stepDuel, DUEL_KEY, StarDuelSession,
} = api;
const idle = {forward: 0, right: 0, lift: 0, pitch: 0, yaw: 0, roll: 0, sprint: true}, dt = 1 / 60, jd = 2451000.5;
const memory = (raw = null) => ({raw, writes: 0, getItem() { return this.raw; }, setItem(k, t) { assert.equal(k, DUEL_KEY); this.writes++; this.raw = t; }});

/** Real arrival near a real roost of the catalogue. */
function arrive(rank, skiff = true) {
  for (const s of STAR_SYSTEMS) for (const foe of banishedIn(s.id)) {
    if (rank !== undefined && foe.rank !== rank) continue;
    const v = api.newVoyage({lat: 43.72, lon: 7.42, heading: 1.55, altitude: 408000, east: 28, north: 0, up: 0, pitch: .1}, START_JD, skiff);
    v.charge = 100;
    const f = api.newStarflight(v, s.id);
    api.stepStarflight(f, idle, 8);
    if (f.anchor !== foe.body) {
      f.charge = 100;
      if (!api.starTarget(f, foe.body) || !api.starCommand(f, 'jump')) continue;
      api.stepStarflight(f, idle, 12);
    }
    if (f.anchor === foe.body && canChallenge(f)) return {f, foe};
  }
  throw Error('Aucun repaire');
}
const face = (f, at) => { const n = unit(sub(at, f.position)), r = unit(cross(Math.abs(n.y) > .9 ? V(1) : V(0, 1), n)); f.forward = n; f.up = cross(n, r); };
/** `play` decides each step: {fire, sweep, ...controls}. */
function fight(rank, play, seconds = 120, skiff = true) {
  const {f, foe} = arrive(rank, skiff), d = startDuel(f, foe), cues = [];
  for (let i = 0; i < seconds * 60 && !d.over; i++) {
    const c = play(d, f) ?? {};
    api.stepStarflight(f, {...idle, ...c}, dt);
    cues.push(...stepDuel(d, f, {fire: !!c.fire, sweep: c.sweep}, dt));
  }
  return {d, f, cues};
}
const pursue = (d, f) => {
  if (exposed(d)) face(f, add(f.position, lead(f.position, d.position, sub(d.velocity, f.velocity), duelTuning.gun.speed), 1000));
  return {fire: exposed(d) && !d.pilot.jammed, sweep: d.mode === 'stalk' && !exposed(d)};
};

test('every system hides at least one banished hunter, never at a station, always the same', () => {
  for (const s of STAR_SYSTEMS) {
    const all = banishedIn(s.id);
    assert.ok(all.length, s.id);
    for (const foe of all) {
      assert.notEqual(starSystem(s.id).bodies.find(b => b.id === foe.body).kind, 'station');
      assert.deepEqual(banishedAt(s.id, foe.body), foe);
    }
  }
  assert.equal(banishedAt('earth', 'earth'), null);
  assert.deepEqual([...new Set(STAR_SYSTEMS.flatMap(s => banishedIn(s.id)).map(n => n.rank))].sort(), [0, 1, 2]);
});

test('a challenge needs free flight near the roost', () => {
  const {f, foe} = arrive();
  assert.ok(startDuel(f, foe));
  assert.equal(startDuel({...f, mode: 'boost'}, foe), null);
  assert.equal(startDuel({...f, anchor: 'x'}, foe), null);
  assert.equal(startDuel({...f, leg: {}}, foe), null);
});

test('a pilot who waits is warned before each volley, then drifts alive with the saved flight still valid', () => {
  const {d, f, cues} = fight(0, () => ({}));
  assert.equal(d.over, 'lost');
  const first = cues.findIndex(c => c.type === 'shot'), tell = cues.findIndex(c => c.type === 'tell');
  assert.ok(tell >= 0 && tell < first);
  assert.equal(cues.filter(c => c.type === 'lost').length, 1);
  assert.equal(norm(f.velocity), 0);
  assert.ok(f.charge <= duelTuning.pilot.lossCharge);
  assert.ok(api.validStarFlight(JSON.parse(JSON.stringify(f))));
});

test('a burn aside during the volley avoids most bolts', () => {
  const count = play => { const {cues} = fight(1, play, 40); return cues.filter(c => c.type === 'hurt').length / cues.filter(c => c.type === 'shot').length; };
  const still = count(() => ({})), dodge = count((d, f) => { face(f, d.position); return {right: d.mode === 'volley' ? Math.floor(d.time * 2) % 2 ? 1 : -1 : 0}; });
  assert.ok(still > .7, String(still)); assert.ok(dodge < still * .5, dodge + ' / ' + still);
});

test('aim, sweep and patience beat each rank, and the harder ranks last longer', () => {
  const times = [0, 1, 2].map(rank => {
    const {d, cues} = fight(rank, pursue);
    assert.equal(d.over, 'won', 'rang ' + rank);
    assert.ok(cues.some(c => c.type === 'hit' && c.weak));
    return d.time;
  });
  assert.ok(times[0] < times[2], times.join());
  assert.ok(times[0] > 10 && times[2] < 90, times.join());
});

test('the veil hides from the aim, two hits during the warning break the attack, and heat jams the gun', () => {
  const {cues} = fight(2, pursue);
  assert.ok(cues.some(c => c.type === 'broken'));
  const jam = fight(0, () => ({fire: true}), 12);
  assert.ok(jam.cues.some(c => c.type === 'hot'));
  const {f, foe} = arrive(0), d = startDuel(f, foe);
  Object.assign(d, {mode: 'stalk', until: 99, revealed: 0});
  assert.equal(exposed(d), false);
  stepDuel(d, f, {fire: false, sweep: true}, dt);
  assert.equal(exposed(d), true);
  const next = d.pilot.nextSweep;
  stepDuel(d, f, {fire: false, sweep: true}, dt);
  assert.equal(d.pilot.nextSweep, next, 'the sweep waits for its delay');
});

test('boost breaks the duel without loss; the foe stays out of the planet', () => {
  const {f, foe} = arrive(1), d = startDuel(f, foe), body = starSystem(f.systemId).bodies.find(b => b.id === f.anchor), {charge} = f;
  for (let i = 0; i < 600; i++) { stepDuel(d, f, {fire: false}, dt); assert.ok(body.kind === 'anomaly' || body.kind === 'asteroid-belt' || norm(d.position) >= body.radius + 200); }
  f.mode = 'boost';
  assert.equal(stepDuel(d, f, {fire: true}, dt)[0].type, 'fled');
  assert.equal(d.over, 'fled'); assert.equal(f.charge, charge);
  assert.deepEqual(stepDuel(d, f, {fire: true}, dt), []);
});

test('a carrier is easier to hit but takes less from each bolt', () => {
  const {cues, d} = fight(0, () => ({}), 200, false);
  assert.ok(cues.some(c => c.type === 'hurt'));
  assert.ok(d.time > fight(0, () => ({})).d.time);
});

test('the session keeps a victory once, never honour, and refuses the same duel again', () => {
  const {f, foe} = arrive(0), store = memory(), s = new StarDuelSession(store);
  assert.equal(s.waiting(f).name, foe.name);
  assert.equal(s.persist(), true); assert.equal(store.writes, 0);
  assert.equal(s.challenge(f), true); assert.equal(s.challenge(f), false);
  assert.ok(s.readout(f).fight && !s.readout(f).foe);
  let salvage = 0;
  for (let i = 0; i < 90 * 60 && s.active; i++) {
    const c = pursue(s.duel, f);
    api.stepStarflight(f, idle, dt);
    if (s.step(f, c, dt, jd)) salvage++;
  }
  assert.equal(salvage, 1);
  assert.deepEqual(s.register.wins, [{system: foe.system, body: foe.body, jd}]);
  assert.ok(s.scene(), 'the wreck burns for a while');
  for (let i = 0; i < 6 * 60; i++) assert.equal(s.step(f, {fire: true}, dt, jd), null);
  assert.equal(s.scene(), undefined); assert.equal(s.waiting(f), null);
  assert.equal(s.persist(), true);
  assert.ok(beaten(new StarDuelSession(store).register, foe));
});

test('damaged or newer duel registers are kept as they are', () => {
  const foe = banishedIn(STAR_SYSTEMS[0].id)[0], win = {system: foe.system, body: foe.body, jd};
  assert.ok(readDuelRegister(JSON.stringify({version: 1, wins: [win]})));
  for (const bad of [{version: 2, wins: []}, {version: 1, wins: [win, win]}, {version: 1, wins: [{...win, x: 1}]}, {version: 1, wins: [{...win, body: 'x'}]}, {...newDuelRegister(), y: 1}])
    assert.equal(readDuelRegister(JSON.stringify(bad)), null);
  const store = memory('{"version":2}'), s = new StarDuelSession(store), {f} = arrive();
  assert.ok(s.locked && s.warning && s.challenge(f));
  assert.equal(s.persist(), false); assert.equal(store.raw, '{"version":2}');
});

test('salvage never overfills the bag', () => {
  const r = {...api.newGearRegister(), bag: {metal: api.BAG - 2, crystal: 0, resin: 0}}, all = duelTuning.ranks[2].salvage;
  assert.equal(api.carried(api.stow(r, all).bag), api.BAG);
  assert.equal(api.stow(api.stow(r, all), all).bag.crystal, 0);
  assert.ok(duelRank({rank: 0}).salvage.metal > 0);
});
