import * as T from 'three';
import {both, type Volume, type XYZ} from './sculpt';
import type {Forge, Stuff} from './yautjaForge';

/** Every mask of the films, cast in the space of the skull (see yautjaHead). The eyes stand at y .112, the chin at -.05. */
export type MaskId = 'visor' | 'bronze' | 'disc' | 'grille' | 'grooved' | 'notched' | 'cracked' | 'jawbone' | 'vented' | 'tusked' | 'ram' | 'bone' | 'folded' | 'banded' | 'antlered' | 'horned' | 'kabuto' | 'likeness' | 'breather' | 'crested' | 'browed' | 'ridged' | 'finned' | 'hornhead' | 'goggles';
const LENS = 1, DARK = 2, LIGHT = 3, SECOND = 4, {sin, abs, PI} = Math, V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), smooth = T.MathUtils.smoothstep;
const gun: Stuff = ['#5f656b', .5, .45], lens: Stuff = ['#2a1408', .08, .1], pit: Stuff = ['#0d0d0e', .7, .1], bone: Stuff = ['#c9b78f', .62, 0];
type Cast = {volumes: Volume[]; stuffs: Record<number, Stuff>; relief?: (x: number, y: number, z: number) => number; extra?: (f: Forge) => void};

/** Forehead, cheeks and muzzle: what all of them have in common. */
function shell(o: {dome?: XYZ; high?: number; cheek?: number; chin?: number; muzzle?: number; back?: number} = {}): Volume[] {
  const w = o.cheek ?? 1, c = o.chin ?? 1;
  return [
    {at: [0, .2 + (o.high ?? 0), -.022], r: o.dome ?? [.134, .138, .122], turn: [.32, 0, 0], k: .02}, {at: [0, .1, -.082], r: [.1 * w, .08, .072], k: .035}, {at: [0, .015, -.088], r: [.066 * w * c, .085, .068], k: .035},
    ...both([{at: [.07 * w, .055, -.062], r: [.036, .075, .06], turn: [0, 0, .16], k: .03}]),
    {box: [0, .1, .13 + (o.back ?? 0)], half: [.3, .4, .1], round: 0, k: .012, cut: true},
  ];
}
/** Slanted eyes: inner end low. */
const eyes = (o: {y?: number; x?: number; wide?: number; tall?: number; slant?: number; deep?: number; z?: number} = {}): Volume[] => both([{at: [o.x ?? .047, o.y ?? .112, o.z ?? -.15], r: [o.wide ?? .034, o.tall ?? .0145, o.deep ?? .03], turn: [0, -.35, o.slant ?? .36], k: .006, cut: true, tag: LENS, sharp: true}]);
const brow = (o: {y?: number; r?: number; out?: number; up?: number; z?: number} = {}): Volume[] => both([{from: [.006, o.y ?? .128, o.z ?? -.156], to: [o.out ?? .108, (o.y ?? .128) + (o.up ?? .045), -.085], r0: o.r ?? .014, r1: (o.r ?? .014) * 1.05, k: .008}]);

