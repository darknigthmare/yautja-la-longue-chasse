import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createBiomaskGroundColliderV4, sweepBiomaskGroundV4,
  measureBiomaskAlphaBoundsV4, placeBiomaskAlphaBoundsV4,
} from '../app/game/biomaskGroundContactV4.ts';
import {
  biomaskGroundMatrixV1, biomaskLifecycleSfxV1, biomaskSourceGripV1,
} from '../app/game/biomaskPresentationV1.ts';
import { solveHunterRig, transformPoint } from '../app/game/hunterRig.ts';
import {
  biomaskLifecycleProfileV1, biomaskOnlineV1, commandBiomaskV1, createBiomaskLifecycleV1,
  damageBiomaskV1, damageGroundBiomaskV4, normalizeBiomaskLifecycleV1, stepBiomaskV1,
} from '../app/game/systems/biomaskLifecycleV1.ts';

const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const frame = solveHunterRig({ pose: 'idle', facing: 1, phase: 0, scale: 1 });
const actor = { x: 100, y: 200, alive: true, grounded: true, facing: 1, dropPosition: { x: 100, y: 200 } };
const near = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) <= epsilon, `${a} ≠ ${b}`);
const pointNear = (a, b) => { near(a.x, b.x); near(a.y, b.y); };
const events = result => result.events.map(event => event.type);
const tick = (state, delta) => stepBiomaskV1(state, delta, actor).state;
const command = (state, type) => {
  const result = commandBiomaskV1(state, { type }, actor);
  assert.equal(result.accepted, true, result.reason);
  return result.state;
};
const ground = (maskId = 'jungle') => tick(command(createBiomaskLifecycleV1(maskId), 'drop'), 5);
const roundtrip = state => {
  const restored = normalizeBiomaskLifecycleV1(JSON.parse(JSON.stringify(state)), state.maskId);
  assert.deepEqual(restored, state);
  return restored;
};
const strike = (state, amount, overrides = {}) => damageGroundBiomaskV4(state,
  { amount, maskId: state.maskId, ground: state.ground, ...overrides });
// The ground rotation is deliberately cancelled for analytic sweep expectations.
const squareAttachment = { placement: { x: 0, y: 0, width: 20, height: 10 }, grip: { x: 0, y: 0 },
  matrix: { a: Math.cos(.32), b: -Math.sin(.32), c: Math.sin(.32), d: Math.cos(.32), e: 0, f: 0 } };
const box = () => createBiomaskGroundColliderV4(frame, ground(), squareAttachment);

test('alpha bounds measure occupied pixel edges and leave source RGBA untouched', () => {
  const rgba = new Uint8ClampedArray(8 * 6 * 4);
  rgba[(1 * 8 + 2) * 4 + 3] = 17;
  rgba[(4 * 8 + 6) * 4 + 3] = 255;
  rgba[3] = 16;
  const before = rgba.slice();
  assert.deepEqual(measureBiomaskAlphaBoundsV4(rgba, 8, 6), { x: 2, y: 1, width: 5, height: 4 });
  assert.deepEqual(rgba, before);
  assert.equal(measureBiomaskAlphaBoundsV4(new Uint8ClampedArray(16), 2, 2), null);
  for (const [width, height] of [[0, 6], [8, 0], [8.2, 6], [NaN, 6], [8, Infinity], [7, 6]]) {
    assert.equal(measureBiomaskAlphaBoundsV4(rgba, width, height), null);
  }
});

test('native image pixels map into the renderer placement, including offset full plates', () => {
  assert.deepEqual(placeBiomaskAlphaBoundsV4({ x: 40, y: 20, width: 80, height: 60 }, 200, 100,
    { x: 107, y: 15, width: 80, height: 90 }), { x: 123, y: 33, width: 32, height: 54 });
  assert.deepEqual(placeBiomaskAlphaBoundsV4({ x: 78, y: 17, width: 80, height: 82 }, 256, 384,
    { x: 29, y: 2, width: 256, height: 384 }), { x: 107, y: 19, width: 80, height: 82 });
  assert.equal(placeBiomaskAlphaBoundsV4({ x: -1, y: 0, width: 10, height: 10 }, 20, 20, squareAttachment.placement), null);
  assert.equal(placeBiomaskAlphaBoundsV4({ x: 0, y: 0, width: 21, height: 10 }, 20, 20, squareAttachment.placement), null);
  assert.equal(placeBiomaskAlphaBoundsV4({ x: 0, y: 0, width: 10, height: 10 }, 0, 20, squareAttachment.placement), null);
});

