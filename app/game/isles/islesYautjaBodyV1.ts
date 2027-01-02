/** The Yautja of the islands that the player does not paint: the altar keeper and the outcasts. Their bodies come from the sculpture
 * of the distant hunts, baked beforehand by scripts/make-isles-yautja-v1.mjs; hide, plates and locks keep the same matters. */
import {MeshStandardMaterial, type BufferGeometry, type Material, type Mesh, type Object3D} from "three";
import data from "../data/islesYautjaV1.json" with {type: "json"};
import {clad} from "../spee/matter.ts";
import {gearMaterial} from "../spee/yautjaForge.ts";
import {linger, stride} from "../spee/yautjaGait.ts";
import {skinMaterial, type SkinLook} from "../spee/yautjaBody.ts";
import {plantIslesLegsV1, type IslesFootworkV1} from "./islesFootworkV1.ts";
import type {IslesBodyPoseV1} from "./islesActorPoseV1";

export interface YautjaLookV1 { id: string; height: number; eyes: string; skin: SkinLook; staff?: boolean; wrist?: string; locks: {band?: string; grain?: string} }
export interface YautjaRigV1 { trunk: Object3D; joints: Map<string, Object3D>; look: YautjaLookV1; leaves: {mesh: Mesh; level: number}[]; level: number; seed: number }
const LOOKS = data.looks as unknown as YautjaLookV1[];
export const yautjaUrlV1 = (id: string): string => data.base + id + ".glb";
export const yautjaLookV1 = (id: string): YautjaLookV1 | undefined => LOOKS.find(look => look.id === id);
const hashOf = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; };
/** Which body an outcast wears: always the same for one of them. */
export const outcastLookV1 = (id: string): string => data.outcasts[hashOf(id) % data.outcasts.length];

