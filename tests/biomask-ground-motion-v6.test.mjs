import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIOMASK_GROUND_MOTION_V6 as limits,
  impulseBiomaskGroundV6 as impulse,
  isBiomaskGroundMotionDataV6 as readable,
  isBiomaskGroundMotionMovingV6 as moving,
  normalizeBiomaskGroundMotionV6 as restore,
  stepBiomaskGroundMotionV6 as step,
} from '../app/game/biomaskGroundMotionV6.ts';

const origin = { x: 100, y: 200 };
const clear = { resolve: (_from, point) => ({ point }) };
const near = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) <= epsilon, `${a} != ${b}`);
function run(initial, deltas, options = clear) {
  let ground = { ...origin }, motion = structuredClone(initial);
  const contacts = [], frames = [];
  for (const delta of deltas) {
    const result = step(ground, motion, delta, options);
    assert.equal(result.accepted, true);
    assert.equal(readable(result.motion), true);
    ground = result.ground; motion = result.motion;
    contacts.push(...result.contacts); frames.push(result);
  }
  return { ground, motion, contacts, frames };
}
const seconds = (duration, hz = 60) => Array.from({ length: Math.round(duration * hz) }, () => 1 / hz);

test('a material impulse moves the same ground point, hops, rolls, contacts the floor and rests at its new angle', () => {
  const result = run(impulse(null, { x: 1, y: .5 }, 40), seconds(2));
  assert.ok(result.ground.x > origin.x && result.ground.y > origin.y);
  assert.ok(result.frames.some(frame => frame.motion.lift > 0));
  assert.ok(result.contacts.some(contact => contact.kind === 'bounce'));
  assert.ok(result.contacts.some(contact => contact.kind === 'settle'));
  assert.ok(result.contacts.every(contact => contact.intensity > 0 && contact.intensity <= 1));
  assert.equal(moving(result.motion), false);
  assert.notEqual(result.motion.angle, 0); assert.equal(result.motion.lift, 0);
  const asleep = step(result.ground, result.motion, .25, { resolve: () => { throw Error('asleep terrain query'); } });
  assert.equal(asleep.motion, result.motion); assert.equal(asleep.ground, result.ground);
  assert.equal(asleep.changed, false); assert.deepEqual(asleep.contacts, []);
});

test('an ordinary blow clears a full screen pixel, a heavier one hops higher and both stay a small hop', () => {
  const peak = amount => Math.max(...run(impulse(null, { x: 1, y: 0 }, amount), seconds(2)).frames.map(frame => frame.motion.lift));
  const weak = peak(8), ordinary = peak(20), heavy = peak(80);
  assert.ok(weak > 1 && ordinary > weak && heavy > ordinary && heavy < 5, `${weak} / ${ordinary} / ${heavy}`);
});

test('a centred vertical impact hops and rolls without inventing planar displacement', () => {
  let queries = 0;
  const result = run(impulse(null, { x: 0, y: 0 }, 50), seconds(2), {
    resolve: () => { queries++; throw Error('no translation needs terrain sweep'); },
  });
  assert.deepEqual(result.ground, origin);
  assert.ok(result.frames.some(frame => frame.motion.lift > 0));
  assert.notEqual(result.motion.angle, 0); assert.equal(queries, 0); assert.equal(moving(result.motion), false);
});

test('negative and zero material doses, or non-finite directions and doses, leave the original state unchanged', () => {
  const initial = Object.freeze(impulse(null, { x: 1, y: 0 }, 15));
  for (const amount of [0, -1, NaN, Infinity, -Infinity]) assert.equal(impulse(initial, { x: 1, y: 0 }, amount), initial);
  for (const direction of [{ x: NaN, y: 0 }, { x: 1, y: Infinity }, { x: 1e8, y: 0 }]) {
    assert.equal(impulse(initial, direction, 20), initial); assert.equal(impulse(null, direction, 20), null);
  }
});

test('repeated powerful admitted hits remain bounded and never mutate the original state', () => {
  const first = impulse(null, { x: 1, y: 1 }, 100), snapshot = structuredClone(first);
  let result = Object.freeze(first);
  for (let i = 0; i < 80; i++) result = impulse(result, { x: 1, y: 1 }, Number.MAX_VALUE);
  assert.deepEqual(first, snapshot);
  assert.ok(Math.hypot(result.vx, result.vy) <= limits.maxSpeed + 1e-10);
  assert.ok(Math.abs(result.spin) <= limits.maxSpin); assert.ok(result.vz <= 120); assert.ok(readable(result));
  const final = run(result, seconds(4));
  assert.equal(moving(final.motion), false);
  assert.ok(Math.hypot(final.ground.x - origin.x, final.ground.y - origin.y) < 70);
});

