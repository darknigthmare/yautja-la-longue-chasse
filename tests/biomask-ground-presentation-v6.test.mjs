import assert from 'node:assert/strict';
import test from 'node:test';
import {
  biomaskGroundMatrixV1, biomaskObjectMatrixV1, biomaskSourceGripV1,
  sampleBiomaskPresentationV1, solveBiomaskRigV1,
} from '../app/game/biomaskPresentationV1.ts';
import { createBiomaskGroundColliderV4, sweepBiomaskGroundV4 } from '../app/game/biomaskGroundContactV4.ts';
import { solveHunterRig, transformPoint } from '../app/game/hunterRig.ts';
import {
  biomaskLifecycleProfileV1, commandBiomaskV1, normalizeBiomaskLifecycleV1, stepBiomaskV1,
} from '../app/game/systems/biomaskLifecycleV1.ts';

const near = (a, b, label = '', epsilon = 1e-8) => assert.ok(Math.abs(a - b) <= epsilon, `${label}: ${a} != ${b}`);
const pointNear = (a, b, label = '') => { near(a.x, b.x, `${label}/x`); near(a.y, b.y, `${label}/y`); };
const motion = (angle, lift = 0) => ({ version: 6, vx: 0, vy: 0, lift, vz: 0, angle, spin: 0, age: 0, remainder: 0 });
const fit = { placement: { x: 107, y: 15, width: 79, height: 88 },
  matrix: { a: 1.08, b: .03, c: -.02, d: .91, e: -4, f: 3 } };
const corners = box => [
  { x: box.x, y: box.y }, { x: box.x + box.width, y: box.y },
  { x: box.x + box.width, y: box.y + box.height }, { x: box.x, y: box.y + box.height },
];
const groundMask = (ground, angle, lift = 0) => ({ version: 1, maskId: 'jungle', location: 'ground',
  condition: 35, ground, operation: null, groundMotionV6: motion(angle, lift) });

test('ground roll is a world rotation about the source rim and lift stays in world pixels', () => {
  const ground = { x: 250, y: 160 };
  for (const facing of [-1, 1]) for (const scale of [.3, .7, 1.3]) for (const angle of [-1.1, 0, .8]) {
    const frame = solveHunterRig({ pose: 'idle', facing, phase: 0, scale });
    const original = biomaskGroundMatrixV1(frame, ground, fit);
    const lifted = biomaskGroundMatrixV1(frame, ground, fit, { angle, lift: 23 });
    pointNear(transformPoint(lifted, biomaskSourceGripV1(fit)), { x: ground.x, y: ground.y - 23 }, 'lift is not scaled');
    for (const corner of corners(fit.placement)) {
      const old = transformPoint(original, corner), x = old.x - ground.x, y = old.y - ground.y;
      pointNear(transformPoint(lifted, corner), {
        x: ground.x + Math.cos(angle) * x - Math.sin(angle) * y,
        y: ground.y - 23 + Math.sin(angle) * x + Math.cos(angle) * y,
      }, `world rotation ${facing}/${scale}/${angle}`);
    }
    assert.deepEqual(biomaskGroundMatrixV1(frame, ground, fit, { angle: 0, lift: 0 }), original);
  }
});

test('Hunt collider corners follow the exact lifted native matrix without moving its identity anchor', () => {
  const frame = solveHunterRig({ pose: 'idle', facing: 1, phase: 0, scale: .65 });
  const ground = { x: 83, y: 171 }, alpha = { x: 115, y: 23, width: 62, height: 68 };
  for (const angle of [-Math.PI / 2, -.3, 0, Math.PI / 2]) for (const lift of [0, 17, 48]) {
    const mask = groundMask(ground, angle, lift), before = structuredClone(mask);
    const collider = createBiomaskGroundColliderV4(frame, mask, fit, alpha);
    assert.ok(collider);
    const drawn = biomaskGroundMatrixV1(frame, ground, fit, mask.groundMotionV6);
    assert.deepEqual(collider.matrix, drawn);
    assert.deepEqual(collider.ground, ground);
    assert.notEqual(collider.ground, ground);
    corners(alpha).forEach((corner, index) => pointNear(collider.corners[index], transformPoint(drawn, corner)));
    assert.deepEqual(collider.sourceBounds, alpha);
    assert.deepEqual(mask, before, 'a contact query cannot advance or edit the physical item');
    const center = transformPoint(drawn, { x: alpha.x + alpha.width / 2, y: alpha.y + alpha.height / 2 });
    const hit = sweepBiomaskGroundV4({ x: center.x - 100, y: center.y }, { x: center.x + 100, y: center.y }, 0, collider);
    assert.ok(hit);
    assert.deepEqual(hit.ground, ground, 'damage guard keeps the terrain anchor, not the airborne centre');
  }
});

