import * as T from 'three';
import {both, type Volume, type XYZ} from './sculpt';
import {abs, blade, DARK, facing, laid, LENS, LIGHT, PI, pit, SECOND, SIDES, sin, smooth, V, type Cast} from './yautjaCast';
import type {Forge, Stuff} from './yautjaForge';

/** The masks of the great costumes: each one borrows the helmet of a people its wearer hunted. */
export type CrestId = 'arena-crest' | 'jackal' | 'steel-crown' | 'war-lacquer' | 'ram-horns' | 'sun-disc' | 'stag' | 'idol';
const {cos} = Math, open: Volume = {box: [0, .1, .13], half: [.3, .4, .1], round: 0, k: .012, cut: true};
const steel: Stuff = ['#84878d', .32, .72], gold: Stuff = ['#c39a45', .28, .8], brass: Stuff = ['#a27c3e', .36, .7], ivory: Stuff = ['#d8cba6', .5, 0], wood: Stuff = ['#6b5a45', .85, 0], cordage: Stuff = ['#5a4634', .92, 0], ember: Stuff = ['#d8180c', .2, 0];
/** Three red dots at the right temple. */
export const dots = (f: Forge, x: number, y: number, z: number) => { f.block('mask', [x - .006, y, z], [.012, .034, .03], ['#3a0d0a', .3, .2]); for (let i = 0; i < 3; i++) f.stud('mask', V(x + .002, y + (i ? .006 : -.007), z + (i === 1 ? .007 : i === 2 ? -.007 : 0)), .004, ember); };
export const ringOf = (f: Forge, at: T.Vector3, r: number, t: number, stuff: Stuff, face = V(0, 0, 1)) => f.add('mask', new T.TorusGeometry(r, t, 6, 18).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), face.clone().normalize())).translate(at.x, at.y, at.z), stuff);
/** A curl engraved or cast on a face. */
export const curl = (cx: number, cy: number, r: number, turns: number, from = 0, way = 1, n = 16) => Array.from({length: n + 1}, (_, i) => { const t = i / n, a = from + way * t * turns * PI * 2; return [cx + cos(a) * r * (1 - .82 * t), cy + sin(a) * r * (1 - .82 * t)] as const; });
/** A flat plume in the plane of the skull or beside it, `path` in y and z, `wide` along the way. */
export const fin = (f: Forge, x: number, path: readonly (readonly [y: number, z: number])[], wide: readonly number[], stuff: Stuff, thick = .016, lean = 0) => {
  const c = new T.CatmullRomCurve3(path.map(([y, z]) => V(0, y, z)));
  f.sheet('mask', (u, v, l) => { const p = c.getPoint(u), d = c.getTangent(u), k = u * (wide.length - 1), i = Math.min(wide.length - 2, Math.floor(k)), w = T.MathUtils.lerp(wide[i], wide[i + 1], k - i), q = v - .5; return V(x + lean * u + l - thick / 2, p.y + d.z * q * w, p.z - d.y * q * w); }, stuff, {rows: 14, cols: 6, thick, rim: .6});
};

