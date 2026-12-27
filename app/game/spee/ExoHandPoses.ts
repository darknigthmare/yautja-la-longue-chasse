import * as T from 'three';
import {handling, type Care, type Rest} from './exoHandling';
import type {SwingStyle} from './exoArsenal';
import type {Launcher} from './exoLaunchers';

/** Poses of the hands between two blows, for the whole body and for the arms before the eye.
 * Angles in radians, lengths in the space of the camera or of the trunk. */
type V3 = readonly [number, number, number];
type Arm = {arm: V3; elbow: number};
type Near = {p: V3; r: V3};
const {lerp, smoothstep, clamp} = T.MathUtils, {PI, sin} = Math;

/** The hand on what it is about to take: over the shoulder, at the hip, across the belly, along the thigh. */
const fetch: Record<Rest, Arm & Near> = {
  back: {arm: [2.75, -.15, .3], elbow: 2.15, p: [.36, .2, -.12], r: [1.35, .25, -.5]},
  hip: {arm: [-.3, .1, .3], elbow: .95, p: [.36, -.66, -.2], r: [-.7, .1, .2]},
  thigh: {arm: [.1, .05, .22], elbow: .25, p: [.3, -.74, -.3], r: [-.8, 0, .1]},
  belt: {arm: [.4, -.75, .1], elbow: 1.35, p: [.1, -.6, -.24], r: [-.4, .5, .3]},
  cross: {arm: [.55, -1.05, .05], elbow: 1.15, p: [-.12, -.62, -.24], r: [-.35, .8, .35]},
};
const guard: Near = {p: [.24, -.235, -.47], r: [.2, .2, .16]};
const ease = (k: number) => smoothstep(k, 0, 1);
/** Towards the weapon, then from there to the guard. */
function pass(k: number, from: number, by: number, to: number) { const {swap} = handling; return k < swap ? lerp(from, by, ease(k / swap)) : lerp(by, to, ease((k - swap) / (1 - swap))); }
/** How far a telescopic shaft has come out, once it is in the fist. */
export const unfolded = (k: number) => clamp((k - handling.swap - .04) / (.98 - handling.swap - .04), 0, 1);

export type Limbs = {arm: T.Euler; elbow: T.Euler; other: T.Euler; bend: T.Euler};
export const limbsOf = (hunter: T.Object3D): Limbs => { const of = (n: string) => hunter.getObjectByName(n)!.rotation; return {arm: of('shoulder1'), elbow: of('elbow1'), other: of('shoulder-1'), bend: of('elbow-1')}; };
/** The body as it stood before any weapon asked something of it. */
export const still = (l: Limbs) => ({arm: l.arm.clone(), elbow: l.elbow.x, other: l.other.clone(), bend: l.bend.x});
const flip = (e: T.Euler) => e.set(e.x, -e.y, -e.z);
/** Draws or puts away with the whole arm. `l` already holds the guard. */
export function drawFar(l: Limbs, was: ReturnType<typeof still>, rest: Rest, k: number, left = false) {
  if (k >= 1) return;
  // A bow lives in the other hand: the same gesture, seen in a mirror.
  if (left) { drawFar({arm: flip(l.other), elbow: l.bend, other: flip(l.arm), bend: l.elbow}, {arm: flip(was.other.clone()), elbow: was.bend, other: flip(was.arm.clone()), bend: was.elbow}, rest, k); flip(l.arm); flip(l.other); return; }
  const {arm, elbow} = fetch[rest], {swap} = handling;
  l.arm.set(pass(k, was.arm.x, arm[0], l.arm.x), pass(k, was.arm.y, arm[1], l.arm.y), pass(k, was.arm.z, arm[2], l.arm.z));
  l.elbow.x = pass(k, was.elbow, elbow, l.elbow.x);
  const g = ease(clamp((k - swap) / (1 - swap), 0, 1));
  l.other.set(lerp(was.other.x, l.other.x, g), lerp(was.other.y, l.other.y, g), lerp(was.other.z, l.other.z, g)); l.bend.x = lerp(was.bend, l.bend.x, g);
}
export function drawNear(right: T.Object3D, rest: Rest, k: number, narrow: number, s = 1) {
  if (k >= 1) return;
  const {p, r} = fetch[rest], a = right.position, b = right.rotation;
  a.set(pass(k, guard.p[0] * narrow * s, p[0] * narrow * s, a.x), pass(k, guard.p[1], p[1], a.y), pass(k, guard.p[2], p[2], a.z));
  b.set(pass(k, guard.r[0], r[0], b.x), pass(k, guard.r[1] * s, r[1] * s, b.y), pass(k, guard.r[2] * s, r[2] * s, b.z));
}

