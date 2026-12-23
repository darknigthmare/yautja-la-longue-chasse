import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {grid, onLimb, solid, swollen, tube, type Key, type Paint, type Swell} from './ExoSteedModel';

/** The two hounds of the hunters, kept apart as their films keep them.
 * `cornu`: low, scaly, a fan of long quills on the shoulders, horns that sweep ahead of the jaws.
 * `tresse`: taller in front, green and dark, tresses behind a heavy brow, tusks that rise from the lower jaw.
 * Metres. Forward is -z, the right side is +x. */
export type HoundBreed = 'cornu' | 'tresse';
const {PI} = Math, TAU = 2 * PI, V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp;
const H = (n: number) => new T.Color(n), round = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
type Kind = 'hide' | 'horn' | 'wet' | 'eye';
type Piece = Partial<Record<Kind, T.BufferGeometry[]>>;
type Coat = {back: T.Color; flank: T.Color; belly: T.Color; mottle: T.Color; paw: T.Color; claw: T.Color; horn: T.Color; root: T.Color; gum: T.Color; eye: T.Color};
const coats: Record<HoundBreed, Coat> = {
  cornu: {back: H(0x20292b), flank: H(0x43575a), belly: H(0x77806f), mottle: H(0x57291f), paw: H(0x6d5540), claw: H(0xb7a585), horn: H(0xc9b98f), root: H(0x4d3a26), gum: H(0x6a1716), eye: H(0xd07a2a)},
  tresse: {back: H(0x1d2a22), flank: H(0x4d6350), belly: H(0xa39a72), mottle: H(0x18211f), paw: H(0x8c8a66), claw: H(0x9c9477), horn: H(0xd2c8a4), root: H(0x6d5c3e), gum: H(0x7c3630), eye: H(0xe0561c)},
};
/** Speckle that never repeats along a limb. */
const spot = (u: number, a: number, k: number) => .5 + .5 * Math.sin(7.3 * u * k + 2.1 * Math.sin(2 * a + 3 * u) + k) * Math.sin(3 * a + 5.1 * u + 1.7 * Math.sin(9 * u * k));
/** Dark spine, pale belly, stains between the two. `ends`: how much the far end takes the colour of the paws. */
const hide = (c: Coat, ends = 0, dark = 1): Paint => (u, a, _g, out) => {
  const under = clamp((Math.abs(round(a)) - 1.5) / 1.25, 0, 1), top = clamp(1 - Math.abs(round(a)) / 1.35, 0, 1), s = spot(u, a, 3.1), f = spot(u, a, 11.7);
  out.copy(c.flank).lerp(c.back, clamp(top * 1.15 + .5 * (s - .62), 0, 1) * dark).lerp(c.belly, under * .85).lerp(c.mottle, clamp((s - .68) * 2.2, 0, .62) * (1 - .6 * under)).multiplyScalar(.78 + .34 * f);
  if (ends) out.lerp(c.paw, clamp((u - .45) * 2.1, 0, 1) * ends * (.75 + .3 * f));
};
const flesh = (keys: readonly Key[], rows: number, cols: number, paint: Paint, swell: readonly Swell[] = [], mirror = false, ribs = 0) => tube(keys, rows, cols, paint, (u, a) => {
  const s = mirror ? -a : a; // cords under the skin, then the bulges of this limb
  return 1 + swollen(swell, u, s) + .03 * Math.sin(5 * s + 6 * u) * Math.sin(PI * u) + ribs * Math.pow(Math.abs(Math.sin(u * 34 + .5 * Math.abs(round(a)))), 3) * Math.exp(-(((u - .5) / .16) ** 2)) * clamp(Math.sin(Math.abs(round(a))), 0, 1);
});
/** A horn, a tusk or a quill: thick and stained at the root, ringed, thin at the tip. */
function spike(points: readonly T.Vector3[], r: number, c: Coat, o: {rows?: number; cols?: number; ring?: number; thin?: number; flat?: number; tone?: T.Color} = {}) {
  const rows = o.rows ?? 16, cols = o.cols ?? 8, curve = new T.CatmullRomCurve3([...points]), frames = curve.computeFrenetFrames(rows, false), tone = o.tone ?? c.horn;
  return grid(rows, cols, (i, j) => {
    const u = i / rows, a = TAU * j / cols, k = r * Math.pow(1 - u * .97, o.thin ?? .75) * (1 + (o.ring ?? .05) * Math.sin(i * 2.4) * (1 - u));
    return curve.getPointAt(u).addScaledVector(frames.normals[i], Math.cos(a) * k * (o.flat ?? 1)).addScaledVector(frames.binormals[i], Math.sin(a) * k);
  }, (i, j, out) => { const u = i / rows; out.copy(c.root).lerp(tone, clamp(u * 2.6 + .12 * Math.sin(j * 2.1 + i), 0, 1)).multiplyScalar(.86 + .16 * Math.sin(j * 1.7 + 5 * u)); }, true);
}
const flip = (p: readonly (readonly [number, number, number])[], s: number) => p.map(([x, y, z]) => V(x * s, y, z));