function visor(metal: Stuff, dark: Stuff): Cast {
  // The first hunter of the jungle: a great cap with a dished plate, its lip falling in a V over two long slits; under it one smooth muzzle, flat in front, hollow at the cheeks.
  return {volumes: [{at: [0, .1, -.076], r: [.102, .085, .072], k: .03}, {at: [0, .012, -.092], r: [.062, .078, .06], k: .035}, {box: [0, .022, -.142], half: [.031, .052, .014], round: .014, turn: [-.08, 0, 0], k: .022},
    ...both([{from: [.044, .082, -.136], to: [.112, .1, -.062], r0: .015, r1: .02, k: .024}, {from: [.026, -.036, -.142], to: [.082, -.002, -.066], r0: .013, r1: .016, k: .026}, {at: [.084, .034, -.13], r: [.021, .036, .03], turn: [0, -.7, .3], k: .022, cut: true}]),
    {at: [0, .222, -.03], r: [.139, .132, .118], turn: [.42, 0, 0], k: .006}, ...both([{from: [0, .137, -.158], to: [.062, .158, -.136], r0: .0115, r1: .012, k: .01}, {from: [.062, .158, -.136], to: [.122, .204, -.066], r0: .012, r1: .011, k: .01}]),
    {at: [0, .262, -.15], r: [.094, .1, .034], turn: [.5, 0, 0], k: .005, cut: true}, {at: [0, .25, -.074], r: [.104, .108, .062], turn: [.5, 0, 0], k: .006},
    {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true}, ...eyes({x: .05, y: .118, wide: .043, tall: .0095, slant: .4, deep: .034})],
    stuffs: {0: metal, [LENS]: lens, [DARK]: dark},
    extra: f => { for (const s of [-1, 1]) { f.add('mask', new T.CylinderGeometry(.017, .02, .03, 14).rotateZ(PI / 2).translate(s * .116, .13, -.052), dark); f.add('mask', new T.TorusGeometry(.019, .0035, 6, 16).rotateY(PI / 2).translate(s * .131, .13, -.052), metal); }
      for (let i = 0; i < 3; i++) f.add('mask', new T.SphereGeometry(.0042, 8, 6).translate(.127, .175 + (i ? .011 : 0) - .004, -.05 + (i === 1 ? .008 : i === 2 ? -.008 : 0)), ['#b1160c', .2, 0]); }};
}
/** The cap of the great family: a plate set over the brow, tilted back. Everything laid on it is given in its own plane, x across and y towards the crown. */
const CAP = {at: [0, .222, -.03] as XYZ, r: [.139, .13, .12] as XYZ, tilt: .42};
const onCap = (x: number, y: number, off = 0) => {
  const [a, b, c] = CAP.r, q = Math.min(.985, (x / a) ** 2 + (y / b) ** 2), n = V(x / a / a, y / b / b, -Math.sqrt(1 - q) / c).normalize();
  return V(x, y, -c * Math.sqrt(1 - q)).addScaledVector(n, off).applyAxisAngle(V(1, 0, 0), CAP.tilt).add(V(...CAP.at));
};
/** A line of metal laid on the cap. */
const laid = (f: Forge, points: readonly (readonly [number, number])[], r: number, stuff: Stuff, off = 0, n = 40) => f.cord('mask', points.map(([x, y]) => onCap(x, y, off)), r, stuff, n);
const oval = (rx: number, ry: number, y0: number, n = 24) => Array.from({length: n + 1}, (_, i) => [rx * sin(i / n * 2 * PI), y0 + ry * Math.cos(i / n * 2 * PI)] as const);
/** Cap, lip falling in a V, two slits, smooth cheeks and the flat plate of the muzzle. `plate`: half width above, half width below, half height. */
function capped(o: {plate?: XYZ; hollow?: number; arm?: number; lip?: number; tall?: number; slant?: number; wide?: number; cap?: number} = {}): Volume[] {
  const [a, b, h] = o.plate ?? [.02, .032, .056], mid = (a + b) / 2, lean = Math.atan2(b - a, h * 2), lip = o.lip ?? .0115, arm = o.arm ?? .012;
  return [{at: [0, .1, -.074], r: [.104, .086, .07], k: .03}, {at: [0, .016, -.084], r: [.076, .074, .06], k: .035},
    ...both([{from: [a + .004, .088, -.146], to: [.112, .112, -.07], r0: arm, r1: arm * 1.25, k: .016}, {from: [.108, .104, -.07], to: [.07, -.03, -.09], r0: .013, r1: .012, k: .026}, {at: [.066, .034, -.143], r: [.026, .042, .024 * (o.hollow ?? 1)], turn: [0, -.55, .22], k: .016, cut: true}]),
    ...both([{box: [mid * .42, .026, -.146], half: [mid * .55, h, .018], round: .004, turn: [-.13, 0, lean], k: .006}]),
    {at: CAP.at, r: CAP.r, turn: [CAP.tilt, 0, 0], k: .004, tag: o.cap},
    ...both([{from: [0, .134, -.163], to: [.058, .154, -.144], r0: lip, r1: lip * 1.05, k: .009}, {from: [.058, .154, -.144], to: [.122, .206, -.07], r0: lip * 1.05, r1: lip, k: .009}]),
    {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true}, ...eyes({x: .054, y: .114, wide: o.wide ?? .038, tall: o.tall ?? .0125, slant: o.slant ?? .36, deep: .034})];
}
/** The collar behind the cap, from one temple to the other. `edge`: how far it stands out, from the crown (0) to the temple (1); it dips between two points. */
function collar(f: Forge, edge: readonly (readonly [at: number, out: number])[], stuff: Stuff, o: {from?: number; back?: number; thick?: number} = {}) {
  const out = (a: number) => { const i = Math.max(1, edge.findIndex(e => e[0] >= a)), [p, u] = edge[i - 1], [q, v] = edge[i]; return u + (v - u) * smooth(a, p, q); }, inner = o.from ?? .93;
  f.sheet('mask', (v, u, l) => {
    const t = (u * 2 - 1), a = t * 2.12, w = out(abs(t)), at = onCap(CAP.r[0] * inner * sin(a), CAP.r[1] * inner * Math.cos(a), .002), side = V(sin(a), Math.cos(a), (o.back ?? .35)).normalize().applyAxisAngle(V(1, 0, 0), CAP.tilt), face = V(sin(a) * -.3, Math.cos(a) * -.3, -1).normalize().applyAxisAngle(V(1, 0, 0), CAP.tilt);
    return at.addScaledVector(side, w * v).addScaledVector(face, l + .008 * sin(v * PI) * -1);
  }, stuff, {rows: 7, cols: 80, thick: o.thick ?? .009, rim: .5});
}
/** The tube of light at the right temple. */
const sight = (f: Forge, dark: Stuff, metal: Stuff) => { for (const s of [-1, 1]) { f.add('mask', new T.CylinderGeometry(.0165, .0165, .03, 16).rotateZ(PI / 2).translate(s * .096, .13, -.056), dark); f.add('mask', new T.TorusGeometry(.0165, .0042, 7, 18).rotateY(PI / 2).translate(s * .107, .13, -.056), metal); }
  for (let i = 0; i < 3; i++) f.add('mask', new T.SphereGeometry(.0038, 8, 6).translate(.126, .17 + (i ? .01 : 0), -.05 + (i === 1 ? .007 : i === 2 ? -.007 : 0)), ['#b1160c', .2, 0]); };