test('an admitted wall clips the real point and reflects motion without crossing it', () => {
  const wall = origin.x + 3;
  const result = run(impulse(null, { x: 1, y: 0 }, 60), seconds(2), {
    resolve: (_from, candidate) => candidate.x <= wall ? { point: candidate } : {
      point: { x: wall, y: candidate.y }, blocked: true, normal: { x: -1, y: 0 },
    },
  });
  assert.ok(result.frames.every(frame => frame.ground.x <= wall));
  assert.ok(result.frames.some(frame => frame.motion.vx < 0));
  assert.equal(result.contacts.filter(contact => contact.kind === 'wall').length, 1);
  assert.ok(result.ground.x < wall); assert.equal(moving(result.motion), false);
});

test('a refused ground path stops at the last admitted point without inventing a wall sound', () => {
  const result = step(origin, impulse(null, { x: 1, y: 1 }, 60), 1 / 120, { resolve: () => null });
  assert.deepEqual(result.ground, origin); assert.equal(result.motion.vx, 0); assert.equal(result.motion.vy, 0);
  assert.deepEqual(result.contacts, []); assert.ok(result.motion.lift > 0);
});

test('missing or throwing terrain resolution cannot move a shell or fabricate collision feedback', () => {
  for (const options of [{}, { resolve() { throw Error('terrain not available'); } }]) {
    const result = step(origin, impulse(null, { x: 1, y: 0 }, 50), 1 / 120, options);
    assert.deepEqual(result.ground, origin); assert.equal(result.motion.vx, 0); assert.deepEqual(result.contacts, []);
  }
});

test('invalid or distant terrain correction never teleports the ground anchor', () => {
  for (const point of [{ x: origin.x + 100, y: origin.y }, { x: NaN, y: 1 }, { x: 1, y: Infinity }]) {
    const result = step(origin, impulse(null, { x: 1, y: 0 }, 50), 1 / 120, { resolve: () => ({ point }) });
    assert.deepEqual(result.ground, origin); assert.equal(result.motion.vx, 0); assert.deepEqual(result.contacts, []);
  }
});

test('a side-view floor can provide a small admitted support-height correction', () => {
  const result = step(origin, impulse(null, { x: 1, y: 0 }, 20), 1 / 120, {
    resolve: (_from, candidate) => ({ point: { x: candidate.x, y: origin.y - 2 } }),
  });
  assert.ok(result.ground.x > origin.x); assert.equal(result.ground.y, origin.y - 2); assert.equal(result.motion.vy, 0);
});

test('pause retains both clocks and exact references without collision queries or replayed contacts', () => {
  const motion = impulse(null, { x: 1, y: 0 }, 40), before = structuredClone(motion);
  const result = step(origin, motion, .25, { paused: true, resolve() { throw Error('paused'); } });
  assert.equal(result.motion, motion); assert.equal(result.ground, origin); assert.deepEqual(motion, before);
  assert.deepEqual(result.contacts, []); assert.equal(result.changed, false); assert.equal(result.accepted, true);
});

test('invalid clocks and coordinates are rejected without advancing or invoking terrain', () => {
  const motion = impulse(null, { x: 1, y: 0 }, 40), options = { resolve() { throw Error('invalid input'); } };
  for (const delta of [-1, NaN, Infinity, .25001, 1000]) {
    const result = step(origin, motion, delta, options);
    assert.equal(result.accepted, false); assert.equal(result.reason, 'invalid-clock');
    assert.equal(result.motion, motion); assert.equal(result.ground, origin); assert.deepEqual(result.contacts, []);
  }
  assert.equal(step({ x: Infinity, y: 0 }, motion, .01, options).reason, 'invalid-ground');
});