/** What the weapon invites the hand to do. */
export type IdleKind = SwingStyle | 'disc' | 'bow' | 'gun' | 'ball' | 'bare';
export const idleKind = (w: Launcher): IdleKind => w.shot === 'disc' || w.shot === 'star' ? 'disc' : w.shot === 'arrow' ? 'bow' : w.shot === 'bolas' || w.shot === 'grenade' || w.id === 'net-ball' ? 'ball' : 'gun';
/** Targets reached by `e`; `turn` is added to the weapon in full: a flourish ends where it began. */
type Gesture = {e: number; arm: V3; elbow: number; other?: V3; bend?: number; weapon: V3; turn?: V3; near: Near; left?: Near; lean?: number; /** The butt rests on the ground: the shaft slides down through the hand. */ plant?: true; whip?: number; blades?: number};
export function gesture(kind: IdleKind, second: boolean, k: number): Gesture {
  const e = smoothstep(k, 0, .22) * (1 - smoothstep(k, .8, 1)), t = smoothstep(k, .24, .78), once = PI * 2 * t, sway = sin(k * PI * 4) * e;
  switch (kind) {
    // The butt on the ground, both hands high; or the shaft turned once beside the shoulder.
    case 'thrust': return second ? {e, arm: [1.15, .15, .25], elbow: .7, weapon: [0, 0, 0], turn: [once, 0, 0], near: {p: [-.04, .1, -.1], r: [0, 0, 0]}}
      : {e, arm: [1.15, 0, .3], elbow: .95, weapon: [PI / 2, 0, 0], near: {p: [-.05, .06, -.14], r: [-.1, 0, .1]}, lean: .05, plant: true};
    case 'spin': return second ? {e, arm: [1.2, 0, .25], elbow: .9, weapon: [PI / 2, 0, 0], near: {p: [-.04, .06, -.14], r: [0, 0, 0]}, plant: true}
      : {e, arm: [1.3, .1, .1], elbow: .6, other: [1.2, -.3, 0], bend: .8, weapon: [0, 0, 0], turn: [once * 2, 0, 0], near: {p: [-.1, .12, -.2], r: [0, 0, 0]}};
    // Along the edge with the other hand; or a turn of the wrist.
    case 'sweep': return second ? {e, arm: [.95, .1, .2], elbow: .8, weapon: [0, 0, 0], turn: [once, 0, 0], near: {p: [-.02, .06, -.08], r: [0, 0, 0]}}
      : {e, arm: [1.15, -.5, .05], elbow: 1.05, other: [1.2, .55 + .25 * sway, 0], bend: .95, weapon: [.1, 1.25, -.2], near: {p: [-.1, .12, -.02], r: [.1, .2, .2]}, left: {p: [.12 + .1 * sway, .12, .02], r: [.2, -.5, -.2]}, lean: .12};
    // Laid on the shoulder; or weighed with both hands.
    case 'chop': return second ? {e, arm: [1.05 + .2 * sway, -.35, 0], elbow: 1, other: [1.05 + .2 * sway, .45, 0], bend: 1, weapon: [-.35, .5, 0], near: {p: [-.12, .06 + .04 * sway, -.04], r: [.1, .2, .1]}, left: {p: [.12, .1 + .04 * sway, .04], r: [.2, -.4, 0]}}
      : {e, arm: [.75, .1, .15], elbow: 2.05, weapon: [2.45, 0, .12], near: {p: [.03, .08, .08], r: [.6, 0, -.1]}};
    case 'lash': return {e, arm: second ? [.35, 0, .4] : [1.25, -.1, .3], elbow: second ? .3 : 1.1, weapon: second ? [-.6, 0, 0] : [.3, 0, 0], turn: second ? undefined : [0, 0, once], near: {p: [0, second ? -.02 : .1, -.06], r: [second ? -.1 : .3, 0, 0]}, whip: second ? .3 * e : .16 * e};
    // Tossed and caught by the hilt; or its edge brought up to the light.
    case 'stab': return second ? {e, arm: [1.5, -.45, .05], elbow: 1.5, weapon: [.5, .9, 0], near: {p: [-.09, .12, .02], r: [.2, .3, .2]}, lean: .1}
      : {e, arm: [.75, 0, .15], elbow: 1.2, weapon: [0, 0, 0], turn: [once * 2, 0, 0], near: {p: [-.04, .08, -.04], r: [0, 0, 0]}};
    case 'punch': return {e, arm: [0, 0, .15], elbow: .5, other: [1.35, -.2, 0], bend: 1.5 + .35 * sway, weapon: [0, 0, 0], near: {p: [0, 0, 0], r: [0, 0, 0]}, left: {p: [.12, .16 + .03 * sway, .02], r: [.5, -.5, -.3]}};
    // On the point of a claw, spinning; or turned over to see both faces.
    case 'disc': return second ? {e, arm: [1.35, -.5, 0], elbow: 1.35, other: [1.1, .5, 0], bend: 1.2, weapon: [0, 0, 0], turn: [0, once / 2 * (k > .8 ? 2 : 1), 0], near: {p: [-.12, .13, .02], r: [.1, .2, 0]}, left: {p: [.12, .12, .06], r: [.3, -.5, 0]}, lean: .1}
      : {e, arm: [1.3, -.1, .1], elbow: 1.5, weapon: [0, 0, 0], turn: [0, 0, once * 5], near: {p: [-.08, .14, -.04], r: [.4, 0, 0]}};
    case 'ball': return {e, arm: [1.1, -.2, .1], elbow: 1.35, weapon: [0, 0, 0], turn: second ? [once, once, 0] : [0, once * 2, 0], near: {p: [-.08, .1 + .05 * Math.abs(sway), -.02], r: [.2, .1, 0]}};
    case 'bow': return {e, arm: [1.05, -.7, 0], elbow: 1.3, other: [1.15, .15, -.1], bend: .35, weapon: [0, second ? .8 : 0, second ? 0 : .9], near: {p: [-.12, .06, .05], r: [0, .2, 0]}, left: {p: [.06, .06, 0], r: [0, 0, second ? .6 : -.5]}, lean: .08};
    // The lights on its flank are read; or the barrel rests on the shoulder.
    case 'gun': return second ? {e, arm: [.7, .1, .15], elbow: 2, weapon: [2.2, 0, 0], near: {p: [.03, .06, .06], r: [.55, 0, 0]}}
      : {e, arm: [1.25, -.55, .1], elbow: 1.35, other: [1.15, .6, 0], bend: 1.25, weapon: [0, .8, .35], near: {p: [-.13, .1, .02], r: [.05, .45, .2]}, left: {p: [.12, .1, .06], r: [.25, -.4, 0]}, lean: .12};
    // The blades slide out, are looked at, and slide back; or the shoulders roll.
    default: return second ? {e, arm: [-.25 + .2 * sway, 0, .4], elbow: .35, other: [-.25 - .2 * sway, 0, -.4], bend: .35, weapon: [0, 0, 0], near: {p: [.04, -.02 + .02 * sway, .02], r: [0, 0, .1]}, lean: -.06}
      : {e, arm: [1.35, -.55, .05], elbow: 1.5, weapon: [0, 0, 0], near: {p: [-.1, .11, -.02], r: [.45, .55, .2]}, lean: .1, blades: smoothstep(k, .14, .26) * (1 - smoothstep(k, .72, .84))};
  }
}
const mix = (e: T.Euler, to: V3, k: number) => { e.set(lerp(e.x, to[0], k), lerp(e.y, to[1], k), lerp(e.z, to[2], k)); };
export function idleFar(l: Limbs, g: Gesture) {
  mix(l.arm, g.arm, g.e); l.elbow.x = lerp(l.elbow.x, g.elbow, g.e);
  if (g.other) { mix(l.other, g.other, g.e); l.bend.x = lerp(l.bend.x, g.bend!, g.e); }
}
const push = (o: T.Object3D, {p, r}: Near, k: number, narrow: number) => { o.position.x += p[0] * k * narrow; o.position.y += p[1] * k; o.position.z += p[2] * k; o.rotation.x += r[0] * k; o.rotation.y += r[1] * k; o.rotation.z += r[2] * k; };
export function idleNear(right: T.Object3D, left: T.Object3D, g: Gesture, narrow: number) { push(right, g.near, g.e, narrow); if (g.left) push(left, g.left, g.e, narrow); }
/** The weapon in the fist during the gesture: a share of a pose, plus a whole number of turns. */
export function idleWeapon(rotation: T.Euler, g: Gesture) { mix(rotation, g.weapon.every(n => !n) ? [rotation.x, rotation.y, rotation.z] : g.weapon, g.e); if (g.turn) { rotation.x += g.turn[0]; rotation.y += g.turn[1]; rotation.z += g.turn[2]; } }

