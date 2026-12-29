import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Gait} from './exoMounts';

/** The war horse of the clans: flayed muscle, a black blind head laid flat on an upright neck, bronze barding.
 * Metres. Forward is -z, the right side is +x. Every joint hangs from the trunk. */
const {PI} = Math, TAU = 2 * PI, V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp;
const TRUNK = 1.42, TAIL = 6;
export type Key = readonly [x: number, y: number, z: number, wide: number, deep: number];
export type Paint = (u: number, a: number, groove: number, c: T.Color) => void;
export type Relief = (u: number, a: number) => number;
const red = new T.Color(0x7e0d17), wet = new T.Color(0xa81d22), deep = new T.Color(0x140104), tendon = new T.Color(0xc78a72), horn = new T.Color(0x17100f), black = new T.Color(0x07080a), sheen = new T.Color(0x15171b);
const bronze = new T.Color(0x6e5540), bronzeDark = new T.Color(0x2c2119), pewter = new T.Color(0x5b5a58), copper = new T.Color(0x8d4b28), leather = new T.Color(0x2a1c15), wood = new T.Color(0x6a3a20), rope = new T.Color(0x7d766a), gold = new T.Color(0xb99a5c), mane = new T.Color(0x1c0d18), bonePale = new T.Color(0xd8c9a0);

/** Smooth value through evenly spaced keys. */
export function along(keys: readonly Key[], u: number, i: number) {
  const n = keys.length - 1, x = clamp(u, 0, 1) * n, k = Math.min(n - 1, Math.floor(x)), t = x - k, at = (q: number) => keys[clamp(q, 0, n)][i], [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
  return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
}
/** A point of a limb: `a` turns from the top (or the back) of the section, positive to the right. */
export function onLimb(keys: readonly Key[], u: number, a: number, off = 0, relief?: Relief) {
  const e = .004, c = V(along(keys, u, 0), along(keys, u, 1), along(keys, u, 2)), lo = Math.max(0, u - e), hi = Math.min(1, u + e);
  const t = V(along(keys, hi, 0) - along(keys, lo, 0), along(keys, hi, 1) - along(keys, lo, 1), along(keys, hi, 2) - along(keys, lo, 2)).normalize();
  // Sections stay square to the limb; the sideways axis is always x.
  const up = V(1, 0, 0).cross(t).normalize(); if (up.y < -.5 || t.y < -.7) up.negate();
  const side = t.clone().cross(up).normalize(), k = relief ? relief(u, a) : 1;
  if (side.x < 0) side.negate();
  const w = Math.max(.002, along(keys, u, 3)) * k + off, d = Math.max(.002, along(keys, u, 4)) * k + off;
  return c.addScaledVector(side, Math.sin(a) * w).addScaledVector(up, Math.cos(a) * d);
}
/** A closed grid of points, its colours and its smooth normals. */
export function grid(rows: number, cols: number, point: (i: number, j: number) => T.Vector3, colour: (i: number, j: number, c: T.Color) => void, closed: boolean) {
  const p: number[] = [], k: number[] = [], w: number[] = [], index: number[] = [], c = new T.Color(), n = cols + 1;
  for (let i = 0; i <= rows; i++) for (let j = 0; j < n; j++) { const v = point(i, j); p.push(v.x, v.y, v.z); colour(i, j, c); k.push(c.r, c.g, c.b); w.push(j / cols, i / rows); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * n + j, b = a + 1, q = a + n, r = b + n; index.push(a, b, q, b, r, q); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(k, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(w, 2)); g.setIndex(index); g.computeVertexNormals(); g.userData.seam = closed ? n : 0;
  return outward(g);
}
/** Turns a closed skin the right way round, whatever way its rows were given. */
function outward(g: T.BufferGeometry) {
  const p = g.getAttribute('position'), i = g.getIndex()!, a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0); let volume = 0;
  g.computeBoundingBox(); const m = g.boundingBox!.getCenter(V(0, 0, 0));
  for (let n = 0; n < i.count; n += 3) { a.fromBufferAttribute(p, i.getX(n)).sub(m); b.fromBufferAttribute(p, i.getX(n + 1)).sub(m); c.fromBufferAttribute(p, i.getX(n + 2)).sub(m); volume += a.dot(b.cross(c)); }
  if (volume < 0) { for (let n = 0; n < i.count; n += 3) { const q = i.getX(n + 1); i.setX(n + 1, i.getX(n + 2)); i.setX(n + 2, q); } g.computeVertexNormals(); }
  return joined(g);
}
/** The two edges of a closed skin share their normals. */
function joined(g: T.BufferGeometry) {
  const n = g.userData.seam as number, q = g.getAttribute('normal');
  if (n) for (let i = 0; i < q.count; i += n) { const j = i + n - 1, v = V(q.getX(i) + q.getX(j), q.getY(i) + q.getY(j), q.getZ(i) + q.getZ(j)).normalize(); q.setXYZ(i, v.x, v.y, v.z); q.setXYZ(j, v.x, v.y, v.z); }
  return g;
}
/** Bundles of fibres that run along a limb and wind around it: full in the middle, cut dark between two. */
const fibres = (count: number, wind: number, depth: number, fine = 3): (u: number, a: number) => {k: number; groove: number} => (u, a) => {
  const w = Math.abs(Math.sin(.5 * count * a + wind * u + .8 * Math.sin(4 * u + 2 * a) + .35 * Math.sin(11 * u - a))), f = Math.abs(Math.sin(.5 * count * fine * a + wind * 2.1 * u + 1.3)), big = Math.pow(w, .55), small = Math.pow(f, .5);
  return {k: 1 + depth * (big - .75) + depth * .24 * (small - .7), groove: clamp(1.25 - big * 1.6, 0, 1) + .34 * clamp(1 - small * 1.5, 0, 1)};
};
export type Swell = readonly [u: number, a: number, su: number, sa: number, k: number];
export const swollen = (list: readonly Swell[], u: number, a: number) => list.reduce((n, [q, b, su, sa, k]) => { const d = Math.atan2(Math.sin(a - b), Math.cos(a - b)); return n + k * Math.exp(-(((u - q) / su) ** 2) - (d / sa) ** 2); }, 0);
const flesh: Paint = (u, a, groove, c) => { c.copy(red).lerp(wet, .35 + .3 * Math.sin(9 * u + 3 * a)).lerp(deep, clamp(groove * clamp(Math.min(u, 1 - u) * 16, .25, 1), 0, .94)); };
function muscle(keys: readonly Key[], o: {rows: number; cols: number; count: number; wind?: number; depth?: number; swell?: readonly Swell[]; paint?: Paint; mirror?: boolean}) {
  const f = fibres(o.count, o.wind ?? 2, o.depth ?? .09), swell = o.swell ?? [], side = o.mirror ? -1 : 1;
  const angle = (j: number) => TAU * j / o.cols;
  return grid(o.rows, o.cols, (i, j) => onLimb(keys, i / o.rows, angle(j), 0, (u, a) => f(u, side * a).k + swollen(swell, u, side * a)), (i, j, c) => (o.paint ?? flesh)(i / o.rows, side * angle(j), f(i / o.rows, side * angle(j)).groove, c), true);
}
export const tube = (keys: readonly Key[], rows: number, cols: number, paint: Paint, relief?: Relief) => grid(rows, cols, (i, j) => onLimb(keys, i / rows, TAU * j / cols, 0, relief), (i, j, c) => paint(i / rows, TAU * j / cols, 0, c), true);
/** A sheet laid over a limb: rim, thickness and a darker border come with it. `off(s,t)` lifts it off the skin. */
function sheet(keys: readonly Key[], at: (s: number, t: number) => [u: number, a: number], off: (s: number, t: number) => number, tone: T.Color, dark: T.Color, thick = .012, rows = 10, cols = 22) {
  const face = (lift: number) => (i: number, j: number) => { const s = i / rows, t = j / cols, [u, a] = at(s, t); return onLimb(keys, u, a, off(s, t) + lift); };
  const edge = (s: number, t: number) => Math.min(s, 1 - s, (t < .5 ? t : 1 - t) * 1.6);
  const shade = (i: number, j: number, c: T.Color) => { const e = edge(i / rows, j / cols), x = i * 1.7 + tone.r * 90, y = j * 1.3; c.copy(tone).multiplyScalar(.8 + .1 * Math.sin(x * 2.1 + 3 * Math.sin(y)) + .08 * Math.sin(y * 2.9 + 2 * Math.sin(x * 1.3))).lerp(dark, e < .05 ? .1 : clamp(.75 - e * 3.2, 0, .6)); if (e < .02) c.lerp(new T.Color(0xc8b49a), .32); };
  const out = grid(rows, cols, face(thick), shade, false), into = grid(rows, cols, face(0), (_i, _j, c) => c.copy(dark), false);
  // A sheet is open: which side is out is known, not guessed.
  const p = out.getAttribute('position'), n = out.getAttribute('normal'), q = V(0, 0, 0), m = V(0, 0, 0), c = V(0, 0, 0); let sum = 0;
  for (let k = 0; k < p.count; k++) { q.fromBufferAttribute(p, k); m.fromBufferAttribute(n, k); const [u] = at(Math.floor(k / (cols + 1)) / rows, k % (cols + 1) / cols); c.set(along(keys, u, 0), along(keys, u, 1), along(keys, u, 2)); sum += m.dot(q.sub(c)); }
  if (sum < 0) turned(out);
  const pi = into.getAttribute('position'), ni = into.getAttribute('normal'); sum = 0;
  for (let k = 0; k < pi.count; k++) { q.fromBufferAttribute(pi, k); m.fromBufferAttribute(ni, k); const [u] = at(Math.floor(k / (cols + 1)) / rows, k % (cols + 1) / cols); c.set(along(keys, u, 0), along(keys, u, 1), along(keys, u, 2)); sum += m.dot(q.sub(c)); }
  if (sum > 0) turned(into);
  const border: [number, number][] = []; for (let j = 0; j <= cols; j++) border.push([0, j]); for (let i = 1; i <= rows; i++) border.push([i, cols]); for (let j = cols - 1; j >= 0; j--) border.push([rows, j]); for (let i = rows - 1; i > 0; i--) border.push([i, 0]);
  const rim = grid(1, border.length, (r, k) => face(r ? thick : 0)(...border[k % border.length]), (_r, _k, col) => col.copy(tone).lerp(new T.Color(0xc8b49a), .3), true);
  return [out, into, rim];
}
function turned(g: T.BufferGeometry) { const i = g.getIndex()!; for (let n = 0; n < i.count; n += 3) { const q = i.getX(n + 1); i.setX(n + 1, i.getX(n + 2)); i.setX(n + 2, q); } g.computeVertexNormals(); return g; }
export function solid(g: T.BufferGeometry, colour: T.Color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2)); g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1)));
  const n = g.getAttribute('position').count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) colour.toArray(c, i * 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  if (!g.getIndex()) g.setIndex([...Array(n).keys()]);
  return g;
}
const cord = (points: readonly T.Vector3[], radius: number, colour: T.Color, segments = 22, sides = 7) => solid(new T.TubeGeometry(new T.CatmullRomCurve3([...points]), segments, radius, sides), colour);

