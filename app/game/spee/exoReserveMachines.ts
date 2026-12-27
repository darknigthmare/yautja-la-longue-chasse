import * as T from 'three';
import {COAT, type Morph, type V} from './exoMorph';
import {colour as c, mix, type ReserveHues} from './exoStone';
import type {ReserveWork} from './exoReserve';

/** What the preys brought and lost: containers, probes, beacons, pipes, crawlers and one freighter, in real parts. */
const steel = (a: string, b: string) => (t: number, k: number) => mix(a, b, .5 + .5 * Math.sin(t * 9 + k * 4));
const DARK = steel('#1d2022', '#3c4143'), BARE = steel('#6b7071', '#a9aca6'), RUBBER = c('#141516'), YELLOW = steel('#9a6d18', '#d6a02e'), METAL = {coat: COAT.metal};
type Roll = () => number;

/** A round part along any axis. */
const rod = (m: Morph, a: V, b: V, r: number, paint: T.Color | ReturnType<typeof steel>, sides = 8, end = r) => m.tube([a, b], [[0, r], [1, end]], {sides, steps: 2, paint, ...METAL});
/** A disc with a true rim: wheels, flanges, caps. `along` is a unit axis. */
function disc(m: Morph, at: V, along: V, r: number, half: number, paint: T.Color | ReturnType<typeof steel>, sides = 20) {
  const p = (k: number): V => [at[0] + along[0] * k * half, at[1] + along[1] * k * half, at[2] + along[2] * k * half], rim = Math.min(half * .4, r * .12);
  m.tube([p(-1), p(1)], [[0, .01], [.001, r - rim], [rim / half, r], [1 - rim / half, r], [.999, r - rim], [1, .01]], {sides, steps: 12, up: Math.abs(along[1]) > .9 ? [0, 0, 1] : [0, 1, 0], paint, ...METAL});
}
/** Heads of bolts around an axis that lies along x or z. */
function bolts(m: Morph, at: V, axis: 'x' | 'z', r: number, n: number, size = .045) {
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, u = Math.sin(a) * r, y = at[1] + Math.cos(a) * r, half: V = axis === 'x' ? [size * .7, size, size] : [size, size, size * .7]; m.box(axis === 'x' ? [at[0], y, at[2] + u] : [at[0] + u, y, at[2]], half, {paint: c('#8b8e88')}); }
}
/** A lamp in its housing: hood, ring, glass with a hot core. */
function lamp(m: Morph, at: V, out: V, r: number, light: string, glow = .95) {
  const p = (k: number): V => [at[0] + out[0] * k, at[1] + out[1] * k, at[2] + out[2] * k];
  m.tube([p(-r * .5), p(r * .5)], [[0, r * .8], [.3, r * 1.16], [.8, r * 1.2], [1, r * 1.08]], {sides: 18, steps: 6, paint: DARK, ...METAL});
  m.tube([p(r * .3), p(r * .62)], [[0, r * .92], [.5, r * .74], [1, r * .05]], {sides: 18, steps: 6, paint: t => mix(light, '#ffffff', .45 * t), glow: t => glow * (.35 + .65 * t), coat: COAT.horn});
}
/** Loose soil or snow banked against a long foot, one smooth drift on each side. */
function drift(m: Morph, W: number, D: number, high: number, paint: string, roll: Roll) {
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const from = -W * 1.12 + W * 1.05 * i + .3 * roll(), to = from + W * (.9 + .4 * roll()), z = s * (D + .1); m.tube([[from, -.12, z + s * .3], [(from + to) / 2, -.1, z], [to, -.14, z + s * .4]], [[0, .15, .04], [.35, 1.1, high * (.6 + .5 * roll())], [.7, .9, high * .5], [1, .12, .03]], {sides: 12, steps: 16, up: [0, 1, 0], paint: c(paint), coat: COAT.crest, shape: (t, a) => 1 + .07 * Math.sin(t * 23 + a * 2)}); }
}
/** Snow that settled on a flat roof: low, uneven, thin at its edge. */
const settled = (m: Morph, x: number, y: number, z: number, w: number, d: number, i: number) => m.ball([x, y - .02, z], [w, .13, d], {sides: 20, steps: 8, paint: c('#eef7fa'), coat: COAT.crest, shape: v => (Math.abs(v.x) ** 3 + Math.abs(v.z) ** 3 + Math.abs(v.y) ** 3) ** (-1 / 3) * (.92 + .1 * Math.sin(v.x * 6 + i) * Math.cos(v.z * 5 + i))});

