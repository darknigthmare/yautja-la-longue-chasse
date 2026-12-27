import {telescopic} from './yautjaMechanics';
import * as T from 'three';
import {Smith, flip, scaled, tone as metals, type UV, type UVW} from './ExoArsenalModels';
import {launcherOf} from './exoLaunchers';

/** Cannons, discs, nets and guns. Same bearings as the held weapons: `u` goes forward, `v` up, `w` sideways, in metres. */
const tone = {...metals, bronze: 0x7c5436, copper: 0x966040};
const TAU = Math.PI * 2, {cos, sin, PI} = Math;
const box = (s: Smith, color: number, u: number, v: number, w: number, du: number, dv: number, dw: number, lit = false) => s.box(color, w, v, -u, dw, dv, du, lit);
const sides = [-1, 1] as const;
type Row = readonly [u: number, v: number, half: number, high: number];
/** Body cast in one piece: sections from rear to front, from round (2) to almost square (6). */
function hull(s: Smith, color: number, rows: readonly Row[], square = 2.6, n = 24, w = 0) {
  const at: number[] = [], index: number[] = [], ends: number[] = [], line = [...rows].sort((a, b) => a[0] - b[0]), sides = Math.max(n, 24);
  const spot = ([u, v, half, high]: Row, i: number) => { const a = (i + .5) / sides * TAU, c = cos(a), d = sin(a), k = 2 / square; return [w + Math.sign(c) * Math.abs(c) ** k * half, v + Math.sign(d) * Math.abs(d) ** k * high, -u]; };
  line.forEach((row, r) => { for (let i = 0; i < sides; i++) { at.push(...spot(row, i)); if (r) { const p = (r - 1) * sides + i, q = (r - 1) * sides + (i + 1) % sides; index.push(p, q + sides, q, p, p + sides, q + sides); } } });
  const skin = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)); skin.setIndex(index); skin.computeVertexNormals(); s.add(skin, color, 0, 0, 0);
  for (const [row, way] of [[line[0], 0], [line[line.length - 1], 1]] as const) for (let i = 1; i < sides - 1; i++) ends.push(...spot(row, 0), ...spot(row, way ? i + 1 : i), ...spot(row, way ? i : i + 1));
  const caps = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(ends, 3)); caps.computeVertexNormals(); s.add(caps, color, 0, 0, 0);
}
/** Overlapping scales, each lifted a little over the next one. */
function scales(s: Smith, color: number, u0: number, u1: number, n: number, half: number, v: number, high = .02, edge = tone.copper) {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, long = Math.abs(u1 - u0) / n * 1.25, u = T.MathUtils.lerp(u0, u1, t), k = 1 - .18 * Math.abs(t - .45);
    s.add(new T.SphereGeometry(1, 14, 7, 0, TAU, 0, PI / 2).scale(half * k, high * 1.05, long).rotateX(-.3), i % 2 ? edge : color, 0, v, -u);
  }
}
/** Dark mouth inside a bright rim. */
function mouth(s: Smith, u: number, v: number, half: number, high: number, rim: number, square = 6, w = 0) {
  hull(s, rim, [[u - .02, v, half, high], [u, v, half * 1.05, high * 1.05]], square, 16, w); hull(s, tone.black, [[u - .004, v, half * .8, high * .74], [u + .0015, v, half * .8, high * .74]], square, 16, w);
}
/** Round hinge, both faces, with its toothed rim. */
function hub(s: Smith, u: number, v: number, r: number, half: number, color: number, teeth = 0, face = tone.dark) {
  s.disc(u, v, r, half, color, 26); s.disc(u, v, r * .74, half + .004, face, 24); s.disc(u, v, r * .3, half + .008, color, 14);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; for (const w of sides) box(s, color, u + cos(a) * r * .52, v + sin(a) * r * .52, w * (half + .004), r * .16, r * .16, .004); }
  for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU; s.add(new T.BoxGeometry(half * 1.7, r * .13, r * .13).rotateX(a), color, 0, v + sin(a) * r, -(u + cos(a) * r)); }
}
const coil = (s: Smith, path: readonly UVW[], r: number, color: number, turns: number) => {
  s.horn(path, [r, r], color, 9, 1, false, 8);
  const curve = new T.CatmullRomCurve3(path.map(([u, v, w]) => new T.Vector3(w, v, -u)), false, 'catmullrom', .5), up = new T.Vector3(0, 0, 1), turn = new T.Quaternion();
  for (let i = 0; i < turns; i++) { const t = (i + .5) / turns, p = curve.getPointAt(t); s.add(new T.TorusGeometry(r, r * .28, 5, 12).applyQuaternion(turn.setFromUnitVectors(up, curve.getTangentAt(t))), color, p.x, p.y, p.z); }
};
const three = (s: Smith, u: number, v: number, w: number, r: number) => { for (let i = 0; i < 3; i++) { const a = PI / 2 + i / 3 * TAU; s.add(new T.BoxGeometry(.004, r * .24, r * .8).rotateX(-a + PI / 2), tone.red, w, v + sin(a) * r * .55, -(u + cos(a) * r * .55), true); } };

/* --- On the shoulder: the gun turns around its hinge, at the origin -------------------------------- */
type Gun = {gun: (s: Smith) => void; arm?: (s: Smith) => void; high?: number};
/** Two bars and three knuckles, from the plate on the shoulder up to the hinge. */
const jointed = (bar: number, plate: number, high = .2) => (s: Smith) => {
  hull(s, plate, [[-.09, .01, .05, .014], [0, .014, .062, .022], [.08, .006, .046, .012]], 3); scales(s, plate, -.06, .05, 4, .05, .022, .016);
  s.tube([-.03, .02, 0], [-.075, high * .5, 0], .017, .014, bar); s.tube([-.075, high * .5, 0], [0, high, 0], .015, .013, bar);
  for (const [u, v, r] of [[-.03, .03, .022], [-.075, high * .5, .021], [0, high, .02]]) s.disc(u, v, r, .024, tone.dark, 16);
};
const lowArm = (s: Smith) => { hull(s, tone.dark, [[-.1, .008, .05, .012], [.09, .008, .05, .012]], 4); s.tube([-.02, .01, 0], [0, .15, 0], .016, .014, tone.copper, 10); for (const v of [.02, .15]) s.disc(v > .1 ? 0 : -.02, v, .021, .024, tone.dark, 16); };