// ---- Shapes ----

const trunk: Key[] = [[0, -.05, -.93, .04, .07], [0, -.03, -.85, .19, .27], [0, .0, -.64, .29, .39], [0, .0, -.34, .3, .385], [0, .02, -.02, .295, .35], [0, .06, .28, .262, .29], [0, .08, .54, .3, .31], [0, .08, .78, .275, .29], [0, .06, .98, .06, .1]];
const neckLow: Key[] = [[0, -.52, .16, .06, .08], [0, -.36, .07, .2, .27], [0, -.14, .04, .222, .335], [0, .08, 0, .176, .275], [0, .28, -.045, .144, .212], [0, .46, -.072, .125, .174], [0, .58, -.09, .06, .09]];
const neckHigh: Key[] = [[0, -.16, .03, .07, .1], [0, -.06, .012, .118, .168], [0, .1, -.012, .114, .158], [0, .28, -.03, .108, .148], [0, .44, -.05, .108, .152], [0, .56, -.07, .09, .12]];
const skull: Key[] = [[0, -.10, .37, .012, .012], [0, -.045, .345, .085, .092], [0, .02, .24, .128, .128], [0, .055, .08, .132, .122], [0, .06, -.08, .118, .104], [0, .045, -.22, .1, .088], [0, .02, -.32, .078, .066], [0, 0, -.36, .02, .02]];
const muzzle: Key[] = [[0, -.12, .2, .05, .05], [0, -.075, .1, .105, .1], [0, -.055, -.08, .108, .085], [0, -.05, -.24, .094, .062], [0, -.048, -.36, .07, .042], [0, -.05, -.42, .02, .015]];
const jaw: Key[] = [[0, .02, .05, .05, .06], [0, -.012, -.06, .09, .056], [0, -.03, -.2, .083, .04], [0, -.036, -.33, .066, .03], [0, -.03, -.4, .02, .012]];
const arm: Key[] = [[0, .38, .13, .02, .06], [0, .24, .07, .085, .19], [0, .04, .01, .118, .205], [0, -.17, 0, .1, .145], [0, -.36, .004, .074, .1], [0, -.52, 0, .055, .068], [0, -.63, -.008, .064, .08], [0, -.69, -.004, .05, .06]];
const shin: Key[] = [[0, .05, 0, .05, .062], [0, -.04, 0, .058, .07], [0, -.13, .004, .042, .054], [0, -.26, .006, .036, .05], [0, -.37, .004, .04, .054], [0, -.45, -.002, .05, .06], [0, -.5, -.01, .038, .044]];
const thigh: Key[] = [[0, .27, .03, .03, .1], [0, .15, .02, .115, .24], [0, 0, .005, .145, .26], [0, -.16, -.005, .13, .215], [0, -.3, -.01, .105, .15], [0, -.41, -.004, .086, .104], [0, -.47, 0, .05, .06]];
const gaskin: Key[] = [[0, .08, 0, .06, .07], [0, 0, .004, .094, .112], [0, -.12, .02, .088, .112], [0, -.25, .02, .06, .08], [0, -.36, .016, .048, .068], [0, -.44, .02, .056, .084], [0, -.5, .01, .04, .05]];
const cannon: Key[] = [[0, .05, .012, .044, .062], [0, -.03, .01, .054, .07], [0, -.13, .004, .042, .054], [0, -.27, .002, .038, .05], [0, -.38, 0, .042, .055], [0, -.46, -.004, .052, .061], [0, -.51, -.012, .038, .044]];
const pastern: Key[] = [[0, .04, .006, .038, .044], [0, -.02, -.012, .047, .052], [0, -.075, -.045, .043, .046], [0, -.105, -.065, .05, .056]];
const hoof: Key[] = [[0, -.095, -.052, .02, .03], [0, -.098, -.056, .058, .066], [0, -.135, -.078, .07, .083], [0, -.17, -.098, .078, .094], [0, -.171, -.098, .02, .02]];