test('full-canvas transparent padding is never a fallback collider and empty compact art is refused', () => {
  const full = { matrix: identity, placement: { x: 0, y: 0, width: 256, height: 384 } };
  assert.equal(createBiomaskGroundColliderV4(frame, ground(), full), null);
  assert.equal(createBiomaskGroundColliderV4(frame, ground(), squareAttachment, null), null);
  const source = { x: 112, y: 20, width: 67, height: 70 };
  const collider = createBiomaskGroundColliderV4(frame, ground(), full, source);
  assert.ok(collider);
  assert.deepEqual(collider.sourceBounds, source);
  assert.ok(collider.bounds.width < 100 && collider.bounds.height < 100);
  assert.equal(createBiomaskGroundColliderV4(frame, ground(), full, { ...source, x: 240 }), null);
});

test('ground collider follows the real ground fit once, at each scale and facing', () => {
  const attachment = { placement: { x: 107, y: 15, width: 79, height: 88 },
    matrix: { a: 1.07, b: .09, c: -.04, d: .88, e: -5, f: 3 } };
  for (const facing of [-1, 1]) for (const scale of [.25, .6, 1, 1.4]) {
    const rig = solveHunterRig({ pose: 'idle', facing, phase: 0, scale, worldX: 325, worldY: 72 });
    const state = ground();
    const expected = biomaskGroundMatrixV1(rig, state.ground, attachment);
    const collider = createBiomaskGroundColliderV4(rig, state, attachment);
    assert.deepEqual(collider.matrix, expected);
    pointNear(transformPoint(collider.matrix, biomaskSourceGripV1(attachment)), state.ground);
    pointNear(collider.corners[0], transformPoint(expected, { x: 107, y: 15 }));
    pointNear(collider.corners[2], transformPoint(expected, { x: 186, y: 103 }));
    near(Math.hypot(collider.corners[1].x - collider.corners[0].x,
      collider.corners[1].y - collider.corners[0].y), 79 * scale * Math.hypot(1.07, .09));
    assert.deepEqual(state, ground());
  }
});

test('no physical collider exists while worn or stowed, but the broken ground shell remains solid', () => {
  for (const state of [null, createBiomaskLifecycleV1('jungle'), createBiomaskLifecycleV1('jungle', false)]) {
    assert.equal(createBiomaskGroundColliderV4(frame, state, squareAttachment), null);
  }
  const broken = strike(ground(), 100).state;
  assert.ok(createBiomaskGroundColliderV4(frame, broken, squareAttachment));
  assert.equal(createBiomaskGroundColliderV4(frame, broken, { ...squareAttachment,
    matrix: { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0 } }), null);
});

test('fast crossing returns the first contact with the actual square projectile radius', () => {
  const collider = box();
  const contact = sweepBiomaskGroundV4({ x: 0, y: 205 }, { x: 200, y: 205 }, 2, collider);
  near(contact.time, .49);
  pointNear(contact.point, { x: 98, y: 205 });
  pointNear(contact.normal, { x: -1, y: 0 });
  assert.deepEqual(contact.ground, { x: 100, y: 200 });
  assert.equal(contact.maskId, 'jungle');
  const secondHalf = sweepBiomaskGroundV4({ x: 60, y: 205 }, { x: 200, y: 205 }, 2, collider);
  near(.3 + .7 * secondHalf.time, contact.time);
  assert.equal(sweepBiomaskGroundV4({ x: 0, y: 190 }, { x: 200, y: 190 }, 2, collider), null);
  assert.ok(sweepBiomaskGroundV4({ x: 99, y: 199 }, { x: 99, y: 199 }, 1, collider),
    'the existing projectile is a square, not a circle with a smaller diagonal footprint');
});

