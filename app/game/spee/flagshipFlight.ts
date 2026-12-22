import * as T from 'three';
import {Panels} from './Panels';
import {patch, plating, type Surface} from './flagshipPlates';
import type {HullFrame} from './flagshipShell';

type XYZ = [number, number, number];
const {sin, cos, PI, max, min} = Math;
const {lerp, smoothstep} = T.MathUtils;
const sides = [-1, 1];

/** Mouths of the twin plasma cannons, in the frame of the ship on its pads. */
export const cannonMouths: Record<string, XYZ> = {
  'classic-predator-spaceship': [.98, 1.27, -4.72], 'wolf-ship': [.82, 1.58, -3],
  'feral-spaceship': [1.3, .72, -4.2], 'kwei-ship': [3.42, 2.3, -5.3],
};

/** Twin medium range plasma cannons under the brow: ribbed jacket, open mouth, live core. */
export function cannons(b: Panels, {spec, colors: c}: HullFrame) {
  const mouth = cannonMouths[spec.id];
  if (!mouth) return;
  const [x, y, z] = mouth, long = 1.25, r = .105;
  for (const s of sides) {
    const put = (g: T.BufferGeometry, color: number, d: number, lit = false) => b.add(g.rotateX(PI / 2), color, s * x, y, z + d, lit);
    put(new T.CylinderGeometry(r * .62, r, long, 9), c.recess, long / 2 + .05);
    for (let i = 0; i < 4; i++) put(new T.CylinderGeometry(r * (.88 + .06 * i), r * (.88 + .06 * i), .05, 9), i % 2 ? c.dark : c.edge, .2 + i * .19);
    put(new T.CylinderGeometry(r * .8, r * .7, .13, 9, 1, true), c.edge, .065);
    put(new T.CircleGeometry(r * .5, 9).rotateX(PI / 2), c.glow, .03, true);
    b.beam(c.dark, [s * x, y + r * .5, z + long * .55], [s * (x - .12), y + .26, z + long * 1.15], .13);
  }
}

/** Conch folds of the 1987 hull: long lapped shells that leave the shoulder ring. */
export function folds(b: Panels, cap: Panels, s: number, f: HullFrame, surface: Surface, from: number, lintel: number, end: number) {
  const {colors: c} = f, light = new T.Color(c.alloy), dim = new T.Color(c.dark);
  const add = (out: Panels, i: number, z0: number, z1: number, v0: number, v1: number) => {
    const skin: Surface = (u, v) => {
      const z = lerp(z0, z1, u), root = lerp(.78, 0, smoothstep(z, -2.9, .2));
      const w = lerp(lerp(v0, v1, v), max(v0, .56) + .06 * v, root * (v0 < .56 ? .28 : 0));
      return surface(z, w, .02 + .125 * (1 - .82 * v) * smoothstep(u, 0, .16));
    };
    out.add(patch(s, 9, 2, skin, i % 3 === 1 ? dim : light, (u, v) => .66 + .5 * (1 - v) + .08 * sin(u * 21 + i * 2)), c.alloy, 0, 0, 0);
  };
  for (let i = 0; i < 6; i++) add(cap, i, lintel, end - .12 * ((i * 5) % 3), .1 + i * .084, .1 + (i + 1.12) * .084);
  for (let i = 0; i < 4; i++) add(b, i, from, end - .16 * ((i * 2) % 3), .622 + i * .074, .622 + (i + 1.12) * .074);
}