const jungle: Gun = {high: .15, arm(s) { scales(s, tone.bronze, -.09, .09, 5, .056, .004, .026); s.tube([-.03, .02, 0], [0, .15, 0], .014, .013, tone.dark); s.disc(0, .15, .02, .026, tone.dark, 14); }, gun(s) {
  hull(s, tone.bronze, [[-.13, .02, .03, .03], [-.1, .022, .046, .042], [.09, .02, .046, .036], [.13, .014, .036, .026]], 3.4);
  hull(s, tone.dark, [[.1, .008, .034, .02], [.24, .004, .034, .017]], 7); mouth(s, .245, .004, .035, .018, tone.steel, 7);
  scales(s, tone.bronze, -.1, .085, 7, .047, .046, .028);
  for (const w of sides) { for (let i = 0; i < 3; i++) box(s, i === 1 ? tone.leather : tone.copper, -.005, .012 - i * .014, w * .046, .17 - i * .02, .009, .008); box(s, tone.dark, .16, .004, w * .035, .1, .006, .004); }
  hull(s, tone.dark, [[-.09, -.016, .03, .014], [.1, -.014, .028, .012]], 5);
}};
const leafPlate: UV[] = [[-.062, 0], [-.044, .02], [-.01, .029], [.026, .02], [.062, 0], [.026, -.02], [-.01, -.029], [-.044, -.02]];
const city: Gun = {high: .17, arm: jointed(tone.dark, tone.bronze, .17), gun(s) {
  hull(s, tone.dark, [[-.13, .018, .04, .024], [-.1, .02, .06, .034], [.07, .018, .062, .032], [.1, .014, .052, .026]], 5);
  // Leaves lie flat, tip forward, each over the next, on both slopes; a spine of paler ones covers the seam.
  const leaf = (u: number, v: number, w: number, k: number, roll: number, rise: number, color: number, edge: number) => {
    const one = new T.Group(), part = new Smith(); part.blade(scaled(leafPlate, k, 0, 0, k), {color, edge, thick: .008, bevel: .006}); part.horn([[-.05 * k, 0, .004], [0, 0, .0065], [.055 * k, 0, .003]], [.001, .0024, .0006], edge, 5);
    one.rotation.set(rise, 0, roll + PI / 2, 'ZXY'); one.position.set(w, v, -u); one.updateMatrix(); part.pour(s, one.matrix);
  };
  for (let i = 0; i < 4; i++) for (const w of sides) leaf(-.085 + i * .046, .05 - i * .003, w * .036, 1.12, w * -.42, .1, i % 2 ? tone.bronze : 0x6e4636, tone.copper);
  for (let i = 0; i < 3; i++) leaf(-.07 + i * .052, .068 - i * .004, 0, .82 - i * .05, 0, .12, tone.dark, tone.silver);
  for (const w of sides) { box(s, tone.black, -.01, .012, w * .0605, .15, .005, .005); for (let i = 0; i < 6; i++) box(s, tone.copper, -.075 + i * .028, -.004, w * .061, .012, .014, .005); }
  // Flat snout, a sill under it, the wide mouth in its pale frame, and the ring at its side.
  hull(s, tone.dark, [[.08, .006, .04, .021], [.215, .002, .044, .019]], 8); for (let i = 0; i < 3; i++) box(s, tone.black, .12 + i * .026, .025, 0, .012, .004, .062); box(s, tone.black, .15, .003, 0, .13, .006, .09);
  const lip = (r: number, u: number, color: number) => { const a: UV[] = [[-.05, -.022], [-.034, .02], [.034, .02], [.05, -.022]]; for (let i = 0; i < 4; i++) { const [w0, v0] = a[i], [w1, v1] = a[(i + 1) % 4]; s.tube([u, v0 + .002, w0], [u, v1 + .002, w1], r, r, color, 8); } }; lip(.0055, .22, tone.pale);
  hull(s, tone.black, [[.2, .001, .036, .017], [.219, .001, .038, .018]], 6);
  s.add(new T.TorusGeometry(.0165, .0045, 8, 24).rotateY(.25), tone.pale, .067, .014, -.212); s.add(new T.TorusGeometry(.0165, .003, 6, 20).rotateY(.25), tone.dark, .067, .014, -.2);
}};
/** The long gun of the temple: hub behind, ribbed belly, slanted fins, sloping snout. */
const templeGun = (o: {long?: number; body?: number; plate?: number; fins?: number; teeth?: number; slits?: boolean}) => (s: Smith) => {
  const {long = .36, body = tone.steel, plate = tone.dark, fins = 4, teeth = 0, slits = false} = o, end = long - .02;
  hull(s, body, [[-.05, .012, .034, .03], [0, .018, .044, .042], [.1, .02, .042, .034], [.2, .014, .032, .026]], 3);
  hull(s, plate, [[.12, .01, .03, .026], [end - .05, .008, .028, .024], [end, -.002, .025, .013]], 5); hull(s, tone.black, [[end - .012, .002, .016, .01], [end + .004, 0, .016, .008]], 5);
  for (let i = 0; i < fins; i++) s.blade([[.14 + i * .042, .026], [.165 + i * .042, .03], [.142 + i * .042, .058], [.118 + i * .042, .05]], {color: plate, thick: .044, bevel: .005});
  for (let i = 0; i < 11; i++) box(s, i % 2 ? body : plate, .08 + i * .021 * (long / .36), -.018, 0, .011, .012, .04);
  hub(s, -.05, .02, .056, .04, body, teeth); hull(s, plate, [[-.02, .05, .02, .008], [.1, .053, .026, .008]], 3);
  for (const w of sides) { hull(s, plate, [[.0, .012, .006, .022], [.12, .012, .008, .016]], 4, 12, w * .043); for (let i = 0; i < 3; i++) box(s, slits ? tone.red : tone.black, .03 + i * .024, .014, w * .0525, .012, .005, .002, slits); }
};
const storm: Gun = {high: .24, arm: jointed(tone.steel, tone.dark, .24), gun(s) {
  // A shell of long feathers over a cluster of barrels.
  hull(s, tone.dark, [[-.12, .03, .03, .024], [-.05, .034, .058, .05], [.08, .026, .05, .04], [.14, .016, .036, .026]], 2.4);
  for (let i = 0; i < 7; i++) { const w = (i - 3) * .017, k = 1 - Math.abs(i - 3) * .13; s.horn([[.13, .04 * k + .005, w], [0, .092 * k, w * 1.15], [-.12, .07 * k, w * 1.2], [-.185, .024, w * 1.1]], [.003, .013, .013, .002], i % 2 ? tone.steel : tone.bronze, 7, .8); }
  for (const [w, v, l] of [[0, .026, .27], [-.024, .004, .22], [.024, .004, .22], [0, -.012, .19]]) { s.tube([.1, v, w], [l, v, w], .015, .012, tone.steel, 12); s.tube([l - .008, v, w], [l + .002, v, w], .009, .009, tone.black, 10); s.point(l - .02, 1, .05, .0045, tone.pale, 0, 0, v, w); }
  hub(s, -.01, .012, .026, .058, tone.bronze);
}};
const rail: Gun = {high: .24, arm: jointed(tone.dark, tone.steel, .24), gun(s) {
  templeGun({long: .4, fins: 3, teeth: 14})(s);
  for (const v of [.028, -.008]) { hull(s, tone.dark, [[.2, v, .02, .01], [.6, v * .9, .013, .007]], 5); s.point(.58, 1, .06, .01, tone.pale, 0, 0, v * .9); }
  for (let i = 0; i < 5; i++) { s.add(new T.TorusGeometry(.024, .005, 6, 18), tone.copper, 0, .01, -(.34 + i * .055)); } s.tube([.3, .01, 0], [.585, .01, 0], .004, .004, tone.ice, 8, true);
}};
/** Plates, inlays and slots shared by the jointed gun and the pistol drawn from it. `g` lifts the whole. */
function jointedGun(s: Smith, g: number, inlay: number, end = .37) {
  hull(s, tone.steel, [[-.02, g + .012, .03, .034], [.03, g + .016, .039, .038], [.12, g + .014, .038, .032], [.19, g + .008, .03, .026]], 3.4);
  for (const w of sides) {
    // Sunken tray with its glyphs, on each flank.
    s.blade([[.03, g - .012], [.022, g + .008], [.034, g + .018], [.128, g + .016], [.142, g + .002], [.128, g - .014]], {color: tone.dark, edge: tone.silver, thick: .006, bevel: .0035, w: w * .0385});
    for (let i = 0; i < 5; i++) { box(s, tone.silver, .05 + i * .016, g + .002, w * .042, .003, .013 - (i % 2) * .004, .003); if (i % 2) box(s, tone.silver, .056 + i * .016, g - .003, w * .042, .008, .003, .003); }
    // The body closes on the barrel in a chevron.
    s.tube([.165, g + .03, w * .022], [.2, g + .004, w * .031], .0045, .0045, tone.dark, 7); s.tube([.165, g - .018, w * .022], [.2, g + .004, w * .031], .0045, .0045, tone.dark, 7);
  }
  s.horn([[-.0, g + .044, 0], [.05, g + .056, 0], [.12, g + .046, 0], [.17, g + .03, 0]], [.01, .017, .017, .006], inlay, 10, 1.5);
  hull(s, tone.dark, [[.17, g + .004, .025, .024], [end - .05, g, .025, .021], [end - .01, g - .006, .019, .014], [end, g - .008, .013, .009]], 4.4); hull(s, tone.black, [[end - .01, g - .007, .009, .006], [end + .003, g - .008, .009, .006]], 4);
  // Cage over the muzzle, cut by three slanted slots.
  hull(s, inlay, [[.225, g + .004, .0285, .026], [.3, g + .002, .0285, .0245], [.33, g - .001, .025, .02]], 4.6);
  for (let i = 0; i < 3; i++) for (const w of sides) s.add(new T.BoxGeometry(.006, .034, .008).rotateX(-.55), tone.black, w * .0275, g + .006, -(.25 + i * .026)); for (let i = 0; i < 3; i++) s.add(new T.BoxGeometry(.046, .006, .008), tone.black, 0, g + .0265 - i * .001, -(.243 + i * .026));
  for (let i = 0; i < 8; i++) box(s, tone.steel, .06 + i * .032, g - .024 + .0007 * i, 0, .018, .011, .03);
}
const twin: Gun = {high: .2, arm(s) {
  // Broad shin with a red-brown inlay, thorn at its back, and a tilted shoe that hugs the shoulder.
  s.blade([[-.1, .092], [-.066, .118], [.012, .208], [.026, .186], [-.026, .098], [-.05, .07]], {color: tone.steel, thick: .036, bevel: .009}); for (const w of sides) s.blade([[-.072, .096], [-.056, .11], [-.012, .158], [-.006, .146], [-.044, .092]], {color: 0x6e4636, edge: tone.bronze, thick: .005, bevel: .003, w: w * .0185});
  s.tube([-.03, .026, 0], [-.07, .096, 0], .024, .021, tone.dark, 14); for (let i = 0; i < 4; i++) s.add(new T.TorusGeometry(.0235 - i * .0008, .0036, 6, 18).rotateX(-1.05), tone.steel, 0, .036 + i * .014, .036 + i * .008);
  s.horn([[-.075, .12, 0], [-.105, .155, 0], [-.1, .205, 0]], [.012, .01, .001], tone.dark, 8, .7); s.disc(-.074, .098, .025, .027, tone.steel, 22); s.disc(-.074, .098, .013, .03, tone.dark, 16);
  hull(s, tone.dark, [[-.12, .024, .03, .008], [-.09, .02, .056, .017], [.02, .008, .064, .02], [.085, -.004, .05, .012], [.108, -.012, .03, .006]], 3); for (let i = 0; i < 4; i++) s.add(new T.BoxGeometry(.112 - i * .008, .004, .005), tone.steel, 0, .037 - i * .006, .062 - i * .04); for (const w of sides) s.horn([[-.1, .03, w * .052], [0, .024, w * .064], [.09, .002, w * .046]], [.003, .0065, .002], tone.steel, 7);
}, gun(s) {
  jointedGun(s, 0, 0x6e4636, .36); hub(s, -.045, .012, .057, .036, tone.steel, 22, tone.dark); s.blade([[-.01, .05], [.012, .1], [.036, .055]], {color: tone.dark, thick: .014, bevel: .005});
}};
const round: Gun = {high: .17, arm: lowArm, gun(s) {
  hull(s, tone.dark, [[-.16, .03, .03, .034], [-.12, .034, .056, .056], [0, .026, .052, .05], [.12, .016, .05, .05], [.23, .008, .062, .064]], 2.2, 20);
  s.add(new T.TorusGeometry(.061, .008, 8, 28), tone.steel, 0, .008, -.23); s.rod(.2, .232, .001, tone.black); hull(s, tone.black, [[.226, .008, .052, .054], [.232, .008, .052, .054]], 2, 24);
  hull(s, tone.steel, [[-.1, .076, .024, .014], [.03, .076, .03, .016], [.15, .066, .02, .006]], 4); s.disc(-.03, .1, .014, .018, tone.dark, 14); for (let i = 0; i < 4; i++) box(s, tone.black, -.07 + i * .03, .094, 0, .008, .006, .03);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + .3; s.tube([.06, .02 + sin(a) * .05, cos(a) * .05], [.21, .008 + sin(a) * .062, cos(a) * .061], .005, .004, tone.steel, 6); }
  coil(s, [[-.14, .06, .03], [-.24, .08, .08], [-.26, .0, .11], [-.17, -.05, .09], [-.06, -.02, .05]], .009, tone.black, 26);
}};
const spinning: Gun = {high: .17, arm: lowArm, gun(s) {
  hull(s, tone.dark, [[-.17, .03, .034, .034], [-.12, .03, .062, .06], [.02, .024, .06, .058], [.07, .02, .05, .05]], 2.3, 20); hull(s, tone.steel, [[-.11, .085, .026, .014], [.04, .078, .03, .012]], 4);
  coil(s, [[-.14, .05, -.04], [-.22, .1, -.08], [-.24, .02, -.11], [-.14, -.05, -.08]], .009, tone.black, 20); coil(s, [[-.15, .02, .04], [-.24, .0, .09], [-.15, -.06, .09], [-.05, -.03, .055]], .007, tone.leather, 20); hub(s, -.04, .02, .03, .064, tone.steel);
}};
/** The crown that turns while it fires. */
const crown = (s: Smith) => { s.rod(-.02, .16, .014, tone.steel); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, v = sin(a) * .036, w = cos(a) * .036; s.tube([-.02, v, w], [.18, v, w], .0135, .0125, tone.dark, 12); s.tube([.176, v, w], [.1815, v, w], .0085, .0085, tone.black, 10); } for (const u of [.03, .12]) s.add(new T.TorusGeometry(.05, .006, 7, 26), tone.steel, 0, 0, -u); };
const helmetGun: Gun = {high: .05, arm(s) { hull(s, tone.dark, [[-.05, 0, .012, .02], [.05, 0, .012, .016]], 4); s.tube([0, 0, 0], [0, .05, 0], .011, .01, tone.steel); }, gun(s) {
  hull(s, tone.dark, [[-.08, .006, .012, .012], [-.05, .008, .021, .021], [.05, .006, .02, .018], [.1, .002, .014, .013]], 3); s.tube([.08, .002, 0], [.17, .002, 0], .011, .009, tone.steel); s.tube([.166, .002, 0], [.172, .002, 0], .006, .006, tone.black);
  for (let i = 0; i < 4; i++) s.ring(.1 + i * .015, .011, .0024, tone.dark, .002); for (const w of sides) box(s, tone.red, .02, .008, w * .02, .03, .004, .003, true); s.blade([[-.07, .02], [-.02, .042], [.05, .022]], {color: tone.steel, thick: .008});
}};
const arena: Gun = {high: .19, arm: jointed(tone.bronze, tone.bronze, .19), gun(s) {
  hull(s, tone.bronze, [[-.11, .014, .03, .026], [-.06, .018, .05, .044], [.05, .016, .045, .038], [.1, .01, .034, .028]], 2.8); scales(s, tone.bronze, -.08, .06, 5, .048, .046, .02);
  s.rod(.08, .17, .02, tone.dark, .017); s.tube([.165, 0, 0], [.172, 0, 0], .011, .011, tone.black);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, c = cos(a), d = sin(a); s.horn([[.07, d * .03, c * .03], [.15, d * .052, c * .052], [.24, d * .022, c * .022]], [.012, .01, .001], tone.pale, 7); }
}};
const forest: Gun = {high: .22, arm: jointed(tone.dark, tone.dark, .22), gun(s) { templeGun({long: .33, body: tone.dark, plate: tone.black, fins: 3})(s); for (const w of sides) three(s, -.05, .02, w * .0495, .05); }};
const omni: Gun = {high: .19, arm: jointed(tone.steel, tone.bronze, .19), gun(s) {
  hull(s, tone.steel, [[-.12, .02, .034, .034], [-.07, .02, .058, .056], [.05, .02, .056, .054], [.1, .02, .044, .042]], 2.2, 18); scales(s, tone.bronze, -.08, .04, 4, .05, .058, .02);
  for (let i = 0; i < 3; i++) { const a = PI / 2 + i / 3 * TAU, v = .02 + sin(a) * .03, w = cos(a) * .03; s.tube([.06, v, w], [.23, v, w], .02, .017, tone.dark, 14); s.ring(.225, .017, .004, tone.pale, v); s.tube([.224, v, w], [.232, v, w], .011, .011, tone.black, 12); }
  s.rod(.06, .19, .012, tone.bronze); for (const w of sides) for (let i = 0; i < 3; i++) box(s, [tone.ice, tone.orange, 0x9a6bff][i], -.05 + i * .032, .02, w * .0585, .02, .012, .003, true);
}};
const blazerGun: Gun = {high: .16, arm: jointed(tone.dark, 0x4a5236, .16), gun(s) {
  hull(s, 0x4a5236, [[-.14, .02, .04, .034], [-.1, .022, .054, .048], [.06, .022, .054, .046], [.1, .016, .046, .036]], 6); hull(s, tone.dark, [[.09, .014, .04, .03], [.17, .012, .034, .024]], 7);
  for (const w of sides) { mouth(s, .19, .012, .015, .02, tone.gold, 5, w * .018); for (let i = 0; i < 5; i++) box(s, tone.black, -.08 + i * .028, .022, w * .054, .009, .05, .004); } for (let i = 0; i < 4; i++) s.blade([[-.1 + i * .045, .06], [-.075 + i * .045, .09], [-.06 + i * .045, .06]], {color: tone.dark, thick: .06});
}};
const guns: Record<string, Gun> = {
  'jungle-caster': jungle, 'city-caster': city, 'temple-caster': {high: .24, arm: jointed(tone.steel, tone.dark, .24), gun: templeGun({long: .4})}, 'storm-caster': storm, 'rail-caster': rail, 'twin-caster': twin,
  'round-caster': round, 'spinning-caster': spinning, 'helmet-caster': helmetGun, 'arena-caster': arena, 'forest-caster': forest, 'omni-burst': omni, 'omni-fire': omni, 'omni-dark': omni, blazer: blazerGun, 'twin-blazer': blazerGun,
};

