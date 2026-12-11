import assert from "node:assert/strict";
import test from "node:test";
import {
  HUNTER_RIG_BIND_POINTS,
  HUNTER_RIG_BONE_ORDER,
  HUNTER_RIG_CANVAS,
  solveHunterRig,
  transformPoint,
} from "../app/game/hunterRig.ts";
import { casterDeploymentV1, casterShoulderBoneV1, stepCasterServoV1 } from "../app/game/hunterCasterKinematicsV1.ts";

const origin = (frame, bone) => transformPoint(frame.bones[bone], { x: 0, y: 0 });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const close = (actual, expected, label) => assert.ok(distance(actual, expected) < 1e-8,
  `${label}: ${JSON.stringify(actual)} / ${JSON.stringify(expected)}`);
const poseInputs = [
  { pose: "idle", phase: 0.17 },
  { pose: "run", phase: 0.31, speed: 280 },
  { pose: "climb", phase: 0.54 },
  { pose: "extract", phase: 0.67, extractionProgress: 0.67 },
];

test("omitted and fully open caster deployment preserve every previous bind and animation matrix", () => {
  const bind = solveHunterRig({ pose: "idle", facing: 1, phase: 0 });
  for (const [bone, expected] of Object.entries(HUNTER_RIG_BIND_POINTS)) close(origin(bind, bone), expected, bone);
  assert.equal(bind.casterDeployment, undefined);
  assert.equal(bind.casterMountSide, undefined);
  for (const pose of poseInputs) for (const facing of [-1, 1]) {
    const input = { ...pose, facing, aimAngle: facing > 0 ? -0.4 : Math.PI + 0.4,
      recoil: 0.3, rootRotation: 0.1, scale: 0.75, worldX: 70, worldY: -10 };
    const previous = solveHunterRig(input), opened = solveHunterRig({ ...input, casterDeployment: 1 });
    assert.deepEqual(opened.bones, previous.bones);
    assert.deepEqual(opened.localMatrices, previous.localMatrices);
    assert.deepEqual(opened.anchors, previous.anchors);
    assert.equal(opened.casterDeployment, 1);
    assert.equal(opened.casterRecoil, 0.3);
  }
});

test("parallel support sockets and both rigid endpoints stay connected throughout deployment", () => {
  // The declared upper link ends at the bearing; the lower link has identical
  // geometry and ends on the bearing bracket ten source pixels below it.
  const upper = HUNTER_RIG_BIND_POINTS.casterUpperArm;
  const lower = HUNTER_RIG_BIND_POINTS.casterLowerArm;
  const yoke = HUNTER_RIG_BIND_POINTS.casterYoke;
  const tip = { x: yoke.x - upper.x, y: yoke.y - upper.y };
  const mount = HUNTER_RIG_BIND_POINTS.casterShoulderMount;
  for (const pose of poseInputs) for (const facing of [-1, 1]) for (const side of [undefined, "left", "right"]) {
    let previous;
    for (let step = 0; step <= 40; step++) {
      const input = { ...pose, facing, casterMountSide: side, casterDeployment: step / 40,
        aimAngle: facing > 0 ? -0.52 : Math.PI + 0.52, scale: 1.4, rootRotation: -0.11 };
      const frame = solveHunterRig(input), bearing = origin(frame, "casterYoke");
      const upperEnd = transformPoint(frame.bones.casterUpperArm, tip);
      const lowerEnd = transformPoint(frame.bones.casterLowerArm, tip);
      close(upperEnd, bearing, "upper link endpoint");
      const basis = frame.bones.casterShoulderMount;
      close(lowerEnd, {
        x: bearing.x + basis.a * (lower.x - upper.x) + basis.c * (lower.y - upper.y),
        y: bearing.y + basis.b * (lower.x - upper.x) + basis.d * (lower.y - upper.y),
      }, "lower link endpoint at bracket");
      for (const [bone, point] of [["casterUpperArm", upper], ["casterLowerArm", lower]]) {
        close(origin(frame, bone), transformPoint(basis, { x: point.x - mount.x, y: point.y - mount.y }), `${bone} socket`);
        assert.ok(Math.abs(distance(origin(frame, bone), transformPoint(frame.bones[bone], tip)) - Math.hypot(tip.x, tip.y) * 1.4) < 1e-8);
      }
      for (const bone of HUNTER_RIG_BONE_ORDER.filter(id => id.startsWith("caster"))) {
        const matrix = frame.bones[bone];
        assert.ok(Math.abs(Math.hypot(matrix.a, matrix.b) - 1.4) < 1e-8, `${bone}: no horizontal stretch`);
        assert.ok(Math.abs(Math.hypot(matrix.c, matrix.d) - 1.4) < 1e-8, `${bone}: no vertical stretch`);
      }
      if (previous) assert.ok(distance(previous.anchors.muzzle, frame.anchors.muzzle) < 4, "small deployment steps cannot teleport the muzzle");
      previous = frame;
    }
  }
});

