// Story ISLES-IA-ANIM-V2: the smell of the hunter rides the wind of the world. Strong downwind of him, weak upwind, in between
// across the wind; gusts carry it farther, rain washes it; the wind is drawn from shared world state (seed, island, clock),
// never from a per-client random, so every hunter of a room has the same wind. Deterministic: no random, no wall clock.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesActorSensesV2";
export * from "./app/game/isles/islesEcosystemSensesV1";
export * from "./app/game/isles/islesVieFaunaV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const ecosystem = JSON.parse(await readFile('app/game/data/islesEcosystemV1.json', 'utf8'));
const lookJson = JSON.parse(await readFile('app/game/data/islesLivingLookV1.json', 'utf8'));
const motion2 = JSON.parse(await readFile('app/game/data/islesActorMotionV2.json', 'utf8'));
const mode = await readFile('app/game/IslesModeV1.tsx', 'utf8');
const S = motion2.fauna, WIND = S.wind;

const hunter = {x: 0, z: 0, cloaked: false};
// The wind blows toward +z: a nose at +z is downwind of the hunter, at −z upwind, at +x across.
const air = (speed, weather = 'clair', gust = 1) => F.islesScentAirV2({x: 0, z: 1, speed}, weather, gust);
const DOWN = {x: 0, z: 30}, UP = {x: 0, z: -30}, CROSS = {x: 30, z: 0};

test('the tuning lives in the data and keeps its order', () => {
  assert.ok(S.smellUpwindFactor > WIND.crosswindFactor && WIND.crosswindFactor > S.smellDownwindFactor);
  assert.ok(WIND.calmSpeed < WIND.fullSpeed && WIND.gustSpeedFactor > 1 && WIND.gustReach >= 1);
  assert.ok(WIND.gustChance > 0 && WIND.gustChance < 1 && WIND.gustSeconds > 0 && WIND.noteSeconds > 0);
  assert.ok(WIND.weather.pluie < 1 && WIND.weather.orage < WIND.weather.pluie, 'rain washes the smell, a storm more');
  assert.deepEqual(F.ISLES_FAUNA_SENSES_V2.wind, WIND);
});

test('downwind strong, across in between, upwind weak; still air round', () => {
  const full = WIND.fullSpeed + 1;
  const down = F.islesFaunaSmellReachV2(S, hunter, DOWN, air(full));
  const cross = F.islesFaunaSmellReachV2(S, hunter, CROSS, air(full));
  const up = F.islesFaunaSmellReachV2(S, hunter, UP, air(full));
  assert.ok(Math.abs(down - S.smellMeters * S.smellUpwindFactor) < 1e-9);
  assert.ok(Math.abs(cross - S.smellMeters * WIND.crosswindFactor) < 1e-9);
  assert.ok(Math.abs(up - S.smellMeters * S.smellDownwindFactor) < 1e-9);
  assert.ok(down > cross && cross > up);
  // Under the calm speed, or no wind at all (inside), the smell spreads round.
  for (const nose of [DOWN, UP, CROSS]) {
    assert.equal(F.islesFaunaSmellReachV2(S, hunter, nose, air(WIND.calmSpeed * 0.5)), S.smellMeters);
    assert.equal(F.islesFaunaSmellReachV2(S, hunter, nose, F.islesScentAirV2(null, 'clair')), S.smellMeters);
  }
  // A light breeze acts in part: between round and full.
  const mid = F.islesFaunaSmellReachV2(S, hunter, DOWN, air((WIND.calmSpeed + WIND.fullSpeed) / 2));
  assert.ok(mid > S.smellMeters && mid < down);
  // A bare unit vector (lot 2 callers) still acts in full.
  assert.equal(F.islesFaunaSmellReachV2(S, hunter, DOWN, {x: 0, z: 1}), S.smellMeters * S.smellUpwindFactor);
});

