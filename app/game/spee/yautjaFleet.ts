import * as T from 'three';
import {Panels} from './Panels';
import {patch, patina, plating, type Surface} from './flagshipPlates';

/** Ships of the other hunters, seen in flight only: no deck, no gear, no seat.
 * Each one follows a single screen design. Metres, nose towards −Z, +Y up. */
export type FleetId = 'conque' | 'carene' | 'reserve' | 'argent' | 'harponneur' | 'ecu' | 'mere' | 'capsule';
type XYZ = [number, number, number];
/** z, half width, mid line, top, bottom. */
type Station = [number, number, number, number, number];
const {sin, cos, PI, abs, sign, min, max} = Math;
const {lerp, smoothstep} = T.MathUtils;
const sides = [-1, 1];
const RED = 0xff3b1e, AMBER = 0xffb765, WHITE = 0xffe9cf;

/** Smooth body through a few frames. v runs from the crest (0) to the keel (1). */
function body(keys: Station[], square = 1): Surface {
  const from = keys[0][0], to = keys[keys.length - 1][0];
  const at = (z: number, k: number) => {
    let i = 1;
    while (i < keys.length - 1 && keys[i][0] < z) i++;
    const a = keys[i - 1], b = keys[i], p = keys[max(0, i - 2)], q = keys[min(keys.length - 1, i + 1)];
    const dz = b[0] - a[0], t = (z - a[0]) / dz;
    const l = (b[k] - p[k]) * dz / (b[0] - p[0]), r = (q[k] - a[k]) * dz / (q[0] - a[0]);
    return lerp(a[k], b[k], t * t * (3 - 2 * t)) + t * (1 - t) * lerp(l, -r, t);
  };
  const soft = (n: number) => sign(n) * abs(n) ** square;
  return (u, v, h) => {
    const z = lerp(from, to, u), a = v * PI, c = soft(cos(a)), mid = at(z, 2), swell = h * min(1, 8 * u + .1);
    const reach = c > 0 ? at(z, 3) - mid : mid - at(z, 4);
    return [(at(z, 1) + swell) * soft(sin(a)), mid + (reach + swell) * c, z];
  };
}
/** The same skin carried elsewhere: a pod on its strut, a leaning fin. */
function carried(skin: Surface, at: XYZ, turn: XYZ = [0, 0, 0], scale: XYZ = [1, 1, 1]): Surface {
  const m = new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn, 'YXZ')), new T.Vector3(...scale));
  const p = new T.Vector3();
  return (u, v, h) => { p.set(...skin(u, v, h)).applyMatrix4(m); return [p.x, p.y, p.z]; };
}
/** A closed skin all the way round: v covers the full turn. */
const round = (skin: Surface): Surface => (u, v, h) => {
  const w = (v % 1 + 1) % 1, [x, y, z] = skin(u, w < .5 ? w * 2 : 2 - 2 * w, h);
  return [w < .5 ? x : -x, y, z];
};
/** Part of a skin, optionally slanted: the seams of a shell are never square. */
const part = (skin: Surface, u0: number, u1: number, v0: number, v1: number, slant = 0): Surface =>
  (u, v, h) => skin(min(1, max(0, lerp(u0, u1, u) + slant * (v - .5))), lerp(v0, v1, v), h);

type Kit = ReturnType<typeof plating>;
const kits = (b: Panels) => sides.map(s => ({s, ...plating(b, s)}));

