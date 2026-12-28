import * as T from 'three';
import {COAT, Morph, RIG, type V} from './exoMorph';
import {BLOCKS, ZIGGURAT, zigguratStep} from './exoHome';
import {bank, colour as c, layered, mix, type Ground} from './exoStone';
import {reserveRoll, workWidth, type ReserveWork} from './exoReserve';

/** Bodies of the first city, in metres. References: the 2007 film (stepped pyramid over a sea of low dark blocks, heavy slabs
 * that overhang, few amber lights), the 2025 film (long low house under a roof of spines) and the buildings drawn for the 2D
 * city (basalt, bronze edges, amber slits, red banners, tusks at the doors). Sizes are ours: see the doc of the lot. */
const {sin, cos, PI, max, min, round, abs, hypot} = Math, TAU = PI * 2;
export const STONE = {coat: COAT.stone}, METAL = {coat: COAT.metal};
const pit = c('#0b0706'), gold = c('#a87a44');
export const bone = c('#cfc7b4');
const amber = c('#ff9a34');
export const basalt = (k: number) => mix('#241e1b', '#66564a', .5 + .34 * sin(k * 2.7) + .12 * sin(k * 7.1));
export const bronze = (k: number) => mix('#3f2f22', '#7d6143', .5 + .4 * sin(k * 3.1));
type Spot = {x: number; z: number; /** Out of the wall. */ nx: number; nz: number};
/** Points along the four sides of a block. */
export function sides(hw: number, hd: number, pitch: number, f: (p: Spot, i: number, side: number) => void, x = 0, z = 0) {
  [[0, -1], [0, 1], [1, 0], [-1, 0]].forEach(([nx, nz], side) => { const l = nx ? hd : hw, n = max(1, round(l * 2 / pitch)); for (let i = 0; i < n; i++) { const u = -l + (i + .5) * 2 * l / n; f({x: x + nx * hw + (nx ? 0 : u), z: z + nz * hd + (nx ? u : 0), nx, nz}, i, side); } });
}
/** Half sizes of a piece laid on a wall: along it, up, and out of it. */
const on = (p: Spot, wide: number, high: number, out: number): V => p.nx ? [out, high, wide] : [wide, high, out];
/** One block of masonry between two levels: battered walls, a foot, a slab that overhangs and its bronze edge. `s`: grain of the details, in metres. */
export function mass(m: Morph, x: number, z: number, hw: number, hd: number, y0: number, y1: number, s: number, k: number, over = .5) {
  const h = (y1 - y0) / 2;
  m.box([x, y0 + h, z], [hw * .985, h, hd * .985], {paint: basalt(k), ...STONE, taper: .97});
  m.box([x, y0 + .3 * s, z], [hw + .16 * s, .3 * s, hd + .16 * s], {paint: basalt(k + 1), ...STONE, taper: .97});
  m.box([x, y1 - .26 * s, z], [hw + over * s, .26 * s, hd + over * s], {paint: basalt(k + 2.2), ...STONE});
  m.box([x, y1 - .6 * s, z], [hw + .12 * s, .07 * s, hd + .12 * s], {paint: bronze(k), ...METAL});
}
/** A blade of cloth with the marks of the clan. */
function banner(m: Morph, at: V, wide: number, long: number, turn: number) {
  const [x, y, z] = at, sx = sin(turn), sz = -cos(turn), side: V = [cos(turn), 0, sin(turn)], rig = {kind: RIG.sway, at, phase: x + z, power: .25};
  m.box([x + sx * .1, y, z + sz * .1], [wide * 1.15, .06, .06], {paint: gold, ...METAL, turn: [0, -turn, 0]});
  for (const o of [.12, .16]) m.leaf([x + sx * o, y, z + sz * o], [0, -1, 0], [sx * (o > .14 ? 1 : -1), 0, sz * (o > .14 ? 1 : -1)], long, wide, {paint: t => mix('#8e1c16', '#4a0f0c', t), fall: 0, fold: 0, rows: 8, wide: t => t < .8 ? 1 : 1 - (t - .8) * 4.6, coat: COAT.cloth, rig, wave: .06, ao: .8});
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.box([x + sx * .22 + side[0] * s * wide * .28, y - long * (.2 + .16 * i), z + sz * .22 + side[2] * s * wide * .28], [wide * .3, .05 * wide, .02], {paint: gold, coat: COAT.cloth, turn: [0, -turn, s * (i % 2 ? .8 : -.8)]});
}
/** Dark mouth of a house, its bronze frame, its threshold and the light behind. On the side of −Z. */
export function door(m: Morph, z: number, wide: number, high: number, s: number) {
  m.box([0, high / 2, z], [wide, high / 2, .14 * s], {paint: pit, ...STONE, ao: 1});
  m.box([0, high * .42, z - .15 * s], [wide * .1, high * .3, .03], {paint: amber, glow: .75, coat: COAT.horn});
  for (const e of [-1, 1]) { m.box([e * (wide + .25 * s), high * .52, z - .22 * s], [.3 * s, high * .54, .3 * s], {paint: bronze(e), ...METAL, taper: .78}); m.box([e * wide * .74, high * .45, z - .15 * s], [.05 * s, high * .3, .04], {paint: amber, glow: .6, coat: COAT.horn}); }
  m.box([0, high + .28 * s, z - .26 * s], [wide + .85 * s, .3 * s, .42 * s], {paint: bronze(2), ...METAL}); m.box([0, high + .5 * s, z - .5 * s], [.42 * s, .42 * s, .2 * s], {paint: gold, ...METAL, turn: [0, 0, PI / 4]});
  for (let i = 0; i < 3; i++) m.box([0, .1 + .14 * (2 - i), z - (.6 + .42 * i) * s], [wide + (.7 + .3 * i) * s, .1 + .14 * (2 - i), .24 * s], {paint: basalt(i + 5), ...STONE});
}
export const slit = (m: Morph, p: Spot, y: number, high: number, s: number, lit: boolean) => {
  m.box([p.x + p.nx * .03 * s, y, p.z + p.nz * .03 * s], on(p, .2 * s, high + .16 * s, .06 * s), {paint: lit ? bronze(p.x) : pit, coat: lit ? COAT.metal : COAT.stone});
  m.box([p.x + p.nx * .09 * s, y, p.z + p.nz * .09 * s], on(p, .09 * s, high, .04 * s), {paint: lit ? amber : pit, glow: lit ? .8 : 0, coat: COAT.horn});
};
/** Curved horns that hold a door or crown a roof. */
export const tusk = (m: Morph, from: V, mid: V, to: V, r: number, paint: T.Color, coat: number = COAT.horn) => m.tube([from, mid, to], [[0, r, r * .8], [.6, r * .62, r * .5], [1, r * .06, r * .06]], {sides: 12, steps: 16, up: [0, 0, -1], coat, paint: t => paint.clone().multiplyScalar(.7 + .35 * abs(sin(t * 21))), shape: t => 1 + .05 * Math.tanh(4 * sin(t * 40))});

