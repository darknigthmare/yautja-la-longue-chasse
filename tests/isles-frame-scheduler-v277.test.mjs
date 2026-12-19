import assert from 'node:assert/strict';
import test from 'node:test';
import {createIslesFrameSchedulerV277, createIslesLocalHandshakeV277, islesFrameDriverV277, ISLES_DRAIN_FALLBACK_MS_V277, ISLES_LONG_FRAME_MS_V277} from '../app/game/isles/islesFrameSchedulerV277.ts';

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

const nativeHunter = [{id: 'me', native: true, pose: 'idle'}];

test('local hello starts only in a task after a completed native hunter draw', () => {
  const h = host(), events = [];
  const gate = createIslesLocalHandshakeV277(() => events.push('connect'), () => events.push('resume'), h.driver);
  for (const visuals of [[], [{id: 'me', native: false, pose: 'idle'}], [{id: 'peer', native: true, pose: 'idle'}], [{id: 'me', native: true, pose: null}]]) {
    assert.equal(gate.afterNativeRender(() => visuals), false);
    assert.equal(h.tasks.size, 0);
  }
  assert.equal(gate.afterNativeRender(() => nativeHunter), true);
  assert.deepEqual(events, []);
  assert.equal(h.tasks.size, 1);
  h.task();
  assert.deepEqual(events, ['connect']);
  assert.equal(gate.afterNativeRender(() => nativeHunter), true);
  assert.equal(h.tasks.size, 0);
});

test('local negotiation preserves the last native frame until welcome and resumes one RAF', () => {
  const h = host(), scheduler = createIslesFrameSchedulerV277(h.driver), events = [];
  let rendered = 0;
  const gate = createIslesLocalHandshakeV277(() => events.push('connect'), () => {
    events.push('welcome'); scheduler.schedule(frame);
  }, h.driver);
  const frame = timestamp => {
    rendered++; events.push(['render', timestamp]);
    const visuals = rendered === 1 ? [{id: 'me', native: false, pose: null}] : nativeHunter;
    if (!gate.afterNativeRender(() => visuals)) scheduler.schedule(frame, 7);
  };
  scheduler.schedule(frame); h.frame(100); h.frame(200);
  assert.equal(rendered, 2); assert.equal(h.frames.size, 0); assert.equal(h.tasks.size, 1);
  h.task();
  gate.statusChanged('connecting');
  assert.equal(h.frames.size, 0); assert.equal(h.tasks.size, 0);
  gate.statusChanged('open');
  assert.equal(h.frames.size, 1);
  const scheduled = [...h.frames.keys()];
  gate.statusChanged('open'); gate.statusChanged('closed');
  assert.deepEqual([...h.frames.keys()], scheduled);
  h.frame(300);
  assert.deepEqual(events, [['render', 100], ['render', 200], 'connect', 'welcome', ['render', 300]]);
  assert.equal(h.frames.size, 1);
  assert.equal(h.tasks.size, 0);
  gate.dispose(); scheduler.dispose();
});

test('repeated native frames cannot create a second local connection', () => {
  const h = host();
  let connections = 0, resumes = 0;
  const gate = createIslesLocalHandshakeV277(() => connections++, () => resumes++, h.driver);
  gate.statusChanged('open');
  for (let i = 0; i < 4; i++) assert.equal(gate.afterNativeRender(() => nativeHunter), true);
  assert.equal(h.tasks.size, 1); assert.equal(resumes, 0);
  h.task();
  for (let i = 0; i < 4; i++) gate.afterNativeRender(() => nativeHunter);
  assert.equal(connections, 1); assert.equal(h.tasks.size, 0);
  gate.statusChanged('open');
  assert.equal(gate.afterNativeRender(() => nativeHunter), false);
  assert.equal(connections, 1); assert.equal(resumes, 1); assert.equal(h.tasks.size, 0);
});

test('local rejection or transport failure releases the frame without inventing a retry', () => {
  for (const status of ['full', 'error', 'closed']) {
    const h = host();
    let connections = 0, resumes = 0;
    const gate = createIslesLocalHandshakeV277(() => connections++, () => resumes++, h.driver);
    gate.afterNativeRender(() => nativeHunter); h.task();
    gate.statusChanged(status); gate.statusChanged(status);
    assert.equal(resumes, 1); assert.equal(connections, 1);
    assert.equal(gate.afterNativeRender(() => nativeHunter), false);
    assert.equal(h.tasks.size, 0);
    gate.dispose();
  }
});

test('scene exit before local opening cancels the task and rejects a dequeued callback', () => {
  const h = host();
  const gate = createIslesLocalHandshakeV277(() => assert.fail('disposed scene connected'), () => assert.fail('disposed scene resumed'), h.driver);
  gate.afterNativeRender(() => nativeHunter);
  const staleTask = [...h.tasks.values()][0];
  gate.dispose(); gate.dispose(); staleTask();
  gate.statusChanged('open'); gate.afterNativeRender(() => nativeHunter);
  assert.deepEqual(h.cancelled, [['task', 0]]);
  assert.equal(h.tasks.size, 0); assert.equal(h.frames.size, 0);
});

test('scene exit during local negotiation rejects late welcome and terminal callbacks', () => {
  const h = host();
  let connections = 0;
  const gate = createIslesLocalHandshakeV277(() => connections++, () => assert.fail('disposed scene resumed'), h.driver);
  gate.afterNativeRender(() => nativeHunter); h.task();
  gate.dispose();
  for (const status of ['connecting', 'open', 'full', 'error', 'closed']) gate.statusChanged(status);
  gate.afterNativeRender(() => nativeHunter);
  assert.equal(connections, 1); assert.equal(h.tasks.size, 0); assert.equal(h.frames.size, 0);
});