/** Exhaust with its hot throat, looking towards +z before the turn. */
function exhaust(b: Panels, at: XYZ, r: number, long: number, metal: number, glow: number, turn: XYZ = [0, 0, 0]) {
  const q = new T.Euler(...turn, 'YXZ');
  const put = (g: T.BufferGeometry, color: number, lit = false) => b.add(g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(q)), color, ...at, lit);
  const lathe = (points: [number, number][], n = 28) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x * r, y)), n).rotateX(PI / 2);
  put(lathe([[.72, -long], [.98, -long * .6], [1.04, -long * .2], [1, 0], [.86, .02], [.74, -long * .25]]), metal);
  put(lathe([[1.05, -long * .42], [1.12, -long * .38], [1.12, -long * .28], [1.05, -long * .24]]), new T.Color(metal).multiplyScalar(1.5).getHex());
  put(lathe([[.86, .03], [.78, .05], [.72, -.02]]), glow, true);
  put(new T.CircleGeometry(.72 * r, 24).translate(0, 0, -long * .22), glow, true);
  put(new T.CircleGeometry(.36 * r, 20).translate(0, 0, -long * .2), WHITE, true);
  for (let i = 0; i < 12; i++) put(new T.BoxGeometry(.07 * r, .2 * r, long * .5).translate(0, 1.02 * r, -long * .4).rotateZ(i * PI / 6), metal);
}
/** Toothed ring of the oldest design, looking towards +x before the turn. */
function ringEye(b: Panels, at: XYZ, r: number, s: number, metal: number) {
  const put = (g: T.BufferGeometry, color: number, lit = false) => b.add(g.rotateY(s * (PI / 2 + .3)), color, ...at, lit);
  put(new T.LatheGeometry([[.7, -.9], [.98, -.5], [1.06, .1], [.98, .34], [.84, .34], [.8, .1]].map(([x, y]) => new T.Vector2(x * r, y * r)), 36).rotateX(PI / 2), metal);
  put(new T.CircleGeometry(.82 * r, 32).translate(0, 0, -.1 * r), 0x11161b);
  for (let i = 0; i < 22; i++) put(new T.ConeGeometry(.07 * r, .3 * r, 5).rotateZ(PI).translate(0, .7 * r, .16 * r).rotateZ(i * PI / 11), 0xd9dcd6);
  put(new T.SphereGeometry(.3 * r, 16, 10).scale(1, 1, .5).translate(-.14 * r, .05 * r, .02 * r), AMBER, true);
  put(new T.SphereGeometry(.2 * r, 12, 8).scale(1, 1.6, .5).translate(.24 * r, -.02 * r, .02 * r), WHITE, true);
}
/** Segmented blade that hangs below the keel, thinner at each ring. */
function keelBlade(b: Panels, at: XYZ, long: number, r: number, metal: number, dark: number, lean = .3) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / n, w = r * (1 - .86 * t ** .9), next = r * (1 - .86 * ((i + 1) / n) ** .9), y = -long * t, h = long / n;
    b.add(new T.CylinderGeometry(w * 1.08, next * .82, h * 1.04, 16).scale(.62, 1, 1.15).rotateX(.09), i % 2 ? dark : metal,
      at[0], at[1] + y - h / 2, at[2] + lean * (long * t));
    b.add(new T.TorusGeometry(w * 1.02, w * .13, 6, 18).rotateX(PI / 2).scale(.62, 1, 1.15), metal, at[0], at[1] + y, at[2] + lean * (long * t));
  }
}
/** Thin curved blade between two points: fins, claws, horns. */
function blade(b: Panels, s: number, color: number, root: XYZ, bend: XYZ, tip: XYZ, wide: number, thick: number, flat = 0) {
  const line = new T.QuadraticBezierCurve3(new T.Vector3(...root), new T.Vector3(...bend), new T.Vector3(...tip));
  const skin: Surface = (u, v) => {
    const p = line.getPoint(u), d = line.getTangent(u), w = wide * (1 - u) ** .8 + .02, k = thick * (1 - u) + .012, a = v * 2 * PI;
    const across = new T.Vector3(flat, 1 - flat, .001).cross(d).normalize(), up = d.clone().cross(across).normalize();
    p.addScaledVector(across, cos(a) * w).addScaledVector(up, sin(a) * k);
    return [p.x, p.y, p.z];
  };
  b.add(patch(s, 12, 12, skin), color, 0, 0, 0);
}
/** Twin medium range plasma cannons, the usual guns of a scout ship. */
function cannon(b: Panels, s: number, at: XYZ, long: number, r: number, metal: number, dark: number) {
  const [x, y, z] = at, tube = (g: T.BufferGeometry, c: number, d: number, lit = false) => b.add(g.rotateX(PI / 2), c, s * x, y, z + d, lit);
  tube(new T.CylinderGeometry(r * .62, r, long, 14), dark, 0);
  for (let i = 0; i < 4; i++) tube(new T.TorusGeometry(r * (.78 + .06 * i), r * .16, 6, 16).rotateX(PI / 2), metal, -long * .34 + i * long * .16);
  tube(new T.CylinderGeometry(r * .74, r * .66, long * .1, 14, 1, true), metal, -long * .5);
  tube(new T.CircleGeometry(r * .5, 14).rotateX(PI / 2), RED, -long * .51, true);
  b.box(dark, s * x, y + r * .7, z + long * .28, r * .9, r * .9, long * .5);
}
/** Even seams across a skin, then a lit slit where asked. */
function plates(k: Kit, skin: Surface, colors: number[], cuts: number[], strips: number[], rise: number, slant = 0) {
  for (let i = 1; i < cuts.length; i++) for (let j = 1; j < strips.length; j++)
    k.tile(colors[(i * 2 + j) % colors.length], 5, 4, rise, part(skin, cuts[i - 1], cuts[i], strips[j - 1], strips[j], slant));
}
const range = (n: number, from = 0, to = 1) => Array.from({length: n + 1}, (_, i) => lerp(from, to, i / n));
const slit = (k: Kit, skin: Surface, color: number, u0: number, u1: number, v0: number, v1: number, h: number) =>
  k.sheet(color, 6, 1, (u, v) => skin(lerp(u0, u1, u), lerp(v0, v1, v), h), true);

// 1987. Pale body folded like a conch, blunt snout with its lamps, toothed rings
// on the shoulders, ragged back, one ringed blade under the keel.
function conque(b: Panels) {
  const pale = 0x8f9ba6, mid = 0x6f7b87, dark = 0x363e47;
  const skin = body([[-16.7, .5, -.5, .1, -1], [-15.6, 1.35, -.4, .75, -1.45], [-12.4, 2, -.2, 1.5, -1.7], [-8.6, 3.9, .1, 2.9, -2.5],
    [-3, 6.6, .7, 4.8, -3], [4, 9.2, 1.3, 6.1, -2.7], [10, 9.8, 1.5, 6.1, -1.9], [14.4, 7.6, 1.4, 5, -1.2]]);
  for (const k of kits(b)) {
    const {s, sheet, tile} = k;
    sheet(dark, 40, 26, skin);
    // Folds fan out from the shoulder ring and overlap towards the crest; each
    // one stops a little further back, so the stern looks like torn feathers.
    for (let i = 0; i < 13; i++) {
      const v0 = .035 + i * .069, tail = .9 + .1 * sin(i * 2.4) ** 2, start = .2 + .05 * sin(i * PI / 13);
      const fold: Surface = (u, v, h) => {
        const t = lerp(start, tail, u), fan = lerp(.47, v0 + .085 * v, smoothstep(t, start - .06, .5));
        return skin(t, fan, .1 + h + (.42 - .4 * v) * smoothstep(u, 0, .3));
      };
      b.add(patch(s, 26, 6, fold, new T.Color(i % 3 ? pale : mid), (u, v) => .62 + .5 * (1 - v) + .12 * sin(u * 34 + i)), pale, 0, 0, 0);
      sheet(dark, 1, 4, (u, v) => fold(1, v, -.3 * u));
    }
    for (let i = 0; i < 6; i++) tile(i % 2 ? mid : pale, 3, 8, .16, part(skin, .02 + i * .034, .05 + i * .036, .02, .98, .02));
    for (let i = 0; i < 9; i++) tile(i % 2 ? dark : 0x4d5761, 3, 5, .2, part(skin, .22 + i * .078, .3 + i * .078, .004, .16 - .008 * i, .06));
    ringEye(b, [s * 3.7, .5, -8.4], 2.15, s, pale);
    // Brow lamps and the bulb under them.
    b.add(new T.SphereGeometry(.55, 16, 10), pale, s * .9, .5, -14.6);
    b.add(new T.SphereGeometry(.4, 14, 9), WHITE, s * 1.05, .62, -14.95, true);
    cannon(b, s, [2.2, -1.5, -11.6], 3.4, .34, mid, dark);
    for (let i = 0; i < 7; i++) blade(b, s, i % 2 ? dark : mid, [.7 + .5 * i, 5.2 - .16 * i, 1.5 + 1.2 * i], [1 + .7 * i, 8.4 - .25 * i, 2.4 + 1.4 * i],
      [1.1 + .9 * i, 9.2 - .6 * i, 6.6 + 1.5 * i], 1.15, .2);
    blade(b, s, mid, [6.6, 1.2, 9], [11.4, .7, 12], [12.5, .2, 16.7], 2.2, .4);
    exhaust(b, [s * 4.6, -.1, 15.4], 1.7, 3.4, mid, AMBER);
  }
  b.add(new T.SphereGeometry(.62, 18, 12), pale, 0, -1.2, -16.2);
  exhaust(b, [0, 2.6, 15.6], 1.9, 3.6, mid, AMBER);
  keelBlade(b, [0, -2.7, -1.6], 7.4, 1.25, pale, mid);
  return [[2.2, -1.5, -13.4], [-2.2, -1.5, -13.4]] as XYZ[];
}