type Piece = {flesh?: T.BufferGeometry[]; gloss?: T.BufferGeometry[]; metal?: T.BufferGeometry[]; cloth?: T.BufferGeometry[]};
type Kind = keyof Piece;
const bump = (keys: readonly Key[], u: number, a: number, off: number, r: number, colour: T.Color, tall = 1) => { const p = onLimb(keys, u, a, off), g = new T.SphereGeometry(r, 9, 6); g.scale(1, tall, 1); return solid(g, colour, p.x, p.y, p.z); };

function trunkPiece(): Piece {
  const f = muscle(trunk, {rows: 80, cols: 88, count: 15, wind: 5, depth: .05, swell: [[.2, 1.35, .1, .5, .1], [.2, -1.35, .1, .5, .1], [.12, PI - .45, .09, .4, .12], [.12, PI + .45, .09, .4, .12], [.72, 1.1, .1, .55, .09], [.72, -1.1, .1, .55, .09], [.5, PI, .2, .5, -.07]],
    paint: (u, a, g, c) => { flesh(u, a, g + .12 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / .22) ** 2)) * 4, c); } });
  // The spine shows through, bone by bone.
  const spine = Array.from({length: 15}, (_, i) => bump(trunk, .3 + i * .043, 0, .004, .021, deep.clone().lerp(red, .28), .8));
  return {flesh: [f, ...spine]};
}
/** Three inlaid chevrons, one for each marshal. The split red cloth and
 * the raised rim follow the cross-sections of the moving croup. */
