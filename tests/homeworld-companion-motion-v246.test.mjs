import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const M = loader.load('app/game/systems/homeworldCompanionMotionV246.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const S = loader.load('app/game/save.ts');
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const companions = [{ kind: 'recruit', id: 'vek', name: 'Vek', bond: 80 },
  { kind: 'hound', id: 'breche', name: 'Brèche', bond: 80 }];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const create = () => W.createOpenWorldV225('foot', { worldVersion: 231, companionMotionVersion: 246, companions });
const move = (actor, target, step) => {
  const d = dist(actor, target), k = Math.min(1, step / (d || 1));
  actor.x += (target.x - actor.x) * k; actor.y += (target.y - actor.y) * k;
};

test('V246 : turning in place never orbits, drags or rotates a settled companion', () => {
  let state = create();
  const initial = structuredClone(state.companions);
  for (let tick = 0; tick < 900; tick++) state = W.stepOpenWorldV225(state, { ...idle, steer: tick < 450 ? 1 : -1 }).state;
  assert.deepEqual(state.companions, initial);
  assert.equal(state.companionTrailV246.head.distance, 0);
});

test('V246 : departure, corner and stop use each companion own travelled distance and facing', () => {
  let state = create(), sawDifferentFacing = false, sawDifferentStride = false;
  for (let tick = 0; tick < 720; tick++) {
    const previous = state;
    state = W.stepOpenWorldV225(state, { ...idle, throttle: tick < 360 ? 1 : 0,
      steer: tick >= 180 && tick < 480 ? 1 : 0, brake: tick >= 360 }).state;
    for (let index = 0; index < state.companions.length; index++) {
      const actor = state.companions[index], old = previous.companions[index];
      assert.ok(dist(actor, old) <= (actor.kind === 'hound' ? 420 : 315) / 60 + .00001, 'bounded physical step');
      assert.ok(Math.abs((actor.motionV246.distance - old.motionV246.distance) - dist(actor, old)) < .000001);
      if (actor.motionV246.moving && Math.abs(actor.motionV246.heading - state.heading) > .3) sawDifferentFacing = true;
      if (actor.motionV246.moving && Math.abs(actor.motionV246.distance - state.distance) > 40) sawDifferentStride = true;
    }
  }
  assert.ok(sawDifferentFacing); assert.ok(sawDifferentStride);
  for (const actor of state.companions) { assert.equal(actor.motionV246.speed, 0); assert.equal(actor.motionV246.moving, false); }
  const settled = structuredClone(state.companions);
  for (let i = 0; i < 120; i++) state = W.stepOpenWorldV225(state, { ...idle, steer: 1 }).state;
  assert.deepEqual(state.companions, settled, 'a stop followed by a turn does not rearrange the formation');
});

test('V246 : a distant companion catches up by movement and is never teleported at the old 1500-unit threshold', () => {
  const state = create(); state.companions[0].x -= 4000;
  const before = structuredClone(state);
  const next = W.stepOpenWorldV225(state, idle).state;
  assert.ok(dist(next.companions[0], state.companions[0]) < 1);
  assert.ok(dist(next.companions[0], next) > 3900);
  assert.deepEqual(state, before, 'stepping does not mutate the prior checkpoint reconstruction');
});

test('V246 : acceleration and reversal are bounded instead of snapping to a new velocity', () => {
  const actor = { kind: 'recruit', x: 0, y: 0, motionV246: M.createCompanionMotionV246({ x: 0, y: 0 }, 0) };
  const leader = { x: 1000, y: 0 }, dt = 1 / 60;
  let old = { ...actor.motionV246 };
  for (let step = 0; step < 100; step++) {
    const target = { x: step < 40 ? 1000 : -1000, y: 0 };
    M.stepCompanionMotionV246(actor, target, { dt, leader, move });
    const change = Math.hypot(actor.motionV246.vx - old.vx, actor.motionV246.vy - old.vy);
    assert.ok(change <= 720 * dt + .000001, 'acceleration/braking bound');
    const turn = Math.atan2(Math.sin(actor.motionV246.heading - old.heading), Math.cos(actor.motionV246.heading - old.heading));
    assert.ok(Math.abs(turn) <= 6.5 * dt + .000001, 'shortest-arc facing is continuous');
    old = { ...actor.motionV246 };
  }
  assert.ok(actor.motionV246.vx < 0, 'the actor eventually reverses its own motion');
});

test('V246 : a refused collision step stops the gait clock and keeps the remembered facing', () => {
  const actor = { kind: 'hound', x: 0, y: 0, motionV246: M.createCompanionMotionV246({ x: 0, y: 0 }, .7) };
  let calls = 0;
  for (let i = 0; i < 120; i++) M.stepCompanionMotionV246(actor, { x: 100, y: 0 }, {
    dt: 1 / 60, leader: { x: 100, y: 0 }, move: () => { calls++; },
  });
  assert.ok(calls > 0);
  assert.deepEqual({ x: actor.x, y: actor.y }, { x: 0, y: 0 });
  assert.equal(actor.motionV246.distance, 0); assert.equal(actor.motionV246.speed, 0);
  assert.equal(actor.motionV246.heading, .7); assert.equal(actor.motionV246.moving, false);
});

test('V246 : native traversal collisions still constrain companion ground motion', () => {
  let state = create();
  for (let i = 0; i < 480; i++) {
    const previous = state;
    state = W.stepOpenWorldV225(state, { ...idle, throttle: i < 360 ? 1 : 0, steer: i > 140 ? 1 : 0 }).state;
    for (let j = 0; j < state.companions.length; j++) {
      const actor = state.companions[j], radius = actor.kind === 'hound' ? 8 : 10;
      assert.equal(W.openCollisionV225(actor, radius, state, previous.companions[j]), false);
    }
  }
});

test('V246 : trace memory is bounded and zero time freezes all independent animation inputs', () => {
  let trail = M.createCompanionTrailV246({ x: 0, y: 0 });
  for (let i = 1; i < 4000; i++) trail = M.advanceCompanionTrailV246(trail, { x: i * 13, y: 0 });
  assert.ok(trail.points.length <= 384); assert.equal(trail.head.distance, 3999 * 13);
  const actor = { kind: 'hound', x: 0, y: 0, motionV246: M.createCompanionMotionV246({ x: 0, y: 0 }) };
  const before = structuredClone(actor);
  M.stepCompanionMotionV246(actor, { x: 100, y: 0 }, { dt: 0, leader: { x: 100, y: 0 }, move });
  assert.deepEqual(actor, before);
});

test('V246 : the recorded opt-in replays the exact autonomous motion and can continue after resume', () => {
  const setup = { worldVersion: 231, companionMotionVersion: 246, companions, convoy: null, expeditions: [] };
  let live = create(); const segments = [];
  for (let i = 0; i < 420; i++) {
    const input = { ...idle, throttle: i < 280 ? 1 : 0, steer: i >= 140 && i < 320 ? 1 : 0 };
    W.encodeTravelInputV227(segments, input); live = W.stepOpenWorldV225(live, input).state;
  }
  const replay = W.replayOpenTravelV227('foot', { energy: 100, condition: 100 }, setup, segments);
  assert.deepEqual(replay, live);
  assert.deepEqual(W.stepOpenWorldV225(replay, { ...idle, throttle: 1, steer: -1 }).state,
    W.stepOpenWorldV225(live, { ...idle, throttle: 1, steer: -1 }).state);
  assert.equal(W.validTravelSetupV227(setup), true);
  assert.equal(W.validTravelSetupV227({ ...setup, companionMotionVersion: 247 }), false);
});

test('V246 : checkpoint baseline matching preserves both old and new locomotion revisions', () => {
  const save = S.defaultSave('2026-12-08T14:00:00.000Z');
  const selection = { modelId: 'foot', isMount: false };
  for (const version of [undefined, 246]) {
    const baseline = C.createTraversalBaselineV236(save, selection, { companionMotionVersion: version });
    assert.ok(baseline); assert.equal(baseline.setup.companionMotionVersion, version);
    const checkpoint = C.newTraversalCheckpointV236(baseline, 'run-companion-246', 'lease-companion-246', save.createdAt);
    assert.equal(C.validTraversalCheckpointV236(checkpoint), true);
    assert.equal(C.traversalBaselineMatchesV236(checkpoint, save), true);
    const resumed = C.resumeTraversalCheckpointV236(checkpoint);
    assert.equal(resumed.state.companionMotionVersion, version);
  }
});

test('V225/V231 : legacy full-state replay hashes remain identical to the pre-change production simulation', () => {
  const expected = new Map([[225, '7ab965c312eae19dd8398fe9ac865c684c7c74edad5dfd7d03c554dcaf4f592e'],
    [231, '14794efc598641d210d60a11abf0923749dbdb188a2c7f2e39975d70784679bf']]);
  for (const [worldVersion, digest] of expected) {
    let state = W.createOpenWorldV225('foot', { worldVersion, companions });
    for (let tick = 0; tick < 720; tick++) state = W.stepOpenWorldV225(state, {
      ...idle, throttle: tick < 360 ? 1 : 0, steer: tick >= 180 && tick < 480 ? 1 : 0, brake: tick >= 360,
    }).state;
    assert.equal(createHash('sha256').update(JSON.stringify(state)).digest('hex'), digest);
    assert.equal(state.companionMotionVersion, undefined);
  }
});
