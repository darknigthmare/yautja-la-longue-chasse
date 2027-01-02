/** Human bodies made in Blender (scripts/blender/people.py): which body a person has, the colours of its clothes, and the way
 * it stands, walks, crouches, raises its arms and holds a weapon. Straight bones named after the joints of islesPoseRigV1;
 * the character faces +z. The vertex colour of a body carries the region (skin, coat, legs…) each person tints. */
import {Euler, Matrix4, Quaternion, Sphere, Vector3, Color, type Material, type Mesh, type Object3D, type SkinnedMesh} from "three";
import bodies from "../data/humanBodiesV1.json" with {type: "json"};
import {ISLES_NEUTRAL_POSE_V1, type IslesBodyPoseV1} from "./islesActorPoseV1.ts";
import {plantIslesLegsV1, type IslesFootworkV1} from "./islesFootworkV1.ts";
import {islesLookHashV1} from "./islesLivingLookV1.ts";

export interface HumanTintsV1 { skin?: string; coat?: string; legs?: string; hair?: string; hat?: string }
const TYPES = bodies.types as Record<string, string[] | undefined>, WEAPONS = bodies.weapons as Record<string, string | undefined>;
export const HUMAN_WEAPONS_URL_V1 = bodies.base + bodies.weaponsModel + ".glb";
export const humanUrlV1 = (body: string) => bodies.base + body + ".glb";

/** Every body the data can name, once each. */
export function humanBodiesV1(): string[] { return [...new Set([...bodies.civil, ...bodies.armed, ...Object.values(TYPES).flatMap(list => list ?? [])])].sort(); }

/** The body of a person: always the same one for the same id. */
export function humanBodyForV1(type: string | undefined, id: string, armed: boolean): string {
  const known = type ? TYPES[type] : undefined, list = known?.length ? known : armed ? bodies.armed : bodies.civil;
  return list[Math.min(list.length - 1, Math.floor(islesLookHashV1(id, 9) * list.length))];
}
export const humanWeaponForV1 = (type: string | undefined): string => (type ? WEAPONS[type] : undefined) ?? bodies.weapon;

/** Order of the regions in the vertex colour (k / 8), as people.py writes them. */
const REGIONS = ["", "skin", "coat", "legs", "hair", "hat", "gear", "eye"] as const, GREY = 0.5;
/** Tints the regions of one person. The atlas is grey (linear 0.5) wherever a colour is chosen here. */
export function tintHumanV1<T extends Material>(material: T, tints: HumanTintsV1): T {
  const value = REGIONS.map(name => { const tint = tints[name as keyof HumanTintsV1]; return tint ? new Color(tint).multiplyScalar(1 / GREY) : new Color(1, 1, 1); });
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  (material as T & {vertexColors: boolean}).vertexColors = false;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer); shader.uniforms.uRegions = {value};
    shader.vertexShader = "attribute vec4 color;\nuniform vec3 uRegions[8];\nvarying vec3 vRegion;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vRegion = uRegions[int(clamp(color.r * 8.0 + 0.5, 0.0, 7.0))];");
    shader.fragmentShader = "varying vec3 vRegion;\n" + shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb *= vRegion;");
  };
  material.customProgramCacheKey = () => key + "-regions"; return material;
}

const JOINTS = ["pelvis", "spine", "upper", "neck", "head", "armL", "foreL", "handL", "legL", "shinL", "footL", "armR", "foreR", "handR", "legR", "shinR", "footR"] as const;
export type HumanJointV1 = typeof JOINTS[number];
export interface HumanRigV1 {
  joints: Record<HumanJointV1, Object3D>; rest: number; levels: Mesh[][]; hair: Mesh[][];
  gun?: Object3D; fore?: Vector3; oneHand?: boolean;
}