test('rain washes the smell, heat sharpens it', () => {
  const dry = F.islesFaunaSmellReachV2(S, hunter, DOWN, air(4));
  assert.ok(Math.abs(F.islesFaunaSmellReachV2(S, hunter, DOWN, air(4, 'pluie')) - dry * WIND.weather.pluie) < 1e-9);
  assert.ok(F.islesFaunaSmellReachV2(S, hunter, DOWN, air(4, 'orage')) < F.islesFaunaSmellReachV2(S, hunter, DOWN, air(4, 'pluie')));
  assert.ok(F.islesFaunaSmellReachV2(S, hunter, DOWN, air(4, 'canicule')) > dry);
  assert.equal(F.islesFaunaSmellReachV2(S, hunter, DOWN, air(4, 'inconnu')), dry, 'unknown weather: unchanged');
});

test('gusts: deterministic from the shared key and world time, rise and fall, carry the smell farther downwind', () => {
  const key = '424242|ile-test';
  const gusts = [];
  for (let slot = 0; slot < 200; slot++) gusts.push(F.islesWindGustV2(WIND, key, (slot + 0.5) * WIND.gustSeconds));
  assert.deepEqual(gusts, gusts.map((_, slot) => F.islesWindGustV2(WIND, key, (slot + 0.5) * WIND.gustSeconds)), 'same input, same gust');
  assert.ok(gusts.every(g => g >= 1 && g <= WIND.gustSpeedFactor + 1e-9));
  const gusty = gusts.filter(g => g > 1).length;
  assert.ok(gusty > 20 && gusty < 120, 'about gustChance of the slots: ' + gusty);
  const slot = gusts.findIndex(g => g > 1);
  assert.ok(Math.abs(gusts[slot] - WIND.gustSpeedFactor) < 1e-9, 'peak at the middle of the slot');
  assert.ok(F.islesWindGustV2(WIND, key, slot * WIND.gustSeconds) < 1 + 1e-9, 'starts from nothing');
  assert.equal(F.islesWindGustV2(undefined, key, 3), 1);
  // A gust turns a breeze below calm into a wind, and stretches the downwind lobe.
  const calm = WIND.calmSpeed / WIND.gustSpeedFactor * 1.2;
  assert.equal(F.islesFaunaSmellReachV2(S, hunter, DOWN, air(calm)), S.smellMeters);
  assert.ok(F.islesFaunaSmellReachV2(S, hunter, DOWN, air(calm, 'clair', WIND.gustSpeedFactor)) > S.smellMeters);
  const full = WIND.fullSpeed + 1;
  assert.ok(Math.abs(F.islesFaunaSmellReachV2(S, hunter, DOWN, air(full, 'clair', WIND.gustSpeedFactor))
    - S.smellMeters * S.smellUpwindFactor * WIND.gustReach) < 1e-9);
  assert.equal(F.islesFaunaSmellReachV2(S, hunter, UP, air(full, 'clair', WIND.gustSpeedFactor)), S.smellMeters * S.smellDownwindFactor, 'no lobe upwind');
});

test('the wind of the world comes from shared state only (seed, island, hour, weather), never from Math.random', () => {
  const vie = F.createIslesVieRulesV1(living, ecosystem, lookJson);
  const island = Object.keys(vie.eco.islands)[0];
  const random = Math.random;
  Math.random = () => { throw new Error('per-client random'); };
  try {
    const a = F.islesEcosystemWindV1(vie.eco, island, 30.2, 1234, 'pluie');
    const b = F.islesEcosystemWindV1(vie.eco, island, 30.9, 1234, 'pluie');
    assert.deepEqual(a, b, 'same block of hours, same wind on two clients');
    assert.ok(Math.abs(Math.hypot(a.x, a.z) - 1) < 1e-9 && a.speed >= 0);
    assert.notDeepEqual(F.islesEcosystemWindV1(vie.eco, island, 30.2, 99, 'pluie'), a, 'another room, another wind');
    const gust = F.islesWindGustV2(WIND, '1234|' + island, 1000.25);
    assert.equal(gust, F.islesWindGustV2(WIND, '1234|' + island, 1000.25));
    assert.deepEqual(F.islesScentAirV2(a, 'pluie', gust), {x: a.x, z: a.z, speed: a.speed, gust, weather: 'pluie'});
  } finally { Math.random = random; }
});

