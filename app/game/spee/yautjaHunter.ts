import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {claws, flesh, hide, joints, paint, skinMaterial} from './yautjaBody';
import {dress} from './yautjaArmour';
import {clad} from './matter';
import {Forge, gearMaterial, type Joint} from './yautjaForge';
import {coarser} from './sculpt';
import {cover, gape, headOf, type Head} from './yautjaHead';
import {castMask} from './yautjaMasks';
import {regalia} from './yautjaRegalia';
import {attire} from './yautjaAttire';
import {barsOf} from './yautjaLocks';
import {HOSES, MaskHoses} from './yautjaHoses';
import {Veil, yields} from './yautjaVeil';
import {FIRST_HUNTER, HUNTERS, hunterLook, KIN, type HunterLook} from './yautjaRoster';

export {FIRST_HUNTER, HUNTERS, hunterLook, KIN, type HunterLook};

export type Mood = 'calm' | 'alert';
type Live = {head: Head; hoses?: MaskHoses; more: T.Object3D[]; flaps: T.Object3D[]; legs: T.Object3D[]; cape?: T.Object3D; neck: T.Object3D; hinge: T.Object3D; last: number; gait: number; open: number; roar: number; roarFor: number; roarOpen: number; mood: Mood; tense: number; blink: number; stare: T.Group; flare: number; masked: boolean; /** 0 on the face, 1 at the belt. */ off: number; /** Parts that grow lighter with distance, and how light they are now. */ fine: {mesh: T.Mesh; near: T.BufferGeometry; /** Thin things keep a finer grain. */ grain: number}[]; level: number};
const gears = new Map<string, Map<Joint, T.BufferGeometry>>(), FLAP = {'flap-1': [0, .05, -.135], flap1: [0, .05, .135], cape: [0, .69, .1]} as const;
/** The plates of one hunter, made once. */
function gearOf(look: HunterLook) {
  const had = gears.get(look.id); if (had) return had;
  const {limb} = hide(look.build), f = new Forge({scout: limb.trunk, 'shoulder-1': limb['arm-1'], shoulder1: limb.arm1, 'elbow-1': limb['fore-1'], elbow1: limb.fore1, 'hip-1': limb['thigh-1'], hip1: limb.thigh1, 'knee-1': limb['shin-1'], knee1: limb.shin1, 'ankle-1': limb['foot-1'], ankle1: limb.foot1});
  dress(f, look.suit); if (look.suit.regalia) (regalia[look.suit.regalia] ?? attire[look.suit.regalia])!(f, look.suit); if (look.mask) castMask(f, look.mask);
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
/** The eyes that catch fire for an instant: a slanted slit, then a halo. They shine through the veil. */
function stareOf(color: string) {
  const g = new T.Group(), halo = () => new T.ShaderMaterial({uniforms: {tint: {value: new T.Color(color)}, power: {value: 0}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 at;uniform vec3 tint;uniform float power;void main(){float r=length(at),slit=exp(-pow(length(at*vec2(2.6,8.)),2.)),h=pow(max(0.,1.-r),2.6);gl_FragColor=vec4(mix(tint,vec3(1.,.97,.82),slit)*(slit*1.7+h*.55)*power,1.);}'}), m = halo();
  g.name = 'stare'; g.visible = false;
  for (const s of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(.15, .15), m); q.position.set(s * .047, .112, -.172); q.rotation.set(0, Math.PI + s * .22, s * .3, 'YXZ'); q.renderOrder = 8; q.userData.bare = true; g.add(q); }
  return g;
}
/** How far the plates of a shoulder stand out: the locks lie on them. */
const padOf = (look: HunterLook, s: -1 | 1) => { const g = gearOf(look).get(`shoulder${s}`); if (!g) return 0; g.computeBoundingBox(); return T.MathUtils.clamp(g.boundingBox!.max.y * .92, 0, .17); };
const own = (o: T.Object3D) => { o.userData.own = true; return o; };
/** Another hunter on the same joints: what hangs from them, weapons and instruments, stays. False when nothing changes. */
export function become(group: T.Group, id?: string): boolean {
  const look = hunterLook(id); if (group.userData.look === look.id) return false;
  const trunk = group.children[0] as T.Group, node = (n: string) => trunk.getObjectByName(n)!, old: T.Object3D[] = [], done = new Set<T.Material>();
  trunk.traverse(o => { if (o.userData.own) old.push(o); });
  for (const o of old) { o.removeFromParent(); o.traverse(m => { if (m instanceof T.Mesh || m instanceof T.Points) { done.add(m.material as T.Material); (m.geometry as T.BufferGeometry).dispose(); } if (m instanceof T.SkinnedMesh) m.skeleton.dispose(); }); }
  for (const m of done) m.dispose();
  const skin = skinMaterial(look.skin), gear = gearMaterial(), horn = clad(new T.MeshStandardMaterial({vertexColors: true, roughness: .42}), 'bone', 22, .4), claw = clad(new T.MeshStandardMaterial({color: 0x15110e, roughness: .34}), 'bone', 24, .4), steel = clad(new T.MeshStandardMaterial({color: 0x8f979f, roughness: .34, metalness: .6}), 'metal', 18, .6);
  const put = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, name: string) => { const mesh = new T.Mesh(g, m); mesh.name = name; to.add(own(mesh)); return mesh; };
  const {h, mesh} = flesh(look.build, skin, trunk, group.userData.bones); own(mesh);
  for (const s of [-1, 1] as const) {
    for (const pose of ['open', 'grip'] as const) { const hand = new T.Group(); hand.name = 'hand-' + pose; hand.visible = pose === 'open'; const rebuilt = look.suit.fist === s; put(hand, h.hands[`${pose}${s}`], rebuilt ? steel : skin, 'hide'); put(hand, nailsOf(s, pose), rebuilt ? steel : claw, 'claw'); node('elbow' + s).add(own(hand)); }
    put(node('ankle' + s), nailsOf(s, 'foot'), claw, 'claw');
  }
  // Two more arms, lower on the flanks: `stir` makes them follow the first pair.
  const more: T.Object3D[] = [];
  if (look.suit.four) for (const s of [-1, 1] as const) {
    const arm = new T.Group(), elbow = new T.Group(); arm.name = 'second' + s; elbow.name = 'second-elbow' + s; arm.position.set(s * .245 * look.build.bulk, .43, .015); arm.scale.setScalar(.92); elbow.position.y = -.37; arm.add(elbow); trunk.add(own(arm)); more.push(arm);
    put(arm, paint(h.limb[`arm${s}`].skin(.0145, new T.Box3(new T.Vector3(-.16, -.44, -.16), new T.Vector3(.16, .13, .16))), (q, n) => ({tone: T.MathUtils.clamp(.6 + .3 * n.z + .3 * n.x * s, 0, 1), mesh: 0, limb: q.clone().setY(q.y + 3)})), skin, 'hide');
    put(elbow, h.hands[`open${s}`], skin, 'hide'); put(elbow, nailsOf(s, 'open'), claw, 'claw'); put(elbow, gearOf(look).get(`elbow${s}`)!, gear, 'gear');
  }
  const neck = node('planet-neck'), hinge = node('planet-visor'), head = headOf(look, skin, horn, look.id, barsOf(look.build, [padOf(look, -1), padOf(look, 1)])), stare = stareOf(look.stare ?? '#ffc23a'); neck.add(own(head.root), own(stare)); head.locks?.bind(trunk);
  // Locks and eyes have their own: the whole head goes with the front.
  const cut = new Set<T.Material>([skin, gear, horn, claw, steel]); head.root.traverse(o => { if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) cut.add(o.material); });
  // Hoses only where a sealed plate feeds them.
  const hoses = sealed(look.mask) ? new MaskHoses(new T.MeshStandardMaterial({color: 0x5d5a52, roughness: .42, metalness: .55})) : undefined;
  if (hoses) { neck.add(own(hoses.root)); hoses.root.traverse(o => { if (o instanceof T.Mesh) cut.add(o.material); }); }
  for (const m of cut) yields(m, veilOf(group).uniforms);
  const before = liveOf(group), live: Live = {head, hoses, more, neck, hinge, flaps: [], legs: [node('hip-1'), node('hip1')], last: before?.last ?? 0, gait: 0, open: 0, roar: -1, roarFor: 1.7, roarOpen: 1, mood: 'calm', tense: 0, blink: 0, stare, flare: 0, masked: false, off: before?.off ?? 0, fine: [], level: 0};
  for (const [joint, g] of gearOf(look)) {
    if (joint === 'mask') { put(hinge, g, gear, 'planet-faceplate'); continue; }
    if (joint === 'cape' || joint === 'flap-1' || joint === 'flap1') { const pivot = new T.Group(); pivot.name = joint; pivot.position.fromArray(FLAP[joint]); trunk.add(own(pivot)); put(pivot, g, gear, 'gear'); if (joint === 'cape') live.cape = pivot; else live.flaps.push(pivot); continue; }
    put(joint === 'scout' ? trunk : node(joint), g, gear, 'gear');
  }
  group.scale.setScalar(look.height / 2.2); group.userData.look = look.id; group.userData.live = live; group.userData.cloaked = undefined;
  group.traverse(o => { const lock = o.name === 'locks' || o.name === 'lock-bands'; if (o instanceof T.Mesh && (lock || o.material === skin || o.material === gear) && (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) > 900) live.fine.push({mesh: o, near: o.geometry, grain: lock ? look.locks?.grain === 'plait' ? 1.25 : .4 : o.name === 'planet-faceplate' ? .38 : o.material === gear ? .7 : 1}); });
  unmask(group, live.off);
  return true;
}
/** Metres from the eye where each lighter body takes over, and the grain it is drawn with. */
export const BODY_DETAIL = [{from: 9, cell: .022}, {from: 30, cell: .045}] as const;
/** Close to the eye every wart counts; far from it only the shape does. A step back of a tenth before the finer one returns. */
export function focus(live: Pick<Live, 'fine' | 'level' | 'hoses'>, metres: number) {
  const level = BODY_DETAIL.reduce((n, d, i) => metres > d.from * (live.level > i ? .9 : 1) ? i + 1 : n, 0); if (level === live.level) return;
  live.level = level; if (live.hoses) live.hoses.root.visible = !level; for (const {mesh, near, grain} of live.fine) mesh.geometry = level ? coarser(near, BODY_DETAIL[level - 1].cell * grain) : near;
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
  const worn = lifted(off) < .06 && sealed(hunterLook(group.userData.look).mask); live.hoses?.set(off);
  if (live.masked !== worn) { live.masked = worn; cover(live.head, worn); }
}
/** A plate that covers the whole face, and not a breather or glasses. */
const sealed = (id?: string | null) => !!id && id !== 'breather' && id !== 'goggles' && id !== 'corsair';
/** The way of the plate itself, once its hoses are off: 0 on the face, 1 at the belt. */
export const lifted = (off: number) => T.MathUtils.clamp((off - HOSES) / (1 - HOSES), 0, 1);
function place({hinge, neck, off: clock}: Live) {
  const off = lifted(clock);
  if (off <= 0) { hinge.position.copy(neck.position); hinge.quaternion.copy(neck.quaternion); return; }
  const {smoothstep} = T.MathUtils, down = smoothstep(off, .14, 1), out = smoothstep(off, 0, .22) * (1 - smoothstep(off, .5, 1));
  hinge.quaternion.slerpQuaternions(neck.quaternion, hung, smoothstep(off, .3, 1));
  from.copy(middle).applyQuaternion(neck.quaternion).add(neck.position); to.lerpVectors(from, belt, down); to.z -= .2 * out; to.x += .1 * Math.sin(Math.PI * down);
  hinge.position.copy(middle).applyQuaternion(hinge.quaternion).negate().add(to);
}
/** Closes a hand on a shaft, or opens it. */
export function hold(group: T.Object3D, s: -1 | 1, closed: boolean) { const e = group.getObjectByName('elbow' + s) ?? group.getObjectByName('hunt-arm' + s); for (const c of e?.children ?? []) if (c.name.startsWith('hand-')) c.visible = (c.name === 'hand-grip') === closed; }
/** A cry of so many seconds, the mandibles open to `open`. */
export const roar = (group: T.Object3D, seconds = 1.7, open = 1) => { const live = liveOf(group); if (live) { live.roar = 0; live.roarFor = seconds; live.roarOpen = open; } };
export const moodOf = (group: T.Object3D, mood: Mood) => { const live = liveOf(group); if (live) live.mood = mood; };
/** The eyes light up, then die down by themselves. */
export const glare = (group: T.Object3D, power = 1) => { const live = liveOf(group); if (live) live.flare = Math.max(live.flare, power); };
/** One veil for each body, made when it first needs it. */
export const veilOf = (group: T.Object3D): Veil => group.userData.veil ??= new Veil(group);

/** The wind of the place on the locks, in m/s over the ground. A storm lifts them, never tears them off. */
export function blow(group: T.Object3D, x: number, z: number) {
  const locks = (group.userData.live as Live | undefined)?.head.locks, v = Math.hypot(x, z), k = v ? Math.min(6, .04 * v * v) / v : 0; locks?.wind.set(x * k, 0, z * k);
}
/** All that moves by itself: locks, loincloth and cape that lag behind, mandibles that click, the mask that follows the head.
 * Called before a new pose is laid down, it reads the legs as they were last drawn. */
export function stir(group: T.Object3D, time: number, moving: boolean) {
  const live = liveOf(group); if (!live) return;
  const dt = T.MathUtils.clamp(time - live.last, 0, .1); live.last = time; live.gait = T.MathUtils.damp(live.gait, moving ? 1 : 0, 6, dt);
  place(live);
  const [a, b] = live.legs.map(l => l.rotation.x), {sin, max, min} = Math, breath = sin(time * 1.6);
  for (const f of live.flaps) f.rotation.x = f.name === 'flap-1' ? max(0, a, b) * .82 + .03 * live.gait : min(0, a, b) * .75;
  live.more.forEach((arm, i) => {
    const s = i ? 1 : -1, up = group.getObjectByName('shoulder' + s)!.rotation, low = group.getObjectByName('elbow' + s)!.rotation.x;
    arm.rotation.set(up.x * .62 + .08 + .04 * breath, up.y * .7, s * .34 + up.z * .35); arm.children[0].rotation.x = .45 + low * .6;
  });
  if (live.cape) live.cape.rotation.set(-.1 * live.gait - .02 * breath + min(0, a, b) * .22, 0, .02 * sin(time * 1.1));
  if (live.head.locks) { live.head.locks.time = time; focus(live, live.head.locks.far); }
  if (live.roar >= 0) { live.roar += dt; if (live.roar > live.roarFor) live.roar = -1; }
  const cry = live.roar < 0 ? 0 : T.MathUtils.smoothstep(live.roar, 0, .22) * (1 - T.MathUtils.smoothstep(live.roar, live.roarFor - .5, live.roarFor)) * live.roarOpen;
  // A click now and then, never on a beat.
  const click = max(0, sin(time * .73) + sin(time * 1.31) - 1.55) * 1.4;
  // On its guard the face tightens: the tusks half open, and they quiver.
  live.tense = T.MathUtils.damp(live.tense, Number(live.mood === 'alert'), 5, dt);
  live.open = max(cry, click * .4, .26 * live.tense); gape(live.head, live.open + .03 * breath, sin(time * 41) * (cry + click) + .35 * live.tense * sin(time * 23));
  // The gaze never closes on a prey. At peace the lids fall now and then.
  live.blink = max(0, live.blink - dt); if (!live.blink && !live.tense && cry < .1 && sin(time * .9) + sin(time * 2.3) > 1.93) live.blink = .16;
  const eyes = live.head.eyes, shut = live.blink ? sin(Math.PI * (1 - live.blink / .16)) : 0; eyes.scale.y = 1 - .92 * shut; eyes.position.y = .113 * .92 * shut;
  // Behind the lenses of a mask, or in the eyes themselves.
  live.flare = max(0, live.flare - dt * 1.35); const lit = min(1, live.flare * 1.6) * (.86 + .14 * sin(time * 37)), {stare} = live; stare.visible = lit > .01;
  if (stare.visible) { ((stare.children[0] as T.Mesh).material as T.ShaderMaterial).uniforms.power.value = lit; stare.position.z = live.masked ? 0 : .052; }
}
