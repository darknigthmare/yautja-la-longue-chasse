import * as T from 'three';
import {COAT, Morph, type V} from './exoMorph';
import {colour as c, mix} from './exoStone';
import {SEALS, type SealPart} from './warSigils';

/** The works of a battlefield, after the terrain plates of the clan war of the 2D game (`public/game/clan-war/v235/terrain` and
 * `v243/terrain/mission-convoy-sled`): plates of blackened green steel cut at the corners, heavy bands and feet of worn bronze,
 * amber lamps by threes. The base of each piece is at y = 0 and its face looks to +z. Metres are ours: the plates give none. */
export type WarPiece = 'barrier' | 'broken' | 'core' | 'tower' | 'relay' | 'supply' | 'crate' | 'bench' | 'shelter' | 'medical' | 'beacon' | 'arch' | 'banner' | 'sled';
const {sin, cos, PI, abs} = Math, METAL = {coat: COAT.metal}, amber = c('#ff9a2a'), dark = c('#0d1213');
const steel = (k: number) => (t: number, a: number) => mix('#2a393b', '#6f8788', .34 + .3 * t + .14 * sin(k * 3.7 + a * 2) + .07 * sin(t * 23 + k)), brass = (k: number) => (t: number, a: number) => mix('#5a3d22', '#a97f4d', .3 + .34 * t + .2 * sin(k * 2.3 + a) + .08 * sin(t * 19 + k)), strap = (t: number) => mix('#3a2015', '#6d4128', .4 + .4 * sin(t * 7));
/** A rectangle with cut corners. */
const cut = (w: number, h: number, k: number, low = 0): [number, number][] => [[-w + k, low], [w - k, low], [w, low + k], [w, h - k], [w - k, h], [-w + k, h], [-w, h - k], [-w, low + k]];
const lamps = (m: Morph, x: number, y: number, z: number, n = 3, r = .055, on = true, turn = 0) => { for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * r * 3.1; m.ball([x + u * cos(turn), y, z - u * sin(turn)], [r, r, r], {paint: on ? amber : c('#3b3226'), coat: COAT.glass, glow: on ? 1.5 : 0, sides: 10, steps: 6}); } };
/** Slanted notches, cut in every panel of the plates. */
const notches = (m: Morph, x: number, y: number, z: number, n: number, step = .16) => { for (let i = 0; i < n; i++) m.box([x + (i - (n - 1) / 2) * step, y, z], [.052, .012, .012], {paint: brass(i), ...METAL, turn: [0, 0, -.6]}); };
/** Engraved lines: thin dark grooves that turn at right angles. */
const groove = (m: Morph, p: readonly (readonly [number, number])[], z: number, w = .012) => { for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i], l = Math.hypot(x - a, y - b); m.box([(a + x) / 2, (b + y) / 2, z], [l / 2, w, .008], {paint: dark, ...METAL, turn: [0, 0, Math.atan2(y - b, x - a)], worn: 0}); } };
const foot = (m: Morph, x: number, z: number, turn: number, r = .3) => { m.box([x, .07, z], [r, .1, r * .8], {paint: brass(x + z), ...METAL, turn: [0, turn, 0], taper: .72}); m.box([x, .2, z], [r * .6, .07, r * .5], {paint: brass(x - z), ...METAL, turn: [0, turn, 0], taper: .7}); };
/** A band of bronze that follows a folded roof. */
const band = (m: Morph, line: readonly (readonly [number, number])[], z: number, half: number, thick = .055) => { for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [x, y] = line[i], l = Math.hypot(x - a, y - b); m.box([(a + x) / 2, (b + y) / 2, z], [l / 2 + thick * .7, thick, half], {paint: brass(i + z * 3), ...METAL, turn: [0, 0, Math.atan2(y - b, x - a)]}); } };
const beam = (m: Morph, from: V, to: V, w: number, d: number, k: number, paint = brass(k)) => { const a = new T.Vector3(...from), b = new T.Vector3(...to), l = a.distanceTo(b), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()), e = new T.Euler().setFromQuaternion(q, 'YXZ'); a.add(b).multiplyScalar(.5); m.box([a.x, a.y, a.z], [w, l / 2, d], {paint, ...METAL, turn: [e.x, e.y, e.z]}); };

