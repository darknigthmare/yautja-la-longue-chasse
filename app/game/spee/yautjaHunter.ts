import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {claws, flesh, hide, joints, skinMaterial} from './yautjaBody';
import {dress} from './yautjaArmour';
import {Forge, gearMaterial, type Joint} from './yautjaForge';
import {cover, gape, headOf, type Head} from './yautjaHead';
import {castMask} from './yautjaMasks';
import {FIRST_HUNTER, HUNTERS, hunterLook, KIN, type HunterLook} from './yautjaRoster';

export {FIRST_HUNTER, HUNTERS, hunterLook, KIN, type HunterLook};

type Live = {head: Head; flaps: T.Object3D[]; legs: T.Object3D[]; cape?: T.Object3D; neck: T.Object3D; hinge: T.Object3D; last: number; gait: number; open: number; roar: number; masked: boolean; /** 0 on the face, 1 at the belt. */ off: number};
const gears = new Map<string, Map<Joint, T.BufferGeometry>>(), FLAP = {'flap-1': [0, .05, -.135], flap1: [0, .05, .135], cape: [0, .69, .1]} as const;
/** The plates of one hunter, made once. */
function gearOf(look: HunterLook) {
  const had = gears.get(look.id); if (had) return had;
  const {limb} = hide(look.build), f = new Forge({scout: limb.trunk, 'shoulder-1': limb['arm-1'], shoulder1: limb.arm1, 'elbow-1': limb['fore-1'], elbow1: limb.fore1, 'hip-1': limb['thigh-1'], hip1: limb.thigh1, 'knee-1': limb['shin-1'], knee1: limb.shin1, 'ankle-1': limb['foot-1'], ankle1: limb.foot1});
  dress(f, look.suit); if (look.mask) castMask(f, look.mask);
  const made = f.build(); gears.set(look.id, made); return made;
}
const nails = new Map<string, T.BufferGeometry>(), nailsOf = (s: number, where: 'open' | 'grip' | 'foot') => nails.get(where + s) ?? nails.set(where + s, mergeGeometries(claws(s, where))!).get(where + s)!;