function container(m: Morph, W: number, D: number, H: number, snow: boolean, soil: string, roll: Roll) {
  const [a, b] = snow ? ['#3f5560', '#71868d'] : [['#6d3a24', '#955638'], ['#4d5548', '#7a8068'], ['#665d50', '#8d8472']][Math.floor(roll() * 3)], skin = steel(a, b), frame = steel(a, '#3a3632'), rail = Math.min(.19, H * .05);
  m.box([0, H / 2, 0], [W - .14, H / 2 - .1, D - .14], {paint: skin, ao: .5});
  // Frame: posts, rails and the eight corner castings, each with its eye.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    m.box([x * (W - rail), H / 2, z * (D - rail)], [rail, H / 2 - .2, rail], {paint: frame});
    for (const y of [.14, H - .14]) { m.box([x * (W - .2), y, z * (D - .17)], [.24, .16, .2], {paint: BARE}); m.box([x * (W - .2), y, z * (D + .035)], [.09, .055, .012], {paint: c('#0c0c0c'), ao: .2}); }
  }
  for (const z of [-1, 1]) for (const y of [.13, H - .1]) m.box([0, y, z * (D - .08)], [W - .3, y < 1 ? .13 : .09, .1], {paint: frame});
  for (const x of [-1, 1]) for (const y of [.13, H - .1]) m.box([x * (W - .08), y, 0], [.1, y < 1 ? .13 : .09, D - .3], {paint: frame});
  for (const x of [-.3, .3]) for (const z of [-1, 1]) m.box([x * W, .13, z * (D + .015)], [.42, .075, .02], {paint: c('#0d0d0c'), ao: .2});
  // Pressed sheets: deep folds on the sides and the far end, shallow ones on the roof.
  const n = Math.round(W * 2 / .5), lost = Math.floor(roll() * n);
  for (let i = 0; i < n; i++) { const x = -W + .4 + (i + .5) * (W * 2 - .8) / n; for (const z of [-1, 1]) m.box([x, H / 2, z * (D - .1)], [.13, H / 2 - .3, .07], {paint: skin, turn: i === lost ? [.012, .1 * z, 0] : undefined, worn: .05}); m.box([x, H - .07, 0], [.15, .05, D - .26], {paint: skin, worn: .03}); }
  const e = Math.round(D * 2 / .5); for (let i = 0; i < e; i++) m.box([-W + .1, H / 2, -D + .4 + (i + .5) * (D * 2 - .8) / e], [.07, H / 2 - .3, .13], {paint: skin, worn: .05});
  // Two doors: gaskets, four bars with their cams and handles, hinges.
  m.box([W + .005, H / 2, 0], [.02, H / 2 - .26, .03], {paint: RUBBER});
  for (const z of [-1, 1]) {
    m.box([W - .05, H / 2, z * D * .49], [.06, H / 2 - .28, D * .45], {paint: skin});
    for (const k of [.26, .66]) { const q = z * D * k; rod(m, [W + .09, .24, q], [W + .09, H - .24, q], .042, BARE); for (const y of [.3, H - .3]) m.box([W + .07, y, q], [.07, .07, .12], {paint: BARE}); for (const y of [.32, .68]) m.box([W + .05, H * y, q], [.05, .05, .09], {paint: DARK}); m.box([W + .13, H * .34, q + z * .22], [.025, .035, .26], {paint: BARE, turn: [.12 * z, 0, 0]}); }
    for (const y of [.14, .38, .62, .86]) m.box([W - .01, H * y, z * (D - .12)], [.07, .11, .09], {paint: DARK});
  }
  // Yellow band and stencilled plates, high on both sides.
  for (const z of [-1, 1]) { for (let i = 0; i < n; i += 1) if (i % 9 !== 5) m.box([-W + .4 + (i + .5) * (W * 2 - .8) / n, H * .68, z * (D - .02)], [.125, .14, .012], {paint: YELLOW, worn: .01}); m.box([W * .62, H * .8, z * (D - .01)], [W * .18, H * .055, .022], {paint: c('#b9b6a8')}); for (let i = 0; i < 6; i++) m.box([W * (.5 + .048 * i), H * .8, z * (D + .015)], [W * (.011 + .007 * (i % 3)), H * .03, .006], {paint: c('#1c1c1b')}); }
  if (snow) for (let i = 0; i < 3; i++) settled(m, W * (-.62 + .6 * i), H, D * .1 * (i - 1), W * .34, D * .8, i);
  drift(m, W, D, snow ? .9 : .45, snow ? '#e9f5f9' : soil, roll);
}

