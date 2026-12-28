/** The Isles V1 · applies a body pose (islesActorPoseV1) to a drawn body: a person or a Bad Blood built from volumes, an
 * animal silhouette, or a model with its own clip (Story ISLES-IA-ANIM). The whole body crouches, leans, tilts, lunges and
 * falls; the named limbs of a volume body (`legL`, `legR`, `armL`, `armR`, `head`, `leg0`…`leg3`, `earL`, `earR`) swing with the stride,
 * raise the weapon or cover the head. Only the scene calls this; the pose itself is pure data. */
import type {Object3D} from "three";
import type {IslesBodyPoseV1} from "./islesActorPoseV1";

/** How a fallen body lies: a person on its back, an animal on its side. */
export type IslesLyingV1 = "back" | "side";

interface Limbs { legL?: Object3D; legR?: Object3D; armL?: Object3D; armR?: Object3D; head?: Object3D; legs: Object3D[]; ears: Object3D[] }
const limbsOf = new WeakMap<Object3D, Limbs>();

/** A body that received other joints (its modelled version) looks for them again. */
export function forgetIslesLimbsV1(object: Object3D): void { limbsOf.delete(object); }

function limbs(object: Object3D): Limbs {
  let found = limbsOf.get(object);
  if (!found) {
    const named = (name: string) => object.getObjectByName(name) ?? undefined;
    const legs: Object3D[] = [];
    for (let i = 0; i < 4; i++) { const leg = named("leg" + i); if (leg) legs.push(leg); }
    const ears = [named("earL"), named("earR")].filter((ear): ear is Object3D => !!ear);
    // The ears keep the pitch and height they were built with; the pose adds to them.
    for (const ear of ears) ear.userData.builtV3 = {pitch: ear.rotation.x, height: ear.scale.y};
    found = {legL: named("legL"), legR: named("legR"), armL: named("armL"), armR: named("armR"), head: named("head"), legs, ears};
    limbsOf.set(object, found);
  }
  return found;
}

/** Applies `pose` to `object`, whose position, yaw (rotation.y) and scale were just set for this frame. `stride` is the
 * phase of the legs in cycles; `squash` the share of its height a fully crouched body loses. */
export function applyIslesBodyPoseV1(object: Object3D, pose: IslesBodyPoseV1, stride: number, lying: IslesLyingV1, squash: number): void {
  const fall = Math.max(0, Math.min(1, pose.fall)), keep = 1 - fall, yaw = object.rotation.y;
  // Yaw first, then the lean and the tilt in the frame of the body.
  object.rotation.order = "YXZ";
  object.rotation.x = (pose.lean - pose.kick * 0.3) * keep + (lying === "back" ? -pose.fallSide * fall * Math.PI / 2 : 0);
  object.rotation.z = pose.tilt * keep + (lying === "side" ? fall * Math.PI / 2 : 0);
  object.scale.y *= 1 - Math.max(0, Math.min(0.9, squash * pose.crouch)) * keep;
  object.position.y += (lying === "side" ? 0.2 : 0.12) * fall;
  const reach = (pose.lunge * 0.45 - pose.kick * 0.08) * keep;
  object.position.x += Math.sin(yaw) * reach; object.position.z += Math.cos(yaw) * reach;

  const parts = limbs(object), swing = Math.sin(stride * Math.PI * 2) * pose.swing * keep;
  if (parts.legL) parts.legL.rotation.x = swing;
  if (parts.legR) parts.legR.rotation.x = -swing;
  parts.legs.forEach((leg, i) => { leg.rotation.x = (i % 2 === (i < 2 ? 0 : 1) ? swing : -swing); });
  // Arms: swing with the legs, forward when aiming, over the head when afraid.
  const armBase = (side: number) => -side * swing * 0.8;
  const arm = (limb: Object3D | undefined, side: number, aimShare: number) => {
    if (!limb) return;
    const aim = pose.aim * aimShare, guard = pose.guard;
    limb.rotation.x = armBase(side) * (1 - Math.max(aim, guard)) - 1.35 * aim * (1 - guard) - 2.6 * guard;
    limb.rotation.z = side * 0.35 * guard;
  };
  arm(parts.armL, 1, 0.85); arm(parts.armR, -1, 1);
  if (parts.head) parts.head.rotation.y = pose.look * keep;
  // Ears (ISLES-IA-ANIM-V3): pricked up and tipped forward toward what the animal caught.
  const ears = Math.max(0, Math.min(1, pose.ears ?? 0)) * keep;
  for (const ear of parts.ears) {
    const built = ear.userData.builtV3 as {pitch: number; height: number};
    ear.rotation.x = built.pitch + 0.3 * ears; ear.scale.y = built.height * (1 + 0.45 * ears);
  }
}