/* --- In the hand: the grip is at the origin --------------------------------------------------------- */
const grip = (s: Smith, color: number, n = 6, long = .12, lean = .035) => { s.horn([[.01, .02, 0], [-.004, -long * .45, 0], [-lean, -long, 0]], [.019, .017, .02], color, 9, .8); for (let i = 0; i < n; i++) { const t = (i + .5) / n; s.add(new T.TorusGeometry(.0175, .004, 5, 14).scale(.8, 1.05, 1).rotateX(PI / 2 - .25), tone.black, 0, -t * long + .01, lean * t * t); } };
function burner(s: Smith) {
  grip(s, 0x2f4a2c, 8, .13); s.horn([[.09, .01, 0], [.075, -.03, 0], [.03, -.045, 0]], [.005, .005, .005], tone.steel, 6);
  hull(s, tone.steel, [[-.14, .03, .02, .03], [-.09, .035, .03, .038], [.12, .038, .029, .032], [.17, .038, .022, .024]], 4); scales(s, tone.steel, -.1, .02, 4, .03, .066, .012, tone.silver);
  s.rod(.15, .42, .021, tone.silver, .02); for (const w of sides) for (let i = 0; i < 2; i++) box(s, tone.dark, .28, .03 + i * .018, w * .021, .22, .005, .006); s.tube([.15, .038, 0], [.42, .038, 0], .024, .022, tone.silver, 12);
  for (let i = 0; i < 9; i++) s.add(new T.BoxGeometry(.012, .012, .014).rotateX(.4), tone.steel, 0, .064, -(.17 + i * .025)); hull(s, tone.steel, [[.41, .038, .024, .024], [.45, .038, .036, .036], [.47, .038, .04, .04]], 2, 6); hull(s, tone.black, [[.465, .038, .026, .026], [.472, .038, .026, .026]], 2, 6);
  coil(s, [[.42, .0, 0], [.38, -.09, .01], [.2, -.13, .02], [.0, -.2, .02], [-.16, -.12, .01], [-.15, .02, 0]], .011, tone.leather, 46);
}
function scrapGun(s: Smith) {
  hull(s, 0x5a5048, [[-.38, -.05, .017, .045], [-.34, -.045, .02, .044], [-.2, -.002, .018, .022], [-.12, .012, .02, .026]], 4); s.wrap([-.31, -.036, 0], [-.19, .0, 0], .031, 0xa8662c, 9, .025);
  hull(s, 0x5a5048, [[-.14, .02, .024, .034], [.1, .024, .026, .036], [.13, .024, .02, .028]], 6); for (let i = 0; i < 5; i++) box(s, tone.dark, -.09 + i * .03, .028, 0, .008, .05, .054); s.horn([[-.03, 0, 0], [-.055, -.05, 0], [-.085, -.075, 0]], [.017, .015, .017], 0x5a5048, 8, .8);
  s.tube([.12, .02, 0], [.44, .02, 0], .017, .016, 0x8a5a48, 14); for (let i = 0; i < 9; i++) for (const w of sides) box(s, tone.black, .17 + i * .03, .02, w * .016, .012, .012, .004); s.tube([.436, .02, 0], [.443, .02, 0], .011, .011, tone.black);
  for (const [v, u0, u1] of [[.068, .08, .4], [-.026, .15, .43]]) { s.tube([u0, v, 0], [u1, v, 0], .027, .027, tone.black, 18); s.tube([u0 + .06, v, 0], [u1 - .11, v, 0], .0285, .0285, 0xd8d4c6, 18); for (let i = 0; i < 5; i++) s.add(new T.BoxGeometry(.003, .012, .03).rotateX(.7), tone.black, .0285, v, -(u0 + .08 + i * .022)); s.tube([u1, v, 0], [u1 + .03, v, 0], .015, .011, tone.dark); for (const u of [u0, u1]) s.ring(u, .027, .004, tone.steel, v); }
  for (const w of sides) coil(s, [[.0, .02, w * .024], [.06, -.03, w * .045], [.13, -.05, w * .04], [.18, -.026, w * .026]], .0075, tone.black, 18); coil(s, [[.02, .06, .01], [-.03, .09, .02], [.05, .1, .015], [.1, .07, 0]], .007, tone.black, 14);
  s.horn([[-.3, -.08, 0], [-.18, -.15, .015], [.02, -.12, .02], [.12, -.04, .01]], [.006, .007, .006], tone.leather, 6, 1.6); for (const u of [.14, .3]) box(s, tone.dark, u, .02, 0, .02, .1, .022);
}
function twinPistol(s: Smith) {
  // The articulated arm of a shoulder gun, turned into a grip that ends in a curved shoe.
  s.blade([[-.028, .034], [.026, .03], [.012, -.01], [-.024, -.09], [-.034, -.15], [-.09, -.15], [-.078, -.1], [-.05, -.03]], {color: tone.steel, thick: .034, bevel: .009});
  for (const w of sides) { s.blade([[-.03, -.012], [-.008, -.016], [-.044, -.096], [-.05, -.135], [-.074, -.135], [-.064, -.09]], {color: tone.dark, edge: tone.silver, thick: .005, bevel: .003, w: w * .0175}); s.horn([[-.02, -.004, w * .018], [-.034, -.05, w * .0195], [-.066, -.11, w * .018]], [.001, .003, .001], tone.silver, 6); }
  hull(s, tone.steel, [[-.13, -.142, .02, .008], [-.1, -.152, .032, .014], [-.03, -.176, .034, .013], [.0, -.19, .02, .006]], 3); for (let i = 0; i < 3; i++) s.add(new T.BoxGeometry(.066, .003, .004).rotateX(.35), tone.dark, 0, -.142 - i * .0105, .092 - i * .03);
  jointedGun(s, .055, tone.steel, .385); hub(s, -.002, .062, .045, .034, tone.steel, 20);
}
function discPistol(s: Smith) {
  s.blade([[.03, .02], [-.03, .024], [-.055, -.05], [-.07, -.12], [-.1, -.165], [-.045, -.15], [-.012, -.08]], {color: tone.dark, thick: .034, bevel: .011}); s.blade([[-.02, .0], [-.05, -.03], [-.08, -.1], [-.045, -.06]], {color: tone.steel, thick: .04, bevel: .008});
  hull(s, tone.dark, [[-.09, .06, .02, .03], [-.05, .062, .034, .04], [.1, .062, .036, .042], [.2, .056, .032, .04], [.24, .05, .024, .03]], 4); hull(s, tone.steel, [[-.06, .1, .018, .008], [.1, .104, .024, .01], [.2, .094, .018, .006]], 4);
  hub(s, -.05, .06, .045, .036, tone.steel, 0); s.disc(.1, .04, .066, .038, tone.steel, 32); s.disc(.1, .04, .056, .042, tone.black, 30); for (const w of sides) three(s, .1, .04, w * .0435, .044);
  s.blade([[.14, .04], [.2, .03], [.26, .0], [.24, .05], [.2, .085], [.15, .09]], {color: tone.dark, thick: .056, bevel: .014}); mouth(s, .255, .05, .013, .017, tone.steel, 4); s.horn([[.08, -.025, 0], [.05, -.045, 0], [.01, -.02, 0]], [.006, .005, .006], tone.dark, 7);
}
const clawPoint: UV[] = [[0, .012], [.03, .028], [.05, .012], [.16, .014], [.23, -.004], [.14, -.012], [0, -.012]];
function clawPistol(s: Smith) {
  s.horn([[-.03, .05, 0], [-.13, .06, 0], [-.17, .0, 0], [-.15, -.09, 0], [-.05, -.1, 0], [-.01, -.03, 0]], [.014, .013, .013, .013, .012, .012], tone.steel, 8, .7); for (let i = 0; i < 4; i++) s.tube([-.13, .035 - i * .026, 0], [-.05, .022 - i * .024, 0], .006, .006, tone.dark, 7);
  hull(s, tone.dark, [[-.06, .03, .024, .046], [.08, .034, .028, .05], [.12, .034, .02, .04]], 5); s.blade([[-.03, .07], [.02, .105], [.12, .096], [.14, .06], [.08, .05], [.02, .05]], {color: tone.bronze, thick: .066, bevel: .012}); s.blade([[-.02, -.03], [.05, -.042], [.13, -.01], [.09, .01], [.01, .004]], {color: tone.bronze, thick: .062, bevel: .012});
  hub(s, .04, .028, .034, .034, tone.bronze, 0, tone.redwood); for (const [v, k, w] of [[.064, .95, 0], [.03, 1.12, 0], [-.004, .9, 0]]) s.blade(scaled(clawPoint, k, .11, v), {color: tone.steel, thick: .018, bevel: .008, w});
  s.tube([.0, .1, 0], [.1, .132, 0], .011, .011, tone.steel); s.tube([.095, .13, 0], [.12, .138, 0], .015, .013, tone.gold); s.tube([.02, -.04, 0], [.03, -.085, 0], .009, .011, tone.gold);
}
function oldPistol(s: Smith) {
  grip(s, tone.dark, 6, .13); hull(s, tone.dark, [[-.09, .04, .03, .034], [-.05, .046, .042, .044], [.08, .044, .036, .036], [.19, .036, .024, .024]], 2.4); for (let i = 0; i < 9; i++) s.add(new T.TorusGeometry(.037 - i * .0014, .005, 6, 20), i % 2 ? tone.black : tone.steel, 0, .044 - i * .0008, -(.0 + i * .021));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; s.add(new T.BoxGeometry(.004, .03, .004).rotateZ(a), tone.steel, -sin(a) * .023, .042 + cos(a) * .023, .092); } s.add(new T.CylinderGeometry(.038, .038, .01, 22).rotateX(PI / 2), tone.black, 0, .042, .086);
  for (const w of sides) s.horn([[.04, .05, w * .036], [.07, .058, w * .075], [.12, .05, w * .09]], [.01, .008, .001], tone.bone, 7); s.tube([.17, .034, 0], [.25, .032, 0], .015, .012, tone.steel); s.tube([.247, .032, 0], [.253, .032, 0], .007, .007, tone.green, 10, true);
}