/** A probe of the prey's shuttle, driven in at a slant: burnt shield, sensor head, one eye, torn petals. */
function probe(m: Morph, r: number, tall: number, live: string, roll: Roll) {
  const lean = r * .6 / (tall + .8), at = (y: number, a = 0, k = 0): V => [r * .5 - lean * (y + .8) + Math.sin(a) * k, y - Math.sin(a) * k * lean, Math.cos(a) * k], hull = steel('#5e6462', '#a7aaa0');
  m.tube([at(-.8), at(tall * .5), at(tall * .86)], [[0, r * 1.02], [.16, r * 1.02], [.2, r * .9], [.74, r * .88], [.8, r * .8], [1, r * .56]], {sides: 32, steps: 40, up: [0, 0, 1], paint: (t, a) => t < .2 ? mix('#17110d', '#4a2d1c', .5 + .5 * Math.sin(a * 5 + t * 40)) : hull(t * 2, a).lerp(c('#1c1613'), .7 * Math.max(0, 1 - (t - .2) * 5)), ...METAL, hollow: t => .45 + .55 * Math.min(1, t * 1.6)});
  // Plates bolted on in two rows, one of them gone and the frame showing.
  const n = 10, gone = Math.floor(roll() * n);
  for (const [y0, y1] of [[.22, .44], [.46, .66]]) for (let i = 0; i < n; i++) { if (i === gone && y0 > .4) continue; const a = (i + .5) / n * 2 * Math.PI, p = at(tall * (y0 + y1) / 2, a, r * .885), o = {turn: [0, a, lean] as V}; m.box(p, [r * .25, tall * (y1 - y0) * .46, .05], {paint: (i * 7 + (y0 > .4 ? 3 : 0)) % 5 === 1 ? steel('#7f3a20', '#a85a35') : hull, ...o}); }
  { const a = (gone + .5) / n * 2 * Math.PI; for (let i = 0; i < 4; i++) { const y = tall * (.49 + .045 * i); rod(m, at(y, a - .24, r * .9), at(y, a + .24, r * .9), .035, i % 2 ? c('#8c4a1f') : BARE, 6); } }
  for (const y of [.21, .45, .67]) m.tube(Array.from({length: 33}, (_, i) => at(tall * y, i / 32 * 2 * Math.PI, r * .9)), [[0, .06], [1, .06]], {sides: 6, steps: 64, paint: DARK, ...METAL});
  // The head: a ring of small nozzles, a dish that has lost a third of itself, a short mast.
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI + .3; m.tube([at(tall * .8, a, r * .6), at(tall * .93, a, r * .82)], [[0, r * .07], [.4, r * .06], [1, r * .15]], {sides: 12, steps: 7, paint: (t, k) => mix('#5a5f60', '#241a16', t).multiplyScalar(.9 + .2 * Math.cos(k)), ...METAL}); }
  disc(m, at(tall * .87), [0, 1, 0], r * .54, .09, DARK, 28); rod(m, at(tall * .87), at(tall * 1.02), r * .1, BARE, 10); 
  for (let i = 0; i < 11; i++) { const a = i / 16 * 2 * Math.PI + 1; m.leaf([at(tall)[0], tall, 0], [Math.sin(a), .5, Math.cos(a)], [0, 1, 0], r * .72, r * .15, {paint: steel('#8d918b', '#c2c4ba'), coat: COAT.metal, rows: 4, fall: -.5, fold: 0, wide: t => .12 + .95 * t, both: true}); }
  // The eye, in its hooded housing, and two small instruments beside it.
  const eye = Math.PI, f = at(tall * .58, eye, r * .98); m.box([f[0], f[1], f[2] + .06], [r * .36, r * .34, .14], {paint: DARK, turn: [0, 0, lean]}); lamp(m, [f[0], f[1], f[2] - .14], [0, 0, -1], r * .2, live); bolts(m, [f[0], f[1], f[2] - .1], 'z', r * .29, 8, .04);
  for (const s of [-1, 1]) { const p = at(tall * .58, eye + s * .52, r * .95); rod(m, p, [p[0] - s * .1, p[1], p[2] - .32], r * .07, BARE, 10); }
  // Petals of its solar wing, torn off and lying around: cells in a frame.
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 1.1, k = r * (1.55 + .5 * roll()), x = Math.sin(a) * k, z = Math.cos(a) * k, w = .5 + .3 * roll(), d = .75 + .5 * roll(), turn: V = [.1 + .3 * roll(), a + roll(), .25 * (roll() - .5)], q = new T.Quaternion().setFromEuler(new T.Euler(...turn, 'YXZ'));
    m.box([x, .16, z], [w, .035, d], {paint: BARE, turn}); for (let j = 0; j < 6; j++) { const v = new T.Vector3((j % 2 - .5) * w * .95, .042, (Math.floor(j / 2) - 1) * d * .62).applyQuaternion(q); if (roll() > .16) m.box([x + v.x, .16 + v.y, z + v.z], [w * .43, .008, d * .28], {paint: mix('#0d1a33', '#1f3a63', roll()), coat: COAT.horn, turn}); }
  }
  for (let i = 0; i < 7; i++) { const a = i * .9 + .6, y = tall * (.3 + .35 * roll()), k = r * (1.3 + .5 * roll()); m.tube([at(y, a, r * .86), at(y * .55, a + .1, r * 1.12), [Math.sin(a + .3) * k + r * .3, .05, Math.cos(a + .3) * k], [Math.sin(a + .5) * k * 1.15 + r * .3, .05, Math.cos(a + .5) * k * 1.15]], [[0, .045], [1, .035]], {sides: 6, steps: 16, paint: i % 3 ? RUBBER : c('#8c3f1c'), ...METAL}); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, s = .25 + .35 * roll(); m.ball([Math.sin(a) * r * 1.08 + r * .5, .02, Math.cos(a) * r * 1.08], [s * 1.5, s * .7, s], {sides: 8, steps: 5, paint: mix('#3d3227', '#6b5a45', roll()), coat: COAT.stone, shape: v => 1 + .2 * Math.sin(v.x * 4 + i)}); }
}