/** A dark house of the lower streets, for a half width of one metre. */
function block(m: Morph, form: number) {
  const roll = reserveRoll(form * 91 + 5), tiers = BLOCKS[form], s = .1; let low = 0;
  tiers.forEach(([hw, hd, h, x, z], i) => {
    mass(m, x, z, hw, hd, i ? low - .02 : -.35, h, s, form + i * 1.3, .9);
    const tall = h - low;
    sides(hw, hd, .36, (p, k) => {
      if (roll() < .6) m.box([p.x, low + tall * .45, p.z], on(p, .035, tall * .44, .035), {paint: basalt(k + form), ...STONE, taper: .8});
      if (roll() < .42) slit(m, {...p, x: p.x + (p.nx ? 0 : .1), z: p.z + (p.nx ? .1 : 0)}, low + tall * (.4 + .2 * roll()), tall * .13, s, roll() < .5);
    }, x, z);
    // What people leave on a roof: vents, low walls, a mast.
    for (let k = 0; k < 3; k++) { const u = (roll() - .5) * hw * 1.5, v = (roll() - .5) * hd * 1.5, q = .05 + .07 * roll(); if (i === tiers.length - 1 || hypot(x + u - tiers[i + 1][3], z + v - tiers[i + 1][4]) > hypot(tiers[i + 1][0], tiers[i + 1][1])) m.box([x + u, h + q * .6, z + v], [q, q * .7, q * 1.4], {paint: basalt(k + 3), ...STONE, taper: .85}); }
    low = h;
  });
  const [wide, hd, h, x, z] = tiers[0], front = z - hd; m.box([x, .13, front - .01], [.07, .13, .02], {paint: pit, ...STONE}); m.box([x, .28, front - .03], [.11, .02, .04], {paint: bronze(form), ...METAL}); m.box([x, .12, front - .035], [.012, .09, .006], {paint: amber, glow: .8, coat: COAT.horn});
  if (form % 2) banner(m, [x + wide * .55, h * .86, front - .02], .06, h * .55, 0);
  if (form % 3 === 0) { const [a, , b, u, v] = tiers[tiers.length - 1]; m.tube([[u + a * .5, b, v], [u + a * .5, b + .55, v]], [[0, .016], [1, .006]], {sides: 5, steps: 2, paint: bronze(1), ...METAL}); m.box([u + a * .5, b + .4, v], [.09, .008, .008], {paint: bronze(2), ...METAL}); }
}
/** A roof of curved spines over hides and posts, as over the long house of the 2025 film. */
function spines(m: Morph, W: number, D: number, y: number, roll: () => number) {
  const hide = (t: number, a: number) => mix('#2b221c', '#6b5442', .5 + .3 * sin(t * 31 + a * 2) + .2 * sin(t * 9));
  m.tube([[-W * 1.06, y + .3, 0], [-W * .3, y + 1.5, 0], [W * .5, y + 1.7, 0], [W * 1.45, y + 2.3, 0]], [[0, D * .9, .4], [.3, D * 1.2, .8], [.75, D * 1.12, .7], [1, D * .12, .1]], {sides: 26, steps: 46, up: [0, 1, 0], coat: COAT.bark, paint: hide, shape: (t, a) => 1 + .05 * sin(t * 60) * abs(sin(a)) + .06 * sin(a * 6 + t * 12), hollow: (_, a) => .5 + .5 * max(0, cos(a))});
  for (let i = 0; i < 34; i++) { const u = -1 + 2.3 * i / 33, e = i % 2 ? 1 : -1, l = 2.4 + 2.6 * roll(), z = e * D * (.55 + .5 * roll()); m.spike([u * W, y + 1.2, z], [u * W + 1.2 + l * .5, y + 1.4 + l, z + e * l * .55], .17 + .1 * roll(), {paint: mix('#3a2d24', '#8f785c', roll()), coat: COAT.horn, bend: [-.5, .5, e * .2]}); }
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const x = -W + i * W / 4; tusk(m, [x, -.6, e * D * 1.05], [x + .3, y * .6, e * D * 1.14], [x + .1, y + .9, e * D * .92], .3, c('#6b573f')); }
}
/** One of the named halls. Its door looks to −Z. Everything stays inside the solid but the roof. */
function hall(m: Morph, w: ReserveWork, roll: () => number, seed: number) {
  const W = w.w! / 2, D = w.d! / 2, H = w.h!, kind = w.crest!, long = kind === 'homestead' || kind === 'dojo', temple = ['memory', 'sanctum', 'mausoleum', 'pit'].includes(kind), y1 = long ? H * .78 : H * (temple ? .52 : .66), s = 1;
  if (long) { m.box([0, y1 / 2 - .4, 0], [W * .94, y1 / 2 + .4, D * .86], {paint: basalt(seed), ...STONE, taper: .95}); spines(m, W, D, y1, roll); sides(W * .94, D * .86, 3.2, (p, i) => slit(m, p, y1 * .5, y1 * .2, s, i % 3 !== 1)); }
  else {
    mass(m, 0, 0, W, D, -.8, y1, s, seed, .7);
    const more: [number, number, number][] = temple ? [[.76, .7, .78], [.5, .42, 1]] : [[.84, .8, 1]];
    let low = y1; more.forEach(([a, b, t], i) => { mass(m, 0, D * (1 - b) * .4, W * a, D * b, low - .05, H * t, s, seed + i + 1, .6); sides(W * a, D * b, 3.6, (p, k) => { if (k % 2 === i % 2) slit(m, p, low + (H * t - low) * .45, (H * t - low) * .22, s, roll() < .7); m.box([p.x + (p.nx ? 0 : 1.7), (low + H * t) / 2, p.z + (p.nx ? 1.7 : 0)], on(p, .3, (H * t - low) / 2, .3), {paint: basalt(k + seed), ...STONE, taper: .8}); }, 0, D * (1 - b) * .4); low = H * t; });
    sides(W, D, 4.2, (p, i, side) => {
      const middle = side === 0 && abs(p.x) < 4.4, u = 2.05; m.box([p.x + p.nx * .1 + (p.nx ? 0 : u), y1 * .46, p.z + p.nz * .1 + (p.nx ? u : 0)], on(p, .42, y1 * .47, .45), {paint: basalt(i + side), ...STONE, taper: .74});
      if (!middle) slit(m, p, y1 * .5, y1 * .22, s, (i + side) % 3 !== 0);
      if (side === 0 && !middle && i % 2 === 0) banner(m, [p.x - 1.05, y1 * .84, p.z - .1], .55, y1 * .62, 0);
    });
    // Teeth of bronze along the first slab.
    sides(W + .3, D + .3, 2.6, (p, i) => m.box([p.x, y1 + .42, p.z], on(p, .42, .5, .3), {paint: bronze(i + seed), ...METAL, taper: .55}));
  }
  door(m, -(long ? D * .86 : D) - .1, temple ? 1.9 : 1.6, temple ? 5 : 4.2, 1);
  const z = -D - .5, tooth = (n: number, y: number, at: number, tall: number) => { for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * 2 * at; tusk(m, [x, y - .2, 0], [x, y + tall * .5, .5], [x, y + tall, -.2], .34, c('#7a5228')); } };
  if (kind === 'memory' || kind === 'sanctum') { for (const e of [-1, 1]) tusk(m, [e * 5.4, -.4, z - 1.6], [e * 5.1, H * .55, z - 1.3], [e * 2.1, H * .92, z + .9], .95, c('#9c7142')); tooth(kind === 'memory' ? 9 : 11, H, W * .46, 2.4); }
  if (kind === 'mausoleum') for (const e of [-1, 1]) for (let i = 0; i < 3; i++) tusk(m, [e * (3.6 + i * 3.4), .2, z - .8], [e * (4.4 + i * 3.4), H * .3, z - 1.9], [e * (3.2 + i * 3.4), H * (.62 - .08 * i), z + .3], .55, bone, COAT.stone);
  if (kind === 'pit') { for (const e of [-1, 1]) { m.tube([[e * W * .5, H, 0], [e * W * .72, H + 4, -1], [e * W * .4, H + 7.5, -2.5]], [[0, .9], [.5, .6], [1, .05]], {sides: 10, steps: 18, paint: c('#7a5228'), ...METAL}); } tooth(5, H * .78, W * .3, 1.8); }
  if (kind === 'lodge' || kind === 'canopy' || kind === 'armoury') {
    // Barrel roof under bronze ribs, and an awning before the door.
    const y = H - .3; m.tube([[-W * .9, y, 0], [W * .9, y, 0]], [[0, D * .9, 2.6], [1, D * .9, 2.6]], {sides: 26, steps: 22, up: [0, 1, 0], paint: layered('#2a2421', '#594b40'), ...STONE});
    for (let i = 0; i <= 8; i++) { const x = (i / 4 - 1) * W * .88; m.tube(Array.from({length: 9}, (_, k): V => { const a = PI * (k / 8 - .5); return [x, y + cos(a) * 2.7, sin(a) * D * .93]; }), [[0, .16, .2], [1, .16, .2]], {sides: 6, steps: 18, up: [1, 0, 0], paint: bronze(i), ...METAL}); }
    for (const e of [-1, 1]) m.tube([[e * 3, -.2, z - 3.4], [e * 3, 4.6, z - 3.4]], [[0, .12], [1, .1]], {sides: 7, steps: 2, paint: bronze(e), ...METAL});
    m.leaf([0, 5.6, z], [0, -.18, -1], [0, 1, 0], 3.9, 3.3, {paint: t => mix('#6d1a15', '#2a0d0b', .3 + .5 * abs(sin(t * 9))), fall: .35, fold: -.05, rows: 9, wide: () => 1, coat: COAT.cloth, wave: .02, both: true, ao: .7});
  }
  if (kind === 'armoury' || kind === 'forge') for (let i = 0; i < 6; i++) { const x = -W * .55 + i * .5; m.tube([[x, -.1, z - .9], [x + .1, 3.4, z - .25]], [[0, .05], [1, .04]], {sides: 5, steps: 2, paint: c('#4a3220')}); m.spike([x + .1, 3.3, z - .25], [x + .13, 4.3, z - .1], .11, {paint: c('#9a9c9e'), ...METAL, sides: 4}); }
  if (kind === 'forge') {
    const x = -W * .62; m.tube([[x, y1, D * .2], [x, H + 5.4, D * .2]], [[0, 2.5], [.8, 2.1], [1, 2.3]], {sides: 8, steps: 12, paint: t => basalt(round(t * 12)), ...STONE}); for (const y of [H + 1, H + 3.4, H + 5.3]) m.turned([x, y, D * .2], [[2.45, -.2], [2.6, 0], [2.45, .2]], {sides: 8, paint: bronze(y)}); m.box([x, H + 5.45, D * .2], [1.3, .05, 1.3], {paint: amber, glow: 1, coat: COAT.horn});
    m.tube([[-W - .3, .4, -D * .5], [-W - .8, H * .5, -D * .5], [-W * .8, H * .8, -D * .2]], [[0, .5], [1, .4]], {sides: 10, steps: 16, paint: bronze(4), ...METAL}); m.box([W * .5, .7, z - 1.6], [.35, .7, .3], {paint: basalt(3), ...STONE}); m.box([W * .5, 1.6, z - 1.6], [1.1, .24, .38], {paint: c('#55524f'), ...METAL, taper: .8}); m.box([0, 1.6, -D - .3], [1.2, 1.2, .04], {paint: amber, glow: .9, coat: COAT.horn});
  }
  if (kind === 'dock' || kind === 'watch' || kind === 'bastion') {
    // A tower under one slanted slab, with its balcony.
    const x = W * .58, r = min(3.4, D * .6), up = H + (kind === 'dock' ? 11 : 7); m.box([x, (H + up) / 2, 0], [r, (up - H) / 2, r], {paint: basalt(seed + 4), ...STONE, taper: .86}); m.box([x, up + .5, 0], [r * 1.35, .4, r * 1.3], {paint: basalt(seed), ...STONE, turn: [0, 0, .24]}); m.box([x, up - 2.4, 0], [r * 1.25, .22, r * 1.25], {paint: bronze(3), ...METAL});
    sides(r * .9, r * .9, r * 1.1, p => slit(m, {...p, x: p.x + x}, up - 4.2, 1.1, s, true)); sides(r * 1.2, r * 1.2, 1.4, p => m.box([p.x + x, up - 1.8, p.z], [.09, .6, .09], {paint: bronze(p.x), ...METAL})); banner(m, [x, up - 2.8, -r - .1], .8, up - H - 3, 0);
    if (kind === 'dock') for (let i = 0; i < 3; i++) m.tube([[-W * .3 + i * 3, H, 0], [-W * .3 + i * 3.2, H + 8 - i, .6]], [[0, .22], [1, .05]], {sides: 6, steps: 3, paint: bronze(i), ...METAL});
  }
}
/** The great pyramid: thin courses, a stair straight up its front, fires at its foot. */
function ziggurat(m: Morph, w: ReserveWork, roll: () => number) {
  const n = ZIGGURAT.steps; let low = -1;
  for (let i = 0; i < n; i++) {
    const {half, h} = zigguratStep(w, i), rows = 3, tall = h - max(0, low);
    for (let k = 0; k < rows; k++) { const y0 = k ? max(0, low) + tall * k / rows : low, y1 = max(0, low) + tall * (k + 1) / rows, q = half - k * .34; m.box([0, (y0 + y1) / 2, 0], [q, (y1 - y0) / 2, q], {paint: basalt(i * 1.9 + k * .8), ...STONE, taper: .996}); m.box([0, y1 - .13, 0], [q + .16, .13, q + .16], {paint: basalt(i + k + 4), ...STONE}); }
    sides(half - .5, half - .5, 6.4, (p, k, side) => { if (side === 1 && abs(p.x) < 9) return; if (roll() < .5) m.box([p.x + p.nx * .35, max(0, low) + tall * .5, p.z + p.nz * .35], on(p, .5, tall * .5, .4), {paint: basalt(k + i), ...STONE, taper: .7}); else if (roll() < .3) slit(m, {...p, x: p.x + p.nx * .5, z: p.z + p.nz * .5}, max(0, low) + tall * .35, tall * .16, 1, true); });
    low = h;
  }
  const foot = w.w! * (.5 + ZIGGURAT.foot), head = zigguratStep(w, n - 1).half, wide = w.w! * ZIGGURAT.stair / 2, steps = 44;
  for (let i = 0; i < steps; i++) { const t = (i + .5) / steps, y = w.h! * (i + 1) / steps + .1; m.box([0, y / 2 - .4, foot + (head - foot) * t], [wide, y / 2 + .4, (foot - head) / steps * .56], {paint: basalt(i * .6), ...STONE}); }
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = w.h! * (i + 1) / n + .9, z = foot + (head - foot) * t; m.box([e * (wide + .7), y / 2 - .4, z], [.7, y / 2 + .4, (foot - head) / n * .52], {paint: basalt(i + 2), ...STONE}); m.box([e * (wide + .7), y + .1, z], [.8, .13, (foot - head) / n * .53], {paint: bronze(i), ...METAL}); if (i % 2 === 0) banner(m, [e * (wide + 4), y - .4, z + 2], 1.1, 5.4, PI); }
  // Four horns hold the last fire.
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tusk(m, [a * head * .84, w.h! - .3, b * head * .84], [a * head * .95, w.h! + 5, b * head * .95], [a * head * .3, w.h! + 9.5, b * head * .3], .9, c('#5d5347'), COAT.stone);
  m.turned([0, w.h!, 0], [[2.2, 0], [2.6, .5], [1.5, 1.2], [2.4, 2], [2.9, 2.6], [2.3, 2.5], [0, 2]], {sides: 18, paint: bronze(1)});
}
/** Retaining wall along the edge of a terrace: courses, buttresses and slits. */
function rim(m: Morph, w: ReserveWork, path: number[][], ground: Ground) {
  const half = workWidth(w) / 2, stone = layered('#2a2320', '#64544a');
  bank(m, path, half, ground, 14, {paint: (t, a) => stone(t * 9, a), ...STONE, relief: (t, a) => .02 * Math.tanh(6 * sin(t * 420)) + .02 * sin(t * 90 + a * 4)});
  let i = 0; for (let k = 1; k < path.length; k++) {
    const [ax, az, y] = path[k - 1], [bx, bz] = path[k], l = hypot(bx - ax, bz - az), n = max(1, round(l / 6.5)), turn = Math.atan2(bz - az, bx - ax), nx = -(bz - az) / l, nz = (bx - ax) / l;
    for (let j = 0; j < n; j++, i++) {
      const t = (j + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; for (const e of w.kind === 'rim' ? [-1] : [-1, 1]) {
        const o = e * (half + .25), u = x + nx * o, v = z + nz * o, g = ground(u, v); m.box([u, g + y * .47, v], [.8, y * .5, .7], {paint: basalt(i), ...STONE, taper: .7, turn: [0, -turn, 0]});
        const q = ax + (bx - ax) * (t + .5 / n) + nx * o, r = az + (bz - az) * (t + .5 / n) + nz * o; if (i % 2) m.box([q, ground(q, r) + y * .6, r], [.14, y * .13, .3], {paint: amber, glow: .7, coat: COAT.horn, turn: [0, -turn, 0]}); m.box([q, ground(q, r) + y * .86, r], [3.1, .16, .3], {paint: bronze(i), ...METAL, turn: [0, -turn, 0]});
      }
    }
  }
}
/** Wide steps on the ramp of a terrace, between two cheeks that carry banners and lamps. */
function stair(m: Morph, w: ReserveWork, path: number[][], ground: Ground) {
  const [a, b] = [path[0], path[path.length - 1]], l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, turn = Math.atan2(dx, -dz), n = round(w.h! / .3), W = w.w! / 2 - .9, from = ground(a[0], a[1]);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a[0] + dx * l * t, z = a[1] + dz * l * t, y = from + w.h! * t; m.box([x, y - .28, z], [W, .36, l / n * .54], {paint: basalt(i * .4), ...STONE, turn: [0, -turn, 0]}); }
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) {
    const t = (i + .5) / 6, x = a[0] + dx * l * t - dz * e * (W + .7), z = a[1] + dz * l * t + dx * e * (W + .7), y = from + w.h! * (i + 1) / 6 + .8, foot = from + w.h! * i / 6 - 2; m.box([x, (y + foot) / 2, z], [.75, (y - foot) / 2, l / 12 * 1.02], {paint: basalt(i + 7), ...STONE, turn: [0, -turn, 0]}); m.box([x, y + .1, z], [.86, .14, l / 12 * 1.04], {paint: bronze(i), ...METAL, turn: [0, -turn, 0]});
    if (i === 0 || i === 5) { m.box([x, y + 1, z], [.5, .9, .5], {paint: bronze(i + 2), ...METAL, turn: [0, -turn, 0]}); m.box([x, y + 1.05, z], [.36, .55, .56], {paint: amber, glow: .9, coat: COAT.horn, turn: [0, -turn, 0]}); m.box([x, y + 2, z], [.7, .16, .7], {paint: bronze(i), ...METAL, turn: [0, -turn, 0]}); }
  }
}
/** A stepped foot for a colossus: the figure itself is drawn from the body of a hunter. */
function plinth(m: Morph, r: number, h: number, seed: number) {
  for (let i = 0; i < 3; i++) m.box([0, h * (i + .5) / 3 - .4, 0], [r * (1.06 - .1 * i), h / 6 + .4, r * (1.06 - .1 * i)], {paint: basalt(seed + i), ...STONE}); m.box([0, h - .1, 0], [r * .92, .12, r * .92], {paint: bronze(seed), ...METAL});
  sides(r * 1.06, r * 1.06, r, p => slit(m, p, h * .16, h * .08, .8, true));
}
export const PLINTH = {guard: 2.4, bust: 6};
/** The works that only the city knows. False when this one belongs to the reserves. */
export function cityWork(m: Morph, w: ReserveWork, path: number[][], ground: Ground, roll: () => number, seed: number) {
  switch (w.kind) {
    case 'block': block(m, w.form!); return true;
    case 'hall': hall(m, w, roll, seed); return true;
    case 'ziggurat': ziggurat(m, w, roll); return true;
    case 'rim': case 'bulwark': rim(m, w, path, ground); return true;
    case 'parapet': bank(m, path, workWidth(w) / 2, ground, 14, {paint: layered('#2f2825', '#6a5a4d'), ...STONE}); return true;
    case 'stair': stair(m, w, path, ground); return true;
    case 'guard': plinth(m, w.r! * .86, PLINTH.guard, seed); return true;
    case 'bust': plinth(m, w.r!, PLINTH.bust, seed); return true;
    case 'leg': for (let i = 0; i < 14; i++) { const a = i * 2.4, d = w.r! * (1.1 + .9 * roll()), s = .4 + 1.1 * roll(); m.rock([sin(a) * d, s * .3, cos(a) * d], [s, s * .7, s * 1.1], {paint: basalt(i), coat: COAT.stone, seed: i}); } return true;
    case 'berth': m.turned([0, 0, 0], [[w.r! * 1.25, -.4], [w.r! * 1.22, .14], [w.r! * 1.05, .2], [0, .2]], {sides: 40, paint: basalt(seed), ...STONE}); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; m.box([sin(a) * w.r! * 1.14, .26, cos(a) * w.r! * 1.14], [.3, .1, .12], {paint: amber, glow: .9, coat: COAT.horn, turn: [0, a, 0]}); } return true;
    case 'banner': m.tube([[0, -.5, 0], [0, w.h!, 0]], [[0, .2], [1, .12]], {sides: 7, steps: 3, paint: bronze(seed), ...METAL}); banner(m, [0, w.h! - .3, -.1], 1.1, w.h! * .66, 0); m.spike([0, w.h!, 0], [0, w.h! + 1.6, 0], .2, {paint: gold, ...METAL}); return true;
    case 'brazier': m.turned([0, 0, 0], [[.7, -.2], [.55, .25], [.22, .6], [.3, 1.1], [.8, 1.45], [.86, 1.65], [.7, 1.6], [0, 1.4]], {sides: 14, paint: bronze(seed), ...METAL}); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; m.spike([sin(a) * .6, 1.2, cos(a) * .6], [sin(a) * .95, 2.3, cos(a) * .95], .1, {paint: bone, bend: [sin(a) * .25, 0, cos(a) * .25]}); } return true;
  }
  return false;
}