/* --- On the left forearm: the wrist is at the origin, the elbow behind ------------------------------- */
const cuff = (s: Smith, color: number, trim: number, rows = 5) => { hull(s, color, [[-.27, .0, .078, .07], [-.24, .004, .084, .078], [-.04, .004, .066, .064], [-.02, .003, .06, .058]], 2.4, 20); for (let i = 0; i < rows; i++) s.add(new T.TorusGeometry(1, .06, 6, 26).scale(.0835 - i * .0042, .0775 - i * .0033, .1), trim, 0, .004, .235 - i * .048); };
function flechette(s: Smith) { cuff(s, tone.bronze, tone.leather); scales(s, tone.bronze, -.23, -.06, 5, .05, .066, .02); hull(s, tone.dark, [[-.16, .1, .018, .014], [-.02, .098, .016, .013], [.03, .094, .01, .009]], 4); s.tube([.02, .094, 0], [.075, .092, 0], .008, .006, tone.steel); s.tube([.073, .092, 0], [.077, .092, 0], .004, .004, tone.green, 8, true); for (const w of sides) box(s, tone.red, -.1, .102, w * .018, .05, .005, .003, true); }
function wristCannon(s: Smith) { cuff(s, tone.dark, tone.black, 6); hull(s, tone.dark, [[-.24, .09, .034, .022], [-.18, .1, .046, .036], [-.02, .098, .042, .034], [.06, .092, .036, .03]], 5); mouth(s, .075, .092, .039, .033, tone.steel, 5); for (let i = 0; i < 5; i++) box(s, tone.steel, -.17 + i * .032, .137, 0, .014, .008, .05); coil(s, [[-.22, .1, .03], [-.27, .07, .07], [-.2, .0, .09], [-.12, .02, .07]], .008, tone.black, 20); }
function wristLauncher(s: Smith) { cuff(s, tone.steel, tone.dark); hull(s, tone.steel, [[-.22, .086, .044, .012], [-.02, .084, .046, .018]], 4); for (const w of sides) { s.tube([-.2, .1, w * .024], [.06, .096, w * .024], .02, .018, tone.dark, 14); s.tube([.056, .096, w * .024], [.063, .096, w * .024], .012, .012, tone.black, 12); for (let i = 0; i < 4; i++) { const u = -.15 + i * .05; s.add(new T.TorusGeometry(.02, .004, 6, 16), tone.silver, w * .024, .099, -u); } } for (const w of sides) s.point(.05, 1, .05, .008, tone.pale, 0, 0, .096, w * .024); hub(s, -.12, .09, .022, .05, tone.silver, 0); }

