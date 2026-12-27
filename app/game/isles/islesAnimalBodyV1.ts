/** Animal bodies sculpted by code in Blender (scripts/blender/faune): which file a species wears, its coat, its levels of
 * detail, and how its joints move — legs, wings, fins, coils, arms. The files are at true size, straight in their rest pose
 * and facing +z. The body as a whole (lean, fall) is turned by islesPoseRigV1, which also swings `leg0`…`leg3`. */
import {Sphere, Vector3, type Mesh, type Object3D, type SkinnedMesh} from "three";
import bodies from "../data/animalBodiesV1.json" with {type: "json"};
import type {IslesBodyPoseV1} from "./islesActorPoseV1.ts";
import {islesLookHashV1} from "./islesLivingLookV1.ts";

export type AnimalGaitV1 = "walk" | "two" | "fly" | "fish" | "whale" | "haul" | "snake" | "arms" | "pulse" | "ray" | "many";
interface AnimalBodySpecV1 { model?: string; gait?: string; flap?: number; coats?: number[][] }
const SPECIES = bodies.species as Record<string, AnimalBodySpecV1 | undefined>;

/** Every species with a body of its own, and the file it wears. */
export const animalSpeciesV1 = (): string[] => Object.keys(SPECIES).sort();
export const animalHasBodyV1 = (species: string): boolean => Object.hasOwn(SPECIES, species);
export const animalUrlV1 = (species: string): string => bodies.base + (SPECIES[species]?.model ?? species) + ".glb";
/** The coat of one animal: what multiplies the painted colour. Always the same for the same id. */
export function animalCoatV1(species: string, id: string): readonly number[] | undefined {
  const coats = SPECIES[species]?.coats; return coats?.length ? coats[Math.min(coats.length - 1, Math.floor(islesLookHashV1(id, 11) * coats.length))] : undefined;
}

export interface AnimalRigV1 {
  gait: AnimalGaitV1; flap: number; size: number; levels: Mesh[]; seed: number;
  /** A flying bird is sculpted with its legs trailing: how far they reach from the hip once it stands. */
  leg: number;
  joints: Map<string, Object3D>; rest: Map<string, Vector3>;
}

/** Finds the joints and the levels of detail of a cloned body. Null when the file is not one of ours. */
export function animalRigV1(root: Object3D, species: string, id: string): AnimalRigV1 | null {
  const spec = SPECIES[species], levels: Mesh[] = [], joints = new Map<string, Object3D>(), rest = new Map<string, Vector3>();
  root.traverse(object => {
    const mesh = object as Mesh;
    if (mesh.isMesh) { const level = /_(\d)$/.exec(mesh.name)?.[1]; if (level) levels[Number(level)] = mesh; }
    else if ((object as Object3D & {isBone?: boolean}).isBone) { joints.set(object.name, object); rest.set(object.name, object.position.clone()); }
  });
  if (!spec || !levels[0] || !joints.has("root")) return null;
  // Quantized positions stay in the frame of the skin: the sphere is read there, with room for the limbs in motion.
  const sphere = new Sphere(); let size = 1;
  levels.forEach((mesh, level) => {
    mesh.castShadow = mesh.receiveShadow = true; mesh.visible = level === 0; mesh.geometry.computeBoundingSphere();
    sphere.copy(mesh.geometry.boundingSphere!); if (!level) size = sphere.radius * 2;
    const own = sphere.clone(); own.radius *= 1.35; (mesh as Mesh & {boundingSphere: Sphere | null}).boundingSphere = own;
  });
  const gait = (spec.gait ?? "walk") as AnimalGaitV1;
  return {gait, leg: gait === "fly" ? legReach(root, levels[levels.length - 1], joints) : 0, flap: spec.flap ?? 2, size, levels, seed: islesLookHashV1(id, 12) * 6.283, joints, rest};
}

const point = new Vector3(), hip = new Vector3();
/** Farthest point of the shank from the hip, in the rest pose. */
function legReach(root: Object3D, mesh: Mesh, joints: Map<string, Object3D>): number {
  const skinned = mesh as SkinnedMesh, shin = joints.get("shinL"), leg = joints.get("legL"); if (!shin || !leg || !skinned.isSkinnedMesh) return 0;
  root.updateMatrixWorld(true); leg.getWorldPosition(hip);
  const own = skinned.skeleton.bones.indexOf(shin as SkinnedMesh["skeleton"]["bones"][number]), {skinIndex, skinWeight, position} = skinned.geometry.attributes; let far = 0;
  for (let i = 0; i < position.count; i++) if (skinIndex.getX(i) === own && skinWeight.getX(i) > 0.5) far = Math.max(far, hip.distanceTo(skinned.getVertexPosition(i, point).applyMatrix4(skinned.matrixWorld)));
  return far;
}

