import {reserveMachine} from './exoReserveMachines';
import * as T from 'three';
import {COAT, Morph, RIG, bump, type V} from './exoMorph';
import {arenaWork} from './arenaBodies';
import {cityWork} from './cityBodies';
import {preserveWork} from './preserveBodies';
import {bank, colour, fold, layered, mix, type Ground, type ReserveHues} from './exoStone';
import {reserveRoll, workWidth, type ReserveWork} from './exoReserve';

/** Bodies of the reserves, in metres. What is walked on fills exactly the solid of `exoReserve.ts`;
 * roots, crests, nets and icicles only dress it. References: the props of the 2D reserve (see SPEE_RESERVE doc). */
export type {ReserveHues};
const c = colour;
const barky = (dark: string, light: string, moss: string, share: number) => (t: number, a: number) => mix(dark, light, .5 + .5 * Math.sin(t * 37 + a * 5)).lerp(c(moss), share * Math.max(0, Math.cos(a)) * (.55 + .45 * Math.sin(t * 23 + a * 3)));

/** Old stone: broad stains without direction, courses barely readable, moss where the rain stays. */
const weathered = (dark: string, light: string, moss: string, share: number) => (t: number, a: number) => { const stain = Math.sin(a * 2 + 1.7 * Math.sin(t * 9)) * Math.sin(t * 13 + 1.3 * Math.sin(a * 3)), fine = Math.sin(a * 7 + 3 * Math.sin(t * 31)) * Math.sin(t * 41); return mix(dark, light, .55 + .24 * stain + .16 * fine).lerp(c(moss), share * Math.max(0, .35 + .5 * Math.cos(a) - .5 * stain)); };