/* --- Discs: drawn upright in the plane of the hand, the axle across ---------------------------------- */
const ringOf = (r: number, n = 48, bite = 0, teeth = 0, from = 0): UV[] => Array.from({length: n}, (_, i) => { const a = from + i / n * TAU, k = teeth ? r + bite * (((i / n * teeth) % 1) < .5 ? 1 : 0) : r; return [cos(a) * k, sin(a) * k]; });
const hole = (u: number, v: number, r: number, n = 18, stretch = 1): UV[] => Array.from({length: n}, (_, i) => { const a = i / n * TAU; return [u + cos(a) * r * stretch, v + sin(a) * r]; });
/** Holes of the four fingers, joined: one wavy slot. */
const knuckles = (u: number, r: number): UV[] => {
  const right: UV[] = [], left: UV[] = [], step = r * 1.35;
  for (let i = 0; i <= 30; i++) { const v = (i / 30 * 2 - 1) * (step + r * .99), near = Math.round(Math.max(-1, Math.min(1, v / step))) * step, half = Math.sqrt(Math.max(0, r * r - (v - near) ** 2)), bow = -.35 * v * v / step; right.push([u + bow + half, v]); left.unshift([u + bow - half, v]); }
  return [...right, ...left.slice(1, -1)];
};
const lamps = (s: Smith, r: number, half: number, list: readonly number[], color = 0xd8f0ff) => { for (const a of list) for (const w of sides) s.add(new T.SphereGeometry(.0046, 8, 6), color, w * half, sin(a) * r, -cos(a) * r, true); };
/** Rim bitten at the top and at the bottom: the two gaps where a hand takes hold, each closed by two claws. */
const bitten = (r: number, far: number, bite: number): UV[] => {
  const v = (r * r + far * far - bite * bite) / (2 * far), a0 = Math.asin(v / r), b0 = Math.atan2(v - far, Math.sqrt(r * r - v * v)), out: UV[] = [];
  for (const k of sides) {
    const from = k < 0 ? -a0 : PI - a0, to = k < 0 ? a0 : PI + a0, mid = k < 0 ? 1 : -1;
    for (let i = 0; i <= 26; i++) { const a = from + (to - from) * i / 26; out.push([cos(a) * r, sin(a) * r]); }
    for (let i = 1; i < 14; i++) { const a = b0 - (PI + 2 * b0) * i / 14; out.push([mid * cos(a) * bite, mid * (far + sin(a) * bite)]); }
  }
  return out;
};
const peanut = (u: number, v: number, r: number): UV[] => { const right: UV[] = [], left: UV[] = []; for (let i = 0; i <= 22; i++) { const t = i / 11 - 1, y = t * r * 2.05, near = Math.sign(t || 1) * r * 1.05, half = Math.max(r * (Math.abs(t) < .5 ? .52 : 0), Math.sqrt(Math.max(0, r * r - (y - near) ** 2))); right.push([u + half, v + y]); left.unshift([u - half, v + y]); } return [...right, ...left.slice(1, -1)]; };
const pewter = 0x5f5040;
function hunterDisc(s: Smith) {
  const pits: UV[][] = [hole(.07, .078, .016), peanut(.092, .012, .019), hole(.074, -.062, .02, 18, .82), hole(-.078, .05, .02, 18, 1.1)];
  s.blade(bitten(.15, .121, .034), {color: pewter, edge: 0x7a674f, thick: .026, bevel: .015, holes: pits});
  for (const w of sides) {
    // Dark core of circuits between two bars, its lamps, and two sunken trays beside it.
    box(s, tone.black, 0, 0, w * .013, .046, .142, .008); for (let i = 0; i < 9; i++) for (const u of [-.014, 0, .014]) box(s, i % 3 ? tone.dark : tone.wrap, u, -.056 + i * .014, w * .0172, .011, .0095, .003);
    for (const v of sides) s.tube([-.026, v * .076, w * .012], [.026, v * .076, w * .012], .0045, .0045, tone.copper, 9);
    [tone.red, tone.red, tone.green, tone.red].forEach((c, i) => box(s, c, .002, .046 - i * .011, w * .0195, .005, .005, .003, true));
    for (const u of [-.044, .04]) { const wide = u < 0 ? .026 : .018; box(s, tone.black, u, -.004, w * .0125, wide, .078, .003); for (const v of [-.043, .035]) box(s, tone.bronze, u, v, w * .0135, wide + .006, .004, .005); for (const e of sides) box(s, tone.bronze, u + e * wide * .55, -.004, w * .0135, .004, .08, .005); box(s, pewter, u + .003, .012, w * .0145, wide * .4, .03, .004); s.disc(u, -.03, .005, .0165, tone.copper, 10); }
    // Swell of the grip on the left.
    s.horn([[-.03, .072, w * .011], [-.058, .04, w * .0115], [-.066, -.02, w * .0115], [-.05, -.062, w * .011], [-.03, -.074, w * .011]], [.002, .0042, .0046, .0036, .002], pewter, 7);
    for (const p of pits) s.add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(([u, v]) => new T.Vector3(w * .0122, v, -u)), true), 40, .0021, 5, true), 0x7a674f, 0, 0, 0);
  }
  lamps(s, .139, .0088, [.25, .62, .8, 2.36, 2.55, 3.05, 3.75, 3.95, 5.5, 5.72]);
}
function steelDisc(s: Smith) {
  const pits: UV[][] = [hole(.0, .105, .027, 24), hole(0, -.105, .027, 24), hole(-.054, .074, .018), hole(.054, .078, .018), peanut(-.088, .006, .0185), hole(-.054, -.07, .017)];
  s.blade(ringOf(.145, 64), {color: 0x6d6a6c, edge: tone.pale, thick: .024, bevel: .012, holes: pits});
  for (const w of sides) {
    // Two bright crescents frame the sunken plate.
    for (const k of sides) s.blade(Array.from({length: 26}, (_, i): UV => { const t = i < 13 ? i / 12 : (25 - i) / 12, a = (t - .5) * 2.35 + (k < 0 ? PI : 0), r = i < 13 ? .1445 : .1445 - .026 * sin(t * PI) - .001; return [cos(a) * r, sin(a) * r]; }), {color: tone.steel, edge: tone.pale, thick: .007, bevel: .0045, w: w * .0125});
    for (const p of pits) s.add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(([u, v]) => new T.Vector3(w * .0118, v, -u)), true), 36, .0022, 5, true), tone.steel, 0, 0, 0);
    for (let i = 0; i < 9; i++) { const a = -.95 + i * .235, long = .05 - .006 * Math.abs(i - 4), r = .052 + long / 2 + .004; for (const e of sides) s.add(new T.BoxGeometry(.004, .0022, long).rotateX(a), tone.dark, w * .0128, sin(a) * r + cos(a) * .0034 * e, -(cos(a) * r - sin(a) * .0034 * e)); s.add(new T.BoxGeometry(.003, .0028, long * .55).rotateX(a), tone.ice, w * .0126, sin(a) * (r + long * .18), -cos(a) * (r + long * .18), true); }
    // Rotor: riveted ring, inner ring, six spokes.
    s.add(new T.TorusGeometry(.044, .0055, 8, 40).rotateY(PI / 2), tone.steel, w * .0125, 0, 0); s.add(new T.TorusGeometry(.033, .0024, 6, 34).rotateY(PI / 2), tone.silver, w * .0145, 0, 0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; s.add(new T.SphereGeometry(.0022, 6, 5), tone.pale, w * .018, sin(a) * .044, -cos(a) * .044); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s.horn([[cos(a) * .006, sin(a) * .006, w * .0135], [cos(a + .35) * .018, sin(a + .35) * .018, w * .0145], [cos(a + .5) * .032, sin(a + .5) * .032, w * .013]], [.002, .003, .002], tone.silver, 6); } s.disc(0, 0, .0075, .017, tone.pale, 14);
  }
}
const hook: UV[] = [[-.012, -.014], [.016, -.01], [.034, .008], [.036, .03], [.02, .012], [-.004, .012]];
function sawDisc(s: Smith) {
  for (const k of sides) {
    const half: UV[] = Array.from({length: 23}, (_, i) => { const a = -PI / 2 + .1 + i / 22 * (PI - .2); return [k * (.012 + cos(a) * .125), sin(a) * .14]; }); half.push([k * .014, .1], [k * .034, .062], [k * .014, .03], [k * .014, -.03], [k * .034, -.062], [k * .014, -.1]);
    s.blade(half, {color: tone.dark, edge: tone.steel, thick: .024, bevel: .014, holes: k > 0 ? [hole(.062, .068, .014, 14, 1.5), hole(.092, .0, .021, 16, .8), hole(.06, -.07, .018)] : [hole(-.07, .062, .017, 14, 1.6)]});
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .42, c = cos(a), d = sin(a); s.blade(hook.map(([x, y]): UV => [k * (.02 + c * .128 + x * c - y * d), d * .143 + x * d + y * c]), {color: tone.steel, thick: .012, bevel: .005}); }
    for (const w of sides) { s.add(new T.TorusGeometry(.08, .003, 5, 20, 1.6).rotateZ(-.8).rotateY(k > 0 ? PI / 2 : -PI / 2), tone.gold, w * .0125, 0, 0); }
  }
  box(s, tone.black, 0, 0, 0, .03, .1, .016); for (const v of [-.03, .03]) s.tube([-.02, v, 0], [.02, v, 0], .005, .005, tone.silver);
}
function wheelDisc(s: Smith) {
  // Five leaning windows with round corners; the hub keeps four small slots.
  const gap = (from: number): UV[] => Array.from({length: 28}, (_, i) => { const t = i / 28 * TAU, c = Math.sign(cos(t)) * Math.abs(cos(t)) ** .7, d = Math.sign(sin(t)) * Math.abs(sin(t)) ** .7, r = .093 + .033 * c, a = from + .785 + d * (.37 + .1 * c) + .2 * c; return [cos(a) * r, sin(a) * r]; });
  const slot = (from: number): UV[] => Array.from({length: 14}, (_, i) => { const t = i / 14 * TAU, a = from + .28 * sin(t), r = .034 + .007 * cos(t); return [cos(a) * r, sin(a) * r]; });
  s.blade(ringOf(.162, 128, .008, 16), {color: tone.silver, edge: tone.pale, thick: .02, bevel: .005, holes: [...[0, 1, 2, 3, 4].map(i => gap(i * TAU / 5)), ...[0, 1, 2, 3].map(i => slot(i * PI / 2))]});
  for (const w of sides) { s.add(new T.TorusGeometry(.142, .005, 6, 48).rotateY(PI / 2), tone.steel, w * .011, 0, 0); s.disc(0, 0, .02, .014, tone.steel, 24); s.disc(0, 0, .006, .017, tone.dark, 12); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .1; s.add(new T.BoxGeometry(.004, .008, .026).rotateX(a), 0x6e4636, w * .0105, sin(a) * .157, -cos(a) * .157); } }
}
function spiralDisc(s: Smith) {
  s.add(new T.TorusGeometry(.115, .009, 8, 56).rotateY(PI / 2).scale(.8, 1, 1), tone.gold, 0, 0, 0); s.add(new T.TorusGeometry(.124, .003, 6, 56).rotateY(PI / 2), tone.pale, 0, 0, 0); hub(s, 0, 0, .022, .011, tone.gold, 8, tone.leather); s.tube([0, .02, 0], [0, .115, 0], .005, .005, tone.gold); s.tube([0, -.02, 0], [0, -.115, 0], .005, .005, tone.gold);
  for (const k of sides) s.horn([[k * .02, 0, 0], [k * .055, k * .03, 0], [k * .085, k * .012, 0], [k * .108, -k * .036, 0]], [.006, .007, .007, .005], tone.gold, 8, .8);
}
function nanoDisc(s: Smith) {
  s.blade(ringOf(.13), {color: 0x5a6a7c, edge: 0x8494a4, thick: .03, bevel: .034, holes: [knuckles(.07, .021), hole(-.03, .072, .017, 16, 1.3), hole(-.03, -.074, .02, 16, 1.2)]}); for (const w of sides) { hull(s, 0x465464, [[-.05, 0, .004, .03], [.028, 0, .004, .026]], 5, 12, w * .0145); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35; s.add(new T.BoxGeometry(.003, .003, .04).rotateX(a), tone.black, w * .0125, sin(a) * .1, -cos(a) * .1); } }
  s.add(new T.TorusGeometry(.131, .0022, 5, 40, 1.9).rotateZ(-.95).rotateY(PI / 2), tone.red, 0, 0, 0, true);
}
const fold: UV[] = [[0, .008], [.03, .013], [.052, .026], [.056, .017], [.095, .022], [.112, .033], [.118, .021], [.16, .012], [.205, -.012], [.245, -.05], [.272, -.098], [.226, -.06], [.18, -.034], [.14, -.022], [.128, -.033], [.118, -.018], [.07, -.012], [.056, -.022], [.044, -.01], [0, -.008]];
const turned = (pts: readonly UV[], a: number, r = 0): UV[] => pts.map(([u, v]) => { const x = u + r; return [x * cos(a) - v * sin(a), x * sin(a) + v * cos(a)]; });
function sixStar(s: Smith) {
  // Six stepped blades, all swept the same way, spring from an oval ring inlaid with amber.
  const oval = (r: number, a: number): UV => [cos(a) * r * 1.22, sin(a) * r];
  s.add(new T.TorusGeometry(.046, .009, 9, 40).rotateY(PI / 2).scale(1.3, 1, 1.22), 0x5c5a50, 0, 0, 0);
  for (const w of sides) { for (const a of [.55, 2.6]) s.horn([-.42, -.2, 0, .2, .42].map((d): UVW => { const [u, v] = oval(.046, a + d); return [u, v, w * .0095]; }), [.002, .0058, .007, .0058, .002], 0xb0702c, 8, .6); }
  // Finger ring held by a stem under the middle, and three thin stays.
  s.tube([0, .044, 0], [0, -.012, 0], .009, .006, tone.dark, 10); s.add(new T.TorusGeometry(.0165, .005, 8, 24).rotateY(PI / 2), tone.steel, 0, -.03, 0); s.disc(0, -.03, .0115, .006, tone.dark, 18);
  for (const a of [.1, PI - .1]) s.tube([cos(a) * .012, -.012, 0], [...oval(.042, a), 0], .004, .004, tone.steel, 7);
  for (let i = 0; i < 6; i++) {
    const a = PI * 1.16 - i * .73, [u, v] = oval(.05, a), out = Math.atan2(v, u);
    // Shut, the six lie over one another across the hub, like the leaves of an iris.
    const leaf = s.leaf([u, v, 0], -2.8, (i - 2.5) * .0042);
    leaf.blade(turned(fold, out, 0).map(([x, y]): UV => [x + u, y + v]), {color: 0x6f7470, edge: tone.silver, thick: .011, bevel: .006});
    // Hinge, rivet, and the groove that follows the blade.
    s.disc(u, v, .0115, .011, tone.dark, 14); s.disc(u, v, .005, .013, tone.silver, 10); const at = (x: number, y: number): UV => [u + x * cos(out) - y * sin(out), v + x * sin(out) + y * cos(out)]; leaf.disc(...at(.082, .003), .005, .0075, tone.dark, 10);
    for (const w of sides) leaf.horn([[...at(.1, .002), w * .0056], [...at(.15, -.006), w * .0058], [...at(.205, -.034), w * .0056]], [.001, .0018, .0006], tone.dark, 5);
  }
}
const crescentBlade: UV[] = [[.052, .02], [.088, .03], [.13, .036], [.18, .03], [.228, .01], [.272, -.032], [.3, -.082], [.25, -.044], [.232, -.045], [.226, -.031], [.19, -.018], [.172, -.021], [.168, -.009], [.13, -.002], [.112, -.006], [.106, .001], [.07, -.004]];
const crescentBase: UV[] = [[.038, .008], [.05, .032], [.08, .046], [.135, .047], [.152, .04], [.12, .031], [.14, .02], [.128, .006], [.1, -.006], [.066, -.02], [.05, -.03], [.05, -.012]];
function twinStar(s: Smith) {
  // A round clasp; a carved shoulder and a serrated crescent hinge out on each side, in an S.
  s.disc(0, 0, .036, .0085, tone.dark, 36); for (const w of sides) {
    for (const [r, k] of [[.032, .0034], [.021, .0022], [.011, .0024]]) s.add(new T.TorusGeometry(r, k, 7, 32).rotateY(PI / 2), tone.steel, w * .0085, 0, 0);
    s.disc(0, 0, .0055, .0115, tone.silver, 14);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; s.horn([-.5, -.2, .2, .5].map((d): UVW => [cos(a + d) * (.0265 - .003 * d), sin(a + d) * (.0265 - .003 * d), w * .0092]), [.001, .0024, .0022, .0008], tone.silver, 6); s.add(new T.SphereGeometry(.0022, 7, 5), tone.red, w * .0098, sin(a + 1.05) * .0162, -cos(a + 1.05) * .0162, true); }
  }
  for (const k of sides) {
    const p = (u: number, v: number): UV => [k * u, k * v];
    // The crescent turns back over the clasp.
    const leaf = s.leaf([...p(.056, .012), 0], -2.5, k * .011);
    leaf.blade(crescentBlade.map(([u, v]) => p(u, v)), {color: 0x62666a, edge: tone.silver, thick: .009, bevel: .006});
    s.blade(crescentBase.map(([u, v]) => p(u, v)), {color: 0x5f5040, edge: 0x7a674f, thick: .0145, bevel: .005});
    s.horn([[...p(.036, -.006), 0], [...p(.05, -.022), 0], [...p(.068, -.034), 0]], [.008, .0065, .0015], tone.dark, 8, .8); s.disc(...p(.056, .012), .0085, .0095, tone.steel, 18); s.disc(...p(.056, .012), .0035, .011, tone.dark, 10); leaf.disc(...p(.108, .02), .0055, .009, tone.steel, 14);
    for (const w of sides) {
      for (let i = 0; i < 4; i++) s.horn([[...p(.07 + i * .014, .034), w * .0076], [...p(.075 + i * .014, .022), w * .0082], [...p(.068 + i * .014, .01), w * .0076]], [.0006, .0014, .0006], 0x7a674f, 5);
      for (const [u, v] of [[.165, .012], [.2, .001], [.235, -.018]]) leaf.add(new T.SphereGeometry(.0024, 7, 5).scale(.6, 1, 1.5), tone.red, w * .0047, k * v, -k * u, true);
    }
  }
}
function bolasModel(s: Smith) { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .4, u = cos(a) * .2, v = sin(a) * .2; s.horn([[0, 0, 0], [u * .5, v * .5 - .02, 0], [u, v, 0]], [.004, .004], tone.leather, 6); s.add(new T.SphereGeometry(.034, 18, 12), 0xb0301c, 0, v, -u); s.add(new T.TorusGeometry(.034, .005, 6, 22).rotateY(PI / 2), tone.steel, 0, v, -u); for (const w of sides) s.add(new T.SphereGeometry(.009, 8, 6), 0xff7a58, w * .031, v, -u, true); } s.ring(0, .012, .004, tone.steel); }

