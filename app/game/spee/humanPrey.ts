import * as T from 'three';
import {both, Sculpture, type Volume, type XYZ} from './sculpt';
import {Forge, gearMaterial, type Stuff} from './yautjaForge';
import {JOINT, joints, restFrames, weigh} from './yautjaBody';

/** The armed people of the reserves, after the three figures of the 2D game: the raider in brown leather under red and white
 * plates, the militia veteran in olive with a radio on the back, the marksman under a sand hood. Same joints as the
 * hunters, so that they walk, fall and bend with the same hands. */
export type HumanLook = 'raider' | 'marine' | 'sniper';
const WIDE = .285, V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), {PI} = Math;
type Wardrobe = {coat: Stuff; legs: Stuff; boot: Stuff; glove: Stuff; skin: Stuff; mask: Stuff; plate: Stuff; edge: Stuff; belt: Stuff; pouch: Stuff; hair: Stuff};
const steel: Stuff = ['#3a3c3d', .42, .85], dark: Stuff = ['#1c1d1e', .55, .5], wood: Stuff = ['#4a2f1c', .6, 0], bright: Stuff = ['#b9b6ab', .35, .9];
const WEAR: Record<HumanLook, Wardrobe> = {
  raider: {coat: ['#4d2f1e', .72, 0], legs: ['#46301f', .86, 0], boot: ['#4c3a25', .7, 0], glove: ['#38241a', .7, 0], skin: ['#8f6145', .6, 0], mask: ['#23261f', .9, 0], plate: ['#6f2a1e', .62, .22], edge: ['#9d9584', .66, .18], belt: ['#5d4a31', .7, 0], pouch: ['#6d5b3d', .85, 0], hair: ['#1d1410', .7, 0]},
  marine: {coat: ['#4b4c44', .9, 0], legs: ['#50514b', .9, 0], boot: ['#4d4029', .72, 0], glove: ['#26251f', .8, 0], skin: ['#99694b', .58, 0], mask: ['#4b4c44', .9, 0], plate: ['#4a4f31', .72, .12], edge: ['#3b4028', .74, .12], belt: ['#3e422b', .8, 0], pouch: ['#4b5033', .86, 0], hair: ['#2a1c12', .7, 0]},
  sniper: {coat: ['#75633f', .92, 0], legs: ['#7a6844', .92, 0], boot: ['#6a5332', .78, 0], glove: ['#2b241a', .8, 0], skin: ['#1f1b17', .85, 0], mask: ['#1b1815', .88, 0], plate: ['#8a744c', .76, .08], edge: ['#75613e', .7, .1], belt: ['#6b5532', .8, 0], pouch: ['#8b7143', .88, 0], hair: ['#8f7a50', .92, 0]},
};
const TRUNK: Volume[] = [
  {at: [0, .49, .012], r: [.2, .235, .135], k: .02}, {at: [0, .25, .006], r: [.178, .22, .13], k: .09}, {at: [0, .04, .008], r: [.172, .125, .132], k: .07, tag: 1},
  {from: [-.23, .625, .015], to: [.23, .625, .015], r0: .078, r1: .078, k: .07}, {from: [0, .66, .025], to: [0, .79, .005], r0: .11, r1: .082, k: .05}, {from: [0, .745, .006], to: [0, .785, -.002], r0: .098, r1: .1, flat: [1, 1, 1.06], k: .012},
  // The hem of the coat over the belt line.
  {from: [0, .075, .006], to: [0, .15, .004], r0: .184, r1: .176, flat: [1, 1, .79], k: .02},
];
const upperArm = (): Volume[] => [{at: [0, -.02, .004], r: [.092, .105, .088]}, {from: [0, -.02, .004], to: [0, -.37, .006], r0: .08, r1: .063, k: .05}, {at: [0, -.15, -.022], r: [.056, .1, .05], k: .04}];
const foreArm = (): Volume[] => [{at: [0, 0, .004], r: [.066, .066, .066]}, {from: [0, -.01, .002], to: [0, -.31, -.004], r0: .066, r1: .046, k: .03}, {from: [0, -.27, -.003], to: [0, -.325, -.005], r0: .053, r1: .05, k: .008}];
const thigh = (s: number): Volume[] => [{at: [-s * .02, -.02, .03], r: [.108, .125, .118], tag: 1}, {from: [0, -.03, .004], to: [0, -.44, .002], r0: .104, r1: .082, k: .06, tag: 1}, {box: [s * .108, -.24, 0], half: [.018, .062, .05], round: .012, k: .018, tag: 1}];
const shin = (): Volume[] => [{at: [0, 0, -.004], r: [.082, .08, .086], tag: 1}, {from: [0, -.01, .002], to: [0, -.24, .01], r0: .08, r1: .078, k: .03, tag: 1}, {at: [0, -.13, .035], r: [.062, .1, .055], k: .04, tag: 1}, {from: [0, -.225, .008], to: [0, -.43, .008], r0: .066, r1: .06, k: .008, tag: 2}, {from: [0, -.215, .008], to: [0, -.232, .008], r0: .074, r1: .074, k: .006, tag: 2}];
const foot = (): Volume[] => [{at: [0, 0, .012], r: [.063, .07, .072], tag: 2}, {from: [0, -.018, .02], to: [0, -.034, -.13], r0: .056, r1: .047, flat: [1, .92, 1], k: .04, tag: 2}, {at: [0, -.03, -.145], r: [.056, .042, .062], k: .02, tag: 2}, {box: [0, -.063, -.045], half: [.047, .008, .125], round: .008, k: .006, tag: 2}, {box: [0, -.058, .055], half: [.042, .014, .032], round: .006, k: .006, tag: 2}];
/** A gloved hand closed around a grip, in the space of the forearm. The palm looks inward. */
const fist = (s: number): Volume[] => [
  {from: [0, -.32, -.004], to: [0, -.375, -.006], r0: .038, r1: .04, flat: [.8, 1, 1], k: .02, tag: 3}, {box: [s * .006, -.4, -.004], half: [.014, .036, .034], round: .014, k: .02, tag: 3},
  ...[-.036, -.013, .01, .031].flatMap((z, i): Volume[] => [{from: [s * .008, -.432, z], to: [-s * .018, -.462 + Math.abs(i - 1) * .004, z], r0: .0155, r1: .0145, k: .008, tag: 3}, {from: [-s * .018, -.462 + Math.abs(i - 1) * .004, z], to: [-s * .046, -.436, z], r0: .0145, r1: .013, k: .004, tag: 3}]),
  {from: [-s * .004, -.372, -.034], to: [-s * .034, -.41, -.05], r0: .0175, r1: .0145, k: .01, tag: 3}, {from: [-s * .034, -.41, -.05], to: [-s * .05, -.436, -.036], r0: .0145, r1: .0125, k: .004, tag: 3}];