/** An emergency beacon: a tripod, a battery drum, two caged lanterns, solar wings and its aerial. */
function beacon(m: Morph, r: number, tall: number, light: string) {
  const grey = steel('#4f5557', '#8f9490'), hub = tall * .4;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + .3, x = Math.sin(a), z = Math.cos(a), foot: V = [x * r, .06, z * r], top: V = [x * r * .24, hub, z * r * .24];
    rod(m, foot, top, .1, grey, 10, .075); rod(m, [x * r * .62, hub * .5, z * r * .62], [x * r * .1, hub * .22, z * r * .1], .045, BARE); disc(m, [foot[0], .05, foot[2]], [0, 1, 0], .3, .05, DARK, 16); m.ball([foot[0], .14, foot[2]], [.13, .12, .13], {sides: 10, steps: 6, paint: BARE, ...METAL});
    for (let k = 0; k < 2; k++) { const b = a + (k ? .16 : -.16); rod(m, [Math.sin(b) * r * 1.02, .22, Math.cos(b) * r * 1.02], [Math.sin(b) * r * 1.08, -.3, Math.cos(b) * r * 1.08], .025, BARE, 6); }
  }
  // Column and drum: ribs to cool it, a hatch, stripes.
  rod(m, [0, .2, 0], [0, tall, 0], r * .13, grey, 14); disc(m, [0, hub, 0], [0, 1, 0], r * .34, .1, DARK, 24);
  m.tube([[0, hub + .1, 0], [0, tall * .62, 0]], [[0, r * .4], [.08, r * .46], [.92, r * .46], [1, r * .4]], {sides: 24, steps: 34, up: [0, 0, 1], paint: grey, ...METAL, shape: t => 1 - (t > .1 && t < .9 && Math.sin(t * 90) > .3 ? .05 : 0)});
  for (const t of [.44, .585]) m.tube([[0, tall * t, 0], [0, tall * (t + .018), 0]], [[0, r * .475], [1, r * .475]], {sides: 24, steps: 2, up: [0, 0, 1], paint: (_, a) => Math.sin(a * 12) > 0 ? c('#c9952b') : c('#1b1b1a'), ...METAL});
  m.box([0, tall * .51, -r * .45], [r * .2, tall * .035, .05], {paint: DARK}); m.box([r * .1, tall * .51, -r * .5], [.03, .09, .02], {paint: BARE});
  // Lantern: the lens in rings, six bars and a cap that keeps the rain off.
  const l0 = tall * .65, l1 = tall * .82, R = r * .3; disc(m, [0, l0, 0], [0, 1, 0], R * 1.35, .07, DARK, 24); disc(m, [0, l1, 0], [0, 1, 0], R * 1.42, .08, DARK, 24);
  m.tube([[0, l0 + .05, 0], [0, l1 - .05, 0]], [[0, R], [1, R]], {sides: 24, steps: 30, up: [0, 0, 1], paint: (t, a) => mix(light, '#ffffff', .25 + .3 * Math.sin(t * 60) * Math.cos(a * 2)), glow: t => .55 + .4 * Math.sin(Math.PI * t), coat: COAT.horn, shape: t => 1 + .05 * Math.abs(Math.sin(t * 28)) - .1 * Math.abs(t - .5)});
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; rod(m, [Math.sin(a) * R * 1.24, l0, Math.cos(a) * R * 1.24], [Math.sin(a) * R * 1.24, l1, Math.cos(a) * R * 1.24], .026, BARE, 6); }
  m.tube([[0, l1, 0], [0, l1 + r * .22, 0]], [[0, R * 1.3], [1, R * .3]], {sides: 24, steps: 5, up: [0, 0, 1], paint: YELLOW, ...METAL});
  for (const s of [-1, 1]) { const y = tall * .9; rod(m, [0, y, 0], [s * r * .35, y, 0], .035, BARE); m.box([s * r * .62, y, 0], [r * .3, .03, r * .34], {paint: BARE, turn: [-.5, 0, 0]}); for (let i = 0; i < 6; i++) { const u = (i % 3 - 1) * r * .19, v = (i > 2 ? 1 : -1) * r * .165; m.box([s * r * .62 + u, y + .035 + Math.sin(.5) * v, Math.cos(.5) * v - .016], [r * .085, .006, r * .15], {paint: mix('#0e1c38', '#24446f', i / 6), coat: COAT.horn, turn: [-.5, 0, 0]}); } }
  rod(m, [0, tall, 0], [.05, tall * 1.45, 0], .04, DARK, 6, .012); for (const k of [1.1, 1.22]) rod(m, [-r * .22, tall * k, 0], [r * .22, tall * k, 0], .014, BARE, 5);
  m.tube([[.1, hub, -r * .3], [r * .3, hub * .5, -r * .4], [r * .5, .05, -r * .7], [r * 1.2, .04, -r * .9]], [[0, .035], [1, .035]], {sides: 6, steps: 18, paint: RUBBER, ...METAL});
}