const W = 200, TILE = 2;
const map = {id: 'meadow', name: 'meadow', width: W, depth: W, tileMeters: TILE, kinds: new Array(W * W).fill('grass'), heights: new Float32Array(W * W), markers: {}};
const world = {map, sites: [], placeAt: () => ({islandId: 'nowhere'}), tileAt: (tx, tz) => ({kind: map.kinds[tz * W + tx] ?? 'water', height: map.heights[tz * W + tx] ?? -1, base: 0})};
const NOON = {hour: 12, day: 0};
const rules = {species: living.species, islands: {}, sensesV2: S};
const prey = Object.entries(living.species).find(([, s]) => s.temper === 'flee')[0];
function animal(x, z) {
  const s = living.species[prey];
  return {id: 'p', group: 'p', species: prey, label: s.label, honor: s.honor, damage: s.damage, speed: s.speed, temper: s.temper, active: 'jour et nuit',
    swims: false, waterOnly: false, flies: false, x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, health: s.health, maxHealth: s.health,
    state: 'idle', airborne: false, altitude: 0, hurt: false, struck: false, dead: false, timer: 5, alarm: 0, attackTimer: 0, turn: 1, prey: null};
}
// The hunter stands still 36 m from the animal (out of its sight, no steps heard): only the smell can reach it.
function run(wind) {
  const player = {x: 200, y: 0, z: 236, cloaked: false, moving: false};
  let s = {...F.createIslesFaunaV1(3), animals: [animal(200, 200)], scanTimer: 1e9, scanCell: '0:0'};
  const events = [];
  for (let t = 0; t < 0.3 - 1e-9; t += 0.1) {
    const out = F.stepIslesFaunaV1({...s, scanTimer: 1e9, scanCell: Math.floor(player.x / 128) + ':' + Math.floor(player.z / 128)}, rules, world, player, NOON,
      {humanSight: 1, noiseCover: 0, wind}, 0.1);
    s = out.state; events.push(...out.events);
  }
  return {a: s.animals[0], scented: events.filter(e => e.type === 'scented')};
}

test('in play: downwind the animal sniffs toward the hunter and says so once; upwind, in rain or calm it does not', () => {
  const toAnimal = {x: 0, z: -1};
  const breeze = speed => F.islesScentAirV2({...toAnimal, speed}, 'clair');
  const down = run(breeze(5));
  assert.equal(down.a.act, 'sniff'); assert.equal(down.a.state, 'alert');
  assert.ok(Math.abs(down.a.yaw) < 1e-6, 'head toward the hunter');
  assert.equal(down.scented.length, 1, 'one event as it starts sniffing');
  assert.ok(Math.abs(down.scented[0].drift - 1) < 1e-9);
  const up = run(F.islesScentAirV2({x: 0, z: 1, speed: 5}, 'clair'));
  assert.equal(up.a.alarm, 0); assert.equal(up.scented.length, 0);
  const rain = run(F.islesScentAirV2({...toAnimal, speed: 5}, 'pluie'));
  assert.equal(rain.a.alarm, 0, 'rain washes the smell short of 36 m');
  assert.equal(run(breeze(WIND.calmSpeed * 0.5)).a.alarm, 0, 'still air: 22 m round');
  // The same air gives the same result: the step is deterministic.
  assert.deepEqual(run(breeze(5)), down);
});

test('IslesModeV1 feeds the fauna the wind of the world and notes the smell, without any per-client random', () => {
  const windLine = mode.match(/const scentWind = .*\n/)?.[0] ?? '';
  assert.match(windLine, /inside \? null : islesEcosystemWindV1\(vieRules\.eco, islandId, worldHour\(\), seed, w\.type\)/);
  const airLine = mode.match(/const scentAir = .*\n/)?.[0] ?? '';
  assert.match(airLine, /islesWindGustV2\(ISLES_FAUNA_SENSES_V2\.wind, seed \+ "\|" \+ islandId, worldClock\.worldSeconds\(seconds\)\)/);
  assert.doesNotMatch(windLine + airLine, /Math\.random|Date\.now|performance\.now/);
  assert.match(mode, /noiseCover: w\.noiseCover, cloakSight, wind: scentAir\}, dt\);/);
  assert.match(mode, /event\.type === "scented" && event\.drift > 0\.35/);
});
