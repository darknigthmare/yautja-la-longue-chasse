import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { cadetSparringDriverV24, cadetSparringSolutionV24 } from './helpers/cadet-sparring-v24.mjs';

const engine = homeworldSceneSsrV78().load('app/game/systems/cadetSparringV24.ts');
const idle = { x: 0, y: 0, action: false };
const clone = value => JSON.parse(JSON.stringify(value));

test('both cadets complete physical routes and replay exactly after serialization', () => {
  for (const id of ['cadet-sable', 'cadet-cendre']) {
    const { tape, state } = cadetSparringSolutionV24(engine, id);
    assert.equal(state.status, 'success');
    assert.equal(state.phase, 2);
    assert.ok(state.tick > 300 && state.tick < engine.CADET_SPARRING_V24_MAX_TICKS);
    assert.ok(tape.length < engine.CADET_SPARRING_V24_MAX_SEGMENTS);
    assert.equal(engine.validCadetSparringTapeV24(tape), true);
    assert.deepEqual(engine.replayCadetSparringV24(id, clone(tape)), state);
    assert.deepEqual(engine.replayCadetSparringV24(id, tape), state);
    assert.equal(engine.replayCadetSparringV24(id, [...tape, { ...idle, frames: 1 }]), null,
      'a successful prefix does not validate later input');
    const foreign = engine.replayCadetSparringV24(id === 'cadet-sable' ? 'cadet-cendre' : 'cadet-sable', tape);
    assert.notEqual(foreign?.status, 'success', 'the other doctrine cannot reuse this physical route');
  }
});

test('fixed steps preserve their input and use normalized diagonal movement, walls and cover', () => {
  const state = engine.createCadetSparringV24('cadet-sable'), before = clone(state);
  const input = { x: 1, y: 1, action: false }, savedInput = clone(input);
  const next = engine.stepCadetSparringV24(state, input);
  assert.deepEqual(state, before); assert.deepEqual(input, savedInput);
  assert.ok(Math.abs(Math.hypot(next.player.x - state.player.x, next.player.y - state.player.y) - 4) < 1e-10);
  const run = cadetSparringDriverV24(engine, 'cadet-sable');
  run.tick({ x: -1, y: 0, action: false }, 80);
  assert.equal(run.state.player.x, engine.CADET_SPARRING_V24_PLAYER_RADIUS);
  run.moveTo(100, 180);
  run.tick({ x: 1, y: 0, action: false }, 100);
  assert.ok(run.state.player.x <= 254 - engine.CADET_SPARRING_V24_PLAYER_RADIUS);
  const hit = clone(run.state.player);
  run.tick({ x: 1, y: -1, action: false }, 10);
  assert.ok(run.state.player.x <= 242 && run.state.player.y < hit.y, 'hunter slides along the obstacle');
});

test('stationary or held-action attempts cannot win either drill', () => {
  for (const id of ['cadet-sable', 'cadet-cendre']) {
    const tape = [{ x: 0, y: 0, action: true, frames: engine.CADET_SPARRING_V24_MAX_TICKS }];
    const state = engine.replayCadetSparringV24(id, tape);
    assert.equal(state.status, 'failed');
    assert.equal(state.phase, 0);
    assert.match(state.message, /Temps/);
  }
  const run = cadetSparringDriverV24(engine, 'cadet-sable');
  run.tick({ x: 0, y: 0, action: true });
  while (run.state.player.y > 72) run.tick({ x: 0, y: -1, action: true });
  while (run.state.player.x < 120) run.tick({ x: 1, y: 0, action: true });
  assert.equal(run.state.phase, 0, 'entering the trace while holding action does not trigger a new scan');
  run.action();
  assert.equal(run.state.phase, 1);
});

