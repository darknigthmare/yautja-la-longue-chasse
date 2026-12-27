import * as T from 'three';
import type {Volume} from './sculpt';
import type {Forge, Joint, Stuff} from './yautjaForge';
import type {RegaliaId} from './yautjaRegalia';

/** What a hunter wears, piece by piece, as the films show it. Everything here is laid on the body by the forge. */
type Side = -1 | 1;
export type Suit = {
  metal: Stuff; leather: Stuff; cloth: Stuff; trim: Stuff;
  cuirass?: 'half' | 'full' | 'ribbed' | 'patched' | 'panelled' | 'breastplate' | 'one-shoulder' | 'webbing' | 'chevron' | 'tunic';
  pauldron?: {side: Side; n: number; spikes?: boolean; big?: number}[];
  gauntlet: {kind: 'smooth' | 'ribbed' | 'bone' | 'layered' | 'wrapped' | 'bracer'; sides?: Side[]; scythes?: boolean};
  thigh?: {n: number; wide: number; smooth?: boolean};
  shin?: {n: number; knee?: boolean; high?: boolean; /** One edged plate over the knee, hide bands down to the foot. */ bound?: boolean};
  foot: 'bare' | 'sandal' | 'claw' | 'boot';
  belt: 'plates' | 'leather' | 'teeth' | 'wrap' | 'ornate';
  front?: 'fringe' | 'tasset' | 'scales' | 'spines' | 'cloth' | 'pouches' | 'strips' | 'plaque'; back?: 'fringe' | 'cloth' | 'spines' | 'strips'; skirt?: boolean | 'leaves' | 'robe' | 'shorts';
  collar?: 'teeth' | 'skulls' | 'chain' | 'gorget' | 'vertebrae' | 'mantle' | 'claws' | 'scarf';
  straps?: 'cross' | 'broad' | 'diagonal' | 'bones';
  cape?: 'cloth' | 'fur' | 'spines';
  extra?: ('back-skulls' | 'belt-skull' | 'tubes' | 'armbands' | 'pouches' | 'hump' | 'satchel' | 'pack' | 'sash' | 'girdle' | 'rope' | 'flasks' | 'cage')[];
  /** Two more arms under the first pair. */ four?: boolean;
  /** The side of the hand that was rebuilt in steel. */ fist?: -1 | 1;
  /** Pieces that only this costume has. */ regalia?: RegaliaId;
};
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), {PI, sin, cos, abs, max} = Math, SIDES = [-1, 1] as const, bone: Stuff = ['#c4b48e', .6, 0], old: Stuff = ['#8f7a55', .7, 0], pit: Stuff = ['#0e0d0d', .7, .1], glyph: Stuff = ['#d8180c', .25, 0];
export const J = (n: 'shoulder' | 'elbow' | 'hip' | 'knee' | 'ankle', s: Side) => `${n}${s}` as Joint;

const skullShape: Volume[] = [{at: [0, .02, .012], r: [.036, .034, .044], k: .01}, {at: [0, -.012, -.02], r: [.024, .026, .02], k: .012}, {at: [0, -.036, -.018], r: [.018, .01, .018], k: .008}, ...SIDES.flatMap((s): Volume[] => [{at: [s * .013, .003, -.036], r: [.0085, .008, .012], k: .003, cut: true, tag: 1}, {from: [s * .024, -.004, -.022], to: [s * .031, 0, .006], r0: .005, r1: .005, k: .006}]), {at: [0, -.012, -.04], r: [.004, .008, .01], k: .003, cut: true, tag: 1}];
export function skull(f: Forge, joint: Joint, at: T.Vector3, size = 1, yaw = 0, pitch = 0) {
  f.cast(joint, skullShape, {0: bone, 1: pit}, .0055, new T.Box3(V(-.05, -.06, -.06), V(.05, .07, .07)), undefined, new T.Matrix4().compose(at, new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')), V(size, size, size)));
}
/** A vertebra: a body and three wings. */
function vertebra(f: Forge, joint: Joint, at: T.Vector3, size: number, long = 1, roll = 0) {
  const turn = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), roll); f.add(joint, new T.SphereGeometry(size * .5, 8, 6).translate(at.x, at.y, at.z), bone);
  for (const s of SIDES) f.spike(joint, at, V(s, -.25, 0).applyQuaternion(turn), size * .26, size * 1.9 * long, bone);
  f.spike(joint, at, V(0, -.3, -1).applyQuaternion(turn), size * .24, size * .9, bone);
}
/** Hanging sheet, from the waist down, in the space of its own hinge. */
export function hang(f: Forge, s: Side, stuff: Stuff, o: {w: number; w1?: number; long: number; x?: number; ragged?: number; bow?: number; off?: number; thick?: number}) {
  const joint = `flap${s}` as Joint;
  f.sheet(joint, (u, v, l) => {
    const q = 2 * v - 1, w = T.MathUtils.lerp(o.w, o.w1 ?? o.w, u), x = (o.x ?? 0) + q * w, long = o.long * (1 - (o.ragged ?? 0) * (.5 + .5 * sin(v * 23 + (o.x ?? 0) * 90)) * u);
    return V(x, -u * long, s * ((o.off ?? .006) + l + .012 * sin(u * PI) + .006 * sin(v * 17) * u - (o.bow ?? .35) * x * x * 2.2));
  }, stuff, {rows: 8, cols: 12, thick: o.thick ?? .005, rim: .1});
}