/** `group.children[0]` is the trunk, named `scout`; hips, knees, ankles, shoulders and elbows keep their names. */
export function yautja(id?: string): T.Group {
  const group = new T.Group(), trunk = new T.Group();
  group.name = 'yautja'; group.add(trunk); trunk.name = 'scout';
  const bones = joints(trunk), node = (n: string) => trunk.getObjectByName(n)!;
  for (const s of [-1, 1]) { const elbow = new T.Group(); elbow.name = 'elbow' + s; elbow.position.y = -.37; node('shoulder' + s).add(elbow); }
  const neck = new T.Group(), hinge = new T.Group(); neck.name = 'planet-neck'; hinge.name = 'planet-visor'; neck.position.y = .831; trunk.add(neck, hinge);
  group.userData.bones = bones; become(group, id); return group;
}
const own = (o: T.Object3D) => { o.userData.own = true; return o; };
/** Another hunter on the same joints: what hangs from them, weapons and instruments, stays. False when nothing changes. */
export function become(group: T.Group, id?: string): boolean {
  const look = hunterLook(id); if (group.userData.look === look.id) return false;
  const trunk = group.children[0] as T.Group, node = (n: string) => trunk.getObjectByName(n)!, old: T.Object3D[] = [], done = new Set<T.Material>();
  trunk.traverse(o => { if (o.userData.own) old.push(o); });
  for (const o of old) { o.removeFromParent(); o.traverse(m => { if (m instanceof T.Mesh) { done.add(m.material as T.Material); (m.geometry as T.BufferGeometry).dispose(); } if (m instanceof T.SkinnedMesh) m.skeleton.dispose(); }); }
  for (const m of done) m.dispose();
  const skin = skinMaterial(look.skin), gear = gearMaterial(), horn = new T.MeshStandardMaterial({vertexColors: true, roughness: .38}), claw = new T.MeshStandardMaterial({color: 0x0c0a09, roughness: .28});
  const put = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, name: string) => { const mesh = new T.Mesh(g, m); mesh.name = name; to.add(own(mesh)); return mesh; };
  const {h, mesh} = flesh(look.build, skin, trunk, group.userData.bones); own(mesh);
  for (const s of [-1, 1] as const) {
    for (const pose of ['open', 'grip'] as const) { const hand = new T.Group(); hand.name = 'hand-' + pose; hand.visible = pose === 'open'; put(hand, h.hands[`${pose}${s}`], skin, 'hide'); put(hand, nailsOf(s, pose), claw, 'claw'); node('elbow' + s).add(own(hand)); }
    put(node('ankle' + s), nailsOf(s, 'foot'), claw, 'claw');
  }
  const neck = node('planet-neck'), hinge = node('planet-visor'), head = headOf(look, skin, horn); neck.add(own(head.root));
  const before = liveOf(group), live: Live = {head, neck, hinge, flaps: [], legs: [node('hip-1'), node('hip1')], last: before?.last ?? 0, gait: 0, open: 0, roar: -1, masked: false, off: before?.off ?? 0};
  for (const [joint, g] of gearOf(look)) {
    if (joint === 'mask') { put(hinge, g, gear, 'planet-faceplate'); continue; }
    if (joint === 'cape' || joint === 'flap-1' || joint === 'flap1') { const pivot = new T.Group(); pivot.name = joint; pivot.position.fromArray(FLAP[joint]); trunk.add(own(pivot)); put(pivot, g, gear, 'gear'); if (joint === 'cape') live.cape = pivot; else live.flaps.push(pivot); continue; }
    put(joint === 'scout' ? trunk : node(joint), g, gear, 'gear');
  }
  group.scale.setScalar(look.height / 2.2); group.userData.look = look.id; group.userData.live = live; group.userData.cloaked = undefined;
  unmask(group, live.off);
  return true;
}
const liveOf = (group: T.Object3D) => group.userData.live as Live | undefined;
/** True when a mask can leave this face. */
export const masks = (group: T.Object3D) => !!hunterLook(group.userData.look).mask;
const belt = new T.Vector3(.262, .055, -.045), hung = new T.Quaternion().setFromEuler(new T.Euler(.16, -1.22, 0, 'YXZ')), middle = new T.Vector3(0, .11, -.12), from = new T.Vector3(), to = new T.Vector3();
/** Where the centre of the mask is, in the space of the trunk: the hand that carries it goes there. */
export function maskAt(group: T.Object3D, out: T.Vector3) { const live = liveOf(group)!; return out.copy(middle).applyQuaternion(live.hinge.quaternion).add(live.hinge.position); }
/** The mask leaves the face by the front, then hangs at the right hip: 0 worn, 1 hung. */
export function unmask(group: T.Object3D, off: number) {
  const live = liveOf(group); if (!live) return;
  live.off = off; place(live);
  // A breather leaves the face in the open.
  const id = hunterLook(group.userData.look).mask, worn = off < .06 && !!id && id !== 'breather';
  if (live.masked !== worn) { live.masked = worn; cover(live.head, worn); }
}
function place({hinge, neck, off}: Live) {
  if (off <= 0) { hinge.position.copy(neck.position); hinge.quaternion.copy(neck.quaternion); return; }
  const {smoothstep} = T.MathUtils, down = smoothstep(off, .14, 1), out = smoothstep(off, 0, .22) * (1 - smoothstep(off, .5, 1));
  hinge.quaternion.slerpQuaternions(neck.quaternion, hung, smoothstep(off, .3, 1));
  from.copy(middle).applyQuaternion(neck.quaternion).add(neck.position); to.lerpVectors(from, belt, down); to.z -= .2 * out; to.x += .1 * Math.sin(Math.PI * down);
  hinge.position.copy(middle).applyQuaternion(hinge.quaternion).negate().add(to);
}
/** Closes a hand on a shaft, or opens it. */
export function hold(group: T.Object3D, s: -1 | 1, closed: boolean) { const e = group.getObjectByName('elbow' + s) ?? group.getObjectByName('hunt-arm' + s); for (const c of e?.children ?? []) if (c.name.startsWith('hand-')) c.visible = (c.name === 'hand-grip') === closed; }
export const roar = (group: T.Object3D) => { const live = liveOf(group); if (live) live.roar = 0; };

/** All that moves by itself: locks, loincloth and cape that lag behind, mandibles that click, the mask that follows the head.
 * Called before a new pose is laid down, it reads the legs as they were last drawn. */
export function stir(group: T.Object3D, time: number, moving: boolean) {
  const live = liveOf(group); if (!live) return;
  const dt = T.MathUtils.clamp(time - live.last, 0, .1); live.last = time; live.gait = T.MathUtils.damp(live.gait, moving ? 1 : 0, 6, dt);
  place(live);
  const [a, b] = live.legs.map(l => l.rotation.x), {sin, max, min} = Math, breath = sin(time * 1.6);
  for (const f of live.flaps) f.rotation.x = f.name === 'flap-1' ? max(0, a, b) * .82 + .03 * live.gait : min(0, a, b) * .75;
  if (live.cape) live.cape.rotation.set(-.1 * live.gait - .02 * breath + min(0, a, b) * .22, 0, .02 * sin(time * 1.1));
  live.head.locks.forEach((l, i) => l.rotation.set(-.06 * live.gait + .012 * breath + .05 * live.gait * sin(time * 20 + i), 0, .018 * sin(time * 1.3 + i * 2) + .035 * live.gait * sin(time * 10 + i)));
  if (live.roar >= 0) { live.roar += dt; if (live.roar > 1.7) live.roar = -1; }
  const cry = live.roar < 0 ? 0 : T.MathUtils.smoothstep(live.roar, 0, .22) * (1 - T.MathUtils.smoothstep(live.roar, 1.2, 1.7));
  // A click now and then, never on a beat.
  const click = max(0, sin(time * .73) + sin(time * 1.31) - 1.55) * 1.4;
  live.open = max(cry, click * .4); gape(live.head, live.open + .03 * breath, sin(time * 41) * (cry + click));
}