// ---- Shapes ----

const trunks: Record<HoundBreed, Key[]> = {
  cornu: [[0, -.02, -.66, .05, .07], [0, 0, -.58, .16, .19], [0, .03, -.4, .232, .27], [0, .045, -.16, .226, .262], [0, .01, .1, .19, .205], [0, -.005, .3, .168, .17], [0, 0, .48, .182, .186], [0, -.01, .62, .13, .142], [0, -.02, .7, .03, .04]],
  tresse: [[0, .06, -.62, .05, .08], [0, .05, -.54, .17, .21], [0, .04, -.36, .225, .285], [0, .03, -.13, .218, .27], [0, .01, .1, .186, .215], [0, .01, .3, .152, .168], [0, .02, .47, .17, .18], [0, .01, .6, .12, .135], [0, 0, .68, .03, .04]],
};
const necks: Record<HoundBreed, Key[]> = {
  cornu: [[0, -.03, .12, .1, .11], [0, -.01, .02, .185, .2], [0, 0, -.12, .16, .175], [0, 0, -.25, .135, .145], [0, 0, -.33, .1, .1]],
  tresse: [[0, -.05, .1, .1, .12], [0, -.02, .02, .175, .205], [0, .01, -.12, .145, .172], [0, .02, -.25, .125, .145], [0, .02, -.33, .1, .11]],
};
const skulls: Record<HoundBreed, Key[]> = {
  cornu: [[0, .01, .1, .04, .05], [0, .03, .04, .14, .14], [0, .036, -.05, .16, .144], [0, .026, -.13, .134, .118], [0, .004, -.21, .112, .092], [0, -.008, -.285, .104, .078], [0, -.02, -.34, .08, .056], [0, -.03, -.365, .0015, .0015]],
  tresse: [[0, .02, .12, .05, .06], [0, .045, .05, .134, .142], [0, .06, -.04, .152, .15], [0, .046, -.115, .132, .122], [0, .018, -.18, .116, .096], [0, .012, -.24, .108, .086], [0, .004, -.29, .084, .062], [0, -.004, -.31, .0015, .0015]],
};
const jaws: Record<HoundBreed, Key[]> = {
  cornu: [[0, .02, .06, .07, .06], [0, -.006, -.01, .128, .078], [0, -.024, -.1, .118, .064], [0, -.028, -.2, .1, .054], [0, -.018, -.27, .078, .042], [0, -.01, -.3, .012, .012]],
  tresse: [[0, .02, .06, .07, .06], [0, -.012, -.01, .126, .084], [0, -.032, -.09, .122, .074], [0, -.034, -.18, .114, .066], [0, -.022, -.245, .086, .048], [0, -.01, -.27, .012, .012]],
};
const arm: Key[] = [[0, .2, .03, .02, .05], [0, .12, .02, .094, .16], [0, 0, 0, .118, .17], [0, -.13, .005, .1, .13], [0, -.25, .012, .074, .09], [0, -.33, .014, .07, .084], [0, -.385, .008, .052, .06], [0, -.41, .004, .012, .012]];
const shin: Key[] = [[0, .085, .004, .012, .012], [0, .055, .006, .056, .062], [0, -.01, .008, .078, .092], [0, -.1, 0, .075, .088], [0, -.2, -.002, .058, .064], [0, -.29, 0, .052, .055], [0, -.35, -.006, .058, .06], [0, -.385, -.008, .014, .014]];
const thigh: Key[] = [[0, .17, .02, .03, .08], [0, .08, .01, .092, .17], [0, -.04, 0, .102, .172], [0, -.16, -.004, .088, .136], [0, -.27, 0, .072, .092], [0, -.345, 0, .056, .066], [0, -.385, 0, .012, .012]];
const gaskin: Key[] = [[0, .08, 0, .012, .012], [0, .05, 0, .058, .07], [0, -.02, .006, .074, .094], [0, -.12, .014, .063, .079], [0, -.22, .01, .048, .057], [0, -.3, .012, .048, .062], [0, -.34, .01, .038, .046], [0, -.36, .008, .01, .01]];
const cannon: Key[] = [[0, .062, .012, .01, .012], [0, .04, .01, .042, .056], [0, -.03, .006, .044, .054], [0, -.12, .002, .039, .043], [0, -.2, -.004, .045, .048], [0, -.235, -.008, .036, .04]];
const paw: Key[] = [[0, .03, .03, .036, .03], [0, -.004, .012, .06, .048], [0, -.024, -.04, .074, .045], [0, -.034, -.096, .07, .035], [0, -.04, -.13, .03, .02]];
const FOOT = .07, bones = {arm: .35, shin: .33, thigh: .33, gaskin: .31, cannon: .22};
const TRUNK: Record<HoundBreed, number> = {cornu: .74, tresse: .82};
const joints: Record<HoundBreed, {neck: T.Vector3; head: T.Vector3; fore: T.Vector3; hind: T.Vector3; tail: T.Vector3}> = {
  cornu: {neck: V(0, .06, -.55), head: V(0, .01, -.33), fore: V(.185, -.09, -.38), hind: V(.135, -.03, .45), tail: V(0, .05, .64)},
  tresse: {neck: V(0, .15, -.5), head: V(0, .03, -.33), fore: V(.175, -.08, -.36), hind: V(.13, -.03, .44), tail: V(0, .08, .62)},
};