test('rotated silhouette bounds do not acquire the empty corners of their world AABB', () => {
  const rotated = createBiomaskGroundColliderV4(frame, ground(), { ...squareAttachment, matrix: identity });
  const emptyCorner = { x: rotated.bounds.x + .01, y: rotated.bounds.y + .01 };
  assert.equal(sweepBiomaskGroundV4(emptyCorner, emptyCorner, 0, rotated), null);
  const centre = transformPoint(rotated.matrix, { x: 10, y: 5 });
  assert.equal(sweepBiomaskGroundV4(centre, centre, 0, rotated).time, 0);
});

test('earlier cover/body and exact ties exclude mask contact; end-of-step contact is retained otherwise', () => {
  const from = { x: 0, y: 205 }, to = { x: 200, y: 205 }, collider = box();
  const actual = sweepBiomaskGroundV4(from, to, 0, collider);
  assert.equal(sweepBiomaskGroundV4(from, to, 0, collider, actual.time - .01), null);
  assert.equal(sweepBiomaskGroundV4(from, to, 0, collider, actual.time), null);
  assert.ok(sweepBiomaskGroundV4(from, to, 0, collider, actual.time + .01));
  const end = sweepBiomaskGroundV4({ x: 80, y: 205 }, { x: 100, y: 205 }, 0, collider);
  near(end.time, 1);
  assert.equal(sweepBiomaskGroundV4({ x: 80, y: 205 }, { x: 100, y: 205 }, 0, collider, 1), null);
});

test('invalid sweep values cannot produce a hit or alter the saved object', () => {
  const collider = box(), from = { x: 0, y: 205 }, to = { x: 200, y: 205 };
  for (const radius of [-1, NaN, Infinity]) assert.equal(sweepBiomaskGroundV4(from, to, radius, collider), null);
  for (const limit of [0, -1, NaN, -Infinity]) assert.equal(sweepBiomaskGroundV4(from, to, 2, collider, limit), null);
  assert.equal(sweepBiomaskGroundV4({ x: NaN, y: 205 }, to, 2, collider), null);
  assert.equal(sweepBiomaskGroundV4(from, { x: Infinity, y: 205 }, 2, collider), null);
  assert.equal(sweepBiomaskGroundV4(from, to, 2, null), null);
});

test('a ground impact reduces the same item only, without modifying an operation or actor health', () => {
  const original = ground();
  const output = strike(original, 27.5);
  assert.equal(output.accepted, true);
  assert.equal(original.condition, 100);
  assert.equal(output.state.condition, 72.5);
  assert.deepEqual({ ...output.state, condition: 100 }, original);
  assert.deepEqual(events(output), ['ground-damage']);
  assert.deepEqual(output.events[0], { type: 'ground-damage', at: 0, x: 100, y: 200 });
  assert.equal(biomaskOnlineV1(output.state), false);
  roundtrip(output.state);
});

test('broken ground shell remains recoverable and repeated impacts never repeat its failure', () => {
  const broken = strike(ground(), 150);
  assert.deepEqual(events(broken), ['ground-damage', 'ground-failure']);
  assert.equal(broken.state.condition, 0);
  assert.equal(broken.state.location, 'ground');
  assert.equal(broken.state.operation, null);
  const again = strike(roundtrip(broken.state), 15);
  assert.deepEqual(events(again), ['ground-damage']);
  assert.equal(again.state.condition, 0);
  const recovered = tick(command(again.state, 'recover'), 2);
  assert.equal(recovered.location, 'stowed');
  assert.equal(recovered.condition, 0);
  assert.equal(recovered.maskId, broken.state.maskId);
  assert.equal(commandBiomaskV1(recovered, { type: 'equip' }, actor).reason, 'broken');
  assert.deepEqual(events(strike(broken.state, 0)), []);
});

test('ground damage rejects a stale identity, moved item, invalid amount or transferred item', () => {
  const state = ground();
  for (const amount of [-1, NaN, Infinity, -Infinity]) {
    const output = strike(state, amount);
    assert.equal(output.reason, 'invalid-damage');
    assert.strictEqual(output.state, state);
    assert.deepEqual(output.events, []);
  }
  assert.equal(strike(state, 20, { maskId: 'feral' }).reason, 'unavailable');
  for (const point of [{ x: 101, y: 200 }, { x: 100, y: 201 }, { x: NaN, y: 200 }, null]) {
    const output = strike(state, 20, { ground: point });
    assert.equal(output.reason, 'invalid-position');
    assert.strictEqual(output.state, state);
  }
  for (const carried of [createBiomaskLifecycleV1('jungle'), createBiomaskLifecycleV1('jungle', false)]) {
    assert.equal(strike(carried, 50, { ground: state.ground }).reason, 'not-on-ground');
  }
});