/** Finds the joints and the levels of detail in a cloned body. Null when the file is not one of ours. */
export function humanRigV1(root: Object3D): HumanRigV1 | null {
  const joints = {} as Record<HumanJointV1, Object3D>;
  for (const name of JOINTS) { const joint = root.getObjectByName(name); if (!joint) return null; joints[name] = joint; }
  const levels: Mesh[][] = [], hair: Mesh[][] = [];
  root.traverse(object => {
    const mesh = object as SkinnedMesh; if (!mesh.isMesh) return;
    const [, kind, level] = /^(corps|poils)(?:_(\d))?$/.exec(mesh.name) ?? []; if (!kind) return;
    const list = kind === "corps" ? levels : hair; (list[Number(level ?? 0)] ??= []).push(mesh);
    mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = new Sphere(new Vector3(0, 0.9, 0), 1.7);
  });
  return levels.length ? {joints, rest: joints.pelvis.position.y, levels, hair} : null;
}

/** Shows one level of detail, by the distance to the eye. */
export function humanDetailV1(rig: HumanRigV1, distance: number): void {
  const level = Math.min(rig.levels.length - 1, bodies.lod.filter(reach => distance > reach).length);
  rig.levels.forEach((list, i) => list.forEach(mesh => { mesh.visible = i === level; }));
  rig.hair.forEach((list, i) => list.forEach(mesh => { mesh.visible = i === Math.min(rig.hair.length - 1, level) && distance < bodies.hairReach; }));
}

/** Puts a weapon in the hands. `fore`: where the other hand goes, in the frame of the weapon. */
export function armHumanV1(rig: HumanRigV1, gun: Object3D, fore: Vector3, oneHand: boolean): void {
  gun.name = "gun"; rig.joints.upper.add(gun); Object.assign(rig, {gun, fore: fore.clone(), oneHand});
}

/** Where a person was, for those whose rules give no pose: the pace is read from the distance covered. */
export interface HumanMotionV1 { x?: number; z?: number; speed?: number }
export function humanMotionV1(motion: HumanMotionV1, at: {x: number; z: number; downed?: boolean; surrendered?: boolean; alive?: boolean}, dt: number): IslesBodyPoseV1 {
  if (dt > 0) {
    const now = motion.x === undefined ? 0 : Math.hypot(at.x - motion.x, at.z - motion.z!) / dt, speed = now > 14 ? 0 : now;
    motion.speed = (motion.speed ?? 0) + (speed - (motion.speed ?? 0)) * Math.min(1, dt * 7); motion.x = at.x; motion.z = at.z;
  }
  const speed = motion.speed ?? 0, pace = Math.min(1, speed / 5.5), fallen = at.downed || at.alive === false;
  return {...ISLES_NEUTRAL_POSE_V1, fall: fallen ? 1 : 0, stride: speed < 0.15 ? 0 : 0.55 + speed * 0.24, swing: speed < 0.15 ? 0 : 0.26 + pace * 0.5, lean: pace * 0.14};
}

const X = new Vector3(1, 0, 0), a = new Vector3(), b = new Vector3(), c = new Vector3(), side = new Vector3(), q = new Quaternion(), qUpper = new Quaternion(), qLower = new Quaternion(), rest = new Matrix4(), want = new Matrix4(), euler = new Euler();
const wrist = new Vector3(), pole = new Vector3(), hold = new Quaternion();
/** Rotation bringing the bone direction `from` onto `to`, its back turned to the pole. */
function swing(from: Vector3, to: Vector3, out: Quaternion): Quaternion {
  const frame = (dir: Vector3, back: Vector3, m: Matrix4) => { side.crossVectors(back, dir).normalize(); c.crossVectors(dir, side); return m.makeBasis(side, dir, c); };
  frame(from, b.set(0, 0, -1), rest); frame(to, pole, want); return out.setFromRotationMatrix(want.multiply(rest.transpose()));
}
/** Bends an arm so that the wrist reaches `target` (frame of the upper body), the elbow toward `elbow`, the hand turned to `hand`. */
function reach(rig: HumanRigV1, s: "L" | "R", target: Vector3, elbow: Vector3, hand: Quaternion): void {
  const arm = rig.joints[("arm" + s) as HumanJointV1], fore = rig.joints[("fore" + s) as HumanJointV1], palm = rig.joints[("hand" + s) as HumanJointV1];
  const l1 = fore.position.length(), l2 = palm.position.length(), d = a.subVectors(target, arm.position), far = Math.min(l1 + l2 - 0.004, Math.max(0.14, d.length())); d.normalize();
  pole.copy(elbow).addScaledVector(d, -elbow.dot(d)).normalize();
  const along = (l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), up = new Vector3().copy(d).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, 1 - along * along)));
  const low = new Vector3().copy(d).multiplyScalar(far).addScaledVector(up, -l1).normalize(), out = pole.clone();
  pole.copy(out).addScaledVector(up, -out.dot(up)).normalize(); swing(fore.position.clone().normalize(), up, qUpper);
  pole.copy(out).addScaledVector(low, -out.dot(low)).normalize(); swing(palm.position.clone().normalize(), low, qLower);
  arm.quaternion.copy(qUpper); fore.quaternion.copy(q.copy(qUpper).invert().multiply(qLower)); palm.quaternion.copy(q.copy(qLower).invert().multiply(hand));
}