export const crests: Record<CrestId, () => Cast> = {
  // The hunter of the arenas: a brim raised to a point over the brow and falling to the jaw, a tall blade of a crest that leans forward, and a face of pierced plates.
  'arena-crest': () => {
    const volumes: Volume[] = [{at: [0, .215, -.024], r: [.132, .134, .12], turn: [.3, 0, 0], k: .01}, {at: [0, .1, -.078], r: [.1, .09, .072], k: .02}, {at: [0, .01, -.09], r: [.074, .066, .058], k: .024},
      ...both([{at: [.045, .134, -.142], r: [.044, .038, .022], turn: [.1, -.3, 0], k: .006, tag: DARK}, {from: [.006, .098, -.158], to: [.096, .118, -.094], r0: .009, r1: .008, k: .004}, {at: [.068, .044, -.128], r: [.036, .034, .026], turn: [0, -.5, 0], k: .006}, {from: [.056, .008, -.138], to: [.094, .06, -.09], r0: .011, r1: .013, k: .006}, {box: [.032, .02, -.156], half: [.006, .046, .012], round: .003, k: .003}]),
      {box: [0, .022, -.15], half: [.034, .05, .014], round: .006, k: .006}, open];
    const face = facing(volumes);
    return {volumes, stuffs: {0: steel, [DARK]: ['#2b2c31', .34, .7]}, relief: (x, y) => y > .2 ? 0 : -.0008 * smooth(sin(x * 210 + 2 * sin(y * 90)) * sin(y * 190), .5, .95),
      extra: f => {
        // The brim.
        const edge = (a: number, out: number) => { const s = abs(a), y = .245 + .05 * Math.exp(-((a / .34) ** 2)) - .235 * smooth(s, .25, 1.75), r = .012 + out * (.074 + .034 * Math.exp(-((a / .3) ** 2)) - .022 * smooth(s, 1.1, 2)); return V(sin(a) * (.128 + r), y + out * (.016 * cos(a * .8) - .03 * smooth(s, .5, 1.6)), -.022 - cos(a) * (.112 + r)); };
        f.sheet('mask', (u, v, l) => edge((v * 2 - 1) * 1.95, u).add(V(0, l, 0)), steel, {rows: 7, cols: 60, thick: .009, rim: .9});
        for (const k of [1, .2]) f.cord('mask', Array.from({length: 33}, (_, i) => edge((i / 16 - 1) * 1.95, k).add(V(0, .006, 0))), k === 1 ? .0055 : .0036, steel, 70);
        // The crest, engraved on both sides, square at the tip.
        fin(f, 0, [[.31, -.05], [.4, -.052], [.48, -.075], [.55, -.125]], [.15, .098, .078, .062], steel, .024);
        for (const s of SIDES) { f.cord('mask', [V(s * .014, .33, -.105), V(s * .014, .41, -.092), V(s * .014, .5, -.115), V(s * .014, .55, -.152)], .004, steel, 20); f.cord('mask', [V(s * .014, .33, .012), V(s * .014, .41, -.012), V(s * .014, .49, -.05), V(s * .014, .55, -.1)], .004, steel, 20); for (const [y, z, r] of [[.37, -.05, .024], [.43, -.055, .019], [.49, -.085, .015]] as const) f.cord('mask', curl(z, y, r, 1.4, s).map(([q, h]) => V(s * .0135, h, q)), .0022, steel, 26); }
        f.block('mask', [0, .33, -.128], [.03, .04, .022], steel, [.3, 0, 0]);
        for (const s of SIDES) {
          // Curved plates over the temples.
          f.sheet('mask', (u, v, l) => { const a = -.5 + u * 2.3, q = (v - .5) * .05 * (1 - .75 * u); return V(s * (.142 + .066 * sin(u * PI * .85) + l), .25 + .085 * sin(a) + q * 1.5 * cos(a), .01 - .1 * u + .045 * cos(a) + q * .7); }, steel, {rows: 12, cols: 5, thick: .008, rim: .9});
          laid(f, curl(s * .062, .02, .032, 1.6, 0, s), .0036, ['#a4a7ab', .3, .75], .0025); laid(f, curl(s * .035, -.045, .02, 1.3, 1, -s), .003, ['#a4a7ab', .3, .75], .0025); laid(f, [[s * .015, .07], [s * .06, .075], [s * .1, .04]], .0036, ['#a4a7ab', .3, .75], .0025, 14);
          // Pierced domes in place of eyes: rings around dark holes, one amber light behind.
          for (const [dx, dy] of [[0, 0], [.021, .002], [-.021, .003], [.011, .02], [-.011, .021], [.011, -.018], [-.011, -.017], [.032, .017]] as const) { const p = face.at(s * (.046 + dx), .134 + dy, .001); ringOf(f, p, .0066, .0022, steel, V(s * -.35, .1, 1)); f.stud('mask', p, .0046, pit); }
          const eye = face.at(s * .07, .05, .0); ringOf(f, eye, .013, .0034, brass, V(s * -.5, 0, 1)); f.stud('mask', eye, .0085, ['#7a4a1e', .2, .3]);
          blade(f, [[s * .092, .036, -.1], [s * .1, -.012, -.125], [s * .078, -.046, -.158], [s * .046, -.052, -.186]], .02, steel, .5); blade(f, [[s * .1, .07, -.086], [s * .125, .058, -.1], [s * .138, .078, -.112]], .012, steel, .6);
          for (const y of [.055, .02, -.014]) f.stud('mask', face.at(s * .018, y), .0036, steel);
        }
        dots(f, .15, .205, -.05);
      }};
  },
  // The guardian of the tombs: a black muzzle drawn in gold, two tall ears, silver eyes and a stone on the brow.
  jackal: () => {
    const volumes: Volume[] = [{at: [0, .205, -.022], r: [.126, .142, .118], turn: [.26, 0, 0], k: .02}, {at: [0, .09, -.07], r: [.104, .1, .078], k: .03}, {from: [0, .11, -.118], to: [0, -.03, -.19], r0: .044, r1: .026, k: .024}, {box: [0, .035, -.172], half: [.02, .082, .02], round: .008, turn: [.46, 0, 0], k: .014}, {at: [0, -.03, -.09], r: [.07, .05, .06], k: .03},
      ...both([{at: [.056, .118, -.142], r: [.036, .0125, .03], turn: [0, -.35, .42], k: .005, cut: true, tag: LENS, sharp: true}]), {box: [0, -.15, -.1], half: [.2, .08, .2], round: 0, turn: [-.16, 0, 0], k: .01, cut: true}, open], face = facing(volumes);
    return {volumes, stuffs: {0: ['#16161a', .3, .45], [LENS]: ['#c3c9cc', .16, .5]}, relief: (x, y, z) => -.0005 * sin(x * 340) * sin(y * 330 + z * 200),
      extra: f => {
        // Around the eyes, down the muzzle, along the jaw.
        face.line(f, [[.014, .094], [.045, .122], [.082, .146], [.104, .17]], .0052, gold); face.line(f, [[.014, .094], [.04, .096], [.072, .112], [.1, .14]], .0044, gold); face.line(f, [[.012, .096], [.017, .05], [.02, .0], [.014, -.04]], .0036, gold); face.line(f, [[.026, .082], [.05, .05], [.052, .0], [.05, -.05]], .003, gold); face.line(f, [[.03, .083], [.075, .074], [.1, .08]], .003, gold); face.line(f, [[.01, .17], [.045, .2], [.075, .235]], .0036, gold);
        for (const s of SIDES) {
          const c = new T.CatmullRomCurve3([V(s * .082, .28, -.03), V(s * .094, .37, -.035), V(s * .102, .45, -.032), V(s * .104, .54, -.022)]);
          // Ears like the cut half of a horn, dark inside.
          f.sheet('mask', (u, v, l) => { const p = c.getPoint(u), w = .043 * (1 - u ** 1.7) + .001, a = (v - .5) * 2.5; return p.add(V(sin(a) * w * .85, 0, cos(a) * w * .9 - w * .4 + l)); }, ['#1a1a1f', .32, .45], {rows: 16, cols: 8, thick: .008, rim: 1.4});
          for (const q of [-1, 1]) f.cord('mask', Array.from({length: 9}, (_, i) => { const u = i / 8, w = .043 * (1 - u ** 1.7) + .001, p = c.getPoint(u); return p.add(V(sin(q * 1.25) * w * .85, 0, cos(1.25) * w * .9 - w * .4)); }), .0032, gold, 24);
          for (let i = 0; i < 6; i++) { const u = .12 + i * .11, w = .036 * (1 - u ** 1.7), p = c.getPoint(u); f.cord('mask', [p.clone().add(V(-w * .6, -.008, .012)), p.clone().add(V(0, 0, .022)), p.clone().add(V(w * .6, .008, .012))], .0018, ['#3a3a42', .4, .5], 6); }
          f.cord('mask', [V(s * .104, .17, -.11), V(s * .122, .215, -.075), V(s * .1, .27, -.055)], .0046, gold, 12);
        }
        f.cord('mask', [-.036, .0, .036].map(x => face.at(x, .245 + (x ? .035 : 0), .002)), .0038, gold, 12); f.cord('mask', [face.at(-.016, .3, .0), face.at(0, .19, .004), face.at(.016, .3, .0)], .0044, gold, 16);
        const gem = face.at(0, .262, .004); f.add('mask', new T.SphereGeometry(.013, 14, 10).scale(1, 1.35, .7).translate(gem.x, gem.y, gem.z), ['#6fa4c4', .1, .25]); ringOf(f, gem, .0165, .0036, gold, V(0, -.5, 1)); fin(f, 0, [[.3, -.13], [.335, -.105], [.352, -.06]], [.02, .026, .012], gold, .011);
        dots(f, .118, .15, -.09);
      }};
  },
  // The steel captain: a flat tall crown, a nose that falls like a spear point, and the jaw left free.
  'steel-crown': () => {
    const volumes: Volume[] = [{at: [0, .215, -.02], r: [.116, .135, .112], turn: [.2, 0, 0], k: .008}, {at: [0, .118, -.088], r: [.1, .05, .066], k: .02}, {box: [0, .262, -.084], half: [.043, .098, .026], round: .003, turn: [.36, 0, 0], k: .003}, ...both([{box: [.068, .25, -.066], half: [.036, .085, .024], round: .003, turn: [.36, -.7, .16], k: .003}, {box: [.036, .16, -.142], half: [.044, .013, .02], round: .003, turn: [0, -.42, .36], k: .003}]),
      ...both([{from: [.012, .138, -.166], to: [.108, .186, -.09], r0: .015, r1: .017, k: .008}, {from: [.018, .09, -.158], to: [.1, .108, -.09], r0: .0115, r1: .013, k: .008}, {from: [.096, .1, -.088], to: [.082, .008, -.098], r0: .018, r1: .008, k: .012}, {from: [.05, .08, -.14], to: [.052, .032, -.146], r0: .011, r1: .004, k: .008}, {at: [.056, .121, -.146], r: [.034, .0095, .03], turn: [0, -.35, .36], k: .004, cut: true, tag: LENS, sharp: true}]),
      {from: [0, .175, -.158], to: [0, .07, -.176], r0: .02, r1: .024, k: .004, flat: [1, 1, .6]}, {from: [0, .07, -.176], to: [0, -.05, -.176], r0: .024, r1: .005, k: .004, flat: [1, 1, .6]}, {at: [0, .01, -.12], r: [.062, .052, .06], k: .008, cut: true, tag: DARK}, open], face = facing(volumes);
    return {volumes, stuffs: {0: ['#8c9298', .26, .8], [LENS]: ['#1c0806', .1, .2], [DARK]: pit}, relief: (x, y, z) => .0009 * smooth(abs(sin(x * 60 + 4 * sin(y * 34 + 1) + z * 30)), .0, .08) - .0009,
      extra: f => {
        face.line(f, [[.01, .2], [.03, .235], [.004, .275]], .0032, ['#5f656b', .3, .8]);
        // The wearer's own tusks pass under the plate.
        for (const s of SIDES) { blade(f, [[s * .078, -.035, -.1], [s * .07, -.045, -.135], [s * .056, -.02, -.158], [s * .046, .024, -.166]], .0115, ivory, 1); f.stud('mask', V(s * .078, -.035, -.1), .015, ['#8f5f3e', .6, 0]); f.sheet('mask', (u, v, l) => V(s * (.112 + .012 * sin(u * PI) + l), .21 + .11 * u - .05 * v, -.075 + .085 * v + .03 * u), ['#6c7278', .3, .78], {rows: 6, cols: 5, thick: .009, rim: .8}); }
        for (let i = 0; i < 6; i++) f.spike('mask', V((i - 2.5) * .0095, .052, -.142), V(0, -1, -.05), .0036, .02, ivory);
        dots(f, .122, .165, -.075);
      }};
  },
  // Red lacquer: a helmet of dark steel with a gold crest and one great blue plume of steel, and a warrior's grimace for a mouth.
  'war-lacquer': () => {
    const red: Stuff = ['#7a1811', .3, .25], black: Stuff = ['#1d1f24', .28, .6];
    const volumes: Volume[] = [{at: [0, .222, -.02], r: [.136, .134, .124], turn: [.2, 0, 0], k: .01, tag: SECOND}, {at: [0, .098, -.078], r: [.1, .07, .072], k: .016}, {at: [0, .01, -.088], r: [.076, .072, .062], k: .024},
      ...both([{at: [.058, .052, -.136], r: [.03, .026, .02], k: .014}, {from: [.014, .13, -.158], to: [.098, .162, -.1], r0: .013, r1: .012, k: .01}, {from: [.018, .024, -.152], to: [.078, -.006, -.12], r0: .009, r1: .012, k: .008}, {at: [.053, .1, -.148], r: [.037, .012, .03], turn: [0, -.35, .34], k: .005, cut: true, tag: LENS, sharp: true}]),
      {from: [0, .11, -.166], to: [0, .046, -.182], r0: .012, r1: .017, k: .01}, {at: [0, -.012, -.156], r: [.045, .0135, .03], k: .005, cut: true, tag: DARK}, open], face = facing(volumes);
    return {volumes, stuffs: {0: red, [LENS]: ['#160605', .08, .1], [DARK]: pit, [SECOND]: black}, relief: (x, y) => y > .17 ? .0014 * smooth(abs(sin(Math.atan2(x, .001 + abs(y - .1)) * 9)), 0, .12) : 0,
      extra: f => {
        // Moustache and frame of gold, teeth of ivory.
        face.line(f, [[.008, .034], [.03, .03], [.056, .008], [.082, .02], [.092, .05]], .0052, gold); face.line(f, [[.016, .075], [.05, .078], [.088, .1]], .0034, gold); face.line(f, [[.0, -.05], [.036, -.044], [.07, -.014]], .0046, gold); f.cord('mask', curl(0, .045, .001, 1).map(([x, y]) => face.at(x, y)), .002, gold, 4); for (const s of SIDES) f.cord('mask', curl(s * .062, .052, .017, 1.3, 0, s).map(([x, y]) => face.at(x, y, .001)), .0028, gold, 22);
        for (let i = 0; i < 8; i++) f.spike('mask', V((i - 3.5) * .0098, .001, -.162 + .004 * abs(i - 3.5)), V(0, -1, 0), .0052, .02, ivory);
        // Peak, crest with two horns, and the plume that curls between them.
        f.sheet('mask', (u, v, l) => { const a = (v - .5) * 2.5; return V(sin(a) * (.13 + .035 * u), .186 - .028 * u + l + .012 * cos(a), -.02 - cos(a) * (.122 + .05 * u)); }, black, {rows: 4, cols: 26, thick: .008, rim: 1});
        f.sheet('mask', (u, v, l) => { const q = 2 * v - 1, s = q < 0 ? -1 : 1, w = abs(q); return V(s * w * (.1 + .012 * u), .196 + u * (.05 + .1 * smooth(w, .55, 1) ** 1.6) - .012 * w, -.158 + .062 * w * w - .012 * u - l); }, gold, {rows: 9, cols: 36, thick: .008, rim: .8});
        for (const s of SIDES) blade(f, [[s * .098, .24, -.108], [s * .124, .29, -.112], [s * .136, .345, -.1]], .013, gold, .5);
        f.stud('mask', V(0, .226, -.172), .014, ['#7a1610', .2, .2]);
        fin(f, 0, [[.215, -.165], [.29, -.162], [.36, -.12], [.41, -.035], [.405, .035]], [.012, .05, .07, .055, .012], ['#7f97ad', .24, .75], .02);
        // The neck guard: lames, one under the other, their front turned out.
        for (let i = 0; i < 4; i++) f.sheet('mask', (u, v, l) => { const s = v < .5 ? -1 : 1, a = (1 - abs(2 * v - 1)) * 2.05, turn = .95 + a * 1.06, r = .137 + .013 * i + .016 * u + l; return V(s * sin(turn) * r, .182 - i * .036 - u * .045, -.012 - cos(turn) * r * .95); }, i % 2 ? red : black, {rows: 3, cols: 44, thick: .006, rim: .9});
        for (const s of SIDES) { f.sheet('mask', (u, v, l) => V(s * (.142 + .055 * u + l), .135 + .055 * v + .03 * u, -.085 + .03 * u + .01 * v), black, {rows: 5, cols: 5, thick: .007, rim: 1}); ringOf(f, V(s * .172, .176, -.074), .012, .003, gold, V(s, .3, -.8)); }
        for (let i = 0; i < 9; i++) f.spike('mask', V((i - 4) * .006, .335, .045 + .004 * (i % 3)), V((i - 4) * .16, 1, .75 + .1 * (i % 3)), .0055, .13 + .02 * (i % 3), ['#5a1712', .7, 0], .2);
        dots(f, .137, .2, -.05);
      }};
  },
  // The raider of the fjords: a carved dome, golden plates over the eyes, a worn silver muzzle under a golden nose, and the horns of a ram.
  'ram-horns': () => {
    const silver: Stuff = ['#a9abaa', .4, .6], carved: Stuff = ['#3a444a', .36, .68];
    const volumes: Volume[] = [{at: [0, .222, -.026], r: [.134, .134, .12], turn: [.36, 0, 0], k: .006, tag: SECOND}, {at: [0, .1, -.078], r: [.106, .088, .072], k: .024}, {at: [0, .012, -.092], r: [.072, .07, .06], k: .034},
      ...both([{at: [.05, .108, -.15], r: [.046, .036, .017], turn: [0, -.4, .3], k: .005, tag: LIGHT}, {at: [.052, .104, -.158], r: [.033, .0095, .026], turn: [0, -.35, .34], k: .004, cut: true, tag: LENS, sharp: true}, {from: [.074, .05, -.12], to: [.098, .1, -.08], r0: .018, r1: .018, k: .014}]),
      {box: [0, .036, -.156], half: [.019, .062, .011], round: .006, k: .004, tag: LIGHT}, {at: [0, -.028, -.156], r: [.034, .022, .014], k: .006, tag: LIGHT}, open], face = facing(volumes);
    return {volumes, stuffs: {0: silver, [LENS]: ['#120d08', .08, .1], [SECOND]: carved, [LIGHT]: gold}, relief: (x, y) => y > .085 && y < .14 && abs(x) > .02 ? .0011 * smooth(abs(sin(Math.atan2(y - .1, abs(x) - .05) * 7)), 0, .25) : 0,
      extra: f => {
        // Bands of gold with their notches, knotwork between them.
        for (const y of [-.085, -.052]) laid(f, Array.from({length: 17}, (_, i) => { const x = (i / 8 - 1) * .108; return [x, y + 1.6 * x * x] as const; }), .0038, gold, .001, 40); for (let i = 0; i < 11; i++) { const x = (i - 5) * .019; laid(f, [[x - .004, -.078 + 1.6 * x * x], [x + .004, -.06 + 1.6 * x * x]], .0024, gold, .001, 4); }
        const cut: Stuff = ['#7c8a90', .3, .75]; for (const s of SIDES) { for (const [x, y, r] of [[.036, -.012, .027], [.082, .0, .024], [.05, .045, .024], [.02, .075, .018], [.082, .055, .017]] as const) laid(f, curl(s * x, y, r, 1.5, x * 40, s), .0024, cut, .0012, 26); laid(f, [[s * .006, -.045], [s * .012, .02], [s * .006, .1]], .003, cut, .001, 14); laid(f, [[s * .1, .06], [s * .062, .024], [s * .06, -.03], [s * .1, -.05]], .0026, cut, .001, 16); }
        for (let i = 0; i < 4; i++) face.line(f, [[.004, .075 - i * .03], [.013, .067 - i * .03], [.004, .058 - i * .03]], .0018, brass); face.line(f, [[.016, .128], [.05, .148], [.092, .134]], .0032, gold);
        for (const s of SIDES) {
          // A socket of gold like a leaf around each horn, which rolls out, back and up.
          f.sheet('mask', (u, v, l) => { const a = (v - .5) * 3.1, r = .05 * (1 - .72 * abs(u - .42) ** 1.4 * 2.2); return V(s * (.142 + .03 * sin(u * PI) + .02 * u + sin(a) * r * .95), .07 + .3 * u, -.1 - .024 * cos(a) + .035 * abs(sin(a)) + .02 * u - l); }, gold, {rows: 14, cols: 10, thick: .008, rim: .7});
          const c = new T.CatmullRomCurve3([V(s * .12, .22, -.03), V(s * .185, .24, -.03), V(s * .235, .3, -.035), V(s * .238, .375, -.055), V(s * .195, .42, -.085)]), g = new T.TubeGeometry(c, 40, 1, 12), p = g.getAttribute('position'), o = V(0, 0, 0), v = V(0, 0, 0);
          for (let i = 0; i <= 40; i++) { c.getPointAt(i / 40, o); const r = .036 * (1 - (i / 40) ** 1.6 * .95) * (1 + .07 * sin(i * 1.55)); for (let j = 0; j < 13; j++) { v.fromBufferAttribute(p, i * 13 + j).sub(o).multiplyScalar(r).add(o); p.setXYZ(i * 13 + j, v.x, v.y, v.z); } }
          g.computeVertexNormals(); f.add('mask', g, ['#b7ab90', .55, 0]); f.spike('mask', V(s * .056, .34, -.09), V(s * .5, 1, -.4), .012, .05, ivory);
        }
        for (const x of [-.022, -.007, .007, .022]) { const p = face.at(x, -.045); ringOf(f, p.clone().add(V(0, -.008, -.002)), .006, .0016, silver, V(1, 0, .4)); f.spike('mask', p.clone().add(V(0, -.013, -.002)), V(0, -1, 0), .003, .022, silver); }
        dots(f, .124, .12, -.075);
      }};
  },
  // The queen of the river: one tall smooth plate of blue steel with a long nose, a golden disc on the brow, and feathered horns that close above it.
  'sun-disc': () => {
    const volumes: Volume[] = [{at: [0, .232, -.028], r: [.128, .165, .118], turn: [.16, 0, 0], k: .02}, {at: [0, .1, -.078], r: [.108, .1, .07], k: .04}, {from: [.0, .06, -.1], to: [0, -.075, -.128], r0: .062, r1: .03, k: .035}, {box: [0, .03, -.158], half: [.02, .115, .012], round: .008, turn: [-.06, 0, 0], k: .01},
      ...both([{from: [.02, .148, -.155], to: [.102, .13, -.1], r0: .01, r1: .012, k: .014}, {at: [.058, .106, -.148], r: [.036, .0125, .032], turn: [0, -.35, .3], k: .004, cut: true, tag: LENS, sharp: true}]), open], face = facing(volumes);
    return {volumes, stuffs: {0: ['#8592a2', .3, .6], [LENS]: ['#0a0a0c', .08, .1]}, relief: (x, y, z) => .0007 * smooth(sin(x * 90 + 5 * sin(y * 40)) * sin(y * 70 + z * 60), .75, 1),
      extra: f => {
        face.line(f, [[.022, .088], [.05, .118], [.09, .13]], .0036, gold); face.line(f, [[.022, .088], [.056, .092], [.092, .122]], .0032, gold); face.line(f, [[.022, .15], [.021, .09], [.021, .0], [.017, -.08]], .003, gold); face.line(f, [[.01, .168], [.05, .162], [.1, .14]], .0034, gold); face.line(f, [[.026, .08], [.05, .02], [.046, -.06]], .0024, brass);
        // The disc: a sun, two wings, a scarab.
        const at = face.at(0, .292, .008), turn = new T.Quaternion().setFromEuler(new T.Euler(.42, 0, 0)), on = (x: number, y: number, z = -.008) => V(x, y, z).applyQuaternion(turn).add(at);
        f.add('mask', new T.SphereGeometry(.068, 28, 14).scale(1, 1, .2).applyQuaternion(turn).translate(at.x, at.y, at.z), ['#a8803c', .3, .8]);
        for (const [r, t] of [[.069, .0055], [.052, .0026]] as const) f.add('mask', new T.TorusGeometry(r, t, 8, 44).applyQuaternion(turn).translate(...on(0, 0, -.004).toArray()), gold);
        f.add('mask', new T.SphereGeometry(.014, 14, 10).scale(1, 1.25, .8).applyQuaternion(turn).translate(...on(0, -.012, -.013).toArray()), gold); f.add('mask', new T.SphereGeometry(.0095, 12, 8).translate(...on(0, .021, -.013).toArray()), ['#c46a2a', .15, .2]);
        for (const s of SIDES) { for (let i = 0; i < 5; i++) f.cord('mask', [on(s * .014, -.006 - i * .003, -.012), on(s * (.034 - i * .002), .012 - i * .008, -.012), on(s * (.046 - i * .003), .008 - i * .012, -.01)], .0019, gold, 8); for (let i = 0; i < 3; i++) f.cord('mask', [on(s * .01, -.008 - i * .009, -.014), on(s * .02, -.022 - i * .008, -.012)], .0015, gold, 4);
          f.cord('mask', [face.at(s * .012, .195, .004), face.at(s * .05, .225, .006), face.at(s * .083, .28, .008), face.at(s * .08, .325, .01)], .0072, gold, 24); { const p = face.at(s * .08, .32, .01); blade(f, [[p.x, p.y, p.z], [s * .078, .37, p.z + .006], [s * .088, .415, p.z + .014], [s * .108, .445, p.z + .02]], .0095, gold, 1); } }
        fin(f, 0, [[.215, -.17], [.2, -.176], [.178, -.172]], [.03, .02, .006], gold, .022);
        // Horns of feathers.
        for (const s of SIDES) {
          const c = new T.CatmullRomCurve3([V(s * .118, .07, -.035), V(s * .152, .17, -.03), V(s * .165, .28, -.025), V(s * .152, .38, -.03), V(s * .1, .47, -.04)]), wide = (u: number) => .03 + .034 * sin(Math.min(1, u * 1.25) * PI * .8) - .054 * smooth(u, .5, 1);
          f.sheet('mask', (u, v, l) => { const p = c.getPoint(u), d = c.getTangent(u), q = v - .15; return V(p.x - d.y * q * wide(u) * -s * 1.2, p.y - d.x * s * q * wide(u) * 1.2, p.z + .03 * v - l - .0035 * abs(sin(u * 66))); }, ['#a8884e', .34, .7], {rows: 66, cols: 6, thick: .009, rim: .8});
          for (const v of [0, 1]) f.cord('mask', Array.from({length: 15}, (_, i) => { const u = i / 14, p = c.getPoint(u), d = c.getTangent(u), q = v - .15; return V(p.x - d.y * q * wide(u) * -s * 1.2, p.y - d.x * s * q * wide(u) * 1.2, p.z + .03 * v - .008); }), .0045, gold, 40);
          for (let i = 0; i < 3; i++) f.add('mask', new T.CylinderGeometry(.017, .017, .036, 14).translate(s * .122, .045 - i * .0, -.02 + i * .036), i % 2 ? gold : brass);
        }
        dots(f, .13, .15, -.075);
      }};
  },
  // The hermit of the woods: the skull of a stag, branches for antlers, everything held by cord.
  stag: () => {
    const volumes: Volume[] = [{at: [0, .225, -.024], r: [.126, .13, .115], turn: [.3, 0, 0], k: .02}, {at: [0, .128, -.09], r: [.108, .066, .068], k: .03}, {from: [0, .1, -.13], to: [0, -.05, -.168], r0: .05, r1: .024, k: .03},
      ...both([{at: [.064, .126, -.142], r: [.036, .026, .036], turn: [0, -.5, .32], k: .008, cut: true, tag: LENS}, {from: [.028, .165, -.152], to: [.1, .168, -.092], r0: .012, r1: .013, k: .014}, {from: [.098, .13, -.09], to: [.066, .058, -.13], r0: .013, r1: .01, k: .012}, {from: [.05, .07, -.138], to: [.032, -.06, -.158], r0: .0135, r1: .008, k: .012}, {at: [.05, .035, -.16], r: [.012, .032, .024], turn: [0, 0, .25], k: .006, cut: true, tag: DARK}]),
      {from: [0, .062, -.18], to: [0, -.012, -.19], r0: .0085, r1: .018, k: .006, cut: true, tag: DARK}, {from: [0, .345, -.1], to: [0, .1, -.178], r0: .0022, r1: .002, k: .002, cut: true, tag: DARK}, {at: [.022, -.085, -.17], r: [.013, .03, .03], k: .006, cut: true}, {at: [-.02, -.082, -.17], r: [.01, .024, .03], k: .006, cut: true}, open];
    return {volumes, stuffs: {0: ['#b9ab8a', .68, 0], [LENS]: ['#3b3a37', .5, .4], [DARK]: ['#1a130d', .8, 0]},
      relief: (x, y, z) => { const a = sin(x * 70 + 3.4 * sin(y * 31 + 2) + z * 24) + sin(y * 52 + 3 * sin(x * 47)); return .0017 * (1 - smooth(abs(a), 0, .1)) + .0008 * sin(x * 260) * sin(y * 90); },
      extra: f => {
        const twig = (s: number, pts: XYZ[], r: number) => { blade(f, pts.map(([x, y, z]): XYZ => [s * x, y, z]), r, wood, 1); };
        // A mesh behind the sockets.
        for (const s of SIDES) for (let i = -3; i <= 3; i++) for (const k of [-1, 1]) f.cord('mask', [V(s * (.064 + i * .009 - .012), .126 - k * .02 + i * .003, -.128 - .002 * i), V(s * (.064 + i * .009 + .012), .126 + k * .02 + i * .003, -.122)], .0009, ['#8a877f', .4, .5], 2);
        // Not two sides alike: the right branch is broken and tied again.
        for (const s of SIDES) {
          const k = s > 0 ? 1 : .94, up = s > 0 ? .02 : 0;
          twig(s, [[.085, .23, -.06], [.135, .285, -.07], [.21 * k, .325 + up, -.075], [.285 * k, .39 + up, -.08], [.33 * k, .49 + up, -.09]], .0215); twig(s, [[.21 * k, .325 + up, -.075], [.262, .318, -.1], [.292, .28, -.115], [.28, .225, -.118]], .0125); twig(s, [[.262, .318, -.1], [.3, .335, -.12], [.335, .328, -.128]], .008); twig(s, [[.285 * k, .39 + up, -.08], [.255, .44, -.085], [.262, .5, -.08]], .011); twig(s, [[.14, .29, -.07], [.13, .345, -.08], [.15, .385, -.085]], .01); twig(s, [[.32 * k, .455 + up, -.088], [.365, .47, -.09], [.38, .52, -.085]], .008); twig(s, [[.092, .2, -.06], [.118, .13, -.07], [.112, .06, -.11], [.125, .0, -.15], [.152, .01, -.182]], .0145);
          for (let i = 0; i < 9; i++) { const t = i / 8; f.add('mask', new T.TorusGeometry(.0225 - .003 * t, .0032, 5, 14).rotateY(PI / 2).rotateZ(.75 + .3 * sin(i * 2)).translate(s * (.104 + .085 * t), .254 + .062 * t, -.066 - .008 * t), cordage); }
          for (let i = 0; i < 5; i++) f.add('mask', new T.TorusGeometry(.0165, .0026, 5, 12).rotateY(PI / 2).rotateZ(.9).translate(s * (.262 + i * .007) * k, .372 + i * .008 + up, -.079), cordage);
          f.cord('mask', [V(s * .15, .385, -.085), V(s * .2, .39, -.086), V(s * .262, .5, -.08)], .0022, cordage, 14); f.cord('mask', [V(s * .15, .385, -.085), V(s * .08, .395, -.08), V(0, .43, -.075)], .0022, cordage, 14); f.cord('mask', [V(s * .28, .225, -.118), V(s * .282, .19, -.118), V(s * .276, .16, -.118)], .0018, cordage, 6); f.spike('mask', V(s * .276, .163, -.118), V(0, -1, 0), .005, .03, ivory);
        }
        twig(1, [[0, .34, -.085], [.003, .4, -.078], [0, .47, -.075]], .008); f.cord('mask', [V(-.042, .425, -.076), V(0, .418, -.082), V(.042, .43, -.076)], .005, wood, 6); for (const x of [-.042, .042]) f.spike('mask', V(x, .425, -.076), V(x * 3, 1, 0), .0045, .026, wood);
        for (let i = 0; i < 6; i++) f.spike('mask', V((i - 2.5) * .0105, -.055 + .003 * (i % 2), -.165), V((i - 2.5) * .06, -1, -.1), .0042, .02 + .006 * (i % 3), ivory);
        dots(f, .083, .2, -.13);
      }};
  },
  // The idol: carved bronze gone pale, a wide crown rolled at its ends, white eyes and a grimace full of fangs.
  idol: () => {
    const cast: Stuff = ['#b3a68a', .42, .35], deep: Stuff = ['#6d5c43', .5, .45];
    const volumes: Volume[] = [{at: [0, .215, -.024], r: [.13, .13, .118], turn: [.3, 0, 0], k: .014}, {at: [0, .282, -.05], r: [.168, .066, .078], turn: [.35, 0, 0], k: .03}, {at: [0, .1, -.08], r: [.1, .08, .07], k: .02}, {at: [0, .018, -.092], r: [.072, .066, .058], k: .026},
      ...both([{from: [.008, .136, -.17], to: [.07, .15, -.148], r0: .014, r1: .015, k: .008}, {from: [.07, .15, -.148], to: [.112, .196, -.09], r0: .015, r1: .009, k: .01}, {at: [.05, .106, -.148], r: [.032, .015, .02], turn: [0, -.3, .3], k: .005, tag: LENS}, {from: [.02, .083, -.162], to: [.092, .1, -.112], r0: .008, r1: .009, k: .005}, {at: [.066, .048, -.13], r: [.03, .024, .022], k: .012}, {from: [.02, .036, -.164], to: [.078, .004, -.122], r0: .0085, r1: .011, k: .006}, {from: [.024, -.044, -.15], to: [.074, -.01, -.11], r0: .012, r1: .012, k: .01}]),
      {at: [0, .066, -.178], r: [.026, .017, .016], k: .008}, ...both([{at: [.01, .06, -.19], r: [.0055, .005, .01], k: .002, cut: true, tag: DARK}]), {at: [0, -.006, -.156], r: [.05, .024, .026], k: .006, cut: true, tag: DARK}, open], face = facing(volumes);
    return {volumes, stuffs: {0: cast, [LENS]: ['#dfe6e6', .16, .1], [DARK]: ['#1b130d', .7, 0]}, relief: (x, y, z) => .0012 * smooth(abs(sin(Math.hypot(x, (y - .23) * 1.1, z + .14) * 150)), 0, .3) * (y > .2 ? 1 : .3),
      extra: f => {
        // Crown.
        for (const s of SIDES) { blade(f, [[s * .12, .25, -.06], [s * .172, .272, -.06], [s * .184, .325, -.055], [s * .148, .358, -.055]], .026, cast, .75); laid(f, curl(s * .072, .045, .034, 1.8, PI / 2 + s * .6, -s), .0038, deep, .008, 30); laid(f, curl(s * .1, -.03, .022, 1.5, 1, s), .003, deep, .004, 22); face.line(f, [[.02, .175], [.06, .195], [.1, .23]], .0036, deep, .002); }
        f.cord('mask', [V(-.05, .345, -.05), V(-.02, .385, -.045), V(0, .4, -.042), V(.02, .385, -.045), V(.05, .345, -.05)], .011, cast, 20); for (const x of [-.013, 0, .013]) f.stud('mask', V(x, .415 - abs(x) * .5, -.042), .0095, cast);
        const o = face.at(0, .235, .002); ringOf(f, o, .026, .0045, cast, V(0, -.45, 1)); ringOf(f, o, .017, .0025, deep, V(0, -.45, 1)); f.cord('mask', curl(0, .235, .013, 1.6).map(([x, y]) => face.at(x, y, .002)), .0024, cast, 24); f.stud('mask', face.at(0, .19, .002), .0095, cast);
        // Fangs: four long ones, short ones between.
        for (const s of SIDES) { f.spike('mask', V(s * .032, .022, -.158), V(s * .05, -1, -.15), .0072, .056, ivory); f.spike('mask', V(s * .042, -.03, -.142), V(s * -.05, 1, -.25), .0062, .04, ivory); for (let i = 0; i < 2; i++) f.spike('mask', V(s * (.007 + i * .012), .02, -.166), V(0, -1, -.05), .0046, .022, ivory); }
        // Rings along the ears.
        for (const s of SIDES) for (let i = 0; i < 4; i++) f.stud('mask', V(s * (.112 - i * .005), .11 - i * .032, -.065 - i * .004), .0105 - i * .001, cast);
        dots(f, .124, .165, -.075);
      }};
  },
};