/* --- Bow, nets and harpoons ------------------------------------------------------------------------- */
function bow(s: Smith) {
  s.wrap([0, -.075, 0], [0, .075, 0], .019, tone.black, 9); s.blade([[-.012, -.1], [.016, -.09], [.045, -.12], [.03, -.03], [.034, .03], [.05, .12], [.018, .09], [-.012, .1], [-.018, 0]], {color: tone.dark, thick: .024, bevel: .008});
  for (const k of sides) {
    const p: UV[] = [[.02, .13], [.012, .22], [-.005, .32], [-.05, .43], [-.12, .54], [-.2, .63]]; for (let i = 0; i < 5; i++) { const [a, b] = p[i], [c, d] = p[i + 1]; s.tube([a, k * b, 0], [c, k * d, 0], .014 - i * .0014, .012 - i * .0014, i % 2 ? tone.dark : tone.steel, 8); s.disc(a, k * b, .021 - i * .002, .017, tone.steel, 16); s.disc(a, k * b, .01, .02, tone.black, 12); }
    s.blade([[.02, k * .3], [.045, k * .36], [.075, k * .3], [.02, k * .44], [-.05, k * .5], [-.03, k * .4]], {color: tone.dark, edge: tone.steel, thick: .026, bevel: .01}); s.blade([[-.08, k * .5], [-.05, k * .52], [-.12, k * .6], [-.15, k * .57]], {color: tone.steel, thick: .022}); s.disc(-.2, k * .63, .017, .014, tone.steel, 16);
  }
}
/** Its two ends are the tips of the bow; the middle follows the hand that draws. */
function bowString() { const line = new T.Line(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, .63, .2, 0, 0, .2, 0, -.63, .2], 3)), new T.LineBasicMaterial({color: 0xcfd6d8})); line.name = 'string'; line.frustumCulled = false; return line; }
function arrow(s: Smith) { s.rod(-.42, .36, .0055, tone.black); s.blade([[.34, .008], [.36, .03], [.42, .022], [.5, 0], [.42, -.022], [.36, -.03], [.34, -.008]], {color: tone.steel, thick: .011}); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; s.beam(tone.dark, [cos(a) * .006, sin(a) * .006, .4], [cos(a) * .022, sin(a) * .022, .36], .004); s.beam(tone.dark, [cos(a) * .022, sin(a) * .022, .36], [cos(a) * .006, sin(a) * .006, .31], .004); } s.ring(-.4, .008, .004, tone.steel); }
function netLauncher(s: Smith) {
  // Round studded rear, a crown of cylinders, then a long mouth between four fins.
  const c = 0x9a6a44; s.add(new T.SphereGeometry(.075, 22, 14).scale(1, .95, .9), c, 0, .06, .075); hull(s, c, [[-.08, .06, .074, .07], [-.03, .06, .078, .074]], 2.1, 24); for (const a of [.5, 1.4, 2.4, 3.6, 4.7, 5.7]) s.add(new T.ConeGeometry(.008, .022, 9).rotateX(PI / 2).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(cos(a) * .75, sin(a) * .7, .55).normalize())), tone.pale, cos(a) * .06, .06 + sin(a) * .056, .115);
  hull(s, tone.dark, [[-.03, .06, .056, .054], [.07, .06, .054, .052]], 2, 20); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; s.tube([-.03, .06 + sin(a) * .063, cos(a) * .066], [.07, .06 + sin(a) * .06, cos(a) * .062], .0145, .0135, i % 2 ? tone.copper : c, 10); } for (const u of [-.03, .07]) s.add(new T.TorusGeometry(1, .1, 7, 30).scale(.074, .07, .07), tone.bronze, 0, .06, -u);
  hull(s, c, [[.07, .06, .066, .062], [.2, .06, .05, .042], [.31, .06, .042, .03]], 3.4, 20); mouth(s, .318, .06, .042, .03, tone.steel, 4); for (const w of sides) for (const v of [.085, .032]) { s.horn([[.09, v, w * .056], [.2, v + (v > .06 ? .012 : -.012), w * .05], [.3, v, w * .038]], [.004, .007, .001], tone.pale, 7); } for (const v of [.112, .008]) s.horn([[.1, v, 0], [.19, v + (v > .06 ? .008 : -.008), 0], [.29, v * .8 + .01, 0]], [.004, .008, .001], tone.pale, 7);
  coil(s, [[-.02, .12, 0], [-.03, .17, 0], [-.09, .18, .01], [-.13, .13, .01]], .013, tone.hide, 12); grip(s, tone.leather, 6, .1);
}
function netPistol(s: Smith) {
  grip(s, tone.redwood, 6, .12); hull(s, tone.bronze, [[-.13, .035, .02, .022], [-.09, .045, .032, .036], [.06, .05, .034, .04], [.16, .05, .038, .044], [.2, .05, .03, .034]], 3); scales(s, tone.bronze, -.09, .1, 4, .032, .08, .014); mouth(s, .21, .05, .029, .032, tone.dark, 3);
  s.tube([.0, .012, 0], [.1, .012, 0], .015, .015, 0xb02a20, 14); for (const u of [.0, .1]) s.ring(u, .015, .004, tone.steel, .012); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; s.horn([[.17, .05 + sin(a) * .036, cos(a) * .034], [.24, .05 + sin(a) * .052, cos(a) * .05], [.28, .05 + sin(a) * .03, cos(a) * .03]], [.007, .006, .001], tone.steel, 7); } s.blade([[-.13, .03], [-.16, .01], [-.15, -.03], [-.1, .01]], {color: tone.dark, thick: .02});
}
function netGauntlet(s: Smith) { cuff(s, tone.dark, tone.black, 4); for (let i = 0; i < 6; i++) { const t = i / 5; s.add(new T.SphereGeometry(1, 18, 8, 0, TAU, 0, PI / 2).scale(.082 - .016 * t, .05 - .012 * t, .062).rotateX(-.2), i % 2 ? tone.steel : tone.dark, 0, .054 - .008 * t, .22 - t * .22); s.blade([[-.24 + t * .22, .09 - t * .016], [-.215 + t * .22, .116 - t * .016], [-.19 + t * .22, .092 - t * .016]], {color: tone.steel, thick: .008}); } hull(s, tone.dark, [[-.01, .072, .044, .02], [.05, .066, .036, .015]], 4); mouth(s, .056, .066, .037, .016, tone.silver, 4); for (const w of sides) s.horn([[-.03, .06, w * .06], [.05, .058, w * .056], [.11, .05, w * .03]], [.01, .008, .001], tone.pale, 7); }
function netBall(s: Smith) { s.add(new T.SphereGeometry(.05, 24, 16), tone.dark, 0, 0, 0); for (const [x, y] of [[0, 0], [PI / 2, 0], [0, PI / 2]]) s.add(new T.TorusGeometry(.0505, .0032, 7, 40).rotateX(x).rotateY(y), tone.bronze, 0, 0, 0); for (let i = 0; i < 8; i++) { const p = new T.Vector3(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1).multiplyScalar(.029); s.add(new T.SphereGeometry(.0085, 10, 7), i % 2 ? tone.red : 0x4fe0ff, p.x, p.y, p.z, true); } }
const prong: UV[] = [[-.02, .01], [.02, .036], [.07, .062], [.15, .062], [.22, .04], [.17, .044], [.155, .036], [.13, .046], [.115, .038], [.09, .044], [.05, .026], [.02, .0], [-.02, .0]];
function forkShaft(s: Smith) { s.rod(-.2, .0, .012, tone.steel, .014, 10); for (let i = 0; i < 4; i++) s.ring(-.16 + i * .035, .0128, .003, tone.dark); s.point(-.18, -1, .05, .012, tone.silver); for (const v of [prong, flip(prong)]) s.blade(v, {color: 0x8e8fb4, edge: 0xc4c6e6, thick: .016, bevel: .008}); }
function forkGun(s: Smith) { grip(s, tone.leather, 6, .12); hull(s, tone.bronze, [[-.16, .04, .026, .026], [-.1, .044, .04, .042], [.1, .044, .038, .04], [.2, .044, .03, .034]], 3); scales(s, tone.bronze, -.12, .08, 6, .038, .076, .016); for (const w of sides) hull(s, tone.dark, [[.05, .044, .008, .018], [.3, .044, .006, .011]], 4, 12, w * .032); s.tube([.18, .044, 0], [.26, .044, 0], .02, .018, tone.dark); for (const w of sides) for (let i = 0; i < 3; i++) box(s, tone.red, -.06 + i * .026, .048, w * .0405, .014, .006, .003, true); }
const dart = (s: Smith) => { s.rod(-.22, .1, .005, tone.silver); for (let i = 0; i < 12; i++) s.ring(-.2 + i * .022, .0055, .0018, tone.dark); s.blade([[.08, .005], [.06, .024], [.12, .016], [.19, 0], [.12, -.016], [.06, -.024], [.08, -.005]], {color: tone.pale, thick: .01}); };
function hornGun(s: Smith) {
  // Two great horns of red shell on a gauntlet of small metal plates.
  cuff(s, tone.silver, tone.steel, 6); for (let i = 0; i < 40; i++) { const a = (i % 10) / 10 * TAU, u = -.235 + Math.floor(i / 10) * .05; box(s, i % 3 ? tone.steel : tone.silver, u, .004 + sin(a) * .073, cos(a) * .077, .032, .012, .012); }
  const shell = 0x8a3e30; s.horn([[-.2, .1, 0], [-.06, .165, 0], [.1, .16, 0], [.26, .09, 0], [.4, -.03, 0]], [.028, .044, .042, .032, .003], shell, 14, .8, false, 7); s.horn([[-.16, -.07, 0], [-.04, -.14, 0], [.1, -.17, 0], [.24, -.13, 0]], [.02, .032, .026, .002], shell, 12, .8, false, 7);
  for (const [u, v, r] of [[-.02, .17, .046], [.12, .155, .043], [.24, .1, .036]]) s.add(new T.TorusGeometry(r, .004, 6, 22).scale(.82, 1, 1).rotateX(.25 + u), 0x5a241c, 0, v, -u); s.blade([[-.03, .19], [-.02, .13], [.05, .13], [.06, .186], [.02, .21]], {color: shell, thick: .08, bevel: .01}); for (const w of sides) { box(s, tone.black, .016, .158, w * .0415, .055, .04, .003); for (let i = 0; i < 5; i++) box(s, tone.red, -.002 + i * .009, .15 + (i * 7 % 3) * .01, w * .0432, .005, .009, .002, true); }
  s.blade([[-.02, .05], [.05, .09], [.06, .0], [.03, -.09], [-.01, -.06]], {color: tone.dark, thick: .03}); for (let i = 0; i < 3; i++) { const u = .3 + i * .045, v = .09 - i * .05; s.tube([u - .05, v - .005, 0], [u + .06, v - .02, 0], .005, .005, tone.silver, 8); s.blade(turned([[0, .004], [-.012, .018], [.055, 0], [-.012, -.018], [0, -.004]], -.14, 0).map(([a, b]): UV => [a + u + .06, b + v - .02]), {color: tone.pale, thick: .008}); }
}
function scopedGun(s: Smith) {
  grip(s, tone.dark, 6, .12); hull(s, tone.bronze, [[-.2, .0, .022, .04], [-.12, .03, .03, .042], [.1, .04, .036, .044], [.2, .036, .028, .034]], 3); scales(s, tone.bronze, -.18, .12, 8, .036, .07, .022);
  hull(s, tone.dark, [[-.02, .13, .028, .028], [.2, .132, .03, .03]], 2, 6); hull(s, tone.steel, [[.19, .132, .033, .033], [.23, .132, .03, .03]], 2, 6); s.tube([.225, .132, 0], [.234, .132, 0], .016, .016, tone.red, 16, true); hull(s, tone.bronze, [[-.1, .128, .022, .022], [-.02, .13, .026, .026]], 2, 6); for (const u of [.02, .14]) box(s, tone.dark, u, .1, 0, .02, .04, .02);
  for (const w of sides) { s.tube([.05, .046, w * .03], [.4, .044, w * .02], .016, .013, tone.silver, 14); s.tube([.12, .012, w * .03], [.3, .02, w * .024], .012, .01, tone.dark, 12); s.blade([[.18, .07], [.3, .076], [.46, .05], [.3, .05]], {color: tone.dark, thick: .01, w: w * .036}); } s.tube([.2, .044, 0], [.62, .044, 0], .0085, .007, tone.pale); s.point(.6, 1, .12, .015, tone.pale, 3, tone.steel, .044); s.blade([[-.19, .0], [-.32, .0], [-.34, -.06], [-.28, -.05], [-.2, -.03]], {color: tone.bronze, thick: .034, bevel: .01});
}
function bleederGun(s: Smith) {
  grip(s, tone.bone, 6, .12); s.horn([[-.02, .03, 0], [-.12, .045, 0], [-.22, .02, 0], [-.26, -.07, 0], [-.2, -.1, 0]], [.026, .024, .02, .017, .008], tone.bone, 10, .7); hull(s, tone.bone, [[-.04, .034, .026, .034], [.08, .04, .03, .04], [.2, .036, .022, .028]], 2.4); s.horn([[.02, .07, 0], [.06, .12, 0], [.13, .12, 0], [.14, .075, 0]], [.01, .012, .012, .009], tone.steel, 8);
  for (const v of [.052, .02]) s.tube([.15, v, 0], [.46, v * .7 + .012, 0], .012, .009, tone.bone, 10); for (let i = 0; i < 12; i++) box(s, tone.dark, .19 + i * .02, .036, 0, .006, .03, .014); s.blade([[.42, .05], [.5, .06], [.64, .03], [.76, .02], [.62, .008], [.5, -.012], [.53, .012], [.42, .008]], {color: tone.pale, thick: .016, bevel: .009}); s.blade([[.12, .0], [.2, -.03], [.34, .01], [.2, .012]], {color: tone.steel, thick: .012});
}
function boltGun(s: Smith) {
  // One long engraved staff of a gun: carved stock, round lock with its rings, three rails for three bolts.
  const plate = 0x8f8568, sunk = 0x5f5040;
  hull(s, plate, [[-.43, .012, .017, .03], [-.4, .014, .02, .03], [-.12, .026, .018, .023], [-.04, .03, .021, .027]], 5);
  s.blade([[-.455, .012], [-.435, .05], [-.395, .052], [-.4, -.026], [-.435, -.026]], {color: sunk, edge: plate, thick: .042, bevel: .009});
  s.blade([[-.14, .0], [-.11, -.012], [-.05, -.006], [-.03, .055], [-.1, .06], [-.13, .05]], {color: sunk, edge: plate, thick: .044, bevel: .007});
  for (const w of sides) {
    // Framed panels, each with its run of carved signs.
    for (const [from, to] of [[-.385, -.29], [-.28, -.215], [-.205, -.15]]) { const mid = (from + to) / 2, v = .014 + (mid + .4) * .043; s.blade([[from, v - .015], [to, v - .012], [to, v + .012], [from, v + .015]], {color: sunk, edge: plate, thick: .004, bevel: .002, w: w * .0185});
      for (let i = 0; i * .0125 + from + .01 < to - .004; i++) { const u = from + .01 + i * .0125, k = i % 3; s.horn(k ? [[u - .003, v - .007, w * .0213], [u + .003 * (k - 1.4), v, w * .0218], [u + .003, v + .007, w * .0213]] : [[u - .003, v + .006, w * .0213], [u + .003, v + .001, w * .0218], [u - .002, v - .006, w * .0213]], [.0007, .0015, .0007], tone.gold, 5); } }
    for (let i = 0; i < 9; i++) s.horn([[.13 + i * .022, .032, w * .0185], [.136 + i * .022, .026, w * .019], [.129 + i * .022, .02, w * .0185]], [.0006, .0014, .0006], tone.gold, 5);
    // Rings of the lock, one inside the other.
    for (const [r, k, c] of [[.041, .0045, plate], [.029, .003, tone.dark], [.019, .0035, tone.silver]] as const) s.add(new T.TorusGeometry(r, k, 7, 34).rotateY(PI / 2), c, w * .029, .036, -.02);
  }
  hub(s, .02, .036, .044, .028, sunk, 24, tone.dark);
  hull(s, sunk, [[.05, .042, .024, .03], [.12, .036, .022, .026]], 5); hull(s, plate, [[.1, .028, .0185, .02], [.33, .026, .0165, .015], [.4, .024, .012, .01]], 5);
  // Feathered guard under the rails, swept back.
  for (const [u, long, v] of [[.085, .2, -.012], [.14, .17, -.004], [.2, .13, .004]]) s.blade([[u, v + .02], [u + .03, v - .012], [u + long * .55, v - .02], [u + long, v - .006], [u + long * .6, v + .012]], {color: tone.steel, edge: tone.silver, thick: .012, bevel: .005});
  s.horn([[.01, -.004, 0], [.03, -.03, 0], [.06, -.044, 0], [.095, -.03, 0]], [.006, .006, .005, .003], sunk, 7);
  for (const [v, w] of [[.046, 0], [.031, .0145], [.031, -.0145]]) { s.tube([.12, v, w], [.55, v, w], .0044, .0034, tone.pale, 9); s.tube([.535, v, w], [.55, v, w], .0036, .0066, tone.silver, 6); s.tube([.55, v, w], [.605, v, w], .0066, .0003, tone.pale, 6); for (const u of [.2, .32, .39]) s.tube([u, v, w], [u + .012, v, w], .0066, .0066, sunk, 9); }
  // Sight on its stem.
  s.blade([[.08, .06], [.105, .06], [.112, .1], [.076, .1]], {color: sunk, thick: .016}); s.blade([[.045, .1], [.145, .1], [.156, .116], [.148, .128], [.05, .124]], {color: tone.dark, edge: plate, thick: .028, bevel: .006}); for (const w of sides) s.add(new T.SphereGeometry(.004, 7, 5), tone.red, w * .008, .114, -.153, true);
  s.horn([[-.03, .006, 0], [-.05, -.045, 0], [-.078, -.085, 0]], [.016, .014, .016], sunk, 9, .75); for (let i = 0; i < 4; i++) s.add(new T.TorusGeometry(.0145, .0022, 6, 16).rotateX(1.95).scale(.8, 1, 1), plate, 0, -.018 - i * .016, .042 + i * .008);
}
const boltShaft = (s: Smith) => { s.rod(-.2, .16, .0045, tone.pale); s.point(.14, 1, .09, .011, tone.silver, 3, tone.steel); s.ring(-.17, .006, .003, tone.dark); };
const grenade = (color: number, shape: 'cage' | 'drum' | 'shard') => (s: Smith) => {
  if (shape === 'cage') { s.add(new T.CylinderGeometry(.027, .027, .07, 8), color, 0, 0, 0, true); for (const v of [-.042, 0, .042]) s.add(new T.CylinderGeometry(.034, .034, v ? .016 : .009, 8), tone.dark, 0, v, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 8; box(s, tone.steel, cos(a) * .031, 0, sin(a) * .031, .009, .08, .009); } return; }
  if (shape === 'drum') { s.add(new T.SphereGeometry(.036, 18, 12).scale(1, 1.15, 1), tone.bronze, 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s.horn([[cos(a) * .012, .042, sin(a) * .012], [cos(a) * .037, .0, sin(a) * .037], [cos(a) * .012, -.042, sin(a) * .012]], [.003, .005, .003], tone.dark, 6); } s.add(new T.TorusGeometry(.0355, .005, 7, 26).rotateX(PI / 2), color, 0, .004, 0, true); s.add(new T.CylinderGeometry(.012, .016, .018, 10), tone.steel, 0, .046, 0); return; }
  s.add(new T.OctahedronGeometry(.032, 0).scale(1, 1.5, 1), color, 0, 0, 0, true); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; s.horn([[cos(a) * .008, .052, sin(a) * .008], [cos(a) * .035, .0, sin(a) * .035], [cos(a) * .008, -.052, sin(a) * .008]], [.004, .006, .004], tone.silver, 7); } for (const v of [-.05, .05]) s.add(new T.CylinderGeometry(.013, .013, .012, 10), tone.dark, 0, v, 0);
};
function missileRack(s: Smith) { hull(s, tone.dark, [[-.13, 0, .1, .085], [-.1, 0, .115, .1], [.1, 0, .115, .1], [.13, 0, .105, .09]], 7, 20); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { s.tube([.1, y * .058, x * .068], [.145, y * .058, x * .068], .027, .027, tone.steel, 16); s.tube([.14, y * .058, x * .068], [.148, y * .058, x * .068], .021, .021, tone.black, 14); s.tube([.13, y * .058, x * .068], [.165, y * .058, x * .068], .014, .001, 0xb0301c, 12); } for (const w of sides) { hull(s, tone.bronze, [[-.1, 0, .008, .07], [.08, 0, .008, .06]], 4, 12, w * .118); for (let i = 0; i < 3; i++) box(s, tone.red, -.04 + i * .035, .05, w * .1275, .018, .007, .003, true); } scales(s, tone.bronze, -.09, .07, 4, .09, .098, .022); }
const missile = (s: Smith) => { s.rod(-.13, .08, .018, tone.steel, .017); s.point(.07, 1, .07, .017, 0xb0301c); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; s.beam(tone.dark, [cos(a) * .017, sin(a) * .017, .06], [cos(a) * .044, sin(a) * .044, .13], .006); } s.tube([-.135, 0, 0], [-.13, 0, 0], .012, .012, tone.orange, 10, true); };