test('pickup boundary uses physical transfer: the item can break before the hand takes it, never after', () => {
  const before = tick(command(ground(), 'recover'), .47);
  const collider = createBiomaskGroundColliderV4(frame, before, squareAttachment);
  const contact = sweepBiomaskGroundV4({ x: 0, y: 205 }, { x: 200, y: 205 }, 0, collider);
  const broken = damageGroundBiomaskV4(before, { amount: 100, maskId: contact.maskId, ground: contact.ground });
  assert.equal(broken.state.operation.elapsed, .47);
  assert.equal(broken.state.operation.kind, 'recover');
  assert.equal(broken.state.operation.forced, false);
  roundtrip(broken.state);
  const transferred = tick(broken.state, .01);
  assert.equal(transferred.location, 'stowed');
  assert.equal(transferred.condition, 0);
  assert.equal(createBiomaskGroundColliderV4(frame, transferred, squareAttachment), null);
  const stale = damageGroundBiomaskV4(transferred, { amount: 20, maskId: contact.maskId, ground: contact.ground });
  assert.equal(stale.reason, 'not-on-ground');
  assert.strictEqual(stale.state, transferred);
});

test('the release boundary admits damage during the remaining drop animation, for Classic and Feral', () => {
  for (const maskId of ['jungle', 'feral', 'wolf']) {
    const profile = biomaskLifecycleProfileV1(maskId);
    const begun = command(createBiomaskLifecycleV1(maskId), 'drop');
    const held = tick(begun, profile.remove.release - .001);
    assert.equal(createBiomaskGroundColliderV4(frame, held, squareAttachment), null);
    const released = tick(begun, profile.remove.release);
    assert.ok(createBiomaskGroundColliderV4(frame, released, squareAttachment));
    const output = strike(released, 100);
    assert.deepEqual(output.state.operation, released.operation);
    assert.equal(output.state.operation.forced, false);
    assert.deepEqual(events(output), ['ground-damage', 'ground-failure']);
    const finished = stepBiomaskV1(roundtrip(output.state), 2, actor);
    assert.equal(finished.state.location, 'ground');
    assert.equal(finished.state.condition, 0);
    assert.deepEqual(finished.events, []);
  }
});

test('paused recovery and serialized cursor keep condition and emit no repeated impact at resume', () => {
  const initial = strike(tick(command(ground(), 'recover'), .25), 31).state;
  const paused = stepBiomaskV1(initial, 0, actor);
  assert.strictEqual(paused.state, initial);
  assert.deepEqual(paused.events, []);
  const resumed = stepBiomaskV1(roundtrip(paused.state), .24, actor);
  assert.equal(resumed.state.location, 'stowed');
  assert.equal(resumed.state.condition, 69);
  assert.deepEqual(events(resumed), ['pickup']);
  assert.equal(tick(resumed.state, 2).operation, null);
});

test('ground events use physical cues and the worn head-hit contract remains separate', () => {
  assert.equal(biomaskLifecycleSfxV1({ type: 'ground-damage' }), 'mask-damage');
  assert.equal(biomaskLifecycleSfxV1({ type: 'ground-failure' }), 'mask-ground');
  assert.equal(biomaskLifecycleSfxV1({ type: 'failure' }), 'mask-failure');
  const deposited = ground();
  assert.equal(damageBiomaskV1(deposited, { amount: 100, hit: 'head' }, actor).reason, 'not-worn');
  const worn = damageBiomaskV1(createBiomaskLifecycleV1('jungle'), { amount: 100, hit: 'head' }, actor);
  assert.deepEqual(events(worn), ['impact', 'failure']);
  assert.equal(worn.state.operation.forced, true);
  assert.equal(worn.state.location, 'worn');
});