/** One hand goes to the weapon, works on it, and comes back. `work`: the slide of a grip or the push of a shaft. */
const caring = (k: number) => ({e: smoothstep(k, 0, .3) * (1 - smoothstep(k, .8, 1)), work: smoothstep(k, .34, .52) * (1 - smoothstep(k, .56, .74))});
export function careFar(l: Limbs, kind: Care, k: number) {
  const {e, work} = caring(k);
  // The string hand goes over the shoulder for the next arrow.
  if (kind === 'quiver') { mix(l.arm, [2.8, -.2, .25], e); l.elbow.x = lerp(l.elbow.x, 2.2 - .3 * work, e); return; }
  mix(l.other, [l.arm.x - .3 - .12 * work, .75, 0], e); l.bend.x = lerp(l.bend.x, .75 + .55 * work, e);
  l.arm.x -= .28 * e; l.elbow.x += .32 * e;
}
export function careNear(right: T.Object3D, left: T.Object3D, kind: Care, k: number, narrow: number) {
  const {e, work} = caring(k);
  if (kind === 'quiver') { right.position.lerp(new T.Vector3(.4 * narrow, .12, -.1), e); right.rotation.x += 1.2 * e; return; }
  right.rotation.x += .22 * e; right.rotation.z += .25 * e; right.position.y += .03 * e;
  left.position.lerp(new T.Vector3((.04 + .03 * work) * narrow, -.27 + (kind === 'cartridge' ? -.14 * work : 0), -.68 + (kind === 'cartridge' ? 0 : .13 * work)), e);
  left.rotation.set(lerp(left.rotation.x, .3, e), lerp(left.rotation.y, -.6, e), lerp(left.rotation.z, .5, e));
}
/** The hand thrown up to meet a disc, then drawn back with its weight. */
export function catchFar(l: Limbs, c: number) { const e = smoothstep(c, 0, .5); mix(l.arm, [1.9 - .5 * (1 - c), .1, .35], e); l.elbow.x = lerp(l.elbow.x, .25 + .7 * (1 - c), e); }
export function catchNear(right: T.Object3D, c: number, narrow: number) { const e = smoothstep(c, 0, .5); right.position.lerp(new T.Vector3(.26 * narrow, -.1 - .08 * (1 - c), -.62 + .2 * (1 - c)), e); right.rotation.x += .35 * e; }
