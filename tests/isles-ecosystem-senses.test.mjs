import assert from 'node:assert/strict';
import test from 'node:test';
import {F, living, eco, rules} from './isles-ecosystem-helpers.mjs';

const NOON = 12, MIDNIGHT = 0, SEED = 4242;
/** A wind blowing to the east (it comes from the west), in metres per second. */
const EASTWARD = {fromDegrees: 270, x: 1, z: 0, speed: 5, label: ''}, STILL = {...EASTWARD, speed: 0};
const DEER = {x: 0, z: 0, yaw: 0};
const sense = (species, animal, target, env = {}) => F.islesEcosystemPerceiveV1(rules, species, animal, target, {hour: NOON, wind: EASTWARD, ...env});

test('the wind is drawn from the seed, holds for a block of hours and follows the weather', () => {
  const a = F.islesEcosystemWindV1(rules, 'hollowpine', 10, SEED), b = F.islesEcosystemWindV1(rules, 'hollowpine', 10.5, SEED);
  assert.deepEqual(a, b);
  assert.ok(Math.abs(Math.hypot(a.x, a.z) - 1) < 1e-9);
  const span = eco.senses.wind.spread, prevailing = eco.senses.wind.prevailing['tempéré'];
  for (let h = 0; h < 300; h += 3) { const w = F.islesEcosystemWindV1(rules, 'hollowpine', h, SEED); assert.ok(Math.abs(((w.fromDegrees - prevailing + 540) % 360) - 180) <= span + 1e-9); assert.ok(w.speed >= 1 && w.speed <= 5); }
  const directions = new Set(); for (let h = 0; h < 60; h += 3) directions.add(Math.round(F.islesEcosystemWindV1(rules, 'hollowpine', h, SEED).fromDegrees));
  assert.ok(directions.size > 5);
  assert.notDeepEqual(F.islesEcosystemWindV1(rules, 'hollowpine', 10, SEED + 1), a);
  assert.ok(F.islesEcosystemWindV1(rules, 'hollowpine', 10, SEED, 'tempete').speed >= 18);
  assert.match(F.islesEcosystemWindV1(rules, 'hollowpine', 10, SEED, 'tempete').label, /^tempête du /);
  // A wind from the north blows to the south (+z).
  const north = {x: 0, z: 1};
  assert.equal(F.islesEcosystemScentDriftV1(north, {x: 0, z: -10}, {x: 0, z: 10}), 1);
});

test('smell follows the wind: upwind the hunter is smelled from far, downwind it is not', () => {
  const upwind = sense('cerf', DEER, {x: -150, z: 0}), downwind = sense('cerf', DEER, {x: 150, z: 0}), across = sense('cerf', DEER, {x: 0, z: -150});
  assert.equal(upwind.smelled, true); assert.equal(upwind.by, 'odorat');
  assert.equal(downwind.detected, false);
  assert.ok(upwind.ranges.smell > across.ranges.smell && across.ranges.smell > downwind.ranges.smell);
  assert.equal(upwind.ranges.smell, rules.profiles.cerf.senses.smell * eco.senses.smell.upwind);
  // The cloak hides nothing from a nose; the rain washes the smell; blood carries.
  assert.equal(sense('cerf', DEER, {x: -150, z: 0, cloaked: true}).smelled, true);
  assert.equal(sense('cerf', DEER, {x: -150, z: 0}, {weather: {type: 'pluie'}}).smelled, false);
  assert.ok(sense('cerf', DEER, {x: -150, z: 0, bleeding: true}).ranges.smell > upwind.ranges.smell);
  // Still air: the smell spreads in a circle, shorter.
  assert.equal(sense('cerf', DEER, {x: -150, z: 0}, {wind: STILL}).ranges.smell, sense('cerf', DEER, {x: 150, z: 0}, {wind: STILL}).ranges.smell);
  assert.ok(rules.profiles.loup.senses.smell > rules.profiles.cerf.senses.smell && rules.profiles.aigle.senses.smell === 0);
});