/** Toothed ring with its two amber lights, and the lamps of the blunt snout. */
export function shoulderRing(b: Panels, s: number, {colors: c}: HullFrame) {
  const at: XYZ = [s * 1.35, 1.9, -2.85], r = .46;
  const put = (g: T.BufferGeometry, color: number, lit = false) => b.add(g.rotateY(s * (PI / 2 + .24)), color, ...at, lit);
  put(new T.LatheGeometry([[.72, -.5], [.98, -.3], [1.02, .1], [.96, .24], [.82, .24], [.78, .05]].map(([x, y]) => new T.Vector2(x * r, y * r)), 26).rotateX(PI / 2), c.edge);
  put(new T.CircleGeometry(.8 * r, 22).translate(0, 0, .1 * r), c.recess);
  for (let i = 0; i < 12; i++) put(new T.ConeGeometry(.085 * r, .28 * r, 3).rotateZ(PI).translate(0, .7 * r, .2 * r).rotateZ(i * PI / 6), 0xd8dcd6);
  put(new T.SphereGeometry(.27 * r, 10, 7).scale(1, 1, .4).translate(-.16 * r, .04 * r, .06), c.glow, true);
  put(new T.SphereGeometry(.17 * r, 8, 6).scale(1, 1.6, .4).translate(.24 * r, -.02 * r, .06), 0xffecd2, true);
  b.add(new T.SphereGeometry(.105, 10, 7), c.edge, s * .19, 1.96, -6.5);
  b.add(new T.SphereGeometry(.075, 9, 6), 0xffecd2, s * .2, 1.985, -6.575, true);
}
/** Torn fins on the back, carried by the sliding hood. */
export function crest(cap: Panels, s: number, {colors: c, at}: HullFrame) {
  for (let i = 0; i < 6; i++) {
    const z = -.9 + i * .62, tip = z + 1.05, roof = at(tip).top - .02;
    const line = new T.QuadraticBezierCurve3(new T.Vector3(.2 + .12 * i, 2.72 - .05 * i, z), new T.Vector3(.24 + .14 * i, roof, z + .3), new T.Vector3(.22 + .16 * i, roof - .02 * i, tip));
    const fin: Surface = (u, v) => {
      const p = line.getPoint(u), a = v * 2 * PI, w = .2 * (1 - u) ** .8;
      return [p.x + .03 * cos(a) * (1 - .7 * u), min(roof, p.y + .35 * w * sin(a)), p.z + w * sin(a) * .5];
    };
    cap.add(patch(s, 5, 4, fin), i % 2 ? c.dark : c.edge, 0, 0, 0);
  }
}

/** A part that leaves the hull only once the pads are stowed. Its pose is local to its hinge. */
function deployed(b: Panels, name: string, finish: Parameters<Panels['build']>[1], open: Partial<Record<'x' | 'y' | 'z' | 'turn' | 'width' | 'height', number>>, shut: typeof open) {
  const g = b.build(name, finish);
  g.userData.poses = {open: {x: 0, y: 0, z: 0, turn: 0, width: 1, height: 1, ...open}, shut: {x: 0, y: 0, z: 0, turn: 0, width: 1, height: 1, ...shut}};
  return g;
}
/** The 1987 blade under the keel; the drum, the horned wings, the square burners and
 * the cradle of the 1719 ship. Folded away near the ground and in every hangar. */