// Temple age and comic panels: a high dome over a folded belly, an arrow brow
// with two round ports, clawed pods held out on short arms.
function carene(b: Panels) {
  const hull = 0x4a5048, lit = 0x788072, dark = 0x20251f;
  const dome = body([[-15, .7, 1.1, 1.35, .8], [-12, 4.6, 1.2, 2.6, .5], [-6, 7.4, 1.4, 5.2, .2], [2, 8.4, 1.6, 6.9, 0], [9, 7, 1.6, 6.2, .1], [14, 3.6, 1.6, 4, .4]]);
  const belly = body([[-11, 2.2, .6, 1, -.6], [-6, 5, .2, 1, -3.2], [1, 6, 0, 1, -4.4], [8, 4.6, .4, 1, -3.2], [13, 2.6, .8, 1.2, -1]]);
  const pod = round(body([[-3.7, .02, 0, .02, -.02], [-3.6, .7, 0, .9, -.9], [-2.4, 1.35, 0, 1.7, -1.6], [.6, 1.5, 0, 1.9, -1.8], [3.2, 1.05, 0, 1.2, -1.2]]));
  for (const k of kits(b)) {
    const {s, sheet, tile} = k;
    sheet(dark, 34, 18, dome); sheet(dark, 28, 18, belly);
    plates(k, dome, [hull, lit, hull], range(6, .02, .98), [.01, .13, .27, .4], .2, .07);
    tile(lit, 24, 2, .5, part(dome, .015, .97, .405, .5));
    for (let i = 0; i < 9; i++) {
      const fold: Surface = (u, v, h) => belly(lerp(.03, .97, u), lerp(.42, .52 + i * .056, sin(PI * min(1, u * .8 + .16)) ** .7) + .06 * v, .1 + h + .3 * (1 - v));
      b.add(patch(s, 24, 5, fold, new T.Color(i % 2 ? hull : lit), (_, v) => .6 + .55 * (1 - v)), hull, 0, 0, 0);
    }
    b.add(new T.TorusGeometry(.62, .2, 10, 24), lit, s * 3.05, 1.3, -13);
    b.add(new T.CircleGeometry(.6, 24).rotateY(PI), 0xff4a34, s * 3.05, 1.3, -13.02, true);
    // Red gill on the flank of the dome.
    for (let i = 0; i < 6; i++) sheet(i % 2 ? RED : dark, 1, 1, part(dome, .56 + .018 * i, .57 + .018 * i, .3, .39), false);
    b.beam(dark, [s * 5.4, -.6, 3], [s * 10.4, -1.1, 4.6], 1.1);
    b.beam(hull, [s * 5.6, .3, 4.6], [s * 10.4, -.3, 5.6], .7);
    const shell = carried(pod, [11, -.9, 4.6], [0, 0, .16]);
    sheet(dark, 16, 22, shell);
    for (let i = 0; i < 4; i++) tile(i % 2 ? lit : hull, 5, 5, .15, part(shell, .06, .9, i / 4 + .02, i / 4 + .23));
    ringEye(b, [s * 11.6, -.7, 1.8], .95, s, lit);
    exhaust(b, [s * 11, -.9, 8.3], 1.1, 1.8, hull, RED);
    blade(b, s, lit, [11.4, .5, 3.8], [14.2, 1.8, 4.4], [15, 3.6, 7.6], 1.1, .24);
    blade(b, s, hull, [11.4, -2, 3.6], [14.4, -3.2, 3.4], [14.6, -5.6, 6], 1.1, .26);
    blade(b, s, hull, [10.6, -2.2, 3.4], [11.4, -4.2, 3], [10.6, -6, 4.6], .9, .24);
    cannon(b, s, [4.2, -.2, -10], 3.2, .4, lit, dark);
    exhaust(b, [s * 2.4, 2.4, 14.6], 1.3, 2.4, hull, RED);
  }
  keelBlade(b, [0, -4.1, 1], 6.6, 1.2, lit, hull, .12);
  return [[4.2, -.2, -11.8], [-4.2, -.2, -11.8], [11.6, -.7, 0], [-11.6, -.7, 0]] as XYZ[];
}