test('sight has a range, a field of view and a light', () => {
  const front = sense('lion', DEER, {x: 0, z: 50}, {hour: MIDNIGHT, wind: STILL}), behind = sense('lion', DEER, {x: 0, z: -50}, {hour: MIDNIGHT, wind: STILL});
  assert.equal(front.seen, true); assert.equal(front.by, 'vue');
  assert.equal(behind.seen, false); assert.equal(behind.ranges.sight, 0);
  // A grazer sees almost all around; an eagle sees far by day and little by night.
  assert.equal(sense('cerf', DEER, {x: 60, z: -20}, {wind: STILL}).seen, true);
  assert.equal(sense('aigle', DEER, {x: 0, z: 300}, {wind: STILL}).seen, true);
  assert.equal(sense('aigle', DEER, {x: 0, z: 300}, {hour: MIDNIGHT, wind: STILL}).seen, false);
  // Cover, crouch, cloak, fog and rest all shorten it.
  const open = sense('lion', DEER, {x: 0, z: 50}, {hour: MIDNIGHT, wind: STILL}).ranges.sight;
  for (const [target, env, animal] of [[{inCover: true}, {}, DEER], [{crouched: true}, {}, DEER], [{cloaked: true}, {}, DEER], [{}, {weather: living.weatherTypes.brouillard}, DEER], [{}, {}, {...DEER, resting: true}]])
    assert.ok(sense('lion', animal, {x: 0, z: 50, ...target}, {hour: MIDNIGHT, wind: STILL, ...env}).ranges.sight < open);
  assert.ok(sense('lion', DEER, {x: 0, z: 50, cloaked: true}, {hour: MIDNIGHT, wind: STILL}).ranges.sight < sense('lion', DEER, {x: 0, z: 50, cloaked: true, moving: true}, {hour: MIDNIGHT, wind: STILL}).ranges.sight);
});

test('hearing follows the noise made, the ear of the species and the weather', () => {
  const behind = {x: 0, z: -20};
  assert.equal(sense('lapin', DEER, behind, {wind: STILL}).heard, false, 'un chasseur immobile ne fait pas de bruit');
  assert.equal(sense('lapin', DEER, {...behind, moving: true, running: true}, {wind: STILL}).heard, true);
  assert.equal(sense('lapin', DEER, {...behind, moving: true, crouched: true}, {wind: STILL}).heard, false);
  assert.equal(sense('lapin', DEER, {x: 0, z: -50, noise: 40}, {wind: STILL}).by, 'ouïe');
  assert.equal(sense('lapin', DEER, {x: 0, z: -50, noise: 40}, {wind: STILL, weather: living.weatherTypes.orage}).heard, false);
  const calm = sense('lapin', DEER, {...behind, running: true}, {wind: STILL}).ranges.hearing, windy = sense('lapin', DEER, {...behind, running: true}, {wind: {...EASTWARD, speed: 20}}).ranges.hearing;
  assert.ok(windy < calm);
  assert.ok(rules.profiles['chauve-souris'].senses.hearing > rules.profiles.serpent?.senses?.hearing || rules.profiles['chauve-souris'].senses.hearing > rules.profiles.vipere.senses.hearing);
});

test('the hunter reads the wind before an approach', () => {
  const bad = F.islesEcosystemWindAdviceV1(rules, EASTWARD, {x: -100, z: 0}, {x: 0, z: 0}), good = F.islesEcosystemWindAdviceV1(rules, EASTWARD, {x: 100, z: 0}, {x: 0, z: 0});
  assert.equal(bad.safe, false); assert.match(bad.text, /contourne/);
  assert.equal(good.safe, true); assert.match(good.text, /sous le vent/);
  assert.match(F.islesEcosystemWindAdviceV1(rules, STILL, {x: -100, z: 0}, {x: 0, z: 0}).text, /Air immobile/);
});
