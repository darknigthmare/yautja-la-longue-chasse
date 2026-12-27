import * as T from 'three';
import {both, Sculpture, type Volume, type XYZ} from './sculpt';
import type {Forge, Stuff} from './yautjaForge';

/** The tools every mask is cast with, in the space of the skull (see yautjaHead). The eyes stand at y .112, the chin at -.05. */
export const LENS = 1, DARK = 2, LIGHT = 3, SECOND = 4, {sin, abs, PI} = Math, V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), smooth = T.MathUtils.smoothstep;
export const gun: Stuff = ['#5f656b', .5, .45], lens: Stuff = ['#2a1408', .08, .1], pit: Stuff = ['#0d0d0e', .7, .1], bone: Stuff = ['#c9b78f', .62, 0];
export type Cast = {volumes: Volume[]; stuffs: Record<number, Stuff>; relief?: (x: number, y: number, z: number) => number; extra?: (f: Forge) => void};

/** Forehead, cheeks and muzzle: what all of them have in common. */
export function shell(o: {dome?: XYZ; high?: number; cheek?: number; chin?: number; muzzle?: number; back?: number} = {}): Volume[] {
  const w = o.cheek ?? 1, c = o.chin ?? 1;
  return [
    {at: [0, .2 + (o.high ?? 0), -.022], r: o.dome ?? [.134, .138, .122], turn: [.32, 0, 0], k: .02}, {at: [0, .1, -.082], r: [.1 * w, .08, .072], k: .035}, {at: [0, .015, -.088], r: [.066 * w * c, .085, .068], k: .035},
    ...both([{at: [.07 * w, .055, -.062], r: [.036, .075, .06], turn: [0, 0, .16], k: .03}]),
    {box: [0, .1, .13 + (o.back ?? 0)], half: [.3, .4, .1], round: 0, k: .012, cut: true},
  ];
}
/** Slanted eyes: inner end low. */
export const eyes = (o: {y?: number; x?: number; wide?: number; tall?: number; slant?: number; deep?: number; z?: number} = {}): Volume[] => both([{at: [o.x ?? .047, o.y ?? .112, o.z ?? -.15], r: [o.wide ?? .034, o.tall ?? .0145, o.deep ?? .03], turn: [0, -.35, o.slant ?? .36], k: .006, cut: true, tag: LENS, sharp: true}]);
export const brow = (o: {y?: number; r?: number; out?: number; up?: number; z?: number} = {}): Volume[] => both([{from: [.006, o.y ?? .128, o.z ?? -.156], to: [o.out ?? .108, (o.y ?? .128) + (o.up ?? .045), -.085], r0: o.r ?? .014, r1: (o.r ?? .014) * 1.05, k: .008}]);