/** A steam main: bolted flanges, clamps, saddles, three valves with true handwheels. */
function pipe(m: Morph, W: number, tall: number, D: number, snow: boolean, soil: string, roll: Roll) {
  const y = tall * .54, R = Math.min(tall * .42, D * .9), skin = steel('#5b6468', '#8f999a'), clad = steel('#8b8d86', '#b4b4aa');
  m.tube([[-W, y, 0], [W, y, 0]], [[0, R * .9], [1, R * .9]], {sides: 36, steps: 20, up: [0, 1, 0], paint: skin, ...METAL, hollow: (_, a) => .5 + .5 * Math.max(0, .5 + .5 * Math.cos(a))});
  const parts = Math.max(3, Math.round(W * 2 / 3)), step = W * 2 / parts;
  for (let i = 0; i <= parts; i++) { const x = -W + i * step; for (const s of i === 0 ? [1] : i === parts ? [-1] : [-1, 1]) { disc(m, [x + s * .1, y, 0], [1, 0, 0], R * 1.14, .075, DARK, 36); bolts(m, [x + s * .2, y, 0], 'x', R * 1.03, 16, .055); } }
  // Lagging between flanges, in sheets held by steel straps; one sheet has come away.
  for (let i = 0; i < parts; i++) { const x0 = -W + i * step + .45, x1 = x0 + step - .9; if (i === 1) { for (let k = 0; k < 3; k++) disc(m, [x0 + (k + .5) * (x1 - x0) / 3, y, 0], [1, 0, 0], R * .925, .04, c('#7b4526'), 32); m.box([x0 + .5, .1, R * 1.25], [.8, .02, .55], {paint: clad, turn: [.1, .4, .05]}); continue; } m.tube([[x0, y, 0], [x1, y, 0]], [[0, R * .9], [.03, R], [.97, R], [1, R * .9]], {sides: 36, steps: 24, up: [0, 1, 0], paint: clad, ...METAL, shape: (t, a) => 1 + .006 * Math.sin(a * 7 + t * 11 + i), hollow: (_, a) => .5 + .5 * Math.max(0, .5 + .5 * Math.cos(a))}); for (const k of [.18, .5, .82]) disc(m, [x0 + (x1 - x0) * k, y, 0], [1, 0, 0], R * 1.012, .05, BARE, 36); }
  for (const x of [-.8, .02, .8]) { m.box([x * W, .12, 0], [.55, .13, D * .98], {paint: steel('#55534e', '#7b7870'), coat: COAT.stone}); for (const s of [-1, 1]) { m.box([x * W, y * .42, s * R * .72], [.09, y * .36, .1], {paint: DARK, turn: [s * -.12, 0, 0]}); m.box([x * W, .28, s * R * .84], [.2, .04, .18], {paint: DARK}); } m.box([x * W, y - R * .86, 0], [.3, .1, R * .74], {paint: DARK}); }
  [-.5, .1, .6].forEach((k, i) => {
    const x = k * W, b = y + R * .85, t = tall * 1.18; rod(m, [x, b, 0], [x, t - .3, 0], .2, YELLOW, 14, .15); disc(m, [x, b + .12, 0], [0, 1, 0], .36, .06, DARK, 20); disc(m, [x, t - .34, 0], [0, 1, 0], .24, .05, DARK, 16); rod(m, [x, t - .3, 0], [x, t + .14, 0], .04, BARE);
    m.tube(Array.from({length: 25}, (_, j): V => { const a = j / 24 * 2 * Math.PI; return [x + Math.sin(a) * .5, t, Math.cos(a) * .5]; }), [[0, .045], [1, .045]], {sides: 8, steps: 40, paint: steel('#8e2415', '#b8402a'), ...METAL}); for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i; rod(m, [x, t, 0], [x + Math.sin(a) * .49, t, Math.cos(a) * .49], .028, steel('#8e2415', '#b8402a'), 6); } m.ball([x, t, 0], [.09, .07, .09], {sides: 10, steps: 6, paint: BARE, ...METAL});
  });
  // A gauge, and a bent relief stack.
  { const x = W * .34; rod(m, [x, y + R * .8, -R * .3], [x, y + R * 1.12, -R * .5], .05, BARE); disc(m, [x, y + R * 1.2, -R * .54], [0, 0, 1], .2, .06, DARK, 20); disc(m, [x, y + R * 1.2, -R * .54 - .062], [0, 0, 1], .165, .006, c('#d8d5c6'), 20); }
  m.tube([[-W * .74, y + R * .7, 0], [-W * .74, y + R * 1.3, 0], [-W * .8, y + R * 1.55, 0], [-W * .9, y + R * 1.55, 0]], [[0, .14], [1, .15]], {sides: 12, steps: 14, paint: skin, ...METAL});
  if (snow) drift(m, W, D * .8, .6, '#e9f5f9', roll); else drift(m, W, D * .8, .3, soil, roll);
}