function chest(f: Forge, w: Suit) {
  const {metal, leather, trim} = w, kind = w.cuirass;
  if (!kind) return;
  // The harness that holds everything: a wide collar and two straps over the shoulders.
  const yoke = (stuff: Stuff, s: Side, width = .05) => f.strap('scout', [[.5, s * .55], [.6, s * .62], [.69, s * .85], [.715, s * 1.5], [.67, s * 2.3], [.54, s * 2.7]], width, stuff, {off: .008, steps: 24});
  if (kind === 'half') {
    // Left breast only, with the plate that carries the caster.
    f.plate('scout', {y: [.66, .455], a: [-1.25, .1], off: .01, dome: .012, rows: 10, cols: 18}, metal).plate('scout', {y: [.475, .4], a: [-1.2, -.12], off: .008, dome: .006, point: .3}, metal).plate('scout', {y: [.7, .48], a: [-2.6, -1.7], off: .012, dome: .01}, metal);
    yoke(leather, -1, .07); f.strap('scout', [[.62, .1], [.55, .7], [.45, 1.4], [.42, 2.2], [.5, PI]], .035, leather, {off: .006});
    for (let i = 0; i < 4; i++) f.stud('scout', f.over('scout', .635 - i * .05, -.02 - i * .03, .02), .0065, trim);
  } else if (kind === 'full' || kind === 'panelled' || kind === 'breastplate') {
    for (const s of SIDES) {
      f.plate('scout', {y: [.685, .47], a: s < 0 ? [-1.3, -.03] : [.03, 1.3], off: .02, dome: .016, rows: 10, cols: 16}, metal);
      f.plate('scout', {y: [.7, .42], a: s < 0 ? [-2.95, -1.75] : [1.75, 2.95], off: .018, dome: .012, rows: 10}, metal); yoke(metal, s, .075);
      if (kind !== 'breastplate') for (let i = 0; i < 3; i++) f.plate('scout', {y: [.475 - i * .05, .405 - i * .05], a: s < 0 ? [-1.25 + i * .14, -.05] : [.05, 1.25 - i * .14], off: .012 - i * .002, dome: .006, flare: .006}, i % 2 && kind === 'panelled' ? leather : metal);
      if (kind === 'panelled') { f.strap('scout', [[.64, s * .12], [.5, s * .34], [.42, s * .5]], .02, trim, {off: .032, steps: 12}); f.strap('scout', [[.62, s * .62], [.52, s * .74]], .014, trim, {off: .034, steps: 8}); }
      else for (let i = 0; i < 3; i++) f.strap('scout', [[.645 - i * .05, s * .16], [.63 - i * .05, s * .6], [.655 - i * .045, s * 1.1]], .009, trim, {off: .027, steps: 12});
    }
    f.plate('scout', {y: [.66, .4], a: [-.12, .12], off: .026, point: .7, cols: 6}, kind === 'panelled' ? trim : metal);
  } else if (kind === 'ribbed') {
    // Sunk collar and corded bronze, open on the belly.
    for (const s of SIDES) { f.plate('scout', {y: [.69, .52], a: s < 0 ? [-1.35, -.06] : [.06, 1.35], off: .01, dome: .012, ribs: 5, rib: .006, rows: 20}, metal); f.plate('scout', {y: [.7, .48], a: s < 0 ? [-2.9, -1.8] : [1.8, 2.9], off: .01, ribs: 5, rib: .006}, metal); yoke(metal, s, .07); }
    f.strap('scout', [[.67, -.5], [.6, 0], [.67, .5]], .03, trim, {off: .024, steps: 14}); f.stud('scout', f.over('scout', .6, 0, .03), .014, trim);
  } else if (kind === 'tunic') {
    // One cloth wrapped from the left shoulder to the right hip, its edge bound in trim, straps over it.
    const top = (a: number) => .69 - .13 * Math.exp(-((a / .42) ** 2)) - .03 * Math.exp(-(((abs(a) - 1.55) / .5) ** 2));
    f.sheet('scout', (u, v, l) => { const a = (v * 2 - 1) * PI, y = T.MathUtils.lerp(top(a), .06, u); return f.over('scout', y, a, .012 + l + .007 * abs(sin(y * 46 + a * 2.4)) * (.3 + u) + .012 * u); }, w.cloth, {rows: 20, cols: 46, thick: .006, rim: .1});
    f.sheet('scout', (u, v, l) => { const y = .665 - .52 * v, a = -.62 + 1.75 * v; return f.over('scout', y, a + u * .32, .027 + l + .004 * sin(v * 40)); }, w.cloth, {rows: 3, cols: 26, thick: .007});
    f.strap('scout', [[.665, -.62], [.4, .26], [.145, 1.13]], .022, trim, {off: .034, steps: 26}); for (const s of SIDES) { yoke(w.cloth, s, .085); if (w.leather !== w.cloth) yoke(leather, s, .032); }
  } else if (kind === 'patched') {
    // Salvaged plates tied over a rough hide.
    const list: [number, number, number, number, Stuff][] = [[.69, .56, -1.15, -.35, metal], [.67, .54, -.3, .42, trim], [.69, .55, .48, 1.2, metal], [.56, .46, -.85, -.08, trim], [.55, .45, 0, .75, metal], [.46, .39, -.45, .35, leather]];
    list.forEach(([a, b, c, d, m], i) => f.plate('scout', {y: [a, b], a: [c, d], off: .009 + .003 * (i % 2), dome: .009, point: i > 2 ? .3 : 0}, m));
    for (const s of SIDES) { yoke(leather, s, .085); f.plate('scout', {y: [.7, .46], a: s < 0 ? [-2.95, -1.8] : [1.8, 2.95], off: .01, dome: .008}, leather); }
    f.belt('scout', .43, .03, leather, .005); for (let i = 0; i < 9; i++) f.cord('scout', [f.over('scout', .57 + .02 * sin(i * 2), -1 + i * .25, .022), f.over('scout', .54, -1 + i * .25 + .04, .026)], .0022, old, 4);
  } else if (kind === 'one-shoulder') {
    f.plate('scout', {y: [.7, .54], a: [-1.5, -.35], off: .012, dome: .014}, metal).plate('scout', {y: [.7, .5], a: [-2.7, -1.6], off: .012, dome: .012}, metal); yoke(leather, -1, .09);
    f.strap('scout', [[.62, -.6], [.5, .2], [.4, 1.1], [.38, 2], [.5, 2.9], [.62, 3.6]], .055, leather, {off: .006, steps: 36}); for (let i = 0; i < 6; i++) f.plate('scout', {y: [.6 - i * .03, .56 - i * .03], a: [-.5 + i * .22, -.28 + i * .22], off: .014, dome: .005, rows: 3, cols: 4}, metal);
  } else if (kind === 'chevron') {
    // Lames that point down in front and behind, one under the other to the belt, each with its bronze edge.
    for (let i = 5; i >= 0; i--) for (const back of [0, PI]) {
      const wide = i < 2 ? 1.12 : 1.62, line = (a: number, u: number) => .668 - i * .083 - u * .112 - .062 * (1 - Math.min(1, abs(a) / 1.15)) + (i < 2 ? .02 * abs(a) : 0);
      f.sheet('scout', (u, v, l) => { const a = (2 * v - 1) * wide; return f.over('scout', line(a, u), back + a, .026 - .0016 * i + .007 * u + l); }, metal, {rows: 5, cols: 24, thick: .008});
      f.cord('scout', Array.from({length: 13}, (_, k) => { const a = (k / 6 - 1) * wide; return f.over('scout', line(a, 1), back + a, .036 - .0016 * i); }), .0058, trim, 36);
      if (!back && i < 5) f.cord('scout', [-.62, 0, .62].map(a => f.over('scout', line(a, .42), a, .036 - .0016 * i)), .0042, trim, 14);
    }
    for (const s of SIDES) yoke(leather, s, .07);
  } else for (const s of SIDES) { yoke(leather, s, .045); f.strap('scout', [[.55, s * .5], [.4, s * .3], [.2, s * .5], [.1, s * .9]], .03, leather, {off: .006}); }
}
function shoulders(f: Forge, w: Suit) {
  for (const {side: s, n, spikes, big = 1} of w.pauldron ?? []) {
    const j = J('shoulder', s), a: [number, number] = s > 0 ? [-.5, 3.4] : [-3.4, .5];
    f.plate(j, {y: [.055, -.045], a, off: .014 * big, dome: .014 * big, flare: .012, cols: 20}, w.metal);
    for (let i = 0; i < n; i++) f.plate(j, {y: [-.03 - i * .042, -.09 - i * .042], a: [a[0] + .12 * i, a[1] - .12 * i], off: .02 * big - .002 * i, flare: .018 * big, dome: .004, wave: .012, cols: 20}, i % 2 ? w.trim : w.metal);
    // Cap over the joint.
    f.sheet(j, (u, v, l) => { const r = (.062 + .042 * u) * big + l, q = (v - .5) * 2.5 + (s > 0 ? PI / 2 : -PI / 2); return V(sin(q) * r, .05 + .05 * cos(u * PI / 2) * big + l * .6, -cos(q) * r); }, w.metal, {rows: 6, cols: 16});
    if (spikes) for (let i = 0; i < 7; i++) for (let k = 0; k < 2; k++) { const q = (s > 0 ? 1 : -1) * (.35 + i * .42), at = f.over(j, .02 - k * .075, q, .026 * big); f.spike(j, at, V(sin(q), .5 - .5 * k, -cos(q)), .009, .04 + .012 * (i % 2), k ? w.trim : bone); }
  }
}
function arms(f: Forge, w: Suit) {
  const {kind, sides = [-1, 1], scythes} = w.gauntlet;
  for (const s of SIDES) {
    const j = J('elbow', s), on = sides.includes(s), out = s * PI / 2;
    if (!on) { f.belt(j, -.27, .05, w.leather, .004); f.belt(j, -.2, .03, w.leather, .004); continue; }
    f.plate(j, {y: [-.055, -.295], a: [-PI, PI], off: .008, cols: 26, rows: 10}, kind === 'wrapped' ? w.leather : w.metal);
    f.belt(j, -.06, .022, w.trim, .017); f.belt(j, -.288, .02, w.trim, .015);
    if (kind === 'wrapped') for (let i = 0; i < 7; i++) f.strap(j, [[-.08 - i * .03, 0], [-.095 - i * .03, PI], [-.08 - i * .03, PI * 2]], .02, i % 2 ? w.leather : w.cloth, {off: .017, steps: 24});
    else if (kind === 'ribbed') for (let i = 0; i < 6; i++) f.plate(j, {y: [-.085 - i * .032, -.108 - i * .032], a: [out - 1.5, out + 1.5], off: .018, dome: .008, rows: 3}, i % 2 ? w.trim : w.metal);
    else if (kind === 'bone') { for (let i = 0; i < 5; i++) f.plate(j, {y: [-.075 - i * .036, -.118 - i * .036], a: [out - 1.1, out + 1.1], off: .017, dome: .012, point: .4, rows: 4}, i % 2 ? w.metal : bone); for (let i = 0; i < 4; i++) f.spike(j, f.over(j, -.09 - i * .05, out - s * 1.3, .02), V(s * .5, .5, -.9), .007, .034, bone); }
    else if (kind === 'layered') for (let i = 0; i < 4; i++) f.plate(j, {y: [-.07 - i * .05, -.128 - i * .05], a: [out - 1.4, out + 1.4], off: .016, flare: .012, dome: .006, wave: .02}, w.metal);
    else f.plate(j, {y: [-.075, -.27], a: [out - 1, out + 1], off: .018, dome: .01}, w.metal);
    f.plate(j, {y: [-.29, -.365], a: [out - .75, out + .75], off: .01, dome: .004, point: .35}, kind === 'wrapped' ? w.leather : w.metal); // Back of the hand.
    if (kind === 'bracer') { for (const q of [-1, 1]) f.cord(j, [-.08, -.15, -.21, -.268].map(y => f.over(j, y, out + q, .026)), .0045, w.trim, 10); f.cord(j, [f.over(j, -.1, out, .034), f.over(j, -.17, out - .5, .032), f.over(j, -.245, out, .034), f.over(j, -.17, out + .5, .032), f.over(j, -.1, out, .034)], .0035, w.trim, 20); continue; }
    // The left one computes, the right one cuts.
    const x = s * .062;
    if (s < 0) { f.block(j, [x - .03, -.15, 0], [.03, .2, .098], w.metal).block(j, [x - .046, -.15, 0], [.008, .182, .084], pit); for (const q of SIDES) f.block(j, [x - .048, -.15, q * .05], [.018, .2, .012], w.trim); for (let i = 0; i < 5; i++) f.block(j, [x - .046, -.055 - i * .003, -.034 + i * .017], [.012, .012, .01], i === 2 ? glyph : w.trim); }
    else f.block(j, [x + .012, -.17, -.012], [.034, .19, .078], w.metal).block(j, [x + .03, -.17, -.032], [.012, .17, .012], w.trim).block(j, [x + .03, -.17, .01], [.012, .17, .012], w.trim).block(j, [x + .016, -.262, -.012], [.024, .012, .056], pit);
    if (scythes) f.sheet(j, (u, v, l) => { const long = .56 * u, wide = .03 * (1 - u ** 2.2) + .001; return V(x + s * (.012 + .05 * u * u) + l * s, -.2 - long, .02 + .16 * u * u + (v - .5) * 2 * wide + .008 * sin(u * 26) * v); }, ['#aeb4b8', .26, .7], {rows: 20, cols: 4, thick: .006, rim: .6});
  }
}
function legs(f: Forge, w: Suit) {
  const {thigh: th, shin: sh, metal, leather, trim} = w;
  for (const s of SIDES) {
    const hip = J('hip', s), knee = J('knee', s), foot = J('ankle', s), out = s * PI / 2;
    if (th) {
      if (th.smooth) f.plate(hip, {y: [-.06, -.37], a: [out - th.wide, out + th.wide], off: .012, dome: .014, point: .25, rows: 10}, metal).strap(hip, [[-.1, out - th.wide * .7], [-.22, out - th.wide * .5], [-.34, out - th.wide * .45]], .012, trim, {off: .026});
      else for (let i = 0; i < th.n; i++) { const h = .3 / th.n; f.plate(hip, {y: [-.05 - i * h, -.05 - (i + 1.35) * h], a: [out - s * .35 - th.wide, out - s * .35 + th.wide], off: (th.wide > 2 ? .006 : .02) - (th.wide > 2 ? 0 : .0025 * i), flare: .012, dome: .006, wave: .014, cols: th.wide > 2 ? 30 : 16}, i % 2 && th.n > 4 ? trim : metal); }
      for (const y of [-.12, -.3]) f.belt(hip, y, .024, leather, .005);
    }
    if (sh?.bound) {
      for (const [off, stuff, m] of [[.014, trim, 0], [.021, metal, .014]] as const) f.plate(knee, {y: [.075 - m, -.215 + m], a: [-1.12 + m * 7, 1.12 - m * 7], off, dome: .022, point: .32, rows: 10, cols: 16}, stuff);
      f.cord(knee, [f.over(knee, .02, -.5, .044), f.over(knee, -.07, 0, .046), f.over(knee, .02, .5, .044)], .004, trim, 14);
      f.plate(knee, {y: [-.2, -.405], a: [-PI, PI], off: .004, cols: 24, rows: 6}, leather);
      for (let i = 0; i < 6; i++) f.strap(knee, [[-.2 - i * .036, 0], [-.214 - i * .036, PI], [-.2 - i * .036, PI * 2]], .024, i % 2 ? w.cloth : leather, {off: .012 + .004 * (i % 2), steps: 26});
      for (const y of [-.205, -.31]) f.belt(knee, y, .009, trim, .02);
    } else if (sh) {
      if (sh.knee) f.plate(knee, {y: [.055, -.075], a: [-1.05, 1.05], off: .012, dome: .02, point: .3}, metal).spike(knee, f.over(knee, .01, 0, .03), V(0, .4, -1), .012, .03, trim);
      const top = sh.high ? -.03 : -.07, h = (.4 + top) / sh.n;
      f.plate(knee, {y: [top, -.405], a: [-PI, PI], off: .006, cols: 24, rows: 8}, sh.n > 3 ? metal : leather);
      for (let i = 0; i < sh.n; i++) f.plate(knee, {y: [top - .01 - i * h, top - .01 - (i + 1.25) * h], a: [-1.35, 1.35], off: .014, flare: .013, dome: .008, wave: .024, point: .12}, i % 3 === 2 ? trim : metal);
      for (const y of [-.16, -.33]) f.belt(knee, y, .02, leather, .014);
    } else if (w.foot !== 'bare') { f.belt(knee, -.36, .06, leather, .005); f.belt(knee, -.3, .024, w.cloth, .006); }
    if (w.foot === 'bare') continue;
    const sole = (y: number, off: number, stuff: Stuff) => f.sheet(foot, (u, v, l) => { const q = v * PI * 2, long = q > PI / 2 && q < PI * 1.5 ? .155 : .088, z = -cos(q) * -long * u - .012, wide = (.05 + .02 * T.MathUtils.smoothstep(-z, .02, .15)) * u; return V(sin(q) * wide * 1.05 + off * 0, y - l, z); }, stuff, {rows: 3, cols: 28, thick: .014});
    sole(-.062, 0, leather);
    if (w.foot === 'sandal') { for (const z of [-.055, -.12]) f.cord(foot, [V(-.066, -.058, z), V(-.05, -.008 - .02 * (z < -.1 ? 1 : 0), z + .008), V(0, .004 - .026 * (z < -.1 ? 1 : 0), z + .014), V(.05, -.008 - .02 * (z < -.1 ? 1 : 0), z + .008), V(.066, -.058, z)], .009, leather, 14); f.belt(foot, .012, .04, leather, .006); }
    else {
      for (let i = 0; i < 4; i++) f.sheet(foot, (u, v, l) => { const q = (v - .5) * PI * .92, z = .035 - i * .042 - u * .062, r = .056 + .012 * T.MathUtils.smoothstep(-z, .02, .14) + l, top = .03 - .45 * Math.max(0, -z + .01) * .75; return V(sin(q) * r, -.052 + cos(q) * (top + .052 + .008 + l) - .004 * u, z); }, i % 2 ? trim : metal, {rows: 3, cols: 12, thick: .007});
      f.belt(foot, .014, .05, w.foot === 'boot' ? metal : leather, .009);
      if (w.foot === 'claw') for (let i = 0; i < 4; i++) f.spike(foot, V((i - 1.5) * .03, -.022, -.165 + abs(i - 1.5) * .012), V((i - 1.5) * .06, -.05, -1), .0105, .088, ['#8d9296', .35, .6], .28);
    }
  }
}
function waist(f: Forge, w: Suit) {
  const {metal, leather, trim, cloth} = w, y = .075, stuff = w.belt === 'wrap' ? cloth : w.belt === 'leather' || w.belt === 'teeth' ? leather : metal;
  f.belt('scout', y, w.belt === 'wrap' ? .12 : .062, stuff, .012); f.belt('scout', y + .036, .012, trim, .02); f.belt('scout', y - .036, .012, trim, .02);
  if (w.belt === 'plates' || w.belt === 'ornate') for (let i = 0; i < 12; i++) f.plate('scout', {y: [y + .027, y - .027], a: [i * PI / 6 + .05, i * PI / 6 + .47], off: .024, dome: .006, rows: 4, cols: 5}, i % 2 ? trim : metal);
  if (w.belt === 'wrap') for (let i = 0; i < 4; i++) f.strap('scout', [[y + .06 - i * .035, 0], [y + .035 - i * .03, PI], [y + .06 - i * .035, PI * 2]], .03, i % 2 ? leather : cloth, {off: .02});
  if (w.belt === 'teeth') for (let i = 0; i < 15; i++) f.spike('scout', f.over('scout', y + .03, -.75 + i * .107, .026), V(0, -1, -.12), .0085, .062 + .012 * (i % 3), bone, .1);
  f.plate('scout', {y: [y + .04, y - .045], a: [-.24, .24], off: .03, dome: .012}, trim); if (w.belt === 'ornate') f.plate('scout', {y: [y + .1, y - .1], a: [-.3, .3], off: .034, dome: .016, point: .8}, metal).spike('scout', f.over('scout', y + .02, 0, .05), V(0, 0, -1), .014, .022, trim);
  const both = [-1, 1] as const;
  for (const s of both) {
    const kind = s < 0 ? w.front : w.back; if (!kind) continue;
    if (kind === 'fringe') { hang(f, s, leather, {w: .1, w1: .085, long: .22, ragged: .15}); for (let i = 0; i < 9; i++) hang(f, s, i % 2 ? leather : cloth, {w: .012, w1: .006, long: .3 + .05 * sin(i * 2.1), x: (i - 4) * .024, off: -.004, thick: .004}); if (s < 0) hang(f, s, metal, {w: .052, w1: .03, long: .15, off: .014, thick: .01}); }
    else if (kind === 'tasset') { for (let i = 0; i < 6; i++) f.sheet(`flap${s}`, (u, v, l) => { const q = 2 * v - 1, wide = (.05 - .0055 * i) * (1 - .35 * u * (i === 5 ? 2.4 : .3)); return V(q * wide, -.01 - i * .062 - u * .085 - .02 * (1 - abs(q)) * u, s * (.022 - .0018 * i + l + .012 * (1 - q * q))); }, i % 2 ? trim : metal, {rows: 4, cols: 10, thick: .008}); for (const q of SIDES) hang(f, s, cloth, {w: .035, w1: .024, long: .3, x: q * .075, ragged: .2}); }
    else if (kind === 'plaque') {
      hang(f, s, trim, {w: .056, w1: .05, long: .3, off: .012, thick: .006}); hang(f, s, leather, {w: .046, w1: .041, long: .29, off: .021, thick: .006});
      const at = (x: number, y: number) => V(x, y, s * (.036 + .012 * sin(-y / .3 * PI)));
      f.cord(`flap${s}`, [at(-.05, -.292), at(0, -.36), at(.05, -.292)], .006, trim, 10); for (const k of [0, 1]) f.cord(`flap${s}`, [at(0, -.17 - k * .02), at(.03 - k * .012, -.225), at(0, -.28 + k * .02), at(-.03 + k * .012, -.225), at(0, -.17 - k * .02)], .0035, trim, 20);
      f.add(`flap${s}`, new T.TorusGeometry(.026, .0075, 8, 20).translate(0, -.05, s * .044), ['#a9a49a', .35, .7]); f.stud(`flap${s}`, V(0, -.012, s * .04), .012, trim);
    }
    else if (kind === 'scales') { for (let i = 0; i < 6; i++) for (let k = 0; k < 6 - i; k++) { const x = (k - (5 - i) / 2) * .034; f.sheet(`flap${s}`, (u, v, l) => { const q = 2 * v - 1; return V(x + q * .019 * (1 - .5 * u), -i * .042 - u * .056, s * (.016 + .004 * (6 - i) * .5 + l + .007 * (1 - q * q) - 1.2 * x * x)); }, (i + k) % 3 ? leather : metal, {rows: 3, cols: 5, thick: .007}); } hang(f, s, cloth, {w: .09, w1: .05, long: .27, ragged: .2}); }
    else if (kind === 'spines') { hang(f, s, leather, {w: .11, w1: .06, long: .32, ragged: .2}); for (const q of [-.092, -.046, 0, .046, .092]) for (let i = 0; i < 8 - abs(q) * 24; i++) vertebra(f, `flap${s}`, V(q, -.012 - i * .041, s * (.024 - q * q * 2)), .03 - .0014 * i, .62); }
    else if (kind === 'pouches') { hang(f, s, leather, {w: .075, w1: .065, long: .3}); for (let i = 0; i < 3; i++) f.block(`flap${s}`, [0, -.05 - i * .085, s * .024], [.115 - .01 * i, .074, .032], i % 2 ? trim : leather).block(`flap${s}`, [0, -.03 - i * .085, s * .042], [.12 - .01 * i, .026, .01], metal); }
    else if (kind === 'strips') for (let i = 0; i < 7; i++) hang(f, s, i % 2 ? cloth : leather, {w: .02, w1: .008, long: .27 + .07 * sin(i * 1.9), x: (i - 3) * .03, off: .004 + .004 * (i % 2)});
    else hang(f, s, cloth, {w: .13, w1: .16, long: .43, ragged: .22, bow: .5, thick: .007});
  }
  if (w.skirt === 'robe') for (const s of SIDES) {
    // The skirts of a coat, cut in points, sewn at the belt: each goes with its thigh.
    for (const [from, to, long, stuff, out] of [[.12, 1.7, .4, cloth, .02], [1.35, 3.05, .44, cloth, .012], [.5, 1.35, .3, trim, .034]] as const) f.sheet(J('hip', s), (u, v, l) => {
      const a = from + (to - from) * v, y = .1 - u * (long + .06 * sin(v * 9 + from * 5)), r = .15 + out + .05 * u + .012 * abs(sin(v * 13)) * u + l; return V(s * sin(a) * r, y, -cos(a) * r);
    }, stuff, {rows: 9, cols: 14, thick: .006, rim: .12});
  }
  if (w.skirt === 'shorts') {
    // Loose breeches to the middle of the thigh, under the flared hem of the tunic.
    for (const s of SIDES) {
      f.sheet(J('hip', s), (u, v, l) => { const a = v * PI * 2, r = .108 + .036 * Math.sqrt(u) + .008 * sin(a * 7 + u * 3) * (.35 + u) + l, y = .12 - u * (.35 + .012 * sin(a * 5)), inner = max(0, -s * sin(a)) * .032 * (1 - u); return V(s * .012 + sin(a) * (r - inner), y, -cos(a) * r * 1.04); }, cloth, {rows: 10, cols: 34, thick: .007, rim: .08});
      f.sheet(J('hip', s), (u, v, l) => { const a = v * PI * 2, r = .146 + .008 * sin(a * 7 + 3) * 1.35 + l, y = -.205 - u * .022; return V(s * .012 + sin(a) * r, y, -cos(a) * r * 1.04); }, trim, {rows: 2, cols: 34, thick: .005, rim: .1});
    }
    for (let i = 0; i < 9; i++) { const a = -PI + (i + .5) * PI * 2 / 9; f.sheet('scout', (u, v, l) => { const q = 2 * v - 1, b = a + q * .4 * (1 - .3 * u * u), p = f.over('scout', .115, b, .034 + l); const out = 1 + .38 * u + .05 * (1 - q * q); return V(p.x * out, .115 - u * (.19 - .06 * abs(q)), p.z * out); }, i % 2 ? leather : cloth, {rows: 6, cols: 8, thick: .007, rim: .12}); }
  } else
  if (w.skirt === 'leaves') {
    // Pointed leaves of hide in three rows, sewn around each hip and free over the loin.
    for (const s of SIDES) for (let row = 2; row >= 0; row--) for (let i = 0; i < 6; i++) {
      const a = s * (.3 + (i + .5 * (row % 2)) * .5), low = .06 - row * .068, long = .15 + .02 * sin(i * 2.7 + row);
      f.sheet(J('hip', s), (u, v, l) => { const q = 2 * v - 1, wide = .34 * Math.sqrt(Math.max(.02, 1 - u ** 2.4)), r = .128 + .012 * (2 - row) + .03 * u + .008 * (1 - q * q) + l, b = a + q * wide; return V(sin(b) * r, low - u * long, -cos(b) * r); }, (row + i) % 3 ? leather : cloth, {rows: 6, cols: 7, thick: .006, rim: .1});
    }
    for (const s of SIDES) for (let i = 0; i < 3; i++) hang(f, s, i % 2 ? cloth : leather, {w: .045, w1: .012, long: .2 + .03 * i, x: (i - 1) * .085, off: -.002 + .003 * i});
  } else if (w.skirt) for (const s of SIDES) for (let i = 0; i < 3; i++) { const j = J('hip', s), a = s * (1 + i * .62); f.sheet(j, (u, v, l) => { const q = a + (v - .5) * .8, r = .125 + .03 * u + l; return V(sin(q) * r, .07 - u * (.38 - .05 * i), -cos(q) * r); }, i % 2 ? leather : cloth, {rows: 6, cols: 8, thick: .006, rim: .1}); }
}
function neck(f: Forge, w: Suit) {
  const ring = (n: number, y: (a: number) => number, put: (p: T.Vector3, a: number, i: number) => void, from = -1.35, off = .02) => { for (let i = 0; i < n; i++) { const a = from + (i + .5) / n * -2 * from; put(f.over('scout', y(a), a, off), a, i); } };
  const loop = (depth: number, stuff: Stuff, r = .005, off = .02) => f.cord('scout', Array.from({length: 15}, (_, i) => { const a = -2.4 + i * 4.8 / 14; return f.over('scout', .72 - depth * Math.max(0, cos(a * .62)) ** 1.5, a, off); }), r, stuff, 40), sag = (depth: number) => (a: number) => .72 - depth * Math.max(0, cos(a * .62)) ** 1.5;
  if (w.collar === 'scarf') for (let k = 0; k < 4; k++) f.sheet('scout', (u, v, l) => { const a = (v * 2 - 1) * PI, y = .8 - k * .035 - .1 * (k * .3 + u * .35) * Math.max(0, cos(a)) ** 2 - .05 * u, r = .105 + .017 * k + .016 * sin(u * PI) + l; return V(sin(a) * r * 1.08, y, -cos(a) * r - .012 - .03 * Math.max(0, cos(a)) * (k * .4)); }, w.trim, {rows: 4, cols: 30, thick: .006, rim: .1});
  if (w.collar === 'teeth') { loop(.12, w.leather); ring(17, sag(.12), (p, a, i) => f.spike('scout', p, V(sin(a) * .2, -1, -.25), .0075, .05 + .016 * (i % 2), bone)); }
  else if (w.collar === 'claws') { loop(.1, w.leather, .006); ring(9, sag(.1), (p, a, i) => f.spike('scout', p, V(sin(a) * .3, -1, -.4), .012, .075 + .012 * (i % 2), i % 3 ? old : bone, -.2)); }
  else if (w.collar === 'skulls') { loop(.15, w.leather, .006, .024); loop(.09, bone, .008, .02); ring(5, sag(.15), (p, a, i) => skull(f, 'scout', p, .78 - .08 * abs(i - 2), -a), -.9, .045); ring(12, sag(.09), (p, a) => f.spike('scout', p, V(sin(a), -1, -.3), .006, .04, bone)); }
  else if (w.collar === 'chain') { ring(22, sag(.15), (p, a, i) => f.add('scout', new T.TorusGeometry(.0105, .0034, 5, 9).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(i % 2 ? PI / 2 : 0, -a, .5 * sin(a)))).translate(p.x, p.y, p.z), w.trim), -1.8, .034); ring(9, sag(.09), (p, a) => vertebra(f, 'scout', p, .022, .5, a * .4), -1.2, .03); }
  else if (w.collar === 'vertebrae') { loop(.07, w.leather, .006, .02); ring(13, sag(.07), (p, a) => vertebra(f, 'scout', p, .024, .5, a * .5), -1.6, .028); }
  else if (w.collar === 'gorget') { f.sheet('scout', (u, v, l) => { const q = 2 * v - 1, a = q * 1.05; return f.over('scout', .735 - u * (.085 * (1 - q * q) + .014), a, .034 + l + .012 * sin(u * PI)); }, w.trim, {rows: 6, cols: 24, thick: .01}); for (const s of SIDES) f.strap('scout', [[.7, s * .15], [.685, s * .5], [.715, s * .8]], .008, w.metal, {off: .056, steps: 10}); f.stud('scout', f.over('scout', .7, 0, .054), .011, w.metal); }
  else if (w.collar === 'mantle') {
    // A stiff ruff over the shoulders, scale on scale.
    for (let k = 0; k < 3; k++) f.sheet('scout', (u, v, l) => { const a = -2.7 + v * 5.4, front = .5 + .5 * cos(a), r = .115 + (.07 + .028 * k) * u + l, y = .77 - .022 * k - u * u * (.055 + .05 * k) - .05 * front * u - .02 * abs(sin(a)) * u + .007 * sin(v * 60) * u; return V(sin(a) * r * (1.2 + .3 * u), y, -cos(a) * r * (.86 + .12 * u) + .012); }, k % 2 ? w.leather : w.metal, {rows: 5, cols: 44, thick: .008});
  }
  if (w.straps === 'cross') for (const s of SIDES) f.strap('scout', [[.68, s * .7], [.5, 0], [.33, -s * .9], [.2, -s * 1.8], [.38, -s * 2.6], [.6, -s * 3.4], [.7, -s * 4.2]], .036, w.leather, {off: .022, steps: 44});
  if (w.straps === 'broad') for (const s of SIDES) for (const [wide, stuff, off] of [[.07, w.trim, .018], [.054, w.leather, .024]] as const) f.strap('scout', [[.68, s * .8], [.5, 0], [.3, -s * .95], [.18, -s * 1.8], [.38, -s * 2.6], [.6, -s * 3.4], [.7, -s * 4.2]], wide, stuff, {off: off + (s > 0 ? .008 : 0), steps: 48});
  if (w.straps === 'diagonal' || w.straps === 'bones') { f.strap('scout', [[.7, -.8], [.55, -.2], [.38, .5], [.24, 1.3], [.28, 2.2], [.5, 3.1], [.68, 4]], .042, w.leather, {off: .024, steps: 44}); if (w.straps === 'bones') for (let i = 0; i < 8; i++) { const t = i / 7, p = f.over('scout', .67 - .42 * t, -.7 + 1.9 * t, .044); f.cord('scout', [p.clone().add(V(-.03, .02, 0)), p, p.clone().add(V(.03, -.02, 0))], .0075, bone, 6); for (const s of SIDES) f.stud('scout', p.clone().add(V(s * .033, -s * .022, 0)), .011, bone); } }
}
function rest(f: Forge, w: Suit) {
  for (const x of w.extra ?? []) {
    if (x === 'back-skulls') { for (const [px, py, h] of [[.12, .84, .3], [.24, .74, .26]] as const) { f.cord('scout', [V(px * .7, py - h, .19), V(px, py, .235)], .007, w.metal, 6); skull(f, 'scout', V(px, py + .045, .23), 1.05, .25); } f.block('scout', [.12, .55, .205], [.1, .05, .03], w.leather); }
    else if (x === 'belt-skull') { skull(f, 'scout', f.over('scout', .02, 1.15, .06), .95, -1.1, .1); f.cord('scout', [f.over('scout', .09, 1.15, .02), f.over('scout', .05, 1.15, .05)], .005, w.leather, 5); }
    else if (x === 'pouches') for (const a of w.skirt === 'leaves' ? [-.72, -1.25, .8] : [-1.2, -1.75, 1.75]) { const p = f.over('scout', .05, a, .045); f.block('scout', [p.x, p.y, p.z], [.07, .085, .05], w.leather, [0, -a, 0]).block('scout', [p.x * 1.02, p.y + .028, p.z * 1.02], [.076, .03, .058], w.trim, [0, -a, 0]); }
    else if (x === 'armbands') for (const s of SIDES) { f.belt(J('shoulder', s), -.2, .034, w.leather, .005); f.belt(J('shoulder', s), -.24, .016, w.trim, .005); }
    else if (x === 'tubes') { for (const s of SIDES) f.cord('scout', [V(s * .03, .69, -.155), V(s * .1, .62, -.2), V(s * .19, .5, -.17), V(s * .2, .38, -.06), V(s * .13, .4, .16), V(s * .06, .52, .23)], .012, ['#22282b', .5, .1], 30); f.block('scout', [0, .53, .235], [.2, .26, .09], w.metal).block('scout', [0, .61, .285], [.13, .05, .02], w.trim); }
    else if (x === 'satchel') { const p = f.over('scout', .06, .5, .07); f.block('scout', [p.x, p.y, p.z], [.2, .13, .09], w.leather, [0, -.5, 0]).block('scout', [p.x * 1.05, p.y + .035, p.z * 1.09], [.2, .06, .07], w.trim, [0, -.5, 0]); f.stud('scout', V(p.x * 1.1, p.y - .01, p.z * 1.28), .011, w.metal); }
    else if (x === 'pack') { f.block('scout', [0, .5, .22], [.26, .34, .13], w.leather).block('scout', [0, .6, .235], [.28, .09, .14], w.trim); for (let i = 0; i < 4; i++) f.add('scout', new T.CylinderGeometry(.024, .024, .24 + .05 * (i % 2), 10).translate(-.09 + i * .06, .76, .23), i % 2 ? w.cloth : w.trim); }
    else if (x === 'sash') { f.belt('scout', .12, .11, ['#7a2622', .95, 0], .026); hang(f, -1, ['#7a2622', .95, 0], {w: .036, w1: .046, long: .62, x: .05, off: .03, ragged: .1, bow: .2}); hang(f, -1, ['#6b1f1c', .95, 0], {w: .028, w1: .034, long: .5, x: .1, off: .036, ragged: .1, bow: .2}); }
    else if (x === 'girdle') {
      // A broad rust cloth wound twice around the waist, its end falling between the thighs.
      const rust: Stuff = ['#7e3518', .93, 0], deep: Stuff = ['#642812', .95, 0];
      f.sheet('scout', (u, v, l) => { const a = v * PI * 2 - PI, y = .19 - u * .11; return f.over('scout', y, a, .03 + l + .006 * abs(sin(u * 9 + a * 1.5))); }, rust, {rows: 10, cols: 48, thick: .008, rim: .06});
      hang(f, -1, rust, {w: .058, w1: .072, long: .42, off: .044, ragged: .06, bow: .3}); hang(f, -1, deep, {w: .044, w1: .05, long: .3, x: .02, off: .056, ragged: .08, bow: .3});
    }
    else if (x === 'rope') for (let i = 0; i < 5; i++) { const g = new T.TorusGeometry(.105 + .006 * (i % 3), .011, 7, 26).scale(.8, 1.25, 1).rotateY(PI / 2).translate(.215 + .016 * i, -.06 + .006 * i, -.02); f.add('scout', g, ['#9a7a4c', .9, 0]); }
    else if (x === 'flasks') for (let i = 0; i < 3; i++) { const p = f.over('scout', .04 - i * .012, .75 + i * .32, .055); f.add('scout', new T.CylinderGeometry(.026, .026, .12, 12).translate(p.x, p.y, p.z), ['#3fb4b8', .15, .1]); for (const k of [-1, 1]) f.add('scout', new T.CylinderGeometry(.031, .031, .026, 12).translate(p.x, p.y + k * .062, p.z), w.trim); }
    else if (x === 'cage') { for (let i = 0; i < 5; i++) for (const s of SIDES) f.cord('scout', [f.over('scout', .6 - i * .055, s * .08, .02), f.over('scout', .585 - i * .055, s * .5, .03), f.over('scout', .6 - i * .05, s * 1.05, .022)], .009, bone, 8); }
    else if (x === 'hump') f.block('scout', [-.02, .52, .22], [.22, .24, .07], w.metal).block('scout', [-.02, .6, .255], [.15, .06, .03], w.trim).block('scout', [-.02, .47, .256], [.17, .1, .02], pit);
  }
  if (!w.cape) return;
  const fur = w.cape === 'fur', spines = w.cape === 'spines';
  // Joined at the shoulders, hanging clear of the calves. Space of its own hinge, between the shoulder blades.
  f.sheet('cape', (u, v, l) => { const q = 2 * v - 1, wide = .27 + .16 * u, long = (fur ? 1.25 : spines ? .8 : 1.32) * (1 - (fur ? .14 : .05) * (.5 + .5 * sin(v * 31)) * u); return V(q * wide, .02 - u * long + .05 * (1 - q * q) * (1 - u), .035 + l + (.09 + .16 * u) * (1 - q * q * .9) + .02 * sin(v * 19 + u * 3) * u); }, w.cloth, {rows: 18, cols: 34, thick: .007, rim: .05});
  if (fur) for (let i = 0; i < 260; i++) { const u = (i * .618034) % 1, v = (i * .7548777) % 1, q = 2 * v - 1, p = V(q * (.27 + .16 * u), .02 - u * 1.18, .06 + (.09 + .16 * u) * (1 - q * q * .9)); f.spike('cape', p, V(q * .25, -1, .22), .013, .11 + .05 * (i % 3), i % 4 ? w.cloth : w.leather, .12); }
  if (spines) { for (let i = 0; i < 9; i++) vertebra(f, 'cape', V(0, .06 - i * .075, .16 + .012 * i), .05 - .002 * i, .8); for (const s of SIDES) for (let i = 0; i < 6; i++) { const y = .1 - i * .1, c = new T.CatmullRomCurve3([V(s * .02, y, .16), V(s * .2, y + .05, .22), V(s * (.36 - .02 * i), y - .06, .12), V(s * (.37 - .03 * i), y - .2, -.02)]); f.cord('cape', c.getPoints(8), .012, bone, 18); f.spike('cape', c.getPoint(1), V(-s * .3, -1, -.6), .013, .06, bone); f.spike('cape', V(s * .13, y, .19), V(s * .5, .35, 1), .014, .16 - .012 * i, old); } }
}
/** Lays a whole suit. */
export function dress(f: Forge, w: Suit) { chest(f, w); shoulders(f, w); arms(f, w); legs(f, w); waist(f, w); neck(f, w); rest(f, w); }