const hash = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = (t: number) => t * t * (3 - 2 * t), u = e(x - i), v = e(y - j), w = e(z - k), m = T.MathUtils.lerp, h = (a: number, b: number, c: number) => hash(i + a, j + b, k + c); return m(m(m(h(0, 0, 0), h(1, 0, 0), u), m(h(0, 1, 0), h(1, 1, 0), u), v), m(m(h(0, 0, 1), h(1, 0, 1), u), m(h(0, 1, 1), h(1, 1, 1), u), v), w); };
/** Creases of thick cloth, deeper where a limb bends. */
const folds = (x: number, y: number, z: number) => { const bend = Math.exp(-(((y + .45) / .1) ** 2)) + .8 * Math.exp(-(((y - .2) / .13) ** 2)) + .7 * Math.exp(-(((y - .36) / .08) ** 2)) * Number(Math.abs(x) > .3); return (noise(x * 13, y * 34 + 6 * noise(x * 7, y * 5, z * 7), z * 13) - .5) * (.007 + .012 * bend); };

const wardrobe = new Map<HumanLook, {cloth: T.BufferGeometry; gear: Map<string, T.BufferGeometry>; gun: T.BufferGeometry}>();
/** Bare metal and the second paint come through where a plate was scraped. */
function worn(g: T.BufferGeometry, from: string, to: string, share: number) {
  const p = g.getAttribute('position'), c = g.getAttribute('color'), a = new T.Color(from), b = new T.Color(to), v = new T.Color(), hsl = {h: 0, s: 0, l: 0}, base = {h: 0, s: 0, l: 0}; a.getHSL(base);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(c, i).getHSL(hsl); if (Math.abs(hsl.h - base.h) > .02 || Math.abs(hsl.s - base.s) > .16) continue; const n = noise(p.getX(i) * 21 + 5, p.getY(i) * 26, p.getZ(i) * 21) * .65 + noise(p.getX(i) * 60, p.getY(i) * 60, p.getZ(i) * 60) * .35; if (n > 1 - share) { v.lerp(b, Math.min(1, (n - 1 + share) * 14) * .92); c.setXYZ(i, v.r, v.g, v.b); } }
}
const box = (x: number, y0: number, y1: number, z: number) => new T.Box3(V(-x, y0, -z), V(x, y1, z));

