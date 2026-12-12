import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import {islesFirstPersonAimV1, islesFirstPersonBasisV1, islesFirstPersonMoveV1, islesFirstPersonRayV1,
  normalizeIslesFirstPersonV1} from "../app/game/isles/islesFirstPersonV1.ts";

const near = (a, b, message = "same coordinate") => assert.ok(Math.abs(a - b) < 1e-10, `${message}: ${a} / ${b}`);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = v => Math.hypot(v.x, v.y, v.z);

test("FPS basis and ground movement agree with a right-handed camera, without diagonal speed or pitch flight", () => {
  const cardinal = islesFirstPersonBasisV1(0);
  near(cardinal.forward.z, 1); near(cardinal.right.x, -1); near(cardinal.up.y, 1);
  for (const yaw of [0, Math.PI / 2, -2.4, 117]) for (const pitch of [-1.4, 0, 1.4]) {
    const basis = islesFirstPersonBasisV1(yaw, pitch);
    for (const v of Object.values(basis)) near(norm(v), 1);
    near(dot(basis.forward, basis.right), 0); near(dot(basis.forward, basis.up), 0); near(dot(basis.right, basis.up), 0);
    const move = islesFirstPersonMoveV1(1, 1, yaw); near(Math.hypot(move.x, move.z), 1);
  }
  near(islesFirstPersonMoveV1(1, 0, 0).x, -1);
  near(islesFirstPersonMoveV1(0, 1, Math.PI / 2).x, 1);
  assert.deepEqual(islesFirstPersonMoveV1(NaN, Infinity, NaN), {x: 0, z: 0});
});

test("the shared reticle ray matches actual Three PerspectiveCamera rays at zoomed landscape and portrait corners", () => {
  const feet = {x: 7, y: 3, z: 12};
  for (const aspect of [1 / 30, 390 / 844, 16 / 9, 30]) for (const yaw of [0, 1.7, -2.1]) for (const pitch of [-1.2, 0, .8]) {
    for (const fovDegrees of [20, 45, 80, 110]) {
      const view = {yaw, pitch, fovDegrees}, camera = new THREE.PerspectiveCamera(fovDegrees, aspect, .06, 500);
      camera.position.set(feet.x, feet.y + 1.9, feet.z);
      camera.lookAt(feet.x + Math.sin(yaw) * Math.cos(pitch), feet.y + 1.9 + Math.sin(pitch), feet.z + Math.cos(yaw) * Math.cos(pitch));
      camera.updateMatrixWorld();
      for (const [x, y] of [[0, 0], [-.8, .6], [.75, -.9]]) {
        const reference = new THREE.Raycaster(); reference.setFromCamera(new THREE.Vector2(x, y), camera);
        const actual = islesFirstPersonRayV1(feet, view, aspect, x, y);
        for (const axis of ["x", "y", "z"]) { near(actual.origin[axis], reference.ray.origin[axis]); near(actual.direction[axis], reference.ray.direction[axis]); }
        const at = new THREE.Vector3(actual.origin.x + actual.direction.x * 17, actual.origin.y + actual.direction.y * 17, actual.origin.z + actual.direction.z * 17).project(camera);
        near(at.x, x); near(at.y, y);
      }
      const point = islesFirstPersonAimV1(feet, view, 19), center = new THREE.Vector3(point.x, point.y, point.z).project(camera);
      near(center.x, 0); near(center.y, 0);
    }
  }
});

test("non-finite view inputs are bounded without changing the owner actor or view object", () => {
  const feet = Object.freeze({x: 1, y: 2, z: 3}), view = Object.freeze({yaw: Infinity, pitch: NaN, fovDegrees: -10, eyeHeight: -2});
  const normalized = normalizeIslesFirstPersonV1(view); assert.deepEqual(normalized, {yaw: 0, pitch: 0, fovDegrees: 12, eyeHeight: .4});
  const ray = islesFirstPersonRayV1(feet, view, NaN, Infinity, -Infinity);
  assert.ok([...Object.values(ray.origin), ...Object.values(ray.direction)].every(Number.isFinite)); near(norm(ray.direction), 1);
  assert.equal(view.yaw, Infinity); assert.equal(feet.y, 2);
});