function championCloth():Piece{
  const metal:T.BufferGeometry[]=[],cloth:T.BufferGeometry[]=[];
  const lining=new T.Color(0x5a1624),felt=new T.Color(0xb33428),leaf=new T.Color(0xf8c460);
  for(const s of [-1,1]){
    const shape=(u:number,t:number):[number,number]=>[.688+u*.247-.014*t,s*(.09+t*(1.68+.46*Math.sin(u*PI)))];
    const off=(p:number,t:number)=>.126+.018*Math.sin(p*5*PI)-.025*t;
    cloth.push(...sheet(trunk,shape,off,felt,lining,.014,18,17));
    for(const k of [0,.935]){
      metal.push(...sheet(trunk,(u,t)=>shape(k+.065*u,t),(u,t)=>off(k+.065*u,t)+.014,leaf,bronze,.009,3,17));
    }
    for(const k of [.31,.49,.67]){
      const hem=(u:number,t:number)=>k+.061*t+.093*(1-Math.abs(2*u-1));
      metal.push(...sheet(trunk,(u,t)=>shape(u,hem(u,t)),(u,t)=>off(u,hem(u,t))+.023,leaf,bronzeDark,.01,18,3));
    }
    for(const u of [.1,.29,.5,.71,.9]){
      const [x,a]=shape(u,.89);
      metal.push(bump(trunk,x,a,off(u,.89)+.018,.018,gold));
    }
  }
  return {metal,cloth};
}
function barding(): Piece {
  const metal: T.BufferGeometry[] = [], cloth: T.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    // Breast plate: a broad shoulder leaf that ends in a point low on the flank.
    metal.push(...sheet(trunk, (p, t) => { const a = .5 + 1.75 * t, half = .105 * Math.pow(Math.sin(PI * clamp(.2 + .72 * (1 - t), 0, 1)), .6) * (1 - .82 * t ** 4); return [.235 + .03 * t + half * (2 * p - 1), s * a]; }, (p, t) => .05 + .035 * Math.sin(PI * p) + .03 * t, bronze, bronzeDark, .014, 12, 26));
    metal.push(...sheet(trunk, (p, t) => { const a = .28 + 1.0 * t, half = .075 * (1 - .6 * t ** 3); return [.285 + half * (2 * p - 1), s * a]; }, (p, t) => .085 + .03 * Math.sin(PI * p) + .012 * t, bronze, bronzeDark, .014, 10, 18));
    // Croup: one studded plate, then scales that hang over each other.
    for (let k = 4; k >= 1; k--) metal.push(...sheet(trunk, (p, t) => { const wave = .09 * Math.abs(Math.sin(PI * 2.5 * t)) - .02, a = .62 + .3 * (k - 1) + p * (.4 + wave); return [lerp(.665 + .012 * k, .965 - .012 * k, t), s * a]; }, (p, t) => .036 + .046 * p + .006 * (4 - k) + .03 * Math.sin(PI * t) * .4, bronze.clone().lerp(pewter, .12 * k), bronzeDark, .011, 7, 30));
    metal.push(...sheet(trunk, (p, t) => [lerp(.655, .955, t), s * (.02 + .82 * p * (.86 + .14 * Math.sin(PI * t)))], (p, t) => .06 + .016 * p + .02 * Math.sin(PI * t), bronze, bronzeDark, .014, 9, 24));
    for (const [u, a] of [[.71, .26], [.76, .2], [.81, .26], [.86, .2], [.74, .46], [.79, .48], [.84, .46], [.89, .4], [.72, .64], [.77, .68], [.82, .68], [.87, .62]]) { const p = onLimb(trunk, u, s * a, .09), q = onLimb(trunk, u, s * a, .2), g = new T.ConeGeometry(.013, .034, 7); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), q.sub(p).normalize())); metal.push(solid(g, bronzeDark.clone().lerp(bronze, .4), p.x, p.y, p.z)); }
    // Girth, stirrup leather and the copper claw that holds the foot.
    cloth.push(...sheet(trunk, (p, t) => [.455 + .035 * p, s * (1.0 + (PI - 1.0) * t)], () => .012, leather, deep, .01, 2, 20));
    const top = onLimb(trunk, .43, s * 1.05, .05), foot = V(s * .46, -.4, -.2); cloth.push(cord([top, V(s * .4, .02, -.2), V(s * .455, -.2, -.2), foot], .012, leather, 12, 6));
    metal.push(solid(new T.TorusGeometry(.078, .013, 7, 18, PI), copper, s * .46, -.47, -.2, 0, PI / 2 * 0, 0), solid(new T.BoxGeometry(.17, .022, .19, 1, 1, 3), copper, s * .46, -.475, -.2));
    for (const x of [-.055, 0, .055]) metal.push(solid(new T.ConeGeometry(.016, .085, 7), copper, s * .46 + x, -.468, -.33, -PI / 2 - .35, 0, 0), solid(new T.SphereGeometry(.02, 8, 6), copper, s * .46 + x, -.462, -.295));
  }
  // Felt, leather seat, and the two carved arches that keep the rider in it.
  cloth.push(...sheet(trunk, (p, t) => [lerp(.33, .665, p), lerp(-1.12, 1.12, t)], () => .014, new T.Color(0x231a22), deep, .012, 8, 26));
  cloth.push(...sheet(trunk, (p, t) => [lerp(.385, .625, p), lerp(-.86, .86, t)], (p, t) => .03 + .05 * (2 * p - 1) ** 2 + .012 * Math.cos(PI * (t - .5)), leather, deep, .022, 12, 22));
  for (const [u, lift, w] of [[.375, .15, .62], [.635, .135, .7]] as const) {
    metal.push(...sheet(trunk, (p, t) => [u + (.018 + .012 * p) * (u < .5 ? -1 : 1) * p, lerp(-w, w, t)], (p, t) => .03 + lift * p * Math.pow(Math.sin(PI * clamp(.12 + .76 * t, 0, 1)), .5), wood, bronzeDark, .03, 6, 20));
    metal.push(cord(Array.from({length: 9}, (_, i) => { const t = i / 8; return onLimb(trunk, u + .03 * (u < .5 ? -1 : 1), lerp(-w, w, t), .046 + lift * Math.pow(Math.sin(PI * (.12 + .76 * t)), .5)); }), .013, copper, 28, 7));
  }
  return {metal, cloth};
}
function neckPiece(keys: Key[], low: boolean): Piece {
  // Three long cords in front, like a windpipe between two tendons; plates of bone behind.
  const f = muscle(keys, {rows: 44, cols: 60, count: 10, wind: low ? 1.2 : .5, depth: .1, swell: low ? [[.45, 1.2, .3, .35, .07], [.45, -1.2, .3, .35, .07], [.6, PI, .5, .16, .1], [.6, PI - .62, .5, .15, .08], [.6, PI + .62, .5, .15, .08]] : [[.4, PI, .6, .17, .11], [.4, PI - .6, .6, .16, .09], [.4, PI + .6, .6, .16, .09]] });
  const ridge: T.BufferGeometry[] = [], n = low ? 6 : 6;
  for (let i = 0; i < n; i++) {
    const u = (low ? .3 : .1) + i * (low ? .125 : .135);
    for (const w of [-.2, 0, .2]) { const p = onLimb(keys, u, w, w ? .0 : .012), g = new T.SphereGeometry(w ? .024 : .032, 9, 6); g.scale(1, .62, w ? .9 : 1.25); ridge.push(solid(g, w ? red.clone().lerp(deep, .45) : deep.clone().lerp(red, .42), p.x, p.y, p.z, low ? .2 : .1)); }
  }
  return {flesh: [f, ...ridge]};
}
function headPiece(): Piece {
  const dome = tube(skull, 40, 40, (u, a, _g, c) => c.copy(black).lerp(sheen, .5 + .5 * Math.sin(a * 2 + u * 6)), (u, a) => 1 + .02 * Math.sin(a * 6 + 4 * u) * Math.sin(PI * u) - .055 * Math.exp(-(((Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - 1.25) / .2) ** 2)) * Math.sin(PI * u));
  const lip = muscle(muzzle, {rows: 26, cols: 40, count: 8, wind: 3, depth: .09}), teeth: T.BufferGeometry[] = [];
  // Square teeth, bare to the root: three curved rows wrap the whole front of the dome.
  for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) {
    const a = lerp(-1.4, 1.4, i / 10), b = [.56, .14, -.28][row], g = new T.BoxGeometry(.0272, .0385, .03, 3, 3, 2), q = g.getAttribute('position');
    for (let n = 0; n < q.count; n++) { const x = q.getX(n) / .0136, y = q.getY(n) / .01925; q.setXYZ(n, q.getX(n) * (1 - .16 * y * y), q.getY(n) * (1 - .14 * x * x), q.getZ(n) - (q.getZ(n) < 0 ? 0 : .006 * (x * x + y * y))); }
    g.computeVertexNormals();
    teeth.push(solid(g, gold.clone().lerp(bonePale, .3 + .2 * ((i * 5 + row) % 3)).lerp(deep, .1 * ((i * 7 + row * 3) % 3)), Math.sin(a) * Math.cos(b) * .094, .03 + Math.sin(b) * .086, -.235 - Math.cos(a) * Math.cos(b) * .118, b, -a, 0));
  }
  return {gloss: [dome, ...teeth], flesh: [lip]};
}
/** Carved copper at the cheek, only on a horse that carries a rider. */
function headTack(): Piece {
  const metal: T.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    for (const [y, z, r] of [[.012, -.12, .034], [-.03, -.165, .03], [-.03, -.078, .03], [-.03, -.12, .026]] as const) metal.push(solid(new T.TorusGeometry(r, .0075, 6, 16), copper, s * .117, y, z, 0, PI / 2, 0), solid(new T.TorusGeometry(r * .45, .006, 5, 12), copper.clone().lerp(gold, .25), s * .119, y, z, 0, PI / 2, 0), solid(new T.CylinderGeometry(r, r, .008, 14), copper.clone().lerp(deep, .5), s * .113, y, z, 0, 0, PI / 2));
    metal.push(cord([V(s * .118, -.06, -.12), V(s * .112, -.075, -.2), V(s * .09, -.085, -.29), V(s * .05, -.09, -.35)], .009, copper, 10, 6));
  }
  return {metal};
}
const jawPiece = (): Piece => ({flesh: [muscle(jaw, {rows: 20, cols: 36, count: 7, wind: 2, depth: .1})], gloss: Array.from({length: 9}, (_, i) => { const a = lerp(-1.2, 1.2, i / 8); return solid(new T.BoxGeometry(.017, .024, .014), gold.clone().lerp(deep, .15 * (i % 2)), Math.sin(a) * .066, .004, -.3 - Math.cos(a) * .062, 0, -a, 0); })});
/** The ribbed fan of copper that juts out under the chin. */
function chinFan(): Piece {
  const metal: T.BufferGeometry[] = [], rib = 13;
  const at = (i: number, j: number) => { const a = lerp(-1.15, 1.15, j / (rib * 2)), r = .045 + .15 * (i / 5), crest = j % 2 ? .006 : -.004; return V(Math.sin(a) * r, -.05 - .1 * (i / 5) ** 1.3 + crest, -.24 - Math.cos(a) * r); };
  const face = grid(5, rib * 2, at, (i, j, c) => c.copy(copper).lerp(deep, j % 2 ? .08 : .5).lerp(gold, i === 5 ? .3 : 0), false), under = grid(5, rib * 2, (i, j) => at(i, j).add(V(0, -.007, 0)), (_i, _j, c) => c.copy(copper).lerp(deep, .5), false);
  const flip = face.getAttribute('normal').getY(0) < 0; if (flip) turned(face); if (under.getAttribute('normal').getY(0) > 0) turned(under);
  metal.push(face, under, cord(Array.from({length: 15}, (_, j) => at(5, j / 14 * rib * 2)), .008, copper, 30, 6));
  return {metal};
}
const bone = (keys: Key[], count: number, wind: number, swell: Swell[], mirror: boolean): T.BufferGeometry => muscle(keys, {rows: 36, cols: 40, count, wind, depth: .11, swell, mirror,
  paint: (u, a, g, c) => { flesh(u, a, g, c); c.lerp(tendon, .22 * clamp((u - .62) * 3, 0, 1) * (1 - g)); }});