function trunkPiece(b: HoundBreed, c: Coat): Piece {
  const horn: T.BufferGeometry[] = [];
  const skin = flesh(trunks[b], 70, 48, hide(c), [[.24, 1.25, .1, .55, .13], [.24, -1.25, .1, .55, .13], [.2, 0, .12, .5, b === 'cornu' ? .16 : .09], [.78, 1.1, .09, .6, .12], [.78, -1.1, .09, .6, .12], [.5, PI, .16, .7, -.06]], false, .05);
  if (b === 'cornu') {
    // The fan of the shoulders: long quills in the middle, shorter ones towards the flanks and the rump.
    const fan: [u: number, a: number, long: number, lean: number][] = [[.2, .16, .62, -.05], [.24, -.2, .86, .1], [.27, .3, .78, .2], [.29, -.05, 1, .26], [.32, -.42, .7, .36], [.34, .2, .94, .42], [.36, -.22, .82, .5], [.39, .5, .52, .62], [.41, .02, .72, .66], [.44, -.48, .46, .76], [.47, .26, .5, .86], [.52, -.12, .38, .98], [.58, .1, .27, 1.08], [.21, .62, .4, .06], [.22, -.66, .44, .1]];
    fan.forEach(([u, a, long, lean], i) => {
      const root = onLimb(trunks[b], u, a, -.03), out = V(Math.sin(a) * .85, Math.cos(lean) * 1, Math.sin(lean)).normalize(), bend = .26 * long * (i % 3 ? 1 : -.45);
      horn.push(spike([root, root.clone().addScaledVector(out, long * .36), root.clone().addScaledVector(out, long * .72).add(V(Math.sin(a) * .03, 0, bend * .5)), root.clone().addScaledVector(out, long).add(V(Math.sin(a) * .08, -.02, bend))], .014 + .012 * long, c, {rows: 14, cols: 7, thin: .62}));
    });
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const root = onLimb(trunks[b], .56 + i * .024, s * (.14 + .1 * (i % 3)), -.006); horn.push(spike([root, root.clone().add(V(s * .008, .03, .026)), root.clone().add(V(s * .012, .042, .06))], .013, c, {rows: 5, cols: 5, tone: c.back})); }
  } else for (let i = 0; i < 26; i++) for (const s of [-1, 0, 1]) { // low plates of a natural armour along the spine
    const p = onLimb(trunks[b], .1 + i * .032, s * .19, -.006), g = new T.SphereGeometry(s ? .021 : .026, 7, 5); g.scale(1, .5, 1.35); horn.push(solid(g, c.back.clone().lerp(c.flank, .25 + .1 * (i % 3)), p.x, p.y, p.z, .1));
  }
  return {hide: [skin], horn};
}
function neckPiece(b: HoundBreed, c: Coat): Piece {
  return {hide: [flesh(necks[b], 26, 40, hide(c), [[.4, 1.7, .3, .4, .08], [.4, -1.7, .3, .4, .08], [.5, PI, .3, .4, .06]])]};
}
/** The tresses hang from the back of the skull and swing on their own. */
function manePiece(c: Coat): Piece {
  const horn: T.BufferGeometry[] = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const t = i / 8 * 2 - 1, a = t * 1.5, long = (.34 + .1 * Math.cos(t * 2) - .05 * row) * (1 + .12 * Math.sin(i * 5 + row)), x = Math.sin(a) * (.112 + .012 * row), y = Math.cos(a) * .125 + .03 - .02 * row, z = .03 + .035 * row;
    horn.push(spike([V(x, y, z - .02), V(x * 1.2, y + .012, z + .08), V(x * 1.34, y - .06 - .05 * Math.abs(t), z + .06 + long * .5), V(x * 1.3, y - .18 - .1 * Math.abs(t), z + long)], .0165, {...c, root: H(0x0b0c0c)}, {rows: 12, cols: 6, thin: .4, ring: .1, tone: H(0x16191a)}));
  }
  return {horn};
}
function headPiece(b: HoundBreed, c: Coat): Piece {
  const horn: T.BufferGeometry[] = [], wet: T.BufferGeometry[] = [], eye: T.BufferGeometry[] = [], keys = skulls[b];
  const socket = b === 'cornu' ? [.42, .92] : [.4, .98];
  const skin = flesh(keys, 44, 48, (u, a, g, out) => {
    hide(c, 0, .8)(u, a, g, out);
    const under = clamp((Math.abs(round(a)) - 2.05) * 3, 0, 1); out.lerp(c.gum, under * clamp((u - .3) * 4, 0, 1));
    out.multiplyScalar(1 - .75 * Math.exp(-(((u - socket[0]) / .05) ** 2) - ((Math.abs(round(a)) - socket[1]) / .2) ** 2));
  }, b === 'cornu' ? [[.4, .95, .06, .24, -.2], [.4, -.95, .06, .24, -.2], [.34, .5, .07, .26, .16], [.34, -.5, .07, .26, .16], [.6, 0, .18, .16, .1], [.66, 1.15, .14, .3, -.09], [.66, -1.15, .14, .3, -.09], [.24, 1.6, .1, .4, .14], [.24, -1.6, .1, .4, .14]] :
    [[.4, 1, .055, .22, -.18], [.4, -1, .055, .22, -.18], [.34, .62, .06, .3, .2], [.34, -.62, .06, .3, .2], [.28, 0, .1, .3, .08], [.72, .5, .08, .3, .1], [.72, -.5, .08, .3, .1], [.6, 1.4, .14, .3, .08], [.6, -1.4, .14, .3, .08]]);
  for (const s of [-1, 1]) {
    const p = onLimb(keys, socket[0], s * socket[1], b === 'cornu' ? -.034 : -.028); eye.push(solid(new T.SphereGeometry(b === 'cornu' ? .017 : .02, 12, 9), c.eye, p.x, p.y, p.z));
    // Fangs of the upper jaw, longest at the corner of the muzzle.
    for (let i = 0; i < 9; i++) { const u = lerp(.5, .95, i / 8), long = (b === 'cornu' ? [.026, .03, .034, .038, .042, .05, .066, .05, .044] : [.018, .02, .022, .024, .026, .03, .036, .034, .03])[i], q = onLimb(keys, u, s * 2.12, -.008); wet.push(spike([q, q.clone().add(V(-.002 * s, -long * .6, 0)), q.clone().add(V(-.006 * s, -long, .006))], .0085, {...c, root: c.gum}, {rows: 5, cols: 5, ring: 0, thin: .55})); }
    const n = onLimb(keys, .955, s * .55, .001); wet.push(solid(new T.SphereGeometry(.01, 7, 5), H(0x070606), n.x, n.y, n.z));
    if (b === 'cornu') {
      for (const [line, r] of [
        [[[.06, .09, -.02], [.15, .22, -.05], [.24, .3, -.24], [.29, .28, -.47], [.3, .23, -.62]], .032],
        [[[.09, .07, .03], [.24, .15, .03], [.37, .16, -.13], [.44, .1, -.34], [.46, .06, -.46]], .031],
        [[[.115, .01, .02], [.24, -.02, .05], [.34, -.1, -.08], [.36, -.17, -.27]], .026],
        [[[.11, -.05, 0], [.2, -.13, .02], [.245, -.27, -.08], [.2, -.35, -.26], [.15, -.33, -.39]], .031],
      ] as [[number, number, number][], number][]) horn.push(spike(flip(line, s), r, c, {rows: 22, cols: 9, thin: .66, ring: .07}));
      for (let i = 0; i < 5; i++) { const q = onLimb(keys, .2 + i * .07, s * (.18 + .05 * (i % 2)), -.004); horn.push(spike([q, q.clone().add(V(s * .006, .026, .012)), q.clone().add(V(s * .01, .036, .036))], .012, c, {rows: 5, cols: 5, tone: c.back})); }
    } else for (let i = 0; i < 16; i++) { const q = onLimb(keys, .14 + (i % 8) * .052, s * (.1 + .3 * (i % 3) + (i > 7 ? .16 : 0)), -.003), g = new T.SphereGeometry(.013 + .005 * (i % 3), 7, 5); g.scale(1, .6, 1.2); horn.push(solid(g, c.back.clone().lerp(c.flank, .3 + .12 * (i % 4)), q.x, q.y, q.z)); }
  }
  return {hide: [skin], horn, wet, eye};
}
function jawPiece(b: HoundBreed, c: Coat): Piece {
  const keys = jaws[b], horn: T.BufferGeometry[] = [], wet: T.BufferGeometry[] = [];
  const skin = flesh(keys, 26, 36, (u, a, g, out) => { hide(c, 0, .3)(u, a, g, out); out.lerp(c.gum, clamp(1.15 - Math.abs(round(a)), 0, 1)); });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const u = lerp(.34, .9, i / 7), long = (b === 'cornu' ? [.022, .026, .03, .032, .036, .058, .042, .034] : [.016, .018, .02, .02, .022, .024, .024, .022])[i], q = onLimb(keys, u, s * .98, -.008); wet.push(spike([q, q.clone().add(V(0, long * .6, 0)), q.clone().add(V(-.004 * s, long, .005))], .0085, {...c, root: c.gum}, {rows: 5, cols: 5, ring: 0, thin: .55})); }
    // Tusks that rise over the lip.
    if (b === 'tresse') for (const [u, long, r] of [[.8, .1, .016], [.62, .078, .013]] as const) { const q = onLimb(keys, u, s * 1.2, -.004); horn.push(spike([q, q.clone().add(V(s * .024, long * .45, -.006)), q.clone().add(V(s * .02, long * .85, .004)), q.clone().add(V(s * .008, long, .012))], r, c, {rows: 10, cols: 8, thin: .6})); }
    else { const q = onLimb(keys, .22, s * 1.7, 0); horn.push(spike([q, q.clone().add(V(s * .05, -.05, .01)), q.clone().add(V(s * .07, -.1, -.05)), q.clone().add(V(s * .05, -.12, -.14))], .017, c, {rows: 12, cols: 7})); }
  }
  wet.push(solid(new T.SphereGeometry(1, 14, 8).scale(.055, .014, .12), H(0x7c2a2c), 0, .044, -.12, .06));
  return {hide: [skin], horn, wet};
}
const limb = (keys: Key[], c: Coat, swell: Swell[], mirror: boolean, ends: number): Piece => ({hide: [flesh(keys, 26, 28, hide(c, ends), swell, mirror)]});
function pawPiece(c: Coat): Piece {
  const skin = flesh(paw, 14, 20, (u, a, g, out) => { hide(c, 1)(.6 + .4 * u, a, g, out); }), parts = [skin], horn: T.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .034, z = -.1 - .016 * (1 - Math.abs(i - 1.5) / 1.5), toe: Key[] = [[x, -.02, z + .05, .012, .014], [x, -.022, z, .021, .025], [x * 1.14, -.04, z - .036, .018, .02], [x * 1.18, -.05, z - .056, .006, .006]];
    parts.push(flesh(toe, 8, 10, (u, a, g, out) => { hide(c, 1)(.8, a, g, out); }));
    horn.push(spike([V(x * 1.16, -.036, z - .036), V(x * 1.24, -.034, z - .072), V(x * 1.28, -.064, z - .098)], .0125, c, {rows: 7, cols: 6, tone: c.claw}));
  }
  return {hide: parts, horn};
}
const tailPiece = (b: HoundBreed, c: Coat): Piece => ({hide: [flesh(b === 'cornu' ? [[0, 0, -.06, .05, .06], [0, .0, 0, .072, .08], [0, -.02, .09, .05, .055], [0, -.05, .18, .026, .028], [0, -.075, .25, .004, .004]] : [[0, 0, -.05, .04, .05], [0, 0, 0, .055, .06], [0, -.03, .08, .036, .04], [0, -.065, .14, .004, .004]], 12, 16, hide(c))]});