// 2010. Beetle drop with a raised leaf on the back, long vertebral plate, two
// large pods raked back and down, two small ones above the comb of the tail.
function reserve(b: Panels) {
  const metal = 0x5c574c, gold = 0x8a7340, dark = 0x24231f, steel = 0x74736c;
  const skin = body([[-15, .15, -1.8, -1.6, -2], [-13.4, 1.6, -1.6, -.6, -2.2], [-9, 4.5, -1, 1.4, -2.3], [-3, 6.4, -.2, 3, -2.2], [3, 6, .4, 3.5, -1.9],
    [9, 4.6, .7, 3.2, -1.2], [13, 3.2, .8, 2.5, -.4]], .92);
  const pod = round(body([[-5.7, .02, .3, .32, .28], [-5.6, .9, .3, 1.7, -1.2], [-4.6, 1.75, .1, 2.2, -1.9], [-1, 1.8, 0, 2, -2], [3, 1.4, -.1, 1.3, -1.5], [6.4, .5, -.4, 0, -.7]]));
  for (const k of kits(b)) {
    const {s, sheet, tile} = k;
    sheet(dark, 38, 22, skin);
    plates(k, skin, [metal, gold, metal, steel], [.02, .16, .3, .44, .58, .72, .86, .98], [.17, .3, .42], .22, .1);
    // Ribs of the flank, as wrapped wing cases.
    for (let i = 0; i < 6; i++) tile(i % 2 ? steel : metal, 22, 2, .3, (u, v, h) => skin(lerp(.06 + .03 * i, .97, u), .43 + .062 * i + .055 * v + .02 * sin(PI * u), h));
    // The leaf: a pointed shield over the cockpit, its rim and its slot.
    const leaf: Surface = (u, v, h) => skin(lerp(.05, .52, u), v * .235 * sin(PI * u ** .8) ** .8, h);
    tile(steel, 20, 5, .55, leaf);
    sheet(gold, 20, 1, (u, v) => leaf(u, .9 + .08 * v, .56));
    sheet(0x0d0e0f, 12, 2, (u, v) => leaf(.16 + .5 * u, .2 * v * sin(PI * u), .62));
    tile(steel, 24, 2, .5, part(skin, .5, .98, 0, .1));
    for (let i = 0; i < 12; i++) tile(i % 2 ? dark : steel, 2, 2, .72, part(skin, .53 + .036 * i, .555 + .036 * i, 0, .085));
    // Comb of the tail with its cold lights.
    for (let i = 0; i < 4; i++) blade(b, s, i % 2 ? steel : dark, [.45 + .8 * i, 1.6 - .25 * i, 11.6], [.5 + .82 * i, 1.7 - .2 * i, 14], [.5 + .7 * i, 1.1 - .2 * i, 17 - .6 * i], .3, .5);
    for (let i = 0; i < 3; i++) b.box(0xa9e9ff, s * (.9 + .8 * i), 1.2 - .22 * i, 13.4, .16, .5, .5, true);
    exhaust(b, [s * 1.5, .5, 13.2], .95, 1.5, metal, AMBER);
    for (const [at, turn, size] of [[[8.6, .8, 1.6], [.42, .12, -.3], 1.12], [[4.7, 2.7, 8.4], [.16, .06, .34], .78]] as [XYZ, XYZ, number][]) {
      const shell = carried(pod, at, turn, [size, size, size]);
      sheet(dark, 18, 24, shell);
      for (let i = 0; i < 5; i++) tile(i % 2 ? steel : metal, 6, 4, .2, part(shell, .05, .5, i / 5 + .01, i / 5 + .19));
      for (let i = 0; i < 5; i++) tile(i % 2 ? metal : gold, 5, 4, .16, part(shell, .53, .93, i / 5 + .01, i / 5 + .19));
      sheet(gold, 1, 24, part(shell, .5, .53, 0, 1));
      // Ribbed mouth in front.
      const m = new T.Matrix4().compose(new T.Vector3(s * at[0], at[1], at[2]), new T.Quaternion().setFromEuler(new T.Euler(turn[0], -s * turn[1], s * turn[2], 'YXZ')), new T.Vector3(size, size, size));
      const put = (g: T.BufferGeometry, c: number, on = false) => b.add(g.applyMatrix4(m), c, 0, 0, 0, on);
      put(new T.CircleGeometry(1, 24).scale(.86, 1.35, 1).rotateY(PI).translate(0, .25, -5.62), 0x0c0c0c);
      for (let i = 0; i < 6; i++) put(new T.BoxGeometry(1.5 - .5 * abs(i - 2.5) / 2.5, .13, .3).rotateX(.5).translate(0, -.75 + .4 * i, -5.66), steel);
      put(new T.CircleGeometry(.7, 20).translate(0, -.1, 4.9), AMBER, true);
      const claw = (x: number, y: number, z: number) => { const p = new T.Vector3(x, y, z).applyMatrix4(m); return [s * p.x, p.y, p.z] as XYZ; };
      for (const x of [-.8, 0, .8]) blade(b, s, x ? steel : dark, claw(x, -.6, 4.4), claw(x * 1.2, -.5, 6.6), claw(x * .8, -1.3, 8.6), .32 * size, .3 * size);
    }
    b.beam(dark, [s * 5, .4, 1], [s * 8, .8, 1.4], 1.3);
    for (let i = 0; i < 5; i++) blade(b, s, steel, [5, -.6, -6.4 + i * .5], [6.6, -.5, -5.6 + i * .5], [7, -.9, -3.9 + i * .5], .28, .12);
    cannon(b, s, [2.7, -1.9, -9.4], 3, .34, steel, dark);
  }
  return [[2.7, -1.9, -11.2], [-2.7, -1.9, -11.2]] as XYZ[];
}

/** Flat faces between broken lines: rows of points from the nose to the stern. */
function facets(b: Panels, s: number, rows: XYZ[][], colors: number[], rise: number) {
  const {tile, sheet} = plating(b, s);
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) {
    const a = rows[i - 1][j - 1], c = rows[i - 1][j], d = rows[i][j - 1], e = rows[i][j];
    const n = new T.Vector3().crossVectors(new T.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2]), new T.Vector3(c[0] - d[0], c[1] - d[1], c[2] - d[2])).normalize();
    const face: Surface = (u, v, h) => [0, 1, 2].map(k => lerp(lerp(a[k], c[k], v), lerp(d[k], e[k], v), u) + h * n.getComponent(k)) as XYZ;
    sheet(0x101316, 1, 1, face);
    tile(colors[(i * 3 + j) % colors.length], 3, 3, rise, face);
  }
}
/** Armoured hexagonal pod of the two ships of the anthology. */
function facetPod(b: Panels, s: number, at: XYZ, size: number, colors: number[], glow: number, lean: number) {
  const [x, y, z] = at, ring = (d: number, r: number, drop = 0): XYZ[] => [90, 30, -30, -90, -150, -210, -270].map(a =>
    [x + size * (r * .82 * cos(a * PI / 180) + lean * .3), y + size * (r * 1.2 * sin(a * PI / 180) - drop), z + size * d]);
  facets(b, s, [ring(-2.5, .03, .3), ring(-1.9, 1, .1), ring(.2, 1.35), ring(1.8, 1)], colors, .1 * size);
  // Nested chevrons on the outer cheek.
  for (let i = 0; i < 3; i++) for (const q of [1, -1]) b.beam(i % 2 ? colors[0] : 0x15181b, [s * (x + size * (1.12 + lean * .3)), y + q * size * (1.1 - i * .26), z - size * (.6 - .1 * i)],
    [s * (x + size * (1.3 + lean * .3)), y, z - size * (1.3 - .36 * i)], .17 * size);
  exhaust(b, [s * (x + size * lean * .3), y, z + size * 2.3], .78 * size, size, colors[1], glow);
}

