import assert from 'node:assert/strict';
import test from 'node:test';
import {createIslesFrameSchedulerV277, ISLES_LONG_FRAME_MS_V277} from '../app/game/isles/islesFrameSchedulerV277.ts';

function host() {
  let next = 0;
  const frames = new Map(), tasks = new Map(), cancelled = [], requested = [];
  const driver = {
    requestFrame(callback) { const handle = next++; frames.set(handle, callback); requested.push(handle); return handle; },
    cancelFrame(handle) { cancelled.push(['frame', handle]); frames.delete(handle); },
    defer(callback) { const handle = next++; tasks.set(handle, callback); return handle; },
    cancelDeferred(handle) { cancelled.push(['task', handle]); tasks.delete(handle); },
  };
  const fire = (queue, value) => { const [handle, callback] = queue.entries().next().value; queue.delete(handle); callback(value); };
  return {driver, frames, tasks, requested, cancelled, frame: timestamp => fire(frames, timestamp), task: () => fire(tasks)};
}

test('ordinary frames keep native RAF timestamps and do not add a timer', () => {
  const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver), seen = [];
  const frame = timestamp => { seen.push(timestamp); if (seen.length < 3) scheduler.schedule(frame, 7); };
  scheduler.schedule(frame);
  for (const timestamp of [1024.25, 1040.9, 1057.55]) h.frame(timestamp);
  assert.deepEqual(seen, [1024.25, 1040.9, 1057.55]);
  assert.equal(h.tasks.size, 0); assert.equal(h.frames.size, 0); assert.deepEqual(h.cancelled, []);
  scheduler.dispose();
});

test('a slow draw permits a host task before requesting its next frame', () => {
  const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver), events = [];
  scheduler.schedule(timestamp => events.push(['render', timestamp]), 217);
  assert.equal(h.frames.size, 0); assert.equal(h.tasks.size, 1);
  // This boundary lets an already queued input/network task run. Real browser
  // latency is verified separately; the fake host claims no timing guarantee.
  events.push(['network', 'received']); h.task();
  assert.equal(h.frames.size, 1); assert.equal(h.tasks.size, 0);
  h.frame(1400.75);
  assert.deepEqual(events, [['network', 'received'], ['render', 1400.75]]);
  scheduler.dispose();
});

test('a completed long frame does not keep slowing subsequent ordinary frames', () => {
  const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver), seen = [];
  scheduler.schedule(timestamp => { seen.push(timestamp); scheduler.schedule(next => seen.push(next), 12); }, 80);
  h.task(); h.frame(200); assert.equal(h.tasks.size, 0); assert.equal(h.frames.size, 1);
  h.frame(216); assert.deepEqual(seen, [200, 216]); scheduler.dispose();
});

test('scene exit cancels a deferred draw, including a callback already dequeued by the host', () => {
  const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver);
  scheduler.schedule(() => assert.fail('disposed scene rendered'), 90);
  const staleTask = [...h.tasks.values()][0];
  scheduler.dispose(); scheduler.dispose(); staleTask(); scheduler.schedule(() => assert.fail('resurrection'));
  assert.deepEqual(h.cancelled, [['task', 0]]); assert.equal(h.frames.size, 0); assert.equal(h.tasks.size, 0);
});

test('scene exit also rejects a cancelled RAF delivered after teardown', () => {
  const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver);
  scheduler.schedule(() => assert.fail('disposed scene rendered'));
  const staleFrame = [...h.frames.values()][0];
  scheduler.dispose(); staleFrame(300);
  assert.deepEqual(h.cancelled, [['frame', 0]]); assert.equal(h.tasks.size, 0);
});

test('replacing a pending schedule leaves one owner and rejects its old task', () => {
  const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver), seen = [];
  scheduler.schedule(() => assert.fail('obsolete callback'), 60);
  const staleTask = [...h.tasks.values()][0];
  scheduler.schedule(timestamp => seen.push(timestamp)); staleTask();
  assert.equal(h.frames.size, 1); assert.equal(h.tasks.size, 0); h.frame(500);
  assert.deepEqual(seen, [500]); assert.deepEqual(h.cancelled, [['task', 0]]); scheduler.dispose();
});

test('the authored long-frame threshold is strict and invalid measurements do not invent delays', () => {
  for (const work of [0, -1, 16.7, ISLES_LONG_FRAME_MS_V277, NaN, Infinity]) {
    const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver);
    scheduler.schedule(() => {}, work); assert.equal(h.tasks.size, 0); assert.equal(h.frames.size, 1); scheduler.dispose();
  }
  const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver);
  scheduler.schedule(() => {}, ISLES_LONG_FRAME_MS_V277 + .01);
  assert.equal(h.frames.size, 0); assert.equal(h.tasks.size, 1); scheduler.dispose();
});