const kinds: Kind[] = ['hide', 'horn', 'wet', 'eye'];
const stock: Partial<Record<HoundBreed, Record<string, Partial<Record<Kind, T.BufferGeometry>>>>> = {};
/** One set of shapes for every hound of a breed. */
function shapes(b: HoundBreed) {
  const old = stock[b]; if (old) return old;
  const c = coats[b], list: Record<string, Piece> = {trunk: trunkPiece(b, c), neck: neckPiece(b, c), head: headPiece(b, c), jaw: jawPiece(b, c), tail: tailPiece(b, c), paw: pawPiece(c), shin: limb(shin, c, [[.25, PI, .14, .7, .08]], false, 1), gaskin: limb(gaskin, c, [[.25, 0, .16, .7, .1]], false, .8), cannon: limb(cannon, c, [], false, 1)};
  if (b === 'tresse') list.mane = manePiece(c);
  for (const s of [-1, 1]) { list['arm' + s] = limb(arm, c, [[.3, .9, .16, .7, .14], [.45, PI - .6, .14, .6, .12]], s < 0, .35); list['thigh' + s] = limb(thigh, c, [[.32, .6, .2, .7, .12], [.38, PI, .2, .6, .08]], s < 0, .25); }
  const made: Record<string, Partial<Record<Kind, T.BufferGeometry>>> = {};
  for (const [name, piece] of Object.entries(list)) { made[name] = {}; for (const k of kinds) if (piece[k]?.length) made[name][k] = mergeGeometries(piece[k]!)!; }
  return stock[b] = made;
}