test('a lifted mask is hittable at its drawn altitude and no longer intercepts its old silhouette', () => {
  const angle = -.32, c = Math.cos(angle), s = Math.sin(angle);
  const small = { placement: { x: 0, y: 0, width: 20, height: 10 }, grip: { x: 0, y: 0 },
    matrix: { a: c, b: s, c: -s, d: c, e: 0, f: 0 } };
  const frame = solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
  const collider = createBiomaskGroundColliderV4(frame, groundMask({ x: 100, y: 200 }, 0, 40), small);
  assert.equal(sweepBiomaskGroundV4({ x: 50, y: 205 }, { x: 150, y: 205 }, 0, collider), null);
  const hit = sweepBiomaskGroundV4({ x: 50, y: 165 }, { x: 150, y: 165 }, 0, collider);
  assert.ok(hit); near(hit.time, .5);
  assert.deepEqual(hit.ground, { x: 100, y: 200 });
});

test('pickup preserves every fitted pixel from the canonical ground pose in either hunter facing', () => {
  for (const facing of [-1, 1]) for (const scale of [.3, .7, 1]) for (const angle of [-2.2, 0, 1.3]) {
    const input = { pose: 'idle', facing, phase: 0, scale, worldX: 225, worldY: 160 };
    const standing = solveHunterRig(input), ground = { x: standing.bones.root.e + 24 * scale * facing, y: standing.bones.root.f };
    const context = { ...ground, alive: true, grounded: true, facing };
    const initial = groundMask(ground, angle), command = commandBiomaskV1(initial, { type: 'recover' }, context);
    assert.equal(command.accepted, true, command.reason);
    assert.equal(command.state.operation.groundAngleV6, angle);
    const pickup = biomaskLifecycleProfileV1(initial.maskId).recover.pickup;
    const result = stepBiomaskV1(command.state, pickup, context);
    assert.equal(result.state.location, 'stowed');
    assert.equal(result.state.groundMotionV6, undefined, 'motion ownership ends at pickup');
    const restored = normalizeBiomaskLifecycleV1(JSON.parse(JSON.stringify(result.state)));
    assert.deepEqual(restored, result.state);
    const sample = sampleBiomaskPresentationV1(restored), frame = solveBiomaskRigV1(input, sample, undefined, fit);
    assert.equal(sample.groundAngleV6, angle);
    assert.equal(sample.drawCarried, true);
    pointNear(frame.anchors.handGrip, ground, 'actual palm at pickup');
    const actualGroundFrame = solveHunterRig({ ...input, facing: 1 });
    const onGround = biomaskGroundMatrixV1(actualGroundFrame, ground, fit, initial.groundMotionV6);
    const carried = biomaskObjectMatrixV1(frame, sample, fit);
    for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) near(carried[key], onGround[key], `${facing}/${scale}/${angle}/${key}`);
    for (const corner of corners(fit.placement)) pointNear(transformPoint(carried, corner), transformPoint(onGround, corner), 'same fitted pixels');
  }
});

test('saved pickup angle stays fixed during reach and eases to storage without a render clock', () => {
  const ground = { x: 220, y: 160 }, initial = groundMask(ground, -2.4);
  const context = { ...ground, alive: true, grounded: true };
  const start = commandBiomaskV1(initial, { type: 'recover' }, context).state;
  const timing = biomaskLifecycleProfileV1(initial.maskId).recover;
  for (const elapsed of [0, .2, timing.pickup - 1e-6]) {
    const state = stepBiomaskV1(start, elapsed, context).state;
    assert.equal(sampleBiomaskPresentationV1(state).groundAngleV6, -2.4);
  }
  let last = 2.4;
  for (let i = 0; i <= 20; i++) {
    const elapsed = timing.pickup + (timing.duration - timing.pickup - .07) * i / 20;
    const state = stepBiomaskV1(start, elapsed, context).state, before = structuredClone(state);
    const a = sampleBiomaskPresentationV1(state), b = sampleBiomaskPresentationV1(state, { reducedMotion: true });
    assert.ok(Math.abs(a.groundAngleV6) <= last + 1e-12);
    assert.equal(a.groundAngleV6, b.groundAngleV6, 'reduced motion cannot reset physical orientation');
    assert.deepEqual(sampleBiomaskPresentationV1(state), a, 'repeated paint is a read-only projection');
    assert.deepEqual(state, before);
    last = Math.abs(a.groundAngleV6);
  }
  near(last, 0);
});