test('tracker requires range, free sight and a signal window before rescue and extraction', () => {
  const run = cadetSparringDriverV24(engine, 'cadet-sable');
  run.action(); assert.equal(run.state.phase, 0); assert.match(run.state.message, /trop loin/);
  run.moveTo(120, 70); run.action();
  run.action(); assert.equal(run.state.phase, 1); assert.match(run.state.message, /hors de portée/);
  run.moveTo(388, 76);
  run.waitUntil(state => state.phaseTick % 120 === 59);
  run.action();
  assert.equal(run.state.phase, 1); assert.match(run.state.message, /écran/);
  run.moveTo(360, 230); run.moveTo(520, 230); run.moveTo(520, 150);
  run.waitUntil(state => state.phaseTick % 120 === 20);
  run.action(); assert.equal(run.state.phase, 1); assert.match(run.state.message, /pas net/);
  run.waitUntil(state => state.phaseTick % 120 === 70);
  run.action(); assert.equal(run.state.phase, 2); assert.equal(run.state.allyFollowing, false);
  run.action(); assert.equal(run.state.allyFollowing, false, 'a distant ally is not attached by a menu action');
  run.moveTo(530, 275); run.action(); assert.equal(run.state.allyFollowing, true);
  run.action(); assert.equal(run.state.status, 'running', 'rescue alone is not extraction');
  const partner = clone(run.state.ally);
  run.moveTo(530, 320, true); run.moveTo(80, 320, true); run.moveTo(80, 280, true);
  assert.ok(run.state.ally.x < partner.x - 300, 'partner traverses the actual arena with the cadet');
  run.waitUntil(state => Math.hypot(state.ally.x - 80, state.ally.y - 280) < 30 && !state.actionDown);
  run.action(); assert.equal(run.state.status, 'success');
});

function guardAtPost() {
  const run = cadetSparringDriverV24(engine, 'cadet-cendre');
  run.moveTo(80, 320); run.moveTo(500, 320); run.moveTo(500, 260); run.action();
  assert.equal(run.state.phase, 1);
  return run;
}

test('guard pulses announce impact and reject missing, early or permanently held parries', () => {
  const missed = guardAtPost();
  missed.tick(idle, 59);
  assert.equal(engine.cadetSparringSceneV24(missed.state).pulse.telegraph, false);
  missed.tick();
  assert.equal(engine.cadetSparringSceneV24(missed.state).pulse.telegraph, true);
  missed.tick(idle, 30);
  assert.equal(missed.state.status, 'failed'); assert.equal(missed.state.blocks, 0);
  assert.equal(engine.replayCadetSparringV24('cadet-cendre', missed.tape).status, 'failed');
  const early = guardAtPost();
  early.tick(idle, 20); early.action(); early.tick(idle, 69);
  assert.equal(early.state.status, 'failed', 'a guard raised more than twelve ticks early expires');
  const held = guardAtPost();
  held.tick({ x: 0, y: 0, action: true }, 90);
  assert.equal(held.state.status, 'failed', 'holding the ready press never creates a parry');
});

test('guard must block twice, wait for the real evacuation and return to the seal', () => {
  const run = guardAtPost();
  const start = clone(run.state.ally);
  run.tick(idle, 84); run.action(); run.tick(idle, 5);
  assert.equal(run.state.blocks, 1); assert.equal(run.state.phase, 1);
  assert.ok(run.state.ally.x < start.x && run.state.ally.x > 80);
  run.waitUntil(state => state.phaseTick === 204); run.action(); run.tick(idle, 5);
  assert.equal(run.state.blocks, 2); assert.equal(run.state.phase, 1, 'last partner is still in the passage');
  run.waitUntil(state => state.phase === 2);
  assert.equal(run.state.ally.x, 80);
  run.action(); assert.equal(run.state.status, 'running', 'the seal is a physical station across the arena');
  run.moveTo(500, 320); run.moveTo(80, 320); run.moveTo(80, 280); run.action();
  assert.equal(run.state.status, 'success');
});

test('tape boundary rejects malformed data, holes, extra fields, oversized input and unknown cadets', () => {
  const valid = { x: 0, y: 0, action: false, frames: 1 };
  const hole = Array(1);
  const accessor = { ...valid }; Object.defineProperty(accessor, 'frames', { get() { throw Error('must not evaluate'); }, enumerable: true });
  const invalid = [null, {}, [], hole, [accessor], [{ ...valid, result: 'success' }], [{ ...valid, x: '1' }],
    [{ ...valid, x: NaN }], [{ ...valid, y: 2 }], [{ ...valid, action: 1 }], [{ ...valid, frames: 0 }],
    [{ ...valid, frames: 1.5 }], [{ ...valid, frames: Infinity }], [{ ...valid, frames: 2701 }],
    [{ ...valid, frames: 2000 }, { ...valid, frames: 701 }], Array(513).fill(valid)];
  for (const tape of invalid) {
    assert.equal(engine.validCadetSparringTapeV24(tape), false);
    assert.equal(engine.replayCadetSparringV24('cadet-sable', tape), null);
  }
  assert.equal(engine.replayCadetSparringV24('scar', [valid]), null);
  assert.equal(engine.replayCadetSparringV24('cadet-sable', [valid]).status, 'running',
    'well-formed partial input carries no completion credit');
});