function armPiece(s: number): Piece { return {flesh: [bone(arm, 8, 3.4, [[.25, .9, .16, .7, .13], [.42, PI - .7, .14, .6, .14], [.86, PI, .06, .8, .1]], s < 0)]}; }
/** Overlapping bands of dark metal from the elbow to the fetlock, open behind. */
function armGuard(keys: Key[], from: number, to: number, bands: number): Piece {
  const metal: T.BufferGeometry[] = [];
  for (let k = 0; k < bands; k++) metal.push(...sheet(keys, (p, t) => [lerp(from, to, (k + p * 1.32) / bands), PI + lerp(-2.05, 2.05, t)], (p, t) => .012 + .024 * p + .008 * Math.cos(PI * (t - .5)), pewter.clone().lerp(bronzeDark, .35 + .2 * (k % 2)), bronzeDark, .008, 4, 18));
  return {metal};
}
const footPiece = (): Piece => ({flesh: [muscle(pastern, {rows: 10, cols: 20, count: 8, wind: 1, depth: .12})], gloss: [tube(hoof, 14, 22, (u, a, _g, c) => c.copy(horn).lerp(tendon, .2 * clamp(.5 - u, 0, 1) + .06 * Math.sin(a * 11)), (u, a) => 1 + .012 * Math.sin(a * 16) * Math.sin(PI * u) - (u > .3 ? .12 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / .35) ** 2)) : 0))]});
function tailPiece(k: number): Piece {
  const width = [.048, .06, .072, .078, .07, .052, .008], r0 = width[k], r1 = width[k + 1], keys: Key[] = [[0, .035, 0, r0 * .6, r0 * .6], [0, 0, 0, r0, r0], [0, -.075, 0, lerp(r0, r1, .5), lerp(r0, r1, .5)], [0, -.15, 0, r1, r1], [0, -.185, 0, r1 * .6, r1 * .6]];
  return {gloss: [tube(keys, 14, 18, (u, a, _g, c) => c.copy(mane).lerp(black, .5 + .5 * Math.sin(3 * a + 10 * (u + k))).lerp(red, .06), (u, a) => 1 + .17 * Math.abs(Math.sin(1.5 * a + 5 * (u + k))) - .1)]};
}

/** Saddle, girth and collar for a beast that is not a horse, cut to its back. In the space of its body. */
export function beastTack({hip, long, wide, tall}: {hip: number; long: number; wide: number; tall: number}) {
  const back: Key[] = [[0, hip, -long, wide * .82, tall * .84], [0, hip, -long * .3, wide, tall], [0, hip, long * .3, wide, tall], [0, hip, long, wide * .8, tall * .82]], cloth: T.BufferGeometry[] = [], metal: T.BufferGeometry[] = [], q = Math.min(.3, .26 / long);
  cloth.push(...sheet(back, (p, t) => [.54 + lerp(-q, q, p) * 1.2, lerp(-1.15, 1.15, t)], () => .02, new T.Color(0x231a22), deep, .014, 8, 26));
  cloth.push(...sheet(back, (p, t) => [.54 + lerp(-q, q, p), lerp(-.85, .85, t)], (p, t) => .036 + .05 * (2 * p - 1) ** 2 + .012 * Math.cos(PI * (t - .5)), leather, deep, .024, 12, 22));
  cloth.push(...sheet(back, (p, t) => [.52 + .03 * p, lerp(1, TAU - 1, t)], () => .018, leather, deep, .012, 2, 34), ...sheet(back, (p, t) => [.12 + .035 * p, lerp(0, TAU, t)], () => .02, leather, deep, .012, 2, 40));
  for (const e of [-1, 1]) {
    metal.push(...sheet(back, (p, t) => [.54 + e * q + e * .02 * p, lerp(-.7, .7, t)], (p, t) => .04 + .14 * p * Math.pow(Math.sin(PI * clamp(.12 + .76 * t, 0, 1)), .5), wood, bronzeDark, .03, 6, 20));
    metal.push(...sheet(back, (p, t) => [.16 + .16 * p + .04 * t, e * (.35 + 1.2 * t)], (p, t) => .04 + .03 * Math.sin(PI * p) * Math.sin(PI * t), bronze, bronzeDark, .014, 10, 18));
    const top = onLimb(back, .5, e * 1.05, .05), x = e * (wide + .1), y = hip + tall * .92 - .82; cloth.push(cord([top, V(x, y + .25, top.z - .04), V(x, y + .07, top.z - .06)], .012, leather, 10, 6));
    metal.push(solid(new T.TorusGeometry(.078, .013, 7, 18, PI), copper, x, y, top.z - .06), solid(new T.BoxGeometry(.17, .022, .19), copper, x, y, top.z - .06));
    const collar = onLimb(back, .13, e * .5, .03); cloth.push(cord([collar, V(e * .1, hip + tall + .3, lerp(collar.z, top.z, .6)), V(e * .05, hip + tall + .34, top.z - .26)], .013, rope, 18, 6));
  }
  return {cloth: mergeGeometries(cloth)!, metal: mergeGeometries(metal)!};
}

// ---- Rig ----