/** Small uneven scales: a relief for the light, and the dirt between them. */
let scales: {bump: T.DataTexture; tone: T.DataTexture} | undefined;
function scaleMaps() {
  if (scales) return scales;
  const n = 256, cells = 22, h = new Float32Array(n * n), rand = (x: number, y: number, k: number) => { const s = Math.sin(((x + cells) % cells) * 127.1 + ((y + cells) % cells) * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * cells, v = y / n * cells, i = Math.floor(u), j = Math.floor(v); let one = 9, two = 9;
    for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const d = Math.hypot(i + q + .15 + .7 * rand(i + q, j + r, 1) - u, j + r + .15 + .7 * rand(i + q, j + r, 2) - v); if (d < one) { two = one; one = d; } else if (d < two) two = d; }
    h[y * n + x] = Math.pow(clamp((two - one) * 1.7, 0, 1), .5);
  }
  const at = (x: number, y: number) => h[((y + n) % n) * n + (x + n) % n], bump = new Uint8Array(n * n * 4), tone = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = V((at(x - 1, y) - at(x + 1, y)) * 1.4, (at(x, y - 1) - at(x, y + 1)) * 1.4, 1).normalize(), i = (y * n + x) * 4, k = 255 * (.66 + .34 * at(x, y)); bump.set([127.5 + 127.5 * v.x, 127.5 + 127.5 * v.y, 127.5 + 127.5 * v.z, 255], i); tone.set([k, k, k, 255], i); }
  const make = (d: Uint8Array) => { const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return scales = {bump: make(bump), tone: make(tone)};
}