function barrier(m: Morph, broken: boolean) {
  const W = 2.85, H = 3.05;
  // Front and back alike: a hunter takes cover on either side.
  m.plate(cut(W, H, .5), .5, {paint: steel(1), bevel: .05});
  for (const s of [1, -1]) {
    const z = s * .25, f = s > 0 ? 0 : PI;
    m.plate([[-W + .28, .34], [-W + .92, .26], [-W + 1.08, .8], [-W + 1.0, 2.0], [-W + .72, 2.72], [-W + .3, 2.3]], .14, {paint: brass(2), at: [0, 0, z], turn: [0, f, 0], bevel: .035});
    m.plate([[1.42, .3], [1.86, .3], [2.0, 1.1], [1.88, 2.1], [2.08, 2.84], [1.6, 2.92], [1.46, 2.2], [1.6, 1.2]], .14, {paint: brass(3), at: [0, 0, z], turn: [0, f, 0], bevel: .035});
    m.plate([[-1.42, .5], [-1.2, .34], [1.02, .34], [1.24, .56], [1.24, 2.42], [1.0, 2.66], [-1.02, 2.66], [-1.42, 2.3]], .1, {paint: (t: number) => mix('#36464a', '#64777a', .3 + .5 * t), at: [-.02 * s, 0, z], turn: [0, f, 0], bevel: .03});
    m.plate([[-1.1, .98], [-.9, .8], [.76, .8], [.96, 1.0], [.96, 2.2], [.78, 2.38], [-.84, 2.38], [-1.1, 2.14]], .13, {paint: (t: number) => mix('#111a1c', '#223033', t), at: [-.02 * s, 0, z], turn: [0, f, 0], bevel: .02});
    notches(m, -.04 * s, .58, z + s * .06, 6, .26); lamps(m, -1.18 * s, 2.8, z + s * .03, 1, .06, !broken); lamps(m, 1.2 * s, 2.86, z + s * .03, 1, .06, !broken);
    groove(m, [[2.6 * s, .6], [2.6 * s, 1.9], [2.3 * s, 2.2], [2.3 * s, 2.7]], z + s * .005); groove(m, [[-2.65 * s, .7], [-2.65 * s, 1.5], [-2.72 * s, 1.7]], z + s * .005); groove(m, [[-.4 * s, 1.55], [-.1 * s, 1.62]], z + s * .068); groove(m, [[.3 * s, 1.95], [.62 * s, 2.02]], z + s * .068);
    if (broken) for (const [x, y, u, v] of [[.05, 2.4, .3, 1.9], [.3, 1.9, -.05, 1.6], [-.05, 1.6, .22, 1.15], [.22, 1.15, 0, .8], [.3, 1.9, .7, 1.75], [-.05, 1.6, -.5, 1.42]]) { const l = Math.hypot(u - x, v - y); m.box([s * (x + u) / 2, (y + v) / 2, z + s * .07], [l / 2 + .02, .045, .02], {paint: c('#050607'), ...METAL, turn: [0, 0, Math.atan2(v - y, s * (u - x))], worn: 0}); }
    foot(m, -2.25, s * .52, 0, .36); foot(m, 2.25, s * .52, 0, .36);
  }
  if (broken) for (let i = 0; i < 9; i++) m.rock([-1.6 + i * .42 + .2 * sin(i * 5), .06, .7 + .5 * abs(sin(i * 2.7))], [.16 + .1 * abs(sin(i * 3)), .09, .13], {paint: steel(i), seed: i, coat: COAT.metal, fine: .5});
}
function core(m: Morph) {
  // The battery: an open pillar, its hot column behind three bars.
  m.box([0, .1, 0], [.95, .12, .95], {paint: brass(1), ...METAL, taper: .93}); m.box([0, .26, 0], [.82, .07, .82], {paint: brass(4), ...METAL});
  for (const [x, z, k] of [[-.62, -.5, 1], [.62, -.5, 2]]) m.plate([[-.12, 0], [.14, 0], [.14, 2.5], [.02, 2.75], [-.12, 2.6]], 1.05, {paint: steel(k), at: [x, .3, z + .42], turn: [0, x > 0 ? PI : 0, 0]});
  m.plate(cut(.72, 2.7, .1), .16, {paint: steel(5), at: [0, .3, -.6]}); m.box([0, 1.55, -.3], [.44, 1.12, .12], {paint: amber, coat: COAT.glass, glow: 1.1}); m.box([0, 1.55, .02], [.3, 1.05, .16], {paint: c('#ff7a16'), coat: COAT.glass, glow: 1.25});
  for (let i = 0; i < 4; i++) m.box([0, .85 + i * .46, .36], [.52, .035, .045], {paint: steel(i), ...METAL, turn: [0, 0, .12]});
  m.plate([[-.82, 0], [.82, 0], [.66, .34], [.34, .56], [-.34, .56], [-.66, .34]], 1.5, {paint: steel(7), at: [0, 3.02, 0], bevel: .05}); m.box([0, 3.06, .0], [.86, .06, .8], {paint: brass(6), ...METAL}); m.turned([0, 3.56, 0], [[.26, 0], [.26, .08], [.17, .14]], {paint: brass(2), coat: COAT.metal, sides: 14}); m.ball([0, 3.8, 0], [.16, .16, .16], {paint: amber, coat: COAT.glass, glow: 1.6});
  for (const s of [-1, 1]) { m.box([s * .8, 1.7, .1], [.05, 1.2, .3], {paint: brass(s), ...METAL}); groove(m, [[s * .3, 2.8], [s * .5, 2.6], [s * .5, 2.2]], -.7); }
}
function tower(m: Morph) {
  // Four legs, a tray with cut corners, two posts and a folded roof.
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { beam(m, [x * 1.5, .1, z * 1.5], [x * .95, 2.75, z * .95], .15, .15, x + z * 2); foot(m, x * 1.55, z * 1.55, x * z * PI / 4, .38); }
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, at: V = [sin(a) * 1.02, 0, cos(a) * 1.02]; m.plate([[-1.02, .5], [1.02, .5], [.86, 2.6], [-.86, 2.6]], .12, {paint: steel(i), at, turn: [-.12, a, 0]}); for (let k = 0; k < 3; k++) m.plate([[-.5, 0], [.5, 0], [.4, .24], [-.4, .24]], .08, {paint: steel(i + k * 2), at: [sin(a) * (1.13 - k * .06), .95 + k * .44, cos(a) * (1.13 - k * .06)], turn: [-.12, a, 0]}); }
  m.plate(cut(1.55, 3.1, .48).map(([x, y]) => [x, y - 1.55] as [number, number]), .22, {paint: steel(4), at: [0, 2.82, 0], turn: [PI / 2, 0, 0]}); m.box([0, 2.96, 0], [1.3, .03, 1.3], {paint: mixPlank, ...METAL});
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, front = i === 0, h = front ? .72 : .95; m.plate([[-1.06, 0], [1.06, 0], [1.12, h * .8], [.96, h], [-.96, h], [-1.12, h * .8]], .16, {paint: steel(i + 6), at: [sin(a) * 1.56, 2.9, cos(a) * 1.56], turn: [.08, a, 0]}); if (!front) m.box([sin(a) * 1.66, 2.9 + h * .7, cos(a) * 1.66], i % 2 ? [.03, .07, .4] : [.4, .07, .03], {paint: dark, ...METAL}); }
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; m.plate(cut(.46, .9, .1), .15, {paint: steel(i + 2), at: [sin(a) * 1.78, 2.9, cos(a) * 1.78], turn: [.06, a, 0]}); }
  m.box([0, 2.76, 1.5], [1.2, .08, .16], {paint: brass(3), ...METAL}); m.plate(cut(.5, .3, .07), .08, {paint: c('#131a1b'), ...METAL, at: [0, 3.1, 1.7]}); lamps(m, 0, 3.25, 1.76, 3, .075);
  for (const x of [-1, 1]) for (const z of [-1, .25]) { beam(m, [x * 1.62, 2.7, z * 1.15], [x * 1.6, 4.9, z * 1.15], .13, .15, x * 3 + z); beam(m, [x * 1.6, 4.85, z * 1.15], [x * 1.1, 5.5, z * 1.15], .12, .14, x + z); }
  roof(m, [[-1.95, 4.95], [-1.72, 5.3], [-.95, 5.72], [.95, 5.72], [1.72, 5.3], [1.95, 4.95]], -1.65, 1.35, [-.95, .72]);
}
const mixPlank = (t: number, a: number) => mix('#1b1613', '#463627', .4 + .3 * sin(t * 9 + a * 3));
/** A roof of thick plates folded along `line`, between two depths, under bands of bronze. */
function roof(m: Morph, line: readonly (readonly [number, number])[], z0: number, z1: number, bands: readonly number[]) {
  const z = (z0 + z1) / 2, d = (z1 - z0) / 2;
  for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [x, y] = line[i], l = Math.hypot(x - a, y - b), turn = Math.atan2(y - b, x - a); m.box([(a + x) / 2, (b + y) / 2, z], [l / 2 + .05, .11, d - .04 * abs(i - line.length / 2)], {paint: steel(i * 1.7), ...METAL, turn: [0, 0, turn]}); if (l > .7) { const nx = -sin(turn) * .13, ny = cos(turn) * .13; m.box([(a + x) / 2 + nx, (b + y) / 2 + ny, z], [l * .27, .035, d * .4], {paint: steel(i + 9), ...METAL, turn: [0, 0, turn]}); } }
  for (const q of bands) band(m, line.map(([x, y], i) => [x, y + (i && i < line.length - 1 ? .13 : .04)] as [number, number]), q, .15, .05);
}
function relay(m: Morph, on = true) {
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; foot(m, sin(a) * .85, cos(a) * .85, a, .3); }
  m.box([0, .45, 0], [.8, .42, .62], {paint: steel(1), ...METAL, taper: .78}); m.plate([[-.78, 0], [.78, 0], [.5, .62], [-.5, .62]], .1, {paint: steel(3), at: [0, .12, .62], turn: [-.2, 0, 0]}); groove(m, [[-.4, .3], [-.1, .5], [.1, .5], [.4, .3]], .68);
  m.box([0, 1.55, 0], [.72, .78, .55], {paint: steel(5), ...METAL, taper: .94}); m.box([.86, 1.45, -.12], [.07, .85, .42], {paint: steel(6), ...METAL, turn: [0, .2, 0]}); m.box([-.86, 1.45, -.12], [.07, .85, .42], {paint: steel(7), ...METAL, turn: [0, -.2, 0]});
  for (const [x, y] of [[-.66, 1.45], [.5, 1.7]]) m.box([x, y, .55], [.12, .82, .07], {paint: brass(x * 5), ...METAL});
  m.plate(cut(.42, 1.05, .1), .08, {paint: c('#12191a'), at: [-.08, 1.1, .57]}); lamps(m, -.08, 1.98, .62, 3, .06, on); notches(m, -.08, 1.24, .62, 5, .13); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) m.box([-.08 + s * .08, 1.72 - i * .11, .62], [.1, .016, .01], {paint: brass(i), ...METAL, turn: [0, 0, s * .5]});
  m.box([0, 2.36, 0], [.46, .05, .34], {paint: dark, ...METAL}); m.box([0, 2.75, 0], [.12, .42, .1], {paint: brass(2), ...METAL, taper: .7});
  for (const s of [-1, 1]) { beam(m, [0, 3.05, 0], [s * .36, 3.38, 0], .1, .09, s, steel(s + 2)); beam(m, [s * .36, 3.34, 0], [s * .34, 3.85, 0], .1, .09, s, steel(s + 4)); m.ball([s * .34, 3.9, 0], [.05, .05, .05], {paint: on ? amber : dark, coat: COAT.glass, glow: on ? 1.4 : 0, sides: 8, steps: 5}); }
}
/** Three amber eyes on a post: a beacon that a patrol can carry. */
function beacon(m: Morph) {
  for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; foot(m, sin(a) * .72, cos(a) * .72, a, .3); } m.plate([[-.7, 0], [.7, 0], [.82, .2], [.4, .62], [-.4, .62], [-.82, .2]], .95, {paint: steel(2), at: [0, .1, 0], bevel: .06}); lamps(m, 0, .4, .5, 1, .05);
  m.box([0, 1.55, 0], [.2, .95, .18], {paint: brass(1), ...METAL, taper: .92}); for (const s of [-1, 1]) m.box([s * .23, 1.5, -.02], [.07, .95, .2], {paint: steel(s), ...METAL}); for (let i = 0; i < 6; i++) m.box([0, .95 + i * .23, .18], [.15, .02, .02], {paint: dark, ...METAL, turn: [0, 0, .3]});
  m.plate([[-.2, 0], [.2, 0], [.36, .22], [.28, .58], [-.28, .58], [-.36, .22]], .42, {paint: steel(6), at: [0, 2.44, 0], bevel: .05}); for (const s of [-1, 1]) { m.box([s * .1, 2.74, .22], [.055, .15, .03], {paint: amber, coat: COAT.glass, glow: 1.5, turn: [0, 0, -s * .12]}); beam(m, [s * .22, 2.98, 0], [s * .3, 3.42, 0], .055, .06, s, steel(s)); }
}
function chest(m: Morph, w: number, h: number, d: number, k: number) {
  m.box([0, h * .5, 0], [w, h * .5, d], {paint: steel(k), ...METAL, taper: .95}); for (const x of [-w * .62, w * .62]) { m.box([x, h * .52, d + .01], [.13, h * .52, .05], {paint: brass(x), ...METAL}); m.box([x, h + .02, 0], [.13, .05, d + .04], {paint: brass(x + 1), ...METAL}); m.box([x, h * .52, -d - .01], [.13, h * .52, .05], {paint: brass(x + 2), ...METAL}); }
}
function supply(m: Morph) {
  // The reserve: a long table of plates with a rim of bronze, its lid raised over the ingots.
  chest(m, 1.75, 1.0, .82, 3); m.box([0, 1.04, 0], [1.86, .07, .93], {paint: brass(4), ...METAL}); m.box([0, 1.09, 0], [1.66, .05, .73], {paint: c('#0f1516'), ...METAL}); notches(m, -.2, .3, .86, 8, .22); lamps(m, .5, .62, .86, 1, .06);
  for (let i = 0; i < 6; i++) m.box([-1.1 + i * .44, 1.19, .02], [.1, .06, .34], {paint: i % 2 ? brass(i) : c('#7b8c86'), ...METAL, turn: [0, .25, 0]}); m.plate(cut(1.8, 1.5, .12), .12, {paint: brass(6), at: [0, 1.1, -.88], turn: [-.24, 0, 0]}); m.plate(cut(1.6, 1.22, .06), .16, {paint: steel(8), at: [0, 1.24, -.89], turn: [-.24, 0, 0]}); for (const y of [1.7, 2.0]) m.box([0, y, -.93 + (y - 1.2) * -.24 + .09], [1.1, .016, .015], {paint: brass(y), ...METAL, turn: [-.24, 0, 0]});
  for (const x of [-1.7, 1.7]) for (const z of [-.8, .8]) foot(m, x, z, 0, .22);
}
function crate(m: Morph) {
  chest(m, 1.25, 1.35, .72, 5); m.plate([[-1.3, 0], [1.3, 0], [1.12, .34], [.7, .5], [-.7, .5], [-1.12, .34]], 1.5, {paint: steel(2), at: [0, 1.34, 0], bevel: .05}); for (const x of [-.78, .78]) m.box([x, 1.72, 0], [.14, .16, .79], {paint: brass(x), ...METAL}); lamps(m, 0, 1.58, .8, 3, .055);
  for (const [x, y] of [[-.34, 1.05], [.34, 1.05], [0, .48]]) { m.plate(cut(y > 1 ? .3 : .62, .42, .06), .06, {paint: c('#1a2425'), at: [x, y - .2, .74]}); m.box([x, y + .04, .8], [.13, .03, .03], {paint: brass(x), ...METAL}); } for (const x of [-1.15, 1.15]) for (const z of [-.66, .66]) foot(m, x, z, 0, .24);
}
function bench(m: Morph) {
  m.box([0, 1.0, 0], [1.6, .1, .7], {paint: steel(3), ...METAL}); m.box([0, .88, .02], [1.66, .05, .74], {paint: brass(1), ...METAL}); m.box([0, .5, 0], [.62, .36, .5], {paint: steel(5), ...METAL}); for (const x of [-.28, .28]) { m.plate(cut(.24, .3, .05), .05, {paint: steel(7), at: [x, .42, .52]}); m.box([x, .6, .56], [.1, .025, .025], {paint: brass(x), ...METAL}); }
  for (const x of [-1.4, 1.4]) for (const z of [-.55, .55]) { beam(m, [x * 1.08, .1, z * 1.15], [x, .92, z], .11, .11, x + z); foot(m, x * 1.1, z * 1.2, 0, .22); }
  beam(m, [-1.35, 1.05, -.45], [-1.35, 2.2, -.45], .2, .16, 2, steel(2)); beam(m, [-1.4, 2.15, -.45], [1.1, 2.4, -.45], .18, .16, 3, steel(4)); m.box([-1.1, 2.24, -.45], [.12, .26, .2], {paint: brass(4), ...METAL}); lamps(m, -.3, 2.28, -.26, 3, .055); m.tube([[.95, 2.05, -.75], [.95, 2.05, -.05]], [[0, .34], [.12, .34], [.14, .22], [.86, .22], [.88, .34], [1, .34]], {paint: strap, coat: COAT.cloth, sides: 14, steps: 12}); beam(m, [1.15, 1.05, -.45], [1.0, 2.0, -.45], .09, .1, 5);
  for (let i = 0; i < 3; i++) m.box([-.15 + i * .42, 1.13, .12], [.18, .02, .035], {paint: i === 1 ? c('#7b8c86') : brass(i), ...METAL, turn: [0, .3 + i * .4, 0]}); for (const s of [-1, 1]) m.box([-1.15 + s * .22, 1.24, .2], [.12, .2, .26], {paint: brass(s), ...METAL});
}
function shelter(m: Morph) {
  // Folded plates over a bed: the back is closed, the mouth is held by two bent posts.
  const line: [number, number][] = [[-2.35, .1], [-1.62, 1.92], [-1.1, 2.42], [1.1, 2.42], [1.62, 1.92], [2.35, .1]]; roof(m, line, -1.5, 1.3, [-1.1, .98]); m.plate([[-2.1, 0], [2.1, 0], [1.45, 1.86], [1.0, 2.3], [-1.0, 2.3], [-1.45, 1.86]], .14, {paint: steel(9), at: [0, .06, -1.36]});
  m.plate(cut(.44, .3, .06), .08, {paint: c('#131a1b'), at: [0, 2.32, 1.33]}); lamps(m, 0, 2.47, 1.4, 3, .07); for (const s of [-1, 1]) for (const z of [-1.1, .98]) foot(m, s * 2.42, z, 0, .34);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.box([s * (2.16 - i * .2), .6 + i * .46, .0], [.05, .1, .7 - i * .12], {paint: steel(i + s), ...METAL, turn: [0, 0, s * .38]});
  m.box([0, .5, -.45], [1.15, .1, .52], {paint: brass(3), ...METAL}); for (let i = 0; i < 4; i++) m.box([-.78 + i * .52, .64, -.45], [.25, .08, .46], {paint: (t: number) => mix('#6e6a60', '#b5b0a2', .3 + .5 * t + .1 * sin(i * 3)), coat: COAT.cloth}); for (const x of [-1, 1]) m.box([x, .24, -.45], [.12, .24, .4], {paint: brass(x), ...METAL});
}
function medical(m: Morph) {
  chest(m, 1.05, .82, .55, 4); m.box([0, .86, 0], [1.14, .06, .64], {paint: brass(2), ...METAL}); m.box([0, .9, 0], [.96, .05, .46], {paint: c('#10181a'), ...METAL}); m.plate(cut(1.1, 1.05, .08), .13, {paint: steel(1), at: [0, .88, -.6]}); m.plate(cut(.92, .74, .05), .17, {paint: c('#1b2628'), at: [0, 1.04, -.6]}); for (const [y, p] of [[1.34, brass(1)], [1.56, steel(9)]] as const) m.box([-.1, y, -.5], [.58, .02, .015], {paint: p, ...METAL});
  for (let i = 0; i < 4; i++) { m.box([-.6 + i * .4, .98, .05], [.1, .05, .2], {paint: c('#8f9c96'), ...METAL, turn: [0, .3, 0]}); m.ball([-.6 + i * .4, 1.04, .05], [.035, .02, .06], {paint: c('#7dff5a'), coat: COAT.glass, glow: .9, sides: 8, steps: 5}); } lamps(m, .1, .5, .61, 1, .05);
}
function arch(m: Morph) {
  for (const s of [-1, 1]) {
    const x = s * 4.1; m.box([x, .18, 0], [1.15, .2, 1.2], {paint: brass(s), ...METAL, taper: .95}); m.box([x, 1.5, 0], [.95, 1.4, .95], {paint: steel(s + 2), ...METAL, taper: .76}); m.plate(cut(.62, .44, .1), .1, {paint: c('#141b1c'), at: [x, 1.95, .84], turn: [-.12, 0, 0]}); lamps(m, x, 2.17, .9, 3, .09);
    for (const [u, z, turn] of [[s * -.95, .5, 0], [s * .2, 1.05, 0], [s * 1.0, .2, 0]]) { m.box([x + u, .85, z], [.42, .72, .4], {paint: steel(u + z), ...METAL, taper: .7, turn: [0, turn, 0]}); m.box([x + u, .9, z + .28], [.11, .74, .18], {paint: brass(u), ...METAL, taper: .8}); }
    m.box([x * .97, 3.9, 0], [.52, 1.3, .6], {paint: steel(s + 5), ...METAL}); m.box([x * .97 - s * .1, 3.8, .55], [.26, 1.25, .16], {paint: brass(s + 4), ...METAL}); m.box([x * .97 - s * .1, 3.8, -.55], [.26, 1.25, .16], {paint: brass(s + 6), ...METAL}); for (let i = 0; i < 3; i++) m.box([x - s * .7, 2.9 + i * .7, 0], [.12, .28, .45 - i * .06], {paint: steel(i), ...METAL});
    beam(m, [x * .95, 5.0, 0], [x * .72, 5.75, 0], .4, .72, s, steel(s + 1)); band(m, [[x * 1.05, 5.05], [x * .84, 5.95], [x * .6, 6.3]], 0, .82, .09);
  }
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.32, y = 6.05 - .09 * (i - 2) ** 2; m.box([x, y, 0], [.72, .38, .78 + .05 * (i % 2)], {paint: steel(i * 2), ...METAL, turn: [0, 0, -(i - 2) * .12]}); if (i % 2) m.box([x, y + .06, 0], [.17, .43, .9], {paint: brass(i), ...METAL, turn: [0, 0, -(i - 2) * .12]}); }
  m.plate(cut(.72, .5, .1), .14, {paint: c('#141b1c'), at: [0, 5.82, .84]}); lamps(m, 0, 6.07, .93, 3, .11); m.box([0, 6.52, 0], [.66, .09, .5], {paint: steel(4), ...METAL, taper: .85});
}
function sled(m: Morph) {
  // Two runners of bronze turned up in front, a deck of plates, and the chest under its crossed straps. It is drawn towards -z.
  for (const s of [-1, 1]) {
    m.tube([[s * .72, .12, 1.7], [s * .72, .09, .6], [s * .72, .09, -.8], [s * .7, .2, -1.35], [s * .52, .5, -1.72], [s * .16, .62, -1.86]], [[0, .05, .05], [.05, .1, .075], [.8, .1, .075], [1, .08, .08]], {paint: brass(s), coat: COAT.metal, sides: 8, steps: 26}); m.spike([s * .72, .13, 1.66], [s * .72, .24, 2.05], .09, {paint: brass(1), coat: COAT.metal});
    for (const z of [-1.0, .15, 1.25]) { m.plate([[-.24, 0], [.24, 0], [.15, .36], [-.15, .36]], .13, {paint: brass(z), at: [s * .74, .14, z], turn: [0, PI / 2, 0]}); m.ball([s * .82, .36, z], [.045, .045, .045], {paint: brass(3), coat: COAT.metal, sides: 8, steps: 5}); }
  }
  m.box([0, .55, .15], [.9, .08, 1.5], {paint: steel(1), ...METAL}); m.box([0, .55, -1.32], [.93, .1, .12], {paint: brass(2), ...METAL}); m.box([0, .55, 1.6], [.93, .1, .12], {paint: brass(5), ...METAL}); m.box([0, .62, -1.86], [.22, .1, .16], {paint: brass(3), ...METAL}); m.tube(Array.from({length: 13}, (_, i): V => [0, .62 + .12 * sin(i * PI / 6), -2.12 + .12 * cos(i * PI / 6)]), [[0, .035], [1, .035]], {paint: brass(1), coat: COAT.metal, sides: 7, steps: 18});
  m.box([0, .98, .2], [.66, .35, 1.02], {paint: (t: number, a: number) => mix('#2b2521', '#57483b', .4 + .3 * t + .1 * sin(a * 3)), ...METAL}); m.plate([[-.7, 0], [.7, 0], [.68, .2], [.5, .36], [-.5, .36], [-.68, .2]], 2.1, {paint: (t: number) => mix('#332a24', '#6a5442', .3 + .5 * t), at: [0, 1.34, .2], bevel: .05});
  for (const s of [-1, 1]) for (const e of [-1, 1]) { m.box([s * .62, .98, .2 + e * .94], [.09, .37, .13], {paint: brass(s + e), ...METAL}); m.box([s * .58, 1.42, .2 + e * .96], [.14, .13, .13], {paint: brass(s - e), ...METAL}); } for (const s of [-1, 1]) { m.box([s * .69, 1.31, .2], [.03, .05, 1.06], {paint: brass(s), ...METAL}); m.plate(cut(.16, .28, .04), .07, {paint: brass(4), at: [s * .71, 1.14, .2], turn: [0, PI / 2, 0]}); for (let i = 0; i < 4; i++) m.box([s * .68, .86 + i * .09, .75], [.012, .016, .17], {paint: dark, ...METAL}); }
  for (const e of [-1, 1]) m.tube([[-.8, .58, .2 - e * .62], [-.73, 1.3, .2 - e * .4], [-.5, 1.74, .2 - e * .28], [0, 1.76, .2], [.5, 1.74, .2 + e * .28], [.73, 1.3, .2 + e * .4], [.8, .58, .2 + e * .62]], [[0, .03, .075], [1, .03, .075]], {paint: strap, coat: COAT.cloth, up: [0, 0, 1], sides: 8, steps: 30});
  m.tube([[-.5, 1.1, 1.36], [.5, 1.1, 1.36]], [[0, .02], [.03, .19], [.97, .19], [1, .02]], {paint: (t: number) => mix('#4b4032', '#7d6c53', .5 + .3 * sin(t * 40)), coat: COAT.cloth, sides: 14, steps: 20});
}
/** A long cloth between two bars, under a skull plate: the colour is that of the clan. */
function banner(m: Morph, hue: number, ours: boolean, clan: string) {
  const dye = new T.Color().setHSL(ours ? .06 : hue, ours ? .62 : .5, .2), H = 5.2; foot(m, 0, 0, 0, .4); m.box([0, H / 2, 0], [.07, H / 2, .07], {paint: brass(1), ...METAL}); m.box([0, H - .15, .06], [.86, .06, .06], {paint: brass(2), ...METAL}); m.box([0, 1.55, .1], [.7, .03, .03], {paint: brass(3), ...METAL});
  const cloth = (u: number, v: number): V => [(u - .5) * 1.5 * (1 - .12 * v), H - .2 - v * (3.45 + .45 * (1 - abs(2 * u - 1)) * v), .12 + .07 * sin(v * 6 + u * 4) + .04 * sin(u * 11)];
  m.sheet(cloth, 14, 24, {coat: COAT.cloth, paint: (u, v) => abs(2 * u - 1) > .85 || v < .05 ? c('#5a4224') : dye.clone().multiplyScalar(.9 + .16 * sin(v * 31) * sin(u * 17))});
  // The seal of the clan, plates of bone riveted to the cloth, the same on either side. The hunter's own party carries three cuts of a claw.
  const own: SealPart[] = [-.42, 0, .42].map(x => ({shape: [[x + .3, .95], [x + .16, .1], [x - .22, -.95], [x - .02, .08]]}));
  for (const side of [1, -1]) for (const [i, part] of (ours ? own : SEALS[clan] ?? own).entries()) m.plate(part.shape.map(([x, y]) => [x * .5, y * .5]), .03, {at: [0, 3.5, .14 + side * (.105 + (part.cut ? .018 : 0) + i * .0006)], turn: [0, side > 0 ? 0 : PI, 0], coat: part.cut ? COAT.cloth : COAT.horn, bevel: .006, paint: part.cut ? dye.clone().multiplyScalar(.7) : (t: number) => mix('#a8956c', '#dccba2', .3 + .5 * t)});
  for (const s of [-1, 1]) m.spike([s * .84, H - .15, .06], [s * 1.06, H + .32, .06], .06, {paint: c('#b8a682'), bend: [s * .06, -.04, 0]}); m.ball([0, H + .14, .02], [.16, .2, .15], {paint: c('#a8987a'), coat: COAT.horn, sides: 12, steps: 8}); for (const s of [-1, 1]) m.ball([s * .06, H + .14, .14], [.04, .045, .04], {paint: c('#120d0a'), coat: COAT.horn, sides: 8, steps: 5});
}
export function warPiece(form: WarPiece, o: {detail?: number; hue?: number; ours?: boolean; clan?: string; on?: boolean} = {}) {
  const m = new Morph(o.detail ?? 1), on = o.on ?? true;
  ({barrier: () => barrier(m, false), broken: () => barrier(m, true), core: () => core(m), tower: () => tower(m), relay: () => relay(m, on), supply: () => supply(m), crate: () => crate(m), bench: () => bench(m), shelter: () => shelter(m), medical: () => medical(m), beacon: () => beacon(m), arch: () => arch(m), banner: () => banner(m, o.hue ?? .02, !!o.ours, o.clan ?? 'super-predators'), sled: () => sled(m)})[form]();
  return m.done();
}