function face(f: Forge, w: Wardrobe, look: HumanLook) {
  // The head on the joint of the neck: the chin ahead, the crown at .33.
  const head: Volume[] = [
    {from: [0, -.05, .014], to: [0, .07, .004], r0: .07, r1: .064, tag: 4}, {at: [0, .205, .012], r: [.092, .115, .118], k: .03, tag: 4}, {at: [0, .13, -.03], r: [.073, .09, .078], k: .05, tag: 4}, {at: [0, .058, -.066], r: [.036, .026, .034], k: .045, tag: 4},
    ...both([{at: [.046, .118, -.06], r: [.03, .026, .03], k: .03, tag: 4}, {at: [.094, .152, .008], r: [.012, .032, .02], turn: [0, .25, .1], k: .008, tag: 4}, {at: [.036, .172, -.112], r: [.021, .015, .018], cut: true, k: .016}, {at: [.036, .194, -.1], r: [.034, .011, .018], turn: [0, -.2, -.1], k: .016, tag: 4}, {at: [.062, .06, -.02], r: [.022, .028, .034], k: .04, tag: 4}]),
    {from: [0, .176, -.104], to: [0, .128, -.13], r0: .011, r1: .016, k: .014, tag: 4}, {at: [.013, .124, -.12], r: [.011, .009, .012], k: .008, tag: 4}, {at: [-.013, .124, -.12], r: [.011, .009, .012], k: .008, tag: 4},
    {at: [0, .094, -.104], r: [.027, .008, .016], k: .008, tag: 5}, {at: [0, .082, -.102], r: [.023, .009, .015], k: .008, tag: 5},
  ];
  const cell = .0072, area = new T.Box3(V(-.16, -.1, -.2), V(.16, .37, .2)), lips: Stuff = look === 'sniper' ? w.skin : ['#7a4a3a', .55, 0];
  f.cast('neck', head, {0: w.skin, 4: w.skin, 5: lips}, cell, area);
  if (look !== 'sniper') for (const s of [-1, 1]) {
    f.add('neck', new T.SphereGeometry(.0145, 14, 10).translate(s * .035, .1695, -.0905), ['#b5aa9b', .22, 0]); f.add('neck', new T.SphereGeometry(.0072, 12, 8).scale(1, 1, .45).translate(s * .035, .1685, -.1038), ['#20150e', .12, 0]);
    // Lids: half shells over the eye, the upper one lower than fear would have it.
    f.add('neck', new T.SphereGeometry(.0162, 16, 8, 0, PI * 2, 0, PI * .5).rotateX(-.28).translate(s * .035, .1715, -.0902), w.skin); f.add('neck', new T.SphereGeometry(.0158, 16, 8, 0, PI * 2, PI * .62, PI * .38).rotateX(.2).translate(s * .035, .1695, -.0902), w.skin);
  }
  if (look === 'raider') {
    // Cropped hair, brows, and a dark cloth over nose and mouth, tied behind.
    f.cast('neck', [{at: [0, .232, .024], r: [.098, .104, .118], tag: 6}, {at: [0, .275, -.05], r: [.066, .042, .056], k: .02, tag: 6}, {box: [0, .13, -.12], half: [.2, .087, .068], round: .01, cut: true, k: .012}, {box: [0, .02, 0], half: [.3, .11, .3], round: .01, cut: true, k: .02}], w.hair, .008, area, (x, y, z) => (noise(x * 70, y * 40, z * 70) - .5) * .02);
    for (const s of [-1, 1]) f.block('neck', [s * .037, .2, -.113], [.046, .0085, .014], w.hair, [0, s * -.3, s * .1]);
    f.cast('neck', [{at: [0, .125, -.028], r: [.085, .05, .098], tag: 6}, {at: [0, .075, -.03], r: [.08, .07, .09], k: .03, tag: 6}, {from: [0, .13, -.115], to: [0, .08, -.115], r0: .026, r1: .03, k: .03, tag: 6}, {from: [0, .0, .01], to: [0, -.05, .012], r0: .094, r1: .11, k: .05, tag: 6}], w.mask, .0085, area, (x, y, z) => (noise(x * 20, y * 60, z * 20) - .5) * .014);
  } else if (look === 'marine') {
    const shell: Volume[] = [{at: [0, .222, .012], r: [.13, .128, .152], tag: 6}, {at: [0, .19, .035], r: [.128, .1, .138], k: .02, tag: 6}, {box: [0, .096, -.11], half: [.2, .1, .11], round: .012, cut: true, k: .01}, {box: [0, .02, 0], half: [.3, .092, .3], round: .008, cut: true, k: .01}, {at: [0, .19, 0], r: [.106, .118, .126], cut: true, k: .004}];
    f.cast('neck', shell, w.plate, .0082, new T.Box3(V(-.17, .06, -.2), V(.17, .38, .22)));
    for (const s of [-1, 1]) f.block('neck', [s * .036, .197, -.112], [.044, .009, .012], w.hair, [0, s * -.3, s * .1]);
    f.add('neck', new T.TorusGeometry(.128, .008, 6, 30, PI * 1.05).rotateX(PI / 2).rotateY(PI * 1.02 / 2 + PI / 2).scale(1, 1, 1.16).translate(0, .213, .008), w.edge);
    // Band, side rails, chin strap, short beard.
    f.block('neck', [0, .27, -.138], [.07, .034, .02], dark, [.35, 0, 0]);
    for (const s of [-1, 1]) { f.block('neck', [s * .134, .215, .01], [.014, .036, .1], w.edge); f.cord('neck', [V(s * .107, .15, -.02), V(s * .092, .08, -.05), V(s * .035, .03, -.082), V(0, .026, -.09)], .006, w.belt); }
    f.cast('neck', [{at: [0, .068, -.05], r: [.07, .045, .062], tag: 6}, {box: [0, .13, -.06], half: [.1, .034, .1], round: .01, cut: true, k: .01}], w.hair, .008, area, (x, y, z) => (noise(x * 120, y * 90, z * 120) - .5) * .012);
  } else {
    // The hood stands off the head and falls on the shoulders; goggles over a dark balaclava.
    f.cast('neck', [{at: [0, .2, .024], r: [.13, .15, .15], tag: 6}, {at: [0, .29, .03], r: [.1, .08, .12], k: .05, tag: 6}, {from: [0, .06, .03], to: [0, -.07, .035], r0: .12, r1: .175, flat: [1, 1, .84], k: .06, tag: 6}, {at: [0, .165, -.12], r: [.088, .118, .13], cut: true, k: .018}, {at: [0, .18, .01], r: [.107, .128, .122], cut: true, k: .004}], w.hair, .0088, new T.Box3(V(-.24, -.13, -.22), V(.24, .4, .24)), (x, y, z) => (noise(x * 16, y * 30, z * 16) - .5) * .02);
    f.cast('neck', [{box: [0, .176, -.112], half: [.07, .026, .02], round: .014, tag: 6}, {at: [0, .15, -.13], r: [.016, .012, .02], cut: true, k: .01}], dark, .0075, area);
    f.add('neck', new T.SphereGeometry(1, 22, 12).scale(.064, .021, .026).translate(0, .179, -.127), ['#3f6a80', .1, .6]);
    for (const s of [-1, 1]) f.cord('neck', [V(s * .078, .178, -.095), V(s * .104, .182, -.03), V(s * .106, .186, .04)], .009, dark, 10);
  }
}
/** Weapons, along −z from the grip of the right hand. The left hand holds `fore`. */
export const holdOf: Record<HumanLook, {fore: XYZ; muzzle: XYZ}> = {raider: {fore: [0, .012, -.33], muzzle: [0, .062, -.66]}, marine: {fore: [0, .0, -.33], muzzle: [0, .068, -.62]}, sniper: {fore: [0, .015, -.36], muzzle: [0, .07, -1.1]}};
function weapon(look: HumanLook) {
  const f = new Forge({}), tube = (r: number, z0: number, z1: number, y: number, s: Stuff, x = 0, n = 14) => f.add('scout', new T.CylinderGeometry(r, r, z0 - z1, n).rotateX(PI / 2).translate(x, y, (z0 + z1) / 2), s), block = (at: XYZ, size: XYZ, s: Stuff, turn?: XYZ, round = .12) => f.block('scout', at, size, s, turn, round);
  // Pistol grip and trigger guard are common to all three.
  block([0, -.02, .004], [.034, .1, .044], look === 'raider' ? wood : dark, [.28, 0, 0], .35); f.add('scout', new T.TorusGeometry(.026, .0035, 5, 14).rotateY(PI / 2).translate(0, .008, -.05), steel);
  if (look === 'raider') {
    block([0, .06, -.07], [.05, .07, .25], steel); block([0, .036, .16], [.04, .066, .2], wood, [-.16, 0, 0], .3); block([0, .02, .262], [.044, .1, .016], dark, [-.16, 0, 0]);
    tube(.0145, -.19, -.66, .068, steel); tube(.0135, -.19, -.6, .032, steel); block([0, .05, -.585], [.034, .056, .016], dark); block([0, .03, -.33], [.05, .046, .15], wood, [0, 0, 0], .35); for (let i = 0; i < 6; i++) block([0, .03, -.27 - i * .024], [.054, .05, .006], dark);
    // The drum under the receiver.
    f.add('scout', new T.CylinderGeometry(.062, .062, .056, 22).rotateX(PI / 2).translate(0, -.036, -.14), steel); f.add('scout', new T.CylinderGeometry(.044, .044, .062, 22).rotateX(PI / 2).translate(0, -.036, -.14), dark); block([0, .012, -.14], [.034, .05, .05], steel);
    f.stud('scout', V(0, .09, -.65), .006, bright); block([.028, .07, -.05], [.012, .012, .05], bright);
  } else if (look === 'marine') {
    block([0, .066, -.1], [.056, .076, .34], steel); block([0, .112, -.09], [.03, .026, .3], dark); block([0, .136, -.09], [.02, .018, .2], steel); for (const z of [-.18, 0]) block([0, .126, z], [.02, .036, .02], steel);
    block([0, .058, .15], [.036, .05, .18], dark); block([0, .05, .25], [.046, .11, .034], dark, [0, 0, 0], .25); block([0, -.032, -.17], [.03, .13, .06], steel, [.16, 0, 0]);
    block([0, .068, -.36], [.062, .064, .2], dark); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) block([s * .031, .07, -.3 - i * .034], [.004, .03, .016], steel); tube(.013, -.46, -.6, .068, steel); tube(.02, -.56, -.625, .068, dark);
    // The launcher tube under the barrel.
    tube(.028, -.27, -.52, .008, steel, 0, 18); tube(.031, -.5, -.525, .008, dark, 0, 18); tube(.0205, -.52, -.527, .008, ['#050505', .9, 0], 0, 18); for (let i = 0; i < 6; i++) tube(.0305, -.3 - i * .028, -.31 - i * .028, .008, dark, 0, 18);
    block([-.03, .075, -.02], [.006, .022, .04], ['#c23a22', .4, .1]);
  } else {
    block([0, .064, -.1], [.046, .06, .4], w0('#77613c')); block([0, .05, .2], [.036, .07, .26], w0('#77613c'), [-.06, 0, 0], .25); block([0, .094, .19], [.026, .022, .13], dark); block([0, .04, .335], [.042, .12, .02], dark); block([0, -.02, -.15], [.028, .08, .066], steel, [.08, 0, 0]);
    block([0, .056, -.37], [.042, .046, .2], w0('#77613c'), [0, 0, 0], .3); tube(.0115, -.3, -1.02, .07, steel); tube(.019, -1.0, -1.1, .07, dark); for (const z of [-1.03, -1.06]) block([0, .07, z], [.044, .016, .01], dark);
    // Scope with its two bells, and the bipod folded forward.
    tube(.0165, .05, -.24, .134, dark, 0, 18); tube(.0265, -.2, -.3, .134, dark, 0, 20); tube(.022, .1, .04, .134, dark, 0, 20); f.add('scout', new T.CircleGeometry(.023, 18).rotateY(PI).translate(0, .134, -.301), ['#5a4fae', .08, .6]); for (const z of [-.16, 0]) block([0, .108, z], [.022, .032, .02], steel); block([0, .16, -.07], [.018, .022, .02], dark);
    for (const s of [-1, 1]) { f.cord('scout', [V(s * .014, .04, -.47), V(s * .035, -.09, -.485), V(s * .055, -.21, -.5)], .006, steel, 4); f.stud('scout', V(s * .055, -.212, -.5), .011, dark); }
  }
  return f.build().get('scout')!;
}
const w0 = (c: string): Stuff => [c, .66, .08];

