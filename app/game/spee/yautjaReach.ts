import * as T from 'three';

const {lerp, clamp} = T.MathUtils, PI = Math.PI, {sin, cos} = Math;
const aim = new T.Vector3(), root = new T.Vector3(), way = new T.Vector3(), down = new T.Vector3(0, -1, 0), turn = new T.Quaternion(), flex = new T.Quaternion(), side3 = new T.Vector3(), now = new T.Quaternion();
/** Brings one hand to a point of the trunk: shoulder and elbow, the elbow kept low and out. */
export function handTo(trunk: T.Object3D, s: -1 | 1, at: T.Vector3, k: number) {
  const arm = trunk.getObjectByName('shoulder' + s)!, fore = trunk.getObjectByName('elbow' + s)!, A = .37, B = .4;
  root.copy(arm.position); way.copy(at).sub(root); const far = clamp(way.length(), .12, A + B - .01); way.normalize();
  const inner = Math.acos(clamp((A * A + far * far - B * B) / (2 * A * far), -1, 1)), bendy = PI - Math.acos(clamp((A * A + B * B - far * far) / (2 * A * B), -1, 1));
  // The elbow hinges around x: the plane of the arm holds the line and points outwards and down.
  side3.set(s * .75, -.65, .25); side3.addScaledVector(way, -side3.dot(way)).normalize(); aim.copy(way).multiplyScalar(cos(inner)).addScaledVector(side3, sin(inner));
  turn.setFromUnitVectors(down, aim); flex.copy(turn).invert(); side3.copy(way).multiplyScalar(far).addScaledVector(aim, -A).normalize().applyQuaternion(flex);
  // Now turn around the arm until the forearm lies in the plane of its hinge, towards −z.
  flex.setFromAxisAngle(down, Math.atan2(side3.x, -side3.z)); turn.multiply(flex);
  now.copy(arm.quaternion).slerp(turn, k); arm.quaternion.copy(now); fore.rotation.x = lerp(fore.rotation.x, bendy, k); fore.rotation.y = lerp(fore.rotation.y, 0, k); fore.rotation.z = lerp(fore.rotation.z, 0, k);
}
const inner = new T.Matrix4(), goal = new T.Vector3();
/** The same, from the ground the hunter stands on: x to its right, y up, z behind. */
export function reachTo(trunk: T.Object3D, s: -1 | 1, x: number, y: number, z: number, k = 1) { trunk.updateMatrix(); handTo(trunk, s, goal.set(x, y, z).applyMatrix4(inner.copy(trunk.matrix).invert()), k); }
