import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const { projectPlanetarySystemV1: project, planetarySurfaceConditionsV1: surface } =
  qa.load('app/game/systems/planetaryOrbitV1.ts');
const { createPlanetaryClockV1, createPlanetaryClockRunnerV1, stepPlanetaryClockV1 } =
  qa.load('app/game/systems/planetaryClockV1.ts');
const HOUR = 3_600_000;
const motion = { periodGameMs: 24 * HOUR, direction: 1, dayLengthGameMs: HOUR,
  dayPhaseDegrees: 180, seasonPhaseDegrees: 0, axialTiltDegrees: 24 };
const planet = { id: 'planet', orbit: { radius: .6, angleDegrees: 0, inclinationDegrees: 20 }, orbitalMotion: motion };
const moon = { id: 'moon', orbit: { radius: .8, angleDegrees: 40, inclinationDegrees: 12 },
  orbitalMotion: { ...motion, periodGameMs: 4 * HOUR, parentBodyId: 'planet', satelliteRadius: .1 } };
const near = (a, b, epsilon = 1e-10) => assert.ok(Math.abs(a - b) <= epsilon, `${a} ~= ${b}`);

test('absolute time reproduces orbit positions after serialization and projection of an existing tree', () => {
  const bodies = [planet, moon], before = JSON.stringify(bodies), time = 7.25 * HOUR;
  const first = project(bodies, time);
  assert.deepEqual(first, project(JSON.parse(before), time));
  assert.deepEqual(first, project(project(bodies, HOUR), time), 'an earlier projected angle cannot accumulate drift');
  assert.equal(JSON.stringify(bodies), before);
  near(project([planet], 0)[0].position.x, 61.6);
  near(project([planet], 0)[0].position.y, 50);
  near(project([planet], 6 * HOUR)[0].position.x, 40);
  near(project([planet], 6 * HOUR)[0].position.y, 50 + 31 * .6 * Math.cos(20 * Math.PI / 180));
  assert.deepEqual(project([planet], 24 * HOUR), project([planet], 0));
  const retrograde = { ...planet, orbitalMotion: { ...motion, direction: -1 } };
  near(project([retrograde], 6 * HOUR)[0].position.y, 50 - 31 * .6 * Math.cos(20 * Math.PI / 180));
});

test('satellites orbit their moving parent independently from catalogue order', () => {
  for (const time of [0, HOUR, 6 * HOUR, 1000 * HOUR]) {
    const [parent, satellite] = project([planet, moon], time);
    assert.deepEqual(project([moon, planet], time), [satellite, parent]);
    assert.deepEqual(satellite.orbitCenter, parent.position);
    assert.equal(satellite.seasonPhase, parent.seasonPhase, 'a moon inherits the stellar year of its moving parent');
    near(satellite.orbit.radius, .1);
    const x = (satellite.position.x - parent.position.x) / 3.6;
    const y = (satellite.position.y - parent.position.y) / (3.1 * Math.cos(12 * Math.PI / 180));
    near(x * x + y * y, 1);
  }
  assert.notDeepEqual(project([planet, moon], 0)[1].orbitCenter, project([planet, moon], 6 * HOUR)[1].orbitCenter);
});

test('invalid clocks and ambiguous orbital parentage are rejected explicitly', () => {
  for (const time of [-1, NaN, Infinity, 1e20]) assert.throws(() => project([planet], time), RangeError);
  assert.throws(() => project([moon], 0), /Parent orbital absent/);
  assert.throws(() => project([planet, planet], 0), /dupliquée/);
  const parentOfMoon = { ...planet, orbitalMotion: { ...motion, parentBodyId: 'moon', satelliteRadius: .1 } };
  assert.throws(() => project([parentOfMoon, moon], 0), /Cycle/);
  for (const invalid of [{ dayLengthGameMs: 0 }, { periodGameMs: NaN }, { direction: 0 }, { axialTiltDegrees: 46 }])
    assert.throws(() => project([{ ...planet, orbitalMotion: { ...motion, ...invalid } }], 0), RangeError);
});

test('day, twilight and night depend on local rotation, independent from the longer orbital period', () => {
  const noon = surface(project([planet], 0)[0]);
  const midnight = surface(project([planet], HOUR / 2)[0]);
  const sunset = surface(project([planet], HOUR / 4)[0]);
  assert.equal(noon.period, 'day');
  near(noon.solarAltitudeDegrees, 90);
  near(noon.illumination, 1);
  assert.equal(midnight.period, 'night');
  assert.equal(midnight.illumination, 0);
  assert.equal(midnight.exposureFactor, .25);
  assert.equal(sunset.period, 'twilight');
  near(sunset.solarAltitudeDegrees, 0);
  const oppositeMeridian = surface(project([planet], 0)[0], 0, 180);
  assert.equal(oppositeMeridian.period, 'night');
  assert.equal(oppositeMeridian.exposureFactor, .25);
  near(noon.daylightFraction, .5);
  for (const conditions of [noon, midnight, sunset, oppositeMeridian]) {
    assert.ok(conditions.localSolarPhase >= 0 && conditions.localSolarPhase < 1);
    assert.ok(conditions.illumination >= 0 && conditions.illumination <= 1);
    near(conditions.exposureFactor, .25 + .75 * conditions.illumination);
  }
});

test('tilt and orbital phase produce opposite polar seasons without invalid sunrise values', () => {
  const summer = project([planet], 6 * HOUR)[0], winter = project([planet], 18 * HOUR)[0];
  near(surface(summer, 90).solarDeclinationDegrees, 24);
  near(surface(winter, 90).solarDeclinationDegrees, -24);
  assert.equal(surface(summer, 90).daylightFraction, 1);
  assert.equal(surface(winter, 90).daylightFraction, 0);
  assert.equal(surface(summer, -90).daylightFraction, 0);
  assert.equal(surface(winter, -90).daylightFraction, 1);
  for (const latitude of [-90, -66, 0, 66, 90]) for (const time of [0, 6 * HOUR, 12 * HOUR, 18 * HOUR]) {
    const sample = surface(project([planet], time)[0], latitude);
    assert.ok(Number.isFinite(sample.daylightFraction));
    assert.ok(sample.daylightFraction >= 0 && sample.daylightFraction <= 1);
    assert.ok(Math.abs(sample.solarAltitudeDegrees) <= 90);
  }
});

test('different active frame rates and a suspended session produce the same orbital state', () => {
  const active = { active: true, paused: false, visible: true };
  const simulate = step => {
    let runner = createPlanetaryClockRunnerV1(createPlanetaryClockV1('orbital-test'));
    for (let now = 0; now <= 60_000; now += step) runner = stepPlanetaryClockV1(runner, now, active);
    return runner;
  };
  const coarse = simulate(1000), fine = simulate(20);
  assert.equal(coarse.clock.elapsedGameMs, 60_000);
  assert.deepEqual(coarse.clock, fine.clock);
  assert.deepEqual(project([planet, moon], coarse.clock.elapsedGameMs), project([planet, moon], fine.clock.elapsedGameMs));
  let suspended = stepPlanetaryClockV1(fine, 60_020, { ...active, paused: true });
  suspended = stepPlanetaryClockV1(suspended, 300_000_000, { ...active, visible: false });
  suspended = stepPlanetaryClockV1(suspended, 300_000_020, active);
  assert.equal(suspended.clock.elapsedGameMs, 60_000);
  assert.deepEqual(project([planet, moon], suspended.clock.elapsedGameMs), project([planet, moon], fine.clock.elapsedGameMs));
});
