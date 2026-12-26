import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
    export * from './starDamage'; export * from './starDamageSession'; export * from './starDuel'; export * from './starflight'; export * from './starCatalog';
    export {cruiseVelocity, driveTuning} from './spaceDrive'; export {newVoyage} from './voyage'; export {START_JD} from './physics'; export {FLAGSHIP_HULL_IDS} from '../systems/flagshipHulls';
  `}, bundle: true, format: 'esm', platform: 'node', write: false,
});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const {shipParts, wholeShip, trimOf, partState, partFacing, struck, strainOf, worst, patchCost, dockWork, readDamageRegister, damageTuning, WHOLE, DAMAGE_KEY,
  StarDamageSession, CLAN_SHIP, FLAGSHIP_HULL_IDS, STAR_SYSTEMS, V, add, norm, cross, banishedIn, startDuel, stepDuel, duelTuning, cruiseVelocity, driveTuning} = api;
const [hull] = FLAGSHIP_HULL_IDS, dt = 1 / 60, empty = {metal: 0, crystal: 0, resin: 0}, rich = {metal: 9, crystal: 9, resin: 9};
const with_ = o => ({...wholeShip(), ...o});
const ship = {position: V(100, 20, 3), forward: V(0, 0, -1), up: V(0, 1, 0)};
const memory = (raw = null) => ({raw, writes: 0, getItem() { return this.raw; }, setItem(k, t) { assert.equal(k, DAMAGE_KEY); this.writes++; this.raw = t; }});
const flight = (more = {}) => ({...ship, velocity: V(), mode: 'coast', leg: null, ...more});
const session = (parts, store = null) => { const s = new StarDamageSession(store); s.ship = hull; s.said = []; s.say = t => s.said.push(t); if (parts) s.register = {version: 1, ships: {[hull]: with_(parts)}}; return s; };
const hurt = (at, harm = 14) => ({type: 'hurt', hull: true, harm, at});

test('a hit lands on the part that faces it, in the frame of the ship', () => {
  const right = cross(ship.forward, ship.up), from = (r, u, f) => add(add(add(ship.position, right, r * 30), ship.up, u * 30), ship.forward, f * 30);
  assert.equal(partFacing(ship, from(-1, 0, -.6)), 'port');
  assert.equal(partFacing(ship, from(1, 0, -.6)), 'starboard');
  assert.equal(partFacing(ship, from(0, -.2, -1)), 'keel');
  assert.equal(partFacing(ship, from(-.6, 0, 1)), 'gunPort');
  assert.equal(partFacing(ship, from(.6, 0, 1)), 'gunStarboard');
  assert.equal(partFacing(ship, from(0, 1, 0)), 'shield');
  assert.equal(partFacing(ship, from(0, .5, 1)), 'eyes');
  assert.ok(shipParts.includes(partFacing(ship, ship.position)));
});

test('blows wear one part, brush its neighbour, and pass inside once it is out', () => {
  let parts = wholeShip();
  const first = struck(parts, 'port', 14);
  assert.equal(first.part, 'port');
  assert.ok(first.parts.port < 100 && Object.values(first.parts).filter(n => n < 100).length === 2);
  assert.equal(parts.port, 100, 'the source is not touched');
  for (let i = 0; i < 40; i++) parts = struck(parts, 'port', 14).parts;
  assert.ok(Object.values(parts).every(n => n === 0));
  assert.doesNotThrow(() => struck(parts, 'port', 14));
});

test('a ruined ship still flies, fires and sees', () => {
  const none = trimOf(Object.fromEntries(shipParts.map(p => [p, 0])));
  assert.ok(none.thrust >= .5 && none.shield > 0 && none.guns.some(Boolean) && Number.isFinite(none.cadence) && none.scan <= 3);
  assert.deepEqual({...trimOf(wholeShip()), guns: [true, true]}, {...WHOLE, guns: [true, true]});
  assert.deepEqual(trimOf(with_({port: 80})), trimOf(wholeShip()), 'a mark costs nothing');
  assert.ok(trimOf(with_({port: 0})).pull < 0 && trimOf(with_({starboard: 0})).pull > 0);
  assert.deepEqual(trimOf(with_({gunPort: 0})).guns, [false, true]);
  assert.equal(trimOf(with_({gunPort: 0})).cadence, 2);
  assert.ok(trimOf(with_({gunPort: 0, gunStarboard: 0})).cadence > 2);
});

test('damaged drives slow the cruise and the boost', () => {
  const go = (thrust, sprint) => { let v = V(); for (let i = 0; i < 900; i++) v = cruiseVelocity(v, V(0, 0, -1), V(0, 1, 0), {forward: 1, right: 0, lift: 0, yaw: 0, pitch: 0, sprint, thrust}, dt); return norm(v); };
  assert.ok(Math.abs(go(undefined, false) - driveTuning.cruise) < 1 && Math.abs(go(undefined, true) - driveTuning.boost) < 1);
  assert.ok(Math.abs(go(.5, true) - driveTuning.boost / 2) < 1 && Math.abs(go(.5, false) - driveTuning.cruise / 2) < 1);
});

test('in a duel only the live cannon fires, and hits on the hull tell their strength', () => {
  const s = STAR_SYSTEMS.find(x => banishedIn(x.id).length), foe = banishedIn(s.id)[0];
  const body = s.bodies.find(b => b.id === foe.body);
  const f = {systemId: s.id, anchor: foe.body, target: foe.body, mode: 'coast', leg: null, skiff: true, charge: 100, warning: '', time: 0, gate: V(0, 0, 1),
    position: V(0, 0, body.radius * 2 + 9000), velocity: V(), forward: V(0, 0, 1), up: V(0, 1, 0)};
  const d = startDuel(f, foe, false, trimOf(with_({gunPort: 0, shield: 0})));
  assert.ok(d && d.pilot.shield < duelTuning.pilot.shield);
  const barrels = new Set(), cues = [];
  for (let i = 0; i < 60 * 40 && !d.over; i++) {
    const had = new Set(d.bolts); cues.push(...stepDuel(d, f, {fire: i < 240}, dt));
    for (const b of d.bolts) if (!had.has(b) && b.from === 'pilot') barrels.add(b.barrel);
  }
  assert.deepEqual([...barrels], [1]);
  const hits = cues.filter(c => c.type === 'hurt');
  assert.ok(hits.some(c => c.hull && c.harm > 0) && hits.every(c => c.hull === c.harm > 0));
});

test('only a stop from a great speed shakes the ship, and a star burns the sensors', () => {
  assert.equal(strainOf(driveTuning.cruise), 0);
  assert.ok(strainOf(driveTuning.boost) > 30 && strainOf(1e12) <= damageTuning.strain.most);
  const s = session(); s.guard(driveTuning.cruise, false); assert.ok(!s.register.ships[hull]);
  s.guard(driveTuning.boost, false); assert.ok(s.parts.keel < 100 && s.parts.eyes === 100);
  s.guard(driveTuning.boost, true); assert.ok(s.parts.eyes < 100);
  assert.equal(s.said.length, 2);
  const rock = add(ship.position, V(0, 0, -40)); s.home(); s.knock(flight(), rock, 60); assert.equal(s.register.ships[hull], undefined);
  s.knock(flight(), rock, 900); assert.ok(s.parts.eyes < 100 || s.parts.gunPort < 100 || s.parts.gunStarboard < 100);
});

test('a field patch needs rest and one material, brings back to working order and no further', () => {
  const s = session({port: 5, eyes: 40}), bag = {metal: 1, crystal: 0, resin: 0}, f = flight(), paid = [];
  assert.equal(worst(s.parts), 'port');
  assert.ok(!s.start(flight({velocity: V(300)}), bag) && /Arrêtez/.test(s.said.at(-1)));
  assert.ok(s.start(f, bag));
  const pay = c => { paid.push(c); return true; };
  for (let i = 0; i < 60 * 4; i++) assert.ok(!s.step(f, dt, bag, pay));
  assert.equal(paid.length, 0, 'nothing is spent before the end');
  let done = false; for (let i = 0; i < 120 && !done; i++) done = s.step(f, dt, bag, pay);
  assert.ok(done && s.parts.port === damageTuning.patch.to); assert.deepEqual(paid, [{metal: 1}]);
  assert.notEqual(partState(s.parts.port), 'out');
  // The sensors need crystal; resin closes them too; nothing at all sends to a quay.
  assert.ok(!s.start(f, empty) && /quai/.test(s.said.at(-1)));
  assert.deepEqual(patchCost('eyes', {...empty, resin: 2}), {resin: 1});
  assert.ok(s.start(f, rich)); assert.ok(!s.step(flight({velocity: V(400)}), dt, rich, pay)); assert.equal(s.work, null); assert.equal(paid.length, 1);
});

test('a quay gives a whole ship for materials, and working order for nothing', () => {
  const broken = with_({port: 0, keel: 30, shield: 10, gunPort: 80});
  const full = dockWork(broken, rich);
  assert.ok(Object.values(full.parts).every(n => n === 100)); assert.deepEqual(full.cost, {metal: 2, crystal: 1}); assert.deepEqual(full.left, []);
  const poor = dockWork(broken, empty);
  assert.ok(Object.values(poor.parts).every(n => n >= damageTuning.dock.free)); assert.deepEqual(poor.cost, {}); assert.equal(poor.left.length, 3);
  assert.equal(poor.parts.gunPort, 100);
  assert.equal(trimOf(poor.parts).thrust, 1);
  const s = session({port: 0}), f = flight({mode: 'docked'});
  assert.ok(s.start(f, empty)); let saved = false; for (let i = 0; i < 180 && !saved; i++) saved = s.step(f, dt, empty, () => assert.fail('free'));
  assert.ok(saved && s.parts.port === damageTuning.dock.free);
});

test('each ship keeps its own marks; the hangar of the clan clears them all', () => {
  const store = memory(), s = session(null, store), side = add(ship.position, V(-30, 0, 0));
  s.hits(flight(), [hurt(side), {type: 'hurt', hull: false, harm: 0, at: side}]);
  assert.ok(s.parts.port < 100); const kept = s.parts.port;
  s.ship = CLAN_SHIP; assert.equal(s.parts.port, 100); assert.equal(s.trim, WHOLE); assert.equal(s.readout(flight(), rich), null);
  assert.ok(s.persist() && store.writes === 1);
  const again = new StarDamageSession(store); again.ship = hull; assert.equal(again.parts.port, kept);
  assert.ok(again.home() && again.parts.port === 100 && !again.home());
  assert.ok(again.persist() && JSON.parse(store.raw).version === 1 && !Object.keys(JSON.parse(store.raw).ships).length);
});

test('the register is strict, and an unreadable one is never overwritten', () => {
  const ok = id => id === hull, good = {version: 1, ships: {[hull]: with_({port: 3})}};
  assert.deepEqual(readDamageRegister(JSON.stringify(good), ok), good);
  for (const bad of [{version: 2, ships: {}}, {version: 1}, {version: 1, ships: []}, {version: 1, ships: {autre: with_({port: 3})}}, {version: 1, ships: {[hull]: wholeShip()}},
    {version: 1, ships: {[hull]: with_({port: 3.5})}}, {version: 1, ships: {[hull]: with_({port: 101})}}, {version: 1, ships: {[hull]: with_({port: -1})}},
    {version: 1, ships: {[hull]: {port: 3}}}, {version: 1, ships: {[hull]: {...with_({port: 3}), autre: 1}}}, null, 4])
    assert.equal(readDamageRegister(JSON.stringify(bad), ok), null, JSON.stringify(bad));
  assert.equal(readDamageRegister('{', ok), null);
  const store = memory('{"version":9}'), s = session(null, store);
  assert.ok(s.locked); s.guard(driveTuning.boost, false); assert.ok(!s.persist()); assert.equal(store.writes, 0); assert.ok(s.warning);
  const fresh = memory(); new StarDamageSession(fresh).persist(); assert.equal(fresh.writes, 0, 'a whole ship writes nothing');
});

test('the pressure bay repairs the carrier only and rolls back an unavailable damage journal',()=>{
  const store=memory(),s=session(with_({port:15}),store);
  const own=structuredClone(s.parts);
  assert.equal(s.clanFault,undefined);
  assert.equal(s.reinforceClan(),undefined);
  s.register.ships[CLAN_SHIP]=with_({keel:1,port:20});
  const label=s.clanFault;
  assert.ok(label);
  const write=store.setItem;
  store.setItem=()=>{throw new Error('full');};
  assert.equal(s.reinforceClan(),undefined);
  assert.equal(s.register.ships[CLAN_SHIP].keel,1);
  store.setItem=write;
  assert.equal(s.reinforceClan(),label);
  assert.ok(s.register.ships[CLAN_SHIP].keel>1);
  assert.deepEqual(s.parts,own);
  const restored=new StarDamageSession(store);
  assert.deepEqual(restored.register,s.register);
  assert.ok(s.reinforceClan());
  assert.equal(s.clanFault,undefined);
  assert.equal(s.reinforceClan(),undefined);
  assert.deepEqual(s.register.ships[CLAN_SHIP],with_({keel:damageTuning.patch.to,port:damageTuning.patch.to}));
  assert.deepEqual(new StarDamageSession(store).register,s.register);
});

test('une prise latérale restaure le circuit sélectionné même si une autre avarie est prioritaire',()=>{
  const store=memory(),s=session(with_({starboard:5}),store);
  const own=structuredClone(s.parts);
  s.register.ships[CLAN_SHIP]=with_({keel:1,port:69,gunStarboard:33});
  assert.equal(s.reinforceClan('keel'),undefined);
  assert.equal(s.reinforceClan('starboard'),undefined);
  const setter=store.setItem;
  store.setItem=()=>{throw new Error('full');};
  assert.equal(s.reinforceClan('port'),undefined);
  assert.equal(s.register.ships[CLAN_SHIP].port,69);
  store.setItem=setter;
  assert.ok(s.reinforceClan('port'));
  assert.equal(s.reinforceClan('port'),undefined);
  assert.equal(s.clanPart,'keel');
  assert.ok(s.reinforceClan('gunStarboard'));
  assert.equal(store.writes,2);
  assert.deepEqual(new StarDamageSession(store).register.ships[CLAN_SHIP],with_({keel:1}));
  assert.deepEqual(s.parts,own);
});
