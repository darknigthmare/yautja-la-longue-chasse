import * as T from 'three';
import {COAT, Morph, RIG, type V} from './exoMorph';
import {colour as c, fold, mix, type Ground, type ReserveHues} from './exoStone';
import {campRing, type ReserveWork} from './exoReserve';

/** Bodies of the dropping grounds, in metres. References: stills of the 2010 film (ribbed cages under their cloth, the camp of dead
 * wood and hides, the carved post, the great digger on the ridge). Sizes, and what no still shows, are ours: see the doc of the lot. */
const TAU = Math.PI * 2, dark = c('#0e1112');
/** Painted steel gone to rust along its edges and in long runs. */
const plate = (seed: number) => (t: number, a: number) => mix('#1f3336', '#54706f', .5 + .5 * Math.sin(t * 9 + a * 3 + seed)).lerp(c('#6b4a32'), .16 + .3 * Math.max(0, Math.sin(t * 23 + a * 5 + seed * 2)) ** 3);
const scrap = (seed: number) => (t: number, a: number) => mix('#120f0e', '#352b25', .5 + .5 * Math.sin(t * 11 + a * 4 + seed)).lerp(c('#5a3018'), .3 * Math.max(0, Math.sin(t * 31 + a * 7 + seed)));
const bone = (t: number, a: number) => mix('#8f7d5c', '#dccda6', .5 + .5 * Math.sin(t * 13 + a * 2)), gore = (t: number, a: number) => mix('#4a0f0e', '#93271e', .5 + .5 * Math.sin(t * 21 + a * 3));
/** Dead wood, silvered by the weather, dark in its splits. */
const drift = (t: number, a: number) => mix('#3b3027', '#a69377', .52 + .3 * Math.sin(a * 7 + t * 5) + .18 * Math.sin(a * 17 - t * 11));