/** Shows one level of detail: a mouse is simplified sooner than an elephant. */
export function animalDetailV1(rig: AnimalRigV1, distance: number): void {
  const far = distance / Math.max(0.35, rig.size), level = Math.min(rig.levels.length - 1, bodies.lod.filter(reach => far > reach).length);
  rig.levels.forEach((mesh, i) => { mesh.visible = i === level; });
}

/** Moves the joints for a frame, after applyIslesBodyPoseV1 (which swung the hips). `airborne`: a bird in flight; on the ground its
 * wings are folded along the body. `ears` was already played by the pose rig. */
export function poseAnimalV1(rig: AnimalRigV1, pose: IslesBodyPoseV1, stride: number, seconds: number, airborne: boolean): void {
  const alive = 1 - Math.max(0, Math.min(1, pose.fall)), t = seconds + rig.seed, phase = stride * Math.PI * 2, pace = Math.min(1, pose.swing * 1.6) * alive;
  const turn = (name: string, x: number, y = 0, z = 0) => { rig.joints.get(name)?.rotation.set(x, y, z); };
  const down = Math.max(0, pose.lean) * alive, legged = rig.gait === "walk" || rig.gait === "two";
  // Grazing or sniffing lowers the neck, not the whole body; raised, it looks into the wind.
  if (legged) {
    const nod = Math.sin(phase * 2) * 0.03 * pace + Math.sin(t * 1.1) * 0.015 * alive;
    turn("neck", down * 2.3 + Math.min(0, pose.lean) * 1.2 * alive + nod, pose.look * 0.4 * alive);
    turn("head", down * 0.5 - nod * 0.6 + Math.min(0, pose.lean) * -0.6, pose.look * 0.6 * alive);
  }
  if (rig.gait === "walk") {
    // Diagonal pairs, as the pose rig swings them: the joint under the hip folds while the foot travels forward.
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === (i < 2 ? 0 : 1) ? 0 : Math.PI, lift = Math.max(0, -Math.cos(phase + side)) * pace, hind = i % 2 === 1;
      turn("shin" + i, (hind ? -0.75 : 1.05) * lift);
    }
    turn("tail", 0.05 * pace, Math.sin(t * 1.7) * 0.16 * alive); turn("tail1", 0, Math.sin(t * 1.7 - 0.8) * 0.2 * alive);
    for (let i = 0; i < 7; i++) turn("trunk" + i, Math.sin(t * 0.8 - i * 0.5) * 0.05 * alive + down * -0.12, Math.sin(t * 0.55 - i * 0.45) * 0.05 * alive);
  } else if (rig.gait === "two") {
    for (const [side, offset] of [["L", 0], ["R", Math.PI]] as const) turn("shin" + side, Math.max(0, -Math.cos(phase + offset)) * pace * 1.1);
  } else if (rig.gait === "fly") {
    const beat = Math.sin(t * rig.flap * 6.283), lag = Math.sin(t * rig.flap * 6.283 - 0.9), reach = 0.5 * alive * (rig.flap < 2 ? 0.55 + 0.45 * Math.sin(t * 0.5) : 1);
    // Standing: the chest comes up, the legs that trailed behind come under it, the head stays level.
    const root = rig.joints.get("root")!, stand = !airborne && alive > 0.5 && rig.leg > 0, tilt = stand ? 0.6 : 0, pivot = rig.rest.get("legL");
    root.rotation.x = -tilt; root.position.y = stand && pivot ? rig.leg * 0.93 - pivot.y * Math.cos(tilt) - pivot.z * Math.sin(tilt) : 0;
    turn("neck", tilt * 0.25 + (stand ? down : 0)); turn("head", tilt * 0.75, stand ? pose.look : 0); turn("tail", tilt * 0.55);
    for (const [side, offset] of [["L", 0], ["R", Math.PI]] as const) turn("leg" + side, stand ? tilt - Math.PI / 2 + 0.12 + Math.sin(phase + offset) * pose.swing * 0.8 : 0);
    for (const [side, s] of [["L", 1], ["R", -1]] as const) {
      const wing = rig.joints.get("wing" + side); if (!wing) continue;
      if (airborne) { turn("wing" + side, 0, 0, s * (0.1 + beat * reach)); turn("tip" + side, 0, 0, s * (lag * reach * 0.7 - 0.06)); wing.scale.x = 1; }
      else { turn("wing" + side, 0, s * 1.32, s * -0.12); turn("tip" + side, 0, s * 0.14); wing.scale.x = 0.62; }
    }
  } else if (rig.gait === "fish" || rig.gait === "whale" || rig.gait === "haul") {
    // Fish and sharks beat their tail from side to side; whales, dolphins and seals up and down.
    const speed = (rig.gait === "whale" ? 2.4 : 5) / Math.sqrt(Math.max(0.4, rig.size)) * (0.55 + pace), width = (0.14 + 0.2 * pace) * alive;
    const first = Math.sin(t * speed) * width, last = Math.sin(t * speed - 1) * width * 1.3;
    if (rig.gait === "fish") { turn("tail", 0, first); turn("tail1", 0, last); turn("head", 0, -first * 0.3); }
    else if (rig.gait === "whale") { turn("tail", first * 0.8); turn("tail1", last * 0.9); turn("fluke", last * 0.6); }
    else { turn("neck", down * 1.2 + Math.sin(t * 0.9) * 0.05 * alive, pose.look * 0.5 * alive + Math.sin(t * 0.4) * 0.12 * alive); turn("head", -down * 0.4, pose.look * 0.5 * alive); }
    turn("finL", 0, 0, Math.sin(t * speed * 0.6) * 0.18 * alive); turn("finR", 0, 0, -Math.sin(t * speed * 0.6) * 0.18 * alive);
  } else if (rig.gait === "snake") {
    // The coils slide sideways, each a little after the one before it: the wave runs from the head to the tail.
    const wave = (0.012 + 0.028 * pace) * rig.size * alive, clock = pace > 0.05 ? phase * 1.4 : t * 0.7;
    for (let i = 0; i < 7; i++) {
      const joint = rig.joints.get("s" + i), at = rig.rest.get("s" + i); if (!joint || !at) continue;
      const k = clock + i * 1.75; joint.position.x = at.x + Math.sin(k) * wave; joint.rotation.y = Math.cos(k) * wave / rig.size * 6;
    }
    turn("neck", 0, Math.sin(clock + 12.25) * 0.1 * alive); turn("head", -0.12 * Math.max(0, pose.lunge) - Math.min(0, pose.lean), pose.look * 0.6 * alive);
  } else if (rig.gait === "arms") {
    for (let i = 0; i < 4; i++) for (const [side, s] of [["L", 1], ["R", -1]] as const) turn("arm" + i + side, Math.sin(t * 1.6 + i * 1.3 + s) * 0.14 * alive, Math.sin(t * 1.1 + i * 0.9) * 0.14 * alive * s);
    turn("finL", 0, 0, Math.sin(t * 5) * 0.3 * alive); turn("finR", 0, 0, -Math.sin(t * 5) * 0.3 * alive);
  } else if (rig.gait === "pulse") {
    const bell = rig.joints.get("bell"), squeeze = Math.max(0, Math.sin(t * 2.6)) * alive; bell?.scale.set(1 - squeeze * 0.16, 1 + squeeze * 0.14, 1 - squeeze * 0.16); turn("trail", Math.sin(t * 1.3) * 0.07 * alive, 0, Math.cos(t * 1.1) * 0.07 * alive);
  } else if (rig.gait === "ray") {
    for (const [side, s] of [["L", 1], ["R", -1]] as const) { turn("wing" + side, 0, 0, s * Math.sin(t * 2.2) * 0.2 * alive); turn("tip" + side, 0, 0, s * Math.sin(t * 2.2 - 0.9) * 0.32 * alive); }
    turn("tail", 0, Math.sin(t * 1.2) * 0.12 * alive); turn("tail1", 0, Math.sin(t * 1.2 - 0.8) * 0.18 * alive);
  } else {
    // Crab, lobster, scorpion: quick small steps, the claws opening the way.
    for (let i = 0; i < 4; i++) turn("leg" + i, 0, Math.sin(phase * 2 + (i % 2 ? Math.PI : 0) + (i < 2 ? 0 : 1.6)) * 0.28 * pace, Math.sin(phase * 2 + i * 1.57) * 0.08 * pace);
    turn("armL", 0, Math.sin(t * 0.9) * 0.12 * alive - 0.25 * pose.lunge); turn("armR", 0, -Math.sin(t * 0.9 + 0.5) * 0.12 * alive + 0.25 * pose.lunge);
    for (const name of ["tail", "tail1", "tail2", "tail3"]) turn(name, Math.sin(t * 0.9) * 0.04 * alive + 0.12 * pose.lunge);
  }
}