const HOLD = {
  // Across the body, muzzle down and to the side; then at the shoulder. Frame of the upper body, for a right-handed grip (−x).
  low: {at: [-0.1, 0.0, 0.25], turn: [0.62, 0.62, 0]}, aim: {at: [-0.085, 0.235, 0.3], turn: [0, 0.02, 0]},
  lowOne: {at: [-0.19, -0.2, 0.16], turn: [1.25, 0.05, 0]}, aimOne: {at: [-0.05, 0.22, 0.5], turn: [0, 0, 0]},
};
const RIGHT = new Quaternion().setFromEuler(new Euler(-Math.PI / 2 + 0.18, 0, 0)), LEFT = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 1.25));
const ELBOW_L = new Vector3(-0.55, -1, -0.35), ELBOW_R = new Vector3(0.6, -1, -0.1);

/** Holds the weapon across the body, or at the shoulder to aim, and brings the hands to it. False when the left hand stays free. */
export function holdGunV1(rig: HumanRigV1, aim: number, kick: number): boolean {
  const j = rig.joints, gun = rig.gun, fore = rig.fore; if (!gun || !fore) return false;
  const low = rig.oneHand ? HOLD.lowOne : HOLD.low, high = rig.oneHand ? HOLD.aimOne : HOLD.aim, mix = (k: number, key: "at" | "turn") => low[key][k] + (high[key][k] - low[key][k]) * aim, top = (j.armL.position.y + j.armR.position.y) / 2;
  gun.position.set(mix(0, "at"), top - 0.25 + mix(1, "at"), mix(2, "at") - kick * 0.05); gun.rotation.set(mix(0, "turn") - kick * 0.08 - (j.spine.rotation.x + j.upper.rotation.x) * aim, mix(1, "turn"), 0);
  hold.copy(gun.quaternion).multiply(RIGHT); reach(rig, "L", wrist.set(0, -0.012, -0.082).applyQuaternion(gun.quaternion).add(gun.position), ELBOW_L, hold);
  if (rig.oneHand && aim <= 0.5) return false;
  hold.copy(gun.quaternion).multiply(LEFT); reach(rig, "R", wrist.copy(fore).add(b.set(0.012, -0.045, -0.085)).applyQuaternion(gun.quaternion).add(gun.position), ELBOW_R, hold); return true;
}

/** Moves the joints of a body for a frame. `seconds` only drives the breath. The body as a whole (lean, tilt, fall) is turned by
 * applyIslesBodyPoseV1, called with no squash: this one bends the knees instead of flattening the person. */