/** The cage of one captive: a frame of plate at each end, tall fins down its sides with slots between them, two rails on its back. `open`: the door has blown out. */
function cage(m: Morph, w: number, d: number, h: number, seed: number, open: boolean) {
  const X = w / 2, Z = d / 2, paint = plate(seed), n = 7, lower = .16, mid = h / 2;
  m.box([0, lower / 2 + .06, 0], [X, .1, Z * .86], {paint}); m.box([0, h - .12, 0], [X, .09, Z * .8], {paint, ao: .8});
  // The dark inside, seen through the slots, and the pads where someone lay.
  m.box([.15, mid, 0], [X - .5, mid - .2, Z * .5], {paint: c('#14181a'), coat: COAT.stone, ao: .1});
  for (let i = 0; i < n; i++) {
    const x = -X + 1.35 + i * (w - 1.75) / (n - 1);
    for (const s of [-1, 1]) {
      // A fin: a blade of plate as tall as the cage, thick at its foot, standing out of the side and past the roof.
      m.box([x, mid, s * (Z * .8)], [.04, mid - .02, Z * .24], {paint, turn: [0, s * .2, 0]});
      m.box([x + .07, mid + .05, s * (Z + .14)], [.05, mid + .17, .2], {paint: plate(seed + i), turn: [0, s * .24, 0], taper: .86});
      m.box([x + .12, mid + .05, s * (Z + .33)], [.085, mid + .19, .03], {paint: plate(seed + i + 1), turn: [0, s * .24, 0]});
      if (i < n - 1) { m.box([x + (w - 1.75) / (n - 1) / 2, h * .2, s * Z * .74], [.3, h * .1, .04], {paint}); m.box([x + (w - 1.75) / (n - 1) / 2, h * .88, s * Z * .74], [.3, h * .07, .04], {paint}); for (const q of [-.13, .13]) m.box([x + (w - 1.75) / (n - 1) / 2 + q, mid, s * Z * .7], [.018, h * .34, .018], {paint: c('#4d5f61')}); }
    }
    m.box([x, h + .05, 0], [.06, .09, Z * 1.1], {paint});
  }
  // The two ends: a rim of plate, two square windows, bolts, a vent.
  const face = (x: number, tilt: number, drop: number) => {
    const at = (y: number, z: number): V => [x + (y - drop) * Math.sin(-tilt), drop + (y - drop) * Math.cos(tilt), z], turn: V = [0, 0, tilt];
    for (const s of [-1, 1]) { m.box(at(mid, s * (Z - .1)), [.1, mid + .06, .12], {paint, turn}); m.box(at(mid, 0), [.09, mid, .1], {paint, turn}); }
    for (const y of [.12, mid, h - .1]) m.box(at(y, 0), [.09, .13, Z], {paint, turn});
    for (const s of [-1, 1]) { m.box(at(h * .74, s * Z * .5), [.05, h * .17, Z * .36], {paint: dark, turn, ao: .3}); m.box(at(h * .27, s * Z * .5), [.05, h * .17, Z * .36], {paint: (t: number) => mix('#20292b', '#3d4d4f', t), turn}); for (let k = 0; k < 4; k++) m.box(at(h * (.18 + .055 * k), s * Z * .5), [.07, .015, Z * .3], {paint: c('#5f7173'), turn}); }
    for (const s of [-1, 1]) for (const y of [.12, mid, h - .1]) m.ball([at(y, 0)[0] - .1, at(y, 0)[1], s * (Z - .1)], [.045, .045, .045], {sides: 7, steps: 4, paint: c('#93a3a2'), coat: COAT.metal});
  };
  face(-X + .75, 0, 0); if (open) { m.box([-X - .9, .1, .3], [.85, .07, Z * .9], {paint, turn: [.05, .3, -.04]}); for (const s of [-1, 1]) m.box([-X - .9 + s * .1, .19, .3 + s * .5], [.4, .02, .3], {paint: dark, turn: [.05, .3, -.04]}); } else face(-X + .1, .06, 0);
  // Rails, cross ties and the straps that held the cloth.
  for (const s of [-1, 1]) m.tube([[-X - .25, h + .16, s * Z * .42], [X + .2, h + .16, s * Z * .42]], [[0, .04], [1, .04]], {sides: 6, steps: 2, paint: c('#4a5a5c'), coat: COAT.metal});
  for (let i = 0; i < 5; i++) m.tube([[-X + .5 + i * w * .21, h + .17, -Z * .6], [-X + .62 + i * w * .21, h + .17, Z * .6]], [[0, .03], [1, .03]], {sides: 5, steps: 2, paint: c('#3f4c4d'), coat: COAT.metal});
}
/** The cloth that brought it down: a khaki sail, in long folds from the branch that caught it. `lay`: thrown over a cage instead. */
function sail(m: Morph, tall: number, wide: number, seed: number, lay: boolean) {
  const cloth = (t: number, a: number) => mix('#5d5036', '#a08d66', .5 + .32 * Math.sin(a * 9 + t * 4 + seed) + .18 * Math.sin(a * 23 - t * 7));
  if (lay) {
    m.tube([[-wide * .5, .5, .2], [-wide * .2, tall * .8, .1], [wide * .16, tall, -.1], [wide * .5, tall * .3, .3], [wide * .66, .12, .6]], [[0, .7, .2], [.25, 1.6, .14], [.55, 1.8, .16], [.85, 1.5, .18], [1, .5, .08]], {sides: 40, steps: 34, up: [0, 1, 0], paint: cloth, coat: COAT.cloth, shape: (t, a) => 1 + .24 * Math.sin(a * 11 + t * 7 + seed) + .1 * Math.sin(a * 5 - t * 23)});
    return;
  }
  // Gathered at the top, wide in the wind below, one long corner trailing. Thin across, so that it reads as cloth from every side.
  m.tube([[-wide * .16, 0, 0], [-wide * .04, -tall * .22, .12], [wide * .1, -tall * .55, .05], [wide * .3, -tall * .86, -.1], [wide * .46, -tall * 1.05, 0]], [[0, .3, .16], [.1, wide * .3, .2], [.45, wide * .42, .16], [.8, wide * .3, .14], [1, .12, .05]],
    {sides: 58, steps: 46, up: [0, 0, 1], paint: cloth, coat: COAT.cloth, shape: (t, a) => 1 + (.5 * Math.sin(Math.sin(a) * 19 + t * 3 + seed) + .3 * Math.sin(Math.sin(a) * 41 + t * 2)) * Math.abs(Math.cos(a)) ** .5 * (.4 + t), hollow: (t, a) => .6 + .4 * Math.abs(Math.sin(Math.sin(a) * 19 + t * 3)), rig: {kind: RIG.sway, phase: seed, power: .12}});
  for (let i = 0; i < 9; i++) { const x = (i / 8 - .5) * wide * .55; m.tube([[-wide * .16 + x * .2, .2, 0], [x * .6, 1.2 + (i % 3) * .3, .3 * Math.sin(i * 2)], [x * .1 + .3, 2.6, 0]], [[0, .014], [1, .012]], {sides: 3, steps: 6, paint: c('#b9ad8c'), coat: COAT.bark}); }
}
/** One dead tree of the camp: a twisted trunk that forks, stripped of its bark. Returns the tips of its boughs. */
function snag(m: Morph, x: number, z: number, y0: number, tall: number, seed: number, lean = 0) {
  const tips: V[] = [], a0 = seed * 1.7, p = (t: number): V => [x + lean * t + .32 * Math.sin(t * 5 + seed) * tall * .1, y0 + tall * t, z + .3 * Math.cos(t * 4.4 + seed) * tall * .1];
  m.tube([[x, y0 - .6, z], p(.15), p(.4), p(.7), p(1)], [[0, tall * .1], [.12, tall * .062], [.5, tall * .04], [.85, tall * .024], [1, tall * .007]], {sides: 16, steps: 26, up: [0, 0, 1], paint: drift, coat: COAT.bark, shape: (t, a) => 1 + .2 * fold(a * 2.5 + t * 7 + seed) + .1 * Math.sin(a * 7 + t * 19), hollow: (t, a) => .55 + .45 * Math.abs(Math.sin(a * 2.5 + t * 7))});
  for (let i = 0; i < 6; i++) { const a = a0 + i * 1.05, l = tall * (.15 + .05 * (i % 3)); m.tube([[x + Math.sin(a) * .1, y0 + tall * .1, z + Math.cos(a) * .1], [x + Math.sin(a) * l * .55, y0 + .12, z + Math.cos(a) * l * .55], [x + Math.sin(a + .3) * l, y0 - .2, z + Math.cos(a + .3) * l]], [[0, tall * .035], [1, tall * .008]], {sides: 7, steps: 9, paint: drift, coat: COAT.bark, shape: (t, b) => 1 + .16 * Math.sin(b * 3 + t * 14)}); }
  for (let i = 0; i < 5; i++) {
    const t = .5 + .1 * i, a = a0 + i * 2.4, o = p(t), l = tall * (.34 - .035 * i), e: V = [o[0] + Math.sin(a) * l, o[1] + l * (.5 - .16 * (i % 3)), o[2] + Math.cos(a) * l], k: V = [o[0] + Math.sin(a + .5) * l * .5, o[1] + l * .42, o[2] + Math.cos(a + .5) * l * .5]; tips.push(k);
    m.tube([o, k, e], [[0, tall * .024], [.6, tall * .014], [1, tall * .003]], {sides: 8, steps: 12, paint: drift, coat: COAT.bark, shape: (u, b) => 1 + .16 * Math.sin(b * 3 + u * 17 + i)});
    for (const s of [-1, 1]) m.tube([k, [k[0] + Math.sin(a + s) * l * .3, k[1] + l * .22, k[2] + Math.cos(a + s) * l * .3]], [[0, tall * .01], [1, tall * .002]], {sides: 5, steps: 3, paint: drift, coat: COAT.bark});
  }
  return tips;
}
/** Vertebrae, ribs and small skulls on a sinew. */
function string(m: Morph, from: V, l: number, seed: number, red: boolean) {
  const n = Math.round(l / .13); m.tube([from, [from[0], from[1] - l, from[2]]], [[0, .012], [1, .012]], {sides: 4, steps: 2, paint: c('#3a261b'), coat: COAT.bark});
  for (let i = 0; i < n; i++) { const y = from[1] - (i + .5) * l / n, k = 1 - .4 * i / n, a = i * 1.9 + seed, paint = red ? gore : bone; m.ball([from[0], y, from[2]], [.07 * k, .05, .07 * k], {sides: 7, steps: 5, paint, coat: red ? COAT.flesh : COAT.horn}); for (const s of [0, 2.1, 4.2]) m.spike([from[0], y, from[2]], [from[0] + Math.sin(a * .2 + s) * .2 * k, y - .05, from[2] + Math.cos(a * .2 + s) * .2 * k], .022, {paint, coat: red ? COAT.flesh : COAT.horn, sides: 4}); }
}
/** A flayed trunk stretched on its own ribs, hung by two red sinews. */
function hide(m: Morph, at: V, tall: number, seed: number, turn: number) {
  const s = Math.sin(turn), k = Math.cos(turn), on = (x: number, y: number, z: number): V => [at[0] + x * k + z * s, at[1] - y, at[2] - x * s + z * k], W = tall * .27;
  for (const q of [-1, 1]) m.tube([on(q * W * .7, 0, 0), on(q * W * .5, -tall * .24, .03), on(q * W * .42, -tall * .5, 0)], [[0, .05], [.5, .035], [1, .025]], {sides: 7, steps: 9, paint: gore, coat: COAT.flesh, shape: t => 1 + .3 * Math.sin(t * 28)});
  m.tube([on(0, 0, 0), on(0, tall * .5, -.06), on(0, tall, 0)], [[0, W * .74, .05], [.12, W * 1.05, .07], [.5, W * .9, .09], [.8, W * .82, .06], [1, W * .3, .02]], {sides: 40, steps: 40, up: [s, 0, k], coat: COAT.skin, paint: (t, a) => mix('#8a6236', '#d6b27a', .5 + .5 * Math.sin(t * 27)).lerp(c('#6d2417'), .5 * Math.max(0, Math.abs(Math.sin(a)) - .75) * 4 * (.5 + .5 * Math.sin(t * 40 + a))),
    shape: (t, a) => 1 + (.4 * Math.abs(Math.sin(t * 24 - Math.abs(Math.sin(a)) * 1.4)) * (t > .14 && t < .7 ? 1 : .2)) * Math.abs(Math.cos(a)) + .08 * Math.sin(a * 9 + t * 13 + seed), hollow: (t, a) => .55 + .45 * Math.abs(Math.sin(t * 24 - Math.abs(Math.sin(a)) * 1.4))});
  for (const q of [-1, 1]) m.tube([on(q * W * 1.08, -.1, -.05), on(q * W * .98, tall * 1.06, -.05)], [[0, .035], [1, .03]], {sides: 6, steps: 4, paint: drift, coat: COAT.bark});
}
/** A skull as big as a boulder, spiked on a trunk: nobody of the camp says whose it was. */
function skull(m: Morph, at: V, r: number, turn: number) {
  const s = Math.sin(turn), k = Math.cos(turn), on = (x: number, y: number, z: number): V => [at[0] + x * k - z * s, at[1] + y, at[2] + x * s + z * k], old = (t: number, a: number) => mix('#3f3a33', '#8d8371', .5 + .5 * Math.sin(t * 7 + a * 3));
  const local = (v: T.Vector3) => ({x: v.x * k + v.z * s, y: v.y, z: -v.x * s + v.z * k});
  m.ball(on(0, 0, 0), [r * .82, r * .86, r], {sides: 40, steps: 30, paint: old, coat: COAT.horn, shape: v => { const q = local(v), eye = Math.exp(-(((Math.abs(q.x) - .36) / .2) ** 2) - ((q.y + .12) / .2) ** 2) * (q.z < 0 ? 1 : 0), nose = Math.exp(-((q.x / .1) ** 2) - ((q.y + .46) / .13) ** 2) * (q.z < 0 ? 1 : 0); return 1 - .34 * eye - .24 * nose - .16 * Math.max(0, -q.y - .55) + .06 * Math.exp(-(((Math.abs(q.x) - .34) / .22) ** 2) - ((q.y - .12) / .07) ** 2) * (q.z < 0 ? 1 : 0); }, hollow: () => .8});
  m.ball(on(0, -r * .82, -r * .42), [r * .44, r * .26, r * .44], {sides: 24, steps: 12, paint: old, coat: COAT.horn});
  for (let i = 0; i < 12; i++) { const a = (i - 5.5) * .2; for (const y of [-.62, -.78]) m.ball(on(Math.sin(a) * r * .42, r * y, -r * .4 - Math.cos(a) * r * .43), [r * .04, r * .075, r * .035], {sides: 6, steps: 5, paint: c('#a89c80'), coat: COAT.horn}); }
}
/** The post: eight feet of grey stone-like alloy, squared, its faces crowded with raised whorls. */
function post(m: Morph, r: number, tall: number, seed: number) {
  const stone = (t: number, a: number) => mix('#4b5058', '#8b8a86', .5 + .4 * Math.sin(t * 5 + a * 2)).lerp(c('#6a4a33'), .2 * Math.max(0, Math.sin(t * 17 + a * 3))), square = (a: number) => (Math.abs(Math.sin(a)) ** 14 + Math.abs(Math.cos(a)) ** 14) ** (-1 / 14);
  m.tube([[0, -1, 0], [0, tall * .5, 0], [0, tall, 0]], [[0, r * 1.12], [.5, r], [.94, r * .9], [1, r * .66]], {sides: 40, steps: 10, up: [0, 0, 1], paint: stone, coat: COAT.stone, shape: (_, a) => square(a), hollow: () => .45});
  // Whorls: open rings, hooks and drops, never twice the same, raised by three fingers on each face.
  const h = (i: number) => { const v = Math.sin(i * 91.7 + seed * 13.1) * 43758.5453; return v - Math.floor(v); }; let id = 0;
  const wideAt = (y: number) => { const t = Math.min(1, Math.max(0, (y + 1) / (tall + 1))), ease = (u: number) => u * u * (3 - 2 * u); return r * (t < .5 ? 1.12 - .12 * ease(t / .5) : 1 - .1 * ease(Math.min(1, (t - .5) / .44))); };
  for (let side = 0; side < 4; side++) {
    const q = side * Math.PI / 2, s = Math.sin(q), k = Math.cos(q), rows = Math.round(tall / .3);
    for (let j = 0; j < rows; j++) for (let i = 0; i < 5; i++) {
      id++; const y = .25 + (j + .5 + .45 * (h(id) - .5)) * (tall - .7) / rows, u0 = ((i + .5 + .3 * (h(id + 30) - .5)) / 5 - .5) * 1.86 * wideAt(y), size = .12 + .09 * h(id + 400), from = h(id + 90) * TAU, span = (h(id + 60) > .5 ? 1 : -1) * (1.4 + 3.9 * h(id + 170)), pts: V[] = [], n = 7;
      for (let e = 0; e <= n; e++) { const t = e / n, a = from + span * t, g = size * (.3 + .7 * t), v = Math.max(.05, y + Math.sin(a) * g * 1.2), wide = wideAt(v), u = Math.max(-wide * .97, Math.min(wide * .97, u0 + Math.cos(a) * g)); pts.push([u * k + (wide + .015) * s, v, -u * s + (wide + .015) * k]); }
      m.tube(pts, [[0, .016], [.25, .045 + .02 * h(id + 7)], [.7, .038], [1, .012]], {sides: 5, steps: 11, up: [s, 0, k], paint: (t, a) => stone(t, a).multiplyScalar(1.12), coat: COAT.stone, hollow: () => 1});
    }
  }
}
/** Fire on a stake: a basket of iron, coals, tongues that sway. */
function torch(m: Morph, x: number, z: number, y0: number, tall: number, seed: number) {
  m.tube([[x, y0 - .4, z], [x + .06, y0 + tall, z]], [[0, .08], [1, .05]], {sides: 7, steps: 4, paint: drift, coat: COAT.bark}); m.turned([x + .06, y0 + tall, z], [[.05, -.1], [.2, .02], [.24, .2]], {sides: 10, paint: c('#2a2320'), coat: COAT.metal});
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + seed, d = .1 * Math.sqrt(i / 2), l = .95 - .1 * i; m.tube([[x + .06 + Math.sin(a) * d, y0 + tall + .1, z + Math.cos(a) * d], [x + .1 + Math.sin(a + .6) * d, y0 + tall + .1 + l * .5, z + Math.cos(a + .6) * d], [x + .14 + .12 * Math.sin(i), y0 + tall + .1 + l, z]], [[0, .09], [.35, .1], [1, .005]], {sides: 7, steps: 8, paint: (t: number) => mix('#ffd27a', '#ff5a14', t), coat: COAT.horn, glow: 1, rig: {kind: RIG.sway, phase: i + seed, power: .5}}); }
}
/** The camp: a ring of snags hung with hides and strings, the great skull before it, and fire. */
function camp(m: Morph, r: number, ground: Ground, seed: number) {
  const ring = campRing(r), n = ring.length;
  for (let i = 0; i < n; i++) {
    const {x, z} = ring[i], y = ground(x, z), tips = snag(m, x, z, y, 5.4 + 2.6 * Math.abs(Math.sin(i * 1.9)), seed + i, 1.2 * Math.sin(i * 3.1));
    tips.forEach((p, k) => { if (p[1] - y > 2.6) string(m, p, Math.min(p[1] - y - .7, 1.4 + .5 * (k % 3)), i + k, (i * 3 + k) % 4 === 0); });
    // Every second snag carries a bough to the next one, with a hide under it.
    if (i % 2 === 0 && i < n - 1) { const {x: X, z: Z} = ring[i + 1], high = 4.4, y1 = ground(X, Z); m.tube([[x, y + high, z], [(x + X) / 2, (y + y1) / 2 + high + .25, (z + Z) / 2], [X, y1 + high, Z]], [[0, .11], [.5, .08], [1, .1]], {sides: 8, steps: 14, paint: drift, coat: COAT.bark, shape: (t, q) => 1 + .15 * Math.sin(q * 3 + t * 21)}); hide(m, [(x + X) / 2, (y + y1) / 2 + high - .95, (z + Z) / 2], 2.1, i, Math.atan2(x + X, z + Z)); }
  }
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1, d = r * (.35 + .5 * Math.abs(Math.sin(i * 1.3))), x = Math.sin(a) * d, z = Math.cos(a) * d, y = ground(x, z); for (let k = 0; k < 6; k++) { const b = k * 1.05 + i; m.tube([[x, y - .2, z], [x + Math.sin(b) * .4, y + .5 + .3 * (k % 3), z + Math.cos(b) * .4], [x + Math.sin(b + .5) * .75, y + .55 * (k % 4), z + Math.cos(b + .5) * .75]], [[0, .2], [.5, .1], [1, .015]], {sides: 7, steps: 9, paint: drift, coat: COAT.bark, shape: (t, q) => 1 + .2 * Math.sin(q * 3 + t * 13)}); } }
  for (let i = 0; i < 40; i++) { const a = i * 2.4, d = r * .8 * Math.sqrt((i + .5) / 40), x = Math.sin(a) * d, z = Math.cos(a) * d, y = ground(x, z), b = i * 1.7; m.tube([[x - Math.sin(b) * .22, y + .05, z - Math.cos(b) * .22], [x + Math.sin(b) * .22, y + .06, z + Math.cos(b) * .22]], [[0, .05], [.2, .025], [.8, .025], [1, .05]], {sides: 6, steps: 5, paint: bone, coat: COAT.horn}); }
  const sx = r * .1, sz = r * .5, sy = ground(sx, sz); m.tube([[sx, sy - .5, sz], [sx, sy + 1.5, sz]], [[0, .3], [1, .16]], {sides: 10, steps: 6, paint: drift, coat: COAT.bark}); skull(m, [sx, sy + 2.2, sz], .95, 2.6);
  for (const [x, z, l] of [[-r * .35, r * .1, 1.7], [r * .42, -r * .2, 2], [-r * .1, -r * .55, 1.6]]) torch(m, x, z, ground(x, z), l, x);
}
/** A girder of the digger: two chords, their lattice, torn sheets on its flanks. */
function boom(m: Morph, path: V[], r0: number, r1: number, seed: number, n: number) {
  const line = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p))), at = (t: number, u: number, v: number): V => { const p = line.getPoint(t), d = line.getTangent(t), s = new T.Vector3(-d.z, 0, d.x).normalize(), q = new T.Vector3().crossVectors(s, d), r = r0 + (r1 - r0) * t; return [p.x + s.x * u * r + q.x * v * r, p.y + q.y * v * r, p.z + s.z * u * r + q.z * v * r]; };
  const h = (i: number) => { const v = Math.sin(i * 57.3 + seed * 9.1) * 43758.5453; return v - Math.floor(v); }, turn = Math.atan2(-(path[path.length - 1][2] - path[0][2]), path[path.length - 1][0] - path[0][0]), rise = Math.atan2(path[path.length - 1][1] - path[0][1], Math.hypot(path[path.length - 1][0] - path[0][0], path[path.length - 1][2] - path[0][2]));
  for (const [u, v] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) m.tube([0, .25, .5, .75, 1].map(t => at(t, u, v)), [[0, r0 * .13], [1, r1 * .12]], {sides: 8, steps: 24, paint: scrap(seed), coat: COAT.metal});
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n;
    for (const u of [-1, 1]) m.tube([at(a, u, i % 2 ? 1 : -1), at(b, u, i % 2 ? -1 : 1)], [[0, r0 * .07], [1, r0 * .07]], {sides: 5, steps: 2, paint: scrap(i), coat: COAT.metal});
    for (const v of [-1, 1]) m.tube([at(a, -1, v), at(a, 1, v)], [[0, r0 * .06], [1, r0 * .06]], {sides: 5, steps: 2, paint: scrap(i + 3), coat: COAT.metal});
    // Hull sheets, some gone, some hanging: no edge is whole.
    for (let k = 0; k < 5; k++) { const g = i * 7 + k; if (h(g) < .2) continue; const u = k < 2 ? k * 2 - 1 : h(g + 5) * 2 - 1, v = k < 2 ? h(g + 9) * 1.4 - .7 : k < 4 ? 1.02 : -1.02, l = (r0 + (r1 - r0) * a), p = at(a + h(g + 2) / n, u * 1.04, v), size: V = [l * (.35 + .55 * h(g + 3)), k < 2 ? l * (.3 + .5 * h(g + 4)) : .07, k < 2 ? .07 : l * (.35 + .4 * h(g + 6))]; m.box(p, size, {paint: scrap(g), turn: [(h(g + 7) - .5) * .35, turn + (h(g + 8) - .5) * .22, rise + (h(g + 11) - .5) * .35], ao: .4}); }
  }
  // The end is torn open: spars like broken fingers.
  for (let i = 0; i < 9; i++) { const u = h(i + 60) * 2 - 1, v = h(i + 80) * 2 - 1, p = at(1, u, v), q = at(.9, u, v), k = 1.2 + 2.2 * h(i + 99); m.tube([q, p, [p[0] + (p[0] - q[0]) * k * .6, p[1] + (p[1] - q[1]) * k * .5 - h(i + 40) * r1 * .5, p[2] + (p[2] - q[2]) * k * .6]], [[0, r1 * .09], [1, r1 * .02]], {sides: 5, steps: 5, paint: scrap(i), coat: COAT.metal}); }
}
/** One of its tracks: what one walks on. Its wheels look outward. */
function tread(m: Morph, w: number, track: number, h: number, seed: number) {
  const X = w / 2, z = 0;
  m.tube([[-X, h * .5, z], [X, h * .5, z]], [[0, track * .5, h * .3], [.07, track * .5, h * .5], [.93, track * .5, h * .5], [1, track * .5, h * .3]], {sides: 40, steps: 8, up: [0, 1, 0], paint: c('#1f1c1a'), coat: COAT.metal, shape: (_, a) => (Math.abs(Math.sin(a)) ** 9 + Math.abs(Math.cos(a)) ** 9) ** (-1 / 9)});
  const n = Math.round(w / 1.5); for (let i = 0; i < n; i++) { const x = -X + (i + .5) * w / n, end = Math.max(0, Math.abs(x) - X * .88) / (X * .12); m.box([x, h + .1 - end * h * .18, z], [.55, .16, track * .52], {paint: scrap(seed + i), turn: [0, 0, -Math.sign(x) * end * .5]}); for (const q of [-1, 1]) m.box([x, h * .5, z + q * track * .5], [.5, h * .44 * (1 - .3 * end), .1], {paint: scrap(seed + i + 5), ao: .4}); }
  for (let i = 0; i < 7; i++) { const x = -X * .82 + i * X * .273; m.tube([[x, h * .46, z + track * .48], [x, h * .46, z + (track * .5 + .7)]], [[0, h * .3], [1, h * .26]], {sides: 20, steps: 2, up: [0, 1, 0], paint: scrap(seed + i + 9), coat: COAT.metal}); m.tube([[x, h * .46, z + (track * .5 + .7)], [x, h * .46, z + (track * .5 + .95)]], [[0, h * .1], [1, h * .08]], {sides: 10, steps: 2, up: [0, 1, 0], paint: c('#15110f'), coat: COAT.metal}); }
}
/** The great digger, rusting where it stopped. One walks between them, under its belly, in bars of light. */
function digger(m: Morph, w: number, d: number, h: number, seed: number) {
  const X = w / 2, Z = d / 2, track = 6.4;
  // The belly: slats with the sky between them, girders, hanging cables.
  const inner = Z - track, roof = h + 1.1;
  for (let i = 0; i < 34; i++) { const x = -X * .92 + i * w * .92 / 33; if (i % 11 === 7) continue; m.box([x, roof, 0], [.24, .06, inner + .3], {paint: scrap(i), turn: [0, .02 * Math.sin(i * 5), .5]}); }
  for (let i = 0; i < 8; i++) { const x = -X * .9 + i * w * .9 / 7; m.box([x, roof + .4, 0], [.3, .4, inner + 1.2], {paint: scrap(i + 2)}); for (const s of [-1, 1]) m.box([x, h * .55, s * (inner - .12)], [.22, h * .6, .2], {paint: scrap(i + 7)}); }
  for (let i = 0; i < 22; i++) { const x = -X * .85 + 0 + i * w * .85 / 21, z = (inner - .8) * Math.sin(i * 2.7), l = 1.2 + 2.4 * Math.abs(Math.sin(i * 1.7)); m.tube([[x, roof, z], [x + .5, roof - l, z + .3], [x + 1.1, roof - .3, z + .5 * Math.cos(i)]], [[0, .045], [1, .04]], {sides: 5, steps: 12, paint: i % 4 ? c('#1b1816') : c('#5a2c1a'), coat: COAT.bark}); }
  // The body over the tracks, stepped, every deck shorter; then the three arms over the void.
  for (const [x, y, hx, hy, hz] of [[X * .12, h + 3.4, X * .78, 1.9, Z * .84], [X * .24, h + 7.6, X * .58, 2.4, Z * .66], [X * .4, h + 12.4, X * .36, 2.6, Z * .5], [X * .5, h + 16.6, X * .2, 1.9, Z * .34]] as const) {
    m.box([x, y, 0], [hx, hy, hz], {paint: c('#14110f'), taper: .94, ao: .3}); const n = Math.round(hx * 1.1), h1 = (i: number) => { const v = Math.sin(i * 77.7 + hx * 3.1) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < n * 5; i++) for (const s of [-1, 1]) { const g = i * 2 + (s > 0 ? 1 : 0), px = x + (h1(g) * 2 - 1) * hx * .97, py = y + (h1(g + 200) * 2 - 1) * hy * .92, big = .5 + 1.9 * h1(g + 300) ** 2;
      m.box([px, py, s * (hz + .1 + .4 * h1(g + 400))], [big * (.6 + .6 * h1(g + 500)), big * (.35 + .7 * h1(g + 600)), .06], {paint: scrap(g), turn: [(h1(g + 700) - .5) * .5, (h1(g + 800) - .5) * .4, (h1(g + 900) - .5) * .3], ao: .35});
      if (i % 6 === 0) m.box([px, py + .4, s * (hz + .6)], [.45, .3, .05], {paint: dark}); if (i % 4 === 1) m.tube([[px - 1.6, py, s * (hz + .5)], [px, py - .3, s * (hz + .8)], [px + 2, py + .2, s * (hz + .45)]], [[0, .16], [1, .13]], {sides: 7, steps: 7, paint: scrap(g + 1), coat: COAT.metal});
    }
    for (let i = 0; i < n * 2; i++) { const px = x - hx + (i + .5) * hx / n, l = .8 + 3 * Math.abs(Math.sin(i * 2.3)) ** 3; m.tube([[px, y + hy - .2, hz * .8 * Math.sin(i * 1.9)], [px + .2, y + hy + l, hz * .8 * Math.sin(i * 1.9)]], [[0, .14], [1, .06]], {sides: 5, steps: 2, paint: scrap(i), coat: COAT.metal}); }
  }
  boom(m, [[-X * .3, h + 9, 0], [-X * .95, h + 15, 1], [-X * 1.55, h + 23, 2.5]], 3.6, 4.3, seed, 11);
  boom(m, [[-X * .5, h + 4, -Z * .5], [-X * 1.3, h + 7, -Z * .62], [-X * 2.05, h + 11, -Z * .7]], 2.7, 1.5, seed + 3, 13);
  boom(m, [[-X * .5, h + 2.6, Z * .55], [-X * 1.2, h + 3.6, Z * .72], [-X * 1.8, h + 6, Z * .9]], 2.2, 1.1, seed + 5, 12);
  // The heads that bit the rock: a drum of buckets at the end of the great arm.
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, x = -X * 1.62, y = h + 24, r = 5.2; m.box([x + Math.cos(a) * r, y + Math.sin(a) * r * .8, 2.6], [1.3, .9, 2.1], {paint: scrap(i), turn: [0, 0, a], ao: .4}); m.tube([[x, y, 2.6], [x + Math.cos(a) * r, y + Math.sin(a) * r * .8, 2.6]], [[0, .3], [1, .2]], {sides: 6, steps: 2, paint: scrap(i + 4), coat: COAT.metal}); }
}

/** The works that only the dropping grounds know. False when this one belongs elsewhere. */
export function preserveWork(m: Morph, w: ReserveWork, ground: Ground, h: ReserveHues, seed: number) {
  switch (w.kind) {
    case 'cage': cage(m, w.w!, w.d!, w.h!, seed, w.air === undefined && seed % 2 === 0); return true;
    case 'sail': sail(m, w.h!, w.w ?? 5, seed, !w.air); return true;
    case 'camp': camp(m, w.r!, ground, seed); return true;
    case 'post': post(m, w.r!, w.h!, seed); return true;
    case 'track': tread(m, w.w!, w.d!, w.h!, seed); return true;
    case 'digger': digger(m, w.w!, w.d!, w.h!, seed); return true;
    case 'snag': snag(m, 0, 0, 0, w.h!, seed).forEach((p, k) => { if (k % 2) m.tube([p, [p[0] + .1, p[1] - 1.4, p[2]]], [[0, .03], [1, .01]], {sides: 4, steps: 4, paint: mix(h.live, '#4a4a2a', .5), coat: COAT.bark, rig: {kind: RIG.sway, phase: k, power: .25}}); }); return true;
    default: return false;
  }
}
