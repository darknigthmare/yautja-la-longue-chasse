import * as T from 'three';
import {COAT, Morph, type V} from './exoMorph';
import {buttresses, offeringSlabs, pyramid as plan, pyramidFace, type Box, type PyramidRoom} from './exoPyramid';
import {colour as c, mix} from './exoStone';

/** The stones of the old pyramid, in metres. References: stills of the 2004 film and photos of its sets (smooth slopes under nine
 * narrow steps, one stair with its borders, a broad flight at its foot; inside, black wet blocks, leaning buttresses, a floor of
 * square slabs with a round seal, column-like guardians with a two-pointed spear, the Mother held in crossed bars and chains, the
 * room of the eggs under a blue shaft of light). Plan and sizes are ours: see the doc. */
const {sin, cos, abs, PI, max, min, round, hypot, floor} = Math;
const hash = (a: number, b = 0, s = 0) => { const v = sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - floor(v); };
const STONE = {coat: COAT.stone} as const, METAL = {coat: COAT.alloy} as const;
const outer = (k: number) => mix('#4b4842', '#837d70', .25 + .6 * hash(k, 3)), inner = (k: number) => mix('#1b2326', '#48565a', .12 + .7 * hash(k, 5) ** 1.4), carved = (k: number) => mix('#20282a', '#5f6d6e', .3 + .5 * hash(k, 9));
const iron = (t: number, a: number) => mix('#2c2a2a', '#7d7974', .5 + .4 * sin(t * 11 + a * 3)), bone = (t: number, a: number) => mix('#6d6350', '#cbbf9f', .55 + .3 * sin(t * 9 + a * 2)), ember = c('#ff8a35');
/** One sign in a square of side 2: three strokes at right angles and a dot. `put` draws a bar from its middle and its halves. */
function sign(seed: number, put: (x: number, y: number, w: number, h: number) => void) {
  const q = (i: number) => hash(seed, i, 2), x = q(1) > .5 ? -.55 : .55;
  put(x, 0, .13, .8); put(0, q(2) > .5 ? .7 : -.7, .62, .13); if (q(3) > .35) put(-x * .4, (q(4) - .5) * .7, .5, .12); if (q(5) > .4) put(-x, (q(6) - .5) * .9, .13, .32 + .3 * q(7)); if (q(8) > .5) put(-x * .1, (q(9) - .5) * 1.1, .14, .14);
}
/** A wall of blocks from `a` to `b`, laid in courses, between two heights. `gap`: the openings, along the wall. `lean`: metres it leans in at its top. */
function masonry(m: Morph, a: readonly [number, number], b: readonly [number, number], o: {low: number; high: number; long: number; tall: number; thick: number; paint: (k: number) => T.Color; gaps?: (y: number) => readonly (readonly [number, number])[]; lean?: number; seed: number; relief?: number}) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, turn = Math.atan2(-dz, dx), rows = max(1, round((o.high - o.low) / o.tall)), tall = (o.high - o.low) / rows;
  // The inner side of the wall is on the right of the way from `a` to `b`.
  for (let j = 0; j < rows; j++) {
    const y = o.low + (j + .5) * tall, holes = o.gaps?.(y) ?? []; let from = 0; const spans: [number, number][] = [];
    for (const [p, q] of [...holes].sort((s, t) => s[0] - t[0])) { if (p > from + .05) spans.push([from, p]); from = max(from, q); } if (from < L - .05) spans.push([from, L]);
    for (const [p, q] of spans) {
      const n = max(1, round((q - p) / o.long)), step = (q - p) / n, shift = j % 2 && n > 1 ? step / 2 : 0;
      for (let i = 0; i < n + (shift ? 1 : 0); i++) {
        const s0 = max(p, p + i * step - shift), s1 = min(q, p + (i + 1) * step - shift); if (s1 - s0 < .06) continue;
        const s = (s0 + s1) / 2, seed = o.seed + j * 31 + i * 7 + p, push = (o.relief ?? .05) * (hash(seed, 1) - .5) + (o.lean ?? 0) * (y - o.low) / (o.high - o.low) - o.thick / 2;
        m.box([a[0] + dx * s - dz * push, y, a[1] + dz * s + dx * push], [(s1 - s0) / 2 - .006, tall / 2 - .006, o.thick / 2], {paint: o.paint(seed), ...STONE, turn: [0, turn, 0], worn: .035, ao: .8});
      }
    }
  }
}
/** Its four faces, its stair, its broad flight and the open way that leads to the door. */
function outside(m: Morph, near: number) {
  const {half, shoulder, shoulderM, head, highM, steps, stair, notch} = plan, bold = near < .3 ? 2.2 : near < .8 ? 1.4 : 1, rows = round(11 / bold), rise = shoulderM / rows, slope = Math.atan2(half - shoulder, shoulderM);
  const free = (side: number, s: number, y: number, room = 0) => side !== 0 || !(abs(s) < stair.half + stair.cheek + room || s > notch[0] - 1.2 - room && s < notch[2] + 1.2 + room && y < shoulderM);
  for (let side = 0; side < 4; side++) {
    const a = side * PI / 2, put = (s: number, y: number, r: number, hs: number, hy: number, hr: number, tip: number, k: number, x = false) => m.box([cos(a) * s + sin(a) * r, y, -sin(a) * s + cos(a) * r], [hs, hy, hr], {paint: outer(k).multiplyScalar(x ? .8 : 1), ...STONE, turn: [-tip, a, 0], worn: .06, ao: .75});
    for (let j = 0; j < rows; j++) {
      const y = (j + .5) * rise, r = half - (half - shoulder) * y / shoulderM, n = round(2 * r / (4.6 * bold)), w = 2 * r / n;
      for (let i = 0; i < n; i++) {
        const s = -r + (i + .5 + (j % 2 ? .25 : -.25)) * w; if (abs(s) > r) continue;
        const cutL = side === 0 && y < shoulderM ? [[-stair.half - stair.cheek, stair.half + stair.cheek], [notch[0] - 1.1, notch[2] + 1.1]] : [];
        // A block that meets the stair or the way in is cut along it.
        let parts: [number, number][] = [[max(-r, s - w / 2), min(r, s + w / 2)]];
        for (const [p, q] of cutL) parts = parts.flatMap(([u, v]): [number, number][] => v <= p || u >= q ? [[u, v]] : [...(u < p ? [[u, p] as [number, number]] : []), ...(v > q ? [[q, v] as [number, number]] : [])]);
        for (const [u, v] of parts) if (v - u > .15) put((u + v) / 2, y, r - .62, (v - u) / 2 - .02, rise / cos(slope) / 2 - .02, .62 + .09 * hash(i, j, side), slope, i * 3 + j * 17 + side * 91);
      }
    }
    for (let j = 0; j < steps; j++) {
      const r = shoulder - (shoulder - head) * j / steps, tall = (highM - shoulderM) / steps, y0 = shoulderM + j * tall, n = max(3, round(2 * r / (3.6 * bold)));
      for (let k = 0; k < (near < .3 ? 1 : 2); k++) { const q = near < .3 ? 1 : 2, y = y0 + (k + .5) * tall / q; for (let i = 0; i < n; i++) { const w = 2 * r / n, s = -r + (i + .5) * w; if (free(side, s, y)) put(s, y, r - 1.35 - (k ? 0 : -.1), w / 2 - .025, tall / q / 2 - .015, 1.35, 0, i * 5 + j * 13 + k * 3 + side * 7, !k); } }
      // The lip of each step.
      if (near > .3) for (const [u, v] of side ? [[-r, r]] : [[-r, -stair.half - stair.cheek], [stair.half + stair.cheek, r]]) put((u + v) / 2, y0 + tall - .1, r - .9, (v - u) / 2 + .1, .1, 1.05, 0, j + side);
    }
  }
  // The four edges of the slope, where the courses of two faces meet.
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = round(16 / bold), run = half - shoulder, long = hypot(run * Math.SQRT2, shoulderM) / n, tip = Math.atan2(shoulderM, run * Math.SQRT2); for (let i = 0; i < n; i++) { const t = (i + .5) / n, r = half - run * t; m.box([a * (r - .55), shoulderM * t - .3, b * (r - .55)], [.95, .8, long / 2 - .02], {paint: outer(i * 7 + a + b * 3), ...STONE, turn: [tip, Math.atan2(a, b), 0], worn: .08}); } }
  // The floors of the steps and of the top, in one piece each.
  for (let j = 0; j < steps; j++) { const r = shoulder - (shoulder - head) * j / steps - .4, y = shoulderM + (highM - shoulderM) * (j + 1) / steps; m.box([0, y - .32, 0], [r, .3, r], {paint: outer(j * 3).multiplyScalar(.85), ...STONE}); }
  for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) m.box([i * 2.25, highM - .02, k * 2.25], [1.1, .06, 1.1], {paint: outer(i * 5 + k), ...STONE});
  // The stair: one straight line from the ground to the top, between two borders.
  const run = stair.foot - head, n = round(highM / (.29 * bold)), way = Math.atan2(highM, run);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = highM * (i + 1) / n; m.box([0, y - .5, stair.foot - run * t], [stair.half, .5, run / n * .56], {paint: outer(i * 1.7).multiplyScalar(1.12), ...STONE, worn: .03}); }
  for (const e of [-1, 1]) for (let i = 0, q = round(22 / bold); i < q; i++) { const t = (i + .5) / q; m.box([e * (stair.half + stair.cheek / 2), highM * t + .1, stair.foot - run * t], [stair.cheek / 2, .95, run / cos(way) / q / 2 - .02], {paint: outer(i * 7 + e), ...STONE, turn: [way, 0, 0]}); }
  // The broad flight, on both sides, laid flat on the slope.
  const broad = round(shoulderM / 2 / (.36 * bold));
  for (const e of [-1, 1]) { const u0 = stair.half + stair.cheek, u1 = 17.6; for (let i = 0; i < broad; i++) { const y = shoulderM / 2 * (i + 1) / broad, z = half - (half - shoulder) * (y - .36 * bold) / shoulderM; m.box([e * (u0 + u1) / 2, y - .2, z + .35], [(u1 - u0) / 2 - .5, .26, .6 * bold], {paint: outer(i * 2.3 + e).multiplyScalar(.92), ...STONE, worn: .03}); } m.box([e * u1, shoulderM / 4 + .2, half - (half - shoulder) / 4 + .3], [.55, .85, hypot(shoulderM, half - shoulder) / 4 + .3], {paint: outer(e * 9), ...STONE, turn: [Math.atan2(shoulderM, half - shoulder), 0, 0]}); }
  // The way in, cut through the slope: two walls, a lintel that carries the mark of the clan, and the flags of the ground.
  for (const [a, b, s] of [[[notch[0], half], [notch[0], shoulder], 3], [[notch[2], shoulder], [notch[2], half], 5]] as const) {
    const parts = 9; for (let i = 0; i < parts; i++) { const z0 = a[1] + (b[1] - a[1]) * i / parts, z1 = a[1] + (b[1] - a[1]) * (i + 1) / parts, high = max(.5, pyramidFace(max(z0, z1)) + 1); masonry(m, [a[0], z0], [b[0], z1], {low: -.3, high, long: 2.2 * bold, tall: 1.05 * bold, thick: 1.1, paint: outer, seed: s * 40 + i * 11}); }
  }
  const mid = (notch[0] + notch[2]) / 2, door = plan.rooms[0].high, width = (notch[2] - notch[0]) / 2;
  masonry(m, [notch[0], shoulder + .35], [notch[2], shoulder + .35], {low: door, high: shoulderM + .4, long: 2.4, tall: 1.3, thick: 1.3, paint: outer, seed: 700}); m.box([mid, door + .55, shoulder + .85], [width, .6, .5], {paint: outer(44).multiplyScalar(1.15), ...STONE});
  if (near > .3) for (let i = 0; i < 7; i++) sign(i + 60, (x, y, w, h) => m.box([mid + (i - 3) * .78 + x * .3, door + .55 + y * .36, shoulder + 1.36], [w * .3, h * .36, .04], {paint: outer(3).multiplyScalar(.45), ...STONE}));
  for (const e of [-1, 1]) m.box([mid + e * (width + .1), door / 2, shoulder + .7], [.55, door / 2 + .2, .65], {paint: outer(e + 20), ...STONE, taper: .86});
  for (let i = -1; i <= 1; i++) for (let k = 0; k < 14; k++) m.box([mid + i * 2, .01, shoulder + 1 + k * 2], [.97, .06, .97], {paint: outer(i * 3 + k).multiplyScalar(.75), ...STONE});
  // Four low altars hold the fires of the top.
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { m.box([a * (head - 1.1), highM + .55, b * (head - 1.1)], [.8, .6, .8], {paint: outer(a + b * 2 + 9), ...STONE, taper: .8}); m.turned([a * (head - 1.1), highM + 1.1, b * (head - 1.1)], [[.3, 0], [.62, .16], [.86, .46], [.8, .5], [.5, .3], [0, .26]], {sides: 20, paint: iron, ...METAL}); }
}
/** Links of a chain, every other one turned. */
function chain(m: Morph, from: V, to: V, r = .1) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to), l = a.distanceTo(b), n = max(1, round(l / (r * 2.7))), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  for (let i = 0; i < n; i++) {
    const start = m.mark, p = a.clone().lerp(b, (i + .5) / n), s = r * 1.75; m.tube(Array.from({length: 9}, (_, k): V => { const t = k / 8 * PI * 2; return [cos(t) * r * .72, sin(t) * s, 0]; }), [[0, r * .24], [1, r * .24]], {sides: 5, steps: 12, up: [0, 0, 1], paint: iron, ...METAL});
    m.lay(start, new T.Matrix4().compose(p, q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), i % 2 ? PI / 2 : 0)), new T.Vector3(1, 1, 1)));
  }
}
/** A guardian: a column of carved bands that becomes a hunter, tall crown, long braids, a spear with two points across the body. */
function guardian(m: Morph, u: number, v: number, turn: number, near: number) {
  const from = m.mark, stone = (t: number, a: number) => carved(3).multiplyScalar(.82 + .16 * sin(t * 31) + .08 * sin(a * 9)), k = near;
  m.box([0, .3, 0], [1.25, .34, 1.15], {paint: inner(4), ...STONE}); m.box([0, .78, 0], [1.02, .2, .94], {paint: carved(6), ...STONE});
  // Seven carved drums, then the chest.
  m.tube([[0, .9, 0], [0, 2.2, 0], [0, 3.3, 0], [0, 4.05, .02], [0, 4.5, 0]], [[0, .78, .68], [.35, .7, .62], [.62, .74, .62], [.84, .98, .66], [1, .55, .46]], {sides: 32, steps: 70, up: [0, 0, 1], paint: stone, ...STONE, shape: (t, a) => 1 + (t < .62 ? .045 * Math.tanh(5 * sin(t * 71)) + .03 * Math.tanh(4 * cos(a * 12)) : .03 * cos(a * 6))});
  if (k > .3) for (let i = 0; i < 6; i++) for (let j = -2; j <= 2; j++) sign(i * 7 + j + turn, (x, y, w, h) => { const a = j * .42 + x * .13; m.box([sin(a) * .74, 1.35 + i * .33 + y * .11, cos(a) * .67], [w * .13, h * .11, .035], {paint: inner(1), ...STONE, turn: [0, a, 0]}); });
  for (const s of [-1, 1]) {
    m.ball([s * .98, 4.02, .02], [.42, .34, .42], {sides: 16, steps: 12, paint: stone, ...STONE}); for (let i = 0; i < 3; i++) m.box([s * (1.06 + i * .03), 3.98 - i * .2, .04], [.36, .07, .42], {paint: carved(i + 11), ...STONE, turn: [0, 0, -s * .35]});
    m.tube([[s * 1.04, 3.9, .04], [s * 1.16, 3.2, .2], [s * .72, 2.86 + s * .16, .78], [s * .46, 2.9 + s * .2, .92]], [[0, .25], [.4, .22], [.8, .19], [1, .2]], {sides: 16, steps: 26, paint: stone, ...STONE, shape: t => 1 + .06 * Math.tanh(6 * sin(t * 40))});
    m.ball([s * .5, 2.9 + s * .2, .94], [.2, .19, .2], {sides: 14, steps: 10, paint: stone, ...STONE});
  }
  // The head: heavy brow, small eyes, four folded mandibles, and the tall crown that makes it a column.
  m.ball([0, 4.86, .06], [.46, .5, .5], {sides: 24, steps: 18, paint: stone, ...STONE}); m.box([0, 5.0, .46], [.36, .09, .12], {paint: carved(2), ...STONE, turn: [.3, 0, 0]});
  for (const s of [-1, 1]) { m.ball([s * .17, 4.9, .52], [.07, .045, .05], {sides: 10, steps: 7, paint: c('#0c0f10'), ...STONE}); m.tube([[s * .27, 4.76, .4], [s * .33, 4.58, .52], [s * .14, 4.5, .6]], [[0, .09], [.6, .07], [1, .025]], {sides: 9, steps: 12, paint: stone, ...STONE}); m.tube([[s * .2, 4.64, .46], [s * .22, 4.42, .54], [s * .08, 4.36, .58]], [[0, .07], [.6, .055], [1, .02]], {sides: 9, steps: 12, paint: stone, ...STONE}); }
  m.turned([0, 5.12, 0], [[.52, 0], [.6, .08], [.6, .26], [.54, .3], [.54, .42], [.6, .46], [.6, .66], [.53, .7], [.53, .82], [.58, .86], [.56, 1.02], [0, 1.06]], {sides: 26, paint: stone, ...STONE});
  for (let i = 0; i < 13; i++) { const a = PI + (i - 6) * .32, r = .5; m.tube([[sin(a) * r, 5.0, cos(a) * r - .02], [sin(a) * .66, 4.5, cos(a) * .6], [sin(a) * .74, 3.9, cos(a) * .66], [sin(a) * .72, 3.2 + .2 * cos(i * 3), cos(a) * .68]], [[0, .09], [.6, .085], [1, .05]], {sides: 8, steps: 22, paint: stone, ...STONE, shape: t => 1 + .16 * Math.tanh(4 * sin(t * 60))}); }
  // The spear: a shaft in rings, and at each end a leaf of stone with its barbs.
  const spear = m.mark; m.tube([[0, -2.1, 0], [0, 2.1, 0]], [[0, .065], [1, .065]], {sides: 12, steps: 60, paint: carved(8), ...STONE, shape: t => 1 + .3 * max(0, sin(t * 88)) ** 6});
  for (const s of [-1, 1]) { m.tube([[0, s * 2.05, 0], [0, s * 2.45, 0], [0, s * 3.1, 0]], [[0, .09, .07], [.35, .24, .08], [1, .01, .01]], {sides: 10, steps: 18, up: [1, 0, 0], paint: carved(5), ...STONE}); m.box([0, s * 1.95, 0], [.17, .07, .1], {paint: carved(7), ...STONE}); }
  m.lay(spear, new T.Matrix4().makeRotationZ(-.62).setPosition(.05, 2.98, 1.02)); m.pose(from, u, 0, v, 0, turn);
}
/** The seal of the trial in the floor: rings of small signs around the mark in the middle. */
function seal(m: Morph, u: number, v: number, r: number) {
  const dark = c('#11181a'), pale = (i: number) => mix('#39474a', '#75868a', hash(i, 4));
  m.turned([u, .02, v], [[r * 1.04, 0], [r * 1.02, .07], [r * .97, .07], [r * .96, .045], [0, .045]], {sides: 72, paint: inner(6), ...STONE});
  for (const [k, count, size] of [[.87, 46, .095], [.7, 36, .1], [.52, 26, .1], [.33, 16, .1]] as const) {
    m.turned([u, .06, v], [[r * (k + .075), 0], [r * (k + .07), .02], [r * (k + .055), .02], [r * (k + .05), 0]], {sides: 72, paint: pale(k * 9), ...STONE});
    for (let i = 0; i < count; i++) { const a = i / count * PI * 2; sign(i + count * 3, (x, y, w, h) => { const ang = a + x * size / (r * k), q = r * k + y * size; m.box([u + sin(ang) * q, .075, v + cos(ang) * q], [w * size, .016, h * size], {paint: pale(i), ...STONE, turn: [0, ang, 0], worn: .004}); }); }
  }
  for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; for (const s of [-1, 1]) m.box([u + sin(a + s * .24) * r * .13, .08, v + cos(a + s * .24) * r * .13], [.04, .025, r * .11], {paint: pale(i + 20), ...STONE, turn: [0, a + s * .5, 0]}); } m.turned([u, .06, v], [[.1, 0], [.09, .04], [0, .045]], {sides: 16, paint: dark, ...STONE});
}
/** Someone who was offered: laid on their back, the ribs opened from inside. Head towards -z. */
function offered(m: Morph, seed: number) {
  const q = (i: number) => hash(seed, i, 6), o = {paint: bone, coat: COAT.horn};
  m.ball([.03 * (q(1) - .5), .13, -.82], [.082, .095, .1], {...o, sides: 18, steps: 14}); for (const s of [-1, 1]) m.ball([s * .034, .2, -.87], [.021, .02, .02], {sides: 9, steps: 7, paint: c('#120f0c'), coat: COAT.cloth}); m.tube([[-.05, .14, -.72], [0, .16, -.69], [.05, .14, -.72]], [[0, .014], [.5, .02, .016], [1, .014]], {...o, sides: 7, steps: 9});
  m.tube([[0, .07, -.72], [0, .05, -.4], [0, .06, -.02]], [[0, .02], [.5, .028], [1, .032]], {...o, sides: 9, steps: 50, shape: t => 1 + .35 * Math.tanh(5 * sin(t * 105))});
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = -.6 + i * .045, r = .1 + .055 * sin((i + 1.5) / 10 * PI), up = i > 1 && i < 7 ? .34 + .08 * q(i + 10) : .19, out = i > 1 && i < 7 ? 1.25 : .35; m.tube([[0, .06, z], [s * r, .07, z + .01], [s * r * 1.32, .16, z + .025], [s * r * out, up, z + .03]], [[0, .013], [.6, .012, .008], [1, .004]], {...o, sides: 6, steps: 14}); }
  m.ball([0, .08, .02], [.14, .05, .08], {...o, sides: 14, steps: 9, shape: d => 1 - .5 * max(0, d.y) * (abs(d.x) < .5 ? 1 : 0)});
  for (const s of [-1, 1]) {
    const bend = .1 + .16 * q(s + 4); m.tube([[s * .15, .09, -.64], [s * (.24 + bend), .07, -.4], [s * (.2 + bend * .4), .06, -.12]], [[0, .024], [.48, .015], [.52, .021], [1, .013]], {...o, sides: 7, steps: 20}); for (let f = 0; f < 4; f++) m.tube([[s * (.2 + bend * .4), .055, -.12], [s * (.17 + bend * .4 + f * .02), .05, .02]], [[0, .007], [1, .004]], {...o, sides: 4, steps: 4});
    m.tube([[s * .09, .08, .05], [s * (.13 + .06 * q(7)), .13 + .1 * q(s + 8), .45], [s * .1, .06, .84]], [[0, .032], [.44, .02], [.5, .034], [.56, .022], [1, .016]], {...o, sides: 8, steps: 26}); m.box([s * .1, .1, .88], [.03, .055, .05], {paint: bone(.4, 1), coat: COAT.horn});
  }
}
/** An egg of leather, ribbed, with its four lips. `open` 0 to 1. */
export function eggBody(m: Morph, u: number, v: number, k: number, open: number, seed: number) {
  const hide = (t: number, a: number) => mix('#241d18', '#6d5947', .3 + .5 * t + .2 * sin(a * 5 + t * 9 + seed)), wet = {coat: COAT.flesh}, H = .92 * k;
  m.tube([[u, -.06, v], [u, H * .35, v], [u, H * .72, v], [u, H * .9, v]], [[0, .3 * k], [.32, .42 * k], [.7, .34 * k], [1, .2 * k]], {sides: 30, steps: 26, up: [0, 0, 1], paint: hide, ...wet, shape: (t, a) => 1 + .05 * sin(a * 7 + t * 6 + seed) + .035 * sin(a * 13 - t * 11)});
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + seed, d = .2 * k, lip = (t: number, b: number) => mix('#7a4d45', '#c79a86', .5 + .4 * sin(b * 3 + t * 5)); m.tube([[u + sin(a - .7) * d, H * .86, v + cos(a - .7) * d], [u + sin(a) * d * (.35 + 1.35 * open), H * (1.02 + .06 * open), v + cos(a) * d * (.35 + 1.35 * open)], [u + sin(a + .7) * d, H * .86, v + cos(a + .7) * d]], [[0, .05 * k], [.5, .115 * k, .07 * k], [1, .05 * k]], {sides: 12, steps: 18, paint: lip, ...wet}); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed * 2; m.tube([[u + sin(a) * .36 * k, H * .25, v + cos(a) * .36 * k], [u + sin(a) * .5 * k, .05, v + cos(a) * .5 * k], [u + sin(a + .3) * .85 * k, -.02, v + cos(a + .3) * .85 * k]], [[0, .02], [.5, .045 * k], [1, .012]], {sides: 7, steps: 14, paint: hide, ...wet}); }
}
/** The chest of stone whose three guns are gone, or not: open lid, three beds, the hand seal on its front. */
function sarcophagus(m: Morph) {
  const {w, d, h, at: [u, v]} = plan.sarcophagus, W = w / 2, D = d / 2, from = m.mark;
  m.box([0, .12, 0], [W + .35, .16, D + .35], {paint: inner(2), ...STONE}); m.box([0, h * .52, D - .2], [W, h * .42, .2], {paint: carved(4), ...STONE}); m.box([0, h * .52, -D + .2], [W, h * .42, .2], {paint: carved(5), ...STONE}); for (const s of [-1, 1]) m.box([s * (W - .2), h * .52, 0], [.2, h * .42, D - .4], {paint: carved(s + 8), ...STONE});
  m.box([0, .5, 0], [W - .4, .14, D - .4], {paint: c('#14191a'), ...STONE}); for (const x of [-.76, .76]) m.box([x * (W - .4) * .44, .7, 0], [.07, .14, D - .42], {paint: carved(9), ...STONE});
  for (let i = 0; i < 14; i++) sign(i + 90, (x, y, a, b) => m.box([(i - 6.5) * .33 + x * .12, h * .55 + y * .22, D + .012], [a * .12, b * .22, .03], {paint: inner(1), ...STONE}));
  // The lid, slid back and leaning on the far side, with its carved face up.
  const lid = m.mark; m.box([0, 0, 0], [W, .13, D * .95], {paint: carved(12), ...STONE}); for (let i = 0; i < 24; i++) sign(i + 120, (x, y, a, b) => m.box([(i % 12 - 5.5) * .4 + x * .14, .14, (floor(i / 12) - .5) * .9 + y * .3], [a * .14, .03, b * .3], {paint: inner(3), ...STONE})); m.pose(lid, 0, .92, -D - .55, -.98, 0);
  // The seal a hand presses.
  m.turned([0, h + .02, D - .2], [[.19, 0], [.19, .05], [.15, .06], [.14, .035], [0, .035]], {sides: 28, paint: carved(15), ...STONE}); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; m.box([sin(a) * .07, h + .06, D - .2 + cos(a) * .07], [.016, .012, .05], {paint: ember, glow: .8, coat: COAT.horn, turn: [0, a, 0]}); }
  m.lay(from, new T.Matrix4().makeTranslation(u, 0, v));
}
/** The Mother, asleep in her irons: bent forward, the long crest thrown back, arms run through by the bars that hold her. Feet at 0, facing +z. */
export function motherBody(m: Morph) {
  const from = m.mark, hide = (t: number, a: number) => mix('#0d0f12', '#3b4247', .38 + .3 * sin(t * 13 + a * 3) + .15 * sin(a * 9)), black = {paint: hide, coat: COAT.shell}, ridge = (n: number, k: number) => (t: number) => 1 + k * Math.tanh(4 * sin(t * n));
  // Spine: from the tail to the neck, then the narrow waist and the wide chest.
  m.tube([[0, 2.7, -.55], [0, 3.15, -.35], [0, 3.75, -.2], [0, 4.4, .12], [0, 4.85, .62], [0, 5.0, 1.12]], [[0, .4, .34], [.2, .27, .25], [.42, .42, .4], [.62, .62, .5], [.82, .34, .32], [1, .22, .24]], {...black, sides: 26, steps: 70, up: [0, 0, 1], shape: (t, a) => 1 + .05 * Math.tanh(4 * sin(t * 80)) * (.4 + .6 * abs(sin(a)))});
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const y = 3.6 + i * .15, w = .44 + .26 * sin((i + 1) / 9 * PI); m.tube([[s * .06, y + .04, -.32 + i * .05], [s * w, y, -.16 + i * .06], [s * w * .8, y - .12, .3 + i * .05], [s * .1, y - .16, .42 + i * .05]], [[0, .035], [.5, .05], [1, .025]], {...black, sides: 9, steps: 20}); }
    // Two pairs of tubes on the back.
    for (const [y, l, z] of [[4.62, 1.35, -.18], [4.05, 1.05, -.42]]) m.tube([[s * .28, y, z], [s * .5, y + .25, z - .5], [s * .62, y + l * .55, z - l * .8]], [[0, .13], [.5, .105], [.95, .12], [1, .07]], {...black, sides: 13, steps: 24, shape: ridge(38, .06)});
    // Great arms: the bar goes through the forearm; hands hang open.
    m.ball([s * .74, 4.5, .1], [.24, .27, .25], {...black, sides: 14, steps: 12}); m.tube([[s * .74, 4.5, .1], [s * 1.5, 4.12, -.1], [s * 1.95, 3.75, .06]], [[0, .2], [.45, .15], [.9, .17], [1, .12]], {...black, sides: 14, steps: 26, shape: ridge(30, .05)}); m.ball([s * 1.97, 3.74, .06], [.17, .17, .17], {...black, sides: 12, steps: 9});
    m.tube([[s * 1.97, 3.74, .06], [s * 1.92, 3.15, .5], [s * 1.7, 2.62, .98]], [[0, .15], [.35, .17], [1, .08]], {...black, sides: 13, steps: 24, shape: ridge(34, .06)}); m.spike([s * 1.98, 3.72, .02], [s * 2.2, 4.2, -.36], .09, {...black});
    for (let f = 0; f < 5; f++) { const a = (f - 2) * .3; m.tube([[s * 1.7, 2.62, .98], [s * 1.7 + sin(a) * .3, 2.36, 1.12], [s * 1.7 + sin(a) * .42, 2.02, 1.1 + .1 * cos(a)], [s * 1.7 + sin(a) * .4, 1.76, .98]], [[0, .05], [.35, .036], [.4, .05], [.7, .034], [1, .006]], {...black, sides: 8, steps: 18}); }
    // The small pair on the chest.
    m.tube([[s * .3, 4.15, .56], [s * .56, 3.86, .92], [s * .34, 3.62, 1.26]], [[0, .09], [.5, .065], [1, .045]], {...black, sides: 9, steps: 16}); for (let f = -1; f <= 1; f++) m.tube([[s * .34, 3.62, 1.26], [s * .3 + f * .07, 3.44, 1.36], [s * .26 + f * .09, 3.28, 1.3]], [[0, .026], [1, .004]], {...black, sides: 6, steps: 9});
    // Legs folded under her, off the ground.
    m.ball([s * .42, 2.85, -.42], [.28, .28, .3], {...black, sides: 14, steps: 10}); m.tube([[s * .42, 2.85, -.42], [s * .95, 2.45, .4], [s * 1.0, 2.2, .72]], [[0, .25], [.5, .2], [1, .14]], {...black, sides: 14, steps: 22, shape: ridge(28, .05)});
    m.tube([[s * 1.0, 2.2, .72], [s * .92, 1.72, .1], [s * .86, 1.36, -.32]], [[0, .15], [.4, .12], [1, .075]], {...black, sides: 12, steps: 20, shape: ridge(32, .06)}); m.tube([[s * .86, 1.36, -.32], [s * .88, .92, .1], [s * .9, .7, .34]], [[0, .08], [1, .07]], {...black, sides: 10, steps: 14}); for (let f = -1; f <= 1; f++) m.tube([[s * .9, .7, .34], [s * .9 + f * .13, .62, .58], [s * .9 + f * .17, .5, .74]], [[0, .055], [.6, .045], [1, .006]], {...black, sides: 7, steps: 10});
  }
  // Tail, in drums, hanging then trailing over the stand.
  m.tube([[0, 2.75, -.55], [0, 2.1, -1.25], [.35, 1.25, -1.8], [.9, .75, -1.5], [1.5, .55, -.75], [1.75, .42, .15]], [[0, .24], [.4, .16], [.8, .08], [1, .012]], {...black, sides: 14, steps: 90, shape: ridge(150, .16)}); for (let i = 0; i < 14; i++) { const t = i / 14, y = 2.6 - 1.9 * t; m.spike([.1 * t, y, -.8 - 1.0 * sin(t * 2.4)], [.12 * t, y + .16, -1.05 - 1.1 * sin(t * 2.4)], .05, {...black, sides: 6}); }
  // The head: long shell thrown back over the shoulders, with its keel and its scalloped hem; the narrow face tucked under it.
  const crest = m.mark, sheet = (u: number, v: number): V => { const s = (u - .5) * 2, w = .3 + .62 * sin(min(1, v * 1.15) * PI * .62) ** .8, hem = v > .9 ? .1 * cos(s * 9) * (v - .9) * 10 : 0; return [s * w, .34 * (1 - s * s) * (1 - .25 * v) + .1 * sin(v * 9) * (1 - abs(s)) * .25 - .08 * s * s, -v * 2.75 - hem - .16 * (1 - abs(s))]; };
  m.sheet(sheet, 34, 46, {paint: (u, v) => mix('#0b0d10', '#4a5157', .3 + .35 * abs(sin(v * 17)) * (1 - abs(u - .5)) + .2 * sin(u * 23)), coat: COAT.shell}); m.sheet((u, v) => { const p = sheet(1 - u, v); return [p[0] * .96, p[1] - .09 - .05 * sin(u * PI), p[2] * .985]; }, 26, 30, {paint: (u, v) => mix('#0a0b0d', '#2c2f33', .5 + .5 * sin(v * 30 + u * 6)), coat: COAT.shell});
  for (let i = 0; i < 9; i++) { const v = .08 + i * .1, p = sheet(.5, v); m.spike([0, p[1] - .03, p[2]], [0, p[1] + .13 + .05 * sin(v * PI), p[2] - .2], .055, {...black, sides: 7}); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const p = sheet(.5 + s * .5, .15 + i * .14); m.spike([p[0], p[1], p[2]], [p[0] + s * .08, p[1] - .04, p[2] - .2], .045, {...black, sides: 6}); }
  m.tube([[0, -.02, -.6], [0, -.06, .02], [0, -.13, .5], [0, -.2, .82]], [[0, .28, .2], [.45, .25, .19], [.8, .18, .12], [1, .08, .06]], {...black, sides: 20, steps: 30, up: [0, 1, 0], shape: (t, a) => 1 + .06 * cos(a * 6) * t}); m.tube([[0, -.3, .05], [0, -.44, .42], [0, -.47, .74]], [[0, .17, .08], [.7, .13, .055], [1, .06, .04]], {...black, sides: 14, steps: 18});
  const tooth = {paint: (t: number) => mix('#9fa7a2', '#e6ebe2', t), coat: COAT.glass}; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const t = i / 6, x = s * (.03 + .13 * t), z = .83 - .42 * t; m.spike([x, -.24 + .03 * t, z], [x, -.37 + .05 * t, z + .015], .018, {...tooth, sides: 6}); m.spike([x * .9, -.43 + .02 * t, z - .06], [x * .9, -.33 + .02 * t, z - .05], .015, {...tooth, sides: 6}); m.tube([[x * 1.12, -.2, z - .1], [x * 1.2, -.42, z - .16]], [[0, .012], [.5, .006], [1, .012]], {sides: 5, steps: 6, paint: c('#6b5e58'), coat: COAT.flesh}); }
  m.lay(crest, new T.Matrix4().makeRotationFromEuler(new T.Euler(.62, 0, 0)).setPosition(0, 5.1, 1.18)); m.lay(from, new T.Matrix4().makeScale(1.12, 1.12, 1.12));
}
/** What holds her: rings on a yoke, four long bars with pointed ends through her arms, and chains up to the vault. */
function irons(m: Morph, high: number) {
  const {at: [u, v], r, h} = plan.mother, from = m.mark, bar = (a: V, b: V, w: number) => { const p = new T.Vector3(...a), q = new T.Vector3(...b), way = q.clone().sub(p), l = way.length(), start = m.mark; m.tube([[0, -l / 2 + .4, 0], [0, l / 2 - .4, 0]], [[0, w], [1, w]], {sides: 16, steps: 40, paint: iron, ...METAL, shape: t => abs(t - .5) > .42 ? 1.35 + .12 * Math.tanh(4 * sin(t * 260)) : abs(t - .5) > .3 ? 1.12 : 1}); for (const s of [-1, 1]) m.tube([[0, s * (l / 2 - .42), 0], [0, s * (l / 2 - .3), 0], [0, s * l / 2, 0]], [[0, w * 1.5], [.4, w * 1.35], [1, w * .1]], {sides: 16, steps: 10, paint: c('#8f2a1b'), ...METAL}); m.lay(start, new T.Matrix4().compose(p.lerp(q, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()), new T.Vector3(1, 1, 1))); };
  // The stand she hangs over.
  m.turned([0, 0, 0], [[r, 0], [r, h * .35], [r * .9, h * .4], [r * .9, h * .72], [r * .8, h * .78], [r * .8, h], [r * .5, h], [r * .45, h * .85], [0, h * .85]], {sides: 8, paint: inner(9), ...STONE});
  bar([-3.7, 4.0, .4], [3.7, 5.9, -.6], .11); bar([3.7, 3.4, .5], [-3.7, 4.9, -.5], .11); bar([-3.1, 1.7, 1.5], [1.9, 5.2, -1.4], .09); bar([3.1, 1.6, 1.4], [-1.9, 5.0, -1.5], .09);
  for (const [y, z, w] of [[5.05, -.05, 1.0], [3.4, -.35, .72]]) m.tube(Array.from({length: 25}, (_, i): V => { const a = i / 24 * PI * 2; return [cos(a) * w, y + .12 * sin(a), z + sin(a) * w * .8]; }), [[0, .09, .15], [1, .09, .15]], {sides: 12, steps: 70, up: [0, 1, 0], paint: iron, ...METAL, shape: t => 1 + .16 * Math.tanh(5 * sin(t * 50))});
  for (const [a, b] of [[[-3.4, 4.1, .35], [-5.2, high, 1.6]], [[3.4, 5.8, -.5], [4.6, high, -1.6]], [[3.4, 3.5, .45], [5.4, high, 1.8]], [[-3.4, 4.85, -.5], [-4.6, high, -1.8]], [[-.95, 5.1, 0], [-1.5, high, .3]], [[.95, 5.1, 0], [1.5, high, .3]], [[0, 5.0, -.85], [0, high, -1.4]], [[-2.9, 1.85, 1.4], [-6.4, .1, 3.2]], [[2.9, 1.75, 1.3], [6.4, .1, 3.2]]] as [V, V][]) chain(m, a, b, .12);
  motherBody(m); m.lay(from, new T.Matrix4().makeTranslation(u, 0, v));
}
/** One room in the plan of the pyramid, its middle at the origin: floor, walls with their openings, buttresses, vault and what it holds. */
function room(m: Morph, w: PyramidRoom, near: number) {
  const [u0, v0, u1, v1] = w.box, bold = near < .3 ? 2 : near < .8 ? 1.4 : 1, seed = w.id.length * 53 + u0, wide = u1 - u0, deep = v1 - v0, big = wide > 12 && deep > 10, others = plan.rooms.filter(r => r !== w), frost = w.id === 'mere' || w.id === 'seuil', paint = (k: number) => frost ? inner(k).lerp(c('#8fa3aa'), .1 + .16 * hash(k, 8)) : inner(k);
  const gapsOf = (a: readonly [number, number], b: readonly [number, number], out: readonly [number, number]) => (y: number) => others.filter(r => r.high > y).flatMap((r): [number, number][] => {
    // Another room reaches across this wall: that is a door.
    const x = a[0] + out[0] * .5, z = a[1] + out[1] * .5, flat = a[1] === b[1], [p0, p1, q0, q1] = flat ? [r.box[1], r.box[3], r.box[0], r.box[2]] : [r.box[0], r.box[2], r.box[1], r.box[3]]; if ((flat ? z : x) <= p0 || (flat ? z : x) >= p1) return [];
    const from = flat ? a[0] : a[1], way = flat ? Math.sign(b[0] - a[0]) : Math.sign(b[1] - a[1]), s = [(q0 - from) * way, (q1 - from) * way].sort((i, j) => i - j), L = hypot(b[0] - a[0], b[1] - a[1]); return s[1] <= 0 || s[0] >= L ? [] : [[max(0, s[0]), min(L, s[1])]];
  });
  const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const, out = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const, lean = big ? .7 : .22;
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4], gaps = gapsOf(a, b, out[i]), L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; if (w.id === 'porche' && i === 2) return;
    masonry(m, a, b, {low: -.2, high: w.high, long: 1.7 * bold, tall: .82 * bold, thick: .9, paint, gaps, lean, seed: seed + i * 211, relief: .1});
    if (!big) { if (near > .3 && L > 8) for (let k = 0; k < floor(L / 1.15); k++) { const s = (k + .5) * 1.15; if (!gaps(2).some(([p, q]) => s > p - .6 && s < q + .6)) sign(seed + i * 40 + k, (x, y, hw, hh) => m.box([a[0] + dx * (s + x * .34) - dz * .16, 2.1 + y * .42, a[1] + dz * (s + x * .34) + dx * .16], [hw * .34, hh * .42, .06], {paint: carved(k), ...STONE, turn: [0, Math.atan2(-dz, dx), 0], worn: .012})); } return; }
    // Leaning buttresses, each in three set-backs, and a ledge that runs along the wall.
    for (const p of buttresses[plan.rooms.indexOf(w)]) if (p.side === i) [[-.2, 3.4, .85], [3.4, 7.2, .7], [7.2, w.high, .56]].forEach(([y0, top, wd], q) => {
      const y1 = min(top, w.high), r = p.r[q]; if (y1 <= y0) return;
      const inward = r * .5 + p.lean * (y0 + y1) / 2 / w.high; m.box([p.u - dz * inward, (y0 + y1) / 2, p.v + dx * inward], [wd, (y1 - y0) / 2, r], {paint: paint(p.n * 3 + y0 + i), ...STONE, turn: [0, Math.atan2(-dz, dx), 0], taper: .84});
    });
    for (const [y, r] of [[w.high - 1.6, .7], [w.high - .8, 1.25]]) m.box([(a[0] + b[0]) / 2 - dz * (r * .5 + lean * .8), y, (a[1] + b[1]) / 2 + dx * (r * .5 + lean * .8)], [L / 2, .38, r * .6], {paint: paint(i + y), ...STONE, turn: [0, Math.atan2(-dz, dx), 0]});
  });
  // Floor: great square slabs. Vault: beams of stone over the width.
  const slab = big ? 2.05 : 1.7, nu = round(wide / slab / bold), nv = round(deep / slab / bold), ring = w.id === 'gardiens' ? plan.seal : null;
  // A dark bed under the slabs: no sand shows in their joints.
  m.box([(u0 + u1) / 2, -.06, (v0 + v1) / 2], [wide / 2, .08, deep / 2], {paint: c('#0c1112'), ...STONE});
 
  for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) { const u = u0 + (i + .5) * wide / nu, v = v0 + (k + .5) * deep / nv, q = i * 5 + k * 13 + seed; if (ring && hypot(u - ring.at[0], v - ring.at[1]) < ring.r - .9) continue; m.box([u, -.01 + .012 * hash(q, 2), v], [wide / nu / 2 - .012, .07, deep / nv / 2 - .012], {paint: paint(q).multiplyScalar(1.15), ...STONE, worn: .02, ao: .9}); }
  const long = wide > deep, span = long ? wide : deep, beams = round(span / 2.1); for (let i = 0; i < beams; i++) { const s = (long ? u0 : v0) + (i + .5) * span / beams, y = w.high + .25 + .12 * (i % 2); m.box(long ? [s, y, (v0 + v1) / 2] : [(u0 + u1) / 2, y, s], long ? [span / beams / 2 - .02, .35, deep / 2 + .3] : [wide / 2 + .3, .35, span / beams / 2 - .02], {paint: paint(i * 3).multiplyScalar(.8), ...STONE}); }
  if (w.id === 'gardiens') { for (const [u, v, a] of plan.guardians.at) guardian(m, u, v, a * PI / 180, near); seal(m, plan.seal.at[0], plan.seal.at[1], plan.seal.r); if (near > .3) for (const [u, v] of [[-24, -5], [-14, -5], [-23.5, 11], [-14.5, 11], [-19, 8]]) chain(m, [u, w.high, v], [u + .3, w.high - 3.4 - 2.4 * hash(u, v), v], .1); }
  if (w.id === 'sarcophage') { sarcophagus(m); for (const s of [-1, 1]) for (const v of [-4.6, 7.6]) torch(m, 19 + s * 9.2, v, -s * PI / 2); }
  if (w.id === 'offrandes') offerings(m, near);
  if (w.id === 'mere') {
    irons(m, w.high); for (let i = 0; i < (near > .3 ? 13 : 0); i++) { const u = -12.4 + i * 2.05, v = -32.6 + 1.3 * hash(i, 1) + (i % 3) * 3.6; if (hypot(u - plan.mother.at[0], v - plan.mother.at[1]) > 3.6) chain(m, [u, w.high, v], [u, 4 + 5 * hash(i, 4), v], .1); }
    // Ice that came down the walls and under the vault.
    for (let i = 0; i < 46; i++) { const u = u0 + .4 + hash(i, 11) * (wide - .8), v = hash(i, 12) > .5 ? v0 + .5 + 1.2 * hash(i, 13) : v1 - .5 - 1.2 * hash(i, 13), l = .4 + 1.7 * hash(i, 14) ** 2; m.spike([u, w.high - .3, v], [u, w.high - .3 - l, v], .06 + .06 * hash(i, 15), {paint: mix('#7d99a3', '#cfe2e8', hash(i, 16)), coat: COAT.glass, sides: 7}); }
  }
  if (w.id === 'ouest' || w.id === 'est') torch(m, w.id === 'ouest' ? u0 + .55 : u1 - .55, (v0 + v1) / 2, w.id === 'ouest' ? PI / 2 : -PI / 2);
}
/** A bowl of fire on an arm of iron. Its flame belongs to the view. */
function torch(m: Morph, u: number, v: number, turn: number) { const from = m.mark; m.box([0, 2.5, 0], [.12, .34, .08], {paint: iron, ...METAL}); m.tube([[0, 2.4, 0], [0, 2.3, .3], [0, 2.5, .5]], [[0, .05], [1, .04]], {sides: 8, steps: 10, paint: iron, ...METAL}); m.turned([0, 2.5, .5], [[.06, 0], [.22, .08], [.27, .22], [.24, .23], [.1, .12], [0, .12]], {sides: 18, paint: iron, ...METAL}); m.pose(from, u, 0, v, 0, turn); }
/** Eight beds in a ring around the sunken sign, those who were laid there, and the eggs along the walls. */
function offerings(m: Morph, near: number) {
  const {at: [u, v], long, wide, h} = plan.offerings; seal(m, u, v, 1.5);
  offeringSlabs.forEach((s, i) => {
    const from = m.mark; m.box([0, h * .36, 0], [wide * .42, h * .4, long * .44], {paint: inner(i), ...STONE, taper: .9}); m.box([0, h * .84, 0], [wide / 2, h * .12, long / 2], {paint: carved(i * 3), ...STONE}); for (const e of [-1, 1]) m.box([e * (wide / 2 - .05), h * .98, 0], [.05, .06, long / 2], {paint: carved(i + 9), ...STONE});
    // The head piece: the carved jaw that held them, and the straps of stone.
    m.box([0, h + .3, -long / 2 + .12], [wide * .46, .42, .1], {paint: carved(i + 2), ...STONE, turn: [-.28, 0, 0], taper: .72}); for (const e of [-1, 1]) m.tube([[e * .3, h + .5, -long / 2 + .1], [e * .36, h + .82, -long / 2 + .22], [e * .2, h + 1.02, -long / 2 + .5]], [[0, .07], [.6, .05], [1, .012]], {sides: 9, steps: 14, paint: carved(4), ...STONE});
    if (i % 4 !== 2 && near > .3) { const body = m.mark; offered(m, i * 3 + 1); m.lay(body, new T.Matrix4().makeScale(1.04, 1.04, 1.04).setPosition(0, h * .95, .06)); }
    m.pose(from, s.u, 0, s.v, 0, -s.turn);
  });
  plan.eggs.forEach(([a, b, k], i) => eggBody(m, a, b, k, [0, .1, 1, .05, .75, 0][i % 6], i * 1.3));
  // Columns with their carved openings, where the light comes down the wall.
  for (const [a, b] of [[8.9, 22.5], [29.1, 22.5]]) for (let j = 0; j < 5; j++) { m.box([a, 1 + j * 2.1, b], [.5, .98, .95], {paint: carved(j + a), ...STONE}); const e = a < 19 ? 1 : -1; m.box([a + e * .48, 1.05 + j * 2.1, b], [.08, .6, .42], {paint: c('#0b1012'), ...STONE}); m.ball([a + e * .5, 1.05 + j * 2.1, b], [.12, .34, .22], {sides: 14, steps: 10, paint: carved(j), ...STONE}); }
}
/** One of the slabs that come down: its foot at 0, a face of clan signs on both sides. */
export function gateBody(i: number, detail = 1) {
  const m = new Morph(detail), {box, high} = plan.gates[i] as {box: Box; high: number}, W = (box[2] - box[0]) / 2, D = (box[3] - box[1]) / 2, across = W > D, S = max(W, D) + .15, thick = .55;
  const from = m.mark, rows = round(high / 1.2); for (let j = 0; j < rows; j++) for (let k = 0; k < 2; k++) m.box([(k - .5) * S, (j + .5) * high / rows, 0], [S / 2 - .01, high / rows / 2 - .01, thick], {paint: carved(i * 9 + j * 3 + k), ...STONE});
  for (const s of [-1, 1]) for (let j = 1; j < rows; j++) for (let k = -1; k <= 1; k++) sign(i * 50 + j * 4 + k, (x, y, w, h) => m.box([k * S * .62 + x * .32, (j + .5) * high / rows + y * .4, s * (thick + .03)], [w * .32, h * .4, .05], {paint: inner(2), ...STONE}));
  if (!across) m.pose(from, 0, 0, 0, 0, PI / 2); return m.done();
}
/** Which part of the pyramid: 0 its outside, then each room, in the frame of the middle of that part. */
export function pyramidWork(m: Morph, form: number) {
  if (!form) return outside(m, m.detail);
  const w = plan.rooms[form - 1], from = m.mark; room(m, w, m.detail); m.lay(from, new T.Matrix4().makeTranslation(-(w.box[0] + w.box[2]) / 2, 0, -(w.box[1] + w.box[3]) / 2));
}
