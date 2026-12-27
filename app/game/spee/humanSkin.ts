import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import bodies from '../data/humanBodiesV1.json' with {type: 'json'};
import {armHumanV1, holdGunV1, humanDetailV1, humanRigV1, humanUrlV1, tintHumanV1, type HumanRigV1} from '../isles/islesHumanBodyV1.ts';

/** The modelled bodies of the reserve's people (scripts/blender), worn over the joints that already walk, kneel and fall. */
export type Who = {body: string; weapon: string; skin: string; coat: string; legs: string; hair: string};
export type HumanSkin = {rig: HumanRigV1; mats: T.MeshStandardMaterial[]; muzzle: T.Object3D; k: number};
export const preySkin = (id: string) => (bodies.preys as Record<string, Who | undefined>)[id];
/** Height of a hip joint over the ground, in the units of the shared joints. */
const HIP = .965, files = new Map<string, Promise<T.Group>>();
const file = (name: string) => { let had = files.get(name); if (!had) { had = new GLTFLoader().loadAsync(humanUrlV1(name)).then(g => g.scene); had.catch(() => files.delete(name)); files.set(name, had); } return had; };

/** Dresses a joint figure once the files are there. Without them (offline build, lost network) the sculpted figure stays. */
export async function dressHuman(group: T.Group, id: string, worn: (skin: HumanSkin) => void, who = preySkin(id)): Promise<void> {
  if (!who || typeof document === 'undefined') return;
  let made: [T.Group, T.Group]; try { made = await Promise.all([file(who.body), file(bodies.preysModel)]); } catch { return; }
  if (!group.parent) return;
  const model = clone(made[0]) as T.Group, rig = humanRigV1(model), source = made[1].getObjectByName(who.weapon), fore = source?.getObjectByName(who.weapon + '-avant'); if (!rig || !source || !fore) return;
  const trunk = group.children[0], gun = source.clone(), mats = new Set<T.MeshStandardMaterial>(), own = new Map<T.Material, T.Material>(), k = HIP / rig.rest;
  const mine = (o: T.Object3D, tinted: boolean) => { if (!(o instanceof T.Mesh)) return; const was = o.material as T.MeshStandardMaterial; let m = own.get(was) as T.MeshStandardMaterial | undefined; if (!m) { m = was.clone(); if (tinted) tintHumanV1(m, who); own.set(was, m); mats.add(m); } o.material = m; o.castShadow = o.receiveShadow = true; o.userData.shared = true; };
  model.traverse(o => mine(o, true)); gun.traverse(o => mine(o, false)); armHumanV1(rig, gun, fore.position, false);
  // The figure's old cloth and plates go; the straps of a prisoner and the joints stay.
  const old: T.Object3D[] = []; trunk.traverse(o => { if (o instanceof T.Mesh && o.userData.shared) old.push(o); }); old.forEach(o => o.removeFromParent()); (group.userData.gun as T.Object3D).removeFromParent();
  model.rotation.y = Math.PI; model.scale.setScalar(k); model.position.y = -HIP; trunk.add(model); group.scale.multiplyScalar(2.17 / (1.82 * k));
  const skin: HumanSkin = {rig, mats: [...mats], muzzle: gun.getObjectByName(who.weapon + '-bouche') ?? gun, k}; group.userData.gun = gun; group.userData.skin = skin; worn(skin);
}
const turned = (from: T.Object3D | undefined, to: T.Object3D) => { if (from) to.quaternion.set(-from.quaternion.x, from.quaternion.y, -from.quaternion.z, from.quaternion.w); };
/** Copies the pose of the shared joints to the body, which faces the other way; the hands then go to the weapon. */
export function wearPose(group: T.Group, distance: number, armed: boolean, aim: number, kick: number, breath: number): void {
  const skin = group.userData.skin as HumanSkin | undefined; if (!skin) return; const {rig} = skin, j = rig.joints, trunk = group.children[0], node = (n: string) => trunk.getObjectByName(n);
  for (const [s, side] of [[1, 'L'], [-1, 'R']] as const) for (const [from, to] of [['hip', 'leg'], ['knee', 'shin'], ['ankle', 'foot'], ['shoulder', 'arm'], ['elbow', 'fore']] as const) turned(node(from + s), j[`${to}${side}`]);
  const neck = node('planet-neck'); if (neck) { const r = neck.rotation; j.neck.rotation.set(-r.x * .4, r.y * .4, -r.z * .4); j.head.rotation.set(-r.x * .6, r.y * .6, -r.z * .6); }
  j.upper.rotation.x = Math.sin(breath * 1.6) * .012; j.handL.quaternion.identity(); j.handR.quaternion.identity();
  humanDetailV1(rig, distance * .8); if (armed) holdGunV1(rig, aim, kick);
}