/** The cap of the great family: a plate set over the brow, tilted back. Everything laid on it is given in its own plane, x across and y towards the crown. */
export const CAP = {at: [0, .222, -.03] as XYZ, r: [.139, .13, .12] as XYZ, tilt: .42};
export const onCap = (x: number, y: number, off = 0) => {
  const [a, b, c] = CAP.r, q = Math.min(.985, (x / a) ** 2 + (y / b) ** 2), n = V(x / a / a, y / b / b, -Math.sqrt(1 - q) / c).normalize();
  return V(x, y, -c * Math.sqrt(1 - q)).addScaledVector(n, off).applyAxisAngle(V(1, 0, 0), CAP.tilt).add(V(...CAP.at));
};
/** A line of metal laid on the cap. */
export const laid = (f: Forge, points: readonly (readonly [number, number])[], r: number, stuff: Stuff, off = 0, n = 40) => f.cord('mask', points.map(([x, y]) => onCap(x, y, off)), r, stuff, n);
export const oval = (rx: number, ry: number, y0: number, n = 24) => Array.from({length: n + 1}, (_, i) => [rx * sin(i / n * 2 * PI), y0 + ry * Math.cos(i / n * 2 * PI)] as const);
/** Cap, lip falling in a V, two slits, smooth cheeks and the flat plate of the muzzle. `plate`: half width above, half width below, half height. */
export function capped(o: {plate?: XYZ; hollow?: number; arm?: number; lip?: number; tall?: number; slant?: number; wide?: number; cap?: number} = {}): Volume[] {
  const [a, b, h] = o.plate ?? [.02, .032, .056], mid = (a + b) / 2, lean = Math.atan2(b - a, h * 2), lip = o.lip ?? .0115, arm = o.arm ?? .012;
  return [{at: [0, .1, -.074], r: [.104, .086, .07], k: .03}, {at: [0, .016, -.084], r: [.076, .074, .06], k: .035},
    ...both([{from: [a + .004, .088, -.146], to: [.112, .112, -.07], r0: arm, r1: arm * 1.25, k: .016}, {from: [.108, .104, -.07], to: [.07, -.03, -.09], r0: .013, r1: .012, k: .026}, {at: [.066, .034, -.143], r: [.026, .042, .024 * (o.hollow ?? 1)], turn: [0, -.55, .22], k: .016, cut: true}]),
    ...both([{box: [mid * .42, .026, -.146], half: [mid * .55, h, .018], round: .004, turn: [-.13, 0, lean], k: .006}]),
    {at: CAP.at, r: CAP.r, turn: [CAP.tilt, 0, 0], k: .004, tag: o.cap},
    ...both([{from: [0, .134, -.163], to: [.058, .154, -.144], r0: lip, r1: lip * 1.05, k: .009}, {from: [.058, .154, -.144], to: [.122, .206, -.07], r0: lip * 1.05, r1: lip, k: .009}]),
    {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true}, ...eyes({x: .054, y: .114, wide: o.wide ?? .038, tall: o.tall ?? .0125, slant: o.slant ?? .36, deep: .034})];
}
/** The collar behind the cap, from one temple to the other. `edge`: how far it stands out, from the crown (0) to the temple (1); it dips between two points. */
export function collar(f: Forge, edge: readonly (readonly [at: number, out: number])[], stuff: Stuff, o: {from?: number; back?: number; thick?: number} = {}) {
  const out = (a: number) => { const i = Math.max(1, edge.findIndex(e => e[0] >= a)), [p, u] = edge[i - 1], [q, v] = edge[i]; return u + (v - u) * smooth(a, p, q); }, inner = o.from ?? .93;
  f.sheet('mask', (v, u, l) => {
    const t = (u * 2 - 1), a = t * 2.12, w = out(abs(t)), at = onCap(CAP.r[0] * inner * sin(a), CAP.r[1] * inner * Math.cos(a), .002), side = V(sin(a), Math.cos(a), (o.back ?? .35)).normalize().applyAxisAngle(V(1, 0, 0), CAP.tilt), face = V(sin(a) * -.3, Math.cos(a) * -.3, -1).normalize().applyAxisAngle(V(1, 0, 0), CAP.tilt);
    return at.addScaledVector(side, w * v).addScaledVector(face, l + .008 * sin(v * PI) * -1);
  }, stuff, {rows: 7, cols: 80, thick: o.thick ?? .009, rim: .5});
}
/** The tube of light at the right temple. */
export const sight = (f: Forge, dark: Stuff, metal: Stuff) => { for (const s of [-1, 1]) { f.add('mask', new T.CylinderGeometry(.0165, .0165, .03, 16).rotateZ(PI / 2).translate(s * .096, .13, -.056), dark); f.add('mask', new T.TorusGeometry(.0165, .0042, 7, 18).rotateY(PI / 2).translate(s * .107, .13, -.056), metal); }
  for (let i = 0; i < 3; i++) f.add('mask', new T.SphereGeometry(.0038, 8, 6).translate(.126, .17 + (i ? .01 : 0), -.05 + (i === 1 ? .007 : i === 2 ? -.007 : 0)), ['#b1160c', .2, 0]); };
/** Fine lines cut in the metal, always the same for the same mask. */
export const scored = (f: Forge, n: number, seed: number, stuff: Stuff, r = .0011) => { const h = (i: number) => { const v = sin(i * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) { const x = (h(i) - .5) * .17, y = -.07 + h(i + 50) * .15, a = h(i + 90) * PI, l = .01 + h(i + 130) * .026; laid(f, [[x - Math.cos(a) * l, y - sin(a) * l], [x + (h(i + 7) - .5) * .006, y], [x + Math.cos(a) * l, y + sin(a) * l]], r, stuff, 0, 6); } };
/** A blade of horn that bends as it rises: flat on its sides, sharp at the tip. */
export function blade(f: Forge, points: XYZ[], r: number, stuff: Stuff, flat = .5) {
  const c = new T.CatmullRomCurve3(points.map(p => V(...p))), g = new T.TubeGeometry(c, 16, 1, 10), a = g.getAttribute('position'), o = V(0, 0, 0), v = V(0, 0, 0);
  for (let i = 0; i <= 16; i++) { c.getPointAt(i / 16, o); const k = r * (1 - (i / 16) ** 1.5 * .97); for (let j = 0; j < 11; j++) { const n = i * 11 + j; v.fromBufferAttribute(a, n).sub(o); a.setXYZ(n, o.x + v.x * k * flat, o.y + v.y * k, o.z + v.z * k); } }
  g.computeVertexNormals(); f.add('mask', g, stuff);
}
/** Lines laid on the finished face: `at(x,y)` is the point of its surface seen from the front. */
export function facing(volumes: readonly Volume[]) {
  const clay = new Sculpture().add(volumes), ahead = V(0, 0, -1);
  const at = (x: number, y: number, off = 0) => { const from = V(x, y, -.02); return from.addScaledVector(ahead, clay.cast(from, ahead, .3) + off); };
  return {at, line: (f: Forge, pts: readonly (readonly [number, number])[], r: number, stuff: Stuff, off = 0, n = 24) => { for (const s of SIDES) f.cord('mask', pts.map(([x, y]) => at(s * x, y, off)), r, stuff, n); }};
}
export const SIDES = [-1, 1] as const;