/** Two bones that end at (y, z); the middle joint goes ahead (`way` 1) or behind (-1). Zero hangs, positive swings ahead. */
function reach(y: number, z: number, a: number, b: number, way: number): [number, number] {
  const d = clamp(Math.hypot(y, z), Math.abs(a - b) + .02, a + b - .003), aim = Math.atan2(-z, -y);
  return [aim + way * Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), way * (Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)) - PI)];
}
const ease = (t: number) => t * t * (3 - 2 * t);
const beat = {
  // Left fore, right fore, left hind, right hind: when each paw lands within one turn; metres of a turn.
  walk: {long: 1.05, order: [.25, .75, 0, .5], lift: .07, bob: .008, pitch: .008},
  trot: {long: 1.75, order: [0, .5, .5, 0], lift: .13, bob: .022, pitch: .01},
  run: {long: 3.1, order: [.5, .62, .02, .14], lift: .2, bob: .06, pitch: .13},
};
type Beat = keyof typeof beat;
export const HOUND_MOODS = ['stand', 'sit', 'point', 'bay', 'down'] as const;
export type HoundMood = typeof HOUND_MOODS[number];
export type HoundPose = {/** Metres travelled since the last frame, and pace in m/s. */ metres: number; pace: number; mood: HoundMood; /** A bite or a leap, from 1 down to 0. */ snap: number; time: number; dt: number; seed: number; look: number; turn: number; slope: number; /** Nose to the ground. */ nose: boolean; /** Share of health left: a hurt hound limps. */ health: number};
type Leg = {s: number; fore: boolean; at: T.Vector3; upper: T.Group; lower: T.Group; cannon: T.Group | null; foot: T.Group; order: number};

export class HoundModel {
  readonly root = new T.Group();
  private readonly body = new T.Group();
  private readonly neck = new T.Group(); private readonly head = new T.Group(); private readonly jaw = new T.Group(); private readonly mane = new T.Group(); private readonly tail = new T.Group();
  private readonly legs: Leg[] = [];
  private readonly materials: Record<Kind, T.MeshStandardMaterial>;
  private readonly hot = new T.MeshBasicMaterial({color: 0xffc04a});
  private readonly meshes: {mesh: T.Mesh; kind: Kind}[] = [];
  private phase = 0; private go = 0; private rush = 0; private lean = 0; private turned = 0; private tilt = 0; private low = 0;
  private readonly weight: Record<Beat, number> = {walk: 1, trot: 0, run: 0};
  private readonly mood: Record<HoundMood, number> = {stand: 1, sit: 0, point: 0, bay: 0, down: 0};
  private warm = false;

