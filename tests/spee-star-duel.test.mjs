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
  exposed, lead, newDuelRegister, readDuelRegister, startDuel, stepDuel, DUEL_KEY, StarDuelSession, foeShip, holds, wonLaunchers,
} = api;
const idle = {forward: 0, right: 0, lift: 0, pitch: 0, yaw: 0, roll: 0, sprint: true, duel: true}, dt = 1 / 60, jd = 2451000.5;
const memory = (raw = null) => ({raw, writes: 0, getItem() { return this.raw; }, setItem(k, t) { assert.equal(k, DUEL_KEY); this.writes++; this.raw = t; }});

/** Real arrival near a real roost of the catalogue. */
function arrive(rank, skiff = true, ship) {
  for (const s of STAR_SYSTEMS) for (const foe of banishedIn(s.id)) {
    if (rank !== undefined && foe.rank !== rank || ship && foeShip(foe) !== ship) continue;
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
  assert.equal(stepDuel(startDuel(f, foe), f, {fire: false, flee: true}, dt)[0].type, 'fled', 'même face à un monde');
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

const owners = ship => STAR_SYSTEMS.flatMap(s => banishedIn(s.id)).filter(f => foeShip(f) === ship);

test('each banished hunter keeps one ship, and all six scouts of the films are flown somewhere', () => {
  assert.deepEqual(duelTuning.ships.filter(s => !owners(s).length), []);
  for (const f of owners('argent')) assert.equal(foeShip({...f}), 'argent');
});

test('only the armed ship sends a harpoon and a net, always after its own warning', () => {
  const see = ship => {
    const {f, foe} = arrive(undefined, true, ship), d = startDuel(f, foe), sent = new Set(), told = new Set();
    f.velocity = V();
    for (let i = 0; i < 70 * 60; i++) {
      d.pilot.hull = 100; api.stepStarflight(f, idle, dt);
      for (const c of stepDuel(d, f, {fire: false}, dt)) {
        if (c.type === 'tell') told.add(d.sends);
        if (c.type === 'shot') { assert.ok(told.has(c.kind)); sent.add(c.kind); }
      }
    }
    return [...sent].sort();
  };
  assert.deepEqual(see('harponneur'), ['harpoon', 'net', 'plasma']);
  assert.deepEqual(see('conque'), ['plasma']);
});

test('harpoon and net stay shut until the armed ship is beaten; the save keeps its shape', () => {
  const {f, foe} = arrive(0), plain = startDuel(f, foe);
  assert.deepEqual(stepDuel(plain, f, {fire: false, harpoon: true, net: true}, dt).filter(c => c.type === 'shot'), []);
  const prize = owners('harponneur')[0], store = memory(JSON.stringify({version: 1, wins: [{system: prize.system, body: prize.body, jd}]}));
  const s = new StarDuelSession(store);
  assert.ok(wonLaunchers(s.register)); assert.equal(wonLaunchers(newDuelRegister()), false);
  const other = arrive(undefined, true, 'conque');
  assert.ok(s.challenge(other.f)); assert.ok(s.duel.armed);
  assert.deepEqual(s.readout(other.f).fight.specials, {harpoon: 0, net: 0});
});

/** One launcher used on a foe held in front, at 300 m. */
function strike(kind, mode) {
  const {f, foe} = arrive(1, true, 'conque'), d = startDuel(f, foe, true), cues = [];
  f.velocity = V();
  Object.assign(d, {mode, until: d.time + .9, revealed: 99, position: add(f.position, f.forward, 300), velocity: f.velocity});
  for (let i = 0; i < 60; i++) { face(f, d.position); cues.push(...stepDuel(d, f, {fire: false, [kind]: true}, dt)); if (holds(d, 'foe', kind)) break; }
  return {d, f, cues};
}
test('the harpoon pierces raised plates, slows and unveils; the net stops an attack; both must recharge', () => {
  const h = strike('harpoon', 'stalk');
  assert.ok(holds(h.d, 'foe', 'harpoon')); assert.equal(duelRank(h.d.foe).hull - h.d.hull, duelTuning.harpoon.damage);
  h.d.mode = 'stalk'; h.d.until = 99; h.d.revealed = 0; assert.ok(exposed(h.d));
  for (let i = 0; i < 120; i++) { api.stepStarflight(h.f, idle, dt); stepDuel(h.d, h.f, {fire: false}, dt); }
  assert.ok(norm(sub(h.d.velocity, h.f.velocity)) < duelRank(h.d.foe).speed * .6);
  assert.equal(h.cues.filter(c => c.type === 'shot').length, 1);
  const n = strike('net', 'tell');
  assert.equal(n.d.mode, 'recover'); assert.ok(n.cues.some(c => c.type === 'broken'));
  assert.ok(n.d.until - n.d.time >= duelTuning.net.hold - .02);
  assert.ok(duelTuning.net.cooldown > duelTuning.net.hold * 2 && duelTuning.harpoon.cooldown > duelTuning.harpoon.hold);
});

test('a netted pilot drifts, a harpooned one is dragged and shoots the cable loose', () => {
  const {f, foe} = arrive(0, true, 'harponneur'), d = startDuel(f, foe);
  Object.assign(d, {mode: 'stalk', until: 99, position: add(f.position, f.forward, 600)});
  d.held.pilot.net = d.time + 1; d.held.drift = V(10);
  f.velocity = V(0, 400); stepDuel(d, f, {fire: false}, dt);
  assert.ok(f.velocity.y < 1 && f.velocity.x > 9);
  d.held.pilot.net = 0; d.held.pilot.harpoon = 99; f.velocity = V();
  for (let i = 0; i < 30; i++) stepDuel(d, f, {fire: false}, dt);
  assert.ok(api.dot(f.velocity, unit(sub(d.position, f.position))) > 30);
  const cues = [];
  for (let i = 0; i < 240 && holds(d, 'pilot', 'harpoon'); i++) { d.revealed = 99; const c = pursue(d, f); api.stepStarflight(f, idle, dt); cues.push(...stepDuel(d, f, c, dt)); }
  assert.ok(cues.some(c => c.type === 'freed'));
  assert.ok(api.validStarFlight(JSON.parse(JSON.stringify(f))));
});

test('the armed ship is beaten by the same patience, at each rank it flies', () => {
  for (const rank of new Set(owners('harponneur').map(f => f.rank))) {
    const {f, foe} = arrive(rank, true, 'harponneur'), d = startDuel(f, foe);
    for (let i = 0; i < 120 * 60 && !d.over; i++) { const c = pursue(d, f); api.stepStarflight(f, idle, dt); stepDuel(d, f, c, dt); }
    assert.equal(d.over, 'won', 'rang ' + rank);
  }
});

test('the two cannons fire in turn', () => {
  const {f, foe} = arrive(0), d = startDuel(f, foe), sides = [];
  for (let i = 0; i < 60; i++) { stepDuel(d, f, {fire: true}, dt); const b = d.bolts.at(-1); if (b && sides.at(-1) !== b.barrel) sides.push(b.barrel); }
  assert.ok(sides.length >= 3, sides.join());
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

test('a line of the ship fades between two duels and gives the call of the banished back', () => {
  const {f} = arrive(0), s = new StarDuelSession(memory());
  s.tell('Propulseur bâbord · Remis en marche', 'good');
  assert.match(s.readout(f).note.text, /Remis en marche/);
  for (let i = 0; i < 240; i++) s.rest(dt);
  assert.equal(s.readout(f).note, null); assert.ok(s.readout(f).foe);
});