const single: Record<string, (s: Smith) => void> = {
  burner, 'scrap-caster': scrapGun, 'twin-pistol': twinPistol, 'disc-pistol': discPistol, 'claw-pistol': clawPistol, 'old-pistol': oldPistol, flechette, 'wrist-cannon': wristCannon, 'wrist-launcher': wristLauncher,
  'hunter-disc': hunterDisc, 'steel-disc': steelDisc, 'saw-disc': sawDisc, 'wheel-disc': wheelDisc, 'spiral-disc': spiralDisc, 'nano-disc': nanoDisc, 'six-shuriken': sixStar, 'twin-shuriken': twinStar, bolas: bolasModel, 'great-bow': bow,
  'net-launcher': netLauncher, 'net-pistol': netPistol, 'net-gauntlet': netGauntlet, 'net-ball': netBall, 'fork-gun': forkGun, 'horn-gun': hornGun, 'scoped-gun': scopedGun, 'bleeder-gun': bleederGun, 'bolt-gun': boltGun,
  'plasma-grenade': grenade(0xffe15a, 'cage'), 'fire-grenade': grenade(0xff7a2c, 'drum'), 'cryo-grenade': grenade(0x8fe6ff, 'shard'), 'missile-battery': missileRack,
};
const forged = (make: (s: Smith) => void, name: string) => { const s = new Smith(); make(s); return s.finish(name, .42, .3, .6) as T.Group; };