/** Positions of the joints, from the trunk; lengths of the bones. */
const joint = {neck: V(0, .2, -.7), mid: V(0, .44, -.07), head: V(0, .5, -.075), jaw: V(0, -.1, .0), tail: V(0, .2, .93), fore: V(.2, -.175, -.6), hind: V(.19, -.06, .6)};
const bones = {arm: .64, shin: .46, thigh: .39, gaskin: .45, cannon: .47, foot: .172};
const HALF = .42;
const beat: Record<Exclude<Gait, 'stand'>, {turns: number; order: readonly [number, number, number, number]; lift: number; bob: number; pitch: number}> = {
  // Left fore, right fore, left hind, right hind: when each hoof lands within one turn.
  walk: {turns: 2.5, order: [.25, .75, 0, .5], lift: .13, bob: .012, pitch: .012},
  trot: {turns: 1.55, order: [0, .5, .5, 0], lift: .24, bob: .034, pitch: .014},
  gallop: {turns: 1, order: [.42, .56, .02, .14], lift: .34, bob: .06, pitch: .085},
};
const CYCLE = TAU / 1.55;

/** Fine strands of a flayed muscle: a relief that only the light reads. */
let strands: T.DataTexture | undefined, stain: T.DataTexture | undefined;
function strandMap() {
  if (strands) return strands;
  const n = 256, h = new Float32Array(n * n), data = new Uint8Array(n * n * 4), at = (x: number, y: number) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = TAU * y / n, w = TAU * x / n + .5 * Math.sin(v) + .22 * Math.sin(3 * v + 1); h[y * n + x] = Math.pow(Math.abs(Math.sin(4 * w + .4 * Math.sin(2 * v))), .5) + .5 * Math.pow(Math.abs(Math.sin(11 * w + Math.sin(v))), .6) + .22 * Math.sin(29 * w + 2 * Math.sin(3 * v)) + .1 * Math.sin(7 * v + 5 * w); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = V((at(x - 1, y) - at(x + 1, y)) * 1.5, (at(x, y - 1) - at(x, y + 1)) * 1.5, 1).normalize(), i = (y * n + x) * 4; data[i] = 127.5 + 127.5 * v.x; data[i + 1] = 127.5 + 127.5 * v.y; data[i + 2] = 127.5 + 127.5 * v.z; data[i + 3] = 255; }
  const ink = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = clamp(.12 + .72 * h[i], .16, 1.1) * 232; ink[i * 4] = Math.min(255, v * 1.05); ink[i * 4 + 1] = ink[i * 4 + 2] = Math.min(255, v); ink[i * 4 + 3] = 255; }
  strands = new T.DataTexture(data, n, n); stain = new T.DataTexture(ink, n, n);
  for (const t of [strands, stain]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 2); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; }
  return strands;
}

export type SteedPose = {/** Metres travelled since the last frame, and pace in m/s. */ metres: number; pace: number; gait: Gait; time: number; dt: number; seed: number; tack: boolean; down: boolean; kick: 'left' | 'right' | 'rear' | null; heave: number; look: number; /** Turn of the heading, rad/s. */ turn: number; /** Height gained per metre ahead. */ slope: number; graze: number; ridden: boolean; airborne: boolean; /** The rider looks over its head. */ bowed?: boolean};
const kinds: Kind[] = ['flesh', 'gloss', 'metal', 'cloth'];
let stock: Record<string, Partial<Record<Kind, T.BufferGeometry>>> | undefined;
/** One set of shapes for every horse of the game. */
function shapes() {
  if (stock) return stock;
  const list: Record<string, Piece> = {
    trunk: trunkPiece(), championCloth:championCloth(), barding: barding(), neck: neckPiece(neckLow, true), mid: neckPiece(neckHigh, false), head: headPiece(), headTack: headTack(), jaw: jawPiece(), fan: chinFan(), foot: footPiece(),
    ...Object.fromEntries(Array.from({length: TAIL}, (_, k) => ['tail' + k, tailPiece(k)])), shin: {flesh: [bone(shin, 6, 1.2, [[.16, PI, .1, .8, .12]], false)]}, armGuard: armGuard(arm, .5, .84, 5), shinGuard: armGuard(shin, .02, .7, 4),
    gaskin: {flesh: [bone(gaskin, 7, 2.6, [[.3, 0, .16, .7, .12], [.84, 0, .06, .5, .16]], false)]}, cannon: {flesh: [bone(cannon, 6, 1, [[.12, 0, .1, .5, .14]], false)]},
  };
  for (const s of [-1, 1]) { list['arm' + s] = armPiece(s); list['thigh' + s] = {flesh: [bone(thigh, 9, 3.2, [[.3, .5, .2, .7, .1], [.36, PI, .2, .6, .1], [.42, 1.6, .2, .5, .08]], s < 0)]}; }
  stock = {};
  for (const [name, piece] of Object.entries(list)) { stock[name] = {}; for (const k of kinds) if (piece[k]?.length) stock[name][k] = mergeGeometries(piece[k]!)!; }
  return stock;
}

/** Folds two bones so that the end reaches (y, z), the middle joint pushed forwards. Angles about x: zero hangs, positive swings ahead. */
function reach(y: number, z: number, a: number, b: number): [number, number] {
  const d = clamp(Math.hypot(y, z), Math.abs(a - b) + .02, a + b - .004), aim = Math.atan2(-z, -y);
  return [aim + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)) - PI];
}
const ease = (t: number) => t * t * (3 - 2 * t);
type Leg = {s: number; fore: boolean; at: T.Vector3; upper: T.Group; lower: T.Group; cannon: T.Group | null; foot: T.Group; order: number};

export class SteedModel {
  readonly root = new T.Group();
  private readonly body = new T.Group();
  private award?:T.Group;
  private readonly neck = new T.Group(); private readonly mid = new T.Group(); private readonly head = new T.Group(); private readonly jaw = new T.Group();
  private readonly tail = Array.from({length: TAIL}, () => new T.Group());
  private readonly legs: Leg[] = [];
  private readonly tack: T.Object3D[] = [];
  private readonly materials: Record<Kind, T.MeshStandardMaterial>;
  private readonly hot = new T.MeshBasicMaterial({color: 0xffd84a});
  private readonly meshes: {mesh: T.Mesh; kind: Kind}[] = [];
  private readonly reins: T.Mesh[] = [];
  private phase = 0; private rate = 2.5; private go = 0; private rush = 0; private lean = 0; private heave = 0; private kick: SteedPose['kick'] = null; private lie = 0; private bow = 0; private turnLook = 0; private tilt = 0; private air = 0;
  private readonly weight = {walk: 1, trot: 0, gallop: 0};
  private veiled = false; private warm = false;