function make(look: HumanLook) {
  const had = wardrobe.get(look); if (had) return had;
  const w = WEAR[look], frames = restFrames(WIDE), whole = new Sculpture().add(TRUNK, undefined, 0), limb: ConstructorParameters<typeof Forge>[0] = {scout: new Sculpture().add(TRUNK)}, f = new Forge(limb);
  for (const s of [-1, 1] as const) {
    const o = s < 0 ? 0 : 4; whole.add(thigh(s), frames[1 + o], 1 + o).add(shin(), frames[2 + o], 2 + o).add(foot(), frames[3 + o], 3 + o).add(upperArm(), frames[4 + o], 4 + o);
    limb[`shoulder${s}`] = new Sculpture().add(upperArm()); limb[`elbow${s}`] = new Sculpture().add(foreArm()); limb[`hip${s}`] = new Sculpture().add(thigh(s)); limb[`knee${s}`] = new Sculpture().add(shin()); limb[`ankle${s}`] = new Sculpture().add(foot());
  }
  const cloth = whole.skin(.0135, new T.Box3(V(-.68, -1.02, -.28), V(.68, .86, .24)), folds); weigh(whole, cloth);
  const stuffs = [w.coat, w.legs, w.boot, w.glove, w.skin], p = cloth.getAttribute('position'), n = cloth.getAttribute('normal'), c = new Float32Array(p.count * 3), coat = new Float32Array(p.count * 2), k = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; whole.sample(x, y, z); const s = stuffs[whole.tag], e = .011, open = whole.distance(x + n.getX(i) * e, y + n.getY(i) * e, z + n.getZ(i) * e) / e, dirt = whole.tag ? T.MathUtils.smoothstep(-y, .55, .95) * .3 : 0, crease = folds(x, y, z);
    k.set(s[0]).multiplyScalar(T.MathUtils.clamp(.62 + .36 * open - crease * 26 + (noise(x * 9, y * 9, z * 9) - .5) * .34 - dirt, .28, 1.35)).toArray(c, i * 3); coat[i * 2] = s[1]; coat[i * 2 + 1] = s[2];
  }
  cloth.setAttribute('color', new T.BufferAttribute(c, 3)); cloth.setAttribute('coat', new T.BufferAttribute(coat, 2));
  for (const s of [-1, 1] as const) {
    f.cast(`elbow${s}`, [...foreArm(), ...fist(s)], {0: w.coat, 3: w.glove}, .0082, box(.13, -.5, .08, .12), (x, y, z) => y > -.32 ? folds(x + s, y, z) * .8 : 0);
    // Knee cups and lacing.
    f.plate(`knee${s}`, {y: [.07, -.075], a: [-.95, .95], dome: .02, off: .006, point: .25, rows: 14, cols: 18}, w.plate); f.belt(`knee${s}`, -.045, .022, w.belt, .004); f.belt(`knee${s}`, .05, .018, w.belt, .004);
    for (let i = 0; i < 5; i++) f.strap(`knee${s}`, [[-.26 - i * .034, -.5], [-.262 - i * .034, 0], [-.26 - i * .034, .5]], .009, dark, {steps: 6, off: .002});
    f.belt(`hip${s}`, -.17, .026, w.belt, .004);
  }
  // Belt and pouches; a bandolier or straps over the vest.
  f.belt('scout', .1, .05, w.belt, .01); f.block('scout', [0, .1, -.155], [.07, .055, .016], look === 'raider' ? bright : dark);
  const pouches = look === 'sniper' ? [-1.5, -.95, -.5, .5, .95, 1.5, 2.6] : [-1.35, -.8, .8, 1.35, 2.7, 3.6];
  for (const a of pouches) { const q = f.over('scout', .085, a, .028); f.block('scout', [q.x, q.y, q.z], [.075, .088, .045], w.pouch, [0, -a, 0], .28); f.block('scout', [q.x + .021 * Math.sin(a), q.y + .026, q.z - .021 * Math.cos(a)], [.078, .032, .014], w.belt, [0, -a, 0], .3); }
  if (look === 'raider') {
    // Scarred plates: a chest piece in two halves, three layered shoulder guards, all red over white.
    for (const s of [-1, 1] as const) {
      f.plate('scout', {y: [.63, .33], a: [s > 0 ? .06 : -1.12, s > 0 ? 1.12 : -.06], off: .012, dome: .018, point: .12, rows: 20, cols: 20}, w.plate); f.plate('scout', {y: [.35, .2], a: [s > 0 ? .05 : -.85, s > 0 ? .85 : -.05], off: .01, dome: .008, rows: 10, cols: 16}, w.edge);
      for (let i = 0; i < 3; i++) f.plate(`shoulder${s}`, {y: [.085 - i * .06, -.02 - i * .062], a: [s * PI / 2 - 1.5 + i * .12, s * PI / 2 + 1.5 - i * .12], off: .02 + .01 * (2 - i), dome: .022, flare: .014, rows: 12, cols: 24}, i === 1 ? w.edge : w.plate);
      f.plate(`elbow${s}`, {y: [-.05, -.25], a: [s * PI / 2 - 1.25, s * PI / 2 + 1.25], off: .008, dome: .01, rows: 14, cols: 18}, s > 0 ? w.plate : w.edge); f.belt(`elbow${s}`, -.09, .016, w.belt, .013); f.belt(`elbow${s}`, -.215, .016, w.belt, .013);
      f.plate(`knee${s}`, {y: [-.09, -.21], a: [-.8, .8], off: .008, dome: .008, rows: 10, cols: 14}, w.edge);
    }
    f.belt('scout', .74, .05, w.plate, .012); f.strap('scout', [[.62, -.8], [.42, 0], [.2, .9], [.16, 1.7]], .035, w.belt, {off: .036}); for (let i = 0; i < 9; i++) { const t = i / 8, q = f.over('scout', .6 - t * .36, -.7 + t * 1.5, .048); f.add('scout', new T.CylinderGeometry(.0105, .0105, .056, 8).translate(q.x, q.y, q.z), ['#a3271c', .5, .1]); f.add('scout', new T.CylinderGeometry(.0112, .0112, .015, 8).translate(q.x, q.y - .024, q.z), ['#b08a3e', .35, .9]); }
    // The machete on the left thigh.
    const blade = new T.Shape([[-.012, .02], [.012, .02], [.02, -.24], [.03, -.33], [.012, -.38], [-.014, -.35], [-.016, -.1]].map(([x, y]) => new T.Vector2(x, y))), g = new T.ExtrudeGeometry(blade, {depth: .004, bevelEnabled: true, bevelSize: .003, bevelThickness: .002, bevelSegments: 1}); g.rotateY(PI / 2).rotateX(.12).translate(-.146, -.04, .02); f.add('hip-1', g, bright); f.block('hip-1', [-.146, .04, .012], [.026, .11, .034], wood, [.12, 0, 0], .4); f.block('hip-1', [-.143, -.024, .02], [.03, .02, .06], w.belt);
  } else if (look === 'marine') {
    f.plate('scout', {y: [.65, .26], a: [-1.2, 1.2], off: .016, dome: .024, point: .08, rows: 18, cols: 26}, w.plate); f.plate('scout', {y: [.67, .22], a: [PI - 1.25, PI + 1.25], off: .014, dome: .012, rows: 14, cols: 22}, w.plate); f.belt('scout', .74, .05, w.edge, .012);
    for (const s of [-1, 1] as const) {
      f.strap('scout', [[.3, s * .75], [.5, s * .62], [.64, s * .62]], .042, w.belt, {off: .05}); const q = f.over('scout', .34, s * .42, .058); f.block('scout', [q.x, q.y, q.z], [.085, .1, .042], w.pouch, [0, -s * .42, 0], .25); const u = f.over('scout', .47, s * .7, .054); f.block('scout', [u.x, u.y, u.z], [.05, .06, .03], w.belt, [0, -s * .7, 0], .25);
      f.plate(`shoulder${s}`, {y: [.095, -.13], a: [s * PI / 2 - 1.45, s * PI / 2 + 1.45], off: .02, dome: .03, flare: .012, rows: 14, cols: 24}, w.plate); f.block(`shoulder${s}`, [s * .118, -.05, -.02], [.012, .04, .036], ['#b0301f', .6, 0]);
      f.plate(`elbow${s}`, {y: [-.03, -.22], a: [s * PI / 2 - 1.2, s * PI / 2 + 1.2], off: .008, dome: .012, rows: 12, cols: 18}, w.plate); f.belt(`elbow${s}`, -.17, .02, w.belt, .014); f.plate(`hip${s}`, {y: [-.1, -.3], a: [s * PI / 2 - .85, s * PI / 2 + .75], off: .02, dome: .008, rows: 10, cols: 14}, w.edge);
    }
    // Pack, blanket roll, radio and its antenna.
    f.block('scout', [0, .44, .225], [.3, .33, .13], w.pouch, [0, 0, 0], .2); f.block('scout', [0, .36, .297], [.2, .13, .04], w.belt, [0, 0, 0], .3); f.add('scout', new T.CylinderGeometry(.05, .05, .33, 16).rotateZ(PI / 2).translate(0, .64, .21), w.edge); for (const x of [-.1, .1]) f.add('scout', new T.TorusGeometry(.053, .007, 6, 18).rotateY(PI / 2).translate(x, .64, .21), w.belt);
    f.block('scout', [-.19, .5, .22], [.07, .22, .1], dark, [0, 0, 0], .15); for (let i = 0; i < 3; i++) f.stud('scout', V(-.205 + i * .015, .617, .19), .007, bright); f.add('scout', new T.CylinderGeometry(.003, .006, .52, 6).translate(-.2, .87, .25), dark);
  } else {
    f.plate('scout', {y: [.63, .31], a: [-1, 1], off: .012, dome: .016, point: .1, rows: 16, cols: 22}, w.plate); f.plate('scout', {y: [.63, .28], a: [PI - 1.1, PI + 1.1], off: .012, dome: .01, rows: 12, cols: 20}, w.edge);
    for (const s of [-1, 1] as const) {
      f.strap('scout', [[.24, s * .8], [.45, s * .5], [.64, s * .55]], .03, w.belt, {off: .034}); f.plate(`shoulder${s}`, {y: [.06, -.12], a: [s * PI / 2 - 1.2, s * PI / 2 + 1.2], off: .014, dome: .018, flare: .006, rows: 12, cols: 20}, w.plate); f.plate(`elbow${s}`, {y: [.03, -.09], a: [PI - 1, PI + 1], off: .008, dome: .02, rows: 10, cols: 16}, w.plate); f.belt(`elbow${s}`, -.24, .03, w.belt, .004);
      f.plate(`hip${s}`, {y: [-.14, -.32], a: [s * PI / 2 - .7, s * PI / 2 + .7], off: .012, dome: .006, rows: 8, cols: 12}, w.edge); f.plate(`knee${s}`, {y: [-.09, -.2], a: [-.7, .7], off: .008, dome: .008, rows: 8, cols: 12}, w.edge);
    }
    for (let i = 0; i < 3; i++) { const q = f.over('scout', .33, -.45 + i * .45, .044); f.block('scout', [q.x, q.y, q.z], [.052, .095, .032], w.pouch, [0, .45 - i * .45, 0], .25); }
    f.block('scout', [0, .4, .2], [.24, .26, .1], w.pouch, [0, 0, 0], .28); f.add('scout', new T.CylinderGeometry(.04, .04, .3, 14).rotateZ(PI / 2).translate(0, .22, .19), w.belt); f.add('scout', new T.CylinderGeometry(.028, .028, .17, 12).translate(.16, .3, .17), ['#3f4433', .5, .4]);
  }
  face(f, w, look); const built = f.build(); for (const g of built.values()) { if (look === 'raider') { worn(g, w.plate[0], w.edge[0], .36); worn(g, w.edge[0], w.plate[0], .3); } else worn(g, w.plate[0], look === 'marine' ? '#2b2e1d' : '#5a4a30', .28); }
  const made = {cloth, gear: built as Map<string, T.BufferGeometry>, gun: weapon(look)}; wardrobe.set(look, made); return made;
}

