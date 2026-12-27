import * as T from 'three';
import {both, type Volume, type XYZ} from './sculpt';
import {abs, blade, DARK, facing, laid, LENS, LIGHT, onCap, PI, pit, SECOND, SIDES, sin, smooth, V, type Cast} from './yautjaCast';
import {curl, dots, fin, ringOf} from './yautjaCrests';
import type {Stuff} from './yautjaForge';

/** The masks of the second set of great costumes. */
export type HelmId = 'winged' | 'colossus' | 'carved' | 'mirror' | 'machine' | 'great-cat' | 'corsair';
const {cos} = Math, open: Volume = {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true};
const steel: Stuff = ['#878b92', .3, .72], gold: Stuff = ['#bf9540', .3, .78], ivory: Stuff = ['#d3c49c', .5, 0], cordage: Stuff = ['#3a2e26', .92, 0], ember: Stuff = ['#e01a0c', .2, 0];

export const helms: Record<HelmId, () => Cast> = {
  // She who chooses the brave: a dome in two halves under a riveted band, a golden face with a nose that falls in a point, and three feathers of metal on each temple.
  winged: () => {
    const dark: Stuff = ['#4b4f58', .34, .7], cut: Stuff = ['#a3a7b0', .3, .72];
    const volumes: Volume[] = [{at: [0, .222, -.026], r: [.134, .138, .122], turn: [.32, 0, 0], k: .006, tag: SECOND}, {at: [0, .1, -.078], r: [.106, .092, .072], k: .02}, {at: [0, .01, -.09], r: [.07, .07, .06], k: .026, tag: DARK},
      ...both([{at: [.06, .114, -.14], r: [.062, .058, .026], turn: [0, -.46, .3], k: .006, tag: LIGHT}, {box: [.07, .04, -.128], half: [.03, .046, .009], round: .006, turn: [0, -.6, -.16], k: .008, tag: LIGHT}, {from: [.058, .05, -.142], to: [.046, -.098, -.142], r0: .034, r1: .004, k: .006, flat: [1, 1, .6], tag: LIGHT}, {from: [.102, .09, -.1], to: [.1, -.05, -.1], r0: .017, r1: .005, k: .006, tag: LIGHT}, {at: [.056, .106, -.164], r: [.036, .0165, .034], turn: [0, -.35, .38], k: .004, cut: true, tag: LENS, sharp: true}]),
      open], face = facing(volumes);
    return {volumes, stuffs: {0: dark, [LENS]: ['#0c0a09', .1, .1], [DARK]: ['#3a3230', .4, .55], [LIGHT]: gold, [SECOND]: ['#7a7f88', .32, .74]}, relief: (x, y, z) => y < .05 && abs(x) < .06 ? -.0012 * smooth(abs(sin(y * 190)), .6, 1) : -.0004 * sin(x * 300) * sin(y * 280 + z * 120),
      extra: f => {
        // The band over the crown, its rivets, and knots on each half.
        for (const s of SIDES) { laid(f, [[s * .02, -.09], [s * .022, .0], [s * .018, .1]], .0032, cut, .001, 20); for (const [x, y, r, t] of [[.06, -.02, .03, 1.7], [.052, .045, .024, 1.5], [.096, .02, .022, 1.4], [.09, -.05, .02, 1.3], [.036, .086, .016, 1.2]] as const) laid(f, curl(s * x, y, r, t, x * 60, s), .0024, cut, .001, 26); laid(f, [[s * .03, -.07], [s * .075, -.075], [s * .115, -.03]], .003, cut, .001, 14); laid(f, [[s * .03, .02], [s * .07, .012], [s * .115, .04]], .0026, cut, .001, 14); }
        const spine = new T.CatmullRomCurve3([...[.118, .09, .05, .01, -.03, -.07, -.1].map(y => onCap(0, y, .002)), V(0, .1, -.182), V(0, .052, -.19)]), ribbon = (u: number, v: number, l: number) => { const p = spine.getPoint(u), d = spine.getTangent(u), q = (2 * v - 1) * (u < .72 ? .022 + .012 * u : .031 * (1 - ((u - .72) / .28) ** 1.6) + .001); return V(q, p.y - d.z * l, p.z + d.y * l + q * q * 6); };
        f.sheet('mask', ribbon, ['#5d6b86', .3, .72], {rows: 26, cols: 6, thick: .008, rim: .9}); for (const v of [.04, .96]) f.cord('mask', Array.from({length: 21}, (_, i) => ribbon(i / 20, v, .009)), .0026, gold, 40);
        for (let i = 0; i < 6; i++) laid(f, [[-.003, -.075 + i * .034], [.003, -.075 + i * .034]], .0042, steel, .013, 2);
        face.line(f, [[.03, .148], [.066, .156], [.1, .13]], .0048, gold, .002); face.line(f, [[.028, .086], [.06, .08], [.088, .1]], .0032, gold, .002);
        for (const s of SIDES) { f.cord('mask', curl(s * .05, .038, .014, 1.3, 1, s).map(([x, y]) => face.at(x, y, .001)), .0018, ['#6b4c1c', .4, .6], 20); for (let i = 0; i < 4; i++) face.line(f, [[.041, .012 - i * .017], [.05, .004 - i * .017], [.058, .012 - i * .017]], .0014, ['#6b4c1c', .4, .6], .001, 5); }
        // Three feathers, the tallest upright, rooted in one carved boss.
        for (const s of SIDES) {
          const feather = (path: XYZ[], wide: number) => { const c = new T.CatmullRomCurve3(path.map(([x, y, z]) => V(s * x, y, z))), at = (u: number, v: number, l: number) => { const p = c.getPoint(u), d = c.getTangent(u), q = (v - .5) * wide * (1 - u ** 1.8) * (1 + .5 * sin(u * PI)); return V(p.x + d.y * q, p.y - d.x * q, p.z - l + .012 * (v - .5) ** 2 * 4); }; f.sheet('mask', at, gold, {rows: 16, cols: 6, thick: .009, rim: .9}); for (const v of [0, 1]) f.cord('mask', Array.from({length: 13}, (_, i) => at(i / 13, v, .004)), .0038, gold, 24); for (let k = 0; k < 4; k++) f.cord('mask', Array.from({length: 11}, (_, i) => { const t = i / 10, a = k * 2 + t * 6 * (k % 2 ? 1 : -1); return at(T.MathUtils.clamp(.13 + k * .16 + .07 * (1 - .8 * t) * sin(a), 0, 1), .5 + .3 * (1 - .8 * t) * cos(a), .011); }), .0017, cut, 16); };
          feather([[.128, .15, -.07], [.178, .24, -.062], [.186, .35, -.05], [.196, .47, -.04]], .076); feather([[.135, .14, -.066], [.215, .19, -.05], [.262, .27, -.036], [.31, .345, -.024]], .064); feather([[.132, .12, -.064], [.2, .118, -.046], [.26, .142, -.03], [.318, .2, -.014]], .05);
          f.add('mask', new T.SphereGeometry(.036, 18, 12).scale(1, 1.1, .5).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), V(s * .5, 0, -1).normalize())).translate(s * .138, .146, -.078), gold); ringOf(f, V(s * .143, .146, -.092), .024, .0036, cut, V(s * -.5, 0, 1)); ringOf(f, V(s * .143, .146, -.096), .011, .0028, cut, V(s * -.5, 0, 1));
        }
        dots(f, .112, .172, -.108);
      }};
  },
  // The giant of the north: worn iron, two flat horns that stand up from the brow, and four bronze fangs between the cheeks.
  colossus: () => {
    const iron: Stuff = ['#6d6a69', .4, .66], bronze: Stuff = ['#a67a3c', .36, .7];
    const volumes: Volume[] = [{at: [0, .222, -.026], r: [.13, .142, .122], turn: [.28, 0, 0], k: .01}, {at: [0, .112, -.082], r: [.104, .058, .07], k: .02}, {at: [0, .022, -.082], r: [.062, .062, .052], k: .02, tag: DARK},
      ...both([{from: [.004, .126, -.168], to: [.1, .19, -.1], r0: .016, r1: .02, k: .012}, {from: [.02, .082, -.156], to: [.098, .1, -.092], r0: .011, r1: .014, k: .01}, {box: [.07, .024, -.12], half: [.02, .062, .024], round: .008, turn: [0, -.55, -.12], k: .008}, {at: [.054, .111, -.15], r: [.036, .011, .03], turn: [0, -.35, .36], k: .004, cut: true, tag: LENS, sharp: true}]),
      {from: [0, .35, -.07], to: [0, .15, -.166], r0: .01, r1: .012, k: .012}, {box: [0, -.045, -.12], half: [.04, .012, .03], round: .006, k: .008}, open], face = facing(volumes);
    return {volumes, stuffs: {0: iron, [LENS]: ['#120807', .1, .1], [DARK]: pit}, relief: (x, y, z) => -.0011 * smooth(sin(x * 74 + 5 * sin(y * 38 + z * 21)) * sin(y * 66 + 3 * sin(x * 50)), .55, .9),
      extra: f => {
        for (const s of SIDES) {
          // Flat horns, wide at the root, hooked in at the tip; the outer edge falls to the jaw.
          const c = new T.CatmullRomCurve3([V(s * .118, .12, -.112), V(s * .158, .22, -.1), V(s * .158, .33, -.094), V(s * .112, .43, -.098)]), at = (u: number, v: number, l: number) => { const p = c.getPoint(u), d = c.getTangent(u), q = v * (.088 * (1 - u ** 1.5) + .002); return V(p.x - s * d.y * q, p.y + s * d.x * q, p.z - .034 * sin(v * PI / 2) * (1 - u * .4) - l); };
          f.sheet('mask', at, iron, {rows: 18, cols: 7, thick: .014, rim: .9}); for (const v of [.04, .9]) f.cord('mask', Array.from({length: 13}, (_, i) => at(i / 12.2, v, .015)), .0032, steel, 26); for (let i = 0; i < 5; i++) f.cord('mask', [at(.12 + i * .13, .2, .015), at(.17 + i * .13, .5, .017), at(.12 + i * .13, .78, .015)], .002, ['#3c3a3a', .5, .5], 6);
          blade(f, [[s * .1, .1, -.096], [s * .124, .05, -.1], [s * .118, .0, -.118], [s * .098, -.05, -.14]], .022, iron, .5); blade(f, [[s * .034, -.05, -.146], [s * .046, -.01, -.17], [s * .036, .034, -.178]], .0105, bronze, 1); blade(f, [[s * .02, .074, -.156], [s * .024, .036, -.176], [s * .016, -.012, -.176]], .0115, bronze, 1);
          laid(f, [[s * .03, -.07], [s * .05, .0], [s * .042, .09]], .003, ['#48494c', .45, .6], .001, 18); laid(f, [[s * .07, -.045], [s * .092, .01], [s * .078, .07]], .003, ['#48494c', .45, .6], .001, 18);
        }
        face.line(f, [[.01, .144], [.05, .17], [.092, .205]], .0044, steel, .001); for (const x of [-.007, .007]) f.spike('mask', V(x, .058, -.152), V(0, -1, -.05), .005, .036, bronze); dots(f, .118, .16, -.09);
      }};
  },
  // The outcast's face of wood: planks set side by side, spirals cut with a point, a row of teeth, and tusks taken from everything that was big enough.
  carved: () => {
    const plank: Stuff = ['#7a5131', .72, .02], darker: Stuff = ['#573622', .78, 0], pale: Stuff = ['#c39a62', .7, 0], line: Stuff = ['#2c1a10', .9, 0];
    const volumes: Volume[] = [{at: [0, .24, -.024], r: [.128, .16, .118], turn: [.22, 0, 0], k: .004}, ...both([{box: [.052, .27, -.108], half: [.02, .1, .02], round: .003, turn: [.42, -.32, .04], k: .003, tag: SECOND}, {box: [.095, .25, -.07], half: [.02, .092, .02], round: .003, turn: [.36, -.85, .1], k: .003}]), {box: [0, .275, -.126], half: [.031, .115, .02], round: .003, turn: [.4, 0, 0], k: .003, tag: LIGHT},
      {at: [0, .1, -.08], r: [.106, .08, .072], k: .01}, {at: [0, .012, -.086], r: [.078, .074, .062], k: .014}, {box: [0, .108, -.16], half: [.026, .072, .016], round: .004, turn: [-.12, 0, 0], k: .004, tag: LIGHT}, {box: [0, .012, -.156], half: [.042, .03, .018], round: .008, k: .006, tag: SECOND}, {box: [0, .0, -.18], half: [.034, .012, .014], round: .003, k: .002, cut: true, tag: DARK},
      ...both([{box: [.062, .034, -.134], half: [.034, .044, .014], round: .004, turn: [0, -.5, .12], k: .004}, {box: [.062, .146, -.142], half: [.044, .0125, .016], round: .003, turn: [0, -.44, .3], k: .003, tag: SECOND}, {at: [.057, .108, -.15], r: [.036, .016, .03], turn: [0, -.38, .28], k: .004, cut: true, tag: LENS, sharp: true}]), open], face = facing(volumes);
    return {volumes, stuffs: {0: plank, [LENS]: ['#120e0c', .2, .1], [DARK]: pit, [SECOND]: darker, [LIGHT]: ['#8a5d38', .7, .02]}, relief: (x, y, z) => -.0008 * smooth(sin((x + .012 * sin(y * 22)) * 420 + 2 * sin(y * 60)), .35, 1) - .0006 * smooth(sin(z * 300 + x * 80), .7, 1),
      extra: f => {
        // Cut lines: bands across the planks, a long drop on the middle one, spirals on the cheeks.
        const cutIn = (pts: readonly (readonly [number, number])[], r = .0019, n = 20, stuff = line) => f.cord('mask', pts.map(([x, y]) => face.at(x, y, .0002)), r, stuff, n);
        for (const y of [.2, .222, .31, .33]) cutIn([[-.026, y], [0, y + .006], [.026, y]], .0017, 6); cutIn([[0, .3], [.013, .28], [.005, .262], [.014, .243], [0, .226], [-.014, .243], [-.005, .262], [-.013, .28], [0, .3]], .002, 30); for (const y of [.15, .17]) cutIn([[-.02, y], [0, y - .008], [.02, y]], .0016, 6);
        for (const s of SIDES) { cutIn(curl(s * .012, .188, .011, 1.4, 0, s), .0014, 18); cutIn(curl(s * .062, .034, .021, 1.6, 1, s), .0021, 26); cutIn([[s * .034, .07], [s * .06, .064], [s * .09, .074]], .0017, 8); cutIn([[s * .034, .0], [s * .062, -.002], [s * .086, .012]], .0017, 8); cutIn(curl(s * .092, .27, .018, 1.5, 0, s), .0018, 22); for (const y of [.235, .26, .285]) cutIn([[s * .042, y], [s * .054, y + .01], [s * .066, y]], .0016, 6); face.line(f, [[.022, .15], [.055, .164], [.1, .152]], .0048, pale, .0016); }
        for (let i = 0; i < 7; i++) f.spike('mask', V((i - 3) * .0098, .012, -.164), V(0, -1, -.05), .0048, .021, ivory); for (const s of SIDES) { f.spike('mask', V(s * .02, -.008, -.168), V(s * .1, -1, -.2), .0085, .085, ivory, -.12); f.stud('mask', V(s * .02, -.006, -.17), .0105, cordage); }
        for (const s of SIDES) {
          // The two great tusks at the jaw, bound to the cheek; claws laid over the crown like ribs.
          blade(f, [[s * .118, .07, -.066], [s * .132, .0, -.08], [s * .15, -.055, -.112], [s * .186, -.055, -.15], [s * .212, .01, -.172]], .021, ivory, 1); f.cord('mask', [V(s * .105, .075, -.095), V(s * .14, .07, -.075), V(s * .12, .055, -.045)], .006, cordage, 8); f.cord('mask', [V(s * .108, .05, -.1), V(s * .145, .045, -.08), V(s * .122, .03, -.05)], .006, cordage, 8); blade(f, [[s * .1, .15, -.1], [s * .118, .1, -.11], [s * .11, .04, -.128], [s * .094, .0, -.146]], .0135, ivory, 1);
          for (let i = 0; i < 3; i++) { blade(f, [[s * (.11 - i * .024), .3 + i * .045, -.03 - i * .006], [s * (.152 - i * .02), .325 + i * .05, -.055], [s * (.166 - i * .016), .285 + i * .05, -.092], [s * (.156 - i * .014), .232 + i * .05, -.108]], .0145, ivory, 1); f.cord('mask', [V(s * (.1 - i * .022), .286 + i * .046, -.05), V(s * (.136 - i * .02), .328 + i * .046, -.046), V(s * (.112 - i * .022), .32 + i * .048, -.012)], .0052, cordage, 8); }
        }
        fin(f, 0, [[.36, -.1], [.42, -.075], [.45, -.03]], [.045, .036, .01], darker, .03); dots(f, .114, .158, -.094);
      }};
  },
  // The envoy: a black mirror of a dome inside a raised rim with two small ears, and a muzzle of polished steel that ends in brass.
  mirror: () => {
    const black: Stuff = ['#23272f', .16, .4], chrome: Stuff = ['#5c6470', .16, .8], brass: Stuff = ['#b08a42', .24, .8];
    const volumes: Volume[] = [{at: [0, .232, -.03], r: [.146, .146, .12], turn: [.42, 0, 0], k: .004}, {at: [0, .23, -.046], r: [.136, .134, .119], turn: [.42, 0, 0], k: .003, tag: SECOND}, {at: [0, .1, -.076], r: [.104, .086, .07], k: .02}, {at: [0, .01, -.088], r: [.074, .08, .062], k: .03},
      {box: [0, .05, -.158], half: [.017, .06, .014], round: .006, turn: [-.16, 0, 0], k: .012}, ...both([{from: [.012, .126, -.16], to: [.108, .162, -.088], r0: .013, r1: .015, k: .01}, {from: [.028, .06, -.15], to: [.056, -.066, -.132], r0: .011, r1: .012, k: .012}, {box: [.058, .012, -.134], half: [.026, .066, .012], round: .008, turn: [0, -.52, .2], k: .012}, {at: [.053, .1, -.15], r: [.038, .0125, .032], turn: [0, -.36, .38], k: .004, cut: true, tag: LENS, sharp: true}]),
      {box: [0, .0, -.158], half: [.03, .034, .016], round: .008, turn: [-.1, 0, 0], k: .006, tag: LIGHT}, {box: [0, -.046, -.152], half: [.043, .026, .018], round: .012, turn: [-.1, 0, 0], k: .012, tag: LIGHT}, open], face = facing(volumes);
    return {volumes, stuffs: {0: chrome, [LENS]: ['#070709', .05, .1], [SECOND]: black, [LIGHT]: brass},
      extra: f => {
        for (const r of [.99, .9]) laid(f, Array.from({length: 41}, (_, i) => { const a = i / 40 * 2 * PI; return [sin(a) * .139 * r, cos(a) * .13 * r] as const; }), r > .95 ? .0055 : .003, r > .95 ? ['#22262e', .16, .75] : chrome, -.002, 90);
        for (const s of SIDES) { f.sheet('mask', (u, v, l) => V(s * (.062 + .036 * v + .012 * u), .33 - .018 * v + u * .06 * (1 - .75 * v), .012 + .022 * u - l), ['#1a1d23', .16, .7], {rows: 6, cols: 5, thick: .016, rim: .8});
          for (let i = 0; i < 3; i++) f.block('mask', face.at(s * (.066 + i * .006), .052 - i * .022, -.002).toArray() as XYZ, [.022, .007, .008], pit, [0, s * -.5, s * .3]); f.cord('mask', [face.at(s * .034, .034, .001), face.at(s * .04, -.02, .001), face.at(s * .034, -.064, .001)], .003, brass, 10); laid(f, [[s * .012, -.118], [s * .07, -.104], [s * .118, -.05]], .0062, chrome, .002, 20); }
        // The plate of the mouth: a frame, a spine of rungs, a crest between the eyes.
        const c = (x: number, y: number) => face.at(x, y, .001); f.cord('mask', [c(-.011, .024), c(-.013, -.03), c(-.024, -.056), c(.024, -.056), c(.013, -.03), c(.011, .024)], .0034, ['#2a2520', .3, .6], 30); for (let i = 0; i < 4; i++) f.cord('mask', [c(-.008, .014 - i * .014), c(.008, .014 - i * .014)], .0024, ['#2a2520', .3, .6], 2); f.block('mask', face.at(0, .146, .0).toArray() as XYZ, [.036, .026, .012], brass, [.3, 0, 0]);
        dots(f, .124, .15, -.08);
      }};
  },
  // Half a machine: bare steel in two smooth lobes over a jaw of pistons.
  machine: () => {
    const plain: Stuff = ['#9aa1a8', .3, .74], deep: Stuff = ['#454b53', .38, .7];
    const volumes: Volume[] = [{at: [0, .226, -.026], r: [.134, .14, .122], turn: [.32, 0, 0], k: .008}, ...both([{at: [.056, .19, -.086], r: [.07, .118, .062], turn: [.3, -.3, .16], k: .008}]), {at: [0, .098, -.078], r: [.102, .07, .07], k: .02}, {at: [0, .012, -.086], r: [.074, .07, .06], k: .022, tag: SECOND},
      ...both([{box: [.056, .014, -.136], half: [.018, .04, .016], round: .004, turn: [0, -.46, .16], k: .004, tag: SECOND}, {box: [.082, -.014, -.108], half: [.014, .034, .018], round: .004, turn: [0, -.8, .2], k: .004, tag: SECOND}, {at: [.054, .104, -.16], r: [.036, .013, .04], turn: [0, -.35, .34], k: .004, cut: true, tag: LENS, sharp: true}]),
      {box: [0, .012, -.156], half: [.026, .052, .012], round: .004, k: .004, tag: SECOND}, open], face = facing(volumes);
    return {volumes, stuffs: {0: plain, [LENS]: ['#3a0606', .1, .1], [SECOND]: deep}, relief: (x, y) => y < .07 ? -.0014 * smooth(abs(sin(y * 170)), .8, 1) : 0,
      extra: f => {
        laid(f, [[0, .1], [0, 0], [0, -.1]], .0024, deep, .0005, 26); for (const s of SIDES) { laid(f, [[s * .018, .1], [s * .05, .05], [s * .056, -.03], [s * .03, -.095]], .0024, deep, .0005, 26); laid(f, [[s * .118, .03], [s * .088, .0], [s * .09, -.05]], .0022, deep, .0005, 14); for (let i = 0; i < 2; i++) { f.cord('mask', [V(s * (.1 - i * .018), .07, -.09 - i * .02), V(s * (.1 - i * .02), .01, -.108 - i * .02), V(s * (.074 - i * .02), -.05, -.128 - i * .014)], .0058, i ? steel : ['#1d2126', .5, .3], 14); f.add('mask', new T.CylinderGeometry(.0085, .0085, .02, 12).translate(s * (.1 - i * .02), .012, -.108 - i * .02), steel); } f.add('mask', new T.CylinderGeometry(.02, .02, .018, 18).rotateZ(PI / 2).translate(s * .108, .09, -.066), deep); ringOf(f, V(s * .119, .09, -.066), .012, .003, steel, V(1, 0, 0)); }
        for (const y of [.044, .022, .0, -.022]) f.block('mask', face.at(0, y, .0).toArray() as XYZ, [.03, .009, .008], y > .03 ? ember : steel); dots(f, .124, .156, -.074);
      }};
  },
  // The skull of a great cat, tied over the face with thongs: only the upper jaw, its fangs hanging free.
  'great-cat': () => {
    const volumes: Volume[] = [{at: [0, .23, -.02], r: [.124, .13, .124], turn: [.34, 0, 0], k: .02}, {at: [0, .14, -.088], r: [.11, .066, .07], k: .03}, {from: [0, .11, -.12], to: [0, .034, -.168], r0: .06, r1: .049, k: .03}, {from: [0, .375, .03], to: [0, .23, -.13], r0: .021, r1: .011, k: .034},
      ...both([{from: [.1, .16, -.088], to: [.122, .09, -.05], r0: .017, r1: .018, k: .018}, {from: [.122, .09, -.05], to: [.078, .05, -.118], r0: .017, r1: .014, k: .016}, {from: [.03, .046, -.178], to: [.066, .05, -.13], r0: .018, r1: .016, k: .014}, {at: [.062, .122, -.146], r: [.037, .031, .036], turn: [0, -.5, .24], k: .006, cut: true, tag: LENS}, {at: [.0135, .078, -.207], r: [.0135, .028, .026], turn: [0, 0, -.18], k: .004, cut: true, tag: DARK}]),
      {at: [0, -.03, -.11], r: [.062, .046, .07], k: .012, cut: true}, open];
    return {volumes, stuffs: {0: ['#b7a783', .64, 0], [LENS]: ['#16110d', .7, 0], [DARK]: ['#1a130d', .8, 0]}, relief: (x, y, z) => { const a = sin(x * 64 + 3.2 * sin(y * 33 + 1) + z * 26) + sin(y * 48 + 3 * sin(x * 41)); return .0016 * (1 - smooth(abs(a), 0, .1)) + .0007 * sin(x * 240) * sin(y * 110) - .0012 * smooth(sin(x * 40 + z * 30) * sin(y * 46), .7, 1); },
      extra: f => {
        for (const s of SIDES) { f.spike('mask', V(s * .036, .044, -.184), V(s * .06, -1, -.06), .0135, .1, ivory, .16); for (let i = 0; i < 3; i++) f.spike('mask', V(s * (.053 + i * .009), .04, -.158 + i * .02), V(s * .1, -1, 0), .0085, .034 - i * .004, ivory); f.cord('mask', [V(s * .118, .11, -.05), V(s * .13, .04, -.03), V(s * .11, -.03, -.02)], .0055, cordage, 10); }
        for (let i = 0; i < 6; i++) f.spike('mask', V((i - 2.5) * .0092, -.002, -.203 + .0016 * (i - 2.5) ** 2), V(0, -1, -.05), .0047, .024, ivory);
        // Thongs over the crown, none of them straight; small claws along the rim.
        for (const [y0, y1] of [[-.02, .05], [-.06, .004], [.045, .098], [.05, -.005]] as const) laid(f, Array.from({length: 15}, (_, i) => { const q = i / 7 - 1; return [q * .122 * Math.sqrt(1 - y0 * y0 * 40), T.MathUtils.lerp(y0, y1, i / 14) + .003 * sin(i * 1.3 + y0 * 90)] as const; }), .0052, cordage, .004, 40);
        for (const s of SIDES) for (let i = 0; i < 5; i++) { const a = .25 + i * .3; f.spike('mask', V(s * cos(a) * .128, .19 + sin(a) * .13, .005 + .02 * i), V(s * cos(a), sin(a) * .8, .25), .0085, .042, ivory, .1); }
        dots(f, .108, .166, -.11);
      }};
  },
  // The corsair keeps the brow bare: a snout of iron with a ring through it, and one plate that never opens over the left eye.
  corsair: () => {
    const iron: Stuff = ['#6a6f78', .34, .7];
    const volumes: Volume[] = [{at: [0, .044, -.12], r: [.104, .062, .072], k: .02}, {from: [0, .108, -.156], to: [0, .002, -.18], r0: .026, r1: .035, k: .018}, {at: [0, -.022, -.15], r: [.074, .046, .056], k: .02}, {at: [-.06, .12, -.112], r: [.05, .042, .04], k: .008, tag: SECOND},
      ...both([{from: [.02, .08, -.172], to: [.11, .096, -.07], r0: .015, r1: .014, k: .012}, {from: [.03, .0, -.186], to: [.11, .036, -.07], r0: .015, r1: .013, k: .012}, {at: [.066, .046, -.178], r: [.021, .013, .014], turn: [0, -.5, .2], k: .008, cut: true, tag: DARK}]), {at: [0, .11, -.05], r: [.082, .15, .07], k: .004, cut: true}, {box: [0, .1, .06], half: [.3, .4, .08], round: 0, k: .006, cut: true}, {box: [.09, .19, -.1], half: [.082, .078, .2], round: 0, k: .01, cut: true}], face = facing(volumes);
    return {volumes, stuffs: {0: iron, [DARK]: pit, [SECOND]: ['#2d2b2e', .5, .4]}, relief: (x, y, z) => -.0006 * smooth(sin(x * 120 + 4 * sin(y * 60)) * sin(y * 130 + z * 70), .5, 1),
      extra: f => {
        // The strap of the blind eye goes over the crown, the others behind the head.
        f.cord('mask', [V(-.085, .135, -.128), V(-.06, .17, -.138), V(-.03, .205, -.135), V(0, .235, -.126), V(.04, .27, -.108), V(.072, .292, -.07), V(.1, .295, -.012), V(.118, .27, .03)], .0062, cordage, 34); for (const s of SIDES) for (const y of [.084, .04]) f.cord('mask', [V(s * .1, y, -.072), V(s * .132, y + .012, -.03), V(s * .128, y + .02, .04)], .0062, cordage, 14);
        face.line(f, [[.012, .1], [.016, .05], [.024, .0]], .0032, steel, .001); face.line(f, [[.004, .078], [.05, .084], [.092, .092]], .0036, steel, .001); for (const s of SIDES) { f.stud('mask', face.at(s * .034, .078, .001), .0052, gold); f.stud('mask', face.at(s * .07, .012, .001), .005, gold); f.stud('mask', face.at(s * .012, .016, .002), .0062, pit); }
        f.cord('mask', curl(-.062, .118, .02, 1.3).map(([x, y]) => face.at(x, y, .001)), .0022, steel, 20); f.add('mask', new T.TorusGeometry(.022, .0052, 8, 26).rotateX(-.25).translate(0, -.036, -.2), steel); f.stud('mask', V(0, -.012, -.214), .0072, gold); dots(f, .118, .13, -.075);
      }};
  },
};