/** The whole weapon at rest. On the shoulder: `arm` stands on the plate, `gun` turns at its end, `crown` spins. */
export function launcherModel(id: string): T.Group {
  const g = guns[id];
  if (!g) {
    const make = single[id]; if (!make) throw Error('Arme à distance inconnue : ' + id);
    const root = forged(make, 'launcher-' + id);
    // Its barrels slide out over the central rod.
    if (id === 'scoped-gun') telescopic(root, {ahead: [[.24, .6]]});
    if (id === 'great-bow') root.add(bowString());
    if (id === 'fork-gun') { const shaft = forged(forkShaft, 'loaded'); shaft.position.set(0, .044, -.3); root.add(shaft); }
    return root;
  }
  const root = new T.Group(), gun = new T.Group(); root.name = 'launcher-' + id;
  gun.name = 'gun'; gun.add(forged(g.gun, 'launcher-gun')); gun.position.y = g.high ?? .2; root.add(gun);
  if (g.arm) { const arm = forged(g.arm, 'arm'); root.add(arm); }
  if (id === 'spinning-caster') { const c = forged(crown, 'crown'); c.position.set(0, .02, -.08); gun.add(c); }
  return root;
}
/** What leaves the weapon, its point towards -z. */
export function projectileModel(id: string): T.Group {
  const w = launcherOf(id)!;
  if (w.shot === 'arrow') return forged(arrow, 'shot');
  if (w.shot === 'missile') return forged(missile, 'shot');
  if (w.shot === 'spear') return forged(id === 'fork-gun' ? forkShaft : id === 'bolt-gun' ? boltShaft : dart, 'shot');
  return forged(single[id], 'shot');
}