/** The matters of one body, one of each kind. */
export function yautjaMattersV1(look: YautjaLookV1): Record<string, MeshStandardMaterial> {
  const {grain, band} = look.locks, horned = {vertexColors: true, roughness: 0.42}, wrap = band === "wrap";
  return {
    hide: skinMaterial(look.skin), gear: gearMaterial(), horn: clad(new MeshStandardMaterial(horned), "bone", 22, 0.4),
    claw: clad(new MeshStandardMaterial({color: 0x15110e, roughness: 0.34}), "bone", 24, 0.4),
    locks: clad(new MeshStandardMaterial({vertexColors: true, roughness: grain && grain !== "smooth" ? 0.66 : 0.47, metalness: 0}), "lock", 11, 0.55),
    bands: clad(new MeshStandardMaterial({vertexColors: true, roughness: wrap ? 0.8 : 0.36, metalness: wrap ? 0.05 : 0.5}), wrap ? "leather" : "metal", 16, 0.5, 0.8),
    eyes: new MeshStandardMaterial({vertexColors: true, roughness: 0.12, emissive: look.eyes, emissiveIntensity: 0.16}),
  };
}
const JOINTS = ["scout", "planet-neck", "planet-visor", ...["hip", "knee", "ankle", "shoulder", "elbow"].flatMap(part => [part + "-1", part + "1"])];
/** Dresses a loaded body. `finish` gives a material the cutaway and the visions of the islands. Null when the file is not one of ours. */
export function yautjaRigV1(model: Object3D, id: string, actor: string, finish: (material: Material) => Material): YautjaRigV1 | null {
  const look = yautjaLookV1(id), trunk = model.getObjectByName("scout"); if (!look || !trunk) return null;
  const matters = yautjaMattersV1(look), worn = new Map<string, Material>(), leaves: YautjaRigV1["leaves"] = [], joints = new Map<string, Object3D>();
  for (const name of JOINTS) { const joint = model.getObjectByName(name); if (!joint) return null; joints.set(name, joint); }
  model.traverse(object => {
    const mesh = object as Mesh; if (!mesh.isMesh) return;
    const kind = String(mesh.userData.matter), geometry = mesh.geometry as BufferGeometry;
    // glTF asks for an underscore before the attributes that are its own; the shaders do not.
    for (const name of ["limb", "wear", "shade", "coat"]) { const own = geometry.getAttribute("_" + name); if (own && !geometry.getAttribute(name)) geometry.setAttribute(name, own); }
    if (!worn.has(kind)) worn.set(kind, finish(matters[kind] ?? matters.gear));
    mesh.material = worn.get(kind)!; mesh.castShadow = kind !== "eyes"; mesh.receiveShadow = true; mesh.frustumCulled = false; leaves.push({mesh, level: Number(mesh.userData.level)});
  });
  const rig: YautjaRigV1 = {trunk, joints, look, leaves, level: -1, seed: hashOf(actor) % 97};
  yautjaDetailV1(rig, 0); poseYautjaV1(rig, null, 0, 0); return rig;
}
const AWAY = [7, 26];
/** One fineness at a time, by metres from the eye; a tenth of slack before the finer one returns. */
export function yautjaDetailV1(rig: YautjaRigV1, metres: number): void {
  const level = AWAY.reduce((n, from, i) => metres > from * (rig.level > i ? 0.9 : 1) ? i + 1 : n, 0); if (level === rig.level) return;
  rig.level = level; for (const leaf of rig.leaves) leaf.mesh.visible = leaf.level < 0 || leaf.level === level;
}
const REST = 0.965;
/** The gait of the hunters over the pose of the islands: the legs keep its cadence, the arms its blows. */
export function poseYautjaV1(rig: YautjaRigV1, pose: IslesBodyPoseV1 | null, cycle: number, seconds: number, feet?: IslesFootworkV1): void {
  const j = (name: string) => rig.joints.get(name)!, {trunk, look} = rig, up = 1 - Math.min(1, Math.max(0, pose?.fall ?? 0)), crouch = (pose?.crouch ?? 0) * up;
  for (const joint of rig.joints.values()) joint.rotation.set(0, 0, 0);
  trunk.position.set(0, REST, 0); for (const s of [-1, 1]) { j("shoulder" + s).rotation.set(0.1, 0, s * 0.22); j("elbow" + s).rotation.x = 0.3; }
  // The cadence of the legs gives the pace whose steps are as long.
  const planted = feet && pose && !look.staff && !pose.fall;
  const beat = (pose?.stride ?? 0) * (planted ? feet.pace : 1), pace = Math.min(8, 1.24 * beat / Math.max(0.2, 1 - 0.38 * beat)), walk = Math.min(1, beat * 3) * up;
  if (walk > 0) stride(trunk, cycle * Math.PI * 2, pace, walk, crouch, seconds);
  if (walk < 1 && up > 0) linger(trunk, seconds, (1 - walk) * up, rig.seed);
  if (crouch > 0 && walk < 1) {
    const k = crouch * (1 - walk); trunk.position.y -= 0.3 * k; trunk.rotation.x -= 0.4 * k;
    for (const s of [-1, 1]) { j("hip" + s).rotation.x += 1.32 * k; j("knee" + s).rotation.x -= 1.62 * k; j("ankle" + s).rotation.x += 0.7 * k; }
  }
  // The island AI reports a flinch and a strike through the same kick.
  // On a hit the wrist comes back, the visor follows the neck, and the
  // planted ankle stays level even as the armoured torso rolls away.
  const flinch = planted && pose.lean < -0.05 ? pose.kick : 0;
  if (planted) {
    trunk.rotation.x += 0.38 * flinch;
    trunk.rotation.z += feet.lateral * (0.10 + pose.tilt * 0.65);
    const neck = j("planet-neck");
    neck.rotation.z -= trunk.rotation.z * 0.72;
    neck.rotation.x += flinch * 0.14;
    if (pose.aim > 0) neck.rotation.y *= 1 - pose.aim;
    plantIslesLegsV1(feet, pose, -1, trunk, REST, j("hip-1"), j("knee-1"), j("ankle-1"), j("hip1"), j("knee1"), j("ankle1"));
  }
  const blow = Math.max(pose?.lunge ?? 0, flinch ? 0 : pose?.kick ?? 0) * up, aim = (pose?.aim ?? 0) * up, guard = (pose?.guard ?? 0) * up;
  for (const s of [-1, 1]) {
    const arm = j("shoulder" + s), fore = j("elbow" + s), strike = s > 0 ? blow : blow * 0.35;
    arm.rotation.x -= flinch * 0.46;
    fore.rotation.x += flinch * 0.3;
    // Blades up when it faces its prey; the right arm goes first.
    arm.rotation.x += 0.62 * aim + 1.05 * strike + 1.5 * guard; arm.rotation.z += s * (0.22 * aim - 0.14 * strike); fore.rotation.x += 0.85 * aim * (1 - strike) + 0.9 * guard - 0.2 * strike;
  }
  j("planet-neck").rotation.y -= (pose?.look ?? 0) * 0.8 * up;
  // The keeper leans on her staff.
  if (look.staff) { j("shoulder1").rotation.set(0.62 - trunk.rotation.x, 0, 0.24); j("elbow1").rotation.x = Math.PI / 2 - 0.62; }
  if (up < 1) for (const s of [-1, 1]) { const loose = 1 - up; j("hip" + s).rotation.x += loose * (s > 0 ? 0.5 : 0.12); j("knee" + s).rotation.x -= loose * (s > 0 ? 0.85 : 0.2); j("shoulder" + s).rotation.z += s * loose * 0.6; j("shoulder" + s).rotation.x -= loose * 0.1; j("elbow" + s).rotation.x -= loose * 0.24; }
  j("planet-visor").position.copy(j("planet-neck").position); j("planet-visor").quaternion.copy(j("planet-neck").quaternion);
}
