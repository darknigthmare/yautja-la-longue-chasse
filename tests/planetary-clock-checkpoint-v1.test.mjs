import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const { createPlanetaryClockCheckpointStateV1: create,
  attemptPlanetaryClockCheckpointV1: attempt } = qa.load('app/game/usePlanetaryClockV1.ts');
const { createPlanetaryClockV1, createPlanetaryClockRunnerV1, stepPlanetaryClockV1,
  suspendPlanetaryClockV1 } = qa.load('app/game/systems/planetaryClockV1.ts');
const owner = '2026-12-10T12:00:00.000Z';
const active = { active: true, paused: false, visible: true };
const enabled = { enabled: true, force: false };

test('a busy writer retains the entire interval and retries after one second, not another thirty', () => {
  let state = create(7_000), attempts = 0;
  const denied = () => { attempts += 1; return false; };
  state = attempt(state, 36_999, 1_000, enabled, denied);
  assert.equal(attempts, 0);
  state = attempt(state, 37_000, 1_001, enabled, denied);
  assert.equal(attempts, 1);
  assert.equal(state.confirmedGameMs, 7_000);
  assert.equal(state.pending, true);
  state = attempt(state, 37_999, 2_000, enabled, denied);
  assert.equal(attempts, 1, 'refusal must not produce one write per rendered frame');
  state = attempt(state, 38_000, 2_001, enabled, () => { attempts += 1; return true; });
  assert.equal(attempts, 2);
  assert.equal(state.confirmedGameMs, 38_000, 'confirmation includes every retained active millisecond');
  assert.equal(state.pending, false);
  attempt(state, 38_500, 2_501, enabled, denied);
  assert.equal(attempts, 2, 'successful confirmation restores the normal checkpoint interval');
});

test('a refused suspension checkpoint is confirmed while paused without creating game time', () => {
  let runner = createPlanetaryClockRunnerV1(createPlanetaryClockV1(owner));
  runner = stepPlanetaryClockV1(runner, 0, active);
  for (let now = 1_000; now <= 8_000; now += 1_000) runner = stepPlanetaryClockV1(runner, now, active);
  let state = attempt(create(0), runner.clock.elapsedGameMs, 8_000,
    { enabled: true, force: true }, () => false);
  runner = suspendPlanetaryClockV1(runner);
  runner = stepPlanetaryClockV1(runner, 9_000, { ...active, paused: true });
  const confirmed = [];
  state = attempt(state, runner.clock.elapsedGameMs, 9_000, enabled,
    () => { confirmed.push(structuredClone(runner.clock)); return true; });
  assert.equal(state.pending, false);
  assert.equal(state.confirmedGameMs, 8_000);
  assert.equal(confirmed[0].elapsedGameMs, 8_000);
  runner = stepPlanetaryClockV1(runner, 900_000_000, { ...active, visible: false });
  runner = stepPlanetaryClockV1(runner, 900_000_100, active);
  assert.equal(runner.clock.elapsedGameMs, 8_000, 'a successful write never advances a suspended simulation');
});

test('an exception, non-confirming callback or disabled session cannot consume pending time', () => {
  const initial = create(6_000);
  let attempts = 0;
  let state = attempt(initial, 10_000, 1_000, { enabled: true, force: true }, () => {
    attempts += 1;
    throw new Error('injected writer failure');
  });
  assert.equal(state.pending, true);
  assert.equal(state.confirmedGameMs, 6_000);
  state = attempt(state, 10_000, 2_000, { enabled: false, force: true }, () => { attempts += 1; return true; });
  assert.equal(attempts, 1);
  state = attempt(state, 10_000, 3_000, enabled, () => undefined);
  assert.equal(state.pending, true, 'a void callback is not a storage confirmation');
  state = attempt(state, 10_000, 4_000, enabled, () => true);
  assert.equal(state.confirmedGameMs, 10_000);
  assert.equal(state.pending, false);
  assert.deepEqual(initial, create(6_000), 'checkpoint decisions do not mutate a previous receipt');
});

test('invalid timestamps and a session clock rollback do not strand a refused checkpoint', () => {
  let state = attempt(create(0), 30_000, 8_000, enabled, () => false);
  let calls = 0;
  for (const [time, now] of [[NaN, 9_000], [30_000, NaN], [Infinity, 9_000], [30_000, -1]])
    assert.equal(attempt(state, time, now, enabled, () => { calls += 1; return true; }), state);
  assert.equal(calls, 0);
  state = attempt(state, 30_000, 100, enabled, () => { calls += 1; return true; });
  assert.equal(calls, 1);
  assert.equal(state.confirmedGameMs, 30_000);
  assert.equal(state.pending, false);
});