/** A crawler drill: two tracks with their wheels, a cab, an engine under grilles, the boom and its auger. */
function crawler(m: Morph, W: number, D: number, H: number, snow: boolean, soil: string, roll: Roll) {
  const low = H * .3, belt = D * .24, zt = D - belt, x0 = -W * .82, x1 = W * .42, rad = low * .5;
  for (const s of [-1, 1]) {
    const z = s * zt, long = x1 - x0 - rad * 2, loop = long * 2 + 2 * Math.PI * rad, shoes = Math.round(loop / .42);
    // Shoes follow the loop: flat below and above, round at both ends.
    for (let i = 0; i < shoes; i++) { let d = i / shoes * loop, x: number, y: number, a: number; if (d < long) { x = x0 + rad + d; y = 0; a = 0; } else if ((d -= long) < Math.PI * rad) { const q = d / rad; x = x1 - rad + Math.sin(q) * rad; y = rad - Math.cos(q) * rad; a = q; } else if ((d -= Math.PI * rad) < long) { x = x1 - rad - d; y = rad * 2; a = Math.PI; } else { const q = (d - long) / rad; x = x0 + rad - Math.sin(q) * rad; y = rad + Math.cos(q) * rad; a = Math.PI + q; } const o = {turn: [0, 0, a] as V}; m.box([x, y + .12, z], [.19, .06, belt], {paint: DARK, ...o}); m.box([x + Math.sin(a) * .1, y + .12 - Math.cos(a) * .1, z], [.04, .07, belt * .96], {paint: BARE, ...o}); }
    m.box([(x0 + x1) / 2, rad + .1, z], [long * .5, rad * .42, belt * .5], {paint: YELLOW});
    for (let i = 0; i < 7; i++) { const x = x0 + rad + long * i / 6, end = i === 0 || i === 6, k = end ? rad * .82 : rad * .46, y = end ? rad + .12 : .2 + k; disc(m, [x, y, z], [0, 0, 1], k, belt * .8, DARK, 22); disc(m, [x, y, z + s * belt * .8], [0, 0, 1], k * .55, .05, YELLOW, 18); bolts(m, [x, y, z + s * (belt * .8 + .06)], 'z', k * .36, 6, .05); }
  }
  // Hull and engine house, its grilles, tanks and stacks.
  const deck = low + .25; m.box([(x0 + x1) / 2, deck, 0], [(x1 - x0) * .48, .32, D * .62], {paint: YELLOW}); m.box([-W * .5, deck + H * .23, 0], [W * .3, H * .2, D * .6], {paint: YELLOW, taper: .96, worn: .14});
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) m.box([-W * .5, deck + H * (.12 + .028 * i), s * (D * .595)], [W * .2, .035, .03], {paint: DARK, turn: [s * .5, 0, 0]}); m.box([-W * .5, deck + H * .23, s * D * .575], [W * .22, H * .14, .03], {paint: c('#0c0d0d'), ao: .3}); rod(m, [-W * .64, deck + H * .4, s * D * .34], [-W * .64, deck + H * .62, s * D * .34], .13, steel('#2a201b', '#6a4a35'), 12); rod(m, [-W * .64, deck + H * .61, s * D * .34], [-W * .67, deck + H * .67, s * D * .34], .15, DARK, 12); }
  m.box([-W * .81, deck + H * .2, 0], [.08, H * .15, D * .5], {paint: DARK}); for (let i = 0; i < 8; i++) m.box([-W * .825, deck + H * .2, (i / 7 - .5) * D * .86], [.03, H * .14, .035], {paint: BARE});
  // Cab: posts, glass on four sides, roof with its lamps.
  const cx = -W * .02, cz = -D * .28, cw = W * .13, cd = D * .26, y0 = deck + .3, y1 = H * .93; m.box([cx, (y0 + y1) / 2, cz], [cw * .93, (y1 - y0) / 2, cd * .93], {paint: c('#0d1417'), coat: COAT.horn}); m.box([cx, y0 + (y1 - y0) * .2, cz], [cw, (y1 - y0) * .2, cd], {paint: YELLOW}); m.box([cx, y1, cz], [cw * 1.12, .13, cd * 1.1], {paint: YELLOW});
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box([cx + a * cw * .97, (y0 + y1) / 2, cz + b * cd * .97], [.08, (y1 - y0) / 2, .08], {paint: YELLOW}); m.box([cx + cw * .5, (y0 + y1) / 2 + .2, cz - cd], [.05, (y1 - y0) * .32, .05], {paint: DARK});
  for (const s of [-1, 1]) lamp(m, [cx + cw * 1.1, y1 + .16, cz + s * cd * .6], [1, 0, 0], .19, '#ff4a2c');
  for (let i = 0; i < 5; i++) rod(m, [cx - cw * .5, low * .5 + i * .42, cz - cd * 1.15], [cx + cw * .3, low * .5 + i * .42, cz - cd * 1.15], .03, BARE, 6);
  // Boom on its rams, motor, then the auger: a shaft and one long flight.
  const a: V = [W * .1, deck + H * .16, D * .2], b: V = [W * .56, H * .5, D * .05], tip: V = [W * 1.02, .35, 0]; m.tube([a, [W * .34, H * .66, D * .12], b], [[0, .34, .5], [.5, .3, .46], [1, .26, .34]], {sides: 4, steps: 8, up: [0, 1, 0], paint: YELLOW, ...METAL, shape: () => 1.25});
  for (const s of [-1, 1]) { const p: V = [W * .2, deck + .3, D * .16 + s * .55], q: V = [W * .42, H * .56, D * .1 + s * .4]; rod(m, p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], .14, DARK, 12); rod(m, p, q, .075, c('#c9ccca'), 10); }
  const dir = new T.Vector3(tip[0] - b[0], tip[1] - b[1], tip[2] - b[2]), L = dir.length(); dir.normalize(); const u = new T.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), v = new T.Vector3().crossVectors(dir, u), on = (t: number, k: number, r: number): V => [b[0] + dir.x * L * t + (u.x * Math.cos(k) + v.x * Math.sin(k)) * r, b[1] + dir.y * L * t + (u.y * Math.cos(k) + v.y * Math.sin(k)) * r, b[2] + dir.z * L * t + (u.z * Math.cos(k) + v.z * Math.sin(k)) * r];
  m.tube([on(-.16, 0, 0), on(.08, 0, 0)], [[0, .5], [.1, .62], [.8, .62], [1, .4]], {sides: 18, steps: 10, paint: DARK, ...METAL}); rod(m, on(0, 0, 0), on(1, 0, 0), .2, BARE, 12, .05);
  const turns = 6, wide = (t: number) => D * .27 * (1 - .75 * t ** 2), n = 110; for (let i = 0; i < n; i++) { const t = .1 + .86 * i / n, k = t * turns * 6.283, r = wide(t), p = on(t, k, r * .55), radial = new T.Vector3().addScaledVector(u, Math.cos(k)).addScaledVector(v, Math.sin(k)), e = new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(dir, radial, new T.Vector3().crossVectors(dir, radial)), 'YXZ'); m.box(p, [.045, r * .5, r * 6.283 * turns * .86 / n * .62], {paint: i % 9 ? BARE : steel('#6d4630', '#97684a'), turn: [e.x, e.y, e.z], worn: .015}); }
  if (snow) { settled(m, -W * .5, deck + H * .43, 0, W * .26, D * .5, 1); settled(m, cx, y1 + .13, cz, cw, cd * .95, 2); }
  drift(m, W * .9, D * .96, snow ? .8 : .35, snow ? '#e9f5f9' : soil, roll);
}