  constructor(seed = .5) {
    const tint = new T.Color().setHSL(.985 + .02 * Math.sin(seed * 40), .25, .9 + .1 * Math.sin(seed * 71));
    const make = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, ...o});
    this.materials = {flesh: make({roughness: .33, metalness: 0, color: tint, side: T.FrontSide, normalMap: strandMap(), map: stain, normalScale: new T.Vector2(.55, .55)}), gloss: make({roughness: .2, metalness: .05, side: T.FrontSide}), metal: make({roughness: .46, metalness: .35}), cloth: make({roughness: .82, metalness: 0})};
    this.root.name = 'destrier'; this.root.add(this.body); this.body.position.y = TRUNK; this.body.rotation.order = 'YXZ';
    this.put('trunk', this.body); this.put('barding', this.body, true);
    this.body.add(this.neck); this.neck.position.copy(joint.neck); this.put('neck', this.neck); this.neck.add(this.mid); this.mid.position.copy(joint.mid); this.put('mid', this.mid);
    this.mid.add(this.head); this.head.scale.setScalar(1.2); this.head.position.copy(joint.head); this.put('head', this.head); this.put('headTack', this.head, true); this.head.add(this.jaw); this.jaw.position.copy(joint.jaw); this.put('jaw', this.jaw); this.put('fan', this.jaw, true);
    let from: T.Group = this.body; this.tail.forEach((g, k) => { from.add(g); g.position.copy(k ? V(0, -.15, 0) : joint.tail); this.put('tail' + k, g); from = g; });
    for (const [n, fore, s] of [[0, true, -1], [1, true, 1], [2, false, -1], [3, false, 1]] as const) {
      const at = (fore ? joint.fore : joint.hind).clone(); at.x *= s;
      const upper = new T.Group(), lower = new T.Group(), cannonBone = fore ? null : new T.Group(), foot = new T.Group();
      upper.position.copy(at); lower.position.y = -(fore ? bones.arm : bones.thigh); this.body.add(upper); upper.add(lower);
      this.put((fore ? 'arm' : 'thigh') + s, upper); this.put(fore ? 'shin' : 'gaskin', lower);
      if (fore) { this.put('armGuard', upper, true); this.put('shinGuard', lower, true); }
      if (cannonBone) { cannonBone.position.y = -bones.gaskin; lower.add(cannonBone); this.put('cannon', cannonBone); cannonBone.add(foot); foot.position.y = -bones.cannon; } else { lower.add(foot); foot.position.y = -bones.shin; }
      this.put('foot', foot); this.legs.push({s, fore, at, upper, lower, cannon: cannonBone, foot, order: n});
    }
    for (let k = 0; k < 2; k++) { const g = new T.BufferGeometry(), n = (ROPE + 1) * 6; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).map((_, i) => rope.toArray()[i % 3] * (.55 + .45 * Math.abs(Math.sin(Math.floor(i / 18) * 1.7 + Math.floor(i / 3) % 6)))), 3)); const index: number[] = []; for (let i = 0; i < ROPE; i++) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6; index.push(a, b, a + 6, b, b + 6, a + 6); } g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(index); const m = new T.Mesh(g, this.materials.cloth); m.frustumCulled = false; this.body.add(m); this.reins.push(m); this.tack.push(m); this.meshes.push({mesh: m, kind: 'cloth'}); }
  }
  private put(name: string, to: T.Group, tack = false) {
    for (const k of kinds) { const g = shapes()[name][k]; if (!g) continue; const m = new T.Mesh(g, this.materials[k]); m.name = name; to.add(m); this.meshes.push({mesh: m, kind: k}); if (tack) this.tack.push(m); }
  }
  champion(won:boolean){
    if(won&&!this.award){
      this.award=new T.Group();
      this.award.name='Barde du tournoi';
      this.put('championCloth',this.award);
      this.body.add(this.award);
    }
    if(this.award)this.award.visible=won;
  }
  /** Where the rider sits, in the space of the trunk. */
  seat(height: number, z: number, out = new T.Vector3()) { this.root.updateMatrixWorld(); return this.body.localToWorld(out.set(0, height - TRUNK, z)); }
  turnOf(out = new T.Quaternion()) { return this.body.getWorldQuaternion(out); }

  pose(p: SteedPose) {
    const {dt} = p, soft = (k: number) => 1 - Math.exp(-dt * k), {body} = this;
    for (const t of this.tack) t.visible = p.tack;
    const gait = p.gait === 'stand' ? 'walk' : p.gait;
    let total = 0; for (const k of ['walk', 'trot', 'gallop'] as const) { this.weight[k] += ((k === gait ? 1 : 0) - this.weight[k]) * soft(6); total += this.weight[k]; }
    const mix = (f: (b: typeof beat.walk) => number) => (f(beat.walk) * this.weight.walk + f(beat.trot) * this.weight.trot + f(beat.gallop) * this.weight.gallop) / total;
    this.rate = mix(b => b.turns); this.phase = (this.phase + p.metres / CYCLE * this.rate) % 1;
    this.go += (clamp(p.pace / 1.2, 0, 1) - this.go) * soft(9); this.rush += (clamp((p.pace - 5) / 10, 0, 1) - this.rush) * soft(4); this.lean += (clamp(p.turn * p.pace * .035, -.3, .3) - this.lean) * soft(6);
    if (p.kick) this.kick = p.kick;
    this.heave += ((p.kick ? p.heave : 0) - this.heave) * soft(p.kick ? 11 : 6); this.lie += ((p.down ? 1 : 0) - this.lie) * soft(2.4); this.bow += (p.graze - this.bow) * soft(2.2); this.turnLook += (p.look - this.turnLook) * soft(5); this.tilt += (clamp(Math.atan(p.slope), -.75, .75) - this.tilt) * soft(9); this.air += ((p.airborne ? 1 : 0) - this.air) * soft(9);
    const {phase, go, heave, lie, rush, air} = this, breath = Math.sin(p.time * (1.7 + 2.6 * rush) + p.seed * 9), rear = this.kick === 'rear' ? heave : 0, side = this.kick === 'left' ? -heave : this.kick === 'right' ? heave : 0, buck = Math.abs(side), jolt = Math.sin(p.time * 13);
    const bob = mix(b => b.bob) * go, twice = gait === 'gallop' ? 1 : 2;
    const pitch = this.tilt + rear * .8 + go * mix(b => b.pitch) * Math.sin(TAU * (phase + .3)) - buck * (.2 + .22 * jolt) + air * .12;
    // It turns about its hocks when it rears, about its middle otherwise.
    const pivot = rear ? .55 : 0, drop = lie * .84, lift = bob * Math.cos(TAU * twice * phase) + .004 * breath + buck * .2 * Math.max(0, jolt);
    body.rotation.set(pitch, -side * .22 * jolt, -this.lean - side * .24 - lie * .16);
    body.position.set(0, TRUNK + lift - drop - rear * .12 + pivot * Math.sin(pitch) * 1, pivot - pivot * Math.cos(pitch));
    const cos = Math.cos(pitch), sin = Math.sin(pitch);
    for (const leg of this.legs) {
      const n = leg.order, order = mix(b => b.order[n]), duty = clamp(2 * HALF / (CYCLE / this.rate), .18, .6), t = ((phase - order) % 1 + 1) % 1, stance = t < duty, q = stance ? t / duty : (t - duty) / (1 - duty), swing = stance ? 0 : Math.sin(PI * q);
      let z = (stance ? lerp(-HALF, HALF, q) : lerp(HALF, -HALF, ease(q))) * go, y = (stance ? 0 : mix(b => b.lift) * Math.pow(swing, .8)) * go, fold = swing * go;
      const slip = .19 * z; // the shoulder blade glides with the hoof
      let rest = leg.fore ? .02 : .12;
      if (!go || go < .3) rest += .03 * leg.s * (1 - go);
      // Hooves in the space of the trunk.
      let ground = this.tilt * -(leg.at.z + z + rest);
      if (leg.fore) { const up = Math.max(rear, .8 * air); y += up * .5; z = lerp(z, leg.s > 0 ? -.34 : -.16, up); fold = Math.max(fold, up); if (rear) y += rear * (.75 + .1 * leg.s * Math.sin(p.time * 9)); }
      else { if (buck) { y += buck * .34 * Math.max(0, jolt); z += buck * .5 * Math.max(0, jolt); } if (air) { y += air * .3; z += air * .3; fold = Math.max(fold, .7 * air); } }
      if (lie) { y = lerp(y, .06, lie); z = lerp(z, leg.fore ? -.34 : -.42, lie); fold = Math.max(fold, lie); ground = lerp(ground, 0, lie); }
      const wy = ground + y + bones.foot - body.position.y, wz = leg.at.z + rest + z - body.position.z, ly = wy * cos + wz * sin, lz = -wy * sin + wz * cos;
      const hx = leg.at.y, hz = leg.at.z + slip; leg.upper.position.z = hz;
      if (leg.fore) { const [a, b] = reach(ly - hx, lz - hz, bones.arm, bones.shin); leg.upper.rotation.set(a, 0, .015 * leg.s); leg.lower.rotation.x = b; leg.foot.rotation.x = -(a + b) - pitch - 1.15 * fold; }
      else {
        const c = .1 - .75 * fold + .25 * z - pitch, ky = ly + bones.cannon * Math.cos(c), kz = lz + bones.cannon * Math.sin(c), [a, b] = reach(ky - hx, kz - hz, bones.thigh, bones.gaskin);
        leg.upper.rotation.set(a, 0, .01 * leg.s); leg.lower.rotation.x = b; leg.cannon!.rotation.x = c - a - b; leg.foot.rotation.x = -c - pitch - .9 * fold;
      }
    }
    // The neck keeps its proud line; it stretches at the gallop and answers every step.
    const over = p.bowed ? .55 : 0, nod = go * (.05 + .05 * rush) * Math.sin(TAU * twice * phase + .8), low = this.bow * (1 - go);
    this.neck.rotation.set(-.04 - over - .3 * rush * go + nod - 1.42 * low - .35 * rear - .22 * buck - lie * .7 - pitch * .35, -this.turnLook * .4 * (1 - low) + this.lean * .5, -side * .25);
    this.mid.rotation.set(-.02 - .16 * rush * go + nod * .5 - .62 * low - .12 * rear - lie * .25, -this.turnLook * .35 * (1 - low), 0);
    this.head.rotation.set(-.04 + over + .4 * rush * go - nod * .7 + 1.0 * low + .1 * rear + lie * .8 + .02 * breath, -this.turnLook * .3, side * .3 * jolt);
    this.jaw.rotation.x = -(.05 + .05 * Math.max(0, breath) * (1 + 2 * rush) + .42 * Math.max(rear, buck * .7) + .05 * low * Math.max(0, Math.sin(p.time * 6)));
    const sway = .14 * Math.sin(p.time * 1.3 + p.seed * 7);
    this.tail.forEach((g, k) => g.rotation.set([-2.2 - .2 * rush - .3 * heave + .9 * lie, .34, .4 - .12 * rush, .44 - .16 * rush, .42 - .14 * rush, .3][k] + .05 * Math.sin(p.time * (2 + 5 * rush) - k), 0, sway * (.5 + .3 * k) - this.lean * .35));
    if (p.tack) this.pullReins(p.ridden);
  }
  /** Braided rope from the cheek, along the neck, to the hand or the arch of the saddle. */
  private pullReins(held: boolean) {
    this.body.updateMatrix(); for (const g of [this.neck, this.mid, this.head]) g.updateMatrix();
    const through = (v: T.Vector3, ...chain: T.Group[]) => { for (const g of chain) v.applyMatrix4(g.matrix); return v; };
    this.reins.forEach((m, k) => {
      const s = k ? 1 : -1, hand = held ? V(-.1 + .06 * s, .72, -.34) : V(.012 * s, .53, -.245);
      const points = [through(V(.12 * s, -.05, -.12), this.head, this.mid, this.neck), through(V(.142 * s, .3, .015), this.mid, this.neck), through(V(.158 * s, .34, .03), this.neck), V(.24 * s, held ? .42 : .33, -.56), hand];
      const curve = new T.CatmullRomCurve3(points), pos = m.geometry.getAttribute('position') as T.BufferAttribute, nor = m.geometry.getAttribute('normal') as T.BufferAttribute, side = V(0, 0, 0), up = V(0, 0, 0), t = V(0, 0, 0), c = V(0, 0, 0);
      for (let i = 0; i <= ROPE; i++) { curve.getPoint(i / ROPE, c); curve.getTangent(i / ROPE, t); side.set(1, 0, 0).cross(t).normalize(); up.copy(t).cross(side); const r = .0125 + .0028 * Math.sin(i * 1.9); for (let j = 0; j < 6; j++) { const a = TAU * j / 6, x = Math.cos(a), y = Math.sin(a), n = i * 6 + j; nor.setXYZ(n, side.x * x + up.x * y, side.y * x + up.y * y, side.z * x + up.z * y); pos.setXYZ(n, c.x + nor.getX(n) * r, c.y + nor.getY(n) * r, c.z + nor.getZ(n) * r); } }
      pos.needsUpdate = nor.needsUpdate = true;
    });
  }
  /** Heat for the mask, or the veil of its rider. */
  dress(veiled: boolean, warm: boolean) {
    if (veiled !== this.veiled) { this.veiled = veiled; for (const m of Object.values(this.materials)) { m.transparent = veiled; m.opacity = veiled ? .16 : 1; m.depthWrite = !veiled; m.needsUpdate = true; } }
    if (warm !== this.warm) { this.warm = warm; for (const {mesh, kind} of this.meshes) mesh.material = warm && kind !== 'metal' && kind !== 'cloth' ? this.hot : this.materials[kind]; }
  }
  /** Shapes are shared by every horse: only what belongs to this one goes. */
  dispose() { for (const m of Object.values(this.materials)) m.dispose(); this.hot.dispose(); for (const r of this.reins) r.geometry.dispose(); this.root.removeFromParent(); }
}
const ROPE = 44;