/** Strangler roots: a solid wall of trunks grown together, with loops at its feet. */
function rootWall(m: Morph, w: ReserveWork, path: number[][], ground: Ground, h: ReserveHues, roll: () => number) {
  const bark = barky('#33271d', '#7a6148', h.live, .75), half = workWidth(w) / 2;
  const b = bank(m, path, half * .97, ground, 4, {paint: bark, coat: COAT.bark, relief: (t, a) => .05 * fold(a * 4 + t * 9) + .035 * Math.sin(a * 9 - t * 17)});
  const n = Math.round(b.total * 1.5 + 6);
  for (let i = 0; i < n; i++) {
    // Each root climbs one side, runs under the feet and drops on the other.
    const s = (i + .5 * roll()) / n, drift = (roll() - .5) * 5 / b.total, side = i % 2 ? 1 : -1, r = .13 + .3 * roll() ** 2, end = roll();
    const pts: V[] = [b.at(s - drift * 1.6, side * 1.55, 0), b.at(s - drift, side * 1.1, .26 + .1 * roll()), b.at(s - drift * .3, side * 1.02, .68), b.at(s, side * .72, .985)];
    pts[0][1] -= .4; if (end > .3) pts.push(b.at(s + drift * .5, 0, .985), b.at(s + drift, -side * .74, .97), b.at(s + drift * 1.3, -side * 1.06, .55), b.at(s + drift * 1.8, -side * 1.5, -.05));
    for (const p of pts.slice(3, 6)) p[1] -= r * .72;
    m.tube(pts, [[0, r * 1.7], [.2, r * 1.15], [.6, r], [1, r * (end > .3 ? 1.5 : .3)]], {sides: 7, steps: 22, up: [.3, 1, .2], paint: bark, coat: COAT.bark, shape: (t, a) => 1 + .1 * Math.sin(a * 3 + t * 20)});
  }
  for (let i = 0; i < b.total * .7; i++) {
    const p = b.at(roll(), (roll() > .5 ? 1 : -1) * (1.02 + .08 * roll()), .5 + .45 * roll()), l = Math.min(p[1] - ground(p[0], p[2]) - .3, 1 + 2.6 * roll()); if (l < .5) continue;
    m.tube([p, [p[0] + .1 * (roll() - .5), p[1] - l * .55, p[2]], [p[0] + .3 * (roll() - .5), p[1] - l, p[2] + .2 * (roll() - .5)]], [[0, .035], [1, .012]], {sides: 4, steps: 7, paint: mix('#4b4a2c', h.live, .5), coat: COAT.bark, rig: {kind: RIG.sway, phase: i, power: .16}});
  }
  for (let i = 0; i < b.total * 1.1; i++) { const p = b.at(roll(), .75 - 1.5 * roll(), 1); m.ball([p[0], p[1] - .02, p[2]], [.34 + .3 * roll(), .06, .3 + .3 * roll()], {sides: 9, steps: 5, paint: mix(h.live, '#2c3d1e', .35), coat: COAT.foliage, shape: v => 1 + .22 * Math.sin(v.x * 7 + i) * Math.cos(v.z * 6)}); }
}
/** A giant of the forest. `slim`: height over radius. Radius 1 at breast height. */
export function reserveTrunk(form: number, slim: number, h: ReserveHues, detail: number) {
  const m = new Morph(detail), roll = reserveRoll(form * 77 + slim), wood = barky('#2b231b', '#6b5742', h.live, .35), wet = barky('#2a241c', '#5d5a40', h.live, .8), leaf = mix(h.live, '#2c4a22', .4), near = detail > .7;
  const lean = (y: number): [number, number] => [.5 * Math.sin(y * .16 + form), .4 * Math.cos(y * .13 + form * 2)], at = (y: number): V => { const [x, z] = lean(y), k = Math.max(0, y - 3) / slim; return [x * k, y, z * k]; };
  m.tube([[0, -1, 0], [0, .8, 0], at(slim * .3), at(slim * .6), at(slim * .86), at(slim)], [[0, 1.5], [.07, 1.16], [.18, 1], [.5, .84], [.8, .55], [1, .16]], {sides: 34, steps: 46, up: [0, 0, 1], paint: (t, a) => (t < .3 ? wet : wood)(t, a), coat: COAT.bark,
    shape: (t, a) => 1 + (.2 * Math.max(0, 1 - t * 7)) * Math.cos(a * 6 + form) + .045 * Math.sin(a * 6 + form) + .03 * fold(a * 5 + t * 26), hollow: (t, a) => .62 + .38 * Math.cos(a * 3 + form / 2) ** 2 * (.5 + .5 * Math.min(1, t * 9))});
  // Buttresses, then the strangler that has begun to close around the trunk.
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI + form + .3 * roll(), s = Math.sin(a), k = Math.cos(a), out = 1.5 + .7 * roll(); m.tube([[s * .7, 2.2 + roll(), k * .7], [s * 1.02, .9, k * 1.02], [s * out, -.12, k * out], [s * (out + .7), -.4, k * (out + .7)]], [[0, .08, .3], [.45, .13, .36], [.8, .12, .16], [1, .06]], {sides: 8, steps: 12, paint: wet, coat: COAT.bark}); }
  for (let i = 0; i < 7; i++) { const a0 = i * .9 + form, turn = (i % 2 ? 1 : -1) * (.7 + roll()), top = slim * (.36 + .3 * roll()), pts: V[] = []; for (let k = 0; k <= 7; k++) { const t = k / 7, y = -.3 + top * t, [x, , z] = at(Math.max(0, y)), r = (1.1 - .16 * t) * (t < .1 ? 1.25 : 1), a = a0 + turn * t * 2; pts.push([x + Math.sin(a) * r, y, z + Math.cos(a) * r]); } m.tube(pts, [[0, .17], [.3, .1], [1, .03]], {sides: 6, steps: 26, up: [0, 0, 1], paint: wet, coat: COAT.bark}); }
  // Shelf fungi: the rungs of the climb.
  if (near) for (let i = 0; i < 9; i++) { const a = i * 2.4 + form, y = 1.2 + i * .62, [x, , z] = at(y); m.ball([x + Math.sin(a) * 1.02, y, z + Math.cos(a) * 1.02], [.2, .045, .2], {sides: 11, steps: 5, paint: (t: number) => mix('#8a7350', '#d9c79a', t), coat: COAT.horn}); }
  const boughs = 12;
  for (let i = 0; i < boughs; i++) {
    const a = i * 2.4 + form, y = slim * (.56 + .4 * i / boughs), d = (slim * .3) * (1 - .55 * i / boughs) * (.8 + .4 * roll()), o = at(y), q: V = [o[0] + Math.sin(a) * d, y + slim * .07, o[2] + Math.cos(a) * d];
    m.tube([[o[0], y - .7, o[2]], [o[0] + Math.sin(a) * d * .5, y + .1, o[2] + Math.cos(a) * d * .5], q], [[0, .34 * (1 - .5 * i / boughs)], [.6, .18], [1, .05]], {sides: 7, steps: 10, paint: wood, coat: COAT.bark, shape: (t, b) => 1 + .12 * Math.sin(b * 3 + t * 9)});
    for (let j = 0; j < 3; j++) {
      const b = j * 2.1 + i, s = slim * (.135 - .015 * j) * (1 - .03 * i), k: V = [q[0] + Math.sin(b) * s * .95 * (j ? 1 : 0), q[1] + s * .22 * j, q[2] + Math.cos(b) * s * .95 * (j ? 1 : 0)], hue = leaf.clone().multiplyScalar(.8 + .34 * roll());
      m.ball(k, near ? [s * .74, s * .36, s * .74] : [s, s * .52, s], {sides: near ? 12 : 13, steps: 8, paint: near ? hue.clone().multiplyScalar(.45) : hue, coat: COAT.foliage, soft: .7, shape: v => 1 + .22 * Math.sin(v.x * 7 + i) * Math.cos(v.z * 6 + j) + .14 * Math.sin(v.y * 9 + j), hollow: t => 1 - .5 * t, rig: {kind: RIG.sway, phase: i + j, power: .04, weight: () => 1}});
      if (near) for (let n = 0; n < 46; n++) {
        const u = 1 - 1.55 * (n + .5) / 46, r = Math.sqrt(Math.max(0, 1 - u * u)), g = n * 2.4 + j, dir: V = [r * Math.cos(g), u * .7 + .1, r * Math.sin(g)], e = .82 + .22 * roll();
        m.leaf([k[0] + dir[0] * s * e * .9, k[1] + dir[1] * s * .62 * e, k[2] + dir[2] * s * e * .9], [dir[0] + (roll() - .5) * .8, dir[1] * .5 - .1, dir[2] + (roll() - .5) * .8], [0, 1, 0], s * (.3 + .16 * roll()), s * .095, {paint: hue.clone().multiplyScalar(.8 + .5 * roll()), rows: 2, fall: .7, coat: COAT.foliage, soft: [k, .75], ao: .75, rig: {kind: RIG.sway, phase: i + j + n * .01, power: .05}});
      }
    }
    if (i % 2 === 0) { const l = slim * (.12 + .16 * roll()), x = o[0] + Math.sin(a) * d * .8, z = o[2] + Math.cos(a) * d * .8; m.tube([[x, y, z], [x + .1, y - l * .6, z], [x - .1, y - l, z + .1]], [[0, .03], [1, .012]], {sides: 4, steps: 10, paint: leaf, coat: COAT.bark, rig: {kind: RIG.sway, phase: i, power: .24}}); }
  }
  return m.done();
}