test('a synchronous local constructor error remains observable and cannot strand the frame gate', () => {
  for (const duringConnect of ['none', 'dispose', 'open']) {
    const h = host(), failure = new Error('WebSocket constructor refused');
    let connections = 0, resumes = 0;
    const gate = createIslesLocalHandshakeV277(() => {
      connections++;
      if (duringConnect === 'dispose') gate.dispose();
      if (duringConnect === 'open') gate.statusChanged('open');
      throw failure;
    }, () => resumes++, h.driver);
    gate.afterNativeRender(() => nativeHunter);
    assert.throws(() => h.task(), actual => actual === failure);
    assert.equal(connections, 1);
    assert.equal(resumes, duringConnect === 'dispose' ? 0 : 1);
    gate.statusChanged('error'); gate.statusChanged('closed'); gate.statusChanged('open');
    assert.equal(gate.afterNativeRender(() => nativeHunter), false);
    assert.equal(resumes, duringConnect === 'dispose' ? 0 : 1);
    assert.equal(h.tasks.size, 0);
    gate.dispose();
  }
});

test('native visuals are read only until the completed native frame arms local opening', () => {
  const h = host();
  let reads = 0;
  const gate = createIslesLocalHandshakeV277(() => {}, () => {}, h.driver);
  assert.equal(gate.afterNativeRender(() => { reads++; return []; }), false);
  assert.equal(gate.afterNativeRender(() => { reads++; return nativeHunter; }), true);
  const obsoleteRead = () => assert.fail('visual projection read after native frame was accepted');
  gate.afterNativeRender(obsoleteRead);
  h.task(); gate.afterNativeRender(obsoleteRead);
  gate.statusChanged('open'); gate.afterNativeRender(obsoleteRead);
  gate.dispose(); gate.afterNativeRender(obsoleteRead);
  assert.equal(reads, 2);
});

/** Fake browser host: background tasks and timers are queued, never timed. */
function browserHost({postTask = true} = {}) {
  let next = 100;
  const frames = new Map(), timers = new Map(), background = [], cleared = [];
  const host = {
    requestAnimationFrame(callback) { const handle = next++; frames.set(handle, callback); return handle; },
    cancelAnimationFrame(handle) { frames.delete(handle); },
    setTimeout(callback, ms) { const handle = next++; timers.set(handle, {callback, ms}); return handle; },
    clearTimeout(handle) { cleared.push(handle); timers.delete(handle); },
  };
  if (postTask) host.scheduler = {postTask(callback, options) {
    const entry = {callback, options}; background.push(entry);
    return new Promise((resolve, reject) => { entry.resolve = resolve; options.signal.addEventListener('abort', () => reject(new Error('aborted'))); });
  }};
  const runTimer = handle => { const timer = timers.get(handle); timers.delete(handle); timer.callback(); };
  const runBackground = () => { const entry = background.shift(); if (!entry.options.signal.aborted) { entry.callback(); entry.resolve(); } };
  return {host, frames, timers, background, cleared, runTimer, runBackground};
}

test('after a slow draw the next frame waits for the drained normal-priority queue', () => {
  const b = browserHost(), scheduler = createIslesFrameSchedulerV277(islesFrameDriverV277(b.host)), seen = [];
  scheduler.schedule(timestamp => seen.push(timestamp), ISLES_LONG_FRAME_MS_V277 + 1);
  assert.equal(b.frames.size, 0);
  assert.equal(b.background.length, 1); assert.equal(b.background[0].options.priority, 'background');
  const [[fallback, timer]] = b.timers; assert.equal(timer.ms, ISLES_DRAIN_FALLBACK_MS_V277);
  b.runBackground();
  assert.equal(b.frames.size, 1); assert.equal(b.timers.size, 0); assert.deepEqual(b.cleared, [fallback]);
  b.frames.values().next().value(2000.5); assert.deepEqual(seen, [2000.5]);
  scheduler.dispose();
});

test('a host that keeps posting tasks cannot stall the draw beyond the bounding timer', () => {
  const b = browserHost(), scheduler = createIslesFrameSchedulerV277(islesFrameDriverV277(b.host));
  scheduler.schedule(() => {}, 400);
  const [[fallback]] = b.timers; b.runTimer(fallback);
  assert.equal(b.frames.size, 1); assert.equal(b.background[0].options.signal.aborted, true);
  b.runBackground(); assert.equal(b.frames.size, 1, 'the aborted background task requests no second frame');
  scheduler.dispose();
});

test('without Prioritized Task Scheduling the driver keeps the 0 ms task boundary', () => {
  const b = browserHost({postTask: false}), scheduler = createIslesFrameSchedulerV277(islesFrameDriverV277(b.host));
  scheduler.schedule(() => {}, 400);
  const [[handle, timer]] = b.timers; assert.equal(timer.ms, 0);
  b.runTimer(handle); assert.equal(b.frames.size, 1);
  scheduler.dispose();
});

test('scene exit cancels both the background yield and its bounding timer', () => {
  const b = browserHost(), scheduler = createIslesFrameSchedulerV277(islesFrameDriverV277(b.host));
  scheduler.schedule(() => {}, 400);
  const [[fallback]] = b.timers;
  scheduler.dispose();
  assert.equal(b.background[0].options.signal.aborted, true); assert.deepEqual(b.cleared, [fallback]);
  b.runBackground(); assert.equal(b.frames.size, 0);
});