/** Fine lines cut in the metal, always the same for the same mask. */
const scored = (f: Forge, n: number, seed: number, stuff: Stuff, r = .0011) => { const h = (i: number) => { const v = sin(i * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) { const x = (h(i) - .5) * .17, y = -.07 + h(i + 50) * .15, a = h(i + 90) * PI, l = .01 + h(i + 130) * .026; laid(f, [[x - Math.cos(a) * l, y - sin(a) * l], [x + (h(i + 7) - .5) * .006, y], [x + Math.cos(a) * l, y + sin(a) * l]], r, stuff, 0, 6); } };
/** A blade of horn that bends as it rises: flat on its sides, sharp at the tip. */
function blade(f: Forge, points: XYZ[], r: number, stuff: Stuff, flat = .5) {
  const c = new T.CatmullRomCurve3(points.map(p => V(...p))), g = new T.TubeGeometry(c, 16, 1, 10), a = g.getAttribute('position'), o = V(0, 0, 0), v = V(0, 0, 0);
  for (let i = 0; i <= 16; i++) { c.getPointAt(i / 16, o); const k = r * (1 - (i / 16) ** 1.5 * .97); for (let j = 0; j < 11; j++) { const n = i * 11 + j; v.fromBufferAttribute(a, n).sub(o); a.setXYZ(n, o.x + v.x * k * flat, o.y + v.y * k, o.z + v.z * k); } }
  g.computeVertexNormals(); f.add('mask', g, stuff);
}
const bright: Stuff = ['#6a6d70', .46, .6];
/** The masks of the arena, after the plates of the thirty fighters: a sharp brow, cheeks cut in blades, and what rises from them. */
const ring = (o: {stuff?: Stuff; lens?: Stuff; extra: (f: Forge, metal: Stuff) => void; ridge?: boolean; slats?: boolean}): Cast => ({volumes: [...shell({dome: [.131, .14, .124], cheek: .96, chin: .84}), ...brow({y: .13, r: .016, up: .056}),
    ...both([{from: [.014, .1, -.158], to: [.022, -.06, -.15], r0: .012, r1: .009, k: .01}, {from: [.1, .12, -.1], to: [.048, -.066, -.13], r0: .017, r1: .011, k: .014}, {at: [.052, .024, -.15], r: [.015, .056, .013], turn: [0, -.4, .22], k: .006, cut: true}, {from: [.104, .15, -.09], to: [.092, .3, -.035], r0: .009, r1: .008, k: .012}]),
    ...o.ridge ? [{from: [0, .15, -.158], to: [0, .35, -.02], r0: .015, r1: .013, k: .012} as Volume, ...both([{from: [.05, .165, -.14], to: [.085, .33, .0], r0: .009, r1: .011, k: .01}])] : [],
    ...o.slats ? [-.03, -.01, .01, .03].map((x): Volume => ({box: [x, -.004, -.16], half: [.0045, .036, .014], round: .002, k: .003, cut: true, tag: DARK})) : [],
    ...eyes({y: .108, wide: .037, tall: .0135, slant: .46})], stuffs: {0: o.stuff ?? bright, [LENS]: o.lens ?? ['#4a0d06', .1, .1], [DARK]: pit}, extra: f => o.extra(f, o.stuff ?? bright)});
const horns = (f: Forge, m: Stuff, tall: number, side: number) => {
  if (tall) blade(f, [[0, .16, -.155], [0, .27, -.165], [0, .27 + tall * .55, -.15], [0, .27 + tall, -.1]], .047, m, .4);
  if (side) for (const s of [-1, 1]) blade(f, [[s * .085, .19, -.1], [s * .15, .235, -.085], [s * (.165 + side * .1), .29 + side * .4, -.08], [s * (.12 + side * .1), .3 + side, -.09]], .034, m, .62);
};
const masks: Record<MaskId, () => Cast> = {
  crested: () => ring({extra: (f, m) => horns(f, m, .27, .17)}),
  browed: () => ring({extra: (f, m) => { horns(f, m, .2, 0); for (const s of [-1, 1]) blade(f, [[s * .07, .2, -.12], [s * .115, .26, -.09], [s * .13, .33, -.05]], .02, m, .7); }}),
  ridged: () => ring({ridge: true, slats: true, extra: (f, m) => { for (const s of [-1, 1]) blade(f, [[s * .1, .16, -.09], [s * .145, .22, -.05], [s * .16, .3, .0]], .017, m, .7); }}),
  finned: () => ring({lens: ['#c9a02c', .1, .1], extra: (f, m) => { for (const [x, y, l, r] of [[0, .3, .2, .03], [.05, .27, .19, .025], [.095, .22, .17, .021]] as const) for (const s of x ? [-1, 1] : [1]) blade(f, [[s * x, y - .06, -.13 + x * .5], [s * x * 1.15, y + .025, -.085 + x * .4], [s * x * 1.35, y + .06, -.02 + l * .3], [s * x * 1.5, y + .075, l * .62]], r, m, .45); }}),
  hornhead: () => ring({ridge: true, extra: (f, m) => { horns(f, m, .1, 0); for (const s of [-1, 1]) { blade(f, [[s * .06, .26, -.11], [s * .085, .31, -.125], [s * .09, .37, -.115]], .026, ['#c9a878', .5, 0], .9); blade(f, [[s * .112, .2, -.06], [s * .155, .235, -.06], [s * .165, .29, -.05]], .02, ['#c9a878', .5, 0], .9); } for (let i = 0; i < 15; i++) for (const s of [-1, 0, 1]) f.spike('mask', V(s * (.045 + .002 * i), .33 - .006 * Math.abs(i - 5) + .004 * (s ? -4 : 2), -.03 + i * .011), V(s * .5, 1, .35), .011, .034, ['#a8481c', .6, 0]); }}),
  goggles: () => ({volumes: [...both([{box: [.045, .188, -.135], half: [.04, .021, .02], round: .012, turn: [.25, -.3, .06], k: .006}, {box: [.046, .186, -.158], half: [.03, .013, .012], round: .008, turn: [.25, -.3, .06], k: .003, cut: true, tag: LENS}]), {at: [0, .27, -.02], r: [.14, .075, .12], turn: [.4, 0, 0], k: .012}, {at: [0, .235, .0], r: [.128, .085, .13], turn: [.4, 0, 0], k: .006, cut: true}, {box: [0, .1, .16], half: [.3, .4, .1], round: 0, k: .012, cut: true}],
    stuffs: {0: ['#7a4a2a', .5, .4], [LENS]: ['#e8a21c', .1, .1]}}),
  visor: () => visor(gun, pit),
  cracked: () => { const c = visor(['#97917f', .45, .5], pit); c.volumes.push({from: [-.02, .34, -.09], to: [-.06, .2, -.16], r0: .004, r1: .003, k: .002, cut: true, tag: DARK}, {from: [-.06, .2, -.16], to: [-.03, .15, -.18], r0: .003, r1: .002, k: .002, cut: true, tag: DARK}, {at: [-.1, .06, -.14], r: [.034, .03, .034], k: .01, cut: true, tag: DARK}); return c; },
  // The hunter of the city: a dark cap ringed with worn brass, the brow bare metal, and a plate of muzzle that widens to the chin.
  bronze: () => ({volumes: [...capped({plate: [.018, .034, .06], cap: SECOND, tall: .015, wide: .037, slant: .32})],
    stuffs: {0: ['#8d6f3c', .42, .62], [LENS]: ['#1a140c', .12, .1], [SECOND]: ['#2b241b', .3, .55]}, relief: (x, y, z) => y > .17 ? 0 : -.0011 * smooth(sin(x * 170 + 3 * sin(y * 70)) * sin(y * 150 + 2 * sin(z * 110)), .6, .95),
    extra: f => { const brass: Stuff = ['#b08d4a', .34, .7]; laid(f, oval(.114, .102, .004), .0055, brass, .001, 64); laid(f, oval(.126, .114, .002), .003, ['#6d552c', .45, .6], .001, 64); sight(f, ['#1c1813', .6, .3], brass); }}),
  // The marked novice: the same cap in grey steel, a wide dished ring, and the clan's mark burnt in the middle.
  disc: () => ({volumes: [...capped({plate: [.024, .031, .052], arm: .013, hollow: 1.25, tall: .0165, wide: .041})], stuffs: {0: ['#7d848a', .36, .62], [LENS]: lens},
    // A step all around the dish, and the dish a little hollow.
    relief: (x, y, z) => { const v = V(x - CAP.at[0], y - CAP.at[1], z - CAP.at[2]).applyAxisAngle(V(1, 0, 0), -CAP.tilt); if (v.z > -.02) return 0; const q = Math.hypot(v.x / .112, (v.y - .004) / .098); return -.0042 * smooth(q, .78, .92) * (1 - smooth(q, .98, 1.16)) + .002 * (1 - smooth(q, .5, .84)); },
    extra: f => { collar(f, [[0, .001], [.1, .003], [.22, .03], [.4, .02], [.75, .013], [1, .003]], ['#7d848a', .36, .62], {back: .5}); laid(f, [[-.002, .058], [.001, .02], [-.004, -.03]], .0034, pit, -.0012, 12); laid(f, [[-.034, .03], [-.012, .05], [.026, .062]], .0034, pit, -.0012, 12); sight(f, pit, ['#a5acb2', .3, .65]); }}),
  // The strongest of the three: the heavy cap, eyes wide open, tubes at the cheeks and four long bars in place of the muzzle.
  grille: () => ({volumes: [...capped({plate: [.012, .012, .02], arm: .009, hollow: 1.5, tall: .0165, wide: .036, slant: .42, lip: .0135}),
      ...both([{at: [.074, .066, -.12], r: [.021, .021, .016], turn: [0, -.6, 0], k: .006}, {at: [.08, .066, -.134], r: [.0115, .0115, .014], turn: [0, -.6, 0], k: .003, cut: true, tag: DARK}, {from: [.094, .066, -.1], to: [.116, .13, -.05], r0: .007, r1: .007, k: .008}, {from: [.062, .05, -.13], to: [.05, -.03, -.13], r0: .009, r1: .006, k: .006}]),
      {box: [0, .026, -.128], half: [.04, .054, .014], round: .01, k: .006, tag: DARK},
      ...both([{from: [.0125, .098, -.16], to: [.011, -.072, -.153], r0: .0088, r1: .0062, k: .002}, {from: [.036, .09, -.154], to: [.032, -.074, -.147], r0: .0092, r1: .0058, k: .002}, {from: [.05, .02, -.143], to: [.044, -.07, -.139], r0: .0055, r1: .0052, k: .002}, {from: [.0215, -.012, -.151], to: [.0205, -.076, -.151], r0: .0046, r1: .0048, k: .002}]), {from: [-.034, .094, -.152], to: [.034, .094, -.152], r0: .0095, r1: .0095, k: .006}],
    stuffs: {0: ['#6f767c', .36, .62], [LENS]: ['#aab4b8', .1, .2], [DARK]: pit},
    relief: (x, y, z) => { const v = V(x, y - CAP.at[1], z - CAP.at[2]).applyAxisAngle(V(1, 0, 0), -CAP.tilt); if (v.z > -.02) return 0; const q = Math.hypot(v.x / .116, (v.y - .002) / .102); return -.0042 * smooth(q, .78, .92) * (1 - smooth(q, .98, 1.16)); },
    extra: f => { collar(f, [[0, -.004], [.14, -.002], [.24, .036], [.42, .024], [.75, .015], [1, .003]], ['#6f767c', .36, .62], {back: .5}); sight(f, pit, ['#a5acb2', .3, .65]); for (let i = 0; i < 4; i++) f.cord('mask', [V(-.092 + i * .012, .158, -.128 - i * .004), V(-.06 + i * .012, .108, -.152), V(-.05 + i * .011, .066, -.146)], .0014, ['#c9ced2', .3, .6], 8); }}),
  // The first of the three to fall: waves cut across the cap, a narrow slit, a wide rounded muzzle and ribs that curl around the cheeks.
  grooved: () => ({volumes: [...capped({plate: [.03, .034, .05], arm: .012, hollow: .5, tall: .012, wide: .044, slant: .2}), {from: [-.018, .082, -.158], to: [.018, .082, -.158], r0: .013, r1: .013, k: .012},
      ...[.066, .044, .022, 0, -.022].flatMap((y, i) => both([{from: [.044, y - .006, -.143 + i * .001], to: [.076 - i * .003, y + .002, -.122], r0: .0068, r1: .0072, k: .003}, {from: [.076 - i * .003, y + .002, -.122], to: [.102 - i * .008, y + .02, -.08], r0: .0072, r1: .006, k: .003}]))],
    stuffs: {0: ['#6b7077', .38, .6], [LENS]: lens},
    extra: f => { const cut: Stuff = ['#22252a', .6, .4]; collar(f, [[0, .001], [.1, .003], [.22, .03], [.4, .022], [.75, .014], [1, .003]], ['#6b7077', .38, .6], {back: .5}); sight(f, pit, ['#a5acb2', .3, .65]);
      for (const [y, h] of [[.072, .016], [.028, .024], [-.03, .017]] as const) laid(f, Array.from({length: 25}, (_, i) => { const x = (i / 12 - 1) * .122 * Math.sqrt(1 - (y / .135) ** 2); return [x, y + h * Math.cos(x * 62) * (1 - abs(x) * 3) - abs(x) * .1] as const; }), .0021, cut, -.0002, 60); }}),
  notched: () => ({volumes: [...capped({plate: [.024, .031, .062], lip: .0135, hollow: 1.45, tall: .0115, slant: .34, arm: .014}), {from: [0, .14, -.166], to: [0, .345, -.055], r0: .0022, r1: .0022, k: .003}, ...both([{from: [.026, .09, -.162], to: [.034, -.03, -.158], r0: .0045, r1: .0045, k: .004}])],
    stuffs: {0: ['#5a5850', .4, .6], [LENS]: lens}, relief: (x, y, z) => { const a = sin(x * 130 + 4 * sin(y * 46 + 2)) + sin(y * 120 + 4 * sin(x * 52) + z * 60); return .0015 * (1 - smooth(abs(a), 0, .4)) - .0008 * smooth(a, .8, 1.8); },
    extra: f => { const m: Stuff = ['#4d4b45', .42, .6]; collar(f, [[0, .012], [.12, .012], [.2, .046], [.27, .038], [.36, .03], [.42, .036], [.5, .024], [.8, .02], [1, .004]], m, {back: .2, thick: .01});
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = .95 + i * .24, p = onCap(s * .134 * sin(a), .126 * Math.cos(a), .012), o = V(s * sin(a), Math.cos(a), .1).applyAxisAngle(V(1, 0, 0), CAP.tilt); f.spike('mask', p.addScaledVector(o, .012), o, .008, .022, m); }
      scored(f, 34, 7, ['#6d6b62', .4, .6], .0008); sight(f, pit, m); f.cord('mask', [V(-.052, .2, -.155), V(-.045, .15, -.166), V(-.058, .06, -.142)], .0022, ['#b8b4a8', .3, .65], 10); }}),
  // The chief: black lacquer over the brow, a tan collar with two points, cheeks of bone, and another creature's jaw bolted under them.
  jawbone: () => ({volumes: [...capped({plate: [.017, .021, .036], cap: 0, lip: .0125, arm: .011, hollow: .8, tall: .012, slant: .5}), ...both([{from: [.05, .072, -.142], to: [.108, .1, -.07], r0: .014, r1: .016, k: .008, tag: SECOND}, {from: [.088, .08, -.09], to: [.066, .0, -.105], r0: .024, r1: .024, k: .02, flat: [1, 1, .8], tag: SECOND}, {from: [.034, .062, -.146], to: [.05, .004, -.13], r0: .014, r1: .016, k: .014, tag: SECOND}, {from: [.056, .172, -.142], to: [.124, .216, -.07], r0: .0075, r1: .01, k: .004, tag: SECOND}]),
      {at: [0, -.032, -.126], r: [.056, .034, .046], k: .008, tag: LIGHT}, ...both([{from: [.034, -.044, -.15], to: [.1, .012, -.066], r0: .024, r1: .019, k: .012, tag: LIGHT}, {from: [.1, .012, -.066], to: [.108, .07, -.048], r0: .019, r1: .012, k: .012, tag: LIGHT}]), {at: [0, .004, -.168], r: [.056, .012, .036], k: .006, cut: true, tag: DARK}],
    stuffs: {0: ['#1d0d09', .16, .42], [LENS]: ['#3c0a06', .08, .1], [DARK]: pit, [LIGHT]: ['#c08f4c', .46, 0], [SECOND]: ['#a98757', .44, .12]},
    extra: f => { collar(f, [[0, .012], [.13, .014], [.24, .052], [.36, .04], [.7, .03], [1, .008]], ['#4a3524', .3, .45], {back: .25, thick: .012}); laid(f, oval(.127, .118, 0).slice(5, 20).map(([x, y]) => [x, y] as const).filter(([, y]) => y > -.09), .0045, ['#b99663', .4, .1], .003);
      for (let i = 0; i < 10; i++) { const a = (i - 4.5) / 4.5 * 1.05, long = .036 + .014 * (i === 2 || i === 7 ? 1 : 0) - .012 * abs(i - 4.5) / 4.5; f.spike('mask', V(.068 * sin(a), -.014, -.106 - .066 * Math.cos(a)), V(.12 * sin(a), 1, -.05), .0074, long, ['#e6d3a4', .26, 0]); } }}),
  // The falconer: a dome in a wide dished collar with two ears, eyes framed in plates, and a face that ends in a beak.
  vented: () => ({volumes: [...capped({plate: [.02, .008, .066], lip: .007, arm: .008, hollow: .4, tall: .0185, wide: .036, slant: .34, cap: SECOND}), {box: [0, .134, -.156], half: [.026, .012, .012], round: .003, turn: [.2, 0, 0], k: .004},
      {from: [0, .06, -.124], to: [0, -.085, -.142], r0: .036, r1: .0095, k: .014}, ...both([{box: [.1, -.05, -.1], half: [.05, .07, .1], round: 0, turn: [0, 0, -.52], k: .01, cut: true}]), ...both([{from: [.024, .096, -.158], to: [.004, -.08, -.15], r0: .0038, r1: .003, k: .003}, {from: [.05, .07, -.148], to: [.012, -.07, -.146], r0: .0036, r1: .003, k: .003},
      {from: [.016, .1, -.162], to: [.048, .078, -.152], r0: .0065, r1: .006, k: .004}, {from: [.048, .078, -.152], to: [.1, .102, -.112], r0: .006, r1: .007, k: .004}, {from: [.1, .102, -.112], to: [.104, .144, -.108], r0: .007, r1: .007, k: .004}])],
    stuffs: {0: ['#6a5238', .36, .6], [LENS]: ['#0c0a08', .06, .1], [DARK]: pit, [SECOND]: ['#57432e', .28, .62]},
    extra: f => { const m: Stuff = ['#6a5238', .36, .6]; collar(f, [[0, .03], [.13, .03], [.24, .078], [.34, .046], [.6, .042], [.85, .034], [1, .012]], m, {from: .84, back: .12, thick: .009}); laid(f, oval(.115, .106, .002), .0036, ['#94764c', .3, .65], .002, 64); sight(f, ['#1c1813', .6, .3], m); }}),
  // The master of the hounds: one smooth dome under a heavy brow, broad cheeks pierced by slanted holes, and two tusks tied at the jaw.
  tusked: () => ({volumes: [{at: [0, .1, -.076], r: [.112, .088, .074], k: .03}, {at: [0, .012, -.09], r: [.084, .074, .064], k: .04}, {at: CAP.at, r: CAP.r, turn: [CAP.tilt, 0, 0], k: .008},
      {from: [0, .13, -.16], to: [0, -.03, -.152], r0: .024, r1: .034, k: .03}, {from: [0, .1, -.186], to: [0, -.04, -.19], r0: .003, r1: .004, k: .006, cut: true},
      ...both([{from: [.004, .132, -.164], to: [.06, .158, -.144], r0: .015, r1: .016, k: .012}, {from: [.06, .158, -.144], to: [.134, .216, -.05], r0: .016, r1: .017, k: .012}, {from: [.134, .216, -.05], to: [.118, .29, .012], r0: .016, r1: .014, k: .014}, {from: [.094, .142, -.112], to: [.126, .158, -.064], r0: .008, r1: .013, k: .006},
        {from: [.062, .056, -.156], to: [.052, .006, -.156], r0: .0095, r1: .012, k: .004, cut: true, tag: DARK}, {from: [.082, .046, -.13], to: [.078, .012, -.13], r0: .006, r1: .0085, k: .004, cut: true, tag: DARK}, {from: [.094, .07, -.108], to: [.06, -.045, -.12], r0: .012, r1: .012, k: .018}]),
      {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true}, ...eyes({x: .055, y: .108, wide: .036, tall: .0125, slant: .34, deep: .034})],
    stuffs: {0: ['#59645a', .4, .52], [LENS]: ['#c7ccc4', .1, .1], [DARK]: pit}, relief: (x, y, z) => .0006 * sin(x * 260) * sin(y * 230) * sin(z * 210),
    extra: f => { const hide: Stuff = ['#4a2c1c', .8, 0]; collar(f, [[0, .001], [.16, .004], [.3, .03], [.5, .022], [.8, .012], [1, .003]], ['#59645a', .4, .52], {back: .6}); sight(f, pit, ['#59645a', .4, .52]);
      for (const s of [-1, 1]) { blade(f, [[s * .07, -.036, -.12], [s * .088, -.03, -.165], [s * .1, -.008, -.205], [s * .104, .034, -.228]], .0125, bone, 1); for (let i = 0; i < 4; i++) f.add('mask', new T.TorusGeometry(.0132, .0028, 6, 12).rotateY(s * -.35).translate(s * (.075 + i * .0035), -.035 + i * .001, -.133 - i * .0052), hide); f.cord('mask', [V(s * .082, -.046, -.145), V(s * .084, -.08, -.15), V(s * .08, -.115, -.146)], .0018, hide, 6); } }}),
  // The runaway: a black dome set in a wide collar with two ears, eyes full of fire, a clip of gold at the brow and a mouth like an arch of gold.
  ram: () => ({volumes: [...capped({plate: [.02, .03, .05], cap: LIGHT, lip: .0135, arm: .013, hollow: 1.1, tall: .0165, wide: .04, slant: .42}),
      {from: [-.012, .07, -.166], to: [.012, .07, -.166], r0: .0085, r1: .0085, k: .006, tag: SECOND}, ...both([{from: [.013, .07, -.166], to: [.029, -.026, -.162], r0: .0085, r1: .0085, k: .005, tag: SECOND}, {from: [.05, .064, -.145], to: [.06, -.034, -.126], r0: .0055, r1: .007, k: .008}]),
      {box: [0, .012, -.166], half: [.014, .036, .008], round: .006, k: .003, cut: true, tag: DARK}, {box: [0, .03, -.158], half: [.009, .008, .01], round: .003, k: .003, tag: SECOND}, {box: [0, .002, -.158], half: [.0055, .022, .008], round: .003, k: .003, tag: SECOND},
      {box: [0, .15, -.17], half: [.011, .009, .006], round: .003, turn: [.3, 0, 0], k: .003, tag: SECOND}],
    stuffs: {0: ['#33373b', .3, .62], [LENS]: ['#ff6a1c', .2, 0], [DARK]: pit, [SECOND]: ['#a97f35', .3, .7], [LIGHT]: ['#1c2024', .2, .6]},
    extra: f => { const m: Stuff = ['#33373b', .3, .62]; collar(f, [[0, .004], [.12, .004], [.24, .05], [.4, .042], [.7, .03], [1, .008]], m, {from: .88, back: .3, thick: .012}); laid(f, oval(.12, .108, .004), .0034, ['#0f1113', .5, .5], .001, 64); sight(f, pit, m); }}),
  // The hunter of the plains: a beast's skull. Plates like dried mud, two hooks at the sides, and a long hollow where the nose was.
  bone: () => ({volumes: [
      {at: [0, .212, -.026], r: [.138, .148, .124], turn: [.36, 0, 0], k: .02}, {at: [0, .128, -.09], r: [.118, .07, .07], k: .03}, ...both([{from: [.1, .14, -.09], to: [.142, .058, -.066], r0: .028, r1: .008, k: .02}, {from: [.052, .1, -.128], to: [.02, -.08, -.15], r0: .024, r1: .0115, k: .018}, {at: [.102, .044, -.12], r: [.036, .04, .06], turn: [0, 0, .5], k: .014, cut: true, tag: DARK}]),
      {from: [0, .02, -.12], to: [0, -.094, -.15], r0: .036, r1: .016, k: .02}, {from: [0, .118, -.172], to: [0, .03, -.168], r0: .009, r1: .025, k: .008, cut: true, tag: DARK}, {from: [0, .03, -.168], to: [0, -.05, -.17], r0: .025, r1: .014, k: .008, cut: true, tag: DARK}, {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true}],
    stuffs: {0: ['#b8a988', .66, 0], [DARK]: ['#1a120b', .8, 0]},
    // The seams between the plates, and the fine rays that run from each seam to the middle of its plate.
    relief: (x, y, z) => { if (y < .06) return .0007 * sin(x * 320) * sin(y * 90); let a = 9, b = 9, n = 0; const px = abs(x) * 17 + .16 * sin(y * 60), py = (y - z * .75) * 15; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const u = Math.floor(px) + i, v = Math.floor(py) + j, h = sin(u * 127.1 + v * 311.7) * 43758.5453, g = sin(u * 269.5 + v * 183.3) * 43758.5453, dx = u + .02 + .96 * (h - Math.floor(h)) - px, dy = v + .02 + .96 * (g - Math.floor(g)) - py, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; n = Math.atan2(dy, dx); } else if (d < b) b = d; }
      const seam = b - a; return .0036 * (1 - smooth(seam, .0, .11)) - .0018 * smooth(seam, .1, .7) + .0006 * sin(n * 18) * smooth(a, .2, .6); },
    extra: f => { for (let i = 0; i < 6; i++) f.spike('mask', V((i - 2.5) * .0098, -.098 + .004 * abs(i - 2.5), -.156), V((i - 2.5) * .06, -1, -.05), .005, .016 + .008 * (i === 0 || i === 5 ? 1 : 0), bone); for (let i = 0; i < 3; i++) f.add('mask', new T.SphereGeometry(.0042, 8, 6).translate(.122, .226 + (i ? .011 : 0), -.066 + (i === 1 ? .008 : i === 2 ? -.008 : 0)), ['#b1160c', .2, 0]); for (const s of [-1, 1]) f.block('mask', [s * .13, .232, -.03], [.014, .03, .05], ['#7f888c', .34, .6]); }}),
  folded: () => ({volumes: [...shell({dome: [.13, .136, .13], cheek: .88, chin: .8}), {from: [0, .165, -.158], to: [0, .345, .0], r0: .012, r1: .013, k: .016}, ...both([{from: [.07, .175, -.135], to: [.142, .275, .01], r0: .01, r1: .014, k: .02}, {from: [.142, .275, .01], to: [.06, .335, .02], r0: .014, r1: .012, k: .02}]), ...both([{from: [.012, .15, -.155], to: [.128, .2, -.02], r0: .013, r1: .012, k: .01}, {from: [.05, .185, -.135], to: [.075, .305, .0], r0: .006, r1: .007, k: .01}, {from: [.05, .1, -.14], to: [.02, -.05, -.148], r0: .013, r1: .009, k: .014}, {from: [.084, .08, -.1], to: [.04, -.04, -.125], r0: .011, r1: .01, k: .014}]), ...eyes({y: .124, wide: .038, tall: .0095, slant: .3}), {at: [0, .0, -.162], r: [.007, .044, .01], k: .004, cut: true, tag: DARK}],
    stuffs: {0: ['#6d6a63', .5, .45], [LENS]: lens, [DARK]: pit}}),
  banded: () => ({volumes: [...shell({dome: [.128, .14, .124], cheek: .94, chin: .86}), ...brow({y: .126, r: .013, up: .05}), ...[0, .034, .068, .1].flatMap(x => (x ? both : (l: Volume[]) => l)([{from: [x * .8, .15 + x * .2, -.158 + x * .5], to: [x, .32 - x * .4, -.03 + x * .2], r0: .007, r1: .006, k: .01}])), ...both([{from: [.082, .09, -.11], to: [.046, -.075, -.128], r0: .015, r1: .011, k: .014, tag: SECOND}, {at: [.05, .0, -.15], r: [.013, .05, .024], turn: [0, 0, .16], k: .006, cut: true, tag: DARK}]), {from: [0, .1, -.158], to: [0, -.01, -.156], r0: .012, r1: .009, k: .012}, ...eyes({y: .109, tall: .0125, slant: .44})],
    stuffs: {0: ['#7a5a48', .42, .5], [LENS]: lens, [DARK]: pit, [SECOND]: ['#7d8286', .36, .55]}}),
  // The father: a high smooth brow cracked with age, eyes sunk in deep frames, fluted cheeks, and a second face of fangs in place of the mouth.
  antlered: () => ({volumes: [{at: [0, .226, -.03], r: [.136, .152, .124], turn: [.3, 0, 0], k: .02}, {at: [0, .1, -.078], r: [.108, .086, .072], k: .03}, {at: [0, .012, -.088], r: [.07, .08, .062], k: .035},
      ...both([{from: [.004, .128, -.166], to: [.112, .172, -.096], r0: .0125, r1: .015, k: .01}, {from: [.02, .084, -.162], to: [.108, .108, -.09], r0: .007, r1: .011, k: .008}, {from: [.112, .172, -.096], to: [.108, .108, -.09], r0: .013, r1: .011, k: .01}]),
      ...[0, 1, 2, 3].flatMap(i => both([{from: [.046 + i * .0135, .074 + i * .004, -.15 + i * .009], to: [.036 + i * .008, -.02 - i * .002, -.142 + i * .012], r0: .0042, r1: .0036, k: .003}])),
      // The snout: brows, a long nose, two fangs that part.
      {at: [0, .022, -.158], r: [.034, .048, .022], k: .01, tag: SECOND}, {from: [0, .074, -.166], to: [0, -.02, -.182], r0: .009, r1: .012, k: .01, tag: SECOND}, ...both([{at: [.018, .026, -.182], r: [.007, .017, .012], turn: [0, 0, -.3], k: .005, cut: true, tag: DARK}, {from: [.014, -.012, -.176], to: [.027, -.066, -.16], r0: .011, r1: .006, k: .01, tag: SECOND}]), {at: [0, -.05, -.178], r: [.012, .026, .018], k: .006, cut: true, tag: DARK},
      {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true}, ...eyes({x: .056, y: .118, wide: .042, tall: .0165, slant: .34, deep: .036})],
    stuffs: {0: ['#2b3033', .4, .5], [LENS]: ['#3b4a4e', .1, .2], [DARK]: pit, [SECOND]: ['#4a5152', .7, .15]},
    relief: (x, y, z) => { if (y < .17) return .0005 * sin(x * 300) * sin(y * 280); const a = sin(x * 44 + 2.4 * sin(y * 30 + 1)) + sin(y * 38 + 2.6 * sin(x * 34 + 2) + z * 20); return .0024 * (1 - smooth(abs(a), 0, .12)); },
    extra: f => { const black: Stuff = ['#17181a', .46, .25]; f.spike('mask', V(0, .098, -.174), V(0, 1, -.25), .0056, .034, ['#4a5152', .4, .4]);
      for (const s of [-1, 1]) { const at = (p: XYZ[], r: number) => blade(f, p.map(([x, y, z]): XYZ => [s * x, y, z]), r, black, .9);
        at([[.09, .29, -.02], [.17, .3, -.02], [.25, .335, -.03], [.29, .4, -.04], [.27, .47, -.045]], .034); at([[.1, .3, -.03], [.125, .36, -.04], [.115, .42, -.05], [.085, .46, -.055]], .02); at([[.15, .3, -.02], [.18, .35, -.03], [.18, .4, -.04]], .014); at([[.215, .32, -.026], [.235, .355, -.03], [.225, .39, -.034]], .011);
        for (let i = 0; i < 2; i++) f.add('mask', new T.SphereGeometry(.0044, 8, 6).scale(1, 1.7, 1).translate(s * (.066 - i * .006), .05 - i * .034, -.153 + i * .003), ['#ff3a22', .2, 0]); } }}),
  // The giant of the north: a scaled dome between two great wings that end in points, a brow of worn bronze, and cheek plates that part around the open mouth.
  horned: () => ({volumes: [...capped({plate: [.013, .013, .012], cap: DARK, lip: .0125, arm: .014, hollow: .5, tall: .0125, slant: .5}).map(v => 'from' in v && v.k === .009 ? {...v, tag: SECOND} : v), {from: [0, .13, -.166], to: [0, .072, -.166], r0: .013, r1: .009, k: .008, tag: SECOND},
      {from: [0, .054, -.17], to: [0, -.11, -.15], r0: .017, r1: .036, k: .008, cut: true, tag: LIGHT}, ...both([{from: [.052, .06, -.138], to: [.046, -.05, -.136], r0: .02, r1: .008, k: .012}, {from: [.094, .08, -.09], to: [.07, -.045, -.1], r0: .016, r1: .008, k: .014}])],
    stuffs: {0: ['#4a4138', .42, .5], [LENS]: ['#4a0c08', .1, 0], [DARK]: ['#2c2a27', .4, .5], [SECOND]: ['#8a7350', .34, .6], [LIGHT]: ['#5a1210', .4, 0]},
    relief: (x, y) => y > .19 ? .0016 * abs(sin(x * 60 + (Math.floor(y * 38) % 2) * 1.5) * sin(y * 119)) : 0,
    extra: f => { const m: Stuff = ['#4a4138', .4, .55]; collar(f, [[0, -.004], [.1, .0], [.2, .13], [.3, .085], [.5, .05], [.8, .028], [1, .008]], m, {from: .86, back: .25, thick: .012}); sight(f, pit, m);
      for (const s of [-1, 1]) { f.spike('mask', V(s * .034, -.012, -.152), V(s * -.5, -.5, -1), .006, .03, bone); f.spike('mask', V(s * .046, -.052, -.138), V(s * .1, -1, -.2), .009, .034, m); f.spike('mask', V(s * .07, -.046, -.1), V(s * .3, -1, 0), .008, .03, m); f.spike('mask', V(s * .108, .06, -.08), V(s, .1, .2), .007, .024, m); } for (let i = 0; i < 6; i++) f.spike('mask', V((i - 2.5) * .007, .05, -.15), V(0, -1, -.1), .0032, .014, ['#e6d3a4', .3, 0]); }}),
  kabuto: () => ({volumes: [...shell({dome: [.128, .13, .124], cheek: .94, chin: .88}), {box: [0, .172, -.115], half: [.098, .008, .032], round: .006, turn: [.32, 0, 0], k: .008}, ...both([{from: [.02, .19, -.145], to: [.04, .32, -.04], r0: .006, r1: .006, k: .01}, {from: [.012, .11, -.156], to: [.05, .045, -.15], r0: .012, r1: .011, k: .008}, {from: [.05, .045, -.15], to: [.022, -.055, -.15], r0: .012, r1: .008, k: .01}, {from: [.09, .1, -.1], to: [.055, -.03, -.125], r0: .014, r1: .011, k: .012}]), ...eyes({y: .122, wide: .036, tall: .0105, slant: .3}), {at: [0, .0, -.154], r: [.017, .036, .02], k: .006, cut: true, tag: DARK}],
    stuffs: {0: ['#8d9195', .34, .58], [LENS]: ['#1a0d08', .08, .1], [DARK]: pit},
    extra: f => { for (const s of [-1, 1]) { f.spike('mask', V(s * .03, -.03, -.158), V(s * .1, 1, -.2), .006, .05, bone, -.1); f.sheet('mask', (u, v, l) => { const h = u * .15; return V(s * (.052 + .01 * v + .03 * sin(h * 14)) + l * s, .3 + h, -.05 + .035 * v * (1 - u) - .01 * u); }, ['#a7abae', .32, .6], {rows: 8, cols: 4, thick: .008}); } f.add('mask', new T.SphereGeometry(.018, 12, 10).translate(-.118, .18, -.05), ['#7d120c', .3, .1]); }}),
  likeness: () => ({volumes: [
      // A mask that wears the face of its own kind, in bone.
      {at: [0, .2, -.02], r: [.134, .14, .12], turn: [.3, 0, 0], k: .02}, {at: [0, .1, -.095], r: [.094, .06, .06], k: .03}, {at: [0, .03, -.085], r: [.062, .07, .055], k: .03}, ...both([{from: [.012, .12, -.156], to: [.104, .172, -.09], r0: .018, r1: .02, k: .014}, {at: [.047, .106, -.148], r: [.03, .016, .03], turn: [0, -.3, .42], k: .008, cut: true, tag: DARK}, {from: [.07, .075, -.115], to: [.05, .045, -.165], r0: .015, r1: .011, k: .012}, {from: [.05, .045, -.165], to: [.014, .012, -.162], r0: .01, r1: .003, k: .006}, {from: [.066, .0, -.1], to: [.055, -.05, -.145], r0: .017, r1: .012, k: .014}, {from: [.055, -.05, -.145], to: [.018, -.012, -.166], r0: .011, r1: .003, k: .006}, {from: [.03, .2, -.146], to: [.05, .32, -.05], r0: .006, r1: .006, k: .01, cut: true}]),
      {at: [0, .024, -.142], r: [.026, .036, .03], k: .01, cut: true, tag: DARK}, {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true}],
    stuffs: {0: ['#b9ab88', .6, 0], [DARK]: ['#2a0906', .5, 0]}, extra: f => { for (let i = 0; i < 6; i++) f.spike('mask', V((i - 2.5) * .009, .062, -.15), V(0, -1, 0), .0045, .02, bone); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = .2 + i * .17; f.spike('mask', V(s * .132 * Math.cos(a), .2 + .13 * sin(a), .0), V(s * Math.cos(a), sin(a), .35), .008, .034, bone); } }}),
  breather: () => ({volumes: [
      // No mask: a plate over the lost eye, a bridge between the brows and a double breather.
      {box: [-.052, .114, -.13], half: [.036, .02, .014], round: .008, turn: [0, .42, -.22], k: .008}, {box: [0, .09, -.146], half: [.009, .062, .012], round: .006, k: .008}, {box: [0, .03, -.142], half: [.03, .028, .024], round: .012, k: .012}, ...both([{from: [.02, .01, -.15], to: [.052, -.04, -.16], r0: .017, r1: .02, k: .008}, {at: [.056, -.047, -.166], r: [.013, .013, .013], k: .003, cut: true, tag: DARK}, {from: [.03, .04, -.13], to: [.1, .06, -.06], r0: .007, r1: .007, k: .008}])],
    stuffs: {0: ['#7f888c', .34, .6], [DARK]: pit}, extra: f => { for (let i = 0; i < 5; i++) f.block('mask', [-.034 - i * .0088, .113 + i * .002, -.152 + i * .005], [.0038, .026, .006], pit, [0, .42, -.22]); }}),
};
const ready = new Map<MaskId, Cast>();
/** Casts a mask on the joint `mask`. */
export function castMask(f: Forge, id: MaskId) {
  const c = ready.get(id) ?? ready.set(id, masks[id]()).get(id)!;
  f.cast('mask', c.volumes, c.stuffs, .005, new T.Box3(V(-.2, -.13, -.22), V(.2, .46, .09)), c.relief); c.extra?.(f);
}