/** The freighter of the ice: plated hull, broken open at one end, its engines at the other. */
function freighter(m: Morph, W: number, D: number, H: number, roll: Roll) {
  const hull = steel('#4a555a', '#808b8d'), half = (x: number) => { const t = (x + W) / (2 * W); return {d: D * (t < .1 ? .94 : t < .72 ? 1 : 1 - .45 * ((t - .72) / .28) ** 1.6), h: H * (t < .72 ? 1 : 1 - .3 * ((t - .72) / .28) ** 1.5)}; };
  m.tube([[-W, H * .42, 0], [0, H * .42, 0], [W * .96, H * .36, 0]], [[0, D * .9, H * .55], [.3, D * .93, H * .55], [.72, D * .93, H * .55], [.9, D * .74, H * .46], [1, D * .5, H * .3]], {sides: 40, steps: 40, up: [0, 1, 0], paint: hull, ...METAL, shape: (_, a) => (Math.abs(Math.sin(a)) ** 5 + Math.abs(Math.cos(a)) ** 5) ** (-.2), hollow: (_, a) => .4 + .6 * Math.max(0, .5 + .5 * Math.cos(a))});
  // Plates in courses, overlapping like scales; some are missing, some have turned to rust.
  for (const s of [-1, 1]) for (let row = 0; row < 4; row++) for (let i = 0; i < 15; i++) { if (roll() < .07) continue; const x = -W * .97 + (i + .5 + (row % 2) * .4) * W * 1.86 / 15.4, k = half(x), y = k.h * (.13 + .2 * row), rust = roll() < .09; m.box([x, y, s * (k.d * (row === 3 ? .955 : .985) + .02 * (row % 2))], [W * .059, k.h * .096, .07], {paint: rust ? steel('#54463d', '#7d6250') : hull, turn: [s * (row === 3 ? -.34 : row === 0 ? .12 : 0), s * -Math.atan2(half(x + 1).d - k.d, 1), .012 * (roll() - .5)], worn: .04}); }
  // Frost on the back, over a spine of pipes and hatches.
  for (let i = 0; i < 6; i++) settled(m, -W * .82 + i * W * .3, half(-W * .82 + i * W * .3).h * .965, D * .12 * (i % 3 - 1), W * .2, D * .62, i);
  for (const z of [-.24, .24]) m.tube([[-W * .95, H * .99, z * D], [0, H * 1.0, z * D], [W * .6, H * .9, z * D]], [[0, .16], [1, .16]], {sides: 10, steps: 24, paint: BARE, ...METAL}); for (let i = 0; i < 8; i++) { const x = -W * .9 + i * W * .2; m.box([x, half(x).h * .97, 0], [.14, .16, D * .34], {paint: DARK}); }
  m.box([W * .3, H + .06, 0], [W * .13, .42, D * .3], {paint: hull, taper: .9, worn: .12}); m.box([W * .3, H + .52, 0], [W * .09, .08, D * .2], {paint: DARK}); lamp(m, [W * .3 + W * .13, H + .1, 0], [1, 0, 0], .24, '#ffb46a', .5);
  // Windows sunk in frames: one still has light. The red cargo door hangs from its rails.
  for (let i = 0; i < 6; i++) { const x = -W * .7 + i * W * .3, z = -half(x).d - .07; m.box([x, H * .56, z], [1.1, .68, .09], {paint: DARK, worn: .06}); m.box([x, H * .56, z - .08], [.86, .46, .03], {paint: i === 2 ? c('#8fe6ff') : c('#0d1418'), glow: i === 2 ? .7 : 0, coat: COAT.horn}); m.box([x, H * .56, z - .1], [.03, .46, .03], {paint: DARK}); }
  m.box([-W * .2, H * .33, D * 1.05], [W * .19, H * .22, .1], {paint: steel('#7c2817', '#aa4429'), turn: [.04, 0, .05]}); for (let i = 0; i < 7; i++) m.box([-W * .36 + i * W * .053, H * .33, D * 1.07 + .1], [.07, H * .2, .06], {paint: steel('#6a2213', '#8f3822'), turn: [.04, 0, .05]}); for (const y of [.08, .57]) m.box([-W * .2, H * y, D * 1.03], [W * .24, .1, .12], {paint: BARE});
  // Engines, half buried under the tail.
  for (const s of [-1, 1]) m.tube([[W * .86, H * .34, s * D * .3], [W * 1.0, H * .32, s * D * .3], [W * 1.08, H * .31, s * D * .3]], [[0, H * .15], [.45, H * .13], [1, H * .23]], {sides: 26, steps: 26, up: [0, 1, 0], paint: (t, a) => mix('#6f7678', '#2a1c16', t).multiplyScalar(.9 + .15 * Math.sin(a * 13)), ...METAL, shape: t => 1 + .02 * Math.tanh(5 * Math.sin(t * 60))});
  // The break: bare frames, torn floors, hanging cables.
  for (let i = 0; i < 7; i++) { const x = -W + .3 - i * .9, k = 1 - i * .09, arch = [[x, -.3, -D * .95 * k], [x - .1, H * .7 * k, -D * .9 * k], [x, H * k, 0], [x - .1, H * .7 * k, D * .9 * k], [x, -.3, D * .95 * k]].slice(0, i % 3 === 2 ? 3 : 5) as V[]; for (const e of [-.13, .13]) m.tube(arch.map(p => [p[0] + e, p[1], p[2]] as V), [[0, .07, .16], [1, .06, .14]], {sides: 6, steps: 22, up: [1, 0, 0], paint: steel('#3a3f41', '#6e655a'), ...METAL}); }
  for (const y of [.3, .62]) for (let i = 0; i < 6; i++) m.box([-W - .3 - 1.6 * roll(), H * y + .1 * roll(), (i / 5 - .5) * D * 1.5], [1.2 + 1.3 * roll(), .06, D * .13], {paint: steel('#3f4547', '#76695a'), turn: [.1 * (roll() - .5), .2 * (roll() - .5), .16 * roll()]});
  for (let i = 0; i < 12; i++) { const z = (roll() - .5) * D * 1.5, y = H * (.4 + .5 * roll()), l = 1 + 2.4 * roll(); m.tube([[-W + .2, y, z], [-W - .7, y - l * .4, z], [-W - .9 - roll(), y - l, z + .3]], [[0, .05], [1, .03]], {sides: 5, steps: 10, paint: i % 3 ? RUBBER : c('#8c3f1c'), ...METAL}); }
  for (let i = 0; i < 26; i++) { const x = (roll() - .5) * W * 1.7, s = i % 2 ? 1 : -1, k = half(x), y = k.h * .82; m.spike([x, y, s * k.d * .99], [x, y - .6 - 2.4 * roll() ** 2, s * k.d * 1.01], .1, {paint: c('#c9ebf6'), glow: .05}); }
  drift(m, W, D, 2.2, '#e8f4f8', roll); drift(m, W * .7, D * 1.06, 1.3, '#f1f8fa', roll);
}

/** Sculpts a machine of the preys at the measures of its work. False when the work is something else. */
export function reserveMachine(m: Morph, w: ReserveWork, h: ReserveHues, roll: Roll): boolean {
  const W = (w.w ?? 2) / 2, D = (w.d ?? 2) / 2, r = w.r ?? 1, tall = w.h ?? 3, ice = h.biome === 'ice';
  switch (w.kind) {
    case 'cargo': container(m, W, D, tall, ice, h.soil, roll); return true;
    case 'relay': probe(m, r, tall, '#ff4b2e', roll); return true;
    case 'beacon': beacon(m, r, tall, ice ? '#7fe8ff' : '#ff8a3c'); return true;
    case 'vent': pipe(m, W, tall, D, ice, h.soil, roll); return true;
    case 'drill': crawler(m, W, D, tall, ice, h.soil, roll); return true;
    case 'wreck': freighter(m, W, D, tall, roll); return true;
  }
  return false;
}