const steel = (a: string, b: string) => (t: number, k: number) => mix(a, b, .5 + .5 * Math.sin(t * 9 + k * 4));
const facet = (a: number, n: number) => { const s = Math.PI / n, k = ((a % (2 * s)) + 2 * s) % (2 * s) - s; return Math.cos(s) / Math.cos(k) * 1.06; };
/** Straight sides, then a straight point: the profile of a crystal. */
const point = (w: number, flat: number, from: number) => [...[0, .2, .4, .6, .8, 1].map(k => [k * from, w * (1.04 - .2 * k), w * flat * (1.04 - .2 * k)]), ...[.2, .4, .6, .8, 1].map(k => [from + k * (1 - from), w * (.84 - .82 * k), w * flat * (.84 - .82 * k)])] as [number, number, number][];
function sharpRock(m: Morph, r: number, h: number, glass: boolean, hue: ReserveHues, roll: () => number) {
  // Obsidian: split blades leaning on one another, with hot veins; ice: the same growth, blue and pale.
  const n = glass ? 7 : 9;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = i ? r * (.34 + .34 * roll()) : 0, k = i ? .34 + .56 * roll() : 1, w = r * (i ? .34 + .2 * roll() : .78), tilt = i ? .16 : .02;
    m.tube([[Math.sin(a) * d, -1, Math.cos(a) * d], [Math.sin(a) * d * 1.05, h * k * .5, Math.cos(a) * d * 1.05], [Math.sin(a) * (d + h * k * tilt * .3), h * k, Math.cos(a) * (d + h * k * tilt * .3)]], point(w, glass ? .66 : 1, glass ? .74 : .6),
      {sides: glass ? 24 : 21, steps: glass ? 40 : 26, up: [Math.sin(a * 1.7), .1, Math.cos(a * 1.7)], coat: glass ? COAT.glass : COAT.horn, shape: (t, b) => facet(b + t * .5, glass ? 6 : 7) * (1 + .05 * Math.sin(b * 3 + i + t * 5) + .03 * Math.tanh(5 * Math.sin(t * 17 + Math.round(b * 1.1) * 2 + i))),
        paint: glass ? (t: number, b: number) => mix('#15131a', '#3a3440', .5 + .5 * Math.sin(t * 12 + b * 2)) : (t: number, b: number) => mix('#6fa9c4', '#e6f6fb', .3 + .5 * t + .2 * Math.sin(b * 3 + t * 9)),
        glow: glass ? 0 : .04, hollow: t => .5 + .5 * t});
  }
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1, d = r * (.9 + .5 * roll()), s = r * (.08 + .13 * roll()); m.rock([Math.sin(a) * d, s * .3, Math.cos(a) * d], [s, s * .8, s * 1.2], {paint: glass ? c('#26222c') : c('#b9dbe8'), coat: COAT.horn, seed: i}); }
}

/** The long masked face of the idols under its curved crest, from the neck at `y0`, `f` high. */
function idolHead(m: Morph, r: number, y0: number, f: number, grey: (t: number, a: number) => T.Color, glow: string) {
  const side = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  const socket = (t: number, a: number) => bump(side(a), .46, .2) * bump(t, .54, .07), cleft = (t: number, a: number) => bump(side(a), 0, .09) * (t > .1 && t < .46 ? 1 : 0);
  m.tube([[0, y0 - .15, -r * .3], [0, y0 + f * .5, -r * .16], [0, y0 + f * .98, r * .06]], [[0, r * .34, r * .46], [.16, r * .52, r * .66], [.42, r * .74, r * .8], [.62, r * .9, r * .86], [.84, r * .8, r * .86], [1, r * .3, r * .4]], {sides: 44, steps: 46, up: [0, 0, -1], paint: grey, coat: COAT.stone,
    shape: (t, a) => 1 - .3 * socket(t, a) + .16 * bump(side(a), .4, .45) * bump(t, .655, .045) - .13 * cleft(t, a) + .1 * bump(side(a), .62, .2) * bump(t, .4, .12) + .07 * bump(side(a), 0, .16) * bump(t, .56, .1) - .06 * bump(side(a), .3, .06) * (t < .4 ? 1 : 0) + .035 * Math.tanh(4 * Math.sin(side(a) * 9)) * (side(a) > 1.2 ? 1 : 0),
    hollow: (t, a) => 1 - .92 * Math.min(1, socket(t, a) * 1.3) - .6 * cleft(t, a) - .35 * bump(side(a), .3, .06) * (t < .4 ? 1 : 0)});
  for (const s of [-1, 1]) {
    m.ball([s * r * .36, y0 + f * .53, -r * .76], [r * .1, r * .05, r * .05], {sides: 10, steps: 6, paint: c(glow), glow: .6});
    for (let i = 0; i < 5; i++) { const a = s * (1.3 + .36 * i); m.tube([[Math.sin(a) * r * .74, y0 + f * .84, -Math.cos(a) * r * .74], [Math.sin(a) * r * .99, y0 + f * .42, -Math.cos(a) * r * .97], [Math.sin(a) * r * .93, y0 - f * .16, -Math.cos(a) * r * .9]], [[0, r * .12], [.8, r * .1], [1, r * .045]], {sides: 10, steps: 44, paint: grey, coat: COAT.stone, shape: t => 1 + .14 * Math.sin(t * 52)}); }
  }
  // The crest rises from the brow and falls behind the head.
  m.tube([[0, y0 + f * .78, -r * .78], [0, y0 + f * 1.06, -r * .3], [0, y0 + f * 1.05, r * .4], [0, y0 + f * .7, r * .98]], [[0, r * .08, r * .12], [.4, r * .13, r * .26], [1, r * .06, r * .1]], {sides: 9, steps: 20, up: [0, 1, 0], paint: grey, coat: COAT.stone, shape: t => 1 + .12 * Math.sin(t * 46)});
}
/** The skull of a great beast, its brow at `at`, snout towards -z: orbits, nose, teeth, jaw and two broken horns. */
export function beastSkull(m: Morph, at: V, r: number, bone: (t: number, a: number) => T.Color) {
  const on = (x: number, y: number, z: number): V => [at[0] + x * r, at[1] + y * r, at[2] + z * r], side = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  const orbit = (t: number, a: number) => bump(side(a), 1.12, .3) * bump(t, .4, .075), nose = (t: number, a: number) => bump(side(a), .3, .2) * bump(t, .9, .05);
  m.tube([on(0, -.05, .95), on(0, .1, .2), on(0, -.12, -.8), on(0, -.32, -1.5)], [[0, r * .3, r * .28], [.12, r * .56, r * .46], [.32, r * .66, r * .52], [.5, r * .5, r * .42], [.72, r * .34, r * .3], [.94, r * .32, r * .24], [1, r * .14, r * .1]], {sides: 40, steps: 50, up: [0, 1, 0], paint: (t, a) => bone(t, a).lerp(c('#1d1610'), Math.min(1, 1.2 * orbit(t, a) + nose(t, a))), coat: COAT.horn, shape: (t, a) => 1 - .5 * orbit(t, a) - .4 * nose(t, a) + .16 * bump(side(a), .85, .25) * bump(t, .34, .06) + .06 * bump(side(a), 0, .12) * (t < .45 ? 1 : 0), hollow: (t, a) => 1 - .85 * Math.min(1, orbit(t, a) + nose(t, a))});
  for (const s of [-1, 1]) {
    m.tube([on(s * .56, -.12, .35), on(s * .8, -.22, -.1), on(s * .5, -.32, -.5)], [[0, r * .07], [.5, r * .06], [1, r * .08]], {sides: 9, steps: 12, paint: bone, coat: COAT.horn});
    m.tube([on(s * .5, -.3, .5), on(s * .56, -.72, .2), on(s * .4, -.82, -.6), on(s * .1, -.74, -1.4)], [[0, r * .1, r * .2], [.3, r * .08, r * .2], [1, r * .07, r * .09]], {sides: 12, steps: 20, paint: bone, coat: COAT.horn});
    for (let i = 0; i < 9; i++) { const z = -.45 - i * .115, x = s * (.36 - .02 * i), big = i === 7 ? 2 : 1; m.spike(on(x, -.4 - .012 * i, z), on(x * .96, -.4 - .16 * big - .012 * i, z - .02), r * .045 * (big > 1 ? 1.4 : 1), {paint: c('#cdbf98'), sides: 7}); m.spike(on(x * .92, -.76, z), on(x * .9, -.62, z), r * .038, {paint: c('#b9ab86'), sides: 6}); }
    m.tube([on(s * .4, .36, .35), on(s * .85, .62, .6), on(s * 1.05, .5, 1.05)], [[0, r * .17], [.6, r * .12], [.96, r * .08], [1, r * .03]], {sides: 14, steps: 26, paint: (t, a) => mix('#3b3023', '#8f7d5c', .4 + .3 * t + .2 * Math.sin(t * 60 + a)), coat: COAT.horn, shape: t => 1 + .05 * Math.sin(t * 70)});
  }
}

