import assert from 'node:assert/strict';
import test from 'node:test';
import {api, dt, play, scene, site, tuning, world} from './spee-exo-fixture.mjs';

const {
  BAG, ExoGearSession, GEAR_KEY, canForge, carried, dropMaterial, forge, gearCost, gearEffects, gears, materials, newGearRegister,
  readGearRegister, takeVein, validGearRegister, veinAt, veinsNear,
} = api;
const body = api.exoHuntBody(world), terrain = api.makeTerrain(body), {radius} = body;
const near = (r = newGearRegister(), p = site, reach = 400) => veinsNear(r, world, p, reach, terrain);
const rich = () => ({...newGearRegister(), bag: {metal: 8, crystal: 8, resin: 8}});
const memory = (raw = null) => ({raw, writes: 0, getItem() { return this.raw; }, setItem(k, t) { assert.equal(k, GEAR_KEY); this.writes++; this.raw = t; }});
/** Hunter one metre short of an outcrop and facing it. */
function facing(vein, off = 0) {
  const {log} = scene();
  const p = api.travel(vein, 1, 2, radius);
  Object.assign(log.exo, {lat: p.lat, lon: p.lon, floor: terrain.sample(p)});
  log.exo.heading = api.wrap(api.rangeTo(log.exo, vein, radius).bearing + off);
  log.exo.ship = {...api.travel(p, 0, 60, radius), heading: 0};
  return log;
}

test('outcrops are the same from every side, on every visit, at most one per cell', () => {
  const list = near();
  assert.ok(list.length > 8, String(list.length));
  assert.equal(new Set(list.map(n => n.vein.id)).size, list.length);
  const {vein} = list[0], back = near(newGearRegister(), api.travel(site, 2, 90, radius)).find(n => n.vein.id === vein.id);
  assert.deepEqual(back.vein, vein);
  for (const {vein: v, distance} of list) {
    assert.ok(materials.includes(v.material) && v.amount >= 1 && v.amount <= 3 && distance <= 400);
    assert.equal(api.ruinsNear(world, v, api.gearData.quietM, terrain).length, 0);
  }
});

test('every biome yields something and all three materials exist within a system', () => {
  const found = new Set();
  for (const b of api.starSystem(world.system).bodies.filter(n => n.kind === 'planet' || n.kind === 'moon')) {
    const w = {system: world.system, body: b.id}, list = veinsNear(newGearRegister(), w, {lat: 10, lon: 10}, 500, api.makeTerrain(b));
    assert.ok(list.length, b.id);
    for (const {vein} of list) found.add(vein.material);
  }
  assert.deepEqual([...found].sort(), [...materials].sort());
});

test('an outcrop is taken once, by hand, in front, and never past a full bag', () => {
  const {vein} = near()[0], start = newGearRegister();
  assert.equal(veinAt(start, world, facing(vein).exo, terrain)?.id, vein.id);
  assert.equal(veinAt(start, world, facing(vein, Math.PI).exo, terrain), undefined);
  const next = takeVein(start, vein);
  assert.equal(next.bag[vein.material], vein.amount);
  assert.equal(takeVein(next, vein), next);
  assert.ok(!near(next).some(n => n.vein.id === vein.id));
  const full = {...start, bag: {metal: BAG, crystal: 0, resin: 0}};
  assert.equal(takeVein(full, vein), full);
  assert.equal(start.taken.length, 0, 'registers are never mutated');
});

test('the forge spends the exact cost once, and every piece fits in one bag', () => {
  for (const g of gears) assert.ok(carried(gearCost(g)) <= BAG && carried(gearCost(g)) > 0);
  const r = rich(), g = gears[0], made = forge(r, g);
  for (const m of materials) assert.equal(made.bag[m], r.bag[m] - gearCost(g)[m]);
  assert.equal(forge(made, g), made);
  assert.equal(canForge(newGearRegister(), g), false);
  assert.equal(dropMaterial(r, 'metal').bag.metal, 7);
  assert.equal(dropMaterial(newGearRegister(), 'metal').bag.metal, 0);
  assert.deepEqual(gearEffects(newGearRegister()), {plasmaCharge: 1, harm: 1, steps: 1, recharge: 1, prints: 1});
});