/** `children[0]` is the trunk, as for the hunters. `userData.gun` hangs from the trunk: both hands go to it. */
export function human(look: HumanLook, tall = 1.76): T.Group {
  const group = new T.Group(), trunk = new T.Group(), m = make(look), mat = gearMaterial(), node = (n: string) => trunk.getObjectByName(n)!; group.name = 'human'; trunk.name = 'scout'; group.add(trunk);
  const bones = joints(trunk, WIDE); for (const s of [-1, 1]) { const e = new T.Group(); e.name = 'elbow' + s; e.position.y = JOINT.elbow; node('shoulder' + s).add(e); }
  const neck = new T.Group(); neck.name = 'planet-neck'; neck.position.y = JOINT.neck - .062; trunk.add(neck);
  const cloth = new T.SkinnedMesh(m.cloth, mat); cloth.bind(new T.Skeleton(bones, restFrames(WIDE).map(f => f.invert())), new T.Matrix4()); cloth.boundingSphere = new T.Sphere(V(0, .1, 0), 1.5); cloth.frustumCulled = false; trunk.add(cloth);
  for (const [joint, g] of m.gear) (joint === 'scout' ? trunk : joint === 'neck' ? neck : node(joint)).add(new T.Mesh(g, mat));
  const gun = new T.Group(); gun.name = 'gun'; gun.add(new T.Mesh(m.gun, mat)); trunk.add(gun);
  group.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = o.receiveShadow = true; o.userData.shared = true; } });
  group.scale.setScalar(tall / 2.17); group.userData.gun = gun; group.userData.look = look; return group;
}
const [a, b, c, d, e, q, m4] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), new T.Quaternion(), new T.Matrix4()], UPPER = .37, LOWER = .415;
/** Bends one arm so that its hand closes on a point of the trunk's space. `out`: where the elbow goes. */
export function reach(trunk: T.Object3D, s: 1 | -1, to: T.Vector3, out: XYZ = [s * .55, -1, .25]) {
  const shoulder = trunk.getObjectByName('shoulder' + s)!, elbow = trunk.getObjectByName('elbow' + s)!; a.copy(to).sub(shoulder.position); const l = Math.min(UPPER + LOWER - .004, Math.max(.12, a.length())); a.normalize();
  // The elbow turns forward about x: the plane of the arm holds the pole on its back side.
  const at = (UPPER * UPPER + l * l - LOWER * LOWER) / (2 * UPPER * l), k = Math.acos(T.MathUtils.clamp((UPPER * UPPER + LOWER * LOWER - l * l) / (2 * UPPER * LOWER), -1, 1)); b.set(...out).addScaledVector(a, -a.dot(b.set(...out))).normalize();
  c.copy(a).multiplyScalar(at).addScaledVector(b, Math.sqrt(Math.max(0, 1 - at * at))).normalize(); // along the upper arm
  d.copy(c).negate(); e.crossVectors(b, a).normalize(); b.crossVectors(e, d); m4.makeBasis(e, d, b); shoulder.quaternion.copy(q.setFromRotationMatrix(m4)); elbow.rotation.set(PI - k, 0, 0);
}
const HOLD: Record<'carry' | 'low' | 'aim', {at: XYZ; turn: XYZ}> = {carry: {at: [.13, .27, -.27], turn: [-.42, .5, .1]}, low: {at: [.16, .36, -.25], turn: [-.22, .16, 0]}, aim: {at: [.115, .6, -.27], turn: [0, .015, 0]}};
/** Holds the weapon: across the body on the run, low when watching, at the shoulder to fire. */
export function bear(group: T.Group, aim: number, low: number, kick = 0) {
  const gun = group.userData.gun as T.Group, trunk = group.children[0], h = holdOf[group.userData.look as HumanLook], mix = (k: 'at' | 'turn') => HOLD.carry[k].map((v, i) => T.MathUtils.lerp(T.MathUtils.lerp(v, HOLD.low[k][i], low), HOLD.aim[k][i], aim)) as [number, number, number];
  gun.position.set(...mix('at')); gun.position.z += kick * .05; gun.rotation.set(...mix('turn')); gun.rotation.x += kick * .07; gun.updateMatrix();
  reach(trunk, 1, V(0, -.01, .01).applyMatrix4(gun.matrix)); reach(trunk, -1, V(...h.fore).applyMatrix4(gun.matrix), [-.45, -1, .1]);
}
export const muzzle = (group: T.Group, out = V(0, 0, 0)) => { const gun = group.userData.gun as T.Group; gun.updateWorldMatrix(true, false); return out.set(...holdOf[group.userData.look as HumanLook].muzzle).applyMatrix4(gun.matrixWorld); };