// 841. Bright silver wedge: layered dome towards the nose, one long plain rising
// to a point behind, angular pods held low and wide, engines in a row.
function argent(b: Panels) {
  const silver = 0xaab2b8, mid = 0x7f888f, dark = 0x2a3036, tones = [silver, mid, silver, 0x959da4];
  const row = (z: number, w: number, crest: number, shoulder: number, edge: number, keel: number): XYZ[] =>
    [[0, crest, z], [w * .42, shoulder, z], [w * .8, (shoulder + edge) / 2, z + .3], [w, edge, z + .6], [w * .7, (edge + keel) / 2, z + .2], [0, keel, z]];
  for (const k of kits(b)) {
    const {s} = k;
    facets(b, s, [row(-13.5, 1.3, -.9, -1.1, -1.5, -2.2), row(-11.2, 3.4, .1, -.3, -1.4, -2.6), row(-5, 6, 1.5, 1.1, -.9, -2.4),
      row(3, 6.6, 2.2, 1.7, .1, -1.6), row(10, 4.6, 2.9, 2.5, 1.5, .2), row(17, .5, 3.4, 3.3, 3.1, 2.8)], tones, .16);
    // Dome of overlapping sheets with dark slots between them.
    for (let i = 0; i < 6; i++) facets(b, s, [[-10.4 + i * 1.75, 1.5 + .3 * i, .3 + .36 * i], [-8.4 + i * 1.75, 2.1 + .22 * i, 1.2 + .42 * i]].map(([z, w, y]) =>
      [[0, y + 1, z], [w * .55, y + .75, z + .2], [w, y - .3, z + .7]] as XYZ[]), [i % 2 ? mid : silver], .16);
    for (let i = 0; i < 5; i++) b.beam(dark, [s * (2 + .22 * i), 1 + .45 * i, -7.6 + i * 1.75], [s * .5, 2.7 + .42 * i, -8.6 + i * 1.75], .16);
    // Squared nose block, open towards the front.
    facets(b, s, [[[0, -.4, -16], [1.5, -.6, -15.8], [1.9, -1.9, -15.4], [0, -2.6, -15.6]], [[0, .1, -12.6], [2.2, -.2, -12.6], [2.7, -1.8, -12.2], [0, -2.7, -12.4]]], tones, .14);
    b.box(0x0b0d0f, s * .7, -1.5, -15.75, 1.4, 1.3, .1); b.box(RED, s * .7, -1.5, -15.83, 1.1, .16, .05, true);
    b.beam(mid, [s * 5, -.7, -1], [s * 11, -2.6, 1], .8); b.beam(dark, [s * 5.4, .1, 2], [s * 11, -1.9, 3], .55);
    facetPod(b, s, [12, -2.6, 1.6], 2, tones, 0xff6a3a, .2);
    exhaust(b, [s * 2, 1.4, 11.4], 1.15, 2.4, mid, 0xff6a3a);
    exhaust(b, [s * 4.6, .7, 8.4], .9, 2, mid, 0xff6a3a);
    cannon(b, s, [3.4, -2.2, -10.6], 3.4, .4, silver, dark);
  }
  return [[3.4, -2.2, -12.6], [-3.4, -2.2, -12.6]] as XYZ[];
}

// 1942. The pilot's own machine: wide dark lozenge under a raised angular dome,
// two armoured pods held away on three struts each, harpoons and net launchers.
function harponneur(b: Panels) {
  const metal = 0x4b5450, mid = 0x39413f, dark = 0x1c2120, edge = 0x8b8a68, tones = [metal, mid, 0x434b4a];
  const row = (z: number, w: number, top: number, edgeY: number, low: number): XYZ[] =>
    [[0, top, z], [w * .5, top - .5, z + .1], [w, edgeY, z + .7], [w * .86, edgeY - 1.1, z + .6], [w * .5, low + .2, z + .1], [0, low, z]];
  for (const k of kits(b)) {
    const {s} = k;
    facets(b, s, [row(-9.6, 1.6, -.2, -.6, -1.6), row(-7.4, 4.8, .8, -.3, -2.3), row(-1.6, 8.2, 1.7, .1, -2.8), row(4.4, 7.6, 1.6, .2, -2.5), row(9, 3.6, .9, 0, -1.6)], tones, .17);
    // Angular dome and its bright ridges.
    facets(b, s, [[[0, 1, -6.8], [1.9, .8, -6.4], [3, .5, -5.8]], [[0, 3.4, -3.4], [2.6, 2.8, -3], [4.4, 1.4, -2.4]], [[0, 4.1, .6], [2.9, 3.2, .8], [4.9, 1.6, 1.2]], [[0, 2.6, 5.4], [1.9, 2.1, 5.4], [3.2, 1.4, 5.4]]], [metal, mid], .2);
    for (const [p, q] of [[[2.6, 3.1, -3], [2.9, 3.5, .8]], [[0, 3.7, -3.4], [2.6, 3.1, -3]], [[1.9, 1.1, -6.4], [2.6, 3.1, -3]]] as [XYZ, XYZ][])
      b.beam(edge, [s * p[0], p[1], p[2]], [s * q[0], q[1], q[2]], .13);
    b.box(0x0a0c0c, s * 1.3, 2.2, -5.1, 1.9, .12, 1.5);
    b.box(0xff4530, s * 1.3, 1.5, -6.05, 1.5, .1, .1, true);
    for (let i = 0; i < 7; i++) b.beam(i % 2 ? dark : metal, [s * (3.4 + .6 * i), 1.35 - .15 * i, -3.2 + .3 * i], [s * (3.1 + .6 * i), 1.5 - .15 * i, 3.4 - .3 * i], .17);
    for (const [y, z] of [[.6, -1.8], [-.5, .4], [-1.4, 2.4]]) {
      b.beam(metal, [s * 7.2, y * .8, z], [s * 13.4, y, z + .4], .5);
      b.beam(dark, [s * 7, y * .8, z], [s * 10, y * .9, z + .2], .78);
      for (const x of [8.4, 9.6, 12]) b.beam(edge, [s * x, y * .9, z + .1], [s * (x + .16), y * .9, z + .12], .86);
    }
    facetPod(b, s, [15.2, .2, .2], 2.2, tones, RED, .3);
    // Lower thruster of the pod, turned towards the ground.
    exhaust(b, [s * 15.2, -3.1, .8], .95, 1.6, metal, RED, [PI / 2 - .35, 0, 0]);
    exhaust(b, [s * 2.4, -.4, 9.6], 1.15, 2.2, metal, RED);
    cannon(b, s, [3.6, -1.7, -8], 3.4, .36, metal, dark);
    // Harpoon launcher under the brow: three barbed heads on their rail.
    for (let i = 0; i < 3; i++) {
      const x = s * (5.2 + .55 * i), y = -1.5 + .1 * i, z = -5 + .5 * i;
      b.add(new T.CylinderGeometry(.2, .2, 3, 10).rotateX(PI / 2), dark, x, y, z);
      b.add(new T.ConeGeometry(.17, 1, 4).rotateX(-PI / 2), 0xb9bdb6, x, y, z - 2);
      for (const q of [-1, 1]) b.beam(0xb9bdb6, [x, y, z - 2], [x + q * .32, y, z - 1.45], .07);
    }
    // Net drum behind it.
    b.add(new T.CylinderGeometry(.75, .62, 1.5, 12).rotateX(PI / 2), metal, s * 1.5, -2.5, -6.6);
    b.add(new T.CircleGeometry(.56, 12).rotateY(PI), 0x0b0d0d, s * 1.5, -2.5, -7.37);
    for (let i = 0; i < 6; i++) b.add(new T.SphereGeometry(.12, 8, 6), edge, s * 1.5 + .4 * cos(i * PI / 3), -2.5 + .4 * sin(i * PI / 3), -7.4);
  }
  return [[3.6, -1.7, -10], [-3.6, -1.7, -10]] as XYZ[];
}