test('old saves are resting data while supplied corrupt or future motion is explicitly unreadable', () => {
  assert.equal(readable(undefined), true); assert.equal(readable(null), true);
  assert.equal(restore(undefined), null); assert.equal(restore(null), null);
  const good = impulse(null, { x: 1, y: 0 }, 40);
  for (const value of [false, [], {}, { ...good, version: 7 }, { ...good, lift: -1 }, { ...good, lift: 49 },
    { ...good, vx: NaN }, { ...good, vx: 181 }, { ...good, vx: 150, vy: 150 }, { ...good, vz: Infinity },
    { ...good, spin: 9 }, { ...good, angle: Math.PI + .01 }, { ...good, age: -1 }, { ...good, age: 4 },
    { ...good, remainder: limits.step }, { ...good, remainder: -1 }, { ...good, remainder: NaN }]) {
    assert.equal(readable(value), false); assert.equal(restore(value), null);
  }
  const invalid = { ...good, spin: Infinity }, result = step(origin, invalid, 1 / 60, clear);
  assert.equal(result.reason, 'invalid-motion'); assert.equal(result.motion, invalid); assert.deepEqual(result.contacts, []);
  assert.equal(impulse(invalid, { x: 1, y: 0 }, 30), invalid);
});

test('checkpoint readers do not execute accessors or accept class/prototype payloads', () => {
  let reads = 0;
  const getter = { ...impulse(null, { x: 1, y: 0 }, 30) };
  Object.defineProperty(getter, 'vx', { enumerable: true, get() { reads++; return 0; } });
  assert.equal(readable(getter), false); assert.equal(restore(getter), null); assert.equal(reads, 0);
  class Motion { constructor() { Object.assign(this, impulse(null, { x: 1, y: 0 }, 30)); } }
  assert.equal(readable(new Motion()), false);
  assert.equal(readable(Object.assign(Object.create(null), impulse(null, { x: 1, y: 0 }, 30))), true);
});

test('sub-step time survives serialization and advances only when a full physical step is due', () => {
  const motion = impulse(null, { x: 1, y: 0 }, 40), half = step(origin, motion, 1 / 240, clear);
  assert.deepEqual(half.ground, origin); assert.equal(half.motion.lift, 0); near(half.motion.remainder, 1 / 240);
  const resumed = step(half.ground, restore(JSON.parse(JSON.stringify(half.motion))), 1 / 240, clear);
  assert.deepEqual(resumed, step(origin, motion, 1 / 120, clear));
});

test('frame-rate partition and a long frame produce the same physical path to rest', () => {
  const motion = impulse(null, { x: -1, y: .5 }, 70), a = run(motion, seconds(3, 120));
  for (const candidate of [run(motion, seconds(3, 60)), run(motion, seconds(3, 30)), run(motion, Array.from({ length: 12 }, () => .25))]) {
    near(candidate.ground.x, a.ground.x); near(candidate.ground.y, a.ground.y);
    assert.deepEqual(candidate.motion, a.motion); assert.deepEqual(candidate.contacts, a.contacts);
  }
});

test('a mid-flight JSON checkpoint resumes the same remaining trajectory and impact events', () => {
  const first = run(impulse(null, { x: 1, y: -1 }, 80), [.013, .011]);
  assert.ok(first.motion.lift > 0);
  const saved = JSON.parse(JSON.stringify({ ground: first.ground, motion: first.motion })), resumed = restore(saved.motion);
  assert.notEqual(resumed, saved.motion); assert.deepEqual(resumed, first.motion);
  let directGround = first.ground, directMotion = first.motion, restoredGround = saved.ground, restoredMotion = resumed;
  for (const dt of seconds(2)) {
    const direct = step(directGround, directMotion, dt, clear), restored = step(restoredGround, restoredMotion, dt, clear);
    assert.deepEqual(restored, direct);
    directGround = direct.ground; directMotion = direct.motion; restoredGround = restored.ground; restoredMotion = restored.motion;
  }
  assert.equal(moving(restoredMotion), false);
});

test('a restored sleeping shell keeps its last roll and emits no historical bounce', () => {
  const end = run(impulse(null, { x: 1, y: 0 }, 45), seconds(3)), motion = restore(JSON.parse(JSON.stringify(end.motion))), before = structuredClone(motion);
  assert.notEqual(motion.angle, 0);
  for (let i = 0; i < 50; i++) {
    const result = step(end.ground, motion, .25, clear);
    assert.equal(result.changed, false); assert.equal(result.motion, motion); assert.deepEqual(result.contacts, []);
  }
  assert.deepEqual(motion, before);
});

test('a long admitted frame bounds terrain queries and cannot create an unbounded catch-up', () => {
  let queries = 0;
  const result = step(origin, impulse(null, { x: 1, y: 0 }, 100), .25, { resolve: (_from, point) => { queries++; return { point }; } });
  assert.ok(queries > 0 && queries <= 31); assert.ok(result.ground.x - origin.x <= limits.maxSpeed * .25);
  assert.ok(result.motion.remainder >= 0 && result.motion.remainder < limits.step);
});