/** Sculpts one work. Paths are already brought back to their middle; `ground` gives the soil there. */
export function reserveBody(w: ReserveWork, path: number[][], ground: Ground, h: ReserveHues, detail: number, seed: number): T.BufferGeometry {
  const m = new Morph(detail), roll = reserveRoll(seed), r = w.r ?? 1, tall = w.h ?? 3, half = workWidth(w) / 2;
  const grey = weathered('#4a4c49', '#94968c', h.live, h.biome === 'jungle' ? .55 : .15), rust = steel('#5b3a26', '#8a6a4a'), wood = barky('#3a2a1c', '#7b5c3b', '#43502c', .3);
  if (cityWork(m, w, path, ground, roll, seed)) return m.done();
  if (arenaWork(m, w, path, ground, h, roll, seed)) return m.done();
  if (reserveMachine(m, w, h, roll)) return m.done();
  if (preserveWork(m, w, ground, h, seed)) return w.tilt ? m.done().rotateZ(w.tilt * Math.PI / 180) : m.done();
  switch (w.kind) {
    case 'wall': rootWall(m, w, path, ground, h, roll); break;
    case 'arch': {
      const b = bank(m, path, half, ground, 7, {paint: layered(h.rock, '#e2b27c'), coat: COAT.stone, relief: (t, a) => .07 * Math.tanh(4 * Math.sin(Math.cos(a) * 8 + Math.sin(t * 7))) + .05 * fold(t * 11 + a)});
      for (let i = 0; i < 16; i++) { const p = b.at(roll(), (i % 2 ? 1 : -1) * (1.15 + .5 * roll()), 0), s = .4 + .9 * roll(); m.ball([p[0], p[1] + s * .2, p[2]], [s * 1.3, s * .8, s], {sides: 9, steps: 6, paint: layered(h.rock, '#d9a56c'), coat: COAT.stone, shape: v => 1 + .2 * fold(v.x * 2.4 + i) + .1 * Math.sin(v.y * 9)}); }
      break;
    }
    case 'shelf': {
      const b = bank(m, path, half, ground, 6, {paint: (t, a) => mix('#5e9dbb', '#f0fafc', Math.max(0, Math.cos(a)) * .8 + .14 + .16 * Math.sin(t * 19 + a * 4)), coat: COAT.horn, glow: .03, relief: (t, a) => .06 * fold(t * 13 + a * 2) + .05 * Math.sin(a * 6 + t * 31)});
      for (let i = 0; i < b.total * 3; i++) { const side = i % 2 ? 1 : -1, p = b.at(roll(), side * 1.03, .93), l = .5 + 2.2 * roll() ** 2; m.spike(p, [p[0], p[1] - l, p[2]], .06 + .07 * roll(), {paint: c('#c5e8f4'), glow: .05}); }
      for (let i = 0; i < b.total * .8; i++) { const p = b.at(.06 + .88 * roll(), .5 - roll(), 1); m.ball([p[0], p[1] - .05, p[2]], [1.1 + .9 * roll(), .13, .8 + .5 * roll()], {sides: 16, steps: 7, paint: c('#f3fafc'), coat: COAT.crest, shape: v => 1 + .12 * Math.sin(v.x * 5 + i) + .08 * Math.sin(v.z * 7 + i * 2)}); }
      break;
    }
    case 'gantry': case 'deck': {
      const iron = w.kind === 'gantry', beam = iron ? rust : wood, a = path[0], b = path[path.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, high = a[2];
      const at = (s: number, side: number, y: number): V => [a[0] + dx * s - dz * side, y, a[1] + dz * s + dx * side], soil = Math.min(ground(a[0], a[1]), ground(b[0], b[1]));
      // The floor: planks across or a riveted grid, exactly at the height of the feet.
      const planks = Math.round(L / .42); for (let i = 0; i < planks; i++) m.box(at((i + .5) * L / planks, iron ? 0 : (roll() - .5) * .16, high - .06), [L / planks * .46, .06, half + (iron ? 0 : .1 * roll())], {turn: [0, turn, 0], paint: (iron ? steel('#4a4038', '#7d6a55') : steel('#5b4126', '#8f6f45'))(i, 1), coat: iron ? COAT.metal : COAT.bark});
      // Skirt: sheets of the mine, or the old roots that took the deck.
      m.box(at(L / 2, 0, (soil + high) / 2 - .3), [L / 2 - .25, (high - soil) / 2 - .05, half - .3], {turn: [0, turn, 0], paint: iron ? steel('#33302c', '#5a4a3a') : c('#241b13'), coat: iron ? COAT.metal : COAT.bark, ao: .35});
      const bays = Math.max(2, Math.round(L / 4.5));
      for (let i = 0; i <= bays; i++) for (const s of [-1, 1]) {
        const p = at(i * L / bays, s * (half - .1), 0); m.box([p[0], (soil + high) / 2 - .4, p[2]], [.14, (high - soil) / 2 + .4, .14], {turn: [0, turn, 0], paint: beam(i, s), coat: iron ? COAT.metal : COAT.bark});
        if (i < bays) { const q = at((i + 1) * L / bays, s * (half - .06), 0); for (const [y0, y1] of [[soil + .2, high - .4], [high - .4, soil + .2]]) m.tube([[p[0], y0, p[2]], [q[0], y1, q[2]]], [[0, .07], [1, .07]], {sides: 5, steps: 2, paint: beam(i, s), coat: iron ? COAT.metal : COAT.bark}); }
        if (!iron && roll() > .4) { const y = high - .3; m.tube([[p[0], y, p[2]], [p[0] + .2, y - 1.6, p[2] + .2], [p[0], y - 2.6 * roll() - 1, p[2]]], [[0, .035], [1, .012]], {sides: 4, steps: 7, paint: c('#4b5a2c'), coat: COAT.bark, rig: {kind: RIG.sway, phase: i, power: .2}}); }
      }
      for (const s of [-1, 1]) m.box(at(L / 2, s * half, high - .2), [L / 2, .13, .08], {turn: [0, turn, 0], paint: iron ? c('#a7772b') : beam(3, s), coat: iron ? COAT.metal : COAT.bark});
      if (iron) m.box(at(.25, half - .1, high + .02), [.12, .02, .12], {paint: c('#ffb053'), glow: .9});
      break;
    }
    case 'palisade': {
      let k = 0;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / .46), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, g = ground(x, z), y = a[2] * (.86 + .2 * roll()), e = .17 + .07 * roll(), lx = .16 * (roll() - .5), lz = .16 * (roll() - .5); const own = roll(), knot = 6.283 * own; m.tube([[x, g - .6, z], [x + lx, g + y * .86, z + lz], [x + lx, g + y, z + lz]], [[0, e], [.84, e * .9], [1, .025]], {sides: 9, steps: 9, up: [Math.sin(knot), 0, Math.cos(knot)], paint: (t, a) => (wood(t * .3 + own, a + knot) as T.Color).multiplyScalar(.72 + .5 * own), coat: COAT.bark, shape: (t, a) => 1 + .07 * Math.sin(a * 2 + knot) + .05 * Math.sin(a * 5 + t * 9 + knot)}); k++; }
        for (const y of [.34, .7]) { const g0 = ground(a[0], a[1]), g1 = ground(b[0], b[1]); for (const s of [-1, 1]) { const ox = Math.sin(turn) * .3 * s, oz = Math.cos(turn) * .3 * s; m.tube([[a[0] + ox, g0 + a[2] * y, a[1] + oz], [b[0] + ox, g1 + a[2] * y, b[1] + oz]], [[0, .09], [1, .1]], {sides: 6, steps: 2, paint: wood, coat: COAT.bark}); } }
        if (i % 2) { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, g = ground(x, z); for (const s of [-1, 1]) for (let q = 0; q < 5; q++) {
          // A climber: one stem that wanders up the stakes, small leaves on both sides of it.
          let u = (roll() - .5) * L * .85; const top = a[2] * (.45 + .5 * roll()), n = 11, out = .27, put = (along: number, y: number, off: number): V => [x + along * Math.cos(turn) + Math.sin(turn) * off * s, g + y, z - along * Math.sin(turn) + Math.cos(turn) * off * s];
          const stem = Array.from({length: n}, (_, k) => { u += (roll() - .5) * .42; return put(u, top * k / (n - 1), out + .05 * roll()); });
          m.tube(stem, [[0, .028], [1, .007]], {sides: 4, steps: 10, paint: c('#4a3a24'), coat: COAT.bark});
          for (let k = 1; k < n; k++) for (let j = 0; j < 5; j++) { const p = stem[k], e = j % 2 ? 1 : -1, size = (.15 + .1 * roll()) * (1.25 - .5 * k / n); m.leaf([p[0], p[1] + (roll() - .5) * .22, p[2]], [e * Math.cos(turn) + Math.sin(turn) * s * .5, .15 - .9 * roll(), -e * Math.sin(turn) + Math.cos(turn) * s * .5], [Math.sin(turn) * s, .35, Math.cos(turn) * s], size, size * .42, {paint: mix('#33421f', h.live, .25 + .75 * roll()), rows: 2, fall: .7, wide: t => t < .5 ? .5 + t : 2 * (1 - t), coat: COAT.foliage, ao: .7}); }
        } }
      }
      for (let i = 0; i < Math.min(5, k / 20); i++) { const p = path[1 + Math.floor(roll() * (path.length - 2))]; m.tube([[p[0] + 1.2, ground(p[0], p[1]) - .3, p[1]], [p[0] - .4, ground(p[0], p[1]) + p[2] * 1.05, p[1]]], [[0, .16], [1, .03]], {sides: 6, steps: 3, paint: wood, coat: COAT.bark}); }
      break;
    }
    case 'stone': {
      // A worn standing stone with rows of ovals and a carved eye.
      m.tube([[0, -1, 0], [.06 * r, tall * .5, 0], [-.05 * r, tall, .04 * r]], [[0, r * 1.02, r * .94], [.4, r, r * .86], [.8, r * .86, r * .74], [.96, r * .62, r * .52], [1, r * .2, r * .16]], {sides: 22, steps: 40, up: [0, 0, -1], paint: grey, coat: COAT.stone, shape: (t, a) => (Math.abs(Math.sin(a)) ** 4 + Math.abs(Math.cos(a)) ** 4) ** (-1 / 4) * (.95 + .03 * Math.sin(a * 3 + seed) * Math.sin(t * 5)) - (Math.sin(t * 25) > .93 ? .05 : 0) - .06 * bump(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), 0, .3) * Math.max(0, Math.sin(t * 34)) ** 4 * (t > .2 && t < .8 ? 1 : 0), hollow: (t, a) => .5 + .5 * Math.min(1, t * 3) * (.8 + .2 * Math.cos(a * 3))});
      for (let i = 0; i < 3; i++) m.ball([0, tall * (.42 + .13 * i), -r * (.86 - .05 * i)], [r * .2, r * .27, .09], {sides: 14, steps: 8, paint: (t: number, a: number) => Math.abs(Math.sin(a)) > .75 || t < .2 || t > .8 ? c('#a5a698') : mix('#23251f', h.glow, i === 1 ? .5 : .12), glow: i === 1 ? .25 : 0, coat: COAT.stone});
      for (let i = 0; i < 8; i++) { const a = i * 2.4, d = r * (1.02 + .35 * roll()), s = .25 + .5 * roll(); m.rock([Math.sin(a) * d, s * .2, Math.cos(a) * d], [s, s * .6, s * .9], {paint: grey, coat: COAT.stone, seed: i}); }
      break;
    }
    case 'idol': {
      // Plinth, neck of ovals, then the long masked face under its curved crest.
      const f = tall * .46, y0 = tall - f;
      m.tube([[0, -1, 0], [0, y0 * .3, 0], [0, y0, 0]], [[0, r * 1.02], [.3, r * .98], [.42, r * .82], [.86, r * .74], [1, r * .82]], {sides: 26, steps: 34, up: [0, 0, -1], paint: grey, coat: COAT.stone, shape: (t, a) => 1 + .05 * Math.tanh(5 * Math.sin(t * 26)) + .03 * fold(a * 3 + t * 9), hollow: t => .45 + .5 * t});
      for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * Math.PI, y = y0 * (.48 + .16 * row); m.ball([Math.sin(a) * r * .8, y, -Math.cos(a) * r * .8], [.2 * r, .1 * r, .2 * r], {sides: 9, steps: 5, paint: mix('#8b8d80', '#5a5c52', row / 3), coat: COAT.stone}); }
      idolHead(m, r, y0, f, grey, h.glow);
      if (h.biome === 'jungle') for (let i = 0; i < 10; i++) { const a = i * 2.4, y = tall * (.3 + .6 * roll()), l = 1 + 2 * roll(); m.tube([[Math.sin(a) * r * .95, y, Math.cos(a) * r * .95], [Math.sin(a) * r * 1.05, y - l * .5, Math.cos(a) * r * 1.05], [Math.sin(a + .2) * r * 1.02, Math.max(0, y - l), Math.cos(a + .2) * r]], [[0, .035], [1, .015]], {sides: 4, steps: 7, paint: mix(h.live, '#3b4a22', .4), coat: COAT.bark}); }
      break;
    }
    case 'fallen': {
      // The head of an idol, broken at its neck and tipped over: crown in the soil, one eye to the sky.
      const L = r * 1.5, D = r * .6, from = m.mark, down = new T.Vector3(-1, -.3, 0).normalize(), back = new T.Vector3(0, -.86, .5); back.addScaledVector(down, -back.dot(down)).normalize();
      idolHead(m, r * .7, 0, L * 1.12, grey, '#1a1c18');
      m.lay(from, new T.Matrix4().makeBasis(new T.Vector3().crossVectors(down, back), down, back).setPosition(L * .16, tall * .42, 0));
      m.tube([[-L * .02, tall * .3, 0], [L * .5, tall * .36, 0], [L * 1.02, tall * .44, 0]], [[0, D * .6, tall * .3], [.14, D * .84, tall * .37], [.4, D * .9, tall * .42], [.56, D * .98, tall * .48], [.94, D * .98, tall * .53], [1, D * .8, tall * .44]], {sides: 34, steps: 40, up: [0, 1, 0], paint: grey, coat: COAT.stone, shape: (t, a) => 1 + .05 * Math.tanh(5 * Math.sin(t * 26)) + (t > .9 ? .08 * Math.sin(a * 5 + seed) + .05 * Math.sin(a * 11) : 0), hollow: (_, a) => .4 + .6 * Math.max(0, .5 + .5 * Math.cos(a))});
      for (let i = 0; i < 12; i++) { const s = .3 + .6 * roll(); m.rock([(roll() - .5) * L * 2.3, s * .2, (i % 2 ? 1 : -1) * (D + .2 + roll() * 1.2)], [s, s * .65, s * .9], {paint: grey, coat: COAT.stone, seed: i}); }
      for (let i = 0; i < 5; i++) m.rock([L * (1.05 + .2 * roll()), tall * .1 * roll(), (roll() - .5) * D * 2], [.5 + .7 * roll(), .4 + .5 * roll(), .5 + .5 * roll()], {paint: grey, seed: seed + i});
      break;
    }
    case 'slab': {
      const W = w.w! / 2, D = w.d! / 2, stone = h.biome === 'jungle' ? grey : layered(h.rock, '#e2b27c');
      m.tube([[-W * 1.02, tall * .5 - .5, 0], [0, tall * .5 - .5, 0], [W * 1.02, tall * .5 - .5, 0]], [[0, D * .9, tall * .5 + .4], [.05, D, tall * .5 + .5], [.95, D, tall * .5 + .5], [1, D * .9, tall * .5 + .4]], {sides: 34, steps: 40, up: [0, 1, 0], paint: stone, coat: COAT.stone, shape: (t, a) => (Math.abs(Math.sin(a)) ** 9 + Math.abs(Math.cos(a)) ** 9) ** (-1 / 9) * (1 + (Math.cos(a) > .7 ? 0 : .05 * Math.tanh(4 * Math.sin(Math.cos(a) * 9 + t * 4)) + .03 * fold(t * 21 + a))), hollow: (_, a) => .45 + .55 * Math.max(0, .5 + .5 * Math.cos(a))});
      if (h.biome === 'jungle') m.turned([-W * .3, tall + .01, 0], [[D * .02, .02], [D * .22, .05], [D * .3, -.02], [D * .5, .05], [D * .6, .07], [D * .66, 0]], {sides: 28, paint: (t: number) => t < .3 ? c(h.glow) : c(t < .5 ? '#3b3d36' : '#9b9c8c'), glow: 0});
      else for (let i = 0; i < 7; i++) m.rock([(-1 + (i + .5) / 3.5) * W * .84 + .3 * roll(), tall - .1, (roll() - .5) * D * 1.3], [.22 + .45 * roll(), .16, .3 + .5 * roll()], {paint: mix('#17141b', '#3a3440', roll()), coat: COAT.glass, seed: i + seed});
      break;
    }
    case 'fin': sharpRock(m, r, tall, true, h, roll); break;
    case 'ice': sharpRock(m, r, tall, false, h, roll); break;
    case 'bones': {
      const bone = (t: number, a: number) => mix('#8d8064', '#e2d6b6', .5 + .5 * Math.sin(t * 13 + a * 2));
      for (let i = 0; i < 26; i++) { const a = roll() * 6.3, d = r * .8 * Math.sqrt(roll()), y = (1 - d / r) * tall * .8, b = roll() * 6.3, l = .5 + r * .35 * roll(); m.tube([[Math.sin(a) * d - Math.sin(b) * l, y * .8, Math.cos(a) * d - Math.cos(b) * l], [Math.sin(a) * d, y + .2, Math.cos(a) * d], [Math.sin(a) * d + Math.sin(b) * l, y * .9, Math.cos(a) * d + Math.cos(b) * l]], [[0, .2], [.12, .11], [.88, .1], [1, .19]], {sides: 7, steps: 12, paint: bone, coat: COAT.horn}); }
      // A great rib cage still on its spine, and the skull that went with it.
      m.tube([[0, tall * .3, -r * .55], [0, tall * .62, -r * .2], [0, tall * .66, r * .4], [0, tall * .3, r * .95]], [[0, r * .05], [1, r * .035]], {sides: 8, steps: 26, paint: bone, coat: COAT.horn});
      for (let i = 0; i < 13; i++) { const u = i / 12, z = r * (-.5 + 1.4 * u), y = tall * (.34 + .34 * Math.sin(Math.PI * (.12 + .8 * u))); m.ball([0, y, z], [r * .085, r * .08, r * .045], {sides: 12, steps: 7, paint: bone, coat: COAT.horn}); m.spike([0, y + r * .05, z], [0, y + r * .24, z + r * .07], r * .035, {paint: c('#cfc19b'), sides: 7}); for (const s of [-1, 1]) m.spike([s * r * .05, y, z], [s * r * .17, y + r * .03, z], r * .03, {paint: c('#cfc19b'), sides: 6}); }
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const u = (i + 1) / 9, z = r * (-.45 + 1.1 * u), y = tall * (.38 + .3 * Math.sin(Math.PI * (.12 + .8 * u))), k = .7 + .4 * Math.sin(Math.PI * u), short = (i * 3 + (s > 0 ? 1 : 0)) % 7 === 2; m.tube(([[s * r * .06, y, z], [s * r * .42 * k, y + tall * .1, z + r * .03], [s * r * .66 * k, tall * .34, z + r * .08], [s * r * .42 * k, tall * .02, z + r * .1]] as V[]).slice(0, short ? 3 : 4), [[0, r * .04, r * .05], [.6, r * .024, r * .05], [1, r * .012, r * .026]], {sides: 9, steps: 20, up: [0, 0, 1], paint: bone, coat: COAT.horn}); }
      beastSkull(m, [r * .12, tall * .36, -r * .78], r * .34, bone);
      break;
    }
    case 'nest': {
      // The old nest on its bough: woven boughs around a bowl of down and bones.
      m.tube([[0, -1, 0], [0, tall - 1.6, 0], [0, tall, 0]], [[0, r * .5], [.8, r * .42], [.94, r * .8], [1, r * .98]], {sides: 28, steps: 40, up: [0, 0, 1], paint: wood, coat: COAT.bark, shape: (t, a) => 1 + .08 * fold(a * 5 + t * 15), hollow: t => .5 + .5 * t});
      for (let i = 0; i < 90; i++) { const a = i * 2.4, k = r * (.86 + .22 * roll()), y = tall - .5 + .8 * roll(), l = 1.4 + 2 * roll(), b = a + 1.3 + .5 * roll(); m.tube([[Math.sin(a) * k - Math.sin(b) * l, y - .2, Math.cos(a) * k - Math.cos(b) * l], [Math.sin(a) * k, y, Math.cos(a) * k], [Math.sin(a) * k + Math.sin(b) * l, y - .3 * roll(), Math.cos(a) * k + Math.cos(b) * l]], [[0, .05], [.5, .09], [1, .03]], {sides: 5, steps: 5, paint: wood, coat: COAT.bark}); }
      for (let i = 0; i < 3; i++) m.ball([Math.sin(i * 2.1) * r * .28, tall + .5, Math.cos(i * 2.1) * r * .28], [.5, .72, .5], {sides: 16, steps: 12, paint: (t: number, a: number) => mix('#8fa08a', '#4c5a48', fold(t * 21 + a * 5) > .4 ? .9 : .1), coat: COAT.horn});
      break;
    }
  }
  return m.done();
}
/** Small growth of a country: one clump each. */
export function reservePlant(kind: string, form: number, h: ReserveHues, detail: number) {
  const m = new Morph(detail), roll = reserveRoll(form + kind.length * 31), n = Math.max(4, Math.round((kind === 'reeds' ? 20 : 13) * detail));
  if (kind === 'reeds') for (let i = 0; i < n; i++) { const a = i * 2.4, d = .12 + .1 * Math.sqrt(i), y = 1.3 + 1.2 * roll(), x = Math.sin(a) * d, z = Math.cos(a) * d; m.leaf([x, -.1, z], [x * .3, 1, z * .3], [Math.cos(a), 0, Math.sin(a)], y, .035, {paint: (t: number) => mix('#4d6a34', '#e08a3a', Math.max(0, t * 1.6 - .7)), rows: 4, fall: .25, wide: t => 1 - t * .7, coat: COAT.foliage, both: true, rig: {kind: RIG.sway, phase: i, power: .3}}); }
  if (kind === 'fern') for (let i = 0; i < n; i++) { const a = i * 2.4, s = .9 + .7 * roll(); for (const k of [0]) m.leaf([0, .05 + k, 0], [Math.sin(a), .9, Math.cos(a)], [0, 1, 0], s, .15, {paint: (t: number) => mix(h.live, '#a9c06a', t * .5), rows: 6, fall: 1.7, wave: .5, coat: COAT.foliage, both: true, rig: {kind: RIG.sway, phase: i, power: .2}}); }
  if (kind === 'flower') { // Storm flower: hanging red petals on a bent stem.
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + form, y = 1.1 + .6 * k; m.tube([[0, -.1, 0], [Math.sin(a) * .2, y * .7, Math.cos(a) * .2], [Math.sin(a) * .55, y, Math.cos(a) * .55]], [[0, .05], [1, .025]], {sides: 6, steps: 9, paint: c('#4c5a2e'), coat: COAT.bark}); for (let i = 0; i < 8; i++) { const b = i / 8 * 6.283; m.leaf([Math.sin(a) * .55, y, Math.cos(a) * .55], [Math.sin(b), .35, Math.cos(b)], [0, 1, 0], .62, .14, {paint: (t: number) => mix('#f08a3c', '#b8261c', t), rows: 5, fall: 2.6, coat: COAT.foliage, both: true, glow: .06, rig: {kind: RIG.sway, phase: i + k, power: .25}}); } m.ball([Math.sin(a) * .55, y + .02, Math.cos(a) * .55], [.09, .12, .09], {sides: 8, steps: 5, paint: c('#ffce6a'), glow: .3}); }
    for (let i = 0; i < 7; i++) { const a = i * .9; m.leaf([0, .02, 0], [Math.sin(a), .5, Math.cos(a)], [0, 1, 0], .8, .16, {paint: c(h.live), rows: 4, fall: 1.4, coat: COAT.foliage, both: true}); } }
  if (kind === 'vine') for (let i = 0; i < 5; i++) { const x = (roll() - .5) * 1.4, z = (roll() - .5) * .6, l = 2 + 3 * roll(); m.tube([[x, 0, z], [x + .15, -l * .5, z], [x - .1, -l, z]], [[0, .035], [1, .012]], {sides: 4, steps: 9, paint: c('#46552b'), coat: COAT.bark, rig: {kind: RIG.sway, phase: i, power: .3}}); for (let k = 0; k < 7; k++) m.leaf([x, -l * (k + 1) / 8, z], [roll() - .5, -.4, roll() - .5], [0, 1, 0], .34, .12, {paint: mix(h.live, '#7c9a4a', roll() * .5), rows: 2, coat: COAT.foliage, both: true}); }
  return m.done();
}
/** Snares of the ground: thorns, shards, a sunken well, steam that never rests. */
export function reserveHazard(kind: string, r: number, h: ReserveHues, detail: number) {
  const m = new Morph(detail), roll = reserveRoll(r * 13);
  if (kind === 'thorns') for (let i = 0; i < 44; i++) { const a = roll() * 6.3, d = r * Math.sqrt(roll()), x = Math.sin(a) * d, z = Math.cos(a) * d, b = roll() * 6.3, l = 1 + 1.4 * roll(), p: V[] = [[x, -.2, z], [x + Math.sin(b) * l * .5, .9 + .8 * roll(), z + Math.cos(b) * l * .5], [x + Math.sin(b) * l * 1.4, .1, z + Math.cos(b) * l * 1.4]]; m.tube(p, [[0, .09], [1, .04]], {sides: 6, steps: 12, paint: barky('#3d2a22', '#6d4a3a', h.live, .3), coat: COAT.bark}); for (let k = 0; k < 6; k++) { const t = (k + .5) / 6, q = [0, 1, 2].map(j => (1 - t) ** 2 * p[0][j] + 2 * t * (1 - t) * p[1][j] + t * t * p[2][j]) as V; m.spike(q, [q[0] + (roll() - .5) * .5, q[1] + .3, q[2] + (roll() - .5) * .5], .035, {paint: c('#d3b48a')}); } }
  if (kind === 'shards') for (let i = 0; i < 70; i++) { const a = roll() * 6.3, d = r * Math.sqrt(roll()), x = Math.sin(a) * d, z = Math.cos(a) * d, s = .3 + .8 * roll() ** 2; m.tube([[x, -.15, z], [x + (roll() - .5) * s * .7, s, z + (roll() - .5) * s * .7]], [[0, s * .3, s * .12], [1, .01]], {sides: 4, steps: 2, up: [roll() - .5, .1, roll() - .5], paint: mix('#17141c', h.glow, i % 5 ? .06 : .7), glow: i % 5 ? 0 : .25, coat: COAT.horn}); }
  if (kind === 'sinkhole') { m.turned([0, .02, 0], [[r * .06, -.02], [r * .7, -.01], [r * .86, .03]], {sides: 36, paint: (t: number) => mix('#0c1d22', h.biome === 'ice' ? '#2c5566' : '#2a4a3c', t), coat: COAT.horn}); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; m.tube([[Math.sin(a) * r, -.4, Math.cos(a) * r], [Math.sin(a) * r * 1.02, .7 + .5 * roll(), Math.cos(a) * r * 1.02]], [[0, .09], [.8, .07], [1, .01]], {sides: 6, steps: 3, up: [0, 0, 1], paint: barky('#3a2a1c', '#7b5c3b', '#43502c', .3), coat: COAT.bark}); } }
  if (kind === 'steam') for (let i = 0; i < 6; i++) { const a = i * 1.05, d = r * .45; m.turned([Math.sin(a) * d, 0, Math.cos(a) * d], [[.5, -.1], [.42, .3], [.3, .34], [.26, .05]], {sides: 14, paint: (t: number) => mix('#c9e4ee', '#54707c', t), coat: COAT.horn}); }
  return m.done();
}