// 2018. Broad living shield drawn to a point, thick rolled rim, sunken oval well
// on the back with its lamps, thin red signs, two armoured lobes at the stern.
function ecu(b: Panels) {
  const metal = 0x6b655d, light = 0x928a7e, dark = 0x26241f;
  const skin = body([[-21, .12, -1.6, -1.5, -1.7], [-17, 1.9, -1.2, -.4, -1.9], [-11, 5.4, -.6, 1.2, -2.3], [-3, 10.6, 0, 3, -2.8], [5, 13, .5, 4, -2.9], [12, 11.6, .8, 3.7, -2.2], [17, 7, .9, 2.6, -1]], .86);
  const lobe = round(body([[-5.6, .02, 0, .02, -.02], [-5, 1.4, 0, 1.5, -1.5], [-3.4, 2.4, 0, 2.3, -2.3], [1, 2.5, 0, 2.2, -2.3], [5, 1.5, 0, 1.2, -1.4]]));
  for (const k of kits(b)) {
    const {s, sheet, tile} = k;
    sheet(dark, 40, 26, skin);
    plates(k, skin, [metal, 0x5b564f, 0x776f65], [.05, .2, .34, .5, .66, .82, .97], [.005, .11, .21, .3], .14, .09);
    plates(k, skin, [metal, light, metal], [.04, .2, .36, .52, .68, .84, .97], [.31, .4, .455], .26, .06);
    tile(light, 30, 3, .75, part(skin, .01, .985, .46, .54));
    for (let i = 0; i < 6; i++) tile(i % 2 ? metal : light, 3, 6, .24, part(skin, .1 + .145 * i, .235 + .145 * i, .56, .97, -.05));
    // Oval well: three nested rims stepping down to a dark floor.
    const well = (r: number): Surface => (u, v, h) => {
      const a = u * PI, q = r * (1 + .1 * v), x = 4.3 * q * sin(a), z = 3 - 6.4 * q * cos(a);
      const near = (z + 21) / 38, half = x / 13;
      return [x, skin(near, min(.45, Math.asin(min(1, half)) / PI), 0)[1] + h, z];
    };
    for (let i = 0; i < 4; i++) tile(i % 2 ? light : metal, 24, 2, .85 - .16 * i, well(1.02 - .13 * i));
    b.add(patch(s, 16, 4, (u, v) => { const [x, y, z] = well(.6 * v)(u, 0, .16); return [x, y, z]; }), 0x0b0b0b, 0, 0, 0);
    for (let i = 0; i < 9; i++) sheet(i % 2 ? RED : AMBER, 1, 1, (u, v) => well(.7)(.09 + .1 * i + .035 * u, v * .7, .62), true);
    tile(light, 12, 3, .62, part(skin, .06, .34, 0, .1));
    for (let i = 0; i < 4; i++) tile(i % 2 ? metal : light, 3, 5, .5, part(skin, .74 + .055 * i, .79 + .055 * i, .005, .16, .04));
    slit(k, skin, RED, .24, .36, .035, .055, .66); slit(k, skin, RED, .8, .93, .12, .14, .3); slit(k, skin, RED, .42, .62, .43, .437, .8);
    const shell = carried(lobe, [9.8, .2, 13], [0, -.1, .1]);
    sheet(dark, 14, 22, shell);
    for (let i = 0; i < 5; i++) tile(i % 2 ? light : metal, 6, 4, .22, part(shell, .04, .94, i / 5 + .01, i / 5 + .19));
    exhaust(b, [s * 9.9, .2, 18.3], 1.4, 2.2, metal, 0xff6a3a);
    exhaust(b, [s * 3.4, .9, 17.4], 1.5, 2.6, metal, 0xff6a3a);
    for (let i = 0; i < 3; i++) blade(b, s, light, [5.4 + 1.3 * i, 3.2 - .3 * i, 9 + .8 * i], [6 + 1.5 * i, 4.8 - .4 * i, 13], [6.2 + 1.6 * i, 4.4 - .4 * i, 19 - i], 1, .2);
    cannon(b, s, [3.4, -1.9, -13], 3.8, .46, light, dark);
  }
  return [[3.4, -1.9, -15.2], [-3.4, -1.9, -15.2]] as XYZ[];
}

