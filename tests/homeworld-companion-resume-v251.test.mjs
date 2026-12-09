import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const W = qa.load('app/game/systems/homeworldOpenWorldV225.ts');
const R = qa.load('app/game/systems/homeworldCompanionResumeV251.ts');
const C = qa.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const S = qa.load('app/game/save.ts');
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const companions = [{ kind: 'recruit', id: 'vek', name: 'Vek', bond: 100 }];
const setup = { worldVersion: 231, companions, convoy: null, expeditions: [] };
const origin = { energy: 100, condition: 100 };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('V251: a legacy resume preserves its remembered group positions and begins no new history until a live input', () => {
  const legacy = W.replayOpenTravelV227('foot', origin, setup, [[1, 0, 0, 100]]);
  const before = structuredClone(legacy);
  assert.equal(legacy.companionMotionVersion, undefined);
  assert.equal(R.needsCompanionResumeV251(legacy), true);
  const upgraded = R.resumeCompanionMotionV251(legacy);
  assert.deepEqual(legacy, before);
  assert.equal(upgraded.tick, legacy.tick);
  assert.equal(upgraded.companionMotionVersion, 246);
  assert.deepEqual(upgraded.companions.map(({ x, y, id }) => ({ x, y, id })), legacy.companions.map(({ x, y, id }) => ({ x, y, id })));
  assert.deepEqual(upgraded.companionTrailV246.head, { x: legacy.x, y: legacy.y, distance: 0 });
  assert.equal(upgraded.companions[0].motionV246.speed, 0);
  assert.equal(upgraded.companions[0].motionV246.heading, Math.PI / 2, 'legacy held facing is preserved until actual movement');
  assert.equal(R.resumeCompanionMotionV251(upgraded), upgraded, 'transition is idempotent');
});

test('V251: the appended transition and following movement replay exactly after legacy steps', () => {
  const segments = [[1, 0, 0, 100], [0, 1, 1, 60]];
  const oldHistory = structuredClone(segments);
  let live = W.replayOpenTravelV227('foot', origin, setup, segments);
  const initialGroup = structuredClone(live.companions);
  const first = { ...idle, steer: 1, resumeCompanionMotionV251: true };
  W.encodeTravelInputV227(segments, first);
  live = W.stepOpenWorldV225(live, first).state;
  assert.deepEqual(live.companions.map(({ x, y }) => ({ x, y })), initialGroup.map(({ x, y }) => ({ x, y })));
  assert.deepEqual(segments.slice(0, oldHistory.length), oldHistory, 'old commands remain byte-for-byte identical');
  assert.equal(segments[oldHistory.length][2], R.COMPANION_RESUME_FLAG_V251);
  for (let i = 0; i < 300; i++) {
    const input = { ...idle, throttle: i < 180 ? 1 : 0, steer: i > 90 && i < 180 ? -1 : 0, brake: i >= 180 };
    W.encodeTravelInputV227(segments, input);
    const previous = live;
    live = W.stepOpenWorldV225(live, input).state;
    assert.ok(distance(live.companions[0], previous.companions[0]) <= 315 / 60 + 1e-8, 'no teleport during recovery');
  }
  assert.equal(W.validTravelSegmentsV227(segments, setup), true);
  assert.deepEqual(W.replayOpenTravelV227('foot', origin, setup, segments), live);
});

test('V251: command bits cannot acquire unrelated mobility, combat or narrative permissions', () => {
  const bit = R.COMPANION_RESUME_FLAG_V251;
  assert.equal(W.validTravelSegmentsV227([[0, 0, bit, 1]], setup), true);
  for (const flags of [64, 128, 256, 512, 1024, 2048, 3072, 8192, 40, 56]) {
    assert.equal(W.validTravelSegmentsV227([[0, 0, flags, 1]], setup), false, 'reject flags ' + flags);
    assert.equal(W.validTravelSegmentsV227([[0, 0, bit | flags, 1]], setup), false, 'transition does not enable flags ' + flags);
  }
  assert.equal(W.validTravelSegmentsV227([[0, 0, bit, 1]], { ...setup, worldVersion: 225 }), false);
  assert.equal(W.validTravelSegmentsV227([[0, 0, bit, 1]], { ...setup, companionMotionVersion: 246 }), false);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 2 ** 32, 1]], setup), false, 'no bitwise truncation of invalid integers');
});

test('V251: migration waits outside instances and never restarts a completed or empty outing', () => {
  const legacy = W.replayOpenTravelV227('foot', origin, setup, []);
  for (const state of [{ ...legacy, health: 0 }, { ...legacy, companions: [] },
    { ...legacy, worldVersion: 225 }, { ...legacy, instancesV241: { activeZoneId: 'room' } }]) {
    assert.equal(R.needsCompanionResumeV251(state), false);
    assert.equal(R.resumeCompanionMotionV251(state), state);
  }
});

test('V251: checkpoint writes, matching and settlement keep the immutable departure and run identity', () => {
  const save = S.defaultSave('2026-12-08T16:00:00.000Z');
  save.clanShipOperations = { ...save.clanShipOperations, recruitedNpcIds: ['ash-scar'] };
  const baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false });
  assert.equal(baseline.setup.companions.length, 1);
  const start = C.newTraversalCheckpointV236(baseline, 'run-resume-v251', 'lease-resume-v251');
  const values = new Map(), storage = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  assert.equal(C.writeTraversalCheckpointV236(start, null, storage).persisted, true);
  const historic = { ...start, sequence: 1, segments: [[0, 1, 0, 30]] };
  assert.equal(C.writeTraversalCheckpointV236(historic, start, storage).persisted, true);
  const resumed = C.resumeTraversalCheckpointV236(historic);
  assert.equal(resumed.state.companionMotionVersion, undefined);
  const input = { ...idle, resumeCompanionMotionV251: R.needsCompanionResumeV251(resumed.state) };
  W.encodeTravelInputV227(resumed.segments, input);
  const next = { ...historic, sequence: 2, segments: resumed.segments };
  assert.equal(C.writeTraversalCheckpointV236(next, historic, storage).persisted, true);
  assert.equal(C.traversalBaselineMatchesV236(next, save), true);
  assert.deepEqual(next.baseline, start.baseline);
  assert.equal(next.runId, start.runId);
  assert.deepEqual(C.resumeTraversalCheckpointV236(next).state, W.stepOpenWorldV225(resumed.state, input).state);
  assert.equal(C.planTraversalReturnV236(save, next).accepted, true);
  assert.equal(historic.segments.length, 1);
});