test("deployment and anatomical shoulder preserve the exact world firing axis without moving the body", () => {
  for (const pose of poseInputs) for (const facing of [-1, 1]) for (const side of ["left", "right"]) {
    for (const deployment of [0, 0.2, 0.5, 0.9, 1]) for (const localAim of [-1.4, -0.4, 0, 1.3]) {
      const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
      const input = { ...pose, facing, aimAngle, rootRotation: 0.23,
        jointRotations: { pelvis: 0.07, torso: -0.1 }, scale: 0.8, worldX: -45, worldY: 83 };
      const body = solveHunterRig(input);
      const frame = solveHunterRig({ ...input, casterMountSide: side, casterDeployment: deployment });
      const end = transformPoint(frame.bones.casterMuzzle, { x: 20, y: 0 });
      const angle = Math.atan2(end.y - frame.anchors.muzzle.y, end.x - frame.anchors.muzzle.x);
      assert.ok(Math.abs(Math.atan2(Math.sin(angle - aimAngle), Math.cos(angle - aimAngle))) < 1e-8, "exact aim is never clamped by the rendering rig");
      close(origin(frame, "casterShoulderMount"), origin(frame, casterShoulderBoneV1(side)), `${side} anatomical shoulder`);
      for (const bone of HUNTER_RIG_BONE_ORDER.filter(id => !id.startsWith("caster"))) assert.deepEqual(frame.bones[bone], body.bones[bone]);
    }
  }
});

test("facing mirrors the selected shoulder without swapping its anatomy, including recoil", () => {
  for (const side of ["left", "right"]) for (const deployment of [0, 0.5, 1]) {
    const input = { pose: "run", phase: 0.27, speed: 220, casterMountSide: side, casterDeployment: deployment,
      recoil: 0.75, scale: 1.25, worldX: 19, worldY: -21 };
    const right = solveHunterRig({ ...input, facing: 1, aimAngle: -0.3 });
    const left = solveHunterRig({ ...input, facing: -1, aimAngle: Math.PI + 0.3 });
    for (const bone of HUNTER_RIG_BONE_ORDER.filter(id => id.startsWith("caster"))) {
      const r = origin(right, bone), l = origin(left, bone);
      assert.ok(Math.abs(r.x + l.x - HUNTER_RIG_CANVAS.width - 2 * input.worldX) < 1e-8, `${bone}: mirrored x`);
      assert.ok(Math.abs(r.y - l.y) < 1e-8, `${bone}: mirrored y`);
    }
    for (const frame of [right, left]) {
      assert.equal(frame.casterMountSide, side);
      assert.equal(frame.casterDeployment, deployment);
      assert.equal(frame.casterRecoil, 0.75);
    }
  }
});

test("bad deployment values fail back to a finite open bracket and valid values are bounded", () => {
  for (const invalid of [undefined, null, "0", NaN, Infinity, -Infinity, {}]) assert.equal(casterDeploymentV1(invalid), 1);
  assert.equal(casterDeploymentV1(-10), 0);
  assert.equal(casterDeploymentV1(12), 1);
  assert.equal(casterDeploymentV1(0.37), 0.37);
  for (const casterDeployment of [NaN, Infinity]) {
    const frame = solveHunterRig({ pose: "idle", facing: 1, casterDeployment });
    assert.deepEqual(frame.bones, solveHunterRig({ pose: "idle", facing: 1 }).bones);
    assert.equal(frame.casterDeployment, 1);
  }
});

test("optional servo respects speed, pause, reversal and mechanical stops without angular teleportation", () => {
  const limits = { minimum: -0.9, maximum: 0.65, radiansPerSecond: 2 };
  let state = stepCasterServoV1(0, -0.8, 0.1, limits);
  assert.equal(state.angle, -0.2);
  assert.equal(state.aligned, false);
  assert.equal(stepCasterServoV1(state.angle, 0.65, 0, limits).angle, -0.2);
  state = stepCasterServoV1(state.angle, 0.65, 0.1, limits);
  assert.equal(state.angle, 0);
  state = stepCasterServoV1(state.angle, Math.PI * 4, 2, limits);
  assert.deepEqual(state, { angle: 0.65, targetAngle: 0.65, atStop: true, aligned: true });
  state = stepCasterServoV1(state.angle, -Math.PI * 4, 0.1, limits);
  assert.ok(Math.abs(state.angle - 0.45) < 1e-10, "rotation traverses the interval instead of wrapping across the stop");
  assert.equal(state.targetAngle, -0.9);
  assert.equal(state.atStop, true);
  for (const elapsed of [-1, NaN, Infinity]) assert.equal(stepCasterServoV1(0.2, -0.8, elapsed, limits).angle, 0.2);
  const oneStep = stepCasterServoV1(0, -0.8, 0.2, limits).angle;
  const halfStep = stepCasterServoV1(0, -0.8, 0.1, limits).angle;
  assert.equal(stepCasterServoV1(halfStep, -0.8, 0.1, limits).angle, oneStep);
});