// 2004. Ribbed vault of the clan ship over an open throat, separate prow slung
// under it, starred fins on the flanks, spires below and hundreds of small lights.
function mere(b: Panels) {
  const metal = 0x3d4a55, light = 0x6b7b88, dark = 0x151b21, cold = 0xbfe4ff;
  const vault = body([[-46, 4, 11, 13, 9], [-38, 13, 11, 20, 5], [-22, 24, 9, 29, 0], [0, 29, 7, 33, -5], [24, 24, 6, 29, -5], [42, 13, 6, 20, -1], [54, 4, 7, 11, 4]], .95);
  const prow = body([[-66, .4, -8, -7.4, -8.6], [-56, 7, -7.4, -4.4, -10], [-42, 11.6, -6.6, -2.4, -11.4], [-24, 11, -6, -1.4, -12], [-6, 7, -5, -1, -10]]);
  for (const k of kits(b)) {
    const {s, sheet, tile} = k;
    sheet(dark, 44, 26, vault); sheet(dark, 26, 18, prow);
    // Ribs run along the vault; between them the hull is a city of ledges.
    for (let i = 0; i < 26; i++) {
      const u = .03 + i * .036;
      tile(i % 3 ? metal : light, 2, 14, i % 3 ? .9 : 1.7, part(vault, u, u + .026, .012, .72, -.05));
    }
    tile(light, 36, 2, 3, part(vault, .01, .9, 0, .055));
    for (let i = 0; i < 5; i++) tile(i % 2 ? metal : light, 24, 2, 1.1, part(vault, .06, .95, .73 + .05 * i, .77 + .05 * i));
    for (let i = 0; i < 90; i++) {
      const u = .1 + .78 * ((i * 37 % 90) / 90), v = .16 + .5 * ((i * 53 % 89) / 89);
      sheet(i % 11 ? cold : RED, 1, 1, (a, c) => vault(u + .0036 * a, v + .004 * c, 1.95), true);
    }
    plates(k, prow, [metal, light], [.03, .22, .42, .62, .82, .98], [.02, .16, .32, .46], .5, .05);
    tile(light, 20, 2, 1.2, part(prow, .01, .98, .46, .54));
    for (let i = 0; i < 12; i++) sheet(cold, 1, 1, part(prow, .2 + .06 * i, .212 + .06 * i, .4, .42), true);
    b.beam(dark, [s * 6, 3, -30], [s * 5, -4, -34], 4); b.beam(metal, [s * 8, 0, -14], [s * 6, -4, -16], 5);
    // Starred fin on its arm.
    b.beam(metal, [s * 22, 0, 12], [s * 40, -5, 14], 4.6);
    for (const [bx, by, bz, x, y, z] of [[46, 2, 10, 44, 14, 20], [50, -4, 14, 60, 1, 24], [44, -12, 12, 42, -24, 22], [40, -6, 2, 46, -9, -12]])
      blade(b, s, by > 0 ? light : metal, [38, -5, 13], [bx, by, bz], [x, y, z], 5.4, 1.3);
    for (let i = 0; i < 5; i++) blade(b, s, i % 2 ? light : metal, [4 + 3.4 * i, -4, 2 + 5 * i], [5 + 3.6 * i, -12, 4 + 5 * i], [4.6 + 3.4 * i, -21 + 1.8 * i, 9 + 5 * i], 1.7, .8);
    exhaust(b, [s * 9, 9, 49], 4.6, 8, metal, 0xffc58a);
    exhaust(b, [s * 17, 3, 42], 3.2, 7, metal, 0xffc58a);
  }
  // Orbital gun in the throat, between vault and prow.
  b.add(new T.CylinderGeometry(3.4, 4.4, 16, 28).rotateX(PI / 2), metal, 0, 1, -40);
  for (let i = 0; i < 4; i++) b.add(new T.TorusGeometry(4.6 - .28 * i, .6, 8, 30), i % 2 ? light : metal, 0, 1, -34 - 4 * i);
  b.add(new T.CircleGeometry(2.7, 28).rotateY(PI), cold, 0, 1, -48.05, true);
  keelBlade(b, [0, -8, 6], 22, 3.4, light, metal, .16);
  return [[0, 1, -50]] as XYZ[];
}

// Landing capsule of the hunts: a long dark almond, three fins opening behind to
// brake the fall, three small red engines between them.
function capsule(b: Panels) {
  const metal = 0x39434b, light = 0x7d8a93, dark = 0x12171b;
  const skin = round(body([[-2.6, .06, 0, .06, -.06], [-2.2, .4, 0, .4, -.4], [-1.2, .74, 0, .74, -.74], [.4, .8, 0, .8, -.8], [1.5, .55, 0, .55, -.55], [2, .4, 0, .4, -.4]]));
  const {sheet, tile} = plating(b, 1);
  sheet(dark, 26, 30, skin);
  for (let i = 0; i < 6; i++) {
    tile(i % 2 ? light : metal, 8, 4, .05, part(skin, .06, .58, i / 6 + .01, i / 6 + .155));
    tile(i % 2 ? metal : light, 6, 4, .045, part(skin, .61, .97, i / 6 + .03, i / 6 + .175));
    sheet(RED, 1, 1, part(skin, .3, .42, i / 6 + .16, i / 6 + .163), true);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2 * PI / 3 + PI / 2, x = cos(a), y = sin(a), c = a + PI / 3;
    blade(b, 1, light, [x * .35, y * .35, 1.3], [x * 1.5, y * 1.5, .9], [x * 2.7, y * 2.7, 2.3], .34, .07, abs(x) > .5 ? 0 : .98);
    exhaust(b, [cos(c) * .3, sin(c) * .3, 2.2], .17, .4, metal, RED);
  }
  return [] as XYZ[];
}