  constructor(readonly breed: HoundBreed, seed = .5) {
    const {bump, tone} = scaleMaps(), make = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({vertexColors: true, ...o}), k = joints[breed];
    this.materials = {
      hide: make({roughness: .62, map: tone, normalMap: bump, normalScale: new T.Vector2(.62, .62), color: new T.Color().setHSL(breed === 'cornu' ? .52 + .08 * Math.sin(seed * 31) : .24 + .06 * Math.sin(seed * 31), .1, .98)}),
      horn: make({roughness: .5}), wet: make({roughness: .22}), eye: make({roughness: .12, emissive: coats[breed].eye, emissiveIntensity: .35}),
    };
    this.root.name = 'chien-' + breed; this.root.scale.setScalar(.96 + .1 * (Math.sin(seed * 57) * .5 + .5));
    this.root.add(this.body); this.body.rotation.order = 'YXZ'; this.put('trunk', this.body);
    this.body.add(this.tail, this.neck); this.tail.position.copy(k.tail); this.put('tail', this.tail); this.neck.position.copy(k.neck); this.neck.rotation.order = 'YXZ'; this.put('neck', this.neck);
    this.neck.add(this.head); this.head.position.copy(k.head); this.head.rotation.order = 'YXZ'; this.put('head', this.head); this.head.add(this.jaw, this.mane); this.jaw.position.set(0, -.07, -.03); this.put('jaw', this.jaw); if (breed === 'tresse') this.put('mane', this.mane);
    for (const [n, fore, s] of [[0, true, -1], [1, true, 1], [2, false, -1], [3, false, 1]] as const) {
      const at = (fore ? k.fore : k.hind).clone(); at.x *= s;
      const upper = new T.Group(), lower = new T.Group(), mid = fore ? null : new T.Group(), foot = new T.Group();
      upper.position.copy(at); lower.position.y = -(fore ? bones.arm : bones.thigh); this.body.add(upper); upper.add(lower);
      this.put((fore ? 'arm' : 'thigh') + s, upper); this.put(fore ? 'shin' : 'gaskin', lower);
      if (mid) { mid.position.y = -bones.gaskin; lower.add(mid); this.put('cannon', mid); mid.add(foot); foot.position.y = -bones.cannon; } else { lower.add(foot); foot.position.y = -bones.shin; }
      this.put('paw', foot); this.legs.push({s, fore, at, upper, lower, cannon: mid, foot, order: n});
    }
  }
  private put(name: string, to: T.Group) { for (const k of kinds) { const g = shapes(this.breed)[name][k]; if (!g) continue; const m = new T.Mesh(g, this.materials[k]); m.name = name; to.add(m); this.meshes.push({mesh: m, kind: k}); } }