export function flightParts(f: HullFrame, finish: Parameters<Panels['build']>[1]) {
  const {colors: c, classic, scarab} = f, parts: T.Group[] = [];
  if (classic) {
    const b = new Panels(), n = 7, long = 2.15;
    for (let i = 0; i < n; i++) {
      const r = .19 * (1 - .84 * i / n), next = .19 * (1 - .84 * (i + 1) / n);
      b.add(new T.CylinderGeometry(r, next * .84, long / n, 12).scale(.6, 1, 1.1), i % 2 ? c.dark : c.alloy, 0, -(i + .5) * long / n, 0);
      b.add(new T.TorusGeometry(r, r * .14, 5, 14).rotateX(PI / 2).scale(.6, 1, 1.1), c.edge, 0, -i * long / n, 0);
    }
    parts.push(deployed(b, 'keel-blade', finish, {y: .72, z: -1.5, turn: -.26}, {y: .52, z: -1.5, turn: -PI / 2}));
  }
  if (scarab) {
    const drum = new Panels();
    const wall = (r0: number, r1: number, h: number, y: number, color: number) => drum.add(new T.CylinderGeometry(r1, r0, h, 28), color, 0, y, 0);
    wall(1.06, .94, .5, .25, c.dark); wall(.98, 1, .12, .53, c.edge); wall(.9, .92, .42, .79, c.alloy); wall(1, 1, .1, 1.03, c.edge);
    for (let i = 0; i < 14; i++) drum.add(new T.BoxGeometry(.2, .13, .1).translate(0, 1.13, .9).rotateY(i * PI / 7), c.dark, 0, 0, 0);
    for (let i = 0; i < 20; i++) drum.add(new T.BoxGeometry(.05, .34, .04).translate(0, .79, .93).rotateY(i * PI / 10), c.dark, 0, 0, 0);
    parts.push(deployed(drum, 'crown-drum', finish, {y: 2.2, z: .5}, {y: 1.6, z: .5, width: .8, height: .1}));
    const wings = new Panels(), burners = new Panels();
    for (const s of sides) {
      const {tile, sheet} = plating(wings, s);
      // One horned plate over each engine: it rises from the drum, then droops past the pod.
      const wing = (k: number): Surface => (u, v, h) => {
        const x = .7 + 5.1 * u, y = .1 + .62 * sin(PI * u ** .62) - .5 * u ** 2.4;
        const chord = (2.2 - 1.75 * u ** 1.5) * (1 - u ** 9), z = .2 + 1.15 * u ** 2 + chord * (.5 - v) * 1.7;
        return [x, y + k * (.17 * (1 - .8 * u) * sin(PI * v) + h) - .06 * u * (1 - v), z];
      };
      sheet(c.dark, 14, 6, wing(1)); sheet(c.iron, 14, 6, (u, v) => wing(-1)(u, 1 - v, 0));
      for (let i = 0; i < 4; i++) tile(i % 2 ? c.dark : c.alloy, 5, 4, .05, (u, v, h) => wing(1)((i + .04 + .92 * u) / 4, .08 + .84 * v, h));
      sheet(c.edge, 14, 1, (u, v) => wing(1)(u, .9 + .1 * v, .03));
      for (let i = 0; i < 3; i++) sheet(c.glow, 1, 1, (u, v) => wing(1)(.3 + i * .13 + .06 * u, .46 + .05 * v, .075), true);
      // Square burner behind the pod, its hot slot and its upper horn.
      burners.box(c.dark, s * 4.3, 0, 0, 1.45, .74, 1.1);
      for (const q of [-1, 1]) { burners.box(c.edge, s * 4.3, .37 * q, .1, 1.5, .09, 1.15); burners.box(c.edge, s * (4.3 + .74 * q), 0, .1, .09, .82, 1.15); }
      for (let i = 0; i < 5; i++) burners.box(c.iron, s * (3.76 + .27 * i), .43, -.1, .12, .12, .8);
      burners.box(c.thruster, s * 4.3, 0, .57, 1.16, .5, .04, true); burners.box(0xffd9b0, s * 4.3, 0, .6, .72, .24, .03, true);
      const horn: Surface = (u, v) => { const a = v * 2 * PI, w = .17 * (1 - u); return [5 + .32 * u + w * cos(a) * .5, .3 + .86 * u, -.1 + .3 * u * u + w * sin(a)]; };
      burners.add(patch(s, 6, 8, horn), c.alloy, 0, 0, 0);
    }
    parts.push(deployed(wings, 'horned-wings', finish, {y: 2.42}, {y: 1.7, width: .3, height: .1}));
    parts.push(deployed(burners, 'square-burners', finish, {y: 1.24, z: 1.62}, {y: 1.24, z: .3, width: .5, height: .3}));
    const cradle = new Panels();
    for (const z of [-1.1, 1.3]) for (const s of sides) for (let i = 0; i < 9; i++) {
      const p = (t: number): XYZ => [s * 2.35 * cos(t * PI / 2), -1.15 * sin(t * PI / 2), z + .25 * t];
      cradle.beam(i % 2 ? c.alloy : c.dark, p(i / 9), p((i + 1.1) / 9), .27 - .012 * i);
      if (i % 2) cradle.beam(c.glow, p((i + .3) / 9).map((n, k) => k === 1 ? n - .125 : n) as XYZ, p((i + .8) / 9).map((n, k) => k === 1 ? n - .125 : n) as XYZ, .05, true);
    }
    cradle.beam(c.edge, [0, -1.15, -.85], [0, -1.15, 1.55], .24);
    parts.push(deployed(cradle, 'lower-cradle', finish, {y: .62}, {y: .62, height: .04, width: .6}));
  }
  if (!parts.length) return null;
  const root = new T.Group();
  root.name = 'flight-parts';
  root.add(...parts);
  return root;
}
/** 0 near the ground, 1 once the pads are away. */
export function openFlightParts(ship: T.Object3D, open: number) {
  const root = ship.getObjectByName('flight-parts');
  if (!root) return;
  root.visible = open > .02;
  for (const part of root.children) {
    const {open: a, shut: b} = part.userData.poses;
    part.position.set(lerp(b.x, a.x, open), lerp(b.y, a.y, open), lerp(b.z, a.z, open));
    part.rotation.x = lerp(b.turn, a.turn, open);
    part.scale.set(lerp(b.width, a.width, open), lerp(b.height, a.height, open), 1);
  }
}