// The quay tug. No film shows one: a stubby carapace, four claws that close on a
// hull around a padded collar, two engines far too large for it, a winch behind.
function tug(b: Panels) {
  const metal = 0x6a5140, light = 0x9a7a58, dark = 0x1f2326, steel = 0x4f5558;
  const skin = body([[-7.6, 2.1, .1, 2, -1.7], [-6.4, 3, .1, 2.9, -2.3], [-2.5, 4.1, 0, 3.8, -2.9], [2, 4, 0, 3.6, -2.8], [6, 2.9, .2, 2.6, -2], [8.4, 1.5, .4, 1.4, -1]], .82);
  const pod = round(body([[-4.6, 1.3, 0, 1.3, -1.3], [-3.9, 1.9, 0, 1.9, -1.9], [-1, 2.3, 0, 2.2, -2.2], [2.4, 2, 0, 1.9, -1.9], [4.4, 1.5, 0, 1.4, -1.4]]));
  for (const k of kits(b)) {
    const {s, sheet, tile} = k;
    sheet(dark, 32, 24, skin);
    plates(k, skin, [metal, 0x5a4537, 0x7a6049], [.03, .2, .37, .54, .72, .96], [.09, .2, .32, .44], .16, .07);
    for (let i = 0; i < 7; i++) tile(i % 2 ? steel : metal, 3, 6, .2, part(skin, .06 + .125 * i, .165 + .125 * i, .56, .97, -.04));
    tile(light, 26, 3, .42, part(skin, .02, .97, .465, .54));
    for (let i = 0; i < 9; i++) tile(i % 2 ? metal : steel, 2, 3, .5 - .03 * abs(i - 4), part(skin, .1 + .092 * i, .175 + .092 * i, 0, .07));
    // Pilot's slit, wide and low, under a brow.
    slit(k, skin, AMBER, .105, .155, .09, .31, .42);
    tile(light, 3, 8, .55, part(skin, .165, .2, .08, .32));
    // Claws: root on the collar, elbow out, tip back towards the axis.
    for (const y of [1, -1]) {
      b.add(new T.SphereGeometry(.62, 16, 10), steel, s * 2.6, y * 1.75, -7.4);
      blade(b, s, light, [2.5, y * 1.7, -7.2], [5.6, y * 3.9, -11.2], [2.7, y * 1.9, -15], .95, .5, .5);
      blade(b, s, dark, [2.2, y * 1.4, -7.2], [4.8, y * 3.3, -10.8], [2.4, y * 1.6, -13.6], .5, .5, .5);
      b.beam(steel, [s * 2.2, y * .9, -7.2], [s * 4.05, y * 2.85, -10.8], .34);
    }
    const shell = carried(pod, [7.6, .3, 3.2]);
    sheet(dark, 16, 22, shell);
    for (let i = 0; i < 6; i++) {
      tile(i % 2 ? steel : metal, 5, 4, .18, part(shell, .04, .47, i / 6 + .012, i / 6 + .155));
      tile(i % 2 ? metal : light, 5, 4, .15, part(shell, .52, .95, i / 6 + .012, i / 6 + .155));
    }
    for (let i = 0; i < 4; i++) b.add(new T.TorusGeometry(1.42 - .2 * i, .13, 8, 28), i % 2 ? light : steel, s * 7.6, .3, -1.5 + .3 * i);
    b.add(new T.CircleGeometry(1.3, 24).rotateY(PI), 0x0b0c0d, s * 7.6, .3, -.9);
    for (const [y, z] of [[1.2, .6], [-.9, .6], [.2, 4.6]]) b.beam(y > 1 ? light : metal, [s * 3.2, y * .8, z], [s * 6, y + .3, z + .7], .8);
    exhaust(b, [s * 7.6, .3, 8.2], 1.6, 2.4, metal, 0xff7a40);
    for (const a of [-1, 0, 1]) blade(b, s, light, [9.3, .3 + a * 1.1, 4], [10.8, .3 + a * 1.9, 5.6], [10.6, .3 + a * 2.3, 9], .7, .14, 1 - abs(a));
    b.box(RED, s * 9.95, .3, 2.2, .12, .22, 1.3, true);
    b.box(AMBER, s * 1.7, -2.3, -5, .7, .3, .3, true);
  }
  // Padded collar that rests against the hull it pushes.
  b.add(new T.TorusGeometry(2.1, .55, 12, 40), dark, 0, .1, -8.1);
  for (let i = 0; i < 16; i++) { const a = (i + .5) * PI / 8; b.add(new T.BoxGeometry(.5, .72, .8).rotateZ(a - PI / 2), i % 2 ? steel : light, 2.1 * cos(a), .1 + 2.1 * sin(a), -8.2); }
  b.add(new T.CylinderGeometry(1.7, 1.7, .5, 28).rotateX(PI / 2), metal, 0, .1, -7.6);
  b.add(new T.TorusGeometry(.85, .14, 8, 24), AMBER, 0, .1, -7.95, true);
  // Winch: drum, cable, hook.
  b.add(new T.CylinderGeometry(.85, .85, 2.6, 24).rotateZ(PI / 2), dark, 0, 2.7, 5.6);
  for (let i = 0; i < 9; i++) b.add(new T.TorusGeometry(.9, .13, 6, 22).rotateY(PI / 2), i % 2 ? steel : 0x4c5459, -1.04 + .26 * i, 2.7, 5.6);
  for (const s of sides) b.add(new T.CylinderGeometry(1.25, 1.25, .2, 24).rotateZ(PI / 2), light, s * 1.4, 2.7, 5.6);
  b.beam(steel, [0, 3.5, 5.9], [0, 1.9, 9.3], .16);
  b.add(new T.TorusGeometry(.5, .16, 8, 18, 4.6).rotateY(PI / 2), light, 0, 1.4, 9.4);
}

const builders = {conque, carene, reserve, argent, harponneur, ecu, mere, capsule};
export const fleetIds = Object.keys(builders) as FleetId[];

const hullMatter = {roughness: .46, metalness: .46, onBeforeCompile: patina};
/** The tug of the clan ports, 24 m from its claws to its engines. */
export function tugShip() { const b = new Panels(); tug(b); return b.build('fleet-tug', hullMatter); }

/** One draw for the metal, one for the lights. The guns are told in the frame of the ship. */
export function fleetShip(id: FleetId) {
  const b = new Panels(), muzzles = builders[id](b);
  const root = b.build('fleet-' + id, hullMatter);
  root.userData.muzzles = muzzles;
  return {root, muzzles: muzzles.map(m => new T.Vector3(...m))};
}