test('gear changes the rules it names, and only those', () => {
  const all = gears.reduce((r, g) => ({...r, gear: [...r.gear, g]}), newGearRegister()), gear = gearEffects(all);
  const shot = input => { const {hunt, log} = scene(); return play({hunt, log}, {action: 'plasma', ...input}).hunt.save.charge; };
  assert.equal(shot({}), tuning.mask.charge - tuning.plasma.charge);
  assert.equal(shot({gear}), tuning.mask.charge - tuning.plasma.charge * gear.plasmaCharge);
  // The same charge, with and without the plates.
  const wound = input => {
    let turn = scene('alpha', {distance: 5, heading: Math.PI});
    for (let i = 0; i < 40 * 20; i++) {
      turn = play(turn, input);
      const hurt = turn.events.find(e => e.type === 'hurt');
      if (hurt) return hurt.damage;
    }
  };
  const plain = wound({}), light = wound({gear});
  assert.ok(plain > 0 && Math.abs(light - plain * gear.harm) < 1e-9, plain + ' / ' + light);
  // A walk that a stalker hears without the soles and misses with them.
  const {visionM, footstepFactor} = tuning.sense, heard = input => {
    const at = visionM + 3, turn = scene('stalker', {distance: at, bearing: 0});
    turn.log.exo.motion = at / footstepFactor * 1.15;
    return Object.keys(play(turn, input).hunt.actors).length;
  };
  assert.equal(heard({}), 1);
  assert.equal(heard({gear}), 0);
  const refill = input => {
    const turn = scene(); turn.hunt.save.charge = 10;
    return play(turn, input, dt * 40).hunt.save.charge - 10;
  };
  assert.ok(Math.abs(refill({gear}) / refill({}) - gear.recharge) < 1e-6);
});

test('digging needs open ground and bare hands near the vein; it is heard, saved, and read back', () => {
  const {vein} = near()[0], log = facing(vein), store = memory(), s = new ExoGearSession(store);
  assert.ok(s.scene(log).some(v => v.id === vein.id));
  assert.equal(s.readout(log).vein.amount, vein.amount);
  assert.equal(s.target({...log, exo: {...log.exo, onFoot: false}}), undefined);
  assert.equal(s.persist(), true);
  assert.equal(store.writes, 0, 'nothing is written before the first harvest');
  assert.equal(s.dig(log).done, true);
  assert.ok(log.exo.alert > 0 && log.exo.alert <= 6);
  assert.ok(!s.scene(log).some(v => v.id === vein.id));
  assert.equal(s.dig(log), null);
  assert.equal(s.persist(), true);
  assert.deepEqual(new ExoGearSession(store).register, s.register);
  const g = gears[0];
  s.register = {...s.register, bag: gearCost(g)};
  assert.equal(s.answer({type: 'forge', gear: g}, false), false);
  assert.equal(s.answer({type: 'forge', gear: g}, true), true);
  assert.notDeepEqual(s.effects, gearEffects(newGearRegister()));
});

test('damaged or newer registers are refused and never overwritten', () => {
  const ok = takeVein(rich(), {...near()[0].vein, amount: 0});
  assert.ok(validGearRegister(JSON.parse(JSON.stringify({...ok, bag: {metal: 1, crystal: 0, resin: 0}}))));
  for (const bad of [
    {...ok, version: 2}, {...ok, extra: 1}, {...ok, bag: {metal: 1, crystal: 1}}, {...ok, bag: {metal: BAG, crystal: 1, resin: 0}},
    {...ok, bag: {metal: -1, crystal: 0, resin: 0}}, {...ok, gear: ['coil', 'coil']}, {...ok, gear: ['toString']},
    {...ok, taken: ['earth/earth/0/0/0']}, {...ok, taken: [...ok.taken, ...ok.taken]}, {...ok, taken: [ok.taken[0] + '1.5']},
  ]) assert.equal(readGearRegister(JSON.stringify(bad)), null, JSON.stringify(bad).slice(0, 120));
  assert.equal(readGearRegister('{'), null);
  const raw = JSON.stringify({...ok, version: 2}), store = memory(raw), s = new ExoGearSession(store);
  assert.ok(s.locked && s.warning);
  assert.equal(s.dig(facing(near()[0].vein)).done, true);
  assert.equal(s.persist(), false);
  assert.equal(store.raw, raw);
});