export function poseHumanV1(rig: HumanRigV1, pose: IslesBodyPoseV1, stride: number, seconds: number, armed: boolean, feet?: IslesFootworkV1): void {
  const j = rig.joints, keep = 1 - Math.max(0, Math.min(1, pose.fall)), limp = 1 - keep, crouch = Math.max(0, Math.min(1, pose.crouch)) * keep, phase = stride * Math.PI * 2, swingBy = pose.swing * keep, pace = Math.min(1, Math.abs(swingBy) / 0.45);
  const breath = Math.sin(seconds * 1.5) * 0.012 * keep;
  const planted = feet && pose.fall === 0;
  if (planted) {
    j.pelvis.quaternion.identity();
    plantIslesLegsV1(feet, pose, 1, j.pelvis, rig.rest, j.legL, j.shinL, j.footL, j.legR, j.shinR, j.footR);
  } else {
    j.pelvis.position.x = 0;
    for (const [s, turn] of [["L", 0], ["R", Math.PI]] as const) {
      const leg = j[("leg" + s) as HumanJointV1], shin = j[("shin" + s) as HumanJointV1], foot = j[("foot" + s) as HumanJointV1];
      const step = Math.sin(phase + turn) * swingBy, lift = Math.max(0, -Math.cos(phase + turn)) * pace;
      const hip = step * 0.95 - lift * 0.28 - crouch * 1.55 - limp * (s === "L" ? 0.35 : 0.08), knee = 0.05 * keep + lift * (0.55 + 0.75 * Math.max(0, pace - 0.35)) + crouch * 2.15 + limp * (s === "L" ? 0.7 : 0.15);
      leg.rotation.set(hip, 0, (s === "L" ? -1 : 1) * (0.02 + crouch * 0.2 + limp * 0.12)); shin.rotation.set(knee, 0, 0); foot.rotation.set(-(hip + knee) * keep * (1 - 0.45 * lift) + Math.max(0, step) * 0.5 + limp * 0.4, 0, 0);
    }
    const thigh = j.shinL.position.length(), calf = j.footL.position.length();
    // The pelvis comes down by what the bent legs no longer reach, and bobs twice a stride.
    j.pelvis.position.y = rig.rest - (1 - Math.cos(crouch * 1.55)) * thigh - (1 - Math.cos(crouch * 0.6)) * calf - Math.abs(Math.sin(phase)) * 0.028 * pace;
    j.pelvis.rotation.set(0, Math.sin(phase) * 0.09 * pace, 0);
  }
  j.spine.rotation.set(0.05 * pace + crouch * 0.55 + breath, 0, 0); j.upper.rotation.set(crouch * 0.12 + breath - pose.kick * 0.12, -Math.sin(phase) * 0.17 * pace * (armed ? 0.35 : 1), 0);
  j.neck.rotation.set(-crouch * 0.3, pose.look * 0.4 * keep, 0); j.head.rotation.set(-crouch * 0.3 + pose.guard * 0.5 + limp * 0.2, pose.look * 0.6 * keep, limp * 0.35);
  if (planted) {
    // Brace a raised rifle. An unarmed runner can turn much farther into the step.
    const turn = feet.lateral * (1 - pose.aim);
    j.spine.rotation.x += pose.lean - 0.18 * pose.kick;
    j.spine.rotation.z = pose.tilt * 0.65 - feet.lateral * 0.085;
    j.upper.rotation.y += turn * 0.23;
    j.head.rotation.y -= turn * 0.13;
  }
  const guard = Math.max(0, Math.min(1, pose.guard)) * keep, aim = Math.max(0, Math.min(1, pose.aim)) * (1 - guard) * keep;
  if (rig.gun) rig.gun.visible = armed;
  if (armed && rig.gun && rig.fore && guard < 0.5 && keep > 0.5) {
    if (holdGunV1(rig, aim, pose.kick)) return;
    free(rig, "R", phase, swingBy, pace, guard, 0, limp, crouch); return;
  }
  for (const s of ["L", "R"] as const) free(rig, s, phase, swingBy, pace, guard, aim, limp, crouch);
}
/** An empty arm: swings against its leg, covers the head, points or lies loose. */
function free(rig: HumanRigV1, s: "L" | "R", phase: number, swingBy: number, pace: number, guard: number, aim: number, limp: number, crouch: number) {
  const out = s === "L" ? -1 : 1, back = Math.sin(phase + (s === "L" ? Math.PI : 0)) * swingBy, still = 1 - Math.max(guard, aim);
  rig.joints[("arm" + s) as HumanJointV1].quaternion.setFromEuler(euler.set(back * 0.85 * still - 1.35 * aim - 2.35 * guard - crouch * 0.5 * still, 0, out * (0.05 + limp * 0.9 - guard * 0.35)));
  rig.joints[("fore" + s) as HumanJointV1].quaternion.setFromAxisAngle(X, -(0.14 + 0.75 * Math.max(0, pace - 0.3) + Math.max(0, -back) * 0.5 + crouch * 0.6) * still - 1.75 * guard - 0.1 * aim - limp * 0.4);
  rig.joints[("hand" + s) as HumanJointV1].quaternion.identity();
}