  pose(p: HoundPose) {
    const {dt} = p, soft = (k: number) => 1 - Math.exp(-dt * k), {body, weight, mood} = this, stand = TRUNK[this.breed];
    const gait: Beat = p.pace > 5.5 ? 'run' : p.pace > 2.1 ? 'trot' : 'walk'; let total = 0;
    for (const k of ['walk', 'trot', 'run'] as const) { weight[k] += ((k === gait ? 1 : 0) - weight[k]) * soft(7); total += weight[k]; }
    const mix = (f: (b: typeof beat.walk) => number) => (f(beat.walk) * weight.walk + f(beat.trot) * weight.trot + f(beat.run) * weight.run) / total;
    const still = p.pace > .25 && p.mood !== 'down' ? 'stand' : p.mood; for (const k of HOUND_MOODS) mood[k] += ((k === still ? 1 : 0) - mood[k]) * soft(k === 'down' ? 3 : 6);
    const long = mix(b => b.long); this.phase = (this.phase + p.metres / long) % 1;
    this.go += (clamp(p.pace / .8, 0, 1) - this.go) * soft(10); this.rush += (clamp((p.pace - 4) / 8, 0, 1) - this.rush) * soft(5); this.lean += (clamp(p.turn * p.pace * .04, -.35, .35) - this.lean) * soft(7);
    this.turned += (p.look - this.turned) * soft(6); this.tilt += (clamp(Math.atan(p.slope), -.8, .8) - this.tilt) * soft(9); this.low += ((p.nose ? 1 : 0) - this.low) * soft(4);
    const {phase, go, rush, low} = this, {sit, point, bay, down} = mood, breath = Math.sin(p.time * (2.2 + 4 * rush + 3 * bay) + p.seed * 9), twice = gait === 'run' ? 1 : 2, limp = clamp(.55 - p.health, 0, .5) * 2 * go;
    // Baying: down on the elbows, then a short rush of the chest with every bark.
    const bark = bay * Math.pow(Math.max(0, Math.sin(p.time * 5.4 + p.seed * 5)), 3), snap = p.snap * p.snap * (3 - 2 * p.snap);
    const pitch = this.tilt + go * mix(b => b.pitch) * Math.sin(TAU * (phase + .3)) + sit * .52 - bay * (.2 - .16 * bark) + snap * .22 - .04 * point;
    body.rotation.set(pitch, 0, -this.lean - down * .5 + limp * .05 * Math.sin(TAU * phase));
    body.position.y = stand + mix(b => b.bob) * go * Math.cos(TAU * twice * phase) + .004 * breath - sit * .2 - bay * (.09 - .04 * bark) - down * (stand - .27) - point * .03 + snap * .1 - limp * .05 * Math.max(0, Math.sin(TAU * phase));
    body.position.z = sit * .1 - bay * .06 * bark - snap * .22;
    const cos = Math.cos(pitch), sin = Math.sin(pitch), half = Math.min(.36, long * .17);
    for (const leg of this.legs) {
      const n = leg.order, order = mix(b => b.order[n]), duty = clamp(2 * half / long, .2, .6), t = ((phase - order) % 1 + 1) % 1, stance = t < duty, q = stance ? t / duty : (t - duty) / (1 - duty), swing = stance ? 0 : Math.sin(PI * q);
      let z = (stance ? lerp(-half, half, q) : lerp(half, -half, ease(q))) * go, y = (stance ? 0 : mix(b => b.lift) * Math.pow(swing, .8)) * go, fold = swing * go, rest = leg.fore ? -.01 : .1;
      rest += .035 * leg.s * (leg.fore ? 1 : -1) * (1 - go);
      if (leg.fore) {
        // On point one paw leaves the ground and stays there.
        if (leg.s > 0) { y += .17 * point; rest -= .06 * point; fold = Math.max(fold, point); }
        rest += sit * -.02 - bay * .16; y += snap * (.18 + .05 * leg.s); z -= snap * .2; fold = Math.max(fold, snap * .6);
        if (limp && leg.s > 0) y += .03 * limp;
      } else { rest += sit * -.2 + bay * .06 - snap * -.05; }
      if (down) { rest = lerp(rest, leg.fore ? -.26 : -.12 + .06 * leg.s, down); y = lerp(y, .01, down); z *= 1 - down; }
      const ground = this.tilt * -(leg.at.z + z + rest), wy = ground + y + FOOT - body.position.y, wz = leg.at.z + rest + z - body.position.z, ly = wy * cos + wz * sin, lz = -wy * sin + wz * cos, hz = leg.at.z + .16 * z; leg.upper.position.z = hz;
      if (leg.fore) { const [a, b] = reach(ly - leg.at.y, lz - hz, bones.arm, bones.shin, -1); leg.upper.rotation.set(a, 0, .05 * leg.s); leg.lower.rotation.x = b; leg.foot.rotation.x = -(a + b) - pitch + this.tilt - 1.1 * fold; leg.foot.rotation.z = -.05 * leg.s; }
      else {
        const c = lerp(.24 - .7 * fold + .3 * z, -1.25, Math.max(sit, down * .9)) - pitch, ky = ly + bones.cannon * Math.cos(c), kz = lz + bones.cannon * Math.sin(c), [a, b] = reach(ky - leg.at.y, kz - hz, bones.thigh, bones.gaskin, 1);
        leg.upper.rotation.set(a, 0, .05 * leg.s + .16 * sit * leg.s); leg.lower.rotation.x = b; leg.cannon!.rotation.x = c - a - b; leg.foot.rotation.x = -c - pitch + this.tilt - .9 * fold;
      }
    }
    // The horned one carries its head low, under its shoulders; the other holds it up like a mastiff.
    const proud = this.breed === 'cornu' ? -.3 : .32, nod = go * .05 * Math.sin(TAU * twice * phase + .8), look = this.turned * (1 - low * .6), sweep = low * .22 * Math.sin(p.time * 3.1 + p.seed);
    this.neck.rotation.set(proud * (1 - .5 * rush) + nod - .62 * low * (1 - rush * .4) - sit * .34 + bay * .24 - down * .5 - pitch * .55 + .1 * snap + .1 * point, look * .5 + sweep, 0);
    this.head.rotation.set(-proud * .72 - nod + .2 * low + bay * .1 * bark + down * .5 - .02 * breath + .1 * sit, look * .5 + sweep * .6, .1 * bay * Math.sin(p.time * 2.3));
    this.jaw.rotation.x = -(.05 + .05 * rush * (1 + breath) + .1 * bay + .5 * bark + .62 * Math.sin(PI * clamp(p.snap, 0, 1)) + .05 * down * (1 + breath));
    this.mane.rotation.set(.1 * nod + .24 * rush + .04 * Math.sin(p.time * 5) * go - .25 * bark, -this.lean * .5, .03 * Math.sin(p.time * 1.7));
    this.tail.rotation.set(-.35 + .5 * point + .4 * rush - .5 * down, .28 * Math.sin(p.time * (sit ? 5 : 3)) * (1 - point) * (1 - .6 * rush), 0);
  }
  /** Heat for the mask. */
  dress(warm: boolean) { if (warm === this.warm) return; this.warm = warm; for (const {mesh, kind} of this.meshes) mesh.material = warm && kind !== 'horn' ? this.hot : this.materials[kind]; }
  /** What it carries hangs from here. */
  get jaws() { return this.head; }
  /** Shapes are shared by the breed: only what belongs to this one goes. */
  dispose() { for (const m of Object.values(this.materials)) m.dispose(); this.hot.dispose(); this.root.removeFromParent(); }
}
